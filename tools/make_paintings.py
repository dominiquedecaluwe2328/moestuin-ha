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
    content = re.sub(
        r'stroke="#[0-9a-f]{6}" stroke-width="([0-9.]+)"',
        lambda mm: f'stroke="{INK}" stroke-width="{max(0.35, float(mm.group(1)) * 0.26):.2f}" stroke-opacity="0.8"',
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


def painting(name: str) -> str:
    seed = seed_of(name)
    content, grads = paint(m.ICONS[name]())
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
    plant = f'<g transform="translate({W / 2 - 34} 1) scale(1.06)">'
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
