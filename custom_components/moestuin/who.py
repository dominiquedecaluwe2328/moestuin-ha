"""Who works in the garden: the name in the diary, and who can only look.

Everybody who can open Harvestino can change the garden, unless an administrator chose "only look"
for them in the preferences. Administrators can always change it, and so can automations.
"""

from __future__ import annotations

from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from contextvars import ContextVar
from typing import Any

from homeassistant.auth.models import User
from homeassistant.components.websocket_api import current_connection
from homeassistant.core import Context, HomeAssistant, ServiceCall, callback
from homeassistant.exceptions import ServiceValidationError

from .const import CONF_VIEWERS, DOMAIN

LOGGED_BY: ContextVar[str | None] = ContextVar("moestuin_logged_by", default=None)


@asynccontextmanager
async def async_acting_as(hass: HomeAssistant, context: Context | None) -> AsyncIterator[None]:
    """Put the name of this user with every diary entry made inside this block.

    Automations have no user and Home Assistant's own accounts are not people: those stay anonymous.
    """
    user = await hass.auth.async_get_user(context.user_id) if context and context.user_id else None
    token = LOGGED_BY.set(user.name if user and not user.system_generated else None)
    try:
        yield
    finally:
        LOGGED_BY.reset(token)


def viewers(hass: HomeAssistant) -> list[str]:
    """Return the ids of the users who can only look."""
    entries = hass.config_entries.async_entries(DOMAIN)
    return list(entries[0].options.get(CONF_VIEWERS, [])) if entries else []


def _check(hass: HomeAssistant, user: User | None) -> None:
    if user and not user.is_admin and user.id in viewers(hass):
        raise ServiceValidationError(translation_domain=DOMAIN, translation_key="only_look")


async def async_check_may_change(hass: HomeAssistant, context: Context | None) -> None:
    """Refuse a change by someone who can only look."""
    if context and context.user_id:
        _check(hass, await hass.auth.async_get_user(context.user_id))


def check_connection(hass: HomeAssistant) -> None:
    """Refuse a change from the screen of someone who can only look, where Home Assistant gives no context."""
    if connection := current_connection.get():
        _check(hass, connection.user)


@callback
def async_guard_actions(hass: HomeAssistant) -> None:
    """Put the check in front of every action of Harvestino. Call it after all of them are registered."""

    def guarded(handler: Callable[[ServiceCall], Awaitable[Any]]) -> Callable[[ServiceCall], Awaitable[Any]]:
        async def handle(call: ServiceCall) -> Any:
            await async_check_may_change(hass, call.context)
            return await handler(call)

        return handle

    for name, action in hass.services.async_services_for_domain(DOMAIN).items():
        hass.services.async_register(
            DOMAIN, name, guarded(action.job.target), schema=action.schema, supports_response=action.supports_response
        )


def as_caller[T](hass: HomeAssistant, handler: Callable[[ServiceCall], Awaitable[T]]) -> Callable[[ServiceCall], Any]:
    """Run an action in the name of the user who called it."""

    async def handle(call: ServiceCall) -> T:
        async with async_acting_as(hass, call.context):
            return await handler(call)

    return handle
