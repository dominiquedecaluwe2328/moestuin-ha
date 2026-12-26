"""Draw the Moestuin crop icons.

Every crop in data/crops.json gets its own hand-made SVG icon (64x64, natural colours),
drawn flat here and painted in watercolour by watercolour.py.
Run `python3 tools/make_icons.py` after changing a drawing; the SVG files are committed.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import watercolour

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "custom_components" / "moestuin" / "frontend" / "icons"
CROPS = ROOT / "custom_components" / "moestuin" / "data" / "crops.json"

W = 1.8  # outline width


def dark(hex_color: str, f: float = 0.62) -> str:
    h = hex_color.lstrip("#")
    r, g, b = (int(h[i : i + 2], 16) for i in (0, 2, 4))
    return "#%02x%02x%02x" % (int(r * f), int(g * f), int(b * f))


def n(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def path(d: str, fill: str, stroke: str | None = None, w: float = W, extra: str = "") -> str:
    stroke = dark(fill) if stroke is None and fill != "none" else stroke
    s = f' stroke="{stroke}" stroke-width="{n(w)}"' if stroke else ""
    return f'<path d="{d}" fill="{fill}"{s} stroke-linejoin="round" stroke-linecap="round"{extra}/>'


def line(d: str, color: str, w: float = 3, extra: str = "") -> str:
    return f'<path d="{d}" fill="none" stroke="{color}" stroke-width="{n(w)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'


def ell(cx, cy, rx, ry, fill, stroke=None, w=W, rot=0) -> str:
    stroke = dark(fill) if stroke is None else stroke
    s = f' stroke="{stroke}" stroke-width="{n(w)}"' if stroke else ""
    t = f' transform="rotate({n(rot)} {n(cx)} {n(cy)})"' if rot else ""
    return f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(rx)}" ry="{n(ry)}" fill="{fill}"{s}{t}/>'


def circ(cx, cy, r, fill, stroke=None, w=W) -> str:
    return ell(cx, cy, r, r, fill, stroke, w)


def dot(cx, cy, r, fill) -> str:
    return f'<circle cx="{n(cx)}" cy="{n(cy)}" r="{n(r)}" fill="{fill}"/>'


def shine(cx, cy, rx, ry, rot=0, op=0.45) -> str:
    t = f' transform="rotate({n(rot)} {n(cx)} {n(cy)})"' if rot else ""
    return f'<ellipse cx="{n(cx)}" cy="{n(cy)}" rx="{n(rx)}" ry="{n(ry)}" fill="#fff" opacity="{op}"{t}/>'


def group(content: str, transform: str) -> str:
    return f'<g transform="{transform}">{content}</g>'


def leaf(x, y, length, width, angle, fill, stroke=None, vein: str | bool = True, w=W) -> str:
    """A pointed leaf starting at (x, y), pointing at `angle` degrees (0 = right, -90 = up)."""
    L, h = length, width
    d = f"M0 0 Q{n(L * 0.35)} {n(-h * 1.25)} {n(L)} 0 Q{n(L * 0.35)} {n(h * 1.25)} 0 0Z"
    body = path(d, fill, stroke, w)
    if vein:
        vc = vein if isinstance(vein, str) else dark(fill, 0.8)
        body += line(f"M0 0 L{n(L * 0.78)} 0", vc, 1.1)
    return group(body, f"translate({n(x)} {n(y)}) rotate({n(angle)})")


def round_leaf(x, y, length, width, angle, fill, stroke=None, vein: str | bool = True) -> str:
    """A rounded (oval) leaf on a short stalk."""
    L, h = length, width
    d = f"M0 0 C{n(L * 0.1)} {n(-h)} {n(L)} {n(-h * 1.1)} {n(L)} 0 C{n(L)} {n(h * 1.1)} {n(L * 0.1)} {n(h)} 0 0Z"
    body = path(d, fill, stroke)
    if vein:
        vc = vein if isinstance(vein, str) else dark(fill, 0.8)
        body += line(f"M0 0 L{n(L * 0.8)} 0", vc, 1.1)
    return group(body, f"translate({n(x)} {n(y)}) rotate({n(angle)})")


def lobed(x, y, length, width, angle, fill, lobes=4, depth=0.45, stroke=None, vein=True) -> str:
    """A leaf with lobes/teeth along both sides (rocket, kale, mint...)."""
    pts_top, pts_bot = [], []
    for i in range(lobes * 2 + 1):
        t = i / (lobes * 2)
        x_ = length * t
        taper = math.sin(math.pi * min(1, t * 1.05)) ** 0.8
        r = width * taper * (1 if i % 2 else depth)
        pts_top.append((x_, -r))
        pts_bot.append((x_, r))
    d = "M0 0 " + " ".join(f"L{n(a)} {n(b)}" for a, b in pts_top) + f" L{n(length)} 0 "
    d += " ".join(f"L{n(a)} {n(b)}" for a, b in reversed(pts_bot)) + "Z"
    body = path(d, fill, stroke)
    if vein:
        body += line(f"M0 0 L{n(length * 0.85)} 0", dark(fill, 0.8) if vein is True else vein, 1.1)
    return group(body, f"translate({n(x)} {n(y)}) rotate({n(angle)})")


def wavy(cx, cy, r, amp, waves, fill, stroke=None, ry=None, spiky=False) -> str:
    """A circle (or ellipse) with a wavy or frilly edge."""
    ry = ry or r
    pts = []
    for i in range(144):
        a = 2 * math.pi * i / 144
        k = math.sin(waves * a)
        k = (abs(k) * 2 - 1) if spiky else k
        rr, rry = r + amp * k, ry + amp * k
        pts.append((cx + rr * math.cos(a), cy + rry * math.sin(a)))
    d = "M" + " L".join(f"{n(a)} {n(b)}" for a, b in pts) + "Z"
    return path(d, fill, stroke)


def onion_shape(cx, cy, rx, ry, fill, neck=1.5, stripes=True) -> str:
    top = cy - ry * neck
    d = (
        f"M{n(cx)} {n(top)} C{n(cx + rx * 0.2)} {n(cy - ry * 0.9)} {n(cx + rx * 1.1)} {n(cy - ry * 0.8)} {n(cx + rx * 1.05)} {n(cy + ry * 0.1)} "
        f"C{n(cx + rx)} {n(cy + ry * 0.9)} {n(cx + rx * 0.5)} {n(cy + ry)} {n(cx)} {n(cy + ry)} "
        f"C{n(cx - rx * 0.5)} {n(cy + ry)} {n(cx - rx)} {n(cy + ry * 0.9)} {n(cx - rx * 1.05)} {n(cy + ry * 0.1)} "
        f"C{n(cx - rx * 1.1)} {n(cy - ry * 0.8)} {n(cx - rx * 0.2)} {n(cy - ry * 0.9)} {n(cx)} {n(top)}Z"
    )
    out = path(d, fill)
    if stripes:
        sc = dark(fill, 0.8)
        out += line(f"M{n(cx - rx * 0.5)} {n(cy - ry * 0.5)} Q{n(cx - rx * 0.7)} {n(cy + ry * 0.3)} {n(cx - rx * 0.3)} {n(cy + ry * 0.85)}", sc, 1)
        out += line(f"M{n(cx + rx * 0.5)} {n(cy - ry * 0.5)} Q{n(cx + rx * 0.7)} {n(cy + ry * 0.3)} {n(cx + rx * 0.3)} {n(cy + ry * 0.85)}", sc, 1)
    return out


def roots(cx, cy, color="#b59466", spread=4, length=4) -> str:
    return "".join(
        line(f"M{n(cx + dx * 0.5)} {n(cy)} L{n(cx + dx)} {n(cy + length - abs(dx) * 0.2)}", color, 1.2)
        for dx in (-spread, -spread / 2, 0, spread / 2, spread)
    )


def calyx(cx, cy, size, fill="#4e9a3c", angles=(200, 245, 295, 340, 100)) -> str:
    return "".join(leaf(cx, cy, size, size * 0.3, a, fill, vein=False, w=1.4) for a in angles)


def stem(d, color="#4e8a35", w=3.2) -> str:
    return line(d, dark(color, 0.75), w + 1.6) + line(d, color, w)


def pod(cx, cy, length, width, angle, fill) -> str:
    L, h = length, width
    d = f"M0 0 C{n(L * 0.2)} {n(-h)} {n(L * 0.8)} {n(-h)} {n(L)} {n(-h * 0.2)} C{n(L * 0.8)} {n(h * 0.6)} {n(L * 0.2)} {n(h * 0.8)} 0 0Z"
    return group(path(d, fill), f"translate({n(cx)} {n(cy)}) rotate({n(angle)})")


# ---------------------------------------------------------------- colours
RED, ORANGE, YELLOW, PURPLE = "#e2483a", "#f08a2c", "#f4c43c", "#6e3f86"
GREEN, LEAF, LIGHT, PALE, DEEP = "#3f8f3f", "#5aaa45", "#93cc5c", "#cbe596", "#2f6f38"
CREAM, BROWN, WOOD = "#f4ecd2", "#a8743f", "#8a6a45"


def sprig(base_x, base_y, tip_x, tip_y, color=GREEN) -> str:
    return stem(f"M{base_x} {base_y} Q{(base_x + tip_x) / 2 + 3} {(base_y + tip_y) / 2} {tip_x} {tip_y}", color, 2)


# ---------------------------------------------------------------- icons
def tomato():
    return (
        ell(32, 38, 21, 18, RED)
        + line("M24 24 Q32 30 40 24", dark(RED, 0.8), 1.2)
        + shine(23, 32, 5, 3, -30)
        + calyx(32, 22, 11)
        + stem("M32 22 Q32 15 36 12", "#4e9a3c", 2.6)
    )


def cucumber_body(fill, light, bumps=12, scale=1.0):
    body = path("M6 32 Q6 23 16 23 L50 23 Q58 23 58 32 Q58 41 50 41 L16 41 Q6 41 6 32Z", fill)
    body += line("M14 28 L48 28", light, 2.2, ' opacity="0.7"')
    for i in range(bumps):
        x = 12 + (i * 37 % 40)
        y = 30 + (i * 13 % 9)
        body += dot(x, y, 1.1, light)
    body += ell(57, 32, 2.5, 4, "#8a9a3a")
    return body


def cucumber():
    return group(cucumber_body("#4f9a3c", "#b9e07a"), "rotate(-38 32 32)")


def courgette():
    body = path("M4 32 Q4 25 12 25 L46 23 Q58 22 59 32 Q58 42 46 41 L12 39 Q4 39 4 32Z", "#2f6b2f")
    for y in (28, 32, 36):
        body += line(f"M12 {y} L50 {y}", "#7fbf5a", 1.3, ' stroke-dasharray="3 3"')
    body += ell(58, 32, 2.5, 5, "#8aa03a")
    flower = "".join(leaf(6, 32, 9, 3.5, a, YELLOW, vein=False, w=1.3) for a in (150, 180, 210))
    return group(body + flower, "rotate(-38 32 32)")


def gherkin():
    def small(fill):
        b = path("M10 32 Q10 26 17 26 L45 26 Q52 26 52 32 Q52 38 45 38 L17 38 Q10 38 10 32Z", fill)
        for i in range(14):
            b += dot(14 + (i * 7 % 34), 28.5 + (i * 5 % 7), 1.2, dark(fill, 0.7))
        b += ell(52, 32, 2, 3, "#8a9a3a")
        return b

    def place(dx, dy):
        return f"translate({dx} {dy}) rotate(-35 32 32) translate(32 32) scale(0.85) translate(-32 -32)"

    return group(small("#78b84f"), place(7, -9)) + group(small("#5ea545"), place(-7, 9))


def pumpkin():
    o = "#ef8a2b"
    return (
        leaf(36, 19, 15, 6, -25, LEAF)
        + ell(19, 39, 12, 16, "#e47b22")
        + ell(45, 39, 12, 16, "#e47b22")
        + ell(32, 39, 12, 18, o)
        + shine(27, 33, 3, 7, 0, 0.35)
        + path("M29 24 L30 15 Q33 13 35 15 L35 24Z", WOOD)
    )


def bell_pepper():
    d = "M17 28 Q13 46 21 55 Q27 59 32 55 Q37 59 43 55 Q51 46 47 28 Q41 21 32 25 Q23 21 17 28Z"
    return (
        path(d, "#e5402f")
        + line("M32 27 Q29 41 32 55", "#b52c20", 1.2)
        + shine(23, 36, 3, 8, 10)
        + ell(32, 24, 9, 3.5, "#4e9a3c")
        + stem("M32 22 Q32 13 38 10", "#4e9a3c", 2.8)
    )


def chili_pepper():
    d = "M16 21 C17 38 29 52 52 57 C40 46 32 34 29 19 Z"
    return (
        path(d, "#d9302a")
        + shine(22, 31, 1.8, 6, -30)
        + path("M13 21 Q22 13 31 18 Q22 24 13 21Z", "#4e9a3c")
        + stem("M22 17 Q20 10 26 6", "#4e9a3c", 2.4)
        + group(
            path("M14 32 C14 42 22 52 36 58 C28 49 24 40 23 30 Z", "#f0a02a") + path("M11 31 Q18 25 25 29 Q18 34 11 31Z", "#4e9a3c"),
            "translate(-4 0)",
        )
    )


def eggplant():
    d = "M31 19 C14 23 10 46 21 55 C31 63 52 55 49 39 C47 29 41 23 31 19Z"
    return (
        path(d, "#6b3a82")
        + shine(23, 40, 3, 8, 20, 0.3)
        + calyx(34, 21, 11, "#5a9a3c", (160, 200, 250, 320, 30))
        + stem("M34 21 Q36 12 42 9", "#5a9a3c", 3)
    )


def lettuce():
    return (
        wavy(20, 38, 13, 1.6, 7, "#7fc04f")
        + wavy(44, 38, 13, 1.6, 7, "#7fc04f")
        + wavy(32, 30, 16, 1.8, 8, "#9ed062")
        + wavy(32, 42, 15, 1.6, 8, "#c4e487")
        + line("M32 56 L32 34 M32 50 L24 40 M32 50 L40 40", "#8ab95a", 1.3)
        + shine(26, 26, 4, 2, -20, 0.4)
    )


def endive():
    return (
        wavy(32, 36, 22, 3.5, 16, "#7fb83f", spiky=True)
        + wavy(32, 36, 15, 2.5, 13, "#b9d85a", spiky=True)
        + wavy(32, 36, 8, 1.5, 10, "#efe98a", spiky=True)
    )


def spinach():
    c = "#3e8a35"
    return (
        round_leaf(30, 56, 30, 9, -115, c)
        + round_leaf(34, 56, 30, 9, -65, c)
        + round_leaf(32, 58, 40, 11, -90, "#4d9b3f")
        + shine(30, 32, 2, 6, 0, 0.3)
    )


def rocket():
    return (
        lobed(30, 58, 48, 12, -112, "#4a8f35", lobes=4, depth=0.35)
        + lobed(34, 58, 46, 12, -66, "#5ca63f", lobes=4, depth=0.35)
    )


def lambs_lettuce():
    c = "#3f8a3a"
    out = ""
    for i, a in enumerate(range(0, 360, 60)):
        out += round_leaf(32, 34, 24, 10, a - 90 + 30, c if i % 2 else "#52a043")
    return out + circ(32, 34, 4, "#8cc85a")


def swiss_chard():
    out = ""
    for x, a, sc in ((26, -105, "#d8364a"), (38, -75, "#f2b632"), (32, -90, "#e86a8a")):
        rad = math.radians(a)
        tx, ty = x + 22 * math.cos(rad), 58 + 22 * math.sin(rad)
        out += round_leaf(tx, ty, 24, 11, a, "#3f8a3a", vein=sc)
        out += stem(f"M{x} 58 L{n(tx)} {n(ty)}", sc, 3)
    return out


def kale():
    c = "#4a7d55"
    return (
        lobed(28, 58, 44, 11, -112, "#5d9268", lobes=7, depth=0.62)
        + lobed(36, 58, 44, 11, -68, "#5d9268", lobes=7, depth=0.62)
        + lobed(32, 60, 50, 12, -90, c, lobes=8, depth=0.62)
    )


def brussels_sprouts():
    out = path("M28 60 L30 16 L34 16 L36 60Z", "#b9d88a")
    for y, side in ((22, -1), (28, 1), (34, -1), (40, 1), (46, -1), (52, 1)):
        cx = 32 + side * 8
        out += circ(cx, y, 6, "#6aae45") + line(f"M{cx - 3} {y} Q{cx} {y - 3} {cx + 3} {y}", "#3f7a30", 1)
    out += leaf(32, 16, 14, 5, -140, LEAF) + leaf(32, 16, 14, 5, -40, LEAF)
    return out


def broccoli():
    c = "#3f7d3a"
    out = path("M27 58 L29 40 L23 33 M29 40 L35 40 L41 33 M35 40 L37 58Z", "#a9d07a")
    out = path("M26 59 Q29 48 28 40 L36 40 Q35 48 38 59Z", "#a9d07a")
    out += line("M30 42 L24 36 M34 42 L40 36", "#a9d07a", 4)
    for x, y, r in ((22, 30, 9), (42, 30, 9), (32, 23, 10), (27, 36, 8), (38, 36, 8), (32, 31, 8)):
        out += circ(x, y, r, c)
    for x, y in ((20, 27), (30, 20), (41, 27), (35, 32), (25, 34)):
        out += dot(x, y, 1.4, "#6fae5a")
    return out


def cauliflower():
    out = leaf(30, 52, 26, 9, -160, LEAF) + leaf(34, 52, 26, 9, -20, LEAF)
    out += leaf(32, 56, 22, 8, -130, "#4a9a3c") + leaf(32, 56, 22, 8, -50, "#4a9a3c")
    for x, y, r in ((22, 36, 9), (42, 36, 9), (32, 30, 11), (27, 42, 8), (37, 42, 8)):
        out += circ(x, y, r, "#f6efd5", "#c4b285")
    for x, y in ((24, 33), (30, 26), (37, 30), (40, 38), (30, 40)):
        out += dot(x, y, 1.5, "#e2d6ad")
    return out


def head_cabbage(fill, vein):
    return (
        wavy(32, 38, 22, 1.2, 6, dark(fill, 0.85))
        + circ(32, 37, 17, fill)
        + line("M32 22 Q26 30 28 52 M32 22 Q38 30 36 52 M18 34 Q26 32 30 36 M46 34 Q38 32 34 36", vein, 1.3)
        + shine(25, 29, 4, 2.5, -30, 0.35)
    )


def cabbage():
    return head_cabbage("#9ccc68", "#6f9e45")


def red_cabbage():
    return head_cabbage("#8b5aa8", "#c9a8dc")


def savoy_cabbage():
    out = wavy(32, 38, 22, 2, 10, "#4f8f3a") + wavy(32, 37, 16, 1.5, 9, "#7fb850")
    for x, y in ((24, 30), (36, 28), (30, 40), (40, 40), (22, 42), (32, 33), (28, 48), (38, 47)):
        out += line(f"M{x - 2} {y} q1 -2 2 0 q1 2 2 0", "#3e7030", 1.1)
    return out


def chinese_cabbage():
    return (
        path("M20 58 Q14 34 22 14 Q32 6 42 14 Q50 34 44 58 Q32 62 20 58Z", "#eef2c8")
        + wavy(32, 20, 13, 1.6, 8, "#8cc552", ry=11)
        + path("M26 58 Q22 36 32 22 Q42 36 38 58Z", "#f7f7dc")
        + line("M32 26 L32 58 M27 32 L27 56 M37 32 L37 56", "#d5dca0", 1.2)
    )


def kohlrabi():
    c = "#b8db7c"
    out = ""
    for x2, y2, a in ((18, 14, -125), (32, 8, -90), (46, 14, -55)):
        out += stem(f"M32 32 Q{(32 + x2) / 2} 26 {x2} {y2 + 6}", "#9cc86a", 2) + round_leaf(x2, y2 + 6, 12, 5, a, LEAF, vein=False)
    out += circ(32, 42, 15, c) + shine(26, 37, 3, 5, 20, 0.4)
    out += line("M22 46 L19 50 M42 46 L45 50 M32 50 L32 55", "#8ab05a", 1.6)
    return out


def radish():
    return (
        round_leaf(30, 28, 18, 7, -120, LEAF)
        + round_leaf(34, 28, 18, 7, -60, "#4f9b3c")
        + line("M32 52 L32 61", "#f3e4e4", 2.2)
        + circ(32, 40, 13, "#d9334d")
        + path("M24 47 Q32 55 40 47 Q36 53 32 53 Q28 53 24 47Z", "#f7eaea", "#d9b8b8", 1)
        + shine(26, 35, 3, 2.5, -30)
    )


def carrot():
    out = ""
    for a in (-120, -95, -70):
        out += lobed(32, 22, 18, 4, a, "#4e9a3c", lobes=4, depth=0.3, vein=False)
    out += stem("M32 22 L26 8 M32 22 L32 6 M32 22 L38 8", "#4e9a3c", 1.4)
    out += path("M21 22 Q32 17 43 22 L34 58 Q32 62 30 58Z", ORANGE)
    out += line("M26 30 L30 30 M34 37 L38 37 M28 44 L31 44 M33 50 L35 50", "#c06a1a", 1.2)
    return out


def beetroot():
    out = round_leaf(30, 26, 20, 8, -118, "#3f8a3a", vein="#c32a5a")
    out += round_leaf(34, 26, 20, 8, -62, "#3f8a3a", vein="#c32a5a")
    out += line("M32 50 Q33 56 30 61", "#8e2246", 2)
    out += circ(32, 39, 14, "#8e2246") + shine(26, 34, 3, 2.5, -30, 0.35)
    out += line("M24 40 Q32 44 40 40", "#b84a6e", 1.1)
    return out


def parsnip():
    out = ""
    for a in (-115, -90, -65):
        out += lobed(32, 22, 18, 5, a, "#5aa03f", lobes=3, depth=0.35, vein=False)
    out += path("M20 22 Q32 16 44 22 L33 61 Q32 62 31 61Z", "#efe2b5", "#b89b5c")
    out += line("M26 30 L29 30 M35 36 L38 36 M28 43 L31 43 M33 50 L35 50", "#c9b17a", 1.2)
    return out


def celeriac():
    out = ""
    for x2, a in ((22, -110), (32, -90), (42, -70)):
        out += stem(f"M32 30 L{x2} 14", "#7cb54a", 2.4)
        out += lobed(x2, 14, 12, 5, a, LEAF, lobes=3, vein=False)
    out += roots(32, 54, "#a6875a", 8, 6)
    out += wavy(32, 42, 15, 1.4, 7, "#e6d8ad", "#a89160")
    out += dot(26, 40, 1.4, "#c4ae7a") + dot(37, 46, 1.4, "#c4ae7a") + dot(34, 36, 1.2, "#c4ae7a")
    return out


def leek():
    g = "#4e8a4a"
    out = lobed(32, 32, 28, 4.5, -120, g, lobes=1, depth=1, vein=False)
    out += path("M30 32 Q24 18 12 6 Q20 8 34 26Z", g) + path("M34 32 Q40 18 52 6 Q44 8 30 26Z", "#5f9e52")
    out += path("M32 32 Q31 18 32 4 Q35 18 35 32Z", "#6fae5a")
    out = path("M30 34 Q22 20 10 8 Q22 11 33 28Z", g) + path("M34 34 Q42 20 54 8 Q42 11 31 28Z", "#5f9e52")
    out += path("M29 34 Q30 18 32 4 Q35 18 36 34Z", "#6fae5a")
    out += path("M27 30 L37 30 L37 56 Q32 58 27 56Z", "#f4f1df", "#bdb28a")
    out += path("M27 30 L37 30 L37 38 Q32 36 27 38Z", "#c6e39a", "#8aaa5a", 1.2)
    out += roots(32, 57, "#c8b888", 5, 4)
    return out


def onion():
    gold = "#d99a3c"
    return (
        onion_shape(18, 44, 9, 9, gold)
        + onion_shape(46, 44, 9, 9, "#c9852f")
        + onion_shape(32, 38, 11, 11, "#e2a845")
        + shine(27, 36, 2, 4, 20, 0.4)
    )


def onion_seed():
    out = line("M31 22 Q28 12 22 4", "#5aa045", 2.6) + line("M33 22 Q36 12 42 6", "#6fae5a", 2.6)
    out += roots(32, 55, "#b59466", 5, 4)
    out += onion_shape(32, 40, 15, 15, "#dca13f", neck=1.2) + shine(25, 37, 2.5, 5, 20, 0.4)
    return out


def shallot():
    return (
        onion_shape(24, 42, 9, 14, "#c97a5a", neck=1.3)
        + onion_shape(41, 44, 8, 12, "#b8694a", neck=1.3)
        + shine(21, 40, 1.8, 5, 10, 0.35)
    )


def garlic():
    out = onion_shape(32, 40, 17, 15, "#f5f0e3", neck=1.4, stripes=False)
    out += line("M32 18 Q30 34 32 55 M24 28 Q19 42 24 53 M40 28 Q45 42 40 53", "#cbbfa0", 1.3)
    out += line("M27 26 Q24 40 28 54 M37 26 Q40 40 36 54", "#e3c8d2", 1)
    out += roots(32, 56, "#c8b888", 6, 3)
    return out


def spring_onion():
    out = ""
    for x, a in ((25, -105), (32, -90), (39, -75)):
        rad = math.radians(a)
        tx, ty = x + 38 * math.cos(rad), 50 + 38 * math.sin(rad)
        out += stem(f"M{x} 50 L{n(tx)} {n(ty)}", "#5aaa45", 3.2)
    for x in (25, 32, 39):
        out += onion_shape(x, 51, 4, 5, "#f4f0e2", neck=2.4, stripes=False)
        out += roots(x, 56, "#c8b888", 2, 3)
    return out


def potato():
    def tuber(cx, cy, rx, ry, rot, fill):
        t = ell(cx, cy, rx, ry, fill, rot=rot)
        for dx, dy in ((-rx * 0.4, -ry * 0.2), (rx * 0.3, ry * 0.3), (rx * 0.5, -ry * 0.35), (-rx * 0.1, ry * 0.5)):
            t += dot(cx + dx, cy + dy, 1.3, dark(fill, 0.7))
        return t

    return tuber(22, 40, 15, 11, -20, "#c99a5c") + tuber(42, 32, 14, 11, 15, "#d8ac6c") + shine(37, 27, 4, 2, 15, 0.35)


def pea():
    d = "M8 30 C16 18 48 16 58 24 C50 38 18 42 8 30Z"
    out = path(d, "#5aa63f")
    for i, x in enumerate((17, 25, 33, 41, 49)):
        out += circ(x, 28 + (1 if i in (0, 4) else 0) - (i - 2) * 0.6, 4.2, "#8fd05a", "#4b8a30", 1.2)
    out += path("M8 30 C18 44 48 44 58 24 C50 50 14 48 8 30Z", "#4a9432")
    out += stem("M8 30 Q4 26 6 20", "#4a9432", 2)
    return group(out, "translate(0 6)")


def snow_pea():
    def flat(fill):
        d = "M6 34 C14 22 46 20 58 26 C50 40 16 44 6 34Z"
        p = path(d, fill)
        for x in (18, 27, 36, 45):
            p += ell(x, 31.5 - (x - 30) * 0.1, 3.5, 2.5, dark(fill, 0.88), "none")
        p += path("M2 34 Q6 30 10 32 Q6 37 2 34Z", "#4a8a35")
        return p

    return group(flat("#8ccc5c"), "translate(0 -9)") + group(flat("#9fd868"), "translate(0 9) rotate(-6 32 32)")


def broad_bean():
    d = "M6 34 C10 16 52 14 60 28 C58 44 12 50 6 34Z"
    out = path(d, "#5c9a3f")
    out += path("M12 33 C16 22 50 20 54 30 C50 40 16 44 12 33Z", "#f4f4e0", "#c4c49a", 1.2)
    for x in (20, 32, 44):
        out += ell(x, 31.5, 5.5, 4.5, "#b7dc8a", "#6f9a4a", 1.2)
        out += line(f"M{x - 2} {29} Q{x} 28 {x + 2} 29", "#6f9a4a", 1)
    return group(out, "rotate(-12 32 32) translate(0 2)")


def green_bean():
    out = ""
    for dx, dy, c in ((-10, -4, "#4a9a3a"), (0, 2, "#5fb043"), (10, 8, "#3f8a33")):
        d = f"M{14 + dx} {12 + dy} Q{20 + dx} {44 + dy} {46 + dx} {50 + dy}"
        out += line(d, dark(c, 0.65), 7.5) + line(d, c, 4.8)
    out += line("M8 8 L5 4 M18 14 L15 10 M28 20 L25 16", "#3f7a30", 1.6)
    return out


def runner_bean():
    out = ""
    for dx, c in ((-6, "#5fae45"), (8, "#4f9a3a")):
        d = f"M{14 + dx} 14 Q{24 + dx} 46 {50 + dx} 54"
        out += line(d, dark(c, 0.65), 10.5) + line(d, c, 7.5)
        for t in (0.25, 0.45, 0.65, 0.85):
            x = (1 - t) ** 2 * (14 + dx) + 2 * (1 - t) * t * (24 + dx) + t * t * (50 + dx)
            y = (1 - t) ** 2 * 14 + 2 * (1 - t) * t * 46 + t * t * 54
            out += dot(x, y, 1.2, dark(c, 0.8))
    for cx, cy in ((44, 14), (54, 24)):
        out += "".join(ell(cx + 4 * math.cos(math.radians(a)), cy + 4 * math.sin(math.radians(a)), 3.4, 2.6, "#e2412f", rot=a) for a in (0, 120, 240))
        out += dot(cx, cy, 1.6, "#f6c042")
    return out


def sweet_corn():
    cob = path("M32 6 C44 12 44 44 36 58 L28 58 C20 44 20 12 32 6Z", "#f4c43c", "#c4931e")
    for row in range(9):
        y = 12 + row * 5
        for col in (-6, -1.5, 3):
            cob += ell(32 + col + (1.5 if row % 2 else 0), y, 2.1, 1.9, "#ffe27a", "none")
    husk = path("M30 62 Q14 48 16 22 Q22 40 32 50Z", "#7cb84a") + path("M34 62 Q50 48 48 22 Q42 40 32 50Z", "#5fa040")
    return cob + husk + line("M32 6 Q30 2 34 1", "#a8743f", 1.4)


def strawberry():
    d = "M32 59 C12 47 11 30 17 24 C23 18 29 21 32 23 C35 21 41 18 47 24 C53 30 52 47 32 59Z"
    out = path(d, "#e23b45")
    for x, y in ((22, 30), (32, 30), (42, 30), (26, 38), (38, 38), (32, 46), (22, 42), (42, 42), (32, 38), (28, 51), (36, 51)):
        out += ell(x, y, 1, 1.6, "#ffd86a", "none")
    out += shine(21, 34, 2.5, 4, 20, 0.35)
    out += calyx(32, 22, 11, "#4e9a3c", (175, 215, 260, 325, 5))
    out += stem("M32 22 Q31 14 35 10", "#4e9a3c", 2.4)
    return out


def rhubarb():
    out = ""
    for x, a in ((24, -108), (32, -90), (40, -72)):
        rad = math.radians(a)
        tx, ty = x + 34 * math.cos(rad), 60 + 34 * math.sin(rad)
        out += line(f"M{x} 60 L{n(tx)} {n(ty)}", "#9e2a43", 6.5) + line(f"M{x} 60 L{n(tx)} {n(ty)}", "#d44a65", 4)
    out += wavy(32, 20, 20, 2, 7, "#5aa043", ry=13)
    out += line("M32 28 L32 12 M32 22 L22 14 M32 22 L42 14", "#3f7a30", 1.3)
    return out


def asparagus():
    out = ""
    for x, a, h in ((22, -100, 46), (32, -90, 50), (42, -80, 44)):
        rad = math.radians(a)
        tx, ty = x + h * math.cos(rad), 60 + h * math.sin(rad)
        out += line(f"M{x} 60 L{n(tx)} {n(ty)}", "#4a7a2e", 7.5) + line(f"M{x} 60 L{n(tx)} {n(ty)}", "#8cbc52", 4.6)
        out += ell(tx, ty + 1, 3.6, 5, "#7d6a9a", rot=a + 90)
        for t in (0.35, 0.55, 0.75):
            sx, sy = x + h * t * math.cos(rad), 60 + h * t * math.sin(rad)
            out += line(f"M{n(sx - 2)} {n(sy + 1)} L{n(sx)} {n(sy - 1.5)} L{n(sx + 2)} {n(sy + 1)}", "#5d8a3a", 1)
    out += path("M18 46 L46 46 L46 51 L18 51Z", "#c99a5c")
    return out


def basil():
    c = "#4fae3a"
    out = stem("M32 60 L32 14", "#6a9a3a", 2.4)
    out += round_leaf(32, 50, 20, 8, -160, "#3f9a33") + round_leaf(32, 50, 20, 8, -20, "#3f9a33")
    out += round_leaf(32, 36, 17, 7, -150, c) + round_leaf(32, 36, 17, 7, -30, c)
    out += round_leaf(32, 22, 12, 5, -130, "#6cc04f") + round_leaf(32, 22, 12, 5, -50, "#6cc04f")
    return out + shine(20, 47, 3, 1.5, 20, 0.45) + shine(44, 47, 3, 1.5, -20, 0.45)


def parsley():
    out = stem("M32 60 L22 30 M32 60 L32 22 M32 60 L42 30", "#5a9a3a", 2)
    for x, y, r in ((20, 26, 7), (32, 17, 8), (44, 26, 7), (26, 36, 6), (38, 36, 6)):
        out += wavy(x, y, r, 1.4, 9, "#2f8a3a")
        out += dot(x - 1, y - 1, 1.3, "#5ab04a")
    return out


def chives():
    out = ""
    for x2, y2 in ((14, 12), (22, 8), (30, 14), (38, 6), (46, 12), (52, 20)):
        out += line(f"M32 60 Q{(32 + x2) / 2} 34 {x2} {y2}", "#3f8a3a", 3.2) + line(f"M32 60 Q{(32 + x2) / 2} 34 {x2} {y2}", "#6cbf4f", 1.6)
    for cx, cy in ((22, 8), (46, 12)):
        out += circ(cx, cy, 6, "#b682c9", "#7d4a92")
        for a in range(0, 360, 60):
            out += dot(cx + 3 * math.cos(math.radians(a)), cy + 3 * math.sin(math.radians(a)), 1.1, "#e2c8ec")
    return out


def dill():
    out = ""
    for bx, tx in ((28, 18), (36, 46)):
        out += line(f"M32 60 Q{bx} 40 {tx} 16", "#5a9a3a", 2)
        cx, cy = tx, 16
        for a in range(-150, -20, 22):
            ex, ey = cx + 8 * math.cos(math.radians(a)), cy + 8 * math.sin(math.radians(a))
            out += line(f"M{cx} {cy} L{n(ex)} {n(ey)}", "#8aaa3a", 1) + dot(ex, ey, 1.9, "#f2c63a")
    for y, side in ((46, -1), (38, 1), (30, -1)):
        for k in range(5):
            ex = 32 + side * (5 + k * 2.6)
            out += line(f"M{32 + side * 2} {y} L{n(ex)} {y - 6 + k}", "#6aae45", 1.1)
    return out


def coriander():
    c = "#5cb848"
    out = stem("M32 60 L20 26 M32 60 L32 18 M32 60 L44 26", "#6aa63f", 1.8)
    for x, y in ((20, 24), (32, 16), (44, 24)):
        for a in (-150, -90, -30):
            ex, ey = x + 5 * math.cos(math.radians(a)), y + 5 * math.sin(math.radians(a))
            out += wavy(ex, ey, 4.6, 0.8, 5, c)
        out += dot(x, y, 2, c)
    out += wavy(25, 42, 5, 0.8, 5, "#4aa43a") + wavy(39, 42, 5, 0.8, 5, "#4aa43a")
    return out


def thyme():
    out = ""
    for d in ("M32 60 Q30 40 18 14", "M32 60 Q34 36 46 12", "M32 60 Q32 40 32 22"):
        out += line(d, "#8a6a45", 1.8)
    for x0, y0, x1, y1 in ((32, 58, 18, 14), (32, 58, 46, 12), (32, 58, 32, 22)):
        for t in [i / 7 for i in range(1, 8)]:
            x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            out += ell(x - 2.5, y, 2.4, 1.3, "#7a9a6a", "#56734a", 0.8, rot=-20) + ell(x + 2.5, y, 2.4, 1.3, "#7a9a6a", "#56734a", 0.8, rot=20)
    for x, y in ((18, 13), (46, 11), (32, 20)):
        out += circ(x, y, 3, "#d79ac4", "#a8689a", 1)
    return out


def oregano():
    out = stem("M24 60 Q22 40 18 20 M40 60 Q42 40 46 20 M32 60 L32 16", "#6a8a3a", 1.8)
    for x0, x1 in ((24, 18), (40, 46), (32, 32)):
        for t in (0.25, 0.5, 0.75):
            x, y = x0 + (x1 - x0) * t, 60 - 40 * t
            out += circ(x - 3.6, y, 3, "#6aa64a", w=1.2) + circ(x + 3.6, y, 3, "#6aa64a", w=1.2)
    for x, y in ((18, 17), (46, 17), (32, 13)):
        for dx, dy in ((-2, 0), (2, 0), (0, -2.5), (0, 1.5)):
            out += circ(x + dx, y + dy, 2, "#d48ac0", "#9a5a8a", 0.8)
    return out


def sage():
    c = "#8fae8a"
    out = stem("M32 60 L32 30", "#7a8a5a", 2.4)
    out += round_leaf(32, 52, 24, 8, -150, c) + round_leaf(32, 46, 24, 8, -30, c) + round_leaf(32, 32, 28, 9, -90, "#9dba96")
    for x, y in ((18, 44), (22, 46), (44, 38), (40, 40), (30, 16), (34, 18), (32, 12)):
        out += dot(x, y, 0.9, "#6e8a68")
    return out


def rosemary():
    out = ""
    for d, pts in (("M26 60 Q22 36 16 8", (16, 8)), ("M36 60 Q40 36 48 10", (48, 10))):
        out += line(d, "#8a6a45", 2)
    for x0, x1 in ((26, 16), (36, 48)):
        for i in range(1, 12):
            t = i / 12
            x, y = x0 + (x1 - x0) * t, 60 - 50 * t
            out += ell(x - 3.5, y, 4, 0.9, "#2f6a40", "none", rot=-30) + ell(x + 3.5, y, 4, 0.9, "#3d7d4f", "none", rot=30)
    for x, y in ((20, 26), (44, 22), (41, 40)):
        out += circ(x, y, 2.4, "#7fa3e0", "#4a6aa8", 1)
    return out


def mint():
    c = "#43b05a"
    out = stem("M32 60 L32 10", "#4a8a3a", 2.4)
    out += lobed(32, 50, 22, 9, -165, c, lobes=6, depth=0.85) + lobed(32, 50, 22, 9, -15, c, lobes=6, depth=0.85)
    out += lobed(32, 32, 18, 8, -150, "#55c06a", lobes=5, depth=0.85) + lobed(32, 32, 18, 8, -30, "#55c06a", lobes=5, depth=0.85)
    out += lobed(32, 16, 12, 5, -120, "#6fd07f", lobes=4, depth=0.85) + lobed(32, 16, 12, 5, -60, "#6fd07f", lobes=4, depth=0.85)
    return out


def chervil():
    out = ""
    for x2, y2 in ((16, 18), (32, 10), (48, 18)):
        out += line(f"M32 60 Q{(32 + x2) / 2} 36 {x2} {y2}", "#7ab04a", 1.6)
        for k in range(3):
            t = 0.5 + k * 0.2
            x, y = 32 + (x2 - 32) * t, 60 + (y2 - 60) * t
            out += lobed(x, y, 8, 3, -150, "#9ad06a", lobes=3, depth=0.4, vein=False)
            out += lobed(x, y, 8, 3, -30, "#9ad06a", lobes=3, depth=0.4, vein=False)
        for a in range(0, 360, 60):
            out += dot(x2 + 3 * math.cos(math.radians(a)), y2 - 2 + 3 * math.sin(math.radians(a)), 1.4, "#ffffff")
        out += dot(x2, y2 - 2, 1.1, "#d6d6b0")
    return out


def leaf_celery():
    out = ""
    for x2, y2 in ((16, 20), (32, 12), (48, 20)):
        out += line(f"M32 60 L{x2} {y2 + 6}", "#5a8a3a", 2.4)
        out += lobed(x2, y2 + 6, 13, 6, -90 + (x2 - 32) * 1.8, "#2f7a3a", lobes=3, depth=0.5)
        out += lobed(x2, y2 + 6, 10, 5, -140 + (x2 - 32) * 1.8, "#3a8a44", lobes=3, depth=0.5, vein=False)
        out += lobed(x2, y2 + 6, 10, 5, -40 + (x2 - 32) * 1.8, "#3a8a44", lobes=3, depth=0.5, vein=False)
    return out


def celery():
    out = ""
    for x, a in ((24, -100), (40, -80), (32, -90)):
        rad = math.radians(a)
        tx, ty = x + 36 * math.cos(rad), 60 + 36 * math.sin(rad)
        out += lobed(tx, ty, 12, 6, a - 25, LEAF, lobes=3, depth=0.5, vein=False) + lobed(tx, ty, 12, 6, a + 25, LEAF, lobes=3, depth=0.5, vein=False)
        out += line(f"M{x} 60 L{n(tx)} {n(ty)}", "#7aa64a", 9) + line(f"M{x} 60 L{n(tx)} {n(ty)}", "#cbe59a", 6.5)
        out += line(f"M{x} 58 L{n(tx)} {n(ty + 3)}", "#a8cc78", 1)
    return out


def melon():
    out = circ(28, 34, 20, "#d6cf8a", "#9a9050")
    for d in ("M14 22 Q24 34 18 50", "M24 15 Q34 32 28 54", "M36 16 Q42 32 40 50", "M10 34 Q28 28 46 36", "M14 46 Q28 40 44 46", "M16 24 Q30 20 42 24"):
        out += line(d, "#ede8b8", 1.2)
    wedge = path("M34 44 L60 44 Q58 60 47 60 Q36 58 34 44Z", "#7ca84a")
    wedge += path("M36 44 L58 44 Q56 57 47 57 Q38 56 36 44Z", "#f8f4d0", "none")
    wedge += path("M38 44 L56 44 Q54 55 47 55 Q40 54 38 44Z", "#f5a24a", "none")
    for x in (42, 47, 52):
        wedge += ell(x, 47, 0.9, 1.6, "#fff4d8", "none")
    return out + wedge


def ground_cherry():
    out = stem("M32 14 Q33 8 37 5", "#7a8a4a", 2)
    out += path("M32 14 C14 18 10 40 20 54 C24 46 26 40 30 34Z", "#e6c98a", "#b8955a")
    out += path("M32 14 C50 18 54 40 44 54 C40 46 38 40 34 34Z", "#ecd49a", "#b8955a")
    out += circ(32, 44, 11, "#f2a52a") + shine(28, 40, 3, 2, -30, 0.5)
    out += line("M24 20 Q20 34 22 48 M40 20 Q44 34 42 48", "#c9a86a", 1)
    return out


def summer_purslane():
    out = stem("M32 60 Q22 46 14 34 M32 60 Q42 46 50 34 M32 60 L32 18", "#b5544a", 2)
    for x, y, a in ((14, 34, -150), (16, 38, 160), (50, 34, -30), (48, 38, 20), (32, 18, -110), (32, 18, -70), (24, 46, -170), (40, 46, -10), (32, 34, -150), (32, 34, -30)):
        out += round_leaf(x, y, 10, 5, a, "#7fb04a", vein=False)
    return out


def winter_purslane():
    out = ""
    for x2, y2 in ((18, 26), (46, 26), (32, 16)):
        out += line(f"M32 60 L{x2} {y2}", "#7ab04a", 1.8)
        out += ell(x2, y2 + 2, 9, 7, "#8ccc5a") + line(f"M{x2} {y2 + 2} L{x2} {y2 - 8}", "#7ab04a", 1.4)
        for a in range(0, 360, 72):
            out += ell(x2 + 2 * math.cos(math.radians(a - 90)), y2 - 9 + 2 * math.sin(math.radians(a - 90)), 1.6, 1.6, "#ffffff", "#c9c9b0", 0.6)
    out += round_leaf(32, 60, 14, 4, -150, "#6aaa45", vein=False) + round_leaf(32, 60, 14, 4, -30, "#6aaa45", vein=False)
    return out


def cress():
    out = ""
    for i, x in enumerate(range(14, 52, 5)):
        h = 24 + (i * 7 % 9)
        out += line(f"M{x} 44 L{x + (i % 3 - 1)} {44 - h + 10}", "#e8f2d0", 1.8) + line(f"M{x} 44 L{x + (i % 3 - 1)} {44 - h + 10}", "#b9d39a", 0.8)
        cx, cy = x + (i % 3 - 1), 44 - h + 10
        out += ell(cx - 2.6, cy, 3, 2, "#6cbf3f", rot=-20) + ell(cx + 2.6, cy, 3, 2, "#5ab03a", rot=20)
    out += path("M8 44 L56 44 L52 58 L12 58Z", "#c98a52")
    out += path("M8 44 L56 44 L56 48 L8 48Z", "#a66a3a")
    return out


def alfalfa():
    out = path("M18 18 L46 18 L48 58 Q32 62 16 58Z", "#e6f2f5", "#9ab8c2")
    for i in range(14):
        x0 = 20 + (i * 11 % 26)
        y0 = 56 - (i * 5 % 14)
        x1, y1 = x0 + (i % 5 - 2) * 3, 26 + (i * 7 % 10)
        out += line(f"M{x0} {y0} Q{x0 + 4} {(y0 + y1) / 2} {x1} {y1}", "#f7f3e0", 1.6) + line(f"M{x0} {y0} Q{x0 + 4} {(y0 + y1) / 2} {x1} {y1}", "#d9d2b0", 0.5)
        out += ell(x1, y1, 2, 1.4, "#7cc94a", "none", rot=(i * 40) % 180)
    out += path("M16 12 L48 12 L48 18 L16 18Z", "#c99a5c")
    out += shine(22, 38, 1.5, 12, 0, 0.6)
    return out


def fennel():
    out = ""
    for x2 in (22, 32, 42):
        out += line(f"M32 34 L{x2} 14", "#7ab84a", 3)
        for a in range(-160, -10, 25):
            out += line(f"M{x2} 14 l{n(7 * math.cos(math.radians(a)))} {n(7 * math.sin(math.radians(a)))}", "#5aa043", 1.1)
    out += ell(32, 46, 17, 13, "#e9f0c8")
    out += path("M20 46 Q24 30 32 30 Q40 30 44 46 Q40 56 32 58 Q24 56 20 46Z", "#f6f6de", "#bfc98a", 1.2)
    out += line("M32 32 L32 56 M26 38 Q24 48 28 56 M38 38 Q40 48 36 56", "#d0d8a0", 1)
    return out


def chicory():
    out = path("M32 4 C46 14 46 46 38 60 L26 60 C18 46 18 14 32 4Z", "#f6f1d6", "#c9be8a")
    out += path("M32 4 C40 9 43 18 42 24 Q32 20 22 24 C21 18 24 9 32 4Z", "#e2e67a", "#aab04a", 1.2)
    out += line("M32 22 L32 58 M26 24 Q23 40 27 58 M38 24 Q41 40 37 58", "#ddd3a8", 1.1)
    return group(out, "rotate(20 32 32)")


def mustard():
    out = stem("M32 60 L24 24 M32 60 L32 14 M32 60 L42 24 M32 44 L18 34 M32 44 L46 34", "#5a9a3a", 1.6)
    for x, y in ((24, 22), (32, 12), (42, 22), (17, 33), (47, 33)):
        for dx, dy in ((-3, -2), (3, -2), (0, 2.5), (-3, 3), (3, 3)):
            cx, cy = x + dx, y + dy
            for a in (0, 90, 180, 270):
                out += ell(cx + 1.3 * math.cos(math.radians(a)), cy + 1.3 * math.sin(math.radians(a)), 1.2, 1.2, "#f6d23a", "none")
            out += dot(cx, cy, 0.7, "#c99a1a")
    out += lobed(32, 54, 12, 5, -160, LEAF, lobes=3, vein=False) + lobed(32, 54, 12, 5, -20, LEAF, lobes=3, vein=False)
    return out


def phacelia():
    out = line("M32 60 Q32 40 34 26", "#5a8a3a", 2)
    out += lobed(32, 52, 18, 5, -160, "#5a9a45", lobes=5, depth=0.3) + lobed(32, 46, 18, 5, -20, "#5a9a45", lobes=5, depth=0.3)
    # curled flower spike
    for i in range(14):
        a = math.radians(-150 + i * 26)
        r = 15 - i * 0.75
        x, y = 34 + r * math.cos(a) * 0.9, 18 + r * math.sin(a) * 0.9
        out += circ(x, y, 3.2 - i * 0.08, "#9a7ad8" if i % 2 else "#8566c8", "#5a3e9a", 1)
    for i in range(0, 14, 3):
        a = math.radians(-150 + i * 26)
        r = 15 - i * 0.75
        out += line(f"M{n(34 + r * math.cos(a) * 0.9)} {n(18 + r * math.sin(a) * 0.9)} l{n(3 * math.cos(a))} {n(3 * math.sin(a))}", "#d8c8f2", 0.8)
    return out


def sprout():
    """Fallback icon for plants without a drawing of their own."""
    return (
        path("M10 54 Q32 42 54 54 L54 58 L10 58Z", "#a8743f")
        + stem("M32 50 Q31 38 32 28", "#5aa045", 2.4)
        + round_leaf(32, 30, 16, 7, -150, LEAF)
        + round_leaf(32, 28, 18, 8, -30, "#6cbf4f")
    )


ICONS = {
    "tomato": tomato, "cucumber": cucumber, "courgette": courgette, "pumpkin": pumpkin,
    "bell_pepper": bell_pepper, "chili_pepper": chili_pepper, "eggplant": eggplant, "lettuce": lettuce,
    "endive": endive, "spinach": spinach, "rocket": rocket, "lambs_lettuce": lambs_lettuce,
    "swiss_chard": swiss_chard, "kale": kale, "brussels_sprouts": brussels_sprouts, "broccoli": broccoli,
    "cauliflower": cauliflower, "cabbage": cabbage, "kohlrabi": kohlrabi, "radish": radish, "carrot": carrot,
    "beetroot": beetroot, "parsnip": parsnip, "celeriac": celeriac, "leek": leek, "onion": onion,
    "shallot": shallot, "garlic": garlic, "potato": potato, "pea": pea, "snow_pea": snow_pea,
    "broad_bean": broad_bean, "green_bean": green_bean, "runner_bean": runner_bean, "sweet_corn": sweet_corn,
    "strawberry": strawberry, "rhubarb": rhubarb, "asparagus": asparagus, "basil": basil, "parsley": parsley,
    "chives": chives, "dill": dill, "coriander": coriander, "thyme": thyme, "gherkin": gherkin, "melon": melon,
    "ground_cherry": ground_cherry, "summer_purslane": summer_purslane, "winter_purslane": winter_purslane,
    "turnip": None, "salsify": None, "celery": celery, "leaf_celery": leaf_celery, "cress": cress,
    "alfalfa": alfalfa, "fennel": fennel, "chicory": chicory, "red_cabbage": red_cabbage,
    "savoy_cabbage": savoy_cabbage, "chinese_cabbage": chinese_cabbage, "onion_seed": onion_seed,
    "spring_onion": spring_onion, "chervil": chervil, "oregano": oregano, "sage": sage, "rosemary": rosemary,
    "mint": mint, "mustard": mustard, "phacelia": phacelia, "sprout": sprout,
}


def turnip():
    out = round_leaf(30, 26, 18, 7, -120, LEAF) + round_leaf(34, 26, 18, 7, -60, "#4f9b3c")
    out += line("M32 52 Q33 57 31 61", "#d8d0c0", 1.8)
    out += circ(32, 40, 14, "#f6f2ea", "#b8ae9a")
    out += path("M18 39 A14 14 0 0 1 46 39 Q32 44 18 39Z", "#9a4a9a", "none")
    out += path("M18 40 A14 14 0 0 1 46 40", "none", "#b8ae9a", 1.6)
    out += shine(26, 46, 3, 2, -20, 0.6)
    return out


def salsify():
    out = ""
    for x2, y2 in ((14, 6), (24, 4), (40, 6), (50, 10)):
        out += line(f"M30 22 Q{(30 + x2) / 2} 14 {x2} {y2}", "#4e9a3c", 2.6)
    for dx, c in ((-6, "#4a3628"), (6, "#5a4232")):
        out += line(f"M{30 + dx} 22 Q{32 + dx} 42 {30 + dx * 1.6} 60", dark(c, 0.6), 7.5) + line(f"M{30 + dx} 22 Q{32 + dx} 42 {30 + dx * 1.6} 60", c, 5)
    out += ell(24, 22, 3.6, 2, "#f6f2e0", "#8a7a5a", 1)
    out += line("M36 34 L39 35 M34 44 L37 44", "#7a6248", 1)
    return out


ICONS["turnip"] = turnip

# ---------------------------------------------------------------- extra kitchen herbs
def flower(cx, cy, r, petals, fill, centre, petal_w=0.42, rot=0) -> str:
    out = ""
    for i in range(petals):
        a = rot + 360 * i / petals
        rad = math.radians(a)
        out += ell(cx + r * 0.55 * math.cos(rad), cy + r * 0.55 * math.sin(rad), r * 0.55, r * petal_w, fill, rot=a, w=1)
    return out + circ(cx, cy, r * 0.35, centre, w=1)


def lovage():
    out = stem("M32 60 L32 20 M32 44 L18 30 M32 38 L46 26", "#4f8a3a", 2.4)
    for x, y, a in ((18, 30, -135), (46, 26, -45), (24, 48, -165), (40, 46, -15)):
        out += lobed(x, y, 15, 7, a, "#2f7a3a", lobes=3, depth=0.4)
    for a in range(-160, -10, 25):
        ex, ey = 32 + 9 * math.cos(math.radians(a)), 20 + 9 * math.sin(math.radians(a))
        out += line(f"M32 20 L{n(ex)} {n(ey)}", "#7aa63f", 1) + dot(ex, ey, 2, "#e8d040")
    return out


def tarragon():
    out = ""
    for x0, x1, y1 in ((26, 14, 10), (32, 32, 6), (38, 50, 10)):
        out += line(f"M{x0} 60 Q{(x0 + x1) / 2} 34 {x1} {y1}", "#6a8a3a", 1.6)
        for t in (0.3, 0.5, 0.7, 0.9):
            x, y = x0 + (x1 - x0) * t, 60 + (y1 - 60) * t
            out += leaf(x, y, 12, 1.8, -150, "#4f9440", vein=False, w=1.1) + leaf(x, y, 12, 1.8, -30, "#5fa64a", vein=False, w=1.1)
    return out


def lemon_balm():
    c = "#9acb3c"
    out = stem("M28 60 L28 14", "#6a9a3a", 2.2)
    out += lobed(28, 48, 19, 9, -160, c, lobes=6, depth=0.88) + lobed(28, 48, 19, 9, -20, c, lobes=6, depth=0.88)
    out += lobed(28, 30, 15, 7, -150, "#acd84a", lobes=5, depth=0.88) + lobed(28, 30, 15, 7, -30, "#acd84a", lobes=5, depth=0.88)
    out += lobed(28, 16, 10, 5, -120, "#bde25a", lobes=4, depth=0.88) + lobed(28, 16, 10, 5, -60, "#bde25a", lobes=4, depth=0.88)
    # lemon slice
    out += circ(49, 51, 10, "#f7d63a", "#c9a41a") + circ(49, 51, 7.5, "#fff3a8", "none")
    for a in range(0, 360, 60):
        out += line(f"M49 51 L{n(49 + 7 * math.cos(math.radians(a)))} {n(51 + 7 * math.sin(math.radians(a)))}", "#f2d24a", 1.2)
    return out


def savory():
    out = ""
    for x0, x1 in ((24, 14), (32, 30), (40, 44)):
        out += line(f"M{x0} 50 L{x1} 8", "#7a8a4a", 1.5)
        for t in (0.2, 0.4, 0.6, 0.8):
            x, y = x0 + (x1 - x0) * t, 50 - 42 * t
            out += leaf(x, y, 8, 1.6, -160, "#6a9a4a", vein=False, w=1) + leaf(x, y, 8, 1.6, -20, "#6a9a4a", vein=False, w=1)
        out += circ(x1, 8, 2, "#f0c4dc", "#c08aa8", 0.8)
    out += group(pod(0, 0, 30, 7, 0, "#7cc04f"), "translate(22 58) rotate(-8)")
    return out


def marjoram():
    out = stem("M24 60 Q22 40 18 22 M40 60 Q42 40 46 22 M32 60 L32 18", "#7a8a5a", 1.6)
    for x0, x1 in ((24, 18), (40, 46), (32, 32)):
        for t in (0.25, 0.5, 0.75):
            x, y = x0 + (x1 - x0) * t, 60 - 40 * t
            out += ell(x - 3.6, y, 3.4, 2.2, "#a3b88a", w=1) + ell(x + 3.6, y, 3.4, 2.2, "#a3b88a", w=1)
    for x, y in ((18, 18), (46, 18), (32, 14)):
        out += circ(x, y, 4, "#e8e2c8", "#a8a07a", 1)
        out += line(f"M{x - 2} {y - 1} q2 -2 4 0 M{x - 2} {y + 1.5} q2 -2 4 0", "#b8ae88", 0.8)
    return out


def bay_laurel():
    out = line("M10 58 Q26 44 52 8", "#8a6a45", 2.6)
    for t, side in ((0.2, 1), (0.34, -1), (0.5, 1), (0.64, -1), (0.8, 1)):
        x, y = 10 + 42 * t, 58 - 50 * t + 8 * math.sin(math.pi * t) * 0
        out += leaf(x, y, 22, 6.5, -52 + side * 48, "#2f6a3a" if side > 0 else "#3a7a44", vein="#6aaa6a")
    out += leaf(52, 8, 14, 4.5, -60, "#3a7a44", vein="#6aaa6a")
    for x, y in ((20, 52), (26, 46)):
        out += circ(x, y, 3, "#3a2a4a", w=1)
    return out


def sorrel():
    out = ""
    for a, c in ((-120, "#4f9a3c"), (-60, "#4f9a3c"), (-90, "#5fae45")):
        rad = math.radians(a)
        x, y = 32 + 14 * math.cos(rad), 58 + 14 * math.sin(rad)
        out += line(f"M32 58 L{n(x)} {n(y)}", "#b23a3a", 2.4)
        body = path("M0 0 L-4 -6 Q8 -10 30 0 Q8 10 -4 6Z", c) + line("M0 0 L24 0", "#b23a3a", 1.3)
        body += line("M8 0 L14 -4 M8 0 L14 4 M16 0 L21 -3 M16 0 L21 3", "#b23a3a", 0.9)
        out += group(body, f"translate({n(x)} {n(y)}) rotate({a})")
    return out


def borage():
    out = stem("M32 60 L32 30 M32 40 L20 26 M32 36 L46 22", "#7a9a5a", 2)
    out += round_leaf(32, 56, 20, 7, -160, "#8aac6a") + round_leaf(32, 54, 20, 7, -20, "#8aac6a")
    for x, y in ((20, 22), (46, 18), (32, 26)):
        for i in range(5):
            a = math.radians(-90 + 72 * i)
            out += path(f"M{x} {y} L{n(x + 9 * math.cos(a - 0.3))} {n(y + 9 * math.sin(a - 0.3))} L{n(x + 10 * math.cos(a))} {n(y + 10 * math.sin(a))} L{n(x + 9 * math.cos(a + 0.3))} {n(y + 9 * math.sin(a + 0.3))}Z", "#4f7fd8", w=1)
        out += circ(x, y, 2.4, "#2a2a4a", w=0.8)
    for x, y in ((20, 46), (44, 46), (26, 52)):
        out += dot(x, y, 0.8, "#e8f0e0")
    return out


def nasturtium():
    out = ""
    for cx, cy, r in ((22, 40, 13), (44, 46, 11)):
        out += line(f"M{cx} {cy} L{cx + 2} 62", "#7ab04a", 2)
        out += circ(cx, cy, r, "#7cbf5a")
        for a in range(0, 360, 45):
            out += line(f"M{cx} {cy} L{n(cx + r * 0.85 * math.cos(math.radians(a)))} {n(cy + r * 0.85 * math.sin(math.radians(a)))}", "#cde8b0", 1)
        out += dot(cx, cy, 1.6, "#cde8b0")
    out += line("M42 22 L48 30", "#7ab04a", 2)
    out += flower(42, 20, 15, 5, "#f28a1a", "#f6c83a", petal_w=0.5, rot=-90)
    out += line("M42 20 L40 14 M42 20 L46 15 M42 20 L37 19", "#c0451a", 1)
    return out


def chamomile():
    out = ""
    for x, y, r in ((20, 24, 10), (44, 20, 11), (34, 38, 9)):
        out += line(f"M{x} {y} Q{x + 2} {y + 20} 32 62", "#6aa63f", 1.6)
    for x, y in ((18, 50), (44, 52)):
        for a in (-150, -120, -60, -30):
            out += line(f"M{x} {y} l{n(6 * math.cos(math.radians(a)))} {n(6 * math.sin(math.radians(a)))}", "#5aa045", 1)
    for x, y, r in ((20, 24, 10), (44, 20, 11), (34, 38, 9)):
        out += flower(x, y, r, 12, "#ffffff", "#f2c23a", petal_w=0.28)
    return out


def lemongrass():
    out = ""
    for x2, y2, c in ((8, 14, "#7aac4a"), (18, 4, "#8cbc52"), (32, 2, "#6a9a3a"), (46, 4, "#8cbc52"), (56, 14, "#7aac4a")):
        out += path(f"M30 40 Q{(30 + x2) / 2} 22 {x2} {y2} Q{(34 + x2) / 2 + 2} 24 34 40Z", c, w=1.2)
    out += path("M26 38 L38 38 L37 58 Q32 61 27 58Z", "#eef0c8", "#b8b88a")
    out += line("M29 42 L29 56 M32 40 L32 58 M35 42 L35 56", "#d8d8a8", 1)
    out += roots(32, 59, "#c8b888", 4, 3)
    return out


def lavender():
    out = ""
    for x0, x1, y1 in ((26, 16, 8), (32, 32, 4), (38, 48, 8)):
        out += line(f"M{x0} 60 L{x1} {y1 + 14}", "#8aa07a", 1.6)
        rad = math.atan2(y1 - (y1 + 14), x1 - x1 + 0.0001)
        for k in range(6):
            t = k / 5
            x, y = x1 + (x0 - x1) * 0.02 * k, y1 + 2 + t * 14
            out += ell(x - 1.8, y, 2.4, 2, "#8a6ac8", w=0.8) + ell(x + 1.8, y + 1, 2.4, 2, "#7a5ab8", w=0.8)
    out += leaf(30, 58, 18, 2, -160, "#9ab08a", vein=False, w=1.1) + leaf(34, 58, 18, 2, -20, "#9ab08a", vein=False, w=1.1)
    return out


def garlic_chives():
    out = ""
    for x2, y2 in ((12, 16), (20, 10), (44, 10), (52, 16)):
        d = f"M32 60 Q{(32 + x2) / 2} 36 {x2} {y2}"
        out += line(d, "#2f7a3a", 3.4) + line(d, "#5aaa45", 2)
    out += line("M32 60 L32 18", "#6aa63f", 1.6)
    for a in range(-180, 1, 30):
        ex, ey = 32 + 9 * math.cos(math.radians(a)), 16 + 8 * math.sin(math.radians(a))
        out += line(f"M32 18 L{n(ex)} {n(ey)}", "#8ab05a", 0.9)
        for k in range(6):
            b = math.radians(k * 60)
            out += dot(ex + 1.6 * math.cos(b), ey + 1.6 * math.sin(b), 1.1, "#ffffff")
        out += dot(ex, ey, 0.8, "#e8d888")
    return out


def stevia():
    c = "#5aaa45"
    out = stem("M26 60 L26 12", "#6a9a3a", 2.2)
    out += lobed(26, 48, 18, 6, -160, c, lobes=6, depth=0.85) + lobed(26, 48, 18, 6, -20, c, lobes=6, depth=0.85)
    out += lobed(26, 32, 15, 5, -150, "#6cbc52", lobes=5, depth=0.85) + lobed(26, 32, 15, 5, -30, "#6cbc52", lobes=5, depth=0.85)
    for dx, dy in ((-3, 10), (3, 10), (0, 7)):
        out += circ(26 + dx, dy, 2, "#ffffff", "#c9c9b0", 0.8)
    # sugar cube
    out += path("M42 46 L52 42 L60 46 L50 50Z", "#ffffff", "#b8b0a0", 1.2)
    out += path("M42 46 L50 50 L50 60 L42 56Z", "#f2eee4", "#b8b0a0", 1.2)
    out += path("M50 50 L60 46 L60 56 L50 60Z", "#e6e0d2", "#b8b0a0", 1.2)
    return out


def calendula():
    out = stem("M32 60 L32 30", "#5a9a3a", 2.2)
    out += round_leaf(32, 54, 18, 5, -150, LEAF) + round_leaf(32, 48, 18, 5, -30, LEAF)
    out += flower(32, 24, 22, 16, "#f6a21e", "#c0601a", petal_w=0.24)
    out += flower(32, 24, 15, 12, "#f8b83a", "#a8501a", petal_w=0.3, rot=15)
    return out


ICONS.update({
    "lovage": lovage, "tarragon": tarragon, "lemon_balm": lemon_balm, "savory": savory, "marjoram": marjoram,
    "bay_laurel": bay_laurel, "sorrel": sorrel, "borage": borage, "nasturtium": nasturtium, "chamomile": chamomile,
    "lemongrass": lemongrass, "lavender": lavender, "garlic_chives": garlic_chives, "stevia": stevia,
    "calendula": calendula,
})

ICONS["salsify"] = salsify


def svg(content: str) -> str:
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{content}</svg>\n'


def main() -> None:
    crops = [c["id"] for c in json.loads(CROPS.read_text())["crops"]]
    missing = [c for c in crops if c not in ICONS]
    if missing:
        raise SystemExit(f"No icon for: {missing}")
    OUT.mkdir(parents=True, exist_ok=True)
    for name, draw in ICONS.items():
        (OUT / f"{name}.svg").write_text(watercolour.icon(svg(draw()), name))
    print(f"{len(ICONS)} icons written to {OUT}")



# ---------------------------------------------------------------- more vegetables and herbs (v0.14)
def artichoke():
    out = stem("M32 62 L32 50", "#7a9a6a", 3.4)
    out += lobed(32, 58, 20, 5, -165, "#8aa88a", lobes=4, depth=0.4) + lobed(32, 58, 20, 5, -15, "#8aa88a", lobes=4, depth=0.4)
    out += ell(32, 32, 18, 20, "#7fa07a")
    rows = ((46, (-12, -4, 4, 12)), (38, (-14, -7, 0, 7, 14)), (30, (-12, -4, 4, 12)), (22, (-8, 0, 8)), (15, (-4, 4)))
    for y, xs in rows:
        for dx in xs:
            x = 32 + dx
            c = "#93b48a" if (y // 8) % 2 else "#86a87e"
            out += path(f"M{x - 4.5} {y + 3} Q{x - 4} {y - 5} {x} {y - 7} Q{x + 4} {y - 5} {x + 4.5} {y + 3} Q{x} {y + 1} {x - 4.5} {y + 3}Z", c, w=1.1)
            out += path(f"M{x - 1.6} {y - 4.5} Q{x} {y - 7.5} {x + 1.6} {y - 4.5} Q{x} {y - 3.5} {x - 1.6} {y - 4.5}Z", "#8a4a8a", "none")
    return out


def jerusalem_artichoke():
    def tuber(cx, cy, rot, fill):
        t = ell(cx, cy, 11, 7, fill, rot=rot)
        for dx, dy, r in ((-9, -3, 4), (8, 4, 4.5), (3, -6, 3.5), (-4, 6, 3)):
            a = math.radians(rot)
            x, y = cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)
            t += circ(x, y, r, fill)
        t += line(f"M{cx - 6} {cy} q3 -1 6 0 M{cx} {cy + 3} q3 -1 6 0", dark(fill, 0.75), 0.9)
        return t

    out = stem("M48 30 L48 8", "#6a8a3a", 2) + flower(48, 8, 9, 12, "#f6c83a", "#8a5a2a", petal_w=0.3)
    out += round_leaf(48, 24, 10, 4, -150, LEAF, vein=False)
    return out + tuber(22, 46, 20, "#d9a88a") + tuber(40, 50, -15, "#e4b898")


def romanesco():
    out = leaf(30, 54, 24, 8, -165, "#5a9a45") + leaf(34, 54, 24, 8, -15, "#5a9a45")

    def cone(x, y, s):
        return path(f"M{n(x)} {n(y - s)} L{n(x + s * 0.8)} {n(y + s * 0.4)} L{n(x - s * 0.8)} {n(y + s * 0.4)}Z", "#a8d45a", w=1)

    out += path("M14 52 L32 10 L50 52Z", "#9cca4f")
    for x, y, s in ((24, 44, 6), (32, 46, 6), (40, 44, 6), (28, 34, 5.5), (36, 34, 5.5), (32, 24, 5), (20, 50, 4), (44, 50, 4), (32, 15, 4)):
        out += cone(x, y, s)
    return out


def pak_choi():
    out = ""
    for a, c in ((-125, "#3f8a3a"), (-55, "#3f8a3a"), (-105, "#4f9a3f"), (-75, "#4f9a3f"), (-90, "#5aa848")):
        rad = math.radians(a)
        x, y = 32 + 26 * math.cos(rad), 60 + 26 * math.sin(rad)
        out += line(f"M32 60 L{n(x)} {n(y)}", "#c8d8a8", 7) + line(f"M32 60 L{n(x)} {n(y)}", "#f2f6e6", 5)
        out += round_leaf(x, y, 18, 9, a, c, vein="#e6f0d0")
    return out


def pointed_cabbage():
    return (
        leaf(30, 56, 22, 8, -160, "#6fa64f") + leaf(34, 56, 22, 8, -20, "#6fa64f")
        + path("M18 52 Q14 30 32 6 Q50 30 46 52 Q32 60 18 52Z", "#b9db82")
        + path("M24 54 Q20 32 32 10 Q36 36 34 56Z", "#a6cf70", w=1.2)
        + line("M32 12 Q30 34 32 56 M38 20 Q42 36 40 52", "#88b35a", 1.1)
        + shine(26, 30, 2.5, 7, 10, 0.35)
    )


def cavolo_nero():
    out = ""
    for a, h in ((-110, 46), (-90, 52), (-70, 46)):
        rad = math.radians(a)
        body = path(f"M0 0 Q{h * 0.5} -8 {h} 0 Q{h * 0.5} 8 0 0Z", "#2f4f3f") + line(f"M0 0 L{h * 0.9} 0", "#7a9a7a", 1.2)
        for k in range(4, int(h) - 4, 5):
            body += dot(k, -2.5, 1, "#4a6f5a") + dot(k + 2, 2.5, 1, "#4a6f5a")
        out += group(body, f"translate(32 60) rotate({a})")
    return out


def turnip_greens():
    out = ""
    for a in (-125, -105, -90, -75, -55):
        out += lobed(32, 58, 34, 8, a, "#7cc04f", lobes=4, depth=0.55)
    out += path("M27 52 L37 52 L36 57 L28 57Z", "#c99a5c")
    return out


def romaine():
    return (
        path("M22 60 Q12 30 24 6 Q30 20 30 60Z", "#5aa043")
        + path("M42 60 Q52 30 40 6 Q34 20 34 60Z", "#5aa043")
        + path("M24 60 Q18 28 32 4 Q46 28 40 60Z", "#8cc85a")
        + line("M32 8 L32 60 M32 30 L26 22 M32 40 L38 32 M32 50 L26 42", "#e6f2c8", 1.4)
        + shine(27, 22, 2, 6, 10, 0.35)
    )


def daikon():
    out = ""
    for a in (-115, -90, -65):
        out += lobed(32, 22, 18, 5, a, "#4f9a3c", lobes=4, depth=0.4, vein=False)
    out += path("M24 22 Q32 18 40 22 Q41 46 34 60 Q32 63 30 60 Q23 46 24 22Z", "#f6f4ec", "#bdb5a0")
    out += path("M24 22 Q32 18 40 22 L40 27 Q32 24 24 27Z", "#d9ecb0", "#a8bf7a", 1)
    out += line("M27 36 L30 36 M34 44 L37 44 M29 50 L31 50", "#d8d0c0", 1)
    return out


def hamburg_parsley():
    out = ""
    for x2, a in ((22, -110), (32, -90), (42, -70)):
        out += line(f"M32 22 L{x2} 10", "#5a9a3a", 1.6)
        out += lobed(x2, 10, 10, 5, a - 30, "#2f7a3a", lobes=3, depth=0.5, vein=False) + lobed(x2, 10, 10, 5, a + 30, "#2f7a3a", lobes=3, depth=0.5, vein=False)
    out += path("M23 22 Q32 18 41 22 L34 56 Q32 60 30 56Z", "#f1e6c2", "#b89b5c")
    out += line("M27 30 L30 30 M34 38 L37 38 M29 46 L31 46", "#c9b17a", 1.1)
    return out


def marrowfat_pea():
    d = "M8 30 C16 18 48 16 58 24 C50 38 18 42 8 30Z"
    out = path(d, "#7a4a8a")
    for i, x in enumerate((17, 25, 33, 41, 49)):
        out += circ(x, 28 - (i - 2) * 0.6, 4.2, "#b8a46a", "#7a6a3a", 1.2)
    out += path("M8 30 C18 44 48 44 58 24 C50 50 14 48 8 30Z", "#6a3a7a")
    out += stem("M8 30 Q4 26 6 20", "#5a8a3a", 2)
    out += "".join(ell(48 + 4 * math.cos(math.radians(a)), 50 + 4 * math.sin(math.radians(a)), 3.4, 2.6, "#c87ad8", rot=a) for a in (0, 120, 240))
    return group(out, "translate(0 4)")


def watermelon():
    out = circ(26, 30, 20, "#3f8a3a")
    for d in ("M14 14 Q10 30 14 46", "M22 10 Q18 30 22 50", "M32 10 Q36 30 32 50", "M40 16 Q44 30 40 44"):
        out += line(d, "#8cc85a", 2.4)
    wedge = path("M30 42 L62 42 Q58 62 46 62 Q34 60 30 42Z", "#3f8a3a")
    wedge += path("M32 42 L60 42 Q57 59 46 59 Q36 58 32 42Z", "#f4f4d8", "none")
    wedge += path("M34 42 L58 42 Q55 56 46 56 Q37 55 34 42Z", "#ea4a52", "none")
    for x, y in ((40, 46), (46, 49), (52, 46), (44, 52), (50, 52)):
        wedge += ell(x, y, 0.9, 1.5, "#2a2420", "none")
    return out + wedge


def mizuna():
    out = ""
    for a in (-130, -110, -90, -70, -50):
        out += line(f"M32 60 L{n(32 + 40 * math.cos(math.radians(a)))} {n(60 + 40 * math.sin(math.radians(a)))}", "#e8f0d8", 1.6)
        out += lobed(32, 60, 42, 7, a, "#4a9a3a", lobes=9, depth=0.15, vein="#f2f6e6")
    return out


def horseradish():
    out = leaf(30, 30, 30, 7, -110, "#5a9a45") + leaf(34, 30, 30, 7, -70, "#4a8a3a")
    out += path("M22 30 Q32 24 42 30 Q44 46 36 60 Q32 63 28 60 Q20 46 22 30Z", "#d6bf8f", "#9a7a4a")
    out += line("M26 38 L30 38 M33 44 L37 44 M27 50 L30 50 M24 34 L20 40 M40 36 L45 41", "#a8884f", 1.1)
    out += ell(50, 54, 9, 4, "#f6f0dc", "#c8b88a")
    for x in (45, 48, 51, 54):
        out += line(f"M{x} 52 l1 3", "#d8ccaa", 0.8)
    return out


def oca():
    out = ""
    for a in (-130, -90, -50):
        x, y = 32 + 20 * math.cos(math.radians(a)), 34 + 20 * math.sin(math.radians(a))
        out += line(f"M32 34 L{n(x)} {n(y)}", "#9a5a4a", 1.6)
        for b in (-90, 30, 150):
            out += group(path("M0 0 C2 -2 7 -8 4 -10 C2 -11 0 -9 0 -8 C0 -9 -2 -11 -4 -10 C-7 -8 -2 -2 0 0Z", "#7cbf4f", w=1), f"translate({n(x)} {n(y)}) rotate({b + 90})")
    for cx, cy, rot, c in ((18, 50, 20, "#e86a6a"), (33, 54, -10, "#f2c23a"), (47, 49, 30, "#e88a6a")):
        t = ""
        for k in range(4):
            t += ell(cx - 6 + k * 4, cy, 3.2, 4.2 - abs(k - 1.5) * 0.4, c, w=1)
        out += group(t, f"rotate({rot} {cx} {cy})")
    return out


def radicchio():
    out = wavy(32, 38, 21, 1.4, 7, "#5aa043")
    out += circ(32, 37, 16, "#9a2a4a") + shine(26, 30, 3, 2, -30, 0.3)
    out += line("M32 22 Q26 32 28 52 M32 22 Q38 32 36 52 M18 36 Q26 34 30 38 M46 36 Q38 34 34 38", "#f4e8ec", 1.5)
    return out


def nz_spinach():
    out = ""
    for x2, y2 in ((16, 14), (32, 8), (48, 14)):
        out += line(f"M32 60 Q{(32 + x2) / 2} 36 {x2} {y2}", "#7a9a3a", 2)
        for t, side in ((0.35, -1), (0.55, 1), (0.75, -1), (0.95, 1)):
            x, y = 32 + (x2 - 32) * t, 60 + (y2 - 60) * t
            a = -90 + side * 55
            out += group(path("M0 0 L4 -6 L13 0 L4 6Z", "#5aa848", w=1.2) + line("M0 0 L10 0", "#3f7a30", 0.8), f"translate({n(x)} {n(y)}) rotate({a})")
    out += dot(24, 38, 1.6, "#f2c23a") + dot(41, 30, 1.6, "#f2c23a")
    return out


def red_onion():
    out = line("M31 22 Q28 12 22 4", "#5aa045", 2.6) + line("M33 22 Q36 12 42 6", "#6fae5a", 2.6)
    out += roots(32, 55, "#b59466", 5, 4)
    out += onion_shape(32, 40, 15, 15, "#8e2a5a", neck=1.2) + shine(25, 37, 2.5, 5, 20, 0.35)
    out += line("M24 34 Q22 42 26 52 M40 34 Q42 42 38 52", "#c87aa0", 1)
    return out


def salad_burnet():
    out = ""
    for x2, y2 in ((16, 18), (48, 18)):
        out += line(f"M32 60 Q{(32 + x2) / 2} 40 {x2} {y2}", "#7a8a4a", 1.6)
        for t in (0.35, 0.55, 0.75, 0.95):
            x, y = 32 + (x2 - 32) * t, 60 + (y2 - 60) * t
            out += wavy(x - 3.6, y, 2.8, 0.5, 6, "#6aa64a") + wavy(x + 3.6, y, 2.8, 0.5, 6, "#6aa64a")
    out += line("M32 60 L32 14", "#7a8a4a", 1.4)
    for x, y in ((32, 12), (24, 20), (40, 20)):
        out += circ(x, y, 3.4, "#b83a4a", "#7a2030", 1)
        out += dot(x - 1, y - 1, 0.7, "#e87a8a") + dot(x + 1, y + 1, 0.7, "#e87a8a")
    return out


def hyssop():
    out = ""
    for x0, x1, y1 in ((26, 18, 8), (32, 32, 4), (38, 46, 8)):
        out += line(f"M{x0} 60 L{x1} {y1 + 16}", "#5a7a3a", 1.6)
        for k in range(5):
            y = y1 + 2 + k * 3.4
            out += path(f"M{x1} {n(y)} q4 -2 6 -4 q-1 4 -6 4Z", "#3a5ad0", w=0.8) + path(f"M{x1} {n(y + 1.6)} q-4 -2 -6 -4 q1 4 6 4Z", "#4a6ae0", w=0.8)
        for t in (0.25, 0.55):
            x, y = x0 + (x1 - x0) * t, 60 - (60 - y1 - 16) * t
            out += leaf(x, y, 8, 1.6, -160, "#4a8a3a", vein=False, w=1) + leaf(x, y, 8, 1.6, -20, "#4a8a3a", vein=False, w=1)
    return out


def watercress():
    out = path("M4 50 Q16 46 32 50 Q48 54 60 50 L60 62 L4 62Z", "#a8d0e8", "#6a9ac0")
    out += line("M10 56 q4 -2 8 0 M36 57 q4 -2 8 0", "#e8f4fa", 1.2)
    for x0, x2, y2 in ((24, 14, 16), (32, 32, 8), (40, 50, 16)):
        out += line(f"M{x0} 52 Q{(x0 + x2) / 2} 34 {x2} {y2}", "#6a9a3a", 1.6)
        for t in (0.35, 0.6, 0.85):
            x, y = x0 + (x2 - x0) * t, 52 + (y2 - 52) * t
            out += circ(x - 3.5, y, 2.8, "#3f8a3a", w=1) + circ(x + 3.5, y, 2.8, "#3f8a3a", w=1)
        out += circ(x2, y2 - 2, 3.6, "#4a9a3f", w=1)
    return out


def shiso():
    c = "#8a2a4a"
    out = stem("M32 60 L32 16", "#6a2a3a", 2.2)
    out += lobed(32, 50, 22, 10, -160, c, lobes=7, depth=0.88, vein="#c8608a") + lobed(32, 50, 22, 10, -20, c, lobes=7, depth=0.88, vein="#c8608a")
    out += lobed(32, 32, 17, 8, -150, "#9a3a5a", lobes=6, depth=0.88, vein="#c8608a") + lobed(32, 32, 17, 8, -30, "#9a3a5a", lobes=6, depth=0.88, vein="#c8608a")
    out += lobed(32, 18, 11, 5, -120, "#a84a6a", lobes=4, depth=0.88, vein=False) + lobed(32, 18, 11, 5, -60, "#a84a6a", lobes=4, depth=0.88, vein=False)
    return out


def lemon_verbena():
    out = stem("M32 60 L32 18", "#8a7a4a", 2)
    for y, s in ((50, 22), (36, 19), (24, 15)):
        for a in (-160, -90, -20):
            out += leaf(32, y, s if a != -90 else s * 0.7, 3.2, a, "#8cc84a")
    for k in range(6):
        out += dot(28 + k * 1.6, 12 - (k % 2) * 2, 1.2, "#f6e8f2")
        out += dot(29 + k * 1.6, 14 - (k % 3), 0.9, "#e8c8e0")
    return out


def curry_plant():
    out = ""
    for x0, x1 in ((24, 16), (32, 32), (40, 48)):
        out += line(f"M{x0} 60 L{x1} 20", "#9aa08a", 1.6)
        for i in range(1, 9):
            t = i / 9
            x, y = x0 + (x1 - x0) * t, 60 - 40 * t
            out += ell(x - 3, y, 3.4, 0.8, "#b8c0b0", "none", rot=-35) + ell(x + 3, y, 3.4, 0.8, "#aab4a2", "none", rot=35)
        for dx, dy in ((-3, 0), (0, -2.5), (3, 0), (-1.5, 2), (1.5, 2), (0, 0)):
            out += circ(x1 + dx, 18 + dy, 1.7, "#f2c23a", "#b88a1a", 0.6)
    return out


def wild_garlic():
    out = leaf(30, 60, 36, 8, -118, "#4aa043") + leaf(34, 60, 36, 8, -62, "#4aa043") + leaf(32, 60, 30, 7, -100, "#5ab04f")
    out += line("M32 60 Q34 34 38 16", "#7ab04a", 1.6)
    for a in range(0, 360, 45):
        ex, ey = 38 + 8 * math.cos(math.radians(a)), 13 + 8 * math.sin(math.radians(a))
        out += line(f"M38 14 L{n(ex)} {n(ey)}", "#9ac06a", 0.8)
        for k in range(6):
            b = math.radians(k * 60)
            out += ell(ex + 2 * math.cos(b), ey + 2 * math.sin(b), 1.5, 1.5, "#ffffff", "#c8c8b0", 0.5)
        out += dot(ex, ey, 0.9, "#e8e0a0")
    return out


ICONS.update({
    "artichoke": artichoke, "jerusalem_artichoke": jerusalem_artichoke, "romanesco": romanesco, "pak_choi": pak_choi,
    "pointed_cabbage": pointed_cabbage, "cavolo_nero": cavolo_nero, "turnip_greens": turnip_greens, "romaine": romaine,
    "daikon": daikon, "hamburg_parsley": hamburg_parsley, "marrowfat_pea": marrowfat_pea, "watermelon": watermelon,
    "mizuna": mizuna, "horseradish": horseradish, "oca": oca, "radicchio": radicchio, "nz_spinach": nz_spinach,
    "red_onion": red_onion, "salad_burnet": salad_burnet, "hyssop": hyssop, "watercress": watercress, "shiso": shiso,
    "lemon_verbena": lemon_verbena, "curry_plant": curry_plant, "wild_garlic": wild_garlic,
})


# ---------------------------------------------------------------- extra salads
def iceberg_lettuce():
    out = wavy(18, 42, 13, 1.8, 7, "#6fb548") + wavy(46, 42, 13, 1.8, 7, "#6fb548")
    out += wavy(32, 33, 21, 1, 9, "#b5dc7c")
    out += path("M12 32 Q20 18 34 14 Q28 30 32 52 Q16 48 12 32Z", "#cbe99a")
    out += path("M52 32 Q46 18 34 14 Q42 30 32 52 Q48 48 52 32Z", "#dcf2b4")
    out += line("M32 52 Q22 40 22 28 M27 42 L18 36 M32 52 Q42 40 43 28 M38 42 L47 36", "#9cc96a", 1.2)
    out += shine(26, 21, 5, 2, -30, 0.5)
    return out


def frisee():
    """Thin, curly leaves around a pale heart."""
    out = ""
    for count, length, color, width, turn in (
        (14, 27, "#5f9e33", 3.4, 0), (12, 20, "#a4cf4c", 3.4, 13), (9, 12, "#f2ec94", 3.2, 4),
    ):
        for i in range(count):
            leaf_line = (
                f"M0 0 Q{n(length * 0.5)} 4 {length} 0 M{n(length * 0.55)} 2 L{n(length * 0.8)} 5 "
                f"M{n(length * 0.65)} 1.5 L{n(length * 0.88)} -4"
            )
            out += group(line(leaf_line, color, width * 0.75), f"translate(32 33) rotate({n(turn + 360 * i / count)})")
    return out + dot(32, 33, 4, "#fbf8d0")


ICONS.update({"iceberg_lettuce": iceberg_lettuce, "frisee": frisee})


if __name__ == "__main__":
    main()
