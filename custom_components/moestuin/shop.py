"""Links to a seed shop ("buy seeds"), for example with an affiliate agreement."""

from __future__ import annotations

from dataclasses import dataclass, field
import json
from pathlib import Path
from urllib.parse import quote, quote_plus

SHOP_FILE = Path(__file__).parent / "data" / "shops.json"
PRODUCTS_FILE = Path(__file__).parent / "data" / "shop_products.json"


@dataclass(frozen=True, slots=True)
class Shop:
    """A seed shop with a search url template containing {query}.

    products maps the id of a plant or variety to its own product page. partner_template
    wraps that page in the partner link: {url} is the page, {url_encoded} the escaped page.
    """

    name: str
    url_template: str
    partner_template: str = ""
    products: dict[str, str] = field(default_factory=dict)

    @classmethod
    def load(cls, path: Path = SHOP_FILE, products_path: Path = PRODUCTS_FILE) -> Shop:
        """Load the shop from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        with products_path.open(encoding="utf-8") as file:
            products = json.load(file)
        return cls(
            name=raw.get("name", ""),
            url_template=raw.get("url_template", ""),
            partner_template=raw.get("partner_template", ""),
            products=products,
        )

    @property
    def active(self) -> bool:
        """Return True when links can be made."""
        return "{query}" in self.url_template

    def url(self, crop_name: str, plant_id: str | None = None) -> str | None:
        """Return the product page of a plant, else a search for its name, or None."""
        if not self.active:
            return None
        if page := self.products.get(plant_id or ""):
            return self._partner(page)
        return self._partner(self.url_template.replace("{query}", quote_plus(crop_name)))

    def _partner(self, page: str) -> str:
        """Turn a shop page into a partner link, when there is an agreement."""
        if not self.partner_template:
            return page
        return self.partner_template.replace("{url_encoded}", quote(page, safe="")).replace("{url}", page)
