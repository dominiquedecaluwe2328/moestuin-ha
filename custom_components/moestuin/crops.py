"""Built-in crop database for the Harvestino integration."""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field, replace
from pathlib import Path
from typing import Any

from .climate import TEMPERATE, ZONES, adapt_crop, adapt_tips, adapt_variety, load_calendars
from .const import ACTIONS, LANGUAGES
from .i18n import Translations, load_data, pick
from .soils import Acidity, SoilFit, acidities, load_soils, soil_fits
from .units import METRIC, Units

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
    expert_source: dict[str, str] | None = None  # name and url of where the "expert" tip was published
    water_l_m2_week: int | None = None
    germination_min_c: int | None = None
    row_spacing_cm: int | None = None
    # For the encyclopedia, from guide.json.
    latin: str = ""
    groups: tuple[str, ...] = ()  # herb, flower, vegetable, tomato, potato, fruit, field
    icon: str | None = None
    soils: dict[str, SoilFit] = field(default_factory=dict)  # sand, loam, clay and peat, from soils.json
    acidity: Acidity | None = None  # how acidic the soil may be, from soils.json
    # Only in the encyclopedia: can be looked up and added to the garden, but is left
    # out of "this month", the calendar and suggestions, which would become endless.
    extended: bool = False
    # What happens at and after the harvest, from harvest.json and yields.json.
    eaten: bool = True  # False: only grown for what it does for the garden
    pick: bool = False  # a herb that stays for years: pick what you need, there is no harvest period
    once: bool = False  # harvested in one go, such as onions
    quick: bool = False  # has to be eaten soon after it is ready, such as radish
    lasting: bool = False  # comes back every year
    harvest_after: int = 0  # years before the first harvest
    after: dict[str, str] = field(default_factory=dict)  # what to do once it is harvested

    def name(self, language: str) -> str:
        """Return the crop name in the given language."""
        return pick(self.names, language)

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
            tips=data.get("tips", {}),
            water_l_m2_week=data.get("water_l_m2_week"),
            germination_min_c=data.get("germination_min_c"),
            row_spacing_cm=data.get("row_spacing_cm"),
            latin=data.get("latin", ""),
            groups=tuple(data.get("groups", [])),
            eaten=data.get("groups") != ["support"],
            icon=data.get("icon"),
            extended=data.get("extended", False),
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
    extended: bool = False  # only in the encyclopedia, see Crop.extended

    def name(self, language: str) -> str:
        """Return the variety name in the given language."""
        return pick(self.names, language)

    def type(self, language: str) -> str:
        """Return the short description of the variety."""
        return pick(self.types, language) if self.types else ""

    @property
    def short_names(self) -> list[str]:
        """Return the bare variety names, e.g. Moneymaker (without 'Tomato')."""
        names = []
        for value in self.names.values():
            # Up to the last quote: some names have an apostrophe, such as 'Hild's Neckarruhm'.
            if short := value.partition("'")[2].rpartition("'")[0]:
                names.append(short)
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


def _local_names(crops: list[Crop], translations: Translations) -> dict[str, str]:
    """Return crop ids by their names in the user's language, without capitals.

    These go first: "Endive" is another plant in French than in English.
    """
    found: dict[str, str] = {}
    for crop in crops:
        found.setdefault(crop.name(translations.language).casefold(), crop.id)
    for crop in crops:
        for alias in translations.aliases.get(crop.id, []):
            found.setdefault(alias.casefold(), crop.id)
    return found


def _add_harvest(crops: list[Crop], folder: Path) -> list[Crop]:
    """Add how each crop is harvested, how to prevent bolting, and what to do afterwards."""
    if not (path := folder / "harvest.json").exists():
        return crops
    data = load_data(path)
    yields = load_data(folder / "yields.json")
    quick = set(load_data(folder / "activities.json")["quick"])
    pick_ids, once, lasting = set(data["pick"]), set(data["once"]), set(data["lasting"])
    bolting = {crop_id: group["tip"] for group in data["bolting"] for crop_id in group["crops"]}
    after = {key: group["tip"] for group in data["after"] for key in group["crops"]}
    result = []
    for crop in crops:
        known = yields.get(crop.id)
        perennial = known.get("perennial", False) if known else crop.kind == "plant" and crop.days_to_harvest is None
        result.append(
            replace(
                crop,
                pick=crop.id in pick_ids,
                once=crop.id in once,
                quick=crop.id in quick,
                lasting=perennial or crop.id in pick_ids or crop.id in lasting,
                harvest_after=known.get("harvest_after", 0) if known else 0,
                after=after.get(crop.id) or after.get(f"family:{crop.family}") or after["*"],
                tips={**crop.tips, "bolting": bolting[crop.id]} if crop.id in bolting else crop.tips,
            )
        )
    return result


class CropDatabase:
    """All built-in crops, with lookups by id and by month."""

    def __init__(
        self,
        crops: list[Crop],
        companions: dict[str, dict[str, list[str]]] | None = None,
        varieties: list[Variety] | None = None,
        zone: str = TEMPERATE,
        translations: Translations | None = None,
    ) -> None:
        """Initialize the database."""
        self._local_names = _local_names(crops, translations) if translations else {}
        self.zone = zone  # the climate zone the calendars are for
        self._lowland: dict[str, tuple[Crop, Variety | None]] = {}  # with the calendars before they were moved
        self._crops = {crop.id: crop for crop in crops}
        self._companions = companions or {}
        self._varieties = {v.id: v for v in varieties or [] if v.crop_id in self._crops}
        self._variety_names: dict[str, Variety] | None = None  # filled at the first search

    @classmethod
    def load(cls, path: Path = DATA_FILE, zone: str = TEMPERATE, language: str | None = None, units: Units = METRIC) -> CropDatabase:
        """Load the database from disk, for a climate zone. Blocking: run it in the executor.

        Dutch and English are always there; `language` adds French or German.
        Temperatures in the advice are shown in the chosen units.
        """
        translations = Translations.load(language) if language else None
        raw = units.in_data(load_data(path, translations))
        companions_file = path.with_name("companions.json")
        companions = {}
        if companions_file.exists():
            companions = load_data(companions_file)
        varieties_file = path.with_name("varieties.json")
        varieties: list[Variety] = []
        if varieties_file.exists():
            for crop_id, items in units.in_data(load_data(varieties_file, translations))["varieties"].items():
                varieties.extend(Variety.from_dict(crop_id, item) for item in items)
        crops = [Crop.from_dict(item) for item in raw["crops"]]
        tips_file = path.with_name("crop_tips.json")
        if tips_file.exists():
            extra = units.in_data(load_data(tips_file, translations))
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
        guide_file = path.with_name("guide.json")
        if guide_file.exists():
            guide = units.in_data(load_data(guide_file, translations))
            known = guide["existing"]
            crops = [
                replace(
                    crop,
                    latin=known[crop.id]["latin"],
                    groups=tuple(known[crop.id]["groups"]),
                    tips={**crop.tips, **known[crop.id].get("tips", {})},
                )
                if crop.id in known
                else crop
                for crop in crops
            ]
            crops.extend(replace(Crop.from_dict(item), extended=True) for item in guide["crops"])
            for crop_id, items in guide["varieties"].items():
                varieties.extend(replace(Variety.from_dict(crop_id, item), extended=True) for item in items)
        expert_file = path.with_name("expert_tips.json")
        if expert_file.exists():
            raw_expert = units.in_data(load_data(expert_file, translations))
            expert, sources = raw_expert["crops"], raw_expert["sources"]
            crops = [
                replace(
                    crop,
                    tips={**crop.tips, "expert": expert[crop.id]["tip"]},
                    expert_source=sources[expert[crop.id]["source"]],
                )
                if crop.id in expert
                else crop
                for crop in crops
            ]
        crops = _add_harvest(crops, path.parent)
        soils_file = path.with_name("soils.json")
        if soils_file.exists():
            raw_soils = load_soils(soils_file)
            fits, acidity = soil_fits(raw_soils), acidities(raw_soils)
            crops = [replace(crop, soils=fits.get(crop.id, {}), acidity=acidity.get(crop.id)) for crop in crops]
        more_file = path.with_name("guide_varieties.json")
        if more_file.exists():
            for crop_id, items in load_data(more_file, translations).items():
                varieties.extend(replace(Variety.from_dict(crop_id, item), extended=True) for item in items)
        load_calendars()  # read it here, so that region_months never has to
        crop_of = {crop.id: crop for crop in crops}
        lowland: dict[str, tuple[Crop, Variety | None]] = {crop.id: (crop, None) for crop in crops}
        lowland.update((v.id, (crop_of[v.crop_id], v)) for v in varieties if v.crop_id in crop_of)
        if zone != TEMPERATE:
            varieties = [
                adapt_variety(replace(v, tips=adapt_tips(v.tips, zone, v.crop_id)), crop_of[v.crop_id], zone)
                for v in varieties
                if v.crop_id in crop_of
            ]
            crops = [adapt_crop(replace(crop, tips=adapt_tips(crop.tips, zone, crop.id)), zone) for crop in crops]
        database = cls(crops, companions, varieties, zone, translations)
        database._lowland = lowland
        return database

    def region_months(self, plant_id: str) -> dict[str, dict[str, list[int]]]:
        """Return the calendar of a crop or variety in every climate zone."""
        if (known := self._lowland.get(plant_id)) is None:
            return {}
        crop, variety = known
        result = {}
        for zone in ZONES:
            moved = adapt_crop(crop, zone)
            own = adapt_variety(variety, crop, zone).details if variety else {}
            result[zone] = {action: list(own.get(action, moved.months(action))) for action in ACTIONS}
        return result

    @property
    def varieties(self) -> list[Variety]:
        """Return the varieties of the main list, without the extra ones of the encyclopedia."""
        return [variety for variety in self._varieties.values() if not variety.extended]

    @property
    def all_varieties(self) -> list[Variety]:
        """Return all varieties, including those of the encyclopedia."""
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
        if self.find(wanted):
            return None  # a crop, not a variety: "Rocket" is also a potato
        if self._variety_names is None:
            self._variety_names = self._index_varieties()
        return self._variety_names.get(wanted) or self._variety_names.get(wanted.replace("'", ""))

    def _index_varieties(self) -> dict[str, Variety]:
        """Return every way to write a variety name, without capitals.

        A bare name that several crops use, such as Perfection, goes to the main list or the
        first crop; the full name always finds the right one.
        """
        full: dict[str, Variety] = {}
        bare: dict[str, Variety] = {}
        for variety in self._varieties.values():
            crop = self._crops[variety.crop_id]
            for name in variety.names.values():
                full.setdefault(name.casefold(), variety)
            for short in [*variety.short_names, *variety.aliases]:
                bare.setdefault(short.casefold(), variety)
                for name in crop.names.values():
                    full.setdefault(f"{name} {short}".casefold(), variety)
        index = {**bare, **full}
        for name, variety in list(index.items()):
            index.setdefault(name.replace("'", ""), variety)
        return index

    def friends(self, crop_id: str) -> list[str]:
        """Return the ids of crops that grow well next to this one."""
        return [i for i in self._companions.get(crop_id, {}).get("friends", []) if i in self._crops]

    def enemies(self, crop_id: str) -> list[str]:
        """Return the ids of crops that should not grow next to this one."""
        return [i for i in self._companions.get(crop_id, {}).get("enemies", []) if i in self._crops]

    def __len__(self) -> int:
        """Return the number of crops in the main list."""
        return len(self.crops)

    @property
    def local_names(self) -> dict[str, str]:
        """Return crop ids by their names in the user's language; empty for Dutch and English."""
        return self._local_names

    @property
    def crops(self) -> list[Crop]:
        """Return the crops of the main list, without the extra plants of the encyclopedia."""
        return [crop for crop in self._crops.values() if not crop.extended]

    @property
    def all_crops(self) -> list[Crop]:
        """Return all crops, including the extra plants of the encyclopedia."""
        return list(self._crops.values())

    def get(self, crop_id: str) -> Crop | None:
        """Return one crop by id."""
        return self._crops.get(crop_id)

    def find(self, name: str) -> Crop | None:
        """Find a crop by id, name in any language or alias (case-insensitive)."""
        # An id as the app sends it goes before a name that somebody typed.
        if crop := self._crops.get(name):
            return crop
        wanted = name.strip().casefold()
        if crop := self._crops.get(self._local_names.get(wanted, wanted)):
            return crop
        for crop in self._crops.values():
            if any(wanted == value.casefold() for value in crop.names.values()):
                return crop
        for crop in self._crops.values():
            if any(wanted == alias.casefold() for alias in crop.aliases):
                return crop
        return None

    def name_in(self, language: str, name: str, crop_id: str | None, variety_id: str | None = None) -> str:
        """Return a name from the list in another language. A name the user made up stays as it is."""
        known = self.variety(variety_id) or (self.get(crop_id) if crop_id else None)
        return known.name(language) if known and name in known.names.values() else name

    def translate_names(self, items: Iterable[Any], language: str) -> None:
        """Give plants and seeds that still have a name from the list the name in this language.

        Blocking: names in a language that is not loaded are looked up in its file.
        """
        rest = []
        for item in items:
            # Seeds keep the bare name of a variety, not its id.
            known = self.variety(item.variety) or (self.get(item.crop_id) if item.crop_id else None)
            if known is None or item.name == known.name(language):
                continue
            if item.name in known.names.values():
                item.name = known.name(language)
            else:
                rest.append((item, known))
        for other in LANGUAGES if rest else ():
            if other == language or (translations := Translations.load(other)) is None:
                continue
            for item, known in rest:
                if item.name == translations.text(known.name("en")):
                    item.name = known.name(language)

    def for_month(self, month: int, include: Iterable[str | None] = ()) -> dict[str, list[Crop]]:
        """Return, per garden action, the crops that fit the given month.

        Encyclopedia plants only count when their id is in `include` (the user's garden).
        """
        if not 1 <= month <= 12:
            raise ValueError(f"Invalid month: {month}")
        wanted = set(include)
        return {
            action: [
                crop
                for crop in self._crops.values()
                if month in crop.months(action) and (not crop.extended or crop.id in wanted)
            ]
            for action in ACTIONS
        }
