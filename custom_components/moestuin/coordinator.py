"""Local weather for the garden, from a weather entity in Home Assistant."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta
import logging
from typing import Any

from homeassistant.components.weather import DOMAIN as WEATHER_DOMAIN, WeatherEntityFeature
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import (
    CONF_LATITUDE,
    CONF_LONGITUDE,
    STATE_UNAVAILABLE,
    UnitOfPrecipitationDepth,
    UnitOfPressure,
    UnitOfTemperature,
)
from homeassistant.core import CALLBACK_TYPE, Event, EventStateChangedData, HomeAssistant, State
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_state_change_event
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator, UpdateFailed
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import (
    BaseUnitConverter,
    DistanceConverter,
    PressureConverter,
    TemperatureConverter,
)

from .barometer import Barometer
from .climate import garden_location, is_near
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
    # In hPa, and the change over the last three hours.
    pressure: float | None = None
    pressure_change: float | None = None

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


def convert_value(value: float | None, unit: Any, to_unit: str, converter: type[BaseUnitConverter]) -> float | None:
    """Convert to the unit used here; Home Assistant may show °F or inches."""
    if value is None or unit == to_unit or unit not in converter.VALID_UNITS:
        return value
    return round(converter.convert(value, unit, to_unit), 1)


def to_float(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def pressure_of(state: State | None) -> float | None:
    """Return the air pressure of a weather entity in hPa."""
    if state is None:
        return None
    unit = state.attributes.get("pressure_unit")
    return convert_value(to_float(state.attributes.get("pressure")), unit, UnitOfPressure.HPA, PressureConverter)


def parse_forecast(state_attributes: dict[str, Any], condition: str | None, forecast: list[dict[str, Any]]) -> GardenWeather:
    """Turn a weather entity's state and daily forecast into GardenWeather."""
    days: list[ForecastDay] = []
    seen: set[date] = set()

    def celsius(value: Any) -> float | None:
        unit = state_attributes.get("temperature_unit")
        return convert_value(to_float(value), unit, UnitOfTemperature.CELSIUS, TemperatureConverter)

    def millimetres(value: Any) -> float | None:
        unit = state_attributes.get("precipitation_unit")
        return convert_value(to_float(value), unit, UnitOfPrecipitationDepth.MILLIMETERS, DistanceConverter)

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
                precipitation_probability=to_float(item.get("precipitation_probability")),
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
        self._barometer = Barometer(hass)

    @property
    def weather_entity(self) -> str | None:
        """Return the configured weather entity."""
        entry = self.config_entry
        return entry.options.get(CONF_WEATHER_ENTITY, entry.data.get(CONF_WEATHER_ENTITY))

    @property
    def source_available(self) -> bool:
        """Return True when the chosen weather entity is there. After a restart it often starts later than we do."""
        entity_id = self.weather_entity
        return bool(entity_id) and (state := self.hass.states.get(entity_id)) is not None and state.state != STATE_UNAVAILABLE

    def _other_sources(self) -> list[str]:
        """Return the other weather entities that are surely about the place of the garden."""
        garden = garden_location(self.hass, self.config_entry)
        home = (self.hass.config.latitude, self.hass.config.longitude)
        found = []
        for entity in er.async_get(self.hass).entities.values():
            if entity.domain != WEATHER_DOMAIN or entity.disabled or entity.entity_id == self.weather_entity:
                continue
            if (source := self.hass.config_entries.async_get_entry(entity.config_entry_id or "")) is None:
                continue
            settings = {**source.data, **source.options}
            place = home if settings.get("track_home") else (settings.get(CONF_LATITUDE), settings.get(CONF_LONGITUDE))
            if None not in place and is_near(*garden, *place):
                found.append(entity.entity_id)
        return found

    def async_refresh_when_available(self) -> CALLBACK_TYPE:
        """Fetch as soon as a weather entity appears: after a restart it often starts later than we do."""

        async def _state_changed(event: Event[EventStateChangedData]) -> None:
            old, new = event.data["old_state"], event.data["new_state"]
            was_away = old is None or old.state == STATE_UNAVAILABLE
            if not was_away or new is None or new.state == STATE_UNAVAILABLE:
                return
            # Another source only matters while something is missing.
            if new.entity_id == self.weather_entity or (
                self.last_update_success
                and self.data
                and (len(self.data.days) < FORECAST_DAYS or self.data.pressure is None)
            ):
                await self.async_refresh()

        sources = [self.weather_entity, *self._other_sources()] if self.weather_entity else []
        return async_track_state_change_event(self.hass, sources, _state_changed)

    async def _async_forecast(self, entity_id: str) -> list[dict[str, Any]]:
        response = await self.hass.services.async_call(
            "weather",
            "get_forecasts",
            {"entity_id": entity_id, "type": "daily"},
            blocking=True,
            return_response=True,
        )
        return ((response or {}).get(entity_id) or {}).get("forecast") or []

    async def _async_complete(self, weather: GardenWeather) -> None:
        """Add the last days from another source when the chosen one does not look far enough ahead."""
        today = dt_util.now().date()
        for entity_id in self._other_sources():
            if not weather.days or len(weather.days) >= FORECAST_DAYS:
                return
            state = self.hass.states.get(entity_id)
            if state is None or state.state == STATE_UNAVAILABLE:
                continue
            if not state.attributes.get("supported_features", 0) & WeatherEntityFeature.FORECAST_DAILY:
                continue
            try:
                forecast = await self._async_forecast(entity_id)
            except HomeAssistantError as err:
                _LOGGER.debug("Could not get the forecast of %s: %s", entity_id, err)
                continue
            for day in parse_forecast(dict(state.attributes), state.state, forecast).days:
                # Only the days that follow on, without a gap.
                follows = day.day == weather.days[-1].day + timedelta(days=1)
                if follows and day.high is not None and (day.day - today).days < FORECAST_DAYS:
                    weather.days.append(day)

    async def _async_add_pressure(self, weather: GardenWeather) -> None:
        for entity_id in (self.weather_entity, *self._other_sources()):
            if entity_id and (pressure := pressure_of(self.hass.states.get(entity_id))) is not None:
                weather.pressure = pressure
                weather.pressure_change = await self._barometer.async_add(entity_id, pressure)
                return

    async def _async_update_data(self) -> GardenWeather:
        entity_id = self.weather_entity
        if not entity_id or (state := self.hass.states.get(entity_id)) is None or state.state == STATE_UNAVAILABLE:
            raise UpdateFailed(f"Weather entity {entity_id} is not available")
        try:
            forecast = await self._async_forecast(entity_id)
        except HomeAssistantError as err:
            raise UpdateFailed(f"Could not get the forecast: {err}") from err
        weather = parse_forecast(dict(state.attributes), state.state, forecast)
        await self._async_complete(weather)
        await self._async_add_pressure(weather)
        return weather
