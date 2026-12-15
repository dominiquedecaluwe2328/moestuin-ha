"""Generate data/companions.json: good and bad neighbours per crop (companion planting).

Based on common Dutch/Belgian companion-planting tables. Pairs are symmetric:
listing ("tomato", "basil") makes basil a friend of tomato and the other way round.
Run: python tools/gen_companions.py
"""
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent / "custom_components" / "moestuin" / "data"

CABBAGES = ["kale", "brussels_sprouts", "broccoli", "cauliflower", "cabbage", "red_cabbage",
            "savoy_cabbage", "kohlrabi", "chinese_cabbage"]
ONIONS = ["onion", "onion_seed", "shallot", "spring_onion", "garlic", "leek", "chives"]
BEANS = ["pea", "snow_pea", "broad_bean", "green_bean", "runner_bean"]
CUCURBITS = ["cucumber", "gherkin", "courgette", "pumpkin", "melon"]

GOOD = {
    "tomato": ["basil", "parsley", "carrot", "chives", "garlic", "onion", "lettuce", "celery",
               "asparagus", "spinach", "marigold", "oregano", "thyme"],
    "cucumber": ["dill", "lettuce", "onion", "pea", "green_bean", "sweet_corn", "celery", "radish"],
    "gherkin": ["dill", "lettuce", "onion", "pea", "green_bean", "sweet_corn"],
    "courgette": ["sweet_corn", "green_bean", "runner_bean", "dill", "onion", "lettuce"],
    "pumpkin": ["sweet_corn", "runner_bean", "green_bean"],
    "melon": ["sweet_corn", "lettuce"],
    "bell_pepper": ["basil", "carrot", "onion", "oregano"],
    "chili_pepper": ["basil", "carrot", "onion", "oregano"],
    "eggplant": ["green_bean", "basil", "spinach"],
    "lettuce": ["carrot", "radish", "strawberry", "onion", "leek", "dill", "chervil", "pea", "chives", "beetroot", "kohlrabi"],
    "endive": ["leek", "fennel"],
    "spinach": ["strawberry", "radish", "pea", "broad_bean", "kohlrabi", "cabbage", "potato", "coriander"],
    "lambs_lettuce": ["onion", "leek"],
    "swiss_chard": ["cabbage", "kale", "onion", "lettuce"],
    "radish": ["carrot", "pea", "chervil", "parsnip"],
    "carrot": ["onion", "onion_seed", "shallot", "leek", "chives", "radish", "pea", "rosemary", "sage"],
    "beetroot": ["onion", "kohlrabi", "cabbage", "garlic", "green_bean"],
    "parsnip": ["onion", "garlic"],
    "celeriac": ["leek", "cabbage", "cauliflower", "green_bean", "tomato", "cucumber"],
    "celery": ["leek", "cabbage", "cauliflower", "green_bean"],
    "leaf_celery": ["leek", "cabbage", "tomato"],
    "leek": ["carrot", "celeriac", "celery", "strawberry", "tomato"],
    "potato": ["broad_bean", "green_bean", "cabbage", "kale", "spinach", "sweet_corn"],
    "pea": ["turnip", "sweet_corn", "carrot"],
    "snow_pea": ["carrot", "radish", "lettuce", "cucumber", "sweet_corn"],
    "broad_bean": ["potato", "spinach", "lettuce"],
    "green_bean": ["potato", "celery", "strawberry", "cabbage", "savoy_cabbage", "sweet_corn"],
    "runner_bean": ["sweet_corn", "pumpkin", "courgette"],
    "strawberry": ["onion", "garlic", "leek", "chives", "spinach", "lettuce"],
    "asparagus": ["parsley", "basil"],
    "basil": ["cucumber"],
    "parsley": ["radish"],
    "dill": ["cabbage", "cauliflower", "kohlrabi"],
    "thyme": ["cabbage", "brussels_sprouts", "strawberry"],
    "sage": ["cabbage", "kale", "cauliflower"],
    "rosemary": ["cabbage", "broccoli", "sage"],
    "mint": ["cabbage", "kale"],
    "chervil": ["lettuce"],
    "salsify": ["leek", "lettuce"],
    "cress": ["radish", "lettuce"],
    "fennel": ["cucumber", "lettuce", "leek"],
    "ground_cherry": ["basil"],
    "summer_purslane": ["sweet_corn"],
}
for cabbage in CABBAGES:
    GOOD.setdefault(cabbage, []).extend(["celery", "celeriac", "dill", "spinach", "beetroot", "thyme", "sage", "lettuce"])

BAD = {
    "tomato": ["potato", "fennel", "pea", "kohlrabi", "cucumber"],
    "potato": ["tomato", "eggplant", "celery", "celeriac", "ground_cherry"] + CUCURBITS,
    "fennel": ["tomato", "bell_pepper", "chili_pepper", "eggplant", "kohlrabi", "coriander", "dill",
               "green_bean", "runner_bean", "broad_bean", "caraway"],
    "lettuce": ["parsley", "celery", "celeriac"],
    "spinach": ["swiss_chard", "beetroot"],
    "swiss_chard": ["beetroot"],
    "beetroot": ["runner_bean"],
    "carrot": ["dill", "parsnip"],
    "strawberry": CABBAGES,
    "mustard": CABBAGES + ["radish", "turnip"],
    "asparagus": ["onion", "garlic", "potato", "shallot"],
    "sage": ["cucumber", "onion"],
    "parsley": ["mint"],
    "chives": ["pea", "green_bean", "broad_bean"],
    "sweet_corn": ["celery"],
}
for onion in ONIONS:
    BAD.setdefault(onion, []).extend(BEANS)


def main() -> None:
    crops = json.loads((BASE / "crops.json").read_text(encoding="utf-8"))["crops"]
    ids = {crop["id"] for crop in crops}
    result: dict[str, dict[str, set[str]]] = {i: {"friends": set(), "enemies": set()} for i in ids}

    def link(kind: str, table: dict[str, list[str]]) -> None:
        for crop, others in table.items():
            for other in others:
                if crop in ids and other in ids and other != crop:
                    result[crop][kind].add(other)
                    result[other][kind].add(crop)

    link("enemies", BAD)
    link("friends", GOOD)
    for item in result.values():
        item["friends"] -= item["enemies"]  # a bad match always wins
    out = {
        crop: {"friends": sorted(item["friends"]), "enemies": sorted(item["enemies"])}
        for crop, item in sorted(result.items())
        if item["friends"] or item["enemies"]
    }
    (BASE / "companions.json").write_text(json.dumps(out, indent=1) + "\n", encoding="utf-8")
    print(f"{len(out)} crops with companions")


if __name__ == "__main__":
    main()
