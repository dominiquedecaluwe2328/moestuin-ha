"""Temperature and rain of the past years at the garden, from Open-Meteo.

Nothing is fetched until someone opens the weather history. After that the days are
kept on disk, so a refresh only asks for the last few days.
"""

from __future__ import annotations

import asyncio
from collections.abc import Iterable
from datetime import date, datetime, timedelta
import logging
from statistics import mean, median
from typing import Any, Final

import aiohttp
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .climate import garden_location, is_near_home
from .const import DOMAIN
from .plans import ERR_PLUS_NEEDED, WEATHER_HISTORY, PlusNeeded

_LOGGER = logging.getLogger(__name__)

ARCHIVE_URL: Final = "https://archive-api.open-meteo.com/v1/archive"
FORECAST_URL: Final = "https://api.open-meteo.com/v1/forecast"
STORAGE_KEY: Final = f"{DOMAIN}.weather_history"
STORAGE_VERSION: Final = 1

YEARS_BACK: Final = 10  # full years before this one
RECENT_DAYS: Final = 30
# The archive runs some days behind; the forecast service fills the gap until the archive has them.
REVISED_DAYS: Final = 14
RETRY_AFTER: Final = timedelta(hours=1)
DRY_DAY_MM: Final = 1.0
MIN_YEARS_FOR_NORMAL: Final = 3
MIN_COVERAGE: Final = 0.9

# highest temperature, lowest temperature, rain
type Day = tuple[float | None, float | None, float | None]


class WeatherHistory:
    """The weather of past days at one location."""

    def __init__(self, hass: HomeAssistant, latitude: float, longitude: float) -> None:
        """Set up for a location."""
        self._hass = hass
        # About a kilometre: precise enough for weather, and it does not give the address away.
        self.latitude = round(latitude, 2)
        self.longitude = round(longitude, 2)
        self.days: dict[date, Day] = {}
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._loaded = False
        self._tried: datetime | None = None
        self._lock = asyncio.Lock()
        self._summary: tuple[date, dict[str, Any]] | None = None

    async def async_get(self) -> dict[str, Any]:
        """Return the history, brought up to date first when needed."""
        async with self._lock:
            if not self._loaded:
                await self._async_load()
            today = dt_util.now().date()
            failed = False
            if self._needs_refresh(today):
                try:
                    await self._async_refresh(today)
                except (aiohttp.ClientError, TimeoutError, KeyError, TypeError, ValueError) as err:
                    _LOGGER.warning("Could not fetch the weather history: %s", err)
                    if not self.days:
                        raise HomeAssistantError("The weather history could not be fetched") from err
                    failed = True
            if not self.days:
                raise HomeAssistantError("There is no weather history for this location")
            if self._summary is None or self._summary[0] != today:
                days = dict(self.days)
                south = self.latitude < 0
                self._summary = (today, await self._hass.async_add_executor_job(summarize, days, today, south))
            return {**self._summary[1], "stale": failed}

    def _needs_refresh(self, today: date) -> bool:
        if today - timedelta(days=1) in self.days:
            return False
        return not self.days or self._tried is None or dt_util.utcnow() - self._tried >= RETRY_AFTER

    async def _async_load(self) -> None:
        data = await self._store.async_load()
        self._loaded = True
        # Another place has other weather: start again after the garden moved.
        if data and data["latitude"] == self.latitude and data["longitude"] == self.longitude:
            self.days = {date.fromisoformat(day): tuple(values) for day, values in data["days"].items()}

    async def _async_refresh(self, today: date) -> None:
        self._tried = dt_util.utcnow()
        first = date(today.year - YEARS_BACK, 1, 1)
        yesterday = today - timedelta(days=1)
        start = max(first, max(self.days) - timedelta(days=REVISED_DAYS)) if self.days else first
        archive = await self._async_fetch(
            ARCHIVE_URL, {"start_date": start.isoformat(), "end_date": yesterday.isoformat()}
        )
        recent: dict[date, Day] = {}
        try:
            recent = await self._async_fetch(FORECAST_URL, {"past_days": REVISED_DAYS, "forecast_days": 1})
        except (aiohttp.ClientError, TimeoutError, KeyError, TypeError, ValueError) as err:
            _LOGGER.debug("The last days are not known yet: %s", err)
        days = {**self.days, **recent, **archive}
        self.days = {day: days[day] for day in sorted(days) if first <= day < today}
        self._summary = None
        await self._store.async_save(
            {
                "latitude": self.latitude,
                "longitude": self.longitude,
                "days": {day.isoformat(): values for day, values in self.days.items()},
            }
        )

    async def _async_fetch(self, url: str, period: dict[str, Any]) -> dict[date, Day]:
        """Return the complete days of a period."""
        params = {
            "latitude": self.latitude,
            "longitude": self.longitude,
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
            "timezone": "auto",
            **period,
        }
        async with async_get_clientsession(self._hass).get(
            url, params=params, timeout=aiohttp.ClientTimeout(total=60)
        ) as resp:
            resp.raise_for_status()
            daily = (await resp.json())["daily"]
        rows = zip(
            daily["time"], daily["temperature_2m_max"], daily["temperature_2m_min"], daily["precipitation_sum"],
            strict=True,
        )
        # Days the service does not know yet come back empty.
        return {date.fromisoformat(day): (high, low, rain) for day, high, low, rain in rows if None not in (high, low, rain)}


# ---------- working it out ----------


def _in_year(day: date, year: int) -> date:
    """Return the same day in another year."""
    try:
        return day.replace(year=year)
    except ValueError:  # 29 February
        return date(year, 2, 28)


def _between(days: dict[date, Day], start: date, end: date) -> list[tuple[date, Day]]:
    """Return the known days of a period, or nothing when too many are missing."""
    length = (end - start).days + 1
    found = [(day, days[day]) for n in range(length) if (day := start + timedelta(days=n)) in days]
    return found if len(found) >= length * MIN_COVERAGE else []


def _figures(rows: list[tuple[date, Day]]) -> dict[str, Any]:
    return {
        "high": round(mean(values[0] for _, values in rows), 1),
        "low": round(mean(values[1] for _, values in rows), 1),
        "rain": round(sum(values[2] for _, values in rows), 1),
        "frost_nights": sum(values[1] < 0 for _, values in rows),
        "dry_days": sum(values[2] < DRY_DAY_MM for _, values in rows),
    }


def period(days: dict[date, Day], start: date, end: date, years: Iterable[int]) -> dict[str, Any] | None:
    """Sum up a period, next to the average of the same days in the other years."""
    if not (rows := _between(days, start, end)):
        return None
    warmest = max(rows, key=lambda row: row[1][0])
    coldest = min(rows, key=lambda row: row[1][1])
    wettest = max(rows, key=lambda row: row[1][2])
    others = [
        _figures(same)
        for year in years
        if year != start.year
        and (same := _between(days, _in_year(start, year), _in_year(end, year + end.year - start.year)))
    ]
    normal = None
    if len(others) >= MIN_YEARS_FOR_NORMAL:
        normal = {key: round(mean(other[key] for other in others), 1) for key in others[0]}
        normal["years"] = len(others)
    return {
        "start": start.isoformat(),
        "end": end.isoformat(),
        **_figures(rows),
        "warmest": {"date": warmest[0].isoformat(), "value": warmest[1][0]},
        "coldest": {"date": coldest[0].isoformat(), "value": coldest[1][1]},
        "wettest": {"date": wettest[0].isoformat(), "value": wettest[1][2]},
        "normal": normal,
    }


def _frosts(days: dict[date, Day], year: int, south: bool = False) -> tuple[date | None, date | None]:
    """Return the last frost of spring and the first frost of autumn. In the south autumn comes first."""
    frosts = [day for day, values in days.items() if day.year == year and values[1] < 0]
    first_half = [day for day in frosts if day.month < 7]
    second_half = [day for day in frosts if day.month >= 7]
    spring, autumn = (second_half, first_half) if south else (first_half, second_half)
    return max(spring, default=None), min(autumn, default=None)


def _usual_day(found: list[date | None], year: int) -> str | None:
    """Return the middle of the dates, if nearly every year has one."""
    numbers = [_in_year(day, 2001).timetuple().tm_yday for day in found if day]
    if len(numbers) < MIN_YEARS_FOR_NORMAL or len(numbers) < len(found) * MIN_COVERAGE:
        return None
    return _in_year(date(2001, 1, 1) + timedelta(days=round(median(numbers)) - 1), year).isoformat()


def summarize(days: dict[date, Day], today: date, south: bool = False) -> dict[str, Any]:
    """Return everything the screen shows: every day, and the figures per month and year."""
    last = max(days)
    # A new place can have fewer years; a year counts when it is complete.
    full_years = [
        year for year in range(min(days).year, today.year) if _between(days, date(year, 1, 1), date(year, 12, 31))
    ]
    frosts = {year: _frosts(days, year, south) for year in full_years}
    years = []
    for year in sorted({day.year for day in days}, reverse=True):
        end = min(date(year, 12, 31), last)
        months = []
        for month in range(1, end.month + 1):
            first = date(year, month, 1)
            month_end = min((first + timedelta(days=31)).replace(day=1) - timedelta(days=1), last)
            months.append(period(days, first, month_end, full_years))
        spring, autumn = _frosts(days, year, south)
        years.append(
            {
                "year": year,
                "total": period(days, date(year, 1, 1), end, full_years),
                "months": months,
                # Until summer has begun the last frost may still have to come.
                "last_frost": spring.isoformat() if spring and end >= date(year, 12 if south else 7, 1) else None,
                "first_frost": autumn.isoformat() if autumn else None,
                "usual_last_frost": _usual_day([frosts[y][0] for y in full_years if y != year], year),
                "usual_first_frost": _usual_day([frosts[y][1] for y in full_years if y != year], year),
            }
        )
    start = min(days)
    every = [days.get(start + timedelta(days=n), (None, None, None)) for n in range((last - start).days + 1)]
    return {
        "start": start.isoformat(),
        "end": last.isoformat(),
        "high": [day[0] for day in every],
        "low": [day[1] for day in every],
        "rain": [day[2] for day in every],
        "recent": period(days, last - timedelta(days=RECENT_DAYS - 1), last, range(start.year, last.year + 1)),
        "years": years,
    }


# ---------- websocket ----------


@callback
def async_register_history(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_weather_history)


@websocket_api.websocket_command({vol.Required("type"): "moestuin/weather_history"})
@websocket_api.async_response
async def ws_weather_history(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the temperature and rain of the past years."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            break
    else:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    try:
        entry.runtime_data.account.require(WEATHER_HISTORY, entry.runtime_data.language)
    except PlusNeeded as err:
        connection.send_error(msg["id"], ERR_PLUS_NEEDED, str(err))
        return
    history: WeatherHistory = entry.runtime_data.history
    try:
        result = await history.async_get()
    except HomeAssistantError as err:
        connection.send_error(msg["id"], websocket_api.ERR_HOME_ASSISTANT_ERROR, str(err))
        return
    latitude, longitude = garden_location(hass, entry)
    place = {
        "latitude": history.latitude,
        "longitude": history.longitude,
        "name": hass.config.location_name if is_near_home(hass, latitude, longitude) else None,
    }
    connection.send_result(msg["id"], {**result, "place": place})
