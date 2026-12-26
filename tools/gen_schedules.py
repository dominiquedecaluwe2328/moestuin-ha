"""Build docs/planting-schedules: when to sow, plant and harvest per region, as tables to read or share.

The tables follow from the calendars and rules of the integration itself.
Run after changing a calendar or name, in an environment with Home Assistant:
python3 tools/gen_schedules.py
"""

from __future__ import annotations

import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from custom_components.moestuin.climate import ZONES  # noqa: E402
from custom_components.moestuin.const import ACTIONS, LANGUAGES  # noqa: E402
from custom_components.moestuin.crops import CropDatabase  # noqa: E402
from custom_components.moestuin.texts import month_ranges, text  # noqa: E402

FOLDER = ROOT / "docs" / "planting-schedules"
TITLES = {
    "nl": ("Zaai-, plant- en oogstschema per streek", "Gewas",
           "Richttijden in hele maanden. Kijk altijd naar het weer en de laatste vorst in je eigen tuin."),
    "en": ("Sowing, planting and harvest schedule per region", "Crop",
           "A guide in whole months. Always check the weather and the last frost in your own garden."),
    "fr": ("Calendrier de semis, de plantation et de récolte par région", "Plante",
           "Repères en mois entiers. Tenez toujours compte de la météo et des dernières gelées chez vous."),
    "de": ("Aussaat-, Pflanz- und Erntekalender nach Region", "Pflanze",
           "Richtwerte in ganzen Monaten. Achte immer auf das Wetter und den letzten Frost in deinem Garten."),
}


def build(language: str) -> str:
    """Return the schedules for all regions in one language."""
    crops = CropDatabase.load(language=language)
    names = json.loads(
        (ROOT / "custom_components" / "moestuin" / "translations" / f"{language}.json").read_text(encoding="utf-8")
    )["selector"]["climate"]["options"]
    title, crop_label, note = TITLES[language]
    rows = [crop for crop in crops.crops if crop.sow_outdoors or crop.plant_out]
    rows.sort(key=lambda crop: crop.name(language).casefold())
    lines = [f"# {title}", "", note]
    for zone in ZONES:
        lines += ["", f"## {names[zone]}", ""]
        lines.append(f"| {crop_label} | " + " | ".join(text(language, action) for action in ACTIONS) + " |")
        lines.append("|---" * (len(ACTIONS) + 1) + "|")
        for crop in rows:
            months = crops.region_months(crop.id)[zone]
            cells = [month_ranges(months[action], language) if months[action] else "" for action in ACTIONS]
            lines.append(f"| {crop.name(language)} | " + " | ".join(cells) + " |")
    return "\n".join(lines) + "\n"


def main() -> None:
    """Write one file per language."""
    FOLDER.mkdir(parents=True, exist_ok=True)
    for language in LANGUAGES:
        (FOLDER / f"{language}.md").write_text(build(language), encoding="utf-8")


if __name__ == "__main__":
    main()
