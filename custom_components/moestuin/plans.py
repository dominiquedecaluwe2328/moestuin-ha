"""What is free and what comes with Harvestino Plus.

The split is the same as on the website (shared/src/plans.ts in moestuin-plus). Without an
account Harvestino is free; someone with Plus links the account in the settings. As long as
PLUS_URL is empty there is no Plus to get, and nothing is limited.
"""

from __future__ import annotations

from datetime import datetime, timedelta
import logging
from typing import TYPE_CHECKING, Any, Final

import aiohttp
import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from . import const
from .const import DOMAIN, NAME

if TYPE_CHECKING:
    from .garden import Garden

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY: Final = f"{DOMAIN}.account"
STORAGE_VERSION: Final = 1
REFRESH_INTERVAL: Final = timedelta(hours=24)
# Plus keeps working this long when the server cannot be reached.
OFFLINE_DAYS: Final = 30
ADS_INTERVAL: Final = timedelta(hours=6)
TIMEOUT: Final = aiohttp.ClientTimeout(total=15)

# So many plants can grow in the free version at the same time. Harvested plants do not count.
FREE_PLANTS: Final = 10

PLUS: Final = "plus"
YEAR_PLAN: Final = "year_plan"
WEATHER_HISTORY: Final = "weather_history"
PHOTOS: Final = "photos"
FEATURES: Final = [YEAR_PLAN, WEATHER_HISTORY, PHOTOS]

ERR_PLUS_NEEDED: Final = "plus_needed"

TEXTS: Final[dict[str, dict[str, str]]] = {
    "nl": {
        "full": "Gratis heb je plek voor {limit} planten. Haal een plant weg, vink een geoogste plant af of neem Harvestino Plus.",
        "too_many": "Dit zijn {count} planten en je hebt nog plek voor {left}. Laat er een paar weg of neem Harvestino Plus.",
        "left_out": "Gratis heb je plek voor {limit} planten. Deze passen er niet meer bij: {crops}.",
        "year_plan": "Het jaarplan hoort bij Harvestino Plus.",
        "weather_history": "Het weer van de afgelopen tien jaar hoort bij Harvestino Plus.",
        "photos": "Foto's bij je planten horen bij Harvestino Plus.",
    },
    "en": {
        "full": "The free version has room for {limit} plants. Remove a plant, tick off a harvested one or get Harvestino Plus.",
        "too_many": "These are {count} plants and you have room for {left} more. Leave some out or get Harvestino Plus.",
        "left_out": "The free version has room for {limit} plants. These no longer fit: {crops}.",
        "year_plan": "The year plan is part of Harvestino Plus.",
        "weather_history": "The weather of the past ten years is part of Harvestino Plus.",
        "photos": "Photos of your plants are part of Harvestino Plus.",
    },
    "fr": {
        "full": "La version gratuite permet {limit} plantes. Retirez une plante, cochez une plante récoltée ou prenez Harvestino Plus.",
        "too_many": "Cela fait {count} plantes et il vous reste {left} places. Retirez-en quelques-unes ou prenez Harvestino Plus.",
        "left_out": "La version gratuite permet {limit} plantes. Celles-ci n'ont plus de place : {crops}.",
        "year_plan": "Le plan annuel fait partie de Harvestino Plus.",
        "weather_history": "La météo des dix dernières années fait partie de Harvestino Plus.",
        "photos": "Les photos de vos plantes font partie de Harvestino Plus.",
    },
    "de": {
        "full": "Kostenlos hast du Platz für {limit} Pflanzen. Entferne eine Pflanze, hake eine geerntete ab oder hol dir Harvestino Plus.",
        "too_many": "Das sind {count} Pflanzen und du hast noch Platz für {left}. Lass ein paar weg oder hol dir Harvestino Plus.",
        "left_out": "Kostenlos hast du Platz für {limit} Pflanzen. Diese passen nicht mehr dazu: {crops}.",
        "year_plan": "Der Jahresplan gehört zu Harvestino Plus.",
        "weather_history": "Das Wetter der letzten zehn Jahre gehört zu Harvestino Plus.",
        "photos": "Fotos deiner Pflanzen gehören zu Harvestino Plus.",
    },
    "it": {
        "full": "La versione gratuita ha posto per {limit} piante. Togli una pianta, spunta quella già raccolta o passa a Harvestino Plus.",
        "too_many": "Queste sono {count} piante e hai ancora posto per {left}. Lasciane fuori qualcuna o passa a Harvestino Plus.",
        "left_out": "La versione gratuita ha posto per {limit} piante. Queste non ci stanno più: {crops}.",
        "year_plan": "Il piano annuale fa parte di Harvestino Plus.",
        "weather_history": "Il meteo degli ultimi dieci anni fa parte di Harvestino Plus.",
        "photos": "Le foto delle tue piante fanno parte di Harvestino Plus.",
    },
    "pl": {
        "full": "Wersja bezpłatna mieści {limit} roślin. Usuń roślinę, odhacz zebraną albo wybierz Harvestino Plus.",
        "too_many": "Liczba tych roślin: {count}, a wolnych miejsc: {left}. Pomiń kilka albo wybierz Harvestino Plus.",
        "left_out": "Wersja bezpłatna mieści {limit} roślin. Te już się nie mieszczą: {crops}.",
        "year_plan": "Plan roczny jest częścią Harvestino Plus.",
        "weather_history": "Pogoda z ostatnich dziesięciu lat jest częścią Harvestino Plus.",
        "photos": "Zdjęcia Twoich roślin są częścią Harvestino Plus.",
    },
    "pt": {
        "full": "A versão gratuita tem lugar para {limit} plantas. Retire uma planta, assinale uma já colhida ou adira ao Harvestino Plus.",
        "too_many": "São {count} plantas e ainda tem lugar para {left}. Deixe algumas de fora ou adira ao Harvestino Plus.",
        "left_out": "A versão gratuita tem lugar para {limit} plantas. Estas já não cabem: {crops}.",
        "year_plan": "O plano anual faz parte do Harvestino Plus.",
        "weather_history": "O tempo dos últimos dez anos faz parte do Harvestino Plus.",
        "photos": "As fotos das suas plantas fazem parte do Harvestino Plus.",
    },
    "es": {
        "full": "La versión gratuita admite {limit} plantas. Quita una planta, marca una ya cosechada o consigue Harvestino Plus.",
        "too_many": "Son {count} plantas y te queda sitio para {left} más. Deja alguna fuera o consigue Harvestino Plus.",
        "left_out": "La versión gratuita admite {limit} plantas. Ya no caben estas: {crops}.",
        "year_plan": "El plan anual es parte de Harvestino Plus.",
        "weather_history": "El tiempo de los últimos diez años es parte de Harvestino Plus.",
        "photos": "Las fotos de tus plantas son parte de Harvestino Plus.",
    },
    "gl": {
        "full": "A versión de balde admite {limit} plantas. Quita unha planta, marca unha xa colleitada ou consegue Harvestino Plus.",
        "too_many": "Son {count} plantas e quédache sitio para {left} máis. Deixa algunha fóra ou consegue Harvestino Plus.",
        "left_out": "A versión de balde admite {limit} plantas. Xa non caben estas: {crops}.",
        "year_plan": "O plan anual é parte de Harvestino Plus.",
        "weather_history": "O tempo dos últimos dez anos é parte de Harvestino Plus.",
        "photos": "As fotos das túas plantas son parte de Harvestino Plus.",
    },
}


class PlusNeeded(ServiceValidationError):
    """The free version stops here. The message is in the language of the garden, so it can be shown or spoken."""


class AccountError(HomeAssistantError):
    """The server refused; the code says why, for the settings form."""

    def __init__(self, code: str) -> None:
        """Remember the code."""
        super().__init__(code)
        self.code = code


class Account:
    """The Harvestino account that is linked to this Home Assistant, if any."""

    def __init__(self, hass: HomeAssistant) -> None:
        """Set up without an account."""
        self._hass = hass
        # Private: the file holds the key to the account.
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, STORAGE_KEY, private=True)
        self._token: str | None = None
        self.email: str | None = None
        self._plan: str | None = None
        self._checked: datetime | None = None
        self._ads: tuple[str, datetime, list[dict[str, str]]] | None = None

    async def async_load(self) -> None:
        """Load the linked account."""
        if data := await self._store.async_load():
            self._set(data["token"], data["email"], data["plan"], dt_util.parse_datetime(data["checked"]))

    def _set(self, token: str | None, email: str | None, plan: str | None, checked: datetime | None) -> None:
        self._token, self.email, self._plan, self._checked = token, email, plan, checked

    async def _async_save(self) -> None:
        if self._token is None or self._checked is None:
            await self._store.async_remove()
            return
        await self._store.async_save(
            {"token": self._token, "email": self.email, "plan": self._plan, "checked": self._checked.isoformat()}
        )

    @property
    def linked(self) -> bool:
        """Return whether an account is linked."""
        return self._token is not None

    @property
    def limited(self) -> bool:
        """Return whether the limits of the free version apply."""
        if not const.PLUS_URL:
            return False
        return (
            self._plan != PLUS
            or self._checked is None
            or dt_util.utcnow() - self._checked > timedelta(days=OFFLINE_DAYS)
        )

    # ---------- limits ----------

    def room(self, garden: Garden) -> int | None:
        """Return how many plants can be added. None means as many as you like."""
        return max(0, FREE_PLANTS - len(garden.growing)) if self.limited else None

    def check_room(self, garden: Garden, language: str, count: int = 1) -> None:
        """Raise when this many plants do not fit."""
        room = self.room(garden)
        if room is None or count <= room:
            return
        text = TEXTS[language]
        if room and count > 1:
            raise PlusNeeded(text["too_many"].format(count=count, left=room))
        raise PlusNeeded(text["full"].format(limit=FREE_PLANTS))

    def require(self, feature: str, language: str) -> None:
        """Raise when a feature is only for Plus."""
        if self.limited:
            raise PlusNeeded(TEXTS[language][feature])

    # ---------- server ----------

    async def _async_call(
        self, method: str, path: str, body: dict[str, Any] | None = None, *, known: bool = True
    ) -> dict[str, Any]:
        headers = {"Authorization": f"Bearer {self._token}"} if known and self._token else {}
        try:
            async with async_get_clientsession(self._hass).request(
                method, f"{const.PLUS_URL.rstrip('/')}{path}", json=body, headers=headers, timeout=TIMEOUT
            ) as response:
                if response.status == 204:
                    return {}
                try:
                    answer = await response.json(content_type=None)
                except ValueError:
                    answer = None
                if response.status == 200 and isinstance(answer, dict):
                    return answer
                error = answer.get("error") if isinstance(answer, dict) else None
                raise AccountError(str(error or ("unauthorized" if response.status == 401 else "cannot_connect")))
        except (aiohttp.ClientError, TimeoutError) as err:
            raise AccountError("cannot_connect") from err

    async def async_request_code(self, email: str, language: str) -> None:
        """Have a login code sent by email."""
        await self._async_call("POST", "/v1/auth/request", {"email": email, "language": language})

    async def async_link(self, email: str, code: str) -> None:
        """Link the account with the code from the email."""
        answer = await self._async_call("POST", "/v1/auth/verify", {"email": email, "code": code, "device": NAME})
        try:
            token, user = str(answer["token"]), answer["user"]
            self._set(token, str(user["email"]), str(user["plan"]), dt_util.utcnow())
        except (KeyError, TypeError) as err:
            raise AccountError("cannot_connect") from err
        await self._async_save()

    async def async_unlink(self) -> None:
        """Forget the account. The garden stays as it is."""
        if self.linked:
            try:
                await self._async_call("POST", "/v1/auth/logout")
            except AccountError as err:
                _LOGGER.debug("The server did not hear about the log out: %s", err)
        self._set(None, None, None, None)
        await self._async_save()

    async def async_refresh(self, _now: datetime | None = None) -> None:
        """Ask the server whether this account has Plus."""
        if not const.PLUS_URL or not self.linked:
            return
        try:
            answer = await self._async_call("GET", "/v1/me")
            plan = str(answer["user"]["plan"])
        except AccountError as err:
            if err.code != "unauthorized":
                _LOGGER.debug("Could not check the Harvestino account: %s", err)
                return
            _LOGGER.warning("The Harvestino account is no longer linked; link it again in the settings")
            self._set(None, None, None, None)
        except (KeyError, TypeError):
            return
        else:
            self._plan, self._checked = plan, dt_util.utcnow()
        await self._async_save()

    async def async_ad(self, language: str) -> dict[str, str] | None:
        """Return the advertisement of today. There is none with Plus, or when the server cannot be reached."""
        if not self.limited:
            return None
        now = dt_util.utcnow()
        if self._ads is None or self._ads[0] != language or now - self._ads[1] > ADS_INTERVAL:
            try:
                # Without the account: nobody needs to know who sees it.
                answer = await self._async_call("GET", f"/v1/ads?language={language}", known=False)
            except AccountError as err:
                _LOGGER.debug("Could not get the advertisements: %s", err)
                answer = {}
            self._ads = (language, now, _read_ads(answer.get("ads")))
        ads = self._ads[2]
        return ads[dt_util.now().toordinal() % len(ads)] if ads else None


def _read_ads(found: Any) -> list[dict[str, str]]:
    """Keep what can be shown: text and a normal link."""
    fields = ("sponsor", "title", "text", "url")
    return [
        {field: ad[field] for field in fields}
        for ad in (found if isinstance(found, list) else [])
        if isinstance(ad, dict)
        and all(isinstance(ad.get(field), str) and ad[field] for field in fields)
        and ad["url"].startswith("https://")
    ]


def fit_crops[T](beds: list[list[T]], room: int) -> tuple[list[list[T]], list[T]]:
    """Keep as many crops as there is room for, taking turns per bed. Returns what stays and what does not."""
    kept: list[list[T]] = [[] for _ in beds]
    dropped: list[T] = []
    for index in range(max((len(crops) for crops in beds), default=0)):
        for bed, crops in enumerate(beds):
            if index >= len(crops):
                continue
            if room > 0:
                kept[bed].append(crops[index])
                room -= 1
            else:
                dropped.append(crops[index])
    return kept, dropped


# ---------- websocket ----------


@callback
def async_register_plans(hass: HomeAssistant) -> None:
    """Register the commands with which the card checks a Plus feature before it starts, and asks for the advertisement."""
    websocket_api.async_register_command(hass, ws_check_feature)
    websocket_api.async_register_command(hass, ws_ad)


def _loaded(hass: HomeAssistant) -> ConfigEntry | None:
    return next((e for e in hass.config_entries.async_entries(DOMAIN) if e.state is ConfigEntryState.LOADED), None)


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/ad"})
@websocket_api.async_response
async def ws_ad(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Give the advertisement for under the garden. An empty garden has none."""
    entry = _loaded(hass)
    ad = None
    if entry is not None and (entry.runtime_data.garden.plants or entry.runtime_data.garden.beds):
        ad = await entry.runtime_data.account.async_ad(entry.runtime_data.language)
    connection.send_result(msg["id"], {"ad": ad})


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/check_feature", vol.Required("feature"): vol.In(FEATURES)}
)
@callback
def ws_check_feature(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Tell whether a feature can be used, with the explanation when it cannot."""
    entry = _loaded(hass)
    message = None
    if entry is not None:
        try:
            entry.runtime_data.account.require(msg["feature"], entry.runtime_data.language)
        except PlusNeeded as err:
            message = str(err)
    connection.send_result(msg["id"], {"allowed": message is None, "message": message})
