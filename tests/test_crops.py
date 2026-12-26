"""Tests for the built-in crop database."""

import pytest

from custom_components.moestuin.const import ACTIONS
from custom_components.moestuin.crops import CropDatabase

VALID = {
    "kind": {"seed", "bulb", "tuber", "plant", "green_manure"},
    "sun": {"full_sun", "partial_shade", "shade"},
    "water": {"low", "medium", "high"},
    "feeding": {"light", "medium", "heavy"},
    "soil": {"rich", "loose", "well_drained", "any"},
}


@pytest.fixture(name="db")
def db_fixture() -> CropDatabase:
    """Load the real database."""
    return CropDatabase.load()


def test_database_is_complete(db: CropDatabase) -> None:
    """Every crop has names, valid fields and at least one action."""
    assert len(db) >= 40
    for crop in db.crops:
        assert crop.name("nl") and crop.name("en")
        for field, allowed in VALID.items():
            assert getattr(crop, field) in allowed, (crop.id, field)
        assert crop.harvest, crop.id
        assert crop.sow_indoors or crop.sow_outdoors or crop.plant_out, crop.id
        for action in ACTIONS:
            assert all(1 <= month <= 12 for month in crop.months(action)), crop.id


def test_ids_are_unique(db: CropDatabase) -> None:
    """Crop ids are unique."""
    assert len({crop.id for crop in db.crops}) == len(db)


def test_for_month(db: CropDatabase) -> None:
    """Monthly lookup returns the expected crops."""
    may = db.for_month(5)
    assert "tomato" in {crop.id for crop in may["plant_out"]}
    january = db.for_month(1)
    assert "kale" in {crop.id for crop in january["harvest"]}
    with pytest.raises(ValueError):
        db.for_month(13)


def test_name_falls_back_to_english(db: CropDatabase) -> None:
    """A language that is not loaded falls back to English."""
    assert db.get("tomato").name("de") == "Tomato"


# Crop types from the seed and seed-potato ranges of a Belgian garden centre,
# used as the checklist of what the built-in list must cover.
REQUIRED = [
    "Aardbeien", "Ajuin", "Ananaskers", "Andijvie", "Aubergine", "Augurk", "Biet",
    "Bonen", "Broccoli", "Courgette", "Erwten", "Kolen", "Komkommer", "Mais", "Meloen",
    "Mosterdzaad", "Paprika", "Pastinaak", "Peper", "Peterselie", "Peulen", "Pompoen",
    "Postelein", "Prei", "Raap", "Radijs", "Rode biet", "Schorseneer", "Selder", "Sla",
    "Spinazie", "Tomaten", "Tuinkers", "Venkel", "Witloof", "Wortelen",
    "Plantaardappelen", "Plantajuin", "Plantsjalot", "Knoflook", "Perupas",
]


@pytest.mark.parametrize("name", REQUIRED)
def test_required_crop_types_are_known(db: CropDatabase, name: str) -> None:
    """Every crop type from the seed and seed-potato ranges is in the list."""
    assert db.find(name) is not None, name


def test_companions_are_symmetric() -> None:
    """Friends and enemies go both ways, and a crop is never both."""
    db = CropDatabase.load()
    assert "basil" in db.friends("tomato")
    assert "potato" in db.enemies("tomato")
    assert "tomato" in db.enemies("potato")
    for crop in db.crops:
        friends, enemies = set(db.friends(crop.id)), set(db.enemies(crop.id))
        assert not friends & enemies, crop.id
        for other in friends:
            assert crop.id in db.friends(other)
        for other in enemies:
            assert crop.id in db.enemies(other)


MIN_TIPS = {"thinning", "water", "fertilizer", "care", "taste", "cooking", "dishes"}


def test_varieties_have_minimum_details(db: CropDatabase) -> None:
    """20 tomato and 10 potato varieties, each with the minimum details Dominique asked for."""
    assert len([v for v in db.varieties if v.crop_id == "tomato"]) == 20
    assert len([v for v in db.varieties if v.crop_id == "potato"]) == 10
    assert len({v.id for v in db.varieties}) == len(db.varieties)
    for variety in db.varieties:
        details = variety.details
        assert variety.name("nl") and variety.name("en") and variety.type("nl") and variety.type("en")
        for field, allowed in VALID.items():
            if field != "kind":
                assert details[field] in allowed, (variety.id, field)
        assert details["harvest"], variety.id
        assert details["sow_indoors"] or details["sow_outdoors"] or details["plant_out"], variety.id
        for action in ACTIONS:
            assert all(1 <= month <= 12 for month in details[action]), variety.id
        assert isinstance(details["germination_min_c"], int), variety.id
        assert details["spacing_cm"] > 0 and details["row_spacing_cm"] >= details["spacing_cm"], variety.id
        assert set(variety.tips) == MIN_TIPS, variety.id
        for tip in variety.tips.values():
            assert tip["nl"] and tip["en"], variety.id


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        ("Moneymaker", "moneymaker"),
        ("Tomaat 'Moneymaker'", "moneymaker"),
        ("tomaat moneymaker", "moneymaker"),
        ("Coeur de Boeuf", "ossenhart"),
        ("Gardener’s Delight", "gardeners_delight"),
        ("Bintje", "bintje"),
        ("Aardappel Desiree", "desiree"),
        ("Potato 'Charlotte'", "charlotte"),
        ("Tomaat", None),
        ("Aardappel", None),
    ],
)
def test_find_variety(db: CropDatabase, name: str, expected: str | None) -> None:
    """Varieties are found by their bare name, full name or alias."""
    variety = db.find_variety(name)
    assert (variety.id if variety else None) == expected


@pytest.mark.parametrize(
    ("name", "crop_id"),
    [
        ("Sla", "lettuce"), ("Gewone sla", "lettuce"), ("IJsbergsla", "iceberg_lettuce"),
        ("Rucola", "rocket"), ("Frisée", "frisee"), ("frisee", "frisee"), ("Krulandijvie", "frisee"),
    ],
)
def test_salads_have_full_details(db: CropDatabase, name: str, crop_id: str) -> None:
    """Lettuce, iceberg, rocket and frisée are separate crops with all minimum details."""
    crop = db.find(name)
    assert crop is not None and crop.id == crop_id
    assert MIN_TIPS <= set(crop.tips)
    assert isinstance(crop.germination_min_c, int)
    assert crop.row_spacing_cm >= crop.spacing_cm


def test_every_crop_has_kitchen_info_and_water_amount(db: CropDatabase) -> None:
    """Each crop has the minimum details: all tips (NL + EN), germination, rows and water."""
    for crop in db.crops:
        assert MIN_TIPS <= set(crop.tips), crop.id
        assert isinstance(crop.germination_min_c, int), crop.id
        assert crop.row_spacing_cm and crop.row_spacing_cm >= crop.spacing_cm, crop.id
        for tip in crop.tips.values():
            assert tip["nl"] and tip["en"], crop.id
        assert isinstance(crop.water_l_m2_week, int) and crop.water_l_m2_week > 0, crop.id
    for variety in db.varieties:
        assert variety.details["water_l_m2_week"] > 0, variety.id
