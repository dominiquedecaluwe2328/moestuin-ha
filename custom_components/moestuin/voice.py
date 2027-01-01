"""Talk to your garden: "Ik heb twee kilo tomaten geoogst" goes into the planting diary.

There are two ways in, and both end up in GardenVoice:
- Fixed sentences for Home Assistant's own voice assistant (Assist), in Dutch, English, German and French. These use the
  sentence trigger, the same one automations use, so nothing has to be copied to the
  config folder.
- An intent that an AI voice assistant can use as a tool, for any other wording.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, timedelta
import logging
from typing import Any

import voluptuous as vol

from homeassistant.core import CALLBACK_TYPE, Context, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError, ServiceValidationError
from homeassistant.helpers import config_validation as cv, intent
from homeassistant.helpers.script import ScriptRunResult
from homeassistant.helpers.trigger import async_initialize_triggers, async_validate_trigger_config
from homeassistant.util import dt as dt_util

from .climate import season_start, season_year
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    DOMAIN,
    HARVEST_UNITS,
    LOG_FERTILIZE,
    LOG_SET_OUT,
    LOG_WATER,
)
from .data import MoestuinConfigEntry, MoestuinData
from .garden import GardenPlant
from .texts import MONTHS
from .units import Units, in_kilos
from .voice_parser import FERTILIZE, HARVEST, PERIOD_WORDS, PLANT, SOW, WATER, Item, Parsed, PlantNames, Target, parse, tokenize
from .voice_words import LANGUAGES
from .plans import PlusNeeded
from .who import async_acting_as, async_check_may_change

_LOGGER = logging.getLogger(__name__)

INTENT_LOG = "MoestuinLog"
INTENT_DESCRIPTION = (
    "Records something the user did in their vegetable garden in the planting diary: "
    "harvesting, sowing, planting, feeding or watering a plant. Call it once per plant."
)
INTENT_ACTIONS = [
    ACTION_HARVEST, ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT, LOG_SET_OUT, LOG_FERTILIZE, LOG_WATER,
]
STARTS = (ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS, ACTION_PLANT_OUT, LOG_SET_OUT)

# Sentences in Home Assistant's template format. {what} and {rest} match any words; the
# whole sentence is then read by voice_parser.
_NL_DONE = (
    "(geoogst|geplukt|gerooid|gezaaid|voorgezaaid|ingezaaid|uitgezaaid|geplant|uitgeplant|gepoot"
    "|bemest|gemest|mest gegeven|water gegeven|gewaterd|begoten)"
)
_NL_DAY = (
    "(vandaag|gisteren|eergisteren|zonet|net|zojuist|(gister|gisteren|van)[ ](ochtend|morgen|middag|avond)"
    "|[afgelopen|vorige] (maandag|dinsdag|woensdag|donderdag|vrijdag|zaterdag|zondag|week))"
)
_NL_LOG = "[(de|het|mijn)] (moestuin|logboek|moestuinlogboek|oogstlogboek|plantagenda)"
_EN_DONE = (
    "(harvested|picked|dug up|sowed|sown|planted|planted out|transplanted|fertilized|fertilised|watered)"
)
_EN_DO = "(harvest|pick|sow|plant|plant out|fertilize|fertilise|water)"
_EN_DAY = (
    "(today|yesterday|this (morning|afternoon|evening)|yesterday (morning|afternoon|evening)"
    "|[last|on] (monday|tuesday|wednesday|thursday|friday|saturday|sunday)|last week)"
)
_DE_DONE = (
    "(geerntet|gepflückt|ausgegraben|gesät|ausgesät|eingesät|vorgesät|vorgezogen|gepflanzt|ausgepflanzt|eingepflanzt"
    "|umgepflanzt|gedüngt|Dünger gegeben|gegossen|bewässert|gewässert|Wasser gegeben)"
)
_DE_DAY = (
    "(heute|gestern|vorgestern|(heute|gestern) (früh|Morgen|Vormittag|Mittag|Nachmittag|Abend)"
    "|[am|letzten|vergangenen] (Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonnabend|Sonntag)|letzte Woche)"
)
_DE_NOTE = "(notiere|notier|merk dir|merke dir|schreib auf)"
_DE_UNDO = "(lösche|lösch|entferne|vergiss|streiche|streich)"
_DE_LOG = "[(dem|der|meinem|meiner)] (Garten|Gemüsegarten|Gartentagebuch|Tagebuch|Pflanzkalender)"
_FR_DONE = (
    "(récolté[e][s]|cueilli[e][s]|ramassé[e][s]|déterré[e][s]|semé[e][s]|planté[e][s]|repiqué[e][s]|mis en terre"
    "|fertilisé[e][s]|mis de l'engrais|donné de l'engrais|arrosé[e][s]|donné de l'eau)"
)
_FR_I = "(j'ai|j’ai|nous avons|on a)"
_FR_ASK = "(ai-je|avons-nous|a-t-on|j'ai|j’ai|nous avons|on a|est-ce que (j'ai|j’ai|nous avons|on a))"
_FR_DAY = (
    "(aujourd'hui|aujourd’hui|hier|avant-hier|ce (matin|midi|soir)|cet après-midi|hier (matin|midi|après-midi|soir)"
    "|(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) [dernier]|la semaine (dernière|passée))"
)
_FR_NOTE = "(note|notez|retiens)"
_FR_UNDO = "(supprime|efface|annule|oublie|retire)"
SENTENCES: dict[str, list[str]] = {
    "nl": [
        f"[(noteer|schrijf op|onthoud)] [dat] (ik|we|wij) (heb|hebben) {{what}} {_NL_DONE} [{{rest}}]",
        f"(noteer|schrijf op|onthoud) dat (ik|we|wij) {{what}} {_NL_DONE} (heb|hebben)",
        f"(noteer|schrijf op|onthoud) {{what}} {_NL_DONE} [{{rest}}]",
        f"{_NL_DAY} (heb ik|hebben we|hebben wij) {{what}} {_NL_DONE} [{{rest}}]",
        "(ik|we|wij) (heb|hebben) (water|mest) gegeven aan {what}",
        "{what} geoogst",
        "zet {what} in [het|mijn] oogstlogboek",
        "(hoeveel|wat) [{what}] (heb ik|hebben we|hebben wij) [{rest}] geoogst",
        f"wanneer (heb ik|hebben we|hebben wij) {{what}} {_NL_DONE}",
        f"(vergeet|verwijder|wis|schrap) [de|mijn] laatste oogst [(uit|van|in) {_NL_LOG}]",
        f"(vergeet|verwijder|wis|schrap) [de|het|mijn] laatste (notitie|regel|invoer) (uit|van|in) {_NL_LOG}",
        "draai [de|mijn] laatste oogst terug",
    ],
    "en": [
        f"[(note|log)] [that] (I|we) [have|just|have just] {_EN_DONE} {{what}}",
        f"[(note|log)] [that] (I've|we've|Ive|weve) [just] {_EN_DONE} {{what}}",
        f"{_EN_DAY} (I|we) [have] {_EN_DONE} {{what}}",
        "(log|note) [a|the|my] harvest of {what}",
        "how (many|much) {what} (did|have) (I|we) (harvest|harvested|pick|picked) [{rest}]",
        "what (did|have) (I|we) (harvest|harvested) [{rest}]",
        f"when did (I|we) [last] {_EN_DO} {{what}}",
        "(undo|delete|remove|forget) [the|my] last (harvest|garden entry|garden log entry)",
    ],
    "de": [
        f"[{_DE_NOTE}] [dass] (ich|wir) (habe|hab|haben) {{what}} {_DE_DONE} [{{rest}}]",
        f"{_DE_NOTE} dass (ich|wir) {{what}} {_DE_DONE} (habe|haben)",
        f"{_DE_NOTE} {{what}} {_DE_DONE} [{{rest}}]",
        f"{_DE_DAY} (habe ich|hab ich|haben wir) {{what}} {_DE_DONE} [{{rest}}]",
        "{what} geerntet",
        "(wie viel|wie viele|wieviel|wieviele|was) [{what}] (habe ich|hab ich|haben wir) [{rest}] (geerntet|gepflückt)",
        f"wann (habe ich|hab ich|haben wir) {{what}} {_DE_DONE}",
        f"{_DE_UNDO} [die|meine] letzte Ernte [(aus|in|von) {_DE_LOG}]",
        f"{_DE_UNDO} [den|meinen] letzten Eintrag (aus|in|im) {_DE_LOG}",
    ],
    "fr": [
        f"[{_FR_NOTE}] [que] {_FR_I} {_FR_DONE} {{what}}",
        f"[{_FR_NOTE}] [que] {_FR_I} {{rest}} {_FR_DONE} {{what}}",
        f"{_FR_DAY} {_FR_I} {_FR_DONE} {{what}}",
        f"{_FR_NOTE} [la|une|ma] récolte {{what}}",
        f"(combien|quelle quantité) {{what}} {_FR_ASK} récolté[e][s] [{{rest}}]",
        f"(qu'est-ce que|qu’est-ce que) {_FR_I} récolté [{{rest}}]",
        "(qu'ai-je|qu’ai-je|qu'avons-nous|qu’avons-nous) récolté [{rest}]",
        f"quand {_FR_ASK} {_FR_DONE} {{what}}",
        f"{_FR_UNDO} [la|ma] dernière récolte",
        f"{_FR_UNDO} [la|ma] dernière (note|entrée|ligne) du (jardin|potager|journal)",
    ],
}

# Ways to say a plant that are not in the crop list.
SPOKEN_NAMES: dict[str, tuple[str, ...]] = {
    "potato": ("pieper", "patat"),
    "brussels_sprouts": ("spruit", "sprout"),
    "cabbage": ("kool",),
    "green_bean": ("boon", "slaboon", "bean", "french bean"),
    "bell_pepper": ("pepper", "sweet pepper"),
    "beetroot": ("beet",),
    "courgette": ("zucchini",),
    "eggplant": ("aubergine",),
    "rocket": ("arugula",),
    "spring_onion": ("scallion", "bosui"),
    "coriander": ("cilantro",),
    "sweet_corn": ("corn", "maiskolf"),
    "lettuce": ("salade",),
}

TEXTS: dict[str, dict[str, str]] = {
    "nl": {
        "and": "en",
        "of": " ",
        "kg": "{n} kilo",
        "g": "{n} gram",
        "lb": "{n} Engelse pond",
        "oz": "{n} ounce",
        "pieces": "{n} stuks",
        "pieces.one": "{n} stuk",
        "bunches": "{n} bossen",
        "bunches.one": "{n} bos",
        "noted": "Genoteerd: {plants} {done}{day}.",
        "done.harvest": "geoogst",
        "done.sow_indoors": "binnen gezaaid",
        "done.sow_outdoors": "buiten gezaaid",
        "done.plant_out": "uitgeplant",
        "done.set_out": "gepoot",
        "done.fertilize": "bemest",
        "done.water": "water gegeven",
        "day.today": "",
        "day.yesterday": " gisteren",
        "day.other": " op {day} {month}",
        "added": "{plants} stond nog niet in je moestuin en heb ik toegevoegd.",
        "total": "Dit jaar heb je nu {total} {plant}.",
        "several": "Je hebt meer {plant} staan. Noem het ras of het bed als je een andere bedoelde.",
        "unknown": "{plants} ken ik niet, dus dat heb ik niet genoteerd. Zet de plant eerst in Mijn moestuin.",
        "unknown_bed": "{bed} staat niet op je plattegrond.",
        "no_plant": "Ik heb niet verstaan om welke plant het gaat. Er is niets genoteerd.",
        "one_action": "Dat waren meerdere dingen tegelijk. Vertel ze me een voor een, dan noteer ik ze goed.",
        "negated": "Goed, dan noteer ik niets.",
        "only_look": "Jij kunt in deze moestuin alleen kijken. Er is niets genoteerd.",
        "failed": "Het is niet gelukt om dat te noteren.",
        "all_beds": "alle bedden",
        "all_plants": "alle planten",
        "empty": "Er staan nog geen planten in je moestuin waarvoor ik dat kan noteren.",
        "undone": "Weggehaald: {plants} {done}.",
        "nothing_to_undo": "Ik heb niets om weg te halen. Oudere regels verwijder je in de plantagenda.",
        "harvested": "{period} heb je {plants} geoogst.",
        "not_harvested": "{period} staat er geen oogst van {plant} in je logboek.",
        "nothing_harvested": "{period} staat er nog geen oogst in je logboek.",
        "times": "{plant} ({n} keer, zonder hoeveelheid)",
        "last_time": "{plant}: voor het laatst {done} op {day} {month} {year}.",
        "never": "Ik zie in je plantagenda niet dat {plant} is {done}.",
        "period.year": "Dit jaar",
        "period.last_year": "Vorig jaar",
        "period.month": "Deze maand",
        "period.week": "Deze week",
        "period.today": "Vandaag",
        "period.yesterday": "Gisteren",
        "ask.sow": "gezaaid",
        "ask.plant": "geplant",
    },
    "en": {
        "and": "and",
        "of": " of ",
        "kg": "{n} kilos",
        "kg.one": "{n} kilo",
        "g": "{n} grams",
        "lb": "{n} pounds",
        "lb.one": "{n} pound",
        "oz": "{n} ounces",
        "oz.one": "{n} ounce",
        "pieces": "{n} pieces",
        "pieces.one": "{n} piece",
        "bunches": "{n} bunches",
        "bunches.one": "{n} bunch",
        "noted": "Noted: {plants} {done}{day}.",
        "done.harvest": "harvested",
        "done.sow_indoors": "sown indoors",
        "done.sow_outdoors": "sown outdoors",
        "done.plant_out": "planted out",
        "done.set_out": "set out",
        "done.fertilize": "fed",
        "done.water": "watered",
        "day.today": "",
        "day.yesterday": " yesterday",
        "day.other": " on {month} {day}",
        "added": "{plants} was not in your garden yet, so I added it.",
        "total": "That makes {total} of {plant} this year.",
        "several": "You are growing more than one {plant}. Name the variety or the bed if you meant another.",
        "unknown": "I don't know {plants}, so I did not note that. Add the plant to My garden first.",
        "unknown_bed": "{bed} is not on your garden plan.",
        "no_plant": "I did not catch which plant you mean. Nothing was noted.",
        "one_action": "Those were several things at once. Tell me one at a time and I will note them properly.",
        "negated": "All right, I will not note anything.",
        "only_look": "You can only look at this garden. Nothing was noted.",
        "failed": "I could not note that.",
        "all_beds": "all beds",
        "all_plants": "all plants",
        "empty": "There are no plants in your garden yet that I can note this for.",
        "undone": "Removed: {plants} {done}.",
        "nothing_to_undo": "I have nothing to remove. You can delete older entries in the planting diary.",
        "harvested": "{period} you harvested {plants}.",
        "not_harvested": "{period} there is no harvest of {plant} in your diary.",
        "nothing_harvested": "{period} there is no harvest in your diary yet.",
        "times": "{plant} ({n} times, without an amount)",
        "last_time": "{plant}: last {done} on {month} {day}, {year}.",
        "never": "Your planting diary does not say {plant} was {done}.",
        "period.year": "This year",
        "period.last_year": "Last year",
        "period.month": "This month",
        "period.week": "This week",
        "period.today": "Today",
        "period.yesterday": "Yesterday",
        "ask.sow": "sown",
        "ask.plant": "planted",
    },
    "de": {
        "and": "und",
        "of": " ",
        "kg": "{n} Kilo",
        "g": "{n} Gramm",
        "lb": "{n} englische Pfund",
        "oz": "{n} Unzen",
        "oz.one": "{n} Unze",
        "pieces": "{n} Stück",
        "bunches": "{n} Bund",
        "noted": "Notiert{day}: {plants} {done}.",
        "done.harvest": "geerntet",
        "done.sow_indoors": "drinnen gesät",
        "done.sow_outdoors": "draußen gesät",
        "done.plant_out": "ausgepflanzt",
        "done.set_out": "gesteckt",
        "done.fertilize": "gedüngt",
        "done.water": "gegossen",
        "day.today": "",
        "day.yesterday": " für gestern",
        "day.other": " für den {day}. {month}",
        "added": "Neu in deinem Garten eingetragen: {plants}.",
        "total": "Damit sind es dieses Jahr {total} {plant}.",
        "several": "Bei dir wächst mehr als eine Sorte {plant}. Nenn die Sorte oder das Beet, wenn du eine andere meinst.",
        "unknown": "{plants} kenne ich nicht, das habe ich nicht notiert. Trag die Pflanze zuerst in Mein Garten ein.",
        "bed": "Beet {n}",
        "unknown_bed": "{bed} gibt es auf deinem Gartenplan nicht.",
        "no_plant": "Ich habe nicht verstanden, um welche Pflanze es geht. Es wurde nichts notiert.",
        "one_action": "Das waren mehrere Dinge auf einmal. Sag sie mir einzeln, dann notiere ich sie richtig.",
        "negated": "Gut, dann notiere ich nichts.",
        "only_look": "Du kannst diesen Garten nur ansehen. Es wurde nichts notiert.",
        "failed": "Das konnte ich nicht notieren.",
        "all_beds": "alle Beete",
        "all_plants": "alle Pflanzen",
        "empty": "In deinem Garten steht noch keine Pflanze, für die ich das notieren kann.",
        "undone": "Gelöscht: {plants} {done}.",
        "nothing_to_undo": "Ich habe nichts zu löschen. Ältere Einträge löschst du im Pflanztagebuch.",
        "harvested": "{period} hast du {plants} geerntet.",
        "not_harvested": "{period} steht keine Ernte von {plant} in deinem Tagebuch.",
        "nothing_harvested": "{period} steht noch keine Ernte in deinem Tagebuch.",
        "times": "{plant} ({n} Mal, ohne Menge)",
        "last_time": "{plant}: zuletzt {done} am {day}. {month} {year}.",
        "never": "In deinem Pflanztagebuch steht nicht, dass {plant} {done} wurde.",
        "period.year": "Dieses Jahr",
        "period.last_year": "Letztes Jahr",
        "period.month": "Diesen Monat",
        "period.week": "Diese Woche",
        "period.today": "Heute",
        "period.yesterday": "Gestern",
        "ask.sow": "gesät",
        "ask.plant": "gepflanzt",
    },
    "fr": {
        "and": "et",
        "of": " de ",
        "kg": "{n} kilos",
        "kg.one": "{n} kilo",
        "g": "{n} grammes",
        "lb": "{n} livres anglaises",
        "lb.one": "{n} livre anglaise",
        "oz": "{n} onces",
        "oz.one": "{n} once",
        "pieces": "{n} pièces",
        "pieces.one": "{n} pièce",
        "bunches": "{n} bottes",
        "bunches.one": "{n} botte",
        "noted": "C'est noté, {done}{day} : {plants}.",
        "done.harvest": "récolte",
        "done.sow_indoors": "semis à l'intérieur",
        "done.sow_outdoors": "semis dehors",
        "done.plant_out": "plantation",
        "done.set_out": "plantation",
        "done.fertilize": "engrais",
        "done.water": "arrosage",
        "day.today": "",
        "day.yesterday": " d'hier",
        "day.other": " du {day} {month}",
        "added": "J'ai ajouté à votre potager : {plants}.",
        "total": "Cela fait {amount} cette année.",
        "several": "Vous cultivez plusieurs sortes ({plant}). Précisez la variété ou la planche si vous pensiez à une autre.",
        "unknown": "Je ne connais pas {plants}, donc je n'ai rien noté pour cela. Ajoutez d'abord la plante à Mon potager.",
        "bed": "planche {n}",
        "unknown_bed": "{bed} : cette planche n'est pas sur votre plan.",
        "no_plant": "Je n'ai pas compris de quelle plante il s'agit. Rien n'a été noté.",
        "one_action": "Cela fait plusieurs choses à la fois. Dites-les une par une et je les noterai correctement.",
        "negated": "D'accord, je ne note rien.",
        "only_look": "Vous pouvez seulement regarder ce potager. Rien n'a été noté.",
        "failed": "Je n'ai pas réussi à le noter.",
        "all_beds": "toutes les planches",
        "all_plants": "toutes les plantes",
        "empty": "Il n'y a pas encore de plante dans votre potager pour laquelle je peux noter cela.",
        "undone": "Supprimé, {done} : {plants}.",
        "nothing_to_undo": "Je n'ai rien à supprimer. Les notes plus anciennes se suppriment dans le journal des plantes.",
        "harvested": "{period}, vous avez récolté {plants}.",
        "not_harvested": "{period}, votre journal ne contient pas de récolte pour {plant}.",
        "nothing_harvested": "{period}, votre journal ne contient pas encore de récolte.",
        "times": "{plant} ({n} fois, sans quantité)",
        "last_time": "{plant}, {done} : la dernière fois le {day} {month} {year}.",
        "never": "Je ne vois rien ({done}) pour {plant} dans votre journal.",
        "period.year": "Cette année",
        "period.last_year": "L'année dernière",
        "period.month": "Ce mois-ci",
        "period.week": "Cette semaine",
        "period.today": "Aujourd'hui",
        "period.yesterday": "Hier",
        "ask.sow": "semis",
        "ask.plant": "plantation",
    },
}

# Which diary entries a question like "when did I sow" is about.
ASKED_ACTIONS = {
    HARVEST: (ACTION_HARVEST,),
    SOW: (ACTION_SOW_INDOORS, ACTION_SOW_OUTDOORS),
    PLANT: (ACTION_PLANT_OUT, LOG_SET_OUT),
    FERTILIZE: (LOG_FERTILIZE,),
    WATER: (LOG_WATER,),
}


def _say(language: str, key: str, **values: object) -> str:
    return TEXTS[language][key].format(**values)


def _join(language: str, parts: list[str]) -> str:
    if len(parts) < 2:
        return "".join(parts)
    return f"{', '.join(parts[:-1])} {TEXTS[language]['and']} {parts[-1]}"


def _capital(value: str) -> str:
    return value[:1].upper() + value[1:]


def _amount(language: str, amount: float, unit: str) -> str:
    key = f"{unit}.one" if amount == 1 and f"{unit}.one" in TEXTS[language] else unit
    number = f"{round(amount, 2):.2f}".rstrip("0").rstrip(".")
    return _say(language, key, n=number if language == "en" else number.replace(".", ","))


def _of(language: str, amount: str, name: str) -> str:
    """Return "2 kilos of tomatoes"."""
    of = TEXTS[language]["of"]
    if language == "fr" and name[:1].casefold() in "aeiouyâàéèêëîïôûœ":
        of = " d'"
    return f"{amount}{of}{name}"


def _day_number(day: date, language: str) -> str:
    return "1er" if language == "fr" and day.day == 1 else str(day.day)


def _plant_name(plant: GardenPlant) -> str:
    """Return the name without additions such as "(plantuitjes)"."""
    return plant.name.split(" (")[0]


@dataclass(slots=True)
class _Undo:
    """How the garden was before the last spoken entry."""

    done: str
    # (plant, entry id, planted_on before, bed before, whether the plant was added)
    entries: list[tuple[str, str, str | None, str | None, bool]] = field(default_factory=list)
    beds: dict[str, str | None] = field(default_factory=dict)


class GardenVoice:
    """Turn spoken sentences into diary entries and answers."""

    def __init__(self, hass: HomeAssistant, data: MoestuinData) -> None:
        """Initialize for one garden."""
        self.hass = hass
        self.data = data
        self._undo: _Undo | None = None
        self._undo_harvest: _Undo | None = None  # the last harvest, when something else was said after it
        self._base_names = self._crop_names()

    # ---------- names ----------

    def _crop_names(self) -> list[tuple[str, Target]]:
        crops = self.data.crops
        names: list[tuple[str, Target]] = []
        for crop in crops.crops:
            target = Target(crop_id=crop.id)
            names += [(n, target) for n in (*crop.names.values(), *crop.aliases, *SPOKEN_NAMES.get(crop.id, ()))]
        for variety in crops.varieties:
            target = Target(crop_id=variety.crop_id, variety_id=variety.id)
            names += [(n, target) for n in (*variety.names.values(), *variety.short_names, *variety.aliases)]
        return names

    def names(self, language: str = "nl") -> PlantNames:
        """Return all names that can be said now: the crop list and the user's own plants."""
        names = PlantNames(language)
        base = self._local_names(language) if language in LANGUAGES else self._base_names
        for name, target in base:
            names.add(name, target)
        own: dict[str, list[GardenPlant]] = {}
        for plant in self.data.garden.plants:
            own.setdefault(plant.name, []).append(plant)
        for name, plants in own.items():
            target = Target(plants[0].crop_id, plants[0].variety, tuple(p.uid for p in plants))
            names.add(name, target)
            # Encyclopedia plants are only in the list of names while they grow in the garden.
            for spoken in self._guide_names(plants[0]):
                names.add(spoken, target)
        return names

    def _local_names(self, language: str) -> list[tuple[str, Target]]:
        """Return the names in German or French. Those are only loaded when the garden is in that language."""
        if language != self.data.language:
            return self._base_names
        crops = self.data.crops
        main = {crop.id for crop in crops.crops}
        names = [(name, Target(crop_id=crop_id)) for name, crop_id in crops.local_names.items() if crop_id in main]
        names += [(name, Target(crop_id=crop_id)) for crop_id, spoken in LANGUAGES[language].spoken_names.items() for name in spoken]
        for variety in crops.varieties:
            target = Target(crop_id=variety.crop_id, variety_id=variety.id)
            names += [(name, target) for name in (variety.name(language), *variety.short_names, *variety.aliases)]
        return names

    def _guide_names(self, plant: GardenPlant) -> tuple[str, ...]:
        """Return the other names of a plant that comes from the encyclopedia."""
        crops = self.data.crops
        if (variety := crops.variety(plant.variety)) and variety.extended:
            return (*variety.names.values(), *variety.short_names, *variety.aliases)
        if (crop := crops.get(plant.crop_id)) and crop.extended and not plant.variety:
            return (*crop.names.values(), *crop.aliases)
        return ()

    # ---------- sentences ----------

    async def async_handle(self, sentence: str, language: str, may_change: bool = True) -> str:
        """Do what a sentence says and return the answer to speak."""
        try:
            return await self._async_handle(sentence, language, may_change)
        except PlusNeeded as err:
            return str(err)
        except HomeAssistantError as err:
            _LOGGER.warning("Could not handle '%s': %s", sentence, err)
            return _say(language, "failed")

    async def _async_handle(self, sentence: str, language: str, may_change: bool) -> str:
        names = self.names(language)
        words = names.words(sentence)
        first = words[0] if words else ""
        if first in ("vergeet", "verwijder", "wis", "schrap", "draai", "undo", "delete", "remove", "forget"):
            if not may_change:
                return _say(language, "only_look")
            return await self.async_undo(language, harvest=not {"oogst", "harvest"}.isdisjoint(words))
        garden = self.data.garden
        today = dt_util.now().date()
        parsed = parse(sentence, names, {bed.id: bed.name for bed in garden.beds}, today)
        if first in ("wanneer", "when"):
            return self._last_time(parsed, language)
        if first in ("hoeveel", "wat", "how", "what", "heb", "hebben", "have", "is", "zijn"):
            return self._harvest_answer(parsed, set(words), today, language)
        if parsed.negated:
            return _say(language, "negated")
        if len(parsed.actions) != 1:
            return _say(language, "one_action" if parsed.actions else "no_plant")
        if not may_change:
            return _say(language, "only_look")
        return await self._async_log(parsed, today, language)

    async def _async_log(self, parsed: Parsed, today: date, language: str) -> str:
        action = parsed.actions[0]
        day = parsed.day or today
        extra: list[str] = []
        if parsed.unknown_bed:
            bed = parsed.unknown_bed
            if "bed" in TEXTS[language]:
                bed = _say(language, "bed", n=bed.removeprefix("bed "))
            extra.append(_say(language, "unknown_bed", bed=_capital(bed)))
        if parsed.unknown:
            extra.append(_say(language, "unknown", plants=_capital(_join(language, parsed.unknown)))
                         if language in ("nl", "de") else _say(language, "unknown", plants=_join(language, parsed.unknown)))
        if not parsed.items:
            if parsed.unknown:
                return " ".join(extra)
            if action in (WATER, FERTILIZE) and (parsed.bed_id or parsed.everything):
                return await self._async_log_everything(action, parsed.bed_id, day, today, language)
            return " ".join([*extra, _say(language, "no_plant")])

        undo = _Undo(done="")
        said: dict[str, list[str]] = {}
        added: list[str] = []
        hints: list[str] = []
        for item in parsed.items:
            for plant, log_action, is_new in await self._async_plants_for(item, action, parsed, day):
                extra_hint = await self._async_add_entry(plant, log_action, day, item, parsed.bed_id, is_new, undo, language)
                said.setdefault(log_action, []).append(self._describe(plant, item, log_action, language))
                if is_new:
                    added.append(_plant_name(plant))
                hints += [hint for hint in extra_hint if hint not in hints]
            growing = self._growing(item)
            # The same variety in several beds is one harvest; only another variety or sort is a question.
            if action == HARVEST and not parsed.bed_id and growing and len(growing) > len(self.data.garden.together(growing[0])):
                hints.append(_say(language, "several", plant=item.spoken))
        self._undo = undo
        if action == HARVEST:
            self._undo_harvest = undo
        undo.done = " ".join(
            _say(language, "undone", plants=_join(language, plants), done=_say(language, f"done.{log_action}"))
            for log_action, plants in said.items()
        )
        answer = [
            _say(language, "noted", plants=_join(language, plants), done=_say(language, f"done.{log_action}"),
                 day=self._day(day, today, language))
            for log_action, plants in said.items()
        ]
        if added:
            answer.append(_say(language, "added", plants=_join(language, added)))
        return " ".join([*answer, *hints, *extra])

    def _growing(self, item: Item) -> list[GardenPlant]:
        """Return the plants still growing that a spoken name can mean."""
        uids = {uid for target in item.targets for uid in target.uids}
        crops = {t.crop_id for t in item.targets if t.crop_id and not t.variety_id}
        varieties = {t.variety_id for t in item.targets if t.variety_id}
        return [
            plant for plant in self.data.garden.plants
            if not plant.harvested
            and (plant.uid in uids or plant.crop_id in crops or (plant.variety and plant.variety in varieties))
        ]

    async def _async_plants_for(
        self, item: Item, action: str, parsed: Parsed, day: date
    ) -> list[tuple[GardenPlant, str, bool]]:
        """Return the plants an entry belongs to, adding one when there is none yet."""
        growing = self._growing(item)
        bed_id = parsed.bed_id
        in_bed = [p for p in growing if bed_id and p.bed_id == bed_id]
        start = season_start(self.data.garden.zone)
        season = season_year(day, start)
        if action in (WATER, FERTILIZE) and growing:
            return [(p, self._log_action(action, p, parsed, day), False) for p in in_bed or growing]
        if action in (SOW, PLANT):
            # Last year's lettuce, or lettuce in another bed, is not the lettuce sown today.
            growing = [
                p for p in growing
                if p.season(start) in (None, season) and (not bed_id or p.bed_id in (None, bed_id))
            ]
            if action == PLANT:
                waiting = [p for p in growing if not any(e["action"] in (ACTION_PLANT_OUT, LOG_SET_OUT) for e in p.log)]
                growing = waiting or growing
        elif not growing:
            # Already ticked off as harvested, but there was one more.
            uids = {uid for target in item.targets for uid in target.uids}
            growing = [p for p in self.data.garden.plants if p.uid in uids and p.season(start) == season]
        candidates = [p for p in growing if bed_id and p.bed_id == bed_id] or growing
        if candidates:
            plant = max(candidates, key=lambda p: max((e["date"] for e in p.log), default=""))
            return [(plant, self._log_action(action, plant, parsed, day), False)]
        plant = await self.data.async_add_plant(self.hass, self._new_name(item), bed=bed_id)
        return [(plant, self._log_action(action, plant, parsed, day), True)]

    def _new_name(self, item: Item) -> str:
        """Return the name for a plant that is not in the garden yet."""
        crops = self.data.crops
        target = next((t for t in item.targets if t.crop_id and not t.variety_id), item.targets[0])
        if target.variety_id and (variety := crops.variety(target.variety_id)):
            return variety.name(self.data.language)
        if target.crop_id and (crop := crops.get(target.crop_id)):
            return crop.name(self.data.language)
        plant = self.data.garden.get(target.uids[0]) if target.uids else None
        return plant.name if plant else item.spoken

    def _log_action(self, action: str, plant: GardenPlant, parsed: Parsed, day: date) -> str:
        """Return the diary action: sowing is indoors or outdoors, tubers are set out."""
        if action == PLANT:
            return LOG_SET_OUT if plant.kind in ("bulb", "tuber") else ACTION_PLANT_OUT
        if action != SOW:
            return {HARVEST: ACTION_HARVEST, FERTILIZE: LOG_FERTILIZE, WATER: LOG_WATER}[action]
        if parsed.bed_id:
            return ACTION_SOW_OUTDOORS
        if parsed.indoors is not None:
            return ACTION_SOW_INDOORS if parsed.indoors else ACTION_SOW_OUTDOORS
        indoors = plant.details.get(ACTION_SOW_INDOORS) or []
        outdoors = plant.details.get(ACTION_SOW_OUTDOORS) or []
        if day.month in outdoors:
            return ACTION_SOW_OUTDOORS
        return ACTION_SOW_INDOORS if day.month in indoors or (indoors and not outdoors) else ACTION_SOW_OUTDOORS

    async def _async_add_entry(
        self, plant: GardenPlant, action: str, day: date, item: Item, bed_id: str | None,
        is_new: bool, undo: _Undo, language: str,
    ) -> list[str]:
        """Write one diary entry. Return anything worth saying about it."""
        garden = self.data.garden
        before = (plant.planted_on, plant.bed_id)
        note, amount, unit = item.note, item.amount, item.unit
        if action != ACTION_HARVEST:
            if amount is not None:
                note = _amount(self.data.language, amount, unit or "pieces")
            amount = unit = None
        # Only fill in a bed; a slip of the tongue should not move a plant.
        bed = bed_id if plant.bed_id is None else None
        if action == LOG_WATER and (watered := garden.find_bed(bed or plant.bed_id)):
            undo.beds.setdefault(watered.id, watered.last_watered)
        # "Two kilos of Roma" without a bed comes from all the beds with Roma.
        everywhere = action == ACTION_HARVEST and not bed_id and not is_new
        logged = await self.data.async_log_action(
            self.hass, plant.uid, action, day, note, bed=bed, amount=amount, unit=unit, everywhere=everywhere
        )
        plant = logged[0][0]
        for other, entry in logged:
            undo.entries.append((other.uid, str(entry["id"]), *(before if len(logged) == 1 else (other.planted_on, other.bed_id)), is_new))
        if action != ACTION_HARVEST or amount is None:
            return []
        entries = [
            e for other, _ in logged for e in other.log
            if e["action"] == ACTION_HARVEST and e.get("amount") is not None and e["date"][:4] == str(day.year)
        ]
        if len({e.get("batch") or e["id"] for e in entries}) < 2 or day.year != dt_util.now().year:
            return []
        total, name = _join(language, _totals(entries, language, self.data.units)), _plant_name(plant)
        return [_say(language, "total", amount=_of(language, total, name), total=total, plant=name)]

    def _describe(self, plant: GardenPlant, item: Item, action: str, language: str) -> str:
        name = _plant_name(plant)
        if item.amount is not None and action not in (LOG_WATER, LOG_FERTILIZE):
            amount, unit = in_kilos(item.amount, item.unit or "pieces")
            if self.data.units.pound and unit in ("kg", "g"):
                amount, unit = self.data.units.weight(amount / 1000 if unit == "g" else amount)
            return _of(language, _amount(language, amount, unit), name)
        if item.note and language == "fr" and action == ACTION_HARVEST:
            return _of(language, item.note, name)
        return f"{item.note} {name}" if item.note else name

    def _day(self, day: date, today: date, language: str) -> str:
        if day == today:
            return _say(language, "day.today")
        if day == today - timedelta(days=1):
            return _say(language, "day.yesterday")
        return _say(language, "day.other", day=_day_number(day, language), month=MONTHS[language][day.month - 1])

    async def _async_log_everything(
        self, action: str, bed_id: str | None, day: date, today: date, language: str
    ) -> str:
        """Water or feed one bed, or the whole garden."""
        garden = self.data.garden
        undo = _Undo(done="")
        beds = [b for b in garden.beds if bed_id in (None, b.id)]
        if action == WATER and beds:
            for bed in beds:
                undo.beds[bed.id] = bed.last_watered
                if not bed.last_watered or bed.last_watered < day.isoformat():
                    bed.last_watered = day.isoformat()
                await garden.async_save_bed(bed)
            names = beds[0].name if bed_id else _say(language, "all_beds")
        else:
            plants = [
                p for p in garden.plants
                if not p.harvested and (not bed_id or p.bed_id == bed_id)
                and (action == WATER or p.fertilize_interval is not None)
            ]
            if not plants:
                return _say(language, "empty")
            log_action = LOG_WATER if action == WATER else LOG_FERTILIZE
            for plant in plants:
                await self._async_add_entry(plant, log_action, day, Item([], ""), None, False, undo, language)
            names = beds[0].name if bed_id else _say(language, "all_plants")
        done = _say(language, f"done.{action}")
        undo.done = _say(language, "undone", plants=names, done=done)
        self._undo = undo
        return _say(language, "noted", plants=names, done=done, day=self._day(day, today, language))

    # ---------- undo ----------

    async def async_undo(self, language: str, harvest: bool = False) -> str:
        """Take back what was said last, or the last harvest that was said."""
        undo = self._undo_harvest if harvest else self._undo
        newest = undo is self._undo
        if newest:
            self._undo = None
        if undo is self._undo_harvest:
            self._undo_harvest = None
        if undo is None:
            return _say(language, "nothing_to_undo")
        garden = self.data.garden
        for uid, entry_id, planted_on, bed_id, is_new in reversed(undo.entries):
            if (plant := garden.get(uid)) is None or not plant.remove_log(entry_id):
                continue
            if is_new and not plant.log:
                await garden.async_remove([uid])
                continue
            if newest:  # what was said after it may have moved the plant
                plant.planted_on = planted_on
                plant.put_in(bed_id)
            await garden.async_update(plant)
        for bed_id, last_watered in undo.beds.items():
            if bed := garden.find_bed(bed_id):
                bed.last_watered = last_watered
                await garden.async_save_bed(bed)
        return undo.done

    # ---------- questions ----------

    def _asked_plants(self, item: Item) -> list[GardenPlant]:
        uids = {uid for target in item.targets for uid in target.uids}
        crops = {t.crop_id for t in item.targets if t.crop_id and not t.variety_id}
        return [p for p in self.data.garden.plants if p.uid in uids or p.crop_id in crops]

    def _harvest_answer(self, parsed: Parsed, words: set[str], today: date, language: str) -> str:
        """Answer "how many tomatoes did I harvest this year"."""
        start, end, key = date(today.year, 1, 1), today, "year"
        if parsed.day == today:
            start, key = today, "today"
        elif parsed.day == today - timedelta(days=1):
            start = end = parsed.day
            key = "yesterday"
        elif {"vorig", "last"} & words and {"jaar", "year", "seizoen", "season"} & words:
            start, end, key = date(today.year - 1, 1, 1), date(today.year - 1, 12, 31), "last_year"
        elif {"maand", "month"} & words:
            start, key = today.replace(day=1), "month"
        elif "week" in words:
            start, key = today - timedelta(days=today.weekday()), "week"
        period = _say(language, f"period.{key}")

        def harvests(plants: list[GardenPlant]) -> list[dict[str, Any]]:
            return [
                e for p in plants for e in p.log
                if e["action"] == ACTION_HARVEST and start.isoformat() <= e["date"] <= end.isoformat()
            ]

        if not parsed.items and parsed.unknown and not set(parsed.unknown[0].split()) <= PERIOD_WORDS:
            return _say(language, "not_harvested", period=period, plant=parsed.unknown[0])
        if parsed.items:
            groups = [(item.spoken, self._asked_plants(item)) for item in parsed.items]
        else:
            by_name: dict[str, list[GardenPlant]] = {}
            for plant in self.data.garden.plants:
                by_name.setdefault(_plant_name(plant), []).append(plant)
            groups = list(by_name.items())
        parts: list[str] = []
        for name, plants in groups:
            if not (entries := harvests(plants)):
                continue
            weighed = [e for e in entries if e.get("amount") is not None]
            if weighed:
                parts.append(_of(language, _join(language, _totals(weighed, language, self.data.units)), name))
            else:
                parts.append(_say(language, "times", plant=name, n=len(entries)))
        if parts:
            return _say(language, "harvested", period=period, plants=_join(language, parts))
        if parsed.items:
            return _say(language, "not_harvested", period=period, plant=_join(language, [n for n, _ in groups]))
        return _say(language, "nothing_harvested", period=period)

    def _last_time(self, parsed: Parsed, language: str) -> str:
        """Answer "when did I sow the lettuce"."""
        if not parsed.items or not parsed.actions:
            return _say(language, "no_plant").split(". ")[0].rstrip(".") + "."
        action = parsed.actions[0]
        answers = []
        for item in parsed.items:
            entries = [e for p in self._asked_plants(item) for e in p.log if e["action"] in ASKED_ACTIONS[action]]
            if not entries:
                done = _say(language, f"ask.{action}" if action in (SOW, PLANT) else f"done.{action}")
                answers.append(_say(language, "never", plant=item.spoken, done=done))
                continue
            entry = max(entries, key=lambda e: e["date"])
            day = date.fromisoformat(entry["date"])
            answers.append(_say(
                language, "last_time", plant=_capital(item.spoken), done=_say(language, f"done.{entry['action']}"),
                day=_day_number(day, language), month=MONTHS[language][day.month - 1], year=day.year,
            ))
        return " ".join(answers)

    # ---------- AI assistants ----------

    async def async_handle_intent(self, slots: dict[str, Any], language: str) -> str:
        """Record what an AI assistant understood."""
        names = self.names(language)
        if not (targets := names.find(t for t in tokenize(slots["plant"]) if t != ",")):
            return _say(language, "unknown", plants=slots["plant"])
        log_action: str = slots["action"]
        action = next(kind for kind, actions in ASKED_ACTIONS.items() if log_action in actions)
        item = Item(targets, slots["plant"], slots.get("amount"), slots.get("unit"), slots.get("note"))
        if item.amount is not None and item.unit is None:
            item.unit = "pieces"
        bed = self.data.garden.find_bed(slots.get("bed"))
        parsed = Parsed(
            actions=[action], items=[item], day=slots.get("date"), bed_id=bed.id if bed else None,
            unknown_bed=None if bed else slots.get("bed"),
            indoors=log_action == ACTION_SOW_INDOORS if action == SOW else None,
        )
        return await self._async_log(parsed, dt_util.now().date(), language)


def _totals(entries: list[dict[str, Any]], language: str, units: Units) -> list[str]:
    """Add up harvest amounts, with grams and kilos together."""
    totals: dict[str, float] = {}
    for entry in entries:
        unit, amount = entry.get("unit") or "kg", float(entry["amount"])
        if unit == "g":
            unit, amount = "kg", amount / 1000
        totals[unit] = totals.get(unit, 0) + amount
    return [
        _amount(language, *(units.weight(amount) if unit == "kg" else (amount, unit)))
        for unit, amount in totals.items()
    ]


class LogIntentHandler(intent.IntentHandler):
    """Lets AI voice assistants record garden work."""

    intent_type = INTENT_LOG
    description = INTENT_DESCRIPTION

    def __init__(self, voice: GardenVoice) -> None:
        """Initialize the handler."""
        self.voice = voice

    @property
    def slot_schema(self) -> dict[Any, Any]:
        """Return what the assistant can fill in."""
        return {
            vol.Required("action", description="What the user did"): vol.In(INTENT_ACTIONS),
            vol.Required("plant", description="Name of the plant, as the user said it"): cv.string,
            vol.Optional("amount", description="How much was harvested"): vol.All(
                vol.Coerce(float), vol.Range(min=0)
            ),
            vol.Optional("unit", description="Unit of the amount"): vol.In(HARVEST_UNITS),
            vol.Optional("date", description="Day it was done, as YYYY-MM-DD, if not today"): cv.date,
            vol.Optional("bed", description="Name of the garden bed"): cv.string,
            vol.Optional("note", description="Anything else worth remembering"): cv.string,
        }

    async def async_handle(self, intent_obj: intent.Intent) -> intent.IntentResponse:
        """Record it."""
        slots = {key: slot["value"] for key, slot in self.async_validate_slots(intent_obj.slots).items()}
        language = intent_obj.language[:2]
        if language not in TEXTS:
            language = "en"
        response = intent_obj.create_response()
        try:
            await async_check_may_change(intent_obj.hass, intent_obj.context)
            async with async_acting_as(intent_obj.hass, intent_obj.context):
                response.async_set_speech(await self.voice.async_handle_intent(slots, language))
        except HomeAssistantError as err:
            raise intent.IntentHandleError(str(err)) from err
        return response


async def async_setup_voice(hass: HomeAssistant, entry: MoestuinConfigEntry) -> None:
    """Listen for garden sentences while Harvestino is loaded."""
    voice = GardenVoice(hass, entry.runtime_data)
    intent.async_register(hass, LogIntentHandler(voice))
    entry.async_on_unload(lambda: intent.async_remove(hass, INTENT_LOG))

    if "conversation" not in hass.config.components:
        _LOGGER.debug("No voice assistant in this Home Assistant, so no garden sentences")
        return
    for language, sentences in SENTENCES.items():
        if remove := await _async_listen(hass, voice, language, sentences):
            entry.async_on_unload(remove)


async def _async_listen(
    hass: HomeAssistant, voice: GardenVoice, language: str, sentences: list[str]
) -> CALLBACK_TYPE | None:
    """Answer these sentences, using the same trigger as automations do."""

    async def answer(variables: dict[str, Any], context: Context | None = None) -> ScriptRunResult:
        if context is None:  # who spoke comes with the sentence
            spoken = (variables["trigger"].get("user_input") or {}).get("context") or {}
            context = Context(user_id=spoken.get("user_id"))
        try:
            await async_check_may_change(hass, context)
            may_change = True
        except ServiceValidationError:
            may_change = False  # questions still get an answer
        async with async_acting_as(hass, context):
            speech = await voice.async_handle(variables["trigger"]["sentence"], language, may_change)
        return ScriptRunResult(conversation_response=speech, service_response=None, variables={})

    @callback
    def log(level: int, message: str, **kwargs: Any) -> None:
        _LOGGER.log(level, "%s", message, **kwargs)

    try:
        triggers = await async_validate_trigger_config(hass, [{"platform": "conversation", "command": sentences}])
    except vol.Invalid as err:
        _LOGGER.error("Garden sentences are not available: %s", err)
        return None
    return await async_initialize_triggers(hass, triggers, answer, DOMAIN, "Harvestino", log)
