"""The trays in which the user sows indoors. What happens in them is in raising.py."""

from __future__ import annotations

from dataclasses import dataclass


@dataclass(slots=True)
class SowTray:
    """A tray with cells to sow in."""

    id: str
    name: str
    columns: int = 6
    rows: int = 4
    temperature: int | None = None  # how warm it is there, in °C; None: not known
