"""Offer the garden diary to AI voice assistants (Home Assistant versions with LLM platforms).

Older versions offer every registered intent by themselves and never load this file.
"""

from __future__ import annotations

from homeassistant.components.llm import LLMTools
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import intent
from homeassistant.helpers.llm import LLM_API_ASSIST, IntentTool, LLMContext

from .const import DOMAIN
from .voice import LogIntentHandler


@callback
def async_get_tools(hass: HomeAssistant, llm_context: LLMContext, api_id: str) -> LLMTools | None:
    """Return the tool that records garden work."""
    if api_id != LLM_API_ASSIST:
        return None
    tools = [
        IntentTool(f"{DOMAIN}__{handler.intent_type}", handler, title="Log garden work", integration=DOMAIN)
        for handler in intent.async_get(hass)
        if isinstance(handler, LogIntentHandler)
    ]
    return LLMTools(tools=tools) if tools else None
