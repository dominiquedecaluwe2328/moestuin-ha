"""Garden tips per month."""

from __future__ import annotations

from datetime import date
import json
from pathlib import Path

from .climate import TEMPERATE, ZONES

TIPS_FILE = Path(__file__).parent / "data" / "tips.json"


class Tips:
    """Monthly and general tips, in Dutch and English."""

    def __init__(self, monthly: dict[int, list[dict[str, str]]], general: list[dict[str, str]]) -> None:
        """Initialize the tips."""
        self._monthly = monthly
        self._general = general

    @classmethod
    def load(cls, path: Path = TIPS_FILE) -> Tips:
        """Load the tips from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        return cls({int(m): tips for m, tips in raw["monthly"].items()}, raw["general"])

    def for_month(self, month: int, language: str, zone: str = TEMPERATE) -> list[str]:
        """Return this month's tips for a climate zone, followed by the general tips."""
        tips = self._monthly.get(month, []) + self._general
        return [tip.get(language) or tip["nl"] for tip in tips if zone in tip.get("zones", ZONES)]

    def of_the_day(self, day: date, language: str, zone: str = TEMPERATE) -> str:
        """Return one tip that changes every day."""
        tips = self.for_month(day.month, language, zone)
        return tips[day.toordinal() % len(tips)]
