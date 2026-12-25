"""Tests for the season review and the weather for garden tasks."""

from datetime import date, datetime, timedelta

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError
from homeassistant.util import dt as dt_util

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.coordinator import ForecastDay, GardenWeather
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import Bed, Garden, GardenPlant
from custom_components.moestuin.notifications import build_messages
from custom_components.moestuin.task_weather import best_days
from custom_components.moestuin.water import bed_water_status

CROPS = CropDatabase.load()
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
    """The weather sensor carries the best days for the card, for what is in the garden."""
    def shown() -> list[str]:
        return [t["task"] for t in hass.states.get("sensor.moestuin_weather_today").attributes["best_days"]]

    # Nothing in the garden yet: nothing to feed or water.
    assert shown() == ["sow"]
    await hass.services.async_call(DOMAIN, "add_plant", {"crop": "tomaat"}, blocking=True)
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": "Tomaat", "action": "plant_out", "date": "2027-05-01"}, blocking=True
    )
    await hass.async_block_till_done()
    assert shown() == ["sow", "fertilize", "water"]


def _plant(crop: str, bed: str | None = None, **log: date) -> GardenPlant:
    plant = GardenPlant.from_crop(CROPS.get(crop), "nl")
    plant.uid = crop
    plant.bed_id = bed
    for action, day in log.items():
        plant.add_log(action, day)
    return plant


def _garden(hass: HomeAssistant, *plants: GardenPlant, beds: tuple[Bed, ...] = ()) -> Garden:
    garden = Garden(hass)
    garden._plants = {plant.uid: plant for plant in plants}
    garden._beds = {bed.id: bed for bed in beds}
    return garden


def _mild(start: date) -> GardenWeather:
    """Dry and mild all week: without a season, everything would be fine today."""
    return GardenWeather("sunny", 15, [ForecastDay(start + timedelta(days=i), "sunny", 15, 6, 0, None) for i in range(6)])


def _tasks(day: date, garden: Garden | None) -> list[str]:
    return [t["task"] for t in best_days(_mild(day), garden, day)]


async def test_no_advice_out_of_season(hass: HomeAssistant) -> None:
    """At the end of December there is nothing to sow, feed or water, however mild it is."""
    garden = _garden(
        hass,
        _plant("strawberry", "a", plant_out=date(2026, 4, 10)), _plant("kale", "a", plant_out=date(2026, 6, 10)), _plant("tomato"),
        beds=(Bed(id="a", name="A", last_watered="2026-10-01"),),
    )
    for day in (date(2026, 11, 15), date(2026, 12, 25), date(2027, 1, 20), date(2027, 2, 10)):
        assert _tasks(day, garden) == []
        assert _tasks(day, None) == []
        assert not bed_water_status(None, garden, garden.beds[0], _mild(day), day)["needs"]
    assert _tasks(date(2027, 5, 20), garden) == ["sow", "fertilize", "water"]


async def test_own_plant_extends_sowing_season(hass: HomeAssistant) -> None:
    """Garlic goes in the ground in October, so then there is a planting day for whoever grows it."""
    day = date(2026, 10, 10)
    assert "sow" not in _tasks(day, _garden(hass, _plant("tomato")))
    assert "sow" in _tasks(day, _garden(hass, _plant("garlic")))
    assert "sow" not in _tasks(day, _garden(hass, _plant("garlic", set_out=date(2026, 10, 2))))


async def test_feeding_waits_for_the_first_plant_that_is_due(hass: HomeAssistant) -> None:
    """The best feeding day is never before a plant needs it."""
    garden = _garden(hass, _plant("tomato", plant_out=date(2027, 5, 20)))
    assert "fertilize" not in _tasks(date(2027, 5, 24), garden)
    feed = {t["task"]: t for t in best_days(_mild(date(2027, 5, 31)), garden, date(2027, 5, 31))}["fertilize"]
    assert feed["date"] == "2027-06-03"


def test_missed_feed_moves_to_spring() -> None:
    """A feed that was missed is overdue in September, but not advised in winter."""
    plant = _plant("strawberry", plant_out=date(2026, 5, 1))
    assert plant.next_fertilize(date(2026, 9, 20)) == date(2026, 5, 29)
    assert plant.next_fertilize(date(2026, 10, 2)) == date(2027, 4, 1)
    assert plant.next_fertilize(date(2026, 12, 25)) == date(2027, 4, 1)
    assert plant.next_fertilize(date(2027, 2, 1)) == date(2027, 4, 1)
