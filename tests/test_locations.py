"""Beds in a greenhouse, a cold frame or a pot."""

from datetime import UTC, date, datetime
from unittest.mock import AsyncMock, patch

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.moestuin.calendar import month_events
from custom_components.moestuin.const import ACTIONS, DOMAIN
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import outdoor_months
from custom_components.moestuin.locations import LOCATIONS, OPEN, place_months, too_cold
from custom_components.moestuin.notifications import build_messages

from .conftest import make_forecast

GARDEN = "sensor.moestuin_my_garden"
FROST = "binary_sensor.moestuin_night_frost"
APRIL = datetime(2027, 4, 1, 12, tzinfo=UTC)
DECEMBER = datetime(2026, 12, 17, 12, tzinfo=UTC)


@pytest.fixture(autouse=True)
def no_photos():
    """Skip the photo lookup."""
    with patch("custom_components.moestuin.data.async_find_photo", AsyncMock(return_value=(None, None))):
        yield


@pytest.fixture
def april(fixed_today):
    """Start on 1 April."""
    fixed_today.move_to(APRIL)


@pytest.fixture
def december(fixed_today):
    """Start in December."""
    fixed_today.move_to(DECEMBER)


async def _bed(hass: HomeAssistant, location: str, *crops: str, **extra) -> dict:
    bed = await hass.services.async_call(
        DOMAIN, "save_bed", {"location": location, **extra}, blocking=True, return_response=True
    )
    for crop in crops:
        await hass.services.async_call(DOMAIN, "add_plant", {"crop": crop, "bed": bed["id"]}, blocking=True)
    await hass.async_block_till_done()
    return bed


def _water(hass: HomeAssistant, bed: dict) -> dict:
    return next(b for b in hass.states.get(GARDEN).attributes["beds"] if b["id"] == bed["id"])["water"]


def _months(crop_id: str, location: str) -> dict[str, list[int]]:
    crop = CropDatabase.load().get(crop_id)
    return place_months({a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, location)


def test_calendar_per_place() -> None:
    """A greenhouse starts a month earlier; a cold frame only for hardy crops; a pot not at all."""
    assert _months("tomato", "open")["plant_out"] == [5, 6]
    assert _months("tomato", "greenhouse")["plant_out"] == [4, 5, 6]
    assert _months("tomato", "greenhouse")["harvest"] == [6, 7, 8, 9, 10]
    for place in ("cold_frame", "pot"):
        assert _months("tomato", place) == _months("tomato", "open")
    assert _months("lettuce", "cold_frame")["sow_outdoors"] == [2, 3, 4, 5, 6, 7, 8, 9]
    assert _months("lettuce", "cold_frame")["harvest"][-1] == 11
    # Harvest across the new year keeps its months.
    assert _months("kale", "greenhouse")["harvest"] == _months("kale", "open")["harvest"]


def test_all_crops_stay_sensible() -> None:
    """No place drops a month, and tender crops never stand in an unheated greenhouse in winter."""
    for crop in CropDatabase.load().crops:
        base = {a: crop.months(a) for a in ACTIONS}
        for place in LOCATIONS:
            months = place_months(base, crop.min_temp_c, place)
            for action in ACTIONS:
                assert set(base[action]) <= set(months[action]), (crop.id, place)
            if crop.min_temp_c > 0:
                assert not {12, 1, 2} & outdoor_months(
                    months["sow_outdoors"], months["plant_out"], months["harvest"]
                ), (crop.id, place)


def test_too_cold() -> None:
    """Glass keeps some cold out, a pot freezes sooner."""
    assert too_cold(8, 10, OPEN)
    assert not too_cold(8, 10, "greenhouse")
    assert not too_cold(-3, -5, OPEN)
    assert too_cold(-3, -5, "pot")
    assert not too_cold(1, -2, "pot")


async def test_new_beds_get_a_name_and_size(hass: HomeAssistant, entry) -> None:
    """A new greenhouse or pot has a fitting name and size; the place can be changed later."""
    first = await _bed(hass, "greenhouse")
    second = await _bed(hass, "greenhouse")
    pot = await _bed(hass, "pot", name="Aardbeienpot")
    assert (first["name"], second["name"], pot["name"]) == ("Kas", "Kas 2", "Aardbeienpot")
    assert (pot["width"], pot["length"]) == (50, 50)
    changed = await hass.services.async_call(
        DOMAIN, "save_bed", {"bed_id": pot["id"], "location": "open"}, blocking=True, return_response=True
    )
    assert (changed["location"], changed["name"], changed["width"]) == ("open", "Aardbeienpot", 50)


async def test_beds_from_before_stay_open_ground(hass: HomeAssistant, hass_storage, entry) -> None:
    """Beds saved by an older version have no place and count as open ground."""
    from custom_components.moestuin.garden import STORAGE_KEY, Garden

    hass_storage[STORAGE_KEY] = {"version": 1, "key": STORAGE_KEY, "data": {"beds": [{"id": "a", "name": "Bed 1"}]}}
    garden = Garden(hass)
    await garden.async_load()
    assert garden.beds[0].location == OPEN


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([8, 8, 9, 12, 12, 12], [22] * 6, [0] * 6)}])
async def test_cold_night_not_for_the_greenhouse(hass: HomeAssistant, entry) -> None:
    """8 °C is too cold for tomatoes outside, not for those in the greenhouse."""
    await _bed(hass, "greenhouse", "Tomaat")
    assert hass.states.get(FROST).state == "off"
    await _bed(hass, "open", "Tomaat")
    state = hass.states.get(FROST)
    assert state.state == "on"
    assert state.attributes["plants_at_risk"] == ["Tomaat"]
    assert state.attributes["advice"] == []


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([-1, 3, 9, 12, 12, 12], [14] * 6, [0] * 6)}])
async def test_frost_message_per_place(hass: HomeAssistant, entry, separate_messages) -> None:
    """The message says what to do in the greenhouse and with pots."""
    await _bed(hass, "greenhouse", "Tomaat")
    await _bed(hass, "pot", "Basilicum")
    message = next(m for m in build_messages(entry.runtime_data, dt_util.now()) if "nachtvorst" in m)
    assert "Dek gevoelige planten af" not in message
    assert "In de kas: leg vliesdoek over Tomaat" in message
    assert "In pot: zet Basilicum binnen" in message
    await _bed(hass, "open", "Courgette")
    message = next(m for m in build_messages(entry.runtime_data, dt_util.now()) if "nachtvorst" in m)
    assert "Dek gevoelige planten af: Courgette." in message


@pytest.mark.parametrize(
    "forecast", [{"forecast": make_forecast([-8, -9, -9, -9, -9, -9], [0] * 6, [0] * 6, DECEMBER)}]
)
async def test_tender_greenhouse_plants_quiet_in_winter(hass: HomeAssistant, december, entry) -> None:
    """Tomatoes on the list for the greenhouse give no warnings in December."""
    bed = await _bed(hass, "greenhouse", "Tomaat")
    assert hass.states.get(FROST).attributes["plants_at_risk"] == []
    assert _water(hass, bed)["needs"] is False
    assert build_messages(entry.runtime_data, dt_util.now()) == []


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([12] * 6, [18] * 6, [9] * 6)}])
async def test_no_rain_in_the_greenhouse(hass: HomeAssistant, entry, freezer) -> None:
    """Rain counts outside, but not in a greenhouse or cold frame."""
    greenhouse = await _bed(hass, "greenhouse", "Tomaat")
    frame = await _bed(hass, "cold_frame", "Sla")
    outside = await _bed(hass, "open", "Sla")
    await entry.runtime_data.garden.async_record_rain(date(2027, 5, 15), 12)
    await hass.async_block_till_done()
    assert _water(hass, outside)["needs"] is False
    for bed in (greenhouse, frame):
        assert _water(hass, bed)["reason"] == "dry_inside"
        assert _water(hass, bed)["needs"] is True
    await hass.services.async_call(DOMAIN, "water_bed", {"bed": greenhouse["id"]}, blocking=True)
    assert _water(hass, greenhouse)["needs"] is False
    freezer.move_to(datetime(2027, 5, 18, 12, tzinfo=UTC))
    await entry.runtime_data.garden.async_record_rain(date(2027, 5, 18), 12)
    await hass.async_block_till_done()
    assert _water(hass, greenhouse)["dry_days"] == 3
    assert _water(hass, greenhouse)["needs"] is True
    assert _water(hass, outside)["needs"] is False


@pytest.mark.parametrize("forecast", [{"forecast": make_forecast([12] * 6, [23] * 6, [0] * 6)}])
async def test_pots_dry_out_sooner(hass: HomeAssistant, entry) -> None:
    """A day after watering, a pot needs water again in warm weather; a bed does not."""
    pot = await _bed(hass, "pot", "Sla")
    bed = await _bed(hass, "open", "Sla")
    for item in (pot, bed):
        await hass.services.async_call(
            DOMAIN, "water_bed", {"bed": item["id"], "date": date(2027, 5, 14)}, blocking=True
        )
    assert _water(hass, pot)["needs"] is True
    assert _water(hass, bed)["needs"] is False


async def test_calendar_and_overviews_in_april(hass: HomeAssistant, april, entry, separate_messages) -> None:
    """Tomatoes can go into the greenhouse in April; the overviews and message say so."""
    sensor = "sensor.moestuin_plant_out_this_month"
    assert hass.states.get(sensor).attributes["under_glass"] == {}
    bed = await _bed(hass, "greenhouse", "Tomaat")
    state = hass.states.get(sensor)
    assert "Tomaat" not in state.attributes["crops"]
    assert "Tomaat" in state.attributes["under_glass"]["greenhouse"]
    assert state.attributes["my_plants_under_glass"] == ["Tomaat (in de kas)"]

    attrs = hass.states.get(GARDEN).attributes
    assert attrs["plants"][0]["months"]["plant_out"] == [4, 5, 6]
    assert attrs["plants"][0]["location"] == "greenhouse"
    data = entry.runtime_data
    event = next(e for e in month_events(data, 2027, 4) if e.uid.startswith("plant_out"))
    assert "Tomaat (in de kas)" in event.summary
    monthly = next(m for m in build_messages(data, dt_util.now()) if "Deze maand" in m)
    assert "In je kas kun je nu ook al zaaien of planten:" in monthly

    # Back to open ground: the normal calendar again.
    await hass.services.async_call(DOMAIN, "save_bed", {"bed_id": bed["id"], "location": "open"}, blocking=True)
    await hass.async_block_till_done()
    assert hass.states.get(GARDEN).attributes["plants"][0]["months"]["plant_out"] == [5, 6]
    assert hass.states.get(sensor).attributes["under_glass"] == {}
