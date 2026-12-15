"""Tests for setting up the Moestuin integration."""

from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType

from custom_components.moestuin.const import (
    CONF_LANGUAGE,
    CONF_LOCATION,
    CONF_NOTIFY_SERVICE,
    CONF_WEATHER_ENTITY,
    DOMAIN,
)

from .conftest import WEATHER


async def test_config_flow_and_setup(hass: HomeAssistant, weather, notifications) -> None:
    """The user can set up the integration and the entities appear."""
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.FORM

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            CONF_LANGUAGE: "nl",
            CONF_LOCATION: {CONF_LATITUDE: 52.09, CONF_LONGITUDE: 5.12},
            CONF_WEATHER_ENTITY: WEATHER,
            CONF_NOTIFY_SERVICE: "notify.phone",
        },
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"][CONF_LATITUDE] == 52.09
    assert result["data"][CONF_WEATHER_ENTITY] == WEATHER

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert entry.state is ConfigEntryState.LOADED
    ids = hass.states.async_entity_ids()
    assert "calendar.moestuin_sowing_and_harvest_calendar" in ids
    assert "todo.moestuin_my_garden" in ids
    assert "sensor.moestuin_weather_today" in ids
    assert "binary_sensor.moestuin_night_frost" in ids
    assert "sensor.moestuin_harvest_this_month" in ids

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_only_one_instance(hass: HomeAssistant, entry) -> None:
    """A second setup is refused."""
    result = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert result["type"] is FlowResultType.ABORT
    assert result["reason"] == "single_instance_allowed"


async def test_options_change_language(hass: HomeAssistant, entry) -> None:
    """Changing the language in the options updates the crop names."""
    result = await hass.config_entries.options.async_init(entry.entry_id)
    assert result["type"] is FlowResultType.FORM
    result = await hass.config_entries.options.async_configure(
        result["flow_id"], {CONF_LANGUAGE: "en", CONF_WEATHER_ENTITY: WEATHER}
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    state = hass.states.get("sensor.moestuin_crop_database")
    names = [crop["name"] for crop in state.attributes["crops"]]
    assert "Tomato" in names
