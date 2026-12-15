"""Built-in crop database for the Moestuin integration."""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any

from .const import ACTIONS, DEFAULT_LANGUAGE

DATA_FILE = Path(__file__).parent / "data" / "crops.json"


@dataclass(frozen=True, slots=True)
class Crop:
    """A crop with its growing calendar and needs."""

    id: str
    names: dict[str, str]
    kind: str
    family: str
    sow_indoors: tuple[int, ...]
    sow_outdoors: tuple[int, ...]
    plant_out: tuple[int, ...]
    harvest: tuple[int, ...]
    sun: str
    water: str
    feeding: str
    soil: str
    min_temp_c: int
    spacing_cm: int
    days_to_harvest: int | None
    aliases: tuple[str, ...] = ()

    def name(self, language: str) -> str:
        """Return the crop name in the given language."""
        return self.names.get(language) or self.names[DEFAULT_LANGUAGE]

    def months(self, action: str) -> tuple[int, ...]:
        """Return the months in which the given action applies."""
        return getattr(self, action)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> Crop:
        """Create a crop from its JSON form."""
        return cls(
            id=data["id"],
            names=dict(data["name"]),
            kind=data["kind"],
            family=data["family"],
            sow_indoors=tuple(data["sow_indoors"]),
            sow_outdoors=tuple(data["sow_outdoors"]),
            plant_out=tuple(data["plant_out"]),
            harvest=tuple(data["harvest"]),
            sun=data["sun"],
            water=data["water"],
            feeding=data["feeding"],
            soil=data["soil"],
            min_temp_c=data["min_temp_c"],
            spacing_cm=data["spacing_cm"],
            days_to_harvest=data.get("days_to_harvest"),
            aliases=tuple(data.get("aliases", [])),
        )


class CropDatabase:
    """All built-in crops, with lookups by id and by month."""

    def __init__(
        self, crops: list[Crop], companions: dict[str, dict[str, list[str]]] | None = None
    ) -> None:
        """Initialize the database."""
        self._crops = {crop.id: crop for crop in crops}
        self._companions = companions or {}

    @classmethod
    def load(cls, path: Path = DATA_FILE) -> CropDatabase:
        """Load the database from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        companions_file = path.with_name("companions.json")
        companions = {}
        if companions_file.exists():
            with companions_file.open(encoding="utf-8") as file:
                companions = json.load(file)
        return cls([Crop.from_dict(item) for item in raw["crops"]], companions)

    def friends(self, crop_id: str) -> list[str]:
        """Return the ids of crops that grow well next to this one."""
        return [i for i in self._companions.get(crop_id, {}).get("friends", []) if i in self._crops]

    def enemies(self, crop_id: str) -> list[str]:
        """Return the ids of crops that should not grow next to this one."""
        return [i for i in self._companions.get(crop_id, {}).get("enemies", []) if i in self._crops]

    def __len__(self) -> int:
        """Return the number of crops."""
        return len(self._crops)

    @property
    def crops(self) -> list[Crop]:
        """Return all crops."""
        return list(self._crops.values())

    def get(self, crop_id: str) -> Crop | None:
        """Return one crop by id."""
        return self._crops.get(crop_id)

    def find(self, name: str) -> Crop | None:
        """Find a crop by id, name in any language or alias (case-insensitive)."""
        wanted = name.strip().casefold()
        if crop := self._crops.get(wanted):
            return crop
        for crop in self._crops.values():
            if any(wanted == value.casefold() for value in crop.names.values()):
                return crop
        for crop in self._crops.values():
            if any(wanted == alias.casefold() for alias in crop.aliases):
                return crop
        return None

    def for_month(self, month: int) -> dict[str, list[Crop]]:
        """Return, per garden action, the crops that fit the given month."""
        if not 1 <= month <= 12:
            raise ValueError(f"Invalid month: {month}")
        return {
            action: [crop for crop in self._crops.values() if month in crop.months(action)]
            for action in ACTIONS
        }
