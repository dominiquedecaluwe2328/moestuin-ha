"""Tests for setting up the Moestuin integration."""

from homeassistant.config_entries import SOURCE_USER, ConfigEntryState
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType

from custom_components.moestuin.const import CONF_LANGUAGE, CONF_LOCATION, DOMAIN


async def test_config_flow_and_setup(hass: HomeAssistant) -> None:
    """The user can set up the integration and the sensor appears."""
    result = await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": SOURCE_USER}
    )
    assert result["type"] is FlowResultType.FORM
    assert result["step_id"] == "user"

    result = await hass.config_entries.flow.async_configure(
        result["flow_id"],
        {
            CONF_LANGUAGE: "nl",
            CONF_LOCATION: {CONF_LATITUDE: 52.09, CONF_LONGITUDE: 5.12},
        },
    )
    await hass.async_block_till_done()
    assert result["type"] is FlowResultType.CREATE_ENTRY
    assert result["data"] == {
        CONF_LANGUAGE: "nl",
        CONF_LATITUDE: 52.09,
        CONF_LONGITUDE: 5.12,
    }

    entry = hass.config_entries.async_entries(DOMAIN)[0]
    assert entry.state is ConfigEntryState.LOADED

    states = [s for s in hass.states.async_all("sensor") if s.entity_id.startswith("sensor.moestuin")]
    assert len(states) == 1
    assert int(states[0].state) >= 40
    assert "Tomaat" in states[0].attributes["crops"]

    assert await hass.config_entries.async_unload(entry.entry_id)
    assert entry.state is ConfigEntryState.NOT_LOADED


async def test_only_one_instance(hass: HomeAssistant) -> None:
    """A second setup is refused."""
    first = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    await hass.config_entries.flow.async_configure(
        first["flow_id"],
        {CONF_LANGUAGE: "en", CONF_LOCATION: {CONF_LATITUDE: 51.0, CONF_LONGITUDE: 4.0}},
    )
    await hass.async_block_till_done()
    second = await hass.config_entries.flow.async_init(DOMAIN, context={"source": SOURCE_USER})
    assert second["type"] is FlowResultType.ABORT
    assert second["reason"] == "single_instance_allowed"
