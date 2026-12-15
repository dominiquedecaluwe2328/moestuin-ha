"""Weather for garden tasks: the best day of the coming days to sow, feed or water."""

from __future__ import annotations

from typing import Any

from .coordinator import ForecastDay, GardenWeather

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


def _pick(days: list[ForecastDay], min_low: float, mild: tuple[float, float]) -> dict[str, Any] | None:
    best: tuple[float, ForecastDay, str] | None = None
    for index, day in enumerate(days):
        if not _workable(day, min_low):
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


def best_days(weather: GardenWeather | None) -> list[dict[str, Any]]:
    """Return, per task, the best day of the coming days and why."""
    if weather is None or not weather.days:
        return []
    days = weather.days[:LOOKAHEAD_DAYS]
    result: list[dict[str, Any]] = []

    sow = _pick(days, min_low=3, mild=(12, 24))
    result.append({"task": "sow", **(sow or {"date": None, "reason": "none", "condition": None})})

    feed = _pick(days, min_low=0, mild=(8, 25))
    result.append({"task": "fertilize", **(feed or {"date": None, "reason": "none", "condition": None})})

    rain_day = next((d for d in days[:3] if _rain(d) >= RAIN_SKIP_WATER_MM), None)
    if rain_day is not None:
        water = {"date": rain_day.day.isoformat(), "reason": "rain_coming", "condition": rain_day.condition}
    else:
        hottest = max(days[:3], key=lambda d: d.high if d.high is not None else -99)
        water = {"date": days[0].day.isoformat(), "reason": "dry", "condition": days[0].condition}
        if hottest.high is not None and hottest.high >= 25:
            water["reason"] = "hot"
    result.append({"task": "water", **water})
    return result
