"""Tests for sharing new plants with the Moestuin plant inbox (opt-in)."""

from unittest.mock import patch

from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse

from custom_components.moestuin.const import CONF_SHARE_PLANTS, DOMAIN
from custom_components.moestuin.share import share_payload

URL = "https://inbox.example/plant"
AI = {
    "name": "Arracacha", "sun": "full_sun", "water": "medium", "feeding": "light", "soil": "loose",
    "min_temp_c": 0, "spacing_cm": 40, "plant_out": ["5"], "harvest": ["11"], "wikipedia_title": "Arracacha",
}


def _ai(hass: HomeAssistant) -> None:
    async def generate(call: ServiceCall):
        return {"conversation_id": "1", "data": dict(AI)}

    hass.services.async_register("ai_task", "generate_data", generate, supports_response=SupportsResponse.ONLY)


def test_payload_has_only_plant_data() -> None:
    """Only the plant name, language, growing details and version are sent."""
    payload = share_payload(" Arracacha ", "nl", {**AI, "notes": "achter de schuur", "latitude": 51.0}, "0.14.0")
    assert set(payload) == {"name", "language", "details", "version"}
    assert payload["name"] == "Arracacha"
    assert "notes" not in payload["details"] and "latitude" not in payload["details"]
    assert payload["details"]["harvest"] == ["11"]


async def test_shared_when_turned_on(hass: HomeAssistant, entry, no_wikipedia) -> None:
    """With the option on, a plant filled in by AI is sent to the inbox."""
    no_wikipedia.post(URL, json={"ok": True})
    hass.config_entries.async_update_entry(entry, options={**entry.options, CONF_SHARE_PLANTS: True})
    _ai(hass)
    with patch("custom_components.moestuin.share.SHARE_URL", URL):
        await hass.services.async_call(DOMAIN, "add_plant", {"crop": "Arracacha", "notes": "geheim"}, blocking=True)
        await hass.async_block_till_done()
    posts = [call for call in no_wikipedia.mock_calls if str(call[1]) == URL]
    assert len(posts) == 1
    sent = posts[0][2]
    assert sent["name"] == "Arracacha" and sent["details"]["water"] == "medium"
    assert "geheim" not in str(sent)


async def test_not_shared_by_default(hass: HomeAssistant, entry, no_wikipedia) -> None:
    """Without the option nothing is sent."""
    no_wikipedia.post(URL, json={"ok": True})
    _ai(hass)
    with patch("custom_components.moestuin.share.SHARE_URL", URL):
        await hass.services.async_call(DOMAIN, "add_plant", {"crop": "Arracacha"}, blocking=True)
        await hass.async_block_till_done()
    assert not [call for call in no_wikipedia.mock_calls if str(call[1]) == URL]
