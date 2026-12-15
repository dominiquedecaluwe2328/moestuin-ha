"""Tests for pests and diseases."""

from freezegun.api import FrozenDateTimeFactory
import pytest

from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import ServiceValidationError

from custom_components.moestuin.const import DOMAIN

PHOTO = "media-source://media_source/local/moestuin/blad.jpg"


async def test_active_pests(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """Pests active this month that hit your plants are listed with remedies."""
    freezer.move_to("2027-07-10 12:00:00+02:00")
    await hass.services.async_call(DOMAIN, "add_plant", {"crop": "Tomaat"}, blocking=True)
    await hass.async_block_till_done()
    state = hass.states.get("sensor.moestuin_pests_and_diseases_this_month")
    ids = {p["id"] for p in state.attributes["active"]}
    assert {"blight", "aphids", "whitefly"} <= ids
    assert "clubroot" not in ids
    blight = next(p for p in state.attributes["active"] if p["id"] == "blight")
    assert blight["plants"] == ["Tomaat"] and blight["remedies"]


async def test_identify_problem(hass: HomeAssistant, entry, freezer: FrozenDateTimeFactory) -> None:
    """The AI answer is cleaned up, merged with known remedies and can be logged."""
    freezer.move_to("2027-07-10 12:00:00+02:00")
    with pytest.raises(ServiceValidationError):
        await hass.services.async_call(
            DOMAIN, "identify_problem", {"photo": PHOTO}, blocking=True, return_response=True
        )
    calls: list[ServiceCall] = []

    async def generate(call: ServiceCall):
        calls.append(call)
        return {"conversation_id": "1", "data": {
            "problem": "Echte meeldauw", "match": "powdery_mildew", "confidence": "high",
            "explanation": "Witte poederlaag op de bladeren.", "remedies": ["Haal de ergste bladeren weg."]}}

    hass.services.async_register("ai_task", "generate_data", generate, supports_response=SupportsResponse.ONLY)
    await hass.services.async_call(DOMAIN, "add_plant", {"crop": "Courgette"}, blocking=True)
    result = await hass.services.async_call(
        DOMAIN, "identify_problem", {"photo": PHOTO, "plant": "Courgette", "log": True},
        blocking=True, return_response=True,
    )
    assert calls[0].data["attachments"][0]["media_content_id"] == PHOTO
    assert result["match"] == "powdery_mildew" and result["known"]["name"] == "Echte meeldauw"
    assert len(result["remedies"]) == 3  # one from AI + two more from the built-in list, no duplicates
    await hass.async_block_till_done()
    plant = hass.states.get("sensor.moestuin_my_garden").attributes["plants"][0]
    assert plant["log"][-1]["action"] == "problem" and plant["own_photo"] == PHOTO
