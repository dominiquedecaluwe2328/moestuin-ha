"""Config flow for the Harvestino integration."""

from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigEntryState,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.const import CONF_CODE, CONF_ELEVATION, CONF_EMAIL, CONF_LATITUDE, CONF_LONGITUDE
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    LocationSelector,
    SelectSelector,
    SelectSelectorConfig,
    SelectSelectorMode,
    TextSelector,
    TextSelectorConfig,
    TextSelectorType,
    TimeSelector,
)

from .climate import AUTO, CONF_CLIMATE, chosen_region, garden_location, regions_near
from .const import (
    CONF_AI_TASK_ENTITY,
    CONF_LANGUAGE,
    CONF_LOCATION,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_CHECKUPS,
    CONF_NOTIFY_EMAIL,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_MICROGREENS,
    CONF_NOTIFY_MONTHLY,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TASKS,
    CONF_NOTIFY_TIME,
    CONF_NOTIFY_WATER,
    CONF_NOTIFY_WEEKLY,
    CONF_PLUS,
    CONF_SHOP_LINKS,
    CONF_SHARE_PLANTS,
    CONF_SIDEBAR,
    CONF_VIEWERS,
    CONF_WEATHER_ENTITY,
    NAME,
    PLUS_URL,
    SHARE_URL,
    DEFAULT_LANGUAGE,
    DEFAULT_NOTIFY_TIME,
    DOMAIN,
    LANGUAGES,
    AUTO_UNIT,
    CONF_PLACE_NAME,
    CONF_RAIN_UNIT,
    CONF_WEIGHT_UNIT,
    CONF_TEMPERATURE_UNIT,
    RAIN_UNITS,
    WEIGHT_UNITS,
    TEMPERATURE_UNITS,
)
from .notifications import email_targets, notify_services
from .plans import Account, AccountError
from .shop import Shop

ACCOUNT_ERRORS = {"too_many", "not_invited", "mail_unavailable", "wrong_code", "code_expired", "terms_required", "blocked"}


def _account_error(err: AccountError) -> str:
    """Return the translation key for what went wrong with the account."""
    return err.code if err.code in ACCOUNT_ERRORS else "cannot_connect"


def _language_selector() -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=LANGUAGES, translation_key=CONF_LANGUAGE, mode=SelectSelectorMode.LIST
        )
    )


def _climate_selector(latitude: float, longitude: float) -> SelectSelector:
    return SelectSelector(
        SelectSelectorConfig(
            options=[AUTO, *regions_near(latitude, longitude)],
            translation_key=CONF_CLIMATE,
            mode=SelectSelectorMode.DROPDOWN,
        )
    )


def _unit_fields(current: dict[str, Any]) -> dict[Any, Any]:
    """How temperatures, rain and harvests are shown."""
    return {
        vol.Required(key, default=current.get(key, AUTO_UNIT)): SelectSelector(
            SelectSelectorConfig(options=options, translation_key=key, mode=SelectSelectorMode.DROPDOWN)
        )
        for key, options in (
            (CONF_TEMPERATURE_UNIT, TEMPERATURE_UNITS), (CONF_RAIN_UNIT, RAIN_UNITS), (CONF_WEIGHT_UNIT, WEIGHT_UNITS)
        )
    }


def _optional(key: str, current: dict[str, Any]) -> vol.Optional:
    """An optional field that shows its current value, if any."""
    if current.get(key):
        return vol.Optional(key, description={"suggested_value": current[key]})
    return vol.Optional(key)


async def _async_settings_schema(hass: HomeAssistant, current: dict[str, Any]) -> dict[Any, Any]:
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
    if notify := notify_services(hass):
        schema[_optional(CONF_NOTIFY_SERVICE, current)] = SelectSelector(
            SelectSelectorConfig(options=notify, mode=SelectSelectorMode.DROPDOWN)
        )
    if email := email_targets(hass):
        schema[_optional(CONF_NOTIFY_EMAIL, current)] = SelectSelector(
            SelectSelectorConfig(options=email, mode=SelectSelectorMode.DROPDOWN)
        )
    schema.update(
        {
            vol.Required(CONF_NOTIFY_WEEKLY, default=current.get(CONF_NOTIFY_WEEKLY, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_FROST, default=current.get(CONF_NOTIFY_FROST, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_WATER, default=current.get(CONF_NOTIFY_WATER, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_MONTHLY, default=current.get(CONF_NOTIFY_MONTHLY, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_FERTILIZE, default=current.get(CONF_NOTIFY_FERTILIZE, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_MICROGREENS, default=current.get(CONF_NOTIFY_MICROGREENS, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_CHECKUPS, default=current.get(CONF_NOTIFY_CHECKUPS, True)): BooleanSelector(),
            vol.Required(CONF_NOTIFY_TASKS, default=current.get(CONF_NOTIFY_TASKS, True)): BooleanSelector(),
            vol.Required(
                CONF_NOTIFY_TIME, default=current.get(CONF_NOTIFY_TIME, DEFAULT_NOTIFY_TIME)
            ): TimeSelector(),
            vol.Required(CONF_SIDEBAR, default=current.get(CONF_SIDEBAR, True)): BooleanSelector(),
        }
    )
    if (await hass.async_add_executor_job(Shop.load)).active:
        # Without a shop there are no links to turn off.
        schema[vol.Required(CONF_SHOP_LINKS, default=current.get(CONF_SHOP_LINKS, True))] = BooleanSelector()
    if SHARE_URL:
        # Off unless the user turns it on.
        schema[vol.Required(CONF_SHARE_PLANTS, default=current.get(CONF_SHARE_PLANTS, False))] = BooleanSelector()
    return schema


class MoestuinConfigFlow(ConfigFlow, domain=DOMAIN):
    """Handle the setup of the Harvestino integration."""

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
                title=NAME,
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
                vol.Required(CONF_CLIMATE, default=AUTO): _climate_selector(
                    self.hass.config.latitude, self.hass.config.longitude
                ),
                **_unit_fields({}),
                **await _async_settings_schema(self.hass, {}),
            }
        )
        return self.async_show_form(step_id="user", data_schema=schema)


class MoestuinOptionsFlow(OptionsFlowWithReload):
    """Change language, weather, AI and notification settings, and link a Harvestino account."""

    _settings: dict[str, Any]
    _account: Account
    _email: str

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Show the settings."""
        account = await self._async_account()
        current = {**self.config_entry.data, **self.config_entry.options}
        latitude, longitude = garden_location(self.hass, self.config_entry)
        if user_input is not None:
            location = user_input.pop(CONF_LOCATION)
            place = {CONF_LATITUDE: location[CONF_LATITUDE], CONF_LONGITUDE: location[CONF_LONGITUDE]}
            if (place[CONF_LATITUDE], place[CONF_LONGITUDE]) == (latitude, longitude):
                # Not moved: keep the name and height that came with it, see preferences.py.
                place.update({key: current[key] for key in (CONF_PLACE_NAME, CONF_ELEVATION) if key in current})
            link = user_input.pop(CONF_PLUS, account.linked)
            self._settings = {**user_input, **place}
            # Not on this form: the viewers are chosen in the preferences (who.py), the links only show with a shop.
            for key in (CONF_VIEWERS, CONF_SHOP_LINKS):
                if key in current:
                    self._settings.setdefault(key, current[key])
            if link and not account.linked:
                return await self.async_step_account()
            if account.linked and not link:
                await account.async_unlink()
            return self.async_create_entry(data=self._settings)
        schema = vol.Schema(
            {
                vol.Required(
                    CONF_LANGUAGE, default=current.get(CONF_LANGUAGE, DEFAULT_LANGUAGE)
                ): _language_selector(),
                vol.Required(
                    CONF_LOCATION, default={CONF_LATITUDE: latitude, CONF_LONGITUDE: longitude}
                ): LocationSelector(),
                vol.Required(
                    CONF_CLIMATE, default=chosen_region(current.get(CONF_CLIMATE, AUTO), latitude, longitude)
                ): _climate_selector(latitude, longitude),
                **_unit_fields(current),
                **await _async_settings_schema(self.hass, current),
                **({vol.Required(CONF_PLUS, default=account.linked): BooleanSelector()} if PLUS_URL else {}),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema)

    async def _async_account(self) -> Account:
        """Return the account in use, so a change counts at once."""
        if self.config_entry.state is ConfigEntryState.LOADED:
            return self.config_entry.runtime_data.account
        account = Account(self.hass)
        await account.async_load()
        return account

    async def async_step_account(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the email address of the account and have a code sent."""
        errors: dict[str, str] = {}
        if user_input is not None:
            self._email = user_input[CONF_EMAIL].strip()
            try:
                await (await self._async_account()).async_request_code(self._email, self._settings[CONF_LANGUAGE])
            except AccountError as err:
                errors["base"] = _account_error(err)
            else:
                return await self.async_step_code()
        return self.async_show_form(
            step_id="account",
            data_schema=vol.Schema(
                {vol.Required(CONF_EMAIL): TextSelector(TextSelectorConfig(type=TextSelectorType.EMAIL))}
            ),
            errors=errors,
        )

    async def async_step_code(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask for the code from the email and link the account."""
        errors: dict[str, str] = {}
        if user_input is not None:
            try:
                await (await self._async_account()).async_link(self._email, user_input[CONF_CODE].strip())
            except AccountError as err:
                errors["base"] = _account_error(err)
            else:
                return self.async_create_entry(data=self._settings)
        return self.async_show_form(
            step_id="code",
            data_schema=vol.Schema({vol.Required(CONF_CODE): TextSelector()}),
            errors=errors,
            description_placeholders={"email": self._email},
        )
