"""Draw the icons of the encyclopedia plants that have a drawing of their own.

Reads the "shape:#colour" icons in tools/guide/*.txt and writes frontend/icons/<id>.svg.
Run: python3 tools/make_guide_icons.py
"""

from __future__ import annotations

import math

from gen_guide import lines
from make_icons import OUT, dark, dot, ell, group, leaf, line, n, path, round_leaf, stem, wavy

STEM, LEAF_A, LEAF_B = "#4e8a35", "#5aaa45", "#4b9a3c"


def light(colour: str, f: float = 0.45) -> str:
    h = colour.lstrip("#")
    return "#%02x%02x%02x" % tuple(int(int(h[i : i + 2], 16) + (255 - int(h[i : i + 2], 16)) * f) for i in (0, 2, 4))


def edge(colour: str) -> str:
    """Outline: pale flowers need a warm grey-brown line to stand out."""
    h = colour.lstrip("#")
    pale = sum(int(h[i : i + 2], 16) for i in (0, 2, 4)) > 640
    return "#b9ad8c" if pale else dark(colour, 0.65)


def foot(x: int = 32, top: int = 34) -> str:
    return stem(f"M{x} {top} Q{x + 1} 50 {x} 61", STEM, 2.4) + leaf(x, 55, 16, 4.5, -150, LEAF_A) + leaf(x, 52, 16, 4.5, -28, LEAF_B)


def petals(cx, cy, count, length, width, colour, rot=-90.0) -> str:
    one = f"M0 0 C{n(length * .25)} {n(-width)} {n(length * .95)} {n(-width * 1.1)} {n(length)} 0 C{n(length * .95)} {n(width * 1.1)} {n(length * .25)} {n(width)} 0 0Z"
    return "".join(
        group(path(one, colour, edge(colour), 1.2), f"translate({n(cx)} {n(cy)}) rotate({n(rot + 360 * i / count)})")
        for i in range(count)
    )


def daisy(c):
    return foot() + petals(32, 24, 14, 19, 3.6, c) + ell(32, 24, 6.5, 6.5, "#e9a92c") + dot(30, 22, 1.6, "#f8d469")


def pansy(c):
    out = foot()
    for x, y in ((23, 16), (41, 16)):
        out += ell(x, y, 10.5, 10.5, dark(c, 0.8), edge(c), 1.3)
    for x, y in ((20, 27), (44, 27)):
        out += ell(x, y, 10, 9, c, edge(c), 1.3)
    out += ell(32, 34, 12, 10, light(c), edge(c), 1.3)
    out += line("M32 28 L32 38 M29 28 L26 35 M35 28 L38 35", dark(c, 0.45), 1.3)
    return out + ell(32, 26, 3, 2.6, "#f6c933")


def mallow(c):
    out = foot() + petals(32, 24, 5, 20, 9.5, c)
    for i in range(5):
        a = math.radians(-90 + 72 * i)
        out += line(f"M{n(32 + 5 * math.cos(a))} {n(24 + 5 * math.sin(a))} L{n(32 + 14 * math.cos(a))} {n(24 + 14 * math.sin(a))}", dark(c, 0.75), 1.1)
    return out + ell(32, 24, 4, 4, "#f7e3a1", "#b99a3c", 1)


def pink(c):
    out = foot()
    for i in range(5):
        out += group(path("M0 0 L13 -8 L16 -5 L19 -6 L19.5 -2 L22 0 L19.5 2 L19 6 L16 5 L13 8Z", c, edge(c), 1.2), f"translate(32 24) rotate({-90 + 72 * i})")
    return out + ell(32, 24, 7, 7, light(c, 0.6), "none") + dot(32, 24, 2.2, dark(c, 0.6))


def lily(c):
    return foot() + petals(32, 25, 6, 23, 5.2, c) + "".join(
        line(f"M32 25 L{n(32 + 11 * math.cos(math.radians(a)))} {n(25 + 11 * math.sin(math.radians(a)))}", "#f8df8a", 1.3) for a in (-130, -100, -70, -40, 60)
    ) + dot(32, 25, 3, light(c))


def rose(c):
    out = foot() + wavy(32, 24, 18, 1.8, 5, c, edge(c)) + wavy(32, 24, 12, 1.4, 5, light(c, 0.25), edge(c)) + wavy(32, 24, 6.5, 1, 4, light(c, 0.45), edge(c))
    return out + line("M30 24 Q32 21 34 24 Q33 27 31 26", edge(c), 1.2)


def poppy(c):
    out = foot()
    for x, y, r in ((32, 14, 13), (20, 25, 12), (44, 25, 12), (32, 33, 13)):
        out += ell(x, y, r, r * 0.85, c, edge(c), 1.3)
    out += "".join(dot(32 + 6 * math.cos(i), 24 + 5 * math.sin(i), 1.2, "#3b2c2c") for i in range(7))
    return out + ell(32, 24, 3.6, 3.6, "#5c7a4a")


def blossom(c):
    out = line("M6 54 Q26 46 58 14", "#7a5a40", 4) + leaf(40, 34, 17, 5, 20, LEAF_A) + leaf(20, 48, 15, 5, 60, LEAF_B)
    for x, y, s in ((24, 22, 10), (43, 40, 8.5), (45, 15, 7.5)):
        out += petals(x, y, 5, s, s * 0.45, c) + dot(x, y, s * 0.24, "#e6b13a")
    return out


def star(c):
    out = foot(32, 26) + stem("M32 40 Q24 34 19 30", STEM, 1.8) + stem("M32 40 Q41 34 46 30", STEM, 1.8)
    for x, y, s in ((32, 17, 12), (18, 30, 9), (47, 30, 9)):
        out += petals(x, y, 5, s, s * 0.32, c) + dot(x, y, s * 0.2, "#e6c23a")
    return out


def cross(c):
    out = foot(32, 26)
    for x, y in ((32, 12), (21, 21), (43, 21), (32, 29)):
        out += petals(x, y, 4, 9, 4, c, -45) + dot(x, y, 1.7, "#f1d765")
    return out


def bell(c):
    out = stem("M20 61 Q22 26 44 9", STEM, 2.4) + leaf(21, 50, 17, 4.5, -20, LEAF_A) + leaf(20, 56, 15, 4.5, -155, LEAF_B)
    for x, y, s in ((44, 12, 1.0), (33, 23, 0.9), (50, 27, 0.85)):
        shape = "M-7 2 Q-7 -6 0 -6 Q7 -6 7 2 Q8 9 11 12 L5 11 L0 15 L-5 11 L-11 12 Q-8 9 -7 2Z"
        out += group(path(shape, c, edge(c), 1.3) + dot(0, -6, 2, LEAF_B), f"translate({x} {y}) scale({s})")
    return out


def globe(c):
    out = foot(32, 30)
    for i in range(3):
        out += petals(32, 24, 14 - 2 * i, 17 - 5 * i, 3.2, light(c, 0.15 * i), -90 + 9 * i)
    return out + dot(32, 24, 2.4, light(c, 0.5))


def thistle(c):
    out = foot(32, 34)
    for i in range(11):
        a = math.radians(-160 + 14 * i)
        out += line(f"M32 30 Q{n(32 + 12 * math.cos(a))} {n(27 + 12 * math.sin(a))} {n(32 + 21 * math.cos(a))} {n(28 + 21 * math.sin(a))}", edge(c), 3.8)
        out += line(f"M32 30 Q{n(32 + 12 * math.cos(a))} {n(27 + 12 * math.sin(a))} {n(32 + 21 * math.cos(a))} {n(28 + 21 * math.sin(a))}", c if i % 2 else light(c, 0.25), 2.4)
    return out + path("M22 29 Q32 25 42 29 Q42 40 32 41 Q22 40 22 29Z", "#6fae4a")


def raceme(c):
    out = stem("M32 61 Q32 30 32 8", STEM, 2.2) + leaf(32, 54, 18, 5.5, -155, LEAF_A) + leaf(32, 50, 18, 5.5, -25, LEAF_B)
    for row in range(7):
        w = 3 + row * 1.6
        for k in (-1, 0, 1):
            out += ell(32 + k * w, 8 + row * 5.2 + abs(k) * 1.5, 4, 3.5, light(c, 0.18 * ((row + k) % 3)), edge(c), 1)
    return out


def umbel(c):
    out = stem("M32 61 L32 40", STEM, 2.6) + leaf(32, 56, 17, 5, -155, LEAF_A) + leaf(32, 53, 17, 5, -25, LEAF_B)
    for x, y in ((12, 24), (22, 17), (32, 14), (42, 17), (52, 24), (22, 27), (42, 27), (32, 25)):
        out += line(f"M32 41 L{x} {y}", "#7fae5a", 1.1)
        for a in range(0, 360, 60):
            out += ell(x + 3.4 * math.cos(math.radians(a)), y + 3 * math.sin(math.radians(a)), 2.3, 2.3, c, edge(c), 0.7)
        out += dot(x, y, 1.4, "#e5cf6a")
    return out


def spike(c):
    out = ""
    for x, y0, y1 in ((20, 24, 60), (44, 24, 60), (32, 8, 61)):
        out += stem(f"M32 61 Q{x} 50 {x} {y0}", STEM, 1.9)
        for i in range(5):
            y = y0 + i * 4.6
            out += ell(x - 3.2, y, 3.4, 2.5, c, edge(c), 0.9) + ell(x + 3.2, y + 1.5, 3.4, 2.5, light(c, 0.25), edge(c), 0.9)
    return out + leaf(32, 58, 17, 5, -160, LEAF_A) + leaf(32, 58, 17, 5, -20, LEAF_B)


def crocus(c):
    out = "".join(line(f"M32 61 Q{x} 46 {x2} 30", LEAF_B, 2) for x, x2 in ((22, 10), (42, 54), (26, 18)))
    out += line("M32 60 L32 38", light(c, 0.5), 4)
    out += path("M32 42 Q14 30 20 8 Q30 16 32 42Z", dark(c, 0.88), edge(c), 1.3) + path("M32 42 Q50 30 44 8 Q34 16 32 42Z", dark(c, 0.88), edge(c), 1.3)
    out += line("M31 30 Q27 16 23 12 M32 30 L32 6 M33 30 Q37 16 41 12", "#d8401f", 2.2)
    return out + path("M32 44 Q20 32 32 17 Q44 32 32 44Z", c, edge(c), 1.3)


def herb(c):
    """Paired oval leaves on a stem (basil, sage)."""
    out = stem("M32 61 L32 18", dark(c, 0.8), 2.4)
    for y, size in ((50, 21), (37, 18), (25, 13)):
        out += round_leaf(32, y, size, size * 0.36, -158, c) + round_leaf(32, y, size, size * 0.36, -22, light(c, 0.12))
    return out + round_leaf(32, 21, 15, 5.5, -90, light(c, 0.2))


def rhizome(c):
    out = path("M8 44 Q8 34 18 35 Q19 22 28 24 Q36 25 33 35 Q42 33 44 26 Q53 22 56 31 Q58 40 47 43 Q44 54 33 51 Q27 57 19 52 Q9 53 8 44Z", c)
    out += line("M15 38 Q18 43 16 49 M25 29 Q29 32 28 39 M36 39 Q39 44 37 49 M47 29 Q51 33 49 39", dark(c, 0.75), 1.3)
    return leaf(28, 25, 19, 3.6, -100, LEAF_A) + leaf(50, 25, 19, 3.6, -70, LEAF_B) + out


def tuber(c):
    out = path("M10 40 Q10 26 26 25 Q44 20 54 32 Q60 42 48 49 Q34 57 20 52 Q10 49 10 40Z", c)
    out += line("M21 34 Q24 36 27 34 M39 32 Q42 34 45 32 M30 45 Q33 47 36 45", dark(c, 0.72), 1.5)
    return leaf(26, 26, 17, 5, -115, LEAF_A) + leaf(32, 25, 18, 5, -70, LEAF_B) + out + ell(22, 32, 5, 2.4, light(c, 0.5), "none", rot=-20)


def root(c):
    out = leaf(30, 18, 17, 5, -140, LEAF_A) + leaf(34, 18, 17, 5, -40, LEAF_B) + leaf(32, 18, 16, 5, -90, LEAF_A)
    for d in ("M32 18 Q30 38 18 60", "M32 18 Q34 40 32 61", "M32 18 Q38 38 48 58"):
        out += line(d, dark(c, 0.65), 6.6) + line(d, c, 4.2)
    return out


def conifer(c):
    out = line("M8 56 Q30 44 54 10", "#7a5a40", 3.4)
    for i in range(9):
        x, y = 13 + i * 5, 53 - i * 4.7
        out += line(f"M{n(x)} {n(y)} l-3 -11 M{n(x)} {n(y)} l11 2 M{n(x)} {n(y)} l-8 -7 M{n(x)} {n(y)} l8 -5", "#4d8a52", 2)
    return out + "".join(ell(x, y, 5.2, 5.2, c) + dot(x - 1.5, y - 1.7, 1.4, light(c, 0.6)) for x, y in ((24, 36), (40, 40), (43, 22)))


def berry(c):
    out = line("M32 61 Q32 40 32 26", "#7a5a40", 2.8) + leaf(32, 46, 21, 5, -155, LEAF_A) + leaf(32, 42, 21, 5, -25, LEAF_B)
    return out + "".join(ell(x, y, 5.4, 5.4, c) + dot(x, y, 1.9, "#2b2222") for x, y in ((22, 22), (32, 14), (42, 22), (27, 31), (38, 31)))


SHAPES = {f.__name__: f for f in (daisy, pansy, mallow, pink, lily, rose, poppy, blossom, star, cross, bell, globe,
                                  thistle, raceme, umbel, spike, crocus, rhizome, tuber, root, conifer, berry)}
SHAPES["basil"] = SHAPES["sage"] = herb


def main() -> None:
    count = 0
    for name in ("herbs.txt", "flowers.txt", "vegetables.txt"):
        for row in lines(name):
            if not row.startswith("@"):
                continue
            parts = row[1:].split("|")
            shape, _, colour = parts[8].partition(":")
            if colour:
                svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{SHAPES[shape](colour)}</svg>'
                (OUT / f"{parts[0]}.svg").write_text(svg + "\n", encoding="utf-8")
                count += 1
    print(count, "icons")


if __name__ == "__main__":
    main()
