"""Write data/yields.json: how much of each crop to grow per person per year.

Numbers for the main vegetables are the advice for a family of four from
plukkers.com ("Hoeveel zaaien en planten voor een gezin"), divided by four.
Crops missing there use the plants-per-person table of harvesttotable.com.
Herbs, flowers and rare crops are our own estimate per household ("hh").

Keys per crop:
  pp / hh          plants per person, or per household whatever its size
  batches          number of sowings spread over the season (default 1)
  long             picked over a long time, or left in the bed until needed
  perennial        stays in its bed for years
  harvest_after    years before the first real harvest
"""

import json
from pathlib import Path

DATA = Path(__file__).parent.parent / "custom_components" / "moestuin" / "data"

PER_PERSON = {
    # crop: (plants per person, batches, long)
    "tomato": (4, 1, True), "cucumber": (1, 1, True), "courgette": (0.5, 1, True), "pumpkin": (1, 1, False),
    "bell_pepper": (2.5, 1, True), "chili_pepper": (0.5, 1, True), "eggplant": (1, 1, True),
    "lettuce": (10, 4, False), "romaine": (6, 3, False), "endive": (3, 1, False), "spinach": (15, 2, False),
    "rocket": (10, 3, False), "lambs_lettuce": (20, 1, True), "swiss_chard": (2, 1, True), "kale": (4, 1, True),
    "cavolo_nero": (2, 1, True), "brussels_sprouts": (1.5, 1, True), "broccoli": (3, 1, False),
    "cauliflower": (2, 1, False), "romanesco": (2, 1, False), "cabbage": (1.5, 1, False),
    "red_cabbage": (1.5, 1, False), "savoy_cabbage": (1.5, 1, True), "pointed_cabbage": (1.5, 1, False),
    "chinese_cabbage": (5, 1, False), "pak_choi": (4, 2, False), "kohlrabi": (4, 2, False), "radish": (20, 4, False),
    "carrot": (50, 2, False), "beetroot": (8, 2, False), "parsnip": (10, 1, True), "celeriac": (2, 1, False),
    "celery": (5, 1, False), "leek": (15, 1, True), "onion": (50, 1, False), "onion_seed": (50, 1, False),
    "red_onion": (15, 1, False), "spring_onion": (30, 3, False), "shallot": (10, 1, False), "garlic": (12, 1, False),
    "potato": (12.5, 1, False), "pea": (37.5, 1, True), "snow_pea": (20, 1, True), "marrowfat_pea": (30, 1, True),
    "broad_bean": (8, 1, True), "green_bean": (8, 2, False), "runner_bean": (6, 1, True), "sweet_corn": (6, 1, False),
    "gherkin": (1, 1, True), "melon": (1, 1, True), "watermelon": (0.5, 1, True), "ground_cherry": (0.5, 1, True),
    "summer_purslane": (6, 1, False), "winter_purslane": (10, 1, True), "turnip": (8, 1, False),
    "turnip_greens": (20, 2, False), "daikon": (3, 1, False), "salsify": (10, 1, True), "fennel": (3, 1, False),
    "chicory": (10, 1, True), "radicchio": (5, 1, False), "mizuna": (4, 2, False), "hamburg_parsley": (6, 1, True),
    "jerusalem_artichoke": (1.5, 1, True), "oca": (2, 1, False), "nz_spinach": (1, 1, True), "watercress": (6, 1, True),
}
PER_HOUSEHOLD = {
    "basil": (4, 1, True), "parsley": (4, 1, True), "dill": (6, 2, False), "coriander": (8, 2, False),
    "chervil": (8, 2, False), "leaf_celery": (3, 1, True), "savory": (2, 1, True), "marjoram": (2, 1, True),
    "borage": (2, 1, True), "nasturtium": (3, 1, True), "chamomile": (4, 1, True), "calendula": (4, 1, True),
    "shiso": (2, 1, True), "stevia": (1, 1, True), "lemongrass": (1, 1, True), "cress": (100, 2, False),
    "sorrel": (3, 1, True), "salad_burnet": (2, 1, True),
}
# Stay in place for years. (plants, per person?, years before the first real harvest)
PERENNIAL = {
    "strawberry": (8, True, 0), "asparagus": (12.5, True, 2), "rhubarb": (1, True, 1), "artichoke": (2, False, 0),
    "chives": (2, False, 0), "garlic_chives": (2, False, 0), "thyme": (2, False, 0), "oregano": (1, False, 0),
    "sage": (1, False, 0), "rosemary": (1, False, 0), "mint": (1, False, 0), "lovage": (1, False, 0),
    "tarragon": (1, False, 0), "lemon_balm": (1, False, 0), "bay_laurel": (1, False, 0), "lavender": (2, False, 0),
    "hyssop": (1, False, 0), "lemon_verbena": (1, False, 0), "curry_plant": (1, False, 0),
    "wild_garlic": (10, False, 0), "horseradish": (1, False, 0),
}


def main() -> None:
    """Write the file."""
    out: dict[str, dict] = {}
    for key, table in (("pp", PER_PERSON), ("hh", PER_HOUSEHOLD)):
        for crop, (amount, batches, long) in table.items():
            out[crop] = {key: amount}
            if batches > 1:
                out[crop]["batches"] = batches
            if long:
                out[crop]["long"] = True
    for crop, (amount, per_person, years) in PERENNIAL.items():
        out[crop] = {"pp" if per_person else "hh": amount, "long": True, "perennial": True}
        if years:
            out[crop]["harvest_after"] = years
    text = ",\n".join(f'  "{crop}": {json.dumps(out[crop])}' for crop in sorted(out))
    (DATA / "yields.json").write_text("{\n" + text + "\n}\n", encoding="utf-8")


if __name__ == "__main__":
    main()
