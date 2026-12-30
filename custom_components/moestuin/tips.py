"""Garden tips per month."""

from __future__ import annotations

from collections.abc import Collection
from datetime import date
from pathlib import Path
from typing import Any

from .const import TEMPERATE
from .i18n import Translations, load_data, pick
from .south import base_zone, family, is_southern, turn_month, turn_text

TIPS_FILE = Path(__file__).parent / "data" / "tips.json"


def _fits(tip: dict[str, Any], growing: Collection[str] | None) -> bool:
    """Return whether a tip is about something in the garden, or about no crop in particular."""
    return growing is None or "crops" not in tip or any(crop_id in growing for crop_id in tip["crops"])


def _for_zone(tip: dict[str, Any], base: str) -> bool:
    """Return whether a tip is for a climate, or for the climate it shares its tips with."""
    if base in tip.get("not_zones", ()):
        return False
    return "zones" not in tip or base in tip["zones"] or family(base) in tip["zones"]


class Tips:
    """Monthly and general tips, in Dutch, English and the language of the user."""

    def __init__(self, monthly: dict[int, list[dict[str, str]]], general: list[dict[str, str]]) -> None:
        """Initialize the tips."""
        self._monthly = monthly
        self._general = general

    @classmethod
    def load(cls, path: Path = TIPS_FILE, language: str | None = None) -> Tips:
        """Load the tips from disk. Blocking: run it in the executor."""
        raw = load_data(path, Translations.load(language) if language else None)
        return cls({int(m): tips for m, tips in raw["monthly"].items()}, raw["general"])

    def for_month(
        self, month: int, language: str, zone: str = TEMPERATE, growing: Collection[str] | None = None
    ) -> list[str]:
        """Return this month's tips for a climate zone, followed by the general tips.

        With the crops that are growing in the garden, tips about other crops are left out,
        such as harvesting onions that are not there. None: every tip.
        """
        tips = self._monthly.get(turn_month(month, zone), []) + self._general
        texts = [pick(tip, language) for tip in tips if _for_zone(tip, base_zone(zone)) and _fits(tip, growing)]
        return [turn_text(text, language) for text in texts] if is_southern(zone) else texts

    def of_the_day(self, day: date, language: str, zone: str = TEMPERATE, growing: Collection[str] | None = None) -> str:
        """Return one tip that changes every day."""
        tips = self.for_month(day.month, language, zone, growing)
        return tips[day.toordinal() % len(tips)]
