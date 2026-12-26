"""Pests and diseases: what is active this month, and recognising a problem from a photo with AI."""

from __future__ import annotations

from pathlib import Path
from typing import Any

from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

from .climate import DESCRIPTIONS, TEMPERATE, pest_months
from .i18n import LANGUAGE_NAMES, Translations, load_data, pick

DATA_FILE = Path(__file__).parent / "data" / "pests.json"


class Pests:
    """The built-in list of common pests and diseases."""

    def __init__(self, items: list[dict[str, Any]]) -> None:
        """Initialize the list."""
        self._items = {item["id"]: item for item in items}

    @classmethod
    def load(cls, path: Path = DATA_FILE, language: str | None = None, zone: str = TEMPERATE) -> Pests:
        """Load the list. Blocking: run it in the executor."""
        items = load_data(path, Translations.load(language) if language else None)["pests"]
        return cls([{**item, "months": pest_months(item["months"], zone)} for item in items])

    @property
    def ids(self) -> list[str]:
        """Return all ids."""
        return list(self._items)

    def get(self, pest_id: str) -> dict[str, Any] | None:
        """Return one pest."""
        return self._items.get(pest_id)

    def localized(self, item: dict[str, Any], language: str) -> dict[str, Any]:
        """Return a pest with texts in one language."""
        return {
            "id": item["id"],
            "kind": item["kind"],
            "emoji": item["emoji"],
            "months": item["months"],
            "name": pick(item["name"], language),
            "symptoms": pick(item["symptoms"], language),
            "remedies": pick(item["remedies"], language),
        }

    def active(self, month: int, crop_ids: dict[str, str], language: str) -> list[dict[str, Any]]:
        """Return the pests active this month that affect the given crops ({crop id: plant name})."""
        result = []
        for item in self._items.values():
            if month not in item["months"]:
                continue
            if "*" in item["crops"]:
                hit = sorted(set(crop_ids.values()))
            else:
                hit = sorted({name for crop_id, name in crop_ids.items() if crop_id in item["crops"]})
            if hit:
                result.append({**self.localized(item, language), "plants": hit})
        return result


def identify_structure(pest_ids: list[str]) -> dict[str, Any]:
    """The answer format asked from the AI."""
    return {
        "problem": {"description": "Short name of the pest, disease or deficiency you see", "required": True,
                    "selector": {"text": {}}},
        "match": {"description": "The matching id from the list, 'healthy' if the plant looks fine, or 'other'",
                  "required": True, "selector": {"select": {"options": [*pest_ids, "healthy", "other"]}}},
        "confidence": {"description": "How sure you are", "required": True,
                       "selector": {"select": {"options": ["low", "medium", "high"]}}},
        "explanation": {"description": "What you see in the photo and why, in 1-3 sentences", "required": True,
                        "selector": {"text": {}}},
        "remedies": {"description": "Natural, organic remedies, short sentences", "required": True,
                     "selector": {"text": {"multiple": True}}},
    }


async def async_identify(
    hass: HomeAssistant,
    pests: Pests,
    photo: str,
    plant_name: str | None,
    language: str,
    entity_id: str | None,
    zone: str = TEMPERATE,
) -> dict[str, Any]:
    """Ask the configured AI what is wrong with a plant on a photo."""
    if not hass.services.has_service("ai_task", "generate_data"):
        raise HomeAssistantError("No AI Task integration is set up in Home Assistant")
    known = ", ".join(f"{pid} ({pests.get(pid)['name']['en']})" for pid in pests.ids)  # type: ignore[index]
    instructions = (
        f"You are an experienced organic vegetable gardener in {DESCRIPTIONS[zone]}. "
        f"Look at the photo of {'a ' + plant_name + ' plant' if plant_name else 'a garden plant'} "
        "and tell what pest, disease or problem you see, if any. "
        f"Known problems: {known}. "
        "Only suggest natural, organic remedies (no chemical pesticides). "
        f"Answer in {LANGUAGE_NAMES.get(language, 'Dutch')}."
    )
    service_data: dict[str, Any] = {
        "task_name": "moestuin plant health",
        "instructions": instructions,
        "structure": identify_structure(pests.ids),
        "attachments": [{"media_content_id": photo, "media_content_type": "image/jpeg"}],
    }
    if entity_id:
        service_data["entity_id"] = entity_id
    response = await hass.services.async_call(
        "ai_task", "generate_data", service_data, blocking=True, return_response=True
    )
    data = (response or {}).get("data")
    if not isinstance(data, dict) or not data.get("problem"):
        raise HomeAssistantError("The AI did not recognise anything")
    match = data.get("match")
    remedies = data.get("remedies") or []
    if isinstance(remedies, str):
        remedies = [remedies]
    result: dict[str, Any] = {
        "problem": str(data["problem"]),
        "match": match if match in [*pests.ids, "healthy", "other"] else "other",
        "confidence": data.get("confidence") if data.get("confidence") in ("low", "medium", "high") else "low",
        "explanation": str(data.get("explanation") or ""),
        "remedies": [str(r) for r in remedies if r],
        "photo": photo,
    }
    if item := pests.get(result["match"]):
        known_item = pests.localized(item, language)
        result["known"] = known_item
        for remedy in known_item["remedies"]:
            if remedy not in result["remedies"]:
                result["remedies"].append(remedy)
    return result
