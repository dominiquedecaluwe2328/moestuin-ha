"""Sensor with the trays of microgreens."""

from __future__ import annotations

from typing import Any

from homeassistant.components.sensor import SensorEntity
from homeassistant.core import callback
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .data import MoestuinConfigEntry
from .entity import MoestuinEntity
from .microgreens import STAGE_LATE, STAGE_READY

SHOW_HARVESTED = 12


class MicrogreensSensor(MoestuinEntity, SensorEntity):
    """How many trays of microgreens are growing, with their schedule."""

    _attr_icon = "mdi:grass"
    _unrecorded_attributes = frozenset({"trays", "harvested"})

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the sensor."""
        super().__init__(entry, "microgreens")

    async def async_added_to_hass(self) -> None:
        """Update whenever a tray changes, and at midnight."""
        self.async_on_remove(self.data.trays.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(async_track_time_change(self.hass, self._midnight, hour=0, minute=0, second=5))

    @callback
    def _midnight(self, _now: Any) -> None:
        self.async_write_ha_state()

    @property
    def native_value(self) -> int:
        """Return the number of trays that are growing."""
        return len(self.data.trays.growing)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the trays, and how many can be harvested."""
        trays, language, today = self.data.trays, self.data.language, dt_util.now().date()
        growing = [tray.as_attributes(crop, language, today) for tray, crop in trays.growing]
        return {
            "ready": sum(tray["stage"] in (STAGE_READY, STAGE_LATE) for tray in growing),
            "trays": growing,
            "harvested": [tray.as_attributes(crop, language, today) for tray, crop in trays.harvested[:SHOW_HARVESTED]],
        }
