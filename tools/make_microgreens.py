"""Draw the microgreens pictures: a shallow tray full of one kind of sprout.

Each kind is drawn flat (stems, seed leaves, tray) and then painted in the app's
watercolour style by watercolour.hero(). make_pictures.py turns the SVGs into webp.
All drawings are our own work.
"""
from __future__ import annotations

import math
import random

import watercolour
from watercolour import mix

G = ("#5fa832", "#478f26")      # leaf colour, outline colour
D = ("#3f8f2c", "#2f7a22")
WHITE = ("#f3f3e2", "#cfe3a6")  # stem bottom, stem top

# shape, leaf colour, stem colours, height (tray units), leaf length, leaf width, extra options
P = {
    "cress": ("cress", G, WHITE, 16, 3.6, 0.9, {}),
    "radish": ("heart", D, ("#f7d3dc", "#d8426f"), 19, 4.2, 3.4, {}),
    "daikon": ("heart", G, ("#fbfbf2", "#e8f1cf"), 23, 4.8, 3.8, {"thick": 1.3}),
    "broccoli": ("heart", ("#4f9440", "#3e8236"), ("#f4efe6", "#d9d0c2"), 18, 3.6, 2.9, {}),
    "red_cabbage": ("heart", ("#6a5a80", "#4f3a66"), ("#d7a8d2", "#8c3f8f"), 18, 3.8, 3.0, {}),
    "kohlrabi": ("heart", ("#4a8f45", "#3d7f3d"), ("#e5a3d0", "#b2388f"), 18, 3.8, 3.0, {}),
    "mustard": ("heart", ("#86bb35", "#6fa828"), ("#f6f6e2", "#d8e8a4"), 18, 4.0, 3.2, {}),
    "rocket": ("heart", D, WHITE, 16, 3.4, 2.6, {}),
    "mizuna": ("heart", G, WHITE, 17, 3.2, 2.6, {}),
    "pea": ("pea", ("#57a53a", "#458f30"), ("#d4e6ae", "#8dc05c"), 30, 5.0, 3.6, {"n": 34, "thick": 1.5}),
    "sunflower": ("oval", ("#4c9a30", "#3c8627"), ("#faf8ec", "#e3ecc4"), 22, 6.6, 2.7, {"n": 40, "thick": 1.8}),
    "alfalfa": ("oval", G, ("#fbfbf3", "#eef4da"), 13, 2.4, 1.1, {"n": 110, "messy": 0.5}),
    "red_clover": ("oval", G, WHITE, 13, 2.4, 1.3, {"n": 100}),
    "fenugreek": ("oval", G, ("#fbfaf0", "#e6efc6"), 15, 3.6, 1.4, {"messy": 0.35}),
    "lentil": ("lentil", G, ("#f6f6e4", "#cfe2a0"), 18, 2.6, 0.9, {"messy": 0.3}),
    "mung_bean": ("bean", ("#8fbf48", "#5c8a2c"), ("#fbfbf0", "#f0f2dc"), 14, 2.2, 1.6, {"bean": "#7fae3e"}),
    "wheatgrass": ("grass", ("#6fb63a", "#4f9c2b"), WHITE, 30, 0, 0.9, {"n": 110}),
    "buckwheat": ("heart", ("#7dba3f", "#62a531"), ("#f7d9d4", "#dc7f86"), 21, 4.6, 4.0, {"thick": 1.2}),
    "amaranth": ("oval", ("#c01f6d", "#9c1658"), ("#f3a5c8", "#d02a78"), 15, 3.0, 1.2, {}),
    "beetroot": ("oval", ("#4d8a3a", "#3f7a35"), ("#e4577f", "#b9184d"), 18, 4.6, 1.2, {}),
    "basil": ("heart", ("#58ab30", "#469a26"), WHITE, 12, 2.8, 2.6, {}),
    "coriander": ("oval", D, WHITE, 19, 5.4, 1.0, {}),
    "shiso": ("heart", ("#6d2a5c", "#53204c"), ("#dfa9c4", "#9c4577"), 14, 3.0, 2.8, {}),
    "leek": ("grass", ("#6fae4e", "#4d9440"), WHITE, 26, 0, 0.7, {"n": 120, "cap": "#2a2622"}),
    "popcorn": ("grass", ("#f3de6a", "#d9b83a"), ("#fbf6d2", "#fbf6d2"), 28, 0, 1.4, {"n": 70}),
    "chia": ("heart", D, ("#f3efe6", "#d6d8b4"), 14, 3.0, 2.4, {}),
    "linseed": ("oval", G, WHITE, 16, 3.6, 1.2, {}),
    "adzuki": ("bean", ("#8fbf48", "#5c8a2c"), ("#fbfbf0", "#f0f2dc"), 13, 2.2, 1.6, {"bean": "#9a2f3a"}),
    "chickpea": ("bean", ("#8fbf48", "#5c8a2c"), ("#fbfbf0", "#f0f2dc"), 12, 3.0, 2.4, {"bean": "#d9b878", "n": 45}),
    "garlic": ("grass", ("#63a545", "#3f8a35"), WHITE, 27, 0, 0.8, {"n": 80}),
    "carrot": ("oval", G, ("#f3e3dc", "#c9d79a"), 16, 5.0, 0.6, {}),
    "anise": ("oval", G, WHITE, 17, 4.4, 0.8, {}),
    "borage": ("oval", ("#5f9a54", "#4a8545"), ("#f6f3ea", "#dfe6c8"), 17, 6.0, 2.8, {"n": 40, "thick": 1.6}),
}

TRAY_L, TRAY_R, TOP, BOTTOM = 26, 102, 50, 64
TRAY = "#c9a27a"


def f(x: float) -> str:
    return f"{x:.2f}".rstrip("0").rstrip(".")


def leaf_pair(x: float, y: float, ang: float, L: float, Wd: float, col: tuple, shape: str, rnd: random.Random) -> str:
    """Two seed leaves at the top of a stem."""
    out = ""
    for side in (-1, 1):
        a = math.radians(ang + side * rnd.uniform(48, 72) - 90)
        tx, ty = x + math.cos(a) * L, y + math.sin(a) * L
        nx, ny = -math.sin(a) * Wd, math.cos(a) * Wd
        if shape == "heart":   # round leaf with a small notch at the tip
            mx, my = x + math.cos(a) * L * 0.55, y + math.sin(a) * L * 0.55
            d = (f"M{f(x)} {f(y)}Q{f(mx + nx * 1.3)} {f(my + ny * 1.3)} {f(tx + nx * .3)} {f(ty + ny * .3)}"
                 f"L{f(tx - math.cos(a) * L * .12)} {f(ty - math.sin(a) * L * .12)}L{f(tx - nx * .3)} {f(ty - ny * .3)}"
                 f"Q{f(mx - nx * 1.3)} {f(my - ny * 1.3)} {f(x)} {f(y)}Z")
        else:                  # pointed oval leaf
            mx, my = x + math.cos(a) * L * 0.5, y + math.sin(a) * L * 0.5
            d = (f"M{f(x)} {f(y)}Q{f(mx + nx * 1.4)} {f(my + ny * 1.4)} {f(tx)} {f(ty)}"
                 f"Q{f(mx - nx * 1.4)} {f(my - ny * 1.4)} {f(x)} {f(y)}Z")
        shade = mix(col[0], "#ffffff", rnd.uniform(0, 0.25))
        out += f'<path d="{d}" fill="{shade}" stroke="{col[1]}" stroke-width="0.9" stroke-linejoin="round"/>'
    return out


def sprout(name: str, x: float, yb: float, depth: float, rnd: random.Random) -> str:
    shape, col, stem, h, L, Wd, o = P[name]
    h *= rnd.uniform(0.8, 1.1) * (1 - depth * 0.12)
    lean = rnd.uniform(-1, 1) * (3 + 8 * o.get("messy", 0))
    tx, ty = x + lean, yb - h
    thick = o.get("thick", 1.0)
    s = ""
    if shape == "grass":
        w = Wd * rnd.uniform(0.8, 1.2)
        bend = lean * 1.6
        d = (f"M{f(x - w)} {f(yb)}Q{f(x - w + bend * .4)} {f(yb - h * .6)} {f(x + bend)} {f(yb - h)}"
             f"Q{f(x + w + bend * .4)} {f(yb - h * .6)} {f(x + w)} {f(yb)}Z")
        s += f'<path d="{d}" fill="{mix(col[0], "#ffffff", rnd.uniform(0, .2))}" stroke="{col[1]}" stroke-width="0.8"/>'
        if "cap" in o and rnd.random() < 0.5:
            s += f'<ellipse cx="{f(x + bend)}" cy="{f(yb - h + 1)}" rx="1" ry="1.4" fill="{o["cap"]}" stroke="#151210" stroke-width="0.6"/>'
        return s
    # stem: an unfilled line, pale at the bottom
    s += (f'<path d="M{f(x)} {f(yb)}Q{f(x + lean * .2)} {f(yb - h * .6)} {f(tx)} {f(ty)}" fill="none" '
          f'stroke="{stem[0]}" stroke-width="{f(1.0 * thick)}" stroke-linecap="round"/>')
    s += (f'<path d="M{f(x + lean * .12)} {f(yb - h * .4)}Q{f(x + lean * .3)} {f(yb - h * .75)} {f(tx)} {f(ty)}" fill="none" '
          f'stroke="{stem[1]}" stroke-width="{f(0.8 * thick)}" stroke-linecap="round"/>')
    ang = lean * 2
    if shape == "bean":
        s += f'<ellipse cx="{f(tx)}" cy="{f(ty)}" rx="{f(Wd)}" ry="{f(Wd * .75)}" fill="{o["bean"]}" stroke="{mix(o["bean"], "#000000", .4)}" stroke-width="0.8"/>'
        if rnd.random() < 0.4:
            s += leaf_pair(tx, ty - 1, ang, L * .8, L * .25, col, "oval", rnd)
    elif shape == "cress":
        for k in (-1, 0, 1):
            a = math.radians(ang + k * 45 - 90)
            s += (f'<path d="M{f(tx)} {f(ty)}l{f(math.cos(a) * L)} {f(math.sin(a) * L)}" fill="none" '
                  f'stroke="{col[0]}" stroke-width="{f(Wd * 1.6)}" stroke-linecap="round"/>')
    elif shape == "lentil":
        for k in range(2):
            s += leaf_pair(tx, ty + k * 3, ang + rnd.uniform(-20, 20), L, Wd, col, "oval", rnd)
    elif shape == "pea":
        s += leaf_pair(tx, ty, ang, L, Wd, col, "oval", rnd)
        s += leaf_pair(tx - lean * .3, ty + h * .35, ang + 20, L * .8, Wd * .8, col, "oval", rnd)
        s += (f'<path d="M{f(tx)} {f(ty)}q{f(1.5 + lean * .2)} -3 {f(3)} -3 q2 0 1 2" fill="none" '
              f'stroke="{stem[1]}" stroke-width="0.6" stroke-linecap="round"/>')
    else:
        s += leaf_pair(tx, ty, ang, L, Wd, col, shape, rnd)
    return s


def drawing(name: str) -> str:
    """The flat drawing of a tray with one kind of sprout, in 128x72 units."""
    rnd = random.Random(watercolour.seed_of(name))
    o = P[name][6]
    n = o.get("n", 80)
    out = (f'<path d="M{TRAY_L + 3} {TOP}L{TRAY_R - 3} {TOP}L{TRAY_R} {TOP + 3}L{TRAY_L} {TOP + 3}Z" '
           f'fill="{mix(TRAY, "#3a2a1a", .35)}" stroke="#7a5a3a" stroke-width="1"/>')
    out += f'<rect x="{TRAY_L + 1}" y="{TOP + .5}" width="{TRAY_R - TRAY_L - 2}" height="3" fill="#8a6a46"/>'
    plants = sorted((rnd.random(), rnd.uniform(TRAY_L + 3, TRAY_R - 3)) for _ in range(n))
    for depth, x in plants:
        out += sprout(name, x, TOP + 1.5 + depth * 2.5, 1 - depth, rnd)
    out += (f'<path d="M{TRAY_L} {TOP + 3}L{TRAY_R} {TOP + 3}L{TRAY_R - 2.5} {BOTTOM}L{TRAY_L + 2.5} {BOTTOM}Z" '
            f'fill="{TRAY}" stroke="#7a5a3a" stroke-width="1.4" stroke-linejoin="round"/>')
    out += (f'<path d="M{TRAY_L + 3} {TOP + 6}L{TRAY_R - 3} {TOP + 6}" fill="none" stroke="#e2c6a2" '
            f'stroke-width="0.8" stroke-linecap="round"/>')
    return out


def svg(name: str) -> str:
    return watercolour.hero(drawing(name), "mg_" + name, place="translate(-22.4 -21.6) scale(1.35)", ground=(64, 66.5), ink_scale=0.5)
