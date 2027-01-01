"""Seed stock: which seeds you have, and until when they germinate well."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import date
from typing import Any

from .const import ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS
from .crops import CropDatabase

# Typical years seeds keep germinating well, by family (stored cool and dry).
SEED_LIFE_YEARS: dict[str, int] = {
    "apiaceae": 2,
    "amaryllidaceae": 2,
    "asteraceae": 4,
    "brassicaceae": 5,
    "cucurbitaceae": 6,
    "fabaceae": 3,
    "solanaceae": 4,
    "amaranthaceae": 4,
    "lamiaceae": 3,
}
SEED_LIFE_BY_CROP: dict[str, int] = {"parsnip": 1, "salsify": 1, "spinach": 3, "chives": 2}
DEFAULT_SEED_LIFE = 3

# How well seeds germinate (%) decides how thickly to sow them; the same steps as in advice.ts.
GOOD_GERMINATION = 75
FAIR_GERMINATION = 50
POOR_GERMINATION = 25
TEST_COUNTS_DAYS = 365  # a germination test says something about seeds past their date for this long


def sow_advice(germination: int | None) -> str | None:
    """Return how to sow seeds that germinate this well: normal, thicker, double or replace."""
    if germination is None:
        return None
    if germination >= GOOD_GERMINATION:
        return "normal"
    if germination >= FAIR_GERMINATION:
        return "thicker"
    return "double" if germination >= POOR_GERMINATION else "replace"


def seed_life(crop_id: str | None, family: str | None) -> int:
    """Return how many years seeds of a crop keep germinating well."""
    return SEED_LIFE_BY_CROP.get(crop_id or "") or SEED_LIFE_YEARS.get(family or "", DEFAULT_SEED_LIFE)


@dataclass(slots=True)
class Seed:
    """A packet (or jar) of seeds."""

    id: str
    name: str
    crop_id: str | None = None
    variety: str | None = None
    year: int | None = None  # year bought or harvested
    use_by: int | None = None  # last year they germinate well; None = computed
    amount: str | None = None
    notes: str | None = None
    germination: int | None = None  # % that comes up, from the packet or from a test
    tested_on: str | None = None  # day of your own germination test; None: it is on the packet
    storage: str | None = None  # where the packet is kept

    def __post_init__(self) -> None:
        """Versions before 1.0 kept an amount that was left empty as the word None."""
        if self.amount == "None":
            self.amount = None

    def last_good_year(self, crops: CropDatabase) -> int | None:
        """Return the last year these seeds germinate well."""
        if self.use_by:
            return self.use_by
        if self.year is None:
            return None
        crop = crops.get(self.crop_id) if self.crop_id else None
        return self.year + seed_life(self.crop_id, crop.family if crop else None)

    def as_attributes(self, crops: CropDatabase, today: date) -> dict[str, Any]:
        """Return the seed with its status for the dashboard."""
        last = self.last_good_year(crops)
        status = "ok" if last is None or last > today.year else "use_this_year" if last == today.year else "old"
        if status == "old" and self._passed_test(today):
            status = "use_this_year"  # past their date, but they still come up
        crop = crops.get(self.crop_id) if self.crop_id else None
        sow_now = bool(
            crop and (today.month in crop.months(ACTION_SOW_INDOORS) or today.month in crop.months(ACTION_SOW_OUTDOORS))
        )
        return {**asdict(self), "last_good_year": last, "status": status, "sow_now": sow_now, "sow_advice": sow_advice(self.germination)}

    def _passed_test(self, today: date) -> bool:
        if not self.tested_on or (self.germination or 0) < FAIR_GERMINATION:
            return False
        return (today - date.fromisoformat(self.tested_on)).days <= TEST_COUNTS_DAYS
