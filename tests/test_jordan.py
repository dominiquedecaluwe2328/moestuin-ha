"""Tests for Jordan, where the frost-free valley and the cool highlands are close together."""

import pytest

from custom_components.moestuin.climate import JORDANIAN_PLACES, zone_for


@pytest.mark.parametrize(
    ("place", "zone"),
    [
        ((31.95, 35.93, 800), "mild"),  # Amman
        ((31.95, 35.93, None), "mild"),  # Amman, height unknown
        ((31.95, 35.93, 0), "mild"),  # Amman, height not filled in
        ((32.55, 35.85, 600), "mild"),  # Irbid
        ((32.2, 35.62, -220), "warm"),  # Deir Alla
        ((31.72, 35.6, -390), "warm"),  # the Dead Sea, half an hour below Madaba
        ((31.85, 35.72, 800), "mild"),  # on the slope above the valley: height decides
        ((31.85, 35.72, -200), "warm"),
        ((29.53, 35.0, 10), "warm"),  # Aqaba
        ((30.52, 35.56, 1350), "continental"),  # Shoubak
        ((30.2, 35.73, 1080), "continental"),  # Ma'an
        ((31.78, 35.22, 750), "mild"),  # Jerusalem, just across the border
        ((35.17, 33.36, 150), "warm"),  # Nicosia keeps its own zone
    ],
)
def test_zone_for(place, zone) -> None:
    """The valley, the highlands and the high south each have their own zone."""
    assert zone_for(*place) == zone


def test_every_place_is_in_its_own_zone() -> None:
    """Also when the height is known, a place in the list finds itself."""
    for _name, latitude, longitude, zone, height in JORDANIAN_PLACES:
        assert zone_for(latitude, longitude, height) == zone
        assert zone_for(latitude, longitude) == zone
