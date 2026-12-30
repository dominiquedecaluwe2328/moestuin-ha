"""Weather for garden tasks: the best day of the coming days to sow, feed or water."""

from __future__ import annotations

from datetime import date
from typing import Any

from homeassistant.core import HomeAssistant

from .climate import TEMPERATE, feed_season, water_season
from .const import (
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    IN_GROUND_ACTIONS,
    SOW_SEASON_MONTHS,
)
from .coordinator import ForecastDay, GardenWeather
from .garden import Garden
from .water import bed_water_status

LOOKAHEAD_DAYS = 6  # today and the next 5 days
WET_MM = 5.0  # more than this and the soil is too wet to work
LIGHT_RAIN_MM = (1.0, 12.0)  # rain that waters in seeds and feed without washing them away
RAIN_SKIP_WATER_MM = 3.0


def _rain(day: ForecastDay | None) -> float:
    return (day.precipitation or 0.0) if day else 0.0


def _workable(day: ForecastDay, min_low: float) -> bool:
    """Return True when the soil can be worked: not wet, no frost, not scorching."""
    if _rain(day) >= WET_MM:
        return False
    if day.low is not None and day.low < min_low:
        return False
    return day.high is None or day.high <= 28


def _pick(
    days: list[ForecastDay], allowed: list[ForecastDay], min_low: float, mild: tuple[float, float]
) -> dict[str, Any] | None:
    best: tuple[float, ForecastDay, str] | None = None
    for index, day in enumerate(days):
        if day not in allowed or not _workable(day, min_low):
            continue
        after = days[index + 1] if index + 1 < len(days) else None
        score = 10.0 - index * 0.5  # sooner is a little better
        reason = "dry"
        if after and LIGHT_RAIN_MM[0] <= _rain(after) <= LIGHT_RAIN_MM[1]:
            score += 4
            reason = "rain_after"
        if day.high is not None and mild[0] <= day.high <= mild[1]:
            score += 2
            if reason == "dry":
                reason = "mild"
        if best is None or score > best[0]:
            best = (score, day, reason)
    if best is None:
        return None
    return {"date": best[1].day.isoformat(), "reason": best[2], "condition": best[1].condition}


def _sow_days(days: list[ForecastDay], garden: Garden | None, season: tuple[int, ...]) -> list[ForecastDay]:
    """Return the days on which something can be sown or planted outside."""
    months = set(season)
    for plant in garden.growing if garden else []:
        done = {item["action"] for item in plant.log}
        if done & set(IN_GROUND_ACTIONS):
            continue
        if plant.planned:
            if plant.planned["action"] != ACTION_SOW_INDOORS:
                months.add(plant.planned_on.month)
            continue
        own = plant.months(garden.location_of(plant))
        months.update(own[ACTION_PLANT_OUT])
        if ACTION_SOW_INDOORS not in done:
            months.update(own[ACTION_SOW_OUTDOORS])
    return [day for day in days if day.day.month in months]


def _feed_days(days: list[ForecastDay], garden: Garden | None, today: date) -> list[ForecastDay]:
    """Return the days in the feeding season from the first feed that is due."""
    months = feed_season(garden.zone if garden else TEMPERATE)
    season = [day for day in days if day.day.month in months]
    if garden is None:
        return season
    due = [upcoming for plant in garden.outside(today) if (upcoming := garden.next_feed(plant, today))]
    return [day for day in season if due and day.day >= min(due)]


def _water(
    hass: HomeAssistant | None, weather: GardenWeather, garden: Garden | None, today: date
) -> dict[str, Any] | None:
    """Return when to water, or None when nothing needs water."""
    days = weather.days[:3]
    needs = False
    season = water_season(garden.zone if garden else TEMPERATE)
    if garden and garden.beds:
        beds = [bed_water_status(hass, garden, bed, weather, today) for bed in garden.beds]
        needs = any(bed["needs"] for bed in beds)
        waits = today.month in season and any(bed["reason"] == "rain_coming" for bed in beds)
        if not needs and not waits:
            return None
    elif today.month not in season or (garden and not garden.outside(today)):
        return None
    rain_day = next((d for d in days if _rain(d) >= RAIN_SKIP_WATER_MM), None)
    if rain_day is not None and not needs:
        return {"date": rain_day.day.isoformat(), "reason": "rain_coming", "condition": rain_day.condition}
    hot = any(d.high is not None and d.high >= 25 for d in days)
    return {"date": days[0].day.isoformat(), "reason": "hot" if hot else "dry", "condition": days[0].condition}


def best_days(
    weather: GardenWeather | None,
    garden: Garden | None = None,
    today: date | None = None,
    hass: HomeAssistant | None = None,
    sow_season: tuple[int, ...] = SOW_SEASON_MONTHS,
) -> list[dict[str, Any]]:
    """Return the best day of the coming days and why, for each task that applies now.

    Tasks outside their season are left out. With the garden, feeding and watering are
    only advised when a plant or bed needs it.
    """
    if weather is None or not weather.days:
        return []
    days = weather.days[:LOOKAHEAD_DAYS]
    today = today or days[0].day
    nothing = {"date": None, "reason": "none", "condition": None}
    result: list[dict[str, Any]] = []
    if sow_days := _sow_days(days, garden, sow_season):
        result.append({"task": "sow", **(_pick(days, sow_days, min_low=3, mild=(12, 24)) or nothing)})
    if feed_days := _feed_days(days, garden, today):
        result.append({"task": "fertilize", **(_pick(days, feed_days, min_low=0, mild=(8, 25)) or nothing)})
    if water := _water(hass, weather, garden, today):
        result.append({"task": "water", **water})
    return result
