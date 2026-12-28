"""Suggest crops that go well with the garden the user already has."""

from __future__ import annotations

from datetime import date
from typing import Any

from .const import ACTION_PLANT_OUT, ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ROTATION_FAMILIES
from .crops import Crop, CropDatabase
from .garden import Garden
from .soils import GOOD, fits_poorly
from .year_plan import YearPlan, Yields

MAX_SUGGESTIONS = 8
MAX_PER_FAMILY = 2
LOOKAHEAD_MONTHS = 3
START_ACTIONS = (ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT)


def _next_start(crop: Crop, month: int) -> tuple[int, str]:
    """Return in how many months a crop can be started, and with which action."""
    return min(
        ((start - month) % 12, action) for action in START_ACTIONS for start in crop.months(action)
    )


def suggest_crops(
    garden: Garden, crops: CropDatabase, yields: Yields, plan: YearPlan | None, today: date, language: str
) -> list[dict[str, Any]]:
    """Return crops that fit this garden, the best first, each with the reasons why.

    Looks at good and bad neighbours of the plants in the garden and the plan, at which
    families may return to a bed, at the reviews of earlier years and at the season.
    """
    own = {plant.crop_id for plant in garden.growing if plant.crop_id}
    if plan:
        own |= {wish["crop_id"] for wish in plan.wishes}
    if not own:
        return []
    names = {crop_id: crop.name(language) for crop_id in own if (crop := crops.get(crop_id))}
    families = {crop.family for crop_id in own if (crop := crops.get(crop_id))}
    verdicts = {item["crop_id"]: item.get("verdict") for item in garden.reviews() if item["crop_id"]}
    grown_before = {plant.crop_id for plant in garden.plants}
    enemies = {foe for crop_id in own for foe in crops.enemies(crop_id)}

    rated: list[tuple[float, str, Crop, list[dict[str, Any]]]] = []
    for crop in crops.crops:
        if crop.id in own or crop.id in enemies or verdicts.get(crop.id) == "avoid":
            continue
        if yields.get(crop) is None or own & set(crops.enemies(crop.id)):
            continue
        if fits_poorly(crop, garden.soil):
            continue
        reasons: list[dict[str, Any]] = []
        score = 0.0
        friends = sorted(names[i] for i in crops.friends(crop.id) if i in names)
        if friends:
            score += 3 + min(len(friends), 4)
            reasons.append({"key": "friends", "names": friends[:3]})
        if verdicts.get(crop.id) == "repeat":
            score += 6
            reasons.append({"key": "repeat"})
        if crop.family in ROTATION_FAMILIES and crop.family not in families:
            score += 3
            reasons.append({"key": "rotation"})
        wait, action = _next_start(crop, today.month)
        if wait <= LOOKAHEAD_MONTHS:
            score += 2 - 0.5 * wait
            reasons.append({"key": "soon", "action": action, "month": (today.month + wait - 1) % 12 + 1})
        if garden.soil in crop.soils and crop.soils[garden.soil].fit == GOOD:
            score += 1
            reasons.append({"key": "soil", "soil": garden.soil})
        if crop.id not in grown_before and yields.is_common(crop.id):
            score += 2
        if not friends and verdicts.get(crop.id) != "repeat":
            continue  # nothing in this garden points to it
        rated.append((-score, crop.name(language), crop, reasons))

    result: list[dict[str, Any]] = []
    per_family: dict[str, int] = {}
    for _score, name, crop, reasons in sorted(rated, key=lambda item: item[:2]):
        if per_family.get(crop.family, 0) >= MAX_PER_FAMILY:
            continue
        per_family[crop.family] = per_family.get(crop.family, 0) + 1
        result.append({"crop_id": crop.id, "name": name, "reasons": reasons})
        if len(result) == MAX_SUGGESTIONS:
            break
    return result

