"""Runtime data shared by the Moestuin platforms."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
import logging
import uuid

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .ai import async_ai_details, async_find_photo, wikipedia_title
from .const import CONF_AI_TASK_ENTITY, CONF_LANGUAGE, CONF_SHOP_LINKS, DEFAULT_LANGUAGE
from .coordinator import WeatherCoordinator
from .crops import CropDatabase
from .garden import Garden, GardenPlant
from .shop import Shop
from .tips import Tips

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

    def option(self, key: str, default: object = None) -> object:
        """Return an option, falling back to the setup data."""
        return self.entry.options.get(key, self.entry.data.get(key, default))

    @property
    def language(self) -> str:
        """Return the configured language."""
        return str(self.option(CONF_LANGUAGE, DEFAULT_LANGUAGE))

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
    ) -> GardenPlant:
        """Add a plant by name: from the built-in list, or filled in by AI."""
        language = self.language
        name = name.strip()
        if not name:
            raise HomeAssistantError("A plant needs a name")
        if crop := self.crops.find(name):
            plant = GardenPlant.from_crop(crop, language)
            title = wikipedia_title(plant.name)
        else:
            plant = GardenPlant(uid=uuid.uuid4().hex, name=name, source="manual")
            title = wikipedia_title(name)
            try:
                details = await async_ai_details(
                    hass, name, language, self.option(CONF_AI_TASK_ENTITY)  # type: ignore[arg-type]
                )
            except HomeAssistantError as err:
                _LOGGER.info("Plant '%s' added without AI details: %s", name, err)
            else:
                plant.source = "ai"
                title = details.pop("wikipedia_title", title)
                details.pop("name", None)
                plant.details = details
        plant.planted_on = planted_on.isoformat() if planted_on else None
        plant.notes = notes or None
        plant.photo_url, plant.photo_page = await async_find_photo(hass, title, language)
        await self.garden.async_add(plant)
        return plant


type MoestuinConfigEntry = ConfigEntry[MoestuinData]
