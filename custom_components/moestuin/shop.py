"""Links to a seed shop ("buy seeds"), for example with an affiliate agreement."""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
from urllib.parse import quote_plus

SHOP_FILE = Path(__file__).parent / "data" / "shops.json"


@dataclass(frozen=True, slots=True)
class Shop:
    """A seed shop with a search url template containing {query}."""

    name: str
    url_template: str

    @classmethod
    def load(cls, path: Path = SHOP_FILE) -> Shop:
        """Load the shop from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        return cls(name=raw.get("name", ""), url_template=raw.get("url_template", ""))

    @property
    def active(self) -> bool:
        """Return True when links can be made."""
        return "{query}" in self.url_template

    def url(self, crop_name: str) -> str | None:
        """Return the shop link for a crop, or None."""
        if not self.active:
            return None
        return self.url_template.replace("{query}", quote_plus(crop_name))
