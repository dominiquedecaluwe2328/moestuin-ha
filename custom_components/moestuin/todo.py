"""'My garden' as a to-do list: add a plant by typing its name."""

from __future__ import annotations

from datetime import date, datetime
import uuid

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.core import HomeAssistant
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback
from homeassistant.util import dt as dt_util

from .const import ACTION_HARVEST
from .data import MoestuinConfigEntry
from .entity import MoestuinEntity
from .garden import GardenPlant
from .tasks import MAX_TITLE, Task, async_complete, async_undo
from .who import LOGGED_BY, async_acting_as, async_check_may_change, check_connection


async def async_setup_entry(
    hass: HomeAssistant,
    entry: MoestuinConfigEntry,
    async_add_entities: AddConfigEntryEntitiesCallback,
) -> None:
    """Set up the garden list."""
    async_add_entities([GardenTodoList(entry), TaskTodoList(entry)])


class GardenTodoList(MoestuinEntity, TodoListEntity):
    """The plants in the garden. Ticking one off means it was harvested."""

    _attr_icon = "mdi:sprout"
    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.MOVE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the list."""
        super().__init__(entry, "my_garden")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden changes."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))

    def _item(self, plant: GardenPlant) -> TodoItem:
        return TodoItem(
            uid=plant.uid,
            summary=plant.name,
            status=TodoItemStatus.COMPLETED if plant.harvested else TodoItemStatus.NEEDS_ACTION,
            due=date.fromisoformat(plant.planted_on) if plant.planted_on else plant.planned_on,
            description=plant.describe(self.data.language, self.data.garden.location_of(plant), self.data.units),
        )

    @property
    def todo_items(self) -> list[TodoItem]:
        """Return the plants as list items."""
        return [self._item(plant) for plant in self.data.garden.plants]

    async def async_create_todo_item(self, item: TodoItem) -> None:
        """Add a plant. Details come from the built-in list or from AI. Without a date it has not begun."""
        await async_check_may_change(self.hass, self._context)
        planted = item.due if isinstance(item.due, date) else None
        async with async_acting_as(self.hass, self._context):
            await self.data.async_add_plant(self.hass, item.summary or "", planted, item.description)

    async def async_update_todo_item(self, item: TodoItem) -> None:
        """Rename a plant, change its date or notes, or mark it harvested."""
        await async_check_may_change(self.hass, self._context)
        plant = self.data.garden.get(item.uid or "")
        if plant is None:
            return
        if item.status is not None:
            harvested = item.status == TodoItemStatus.COMPLETED
            if plant.harvested and not harvested:
                self.data.account.check_room(self.data.garden, self.data.language)
            if harvested and not plant.harvested:
                async with async_acting_as(self.hass, self._context):
                    plant.add_log(ACTION_HARVEST, dt_util.now().date())
            plant.harvested = harvested
        if item.summary:
            plant.name = item.summary
        due = item.due if isinstance(item.due, date) else None
        if due == self._item(plant).due:
            pass  # only something else changed
        elif due is None:
            plant.planted_on = plant.planned = None
        elif due > dt_util.now().date():
            plant.planted_on = None
            if not plant.in_ground:
                action = plant.planned["action"] if plant.planned else plant.begin_action
                plant.begin(action, due, dt_util.now().date())
        else:
            plant.planted_on, plant.planned = due.isoformat(), None
            plant.ensure_log()
        # The description is generated; keep only what the user typed below it.
        if item.description is not None and item.description != plant.describe(self.data.language, self.data.garden.location_of(plant), self.data.units):
            generated = plant.describe(self.data.language, self.data.garden.location_of(plant), self.data.units)
            notes = item.description
            if plant.notes and generated.endswith(plant.notes):
                generated = generated[: -len(plant.notes)].rstrip()
            if notes.startswith(generated):
                notes = notes[len(generated):].strip()
            plant.notes = notes or None
        await self.data.garden.async_update(plant)

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        """Remove plants."""
        await async_check_may_change(self.hass, self._context)
        await self.data.garden.async_remove(uids)

    async def async_move_todo_item(self, uid: str, previous_uid: str | None = None) -> None:
        """Reorder plants."""
        check_connection(self.hass)
        await self.data.garden.async_move(uid, previous_uid)


class TaskTodoList(MoestuinEntity, TodoListEntity):
    """The user's own tasks. Ticking a repeating one off moves it to its next day."""

    _attr_icon = "mdi:clipboard-check-outline"
    _attr_supported_features = (
        TodoListEntityFeature.CREATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.SET_DUE_DATE_ON_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )

    def __init__(self, entry: MoestuinConfigEntry) -> None:
        """Initialize the list."""
        super().__init__(entry, "tasks")

    async def async_added_to_hass(self) -> None:
        """Update whenever the garden changes."""
        self.async_on_remove(self.data.garden.async_add_listener(self.async_write_ha_state))

    @property
    def todo_items(self) -> list[TodoItem]:
        """Return the tasks, the first one to do on top."""
        return [
            TodoItem(
                uid=task.id,
                summary=task.title,
                status=TodoItemStatus.COMPLETED if task.done_on else TodoItemStatus.NEEDS_ACTION,
                due=task.day,
                description=task.notes,
            )
            for task in sorted(self.data.garden.tasks, key=lambda task: (bool(task.done_on), task.date))
        ]

    @staticmethod
    def _day(item: TodoItem) -> date | None:
        return item.due.date() if isinstance(item.due, datetime) else item.due

    async def async_create_todo_item(self, item: TodoItem) -> None:
        """Add a task that is done once. Without a date it is for today."""
        await async_check_may_change(self.hass, self._context)
        day = (self._day(item) or dt_util.now().date()).isoformat()
        async with async_acting_as(self.hass, self._context):
            task = Task(
                id=uuid.uuid4().hex, title=(item.summary or "").strip()[:MAX_TITLE], date=day, start=day,
                notes=item.description or None, by=LOGGED_BY.get(),
            )
        await self.data.garden.async_save_task(task)

    async def async_update_todo_item(self, item: TodoItem) -> None:
        """Change a task or tick it off."""
        await async_check_may_change(self.hass, self._context)
        garden = self.data.garden
        if (task := garden.get_task(item.uid or "")) is None:
            return
        if item.summary:
            task.title = item.summary.strip()[:MAX_TITLE]
        task.notes = item.description or None
        day = self._day(item)
        if day and day != task.day:
            task.date, task.before = day.isoformat(), None
            if not task.every:
                task.start = task.date
        async with async_acting_as(self.hass, self._context):
            if item.status == TodoItemStatus.COMPLETED and not task.done_on:
                return await async_complete(garden, task, dt_util.now().date())
            if item.status == TodoItemStatus.NEEDS_ACTION and task.done_on:
                if task.before:
                    return await async_undo(garden, task)
                task.done_on = None
        await garden.async_save_task(task)

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        """Remove tasks."""
        await async_check_may_change(self.hass, self._context)
        for uid in uids:
            await self.data.garden.async_delete_task(uid)
