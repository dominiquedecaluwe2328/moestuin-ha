"""Tests for the season review and the weather for garden tasks."""

from datetime import date, datetime

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.coordinator import ForecastDay, GardenWeather
from custom_components.moestuin.notifications import build_messages
from custom_components.moestuin.task_weather import best_days

GARDEN = "sensor.moestuin_my_garden"


async def test_review_plant(hass: HomeAssistant, entry, separate_messages, freezer: FrozenDateTimeFactory) -> None:
    """A review is stored per plant and the latest per crop is shown."""
    freezer.move_to("2027-05-01 12:00:00+02:00")
    await hass.services.async_call(DOMAIN, "add_plant", {"crop": "tomaat"}, blocking=True)
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "harvest", "amount": 2.5, "unit": "kg"}, blocking=True
    )
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "harvest", "amount": 1, "unit": "kg"}, blocking=True
    )

    # Nothing reviewed yet: the October notification asks for it.
    messages = build_messages(entry.runtime_data, datetime(2027, 10, 1, 8, tzinfo=dt_util.get_default_time_zone()))
    assert any("beoordeling" in m and "Tomaat" in m for m in messages)

    freezer.move_to("2027-10-02 12:00:00+02:00")
    plant = await hass.services.async_call(
        DOMAIN, "review_plant", {"plant": "Tomaat", "rating": 4, "verdict": "repeat", "notes": "Lekker zoet"},
        blocking=True, return_response=True,
    )
    assert plant["review"] == {"rating": 4, "verdict": "repeat", "note": "Lekker zoet", "date": "2027-10-02"}
    assert plant["harvest_totals"] == {"kg": 3.5}
    # Changing only the verdict keeps the stars and the note.
    await hass.services.async_call(DOMAIN, "review_plant", {"plant": "Tomaat", "verdict": "maybe"}, blocking=True)
    await hass.async_block_till_done()
    reviews = hass.states.get(GARDEN).attributes["reviews"]
    assert reviews == [
        {"name": "Tomaat", "crop_id": "tomato", "year": 2027, "rating": 4, "verdict": "maybe",
         "note": "Lekker zoet", "date": "2027-10-02"}
    ]
    messages = build_messages(entry.runtime_data, datetime(2027, 11, 1, 8, tzinfo=dt_util.get_default_time_zone()))
    assert not any("beoordeling" in m for m in messages)

    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(DOMAIN, "review_plant", {"plant": "Onbekend", "rating": 3}, blocking=True)


def _day(i: int, low: float, high: float, rain: float) -> ForecastDay:
    return ForecastDay(date(2027, 4, 10 + i), "sunny", high, low, rain, None)


def test_best_days_prefers_dry_day_before_light_rain() -> None:
    """Sowing and feeding go best on a mild dry day just before light rain."""
    weather = GardenWeather(
        "sunny", 14,
        [_day(0, 1, 10, 0), _day(1, 6, 16, 0), _day(2, 7, 15, 4), _day(3, 8, 14, 9), _day(4, 6, 13, 0), _day(5, 5, 12, 0)],
    )
    tasks = {t["task"]: t for t in best_days(weather)}
    assert tasks["sow"]["date"] == "2027-04-11" and tasks["sow"]["reason"] == "rain_after"
    assert tasks["fertilize"]["date"] == "2027-04-11"  # today is fine too, but tomorrow has rain after it
    assert tasks["water"] == {"task": "water", "date": "2027-04-12", "reason": "rain_coming", "condition": "sunny"}


def test_best_days_none_when_too_cold_or_wet() -> None:
    """With frost or rain every day there is no good sowing day."""
    weather = GardenWeather("rainy", 3, [_day(i, -2, 5, 8) for i in range(6)])
    tasks = {t["task"]: t for t in best_days(weather)}
    assert tasks["sow"]["date"] is None and tasks["sow"]["reason"] == "none"
    assert tasks["fertilize"]["date"] is None
    assert tasks["water"]["reason"] == "rain_coming"
    hot = GardenWeather("sunny", 27, [_day(i, 15, 29, 0) for i in range(6)])
    water = {t["task"]: t for t in best_days(hot)}["water"]
    assert water["reason"] == "hot" and water["date"] == "2027-04-10"
    assert best_days(None) == []


async def test_weather_sensor_has_best_days(hass: HomeAssistant, entry) -> None:
    """The weather sensor carries the best days for the card."""
    attrs = hass.states.get("sensor.moestuin_weather_today").attributes
    assert [t["task"] for t in attrs["best_days"]] == ["sow", "fertilize", "water"]
