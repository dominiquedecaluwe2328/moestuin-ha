"""The air pressure at the garden, and whether it is rising or falling.

A weather entity only tells the pressure of this moment, so the values of the last hours are kept here.
"""

from __future__ import annotations

from datetime import datetime, timedelta
from typing import Any, Final

from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN

STORAGE_KEY: Final = f"{DOMAIN}.barometer"
STORAGE_VERSION: Final = 1

# Weather services look at the change over three hours.
TREND_SPAN: Final = timedelta(hours=3)
TREND_MARGIN: Final = timedelta(minutes=45)
STEADY_HPA: Final = 1.0
FAST_HPA: Final = 3.5


def trend_of(change: float | None) -> str | None:
    """Return the trend for a change in hPa over three hours. Same limits as on the website."""
    if change is None:
        return None
    if abs(change) < STEADY_HPA:
        return "steady"
    direction = "rising" if change > 0 else "falling"
    return f"{direction}_fast" if abs(change) >= FAST_HPA else direction


class Barometer:
    """The air pressure of the last hours, from one weather entity."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Set up without values."""
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._loaded = False
        self._source: str | None = None
        self._samples: list[tuple[datetime, float]] = []

    async def async_add(self, source: str, pressure: float) -> float | None:
        """Keep a value in hPa and return the change over three hours, once that is known."""
        if not self._loaded:
            self._loaded = True
            if data := await self._store.async_load():
                self._source = data["source"]
                self._samples = [(datetime.fromisoformat(at), value) for at, value in data["samples"]]
        # Two services never agree exactly: their difference is not a trend.
        if source != self._source:
            self._source, self._samples = source, []
        now = dt_util.utcnow()
        oldest = now - TREND_SPAN - TREND_MARGIN
        self._samples = [sample for sample in self._samples if oldest <= sample[0] < now]
        before = min(self._samples, key=lambda sample: abs(now - TREND_SPAN - sample[0]), default=None)
        self._samples.append((now, pressure))
        await self._store.async_save(
            {"source": source, "samples": [[at.isoformat(), value] for at, value in self._samples]}
        )
        if before is None or now - before[0] < TREND_SPAN - TREND_MARGIN:
            return None
        return round(pressure - before[1], 1)
