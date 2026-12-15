"""The Moestuin (vegetable garden) integration."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType

from .const import CONF_SIDEBAR, ATTR_CROP, ATTR_NOTES, ATTR_PLANTED_ON, DOMAIN, SERVICE_ADD_PLANT
from .coordinator import WeatherCoordinator
from .crops import CropDatabase
from .data import MoestuinConfigEntry, MoestuinData
from .frontend import async_register_app_panel, async_register_card, async_remove_app_panel
from .garden import Garden
from .shop import Shop
from .tips import Tips
from .notifications import async_setup_notifications

PLATFORMS: list[Platform] = [
    Platform.BINARY_SENSOR,
    Platform.CALENDAR,
    Platform.SENSOR,
    Platform.TODO,
]

CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

ADD_PLANT_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_CROP): cv.string,
        vol.Optional(ATTR_PLANTED_ON): cv.date,
        vol.Optional(ATTR_NOTES): cv.string,
    }
)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the Moestuin actions and the dashboard card."""
    await async_register_card(hass)

    async def add_plant(call: ServiceCall) -> ServiceResponse:
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="not_loaded"
            )
        data: MoestuinData = entries[0].runtime_data
        plant = await data.async_add_plant(
            hass,
            call.data[ATTR_CROP],
            call.data.get(ATTR_PLANTED_ON),
            call.data.get(ATTR_NOTES),
        )
        return plant.as_attributes(data.language)

    hass.services.async_register(
        DOMAIN,
        SERVICE_ADD_PLANT,
        add_plant,
        schema=ADD_PLANT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Set up Moestuin from a config entry."""
    crops = await hass.async_add_executor_job(CropDatabase.load)
    tips = await hass.async_add_executor_job(Tips.load)
    shop = await hass.async_add_executor_job(Shop.load)
    garden = Garden(hass)
    await garden.async_load()
    weather = WeatherCoordinator(hass, entry)
    entry.runtime_data = MoestuinData(
        crops=crops, garden=garden, weather=weather, tips=tips, shop=shop, entry=entry
    )
    # The integration also works without weather, so don't block setup on it.
    await weather.async_refresh()

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_setup_notifications(hass, entry)
    if entry.runtime_data.option(CONF_SIDEBAR, True):
        await async_register_app_panel(hass, "Moestuin")
    return True


async def async_unload_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Unload a config entry."""
    async_remove_app_panel(hass)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
