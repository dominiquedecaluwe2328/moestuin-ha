"""Automatic year plan: how much to grow, when, and in which bed.

The planner takes what the user wants to eat and for how many people. Every crop
becomes one or more blocks (a number of plants, in a bed, for some months). Blocks
are put in the beds one by one, in the best scoring spot: no family that grew there
in the last years, no bad neighbours, good neighbours together, close to the best
month. When everything does not fit, all crops shrink by the same factor.

Months inside a plan are counted from January of the plan year, so 13 is January
of the year after.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from dataclasses import dataclass, field, replace
from datetime import date
import json
from math import ceil
from pathlib import Path
from typing import Any
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .climate import season_month, season_start, season_year
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    DOMAIN,
    LOG_SET_OUT,
    ROTATION_FAMILIES,
)
from .crops import Crop, CropDatabase
from .garden import Bed, Garden, GardenPlant
from .locations import GREENHOUSE, OPEN, POT, place_months
from .shapes import bed_m2

YIELDS_FILE = Path(__file__).parent / "data" / "yields.json"
STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.year_plan"

AMOUNTS: dict[str, float] = {"little": 0.5, "normal": 1.0, "lots": 1.5}
# Shares of the wanted amount that are tried, until everything fits in the beds.
SCALES = (1.0, 0.85, 0.7, 0.55, 0.4, 0.3)
# Rows are never closer than this, unless the crop database knows better.
MIN_ROW_CM = 20
# Space for a crop that has no amount in yields.json.
DEFAULT_PATCH_M2 = 0.5
# More different crops than this in one bed is avoided when there is another spot.
MAX_CROPS_PER_BED = 4
# From this month of the garden year on, a new plan is for the next one.
NEXT_YEAR_FROM = 9
# Crops that do better in a greenhouse. Others only go there when the rest is full.
GREENHOUSE_CROPS = frozenset(
    {"tomato", "cucumber", "bell_pepper", "chili_pepper", "eggplant", "melon", "watermelon", "ground_cherry",
     "gherkin", "basil"}
)
GROUND_ACTIONS = (ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT, LOG_SET_OUT)


@dataclass(frozen=True, slots=True)
class Yield:
    """How much of a crop to grow."""

    amount: float
    per_person: bool = True
    batches: int = 1
    long: bool = False
    perennial: bool = False
    harvest_after: int = 0

    def plants(self, persons: int, amount: str = "normal") -> int:
        """Return how many plants a household needs in a year."""
        total = self.amount * (persons if self.per_person else 1) * AMOUNTS.get(amount, 1.0)
        return max(1, ceil(total - 1e-9))


class Yields:
    """The amounts per crop."""

    def __init__(self, yields: dict[str, Yield]) -> None:
        """Initialize."""
        self._yields = yields

    @classmethod
    def load(cls, path: Path = YIELDS_FILE) -> Yields:
        """Load the amounts from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        return cls(
            {
                crop_id: Yield(
                    amount=item.get("pp", item.get("hh")),
                    per_person="pp" in item,
                    batches=item.get("batches", 1),
                    long=item.get("long", False),
                    perennial=item.get("perennial", False),
                    harvest_after=item.get("harvest_after", 0),
                )
                for crop_id, item in raw.items()
            }
        )

    def get(self, crop: Crop | None) -> Yield | None:
        """Return the amounts of a crop, or None when it can't be planned.

        Crops without an amount of their own get a modest patch per household, so
        every crop that is added to the built-in list can be planned right away.
        """
        if crop is None or crop.kind == "green_manure" or not crop.months(ACTION_HARVEST):
            return None
        if not crop.months(ACTION_SOW_OUTDOORS) and not crop.months(ACTION_PLANT_OUT):
            return None  # sprouts, only grown indoors
        if known := self._yields.get(crop.id):
            return known
        if crop.kind == "plant" and crop.days_to_harvest is None:
            return Yield(amount=1, per_person=False, long=True, perennial=True)
        patch = max(1, min(20, int(DEFAULT_PATCH_M2 / plant_area(crop))))
        return Yield(amount=patch, per_person=False, long=len(crop.months(ACTION_HARVEST)) >= 3)

    def is_common(self, crop_id: str) -> bool:
        """Return whether this is an everyday crop, with an amount per person."""
        return (known := self._yields.get(crop_id)) is not None and known.per_person


@dataclass(slots=True)
class Block:
    """A number of plants of one crop, in one bed, for some months.

    Months are counted from the first month of the plan (YearPlan.start).
    """

    id: str
    crop_id: str
    count: int
    bed_id: str | None
    ground_action: str
    ground_month: int
    end_month: int  # last month in the bed, 13 or more is next year
    harvest_from: int
    sow_action: str | None = None  # for crops that are raised first and planted out later
    sow_month: int | None = None
    batch: int = 1
    perennial: bool = False
    harvest_after: int = 0
    buy_seedlings: bool = False  # it is too late to raise them yourself
    plant_uid: str | None = None  # the plant in the garden, once a task is done

    @property
    def months(self) -> range:
        """Return the months of the plan year in which the block fills its bed."""
        return range(self.ground_month, min(self.end_month, 12) + 1)


@dataclass(slots=True)
class Occupied:
    """Something that already grows in a bed during the plan year."""

    crop_id: str | None
    bed_id: str | None
    months: range
    area: float
    returns: bool  # it will be harvested in the plan year, so don't plan it again


@dataclass(slots=True)
class YearPlan:
    """The plan for one year, with the wishes it was made from."""

    year: int
    persons: int
    wishes: list[dict[str, str]]
    blocks: list[Block] = field(default_factory=list)
    scale: float = 1.0
    unplaced: list[str] = field(default_factory=list)  # crop ids without a spot
    present: list[str] = field(default_factory=list)  # already in the garden
    too_late: list[str] = field(default_factory=list)  # sowing time has passed
    needed_m2: float = 0.0  # bed space for the full amounts, at the busiest moment
    start: int = 1  # the month in which the plan begins: August where winter is the growing season

    def as_dict(self) -> dict[str, Any]:
        """Return the plan in its stored form."""
        return {
            **{key: getattr(self, key) for key in self.__slots__ if key != "blocks"},
            "blocks": [{key: getattr(block, key) for key in Block.__slots__} for block in self.blocks],
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> YearPlan:
        """Create a plan from its stored form."""
        return cls(**{**data, "blocks": [Block(**item) for item in data.get("blocks", [])]})


def default_year(today: date, start: int = 1) -> int:
    """Return the year a new plan is for, when the garden year begins in month start."""
    return season_year(today, start) + (season_month(today.month, start) >= NEXT_YEAR_FROM)


# ---------- timing ----------


def _cycle(month: int) -> int:
    return (month - 1) % 12 + 1


def _in_place(crop: Crop, location: str, zone: str, start: int) -> Crop:
    """Return the crop with its calendar for a greenhouse, cold frame or pot.

    The months are counted from the start of the garden year, so a winter season
    is one unbroken period for the planner.
    """
    if location == OPEN and start == 1:
        return crop
    months = place_months({action: crop.months(action) for action in ACTIONS}, crop.min_temp_c, location, zone)
    return replace(
        crop, **{action: tuple(sorted(season_month(month, start) for month in own)) for action, own in months.items()}
    )


def plant_area(crop: Crop) -> float:
    """Return the bed space of one plant in m²."""
    row = crop.row_spacing_cm or max(crop.spacing_cm, MIN_ROW_CM)
    return crop.spacing_cm * row / 10000


def _harvest_window(crop: Crop, start: int, ground: int, long: bool) -> tuple[int, int]:
    """Return the first harvest month and the last month in the bed.

    start is the sowing month, ground the month the crop goes into the bed.
    """
    months = set(crop.months(ACTION_HARVEST))
    growing = round((crop.days_to_harvest or 60) / 30)
    first = ground + (1 if growing else 0)
    while _cycle(first) not in months:
        first += 1
    last = first
    while _cycle(last + 1) in months and last - first < 11:
        last += 1
    ready = max(first, start + growing)
    if ready > last:
        ready = first
    if long:
        return ready, last
    # Harvested in one go. Slow crops get a month extra, so there is no rush.
    return ready, ready if (crop.days_to_harvest or 60) <= 60 else min(last, ready + 1)


def _is_transplanted(crop: Crop) -> bool:
    """Whether a crop is raised first and planted out later."""
    outdoors, plant_out = crop.months(ACTION_SOW_OUTDOORS), crop.months(ACTION_PLANT_OUT)
    if crop.kind != "seed" or not plant_out:
        return False
    # Large cabbages are raised in a seedbed, even though they are sown outdoors.
    if crop.family == "brassicaceae" and crop.spacing_cm >= 40:
        return True
    # Leek: the sowing months are over before it goes to its final spot.
    return not outdoors or max(outdoors) < min(plant_out)


def _options(crop: Crop, info: Yield, first_month: int) -> list[Block]:
    """Return every way (one per start month) to grow a crop this year, the usual one first."""
    transplanted = _is_transplanted(crop)
    if crop.kind == "seed" and not transplanted:
        action, months = ACTION_SOW_OUTDOORS, crop.months(ACTION_SOW_OUTDOORS)
    else:
        action, months = ACTION_PLANT_OUT, crop.months(ACTION_PLANT_OUT)
        if crop.kind in ("bulb", "tuber"):
            action = LOG_SET_OUT
    sow_action = ACTION_SOW_INDOORS if crop.months(ACTION_SOW_INDOORS) else ACTION_SOW_OUTDOORS
    options = []
    for ground in sorted(months):
        if ground < first_month:
            continue
        sow_month = None
        if transplanted:
            lead = 2 if (crop.days_to_harvest or 0) >= 110 else 1
            sowing = [m for m in crop.months(sow_action) if m < ground]
            if not sowing:
                continue
            in_time = [m for m in sowing if m <= ground - lead]
            sow_month = max(in_time) if in_time else min(sowing)
            if sow_month < first_month:
                still = [m for m in sowing if m >= first_month]
                sow_month = min(still) if still else sow_month
        ready, last = _harvest_window(crop, sow_month or ground, ground, info.long)
        late = sow_month is not None and sow_month < first_month
        options.append(
            Block(
                id="",
                crop_id=crop.id,
                count=0,
                bed_id=None,
                ground_action=action,
                ground_month=ground,
                end_month=max(12, last) if info.perennial else last,
                harvest_from=ready,
                sow_action=None if late or sow_month is None else sow_action,
                sow_month=None if late else sow_month,
                perennial=info.perennial,
                harvest_after=info.harvest_after,
                buy_seedlings=late,
            )
        )
    # A start that is harvested this year comes before one for next year (garlic: spring, not autumn).
    options.sort(key=lambda block: (block.harvest_from > 12, block.ground_month))
    return options


# ---------- what is already there ----------


def _present_plants(
    garden: Garden, crops: CropDatabase, yields: Yields, year: int, persons: int, skip: set[str], start: int = 1
) -> list[Occupied]:
    """Return the plants that are (still) in the beds in the plan year."""
    result = []
    for plant in garden.growing:
        if plant.uid in skip:
            continue
        crop = crops.get(plant.crop_id) if plant.crop_id else None
        info = yields.get(crop)
        if crop is None or info is None:
            continue
        area = info.plants(persons) * plant_area(crop)
        if info.perennial:
            result.append(Occupied(crop.id, plant.bed_id, range(1, 13), area, True))
            continue
        if not plant.planted_on:
            continue  # only on the list, not started yet
        started = date.fromisoformat(plant.planted_on)
        placed = _in_place(crop, garden.location_of(plant), crops.zone, start)
        month = season_month(started.month, start)
        ready, last = _harvest_window(placed, month, month, info.long)
        shift = (year - season_year(started, start)) * 12
        if last - shift < 1 or shift < 0:
            continue
        months = range(max(1, month - shift), min(12, last - shift) + 1)
        result.append(Occupied(crop.id, plant.bed_id, months, area, ready > shift))
    return result


# ---------- putting the blocks in the beds ----------


class _Layout:
    """The beds while they are being filled."""

    def __init__(
        self, garden: Garden, crops: CropDatabase, year: int, present: list[Occupied], kept: list[Block],
        start: int = 1,
    ) -> None:
        self.garden = garden
        self.crops = crops
        self.year = year
        self.start = start
        self.location = {bed.id: bed.location for bed in garden.beds}
        self.area = {bed.id: bed_m2(bed) for bed in garden.beds}
        self.free = {bed_id: [area] * 13 for bed_id, area in self.area.items()}  # index = month
        self.growing: dict[str, list[tuple[str, range]]] = {bed_id: [] for bed_id in self.area}
        self.blocks: list[Block] = []
        self.score = 0.0
        self.missing: dict[str, int] = {}
        self._rotation: dict[tuple[str, str], bool] = {}
        for item in present:
            if item.bed_id in self.area:
                self._fill(item.bed_id, item.crop_id or "", item.months, item.area)
        for block in kept:
            if block.bed_id in self.area:
                area = block.count * plant_area(crops.get(block.crop_id))  # type: ignore[arg-type]
                self._fill(block.bed_id, block.crop_id, block.months, area)

    def _fill(self, bed_id: str, crop_id: str, months: range, area: float) -> None:
        for month in months:
            self.free[bed_id][month] = max(0.0, self.free[bed_id][month] - area)
        self.growing[bed_id].append((crop_id, months))

    def _rotates_badly(self, bed_id: str, family: str) -> bool:
        key = (bed_id, family)
        if key not in self._rotation:
            self._rotation[key] = bool(self.garden.rotation_conflicts(bed_id, family, self.year, start=self.start))
        return self._rotation[key]

    def _fits(self, bed_id: str, option: Block, area: float) -> int:
        """Return how many plants fit in a bed."""
        room = min(self.free[bed_id][month] for month in option.months)
        number = int(room / area + 1e-6)
        if number == 0 and room >= self.area[bed_id] - 1e-6 and room >= area * 0.35:
            return 1  # a pumpkin may trail over the edge of a small bed
        return number

    def _rate(self, bed_id: str, option: Block, crop: Crop, ideal: Block) -> float:
        """Rate a spot for a crop, apart from how much fits there."""
        score = -4.0 * abs(option.ground_month - ideal.ground_month)
        if option.harvest_from > 12 >= ideal.harvest_from:
            score -= 40
        if self._rotates_badly(bed_id, crop.family):
            score -= 60
        friends, enemies = set(self.crops.friends(crop.id)), set(self.crops.enemies(crop.id))
        bonus = 0
        for other_id, months in self.growing[bed_id]:
            other = self.crops.get(other_id)
            together = months.start < option.months.stop and option.months.start < months.stop
            if other_id == crop.id:
                bonus += 5
            elif together and other_id in enemies:
                score -= 50
            elif together and other_id in friends:
                bonus += 6
            elif other and other.family == crop.family and crop.family in ROTATION_FAMILIES:
                # Keeping a family together leaves more beds free for it next year,
                # but it should not follow itself in the same season.
                score += 4 if together else -15
        location = self.location[bed_id]
        if location == GREENHOUSE:
            score += 20 if crop.id in GREENHOUSE_CROPS else -15
        elif location == POT and crop.spacing_cm > 50:
            score -= 30
        # A bed with a bit of everything is hard to look after and to rotate.
        crowd = len({other_id for other_id, _ in self.growing[bed_id]} | {crop.id})
        return score + min(bonus, 18) - 4 * max(0, crowd - MAX_CROPS_PER_BED)

    def place(self, crop: Crop, count: int, options: dict[str, list[Block]], batch: int) -> None:
        """Put a crop in the best spot, spread over more beds if needed."""
        area = plant_area(crop)
        left = count
        # A few plants that don't fit are dropped, rather than put somewhere on their own.
        while left > (count * 0.2 if left < count else 0):
            best: tuple[float, str, Block, int] | None = None
            for bed_id in self.area:
                here = options.get(self.location[bed_id], [])
                for option in here:
                    number = min(left, self._fits(bed_id, option, area))
                    if number < 1:
                        continue
                    score = self._rate(bed_id, option, crop, here[0])
                    # Everything in one bed is nicer than spread out, and a full bed is
                    # better than two half empty ones.
                    score += 30 * number / left
                    score += 5 * min(1.0, number * area / max(self.area[bed_id], 0.01))
                    if best is None or score > best[0]:
                        best = (score, bed_id, option, number)
            if best is None:
                self.missing[crop.id] = self.missing.get(crop.id, 0) + left
                self.score -= 100
                return
            score, bed_id, option, number = best
            self.score += score * number / count
            self._fill(bed_id, crop.id, option.months, number * area)
            self.blocks.append(_copy(option, count=number, bed_id=bed_id, batch=batch))
            left -= number


def _copy(option: Block, **changes: Any) -> Block:
    values = {key: getattr(option, key) for key in Block.__slots__}
    return Block(**{**values, "id": uuid.uuid4().hex[:12], **changes})


@dataclass(slots=True)
class _Demand:
    crop: Crop
    count: int  # plants in this batch
    batch: int
    options: dict[str, list[Block]]  # per kind of place, the best start first

    @property
    def usual(self) -> Block:
        """Return the most common way to grow it, in open ground if there is any."""
        return (self.options.get(OPEN) or next(iter(self.options.values())))[0]

    @property
    def area(self) -> float:
        return self.count * plant_area(self.crop)


def _batches(options: list[Block], number: int) -> list[list[Block]]:
    """Spread the start months over a number of sowings. Each gets its best month first."""
    if number <= 1:
        return [options]
    this_year = [o for o in options if o.harvest_from <= 12] or options
    number = min(number, len(this_year))
    if number == 1:
        return [this_year]
    result = []
    for index in range(number):
        ideal = this_year[round(index * (len(this_year) - 1) / (number - 1))]
        result.append([ideal])  # a later sowing should not slide on top of another one
    return result


def _peak(demands: Iterable[_Demand]) -> float:
    """Return the space needed at the busiest moment."""
    months = [0.0] * 13
    for demand in demands:
        for month in demand.usual.months:
            months[month] += demand.area
    return round(max(months), 1)


def make_plan(
    garden: Garden,
    crops: CropDatabase,
    yields: Yields,
    *,
    year: int,
    persons: int,
    wishes: list[dict[str, str]],
    today: date,
    previous: YearPlan | None = None,
) -> YearPlan:
    """Make the plan for a year. Blocks of the previous plan that were started stay put."""
    plan = YearPlan(year=year, persons=persons, wishes=[dict(wish) for wish in wishes], start=season_start(crops.zone))
    start = plan.start
    first_month = season_month(today.month, start) if year == season_year(today, start) else 1
    wanted = {wish["crop_id"] for wish in wishes}
    locations = sorted({bed.location for bed in garden.beds}, key=lambda place: place != OPEN) or [OPEN]
    kept = [
        block
        # After a move to another climate the started plants are found in the garden itself.
        for block in (previous.blocks if previous and previous.start == start else [])
        if block.crop_id in wanted and _started(block, garden)
    ]
    present = _present_plants(
        garden, crops, yields, year, persons, {block.plant_uid for block in kept if block.plant_uid}, start
    )
    returning = {item.crop_id for item in present if item.returns}
    kept_batches: dict[str, dict[int, int]] = {}  # crop -> batch -> month
    for block in kept:
        kept_batches.setdefault(block.crop_id, {})[block.batch] = block.ground_month

    demands: list[_Demand] = []
    for wish in wishes:
        crop = crops.get(wish["crop_id"])
        info = yields.get(crop)
        if crop is None or info is None:
            continue
        done = kept_batches.get(crop.id, {})
        if crop.id in returning and not done:
            plan.present.append(crop.id)
            continue
        options = {
            location: found
            for location in locations
            if (found := _options(_in_place(crop, location, crops.zone, start), info, first_month))
        }
        if not options:
            if not done:
                plan.too_late.append(crop.id)
            continue
        if info.batches == 1 and done:
            continue
        # Halfway the season only the sowings that are left are planned.
        usual = OPEN if OPEN in options else next(iter(options))
        share = len(options[usual]) / len(_options(_in_place(crop, usual, crops.zone, start), info, 1))
        todo = max(1, round(info.batches * share)) - sum(month >= first_month for month in done.values())
        groups: dict[str, list[list[Block]]] = {}
        for location, found in options.items():
            if left := [option for option in found if option.ground_month not in done.values()]:
                groups[location] = _batches(left, todo)
        if todo < 1 or not groups:
            continue
        per_batch = ceil(info.plants(persons, wish.get("amount", "normal")) / info.batches)
        demands.extend(
            _Demand(
                crop,
                per_batch,
                max(done, default=0) + index + 1,
                {location: group[index] for location, group in groups.items() if index < len(group)},
            )
            for index in range(max(len(group) for group in groups.values()))
        )
    plan.needed_m2 = _peak(demands)

    if not garden.beds:
        # Without beds there is still a calendar and a shopping list.
        plan.blocks = kept + [_copy(d.usual, count=d.count, batch=d.batch) for d in demands]
        _sort(plan.blocks)
        return plan

    orders: list[Callable[[_Demand], Any]] = [
        lambda d: (not d.usual.perennial, -d.area, d.crop.id, d.batch),
        lambda d: (d.crop.family, -d.area, d.crop.id, d.batch),
        lambda d: (d.usual.ground_month, -d.area, d.crop.id, d.batch),
    ]
    best: _Layout | None = None
    for scale in SCALES:
        layouts = []
        for order in orders:
            layout = _Layout(garden, crops, year, present, kept, start)
            for demand in sorted(demands, key=order):
                count = max(1, round(demand.count * scale))
                layout.place(demand.crop, count, demand.options, demand.batch)
            layouts.append(layout)
        best = max(layouts, key=lambda item: (-len(item.missing), item.score))
        plan.scale = scale
        if not best.missing:
            break
    assert best is not None
    plan.blocks = kept + best.blocks
    placed = {block.crop_id for block in plan.blocks}
    plan.unplaced = [crop_id for crop_id in best.missing if crop_id not in placed]
    _sort(plan.blocks)
    return plan


def move_block(block: Block, bed: Bed, garden: Garden, crop: Crop, info: Yield, start: int = 1) -> None:
    """Put a block in another bed. Months change when the new bed is in another kind of place."""
    old = garden.find_bed(block.bed_id)
    block.bed_id = bed.id
    if _started(block, garden) or (old.location if old else OPEN) == bed.location:
        return
    options = _options(_in_place(crop, bed.location, garden.zone, start), info, 1)
    option = min(options, key=lambda o: (o.harvest_from > 12, abs(o.ground_month - block.ground_month)), default=None)
    if option is not None:
        keep = ("id", "crop_id", "count", "bed_id", "batch", "plant_uid")
        for key in Block.__slots__:
            if key not in keep:
                setattr(block, key, getattr(option, key))


def _sort(blocks: list[Block]) -> None:
    blocks.sort(key=lambda b: (b.sow_month or b.ground_month, b.ground_month, b.crop_id, b.batch))


def _started(block: Block, garden: Garden) -> bool:
    plant = garden.get(block.plant_uid) if block.plant_uid else None
    return plant is not None and bool(plant.log)


# ---------- showing the plan ----------


def _done_actions(block: Block, garden: Garden) -> set[str]:
    """Return the tasks of a block that are in the planting diary."""
    plant = garden.get(block.plant_uid) if block.plant_uid else None
    if plant is None:
        return set()
    done = {item["action"] for item in plant.log}
    if done & set(GROUND_ACTIONS) - {block.sow_action}:
        # In the bed, so the raising is behind us too.
        done |= {block.ground_action, block.sow_action or ""}
    return done & {block.ground_action, block.sow_action}


def block_action(block: Block, action: str) -> bool:
    """Return whether an action is a task of this block."""
    return action in (block.ground_action, block.sow_action)


def describe_plan(
    plan: YearPlan,
    garden: Garden,
    crops: CropDatabase,
    yields: Yields,
    language: str,
    shop_url: Callable[[str], str | None],
) -> dict[str, Any]:
    """Return the plan for the dashboard: blocks, tasks per month and the shopping list."""
    beds: dict[str, Bed] = {bed.id: bed for bed in garden.beds}
    blocks: list[dict[str, Any]] = []
    tasks: list[dict[str, Any]] = []
    shopping: dict[str, dict[str, Any]] = {}
    linked = {block.plant_uid for block in plan.blocks if block.plant_uid}
    present = _present_plants(garden, crops, yields, plan.year, plan.persons, linked, plan.start)

    for block in plan.blocks:
        crop = crops.get(block.crop_id)
        if crop is None:
            continue
        bed = beds.get(block.bed_id or "")
        enemies, friends = set(crops.enemies(crop.id)), set(crops.friends(crop.id))
        neighbours = [
            (other.crop_id, other.months)
            for other in [*plan.blocks, *present]
            if bed and other is not block and other.bed_id == bed.id and other.crop_id != crop.id
        ]
        together = {
            other_id
            for other_id, months in neighbours
            if months.start < block.months.stop and block.months.start < months.stop
        }
        rotation = garden.rotation_conflicts(block.bed_id if bed else None, crop.family, plan.year, block.plant_uid, plan.start)
        done = _done_actions(block, garden)
        name = crop.name(language)
        common = {
            "crop_id": crop.id,
            "name": name,
            "count": block.count,
            "bed_id": bed.id if bed else None,
            "bed": bed.name if bed else None,
        }
        # Densely sown crops are easier to read as metres of row than as a number of seeds.
        row_m = round(block.count * crop.spacing_cm / 100, 1) if crop.spacing_cm <= 15 else None
        blocks.append(
            {
                **common,
                "id": block.id,
                "batch": block.batch,
                "sow_action": block.sow_action,
                "sow_month": block.sow_month,
                "ground_action": block.ground_action,
                "ground_month": block.ground_month,
                "harvest_from": block.harvest_from + 12 * block.harvest_after,
                "end_month": block.end_month,
                "perennial": block.perennial,
                "area_m2": round(block.count * plant_area(crop), 2),
                "row_m": row_m,
                "done": sorted(done),
                "friends": sorted(crops.get(i).name(language) for i in together & friends),  # type: ignore[union-attr]
                "enemies": sorted(crops.get(i).name(language) for i in together & enemies),  # type: ignore[union-attr]
                "rotation": sorted({f"{p.name} ({p.season_year})" for p in rotation}),
            }
        )
        for action, month in ((block.sow_action, block.sow_month), (block.ground_action, block.ground_month)):
            if action and month:
                tasks.append(
                    {
                        **common,
                        "block_id": block.id,
                        "month": month,
                        "action": action,
                        "row_m": row_m,
                        "seedlings": block.buy_seedlings,
                        "done": action in done,
                    }
                )
        if not done:
            item = shopping.setdefault(
                crop.id,
                {
                    "crop_id": crop.id,
                    "name": name,
                    "count": 0,
                    "kind": _shopping_kind(crop, block),
                    "in_stock": False,
                    "shop_url": shop_url(name),
                },
            )
            item["count"] += block.count
            item["in_stock"] = item["kind"] in ("seed", "bulb", "tuber") and _in_stock(garden, crops, crop.id, plan.year)
    tasks.sort(key=lambda task: (task["month"], task["action"], task["name"]))

    def names(crop_ids: list[str]) -> list[str]:
        return [crop.name(language) for crop_id in crop_ids if (crop := crops.get(crop_id))]

    return {
        "year": plan.year,
        "start_month": plan.start,
        "persons": plan.persons,
        "wishes": plan.wishes,
        "scale": plan.scale,
        "needed_m2": plan.needed_m2,
        "beds_m2": round(sum(bed_m2(bed) for bed in garden.beds), 1),
        "unplaced": names(plan.unplaced),
        "present": names(plan.present),
        "too_late": names(plan.too_late),
        "blocks": blocks,
        "tasks": tasks,
        "shopping": sorted(shopping.values(), key=lambda item: item["name"]),
    }


def _shopping_kind(crop: Crop, block: Block) -> str:
    return "plant" if block.buy_seedlings else crop.kind


def _in_stock(garden: Garden, crops: CropDatabase, crop_id: str, year: int) -> bool:
    """Whether there are seeds in stock that still germinate well in the plan year."""
    return any(
        (last := seed.last_good_year(crops)) is None or last >= year
        for seed in garden.seeds
        if seed.crop_id == crop_id
    )


# ---------- storage ----------


class YearPlans:
    """The saved plans, one per year."""

    def __init__(self, hass: HomeAssistant, yields: Yields) -> None:
        """Initialize."""
        self.yields = yields
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._plans: dict[int, YearPlan] = {}
        self._active: int | None = None  # the year that was planned last
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self) -> None:
        """Load the plans from storage."""
        self.fill(await self._store.async_load() or {})

    def fill(self, data: dict[str, Any]) -> None:
        """Take over the plans as they were stored, or as they are in a backup. Does not save them."""
        self._plans = {item["year"]: YearPlan.from_dict(item) for item in data.get("plans", [])}
        self._active = data.get("active")

    def get(self, year: int) -> YearPlan | None:
        """Return the plan of a year."""
        return self._plans.get(year)

    def current(self, today: date) -> YearPlan | None:
        """Return the plan to show: the one made last, unless its year is over."""
        years = [year for year, plan in self._plans.items() if year >= season_year(today, plan.start)]
        if self._active in years:
            return self._plans[self._active]
        return self._plans[min(years)] if years else None

    def find_block(self, block_id: str) -> tuple[YearPlan, Block] | None:
        """Find a block in any plan."""
        return next(
            ((plan, block) for plan in self._plans.values() for block in plan.blocks if block.id == block_id), None
        )

    async def async_save(self, plan: YearPlan) -> None:
        """Save a plan."""
        self._plans[plan.year] = plan
        self._active = plan.year
        await self._async_write()

    async def async_delete(self, year: int) -> None:
        """Remove a plan. Plants in the garden stay."""
        self._plans.pop(year, None)
        await self._async_write()

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call the listener whenever a plan changes."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    def as_stored(self) -> dict[str, Any]:
        """Return all plans, as they are stored and as they go in a backup."""
        return {"plans": [plan.as_dict() for plan in self._plans.values()], "active": self._active}

    async def async_replace(self, data: dict[str, Any]) -> None:
        """Store other plans instead of these. They are there once Harvestino loads again."""
        await self._store.async_save(data)

    async def _async_write(self) -> None:
        await self._store.async_save(self.as_stored())
        for listener in list(self._listeners):
            listener()


def waiting_plant(garden: Garden, crop_id: str) -> GardenPlant | None:
    """Return a plant that is on the list but not started, to use for a planned block."""
    return next(
        (plant for plant in garden.growing if plant.crop_id == crop_id and not plant.log and not plant.planted_on),
        None,
    )
