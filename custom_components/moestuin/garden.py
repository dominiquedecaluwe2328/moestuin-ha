"""The user's own garden: the plants that are in it, stored in Home Assistant."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import date, timedelta
from typing import Any
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .climate import TEMPERATE, feed_season, season_start, season_year, water_season
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    BEGIN_ACTIONS,
    CARE_ACTIONS,
    DOMAIN,
    FERTILIZE_INTERVAL_DAYS,
    FERTILIZE_MONTHS,
    IN_GROUND_ACTIONS,
    INDOOR_START_DAYS,
    PICK_PAUSE_DAYS,
    QUESTION_STANDING,
    QUICK_HARVEST_DAYS,
    DEFAULT_PLAN_LENGTH_CM,
    DEFAULT_PLAN_WIDTH_CM,
    LOG_CHECKUP,
    LOG_FERTILIZE,
    LOG_SET_OUT,
    LOG_PROBLEM,
    LOG_PHOTO,
    LOG_WATER,
    RECENT_START_DAYS,
    ROTATION_FAMILIES,
    ROTATION_YEARS,
)
from .crops import Crop, CropDatabase, Variety
from .locations import OPEN, place_months
from .notebook import Note
from .seeds import Seed
from .soils import bed_soil, feed_days
from .sow_trays import SowTray
from .surfaces import GRASS, SURFACES, stored_areas
from .tasks import Task, is_put_off
from .texts import month_ranges, text
from .units import METRIC, Units, in_kilos
from .who import LOGGED_BY

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.garden"

# A longer wait for the harvest months means that this season is over.
MAX_HARVEST_WAIT_DAYS = 200

DETAIL_FIELDS = ("sun", "water", "feeding", "soil")


@dataclass(slots=True)
class GardenPlant:
    """One plant (or row of plants) in the user's garden."""

    uid: str
    name: str
    crop_id: str | None = None
    planted_on: str | None = None
    notes: str | None = None
    harvested: bool = False
    source: str = "database"  # database, ai, manual or own (own name, below a crop from the list)
    details: dict[str, Any] = field(default_factory=dict)
    photo_url: str | None = None
    photo_page: str | None = None
    # Planting diary: [{"id", "date", "action", "note", "by"}], see LOG_ACTIONS.
    log: list[dict[str, Any]] = field(default_factory=list)
    kind: str | None = None  # seed, plant, bulb, tuber, green_manure
    family: str | None = None
    bed_id: str | None = None
    # Spot in the bed: {"x", "y", "width", "length"} in cm from its top left corner.
    # None: no spot chosen, the drawing picks one.
    area: dict[str, int] | None = None
    # After the season: {"rating": 1-5, "verdict": repeat/maybe/avoid, "note", "date"}.
    review: dict[str, Any] | None = None
    variety: str | None = None  # id of a variety in varieties.json
    added_on: str | None = None  # None: from before this was remembered
    # Will be sown or planted on a day that is still to come: {"date", "action"}.
    # It moves to the diary once the user says that it is done.
    planned: dict[str, str] | None = None
    count: int | None = None  # how many plants stand here; None: not filled in
    # Every plant on a spot of its own: [[x, y], ...] in cm from the top left corner of the bed.
    # The area is then the box around them. None: they stand in rows in the area.
    spots: list[list[int]] | None = None
    # In a tray to be raised: {"id", "cells", "empty"}, see raising.py.
    sow_tray: dict[str, Any] | None = None

    @classmethod
    def from_crop(cls, crop: Crop, language: str, variety: Variety | None = None) -> GardenPlant:
        """Create a plant from a crop (and optionally one of its varieties)."""
        details = crop_details(crop, variety)
        return cls(
            uid=uuid.uuid4().hex,
            name=variety.name(language) if variety else crop.name(language),
            crop_id=crop.id,
            source="database",
            details=details,
            kind=crop.kind,
            family=crop.family,
            variety=variety.id if variety else None,
        )

    def belong_to(self, crop: Crop | None) -> None:
        """Make a name the user made up a variety of a crop from the list, or of none."""
        self.source = "own" if crop else "manual"
        self.crop_id, self.kind, self.family = (crop.id, crop.kind, crop.family) if crop else (None, None, None)
        self.variety = None
        self.details = crop_details(crop, None) if crop else {}

    def own_variety(self, crops: CropDatabase, language: str) -> tuple[str | None, str | None]:
        """Return the id and the name of the variety, from the list or made up by the user."""
        if self.source == "own":
            return f"own:{self.name.strip().lower()}", self.name
        variety = crops.variety(self.variety) if self.variety else None
        return (variety.id, variety.name(language)) if variety else (None, None)

    def tips(self, language: str) -> dict[str, str]:
        """Return the growing tips (thinning, water, fertilizer, care) in a language."""
        return {
            key: value.get(language) or value.get("en") or value.get("nl") or ""
            for key, value in (self.details.get("tips") or {}).items()
            if isinstance(value, dict)
        }

    def current_tips(self, language: str) -> dict[str, str]:
        """Return the tips that help now: once it is harvested, growing tips no longer do."""
        if not self.harvested and not self.picked:
            return self.tips(language)
        after = self.details.get("after") or {}
        return {"after": after.get(language) or after.get("en") or text(language, "after_harvest")}

    def put_in(self, bed_id: str | None) -> None:
        """Put the plant in a bed (None: in no bed). In another bed its old spot means nothing."""
        if bed_id != self.bed_id:
            self.area = self.spots = None
        self.bed_id = bed_id

    @property
    def season_year(self) -> int | None:
        """Return the year this plant was in the ground (first diary entry)."""
        return self.season()

    def season(self, start: int = 1) -> int | None:
        """Return in which garden year this plant was started, for a year that begins in month start."""
        days = [item["date"] for item in self.log] or ([self.planted_on] if self.planted_on else [])
        return season_year(date.fromisoformat(min(days)), start) if days else None

    # ---------- planting diary ----------

    def add_log(
        self,
        action: str,
        day: date,
        note: str | None = None,
        amount: float | None = None,
        unit: str | None = None,
        photo: str | None = None,
        job: str | None = None,
        batch: str | None = None,
    ) -> dict[str, Any]:
        """Record something done with this plant. Entries with the same batch were recorded in one go."""
        entry: dict[str, Any] = {"id": uuid.uuid4().hex[:12], "date": day.isoformat(), "action": action, "note": note or None}
        if amount is not None:
            amount, unit = in_kilos(amount, unit)
            entry["amount"] = amount
            entry["unit"] = unit or "kg"
        if photo:
            entry["photo"] = photo
        if job:
            entry["job"] = job
        if batch:
            entry["batch"] = batch
        if by := LOGGED_BY.get():
            entry["by"] = by
        self.log.append(entry)
        self.log.sort(key=lambda item: item["date"])
        if action in BEGIN_ACTIONS:
            self.planned = None  # it has begun
        if action not in (LOG_FERTILIZE, LOG_WATER, LOG_PROBLEM, LOG_PHOTO, LOG_CHECKUP, ACTION_HARVEST, *CARE_ACTIONS) and (self.planted_on is None or day.isoformat() < self.planted_on):
            self.planted_on = day.isoformat()
        return entry

    def begin(self, action: str, day: date, today: date, note: str | None = None) -> dict[str, Any]:
        """Record how and when this plant begins. A day that is still to come is a plan, not a diary entry."""
        if day <= today:
            return self.add_log(action, day, note)
        self.planned = {"date": day.isoformat(), "action": action}
        if note:
            self.notes = "\n".join(filter(None, [self.notes, note]))
        return {**self.planned, "planned": True}

    @property
    def begin_action(self) -> str:
        """Return how a plant begins when only its date is known."""
        return LOG_SET_OUT if self.kind in ("bulb", "tuber") else ACTION_PLANT_OUT

    @property
    def planned_on(self) -> date | None:
        """Return the day on which this plant will be sown or planted."""
        return date.fromisoformat(self.planned["date"]) if self.planned else None

    def _plan_coming_starts(self, today: date) -> None:
        """Turn a sowing or planting with a day still to come into a plan. It used to be a diary entry."""
        iso = today.isoformat()
        coming = [item for item in self.log if item["action"] in BEGIN_ACTIONS and item["date"] > iso]
        if not coming:
            return
        self.log = [item for item in self.log if item not in coming]
        self.planned = self.planned or {"date": coming[0]["date"], "action": coming[0]["action"]}
        if self.planned_on and self.planted_on and self.planted_on > iso:
            self.planted_on = None

    def set_review(
        self, day: date, rating: int | None = None, verdict: str | None = None, note: str | None = None
    ) -> dict[str, Any]:
        """Store (or update) how this plant did this season."""
        review = dict(self.review or {})
        if rating is not None:
            review["rating"] = rating
        if verdict is not None:
            review["verdict"] = verdict
        if note is not None:
            review["note"] = note or None
        review["date"] = day.isoformat()
        self.review = review
        return review

    @property
    def harvest_totals(self) -> dict[str, float]:
        """Return the harvested amount per unit."""
        totals: dict[str, float] = {}
        for item in self.log:
            if item["action"] == ACTION_HARVEST and item.get("amount") is not None:
                unit = item.get("unit") or "kg"
                totals[unit] = round(totals.get(unit, 0) + float(item["amount"]), 3)
        return totals

    def remove_log(self, entry_id: str) -> bool:
        """Remove a diary entry. Return whether it existed."""
        before = len(self.log)
        self.log = [item for item in self.log if item["id"] != entry_id]
        return len(self.log) != before

    def ensure_log(self) -> None:
        """Give plants from before the diary existed a first entry from their date."""
        if self.log or not self.planted_on:
            return
        self.log.append({"id": "start", "date": self.planted_on, "action": self.begin_action, "note": None})

    def _last(self, actions: list[str]) -> date | None:
        days = [item["date"] for item in self.log if item["action"] in actions]
        return date.fromisoformat(max(days)) if days else None

    def _first(self, actions: list[str]) -> date | None:
        days = [item["date"] for item in self.log if item["action"] in actions]
        return date.fromisoformat(min(days)) if days else None

    @property
    def fertilize_interval(self) -> int | None:
        """Days between feeds, or None for plants that need no feeding."""
        if self.kind == "green_manure":
            return None
        days = FERTILIZE_INTERVAL_DAYS.get(str(self.details.get("feeding")))
        return feed_days(days, self.ground) if days else None

    @property
    def last_fertilized(self) -> date | None:
        """Return when this plant was last fed."""
        return self._last([LOG_FERTILIZE])

    def next_fertilize(self, today: date | None = None) -> date | None:
        """Return when this plant should be fed next.

        May be in the past, but only during the feeding season: a feed that was missed
        in September is not advised in December, but moves to April.
        """
        interval = self.fertilize_interval
        if self.harvested or self.picked or interval is None:
            return None
        base = self.last_fertilized or self._first(IN_GROUND_ACTIONS)
        if base is None:
            return None  # not in the ground yet
        today = today or dt_util.now().date()
        due = fertilize_season(base + timedelta(days=interval), self.feed_months)
        season = fertilize_season(today, self.feed_months)
        return due if season == today else max(due, season)

    @property
    def ground(self) -> str | None:
        """Return the kind of soil this plant stands in, when the user told us."""
        return self.details.get("ground")

    @property
    def climate(self) -> str:
        """Return the climate of the garden."""
        return self.details.get("climate") or TEMPERATE

    @property
    def feed_months(self) -> tuple[int, ...]:
        """Return the feeding season in the climate of the garden."""
        return tuple(self.details.get("feed_months") or FERTILIZE_MONTHS)

    def fertilize_dates(self, until: date, first: date | None = None) -> list[date]:
        """Return the planned feeding dates from the next one up to a date."""
        interval = self.fertilize_interval
        upcoming = first or self.next_fertilize()
        dates: list[date] = []
        while upcoming is not None and interval and upcoming <= until and len(dates) < 60:
            dates.append(upcoming)
            upcoming = fertilize_season(upcoming + timedelta(days=interval), self.feed_months)
        return dates

    def months(self, location: str = OPEN) -> dict[str, list[int]]:
        """Return the calendar of this plant, adjusted to where it stands."""
        return place_months(self.details, self.min_temp_c, location, self.climate)

    def outdoor_months(self, location: str = OPEN) -> set[int]:
        """Return the months in which this plant is normally outside in the garden.

        That is from the first month it is sown outdoors or planted out, up to and
        including the last harvest month. Empty when the plant has no calendar.
        """
        months = self.months(location)
        return outdoor_months(
            months[ACTION_SOW_OUTDOORS], months[ACTION_PLANT_OUT], months[ACTION_HARVEST]
        )

    def in_season(self, day: date, location: str = OPEN) -> bool:
        """Return True when this plant is outside in the garden on the given day.

        A diary entry (sown outdoors, planted out, set out) in the last weeks counts
        too, so a plant put out early still gets its frost warning. The automatic
        first entry made when a plant is added to the list does not count: adding
        basil to the list in December does not mean it stands outside.
        """
        if self.harvested or (self.planned and not self.in_ground):
            return False
        started = [
            date.fromisoformat(item["date"])
            for item in self.log
            if item["action"] in IN_GROUND_ACTIONS and item.get("id") != "start"
        ]
        if any(start <= day and (day - start).days <= RECENT_START_DAYS for start in started):
            return True
        if not any(self.details.get(action) for action in ACTIONS):
            # No calendar known (added by hand): assume the usual growing season.
            return day.month in water_season(self.climate)
        return day.month in self.outdoor_months(location)

    # ---------- harvest ----------

    @property
    def eaten(self) -> bool:
        """Return False for a plant that is only there for the garden."""
        return bool(self.details.get("eaten", True))

    @property
    def pick(self) -> bool:
        """Return True for a herb that stays for years: pick what you need, whenever you like."""
        return bool(self.details.get("pick"))

    @property
    def lasting(self) -> bool:
        """Return True for a plant that comes back every year."""
        if "lasting" in self.details:
            return bool(self.details["lasting"])
        return self.kind == "plant" and self.details.get("days_to_harvest") is None

    def _starts(self) -> list[tuple[date, str]]:
        """Return when this plant was sown, planted out or set out, first one first."""
        return sorted(
            (date.fromisoformat(item["date"]), item["action"])
            for item in self.log
            if item["action"] in BEGIN_ACTIONS
        )

    @property
    def coming_start(self) -> tuple[date, str] | None:
        """Return the start of a plant that is not in the ground yet: planned, or sown indoors already."""
        if self.in_ground or self.harvested:
            return None
        if self.planned:
            return self.planned_on, self.planned["action"]
        return next(iter(self._starts()), None)

    @property
    def in_ground(self) -> bool:
        """Return True when the diary says this plant went into the garden."""
        return any(item["action"] in IN_GROUND_ACTIONS for item in self.log)

    @property
    def last_harvest(self) -> date | None:
        """Return the last harvest in the diary, unless the user said later that there is still some left."""
        last = self._last([ACTION_HARVEST])
        return None if last and self._still_there_since(last) else last

    def _still_there_since(self, day: date) -> bool:
        """Return True when the user said on or after a day that there is still some left."""
        return any(
            item["action"] == LOG_CHECKUP and item.get("question") == QUESTION_STANDING and item.get("answer") == "good"
            and item["date"] >= day.isoformat()
            for item in self.log
        )

    @property
    def picked(self) -> bool:
        """Return True for a crop that is harvested in one go, such as onions, once that is done."""
        if self.harvested or not self.details.get("once") or (last := self.last_harvest) is None:
            return False
        starts = self._starts()
        return not starts or last >= starts[-1][0]  # not sown again since

    def _ready_on(self, start: date, action: str) -> date:
        """Return the first day on which there can be something to harvest."""
        days = self.details.get("days_to_harvest") or 0
        if action == ACTION_PLANT_OUT:
            days = max(days - INDOOR_START_DAYS, 0)
        return start + timedelta(days=days)

    def ready_by(self, day: date) -> bool:
        """Return True when this plant stands long enough to have given a harvest."""
        starts = self._starts()
        return not starts or self._ready_on(*starts[0]) <= day

    def ready_to_harvest(self, today: date, location: str = OPEN) -> bool:
        """Return True for a plant that was sown or planted long enough ago, in its harvest months."""
        if self.harvested or self.pick or not self.in_ground:
            return False
        if today.month not in self.months(location)[ACTION_HARVEST]:
            return False
        if self.picked or ((last := self.last_harvest) and (today - last).days < PICK_PAUSE_DAYS):
            return False
        # Harvest months also come back later in the year, when the plant itself is long finished.
        end = self.harvest_end(location)
        if end and end < today and not self._still_there_since(end):
            return False
        start, action = self._starts()[0]
        if today.year < start.year + (self.details.get("harvest_after") or 0):
            return False
        # Still counts when it gets ready later this weekend.
        return self._ready_on(start, action) <= today + timedelta(days=1)

    def ripe_between(self, first: date, last: date, location: str = OPEN) -> bool:
        """Return True when this plant can be ripe in (part of) a month."""
        if self.harvested or self.pick or self.picked or not self.in_ground:
            return False
        if first.month not in self.months(location)[ACTION_HARVEST]:
            return False
        start, action = self._starts()[0]
        if first.year < start.year + (self.details.get("harvest_after") or 0) or self._ready_on(start, action) > last:
            return False
        end = self.harvest_end(location)
        return end is None or end >= first

    def harvest_end(self, location: str, coming: tuple[date, str] | None = None) -> date | None:
        """Return the day after which this plant is normally finished, where the garden is.

        With a coming start: when it would be finished after that one.

        None for plants that stay for years, for plants that have not begun, and when the
        harvest months are not known.
        """
        months = set(self.months(location)[ACTION_HARVEST])
        if self.lasting or not months:
            return None
        ends = []
        for start, action in [coming] if coming else self._starts():
            ready = self._ready_on(start, action)
            end = _harvest_run_end(ready, months)
            if (end - ready).days > 200 and ready.month not in months and any(
                month in months for month in _months_between(start, ready)
            ):
                end = ready  # it got ready just after the season
            if self.details.get("quick"):
                end = min(end, _month_end(_month_end(ready) + timedelta(days=1)))
            ends.append(max(end, ready + timedelta(days=QUICK_HARVEST_DAYS)))
        return max(ends, default=None)

    def harvest_from(self, location: str, start: date, action: str) -> date | None:
        """Return the first day with something to harvest after a start, or None when that is not known.

        Also None when it is too late in the season to still get a harvest from it.
        """
        months = self.months(location)[ACTION_HARVEST]
        after = self.details.get("harvest_after") or 0
        if self.pick or self.kind == "green_manure" or not (months or self.details.get("days_to_harvest")):
            return None
        ready = self._ready_on(start, action)
        if after:
            ready = max(ready, date(start.year + after, 1, 1))
        first = ready
        while months and first.month not in months:
            first = _month_end(first) + timedelta(days=1)
        return None if (first - ready).days > MAX_HARVEST_WAIT_DAYS and not after and not self.lasting else first

    def expected_harvest(self, location: str = OPEN) -> date | None:
        """Return from when there is something to harvest, by the diary or by the plan."""
        if self.harvested or self.picked:
            return None
        if starts := self._starts():
            return self.harvest_from(location, *starts[0])
        return self.harvest_from(location, self.planned_on, self.planned["action"]) if self.planned else None

    def harvest_state(self, today: date, location: str = OPEN) -> str:
        """Return how far this plant is: planned, growing, ready, picked, over, or pick for herbs that stay."""
        if self.harvested:
            return "harvested"
        if self.pick:
            return "pick"
        if self.picked:
            return "picked"
        if self.ready_to_harvest(today, location):
            return "ready"
        if (end := self.harvest_end(location)) and end < today:
            return "over"
        return "growing" if self.in_ground else "planned"

    @property
    def min_temp_c(self) -> float | None:
        """Return the lowest temperature this plant tolerates."""
        value = self.details.get("min_temp_c")
        return float(value) if isinstance(value, (int, float)) else None

    def describe(self, language: str, location: str = OPEN, units: Units = METRIC) -> str:
        """Return a readable description for the to-do list and the dashboard."""
        lines: list[str] = []
        for key in DETAIL_FIELDS:
            value = self.details.get(key)
            if value:
                label = text(language, f"label.{key}")
                lines.append(f"{label}: {text(language, f'{key}.{value}')}")
        if self.min_temp_c is not None:
            lines.append(f"{text(language, 'label.min_temp')}: {units.degrees(self.min_temp_c, language)}")
        if litres := self.details.get("water_l_m2_week"):
            lines.append(f"{text(language, 'label.water_amount')}: {text(language, 'water_amount').format(litres=litres)}")
        if (germ := self.details.get("germination_min_c")) is not None:
            lines.append(f"{text(language, 'label.germination')}: {units.degrees(germ, language)}")
        if spacing := self.details.get("spacing_cm"):
            lines.append(f"{text(language, 'label.spacing')}: {spacing} cm")
        if rows := self.details.get("row_spacing_cm"):
            lines.append(f"{text(language, 'label.row_spacing')}: {rows} cm")
        for action, months in self.months(location).items():
            if action == ACTION_HARVEST and self.pick:
                lines.append(f"{text(language, action)}: {text(language, 'pick_any_time' if self.eaten else 'not_eaten')}")
            elif months:
                lines.append(f"{text(language, action)}: {month_ranges(months, language)}")
        for key, tip in self.current_tips(language).items():
            lines.append(f"{text(language, f'tip.{key}')}: {tip}")
        if self.photo_page:
            lines.append(f"{text(language, 'label.photo')}: {self.photo_page}")
        if self.source == "ai":
            lines.append(text(language, "label.source_ai"))
        if self.notes:
            lines.append("")
            lines.append(self.notes)
        return "\n".join(lines)

    def as_attributes(self, language: str, location: str = OPEN) -> dict[str, Any]:
        """Return a compact dict for entity attributes and the dashboard card."""
        return {
            "uid": self.uid,
            "name": self.name,
            "crop_id": self.crop_id,
            "planted_on": self.planted_on,
            "harvested": self.harvested,
            "source": self.source,
            "photo_url": self.photo_url,
            "photo_page": self.photo_page,
            **{
                key: text(language, f"{key}.{self.details[key]}")
                for key in DETAIL_FIELDS
                if self.details.get(key)
            },
            "min_temp_c": self.min_temp_c,
            "spacing_cm": self.details.get("spacing_cm"),
            "row_spacing_cm": self.details.get("row_spacing_cm"),
            "germination_min_c": self.details.get("germination_min_c"),
            "water_l_m2_week": self.details.get("water_l_m2_week"),
            "ground": self.ground,
            "sun_key": self.details.get("sun"),
            "variety": self.variety,
            "icon": self.details.get("icon"),
            "variety_type": (self.details.get("variety_type") or {}).get(language),
            "tips": self.current_tips(language),
            "days_to_harvest": self.details.get("days_to_harvest"),
            # Herbs that stay for years have no harvest period.
            "months": {**self.months(location), **({ACTION_HARVEST: []} if self.pick else {})},
            "lasting": self.lasting,
            "eaten": self.eaten,
            "harvest_state": self.harvest_state(dt_util.now().date(), location),
            "planned": dict(self.planned) if self.planned else None,
            "harvest_from": _iso(self.expected_harvest(location)),
            "location": location,
            "kind": self.kind,
            "feeding_key": self.details.get("feeding"),
            "fertilize_every_days": self.fertilize_interval,
            "last_fertilized": _iso(self.last_fertilized),
            "next_fertilize": _iso(self.next_fertilize()),
            "feed_months": list(self.feed_months),
            "log": [dict(item) for item in self.log],
            "family": self.family,
            "bed_id": self.bed_id,
            "area": dict(self.area) if self.area else None,
            "spots": [list(spot) for spot in self.spots] if self.spots else None,
            "year": self.season_year,
            "review": dict(self.review) if self.review else None,
            "harvest_totals": self.harvest_totals,
            "count": self.count,
            "own_photo": next(
                (item["photo"] for item in reversed(self.log) if item.get("photo")), None
            ),
        }


def _iso(day: date | None) -> str | None:
    return day.isoformat() if day else None


def outdoor_months(sow_outdoors: list[int], plant_out: list[int], harvest: list[int]) -> set[int]:
    """Return the months a crop stands outside: from sowing/planting out up to the last harvest.

    Works across the turn of the year (garlic planted in October, harvested in July).
    A crop that is never sown outdoors or planted out (sprouts such as alfalfa) is
    never outside.
    """
    starts = {int(m) for m in [*sow_outdoors, *plant_out] if 1 <= int(m) <= 12}
    if not starts:
        return set()
    harvests = {int(m) for m in harvest if 1 <= int(m) <= 12}
    months = set(harvests)
    for start in starts:
        month = start
        # Walk forward to the first harvest month, then through the harvest months.
        for _ in range(12):
            months.add(month)
            nxt = month % 12 + 1
            if month in harvests and nxt not in harvests:
                break
            month = nxt
    if {3, 12} <= harvests:
        months |= {1, 2}  # it cannot be dug from frozen ground, but it still stands there
    return months


def _month_end(day: date) -> date:
    """Return the last day of a month."""
    return (day.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)


def _months_between(first: date, last: date) -> set[int]:
    """Return the months from one day up to another."""
    count = (last.year - first.year) * 12 + last.month - first.month
    return {(first.month - 1 + i) % 12 + 1 for i in range(count + 1)}


def _harvest_run_end(day: date, months: set[int]) -> date:
    """Return the end of the first harvest season that is still going on, or starts, after a day."""
    end = _month_end(day)
    for _ in range(12):
        if end.month in months:
            break
        end = _month_end(end + timedelta(days=1))
    for _ in range(12):
        following = _month_end(end + timedelta(days=1))
        if following.month not in months:
            break
        end = following
    return end


def fertilize_season(day: date, months: tuple[int, ...] = FERTILIZE_MONTHS) -> date:
    """Move a feeding date into the feeding season (April - September in the lowlands)."""
    while day.month not in months:
        day = date(day.year + day.month // 12, day.month % 12 + 1, 1)
    return day


def crop_details(crop: Crop, variety: Variety | None = None) -> dict[str, Any]:
    """Return the detail fields of a crop, or of one of its varieties."""
    details: dict[str, Any] = {
        "sun": crop.sun,
        "water": crop.water,
        "feeding": crop.feeding,
        "soil": crop.soil,
        "min_temp_c": crop.min_temp_c,
        "spacing_cm": crop.spacing_cm,
        "days_to_harvest": crop.days_to_harvest,
        "water_l_m2_week": crop.water_l_m2_week,
        "germination_min_c": crop.germination_min_c,
        "row_spacing_cm": crop.row_spacing_cm,
        "tips": {key: dict(value) for key, value in crop.tips.items()},
        "icon": crop.icon,
        "pick": crop.pick,
        "eaten": crop.eaten,
        "once": crop.once,
        "quick": crop.quick,
        "lasting": crop.lasting,
        "harvest_after": crop.harvest_after,
        "after": dict(crop.after),
        **{action: list(crop.months(action)) for action in ACTIONS},
    }
    if variety:
        details.update(variety.details)
        details["tips"].update({key: dict(value) for key, value in variety.tips.items()})
        details["variety_type"] = dict(variety.types)
    return details


@dataclass(slots=True)
class Bed:
    """A bed (or other spot) on the garden plan. Position and size in cm."""

    id: str
    name: str
    x: int = 0
    y: int = 0
    width: int = 120
    length: int = 300
    moisture_entity: str | None = None
    moisture_min: float | None = None
    valve_entity: str | None = None
    water_minutes: int = 15
    last_watered: str | None = None
    location: str = OPEN  # open, raised, greenhouse, cold_frame or pot
    soil: str | None = None  # sand, loam, clay, peat, mixed or potting; None: that of the garden
    sun: str | None = None  # full_sun, partial_shade or shade; None: not known
    # What of the box is soil, see shapes.py. None: all of it, "round", or corners in thousandths of the box.
    outline: str | list[list[int]] | None = None
    cutouts: list[dict[str, Any]] = field(default_factory=list)  # holes: x, y, width, length (cm) and round

    def as_attributes(self) -> dict[str, Any]:
        """Return the bed for the dashboard."""
        return asdict(self)


class Garden:
    """The plants in the user's garden, persisted with a Store."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the garden."""
        self._hass = hass
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._plants: dict[str, GardenPlant] = {}
        self._beds: dict[str, Bed] = {}
        self._seeds: dict[str, Seed] = {}
        self._notes: dict[str, Note] = {}
        self.notebook_changed: str | None = None  # tells the screens to fetch the notes again
        self._tasks: dict[str, Task] = {}
        self.tasks_changed: str | None = None  # the same, for the tasks
        self._sow_trays: dict[str, SowTray] = {}
        self.sow_trays_changed: str | None = None  # the same, for the trays with seedlings
        self.put_off: dict[str, str] = {}  # jobs to do later: "job:plant uid" -> date, see tasks.py
        self.rain: dict[str, float] = {}
        # Severe weather: [{"date", "kind", "value", "sent", "answered"}], see checkups.py.
        self.weather_events: list[dict[str, Any]] = []
        self.snoozed: dict[str, str] = {}  # questions to ask again later: plant uid (or "weather") -> date
        self.soil: str | None = None  # sand, loam, clay, peat or mixed; None: not known
        self.surface = GRASS  # what lies between the beds in the drawing, see surfaces.py
        self.surface_areas: list[dict[str, Any]] = []  # areas and paths with a surface of their own
        self.zone = TEMPERATE  # the climate, for the watering and feeding season
        self.plan_width = DEFAULT_PLAN_WIDTH_CM
        self.plan_length = DEFAULT_PLAN_LENGTH_CM
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self, crops: CropDatabase | None = None, language: str | None = None) -> None:
        """Load the plants from storage, with the names from the list in the given language."""
        await self.async_fill(await self._store.async_load() or {}, crops, language)

    async def async_fill(
        self, data: dict[str, Any], crops: CropDatabase | None = None, language: str | None = None
    ) -> None:
        """Take over a garden as it was stored, or as it is in a backup. Does not save it."""
        self.zone = crops.zone if crops else TEMPERATE
        self.soil = data.get("soil")
        self.surface = surface if (surface := data.get("surface")) in SURFACES else GRASS
        self.surface_areas = stored_areas(data.get("surface_areas"))
        self._beds = {item["id"]: Bed(**item) for item in data.get("beds", [])}
        self._plants = {}
        for item in data.get("plants", []):
            plant = GardenPlant(**item)
            if crops and plant.crop_id and (crop := crops.get(plant.crop_id)):
                plant.kind = plant.kind or crop.kind
                plant.family = plant.family or crop.family
                if plant.source in ("database", "own"):
                    # Keep the calendar and needs in step with the built-in list.
                    plant.details = {**plant.details, **crop_details(crop, crops.variety(plant.variety))}
            plant.ensure_log()
            plant._plan_coming_starts(dt_util.now().date())
            self._keep(plant)
        self._seeds = {item["id"]: Seed(**item) for item in data.get("seeds", [])}
        self._notes = {item["id"]: Note(**item) for item in data.get("notes", [])}
        self._tasks = {item["id"]: Task(**item) for item in data.get("tasks", [])}
        self._sow_trays = {item["id"]: SowTray(**item) for item in data.get("sow_trays", [])}
        self.put_off = dict(data.get("put_off") or {})
        if crops and language:
            named = [*(p for p in self._plants.values() if p.source == "database"), *self._seeds.values()]
            await self._hass.async_add_executor_job(crops.translate_names, named, language)
        self.rain = {str(k): float(v) for k, v in (data.get("rain") or {}).items()}
        self.weather_events = [dict(item) for item in data.get("weather_events", [])]
        self.snoozed = dict(data.get("snoozed") or {})
        plan = data.get("plan") or {}
        self.plan_width = int(plan.get("width", DEFAULT_PLAN_WIDTH_CM))
        self.plan_length = int(plan.get("length", DEFAULT_PLAN_LENGTH_CM))

    def _keep(self, plant: GardenPlant) -> None:
        """Put a plant in the garden, with this climate and its feeding season."""
        plant.details = {k: value for k, value in plant.details.items() if k not in ("climate", "feed_months")}
        if self.zone != TEMPERATE:
            plant.details["climate"] = self.zone
        if (months := feed_season(self.zone)) != FERTILIZE_MONTHS:
            plant.details["feed_months"] = list(months)
        self._plants[plant.uid] = plant
        self._put_ground(plant)

    def _put_ground(self, plant: GardenPlant) -> None:
        """Tell a plant what soil it stands in, because that changes how often it is fed."""
        if soil := self.soil_of(plant):
            plant.details["ground"] = soil
        else:
            plant.details.pop("ground", None)

    def soil_of(self, plant: GardenPlant) -> str | None:
        """Return the kind of soil a plant stands in, or None when that is not known."""
        return bed_soil(self._beds.get(plant.bed_id) if plant.bed_id else None, self.soil)

    @property
    def plants(self) -> list[GardenPlant]:
        """Return all plants, in the order they were added."""
        return list(self._plants.values())

    @property
    def growing(self) -> list[GardenPlant]:
        """Return the plants that are not harvested yet."""
        return [plant for plant in self._plants.values() if not plant.harvested]

    def outside(self, day: date) -> list[GardenPlant]:
        """Return the plants that are outside in the garden on this day (in season)."""
        return [plant for plant in self._plants.values() if plant.in_season(day, self.location_of(plant))]

    def standing_crops(self, day: date) -> set[str]:
        """Return the crops that went into the ground and are not harvested or finished yet."""
        states = ("growing", "ready", "pick")
        return {
            plant.crop_id
            for plant in self._plants.values()
            if plant.crop_id and plant.in_ground and plant.harvest_state(day, self.location_of(plant)) in states
        }

    def harvestable(self, year: int, month: int) -> list[str]:
        """Return the names of the user's own plants that can be ripe in a month, for the calendar."""
        first = date(year, month, 1)
        return sorted({p.name for p in self._plants.values() if p.ripe_between(first, _month_end(first), self.location_of(p))})

    def to_review(self, day: date) -> list[GardenPlant]:
        """Return the plants of the season of this day that have no review yet."""
        start = season_start(self.zone)
        season = season_year(day, start)
        return [plant for plant in self._plants.values() if plant.season(start) == season and not plant.review]

    def location_of(self, plant: GardenPlant) -> str:
        """Return where a plant stands: the place of its bed, or open ground without a bed."""
        bed = self._beds.get(plant.bed_id) if plant.bed_id else None
        return bed.location if bed else OPEN

    def get(self, uid: str) -> GardenPlant | None:
        """Return one plant."""
        return self._plants.get(uid)

    def find(self, ref: str) -> GardenPlant | None:
        """Find a plant by id or by name, preferring plants that are still growing."""
        if plant := self._plants.get(ref):
            return plant
        wanted = ref.strip().casefold()
        matches = [p for p in self._plants.values() if p.name.casefold() == wanted]
        growing = [p for p in matches if not p.harvested]
        return (growing or matches or [None])[-1]

    async def async_belong_to(self, plant: GardenPlant, crop: Crop | None) -> None:
        """Put a plant with its own name below a crop, in all its beds."""
        plants = [p for p in self._plants.values() if p.crop_id == plant.crop_id and not p.variety and p.name.casefold() == plant.name.casefold()]
        for item in plants:
            item.belong_to(crop)
            self._keep(item)
        await self.async_update(*plants)

    def together(self, plant: GardenPlant, harvest_on: date | None = None) -> list[GardenPlant]:
        """Return a plant and the same variety in the other beds, in the order they were added.

        With harvest_on: only where something can have been picked on that day.
        """
        def same(other: GardenPlant) -> bool:
            return (other.crop_id, other.variety, other.name.casefold()) == (plant.crop_id, plant.variety, plant.name.casefold())

        found = [p for p in self.growing if same(p)]
        if plant not in found:
            return [plant]
        if harvest_on:
            # A second sowing that has only just begun gave nothing yet, and what is finished gives no more.
            for test in (
                lambda p: p.in_ground,
                lambda p: p.ready_by(harvest_on),
                lambda p: p.harvest_state(harvest_on, self.location_of(p)) not in ("picked", "over"),
            ):
                found = [p for p in found if test(p)] or found
        return found

    async def async_add(self, *plants: GardenPlant) -> None:
        """Add one or more plants."""
        for plant in plants:
            plant.added_on = plant.added_on or dt_util.now().date().isoformat()
            self._keep(plant)
        await self._async_save()

    async def async_remove_batch(self, batch: str) -> None:
        """Remove diary entries that were recorded in one go."""
        for plant in self._plants.values():
            plant.log = [item for item in plant.log if item.get("batch") != batch]
        await self._async_save()

    async def async_update(self, *plants: GardenPlant) -> None:
        """Store changes to one or more plants."""
        for plant in plants:
            self._keep(plant)
        await self._async_save()

    async def async_remove(self, uids: list[str]) -> None:
        """Remove plants."""
        for uid in uids:
            if plant := self._plants.pop(uid, None):
                self._forget_in_notes("plant_id", uid, plant.name)
                self._forget_in_tasks("plant_id", uid)
        await self._async_save()

    async def async_move(self, uid: str, previous_uid: str | None) -> None:
        """Move a plant to just after another one (or to the top)."""
        plant = self._plants.pop(uid)
        items = list(self._plants.items())
        index = 0
        if previous_uid is not None:
            index = next(i for i, (key, _) in enumerate(items) if key == previous_uid) + 1
        items.insert(index, (uid, plant))
        self._plants = dict(items)
        await self._async_save()

    # ---------- rain ----------

    async def async_record_rain(self, day: date, mm: float) -> None:
        """Remember how much rain fell on a day (kept for 60 days)."""
        self.rain[day.isoformat()] = round(mm, 1)
        cutoff = (day - timedelta(days=60)).isoformat()
        self.rain = {d: v for d, v in self.rain.items() if d >= cutoff}
        await self._async_save()

    # ---------- severe weather and questions ----------

    async def async_record_weather(self, day: date, events: dict[str, float | None], keep_days: int) -> None:
        """Remember severe weather of a day; the value grows while it gets worse."""
        changed = False
        for kind, value in events.items():
            known = next((e for e in self.weather_events if e["date"] == day.isoformat() and e["kind"] == kind), None)
            if known is None:
                self.weather_events.append({"date": day.isoformat(), "kind": kind, "value": value})
                changed = True
            elif known["value"] != value:
                known["value"] = value
                changed = True
        if changed:
            cutoff = (day - timedelta(days=keep_days)).isoformat()
            self.weather_events = [event for event in self.weather_events if event["date"] >= cutoff]
            await self._async_save()

    async def async_snooze(self, key: str, until: date) -> None:
        """Ask a question again on a later day."""
        self.snoozed = {k: v for k, v in self.snoozed.items() if k == "weather" or k in self._plants}
        self.snoozed[key] = until.isoformat()
        await self._async_save()

    async def async_save_changes(self) -> None:
        """Store changes made to several plants or events at once."""
        await self._async_save()

    # ---------- seeds ----------

    @property
    def seeds(self) -> list[Seed]:
        """Return the seed stock."""
        return list(self._seeds.values())

    def get_seed(self, seed_id: str) -> Seed | None:
        """Return one seed packet."""
        return self._seeds.get(seed_id)

    async def async_save_seed(self, seed: Seed) -> None:
        """Add or update a seed packet."""
        self._seeds[seed.id] = seed
        await self._async_save()

    async def async_delete_seed(self, seed_id: str) -> None:
        """Remove a seed packet (used up or thrown away)."""
        self._seeds.pop(seed_id, None)
        await self._async_save()

    # ---------- trays with seedlings ----------

    @property
    def sow_trays(self) -> list[SowTray]:
        """Return the trays to sow in, in the order they were made."""
        return list(self._sow_trays.values())

    def get_sow_tray(self, tray_id: str) -> SowTray | None:
        """Return one tray."""
        return self._sow_trays.get(tray_id)

    async def async_save_sow_tray(self, tray: SowTray) -> None:
        """Add or update a tray."""
        self._sow_trays[tray.id] = tray
        self.sow_trays_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    async def async_delete_sow_tray(self, tray_id: str) -> None:
        """Remove a tray. Its plants stay in the garden, without a tray."""
        self._sow_trays.pop(tray_id, None)
        for plant in self._plants.values():
            if plant.sow_tray and plant.sow_tray["id"] == tray_id:
                plant.sow_tray = None
        self.sow_trays_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    # ---------- notebook ----------

    @property
    def notes(self) -> list[Note]:
        """Return the notes, in the order they were written."""
        return list(self._notes.values())

    def get_note(self, note_id: str) -> Note | None:
        """Return one note."""
        return self._notes.get(note_id)

    async def async_save_note(self, note: Note) -> None:
        """Add or update a note."""
        self._notes[note.id] = note
        self.notebook_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    async def async_delete_note(self, note_id: str) -> None:
        """Remove a note."""
        self._notes.pop(note_id, None)
        self.notebook_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    def _forget_in_notes(self, key: str, ref: str, name: str) -> None:
        """Keep the notes about a plant or bed that is removed."""
        for note in self._notes.values():
            if getattr(note, key) == ref:
                note.forget(key, name)

    # ---------- tasks ----------

    @property
    def tasks(self) -> list[Task]:
        """Return the tasks of the user, in the order they were made."""
        return list(self._tasks.values())

    def get_task(self, task_id: str) -> Task | None:
        """Return one task."""
        return self._tasks.get(task_id)

    async def async_save_task(self, task: Task) -> None:
        """Add or update a task."""
        self._tasks[task.id] = task
        self.tasks_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    async def async_delete_task(self, task_id: str) -> None:
        """Remove a task."""
        self._tasks.pop(task_id, None)
        self.tasks_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    def _forget_in_tasks(self, key: str, ref: str) -> None:
        """Keep the tasks about a plant or bed that is removed."""
        for task in self._tasks.values():
            if getattr(task, key) == ref:
                task.forget(key)
                self.tasks_changed = dt_util.utcnow().isoformat()

    async def async_put_off(self, key: str, until: date | None) -> None:
        """Do a job of Harvestino later, or at its own time again."""
        today = dt_util.now().date().isoformat()
        self.put_off = {k: v for k, v in self.put_off.items() if v >= today and k != key}
        if until:
            self.put_off[key] = until.isoformat()
        self.tasks_changed = dt_util.utcnow().isoformat()
        await self._async_save()

    def next_feed(self, plant: GardenPlant, today: date) -> date | None:
        """Return when to feed a plant, not before the day the user put it off to."""
        upcoming = plant.next_fertilize(today)
        if upcoming and is_put_off(self, LOG_FERTILIZE, plant.uid, upcoming):
            return date.fromisoformat(self.put_off[f"{LOG_FERTILIZE}:{plant.uid}"])
        return upcoming

    # ---------- beds ----------

    @property
    def beds(self) -> list[Bed]:
        """Return all beds."""
        return list(self._beds.values())

    def find_bed(self, ref: str | None) -> Bed | None:
        """Find a bed by id or name."""
        if not ref:
            return None
        if bed := self._beds.get(ref):
            return bed
        wanted = ref.strip().casefold()
        return next((b for b in self._beds.values() if b.name.casefold() == wanted), None)

    async def async_save_bed(self, bed: Bed) -> None:
        """Add or update a bed."""
        self._beds[bed.id] = bed
        await self._async_save()

    async def async_delete_bed(self, bed_id: str) -> None:
        """Remove a bed. Its plants stay in the garden, without a bed."""
        if bed := self._beds.pop(bed_id, None):
            self._forget_in_notes("bed_id", bed_id, bed.name)
            self._forget_in_tasks("bed_id", bed_id)
        for plant in self._plants.values():
            if plant.bed_id == bed_id:
                plant.put_in(None)
        await self._async_save()

    async def async_set_soil(self, soil: str | None) -> None:
        """Set the soil of the garden. Beds with a soil of their own keep it."""
        self.soil = soil
        await self._async_save()

    async def async_set_surface(self, surface: str | None, areas: list[dict[str, Any]] | None) -> None:
        """Set what lies between the beds. None leaves it as it is."""
        if surface is not None:
            self.surface = surface
        if areas is not None:
            self.surface_areas = areas
        await self._async_save()

    async def async_set_plan(self, width: int, length: int) -> None:
        """Set the size of the garden plan."""
        self.plan_width, self.plan_length = width, length
        await self._async_save()

    async def async_setup(self, beds: list[Bed], plants: list[GardenPlant], width: int, length: int) -> None:
        """Fill the garden in one go (used by the setup wizard)."""
        self._beds.update({bed.id: bed for bed in beds})
        for plant in plants:
            plant.added_on = plant.added_on or dt_util.now().date().isoformat()
            self._plants[plant.uid] = plant
        await self.async_set_plan(width, length)

    def rotation_conflicts(
        self, bed_id: str | None, family: str | None, year: int, exclude: str | None = None, start: int = 1
    ) -> list[GardenPlant]:
        """Return earlier plants of the same family in this bed within the rotation period.

        start is the month in which the (garden) year begins.
        """
        if not bed_id or family not in ROTATION_FAMILIES:
            return []
        conflicts = []
        for plant in self._plants.values():
            if plant.uid == exclude or plant.bed_id != bed_id or plant.family != family:
                continue
            plant_year = plant.season(start)
            if plant_year is not None and year - ROTATION_YEARS <= plant_year < year:
                conflicts.append(plant)
        return conflicts

    def reviews(self) -> list[dict[str, Any]]:
        """Return the latest review per crop, newest season first."""
        latest: dict[str, dict[str, Any]] = {}
        for plant in self._plants.values():
            if not plant.review:
                continue
            key = plant.crop_id or plant.name.casefold()
            item = {
                "name": plant.name,
                "crop_id": plant.crop_id,
                "year": plant.season_year or int(plant.review["date"][:4]),
                **plant.review,
            }
            if key not in latest or (item["year"], item["date"]) > (latest[key]["year"], latest[key]["date"]):
                latest[key] = item
        return sorted(latest.values(), key=lambda item: (-item["year"], item["name"]))

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call the listener whenever the garden changes."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    def as_stored(self) -> dict[str, Any]:
        """Return the whole garden, as it is stored and as it goes in a backup."""
        return {
            "plants": [asdict(p) for p in self._plants.values()],
            "beds": [asdict(b) for b in self._beds.values()],
            "seeds": [asdict(s) for s in self._seeds.values()],
            "notes": [asdict(n) for n in self._notes.values()],
            "tasks": [asdict(t) for t in self._tasks.values()],
            "sow_trays": [asdict(t) for t in self._sow_trays.values()],
            "put_off": self.put_off,
            "rain": self.rain,
            "weather_events": self.weather_events,
            "snoozed": self.snoozed,
            "plan": {"width": self.plan_width, "length": self.plan_length},
            "soil": self.soil,
            "surface": self.surface,
            "surface_areas": self.surface_areas,
        }

    async def async_replace(self, data: dict[str, Any]) -> None:
        """Store another garden instead of this one. It is there once Harvestino loads again."""
        await self._store.async_save(data)

    async def _async_save(self) -> None:
        for plant in self._plants.values():
            self._put_ground(plant)  # a bed may have changed
        await self._store.async_save(self.as_stored())
        for listener in list(self._listeners):
            listener()
