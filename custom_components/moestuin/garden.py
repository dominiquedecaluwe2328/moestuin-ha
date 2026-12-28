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
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    CARE_ACTIONS,
    DOMAIN,
    FERTILIZE_INTERVAL_DAYS,
    FERTILIZE_MONTHS,
    IN_GROUND_ACTIONS,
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
from .seeds import Seed
from .texts import month_ranges, text
from .who import LOGGED_BY

STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.garden"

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
    source: str = "database"  # database, ai or manual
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

    def tips(self, language: str) -> dict[str, str]:
        """Return the growing tips (thinning, water, fertilizer, care) in a language."""
        return {
            key: value.get(language) or value.get("en") or value.get("nl") or ""
            for key, value in (self.details.get("tips") or {}).items()
            if isinstance(value, dict)
        }

    def put_in(self, bed_id: str | None) -> None:
        """Put the plant in a bed (None: in no bed). In another bed its old spot means nothing."""
        if bed_id != self.bed_id:
            self.area = None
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
    ) -> dict[str, Any]:
        """Record something done with this plant."""
        entry: dict[str, Any] = {"id": uuid.uuid4().hex[:12], "date": day.isoformat(), "action": action, "note": note or None}
        if amount is not None:
            entry["amount"] = amount
            entry["unit"] = unit or "kg"
        if photo:
            entry["photo"] = photo
        if job:
            entry["job"] = job
        if by := LOGGED_BY.get():
            entry["by"] = by
        self.log.append(entry)
        self.log.sort(key=lambda item: item["date"])
        if action not in (LOG_FERTILIZE, LOG_WATER, LOG_PROBLEM, LOG_PHOTO, LOG_CHECKUP, ACTION_HARVEST, *CARE_ACTIONS) and (self.planted_on is None or day.isoformat() < self.planted_on):
            self.planted_on = day.isoformat()
        return entry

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
        action = LOG_SET_OUT if self.kind in ("bulb", "tuber") else ACTION_PLANT_OUT
        self.log.append({"id": "start", "date": self.planted_on, "action": action, "note": None})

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
        return FERTILIZE_INTERVAL_DAYS.get(str(self.details.get("feeding")))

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
        if self.harvested or interval is None:
            return None
        base = self.last_fertilized or self._first(IN_GROUND_ACTIONS)
        if base is None:
            return None  # not in the ground yet
        today = today or dt_util.now().date()
        due = fertilize_season(base + timedelta(days=interval), self.feed_months)
        season = fertilize_season(today, self.feed_months)
        return due if season == today else max(due, season)

    @property
    def climate(self) -> str:
        """Return the climate of the garden."""
        return self.details.get("climate") or TEMPERATE

    @property
    def feed_months(self) -> tuple[int, ...]:
        """Return the feeding season in the climate of the garden."""
        return tuple(self.details.get("feed_months") or FERTILIZE_MONTHS)

    def fertilize_dates(self, until: date) -> list[date]:
        """Return the planned feeding dates from the next one up to a date."""
        interval = self.fertilize_interval
        upcoming = self.next_fertilize()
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
        if self.harvested:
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

    @property
    def min_temp_c(self) -> float | None:
        """Return the lowest temperature this plant tolerates."""
        value = self.details.get("min_temp_c")
        return float(value) if isinstance(value, (int, float)) else None

    def describe(self, language: str, location: str = OPEN) -> str:
        """Return a readable description for the to-do list and the dashboard."""
        lines: list[str] = []
        for key in DETAIL_FIELDS:
            value = self.details.get(key)
            if value:
                label = text(language, f"label.{key}")
                lines.append(f"{label}: {text(language, f'{key}.{value}')}")
        if self.min_temp_c is not None:
            lines.append(f"{text(language, 'label.min_temp')}: {self.min_temp_c:g}°C")
        if litres := self.details.get("water_l_m2_week"):
            lines.append(f"{text(language, 'label.water_amount')}: {text(language, 'water_amount').format(litres=litres)}")
        if (germ := self.details.get("germination_min_c")) is not None:
            lines.append(f"{text(language, 'label.germination')}: {germ}°C")
        if spacing := self.details.get("spacing_cm"):
            lines.append(f"{text(language, 'label.spacing')}: {spacing} cm")
        if rows := self.details.get("row_spacing_cm"):
            lines.append(f"{text(language, 'label.row_spacing')}: {rows} cm")
        for action, months in self.months(location).items():
            if months:
                lines.append(f"{text(language, action)}: {month_ranges(months, language)}")
        for key, tip in self.tips(language).items():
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
            "sun_key": self.details.get("sun"),
            "variety": self.variety,
            "icon": self.details.get("icon"),
            "variety_type": (self.details.get("variety_type") or {}).get(language),
            "tips": self.tips(language),
            "days_to_harvest": self.details.get("days_to_harvest"),
            "months": self.months(location),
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
            "year": self.season_year,
            "review": dict(self.review) if self.review else None,
            "harvest_totals": self.harvest_totals,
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
    location: str = OPEN  # open, greenhouse, cold_frame or pot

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
        self.rain: dict[str, float] = {}
        # Severe weather: [{"date", "kind", "value", "sent", "answered"}], see checkups.py.
        self.weather_events: list[dict[str, Any]] = []
        self.snoozed: dict[str, str] = {}  # questions to ask again later: plant uid (or "weather") -> date
        self.zone = TEMPERATE  # the climate, for the watering and feeding season
        self.plan_width = DEFAULT_PLAN_WIDTH_CM
        self.plan_length = DEFAULT_PLAN_LENGTH_CM
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self, crops: CropDatabase | None = None, language: str | None = None) -> None:
        """Load the plants from storage, with the names from the list in the given language."""
        data = await self._store.async_load() or {}
        self.zone = crops.zone if crops else TEMPERATE
        self._plants = {}
        for item in data.get("plants", []):
            plant = GardenPlant(**item)
            if crops and plant.crop_id and (crop := crops.get(plant.crop_id)):
                plant.kind = plant.kind or crop.kind
                plant.family = plant.family or crop.family
                if plant.source == "database":
                    # Keep the calendar and needs in step with the built-in list.
                    plant.details = {**plant.details, **crop_details(crop, crops.variety(plant.variety))}
            plant.ensure_log()
            self._keep(plant)
        self._beds = {item["id"]: Bed(**item) for item in data.get("beds", [])}
        self._seeds = {item["id"]: Seed(**item) for item in data.get("seeds", [])}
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

    async def async_add(self, plant: GardenPlant) -> None:
        """Add a plant."""
        self._keep(plant)
        await self._async_save()

    async def async_update(self, *plants: GardenPlant) -> None:
        """Store changes to one or more plants."""
        for plant in plants:
            self._keep(plant)
        await self._async_save()

    async def async_remove(self, uids: list[str]) -> None:
        """Remove plants."""
        for uid in uids:
            self._plants.pop(uid, None)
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
        self._beds.pop(bed_id, None)
        for plant in self._plants.values():
            if plant.bed_id == bed_id:
                plant.put_in(None)
        await self._async_save()

    async def async_set_plan(self, width: int, length: int) -> None:
        """Set the size of the garden plan."""
        self.plan_width, self.plan_length = width, length
        await self._async_save()

    async def async_setup(self, beds: list[Bed], plants: list[GardenPlant], width: int, length: int) -> None:
        """Fill the garden in one go (used by the setup wizard)."""
        self._beds.update({bed.id: bed for bed in beds})
        self._plants.update({plant.uid: plant for plant in plants})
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

    async def _async_save(self) -> None:
        await self._store.async_save(
            {
                "plants": [asdict(p) for p in self._plants.values()],
                "beds": [asdict(b) for b in self._beds.values()],
                "seeds": [asdict(s) for s in self._seeds.values()],
                "rain": self.rain,
                "weather_events": self.weather_events,
                "snoozed": self.snoozed,
                "plan": {"width": self.plan_width, "length": self.plan_length},
            }
        )
        for listener in list(self._listeners):
            listener()
