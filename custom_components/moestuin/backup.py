"""Keep a copy of the garden outside Home Assistant, with the photos, and put it back.

A backup is a zip file with tuin.json (the garden, the trays and the year plans as they are stored)
and the photos the diary and the notebook point to. The settings and the linked account are not in it.
Only an administrator can make a backup or put one back.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable, Iterator
from contextlib import suppress
from dataclasses import dataclass, field
from datetime import date, timedelta
import hashlib
import json
import logging
from pathlib import Path, PurePosixPath
import shutil
import tempfile
from typing import TYPE_CHECKING, Any, Final
import uuid
import zipfile

from aiohttp import web
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.components.http import KEY_HASS, HomeAssistantView, require_admin
from homeassistant.config_entries import ConfigEntry, ConfigEntryState, OperationNotAllowed
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import async_call_later
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util, raise_if_invalid_path

from .const import DOMAIN, KEEP_PANEL, MEDIA_FOLDER
from .frontend import async_remove_app_panel
from .garden import Garden
from .microgreens import Trays
from .shapes import CUTOUTS, OUTLINE, SPOTS
from .year_plan import YearPlans

if TYPE_CHECKING:
    from .data import MoestuinData

_LOGGER = logging.getLogger(__name__)

URL: Final = "/api/moestuin/backup"
APP: Final = "harvestino-home-assistant"
FORMAT: Final = 1
CONTENTS: Final = "tuin.json"
PHOTOS: Final = "fotos"
PARTS: Final = ("garden", "microgreens", "year_plan")

# The garden from before the last time a backup was put back.
STORAGE_KEY: Final = f"{DOMAIN}.before_restore"
STORAGE_VERSION: Final = 1
DATA: Final = f"{DOMAIN}_backup"

PHOTO_REF: Final = "media-source://"
LOCAL_REF: Final = "media-source://media_source/"
PHOTO_TYPES: Final = frozenset({".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif", ".avif"})
MAX_FILE: Final = 2 * 1024**3
MAX_PHOTO: Final = 100 * 1024**2
MAX_CONTENTS: Final = 100 * 1024**2
CHUNK: Final = 256 * 1024
# An uploaded backup waits this long for "yes, put it back".
KEEP_UPLOAD: Final = timedelta(hours=1)


class BackupError(HomeAssistantError):
    """A backup cannot be used; the code tells the screen why."""

    def __init__(self, code: str) -> None:
        """Remember the code."""
        super().__init__(code)
        self.code = code


@dataclass(slots=True)
class Upload:
    """A backup that was uploaded and looked at, but not put back yet."""

    id: str
    folder: Path
    contents: dict[str, Any]


@dataclass(slots=True)
class State:
    """What is going on with backups."""

    lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    upload: Upload | None = None
    forget: Callable[[], None] | None = None


@callback
def async_register_backup(hass: HomeAssistant) -> None:
    """Register the download, the upload and the websocket commands."""
    hass.data[DATA] = State()
    hass.http.register_view(BackupView)
    websocket_api.async_register_command(hass, ws_info)
    websocket_api.async_register_command(hass, ws_restore)
    websocket_api.async_register_command(hass, ws_undo)


def _loaded_entry(hass: HomeAssistant) -> ConfigEntry:
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            return entry
    raise BackupError("not_loaded")


def _parts(data: MoestuinData) -> dict[str, Any]:
    """Return everything of the garden, as it is stored."""
    parts = {
        "garden": data.garden.as_stored(),
        "microgreens": data.trays.as_stored(),
        "year_plan": data.year_plans.as_stored(),
    }
    return json.loads(json.dumps(parts))  # a copy: the garden goes on while the file is written


def _counts(parts: dict[str, Any]) -> dict[str, int]:
    """Return how much there is, so people recognise the garden."""
    garden = parts["garden"]
    return {
        "plants": len(garden.get("plants", [])),
        "beds": len(garden.get("beds", [])),
        "seeds": len(garden.get("seeds", [])),
        "notes": len(garden.get("notes", [])),
        "tasks": sum(not task.get("done_on") for task in garden.get("tasks") or []),
        "diary": sum(len(plant.get("log") or []) for plant in garden.get("plants", [])),
        "sow_trays": len(garden.get("sow_trays", [])),
        "trays": len(parts["microgreens"].get("trays", [])),
        "plans": len(parts["year_plan"].get("plans", [])),
    }


# ---------- photos ----------


def _photo_refs(value: Any) -> Iterator[str]:
    """Find every photo in the garden, wherever it is used."""
    if isinstance(value, dict):
        for item in value.values():
            yield from _photo_refs(item)
    elif isinstance(value, list):
        for item in value:
            yield from _photo_refs(item)
    elif isinstance(value, str) and value.startswith(PHOTO_REF):
        yield value


def _with_photos(value: Any, moved: dict[str, str]) -> Any:
    """Point to where the photos are now."""
    if isinstance(value, dict):
        return {key: _with_photos(item, moved) for key, item in value.items()}
    if isinstance(value, list):
        return [_with_photos(item, moved) for item in value]
    return moved.get(value, value) if isinstance(value, str) else value


def _photo_path(media_dirs: dict[str, str], ref: str) -> Path | None:
    """Return the file of a photo in the media folders of Home Assistant."""
    source, _, location = ref.removeprefix(LOCAL_REF).partition("/")
    if not ref.startswith(LOCAL_REF) or source not in media_dirs or Path(location).suffix.lower() not in PHOTO_TYPES:
        return None
    try:
        raise_if_invalid_path(location)
        base = Path(media_dirs[source]).resolve()
        path = (base / location).resolve()
        return path if path.is_relative_to(base) and path.is_file() else None
    except (OSError, ValueError):
        return None


# ---------- making a backup ----------


def _write_backup(target: Path, contents: dict[str, Any], media_dirs: dict[str, str]) -> None:
    """Write the zip file. Blocking."""
    photos: dict[str, str] = {}
    with zipfile.ZipFile(target, "w") as archive:
        for number, ref in enumerate(dict.fromkeys(_photo_refs({part: contents[part] for part in PARTS})), 1):
            if (path := _photo_path(media_dirs, ref)) is None:
                continue
            name = f"{PHOTOS}/{number:04d}-{path.name}"
            try:
                archive.write(path, name)  # photos are compressed already
            except OSError as err:
                _LOGGER.warning("Photo %s is not in the backup: %s", path, err)
                continue
            photos[ref] = name
        archive.writestr(
            CONTENTS, json.dumps({**contents, "photos": photos}, ensure_ascii=False, indent=1), zipfile.ZIP_DEFLATED
        )


# ---------- reading a backup ----------


def _read_backup(path: Path) -> dict[str, Any]:
    """Read what is in the file, without trusting it. Blocking."""
    try:
        with zipfile.ZipFile(path) as archive:
            sizes = {info.filename: info.file_size for info in archive.infolist()}
            if CONTENTS not in sizes:
                raise BackupError("not_a_backup")
            if sizes[CONTENTS] > MAX_CONTENTS or sum(sizes.values()) > MAX_FILE:
                raise BackupError("too_large")
            contents = json.loads(archive.read(CONTENTS))
    except (zipfile.BadZipFile, UnicodeDecodeError, ValueError, KeyError, RuntimeError, NotImplementedError) as err:
        raise BackupError("not_a_backup") from err
    if not isinstance(contents, dict):
        raise BackupError("not_a_backup")
    if contents.get("app") != APP:
        raise BackupError("other_app" if str(contents.get("app", "")).startswith("harvestino") else "not_a_backup")
    if not isinstance(contents.get("format"), int) or contents["format"] > FORMAT:
        raise BackupError("newer")
    if not all(isinstance(contents.get(part), dict) for part in PARTS):
        raise BackupError("damaged")
    photos = contents.get("photos")
    contents["photos"] = {
        ref: name
        for ref, name in (photos.items() if isinstance(photos, dict) else ())
        if isinstance(name, str) and PurePosixPath(name).suffix.lower() in PHOTO_TYPES
        and 0 < sizes.get(name, 0) <= MAX_PHOTO
    }
    return contents


def _is_newer(version: Any, own: str) -> bool:
    """Return whether the backup comes from a later version than this one."""
    try:
        return [int(n) for n in str(version).split(".")] > [int(n) for n in own.split(".")]
    except ValueError:
        return False


async def _async_try_out(hass: HomeAssistant, data: MoestuinData, parts: dict[str, Any]) -> None:
    """Load the garden from the backup next to the real one, so a damaged file changes nothing."""
    parts = json.loads(json.dumps(parts))
    garden = Garden(hass)
    if unknown := parts["garden"].keys() - garden.as_stored().keys():
        raise ValueError(f"Unknown parts: {', '.join(sorted(unknown))}")
    await garden.async_fill(parts["garden"], data.crops, data.language)
    today = dt_util.now().date()
    for plant in garden.plants:
        for item in plant.log:
            date.fromisoformat(item["date"])
            str(item["id"]), str(item["action"])
        for link in (plant.photo_url, plant.photo_page):
            if link and not link.startswith(("https://", "http://", "/")):
                raise ValueError("Not a link to a photo")
        plant.as_attributes(data.language, garden.location_of(plant))
        plant.describe(data.language, garden.location_of(plant), data.units)
        plant.in_season(today, garden.location_of(plant))
        try:
            SPOTS(plant.spots)
        except vol.Invalid as err:
            raise ValueError(f"A plant without a spot: {err}") from err
    for bed in garden.beds:
        if not (bed.id and bed.name and bed.width > 0 and bed.length > 0):
            raise ValueError("A bed without a size")
        try:
            OUTLINE(bed.outline)
            CUTOUTS(bed.cutouts)
        except vol.Invalid as err:
            raise ValueError(f"A bed without a shape: {err}") from err
    for seed in garden.seeds:
        seed.as_attributes(data.crops, today)
    for note in garden.notes:
        date.fromisoformat(note.date)
    for task in garden.tasks:
        date.fromisoformat(task.start)
        task.next_after(task.day)
    for day in garden.put_off.values():
        date.fromisoformat(day)
    garden.reviews()
    trays = Trays(hass, data.trays.crops)
    trays.fill(parts["microgreens"])
    trays.events(data.language)
    plans = YearPlans(hass, data.year_plans.yields)
    plans.fill(parts["year_plan"])
    plans.current(today)


# ---------- putting it back ----------


def _same(path: Path, other: Path) -> bool:
    """Return whether two files are the same."""
    if path.stat().st_size != other.stat().st_size:
        return False
    with path.open("rb") as one, other.open("rb") as two:
        return hashlib.file_digest(one, "sha256").digest() == hashlib.file_digest(two, "sha256").digest()


def _put_photos(archive_path: Path, photos: dict[str, str], folder: Path) -> tuple[dict[str, str], list[Path]]:
    """Put the photos in the media folder. Return where each one is now, and which files are new. Blocking."""
    moved: dict[str, str] = {}
    written: list[Path] = []
    try:
        folder.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(archive_path) as archive:
            for ref, name in photos.items():
                # Never a folder from the file: only the last part of the old name counts.
                old = PurePosixPath(ref.replace("\\", "/")).name.lstrip(".") or PurePosixPath(name).name
                stem = "".join(c if c.isalnum() or c in " -_.()" else "_" for c in Path(old).stem)[:100] or "foto"
                suffix = PurePosixPath(name).suffix.lower()
                with tempfile.NamedTemporaryFile(dir=folder, prefix=".harvestino-", delete=False) as temporary:
                    new = Path(temporary.name)
                    written.append(new)
                    with archive.open(name) as source:
                        shutil.copyfileobj(source, temporary, CHUNK)
                new.chmod(0o644)
                number = 1
                target = folder / f"{stem}{suffix}"
                while target.exists() and not _same(target, new):
                    number += 1
                    target = folder / f"{stem}-{number}{suffix}"
                written.remove(new)
                if target.exists():
                    new.unlink()
                else:
                    new.rename(target)
                    written.append(target)
                moved[ref] = f"{LOCAL_REF}local/{folder.name}/{target.name}"
    except (OSError, zipfile.BadZipFile, KeyError, RuntimeError, NotImplementedError) as err:
        _remove(written)
        raise BackupError("photos_failed" if isinstance(err, OSError) else "damaged") from err
    return moved, written


def _remove(files: list[Path]) -> None:
    """Remove files. Blocking."""
    for path in files:
        with suppress(OSError):
            path.unlink()


async def _async_write(data: MoestuinData, parts: dict[str, Any]) -> None:
    await data.garden.async_replace(parts["garden"])
    await data.trays.async_replace(parts["microgreens"])
    await data.year_plans.async_replace(parts["year_plan"])


async def _async_load(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    try:
        return await hass.config_entries.async_setup(entry.entry_id)
    except OperationNotAllowed:
        return False


async def _async_swap(hass: HomeAssistant, entry: ConfigEntry, parts: dict[str, Any]) -> None:
    """Put another garden in the place of this one, and keep this one to go back to."""
    data: MoestuinData = entry.runtime_data
    before: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
    # The user is looking at the sidebar app: keep it there while everything loads again.
    hass.data[KEEP_PANEL] = True
    try:
        try:
            unloaded = await hass.config_entries.async_unload(entry.entry_id)
        except OperationNotAllowed:
            unloaded = False
        if not unloaded:
            raise BackupError("failed")
        # Only now: until here someone could still change the garden.
        old = {"created": dt_util.utcnow().isoformat(), **_parts(data)}
        try:
            await before.async_save(old)
            await _async_write(data, parts)
            works = await _async_load(hass, entry)
        except Exception:
            _LOGGER.exception("Could not put the garden back")
            works = False
        if not works:
            if entry.state is not ConfigEntryState.NOT_LOADED:
                await hass.config_entries.async_unload(entry.entry_id)
            await _async_write(data, old)
            if not await _async_load(hass, entry):
                async_remove_app_panel(hass)
            raise BackupError("failed")
    finally:
        hass.data.pop(KEEP_PANEL, None)


# ---------- download and upload ----------


class BackupView(HomeAssistantView):
    """Download a backup, or upload one to look at. Putting it back is a second step."""

    url = URL
    name = "api:moestuin:backup"

    @require_admin
    async def get(self, request: web.Request) -> web.StreamResponse:
        """Send the garden as a zip file."""
        hass = request.app[KEY_HASS]
        try:
            data: MoestuinData = _loaded_entry(hass).runtime_data
        except BackupError as err:
            return self.json({"code": err.code}, 404)
        now = dt_util.now()
        contents = {
            "app": APP,
            "format": FORMAT,
            "version": hass.data.get(f"{DOMAIN}_version", "0"),
            "created": now.isoformat(),
            **_parts(data),
        }
        run = hass.async_add_executor_job
        folder = Path(await run(tempfile.mkdtemp, "", "harvestino-"))
        try:
            target = folder / "backup.zip"
            await run(_write_backup, target, contents, dict(hass.config.media_dirs))
            response = web.StreamResponse(
                headers={
                    "Content-Type": "application/zip",
                    "Content-Disposition": f'attachment; filename="harvestino-{now.date().isoformat()}.zip"',
                    "Content-Length": str((await run(target.stat)).st_size),
                    "Cache-Control": "no-store",
                }
            )
            await response.prepare(request)
            file = await run(target.open, "rb")
            try:
                while chunk := await run(file.read, CHUNK):
                    await response.write(chunk)
            finally:
                await run(file.close)
            await response.write_eof()
            return response
        finally:
            await run(shutil.rmtree, folder, True)

    @require_admin
    async def post(self, request: web.Request) -> web.Response:
        """Look at a backup and tell what is in it. The garden does not change yet."""
        hass = request.app[KEY_HASS]
        run = hass.async_add_executor_job
        folder = Path(await run(tempfile.mkdtemp, "", "harvestino-"))
        kept = False
        try:
            data: MoestuinData = _loaded_entry(hass).runtime_data
            path = folder / "backup.zip"
            file = await run(path.open, "wb")
            size = 0
            try:
                async for chunk in request.content.iter_chunked(CHUNK):
                    size += len(chunk)
                    if size > MAX_FILE:
                        raise BackupError("too_large")
                    await run(file.write, chunk)
            finally:
                await run(file.close)
            contents = await run(_read_backup, path)
            parts = {part: contents[part] for part in PARTS}
            try:
                await _async_try_out(hass, data, parts)
            except Exception as err:  # anything can be wrong with a file from outside
                _LOGGER.warning("This backup cannot be put back: %r", err)
                newer = _is_newer(contents.get("version"), hass.data.get(f"{DOMAIN}_version", "0"))
                raise BackupError("newer" if newer else "damaged") from err
            upload = Upload(uuid.uuid4().hex, folder, contents)
            await _async_keep(hass, upload)
            kept = True
            refs = set(_photo_refs(parts))
            return self.json(
                {
                    "backup_id": upload.id,
                    "created": str(contents.get("created") or "")[:40] or None,
                    "counts": _counts(parts),
                    "photos": len(refs & contents["photos"].keys()),
                    "photos_missing": len(refs - contents["photos"].keys()),
                }
            )
        except BackupError as err:
            return self.json({"code": err.code}, 400)
        except OSError as err:
            _LOGGER.error("Could not store the uploaded backup: %s", err)
            return self.json({"code": "failed"}, 500)
        finally:
            if not kept:
                await run(shutil.rmtree, folder, True)


async def _async_keep(hass: HomeAssistant, upload: Upload | None) -> None:
    """Remember the last upload only, and not for long."""
    state: State = hass.data[DATA]
    old, state.upload = state.upload, upload
    if state.forget:
        state.forget()
        state.forget = None
    if old:
        await hass.async_add_executor_job(shutil.rmtree, old.folder, True)

    async def forget(_now: Any) -> None:
        state.forget = None
        if state.upload is upload:
            await _async_keep(hass, None)

    if upload:
        state.forget = async_call_later(hass, KEEP_UPLOAD, forget)


# ---------- websocket ----------


@websocket_api.websocket_command({vol.Required("type"): "moestuin/backup"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_info(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Tell whether there is an earlier garden to go back to."""
    old = await Store[dict[str, Any]](hass, STORAGE_VERSION, STORAGE_KEY).async_load()
    connection.send_result(
        msg["id"], {"previous": {"created": old["created"], "counts": _counts(old)} if old else None}
    )


@websocket_api.websocket_command({vol.Required("type"): "moestuin/backup/restore", vol.Required("backup_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_restore(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Replace the garden by the uploaded backup."""
    state: State = hass.data[DATA]
    written: list[Path] = []
    async with state.lock:
        try:
            upload = state.upload
            if upload is None or upload.id != msg["backup_id"]:
                raise BackupError("expired")
            entry = _loaded_entry(hass)
            parts = {part: upload.contents[part] for part in PARTS}
            if (photos := upload.contents["photos"]) and (media := hass.config.media_dirs.get("local")):
                moved, written = await hass.async_add_executor_job(
                    _put_photos, upload.folder / "backup.zip", photos, Path(media) / MEDIA_FOLDER
                )
                parts = _with_photos(parts, moved)
            await _async_swap(hass, entry, parts)
        except BackupError as err:
            await hass.async_add_executor_job(_remove, written)
            connection.send_error(msg["id"], err.code, f"Could not put the backup back: {err.code}")
            return
        await _async_keep(hass, None)
    connection.send_result(msg["id"], {"counts": _counts(parts)})


@websocket_api.websocket_command({vol.Required("type"): "moestuin/backup/undo"})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_undo(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Go back to the garden from before the last backup was put back. Doing it twice changes nothing."""
    async with hass.data[DATA].lock:
        try:
            old = await Store[dict[str, Any]](hass, STORAGE_VERSION, STORAGE_KEY).async_load()
            if not old:
                raise BackupError("expired")
            parts = {part: old[part] for part in PARTS}
            await _async_swap(hass, _loaded_entry(hass), parts)
        except BackupError as err:
            connection.send_error(msg["id"], err.code, f"Could not go back: {err.code}")
            return
    connection.send_result(msg["id"], {"counts": _counts(parts)})
