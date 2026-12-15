"""Sensors for the Moestuin integration."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.const import EntityCategory
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from . import MoestuinConfigEntry
from .const import CONF_LANGUAGE, DEFAULT_LANGUAGE, DOMAIN


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the Moestuin sensors."""
    async_add_entities([CropDatabaseSensor(entry)])


class CropDatabaseSensor(SensorEntity):
    """Number of crops in the built-in database."""

    _attr_has_entity_name = True
    _attr_translation_key = "crop_database"
    _attr_entity_category = EntityCategory.DIAGNOSTIC
    _attr_icon = "mdi:sprout"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        self._entry = entry
        self._attr_unique_id = f"{entry.entry_id}_crop_database"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name="Moestuin",
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def native_value(self) -> int:
        """Return the number of crops."""
        return len(self._entry.runtime_data)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List the crop names in the configured language."""
        language = self._entry.data.get(CONF_LANGUAGE, DEFAULT_LANGUAGE)
        return {
            "crops": sorted(crop.name(language) for crop in self._entry.runtime_data.crops)
        }
