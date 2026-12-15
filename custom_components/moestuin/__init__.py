"""The Moestuin (vegetable garden) integration."""

from __future__ import annotations

import voluptuous as vol

from homeassistant.const import Platform
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.typing import ConfigType
from homeassistant.util import dt as dt_util

from .const import (
    ATTR_ACTION,
    ATTR_CROP,
    ATTR_DATE,
    ATTR_ENTRY_ID,
    ATTR_NOTES,
    ATTR_PLANT,
    ATTR_PLANTED_ON,
    CONF_SIDEBAR,
    DOMAIN,
    LOG_ACTIONS,
    SERVICE_ADD_PLANT,
    SERVICE_LOG_ACTION,
    SERVICE_REMOVE_LOG_ENTRY,
)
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
        vol.Optional(ATTR_ACTION): vol.In(LOG_ACTIONS),
    }
)

LOG_ACTION_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_PLANT): cv.string,
        vol.Required(ATTR_ACTION): vol.In(LOG_ACTIONS),
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_NOTES): cv.string,
    }
)

REMOVE_LOG_ENTRY_SCHEMA = vol.Schema(
    {vol.Required(ATTR_PLANT): cv.string, vol.Required(ATTR_ENTRY_ID): cv.string}
)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the Moestuin actions and the dashboard card."""
    await async_register_card(hass)

    def loaded() -> MoestuinData:
        entries = hass.config_entries.async_loaded_entries(DOMAIN)
        if not entries:
            raise ServiceValidationError(
                translation_domain=DOMAIN, translation_key="not_loaded"
            )
        return entries[0].runtime_data

    async def add_plant(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        plant = await data.async_add_plant(
            hass,
            call.data[ATTR_CROP],
            call.data.get(ATTR_PLANTED_ON),
            call.data.get(ATTR_NOTES),
            call.data.get(ATTR_ACTION),
        )
        return plant.as_attributes(data.language)

    async def log_action(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        plant, entry = await data.async_log_action(
            hass,
            call.data[ATTR_PLANT],
            call.data[ATTR_ACTION],
            call.data.get(ATTR_DATE) or dt_util.now().date(),
            call.data.get(ATTR_NOTES),
        )
        return {"plant": plant.as_attributes(data.language), "entry": entry}

    async def remove_log_entry(call: ServiceCall) -> None:
        await loaded().async_remove_log_entry(call.data[ATTR_PLANT], call.data[ATTR_ENTRY_ID])

    hass.services.async_register(
        DOMAIN,
        SERVICE_ADD_PLANT,
        add_plant,
        schema=ADD_PLANT_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN,
        SERVICE_LOG_ACTION,
        log_action,
        schema=LOG_ACTION_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_REMOVE_LOG_ENTRY, remove_log_entry, schema=REMOVE_LOG_ENTRY_SCHEMA
    )
    return True


async def async_setup_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Set up Moestuin from a config entry."""
    crops = await hass.async_add_executor_job(CropDatabase.load)
    tips = await hass.async_add_executor_job(Tips.load)
    shop = await hass.async_add_executor_job(Shop.load)
    garden = Garden(hass)
    await garden.async_load(crops)
    weather = WeatherCoordinator(hass, entry)
    entry.runtime_data = MoestuinData(
        crops=crops, garden=garden, weather=weather, tips=tips, shop=shop, entry=entry
    )
    # The integration also works without weather, so don't block setup on it.
    await weather.async_refresh()

    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    async_setup_notifications(hass, entry)
    entry.async_create_background_task(
        hass, entry.runtime_data.async_fill_missing_photos(hass), "moestuin_fill_photos"
    )
    if entry.runtime_data.option(CONF_SIDEBAR, True):
        await async_register_app_panel(hass, "Moestuin")
    return True


async def async_unload_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Unload a config entry."""
    async_remove_app_panel(hass)
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
