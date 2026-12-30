"""How to prune: pictures and short instructions, with room for pictures of your own.

A picture of your own is a note in the notebook with the name of the pruning guide, so it is kept,
shown and deleted like every other note.
"""

from __future__ import annotations

from collections.abc import Iterable
from pathlib import Path
from typing import Any, Final

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .const import DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .i18n import load_data, pick
from .notebook import Note

DATA_FILE = Path(__file__).parent / "data" / "pruning.json"
# The jobs of the activity calendar that have pictures (activities.json).
PRUNING_JOBS: Final = frozenset(
    {"prune_winter", "prune_summer", "prune_spring", "old_canes", "trim", "side_shoots", "top", "cut_back"}
)


def load_pruning() -> list[dict[str, Any]]:
    """Load the pruning guides. Blocking: run it in the executor."""
    return load_data(DATA_FILE)["guides"]


def describe_pruning(guides: Iterable[dict[str, Any]], notes: Iterable[Note], language: str) -> dict[str, Any]:
    """Return the guides in one language, and the pictures the user added."""
    return {
        "guides": [
            {
                "id": guide["id"],
                "jobs": guide["jobs"],
                "crops": guide["crops"],
                **{key: pick(guide[key], language) for key in ("title", "when", "tip")},
                "steps": [{"picture": step["picture"], "text": pick(step["text"], language)} for step in guide["steps"]],
            }
            for guide in guides
        ],
        "pictures": [
            {"id": note.id, "guide": note.pruning, "photo": note.photo, "text": note.text, "date": note.date}
            for note in notes
            if note.pruning and note.photo
        ],
    }


@callback
def async_register_pruning(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_pruning)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/pruning", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@websocket_api.async_response
async def ws_pruning(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the pruning guides."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    guides = await hass.async_add_executor_job(load_pruning)
    connection.send_result(msg["id"], describe_pruning(guides, entry.runtime_data.garden.notes, msg["language"]))
