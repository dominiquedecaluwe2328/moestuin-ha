"""Tests for the built-in crop database."""

import pytest

from custom_components.moestuin.const import ACTIONS
from custom_components.moestuin.crops import CropDatabase

VALID = {
    "kind": {"seed", "bulb", "tuber", "plant", "green_manure"},
    "sun": {"full_sun", "partial_shade"},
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


def test_name_falls_back_to_dutch(db: CropDatabase) -> None:
    """An unknown language falls back to Dutch."""
    assert db.get("tomato").name("de") == "Tomaat"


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
