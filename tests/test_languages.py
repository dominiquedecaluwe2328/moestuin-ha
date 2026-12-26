"""Tests for French and German, next to Dutch and English."""

from datetime import date, datetime
import importlib.util
import json
from pathlib import Path
import re
import shutil
import string
import subprocess

import pytest

from custom_components.moestuin import locations, microgreens, setup_wizard, texts, weekly
from custom_components.moestuin.climate import COOL, MILD
from custom_components.moestuin.const import CONF_LANGUAGE, LANGUAGES
from custom_components.moestuin.crops import CropDatabase
from custom_components.moestuin.guide import guide_list, guide_plant
from custom_components.moestuin.i18n import LANGUAGE_NAMES, Translations
from custom_components.moestuin.microgreens import MicrogreenDatabase
from custom_components.moestuin.pests import Pests
from custom_components.moestuin.tips import Tips
from custom_components.moestuin.weekly import weekly_message

ROOT = Path(__file__).parent.parent
COMPONENT = ROOT / "custom_components" / "moestuin"
ADDED = ["fr", "de"]
DATABASES = {language: CropDatabase.load(language=language) for language in ADDED}


def leaves(data, path: str = "") -> dict[str, str]:
    """Return every text in a translation file by its path."""
    if isinstance(data, dict):
        return {k: v for key, value in data.items() for k, v in leaves(value, f"{path}.{key}").items()}
    return {path: data}


def placeholders(value: str) -> set[str]:
    """Return the names between braces."""
    return {name for _, name, _, _ in string.Formatter().parse(value) if name}


@pytest.mark.parametrize("language", LANGUAGES)
def test_translation_files(language: str) -> None:
    """Every language has the same texts for the setup screens, entities and actions."""
    english = leaves(json.loads((COMPONENT / "translations" / "en.json").read_text(encoding="utf-8")))
    other = leaves(json.loads((COMPONENT / "translations" / f"{language}.json").read_text(encoding="utf-8")))
    assert other.keys() == english.keys()
    assert all(placeholders(other[key]) == placeholders(value) for key, value in english.items())


@pytest.mark.parametrize("module", [texts, weekly, locations, microgreens])
def test_messages(module) -> None:
    """Every message exists in all languages, with the same values to fill in."""
    assert set(module.TEXTS) == set(LANGUAGES) == set(LANGUAGE_NAMES) == set(texts.MONTHS) == set(setup_wizard.BED_NAMES)
    for language in LANGUAGES:
        assert module.TEXTS[language].keys() == module.TEXTS["en"].keys()
        for key, value in module.TEXTS["en"].items():
            assert placeholders(module.TEXTS[language][key]) == placeholders(value), (language, key)


@pytest.mark.parametrize("language", ADDED)
def test_main_list_is_translated(language: str) -> None:
    """Crops of the main list, tips, pests and microgreens have no English left."""
    known = Translations.load(language)._texts
    # Growing advice is never the same in two languages; names such as Radicchio can be.
    for item in (*DATABASES[language].crops, *DATABASES[language].varieties):
        assert item.names[language]
        for tip in item.tips.values():
            if len(tip["en"]) > 60:
                assert tip[language] != tip["en"], item.id
    tips = Tips.load(language=language)
    for month in range(1, 13):
        assert not set(tips.for_month(month, language)) & set(tips.for_month(month, "en"))
    pests = Pests.load(language=language)
    for item in (pests.get(pest_id) for pest_id in pests.ids):
        assert item["symptoms"][language] != item["symptoms"]["en"]
        assert len(item["remedies"][language]) == len(item["remedies"]["en"])
        assert not set(item["remedies"][language]) & set(item["remedies"]["en"])
    for crop in MicrogreenDatabase.load(language=language).items:
        assert crop.tips["grow"][language] != crop.tips["grow"]["en"]
        assert crop.name[language] == known.get(crop.name["en"], crop.name["en"])


def test_numbers_survive() -> None:
    """A distance or amount in the advice is the same in every language."""
    for language in ADDED:
        for text, value in Translations.load(language)._texts.items():
            numbers = [sorted(set(re.findall(r"\d+", part))) for part in (text, value)]
            assert numbers[0] == numbers[1], (text, value)


def test_find_in_own_language() -> None:
    """A plant is found by its name and other names in the language of the user."""
    french, german = DATABASES["fr"], DATABASES["de"]
    assert french.find("Endive").id == "chicory"  # the English endive is "chicorée"
    assert CropDatabase.load().find("Endive").id == "endive"
    assert french.find("tomate").id == german.find("Tomate").id == "tomato"
    assert german.find("Karotte").id == german.find("Möhre").id == "carrot"
    assert german.find("Vogerlsalat").id == "lambs_lettuce"
    assert german.find_variety("Tomate 'Ochsenherz'").id == german.find_variety("Oxheart").id
    for language, db in DATABASES.items():
        for crop in db.all_crops:
            assert db.find(crop.name(language)) is crop, (language, crop.id)


@pytest.mark.parametrize("language", ADDED)
def test_guide_is_translated(language: str) -> None:
    """Every plant and variety of the encyclopedia has its advice in the language."""
    database = DATABASES[language]
    for item in (*database.all_crops, *database.all_varieties):
        for key, tip in item.tips.items():
            if len(tip["en"]) > 60:
                assert tip[language] != tip["en"], (item.id, key)


@pytest.mark.parametrize("language", ADDED)
def test_guide(language: str) -> None:
    """The encyclopedia works in every language, in alphabetical order without accents."""
    names = [item["name"] for item in guide_list(DATABASES[language], language)]
    assert len(names) == len(guide_list(DATABASES[language], "en"))
    if language == "fr":
        assert names.index("Épinard") < names.index("Fenouil bulbeux") < names.index("Tomate")
    plant = guide_plant(DATABASES[language], "tomato", language)
    assert plant["tips"]["care"] == DATABASES[language].get("tomato").tips["care"][language]


@pytest.mark.parametrize(
    ("language", "cool", "mild"),
    [
        ("fr", "à partir du début juin", "à partir de la mi-avril"),
        ("de", "ab Anfang Juni", "ab Mitte April"),
    ],
)
def test_frost_dates(language: str, cool: str, mild: str) -> None:
    """The frost date in the advice follows the climate in French and German too."""
    count = 0
    for zone, wanted in ((COOL, cool), (MILD, mild)):
        db = CropDatabase.load(zone=zone, language=language)
        for item in (*db.crops, *db.varieties):
            for tip in item.tips.values():
                assert "mi-mai" not in tip[language] and "Mitte Mai" not in tip[language], item.id
                count += wanted in tip[language]
    assert count > 4


@pytest.mark.parametrize("language", ADDED)
def test_day(language: str) -> None:
    """Dates are written as people in the country do."""
    assert texts.day_text(date(2027, 5, 3), language) == {"fr": "3 mai", "de": "3. Mai"}[language]


@pytest.mark.parametrize("language", ADDED)
async def test_garden(hass, aioclient_mock, entry, language: str) -> None:
    """A garden in this language has plants, tips and the weekend message in it."""
    aioclient_mock.get(re.compile(r"https://\w+\.wikipedia\.org/.*"), status=404)
    hass.config_entries.async_update_entry(entry, data={**entry.data, CONF_LANGUAGE: language})
    await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    data = entry.runtime_data
    name = {"fr": "Carotte", "de": "Möhre"}[language]
    response = await hass.services.async_call(
        "moestuin", "add_plant", {"crop": name}, blocking=True, return_response=True
    )
    assert response["name"] == name
    plant = data.garden.plants[0]
    assert plant.crop_id == "carrot"
    assert plant.tips(language)["care"] == data.crops.get("carrot").tips["care"][language]
    assert texts.TEXTS[language]["label.sun"] in plant.describe(language, "open")
    message = weekly_message(data, datetime(2027, 5, 15, 8))
    assert {"fr": "À semer", "de": "säen"}[language] in message


@pytest.mark.skipif(shutil.which("node") is None, reason="needs Node.js")
def test_card_texts() -> None:
    """The screens have every text in every language."""
    script = r"""
      const fs = require("fs");
      const keys = (v, p) => v && typeof v === "object"
        ? Object.entries(v).flatMap(([k, x]) => keys(x, `${p}.${k}`)) : [`${p}:${typeof v}${typeof v === "function" ? v.length : ""}`];
      const out = {};
      for (const [file, name] of JSON.parse(process.argv[1])) {
        const code = fs.readFileSync(`${process.argv[2]}/${file}`, "utf8");
        const start = code.indexOf(`const ${name} = {\n`) + `const ${name} = `.length;
        const texts = new Function(`return ${code.slice(start, code.indexOf("\n};", start) + 2)}`)();
        out[`${file} ${name}`] = Object.fromEntries(Object.entries(texts).map(([lang, t]) => [lang, keys(t, "").sort()]));
      }
      console.log(JSON.stringify(out));
    """
    tables = [
        ("moestuin-card.js", "I18N"), ("moestuin-card.js", "PLACE_TEXT"), ("moestuin-activities.js", "TEXTS"), ("moestuin-guide.js", "TEXTS"),
        ("moestuin-microgreens.js", "TEXTS"), ("moestuin-wizard.js", "TEXTS"), ("moestuin-yearplan.js", "T"),
    ]
    result = subprocess.run(
        ["node", "-e", script, json.dumps(tables), str(COMPONENT / "frontend")], capture_output=True, text=True, check=True
    )
    for table, by_language in json.loads(result.stdout).items():
        assert set(by_language) == set(LANGUAGES), table
        for language, found in by_language.items():
            assert found == by_language["en"], (table, language)


@pytest.mark.parametrize("language", LANGUAGES)
def test_schedules_are_up_to_date(language: str) -> None:
    """The tables in docs follow the calendars. After a change: python3 tools/gen_schedules.py."""
    spec = importlib.util.spec_from_file_location("gen_schedules", ROOT / "tools" / "gen_schedules.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    assert (ROOT / "docs" / "planting-schedules" / f"{language}.md").read_text(encoding="utf-8") == module.build(language)
