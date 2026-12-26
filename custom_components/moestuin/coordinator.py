"""Local weather for the garden, from a weather entity in Home Assistant."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import STATE_UNAVAILABLE, UnitOfPrecipitationDepth, UnitOfTemperature
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import BaseUnitConverter, DistanceConverter, TemperatureConverter

from .const import (
    CONF_WEATHER_ENTITY,
    DOMAIN,
    DRY_LOOKAHEAD_DAYS,
    DRY_MAX_PRECIPITATION_MM,
    DRY_MIN_TEMPERATURE_C,
    FORECAST_DAYS,
    FROST_LOOKAHEAD_DAYS,
    WEATHER_UPDATE_INTERVAL,
)

_LOGGER = logging.getLogger(__name__)


@dataclass(slots=True)
class ForecastDay:
    """Weather for one day."""

    day: date
    condition: str | None
    high: float | None
    low: float | None
    precipitation: float | None
    precipitation_probability: float | None

    def as_dict(self) -> dict[str, Any]:
        """Return a dict for entity attributes."""
        return {
            "date": self.day.isoformat(),
            "condition": self.condition,
            "temperature": self.high,
            "templow": self.low,
            "precipitation": self.precipitation,
            "precipitation_probability": self.precipitation_probability,
        }


@dataclass(slots=True)
class GardenWeather:
    """Today's weather and the forecast for the coming days."""

    condition: str | None
    temperature: float | None
    days: list[ForecastDay] = field(default_factory=list)

    @property
    def today(self) -> ForecastDay | None:
        """Return the forecast for today."""
        return self.days[0] if self.days else None

    def coldest(self, days: int = FROST_LOOKAHEAD_DAYS) -> ForecastDay | None:
        """Return the coldest day of today and the next few days."""
        candidates = [d for d in self.days[: days + 1] if d.low is not None]
        return min(candidates, key=lambda d: d.low) if candidates else None

    @property
    def is_dry(self) -> bool:
        """Return True when the next days stay dry and warm."""
        window = self.days[:DRY_LOOKAHEAD_DAYS]
        if len(window) < DRY_LOOKAHEAD_DAYS:
            return False
        rain = sum(d.precipitation or 0 for d in window)
        warm = max((d.high for d in window if d.high is not None), default=None)
        return rain < DRY_MAX_PRECIPITATION_MM and warm is not None and warm >= DRY_MIN_TEMPERATURE_C


def _convert(value: float | None, unit: Any, to_unit: str, converter: type[BaseUnitConverter]) -> float | None:
    """Convert to the unit used here; Home Assistant may show °F or inches."""
    if value is None or unit == to_unit or unit not in converter.VALID_UNITS:
        return value
    return round(converter.convert(value, unit, to_unit), 1)


def _float(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def parse_forecast(state_attributes: dict[str, Any], condition: str | None, forecast: list[dict[str, Any]]) -> GardenWeather:
    """Turn a weather entity's state and daily forecast into GardenWeather."""
    days: list[ForecastDay] = []
    seen: set[date] = set()

    def celsius(value: Any) -> float | None:
        unit = state_attributes.get("temperature_unit")
        return _convert(_float(value), unit, UnitOfTemperature.CELSIUS, TemperatureConverter)

    def millimetres(value: Any) -> float | None:
        unit = state_attributes.get("precipitation_unit")
        return _convert(_float(value), unit, UnitOfPrecipitationDepth.MILLIMETERS, DistanceConverter)

    for item in forecast:
        moment = dt_util.parse_datetime(str(item.get("datetime", "")))
        if moment is None:
            continue
        day = dt_util.as_local(moment).date()
        if day in seen:
            continue
        seen.add(day)
        days.append(
            ForecastDay(
                day=day,
                condition=item.get("condition"),
                high=celsius(item.get("temperature")),
                low=celsius(item.get("templow")),
                precipitation=millimetres(item.get("precipitation")),
                precipitation_probability=_float(item.get("precipitation_probability")),
            )
        )
    today = dt_util.now().date()
    days = [d for d in days if d.day >= today][:FORECAST_DAYS]
    return GardenWeather(
        condition=condition,
        temperature=celsius(state_attributes.get("temperature")),
        days=days,
    )


class WeatherCoordinator(DataUpdateCoordinator[GardenWeather]):
    """Fetch the daily forecast from the chosen weather entity."""

    config_entry: ConfigEntry

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        """Initialize the coordinator."""
        super().__init__(
            hass,
            _LOGGER,
            config_entry=entry,
            name=f"{DOMAIN} weather",
            update_interval=WEATHER_UPDATE_INTERVAL,
        )

    @property
    def weather_entity(self) -> str | None:
        """Return the configured weather entity."""
        entry = self.config_entry
        return entry.options.get(CONF_WEATHER_ENTITY, entry.data.get(CONF_WEATHER_ENTITY))

    def async_refresh_when_available(self) -> CALLBACK_TYPE:
        """Fetch as soon as the weather entity appears: after a restart it often starts later than we do."""

        async def _state_changed(event: Event[EventStateChangedData]) -> None:
            old, new = event.data["old_state"], event.data["new_state"]
            was_away = old is None or old.state == STATE_UNAVAILABLE
            if was_away and new is not None and new.state != STATE_UNAVAILABLE:
                await self.async_refresh()

        return async_track_state_change_event(self.hass, self.weather_entity or [], _state_changed)

    async def _async_update_data(self) -> GardenWeather:
        entity_id = self.weather_entity
        if not entity_id or (state := self.hass.states.get(entity_id)) is None or state.state == STATE_UNAVAILABLE:
            raise UpdateFailed(f"Weather entity {entity_id} is not available")
        try:
            response = await self.hass.services.async_call(
                "weather",
                "get_forecasts",
                {"entity_id": entity_id, "type": "daily"},
                blocking=True,
                return_response=True,
            )
        except HomeAssistantError as err:
            raise UpdateFailed(f"Could not get the forecast: {err}") from err
        forecast = ((response or {}).get(entity_id) or {}).get("forecast") or []
        return parse_forecast(dict(state.attributes), state.state, forecast)
