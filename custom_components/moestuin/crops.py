"""Built-in crop database for the Moestuin integration."""

from __future__ import annotations

from dataclasses import dataclass, field, replace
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
    # Growing and kitchen tips per language, from crop_tips.json.
    tips: dict[str, dict[str, str]] = field(default_factory=dict)
    water_l_m2_week: int | None = None
    germination_min_c: int | None = None
    row_spacing_cm: int | None = None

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


@dataclass(frozen=True, slots=True)
class Variety:
    """A named variety (cultivar) of a crop, e.g. tomato 'Moneymaker'.

    Its fields override those of the crop; the plant keeps the crop's id, so
    icons, neighbours, pests and crop rotation work as for the crop itself.
    """

    id: str
    crop_id: str
    names: dict[str, str]
    types: dict[str, str]
    details: dict[str, Any]
    tips: dict[str, dict[str, str]]
    aliases: tuple[str, ...] = ()

    def name(self, language: str) -> str:
        """Return the variety name in the given language."""
        return self.names.get(language) or self.names[DEFAULT_LANGUAGE]

    def type(self, language: str) -> str:
        """Return the short description of the variety."""
        return self.types.get(language) or self.types.get(DEFAULT_LANGUAGE, "")

    @property
    def short_names(self) -> list[str]:
        """Return the bare variety names, e.g. Moneymaker (without 'Tomato')."""
        names = []
        for value in self.names.values():
            if "'" in value:
                names.append(value.split("'")[1])
        return names

    @classmethod
    def from_dict(cls, crop_id: str, data: dict[str, Any]) -> Variety:
        """Create a variety from its JSON form."""
        skip = {"id", "name", "type", "tips", "aliases"}
        return cls(
            id=data["id"],
            crop_id=crop_id,
            names=dict(data["name"]),
            types=dict(data.get("type") or {}),
            details={key: value for key, value in data.items() if key not in skip},
            tips={key: dict(value) for key, value in (data.get("tips") or {}).items() if value},
            aliases=tuple(data.get("aliases", [])),
        )


class CropDatabase:
    """All built-in crops, with lookups by id and by month."""

    def __init__(
        self,
        crops: list[Crop],
        companions: dict[str, dict[str, list[str]]] | None = None,
        varieties: list[Variety] | None = None,
    ) -> None:
        """Initialize the database."""
        self._crops = {crop.id: crop for crop in crops}
        self._companions = companions or {}
        self._varieties = {v.id: v for v in varieties or [] if v.crop_id in self._crops}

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
        varieties_file = path.with_name("varieties.json")
        varieties: list[Variety] = []
        if varieties_file.exists():
            with varieties_file.open(encoding="utf-8") as file:
                for crop_id, items in json.load(file)["varieties"].items():
                    varieties.extend(Variety.from_dict(crop_id, item) for item in items)
        crops = [Crop.from_dict(item) for item in raw["crops"]]
        tips_file = path.with_name("crop_tips.json")
        if tips_file.exists():
            with tips_file.open(encoding="utf-8") as file:
                extra = json.load(file)
            crops = [
                replace(
                    crop,
                    tips=extra[crop.id].get("tips", {}),
                    water_l_m2_week=extra[crop.id].get("water_l_m2_week"),
                    germination_min_c=extra[crop.id].get("germination_min_c"),
                    row_spacing_cm=extra[crop.id].get("row_spacing_cm"),
                )
                if crop.id in extra
                else crop
                for crop in crops
            ]
        return cls(crops, companions, varieties)

    @property
    def varieties(self) -> list[Variety]:
        """Return all varieties."""
        return list(self._varieties.values())

    def variety(self, variety_id: str | None) -> Variety | None:
        """Return one variety by id."""
        return self._varieties.get(variety_id) if variety_id else None

    def varieties_of(self, crop_id: str) -> list[Variety]:
        """Return the varieties of one crop."""
        return [v for v in self._varieties.values() if v.crop_id == crop_id]

    def find_variety(self, name: str) -> Variety | None:
        """Find a variety by id, full name, bare name (Moneymaker) or alias."""
        wanted = " ".join(name.replace("’", "'").replace('"', "'").split()).casefold()
        if variety := self._varieties.get(wanted.replace(" ", "_")):
            return variety
        plain = wanted.replace("'", "")
        for variety in self._varieties.values():
            crop = self._crops[variety.crop_id]
            options = {n.casefold() for n in variety.names.values()}
            for short in [*variety.short_names, *variety.aliases]:
                options.add(short.casefold())
                options.update(f"{c.casefold()} {short.casefold()}" for c in crop.names.values())
            if wanted in options or plain in {o.replace("'", "") for o in options}:
                return variety
        return None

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
