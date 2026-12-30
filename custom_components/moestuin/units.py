"""Celsius or Fahrenheit, millimetres or inches: how amounts are shown.

Everything is kept and worked out in °C and mm. Only what the user reads is converted here,
and on the screens in moestuin-card.js.
"""

from __future__ import annotations

from dataclasses import dataclass
import re
from typing import Any, Final

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import UnitOfPrecipitationDepth, UnitOfTemperature
from homeassistant.core import HomeAssistant

from .const import AUTO_UNIT, CONF_RAIN_UNIT, CONF_TEMPERATURE_UNIT, FAHRENHEIT, INCH

MM_PER_INCH: Final = 25.4
INCH_NAMES: Final = {"nl": "inch", "en": "in", "fr": "po", "de": "Zoll", "it": "in", "pl": "cala", "pt": "pol.", "es": "pulg.", "gl": "pol."}
# "20 to 28°C", "5 à 10 °C" or "12°C" in the growing advice.
IN_TEXT: Final = re.compile(r"(-?\d+)(?:(\s*-\s*|\s\w+\s)(-?\d+))?(\s?)°C")


@dataclass(frozen=True, slots=True)
class Units:
    """The units the user wants to see."""

    fahrenheit: bool = False
    inch: bool = False

    def degrees(self, celsius: float, language: str, decimals: int = 1) -> str:
        """Return a temperature with its unit."""
        value, sign = (celsius * 1.8 + 32, "°F") if self.fahrenheit else (celsius, "°C")
        return f"{_short(value, 0 if self.fahrenheit else decimals)}{_space(language)}{sign}"

    def degrees_range(self, values: list[float], language: str) -> str:
        """Return for example the low and the high of a day, with the unit once."""
        shown = "/".join(_short(value * 1.8 + 32 if self.fahrenheit else value, 0) for value in values)
        return f"{shown}{_space(language)}{'°F' if self.fahrenheit else '°C'}"

    def rain(self, millimetres: float, language: str, decimals: int = 1) -> str:
        """Return an amount of rain with its unit."""
        if self.inch:
            return f"{_short(millimetres / MM_PER_INCH, 2)} {INCH_NAMES.get(language, 'in')}"
        return f"{_short(millimetres, decimals)} mm"

    def in_text(self, value: str) -> str:
        """Return growing advice with its temperatures in the chosen unit."""
        if not self.fahrenheit:
            return value

        def convert(match: re.Match[str]) -> str:
            first, between, second, space = match.groups()
            numbers = [_short(int(first) * 1.8 + 32, 0)]
            if second:
                numbers += [between, _short(int(second) * 1.8 + 32, 0)]
            return f"{''.join(numbers)}{space}°F"

        return IN_TEXT.sub(convert, value)

    def in_data(self, data: Any) -> Any:
        """Convert every text in a data file."""
        if not self.fahrenheit:
            return data
        if isinstance(data, str):
            return self.in_text(data)
        if isinstance(data, list):
            return [self.in_data(item) for item in data]
        if isinstance(data, dict):
            return {key: self.in_data(item) for key, item in data.items()}
        return data

    def as_dict(self) -> dict[str, str]:
        """Return the units for the dashboard."""
        return {"temperature": "F" if self.fahrenheit else "C", "rain": "in" if self.inch else "mm"}


METRIC: Final = Units()


def _short(value: float, decimals: int) -> str:
    rounded = round(value, decimals) + 0.0  # no "-0"
    return f"{rounded:g}"


def _space(language: str) -> str:
    return "" if language in ("nl", "en") else " "


def garden_units(hass: HomeAssistant, entry: ConfigEntry) -> Units:
    """Return the units the user chose, or else those of Home Assistant."""

    def chosen(key: str) -> str:
        return entry.options.get(key, entry.data.get(key, AUTO_UNIT))

    temperature, rain = chosen(CONF_TEMPERATURE_UNIT), chosen(CONF_RAIN_UNIT)
    system = hass.config.units
    return Units(
        fahrenheit=temperature == FAHRENHEIT
        or (temperature == AUTO_UNIT and system.temperature_unit == UnitOfTemperature.FAHRENHEIT),
        inch=rain == INCH
        or (rain == AUTO_UNIT and system.accumulated_precipitation_unit == UnitOfPrecipitationDepth.INCHES),
    )
