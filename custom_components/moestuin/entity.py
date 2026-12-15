"""Base entity for the Moestuin integration."""

from __future__ import annotations

from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity import Entity

from .const import DOMAIN
from .data import MoestuinConfigEntry, MoestuinData


class MoestuinEntity(Entity):
    """An entity that belongs to the Moestuin service device."""

    _attr_has_entity_name = True

    def __init__(self, entry: MoestuinConfigEntry, key: str) -> None:
        """Initialize the entity."""
        self._entry = entry
        self._attr_translation_key = key
        self._attr_unique_id = f"{entry.entry_id}_{key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, entry.entry_id)},
            name="Moestuin",
            entry_type=DeviceEntryType.SERVICE,
        )

    @property
    def data(self) -> MoestuinData:
        """Return the runtime data."""
        return self._entry.runtime_data
