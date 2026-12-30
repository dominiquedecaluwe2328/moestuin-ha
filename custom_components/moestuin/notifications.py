"""Push notifications: the weekend overview, frost, dry weather and the monthly overview."""

from __future__ import annotations

from datetime import datetime, time
import logging
from typing import Any

from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .binary_sensor import frost_risk
from .checkup_texts import checkup_text
from .checkups import GOOD, async_answer_weather, weather_message, weather_to_send, weekly_lines
from .climate import review_months
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_OUTDOORS,
    CONF_NOTIFY_CHECKUPS,
    CONF_NOTIFY_EMAIL,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_MICROGREENS,
    CONF_NOTIFY_MONTHLY,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TASKS,
    CONF_NOTIFY_TIME,
    CONF_NOTIFY_WATER,
    CONF_NOTIFY_WEEKLY,
    CONF_SIDEBAR,
    DEFAULT_NOTIFY_TIME,
    DOMAIN,
)
from .data import MoestuinConfigEntry, MoestuinData
from .locations import early_crops, place_text
from .soils import bed_soil
from .tasks import task_lines
from .texts import day_text, text
from .water import bed_water_status
from .weekly import SATURDAY, cannot_wait, weekly_message

_LOGGER = logging.getLogger(__name__)
WEATHER_GOOD = "MOESTUIN_WEATHER_GOOD_"  # followed by the last day that was asked about


SKIP_NOTIFY = {"send_message", "notify"}


def notify_services(hass: HomeAssistant) -> list[str]:
    """Return the notify actions that can send a message, like the phone app."""
    return sorted(
        f"notify.{name}"
        for name in hass.services.async_services_for_domain("notify")
        if name not in SKIP_NOTIFY
    )


def build_messages(data: MoestuinData, now: datetime) -> list[str]:
    """Return the notifications that are due at this moment.

    Microgreens grow in days, so a tray that is ready is mentioned on the day itself.
    On Saturday it is part of the weekend overview.
    """
    messages = garden_messages(data, now)
    if data.option(CONF_NOTIFY_MICROGREENS, True):
        trays = data.trays.messages(now.date(), data.language)
        if trays and messages and now.weekday() == SATURDAY and data.option(CONF_NOTIFY_WEEKLY, True):
            return ["\n".join([messages[0], *trays])]
        messages += trays
    return messages


def garden_messages(data: MoestuinData, now: datetime) -> list[str]:
    """Return the notifications about the garden.

    With the weekend overview on, Saturday brings one message with everything in it.
    On other days only what cannot wait is sent: real frost, and dry beds in hot weather.
    """
    weekly = bool(data.option(CONF_NOTIFY_WEEKLY, True))
    if weekly and now.weekday() == SATURDAY:
        return [weekly_message(data, now)]
    language = data.language
    messages: list[str] = []
    weather = data.weather.data

    # The user chose the day, so this does not wait for the weekend overview.
    if data.option(CONF_NOTIFY_TASKS, True) and (lines := task_lines(data, now.date())):
        messages.append("\n".join(lines))

    if data.option(CONF_NOTIFY_FROST, True) and weather:
        risky, info = frost_risk(data)
        if risky and (info["frost"] or not weekly):
            day = datetime.fromisoformat(info["date"]).date()
            on_day = day_text(day, language)
            temp = data.units.degrees(info["lowest_temperature"], language)
            if info["plants_at_risk"]:
                kind = "frost" if info["frost"] else "cold"
                if info["open_ground_at_risk"]:
                    first = text(language, f"notify.{kind}", temp=temp, day=on_day,
                                 crops=", ".join(info["open_ground_at_risk"]))
                else:
                    first = place_text(language, kind, temp=temp, day=on_day)
                messages.append(" ".join([first, *info["advice"]]))
            else:
                messages.append(text(language, "notify.frost_general", temp=temp, day=on_day))

    if data.option(CONF_NOTIFY_WATER, True) and data.garden.outside(now.date()):
        if data.garden.beds:
            dry = [
                bed.name
                for bed in data.garden.beds
                if (not weekly or cannot_wait(weather, bed.location, bed_soil(bed, data.garden.soil)))
                and bed_water_status(data.weather.hass, data.garden, bed, weather, now.date())["needs"]
            ]
            if dry:
                messages.append(text(language, "notify.water_beds", beds=", ".join(dry)))
        elif weather and weather.is_dry and (not weekly or cannot_wait(weather)):
            messages.append(text(language, "notify.water"))

    if weekly:
        return messages

    if data.option(CONF_NOTIFY_CHECKUPS, True) and now.weekday() == SATURDAY:
        messages.extend(weekly_lines(data, now.date(), None))

    if data.option(CONF_NOTIFY_MONTHLY, True) and now.day == 1:
        lines = []
        for action, crops in data.crops.for_month(
            now.month, (plant.crop_id for plant in data.garden.growing)
        ).items():
            if action == ACTION_HARVEST:  # only what really grows in the garden
                ripe = ", ".join(data.garden.harvestable(now.year, now.month))
                lines.append(f"{text(language, action)}: {ripe or text(language, 'notify.none_ripe')}.")
                continue
            names = ", ".join(sorted(crop.name(language) for crop in crops)) or text(language, "notify.none")
            lines.append(f"{text(language, action)}: {names}.")
        early = early_crops(data, now.month, (ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT))
        lines.extend(
            place_text(language, f"month.{location}", crops=", ".join(names))
            for location, names in early.items()
        )
        messages.append(text(language, "notify.monthly", lines=" ".join(lines)))
        in_stock = sorted(
            {
                seed.name
                for seed in data.garden.seeds
                if seed.as_attributes(data.crops, now.date())["sow_now"]
            }
        )
        if in_stock:
            messages.append(text(language, "notify.seeds", crops=", ".join(in_stock)))

    if data.option(CONF_NOTIFY_MONTHLY, True) and now.day == 1 and now.month in review_months(data.garden.zone):
        open_reviews = sorted({plant.name for plant in data.garden.to_review(now.date())})
        if open_reviews:
            messages.append(text(language, "notify.review", crops=", ".join(open_reviews)))

    if data.option(CONF_NOTIFY_FERTILIZE, True):
        today = now.date()
        due = []
        for plant in data.garden.outside(today):
            upcoming = data.garden.next_feed(plant, today)
            # On the day itself, and once a week (Monday) while it is overdue.
            if upcoming and (upcoming == today or (upcoming < today and today.weekday() == 0)):
                due.append(plant.name)
        if due:
            messages.append(text(language, "notify.fertilize", crops=", ".join(due)))

    return messages


def email_targets(hass: HomeAssistant) -> list[str]:
    """Return what can send an email: a notify action or a notify entity, but no phones."""
    registry = er.async_get(hass)
    entities = [
        entity_id
        for entity_id in hass.states.async_entity_ids("notify")
        if (known := registry.async_get(entity_id)) is None or known.platform != "mobile_app"
    ]
    services = [name for name in notify_services(hass) if not name.startswith("notify.mobile_app_")]
    return sorted({*entities, *services} - {"notify.persistent_notification"})


async def async_send(
    hass: HomeAssistant,
    data: MoestuinData,
    message: str,
    extra: dict[str, Any] | None = None,
    to: str = CONF_NOTIFY_SERVICE,
) -> bool:
    """Send one notification with a configured notify action. Return whether that worked."""
    service = data.option(to)
    if not service:
        return False
    domain, _, name = str(service).partition(".")
    content: dict[str, Any] = {"title": text(data.language, "notify.title"), "message": message}
    if not hass.services.has_service(domain, name) and hass.states.get(str(service)):
        name = "send_message"  # a notify entity
        content["entity_id"] = service
    # Buttons are only known to the Home Assistant app on a phone.
    if extra and name.startswith("mobile_app_"):
        content["data"] = extra
    try:
        await hass.services.async_call(domain, name, content, blocking=True)
    except HomeAssistantError as err:
        _LOGGER.warning("Could not send garden notification with %s: %s", service, err)
        return False
    return True


def _weather_buttons(data: MoestuinData, found: dict[str, Any]) -> dict[str, Any]:
    """Return the buttons under the message after severe weather."""
    until = max(event["date"] for event in found["events"])
    actions = [{"action": f"{WEATHER_GOOD}{until}", "title": checkup_text(data.language, "action.good")}]
    extra: dict[str, Any] = {"tag": "moestuin_weather", "actions": actions}
    if data.option(CONF_SIDEBAR, True):
        page = f"/{DOMAIN}"
        actions.append({"action": "URI", "title": checkup_text(data.language, "action.open"), "uri": page})
        extra |= {"url": page, "clickAction": page}
    return extra


async def async_ask_about_weather(hass: HomeAssistant, data: MoestuinData, now: datetime) -> str | None:
    """Ask how the plants are after severe weather. On Saturday the question is in the weekend overview.

    Returns the question when it was asked, for the email.
    """
    if not data.option(CONF_NOTIFY_CHECKUPS, True):
        return None
    found = weather_to_send(data, now.date())
    if found is None:
        return None
    question = weather_message(data, found)
    in_overview = now.weekday() == SATURDAY and data.option(CONF_NOTIFY_WEEKLY, True)
    sent = in_overview or await async_send(hass, data, question, _weather_buttons(data, found))
    if sent or data.option(CONF_NOTIFY_EMAIL):
        for event in found["events"]:
            event["sent"] = True
        await data.garden.async_save_changes()
    return None if in_overview else question


@callback
def async_setup_notifications(hass: HomeAssistant, entry: MoestuinConfigEntry) -> None:
    """Check once a day, at the chosen time, which notifications to send."""
    data = entry.runtime_data
    if not data.option(CONF_NOTIFY_SERVICE) and not data.option(CONF_NOTIFY_EMAIL):
        return
    at = time.fromisoformat(str(data.option(CONF_NOTIFY_TIME, DEFAULT_NOTIFY_TIME)))

    async def _daily(now: datetime) -> None:
        await data.weather.async_request_refresh()
        now = dt_util.as_local(now)
        messages = build_messages(data, now)
        for message in messages:
            await async_send(hass, data, message)
        if question := await async_ask_about_weather(hass, data, now):
            messages.append(question)
        if messages:  # at most one email a day
            await async_send(hass, data, "\n\n".join(messages), to=CONF_NOTIFY_EMAIL)

    async def _button(event: Event) -> None:
        """All is well, tapped in the notification itself."""
        until = str(event.data.get("action", ""))
        if not until.startswith(WEATHER_GOOD):
            return
        try:
            await async_answer_weather(data, dt_util.now().date(), GOOD, [], until.removeprefix(WEATHER_GOOD))
        except ServiceValidationError:
            _LOGGER.debug("The question about the weather was already answered")

    entry.async_on_unload(
        async_track_time_change(hass, _daily, hour=at.hour, minute=at.minute, second=0)
    )
    entry.async_on_unload(hass.bus.async_listen("mobile_app_notification_action", _button))
