"""Watering per bed: dry days since rain or watering, soil moisture sensors and smart valves."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.core import HomeAssistant

from .coordinator import GardenWeather
from .garden import Bed, Garden

WET_RAIN_MM = 5.0  # a day with this much rain counts as watering
RAIN_COMING_MM = 3.0
DEFAULT_MOISTURE_MIN = 30.0


def dry_days_needed(high: float | None) -> int:
    """How many dry days a bed can take, depending on the heat."""
    if high is None:
        return 3
    if high >= 25:
        return 2
    if high < 15:
        return 5
    return 3


def bed_water_status(
    hass: HomeAssistant, garden: Garden, bed: Bed, weather: GardenWeather | None, today: date
) -> dict[str, Any]:
    """Return whether a bed needs water, and why."""
    growing = [p for p in garden.plants if p.bed_id == bed.id and not p.harvested]
    days = weather.days if weather else []
    rain_coming = sum((d.precipitation or 0) for d in days[:2])
    high = days[0].high if days else None
    result: dict[str, Any] = {
        "needs": False,
        "reason": "empty" if not growing else "ok",
        "dry_days": None,
        "moisture": None,
        "rain_coming_mm": round(rain_coming, 1),
        "last_watered": bed.last_watered,
    }
    if not growing:
        return result

    if bed.moisture_entity and (state := hass.states.get(bed.moisture_entity)):
        try:
            moisture = float(state.state)
        except ValueError:
            moisture = None
        if moisture is not None:
            result["moisture"] = moisture
            dry = moisture < (bed.moisture_min or DEFAULT_MOISTURE_MIN)
            if dry and rain_coming >= RAIN_COMING_MM:
                result["reason"] = "rain_coming"
            else:
                result["needs"] = dry
                result["reason"] = "sensor_dry" if dry else "sensor_ok"
            return result

    wet_days = [d for d, mm in garden.rain.items() if mm >= WET_RAIN_MM]
    if bed.last_watered:
        wet_days.append(bed.last_watered)
    if not wet_days:
        # Nothing known yet: only warn when the coming days are dry and warm.
        if weather and weather.is_dry:
            result.update(needs=True, reason="dry_weather")
        return result
    dry_days = (today - date.fromisoformat(max(wet_days))).days
    result["dry_days"] = dry_days
    if dry_days >= dry_days_needed(high):
        if rain_coming >= RAIN_COMING_MM:
            result["reason"] = "rain_coming"
        else:
            result.update(needs=True, reason="dry_days")
    return result
