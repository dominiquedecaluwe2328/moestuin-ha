"""Texts from the data files in more languages than Dutch and English.

The data files hold every text in Dutch and English. For every other language the
English text is looked up in data/i18n/<language>.json, made by tools/gen_i18n.py. A text that
has no translation is shown in English.
"""

from __future__ import annotations

from collections.abc import Mapping
import json
from pathlib import Path
from typing import Any

from .const import DEFAULT_LANGUAGE

FOLDER = Path(__file__).parent / "data" / "i18n"
# How the languages are called in the questions for the AI.
LANGUAGE_NAMES = {"nl": "Dutch", "en": "English", "fr": "French", "de": "German",
                  "it": "Italian", "pl": "Polish", "pt": "European Portuguese",
                  "es": "European Spanish", "gl": "Galician"}
BUILT_IN = ("nl", "en")  # these are in the data files themselves


def pick[T](texts: Mapping[str, T], language: str) -> T:
    """Return the text in a language, or else in English or Dutch."""
    return texts.get(language) or texts.get("en") or texts[DEFAULT_LANGUAGE]


class Translations:
    """The texts and plant names of one language."""

    def __init__(self, language: str, texts: dict[str, str], aliases: dict[str, list[str]]) -> None:
        """Initialize the translations."""
        self.language = language
        self.aliases = aliases  # other plant names, per crop
        self._texts = texts

    @classmethod
    def load(cls, language: str) -> Translations | None:
        """Load a language, or return None when it needs no loading. Blocking: run it in the executor."""
        path = FOLDER / f"{language}.json"
        if language in BUILT_IN or not path.exists():
            return None
        with path.open(encoding="utf-8") as file:
            return cls(language, **json.load(file))

    def text(self, english: str) -> str:
        """Return the translation of an English text, or the text itself."""
        return self._texts.get(english, english)

    def add_to(self, data: Any) -> None:
        """Add the language to everything in data that has an English text."""
        if isinstance(data, list):
            for item in data:
                self.add_to(item)
        elif isinstance(data, dict):
            if "en" not in data:
                for item in data.values():
                    self.add_to(item)
            elif isinstance(data["en"], list):
                data[self.language] = [self.text(text) for text in data["en"]]
            else:
                data[self.language] = self.text(data["en"])


def load_data(path: Path, translations: Translations | None = None) -> Any:
    """Load a data file, with the texts of another language. Blocking: run it in the executor."""
    with path.open(encoding="utf-8") as file:
        data = json.load(file)
    if translations:
        translations.add_to(data)
    return data
