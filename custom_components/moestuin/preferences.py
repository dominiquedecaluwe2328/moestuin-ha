"""The preferences screen: read and change the settings from the Harvestino app itself.

It writes the same options as the settings of the integration, so both always agree.
"""

from __future__ import annotations

from datetime import time
from functools import partial
import json
import logging
from pathlib import Path
from typing import Any, Final

import aiohttp
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry, OperationNotAllowed
from homeassistant.const import CONF_ELEVATION, CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.aiohttp_client import async_get_clientsession

from .climate import AUTO, CONF_CLIMATE, ZONES, garden_location, garden_zone, is_near_home
from .const import (
    AUTO_UNIT,
    CONF_LANGUAGE,
    CONF_NOTIFY_CHECKUPS,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_MICROGREENS,
    CONF_NOTIFY_MONTHLY,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TIME,
    CONF_NOTIFY_WATER,
    CONF_NOTIFY_WEEKLY,
    CONF_PLACE_NAME,
    CONF_RAIN_UNIT,
    CONF_TEMPERATURE_UNIT,
    CONF_WEATHER_ENTITY,
    DEFAULT_LANGUAGE,
    DEFAULT_NOTIFY_TIME,
    DOMAIN,
    KEEP_PANEL,
    LANGUAGES,
    RAIN_UNITS,
    TEMPERATURE_UNITS,
)
from .frontend import async_remove_app_panel
from .notifications import notify_services
from .soils import ATTR_SOIL, SOILS, UNKNOWN
from .units import garden_units

_LOGGER = logging.getLogger(__name__)

PLACES_URL: Final = "https://geocoding-api.open-meteo.com/v1/search"
MAX_PLACES: Final = 8
NOTIFY_KINDS: Final = (
    CONF_NOTIFY_WEEKLY, CONF_NOTIFY_FROST, CONF_NOTIFY_WATER, CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_MONTHLY, CONF_NOTIFY_CHECKUPS, CONF_NOTIFY_MICROGREENS,
)


def _time(value: Any) -> str:
    """Accept 08:00 and 08:00:00."""
    try:
        return time.fromisoformat(value).isoformat()
    except (TypeError, ValueError) as err:
        raise vol.Invalid("not a time") from err


PLACE_SCHEMA: Final = vol.Any(
    "home",
    {
        vol.Required("name"): vol.All(cv.string, vol.Length(min=1, max=100)),
        vol.Required("latitude"): cv.latitude,
        vol.Required("longitude"): cv.longitude,
        vol.Optional("elevation"): vol.Any(None, vol.Coerce(float)),
    },
)
CHANGES_SCHEMA: Final = {
    vol.Optional("place"): PLACE_SCHEMA,
    vol.Optional(CONF_LANGUAGE): vol.In(LANGUAGES),
    vol.Optional(CONF_CLIMATE): vol.In([AUTO, *ZONES]),
    vol.Optional(ATTR_SOIL): vol.In([*SOILS, UNKNOWN]),
    vol.Optional(CONF_TEMPERATURE_UNIT): vol.In(TEMPERATURE_UNITS),
    vol.Optional(CONF_RAIN_UNIT): vol.In(RAIN_UNITS),
    vol.Optional(CONF_WEATHER_ENTITY): cv.entity_domain("weather"),
    vol.Optional(CONF_NOTIFY_SERVICE): vol.Any(None, vol.Match(r"^notify\.\w+$")),
    vol.Optional(CONF_NOTIFY_TIME): _time,
    **{vol.Optional(kind): bool for kind in NOTIFY_KINDS},
}


@callback
def async_register_preferences(hass: HomeAssistant) -> None:
    """Register the websocket commands."""
    websocket_api.async_register_command(hass, ws_preferences)
    websocket_api.async_register_command(hass, ws_find_places)
    websocket_api.async_register_command(hass, ws_save_preferences)


def _climate_names(language: str) -> dict[str, str]:
    """Return the names of the regions, from the texts of the settings. Blocking."""
    path = Path(__file__).parent / "translations" / f"{language}.json"
    return json.loads(path.read_text(encoding="utf-8"))["selector"][CONF_CLIMATE]["options"]


async def _async_preferences(hass: HomeAssistant, entry: ConfigEntry, admin: bool) -> dict[str, Any]:
    """Return the preferences with everything there is to choose from."""
    current = {**entry.data, **entry.options}
    language = current.get(CONF_LANGUAGE, DEFAULT_LANGUAGE)
    latitude, longitude = garden_location(hass, entry)
    at_home = is_near_home(hass, latitude, longitude)
    notify = notify_services(hass)
    if (chosen := current.get(CONF_NOTIFY_SERVICE)) and chosen not in notify:
        notify.append(chosen)  # a phone that is not there right now must not get lost
    weather = {
        state.entity_id: state.name for state in sorted(hass.states.async_all("weather"), key=lambda s: s.name)
    }
    if (source := current.get(CONF_WEATHER_ENTITY)) and source not in weather:
        weather[source] = source
    names = await hass.async_add_executor_job(partial(_climate_names, language))
    return {
        "can_edit": admin,
        "place": {
            "name": current.get(CONF_PLACE_NAME) or (hass.config.location_name if at_home else None),
            # About a kilometre; everybody who can open Harvestino sees this.
            "latitude": round(latitude, 2),
            "longitude": round(longitude, 2),
            "home": at_home,
        },
        "values": {
            CONF_LANGUAGE: language,
            CONF_CLIMATE: current.get(CONF_CLIMATE, AUTO),
            ATTR_SOIL: (data.garden.soil if (data := getattr(entry, "runtime_data", None)) else None) or UNKNOWN,
            CONF_TEMPERATURE_UNIT: current.get(CONF_TEMPERATURE_UNIT, AUTO_UNIT),
            CONF_RAIN_UNIT: current.get(CONF_RAIN_UNIT, AUTO_UNIT),
            CONF_WEATHER_ENTITY: source,
            CONF_NOTIFY_SERVICE: chosen or None,
            CONF_NOTIFY_TIME: str(current.get(CONF_NOTIFY_TIME, DEFAULT_NOTIFY_TIME))[:5],
            **{kind: bool(current.get(kind, True)) for kind in NOTIFY_KINDS},
        },
        "climate_in_use": names[garden_zone(hass, entry)],
        "units_in_use": garden_units(hass, entry).as_dict(),
        "choices": {
            "climate": [{"id": zone, "name": names[zone]} for zone in (AUTO, *ZONES)],
            "weather": [{"id": key, "name": name} for key, name in weather.items()],
            "notify": notify,
        },
    }


def _entry(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> ConfigEntry | None:
    """Return the garden, or answer that there is none."""
    if entries := hass.config_entries.async_entries(DOMAIN, include_disabled=False):
        return entries[0]
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not set up")
    return None


@websocket_api.websocket_command({vol.Required("type"): "moestuin/preferences"})
@websocket_api.async_response
async def ws_preferences(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Send the preferences."""
    if entry := _entry(hass, connection, msg):
        connection.send_result(msg["id"], await _async_preferences(hass, entry, connection.user.is_admin))


@websocket_api.websocket_command(
    {
        vol.Required("type"): "moestuin/preferences/places",
        vol.Required("query"): vol.All(cv.string, vol.Length(min=2, max=80)),
        vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_find_places(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Look up a town by name, at Open-Meteo."""
    params = {"name": msg["query"].strip(), "count": MAX_PLACES, "language": msg["language"], "format": "json"}
    try:
        async with async_get_clientsession(hass).get(
            PLACES_URL, params=params, timeout=aiohttp.ClientTimeout(total=15)
        ) as resp:
            resp.raise_for_status()
            found = (await resp.json()).get("results", [])
        places = [
            {
                "name": item["name"],
                "region": item.get("admin1"),
                "country": item.get("country"),
                "latitude": item["latitude"],
                "longitude": item["longitude"],
                "elevation": item.get("elevation"),
            }
            for item in found
        ]
    except (aiohttp.ClientError, TimeoutError, KeyError, TypeError, ValueError, AttributeError) as err:
        _LOGGER.warning("Could not look up a place: %s", err)
        connection.send_error(msg["id"], websocket_api.ERR_HOME_ASSISTANT_ERROR, "Could not look up the place")
        return
    connection.send_result(msg["id"], {"places": places})


def _new_options(hass: HomeAssistant, entry: ConfigEntry, changes: dict[str, Any]) -> dict[str, Any]:
    """Return the options with the changes of the user."""
    changes = dict(changes)
    options = dict(entry.options)
    if place := changes.pop("place", None):
        if place == "home":
            place = {"name": None, "latitude": hass.config.latitude, "longitude": hass.config.longitude}
        options.update(
            {
                CONF_LATITUDE: place["latitude"],
                CONF_LONGITUDE: place["longitude"],
                CONF_ELEVATION: place.get("elevation"),
                CONF_PLACE_NAME: place["name"],
            }
        )
    return {**options, **changes}


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/preferences/save", vol.Required("changes"): CHANGES_SCHEMA}
)
@websocket_api.require_admin
@websocket_api.async_response
async def ws_save_preferences(
    hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]
) -> None:
    """Save what changed and start Harvestino again with it."""
    if (entry := _entry(hass, connection, msg)) is None:
        return
    changes = dict(msg["changes"])
    # The soil belongs to the garden, not to the settings.
    if (soil := changes.pop(ATTR_SOIL, None)) and (data := getattr(entry, "runtime_data", None)):
        await data.garden.async_set_soil(None if soil == UNKNOWN else soil)
    options = _new_options(hass, entry, changes)
    if options != dict(entry.options):
        hass.config_entries.async_update_entry(entry, options=options)
        # The user is looking at the sidebar app: keep it there while everything loads again.
        hass.data[KEEP_PANEL] = True
        try:
            loaded = await hass.config_entries.async_reload(entry.entry_id)
        except OperationNotAllowed:
            loaded = False
        finally:
            hass.data.pop(KEEP_PANEL, None)
        if not loaded:
            async_remove_app_panel(hass)
            connection.send_error(
                msg["id"], websocket_api.ERR_HOME_ASSISTANT_ERROR, "Saved, but Harvestino did not start again"
            )
            return
    connection.send_result(msg["id"], await _async_preferences(hass, entry, admin=True))
