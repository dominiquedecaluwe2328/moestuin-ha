"""The Moestuin (vegetable garden) integration."""

from __future__ import annotations

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import Platform
from homeassistant.core import HomeAssistant

from .crops import CropDatabase

PLATFORMS: list[Platform] = [Platform.SENSOR]

type MoestuinConfigEntry = ConfigEntry[CropDatabase]


async def async_setup_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Set up Moestuin from a config entry."""
    entry.runtime_data = await hass.async_add_executor_job(CropDatabase.load)
    await hass.config_entries.async_forward_entry_setups(entry, PLATFORMS)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: MoestuinConfigEntry) -> bool:
    """Unload a config entry."""
    return await hass.config_entries.async_unload_platforms(entry, PLATFORMS)
