"""Seed stock: which seeds you have, and until when they germinate well."""

from __future__ import annotations

from dataclasses import asdict, dataclass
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

    def last_good_year(self, crops: CropDatabase) -> int | None:
        """Return the last year these seeds germinate well."""
        if self.use_by:
            return self.use_by
        if self.year is None:
            return None
        crop = crops.get(self.crop_id) if self.crop_id else None
        life = SEED_LIFE_BY_CROP.get(self.crop_id or "") or (
            SEED_LIFE_YEARS.get(crop.family, DEFAULT_SEED_LIFE) if crop else DEFAULT_SEED_LIFE
        )
        return self.year + life

    def as_attributes(self, crops: CropDatabase, year: int, month: int) -> dict[str, Any]:
        """Return the seed with its status for the dashboard."""
        last = self.last_good_year(crops)
        status = "ok" if last is None or last > year else "use_this_year" if last == year else "old"
        crop = crops.get(self.crop_id) if self.crop_id else None
        sow_now = bool(
            crop and (month in crop.months(ACTION_SOW_INDOORS) or month in crop.months(ACTION_SOW_OUTDOORS))
        )
        return {**asdict(self), "last_good_year": last, "status": status, "sow_now": sow_now}
