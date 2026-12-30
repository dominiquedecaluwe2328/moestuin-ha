"""The shape of a bed: round, corners drawn by the user, and holes for a path or a tree.

A bed keeps its box (x, y, width and length). `outline` and `cutouts` say what of that box is
soil. The drawing and the sowing advice use the same rules: frontend/moestuin-garden-shape.js.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Final

import voluptuous as vol

from .const import MAX_SPOTS
from .locations import COLD_FRAME, GREENHOUSE, POT

if TYPE_CHECKING:
    from .garden import Bed

ATTR_OUTLINE: Final = "outline"
ATTR_CUTOUTS: Final = "cutouts"
ROUND: Final = "round"
MOST_CORNERS: Final = 24
MOST_CUTOUTS: Final = 12
CELLS: Final = 60  # the surface is counted on a grid of this many cells each way

_PART = vol.All(vol.Coerce(int), vol.Range(min=0, max=1000))
_SPOT = vol.All(vol.Coerce(int), vol.Range(min=0, max=100000))
_SIZE = vol.All(vol.Coerce(int), vol.Range(min=1, max=100000))
# None or empty: the whole box.
OUTLINE: Final = vol.Any(
    None, "", ROUND, vol.All([vol.All([_PART], vol.Length(min=2, max=2))], vol.Length(min=3, max=MOST_CORNERS))
)
CUTOUTS: Final = vol.All(
    [
        {
            vol.Required("x"): _SPOT,
            vol.Required("y"): _SPOT,
            vol.Required("width"): _SIZE,
            vol.Required("length"): _SIZE,
            vol.Optional("round", default=False): bool,
        }
    ],
    vol.Length(max=MOST_CUTOUTS),
)
# Where every plant of a patch stands, in cm from the top left corner of its bed.
SPOTS: Final = vol.Any(None, vol.All([vol.All([_SPOT], vol.Length(min=2, max=2))], vol.Length(max=MAX_SPOTS)))


def _outline(bed: Bed) -> str | list[list[int]] | None:
    """Return the outline that counts. A greenhouse, a cold frame and a pot have their own form."""
    return None if bed.location in (GREENHOUSE, COLD_FRAME, POT) else bed.outline or None


def _in_round(x: float, y: float, left: float, top: float, width: float, length: float) -> bool:
    return ((x - left - width / 2) / (width / 2)) ** 2 + ((y - top - length / 2) / (length / 2)) ** 2 < 1


def _inside(points: list[tuple[float, float]], x: float, y: float) -> bool:
    inside = False
    bx, by = points[-1]
    for ax, ay in points:
        if (ay > y) != (by > y) and x < ((bx - ax) * (y - ay)) / (by - ay) + ax:
            inside = not inside
        bx, by = ax, ay
    return inside


def _cutouts(bed: Bed) -> list[dict[str, Any]]:
    """Return the holes, moved back inside when the bed became smaller."""
    if bed.location == POT:
        return []
    result = []
    for hole in bed.cutouts:
        width, length = min(hole["width"], bed.width), min(hole["length"], bed.length)
        result.append({
            "x": min(hole["x"], bed.width - width), "y": min(hole["y"], bed.length - length),
            "width": width, "length": length, "round": bool(hole.get("round")),
        })
    return result


def soil_share(bed: Bed) -> float:
    """Return which part of the box of a bed is soil, from 0 to 1."""
    outline, holes = _outline(bed), _cutouts(bed)
    if not outline and not holes:
        return 1.0
    width, length = bed.width, bed.length
    points = [(x * width / 1000, y * length / 1000) for x, y in outline] if isinstance(outline, list) else None

    def soil(x: float, y: float) -> bool:
        if outline == ROUND and not _in_round(x, y, 0, 0, width, length):
            return False
        if points and not _inside(points, x, y):
            return False
        return not any(
            _in_round(x, y, hole["x"], hole["y"], hole["width"], hole["length"])
            if hole["round"]
            else hole["x"] < x < hole["x"] + hole["width"] and hole["y"] < y < hole["y"] + hole["length"]
            for hole in holes
        )

    steps = [(n + 0.5) / CELLS for n in range(CELLS)]
    return sum(soil(i * width, j * length) for j in steps for i in steps) / CELLS**2


def bed_m2(bed: Bed) -> float:
    """Return how much soil a bed has, in square metres."""
    return bed.width * bed.length / 10000 * soil_share(bed)
