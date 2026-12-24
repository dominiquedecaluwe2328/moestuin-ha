"""Tests for weather, frost and drought warnings, calendar and notifications."""

from datetime import datetime

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.moestuin.calendar import month_events
from custom_components.moestuin.notifications import build_messages

from .conftest import WEATHER, make_forecast

FROST = "binary_sensor.moestuin_night_frost"
WATER = "binary_sensor.moestuin_watering_needed"


async def test_weather_today(hass: HomeAssistant, entry) -> None:
    """Today's weather and 5 forecast days are shown."""
    state = hass.states.get("sensor.moestuin_weather_today")
    assert float(state.state) == 12.5
    assert state.attributes["high"] == 15
    assert len(state.attributes["forecast"]) == 5
    assert hass.states.get(FROST).state == "off"
    assert hass.states.get(WATER).state == "off"


@pytest.mark.parametrize(
    "forecast",
    [{"forecast": make_forecast([4, -2, 5, 5, 5, 5], [10] * 6, [0] * 6)}],
)
async def test_frost(hass: HomeAssistant, entry) -> None:
    """Frost tomorrow turns the warning on and names sensitive plants."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"},
        target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
    )
    state = hass.states.get(FROST)
    assert state.state == "on"
    assert state.attributes["lowest_temperature"] == -2
    assert state.attributes["plants_at_risk"] == ["Tomaat"]

    data = entry.runtime_data
    messages = build_messages(data, dt_util.now().replace(day=2))
    assert any("nachtvorst" in message and "Tomaat" in message for message in messages)


@pytest.mark.parametrize(
    "forecast",
    [{"forecast": make_forecast([14] * 6, [26] * 6, [0] * 6)}],
)
async def test_dry(hass: HomeAssistant, entry) -> None:
    """Dry and warm weather turns the watering warning on, once something grows outside."""
    assert hass.states.get(WATER).state == "off"
    await hass.services.async_call(
        "todo", "add_item", {"item": "Sla"},
        target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
    )
    assert hass.states.get(WATER).state == "on"
    messages = build_messages(entry.runtime_data, dt_util.now().replace(day=2))
    assert any("water" in message for message in messages)


async def test_monthly_message_and_calendar(hass: HomeAssistant, entry, separate_messages) -> None:
    """On the first of the month an overview is sent; the calendar has events."""
    first_of_may = datetime(2027, 5, 1, 8, tzinfo=dt_util.DEFAULT_TIME_ZONE)
    messages = build_messages(entry.runtime_data, first_of_may)
    assert any("Uitplanten" in message and "Tomaat" in message for message in messages)

    events = month_events(entry.runtime_data, 2027, 5)
    assert [event.summary.split(":")[0] for event in events] == [
        "Binnen zaaien", "Buiten zaaien", "Uitplanten", "Oogsten",
    ]

    response = await hass.services.async_call(
        "calendar", "get_events",
        {"start_date_time": "2027-05-01 00:00:00", "end_date_time": "2027-07-01 00:00:00"},
        target={"entity_id": "calendar.moestuin_sowing_and_harvest_calendar"},
        blocking=True, return_response=True,
    )
    assert len(response["calendar.moestuin_sowing_and_harvest_calendar"]["events"]) == 8


@pytest.mark.parametrize("missing", ["removed", "unavailable"])
async def test_weather_source_that_starts_later(hass: HomeAssistant, entry, missing: str) -> None:
    """After a restart the weather is fetched as soon as the weather source is there."""
    if missing == "removed":
        hass.states.async_remove(WEATHER)
    else:
        hass.states.async_set(WEATHER, "unavailable")
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get("sensor.moestuin_weather_today").state == "unavailable"
    assert hass.states.get(FROST).state == "unavailable"

    hass.states.async_set(WEATHER, "pouring", {"temperature": 7})
    await hass.async_block_till_done()
    state = hass.states.get("sensor.moestuin_weather_today")
    assert float(state.state) == 7 and len(state.attributes["forecast"]) == 5
    assert hass.states.get(FROST).state == "off"
