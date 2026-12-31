"""Frost and drought warnings for the Harvestino integration."""

from __future__ import annotations

from typing import Any

from homeassistant.components.binary_sensor import BinarySensorEntity
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .climate import frost_season
from .coordinator import WeatherCoordinator
from .data import MoestuinConfigEntry, MoestuinData
from .entity import MoestuinEntity
from .locations import LOCATIONS, OPEN, cold_advice, ground, too_cold
from .water import bed_water_status

FROST_THRESHOLD_C = 0.0


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the warnings."""
    async_add_entities([FrostWarning(entry), WaterWarning(entry)])


def frost_risk(data: MoestuinData) -> tuple[bool, dict[str, Any]]:
    """Return whether frost threatens the garden, with details."""
    weather = data.weather.data
    coldest = weather.coldest() if weather else None
    if coldest is None or coldest.low is None:
        return False, {}
    # Only plants that are outside in this season: nobody needs to cover basil in December.
    # A greenhouse or cold frame keeps some cold out; a pot freezes sooner.
    # A plant that stands in several beds is named once.
    by_location: dict[str, set[str]] = {location: set() for location in LOCATIONS}
    for plant in data.garden.outside(coldest.day):
        location = data.garden.location_of(plant)
        if plant.min_temp_c is not None and too_cold(coldest.low, plant.min_temp_c, location):
            by_location[ground(location)].add(plant.name)
    named = {location: sorted(names) for location, names in by_location.items() if names}
    at_risk = sorted({name for names in named.values() for name in names})
    # Real night frost only at or below 0 °C. Above that, a warning is only about
    # tender plants for which the night is too cold (basil below 12 °C, for example).
    frost = coldest.low <= FROST_THRESHOLD_C
    general = frost and coldest.day.month in frost_season(data.crops.zone)
    return general or bool(at_risk), {
        "frost": frost,
        "lowest_temperature": coldest.low,
        "date": coldest.day.isoformat(),
        "plants_at_risk": at_risk,
        "open_ground_at_risk": named.get(OPEN, []),
        "advice": cold_advice(data.language, named),
    }


class _Warning(MoestuinEntity, CoordinatorEntity[WeatherCoordinator], BinarySensorEntity):
    def __init__(self, entry: MoestuinConfigEntry, key: str) -> None:
        MoestuinEntity.__init__(self, entry, key)
        CoordinatorEntity.__init__(self, entry.runtime_data.weather)

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))

    @property
    def available(self) -> bool:
        return super().available and self.coordinator.data is not None


class FrostWarning(_Warning):
    """On when frost is expected that can hurt the garden."""

    _attr_icon = "mdi:snowflake-alert"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the warning."""
        super().__init__(entry, "frost_warning")

    @property
    def is_on(self) -> bool:
        """Return True when frost is expected."""
        return frost_risk(self.data)[0]

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """Return the coldest day and the plants at risk."""
        return frost_risk(self.data)[1]


class WaterWarning(_Warning):
    """On when the next days stay dry and warm."""

    _attr_icon = "mdi:watering-can"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the warning."""
        super().__init__(entry, "water_warning")

    async def async_added_to_hass(self) -> None:
        """Also update when beds are watered."""
        await super().async_added_to_hass()
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))

    def _beds(self) -> list[str]:
        today = dt_util.now().date()
        garden = self.data.garden
        return [
            bed.name
            for bed in garden.beds
            if bed_water_status(self.hass, garden, bed, self.coordinator.data, today)["needs"]
        ]

    @property
    def is_on(self) -> bool:
        """Return True when the garden (or one of its beds) needs water."""
        if self.data.garden.beds:
            return bool(self._beds())
        # Without beds: only when something is outside in this season.
        return bool(self.data.garden.outside(dt_util.now().date())) and self.coordinator.data.is_dry

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        """List the beds that need water."""
        return {"beds": self._beds()}
