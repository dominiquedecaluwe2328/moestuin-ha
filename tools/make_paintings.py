"""Paint the Moestuin plant pictures: soft watercolour versions of the crop drawings.

Each crop's drawing from make_icons.py is turned into a small "nature diary" picture:
graded watercolour washes with darker pigment at the edges, fine sepia ink lines, a soft
background bloom, a few blades of grass and now and then a ladybird, bee or butterfly.
Run `python3 tools/make_paintings.py`; the SVG files are committed.
"""

from __future__ import annotations

import hashlib
import json
import re

import make_icons as m

OUT = m.ROOT / "custom_components" / "moestuin" / "frontend" / "paintings"
INK = "#5b4632"
W, H = 128, 72


def mix(hex_color: str, other: str, f: float) -> str:
    a = [int(hex_color[i : i + 2], 16) for i in (1, 3, 5)]
    b = [int(other[i : i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * f) for x, y in zip(a, b))


def seed_of(name: str) -> int:
    return int(hashlib.md5(name.encode()).hexdigest()[:6], 16)


def paint(content: str) -> tuple[str, str]:
    """Swap flat fills for graded washes and outlines for fine ink lines."""
    colours: set[str] = set()

    def fill(mm: re.Match) -> str:
        c = mm.group(1).lower()
        if c in ("#fff", "#ffffff"):
            return mm.group(0)
        colours.add(c)
        return f'fill="url(#w{c[1:]})"'

    content = re.sub(r'fill="(#[0-9a-fA-F]{6})"', fill, content)
    # Outlines of filled shapes become fine ink; stems and veins (unfilled lines) keep their colour.
    content = re.sub(
        r'(fill="(?!none)[^"]*") stroke="#[0-9a-f]{6}" stroke-width="([0-9.]+)"',
        lambda mm: f'{mm.group(1)} stroke="{INK}" stroke-width="{max(0.35, float(mm.group(2)) * 0.26):.2f}" stroke-opacity="0.8"',
        content,
    )
    grads = "".join(
        f'<radialGradient id="w{c[1:]}" cx="0.35" cy="0.3" r="0.9">'
        f'<stop offset="0" stop-color="{mix(c, "#ffffff", 0.45)}"/>'
        f'<stop offset="0.55" stop-color="{c}"/>'
        f'<stop offset="1" stop-color="{mix(c, "#3a2a1a", 0.22)}"/></radialGradient>'
        for c in sorted(colours)
    )
    return content, grads


def filters(seed: int) -> str:
    return f"""
<filter id="wash" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="{seed % 97}" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="{seed % 89 + 3}" result="t"/>
  <feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.9 1.25" result="tm"/>
  <feComposite in="d" in2="tm" operator="in" result="tex"/>
  <feMorphology in="d" operator="erode" radius="0.7" result="er"/>
  <feComposite in="d" in2="er" operator="out" result="edge"/>
  <feGaussianBlur in="edge" stdDeviation="0.35" result="eb"/>
  <feColorMatrix in="eb" type="matrix" values="0.72 0 0 0 0  0 0.72 0 0 0  0 0 0.72 0 0  0 0 0 0.6 0" result="pool"/>
  <feComponentTransfer in="tex" result="glaze"><feFuncA type="linear" slope="0.88"/></feComponentTransfer>
  <feMerge><feMergeNode in="glaze"/><feMergeNode in="pool"/></feMerge>
</filter>
<filter id="bleed" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>
<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.34  0 0 0 0.09 0"/></filter>
<filter id="bloom" x="-20%" y="-20%" width="140%" height="140%">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="{seed % 53 + 1}" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="10" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feGaussianBlur in="d" stdDeviation="2.2"/>
</filter>"""


def grass(x: float, y: float, seed: int) -> str:
    out = ""
    for i in range(5):
        dx = (i - 2) * 1.6
        h = 5 + (seed >> i) % 5
        lean = (i - 2) * 0.7 + ((seed >> (i + 3)) % 3 - 1) * 0.3
        out += f'<path d="M{x + dx:.1f} {y} q{lean:.1f} {-h * 0.6:.1f} {lean * 2:.1f} {-h:.1f}" fill="none" stroke="#7a9a4a" stroke-width="0.6" stroke-linecap="round" opacity="0.8"/>'
    return out


def ladybird(x: float, y: float) -> str:
    return (
        f'<g transform="translate({x} {y}) rotate(-20)">'
        '<ellipse cx="0" cy="0" rx="2.4" ry="2" fill="#d23a2e" stroke="#5b4632" stroke-width="0.3"/>'
        '<path d="M-2.2 -0.4 A2.4 2 0 0 1 2.2 -0.4" fill="#2a2420"/>'
        '<line x1="0" y1="-0.6" x2="0" y2="2" stroke="#2a2420" stroke-width="0.3"/>'
        '<circle cx="-1.1" cy="0.6" r="0.4" fill="#2a2420"/><circle cx="1.1" cy="0.6" r="0.4" fill="#2a2420"/>'
        '<circle cx="-0.8" cy="1.4" r="0.3" fill="#2a2420"/><circle cx="0.8" cy="1.4" r="0.3" fill="#2a2420"/></g>'
    )


def bee(x: float, y: float) -> str:
    return (
        f'<g transform="translate({x} {y}) rotate(12)">'
        '<ellipse cx="-0.6" cy="-2" rx="1.6" ry="1" fill="#e8f0f6" opacity="0.8" stroke="#5b4632" stroke-width="0.2" transform="rotate(-30)"/>'
        '<ellipse cx="0.8" cy="-2" rx="1.6" ry="1" fill="#e8f0f6" opacity="0.8" stroke="#5b4632" stroke-width="0.2" transform="rotate(25)"/>'
        '<ellipse cx="0" cy="0" rx="2.6" ry="1.7" fill="#f2b632" stroke="#5b4632" stroke-width="0.3"/>'
        '<path d="M-0.8 -1.6 v3.2 M0.7 -1.6 v3.2" stroke="#3a2a1a" stroke-width="0.6"/>'
        '<circle cx="2.6" cy="0" r="0.9" fill="#3a2a1a"/>'
        '<path d="M-2 4 q-6 2 -10 -1" fill="none" stroke="#5b4632" stroke-width="0.25" stroke-dasharray="0.8 0.8"/></g>'
    )


def butterfly(x: float, y: float) -> str:
    return (
        f'<g transform="translate({x} {y}) rotate(-15)" stroke="#5b4632" stroke-width="0.25">'
        '<path d="M0 0 C-4 -5 -7 -2 -5 1 C-3 3 -1 1 0 0Z" fill="#f2a24a"/>'
        '<path d="M0 0 C4 -5 7 -2 5 1 C3 3 1 1 0 0Z" fill="#f2a24a"/>'
        '<path d="M0 0 C-3 3 -4 5 -2 5 C0 4 0 2 0 0Z" fill="#e8873a"/>'
        '<path d="M0 0 C3 3 4 5 2 5 C0 4 0 2 0 0Z" fill="#e8873a"/>'
        '<path d="M0 -1 v5" stroke-width="0.6"/><path d="M0 -1 q-1 -2 -2 -2.5 M0 -1 q1 -2 2 -2.5" fill="none"/></g>'
    )


# ---------------------------------------------------------------- richer scenes (128 x 72), drawn per plant
from make_icons import circ, dark, dot, ell, group, leaf, line, lobed, n, onion_shape, path, roots, round_leaf, shine, wavy  # noqa: E402
import math  # noqa: E402


def vein_leaf(x, y, length, width, angle, fill, teeth=0):
    """A leaf with side veins (and optional teeth) for the detailed scenes."""
    body = lobed(0, 0, length, width, 0, fill, lobes=teeth, depth=0.82, vein=False) if teeth else leaf(0, 0, length, width, 0, fill, vein=False)
    vc = mix(fill, "#ffffff", 0.35)
    body += line(f"M0 0 L{n(length * 0.9)} 0", vc, 0.7)
    for k in range(1, 5):
        t = length * k / 5.5
        w_ = width * 0.5 * math.sin(math.pi * k / 5.5)
        body += line(f"M{n(t)} 0 L{n(t + w_ * 0.8)} {n(-w_)} M{n(t)} 0 L{n(t + w_ * 0.8)} {n(w_)}", vc, 0.45)
    return group(body, f"translate({n(x)} {n(y)}) rotate({n(angle)})")


def compound(x, y, angle, size, fill, teeth=5):
    """A compound leaf (tomato, potato): leaflets in pairs along a stalk."""
    out = line(f"M0 0 L{n(size)} 0", dark(fill, 0.8), 0.9)
    for k, t in enumerate((0.3, 0.55, 0.8)):
        s_ = size * (0.42 - k * 0.06)
        out += vein_leaf(size * t, 0, s_, s_ * 0.38, -55, fill, teeth) + vein_leaf(size * t, 0, s_, s_ * 0.38, 55, fill, teeth)
    out += vein_leaf(size, 0, size * 0.4, size * 0.16, 0, fill, teeth)
    return group(out, f"translate({n(x)} {n(y)}) rotate({n(angle)})")


def star_flower(x, y, r, fill, centre, petals=5, rot=0):
    out = ""
    for i in range(petals):
        a = rot + 360 * i / petals
        out += group(path(f"M0 0 Q{n(r * 0.5)} {n(-r * 0.45)} {n(r)} 0 Q{n(r * 0.5)} {n(r * 0.45)} 0 0Z", fill, w=0.7), f"translate({n(x)} {n(y)}) rotate({n(a)})")
    return out + circ(x, y, r * 0.25, centre, w=0.5)


def hairs(d_points, color="#6a8a4a"):
    return "".join(line(f"M{n(x)} {n(y)} l{n(dx)} {n(dy)}", color, 0.3) for x, y, dx, dy in d_points)


def scene_tomato():
    out = line("M18 72 C22 50 30 30 46 14 C56 6 70 6 80 10", "#5f8a3a", 2.2)
    out += line("M46 14 Q58 22 64 34", "#5f8a3a", 1.4) + line("M64 34 Q70 40 74 40 M64 34 Q62 42 56 46 M64 34 Q70 30 78 30", "#5f8a3a", 1)
    out += compound(30, 34, -160, 26, "#4f8f3f") + compound(40, 22, -30, 24, "#5a9a45") + compound(80, 10, 15, 24, "#4f8f3f")
    out += compound(24, 52, -175, 18, "#5a9a45")
    for x, y, r, c in ((74, 46, 9, "#e2483a"), (58, 52, 8, "#e86a3a"), (82, 34, 6.5, "#9ac84a")):
        out += circ(x, y, r, c) + shine(x - r * 0.35, y - r * 0.35, r * 0.3, r * 0.18, -30, 0.5)
        out += "".join(leaf(x, y - r + 0.5, r * 0.55, r * 0.14, a, "#4e9a3c", vein=False, w=0.6) for a in (200, 245, 295, 340, 100))
    out += star_flower(90, 18, 4, "#f6d23a", "#e2a62a", rot=10) + star_flower(98, 24, 3.4, "#f6d23a", "#e2a62a", rot=30)
    out += line("M80 10 Q88 12 90 18 M88 13 Q95 16 98 24", "#5f8a3a", 0.7)
    out += hairs([(30 + i * 3, 46 - i * 4, -1, -0.8) for i in range(6)])
    return out


def scene_carrot():
    out = path("M20 60 Q64 52 108 60 L108 72 L20 72Z", "#b98a5a")
    out += path("M20 60 Q64 54 108 60", "none", "#8a6440", 0.8)
    for x0, a, h in ((52, -115, 30), (58, -100, 34), (64, -88, 36), (70, -76, 32), (76, -62, 28)):
        rad = math.radians(a)
        x1, y1 = x0 + h * math.cos(rad), 40 + h * math.sin(rad)
        out += line(f"M{x0} 40 L{n(x1)} {n(y1)}", "#5f9a3f", 0.9)
        for t in (0.35, 0.55, 0.75, 0.95):
            xt, yt = x0 + (x1 - x0) * t, 40 + (y1 - 40) * t
            out += lobed(xt, yt, 7, 2.2, a - 50, "#4f9a3c", lobes=3, depth=0.3, vein=False) + lobed(xt, yt, 7, 2.2, a + 50, "#5aa845", lobes=3, depth=0.3, vein=False)
    out += path("M56 40 Q64 36 72 40 L66 68 Q64 71 62 68Z", "#f08a2c")
    out += line("M59 46 L63 46 M65 52 L69 52 M61 58 L64 58 M64 63 L66 63", "#b8601a", 0.6)
    out += shine(61, 48, 1.2, 6, 8, 0.45)
    # a second, pulled carrot lying on the soil
    out += group(path("M0 -4 Q-2 0 0 4 L30 1 Q32 0 30 -1Z", "#ef9a3a") + line("M8 -2 L10 0 M16 1 L18 -1 M24 0 L25 1", "#b8601a", 0.5), "translate(80 62) rotate(-6)")
    out += lobed(80, 62, 12, 3, 170, "#5aa845", lobes=4, depth=0.3, vein=False) + lobed(80, 62, 10, 3, -165, "#4f9a3c", lobes=4, depth=0.3, vein=False)
    return out


def scene_strawberry():
    out = ""
    for x, y, a in ((28, 54, -150), (40, 50, -110), (90, 50, -40), (100, 56, -20)):
        out += line(f"M64 66 Q{(64 + x) / 2} {y + 6} {x} {y}", "#6a8a3a", 0.9)
        for b in (-35, 0, 35):
            out += vein_leaf(x, y, 12, 5, a + b, "#3f8a3a", teeth=6)
    for x, y, rot, c in ((56, 44, 10, "#e23b45"), (74, 50, -15, "#d8303a"), (84, 34, 5, "#f2a6a0")):
        d = "M0 13 C-10 6 -10 -4 -6 -6 C-3 -8 -1 -6 0 -5 C1 -6 3 -8 6 -6 C10 -4 10 6 0 13Z"
        body = path(d, c)
        for sx, sy in ((-4, -2), (0, -2), (4, -2), (-3, 3), (3, 3), (0, 7), (-5, 3), (5, 3), (0, 2)):
            body += ell(sx, sy, 0.5, 0.8, "#ffe08a", "none")
        body += shine(-4, 0, 1.4, 2.6, 20, 0.4)
        body += "".join(leaf(0, -5.5, 5, 1.4, a, "#4e9a3c", vein=False, w=0.5) for a in (180, 220, 270, 320, 0))
        out += group(body, f"translate({x} {y}) rotate({rot})")
        out += line(f"M{x} {y - 6} Q{x - 6} {y - 18} {64 if x < 70 else 70} 66", "#6a8a3a", 0.7)
    out += star_flower(40, 30, 5, "#ffffff", "#f2c23a") + star_flower(100, 28, 4.4, "#ffffff", "#f2c23a", rot=20)
    out += line("M40 35 Q44 50 64 66 M100 32 Q92 50 70 66", "#6a8a3a", 0.6)
    return out


def scene_courgette():
    out = ""
    for x, y, a in ((30, 40, -160), (46, 20, -120), (84, 18, -60), (100, 40, -20)):
        out += line(f"M64 64 Q{(64 + x) / 2} {(64 + y) / 2 + 6} {x} {y}", "#6a9a4a", 1.4)
        out += group(wavy(0, 0, 13, 2.2, 5, "#4f8f3f") + "".join(line(f"M0 0 L{n(12 * math.cos(math.radians(k)))} {n(12 * math.sin(math.radians(k)))}", "#b8d8a0", 0.5) for k in range(0, 360, 72)), f"translate({x} {y}) rotate({a})")
        out += dot(x - 3, y - 2, 1.4, "#cfe3c0") + dot(x + 4, y + 3, 1.2, "#cfe3c0")
    body = path("M0 0 Q0 -5 8 -5 L40 -6 Q48 -6 48 0 Q48 6 40 6 L8 5 Q0 5 0 0Z", "#2f6b2f")
    for yy in (-3, 0, 3):
        body += line(f"M8 {yy} L42 {yy}", "#7fbf5a", 0.8, ' stroke-dasharray="2 2"')
    body += shine(22, -2.5, 12, 0.8, 0, 0.35)
    out += group(body, "translate(46 56) rotate(-8)")
    out += star_flower(44, 58, 7, "#f6c23a", "#e88a1a", petals=5, rot=-90)
    out += star_flower(80, 40, 6, "#f8d04a", "#e88a1a", petals=5, rot=-70)
    out += line("M80 46 Q74 56 64 64", "#6a9a4a", 0.8)
    return out


def scene_lettuce():
    out = path("M24 60 Q64 54 104 60 L104 72 L24 72Z", "#b98a5a", "#8a6440", 0.7)
    out += wavy(46, 46, 14, 1.6, 9, "#7fc04f") + wavy(82, 46, 14, 1.6, 9, "#7fc04f")
    out += wavy(64, 38, 18, 2, 10, "#9ed062") + wavy(64, 50, 16, 1.8, 10, "#c4e487")
    for a in range(-160, -20, 20):
        out += line(f"M64 60 L{n(64 + 15 * math.cos(math.radians(a)))} {n(60 + 15 * math.sin(math.radians(a)))}", "#e8f4d0", 0.7)
    out += wavy(64, 38, 8, 1.2, 8, "#d8eea0")
    out += shine(56, 32, 4, 2, -20, 0.4)
    out += group(round_leaf(0, 0, 14, 6, -20, "#8cc85a", vein="#e8f4d0"), "translate(96 64)")
    return out


def scene_basil():
    out = path("M44 56 L84 56 L80 72 L48 72Z", "#c98a52", "#8a5a30", 0.9) + path("M42 52 L86 52 L86 57 L42 57Z", "#b5763f", "#8a5a30", 0.9)
    out += line("M64 54 L64 12 M64 40 L48 26 M64 34 L80 20", "#6a9a3a", 1.4)
    for x, y, s, a in ((64, 48, 13, -165), (64, 48, 13, -15), (64, 36, 11, -150), (64, 36, 11, -30), (48, 26, 9, -150), (48, 26, 9, -40),
                       (80, 20, 9, -140), (80, 20, 9, -30), (64, 20, 8, -130), (64, 20, 8, -50), (64, 12, 6, -110), (64, 12, 6, -70)):
        out += vein_leaf(x, y, s, s * 0.45, a, "#4fae3a")
    for k in range(5):
        out += ell(64 + (k % 2) * 1.6 - 0.8, 6 - k * 1.2, 1, 0.7, "#f6f2fa", "#bfb0c8", 0.3)
    return out


SCENES = {
    "tomato": scene_tomato, "carrot": scene_carrot, "strawberry": scene_strawberry,
    "courgette": scene_courgette, "lettuce": scene_lettuce, "basil": scene_basil,
}


def soil(x0=20, x1=108, y=60):
    return path(f"M{x0} {y} Q64 {y - 6} {x1} {y} L{x1} 72 L{x0} 72Z", "#b98a5a", "#8a6440", 0.7)


def scene_cucumber():
    out = line("M10 20 C30 14 50 30 70 22 C90 14 104 18 118 12", "#6a9a4a", 1.4)
    out += line("M118 12 q4 -4 0 -7 q-3 -2 -4 1", "#6a9a4a", 0.6) + line("M40 22 q-3 -5 1 -7 q3 -1 3 2", "#6a9a4a", 0.6)
    for x, y in ((24, 18), (60, 26), (96, 16)):
        out += group(wavy(0, 0, 11, 1.8, 5, "#4f8f3f") + "".join(line(f"M0 0 L{n(10 * math.cos(math.radians(k)))} {n(10 * math.sin(math.radians(k)))}", "#b8d8a0", 0.5) for k in range(0, 360, 72)), f"translate({x} {y - 8})")
    for x, rot, L in ((44, 78, 34), (78, 84, 30)):
        body = path(f"M0 -4.5 Q{L} -6 {L} 0 Q{L} 6 0 4.5 Q-3 0 0 -4.5Z", "#4f9a3c")
        for k in range(10):
            body += dot(3 + k * (L - 6) / 10, (-2 if k % 2 else 2), 0.6, "#c8e890")
        body += shine(L * 0.5, -2.4, L * 0.3, 0.6, 0, 0.35)
        out += line(f"M{x} 22 L{x} 26", "#6a9a4a", 0.8) + group(body, f"translate({x} 26) rotate({rot})")
    out += star_flower(62, 34, 4, "#f6d23a", "#e2a62a") + star_flower(100, 28, 3.6, "#f6d23a", "#e2a62a", rot=20)
    return out


def scene_potato():
    out = soil(14, 114, 50)
    for x, a in ((44, -120), (56, -95), (68, -75), (80, -55)):
        x1, y1 = x + 14 * math.cos(math.radians(a)), 46 + 14 * math.sin(math.radians(a))
        out += line(f"M{x} 46 L{n(x1)} {n(y1)}", "#5f8a3a", 1.2) + compound(x1, y1, a, 26, "#4f8f3f", teeth=0)
    out += star_flower(50, 14, 3.8, "#f2eef8", "#f2c23a") + star_flower(74, 12, 3.4, "#e8daf2", "#f2c23a", rot=20)
    for x, y, rx, ry, rot, c in ((40, 62, 9, 6.5, -15, "#d6a86a"), (60, 64, 10, 7, 10, "#c99a5c"), (84, 62, 8, 6, 25, "#e0b67a")):
        out += line(f"M{x} {y - ry} Q{(x + 62) / 2} 54 62 48", "#e8dcc8", 0.6)
        out += ell(x, y, rx, ry, c, rot=rot) + dot(x - 3, y - 1, 0.7, dark(c, 0.7)) + dot(x + 3, y + 2, 0.7, dark(c, 0.7)) + shine(x - 2, y - 2.5, 2.4, 1, rot, 0.35)
    return out


def scene_green_bean():
    out = line("M64 72 L64 4", "#a8885a", 2) + line("M64 72 L64 4", "#c8aa78", 1)
    out += line("M64 70 C54 60 74 52 64 42 C54 32 74 24 64 14 C58 8 62 4 66 4", "#5f9a3f", 1.1)
    for x, y, a in ((60, 58, -160), (70, 46, -20), (58, 32, -165), (70, 20, -15), (60, 12, -150)):
        for b in (-30, 0, 30):
            out += vein_leaf(x, y, 12, 5, a + b, "#4f9a3c")
    for x, y, rot, c in ((52, 40, 100, "#5fb043"), (56, 44, 95, "#4a9a3a"), (76, 30, 80, "#5fb043")):
        out += group(line("M0 0 Q14 3 28 -2", dark(c, 0.65), 3.6) + line("M0 0 Q14 3 28 -2", c, 2.4), f"translate({x} {y}) rotate({rot})")
    out += star_flower(74, 56, 3, "#f6f2f6", "#e2d0e8", rot=10) + star_flower(54, 22, 3, "#f6f2f6", "#e2d0e8")
    return out


def scene_pea():
    out = line("M20 70 Q30 40 40 30 Q54 16 70 20 Q90 26 104 14", "#7ab04a", 1.2)
    for x, y in ((30, 46), (52, 20), (84, 22)):
        out += round_leaf(x, y, 10, 5, -160, "#7cc04f") + round_leaf(x, y, 10, 5, -20, "#7cc04f")
    for x, y in ((40, 30), (70, 20), (98, 18)):
        out += line(f"M{x} {y} q4 -6 0 -9 q-3 -2 -4 1", "#7ab04a", 0.6)
    out += group(path("M0 0 C8 -8 34 -8 42 -2 C36 8 10 10 0 0Z", "#5aa63f") + "".join(circ(8 + k * 7.5, -1.5 + (k % 2) * 0.4, 3.2, "#9ad860", "#4b8a30", 0.8) for k in range(4)) + path("M0 0 C10 10 36 8 42 -2 C38 14 6 12 0 0Z", "#4a9432"), "translate(46 44) rotate(8)")
    out += group(path("M0 0 C8 -6 28 -6 34 -1 C28 6 8 7 0 0Z", "#6cb848"), "translate(78 34) rotate(40)")
    out += star_flower(100, 34, 4, "#ffffff", "#c8e0b0") + star_flower(28, 30, 3.6, "#f6eaf6", "#c8e0b0", rot=30)
    return out


def scene_onion():
    out = soil(14, 114, 56)
    for x, r, c in ((44, 10, "#e0a845"), (66, 12, "#d99a3c"), (88, 9, "#c9852f")):
        out += line(f"M{x - 1} {56 - r} Q{x - 6} {30 - r} {x - 12} 8", "#5aa045", 1.8) + line(f"M{x + 1} {56 - r} Q{x + 4} {30 - r} {x + 8} 6", "#6fae5a", 1.8)
        out += onion_shape(x, 56, r, r * 0.9, c, neck=1.3)
        out += shine(x - r * 0.4, 54, r * 0.15, r * 0.4, 20, 0.4)
    out += group(onion_shape(0, 0, 5, 4, "#f2e6c8", neck=1.1, stripes=False) + roots(0, 4, "#c8b888", 3, 2), "translate(104 64) rotate(70)")
    return out


def scene_leek():
    out = soil(14, 114, 60)
    for x, h in ((44, 0), (64, -4), (84, 0)):
        out += path(f"M{x - 1} {30 + h} Q{x - 10} {14 + h} {x - 22} {4 + h} Q{x - 8} {8 + h} {x + 2} {26 + h}Z", "#4e8a4a")
        out += path(f"M{x + 1} {30 + h} Q{x + 10} {14 + h} {x + 20} {2 + h} Q{x + 8} {8 + h} {x - 2} {26 + h}Z", "#5f9e52")
        out += path(f"M{x - 4} {28 + h} L{x + 4} {28 + h} L{x + 4} 62 Q{x} 64 {x - 4} 62Z", "#f4f1df")
        out += path(f"M{x - 4} {28 + h} L{x + 4} {28 + h} L{x + 4} {38 + h} Q{x} {36 + h} {x - 4} {38 + h}Z", "#c6e39a")
        out += line(f"M{x - 1.5} {40 + h} L{x - 1.5} 60 M{x + 1.5} {40 + h} L{x + 1.5} 60", "#e0dcc4", 0.5)
    return out


def scene_radish():
    out = soil(14, 114, 52)
    for x, y, r, rot in ((48, 56, 7, -10), (70, 60, 8, 15), (92, 54, 6, -25)):
        out += round_leaf(x, y - r, 14, 5.5, -120, "#4f9b3c", vein="#a8d080") + round_leaf(x, y - r, 14, 5.5, -60, "#5aa845", vein="#a8d080")
        out += line(f"M{x} {y + r} q1 4 -1 7", "#f3e4e4", 0.8)
        out += circ(x, y, r, "#d9334d") + path(f"M{x - r * 0.7} {y + r * 0.55} Q{x} {y + r * 1.3} {x + r * 0.7} {y + r * 0.55} Q{x} {y + r} {x - r * 0.7} {y + r * 0.55}Z", "#f7eaea", "none")
        out += shine(x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.18, -30, 0.5)
    return out


def scene_beetroot():
    out = soil(14, 114, 54)
    for x, r in ((50, 10), (80, 12)):
        for a in (-125, -95, -65):
            x1, y1 = x + 12 * math.cos(math.radians(a)), 54 - r + 12 * math.sin(math.radians(a))
            out += line(f"M{x} {54 - r} L{n(x1)} {n(y1)}", "#b0204a", 1.4)
            out += vein_leaf(x1, y1, 22, 9, a, "#3f8a3a")
            out += line(f"M{n(x1)} {n(y1)} l{n(18 * math.cos(math.radians(a)))} {n(18 * math.sin(math.radians(a)))}", "#c32a5a", 0.9)
        out += line(f"M{x} {54 + r} q2 5 -1 9", "#8e2246", 0.9)
        out += circ(x, 56, r, "#8e2246") + shine(x - r * 0.4, 52, r * 0.25, r * 0.15, -30, 0.35)
    out += group(circ(0, 0, 6, "#8e2246") + circ(0, 0, 4, "#c84a7a", "none") + circ(0, 0, 2, "#e07aa0", "none"), "translate(104 64)")
    return out


def scene_spinach():
    out = soil(20, 108, 60)
    for x0 in (44, 84):
        for a, s_ in ((-140, 18), (-115, 22), (-90, 24), (-65, 22), (-40, 18)):
            out += vein_leaf(x0, 60, s_, s_ * 0.34, a, "#3e8a35" if a % 2 else "#4d9b3f")
    out += vein_leaf(64, 62, 26, 9, -90, "#4d9b3f")
    return out


def scene_pumpkin():
    out = line("M6 30 C26 18 40 34 56 24 C70 16 92 18 120 30", "#6a9a4a", 1.4)
    for x, y in ((20, 24), (52, 14), (100, 18)):
        out += group(wavy(0, 0, 12, 2.2, 5, "#4f8f3f") + "".join(line(f"M0 0 L{n(11 * math.cos(math.radians(k)))} {n(11 * math.sin(math.radians(k)))}", "#b8d8a0", 0.5) for k in range(0, 360, 72)), f"translate({x} {y})")
    out += line("M112 26 q6 -6 1 -10 q-4 -2 -5 2", "#6a9a4a", 0.7)
    out += ell(52, 52, 13, 15, "#e47b22") + ell(76, 52, 13, 15, "#e47b22") + ell(64, 52, 13, 17, "#ef8a2b")
    out += shine(58, 46, 2.5, 7, 0, 0.35) + path("M61 37 L62 29 Q65 27 67 29 L67 37Z", "#8a6a45")
    out += ell(100, 58, 8, 7, "#f2b632") + path("M99 51 L100 47 L102 47 L102 51Z", "#8a6a45")
    out += star_flower(34, 40, 6, "#f6c23a", "#e88a1a", rot=-90)
    return out


def scene_bell_pepper():
    out = line("M64 72 L64 20 M64 46 L44 32 M64 38 L86 26", "#5f8a3a", 1.6)
    for x, y, a in ((44, 32, -160), (44, 32, -110), (86, 26, -20), (86, 26, -70), (64, 20, -120), (64, 20, -60), (64, 56, -170), (64, 56, -10)):
        out += vein_leaf(x, y, 14, 5, a, "#3f8a3a")

    def pepper(x, y, s_, c):
        d = "M-8 -6 Q-10 6 -6 12 Q-3 14 0 12 Q3 14 6 12 Q10 6 8 -6 Q4 -9 0 -7 Q-4 -9 -8 -6Z"
        return group(path(d, c) + line("M0 -6 Q-1 3 0 12", dark(c, 0.8), 0.6) + shine(-4, 0, 1.2, 4, 10, 0.4)
                     + ell(0, -7, 4, 1.6, "#4e9a3c") + line("M0 -8 q0 -4 3 -6", "#4e9a3c", 1), f"translate({x} {y}) scale({s_})")

    out += pepper(52, 52, 1.1, "#e5402f") + pepper(76, 46, 1.0, "#f2a22a") + pepper(92, 58, 0.8, "#4f9a3c")
    out += star_flower(40, 46, 3, "#ffffff", "#f2e2a0")
    return out


def scene_parsley():
    out = path("M44 56 L84 56 L80 72 L48 72Z", "#c98a52", "#8a5a30", 0.9) + path("M42 52 L86 52 L86 57 L42 57Z", "#b5763f", "#8a5a30", 0.9)
    for x2, y2 in ((40, 22), (52, 12), (64, 8), (76, 12), (88, 22), (58, 30), (72, 30)):
        out += line(f"M64 54 Q{(64 + x2) / 2} {(54 + y2) / 2 + 4} {x2} {y2}", "#5a9a3a", 0.9)
        for dx, dy, r in ((0, 0, 5), (-4, 3, 3.6), (4, 3, 3.6)):
            out += wavy(x2 + dx, y2 + dy, r, 0.9, 9, "#2f8a3a")
        out += dot(x2 - 1, y2 - 1, 0.9, "#6abf5a")
    return out


def scene_kale():
    out = soil(20, 108, 62)
    out += line("M64 62 L64 40", "#7a9a6a", 3.4)
    for y0, a, s_, c in ((48, -165, 30, "#4a7d55"), (48, -15, 30, "#4a7d55"), (44, -140, 32, "#5d9268"), (44, -40, 32, "#5d9268"),
                         (40, -115, 32, "#4a7d55"), (40, -65, 32, "#4a7d55"), (40, -90, 34, "#5d9268")):
        out += lobed(64, y0, s_, 7, a, c, lobes=9, depth=0.7, vein="#a8c8b0")
    out += ladybird(96, 34)
    return out


def scene_cabbage():
    out = soil(14, 114, 62)
    out += leaf(64, 58, 40, 12, -170, "#6f9e45", vein="#b8d890") + leaf(64, 58, 40, 12, -10, "#6f9e45", vein="#b8d890")
    out += leaf(64, 56, 30, 11, -140, "#7fae50", vein="#b8d890") + leaf(64, 56, 30, 11, -40, "#7fae50", vein="#b8d890")
    out += circ(64, 42, 17, "#a8d478") + line("M64 26 Q57 36 59 56 M64 26 Q71 36 69 56 M48 38 Q57 36 61 40 M80 38 Q71 36 67 40", "#7aa650", 0.9)
    out += shine(57, 34, 4, 2.5, -30, 0.35)
    for x, y in ((52, 58), (78, 56)):
        out += dot(x, y, 0.8, "#4a7a30")
    return out


SCENES.update({
    "cucumber": scene_cucumber, "potato": scene_potato, "green_bean": scene_green_bean, "pea": scene_pea,
    "onion": scene_onion, "leek": scene_leek, "radish": scene_radish, "beetroot": scene_beetroot,
    "spinach": scene_spinach, "pumpkin": scene_pumpkin, "bell_pepper": scene_bell_pepper, "parsley": scene_parsley,
    "kale": scene_kale, "cabbage": scene_cabbage,
})


def painting(name: str) -> str:
    seed = seed_of(name)
    scene = SCENES.get(name)
    content, grads = paint(scene() if scene else m.ICONS[name]())
    tint = ["#d9ead0", "#e6ecd0", "#f0e4cc", "#dfe7d8"][seed % 4]
    bx = W / 2 + (seed % 11) - 5
    extras = grass(W / 2 - 30, 66, seed) + grass(W / 2 + 28, 66, seed >> 4)
    critter = seed % 5
    if critter == 0:
        extras += ladybird(W / 2 + 34, 58)
    elif critter == 1:
        extras += bee(W / 2 + 36, 18)
    elif critter == 2:
        extras += butterfly(W / 2 - 38, 20)
    plant = "<g>" if scene else f'<g transform="translate({W / 2 - 34} 1) scale(1.06)">'
    body = (
        f'<rect width="{W}" height="{H}" fill="#fbf6e9"/>'
        f'<rect width="{W}" height="{H}" filter="url(#paper)"/>'
        f'<ellipse cx="{bx}" cy="{H / 2 + 2}" rx="34" ry="26" fill="{tint}" opacity="0.8" filter="url(#bloom)"/>'
        f'<ellipse cx="{W / 2}" cy="66.5" rx="26" ry="2.4" fill="#cdbf9a" opacity="0.45" filter="url(#bleed)"/>'
        f'{plant}<g filter="url(#bleed)" opacity="0.22" transform="translate(0.8 0.6)">{content}</g>'
        f'<g filter="url(#wash)">{content}</g></g>'
        f"{extras}"
    )
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice">'
        f"<defs>{grads}{filters(seed)}</defs>{body}</svg>\n"
    )


def main() -> None:
    """Write a painting for every crop that has a detailed scene."""
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.svg"):
        old.unlink()
    for name in SCENES:
        (OUT / f"{name}.svg").write_text(painting(name))
    print(f"{len(SCENES)} paintings written to {OUT}")

if __name__ == "__main__":
    main()
