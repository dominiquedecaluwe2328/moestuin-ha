"""Microgreens and sprouts: grown indoors on a tray, all year round.

Separate from the garden: they have no season, no bed and no weather, only a short
schedule in days (dark, light, harvest) that starts when a tray is sown.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import asdict, dataclass, replace
from datetime import date, timedelta
from pathlib import Path
from typing import Any
import uuid

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, ServiceCall, ServiceResponse, SupportsResponse, callback
from homeassistant.exceptions import ServiceValidationError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import ATTR_AMOUNT, ATTR_CROP, ATTR_DATE, DEFAULT_LANGUAGE, DOMAIN, LANGUAGES
from .i18n import Translations, load_data, pick

DATA_FILE = Path(__file__).parent / "data" / "microgreens.json"
STORAGE_VERSION = 1
STORAGE_KEY = f"{DOMAIN}.microgreens"
KEEP_HARVESTED = 100  # trays to remember

STAGE_DARK = "dark"
STAGE_LIGHT = "light"
STAGE_READY = "ready"
STAGE_LATE = "late"  # past its best, harvest now
STAGE_HARVESTED = "harvested"

SERVICE_START = "start_microgreens"
SERVICE_HARVEST = "harvest_microgreens"
SERVICE_DELETE = "delete_microgreens"
ATTR_TRAY = "tray"

START_SCHEMA = vol.Schema({vol.Required(ATTR_CROP): cv.string, vol.Optional(ATTR_DATE): cv.date})
HARVEST_SCHEMA = vol.Schema(
    {
        vol.Required(ATTR_TRAY): cv.string,
        vol.Optional(ATTR_DATE): cv.date,
        vol.Optional(ATTR_AMOUNT): vol.All(vol.Coerce(float), vol.Range(min=0)),
    }
)
DELETE_SCHEMA = vol.Schema({vol.Required(ATTR_TRAY): cv.string})

TEXTS = {
    "nl": {
        "sown": "Kiemgroenten gezaaid: {name}",
        "light": "Kiemgroenten in het licht zetten: {name}",
        "harvest": "Kiemgroenten oogsten: {name}",
        "harvested": "Kiemgroenten geoogst: {name}",
        "notify_light": "Je kiemgroenten mogen vandaag in het licht: {names}.",
        "notify_harvest": "Je kiemgroenten zijn klaar om te oogsten: {names}.",
    },
    "en": {
        "sown": "Microgreens sown: {name}",
        "light": "Move microgreens into the light: {name}",
        "harvest": "Harvest microgreens: {name}",
        "harvested": "Microgreens harvested: {name}",
        "notify_light": "Your microgreens can go into the light today: {names}.",
        "notify_harvest": "Your microgreens are ready to harvest: {names}.",
    },
    "fr": {
        "sown": "Micropousses semées : {name}",
        "light": "Mettre les micropousses à la lumière : {name}",
        "harvest": "Récolter les micropousses : {name}",
        "harvested": "Micropousses récoltées : {name}",
        "notify_light": "Vos micropousses peuvent aller à la lumière aujourd'hui : {names}.",
        "notify_harvest": "Vos micropousses sont prêtes à récolter : {names}.",
    },
    "de": {
        "sown": "Microgreens gesät: {name}",
        "light": "Microgreens ins Licht stellen: {name}",
        "harvest": "Microgreens ernten: {name}",
        "harvested": "Microgreens geerntet: {name}",
        "notify_light": "Deine Microgreens können heute ins Licht: {names}.",
        "notify_harvest": "Deine Microgreens sind erntereif: {names}.",
    },
    "it": {
        "sown": "Microgreens seminati: {name}",
        "light": "Metti alla luce i microgreens: {name}",
        "harvest": "Raccogli i microgreens: {name}",
        "harvested": "Microgreens raccolti: {name}",
        "notify_light": "Oggi i tuoi microgreens possono andare alla luce: {names}.",
        "notify_harvest": "I tuoi microgreens sono pronti da raccogliere: {names}.",
    },
    "pl": {
        "sown": "Wysiano mikroliście: {name}",
        "light": "Przestaw mikroliście na światło: {name}",
        "harvest": "Zbierz mikroliście: {name}",
        "harvested": "Zebrano mikroliście: {name}",
        "notify_light": "Twoje mikroliście mogą dziś trafić na światło: {names}.",
        "notify_harvest": "Twoje mikroliście są gotowe do zbioru: {names}.",
    },
    "pt": {
        "sown": "Microverdes semeados: {name}",
        "light": "Pôr os microverdes à luz: {name}",
        "harvest": "Colher os microverdes: {name}",
        "harvested": "Microverdes colhidos: {name}",
        "notify_light": "Os seus microverdes já podem ir para a luz hoje: {names}.",
        "notify_harvest": "Os seus microverdes estão prontos a colher: {names}.",
    },
    "es": {
        "sown": "Microbrotes sembrados: {name}",
        "light": "Pasar los microbrotes a la luz: {name}",
        "harvest": "Cosechar microbrotes: {name}",
        "harvested": "Microbrotes cosechados: {name}",
        "notify_light": "Hoy tus microbrotes pueden pasar a la luz: {names}.",
        "notify_harvest": "Tus microbrotes están listos para cosechar: {names}.",
    },
    "gl": {
        "sown": "Microbrotes sementados: {name}",
        "light": "Pasar os microbrotes á luz: {name}",
        "harvest": "Colleitar microbrotes: {name}",
        "harvested": "Microbrotes colleitados: {name}",
        "notify_light": "Hoxe os teus microbrotes poden pasar á luz: {names}.",
        "notify_harvest": "Os teus microbrotes están listos para colleitar: {names}.",
    },
}


def _text(language: str, key: str, **values: str) -> str:
    return TEXTS.get(language, TEXTS["en"])[key].format(**values)


@dataclass(frozen=True, slots=True)
class Microgreen:
    """One kind of microgreen or sprout."""

    id: str
    name: dict[str, str]
    latin: str
    level: str  # easy, medium, hard
    method: str  # tray (cut above the tray) or sprouter (rinse, eat whole)
    soak_hours: tuple[int, int] | None
    dark_days: int | None  # None: stays in the dark until harvest; 0: light from the start
    harvest_days: tuple[int, int]  # days after sowing
    seed_g: int  # for a tray of 20 x 30 cm
    temp_c: tuple[int, int]
    special: bool  # less common
    regrow: bool  # grows back once after cutting
    aliases: tuple[str, ...]
    tips: dict[str, dict[str, str]]  # grow, taste, dishes and sometimes caution

    def describe(self, language: str) -> dict[str, Any]:
        """Return everything the card shows, in one language."""
        return {
            **{key: getattr(self, key) for key in self.__slots__},
            "name": pick(self.name, language),
            "tips": {key: pick(value, language) for key, value in self.tips.items()},
            "search": " ".join([*self.name.values(), *self.aliases, self.latin]).casefold(),
        }


class MicrogreenDatabase:
    """The built-in list of microgreens."""

    def __init__(self, items: list[Microgreen]) -> None:
        """Initialize the list."""
        self._items = {item.id: item for item in items}

    @classmethod
    def load(cls, path: Path = DATA_FILE, language: str | None = None) -> MicrogreenDatabase:
        """Load the list from disk. Blocking: run it in the executor."""
        raw = load_data(path, Translations.load(language) if language else None)["microgreens"]
        pairs = ("soak_hours", "harvest_days", "temp_c", "aliases")
        return cls([Microgreen(**{k: tuple(v) if k in pairs and v is not None else v for k, v in item.items()}) for item in raw])

    @property
    def items(self) -> list[Microgreen]:
        """Return all microgreens."""
        return list(self._items.values())

    def get(self, microgreen_id: str) -> Microgreen | None:
        """Return one microgreen by id."""
        return self._items.get(microgreen_id)

    def find(self, name: str) -> Microgreen | None:
        """Find a microgreen by id, name in any language or alias."""
        wanted = name.strip().casefold()
        return self._items.get(wanted) or next(
            (m for m in self._items.values() if wanted in {n.casefold() for n in (*m.name.values(), *m.aliases)}), None
        )


@dataclass(frozen=True, slots=True)
class Tray:
    """A tray the user has sown."""

    id: str
    crop_id: str
    sown_on: str
    harvested_on: str | None = None
    amount_g: float | None = None

    @property
    def sown(self) -> date:
        """Return the sowing date."""
        return date.fromisoformat(self.sown_on)

    def light_on(self, crop: Microgreen) -> date | None:
        """Return when the tray goes from the dark into the light, if it does."""
        return self.sown + timedelta(days=crop.dark_days) if crop.dark_days else None

    def ready_from(self, crop: Microgreen) -> date:
        """Return the first day to harvest."""
        return self.sown + timedelta(days=crop.harvest_days[0])

    def ready_until(self, crop: Microgreen) -> date:
        """Return the last good day to harvest."""
        return self.sown + timedelta(days=crop.harvest_days[1])

    def stage(self, crop: Microgreen, today: date) -> str:
        """Return where the tray is in its schedule."""
        if self.harvested_on:
            return STAGE_HARVESTED
        if today > self.ready_until(crop):
            return STAGE_LATE
        if today >= self.ready_from(crop):
            return STAGE_READY
        light = self.light_on(crop)
        if crop.dark_days is None or (light and today < light):
            return STAGE_DARK
        return STAGE_LIGHT

    def as_attributes(self, crop: Microgreen, language: str, today: date) -> dict[str, Any]:
        """Return the tray for the dashboard."""
        light = self.light_on(crop)
        return {
            **asdict(self),
            "name": pick(crop.name, language),
            "method": crop.method,
            "stage": self.stage(crop, today),
            "day": max(0, (today - self.sown).days),
            "dark_days": crop.dark_days,
            "harvest_days": list(crop.harvest_days),
            "light_on": light.isoformat() if light else None,
            "ready_from": self.ready_from(crop).isoformat(),
            "ready_until": self.ready_until(crop).isoformat(),
        }


class Trays:
    """The user's trays, persisted with a Store of their own."""

    def __init__(self, hass: HomeAssistant, crops: MicrogreenDatabase) -> None:
        """Initialize."""
        self.crops = crops
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self._trays: dict[str, Tray] = {}
        self._listeners: list[Callable[[], None]] = []

    async def async_load(self) -> None:
        """Load the trays from storage."""
        self.fill(await self._store.async_load() or {})

    def fill(self, data: dict[str, Any]) -> None:
        """Take over the trays as they were stored, or as they are in a backup. Does not save them."""
        self._trays = {item["id"]: Tray(**item) for item in data.get("trays", [])}

    def _pairs(self) -> list[tuple[Tray, Microgreen]]:
        return [(tray, crop) for tray in self._trays.values() if (crop := self.crops.get(tray.crop_id))]

    @property
    def growing(self) -> list[tuple[Tray, Microgreen]]:
        """Return the trays that are not harvested yet, the first to harvest first."""
        pairs = [pair for pair in self._pairs() if not pair[0].harvested_on]
        return sorted(pairs, key=lambda pair: pair[0].ready_from(pair[1]))

    @property
    def harvested(self) -> list[tuple[Tray, Microgreen]]:
        """Return the harvested trays, newest first."""
        pairs = [pair for pair in self._pairs() if pair[0].harvested_on]
        return sorted(pairs, key=lambda pair: pair[0].harvested_on or "", reverse=True)

    def get(self, tray_id: str) -> Tray | None:
        """Return one tray by id."""
        return self._trays.get(tray_id)

    def find_growing(self, ref: str) -> Tray | None:
        """Find a tray by id, or the first one to harvest by the name of what grows in it."""
        if tray := self.get(ref):
            return tray
        crop = self.crops.find(ref)
        return next((tray for tray, grown in self.growing if grown is crop), None)

    async def async_start(self, crop: Microgreen, day: date) -> Tray:
        """Add a tray that was sown on a day."""
        tray = Tray(id=uuid.uuid4().hex[:12], crop_id=crop.id, sown_on=day.isoformat())
        self._trays[tray.id] = tray
        await self._async_save()
        return tray

    async def async_harvest(self, tray: Tray, day: date, amount_g: float | None) -> Tray:
        """Mark a tray as harvested."""
        tray = replace(tray, harvested_on=day.isoformat(), amount_g=amount_g)
        self._trays[tray.id] = tray
        for old, _crop in self.harvested[KEEP_HARVESTED:]:
            del self._trays[old.id]
        await self._async_save()
        return tray

    async def async_delete(self, tray: Tray) -> None:
        """Remove a tray."""
        self._trays.pop(tray.id, None)
        await self._async_save()

    @callback
    def async_add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call the listener whenever a tray changes."""
        self._listeners.append(listener)
        return lambda: self._listeners.remove(listener)

    def as_stored(self) -> dict[str, Any]:
        """Return all trays, as they are stored and as they go in a backup."""
        return {"trays": [asdict(tray) for tray in self._trays.values()]}

    async def async_replace(self, data: dict[str, Any]) -> None:
        """Store other trays instead of these. They are there once Harvestino loads again."""
        await self._store.async_save(data)

    async def _async_save(self) -> None:
        await self._store.async_save(self.as_stored())
        for listener in list(self._listeners):
            listener()

    # ---------- messages and calendar ----------

    def messages(self, today: date, language: str) -> list[str]:
        """Return what to do today: only on the day itself, so never the same message twice."""
        light = [pick(crop.name, language) for tray, crop in self.growing if tray.light_on(crop) == today]
        ready = [pick(crop.name, language) for tray, crop in self.growing if tray.ready_from(crop) == today]
        return [
            _text(language, key, names=", ".join(dict.fromkeys(names)))
            for key, names in (("notify_light", light), ("notify_harvest", ready))
            if names
        ]

    def events(self, language: str) -> list[tuple[date, str, str]]:
        """Return (day, summary, unique id) of everything done and planned."""
        found: list[tuple[date, str, str]] = []
        for tray, crop in self._pairs():
            days = [("sown", tray.sown)]
            if tray.harvested_on:
                days.append(("harvested", date.fromisoformat(tray.harvested_on)))
            else:
                if light := tray.light_on(crop):
                    days.append(("light", light))
                days.append(("harvest", tray.ready_from(crop)))
            found.extend((day, _text(language, key, name=pick(crop.name, language)), f"{tray.id}-{key}") for key, day in days)
        return found


# ---------- actions ----------


def _error(key: str, **placeholders: str) -> ServiceValidationError:
    return ServiceValidationError(
        translation_domain=DOMAIN, translation_key=key, translation_placeholders=placeholders or None
    )


@callback
def async_register_microgreens(hass: HomeAssistant, loaded: Callable[[], Any]) -> None:
    """Register the actions and the websocket command."""

    def day_of(call: ServiceCall) -> date:
        today = dt_util.now().date()
        day = call.data.get(ATTR_DATE) or today
        if day > today:
            raise _error("microgreens_future")
        return day

    def tray_of(call: ServiceCall) -> Tray:
        if (tray := loaded().trays.find_growing(call.data[ATTR_TRAY])) is None:
            raise _error("tray_not_found")
        return tray

    def described(tray: Tray) -> ServiceResponse:
        data = loaded()
        return tray.as_attributes(data.trays.crops.get(tray.crop_id), data.language, dt_util.now().date())

    async def start(call: ServiceCall) -> ServiceResponse:
        trays: Trays = loaded().trays
        if (crop := trays.crops.find(call.data[ATTR_CROP])) is None:
            raise _error("microgreen_unknown", crop=call.data[ATTR_CROP])
        return described(await trays.async_start(crop, day_of(call)))

    async def harvest(call: ServiceCall) -> ServiceResponse:
        tray, day = tray_of(call), day_of(call)
        if day < tray.sown:
            raise _error("microgreens_too_early")
        return described(await loaded().trays.async_harvest(tray, day, call.data.get(ATTR_AMOUNT)))

    async def delete(call: ServiceCall) -> None:
        await loaded().trays.async_delete(tray_of(call))

    hass.services.async_register(
        DOMAIN, SERVICE_START, start, schema=START_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(
        DOMAIN, SERVICE_HARVEST, harvest, schema=HARVEST_SCHEMA, supports_response=SupportsResponse.OPTIONAL
    )
    hass.services.async_register(DOMAIN, SERVICE_DELETE, delete, schema=DELETE_SCHEMA)
    websocket_api.async_register_command(hass, ws_microgreens)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "moestuin/microgreens/list",
        vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES),
    }
)
@callback
def ws_microgreens(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the list of microgreens."""
    entry = next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)
    if entry is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
        return
    data = entry.runtime_data
    items = [
        {**crop.describe(msg["language"]), "shop_url": data.shop_url(pick(crop.name, msg["language"]))}
        for crop in data.trays.crops.items
    ]
    connection.send_result(msg["id"], {"microgreens": items})
