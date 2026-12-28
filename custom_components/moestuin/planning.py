"""Succession and catch-crop suggestions per bed."""

from __future__ import annotations

from .const import ACTION_PLANT_OUT, ACTION_SOW_OUTDOORS, ACTIONS, ROTATION_FAMILIES, ROTATION_YEARS
from .crops import Crop, CropDatabase
from .garden import Bed, Garden
from .locations import place_months
from .soils import bed_soil, fits_poorly

CATCH_CROP_MAX_DAYS = 60
MAX_SUGGESTIONS = 8


def _goes_in_now(crop: Crop, month: int, location: str, zone: str) -> bool:
    """Whether a crop can be sown or planted in this place this month or next."""
    months = {month, month % 12 + 1}
    own = place_months({a: crop.months(a) for a in ACTIONS}, crop.min_temp_c, location, zone)
    return bool(months & {*own[ACTION_SOW_OUTDOORS], *own[ACTION_PLANT_OUT]})


def bed_suggestions(
    garden: Garden, crops: CropDatabase, bed: Bed, year: int, month: int
) -> dict[str, list[str]]:
    """Return crop ids that can follow in this bed, and quick crops to grow in between."""
    in_bed = [plant for plant in garden.plants if plant.bed_id == bed.id]
    growing = [plant for plant in in_bed if not plant.harvested]
    recent_families = {
        plant.family
        for plant in in_bed
        if plant.family in ROTATION_FAMILIES
        and plant.season_year is not None
        and year - ROTATION_YEARS <= plant.season_year <= year
    }
    growing_ids = {plant.crop_id for plant in growing if plant.crop_id}
    enemies = {foe for crop_id in growing_ids for foe in crops.enemies(crop_id)}
    friends = {friend for crop_id in growing_ids for friend in crops.friends(crop_id)}

    def rank(crop: Crop) -> tuple[int, int, str]:
        return (0 if crop.id in friends else 1, crop.days_to_harvest or 999, crop.id)

    soil = bed_soil(bed, garden.soil)
    fitting = [
        crop
        for crop in crops.crops
        if _goes_in_now(crop, month, bed.location, crops.zone) and crop.id not in enemies and crop.id not in growing_ids
        and not fits_poorly(crop, soil)
    ]
    after = sorted((c for c in fitting if c.family not in recent_families), key=rank)
    between = (
        sorted(
            (c for c in fitting if (c.days_to_harvest or 999) <= CATCH_CROP_MAX_DAYS and c.kind != "green_manure"),
            key=rank,
        )
        if growing
        else []
    )
    return {
        "next_crops": [crop.id for crop in after[:MAX_SUGGESTIONS]],
        "between_crops": [crop.id for crop in between[:6]],
    }
