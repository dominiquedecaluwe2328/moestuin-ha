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
from make_icons import circ, dark, dot, ell, group, leaf, line, lobed, n, path, round_leaf, shine, wavy  # noqa: E402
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
    crops = [c["id"] for c in json.loads(m.CROPS.read_text())["crops"]]
    OUT.mkdir(parents=True, exist_ok=True)
    for name in [*crops, "sprout"]:
        if name in m.ICONS:
            (OUT / f"{name}.svg").write_text(painting(name))
    print(f"paintings written to {OUT}")


if __name__ == "__main__":
    main()
