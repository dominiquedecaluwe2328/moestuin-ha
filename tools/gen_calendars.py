"""Build data/calendars.json: the calendars for climates where the seasons are turned around.

Most climate zones follow from the lowland calendar with a few rules (see climate.py). Where
winter hardly freezes and summer is too hot, that does not work: there lettuce, carrots and
cabbages grow in winter. This file has the months for those zones, per group of crops.
Run after changing it: python3 tools/gen_calendars.py

Sources, compared per crop:
- "tropical" (south Florida and other places without frost): the South Florida column of the
  Florida Vegetable Gardening Guide, VH021, University of Florida/IFAS.
- "warm" (almost no frost, hot summers): the North and Central Florida columns of the same guide,
  the planting guides of the UC Master Gardeners of San Diego and Ventura County, the fall
  planting dates of Texas A&M AgriLife for the south of Texas, and for southern Italy the
  sowing months of peas and broad beans (October to January) and French beans (from March).
- "mild" gets a second planting of cabbages in late summer and broad beans sown in autumn, as is
  usual in central Italy and in North Carolina.
Herbs, flowers and field crops that are not in those guides follow the most similar vegetable.
"""

from __future__ import annotations

import json
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "custom_components" / "moestuin" / "data"
ACTIONS = ("sow_indoors", "sow_outdoors", "plant_out", "harvest")

# Months as digits, with a, b and c for October, November and December, in the order
# sow indoors / sow outdoors / plant out / harvest.
GROUPS: dict[str, tuple[str, str, str]] = {
    # group: (warm, tropical, crops)
    "tomato": ("12/34/34/6789", "89ab/9ab/9abc1/bc12345", "tomato tomatillo ground_cherry litchi_tomato"),
    "pepper": (
        "12/45/45/6789a", "789a/9a/9ab12/bc12345",
        "bell_pepper chili_pepper eggplant habanero aji tabasco_pepper rocoto scarlet_eggplant gboma",
    ),
    "cucumber": ("3/45/45/678", "9a1/9abc12/9abc12/bc1234", "cucumber gherkin cucamelon west_indian_gherkin"),
    "courgette": ("23/3458/345/56789a", "89a1/9abc123/9abc123/abc12345", "courgette pattypan round_courgette"),
    "pumpkin": (
        "3/456/45/789a", "81/8912/8912/bc1456",
        "pumpkin butternut hokkaido spaghetti_squash cushaw shark_fin_squash winter_melon",
    ),
    "melon": ("3/45/45/78", "bc1/c123/c123/3456", "melon watermelon kiwano"),
    "bean": ("3/3458/45/567ab", "9a/9abc123/9ab/bc12345", "green_bean runner_bean borlotti"),
    "dry_bean": ("3/34/4/78", "9/9ab/9a/c123", "dry_bean edamame"),
    "corn": ("3/345/4/678", "9ab/abc123/ab/123456", "sweet_corn popcorn"),
    "lettuce": (
        "89a1/9ab12/ab23/bc12345", "89ab1/9abc12/abc12/bc1234",
        "lettuce butterhead oak_leaf batavia romaine iceberg_lettuce celtuce",
    ),
    "endive": (
        "89/9a/ab/bc123", "89a/9ab12/ab12/bc1234",
        "endive escarole frisee radicchio sugarloaf catalogna",
    ),
    "spinach": (
        "9/abc12/a/bc1234", "a/abc12/a/bc123",
        "spinach lambs_lettuce winter_purslane strawberry_spinach agretti chickweed scurvy_grass alexanders",
    ),
    "greens": (
        "9/9abc123/ab/abc12345", "9a/abc123/ab/bc1234",
        "rocket wild_rocket cress mizuna mibuna mustard_greens komatsuna tatsoi choy_sum kailan shungiku "
        "turnip_greens cime_di_rapa chervil coriander dill winter_cress watercress ethiopian_kale "
        "chinese_mallow buckshorn_plantain orach maca culantro",
    ),
    "beet": ("9/9abc1234/a/bc123456", "9/abc1/a/c1234", "beetroot chioggia_beet sugar_beet"),
    "chard": ("9/9abc1234/a/bc123456", "9/9abc123/a/bc12345", "swiss_chard"),
    "cabbage": (
        "89a/9a/abc1/c12345", "89a/9ab/abc1/c1234",
        "broccoli cauliflower cabbage red_cabbage savoy_cabbage pointed_cabbage romanesco brussels_sprouts "
        "broccolini kalettes sprouting_broccoli chinese_cabbage pak_choi",
    ),
    "kale": ("89a/9abc1/abc12/bc12345", "89a/9abc1/abc1/bc1234", "kale cavolo_nero kohlrabi"),
    "carrot": ("9/9abc123/a/c123456", "9/9abc123/a/c12345", "carrot"),
    "parsnip": (
        "9/ab12/a/2345", "9/abc1/a/234",
        "parsnip hamburg_parsley salsify white_salsify root_chervil burdock",
    ),
    "turnip": (
        "9/9abc12/a/bc1234", "9/9abc1/a/bc123",
        "turnip daikon black_radish swede rat_tail_radish fodder_radish",
    ),
    "radish": ("9/9abc1234/a/abc12345", "9/abc123/a/bc1234", "radish"),
    "celery": ("789/89/ab/12345", "89a/9a/abc1/1234", "celery celeriac leaf_celery fennel"),
    "parsley": ("9/9abc123/ab/bc123456", "9/9abc1/ab/bc12345", "parsley flat_parsley"),
    "leek": ("89/9a/ab/2345", "89/9a/ab/1234", "leek"),
    "onion_sets": ("9/ab/abc1/456", "9/a/ab/234", "onion red_onion shallot"),
    "onion_seed": ("9a/ab/bc1/56", "9/a/ab/345", "onion_seed"),
    "spring_onion": ("9/9abc123/ab/bc123456", "9/9abc123/ab/bc12345", "spring_onion"),
    "garlic": ("9/ab/ab/56", "a/ab/ab/45", "garlic elephant_garlic"),
    "potato": ("1/123/123/456", "a/abc1/abc1/1234", "potato"),
    "pea": ("9/abc12/a/2345", "a/bc12/b/1234", "pea snow_pea sugar_snap marrowfat_pea grass_pea"),
    "broad_bean": ("a/abc1/b/345", "a/abc/b/234", "broad_bean"),
    "pulses": ("1/bc12/23/56", "a/bc1/b/34", "chickpea lentil lupin"),
    "strawberry": ("89/9/ab/2345", "9/9/ab/c1234", "strawberry"),
    "artichoke": ("89/9/ab2/3456", "89/9/ab/2345", "artichoke cardoon"),
    "basil": (
        "23/45/45/56789a", "9ab12/abc123/abc1234/bc123456",
        "basil thai_basil lemon_basil purple_basil greek_basil holy_basil cinnamon_basil shiso",
    ),
    "flowers": (
        "9/ab2/ab2/3456", "9/ab1/abc/1234",
        "calendula cornflower nigella phacelia borage sweet_alyssum chamomile snapdragon corn_poppy breadseed_poppy "
        "viola_pansy viola_cornuta heartsease milk_thistle camelina flax spurrey chrysanthemum",
    ),
    "green_manure": (
        "9/9ab12/a/bc12345", "9/abc1/a/bc1234",
        "mustard crimson_clover persian_clover egyptian_clover vetch serradella rapeseed black_oat italian_ryegrass",
    ),
    "grain": ("a/abc/b/56", "a/bc/b/34", "wheat spelt emmer einkorn durum_wheat rye barley oat"),
}

# Added to what the rules in climate.py give around the Mediterranean and in the southern USA.
MILD_EXTRA = {
    "67/7/89/abc": "broccoli cauliflower cabbage red_cabbage savoy_cabbage romanesco broccolini",
    "-/ab/-/-": "broad_bean",
}


# In the far north garlic is only planted in autumn, a month earlier than in the lowlands.
NORDIC = {"garlic": "-/-/9a/8"}


def months(code: str) -> dict[str, list[int]]:
    """Read a line of months. An action without months is left out."""
    parts = [[int(m, 16) for m in part] if part != "-" else [] for part in code.split("/")]
    return {action: sorted(own) for action, own in zip(ACTIONS, parts, strict=True) if own}


def main() -> None:
    """Write the data file."""
    known = {
        crop["id"]
        for name in ("crops", "guide")
        for crop in json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))["crops"]
    }
    groups: dict[str, str] = {}
    for group, (_warm, _tropical, crops) in GROUPS.items():
        for crop in crops.split():
            if crop not in known or crop in groups:
                raise SystemExit(f"Unknown or double: {crop}")
            groups[crop] = group
    data = {
        "groups": groups,
        "zones": {
            "nordic": {group: months(code) for group, code in NORDIC.items()},
            "warm": {group: months(row[0]) for group, row in GROUPS.items()},
            "tropical": {group: months(row[1]) for group, row in GROUPS.items()},
        },
        "extra": {"mild": {crop: months(code) for code, crops in MILD_EXTRA.items() for crop in crops.split()}},
    }
    (DATA / "calendars.json").write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
