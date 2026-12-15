"""Tests for the garden plan (beds) and crop rotation."""

from datetime import date

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.moestuin.const import DOMAIN

GARDEN = "sensor.moestuin_my_garden"


def _attrs(hass: HomeAssistant) -> dict:
    return hass.states.get(GARDEN).attributes


async def test_beds_and_rotation(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Beds can be drawn, plants put in them, and rotation is checked per bed."""
    await hass.services.async_call(DOMAIN, "set_plan", {"width": 800, "length": 500}, blocking=True)
    bed = await hass.services.async_call(
        DOMAIN, "save_bed", {"name": "Bed 1", "width": 120, "length": 300}, blocking=True, return_response=True
    )
    second = await hass.services.async_call(DOMAIN, "save_bed", {}, blocking=True, return_response=True)
    assert second["name"] == "Bed 2"
    assert second["y"] == 350  # placed below the first bed
    await hass.services.async_call(DOMAIN, "save_bed", {"bed_id": bed["id"], "x": 40}, blocking=True)

    # 2026: tomatoes in bed 1.
    freezer.move_to("2026-05-01 12:00:00+02:00")
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out", "bed": "bed 1"}, blocking=True
    )
    tomato = next(p for p in _attrs(hass)["plants"] if p["name"] == "Tomaat")
    await hass.services.async_call(
        "todo", "update_item", {"item": tomato["uid"], "status": "completed"},
        target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
    )

    # 2027: tomatoes again in the same bed -> warning; a second plant name is the same,
    # so add it by crop with a bed and check the new (growing) one.
    freezer.move_to("2027-05-01 12:00:00+02:00")
    await hass.services.async_call(
        DOMAIN, "add_plant", {"crop": "tomato", "planted_on": date(2027, 5, 1), "action": "plant_out", "bed": bed["id"]},
        blocking=True,
    )
    await hass.async_block_till_done()
    attrs = _attrs(hass)
    assert attrs["plan"] == {"width": 800, "length": 500}
    assert [b["name"] for b in attrs["beds"]] == ["Bed 1", "Bed 2"]
    assert attrs["beds"][0]["x"] == 40
    new = next(p for p in attrs["plants"] if p["name"] == "Tomaat" and not p["harvested"])
    assert new["bed_id"] == bed["id"]
    assert new["family"] == "solanaceae"
    assert new["rotation_warning"] == [{"name": "Tomaat", "year": 2026}]

    # Moving it to bed 2 clears the warning.
    await hass.services.async_call(DOMAIN, "move_plant", {"plant": new["uid"], "bed": "Bed 2"}, blocking=True)
    await hass.async_block_till_done()
    new = next(p for p in _attrs(hass)["plants"] if p["uid"] == new["uid"])
    assert new["rotation_warning"] == []

    # Deleting a bed keeps the plant, without a bed.
    await hass.services.async_call(DOMAIN, "delete_bed", {"bed_id": second["id"]}, blocking=True)
    await hass.async_block_till_done()
    new = next(p for p in _attrs(hass)["plants"] if p["uid"] == new["uid"])
    assert new["bed_id"] is None

    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "move_plant", {"plant": new["uid"], "bed": "Kas"}, blocking=True)
