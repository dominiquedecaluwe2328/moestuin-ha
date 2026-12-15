"""Share plants that are not in the built-in list, so they can be added in a later release.

Only when the user turned this on in the options. What is sent: the plant name, the language
and the growing details the AI filled in. Nothing about the user, their home or their garden.
"""

from __future__ import annotations

import logging
from typing import Any

import aiohttp

from homeassistant.core import HomeAssistant
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .ai import CHOICES
from .const import ACTIONS, SHARE_URL

_LOGGER = logging.getLogger(__name__)

# The only detail fields that are ever sent.
SHARED_FIELDS = (*CHOICES, "min_temp_c", "spacing_cm", *ACTIONS)


def share_payload(name: str, language: str, details: dict[str, Any], version: str) -> dict[str, Any]:
    """Build what is sent: the plant and its growing details, nothing else."""
    return {
        "name": name.strip()[:60],
        "language": language,
        "details": {key: details[key] for key in SHARED_FIELDS if key in details},
        "version": version,
    }


async def async_share_plant(
    hass: HomeAssistant, name: str, language: str, details: dict[str, Any], version: str, url: str | None = None
) -> bool:
    """Send a new plant to the Moestuin plant inbox. Never raises."""
    url = url or SHARE_URL
    if not url:
        return False
    try:
        resp = await async_get_clientsession(hass).post(
            url, json=share_payload(name, language, details, version), timeout=aiohttp.ClientTimeout(total=10)
        )
        resp.raise_for_status()
    except (aiohttp.ClientError, TimeoutError) as err:
        _LOGGER.debug("Could not share plant '%s': %s", name, err)
        return False
    return True
