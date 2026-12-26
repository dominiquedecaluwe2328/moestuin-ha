"""Config flow for the Moestuin integration."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.const import CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    LocationSelector,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TimeSelector,
)

from .climate import AUTO, CONF_CLIMATE, ZONES
from .const import (
    CONF_AI_TASK_ENTITY,
    CONF_LANGUAGE,
    CONF_LOCATION,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_MICROGREENS,
    CONF_NOTIFY_MONTHLY,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TIME,
    CONF_NOTIFY_WATER,
    CONF_NOTIFY_WEEKLY,
    CONF_SHOP_LINKS,
    CONF_SHARE_PLANTS,
    CONF_SIDEBAR,
    CONF_WEATHER_ENTITY,
    SHARE_URL,
    DEFAULT_LANGUAGE,
    DEFAULT_NOTIFY_TIME,
    DOMAIN,
    LANGUAGES,
)

SKIP_NOTIFY = {"send_message", "notify"}


def _notify_services(hass: HomeAssistant) -> list[str]:
    """Return the notify actions that can send a message, like the phone app."""
    return sorted(
        f"notify.{name}"
        for name in hass.services.async_services_for_domain("notify")
        if name not in SKIP_NOTIFY
    )


def _language_selector() -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=LANGUAGES, translation_key=CONF_LANGUAGE, mode=SelectSelectorMode.LIST
        )
    )


def _climate_selector() -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=[AUTO, *ZONES], translation_key=CONF_CLIMATE, mode=SelectSelectorMode.DROPDOWN
        )
    )


def _optional(key: str, current: dict[str, Any]) -> vol.Optional:
    """An optional field that shows its current value, if any."""
    if current.get(key):
        return vol.Optional(key, description={"suggested_value": current[key]})
    return vol.Optional(key)


def _settings_schema(hass: HomeAssistant, current: dict[str, Any]) -> dict[Any, Any]:
    """Fields shared by setup and options: weather, AI and notifications."""
    weather = current.get(CONF_WEATHER_ENTITY) or next(
        iter(sorted(hass.states.async_entity_ids("weather"))), None
    )
    schema: dict[Any, Any] = {
        (
            vol.Required(CONF_WEATHER_ENTITY, default=weather)
            if weather
            else vol.Required(CONF_WEATHER_ENTITY)
        ): EntitySelector(EntitySelectorConfig(domain="weather")),
        _optional(CONF_AI_TASK_ENTITY, current): EntitySelector(
            EntitySelectorConfig(domain="ai_task")
        ),
    }
    if notify := _notify_services(hass):
        schema[_optional(CONF_NOTIFY_SERVICE, current)] = SelectSelector(
            SelectSelectorConfig(options=notify, mode=SelectSelectorMode.DROPDOWN)
        )
    schema.update(
        {
            vol.Required(CONF_NOTIFY_WEEKLY, default=current.get(CONF_NOTIFY_WEEKLY, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_FROST, default=current.get(CONF_NOTIFY_FROST, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_WATER, default=current.get(CONF_NOTIFY_WATER, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_MONTHLY, default=current.get(CONF_NOTIFY_MONTHLY, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_FERTILIZE, default=current.get(CONF_NOTIFY_FERTILIZE, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_MICROGREENS, default=current.get(CONF_NOTIFY_MICROGREENS, True)): BooleanSelector(),
            vol.Required(
                CONF_NOTIFY_TIME, default=current.get(CONF_NOTIFY_TIME, DEFAULT_NOTIFY_TIME)
            ): TimeSelector(),
            vol.Required(CONF_SIDEBAR, default=current.get(CONF_SIDEBAR, True)): BooleanSelector(),
            vol.Required(CONF_SHOP_LINKS, default=current.get(CONF_SHOP_LINKS, True)): BooleanSelector(),
        }
    )
    if SHARE_URL:
        # Off unless the user turns it on.
        schema[vol.Required(CONF_SHARE_PLANTS, default=current.get(CONF_SHARE_PLANTS, False))] = BooleanSelector()
    return schema


class MoestuinConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the setup of the Moestuin integration."""

    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> MoestuinOptionsFlow:
        """Return the options flow."""
        return MoestuinOptionsFlow()

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Ask for the language, the garden location, weather and notifications."""
        if user_input is not None:
            location = user_input.pop(CONF_LOCATION)
            return self.async_create_entry(
                title="Moestuin",
                data={
                    **user_input,
                    CONF_LATITUDE: location[CONF_LATITUDE],
                    CONF_LONGITUDE: location[CONF_LONGITUDE],
                },
            )

        ha_language = (self.hass.config.language or "").split("-")[0]
        default_language = ha_language if ha_language in LANGUAGES else DEFAULT_LANGUAGE
        schema = vol.Schema(
            {
                vol.Required(CONF_LANGUAGE, default=default_language): _language_selector(),
                vol.Required(
                    CONF_LOCATION,
                    default={
                        CONF_LATITUDE: self.hass.config.latitude,
                        CONF_LONGITUDE: self.hass.config.longitude,
                    },
                ): LocationSelector(),
                vol.Required(CONF_CLIMATE, default=AUTO): _climate_selector(),
                **_settings_schema(self.hass, {}),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)


class MoestuinOptionsFlow(OptionsFlowWithReload):
    """Change language, weather, AI and notification settings."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the settings."""
        if user_input is not None:
            return self.async_create_entry(data=user_input)
        current = {**self.config_entry.data, **self.config_entry.options}
        schema = vol.Schema(
            {
                vol.Required(
                    CONF_LANGUAGE, default=current.get(CONF_LANGUAGE, DEFAULT_LANGUAGE)
                ): _language_selector(),
                vol.Required(CONF_CLIMATE, default=current.get(CONF_CLIMATE, AUTO)): _climate_selector(),
                **_settings_schema(self.hass, current),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)
