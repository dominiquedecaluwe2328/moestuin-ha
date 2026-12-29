"""Runtime data shared by the Harvestino platforms."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
import logging
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.util import dt as dt_util

from .ai import async_ai_details, async_find_photo, photo_candidates, wikipedia_title
from .climate import TEMPERATE
from .const import (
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
from .crops import CropDatabase
from .garden import Garden, GardenPlant
from .history import WeatherHistory
from .jobs import Jobs
from .microgreens import Trays
from .pests import Pests
from .plans import PHOTOS, Account
from .share import async_share_plant
from .shop import Shop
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
    ) -> GardenPlant:
        """Add a plant by name: from the built-in list, or filled in by AI."""
        language = self.language
        name = name.strip()
        if not name:
            raise HomeAssistantError("A plant needs a name")
        self.account.check_room(self.garden, language)
        if (variety := self.crops.find_variety(name)) and (crop := self.crops.get(variety.crop_id)):
            plant = GardenPlant.from_crop(crop, language, variety)
            title = wikipedia_title(crop.name(language))
        elif crop := self.crops.find(name):
            plant = GardenPlant.from_crop(crop, language)
            title = wikipedia_title(plant.name)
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
        plant.put_in(self._bed_id(bed))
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
        await self.garden.async_add(plant)
        return plant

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
    ) -> tuple[GardenPlant, dict[str, object]]:
        """Record an action in the planting diary. Unknown plants are added first."""
        if photo:
            self.account.require(PHOTOS, self.language)
        plant = self.garden.find(plant_ref)
        if plant is None:
            plant = await self.async_add_plant(hass, plant_ref, bed=bed)
        elif bed:
            plant.put_in(self._bed_id(bed))
        today = dt_util.now().date()
        if action in BEGIN_ACTIONS and day > today:
            entry = plant.begin(action, day, today, note)
        else:
            entry = plant.add_log(action, day, note, amount, unit, photo, job)
        if action == LOG_WATER and (bed := self.garden.find_bed(plant.bed_id)):
            if not bed.last_watered or bed.last_watered < day.isoformat():
                bed.last_watered = day.isoformat()
        await self.garden.async_update(plant)
        return plant, entry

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

    async def async_arrange_bed(self, bed_ref: str, areas: list[tuple[str, dict[str, int] | None]]) -> list[GardenPlant]:
        """Give plants their own spot in a bed, all at once. Without an area the drawing picks a spot."""
        bed = self.garden.find_bed(self._bed_id(bed_ref))
        plants = [self.garden.find(ref) for ref, _ in areas]
        if bed is None or None in plants:
            raise ServiceValidationError(translation_domain=DOMAIN, translation_key="plant_not_found")
        for plant, (_, area) in zip(plants, areas, strict=True):
            plant.put_in(bed.id)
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
        if plant is None or not plant.remove_log(entry_id):
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="entry_not_found"
            )
        await self.garden.async_update(plant)


type MoestuinConfigEntry = ConfigEntry[MoestuinData]
