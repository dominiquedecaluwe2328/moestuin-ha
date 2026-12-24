"""Tests for the planting diary and the feeding schedule."""

from datetime import date, datetime

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.garden import GardenPlant, fertilize_season
from custom_components.moestuin.notifications import build_messages

GARDEN = "sensor.moestuin_my_garden"
DIARY = "calendar.moestuin_planting_diary"


def _plant(hass: HomeAssistant, name: str) -> dict:
    return next(p for p in hass.states.get(GARDEN).attributes["plants"] if p["name"] == name)


async def test_log_action_adds_plant_and_entries(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Logging for a plant that is not in the garden adds it first."""
    freezer.move_to("2027-05-10 12:00:00+02:00")
    response = await hass.services.async_call(
        DOMAIN, "log_action",
        {"plant": "Tomaat", "action": "sow_indoors", "date": date(2027, 3, 15)},
        blocking=True, return_response=True,
    )
    assert response["entry"]["action"] == "sow_indoors"
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "tomaat", "action": "plant_out", "notes": "bij de schuur"}, blocking=True
    )
    await hass.async_block_till_done()

    plant = _plant(hass, "Tomaat")
    assert [e["action"] for e in plant["log"]] == ["sow_indoors", "plant_out"]
    assert plant["planted_on"] == "2027-03-15"
    assert plant["log"][1]["note"] == "bij de schuur"
    # Tomatoes are heavy feeders: every 14 days after planting out.
    assert plant["fertilize_every_days"] == 14
    assert plant["next_fertilize"] == "2027-05-24"

    await hass.services.async_call(DOMAIN, "log_action", {"plant": "Tomaat", "action": "fertilize"}, blocking=True)
    await hass.async_block_till_done()
    plant = _plant(hass, "Tomaat")
    assert plant["last_fertilized"] == "2027-05-10"
    assert plant["next_fertilize"] == "2027-05-24"
    assert len(hass.states.get(GARDEN).attributes["plants"]) == 1

    # Remove a mistake.
    entry_id = plant["log"][0]["id"]
    await hass.services.async_call(
        DOMAIN, "remove_log_entry", {"plant": plant["uid"], "entry_id": entry_id}, blocking=True
    )
    await hass.async_block_till_done()
    assert [e["action"] for e in _plant(hass, "Tomaat")["log"]] == ["plant_out", "fertilize"]
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN, "remove_log_entry", {"plant": "Tomaat", "entry_id": "nope"}, blocking=True
        )


async def test_diary_calendar(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """The diary calendar shows what was done and the planned feeds."""
    freezer.move_to("2027-05-10 12:00:00+02:00")
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out", "date": date(2027, 5, 1)}, blocking=True
    )
    await hass.async_block_till_done()
    events = await hass.services.async_call(
        "calendar", "get_events",
        {"start_date_time": "2027-04-01 00:00:00", "end_date_time": "2027-06-30 00:00:00"},
        target={"entity_id": DIARY}, blocking=True, return_response=True,
    )
    summaries = [(e["start"], e["summary"]) for e in events[DIARY]["events"]]
    assert ("2027-05-01", "Uitgeplant: Tomaat") in summaries
    assert ("2027-05-15", "Bemesten: Tomaat") in summaries
    assert ("2027-05-29", "Bemesten: Tomaat") in summaries


async def test_harvest_is_logged(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Ticking off a plant records the harvest and stops feeding."""
    freezer.move_to("2027-07-20 12:00:00+02:00")
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Sla", "action": "sow_outdoors", "date": date(2027, 5, 1)}, blocking=True
    )
    await hass.async_block_till_done()
    uid = _plant(hass, "Sla")["uid"]
    await hass.services.async_call(
        "todo", "update_item", {"item": uid, "status": "completed"},
        target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
    )
    await hass.async_block_till_done()
    plant = _plant(hass, "Sla")
    assert plant["log"][-1]["action"] == "harvest"
    assert plant["next_fertilize"] is None


async def test_fertilize_notification(hass: HomeAssistant, entry, separate_messages, freezer: FrozenDateTimeFactory) -> None:
    """A notification is sent on the day a plant needs feeding."""
    freezer.move_to("2027-05-01 12:00:00+02:00")
    await hass.services.async_call(DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out"}, blocking=True)
    data = entry.runtime_data
    assert not any("bemesten" in m for m in build_messages(data, datetime(2027, 5, 2, 8, tzinfo=dt_util.get_default_time_zone())))
    messages = build_messages(data, datetime(2027, 5, 15, 8, tzinfo=dt_util.get_default_time_zone()))
    assert "Tijd om te bemesten: Tomaat." in messages


def test_feeding_season_and_old_plants() -> None:
    """Feeding waits for spring, and old plants get a first diary entry."""
    assert fertilize_season(date(2027, 2, 10)) == date(2027, 4, 1)
    assert fertilize_season(date(2027, 10, 3)) == date(2028, 4, 1)
    assert fertilize_season(date(2027, 6, 3)) == date(2027, 6, 3)

    old = GardenPlant(uid="x", name="Aardappel", planted_on="2027-04-10", kind="tuber", details={"feeding": "medium"})
    old.ensure_log()
    assert old.log[0]["action"] == "set_out"
    assert old.next_fertilize() == date(2027, 5, 8)
    green = GardenPlant(uid="y", name="Phacelia", planted_on="2027-04-10", kind="green_manure", details={"feeding": "light"})
    assert green.next_fertilize() is None
