"""Spoken German and French, word by word in the English that voice_parser reads.

"Ich habe gestern zwei Kilo Tomaten geerntet" becomes "i have yesterday 2 kilo ?tomaten
harvested": the parser does not care about the order. Plants and words that are not known
here start with a question mark, so they are never mistaken for an English or Dutch word.
It has no Home Assistant code in it.
"""

from __future__ import annotations

from collections.abc import Callable, Iterable
from dataclasses import dataclass
import re
import unicodedata

UNKNOWN = "?"
_AGO = "ago"
_ORDINAL = "ordinal"


class Word(str):
    """A word for the parser, that remembers how it was said."""

    said: str

    def __new__(cls, value: str, said: str = "") -> Word:
        """Create the word."""
        word = super().__new__(cls, value)
        word.said = said
        return word


def as_said(words: Iterable[str]) -> str:
    """Return words the way the user said them."""
    return " ".join(filter(None, (getattr(word, "said", word) for word in words)))


def _plain(value: str) -> str:
    value = unicodedata.normalize("NFKD", value.casefold())
    return "".join(c for c in value if not unicodedata.combining(c)).replace("œ", "oe")


def _split(value: str) -> list[str]:
    """Split text into words, with accents and capitals. An apostrophe ends a word, as in "d'ail"."""
    return re.findall(r"\d+(?:[.,]\d+)?|[^\W\d_]+|,", unicodedata.normalize("NFC", value))


# ---------- numbers ----------


def _german_numbers() -> dict[tuple[str, ...], str]:
    ones = ["", "ein", "zwei", "drei", "vier", "funf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwolf",
            "dreizehn", "vierzehn", "funfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn"]
    tens = ["", "", "zwanzig", "dreissig", "vierzig", "funfzig", "sechzig", "siebzig", "achtzig", "neunzig"]
    words: dict[tuple[str, ...], str] = {("eins",): "1", ("zwo",): "2", ("tausend",): "1000", ("anderthalb",): "1.5", ("hundert",): "100"}
    for number in range(2, 1000):
        hundreds, rest = divmod(number, 100)
        ten, one = divmod(rest, 10)
        word = ones[rest] if rest < 20 else (f"{ones[one]}und" if one else "") + tens[ten]
        if rest == 1:
            word = "eins"
        words[((f"{ones[hundreds]}hundert" if hundreds else "") + word,)] = str(number)
    for number in range(1, 13):
        words[(f"{ones[number]}einhalb",)] = f"{number}.5"
    return words


def _french_numbers() -> dict[tuple[str, ...], str]:
    ones = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize",
            "quatorze", "quinze", "seize", "dix sept", "dix huit", "dix neuf"]
    tens = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante", "", "quatre vingt", ""]
    belgian = {70: "septante", 80: "huitante", 90: "nonante"}

    def below_hundred(number: int) -> set[str]:
        if number < 20:
            return {ones[number]}
        ten, one = divmod(number, 10)
        joint = " et " if one == 1 else " "
        forms = {f"{belgian[ten * 10]}{joint if one else ''}{ones[one]}"} if ten * 10 in belgian else set()
        if ten in (7, 9):
            forms.add(f"{tens[ten - 1]}{' et ' if number == 71 else ' '}{ones[one + 10]}")
        elif ten == 8:
            forms |= {f"quatre vingt {ones[one]}".strip(), f"quatre vingts {ones[one]}".strip()}
        else:
            forms.add(f"{tens[ten]}{joint if one else ''}{ones[one]}")
        return forms

    words: dict[tuple[str, ...], str] = {("mille",): "1000", ("une", "douzaine"): "12", ("un", "demi"): "0.5", ("une", "demi"): "0.5"}
    for number in range(2, 1000):
        hundreds, rest = divmod(number, 100)
        for hundred in ("cent", "cents") if hundreds else ("",):
            start = f"{ones[hundreds]} {hundred}" if hundreds > 1 else hundred
            for form in below_hundred(rest):
                words[tuple(f"{start} {form}".split())] = str(number)
    return {**words, **{(*key[:-1], "une"): value for key, value in words.items() if key[-1] == "un" and len(key) > 1}}


# ---------- words ----------

_DE = {
    "harvested": "geerntet, gepflückt, ausgegraben",
    "harvest": "Ernte",
    "sown": "gesät, ausgesät, eingesät",
    "sown indoors": "vorgesät, vorgezogen",
    "planted": "gepflanzt, ausgepflanzt, eingepflanzt, umgepflanzt, gesetzt, gesteckt, gelegt",
    "fertilized": "gedüngt, Dünger gegeben",
    "watered": "gegossen, bewässert, gewässert, Wasser gegeben",
    "indoors": "drinnen, drin, innen, Gewächshaus, Fensterbank, Fensterbrett, Haus",
    "outdoors": "draußen, Freiland, Freien",
    "not": "kein, keine, keinen, keiner, keinem, nicht, nichts, nie, niemals",
    "garden": "Garten, Gemüsegarten",
    "everything": "alles, alle, allen",
    "plants": "Pflanzen",
    "beds": "Beete, Beeten",
    "bed": "Beet",
    "kilo": "Kilo, Kilos, Kilogramm, kg",
    "gram": "Gramm, g",
    "pond": "Pfund",
    "piece": "Stück, Stücke",
    "head": "Kopf, Köpfe, Köpfen",
    "bulb": "Knolle, Knollen",
    "bunch": "Bund, Bunde, Bündel, Sträußchen",
    "basket": "Korb, Körbe, Körbchen, Eimer, Schale, Schalen, Schälchen, Schüssel, Schüsseln, Kiste, Kisten, Handvoll, "
              "Tüte, Tüten, Topf, Töpfe, Töpfchen, Reihe, Reihen",
    "couple": "paar",
    "several": "einige, mehrere",
    "and": "und, sowie",
    "a": "ein, eine, einen, einem, einer",
    "half": "halb, halbe, halbes, halben, halber",
    "i": "ich",
    "we": "wir",
    "have": "habe, hab, haben",
    "my": "mein, meine, meinen, meinem, meiner, unser, unsere, unseren, unserem, unserer",
    "the": "der, die, das, den, dem, des, dass, mir, dir, auch, noch, schon, wieder, eben, gerade, gegeben, mal, "
           "notiere, notier, merk, merke, schreib, schreibe, insgesamt, bisher, viel, viele, Tagebuch, Gartentagebuch",
    "about": "etwa, ungefähr, circa, ca, rund",
    "from": "aus, von, vom",
    "in": "in, im, ins",
    "on": "am, an, auf",
    "for": "für",
    "with": "mit",
    "how": "wie, wieviel, wieviele",
    "what": "was",
    "when": "wann",
    "delete": "lösche, lösch, entferne, vergiss, streiche, streich",
    "last": "letzte, letzten, letzter, letztes, letztem, vergangene, vergangenen, vergangenes, vorige, vorigen, voriges, zuletzt",
    "this": "diese, dieser, dieses, diesen, diesem",
    "year": "Jahr, Jahres",
    "month": "Monat",
    "season": "Saison",
    "week": "Woche",
    "weeks": "Wochen",
    "days": "Tag, Tage, Tagen",
    "today": "heute",
    "yesterday": "gestern",
    "eergisteren": "vorgestern",
    "morning": "Morgen, früh, Vormittag",
    "afternoon": "Mittag, Nachmittag",
    "evening": "Abend",
    _AGO: "vor",
    "12": "ein Dutzend",
}
_FR = {
    "harvested": "récolté, récoltés, récoltées, cueilli, cueillie, cueillis, cueillies, ramassé, ramassée, ramassés, "
                 "ramassées, déterré, déterrés, déterrées",
    "harvest": "récolte",  # also "récoltée": without accents they are the same word
    "sown": "semé, semée, semés, semées",
    "planted": "planté, plantée, repiqué, repiquée, repiqués, repiquées, mis en terre",
    "plants": "plantes, plants, plant",
    "fertilized": "fertilisé, fertilisée, fertilisés, fertilisées, mis de l engrais, donné de l engrais",
    "watered": "arrosé, arrosée, arrosés, arrosées, donné de l eau",
    "indoors": "intérieur, dedans, serre, abri, godets",
    "outdoors": "dehors, extérieur, pleine terre",
    "not": "pas, aucun, aucune, rien, jamais",
    "garden": "jardin, potager",
    "everything": "tout, toutes, tous",
    "beds": "bacs, planches, carrés, parterres",
    "bed": "bac, planche, carré, parterre",
    "kilo": "kilo, kilos, kilogramme, kilogrammes, kg",
    "gram": "gramme, grammes, g",
    "pond": "livre, livres",
    "piece": "pièce, pièces, pied, pieds",
    "head": "tête, têtes",
    "bulb": "bulbe, bulbes",
    "bunch": "botte, bottes, bouquet, bouquets",
    "basket": "panier, paniers, seau, seaux, barquette, barquettes, bol, bols, caisse, caisses, cagette, cagettes, "
              "poignée, poignées, sac, sacs, pot, pots, rang, rangs, rangée, rangées, saladier",
    "several": "quelques, plusieurs",
    "and": "et, puis, ainsi que",
    "a": "un, une",
    "half": "demi, demie",
    "i": "j, je",
    "we": "nous, on",
    "have": "ai, avons",
    "my": "mon, ma, mes, notre, nos",
    "the": "le, la, les, l, n, ne, que, qu, c, est, ce, y, aussi, encore, déjà, juste, viens, note, notez, noter, retiens, "
           "fois, total, quantité, quelle, journal, carnet",
    "about": "environ",
    "from": "de, d, du, des",
    "in": "dans, en, sous",
    "on": "sur",
    "to": "à, au, aux",
    "for": "pour",
    "with": "avec",
    "how": "combien",
    "what": "qu est ce que, qu ai, qu avons",
    "when": "quand",
    "delete": "supprime, efface, annule, oublie, retire",
    "last": "dernier, dernière, derniers, dernières, passé, passée",
    "this": "cet, cette, ces",
    "this morning": "ce matin",
    "this evening": "ce soir",
    "year": "année, an",
    "month": "mois",
    "season": "saison",
    "week": "semaine",
    "weeks": "semaines",
    "days": "jour, jours",
    "today": "aujourd hui",
    "yesterday": "hier",
    "eergisteren": "avant hier",
    "morning": "matin, matinée",
    "afternoon": "après midi, midi",
    "evening": "soir, soirée",
    _AGO: "il y a",
    _ORDINAL: "er",
}
_WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
_MONTHS = ("january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december")


def _phrases(
    words: dict[str, str], weekdays: str, months: str, numbers: dict[tuple[str, ...], str]
) -> dict[tuple[str, ...], tuple[str, ...]]:
    """Return what every phrase is in English."""
    phrases = {key: (value,) for key, value in numbers.items()}
    pairs = [(phrase, english) for english, said in words.items() for phrase in said.split(", ")]
    pairs += [*zip(weekdays.split(), _WEEKDAYS, strict=True), *zip(months.split(), _MONTHS, strict=True)]
    for phrase, english in pairs:
        phrases[tuple(_plain(phrase).split())] = tuple(english.split())
    return phrases


# ---------- plant names ----------


def _german_forms(words: list[str]) -> set[str]:
    """Return a plant name in singular and plural, and as "Tomatenpflanzen" or "Salatköpfe"."""
    first = "".join(words)
    bases = {first}
    if len(words) > 1:  # "Rote Bete": "roten Beten", "roter Bete"
        bases |= {f"{words[0]}{end}{''.join(words[1:])}" for end in ("n", "r", "s")}
    plural = {base + end for base in bases for end in ("", "n", "en", "e", "s", "se", "er")}
    grown = ("pflanze", "pflanzen", "setzling", "setzlinge", "samen", "kopf", "kopfe")
    return plural | {f"{first}{joint}{end}" for joint in ("", "n", "en") for end in grown}


def _french_forms(words: list[str]) -> set[str]:
    """Return a plant name in singular and plural: any of the words can have an ending."""
    forms = {""}
    for word in words:
        forms = {form + word + end for form in forms for end in ("", "s", "x")}
    return forms


@dataclass(frozen=True, slots=True)
class Language:
    """How a language is said."""

    phrases: dict[tuple[str, ...], tuple[str, ...]]
    longest: int
    plant_forms: Callable[[list[str]], set[str]]
    spoken_names: dict[str, tuple[str, ...]]  # names that are not in the crop list


def _language(phrases: dict[tuple[str, ...], tuple[str, ...]], forms: Callable[[list[str]], set[str]], names: dict[str, tuple[str, ...]]) -> Language:
    return Language(phrases, max(map(len, phrases)), forms, names)


LANGUAGES: dict[str, Language] = {
    "de": _language(
        _phrases(
            _DE, "Montag Dienstag Mittwoch Donnerstag Freitag Samstag Sonntag",
            "Januar Februar März April Mai Juni Juli August September Oktober November Dezember", _german_numbers(),
        ) | {("sonnabend",): ("saturday",), ("janner",): ("january",)},
        _german_forms,
        {"cabbage": ("Kohl", "Kraut"), "lettuce": ("Kopfsalat",), "green_bean": ("Gartenbohne",)},
    ),
    "fr": _language(
        _phrases(
            _FR, "lundi mardi mercredi jeudi vendredi samedi dimanche",
            "janvier février mars avril mai juin juillet août septembre octobre novembre décembre", _french_numbers(),
        ),
        _french_forms,
        {"green_bean": ("Haricot",)},
    ),
}


def plant_forms(name: str, language: str) -> set[str]:
    """Return the ways a plant name is said, without spaces."""
    forms: set[str] = set()
    for part in re.sub(r"\([^)]*\)", " ", name).split("/"):
        if words := [_plain(word) for word in _split(part) if word != ","]:
            forms |= LANGUAGES[language].plant_forms(words)
    return forms


# ---------- translate ----------


def translate(sentence: str, language: str, is_plant: Callable[[list[str]], object]) -> list[str]:
    """Return a German or French sentence as words the parser knows."""
    known = LANGUAGES[language]
    raw = _split(sentence)
    plain = [_plain(word) for word in raw]
    words: list[str] = []
    i = 0
    while i < len(plain):
        if plain[i] == "," or plain[i][0].isdigit():
            words.append(Word(plain[i], raw[i]))
            i += 1
            continue
        phrase = next((n for n in range(min(known.longest, len(plain) - i), 0, -1) if tuple(plain[i : i + n]) in known.phrases), 0)
        plant = next((n for n in range(min(5, len(plain) - i), 0, -1) if "," not in plain[i : i + n] and is_plant(plain[i : i + n])), 0)
        size = max(plant, phrase, 1)
        said = " ".join(raw[i : i + size])
        if phrase and phrase >= plant:
            english = known.phrases[tuple(plain[i : i + size])]
            words += [Word(english[0], said), *(Word(word) for word in english[1:])]
        else:
            words.append(Word(UNKNOWN + "".join(plain[i : i + size]), said))
        i += size
    return _in_order(words)


def _in_order(words: list[str]) -> list[str]:
    """Put the few things in the English order where the order matters."""
    result: list[str] = []
    i = 0
    while i < len(words):
        word, after = words[i], words[i + 1 : i + 4]
        if word == _AGO:  # "vor drei Tagen", "il y a trois jours"
            if len(after) > 1 and after[1] in ("days", "week", "weeks"):
                result += [*after[:2], word]
                i += 3
                continue
        elif word == "bed" and after[:1] == ["a"]:  # "le bac un"
            result += [word, Word("1", as_said(after[:1]))]
            i += 2
            continue
        elif word == _ORDINAL:  # "le 1er mai"
            pass
        elif after[:1] == ["last"] and (word == "week" or word in _WEEKDAYS):  # "lundi dernier"
            result += [after[0], word]
            i += 2
            continue
        elif after[1:3] == ["and", "half"] and after[0] in ("kilo", "pond") and (word == "a" or word[0].isdigit()):
            number = 1.0 if word == "a" else float(word.replace(",", "."))  # "deux kilos et demi"
            result += [Word(str(number + 0.5), as_said([word])), after[0]]
            i += 4
            continue
        else:
            result.append(word)
        i += 1
    return result
