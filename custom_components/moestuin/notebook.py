"""The notebook: write down anything about the garden, with or without a plant or bed.

What was noted elsewhere (in the planting diary, with a plant or in a review) is shown in the
notebook as well, so every note can be found in one place. Those stay where they were written.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass
from typing import TYPE_CHECKING, Any, Final
import uuid

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.util import dt as dt_util

from .const import ATTR_BED, ATTR_DATE, ATTR_PHOTO, ATTR_PLANT, DOMAIN, LOG_CHECKUP
from .plans import PHOTOS
from .who import LOGGED_BY, as_caller

if TYPE_CHECKING:
    from .data import MoestuinData
    from .garden import Garden

SERVICE_SAVE_NOTE: Final = "save_note"
SERVICE_DELETE_NOTE: Final = "delete_note"
ATTR_NOTE_ID: Final = "note_id"
ATTR_TITLE: Final = "title"
ATTR_TEXT: Final = "text"
ATTR_PINNED: Final = "pinned"
ATTR_PRUNING: Final = "pruning"
MAX_TITLE: Final = 120
MAX_TEXT: Final = 10000


@dataclass(slots=True)
class Note:
    """A page in the notebook."""

    id: str
    date: str
    title: str | None = None
    text: str | None = None
    plant_id: str | None = None
    bed_id: str | None = None
    photo: str | None = None
    pinned: bool = False
    by: str | None = None
    pruning: str | None = None  # a picture of your own with this pruning guide, see pruning.py

    def forget(self, key: str, name: str) -> None:
        """The plant or bed is gone: keep the note, and say what it was about."""
        setattr(self, key, None)
        self.title = self.title or name[:MAX_TITLE]


def _optional(validator: Any) -> Any:
    """Accept nothing as well, to clear a field."""
    return vol.Any(None, "", validator)


SAVE_NOTE_SCHEMA: Final = vol.Schema(
    {
        vol.Optional(ATTR_NOTE_ID): cv.string,
        vol.Optional(ATTR_TITLE): _optional(vol.All(cv.string, vol.Length(max=MAX_TITLE))),
        vol.Optional(ATTR_TEXT): _optional(vol.All(cv.string, vol.Length(max=MAX_TEXT))),
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_PLANT): _optional(cv.string),
        vol.Optional(ATTR_BED): _optional(cv.string),
        vol.Optional(ATTR_PHOTO): _optional(vol.All(cv.string, vol.Match(r"^media-source://"))),
        vol.Optional(ATTR_PINNED): cv.boolean,
        vol.Optional(ATTR_PRUNING): _optional(cv.slug),
    }
)
DELETE_NOTE_SCHEMA: Final = vol.Schema({vol.Required(ATTR_NOTE_ID): cv.string})


def _error(key: str) -> ServiceValidationError:
    return ServiceValidationError(translation_domain=DOMAIN, translation_key=key)


def _apply(note: Note, changes: dict[str, Any], data: MoestuinData) -> None:
    """Put the changes of the user in a note."""
    garden = data.garden
    for key in (ATTR_TITLE, ATTR_TEXT):
        if key in changes:
            setattr(note, key, (changes[key] or "").strip() or None)
    if ATTR_DATE in changes:
        note.date = changes[ATTR_DATE].isoformat()
    if ATTR_PLANT in changes:
        plant = garden.find(changes[ATTR_PLANT]) if changes[ATTR_PLANT] else None
        if changes[ATTR_PLANT] and plant is None:
            raise _error("plant_not_found")
        note.plant_id = plant.uid if plant else None
    if ATTR_BED in changes:
        bed = garden.find_bed(changes[ATTR_BED])
        if changes[ATTR_BED] and bed is None:
            raise _error("bed_not_found")
        note.bed_id = bed.id if bed else None
    if ATTR_PHOTO in changes:
        photo = changes[ATTR_PHOTO] or None
        if photo and photo != note.photo:
            data.account.require(PHOTOS, data.language)
        note.photo = photo
    if ATTR_PINNED in changes:
        note.pinned = changes[ATTR_PINNED]
    if ATTR_PRUNING in changes:
        note.pruning = changes[ATTR_PRUNING] or None
    if not (note.title or note.text or note.photo):
        raise _error("empty_note")


def notes_elsewhere(garden: Garden) -> list[dict[str, Any]]:
    """Return what was written with a plant: in the diary, on the plant itself and in the review.

    Answers to check-ups are left out: Harvestino wrote most of that text.
    """
    found: list[dict[str, Any]] = []
    for plant in garden.plants:
        if plant.notes:
            found.append({"kind": "plant", "date": plant.planted_on or plant.added_on, "text": plant.notes, "plant_id": plant.uid})
        if plant.review and plant.review.get("note"):
            found.append({"kind": "review", "date": plant.review["date"], "text": plant.review["note"], "plant_id": plant.uid})
        found.extend(
            {
                "kind": "diary", "date": item["date"], "text": item["note"], "plant_id": plant.uid,
                "action": item["action"], "photo": item.get("photo"), "by": item.get("by"),
            }
            for item in plant.log
            if item.get("note") and item["action"] != LOG_CHECKUP
        )
    return found


@callback
def async_register_notebook(hass: HomeAssistant, loaded: Callable[[], MoestuinData]) -> None:
    """Register the actions and the websocket command."""

    async def save_note(call: ServiceCall) -> ServiceResponse:
        data = loaded()
        if note_id := call.data.get(ATTR_NOTE_ID):
            if (old := data.garden.get_note(note_id)) is None:
                raise _error("note_not_found")
            note = Note(**asdict(old))  # a refused change must not stay behind
        else:
            note = Note(id=uuid.uuid4().hex, date=dt_util.now().date().isoformat(), by=LOGGED_BY.get())
        _apply(note, call.data, data)
        await data.garden.async_save_note(note)
        return asdict(note)

    async def delete_note(call: ServiceCall) -> None:
        garden = loaded().garden
        if garden.get_note(call.data[ATTR_NOTE_ID]) is None:
            raise _error("note_not_found")
        await garden.async_delete_note(call.data[ATTR_NOTE_ID])

    hass.services.async_register(
        DOMAIN, SERVICE_SAVE_NOTE, as_caller(hass, save_note), schema=SAVE_NOTE_SCHEMA,
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(DOMAIN, SERVICE_DELETE_NOTE, delete_note, schema=DELETE_NOTE_SCHEMA)
    websocket_api.async_register_command(hass, ws_notebook)


@websocket_api.websocket_command({vol.Required("type"): "moestuin/notebook"})
@callback
def ws_notebook(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the notes."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            garden = entry.runtime_data.garden
            connection.send_result(
                msg["id"], {"notes": [asdict(note) for note in garden.notes], "elsewhere": notes_elsewhere(garden)}
            )
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
