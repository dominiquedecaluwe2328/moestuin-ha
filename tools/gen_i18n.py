"""Build data/i18n/fr.json and de.json: the French and German texts of all data files.

The data files hold every text in Dutch and English. For the other languages the
integration looks up the English text in these files (see i18n.py), so a new language
does not touch the data itself.
Run after changing data or translations: python3 tools/gen_i18n.py

tools/i18n/*.txt has one text per line: English¦French¦German. aliases.txt has other names
to find a plant by. Texts that are made from a pattern are translated below and, for the
varieties, in i18n_varieties.py.
Without a translation, a text is shown in English; the script lists what is missing.
"""

from __future__ import annotations

from collections.abc import Iterator
import json
from pathlib import Path
import re
import sys
from typing import Any

import i18n_varieties

HERE = Path(__file__).resolve().parent
SRC = HERE / "i18n"
DATA = HERE.parent / "custom_components" / "moestuin" / "data"
LANGUAGES = ("fr", "de")
FILES = ("crops", "crop_tips", "varieties", "tips", "pests", "microgreens", "guide", "guide_varieties")

# Sentences that many texts in crops.txt start with.
SHARED = {
    "pinch": (
        "Pinch out side shoots weekly and tie the stem to a cane or string.",
        "Supprimez les gourmands chaque semaine et attachez la tige à un tuteur ou une ficelle.",
        "Wöchentlich ausgeizen und den Stängel an Stab oder Schnur anbinden.",
    ),
    "chit": (
        "Chit the seed potatoes for 4 to 6 weeks in a light, cool place first. Earth up once the foliage is 15 to 20 cm tall.",
        "Faites d'abord germer les plants 4 à 6 semaines dans un endroit clair et frais. Buttez quand le feuillage atteint 15 à 20 cm.",
        "Pflanzkartoffeln erst 4 bis 6 Wochen an einem hellen, kühlen Ort vorkeimen. Anhäufeln, wenn das Laub 15 bis 20 cm hoch ist.",
    ),
}

# How to sow and thin: the same sentence for every crop, with other distances.
PATTERNS = [
    (
        r"Sow indoors in a tray or pots(?:, no deeper than (?P<deep>\d+) cm)?\. Prick out (?:into single pots )?at the first true leaf "
        r"and plant out (?P<sp>\d+) cm apart, (?P<row>\d+) cm between rows\.(?P<out> You can also sow outdoors: then thin to \d+ cm"
        r"(?P<head>, because a head needs room)?\.)?",
        lambda m: "Semez à l'intérieur en bac ou en pots" + (f", à {m['deep']} cm de profondeur au plus" if m["deep"] else "")
        + f". Repiquez en pots individuels à la première vraie feuille, puis plantez dehors à {m['sp']} cm sur la ligne, {m['row']} cm entre les lignes."
        + (f" Vous pouvez aussi semer dehors : éclaircissez alors à {m['sp']} cm" + (", car une pomme a besoin de place" if m["head"] else "") + "."
           if m["out"] else ""),
        lambda m: "Drinnen in Schale oder Töpfe säen" + (f", höchstens {m['deep']} cm tief" if m["deep"] else "")
        + f". Beim ersten echten Blatt in eigene Töpfe pikieren und mit {m['sp']} cm Abstand auspflanzen, {m['row']} cm zwischen den Reihen."
        + (f" Du kannst auch draußen säen: dann auf {m['sp']} cm vereinzeln" + (", denn ein Kopf braucht Platz" if m["head"] else "") + "."
           if m["out"] else ""),
    ),
    (
        r"Sow thinly outdoors in rows (?P<row>\d+) cm apart\. Thin to (?P<sp>\d+) cm in the row once seedlings have 2 to 3 true leaves\.",
        lambda m: f"Semez clair dehors en lignes espacées de {m['row']} cm. Éclaircissez à {m['sp']} cm sur la ligne quand les plants ont 2 à 3 vraies feuilles.",
        lambda m: f"Draußen dünn in Reihen mit {m['row']} cm Abstand säen. Auf {m['sp']} cm in der Reihe vereinzeln, sobald die Pflänzchen 2 bis 3 echte Blätter haben.",
    ),
    (
        r"Plant, (?:don't|do not) sow: (?P<sp>\d+) cm apart in the row, (?P<row>\d+) cm between rows\. No thinning(?: needed)?\.",
        lambda m: f"À planter, pas à semer : {m['sp']} cm sur la ligne, {m['row']} cm entre les lignes. Pas d'éclaircissage.",
        lambda m: f"Stecken, nicht säen: {m['sp']} cm Abstand in der Reihe, {m['row']} cm zwischen den Reihen. Kein Vereinzeln.",
    ),
    (
        r"Usually bought as a young plant: no (?:sowing or )?thinning(?: needed)?\. Plant (?P<sp>\d+) cm apart, (?P<row>\d+) cm between rows\."
        r"(?P<own> You can also sow it yourself, but that takes longer\.)?",
        lambda m: f"S'achète le plus souvent en jeune plant : pas d'éclaircissage. Plantez à {m['sp']} cm, {m['row']} cm entre les lignes."
        + (" Vous pouvez aussi semer vous-même, mais c'est plus long." if m["own"] else ""),
        lambda m: f"Meist als Jungpflanze gekauft: kein Vereinzeln nötig. Mit {m['sp']} cm Abstand pflanzen, {m['row']} cm zwischen den Reihen."
        + (" Selbst säen geht auch, dauert aber länger." if m["own"] else ""),
    ),
    (
        r"Sow densely on a damp base or broadcast in the garden; no thinning needed\.",
        lambda m: "Semez serré sur un support humide ou à la volée au jardin ; pas besoin d'éclaircir.",
        lambda m: "Dicht auf feuchte Unterlage oder breitwürfig im Garten säen; kein Vereinzeln nötig.",
    ),
    (
        r"Sow thinly indoors \((?P<deep>[\d.]+) cm deep\)\. Prick out into individual pots once the first true leaf shows; "
        r"plant out at (?P<low>\d+) to (?P<high>\d+) cm tall\.",
        lambda m: f"Semez clair à l'intérieur ({m['deep'].replace('.', ',')} cm de profondeur). Repiquez en pots individuels dès la première vraie feuille ; "
        f"plantez dehors à {m['low']}-{m['high']} cm de haut.",
        lambda m: f"Drinnen dünn säen ({m['deep'].replace('.', ',')} cm tief). In eigene Töpfe pikieren, sobald das erste echte Blatt da ist; "
        f"mit {m['low']} bis {m['high']} cm Höhe auspflanzen.",
    ),
    (
        r"Sow thinly indoors \(1 cm deep\)\. Prick out into individual pots once the first true leaf shows; plant out after mid-May\.",
        lambda m: "Semez clair à l'intérieur (1 cm de profondeur). Repiquez en pots individuels dès la première vraie feuille ; plantez dehors après la mi-mai.",
        lambda m: "Drinnen dünn säen (1 cm tief). In eigene Töpfe pikieren, sobald das erste echte Blatt da ist; nach Mitte Mai auspflanzen.",
    ),
]
# Names of varieties start with the crop, sometimes in a shorter form than in crops.json.
SHORT_NAMES = {
    "Tabasco pepper": ("Piment tabasco", "Tabasco-Chili"), "Sunroot": ("Hélianthi", "Helianthi"), "Onion": ("Oignon", "Zwiebel"),
    "Lupin": ("Lupin", "Lupine"), "Mustard": ("Moutarde", "Senf"), "Phacelia": ("Phacélie", "Phacelia"),
    "White mustard": ("Moutarde blanche", "Gelbsenf"),
}


def lines(name: str) -> Iterator[list[str]]:
    """Read a source file: the parts of every line."""
    for line in (SRC / f"{name}.txt").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            parts = line.split("¦")
            if len(parts) != 3:
                raise ValueError(f"{name}.txt: expected 3 parts: {line}")
            yield parts


def english(data: Any) -> Iterator[str]:
    """Return every English text in a data file."""
    if isinstance(data, dict):
        if "en" in data:
            yield from [data["en"]] if isinstance(data["en"], str) else data["en"]
        else:
            for value in data.values():
                yield from english(value)
    elif isinstance(data, list):
        for value in data:
            yield from english(value)


def table() -> dict[str, tuple[str, str]]:
    """Return the translations written by hand."""
    out: dict[str, tuple[str, str]] = {}
    for path in sorted(SRC.glob("*.txt")):
        if path.stem == "aliases":
            continue
        for parts in lines(path.stem):
            for key, shared in SHARED.items():
                parts = [part.replace(f"{{{key}}}", shared[index]) for index, part in enumerate(parts)]
            source, french, german = parts
            if out.get(source, (french, german)) != (french, german):
                raise ValueError(f"Two translations for: {source}")
            out[source] = (french, german)
    return out


def translate(text: str, known: dict[str, tuple[str, str]]) -> tuple[str, str] | None:
    """Return the French and German text, or None."""
    if text in known:
        return known[text]
    for pattern, *forms in PATTERNS:
        if match := re.fullmatch(pattern, text):
            return tuple(form(match) for form in forms)
    crop, quote, variety = text.partition(" '")
    if quote and (label := SHORT_NAMES.get(crop) or known.get(crop)):
        return tuple(f"{name} '{variety}" for name in label)
    return i18n_varieties.translate(text) or joined(text, known)


def joined(text: str, known: dict[str, tuple[str, str]]) -> tuple[str, str] | None:
    """Translate a text of several sentences, of which some are the same for many plants."""
    if text in known:
        return known[text]
    # The longest known beginning first.
    for end in reversed([match.start() for match in re.finditer(r"(?<=\.) (?=[A-Z])", text)]):
        if (first := known.get(text[:end])) and (rest := joined(text[end + 1 :], known)):
            return tuple(f"{one} {two}" for one, two in zip(first, rest, strict=True))
    return None


def main() -> int:
    known = table()
    out: dict[str, dict[str, Any]] = {language: {"texts": {}, "aliases": {}} for language in LANGUAGES}
    texts = dict.fromkeys(
        text for name in FILES for text in english(json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))) if text
    )
    missing = []
    for text in texts:
        if (found := translate(text, known)) is None:
            missing.append(text)
            continue
        for language, value in zip(LANGUAGES, found, strict=True):
            if value != text:  # the same in both languages: nothing to look up
                out[language]["texts"][text] = value
    print(f"{len(texts)} texts, {len(missing)} without a translation", *missing[:20], sep="\n")
    for crop_id, *aliases in lines("aliases"):
        for language, value in zip(LANGUAGES, aliases, strict=True):
            if value:
                out[language]["aliases"][crop_id] = value.split(";")
    for language, data in out.items():
        path = DATA / "i18n" / f"{language}.json"
        path.parent.mkdir(exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
