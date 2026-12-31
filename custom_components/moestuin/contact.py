"""The contact form: a message to the makers of Harvestino, through our own server.

What is sent: the message, the email address if the user typed one, the language and the version.
Nothing about the garden or the home. As long as the server does not answer there is no form,
and the questions point to GitHub instead.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import logging
from typing import Any, Final

import aiohttp
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.loader import async_get_integration
from homeassistant.util import dt as dt_util

from . import const
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

TOPICS: Final = ["question", "idea", "problem", "other"]
MAX_LENGTH: Final = 3000
TIMEOUT: Final = aiohttp.ClientTimeout(total=15)
# How long to remember whether there is a form.
CHECK_AGAIN: Final = {True: timedelta(hours=6), False: timedelta(minutes=10)}
CHECKED: Final = f"{DOMAIN}_contact_checked"
# What the server can say is wrong; the card has a text for each.
KNOWN_ERRORS: Final = {"bad_email", "too_many"}


@callback
def async_register_contact(hass: HomeAssistant) -> None:
    """Register the commands of the contact form."""
    websocket_api.async_register_command(hass, ws_available)
    websocket_api.async_register_command(hass, ws_send)


async def async_available(hass: HomeAssistant) -> bool:
    """Return whether the server accepts messages."""
    now = dt_util.utcnow()
    checked: tuple[bool, datetime] | None = hass.data.get(CHECKED)
    if checked and now - checked[1] < CHECK_AGAIN[checked[0]]:
        return checked[0]
    available = False
    try:
        async with async_get_clientsession(hass).get(const.CONTACT_URL, timeout=TIMEOUT) as response:
            answer = await response.json(content_type=None) if response.status == 200 else None
            available = isinstance(answer, dict) and answer.get("open") is True
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        _LOGGER.debug("The contact form is not available: %s", err)
    hass.data[CHECKED] = (available, now)
    return available


async def async_send(hass: HomeAssistant, topic: str, message: str, email: str, language: str) -> str | None:
    """Send a message. Returns what is wrong, or None when it arrived."""
    version = (await async_get_integration(hass, DOMAIN)).version
    body = {
        "topic": topic,
        "message": message,
        "email": email,
        "language": language,
        "source": "home_assistant",
        "version": str(version or ""),
    }
    try:
        async with async_get_clientsession(hass).post(const.CONTACT_URL, json=body, timeout=TIMEOUT) as response:
            if response.status == 204:
                return None
            answer = await response.json(content_type=None)
    except (aiohttp.ClientError, TimeoutError, ValueError) as err:
        _LOGGER.debug("Could not send the message: %s", err)
        return "cannot_connect"
    error = answer.get("error") if isinstance(answer, dict) else None
    return error if error in KNOWN_ERRORS else "cannot_connect"


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/contact"})
@websocket_api.async_response
async def ws_available(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Tell the card whether to show the form."""
    connection.send_result(msg["id"], {"available": await async_available(hass)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/contact/send",
        vol.Required("topic"): vol.In(TOPICS),
        vol.Required("message"): vol.All(str, vol.Strip, vol.Length(min=1, max=MAX_LENGTH)),
        vol.Optional("email", default=""): vol.All(str, vol.Strip, vol.Length(max=254)),
        vol.Required("language"): vol.In(const.LANGUAGES),
    }
)
@websocket_api.async_response
async def ws_send(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send what the user typed."""
    error = await async_send(hass, msg["topic"], msg["message"], msg["email"], msg["language"])
    connection.send_result(msg["id"], {"error": error})
