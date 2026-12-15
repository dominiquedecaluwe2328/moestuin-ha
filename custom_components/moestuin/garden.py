"""The user's own garden: the plants that are in it, stored in Home Assistant."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from datetime import date, timedelta
from typing import Any
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTIONS,
    DOMAIN,
    FERTILIZE_FIRST_MONTH,
    FERTILIZE_INTERVAL_DAYS,
    FERTILIZE_LAST_MONTH,
    IN_GROUND_ACTIONS,
    LOG_FERTILIZE,
    LOG_SET_OUT,
)
from .crops import Crop, CropDatabase
from .texts import month_ranges, text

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
    # Planting diary: [{"id", "date", "action", "note"}], see LOG_ACTIONS.
    log: list[dict[str, Any]] = field(default_factory=list)
    kind: str | None = None  # seed, plant, bulb, tuber, green_manure

    @classmethod
    def from_crop(cls, crop: Crop, language: str) -> GardenPlant:
        """Create a plant from a crop in the built-in database."""
        return cls(
            uid=uuid.uuid4().hex,
            name=crop.name(language),
            crop_id=crop.id,
            source="database",
            details=crop_details(crop),
            kind=crop.kind,
        )

    # ---------- planting diary ----------

    def add_log(self, action: str, day: date, note: str | None = None) -> dict[str, Any]:
        """Record something done with this plant."""
        entry = {"id": uuid.uuid4().hex[:12], "date": day.isoformat(), "action": action, "note": note or None}
        self.log.append(entry)
        self.log.sort(key=lambda item: item["date"])
        if action not in (LOG_FERTILIZE, ACTION_HARVEST) and (self.planted_on is None or day.isoformat() < self.planted_on):
            self.planted_on = day.isoformat()
        return entry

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

    def next_fertilize(self) -> date | None:
        """Return when this plant should be fed next (may be in the past)."""
        interval = self.fertilize_interval
        if self.harvested or interval is None:
            return None
        base = self.last_fertilized or self._first(IN_GROUND_ACTIONS)
        if base is None:
            return None  # not in the ground yet
        return fertilize_season(base + timedelta(days=interval))

    def fertilize_dates(self, until: date) -> list[date]:
        """Return the planned feeding dates from the next one up to a date."""
        interval = self.fertilize_interval
        upcoming = self.next_fertilize()
        dates: list[date] = []
        while upcoming is not None and interval and upcoming <= until and len(dates) < 60:
            dates.append(upcoming)
            upcoming = fertilize_season(upcoming + timedelta(days=interval))
        return dates

    @property
    def min_temp_c(self) -> float | None:
        """Return the lowest temperature this plant tolerates."""
        value = self.details.get("min_temp_c")
        return float(value) if isinstance(value, (int, float)) else None

    def describe(self, language: str) -> str:
        """Return a readable description for the to-do list and the dashboard."""
        lines: list[str] = []
        for key in DETAIL_FIELDS:
            value = self.details.get(key)
            if value:
                label = text(language, f"label.{key}")
                lines.append(f"{label}: {text(language, f'{key}.{value}')}")
        if self.min_temp_c is not None:
            lines.append(f"{text(language, 'label.min_temp')}: {self.min_temp_c:g}°C")
        if spacing := self.details.get("spacing_cm"):
            lines.append(f"{text(language, 'label.spacing')}: {spacing} cm")
        for action in ACTIONS:
            if months := self.details.get(action):
                lines.append(f"{text(language, action)}: {month_ranges(months, language)}")
        if self.photo_page:
            lines.append(f"{text(language, 'label.photo')}: {self.photo_page}")
        if self.source == "ai":
            lines.append(text(language, "label.source_ai"))
        if self.notes:
            lines.append("")
            lines.append(self.notes)
        return "\n".join(lines)

    def as_attributes(self, language: str) -> dict[str, Any]:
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
            "days_to_harvest": self.details.get("days_to_harvest"),
            "months": {action: self.details.get(action, []) for action in ACTIONS},
            "kind": self.kind,
            "feeding_key": self.details.get("feeding"),
            "fertilize_every_days": self.fertilize_interval,
            "last_fertilized": _iso(self.last_fertilized),
            "next_fertilize": _iso(self.next_fertilize()),
            "log": [dict(item) for item in self.log],
        }


def _iso(day: date | None) -> str | None:
    return day.isoformat() if day else None


def fertilize_season(day: date) -> date:
    """Move a feeding date into the feeding season (April - September)."""
    if day.month < FERTILIZE_FIRST_MONTH:
        return date(day.year, FERTILIZE_FIRST_MONTH, 1)
    if day.month > FERTILIZE_LAST_MONTH:
        return date(day.year + 1, FERTILIZE_FIRST_MONTH, 1)
    return day


def crop_details(crop: Crop) -> dict[str, Any]:
    """Return the detail fields of a crop."""
    return {
        "sun": crop.sun,
        "water": crop.water,
        "feeding": crop.feeding,
        "soil": crop.soil,
        "min_temp_c": crop.min_temp_c,
        "spacing_cm": crop.spacing_cm,
        "days_to_harvest": crop.days_to_harvest,
        **{action: list(crop.months(action)) for action in ACTIONS},
    }


class Garden:
    """The plants in the user's garden, persisted with a Store."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Initialize the garden."""
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._plants: dict[str, GardenPlant] = {}
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self, crops: CropDatabase | None = None) -> None:
        """Load the plants from storage."""
        data = await self._store.async_load() or {}
        self._plants = {}
        for item in data.get("plants", []):
            plant = GardenPlant(**item)
            if plant.kind is None and crops and plant.crop_id and (crop := crops.get(plant.crop_id)):
                plant.kind = crop.kind
            plant.ensure_log()
            self._plants[plant.uid] = plant

    @property
    def plants(self) -> list[GardenPlant]:
        """Return all plants, in the order they were added."""
        return list(self._plants.values())

    @property
    def growing(self) -> list[GardenPlant]:
        """Return the plants that are not harvested yet."""
        return [plant for plant in self._plants.values() if not plant.harvested]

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
        self._plants[plant.uid] = plant
        await self._async_save()

    async def async_update(self, plant: GardenPlant) -> None:
        """Store changes to a plant."""
        self._plants[plant.uid] = plant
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

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call the listener whenever the garden changes."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    async def _async_save(self) -> None:
        await self._store.async_save({"plants": [asdict(p) for p in self._plants.values()]})
        for listener in list(self._listeners):
            listener()
