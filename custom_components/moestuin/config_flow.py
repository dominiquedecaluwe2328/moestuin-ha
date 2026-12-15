"""Config flow for the Moestuin integration."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.helpers.selector import (
    LocationSelector,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
)

from .const import CONF_LANGUAGE, CONF_LOCATION, DEFAULT_LANGUAGE, DOMAIN, LANGUAGES


class MoestuinConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the setup of the Moestuin integration."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for the language and the garden location."""
        if user_input is not None:
            location = user_input[CONF_LOCATION]
            return self.async_create_entry(
                title="Moestuin",
                data={
                    CONF_LANGUAGE: user_input[CONF_LANGUAGE],
                    CONF_LATITUDE: location[CONF_LATITUDE],
                    CONF_LONGITUDE: location[CONF_LONGITUDE],
                },
            )

        ha_language = (self.hass.config.language or "").split("-")[0]
        default_language = ha_language if ha_language in LANGUAGES else DEFAULT_LANGUAGE
        schema = vol.Schema(
            {
                vol.Required(CONF_LANGUAGE, default=default_language): SelectSelector(
                    SelectSelectorConfig(
                        options=LANGUAGES,
                        translation_key=CONF_LANGUAGE,
                        mode=SelectSelectorMode.LIST,
                    )
                ),
                vol.Required(
                    CONF_LOCATION,
                    default={
                        CONF_LATITUDE: self.hass.config.latitude,
                        CONF_LONGITUDE: self.hass.config.longitude,
                    },
                ): LocationSelector(),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)
