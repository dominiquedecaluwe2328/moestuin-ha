"""Push notifications: the weekend overview, frost, dry weather and the monthly overview."""

from __future__ import annotations

from datetime import datetime, time
import logging

from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_track_time_change
from homeassistant.util import dt as dt_util

from .binary_sensor import frost_risk
from .const import (
    ACTION_PLANT_OUT,
    ACTION_SOW_OUTDOORS,
    CONF_NOTIFY_FERTILIZE,
    CONF_NOTIFY_FROST,
    CONF_NOTIFY_MICROGREENS,
    CONF_NOTIFY_MONTHLY,
    CONF_NOTIFY_SERVICE,
    CONF_NOTIFY_TIME,
    CONF_NOTIFY_WATER,
    CONF_NOTIFY_WEEKLY,
    DEFAULT_NOTIFY_TIME,
    REVIEW_MONTH,
)
from .data import MoestuinConfigEntry, MoestuinData
from .locations import early_crops, place_text
from .texts import MONTHS, text
from .water import bed_water_status
from .weekly import SATURDAY, cannot_wait, weekly_message

_LOGGER = logging.getLogger(__name__)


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

    if data.option(CONF_NOTIFY_FROST, True) and weather:
        risky, info = frost_risk(data)
        if risky and (info["frost"] or not weekly):
            day = datetime.fromisoformat(info["date"]).date()
            day_text = f"{day.day} {MONTHS[language][day.month - 1]}"
            temp = f"{info['lowest_temperature']:g}"
            if info["plants_at_risk"]:
                kind = "frost" if info["frost"] else "cold"
                if info["open_ground_at_risk"]:
                    first = text(language, f"notify.{kind}", temp=temp, day=day_text,
                                 crops=", ".join(info["open_ground_at_risk"]))
                else:
                    first = place_text(language, kind, temp=temp, day=day_text)
                messages.append(" ".join([first, *info["advice"]]))
            else:
                messages.append(text(language, "notify.frost_general", temp=temp, day=day_text))

    if data.option(CONF_NOTIFY_WATER, True) and data.garden.outside(now.date()):
        if data.garden.beds:
            dry = [
                bed.name
                for bed in data.garden.beds
                if (not weekly or cannot_wait(weather, bed.location))
                and bed_water_status(data.weather.hass, data.garden, bed, weather, now.date())["needs"]
            ]
            if dry:
                messages.append(text(language, "notify.water_beds", beds=", ".join(dry)))
        elif weather and weather.is_dry and (not weekly or cannot_wait(weather)):
            messages.append(text(language, "notify.water"))

    if weekly:
        return messages

    if data.option(CONF_NOTIFY_MONTHLY, True) and now.day == 1:
        lines = []
        for action, crops in data.crops.for_month(
            now.month, (plant.crop_id for plant in data.garden.growing)
        ).items():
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
                if seed.as_attributes(data.crops, now.year, now.month)["sow_now"]
            }
        )
        if in_stock:
            messages.append(text(language, "notify.seeds", crops=", ".join(in_stock)))

    if data.option(CONF_NOTIFY_MONTHLY, True) and now.day == 1 and now.month in (REVIEW_MONTH, REVIEW_MONTH + 1):
        open_reviews = sorted(
            {
                plant.name
                for plant in data.garden.plants
                if plant.season_year == now.year and not plant.review
            }
        )
        if open_reviews:
            messages.append(text(language, "notify.review", crops=", ".join(open_reviews)))

    if data.option(CONF_NOTIFY_FERTILIZE, True):
        today = now.date()
        due = []
        for plant in data.garden.outside(today):
            upcoming = plant.next_fertilize(today)
            # On the day itself, and once a week (Monday) while it is overdue.
            if upcoming and (upcoming == today or (upcoming < today and today.weekday() == 0)):
                due.append(plant.name)
        if due:
            messages.append(text(language, "notify.fertilize", crops=", ".join(due)))

    return messages


async def async_send(hass: HomeAssistant, data: MoestuinData, message: str) -> None:
    """Send one notification with the configured notify action."""
    service = data.option(CONF_NOTIFY_SERVICE)
    if not service:
        return
    domain, _, name = str(service).partition(".")
    try:
        await hass.services.async_call(
            domain,
            name,
            {"title": text(data.language, "notify.title"), "message": message},
            blocking=True,
        )
    except HomeAssistantError as err:
        _LOGGER.warning("Could not send garden notification with %s: %s", service, err)


@callback
def async_setup_notifications(hass: HomeAssistant, entry: MoestuinConfigEntry) -> None:
    """Check once a day, at the chosen time, which notifications to send."""
    data = entry.runtime_data
    if not data.option(CONF_NOTIFY_SERVICE):
        return
    at = time.fromisoformat(str(data.option(CONF_NOTIFY_TIME, DEFAULT_NOTIFY_TIME)))

    async def _daily(now: datetime) -> None:
        await data.weather.async_request_refresh()
        for message in build_messages(data, dt_util.as_local(now)):
            await async_send(hass, data, message)

    entry.async_on_unload(
        async_track_time_change(hass, _daily, hour=at.hour, minute=at.minute, second=0)
    )
