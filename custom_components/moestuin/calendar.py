"""Sowing and harvest calendar for the Harvestino integration."""

from __future__ import annotations

from datetime import date, datetime, timedelta

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .activities import activities
from .const import ACTION_HARVEST, ACTIONS, LOG_FERTILIZE
from .data import MoestuinConfigEntry, MoestuinData
from .entity import MoestuinEntity
from .locations import own_early_plants
from .texts import text


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the calendar."""
    async_add_entities([GardenCalendar(entry), PlantingDiaryCalendar(entry), ActivitiesCalendar(entry)])


def _month_start(year: int, month: int) -> date:
    return date(year + (month - 1) // 12, (month - 1) % 12 + 1, 1)


def month_events(data: MoestuinData, year: int, month: int) -> list[CalendarEvent]:
    """Return one all-day event per garden action for a month."""
    language = data.language
    start = _month_start(year, month)
    end = _month_start(year, month + 1)
    in_garden = {plant.crop_id for plant in data.garden.growing}
    events: list[CalendarEvent] = []
    for action, crops in data.crops.for_month(month, in_garden).items():
        if action == ACTION_HARVEST:
            continue  # below: only what really grows in the garden
        early = own_early_plants(data, month, action)
        if not crops and not early:
            continue
        names = sorted(crop.name(language) for crop in crops)
        mine = sorted(crop.name(language) for crop in crops if crop.id in in_garden)
        # Put the user's own plants first in the title.
        title_names = mine + early + [name for name in names if name not in mine]
        events.append(
            CalendarEvent(
                start=start,
                end=end,
                summary=f"{text(language, action)}: {', '.join(title_names)}",
                description="\n".join(f"• {name}" for name in early + names),
                uid=f"{action}-{start.isoformat()}",
            )
        )
    if ripe := data.garden.harvestable(year, month):
        events.append(
            CalendarEvent(
                start=start,
                end=end,
                summary=f"{text(language, ACTION_HARVEST)}: {', '.join(ripe)}",
                description="\n".join(f"• {name}" for name in ripe),
                uid=f"{ACTION_HARVEST}-{start.isoformat()}",
            )
        )
    order = {action: index for index, action in enumerate(ACTIONS)}
    events.sort(key=lambda event: order[event.uid.split("-")[0]])  # type: ignore[union-attr]
    return events


class GardenCalendar(MoestuinEntity, CalendarEntity):
    """What to sow, plant out and harvest, month by month."""

    _attr_icon = "mdi:calendar-month"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the calendar."""
        super().__init__(entry, "calendar")

    @property
    def event(self) -> CalendarEvent | None:
        """Return the first event of the current month."""
        today = dt_util.now().date()
        events = month_events(self.data, today.year, today.month)
        return events[0] if events else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        """Return the monthly events between two dates."""
        events: list[CalendarEvent] = []
        year, month = start_date.year, start_date.month
        while _month_start(year, month) < end_date.date():
            events.extend(month_events(self.data, year, month))
            month += 1
            if month > 12:
                year, month = year + 1, 1
        return events


def diary_events(data: MoestuinData, start: date, end: date) -> list[CalendarEvent]:
    """Return what was done in the garden, plus the planned feeds, between two dates."""
    language = data.language
    events: list[CalendarEvent] = []
    for plant in data.garden.plants:
        for item in plant.log:
            day = date.fromisoformat(item["date"])
            if start <= day < end:
                events.append(
                    CalendarEvent(
                        start=day,
                        end=day + timedelta(days=1),
                        summary=f"{text(language, 'log.' + item['action'])}: {plant.name}",
                        description=item.get("note") or None,
                        uid=f"{plant.uid}-{item['id']}",
                    )
                )
        if (day := plant.planned_on) and start <= day < end and not plant.harvested:
            events.append(
                CalendarEvent(
                    start=day,
                    end=day + timedelta(days=1),
                    summary=f"{text(language, 'log.planned.' + plant.planned['action'])}: {plant.name}",
                    uid=f"{plant.uid}-planned",
                )
            )
        today = dt_util.now().date()
        for day in plant.fertilize_dates(end - timedelta(days=1), data.garden.next_feed(plant, today)):
            if day >= start:
                events.append(
                    CalendarEvent(
                        start=day,
                        end=day + timedelta(days=1),
                        summary=f"{text(language, 'log.plan_fertilize')}: {plant.name}",
                        description=text(
                            language, "log.overdue" if day < today else "log.every",
                            days=plant.fertilize_interval,
                        ),
                        uid=f"{plant.uid}-{LOG_FERTILIZE}-{day.isoformat()}",
                    )
                )
    events.extend(
        CalendarEvent(start=day, end=day + timedelta(days=1), summary=summary, uid=uid)
        for day, summary, uid in data.trays.events(language)
        if start <= day < end
    )
    events.sort(key=lambda event: (event.start, event.summary))
    return events


class PlantingDiaryCalendar(MoestuinEntity, CalendarEntity):
    """When you sowed, planted, fed and harvested, and when to feed next."""

    _attr_icon = "mdi:notebook-edit"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the calendar."""
        super().__init__(entry, "planting_diary")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden or a tray of microgreens changes."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(self.data.trays.async_add_listener(self.async_write_ha_state))

    @property
    def event(self) -> CalendarEvent | None:
        """Return today's or the next event."""
        today = dt_util.now().date()
        events = diary_events(self.data, today, today + timedelta(days=366))
        return events[0] if events else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        """Return the diary events between two dates."""
        return diary_events(self.data, start_date.date(), end_date.date() + timedelta(days=1))


def activity_events(hass: HomeAssistant, data: MoestuinData, today: date) -> list[CalendarEvent]:
    """Return one event per job and month, for the own plants, and one per day for feeding."""
    result = activities(hass, data, today, data.language)
    events: list[CalendarEvent] = []
    for month in result["months"]:
        start = _month_start(month["year"], month["month"])
        end = _month_start(month["year"], month["month"] + 1)
        for item in month["jobs"]:
            job = result["jobs"][item["job"]]
            uid = f"{item['job']}-{start.isoformat()}"
            open_plants = [plant for plant in item["plants"] if not plant["done"]]
            if item["plants"] and not open_plants:
                continue  # all done
            by_day: dict[date | None, list[str]] = {}
            for plant in open_plants:
                for day in [date.fromisoformat(day) for day in plant["dates"]] or [None]:
                    by_day.setdefault(day, []).append(plant["name"])
            for day, names in (by_day or {None: []}).items():
                unique = sorted(set(names), key=str.casefold)
                events.append(
                    CalendarEvent(
                        start=day or start,
                        end=day + timedelta(days=1) if day else end,
                        summary=f"{job['title']}: {', '.join(unique)}" if unique else job["title"],
                        description=job["tip"],
                        uid=f"{uid}-{day.isoformat()}" if day else uid,
                    )
                )
        for item in month["tasks"]:
            for iso in item["dates"]:
                day = max(date.fromisoformat(iso), today)  # what was missed is still to do today
                events.append(
                    CalendarEvent(
                        start=day, end=day + timedelta(days=1), summary=item["title"],
                        description=item["notes"], uid=f"{item['id']}-{iso}",
                    )
                )
    events.sort(key=lambda event: event.start)
    return events


class ActivitiesCalendar(MoestuinEntity, CalendarEntity):
    """Everything to do in the own garden in the coming twelve months."""

    _attr_icon = "mdi:calendar-check"

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the calendar."""
        super().__init__(entry, "activities")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden or the year plan changes."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))
        self.async_on_remove(self.data.year_plans.async_add_listener(self.async_write_ha_state))

    @property
    def event(self) -> CalendarEvent | None:
        """Return the first activity that is not over."""
        events = activity_events(self.hass, self.data, dt_util.now().date())
        return events[0] if events else None

    async def async_get_events(
        self, hass: HomeAssistant, start_date: datetime, end_date: datetime
    ) -> list[CalendarEvent]:
        """Return the activities between two dates."""
        events = activity_events(hass, self.data, dt_util.now().date())
        return [event for event in events if event.end > start_date.date() and event.start <= end_date.date()]
