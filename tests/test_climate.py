"""Tests for the climate zones."""

from datetime import date

import pytest

from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant

from custom_components.moestuin.climate import (
    AMERICAN_PLACES,
    AUTO,
    CONF_CLIMATE,
    CONTINENTAL,
    COOL,
    MILD,
    NORDIC,
    TEMPERATE,
    TROPICAL,
    TURNED_AROUND,
    WARM,
    ZONES,
    detect_zone,
    feed_season,
    pest_months,
    review_months,
    season_start,
    water_season,
    zone_for,
    zone_months,
)
from custom_components.moestuin.const import ACTIONS
from custom_components.moestuin.coordinator import parse_forecast
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import Bed, Garden, GardenPlant, outdoor_months
from custom_components.moestuin.guide import guide_plant
from custom_components.moestuin.locations import place_months
from custom_components.moestuin.tips import Tips
from custom_components.moestuin.year_plan import YearPlans, Yields, default_year, describe_plan, make_plan, move_block

DATABASES = {zone: CropDatabase.load(zone=zone) for zone in ZONES}
YIELDS = Yields.load()


@pytest.mark.parametrize(
    ("place", "zone"),
    [
        ((52.37, 4.9, 0), TEMPERATE),  # Amsterdam
        ((50.88, 5.98, 200), TEMPERATE),  # Heerlen, the highest part of the Netherlands
        ((51.05, 3.72, 10), TEMPERATE),  # Ghent
        ((50.42, 6.02, 480), TEMPERATE),  # Malmedy, Belgian Ardennes
        ((51.75, -1.26, 60), TEMPERATE),  # Oxford
        ((53.48, -2.24, 40), TEMPERATE),  # Manchester
        ((53.26, -1.91, 310), COOL),  # Buxton, on high ground
        ((56.46, -2.97, 20), COOL),  # Dundee
        ((54.6, -5.93, 10), COOL),  # Belfast
        ((44.84, -0.58, 10), TEMPERATE),  # Bordeaux
        ((43.3, 5.37, 20), MILD),  # Marseille
        ((44.9, 6.64, 1300), COOL),  # Briancon
        ((48.14, 11.58, 520), CONTINENTAL),  # Munich
        ((52.52, 13.4, 40), CONTINENTAL),  # Berlin
        ((50.94, 6.96, 50), TEMPERATE),  # Cologne
        ((47.8, 8.0, 900), COOL),  # Black Forest
        ((50.06, 19.94, 220), CONTINENTAL),  # Krakow
        ((55.6, 13.0, 10), COOL),  # Malmo
        ((66.0, 24.1, 10), NORDIC),  # Haparanda
        ((37.4, -6.1, 10), WARM),  # Seville
        ((37.2, -3.6, 740), TEMPERATE),  # Granada, high up
        ((40.71, -74.0, 10), CONTINENTAL),  # New York
        ((47.6, -122.2, 30), TEMPERATE),  # Seattle
        ((39.74, -104.99, 1600), CONTINENTAL),  # Denver, high but no higher than its surroundings
        ((39.6, -106.0, 2770), COOL),  # the mountains above Denver
        ((51.05, -114.07, 1045), NORDIC),  # Calgary
        ((35.23, -80.84, 230), MILD),  # Charlotte
        ((30.27, -97.74, 150), MILD),  # Austin
        ((29.76, -95.37, 15), WARM),  # Houston
        ((25.76, -80.19, None), TROPICAL),  # Miami, height unknown
        ((21.0, -156.0, 1100), WARM),  # upcountry Maui
        ((-33.9, 151.2, 20), TEMPERATE),  # Sydney: unknown, so nothing changes
        ((None, None, None), TEMPERATE),
    ],
)
def test_zone_for(place, zone) -> None:
    """The zone follows from the location and the height."""
    assert zone_for(*place) == zone


def test_the_lowlands_keep_their_calendar() -> None:
    """Gardens in the Netherlands and Belgium get the calendars as they are in the data files."""
    tomato = DATABASES[TEMPERATE].get("tomato")
    assert (tomato.sow_indoors, tomato.plant_out, tomato.harvest) == ((3, 4), (5, 6), (7, 8, 9, 10))
    assert "half mei" in DATABASES[TEMPERATE].get("cucumber").tips["care"]["nl"]


@pytest.mark.parametrize(
    ("zone", "crop", "action", "months"),
    [
        (COOL, "tomato", "plant_out", (6,)),
        (COOL, "courgette", "sow_outdoors", (6,)),
        (COOL, "radish", "sow_outdoors", (4, 5, 6, 7, 8)),
        (COOL, "potato", "plant_out", (4, 5)),
        (COOL, "onion", "harvest", (8, 9)),
        (MILD, "tomato", "plant_out", (4, 5, 6)),
        (MILD, "pea", "sow_outdoors", (2, 3, 4, 5, 6)),
        (MILD, "endive", "sow_outdoors", (6, 7)),  # sown earlier it bolts
        (MILD, "broccoli", "plant_out", (4, 5, 6, 7, 8, 9)),  # again in late summer
        (NORDIC, "tomato", "plant_out", (6,)),
        (NORDIC, "carrot", "sow_outdoors", (5, 6, 7)),
        (NORDIC, "kale", "harvest", (10,)),  # before the ground freezes
        (NORDIC, "garlic", "plant_out", (9, 10)),
        (WARM, "tomato", "plant_out", (3, 4)),
        (WARM, "lettuce", "harvest", (1, 2, 3, 4, 5, 11, 12)),
        (WARM, "pea", "sow_outdoors", (1, 2, 10, 11, 12)),
        (TROPICAL, "tomato", "plant_out", (1, 9, 10, 11, 12)),
        (TROPICAL, "carrot", "sow_outdoors", (1, 2, 3, 9, 10, 11, 12)),
        (CONTINENTAL, "tomato", "plant_out", (5, 6)),
        (CONTINENTAL, "broad_bean", "sow_outdoors", (3, 4)),
        (CONTINENTAL, "parsnip", "harvest", (10, 11, 12)),
        (CONTINENTAL, "chicory", "harvest", (1, 2, 3, 11, 12)),  # forced indoors
    ],
)
def test_calendar_per_zone(zone, crop, action, months) -> None:
    """The calendar moves with the climate."""
    assert DATABASES[zone].get(crop).months(action) == months


@pytest.mark.parametrize("zone", ZONES)
def test_every_crop_keeps_its_actions(zone) -> None:
    """A climate never adds or takes away a way to grow a crop, and frost-tender crops stay in until it is safe."""
    first = {COOL: 6, NORDIC: 6, MILD: 4, WARM: 3, TROPICAL: 1}.get(zone, 5)
    for crop in DATABASES[TEMPERATE].all_crops:
        moved = DATABASES[zone].get(crop.id)
        for action in ACTIONS:
            months = moved.months(action)
            assert bool(months) == bool(crop.months(action)), (crop.id, action)
            assert list(months) == sorted(set(months)) or zone == TEMPERATE, (crop.id, action)
            assert all(1 <= month <= 12 for month in months), (crop.id, action)
        if crop.min_temp_c >= 5 and crop.plant_out and min(crop.plant_out) >= 5:
            assert min(moved.plant_out) >= first, crop.id


def test_varieties_follow_their_crop() -> None:
    """Varieties with their own months are moved too."""
    base, cool = DATABASES[TEMPERATE], DATABASES[COOL]
    tomatoes = [v for v in base.varieties_of("tomato") if 5 in v.details.get("plant_out", [])]
    for variety in tomatoes:
        assert cool.variety(variety.id).details["plant_out"] == [6]
    assert len(cool.all_varieties) == len(base.all_varieties)


def test_leeks_stand_outside_all_winter() -> None:
    """Leeks that are not dug in January still get a warning for severe frost."""
    assert {1, 2} <= outdoor_months([4], [6, 7], [3, 9, 10, 11, 12])


@pytest.mark.parametrize("zone", ZONES)
def test_tips_per_zone(zone) -> None:
    """There is a tip in every month, and tomatoes go outside at the right moment."""
    tips = Tips.load()
    for month in range(1, 13):
        assert len(tips.for_month(month, "en", zone)) >= 2
    safe = {COOL: 6, NORDIC: 6, MILD: 4, WARM: 3, TROPICAL: 9}.get(zone, 5)
    for month in range(1, 13):
        go = any("beans" in tip and "can go outside" in tip for tip in tips.for_month(month, "en", zone))
        assert go == (month == safe)


@pytest.mark.parametrize("language", ["nl", "en"])
def test_growing_tips_per_zone(language) -> None:
    """The date after the last frost in the growing tips moves along."""
    for zone in (COOL, NORDIC, MILD, WARM, TROPICAL):
        for item in [*DATABASES[zone].all_crops, *DATABASES[zone].all_varieties]:
            for tip in item.tips.values():
                assert "half mei" not in tip[language] and "mid-May" not in tip[language], item.id
    assert "vanaf begin juni naar buiten" in DATABASES[COOL].get("cucumber").tips["care"]["nl"]


def test_weather_in_other_units() -> None:
    """Fahrenheit and inches are converted, so frost is recognised."""
    attributes = {"temperature": 50, "temperature_unit": "°F", "precipitation_unit": "in"}
    day = {"datetime": "2027-05-15T12:00:00+00:00", "temperature": 59, "templow": 30.2, "precipitation": 0.5}
    weather = parse_forecast(attributes, "sunny", [day])
    assert weather.temperature == 10
    assert (weather.today.high, weather.today.low, weather.today.precipitation) == (15, -1, 12.7)


async def test_choose_a_climate(hass: HomeAssistant, entry) -> None:
    """The climate is found from the location, until the user picks another one."""
    assert entry.runtime_data.crops.zone == TEMPERATE
    attributes = hass.states.get("sensor.moestuin_crop_database").attributes
    assert (attributes["climate"], attributes["climate_auto"]) == (TEMPERATE, True)

    result = await hass.config_entries.options.async_init(entry.entry_id)
    suggested = {str(key): key.default() for key in result["data_schema"].schema if callable(key.default)}
    assert suggested[CONF_CLIMATE] == AUTO
    hass.config_entries.async_update_entry(entry, options={CONF_CLIMATE: COOL})
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    attributes = hass.states.get("sensor.moestuin_crop_database").attributes
    assert (attributes["climate"], attributes["climate_auto"]) == (COOL, False)
    tomato = next(crop for crop in attributes["crops"] if crop["id"] == "tomato")
    assert tomato["months"]["plant_out"] == [6]


async def test_height_only_counts_near_home(hass: HomeAssistant) -> None:
    """Home Assistant knows the height of the house, not of a garden far away."""
    hass.config.latitude, hass.config.longitude, hass.config.elevation = 47.0, 9.0, 900
    assert detect_zone(hass, 47.0, 9.0) == COOL
    assert detect_zone(hass, 52.1, 5.1) == TEMPERATE


async def test_scottish_garden(hass: HomeAssistant, entry) -> None:
    """A garden near Edinburgh gets the cool calendar, also for plants that are already in it."""
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"}, target={"entity_id": "todo.moestuin_my_garden"}, blocking=True
    )
    data = {**entry.data, CONF_LATITUDE: 55.95, CONF_LONGITUDE: -3.19}
    hass.config_entries.async_update_entry(entry, data=data)
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    plant = hass.states.get("sensor.moestuin_my_garden").attributes["plants"][0]
    assert plant["months"]["plant_out"] == [6]


def test_cool_zone_takes_the_first_month() -> None:
    """A tender crop sown from May to August starts in June, whatever the order of the months in a set."""
    assert zone_months({"sow_outdoors": [5, 6, 7, 8]}, 5, COOL)["sow_outdoors"] == (6,)


def test_every_place_is_in_its_own_zone() -> None:
    """No American place is closer to another one, or typed with its coordinates swapped."""
    for name, lat, lon, zone, height in AMERICAN_PLACES:
        assert zone_for(lat, lon, height) == zone, name
        assert 18 <= lat <= 65 and -160 <= lon <= -52, name


@pytest.mark.parametrize("zone", [NORDIC, WARM, TROPICAL])
def test_harvest_can_follow_the_start(zone) -> None:
    """Every month to sow or plant leads to a harvest within a year, and annual vegetables stay in step."""
    for crop in DATABASES[zone].crops:
        starts = {*crop.sow_outdoors, *crop.plant_out}
        if not starts or not crop.days_to_harvest or crop.days_to_harvest > 200:
            continue
        for start in starts:
            wait = min((month - start) % 12 for month in crop.harvest)
            assert wait <= 8, (crop.id, start, crop.harvest)


def test_no_summer_advice_where_winter_is_the_season() -> None:
    """Sentences about months and seasons are left out when they are turned around."""
    for zone in TURNED_AROUND:
        for crop in DATABASES[zone].all_crops:
            for key, tip in crop.tips.items():
                assert tip["nl"] and tip["en"], (crop.id, key)
    lowland, warm = (" ".join(tip["en"] for tip in DATABASES[z].get("chinese_cabbage").tips.values()) for z in (TEMPERATE, WARM))
    assert "mid-June" in lowland and "June" not in warm


def test_note_for_plants_that_do_not_fit() -> None:
    """A plant that needs a cold winter or a long summer says so."""
    assert DATABASES[TROPICAL].get("garlic").tips["care"]["en"].startswith("This plant needs a cold winter")
    assert "cold winter" not in DATABASES[WARM].get("garlic").tips["care"]["en"]
    assert DATABASES[NORDIC].get("tomato").tips["care"]["nl"].startswith("De zomer is hier kort")


def test_seasons() -> None:
    """Watering, feeding and pests follow the climate."""
    assert water_season(WARM) == feed_season(TROPICAL) == tuple(range(1, 13))
    assert feed_season(TEMPERATE) == (4, 5, 6, 7, 8, 9)
    assert pest_months([4, 5, 9], TEMPERATE) == [4, 5, 9]
    assert pest_months([4, 5], NORDIC) == [5]
    assert pest_months([5], WARM) == [3, 5, 7]


@pytest.mark.parametrize("zone", [TEMPERATE, WARM])
def test_months_per_region(zone) -> None:
    """The schedules in docs know every region, whatever the climate of the garden is."""
    db = DATABASES[zone]
    for plant in (db.get("tomato"), db.varieties_of("tomato")[0]):
        regions = db.region_months(plant.id)
        assert list(regions) == ZONES
        assert 5 in regions[TEMPERATE]["plant_out"] and regions[TROPICAL]["plant_out"] == [1, 9, 10, 11, 12]
    assert db.region_months("tomato")[zone]["harvest"] == list(db.get("tomato").harvest)
    assert db.region_months("unknown") == {}


async def test_feeding_in_florida(hass: HomeAssistant, entry) -> None:
    """In Miami the feeding season does not stop in September."""
    data = {**entry.data, CONF_LATITUDE: 25.76, CONF_LONGITUDE: -80.19}
    hass.config_entries.async_update_entry(entry, data=data)
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"}, target={"entity_id": "todo.moestuin_my_garden"}, blocking=True
    )
    garden = entry.runtime_data.garden
    assert garden.zone == TROPICAL
    assert 12 in garden.plants[0].feed_months


def _garden(hass: HomeAssistant, zone: str) -> Garden:
    """A garden with three open beds and a greenhouse."""
    garden = Garden(hass)
    garden.zone = zone
    for number, location in enumerate(("open", "open", "open", "greenhouse")):
        garden._beds[f"b{number}"] = Bed(id=f"b{number}", name=f"Bed {number}", width=120, length=500, location=location)
    return garden


def _grown(garden: Garden, crop_id: str, day: str) -> GardenPlant:
    """A plant in the first bed."""
    plant = GardenPlant.from_crop(DATABASES[garden.zone].get(crop_id), "en")
    plant.planted_on, plant.bed_id = day, "b0"
    garden._plants[plant.uid] = plant
    return plant


def _plan(garden: Garden, today: date, *crops: str):
    year = default_year(today, season_start(garden.zone))
    wishes = [{"crop_id": crop, "amount": "normal"} for crop in crops]
    return make_plan(garden, DATABASES[garden.zone], YIELDS, year=year, persons=2, wishes=wishes, today=today)


@pytest.mark.parametrize(
    ("zone", "day", "year"),
    [
        (TEMPERATE, date(2026, 8, 31), 2026), (TEMPERATE, date(2026, 9, 1), 2027), (NORDIC, date(2027, 1, 1), 2027),
        (WARM, date(2026, 8, 1), 2026), (WARM, date(2027, 2, 1), 2026), (WARM, date(2027, 4, 1), 2027),
    ],
)
def test_default_plan_year(zone, day, year) -> None:
    """In the far south a plan runs from August up to and including July."""
    assert default_year(day, season_start(zone)) == year


@pytest.mark.parametrize("zone", [WARM, TROPICAL])
def test_year_plan_across_the_new_year(hass: HomeAssistant, zone) -> None:
    """Winter is one season: cabbages go in before the new year and lettuce carries on after it."""
    garden = _garden(hass, zone)
    plan = _plan(garden, date(2027, 6, 1), "broccoli", "lettuce", "garlic", "tomato")
    assert (plan.year, plan.start) == (2027, 8)
    assert not plan.unplaced and not plan.too_late

    def month(place: int) -> int:
        return (place + 6) % 12 + 1

    crops = DATABASES[zone]
    for block in plan.blocks:
        crop = crops.get(block.crop_id)
        assert month(block.ground_month) in {*crop.months("sow_outdoors"), *crop.months("plant_out")}
        assert month(block.harvest_from) in crop.months("harvest")
    lettuce = {month(b.ground_month) for b in plan.blocks if b.crop_id == "lettuce"}
    assert lettuce & {9, 10, 11, 12} and lettuce & {1, 2, 3}
    broccoli = next(b for b in plan.blocks if b.crop_id == "broccoli")
    assert (month(broccoli.sow_month), month(broccoli.ground_month)) == (9, 10)
    assert describe_plan(plan, garden, crops, YIELDS, "en", lambda _: None)["start_month"] == 8


def test_year_plan_halfway_a_winter_season(hass: HomeAssistant) -> None:
    """In January the plan of last August still runs, and what grows there counts."""
    garden = _garden(hass, WARM)
    _grown(garden, "broccoli", "2026-11-10")
    plan = _plan(garden, date(2027, 1, 5), "broccoli", "carrot", "garlic")
    assert plan.year == 2026
    assert plan.present == ["broccoli"]
    assert plan.too_late == ["garlic"]
    assert plan.blocks and all(block.ground_month >= 6 for block in plan.blocks)

    plans = YearPlans(hass, YIELDS)
    plans._plans[2026] = plan
    assert plans.current(date(2027, 7, 31)) is plan
    assert plans.current(date(2027, 8, 1)) is None


def test_rotation_in_a_winter_season(hass: HomeAssistant) -> None:
    """A cabbage from February belongs to the season that began in August."""
    garden = _garden(hass, WARM)
    plant = _grown(garden, "broccoli", "2027-02-10")
    assert plant.season_year == 2027 and plant.season(8) == 2026
    assert garden.rotation_conflicts("b0", "brassicaceae", 2027, start=8) == [plant]
    assert garden.rotation_conflicts("b0", "brassicaceae", 2026, start=8) == []


def test_move_to_another_bed_keeps_the_season(hass: HomeAssistant) -> None:
    """Months stay counted from August when a block goes to another kind of place."""
    garden = _garden(hass, WARM)
    plan = _plan(garden, date(2027, 6, 1), "tomato")
    block = plan.blocks[0]
    before = block.ground_month
    crop = DATABASES[WARM].get("tomato")
    other = "b0" if garden.find_bed(block.bed_id).location == "greenhouse" else "b3"
    move_block(block, garden.find_bed(other), garden, crop, YIELDS.get(crop), plan.start)
    assert (block.bed_id, block.ground_month) == (other, before)


def test_glass_per_zone() -> None:
    """How much earlier a greenhouse starts depends on the climate."""

    def tomato(zone: str) -> list[int]:
        crop = DATABASES[zone].get("tomato")
        months = {action: crop.months(action) for action in ACTIONS}
        return place_months(months, crop.min_temp_c, "greenhouse", zone)["plant_out"]

    assert (min(tomato(TEMPERATE)), min(tomato(NORDIC)), min(tomato(MILD))) == (4, 5, 3)
    for zone in TURNED_AROUND:
        assert tomato(zone) == sorted(DATABASES[zone].get("tomato").months("plant_out"))


@pytest.mark.parametrize(
    ("zone", "planted", "day", "asked"),
    [
        (TEMPERATE, "2026-05-10", date(2026, 10, 1), True), (TEMPERATE, "2025-05-10", date(2026, 10, 1), False),
        (WARM, "2026-10-10", date(2027, 6, 1), True), (WARM, "2026-05-10", date(2027, 6, 1), False),
    ],
)
def test_review_of_the_season(hass: HomeAssistant, zone, planted, day, asked) -> None:
    """The look back is about the season that ends, also when it began before the new year."""
    garden = _garden(hass, zone)
    _grown(garden, "carrot", planted)
    assert day.month in review_months(zone)
    assert bool(garden.to_review(day)) is asked


async def test_climate_of_a_plant(hass: HomeAssistant, entry) -> None:
    """Plants know the climate, for their season, feeding and place."""
    data = {**entry.data, CONF_LATITUDE: 25.76, CONF_LONGITUDE: -80.19}  # Miami
    hass.config_entries.async_update_entry(entry, data=data)
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.services.async_call(
        "todo", "add_item", {"item": "Tomaat"}, target={"entity_id": "todo.moestuin_my_garden"}, blocking=True
    )
    plant = entry.runtime_data.garden.plants[0]
    assert plant.climate == TROPICAL
    assert plant.as_attributes("en")["feed_months"] == list(range(1, 13))
    by_hand = GardenPlant(uid="x", name="Arracacha", details={"climate": TROPICAL})
    assert by_hand.in_season(date(2027, 1, 15))
    assert not GardenPlant(uid="y", name="Arracacha").in_season(date(2027, 1, 15))
    assert hass.states.get("sensor.moestuin_year_plan").attributes["season_start"] == 8


def test_guide_shows_only_the_own_region() -> None:
    """The encyclopedia gives the months of the region of the garden, not of all regions."""
    plant = guide_plant(DATABASES[MILD], "tomato", "en")
    assert plant["region"] == MILD
    assert "regions" not in plant
