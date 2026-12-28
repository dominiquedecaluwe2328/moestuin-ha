"""Watering per bed: dry days since rain or watering, soil moisture sensors and smart valves."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.core import HomeAssistant

from .climate import water_season
from .const import IN_GROUND_ACTIONS
from .coordinator import GardenWeather
from .garden import Bed, Garden
from .locations import COVERED, OPEN, dry_days_for, ground, rain_needed
from .soils import bed_soil, water_days

WET_RAIN_MM = 5.0  # a day with this much rain counts as watering
RAIN_COMING_MM = 3.0
DEFAULT_MOISTURE_MIN = 30.0


def bed_water_status(
    hass: HomeAssistant, garden: Garden, bed: Bed, weather: GardenWeather | None, today: date
) -> dict[str, Any]:
    """Return whether a bed needs water, and why."""
    growing = [p for p in garden.outside(today) if p.bed_id == bed.id]
    days = weather.days if weather else []
    covered = bed.location in COVERED
    # No rain gets into a greenhouse or closed cold frame, and a pot needs more of it.
    wet_mm = rain_needed(WET_RAIN_MM, bed.location)
    enough_coming = rain_needed(RAIN_COMING_MM, bed.location)
    rain_coming = 0.0 if covered else sum((d.precipitation or 0) for d in days[:2])
    rain_helps = enough_coming is not None and rain_coming >= enough_coming
    high = days[0].high if days else None
    result: dict[str, Any] = {
        "needs": False,
        "reason": "empty" if not growing else "ok",
        "dry_days": None,
        "moisture": None,
        "rain_coming_mm": round(rain_coming, 1),
        "last_watered": bed.last_watered,
        "covered": covered,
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
            if dry and rain_helps:
                result["reason"] = "rain_coming"
            else:
                result["needs"] = dry
                result["reason"] = "sensor_dry" if dry else "sensor_ok"
            return result

    wet_days = [d for d, mm in garden.rain.items() if wet_mm is not None and mm >= wet_mm]
    if bed.last_watered:
        wet_days.append(bed.last_watered)
    if covered:
        # Sowing and planting go with watering, so count from there as well.
        wet_days.extend(
            item["date"]
            for plant in growing
            for item in plant.log
            if item["action"] in IN_GROUND_ACTIONS and item["date"] <= today.isoformat()
        )
        if not wet_days:
            result.update(needs=True, reason="dry_inside")
            return result
    if not wet_days:
        # Nothing known yet: only warn when the coming days are dry and warm.
        if weather and weather.is_dry:
            result.update(needs=True, reason="dry_weather")
        return result
    dry_days = (today - date.fromisoformat(max(wet_days))).days
    result["dry_days"] = dry_days
    if ground(bed.location) == OPEN and today.month not in water_season(garden.zone):
        return result
    if dry_days >= water_days(dry_days_for(high, bed.location), bed_soil(bed, garden.soil)):
        if rain_helps:
            result["reason"] = "rain_coming"
        else:
            result.update(needs=True, reason="dry_days")
    return result
