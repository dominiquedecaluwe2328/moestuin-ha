"""Tests for the automatic year plan and the crop suggestions."""

from datetime import date, datetime
import json
from pathlib import Path

import pytest

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import ServiceValidationError

from custom_components.moestuin.const import DOMAIN
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.garden import Bed, Garden, GardenPlant
from custom_components.moestuin.suggestions import suggest_crops
from custom_components.moestuin.year_plan import Block, YearPlan, YearPlans, Yields, make_plan, move_block, plant_area

PLAN = "sensor.moestuin_year_plan"
GARDEN = "sensor.moestuin_my_garden"
WINTER = date(2026, 12, 24)
CROPS = CropDatabase.load()
YIELDS = Yields.load()


@pytest.fixture
def garden(hass: HomeAssistant) -> Garden:
    """An empty garden with three beds of 1.2 x 4 m."""
    garden = Garden(hass)
    for number in range(1, 4):
        garden._beds[f"b{number}"] = Bed(id=f"b{number}", name=f"Bed {number}", width=120, length=400)
    return garden


def _grown(garden: Garden, crop_id: str, day: str, bed: str | None, harvested: bool = True) -> GardenPlant:
    plant = GardenPlant.from_crop(CROPS.get(crop_id), "nl")
    plant.planted_on, plant.bed_id, plant.harvested = day, bed, harvested
    plant.ensure_log()
    garden._plants[plant.uid] = plant
    return plant


def _plan(garden: Garden, *crops: str, persons: int = 2, today: date = WINTER, year: int = 2027, **kwargs) -> YearPlan:
    wishes = [{"crop_id": crop, "amount": "normal"} for crop in crops]
    return make_plan(garden, CROPS, YIELDS, year=year, persons=persons, wishes=wishes, today=today, **kwargs)


def _busiest(plan: YearPlan, bed_id: str) -> float:
    return max(
        sum(b.count * plant_area(CROPS.get(b.crop_id)) for b in plan.blocks if b.bed_id == bed_id and m in b.months)
        for m in range(1, 13)
    )


def test_amounts_are_for_known_crops() -> None:
    """Every amount belongs to a crop, and nearly every crop can be planned."""
    raw = json.loads((Path(__file__).parent.parent / "custom_components/moestuin/data/yields.json").read_text())
    assert all(CROPS.get(crop_id) for crop_id in raw)
    assert YIELDS.get(CROPS.get("mustard")) is None  # green manure
    assert YIELDS.get(CROPS.get("alfalfa")) is None  # sprouts
    assert YIELDS.get(CROPS.get("tomato")).plants(4) == 16
    assert YIELDS.get(CROPS.get("tomato")).plants(4, "little") == 8
    assert YIELDS.get(CROPS.get("rosemary")).plants(1) == YIELDS.get(CROPS.get("rosemary")).plants(6)


def test_every_plannable_crop_gets_a_plan(garden: Garden) -> None:
    """Each crop has sensible months, also those without an amount of their own."""
    for yields in (YIELDS, Yields({})):
        for crop in CROPS.all_crops:
            if yields.get(crop) is None:
                continue
            wishes = [{"crop_id": crop.id, "amount": "normal"}]
            plan = make_plan(garden, CROPS, yields, year=2027, persons=1, wishes=wishes, today=WINTER)
            if plan.unplaced:  # Only trees from the encyclopedia are too big for a bed.
                assert plan.unplaced == [crop.id] and crop.extended and plant_area(crop) > 1.2 * 4, crop.id
                continue
            assert plan.blocks, crop.id
            for block in plan.blocks:
                assert block.ground_month <= block.harvest_from <= max(block.end_month, block.harvest_from), crop.id
                assert block.sow_month is None or block.sow_month < block.ground_month, crop.id
                assert (block.harvest_from - 1) % 12 + 1 in crop.months("harvest"), crop.id


def test_beds_are_never_overfull(garden: Garden) -> None:
    """Too many wishes are scaled down until they fit."""
    crops = ["tomato", "potato", "onion", "leek", "kale", "lettuce", "carrot", "courgette", "pea", "beetroot"]
    for number in range(4, 6):
        garden._beds[f"b{number}"] = Bed(id=f"b{number}", name=f"Bed {number}", width=120, length=400)
    small, large = _plan(garden, *crops, persons=1), _plan(garden, *crops, persons=8)
    assert small.scale == 1
    assert large.scale < 1
    assert large.needed_m2 > 24
    for plan in (small, large):
        assert not plan.unplaced
        assert {b.crop_id for b in plan.blocks} == set(crops)
        for bed in garden.beds:
            assert _busiest(plan, bed.id) <= 4.8 + 1e-6


def test_rotation_and_neighbours(garden: Garden) -> None:
    """A family skips the beds it grew in, and bad neighbours are kept apart."""
    _grown(garden, "tomato", "2026-05-10", "b1")
    old_potato = _grown(garden, "potato", "2025-04-10", "b2")
    plan = _plan(garden, "tomato")
    assert {b.bed_id for b in plan.blocks} == {"b3"}

    del garden._plants[old_potato.uid]
    plan = _plan(garden, "onion", "pea", "potato", "tomato", "green_bean", persons=1)
    for block in plan.blocks:
        for other in plan.blocks:
            if block.bed_id == other.bed_id and set(block.months) & set(other.months):
                assert other.crop_id not in CROPS.enemies(block.crop_id)


def test_sowing_is_spread(garden: Garden) -> None:
    """Lettuce is sown several times, tomatoes are raised indoors first."""
    plan = _plan(garden, "lettuce", "tomato")
    lettuce = [b for b in plan.blocks if b.crop_id == "lettuce"]
    assert len({b.ground_month for b in lettuce}) == 4
    assert sum(b.count for b in lettuce) == 20
    tomato = next(b for b in plan.blocks if b.crop_id == "tomato")
    assert (tomato.sow_action, tomato.sow_month, tomato.ground_action, tomato.ground_month) == (
        "sow_indoors", 3, "plant_out", 5,
    )


def test_planning_halfway_the_season(garden: Garden) -> None:
    """Later in the year only what is still possible is planned."""
    plan = _plan(garden, "tomato", "lettuce", "broad_bean", "kale", today=date(2027, 5, 15))
    assert plan.too_late == ["broad_bean"]
    assert all((b.sow_month or b.ground_month) >= 5 for b in plan.blocks)
    tomato = next(b for b in plan.blocks if b.crop_id == "tomato")
    assert tomato.buy_seedlings and tomato.sow_month is None
    assert 1 <= len({b.batch for b in plan.blocks if b.crop_id == "lettuce"}) < 4


def test_what_is_already_there(garden: Garden) -> None:
    """Garlic planted in autumn and strawberries are not planned again and keep their space."""
    _grown(garden, "garlic", "2026-10-20", "b1", harvested=False)
    _grown(garden, "strawberry", "2025-04-01", "b2", harvested=False)
    _grown(garden, "tomato", "2026-05-20", "b3", harvested=False)  # forgotten to tick off
    plan = _plan(garden, "garlic", "strawberry", "tomato")
    assert sorted(plan.present) == ["garlic", "strawberry"]
    assert {b.crop_id for b in plan.blocks} == {"tomato"}
    assert {b.bed_id for b in plan.blocks} <= {"b1", "b2"}  # rotation


def test_greenhouse(garden: Garden) -> None:
    """Tomatoes prefer the greenhouse and start earlier there; cabbage stays outside."""
    garden._beds["kas"] = Bed(id="kas", name="Kas", width=200, length=300, location="greenhouse")
    plan = _plan(garden, "tomato", "kale", "leek")
    tomato, kale = (next(b for b in plan.blocks if b.crop_id == c) for c in ("tomato", "kale"))
    assert tomato.bed_id == "kas"
    assert tomato.ground_month == 4
    assert kale.bed_id != "kas"
    # In open ground the tomato has to wait another month.
    move_block(tomato, garden.find_bed("b1"), garden, CROPS.get("tomato"), YIELDS.get(CROPS.get("tomato")))
    assert (tomato.bed_id, tomato.ground_month) == ("b1", 5)


def test_only_a_pot(hass: HomeAssistant) -> None:
    """A balcony with one pot gets a small plan."""
    garden = Garden(hass)
    garden._beds["pot"] = Bed(id="pot", name="Pot", width=50, length=50, location="pot")
    plan = _plan(garden, "basil", "lettuce", persons=1)
    assert plan.blocks
    assert all(b.bed_id == "pot" for b in plan.blocks)


def test_without_beds(hass: HomeAssistant) -> None:
    """Without beds there is still a calendar with amounts."""
    plan = _plan(Garden(hass), "tomato", "leek")
    assert {b.crop_id for b in plan.blocks} == {"tomato", "leek"}
    assert all(b.bed_id is None for b in plan.blocks)
    assert plan.needed_m2 > 0


async def test_plan_is_saved(hass: HomeAssistant, garden: Garden) -> None:
    """A plan survives a restart, and disappears from view when its year is over."""
    plans = YearPlans(hass, YIELDS)
    plan = _plan(garden, "tomato", "lettuce")
    await plans.async_save(plan)
    again = YearPlans(hass, YIELDS)
    await again.async_load()
    assert again.get(2027) == plan
    assert isinstance(again.get(2027).blocks[0], Block)
    assert again.current(WINTER) == plan
    assert again.current(date(2028, 1, 2)) is None


def test_suggestions(garden: Garden) -> None:
    """Suggestions fit the garden, and leave out bad neighbours and disappointments."""
    assert suggest_crops(garden, CROPS, YIELDS, None, WINTER, "nl") == []
    _grown(garden, "tomato", "2027-05-10", "b1", harvested=False)
    today = date(2027, 5, 15)
    first = suggest_crops(garden, CROPS, YIELDS, None, today, "nl")
    ids = [item["crop_id"] for item in first]
    assert 1 <= len(ids) <= 8
    assert "tomato" not in ids
    assert not set(ids) & set(CROPS.enemies("tomato"))
    assert first[0]["reasons"][0] == {"key": "friends", "names": ["Tomaat"]}
    bad = _grown(garden, ids[0], "2026-05-10", "b1")
    bad.set_review(date(2026, 10, 1), 1, "avoid")
    assert ids[0] not in [i["crop_id"] for i in suggest_crops(garden, CROPS, YIELDS, None, today, "nl")]


async def test_actions(hass: HomeAssistant, entry, freezer) -> None:
    """Make a plan, tick off tasks, plan again and move a crop."""
    freezer.move_to(datetime.fromisoformat("2027-02-10T12:00:00+01:00"))
    call = hass.services.async_call
    for _ in range(2):
        await call(DOMAIN, "save_bed", {"width": 200, "length": 600}, blocking=True)
    await call(DOMAIN, "add_plant", {"crop": "Tomaat"}, blocking=True)
    await call(DOMAIN, "save_seed", {"crop": "Sla", "year": 2026}, blocking=True)
    plan = await call(
        DOMAIN, "make_year_plan", {"persons": 2, "crops": ["Tomaat", {"crop": "lettuce", "amount": "lots"}]},
        blocking=True, return_response=True,
    )
    assert plan["year"] == 2027
    stock = {item["crop_id"]: (item["count"], item["in_stock"]) for item in plan["shopping"]}
    assert stock == {"tomato": (8, False), "lettuce": (32, True)}

    def shown() -> dict:
        return hass.states.get(PLAN).attributes["plan"]

    assert hass.states.get(PLAN).state == "2"
    task = next(t for t in shown()["tasks"] if t["crop_id"] == "tomato")
    assert task["action"] == "sow_indoors"

    # Ticking off uses the tomato that was on the list already.
    data = {"block_id": task["block_id"], "action": "sow_indoors"}
    await call(DOMAIN, "complete_plan_task", data, blocking=True)
    await call(DOMAIN, "complete_plan_task", data, blocking=True)
    plants = [p for p in hass.states.get(GARDEN).attributes["plants"] if p["crop_id"] == "tomato"]
    assert len(plants) == 1
    assert [item["action"] for item in plants[0]["log"]] == ["sow_indoors"]
    assert plants[0]["bed_id"] == task["bed_id"]
    assert [t["done"] for t in shown()["tasks"] if t["crop_id"] == "tomato"] == [True, False]

    # A crop that was not on the list is added.
    lettuce = next(t for t in shown()["tasks"] if t["crop_id"] == "lettuce")
    await call(
        DOMAIN, "complete_plan_task", {"block_id": lettuce["block_id"], "action": "sow_outdoors"}, blocking=True
    )
    assert any(p["crop_id"] == "lettuce" for p in hass.states.get(GARDEN).attributes["plants"])

    # Planning again keeps what was started.
    await call(DOMAIN, "make_year_plan", {"persons": 2, "crops": ["Tomaat", "Sla", "Prei"]}, blocking=True)
    blocks = shown()["blocks"]
    assert task["block_id"] in [b["id"] for b in blocks]
    assert lettuce["block_id"] in [b["id"] for b in blocks]
    assert len([b for b in blocks if b["crop_id"] == "tomato"]) == 1
    assert len({b["batch"] for b in blocks if b["crop_id"] == "lettuce"}) == 4

    # Moving a started crop moves the plant too.
    other = next(b["id"] for b in hass.states.get(GARDEN).attributes["beds"] if b["id"] != task["bed_id"])
    await call(DOMAIN, "move_plan_block", {"block_id": task["block_id"], "bed": other}, blocking=True)
    plant = next(p for p in hass.states.get(GARDEN).attributes["plants"] if p["crop_id"] == "tomato")
    assert plant["bed_id"] == other

    with pytest.raises(ServiceValidationError):
        await call(DOMAIN, "make_year_plan", {"crops": ["Eenhoorn"]}, blocking=True)
    with pytest.raises(ServiceValidationError):
        await call(DOMAIN, "make_year_plan", {"crops": ["Sla"], "year": 2026}, blocking=True)
    with pytest.raises(ServiceValidationError):
        await call(DOMAIN, "complete_plan_task", {"block_id": "x", "action": "plant_out"}, blocking=True)
    await call(DOMAIN, "delete_year_plan", {"year": 2027}, blocking=True)
    assert shown() is None


async def test_year_plan_element_is_served(hass: HomeAssistant, hass_client, entry) -> None:
    """The card loads the year plan from its own file."""
    client = await hass_client()
    resp = await client.get("/moestuin_static/moestuin-yearplan.js")
    assert resp.status == 200
    assert 'customElements.define("moestuin-year-plan"' in await resp.text()
