"""Tests for watering per bed."""

from datetime import date

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant, ServiceCall
from pytest_homeassistant_custom_component.common import async_fire_time_changed

from custom_components.moestuin.const import DOMAIN

GARDEN = "sensor.moestuin_my_garden"
WATER = "binary_sensor.moestuin_watering_needed"


def _bed(hass: HomeAssistant, name: str) -> dict:
    return next(b for b in hass.states.get(GARDEN).attributes["beds"] if b["name"] == name)


@pytest.mark.parametrize("forecast", [{"forecast": []}])
async def test_water_per_bed(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Beds need water after dry days; a moisture sensor wins; a valve opens and closes."""
    freezer.move_to("2027-06-10 12:00:00+02:00")
    garden = entry.runtime_data.garden
    one = await hass.services.async_call(DOMAIN, "save_bed", {"name": "Bed 1"}, blocking=True, return_response=True)
    two = await hass.services.async_call(DOMAIN, "save_bed", {"name": "Bed 2"}, blocking=True, return_response=True)
    for bed, crop in ((one, "Tomaat"), (two, "Sla")):
        await hass.services.async_call(
            DOMAIN, "add_plant", {"crop": crop, "bed": bed["id"], "planted_on": date(2027, 5, 1), "action": "plant_out"},
            blocking=True,
        )
    # Last real rain 6 days ago.
    await garden.async_record_rain(date(2027, 6, 4), 12)
    await hass.async_block_till_done()
    assert _bed(hass, "Bed 1")["water"]["needs"] is True
    assert _bed(hass, "Bed 1")["water"]["dry_days"] == 6

    # Bed 2 has a moisture sensor that says it's moist enough.
    hass.states.async_set("sensor.bed2_moisture", "45")
    await hass.services.async_call(
        DOMAIN, "save_bed", {"bed_id": two["id"], "moisture_entity": "sensor.bed2_moisture", "valve_entity": "switch.kraan"},
        blocking=True,
    )
    await hass.async_block_till_done()
    assert _bed(hass, "Bed 2")["water"]["reason"] == "sensor_ok"
    state = hass.states.get(WATER)
    assert state.state == "on" and state.attributes["beds"] == ["Bed 1"]

    # Watering bed 1 by hand clears it.
    await hass.services.async_call(DOMAIN, "water_bed", {"bed": "Bed 1"}, blocking=True)
    await hass.async_block_till_done()
    assert _bed(hass, "Bed 1")["water"]["needs"] is False
    assert hass.states.get(WATER).state == "off"

    # Watering bed 2 runs its valve.
    calls: list[ServiceCall] = []
    hass.services.async_register("switch", "turn_on", lambda c: calls.append(c))
    hass.services.async_register("switch", "turn_off", lambda c: calls.append(c))
    response = await hass.services.async_call(
        DOMAIN, "water_bed", {"bed": "Bed 2", "minutes": 5}, blocking=True, return_response=True
    )
    assert response["valve"] is True
    assert [c.service for c in calls] == ["turn_on"]
    freezer.tick(301)
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert [c.service for c in calls] == ["turn_on", "turn_off"]
