"""Tests for the activity calendar."""

from datetime import UTC, date, datetime
import json
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest

from homeassistant.core import HomeAssistant

from custom_components.moestuin.activities import CATEGORIES, ActivityCalendar, activities
from custom_components.moestuin.climate import ZONES, feed_season
from custom_components.moestuin.const import DOMAIN, LANGUAGES
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import Garden, GardenPlant
from custom_components.moestuin.jobs import Jobs
from custom_components.moestuin.year_plan import YearPlans, Yields

DECEMBER = datetime(2026, 12, 25, 12, tzinfo=UTC)
CALENDAR = "calendar.moestuin_activity_calendar"
JOBS = Jobs.load()


@pytest.fixture(autouse=True)
def no_photos():
    """Skip the photo lookup for the plants in these tests."""
    with patch("custom_components.moestuin.data.async_find_photo", AsyncMock(return_value=(None, None))):
        yield


@pytest.fixture
def december(fixed_today):
    """Start the test in December, before the integration is set up."""
    fixed_today.move_to(DECEMBER)


async def add(hass: HomeAssistant, crop: str, **data) -> dict:
    """Add a plant to the garden."""
    return await hass.services.async_call(DOMAIN, "add_plant", {"crop": crop, **data}, blocking=True, return_response=True)


def when(hass: HomeAssistant, entry, name: str | None = None, today: date = date(2027, 5, 15)) -> dict[str, list[int]]:
    """Return the months of every job, for one plant."""
    found: dict[str, list[int]] = {}
    for month in activities(hass, entry.runtime_data, today, "en")["months"]:
        for job in month["jobs"]:
            if name is None or any(plant["name"] == name for plant in job["plants"]):
                found.setdefault(job["job"], []).append(month["month"])
    return found


def item(hass: HomeAssistant, entry, job: str, name: str, index: int = 0) -> dict:
    """Return one plant of a job, `index` months from now."""
    month = activities(hass, entry.runtime_data, date(2027, 5, 15), "en")["months"][index]
    plants = next(j["plants"] for j in month["jobs"] if j["job"] == job)
    return next(plant for plant in plants if plant["name"] == name)


def test_job_list() -> None:
    """Every job has a category and texts in all languages, and rules for plants that exist."""
    crops = CropDatabase.load()
    for job_id, job in JOBS.jobs.items():
        assert job["category"] in CATEGORIES, job_id
        for key in ("title", "tip"):
            assert set(job[key]) == set(LANGUAGES) and all(job[key].values()), job_id
        for rule in job.get("rules", ()):
            assert all(crops.get(crop_id) for crop_id in rule["crops"]), job_id
            assert "season" not in rule or rule["season"] in JOBS.seasons, job_id
        assert job.get("general", "weeding") in JOBS.seasons
    for crop_id in JOBS.quick | JOBS.no_thinning | JOBS.no_pricking_out:
        assert crops.get(crop_id), crop_id
    for season in JOBS.seasons.values():
        assert set(season) == set(ZONES)


async def test_empty_garden(hass: HomeAssistant, entry) -> None:
    """Without plants there is nothing to do, also no weeding."""
    result = activities(hass, entry.runtime_data, date(2027, 5, 15), "nl")
    assert [m["month"] for m in result["months"]] == [5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4]
    assert not any(month["jobs"] for month in result["months"])


async def test_not_started(hass: HomeAssistant, december, entry) -> None:
    """A plant that is not started shows its whole year, but nothing in December."""
    await add(hass, "Wortel")
    found = when(hass, entry, "Wortel", DECEMBER.date())
    assert found["sow_outdoors"] == [3, 4, 5, 6, 7]
    assert found["thin"] == [4, 5, 6, 7, 8]
    assert found["harvest"] == [6, 7, 8, 9, 10, 11]
    assert set(found["fertilize"]) <= {4, 5, 6, 7, 8, 9}
    assert set(found["water"]) <= {4, 5, 6, 7, 8, 9, 10}
    assert "sow_indoors" not in found and "plant_out" not in found
    everything = when(hass, entry, None, DECEMBER.date())
    assert not any(12 in months for months in everything.values())


async def test_sown_outdoors(hass: HomeAssistant, entry) -> None:
    """Once sown, only what is left to do stays: thin after some weeks, then harvest."""
    await add(hass, "Wortel", planted_on="2027-04-25", action="sow_outdoors")
    found = when(hass, entry, "Wortel")
    assert "sow_outdoors" not in found
    assert found["thin"] == [5, 6]
    assert item(hass, entry, "thin", "Wortel")["spacing_cm"] == 5
    assert min(found["harvest"]) >= 7 and max(found["harvest"]) == 11


async def test_raised_indoors(hass: HomeAssistant, entry) -> None:
    """Tomatoes are pricked out, planted, supported and relieved of side shoots, but never thinned."""
    await add(hass, "Tomaat", planted_on="2027-04-20", action="sow_indoors")
    found = when(hass, entry, "Tomaat")
    assert found["prick_out"] == [5]
    assert found["plant_out"] == [5, 6]
    assert "thin" not in found and "sow_indoors" not in found
    assert found["side_shoots"][0] >= 6
    assert found["harvest"][-1] == 10


async def test_potatoes(hass: HomeAssistant, december, entry) -> None:
    """Potatoes are chitted, set out and earthed up."""
    await add(hass, "Aardappel")
    found = when(hass, entry, "Aardappel", DECEMBER.date())
    assert found["chit"] == [2, 3]
    assert found["set_out"] == [4, 5]
    assert found["earth_up"] == [5, 6, 7]
    assert "plant_out" not in found and "thin" not in found


async def test_cuttings_of_perennials(hass: HomeAssistant, entry) -> None:
    """Perennials stay, so cuttings and dividing return; young plants are not divided yet."""
    await add(hass, "Rozemarijn", planted_on="2025-05-01", action="plant_out")
    await add(hass, "Bieslook", planted_on="2024-04-01", action="plant_out")
    await add(hass, "Munt", planted_on="2027-04-20", action="plant_out")
    assert when(hass, entry, "Rozemarijn")["cuttings_semi"] == [8, 9]
    assert "plant_out" not in when(hass, entry, "Rozemarijn")
    assert when(hass, entry, "Bieslook")["divide"] == [3]
    assert when(hass, entry, "Munt")["cuttings_soft"] == [6]
    assert "divide" not in when(hass, entry, "Munt")


async def test_feeding_dates(hass: HomeAssistant, entry) -> None:
    """Feeding shows the same days as the feeding schedule, and what is overdue is due now."""
    await add(hass, "Prei", planted_on="2027-04-10", action="plant_out")
    now = item(hass, entry, "fertilize", "Prei")
    assert now["dates"] == ["2027-05-15", "2027-05-29"]  # missed since 24 April
    assert now["due"] and now["every_days"] == 14
    assert not item(hass, entry, "fertilize", "Prei", 1)["due"]
    await hass.services.async_call(DOMAIN, "log_action", {"plant": "Prei", "action": "fertilize"}, blocking=True)
    plant = entry.runtime_data.garden.plants[0]
    now = item(hass, entry, "fertilize", "Prei")
    assert now["dates"] == [plant.next_fertilize().isoformat()] == ["2027-05-29"]
    assert not now["due"]


async def test_one_season(hass: HomeAssistant, entry) -> None:
    """Leek that can still be planted this summer is not sown again next spring."""
    await add(hass, "Prei")
    found = when(hass, entry, "Prei")
    assert found["plant_out"] == [6, 7]
    assert "sow_outdoors" not in found and "sow_indoors" not in found


async def test_done(hass: HomeAssistant, entry) -> None:
    """A finished job gets a tick this month and does not come back next month."""
    plant = await add(hass, "Wortel", planted_on="2027-04-25", action="sow_outdoors")
    await hass.services.async_call(DOMAIN, "log_action", {"plant": plant["uid"], "action": "thin"}, blocking=True)
    assert item(hass, entry, "thin", "Wortel")["done"]
    assert when(hass, entry, "Wortel")["thin"] == [5]
    await hass.services.async_call(
        DOMAIN, "log_action", {"plant": plant["uid"], "action": "care", "job": "net"}, blocking=True
    )
    assert item(hass, entry, "net", "Wortel")["done"]
    # Caring for a plant says nothing about when it was planted.
    assert entry.runtime_data.garden.plants[0].planted_on == "2027-04-25"


async def test_harvested_plants_are_gone(hass: HomeAssistant, entry) -> None:
    """A plant that was cleared away has no jobs left."""
    await add(hass, "Wortel", planted_on="2027-04-25", action="sow_outdoors")
    entry.runtime_data.garden.plants[0].harvested = True
    assert when(hass, entry) == {}


async def test_year_plan(hass: HomeAssistant, december, entry) -> None:
    """Crops of the year plan are shown in the months of the plan, until they are started."""
    await hass.services.async_call(DOMAIN, "make_year_plan", {"crops": ["Tomaat"], "year": 2027}, blocking=True)
    plan = entry.runtime_data.year_plans.get(2027)
    found = when(hass, entry, "Tomaat", DECEMBER.date())
    assert found["plant_out"] == [block.ground_month for block in plan.blocks]
    for month in activities(hass, entry.runtime_data, DECEMBER.date(), "nl")["months"]:
        for job in month["jobs"]:
            assert all(p["block_id"] and p["uid"] is None for p in job["plants"])
    # On the garden list as well: not twice.
    await add(hass, "Tomaat")
    for month in activities(hass, entry.runtime_data, DECEMBER.date(), "nl")["months"]:
        for job in month["jobs"]:
            assert len(job["plants"]) <= 1


async def test_year_plan_in_the_far_south(hass: HomeAssistant, fixed_today, entry) -> None:
    """Where the garden year begins in August, the jobs are still in the months of the plan."""
    fixed_today.move_to(datetime(2027, 8, 5, 12, tzinfo=UTC))
    hass.config_entries.async_update_entry(entry, options={**entry.options, "climate": "warm"})
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    await hass.services.async_call(DOMAIN, "make_year_plan", {"crops": ["Wortel"], "year": 2027}, blocking=True)
    data = entry.runtime_data
    found = when(hass, entry, "Wortel", date(2027, 8, 5))
    assert found["sow_outdoors"]
    assert set(found["sow_outdoors"]) <= set(data.crops.get("carrot").sow_outdoors)
    assert set(found["harvest"]) <= set(data.crops.get("carrot").harvest)


async def test_own_plant_without_calendar(hass: HomeAssistant, entry) -> None:
    """A plant Moestuin knows nothing about still needs water in the growing season."""
    garden = entry.runtime_data.garden
    plant = GardenPlant(uid="x", name="Yacon van oma", source="manual")
    plant.add_log("plant_out", date(2027, 5, 1))
    await garden.async_add(plant)
    assert when(hass, entry, "Yacon van oma")["water"] == [5, 6, 7, 8, 9, 10]
    garden.zone = entry.runtime_data.crops.zone = "tropical"
    assert len(when(hass, entry, "Yacon van oma")["water"]) == 12


@pytest.mark.parametrize("zone", ZONES)
@pytest.mark.parametrize("today", [date(2026, 12, 25), date(2027, 2, 10), date(2027, 8, 1)])
async def test_every_plant_in_every_climate(hass: HomeAssistant, zone: str, today: date, freezer) -> None:
    """Checked for every plant: jobs only in months in which they make sense."""
    freezer.move_to(datetime(today.year, today.month, today.day, 12, tzinfo=UTC))
    crops = CropDatabase.load(zone=zone)
    garden = Garden(hass)
    garden.zone = zone
    for crop in crops.all_crops:
        plant = GardenPlant.from_crop(crop, "en")
        plant.uid = crop.id
        garden._keep(plant)

    class Data:
        language = "en"

    data = Data()
    data.crops, data.garden, data.year_plans = crops, garden, YearPlans(hass, Yields.load())
    months = ActivityCalendar(data, JOBS, today).build()
    assert len(months) == 12
    seen = set()
    for month in months:
        for job in month["jobs"]:
            for found in job["plants"]:
                crop = crops.get(found["uid"])
                own = {"set_out": crop.plant_out, "dig_in": crop.harvest}.get(job["job"])
                if job["job"] in ("sow_indoors", "sow_outdoors", "plant_out", "harvest"):
                    own = crop.months(job["job"])
                if job["job"] == "fertilize":
                    own = feed_season(zone)
                assert own is None or month["month"] in own, (crop.id, job["job"], month["month"])
                assert not found["done"] and not found["due"]
                seen.add(crop.id)
    outside = {crop.id for crop in crops.all_crops if crop.sow_outdoors or crop.plant_out}
    assert outside <= seen


async def test_calendar_entity(hass: HomeAssistant, entry) -> None:
    """Home Assistant has the activities as a calendar too."""
    await add(hass, "Wortel", planted_on="2027-04-25", action="sow_outdoors")
    response = await hass.services.async_call(
        "calendar", "get_events",
        {"entity_id": CALENDAR, "start_date_time": "2027-05-01 00:00:00", "end_date_time": "2027-07-01 00:00:00"},
        blocking=True, return_response=True,
    )
    summaries = [event["summary"] for event in response[CALENDAR]["events"]]
    assert "Uitdunnen: Wortel" in summaries
    assert "Wieden en schoffelen" in summaries
    assert hass.states.get(CALENDAR).state == "on"


async def test_websocket(hass: HomeAssistant, hass_ws_client, entry) -> None:
    """The card reads the calendar over the websocket, in its own language."""
    await add(hass, "Wortel")
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "moestuin/activities", "language": "de"})
    result = (await client.receive_json())["result"]
    assert result["jobs"]["thin"] == {
        "category": "thin", "title": "Ausdünnen", "tip": JOBS.jobs["thin"]["tip"]["de"], "action": "thin",
    }
    assert result["jobs"]["earth_up"]["action"] == "care"
    assert result["jobs"]["cuttings_soft"]["action"] == "cuttings"
    assert result["months"][0]["month"] == 5
    assert result["zone"] == "temperate"


def test_no_months_in_tips() -> None:
    """A tip is the same in every climate, so it names no month."""
    names = json.loads((Path(__file__).parent / "../custom_components/moestuin/data/activities.json").read_text())
    for job in names["jobs"].values():
        for word in ("January", "February", "March", "April", "June", "July", "August", "September", "October"):
            assert word not in job["tip"]["en"]
