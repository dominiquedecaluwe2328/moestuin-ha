"""Sowing and harvest calendar for the Moestuin integration."""

from __future__ import annotations

from datetime import date, datetime

from homeassistant.components.calendar import CalendarEntity, CalendarEvent
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import ACTIONS
from .data import MoestuinConfigEntry, MoestuinData
from .entity import MoestuinEntity
from .texts import text


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the calendar."""
    async_add_entities([GardenCalendar(entry)])


def _month_start(year: int, month: int) -> date:
    return date(year + (month - 1) // 12, (month - 1) % 12 + 1, 1)


def month_events(data: MoestuinData, year: int, month: int) -> list[CalendarEvent]:
    """Return one all-day event per garden action for a month."""
    language = data.language
    start = _month_start(year, month)
    end = _month_start(year, month + 1)
    in_garden = {plant.crop_id for plant in data.garden.growing}
    events: list[CalendarEvent] = []
    for action, crops in data.crops.for_month(month).items():
        if not crops:
            continue
        names = sorted(crop.name(language) for crop in crops)
        mine = sorted(crop.name(language) for crop in crops if crop.id in in_garden)
        # Put the user's own plants first in the title.
        title_names = mine + [name for name in names if name not in mine]
        events.append(
            CalendarEvent(
                start=start,
                end=end,
                summary=f"{text(language, action)}: {', '.join(title_names)}",
                description="\n".join(f"• {name}" for name in names),
                uid=f"{action}-{start.isoformat()}",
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
