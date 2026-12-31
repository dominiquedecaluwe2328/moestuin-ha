"""What lies between the beds in the drawing: grass, wood chips, tiles and so on.

There is one surface for all of the open ground. On top of that the user draws areas and paths with
a surface of their own. It only changes how the drawing looks (moestuin-garden-view.js).
"""

from __future__ import annotations

from typing import Any, Final

import voluptuous as vol

from homeassistant.helpers import config_validation as cv

SERVICE_SET_SURFACE: Final = "set_surface"
ATTR_SURFACE: Final = "surface"
ATTR_AREAS: Final = "areas"

GRASS: Final = "grass"
SURFACES: Final = (GRASS, "soil", "wood_chips", "straw", "gravel", "tiles", "bricks")
MOST_AREAS: Final = 40

_CM = vol.All(vol.Coerce(int), vol.Range(min=0, max=100000))
_POINT = vol.All([_CM], vol.Length(min=2, max=2))


def _has_corners(area: dict[str, Any]) -> dict[str, Any]:
    if area["width"] is None and len(area["points"]) < 3:
        raise vol.Invalid("an area without a width needs at least three points")
    return area


# Points in cm in the garden. With a width it is a path along those points, without it the area between them.
AREAS: Final = vol.All(
    [
        vol.All(
            {
                vol.Required("surface"): vol.In(SURFACES),
                vol.Required("points"): vol.All([_POINT], vol.Length(min=2, max=60)),
                vol.Optional("width", default=None): vol.Any(None, vol.All(vol.Coerce(int), vol.Range(min=10, max=300))),
            },
            _has_corners,
        )
    ],
    vol.Length(max=MOST_AREAS),
)

SET_SURFACE_SCHEMA: Final = vol.All(
    cv.has_at_least_one_key(ATTR_SURFACE, ATTR_AREAS),
    vol.Schema({vol.Optional(ATTR_SURFACE): vol.In(SURFACES), vol.Optional(ATTR_AREAS): AREAS}),
)


def stored_areas(value: Any) -> list[dict[str, Any]]:
    """Return the areas from storage or a backup, or none when they make no sense."""
    try:
        return vol.Schema(AREAS)(value or [])
    except vol.Invalid:
        return []
