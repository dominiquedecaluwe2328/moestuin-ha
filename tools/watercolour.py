"""One picture style for the whole app: soft watercolour with a fine sepia ink line.

Every picture starts as a flat drawing (coloured shapes with an outline), made by
make_icons.py, make_guide_icons.py or make_microgreens.py. This module turns that
flat drawing into a painting:

* flat fills become graded washes (light in the top left, a little darker at the edge),
* outlines of filled shapes become a fine sepia ink line,
* an SVG filter adds a wobbly edge, pigment texture and darker pooling at the edges.

icon() makes the small 64x64 pictures, hero() the wide pictures on light paper.
All drawings are our own work.
"""
from __future__ import annotations

import hashlib
import re

INK = "#5b4632"
PAPER = "#fbf6e9"


def mix(hex_color: str, other: str, f: float) -> str:
    a = [int(hex_color[i : i + 2], 16) for i in (1, 3, 5)]
    b = [int(other[i : i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * f) for x, y in zip(a, b))


def seed_of(name: str) -> int:
    return int(hashlib.md5(name.encode()).hexdigest()[:6], 16)


def paint(content: str, ink_scale: float = 0.26) -> tuple[str, str]:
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
        r'(fill="(?!none)[^"]*") stroke="#[0-9a-fA-F]{6}" stroke-width="([0-9.]+)"',
        lambda mm: f'{mm.group(1)} stroke="{INK}" stroke-width="{max(0.35, float(mm.group(2)) * ink_scale):.2f}" stroke-opacity="0.8"',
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
    return (
        '<filter id="wash" x="-10%" y="-10%" width="120%" height="120%">'
        f'<feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="{seed % 97}" result="n"/>'
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="d"/>'
        f'<feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="{seed % 89 + 3}" result="t"/>'
        '<feColorMatrix in="t" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.9 1.25" result="tm"/>'
        '<feComposite in="d" in2="tm" operator="in" result="tex"/>'
        '<feMorphology in="d" operator="erode" radius="0.7" result="er"/>'
        '<feComposite in="d" in2="er" operator="out" result="edge"/>'
        '<feGaussianBlur in="edge" stdDeviation="0.35" result="eb"/>'
        '<feColorMatrix in="eb" type="matrix" values="0.72 0 0 0 0  0 0.72 0 0 0  0 0 0.72 0 0  0 0 0 0.6 0" result="pool"/>'
        '<feComponentTransfer in="tex" result="glaze"><feFuncA type="linear" slope="0.88"/></feComponentTransfer>'
        '<feMerge><feMergeNode in="glaze"/><feMergeNode in="pool"/></feMerge></filter>'
        '<filter id="bleed" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter>'
        '<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="7"/>'
        '<feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.47  0 0 0 0 0.34  0 0 0 0.09 0"/></filter>'
        '<filter id="bloom" x="-20%" y="-20%" width="140%" height="140%">'
        f'<feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="{seed % 53 + 1}" result="n"/>'
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="10" xChannelSelector="R" yChannelSelector="G" result="d"/>'
        '<feGaussianBlur in="d" stdDeviation="2.2"/></filter>'
    )


def inner(svg: str) -> str:
    """The drawing inside an <svg> element."""
    return re.sub(r"^<svg[^>]*>|</svg>\s*$", "", svg.strip())


def icon(flat: str, name: str) -> str:
    """A 64x64 icon: the flat drawing painted in watercolour."""
    content, grads = paint(inner(flat))
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs>{grads}{filters(seed_of(name))}</defs>'
        f'<g filter="url(#wash)">{content}</g></svg>\n'
    )


def hero(content: str, name: str, glow: str = "#e3ead0", place: str = "translate(34 4) scale(.95)",
         ground: tuple[float, float] = (64, 66.5), ink_scale: float = 0.26) -> str:
    """A wide 128x72 picture on light paper: soft colour behind, the plant, a faint shadow."""
    seed = seed_of(name)
    painted, grads = paint(content, ink_scale)
    gx, gy = ground
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 72"><defs>{grads}{filters(seed)}</defs>'
        f'<rect width="128" height="72" fill="{PAPER}"/><rect width="128" height="72" filter="url(#paper)"/>'
        f'<ellipse cx="64" cy="38" rx="34" ry="26" fill="{glow}" opacity="0.8" filter="url(#bloom)"/>'
        f'<ellipse cx="{gx}" cy="{gy}" rx="28" ry="2.4" fill="#cdbf9a" opacity="0.45" filter="url(#bleed)"/>'
        f'<g transform="{place}"><g filter="url(#bleed)" opacity="0.22" transform="translate(0.8 0.6)">{painted}</g>'
        f'<g filter="url(#wash)">{painted}</g></g></svg>\n'
    )
