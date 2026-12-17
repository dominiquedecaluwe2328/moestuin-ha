"""Warnings only for plants that are outside in this season."""

from datetime import UTC, date, datetime
from unittest.mock import AsyncMock, patch

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.util import dt as dt_util

from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import GardenPlant, outdoor_months
from custom_components.moestuin.notifications import build_messages

from .conftest import make_forecast

FROST = "binary_sensor.moestuin_night_frost"
WATER = "binary_sensor.moestuin_watering_needed"
PESTS = "sensor.moestuin_pests_and_diseases_this_month"
DECEMBER = datetime(2026, 12, 17, 12, tzinfo=UTC)
APRIL = datetime(2027, 4, 25, 12, tzinfo=UTC)
WINTER = {12, 1, 2}


@pytest.fixture(autouse=True)
def no_photos():
    """Skip the photo lookup for the plants in these tests."""
    with patch("custom_components.moestuin.data.async_find_photo", AsyncMock(return_value=(None, None))):
        yield


def _crop_months(crop) -> set[int]:
    return outdoor_months(list(crop.sow_outdoors), list(crop.plant_out), list(crop.harvest))


def test_outdoor_months() -> None:
    """From sowing or planting out up to the last harvest, also across the new year."""
    crops = CropDatabase.load()
    assert _crop_months(crops.get("basil")) == {5, 6, 7, 8, 9}
    assert _crop_months(crops.get("courgette")) == {5, 6, 7, 8, 9, 10}
    assert 12 in _crop_months(crops.get("garlic")) and 8 not in _crop_months(crops.get("garlic"))
    assert 12 in _crop_months(crops.get("kale"))
    # Sprouts are grown indoors: never outside.
    assert _crop_months(crops.get("alfalfa")) == set()


def test_every_crop_has_a_sensible_season() -> None:
    """Checked for all vegetables and herbs: tender crops are never outside in winter."""
    crops = CropDatabase.load()
    for crop in crops.crops:
        months = _crop_months(crop)
        if crop.min_temp_c > 0:
            assert not months & WINTER, crop.id
        if crop.min_temp_c >= 10:
            assert months <= {5, 6, 7, 8, 9, 10}, crop.id
        if crop.sow_outdoors or crop.plant_out:
            assert months, crop.id


def test_plant_in_season() -> None:
    """A hand-added plant without calendar counts as outside from April to October."""
    plant = GardenPlant(uid="x", name="Yacon", source="manual")
    assert plant.in_season(date(2027, 6, 1))
    assert not plant.in_season(date(2027, 12, 1))
    plant.harvested = True
    assert not plant.in_season(date(2027, 6, 1))


@pytest.fixture
def december(fixed_today):
    """Start the test in December, before the integration is set up."""
    fixed_today.move_to(DECEMBER)


@pytest.fixture
def april(fixed_today):
    """Start the test in late April, before the integration is set up."""
    fixed_today.move_to(APRIL)


async def _add(hass: HomeAssistant, *names: str) -> None:
    for name in names:
        await hass.services.async_call(
            "todo", "add_item", {"item": name},
            target={"entity_id": "todo.moestuin_my_garden"}, blocking=True,
        )


@pytest.mark.parametrize(
    "forecast",
    [{"forecast": make_forecast([-3, -4, -2, 0, 1, 1], [3] * 6, [0] * 6, DECEMBER)}],
)
async def test_no_cover_tip_in_winter(hass: HomeAssistant, december, entry) -> None:
    """Basil, courgette and cucumber on the list in December: no frost or cover tip."""
    await _add(hass, "Basilicum", "Courgette", "Komkommer", "Boerenkool", "Sla")
    state = hass.states.get(FROST)
    assert state.state == "off"
    assert state.attributes["plants_at_risk"] == []
    messages = build_messages(entry.runtime_data, dt_util.now())
    assert not any("nachtvorst" in m for m in messages)
    assert hass.states.get(PESTS).attributes["active"] == []


@pytest.mark.parametrize(
    "forecast",
    [{"forecast": make_forecast([-8, -9, -6, -2, 1, 1], [0] * 6, [0] * 6, DECEMBER)}],
)
async def test_hardy_plant_outside_in_winter(hass: HomeAssistant, december, entry) -> None:
    """A bay laurel stands outside all year and gets a warning in severe frost."""
    await _add(hass, "Laurier", "Basilicum")
    state = hass.states.get(FROST)
    assert state.state == "on"
    assert state.attributes["plants_at_risk"] == ["Laurier"]


@pytest.mark.parametrize(
    "forecast",
    [{"forecast": make_forecast([4, -1, 5, 5, 5, 5], [12] * 6, [0] * 6, APRIL)}],
)
async def test_early_planting_from_the_diary(hass: HomeAssistant, april, entry) -> None:
    """Basil planted out early (in the diary) still gets its frost warning in April."""
    await _add(hass, "Basilicum", "Courgette")
    data = entry.runtime_data
    basil = data.garden.find("Basilicum")
    basil.add_log("plant_out", date(2027, 4, 20))
    await data.garden.async_update(basil)
    await hass.async_block_till_done()
    state = hass.states.get(FROST)
    assert state.state == "on"
    assert state.attributes["plants_at_risk"] == ["Basilicum"]
