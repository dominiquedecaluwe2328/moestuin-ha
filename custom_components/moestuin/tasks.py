"""The user's own tasks, once or repeating, and jobs of Harvestino that are put off to a later day.

A repeating task has one next day. Ticking it off moves it to the next day of its rhythm, which is
counted from `start`: a task for every Saturday stays on Saturday, also when it was done on Monday.
Putting a task off only moves this one time.
"""

from __future__ import annotations

from calendar import monthrange
from collections.abc import Callable, Iterator
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from typing import TYPE_CHECKING, Any, Final
import uuid

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import ATTR_BED, ATTR_DATE, ATTR_JOB, ATTR_NOTES, ATTR_PLANT, DOMAIN, LOG_CARE, LOG_WATER
from .i18n import pick
from .who import LOGGED_BY, as_caller

if TYPE_CHECKING:
    from .data import MoestuinData
    from .garden import Garden

SERVICE_SAVE_TASK: Final = "save_task"
SERVICE_COMPLETE_TASK: Final = "complete_task"
SERVICE_POSTPONE_TASK: Final = "postpone_task"
SERVICE_DELETE_TASK: Final = "delete_task"
SERVICE_POSTPONE_JOB: Final = "postpone_job"
ATTR_TASK_ID: Final = "task_id"
ATTR_TITLE: Final = "title"
ATTR_EVERY: Final = "every"
ATTR_UNIT: Final = "unit"
ATTR_UNTIL: Final = "until"
ATTR_UNDO: Final = "undo"
UNITS: Final = ("day", "week", "month", "year")
MAX_TITLE: Final = 120
MAX_NOTES: Final = 2000
MAX_EVERY: Final = 365
KEEP_DONE: Final = 20

TEXTS: Final[dict[str, dict[str, str]]] = {
    "nl": {"today": "Vandaag te doen: {tasks}.", "late": "Nog te doen: {tasks}.", "again": "Uitgesteld tot vandaag: {tasks}."},
    "en": {"today": "To do today: {tasks}.", "late": "Still to do: {tasks}.", "again": "Put off until today: {tasks}."},
    "fr": {"today": "À faire aujourd'hui : {tasks}.", "late": "Encore à faire : {tasks}.", "again": "Reporté à aujourd'hui : {tasks}."},
    "de": {"today": "Heute zu tun: {tasks}.", "late": "Noch zu tun: {tasks}.", "again": "Auf heute verschoben: {tasks}."},
    "it": {"today": "Da fare oggi: {tasks}.", "late": "Ancora da fare: {tasks}.", "again": "Rimandato a oggi: {tasks}."},
    "pl": {"today": "Do zrobienia dziś: {tasks}.", "late": "Nadal do zrobienia: {tasks}.", "again": "Przełożone na dziś: {tasks}."},
    "pt": {"today": "Para fazer hoje: {tasks}.", "late": "Ainda por fazer: {tasks}.", "again": "Adiado para hoje: {tasks}."},
    "es": {
        "today": "Para hacer hoy: {tasks}.",
        "late": "Aún por hacer: {tasks}.",
        "again": "Aplazado hasta hoy: {tasks}.",
    },
    "gl": {
        "today": "Para facer hoxe: {tasks}.",
        "late": "Aínda por facer: {tasks}.",
        "again": "Aprazado ata hoxe: {tasks}.",
    },
}


@dataclass(slots=True)
class Task:
    """Something the user wants to do in the garden."""

    id: str
    title: str
    date: str  # the next time, or the only one
    start: str  # the rhythm is counted from here
    every: int | None = None  # None: once
    unit: str | None = None
    until: str | None = None  # no more times after this day
    notes: str | None = None
    plant_id: str | None = None
    bed_id: str | None = None
    done_on: str | None = None  # finished for good
    done: list[str] | None = None  # the last days it was done
    before: dict[str, Any] | None = None  # to undo the last tick: {"date", "log_id"}
    by: str | None = None

    @property
    def day(self) -> date:
        """Return the next time."""
        return date.fromisoformat(self.date)

    def _time(self, number: int) -> date:
        """Return one of the days in the rhythm, counted from the start."""
        start, step = date.fromisoformat(self.start), number * (self.every or 1)
        if self.unit in ("day", "week"):
            return start + timedelta(days=step * (7 if self.unit == "week" else 1))
        index = start.year * 12 + start.month - 1 + step * (12 if self.unit == "year" else 1)
        year, month = index // 12, index % 12 + 1
        return date(year, month, min(start.day, monthrange(year, month)[1]))

    def next_after(self, day: date) -> date | None:
        """Return the first time after a day, or None when there is none."""
        if not self.every:
            return None
        # Start just before the right number, so a task from years ago takes no time.
        length = self.every * {"day": 1, "week": 7, "month": 31, "year": 366}[self.unit or "day"]
        number = max((day - date.fromisoformat(self.start)).days // length, 0)
        while (found := self._time(number)) <= day:
            number += 1
        return None if self.until and found.isoformat() > self.until else found

    def times(self, last: date) -> Iterator[date]:
        """Return the times up to and including a day."""
        found = None if self.done_on else self.day
        while found and found <= last:
            yield found
            found = self.next_after(found)

    def complete(self, day: date) -> None:
        """Tick this time off."""
        self.before = {"date": self.date}
        self.done = [*(self.done or []), day.isoformat()][-KEEP_DONE:]
        if following := self.next_after(max(day, self.day)):
            self.date = following.isoformat()
        else:
            self.done_on = day.isoformat()

    def undo(self) -> str | None:
        """Take the last tick back. Return the diary entry that came with it."""
        before, self.before = self.before or {}, None
        self.date, self.done_on = before.get("date", self.date), None
        self.done = (self.done or [])[:-1]
        return before.get("log_id")

    def forget(self, key: str) -> None:
        """The plant or bed is gone; the task stays until the user removes it."""
        setattr(self, key, None)


def job_key(job: str, ref: str) -> str:
    """Return how a job that is put off is remembered; `ref` is a plant or a block of the year plan."""
    return f"{job}:{ref}"


def is_put_off(garden: Garden, job: str, ref: str, day: date) -> bool:
    """Return whether the user does not want to hear about this job yet on a day."""
    return garden.put_off.get(job_key(job, ref), "") > day.isoformat()


def task_lines(data: MoestuinData, today: date, late: bool = False) -> list[str]:
    """Return what the user planned for today, for a message. With `late` also what was missed."""
    texts = TEXTS.get(data.language, TEXTS["nl"])
    garden, iso = data.garden, today.isoformat()
    open_tasks = sorted((task for task in garden.tasks if not task.done_on), key=lambda task: task.date)

    def names(tasks: list[Task]) -> str:
        found = []
        for task in tasks:
            plant, bed = garden.get(task.plant_id or ""), garden.find_bed(task.bed_id)
            about = plant.name if plant else bed.name if bed else None
            found.append(f"{task.title} ({about})" if about else task.title)
        return ", ".join(found)

    lines = []
    if missed := [task for task in open_tasks if late and task.date < iso]:
        lines.append(texts["late"].format(tasks=names(missed)))
    if now := [task for task in open_tasks if task.date == iso]:
        lines.append(texts["today"].format(tasks=names(now)))
    again = []
    for key, until in garden.put_off.items():
        job, _, ref = key.partition(":")
        if until == iso and (plant := garden.get(ref)) and not plant.harvested and job in data.jobs.jobs:
            again.append(f"{pick(data.jobs.jobs[job]['title'], data.language)} ({plant.name})")
    if again:
        lines.append(texts["again"].format(tasks=", ".join(again)))
    return lines


# ---------- actions ----------


def _optional(validator: Any) -> Any:
    """Accept nothing as well, to clear a field."""
    return vol.Any(None, "", validator)


SAVE_TASK_SCHEMA: Final = vol.Schema(
    {
        vol.Optional(ATTR_TASK_ID): cv.string,
        vol.Optional(ATTR_TITLE): vol.All(cv.string, vol.Strip, vol.Length(min=1, max=MAX_TITLE)),
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_EVERY): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=0, max=MAX_EVERY))),
        vol.Optional(ATTR_UNIT): _optional(vol.In(UNITS)),
        vol.Optional(ATTR_UNTIL): _optional(cv.date),
        vol.Optional(ATTR_NOTES): _optional(vol.All(cv.string, vol.Length(max=MAX_NOTES))),
        vol.Optional(ATTR_PLANT): _optional(cv.string),
        vol.Optional(ATTR_BED): _optional(cv.string),
    }
)
COMPLETE_TASK_SCHEMA: Final = vol.Schema(
    {
        vol.Required(ATTR_TASK_ID): cv.string,
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_UNDO, default=False): cv.boolean,
    }
)
POSTPONE_TASK_SCHEMA: Final = vol.Schema({vol.Required(ATTR_TASK_ID): cv.string, vol.Required(ATTR_DATE): cv.date})
DELETE_TASK_SCHEMA: Final = vol.Schema({vol.Required(ATTR_TASK_ID): cv.string})
POSTPONE_JOB_SCHEMA: Final = vol.Schema(
    {vol.Required(ATTR_JOB): cv.string, vol.Required(ATTR_PLANT): cv.string, vol.Optional(ATTR_DATE): _optional(cv.date)}
)


def _error(key: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key)


def _apply(task: Task, changes: dict[str, Any], garden: Garden) -> None:
    """Put the changes of the user in a task."""
    rhythm = (task.every, task.unit, task.date)
    if ATTR_TITLE in changes:
        task.title = changes[ATTR_TITLE]
    if ATTR_DATE in changes:
        task.date = changes[ATTR_DATE].isoformat()
    if ATTR_EVERY in changes:
        task.every = changes[ATTR_EVERY] or None
    if ATTR_UNIT in changes:
        task.unit = changes[ATTR_UNIT] or None
    task.unit = (task.unit or "week") if task.every else None
    if ATTR_UNTIL in changes:
        task.until = changes[ATTR_UNTIL].isoformat() if changes[ATTR_UNTIL] else None
    if not task.every:
        task.until = None
    if ATTR_NOTES in changes:
        task.notes = (changes[ATTR_NOTES] or "").strip() or None
    if ATTR_PLANT in changes:
        plant = garden.find(changes[ATTR_PLANT]) if changes[ATTR_PLANT] else None
        if changes[ATTR_PLANT] and plant is None:
            raise _error("plant_not_found")
        task.plant_id = plant.uid if plant else None
    if ATTR_BED in changes:
        bed = garden.find_bed(changes[ATTR_BED])
        if changes[ATTR_BED] and bed is None:
            raise _error("bed_not_found")
        task.bed_id = bed.id if bed else None
    if not task.title:
        raise _error("task_needs_title")
    if task.until and task.until < task.date:
        raise _error("task_ends_early")
    if rhythm != (task.every, task.unit, task.date):
        # Another day or rhythm: count from there, and a finished task is to do again.
        task.start, task.done_on, task.before = task.date, None, None


async def async_complete(garden: Garden, task: Task, day: date) -> None:
    """Tick a task off, with a line in the diary of its plant."""
    if task.done_on:
        return
    task.complete(day)
    if plant := garden.get(task.plant_id or ""):
        task.before["log_id"] = plant.add_log(LOG_CARE, day, task.title)["id"]
    await garden.async_save_task(task)


async def async_undo(garden: Garden, task: Task) -> None:
    """Take the last tick back."""
    if task.before is None:
        return
    log_id = task.undo()
    if log_id and (plant := garden.get(task.plant_id or "")):
        plant.remove_log(log_id)
    await garden.async_save_task(task)


@callback
def async_register_tasks(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the actions and the websocket command."""

    def find(call: ServiceCall) -> tuple[Garden, Task]:
        garden = loaded().garden
        if (task := garden.get_task(call.data[ATTR_TASK_ID])) is None:
            raise _error("task_not_found")
        return garden, task

    async def save_task(call: ServiceCall) -> ServiceResponse:
        if ATTR_TASK_ID in call.data:
            garden, old = find(call)
            task = Task(**asdict(old))  # a refused change must not stay behind
        else:
            garden, today = loaded().garden, dt_util.now().date().isoformat()
            task = Task(id=uuid.uuid4().hex, title="", date=today, start=today, by=LOGGED_BY.get())
        _apply(task, call.data, garden)
        await garden.async_save_task(task)
        return asdict(task)

    async def complete_task(call: ServiceCall) -> ServiceResponse:
        garden, task = find(call)
        if call.data[ATTR_UNDO]:
            await async_undo(garden, task)
        else:
            await async_complete(garden, task, call.data.get(ATTR_DATE) or dt_util.now().date())
        return asdict(task)

    async def postpone_task(call: ServiceCall) -> ServiceResponse:
        garden, task = find(call)
        if task.done_on:
            raise _error("task_done")
        if call.data[ATTR_DATE] < dt_util.now().date():
            raise _error("postpone_to_past")
        task.date, task.before = call.data[ATTR_DATE].isoformat(), None
        await garden.async_save_task(task)
        return asdict(task)

    async def delete_task(call: ServiceCall) -> None:
        garden, task = find(call)
        await garden.async_delete_task(task.id)

    async def postpone_job(call: ServiceCall) -> None:
        data = loaded()
        job, ref, until = call.data[ATTR_JOB], call.data[ATTR_PLANT], call.data.get(ATTR_DATE) or None
        # Whether a bed is dry changes by the day, so watering cannot wait for a date.
        if job not in data.jobs.jobs or job == LOG_WATER:
            raise _error("job_not_found")
        plan = data.year_plans.current(dt_util.now().date())
        if plant := data.garden.find(ref):
            ref = plant.uid
        elif plan is None or all(block.id != ref for block in plan.blocks):
            raise _error("plant_not_found")
        if until and until <= dt_util.now().date():
            raise _error("postpone_to_past")
        await data.garden.async_put_off(job_key(job, ref), until)

    for name, handler, schema, response in (
        (SERVICE_SAVE_TASK, save_task, SAVE_TASK_SCHEMA, True),
        (SERVICE_COMPLETE_TASK, complete_task, COMPLETE_TASK_SCHEMA, True),
        (SERVICE_POSTPONE_TASK, postpone_task, POSTPONE_TASK_SCHEMA, True),
        (SERVICE_DELETE_TASK, delete_task, DELETE_TASK_SCHEMA, False),
        (SERVICE_POSTPONE_JOB, postpone_job, POSTPONE_JOB_SCHEMA, False),
    ):
        hass.services.async_register(
            DOMAIN, name, as_caller(hass, handler), schema=schema,
            supports_response=SupportsResponse.OPTIONAL if response else SupportsResponse.NONE,
        )
    websocket_api.async_register_command(hass, ws_tasks)


@websocket_api.websocket_command({vol.Required("type"): "moestuin/tasks"})
@callback
def ws_tasks(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the tasks."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            connection.send_result(msg["id"], {"tasks": [asdict(task) for task in entry.runtime_data.garden.tasks]})
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
