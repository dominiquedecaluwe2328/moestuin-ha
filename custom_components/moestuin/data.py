"""Runtime data shared by the Harvestino platforms."""

from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass, replace
from datetime import date
import logging
from typing import Any
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.util import dt as dt_util

from .ai import async_ai_details, async_find_photo, photo_candidates, wikipedia_title
from .climate import TEMPERATE
from .const import (
    ACTION_HARVEST,
    BEGIN_ACTIONS,
    CONF_AI_TASK_ENTITY,
    CONF_SHARE_PLANTS,
    CONF_LANGUAGE,
    CONF_SHOP_LINKS,
    DEFAULT_LANGUAGE,
    DOMAIN,
    LOG_WATER,
)
from .coordinator import WeatherCoordinator
from .crops import Crop, CropDatabase
from .garden import Garden, GardenPlant
from .harvests import share_out
from .history import WeatherHistory
from .jobs import Jobs
from .microgreens import Trays
from .pests import Pests
from .plans import PHOTOS, Account
from .share import async_share_plant
from .shop import Shop
from .tasks import job_key
from .tips import Tips
from .units import Units, garden_units
from .year_plan import YearPlans

_LOGGER = logging.getLogger(__name__)


@dataclass(slots=True)
class MoestuinData:
    """Everything a config entry needs at runtime."""

    crops: CropDatabase
    garden: Garden
    weather: WeatherCoordinator
    tips: Tips
    shop: Shop
    entry: ConfigEntry
    pests: Pests
    year_plans: YearPlans
    trays: Trays
    jobs: Jobs
    history: WeatherHistory
    account: Account

    def option(self, key: str, default: object = None) -> object:
        """Return an option, falling back to the setup data."""
        return self.entry.options.get(key, self.entry.data.get(key, default))

    @property
    def language(self) -> str:
        """Return the configured language."""
        return str(self.option(CONF_LANGUAGE, DEFAULT_LANGUAGE))

    @property
    def units(self) -> Units:
        """Return the units to show temperatures and rain in."""
        return garden_units(self.weather.hass, self.entry)

    def shop_url(self, crop_name: str) -> str | None:
        """Return a 'buy seeds' link, unless the user turned shop links off."""
        if not self.option(CONF_SHOP_LINKS, True):
            return None
        return self.shop.url(crop_name)

    async def async_add_plant(
        self,
        hass: HomeAssistant,
        name: str,
        planted_on: date | None = None,
        notes: str | None = None,
        action: str | None = None,
        bed: str | None = None,
        count: int | None = None,
    ) -> GardenPlant:
        """Add a plant by name: from the built-in list, or filled in by AI."""
        return (await self.async_add_plants(hass, name, [(bed, count)], planted_on, notes, action))[0]

    async def async_add_plants(
        self,
        hass: HomeAssistant,
        name: str,
        places: list[tuple[str | None, int | None]],
        planted_on: date | None = None,
        notes: str | None = None,
        action: str | None = None,
        belongs_to: str | None = None,
    ) -> list[GardenPlant]:
        """Add a plant to one or more beds, with how many there are in each bed.

        belongs_to: the crop from the list that a name we do not know is a variety of.
        """
        language = self.language
        name = name.strip()
        if not name:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_needs_name")
        counts: dict[str | None, int | None] = {}
        for bed, count in places:  # the same bed twice is one row of plants
            bed_id = self._bed_id(bed)
            counts[bed_id] = (counts.get(bed_id) or 0) + (count or 0) or None
        self.account.check_room(self.garden, language, len(counts))
        if (variety := self.crops.find_variety(name)) and (crop := self.crops.get(variety.crop_id)):
            plant = GardenPlant.from_crop(crop, language, variety)
            title = wikipedia_title(crop.name(language))
        elif crop := self.crops.find(name):
            plant = GardenPlant.from_crop(crop, language)
            title = wikipedia_title(plant.name)
        elif belongs_to:
            crop = self.find_crop(belongs_to)
            plant = GardenPlant(uid=uuid.uuid4().hex, name=name)
            plant.belong_to(crop)
            title = wikipedia_title(crop.name(language))
        else:
            plant = GardenPlant(uid=uuid.uuid4().hex, name=name, source="manual")
            title = wikipedia_title(name)
            try:
                details = await async_ai_details(
                    hass, name, language, self.option(CONF_AI_TASK_ENTITY),  # type: ignore[arg-type]
                    self.crops.zone,
                )
            except HomeAssistantError as err:
                _LOGGER.info("Plant '%s' added without AI details: %s", name, err)
            else:
                plant.source = "ai"
                title = details.pop("wikipedia_title", title)
                details.pop("name", None)
                plant.details = details
                # The shared list is for the lowlands; months from another climate would spoil it.
                if self.option(CONF_SHARE_PLANTS, False) and self.crops.zone == TEMPERATE:
                    hass.async_create_background_task(
                        async_share_plant(hass, name, language, details, hass.data.get(f"{DOMAIN}_version", "")),
                        f"{DOMAIN} share plant",
                    )
        plant.notes = notes or None
        if planted_on and (action in BEGIN_ACTIONS or planted_on > dt_util.now().date()):
            plant.begin(action if action in BEGIN_ACTIONS else plant.begin_action, planted_on, dt_util.now().date())
        elif planted_on:
            plant.planted_on = planted_on.isoformat()
            if action:
                plant.add_log(action, planted_on)
            else:
                plant.ensure_log()
        plant.photo_url, plant.photo_page = await async_find_photo(
            hass, self._photo_candidates(plant, title)
        )
        plants = [plant, *(replace(deepcopy(plant), uid=uuid.uuid4().hex) for _ in list(counts)[1:])]
        for item, (bed_id, count) in zip(plants, counts.items(), strict=True):
            item.put_in(bed_id)
            item.count = count
        await self.garden.async_add(*plants)
        return plants

    def find_crop(self, ref: str) -> Crop:
        """Return a crop from the list by id or name."""
        if (crop := self.crops.find(ref)) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="crop_not_found")
        return crop

    def _photo_candidates(self, plant: GardenPlant, title: str | None = None) -> list[tuple[str, str]]:
        crop = self.crops.get(plant.crop_id) if plant.crop_id else None
        return photo_candidates(
            title or wikipedia_title(plant.name),
            self.language,
            plant.crop_id,
            crop.name("en") if crop else None,
        )

    async def async_fill_missing_photos(self, hass: HomeAssistant) -> None:
        """Look again for photos of plants that have none (e.g. added while offline)."""
        for plant in self.garden.plants:
            if plant.photo_url:
                continue
            photo, page = await async_find_photo(hass, self._photo_candidates(plant))
            if photo:
                plant.photo_url, plant.photo_page = photo, page
                await self.garden.async_update(plant)

    async def async_log_action(
        self,
        hass: HomeAssistant,
        plant_ref: str,
        action: str,
        day: date,
        note: str | None = None,
        bed: str | None = None,
        amount: float | None = None,
        unit: str | None = None,
        photo: str | None = None,
        job: str | None = None,
        everywhere: bool | None = None,
    ) -> list[tuple[GardenPlant, dict[str, Any]]]:
        """Record an action in the planting diary. Unknown plants are added first.

        everywhere: for this variety in all its beds. A harvest is then shared out over the beds.
        Not said: that is what a harvest by name means, because nobody says which plant it came from.
        """
        if photo:
            self.account.require(PHOTOS, self.language)
        plant = self.garden.find(plant_ref)
        if plant is None:
            plant = await self.async_add_plant(hass, plant_ref, bed=bed)
        elif bed:
            bed_id = self._bed_id(bed)
            by_name = plant.uid != plant_ref
            there = [p for p in self.garden.together(plant) if p.bed_id == bed_id] if by_name else []
            if there:
                plant = there[-1]
            else:
                plant.put_in(bed_id)
        elif everywhere or (everywhere is None and action == ACTION_HARVEST and plant.uid != plant_ref):
            plants = self.garden.together(plant, day if action == ACTION_HARVEST else None)
            if len(plants) > 1:
                return await self._async_log_together(plants, action, day, note, amount, unit, photo, job)
            plant = plants[0]
        entry = self._log(plant, action, day, note, amount, unit, photo, job)
        await self.garden.async_update(plant)
        return [(plant, entry)]

    async def _async_log_together(
        self, plants: list[GardenPlant], action: str, day: date, note: str | None, amount: float | None,
        unit: str | None, photo: str | None, job: str | None,
    ) -> list[tuple[GardenPlant, dict[str, Any]]]:
        """Record one action for the same variety in several beds."""
        batch = uuid.uuid4().hex[:12]
        shares = share_out(amount, [plant.count for plant in plants])
        entries = []
        for number, (plant, share) in enumerate(zip(plants, shares, strict=True)):
            first = number == 0  # the note and the photo are there once
            entries.append((
                plant,
                self._log(plant, action, day, note if first else None, share, unit, photo if first else None, job, batch),
            ))
        await self.garden.async_update(*plants)
        return entries

    def _log(
        self, plant: GardenPlant, action: str, day: date, note: str | None, amount: float | None,
        unit: str | None, photo: str | None, job: str | None, batch: str | None = None,
    ) -> dict[str, Any]:
        today = dt_util.now().date()
        if action in BEGIN_ACTIONS and day > today:
            entry = plant.begin(action, day, today, note)
        else:
            entry = plant.add_log(action, day, note, amount, unit, photo, job, batch)
        self.garden.put_off.pop(job_key(job or action, plant.uid), None)  # done, so no longer put off
        if action == LOG_WATER and (bed := self.garden.find_bed(plant.bed_id)):
            if not bed.last_watered or bed.last_watered < day.isoformat():
                bed.last_watered = day.isoformat()
        return entry

    def _bed_id(self, ref: str | None) -> str | None:
        if not ref:
            return None
        if (bed := self.garden.find_bed(ref)) is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="bed_not_found")
        return bed.id

    async def async_move_plant(self, plant_ref: str, bed: str | None) -> GardenPlant:
        """Put a plant in a bed (or take it out of its bed)."""
        plant = self.garden.find(plant_ref)
        if plant is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
        plant.put_in(self._bed_id(bed))
        await self.garden.async_update(plant)
        return plant

    async def async_arrange_bed(self, bed_ref: str, items: list[dict[str, Any]]) -> list[GardenPlant]:
        """Give plants their own spot in a bed, all at once. Without an area the drawing picks a spot.

        With spots every plant stands where the user put it. Not mentioned: they stay as they were.
        """
        bed = self.garden.find_bed(self._bed_id(bed_ref))
        plants = [self.garden.find(item["plant"]) for item in items]
        if bed is None or None in plants:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
        for plant, item in zip(plants, items, strict=True):
            area = item["area"]
            plant.put_in(bed.id)
            if "spots" in item:
                spots = item["spots"]
                plant.spots = [[min(x, bed.width), min(y, bed.length)] for x, y in spots] if spots else None
            elif area is None:
                plant.spots = None
            if "count" in item:
                plant.count = item["count"]
            if area is not None:
                # Keep the spot inside the bed.
                width, length = min(area["width"], bed.width), min(area["length"], bed.length)
                area = {
                    "x": min(area["x"], bed.width - width), "y": min(area["y"], bed.length - length),
                    "width": width, "length": length,
                }
            plant.area = area
        await self.garden.async_update(*plants)
        return plants

    async def async_review_plant(
        self,
        plant_ref: str,
        day: date,
        rating: int | None = None,
        verdict: str | None = None,
        note: str | None = None,
    ) -> GardenPlant:
        """Store how a plant did this season."""
        plant = self.garden.find(plant_ref)
        if plant is None:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
        plant.set_review(day, rating, verdict, note)
        await self.garden.async_update(plant)
        return plant

    async def async_remove_log_entry(self, plant_ref: str, entry_id: str) -> None:
        """Remove an entry from the planting diary."""
        plant = self.garden.find(plant_ref)
        entry = next((item for item in plant.log if item["id"] == entry_id), None) if plant else None
        if plant is None or entry is None:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="entry_not_found"
            )
        if entry.get("batch"):
            await self.garden.async_remove_batch(entry["batch"])  # recorded in one go, so removed in one go
            return
        plant.remove_log(entry_id)
        await self.garden.async_update(plant)


type MoestuinConfigEntry = ConfigEntry[MoestuinData]
