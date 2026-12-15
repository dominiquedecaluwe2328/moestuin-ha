"""The user's own garden: the plants that are in it, stored in Home Assistant."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass, field
from typing import Any
import uuid

from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.storage import Store

from .const import ACTIONS, DOMAIN
from .crops import Crop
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

    @classmethod
    def from_crop(cls, crop: Crop, language: str) -> GardenPlant:
        """Create a plant from a crop in the built-in database."""
        return cls(
            uid=uuid.uuid4().hex,
            name=crop.name(language),
            crop_id=crop.id,
            source="database",
            details=crop_details(crop),
        )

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
        }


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

    async def async_load(self) -> None:
        """Load the plants from storage."""
        data = await self._store.async_load() or {}
        self._plants = {
            item["uid"]: GardenPlant(**item) for item in data.get("plants", [])
        }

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
