"""The jobs in the garden besides sowing and harvesting: what they are and when they are due."""

from __future__ import annotations

from dataclasses import dataclass
import json
from pathlib import Path
from typing import Any

from .const import TEMPERATE
from .south import family, turn_months

DATA_FILE = Path(__file__).parent / "data" / "activities.json"


@dataclass(slots=True)
class Jobs:
    """The jobs in the garden, with their texts and when they are due."""

    seasons: dict[str, dict[str, list[int]]]
    quick: frozenset[str]
    no_thinning: frozenset[str]
    no_pricking_out: frozenset[str]
    jobs: dict[str, dict[str, Any]]

    @classmethod
    def load(cls, path: Path = DATA_FILE) -> Jobs:
        """Load the jobs from disk. Blocking: run it in the executor."""
        with path.open(encoding="utf-8") as file:
            raw = json.load(file)
        return cls(
            seasons=raw["seasons"],
            quick=frozenset(raw["quick"]),
            no_thinning=frozenset(raw["no_thinning"]),
            no_pricking_out=frozenset(raw["no_pricking_out"]),
            jobs=raw["jobs"],
        )

    def season(self, name: str, zone: str) -> list[int]:
        """Return the months of a season in a climate zone. Empty where it does not exist."""
        months = self.seasons[name].get(family(zone), self.seasons[name][TEMPERATE])
        return list(turn_months(months, zone))

    def rules_for(self, crop_id: str | None) -> list[tuple[str, dict[str, Any]]]:
        """Return the extra jobs of a crop."""
        return [
            (job_id, rule)
            for job_id, job in self.jobs.items()
            for rule in job.get("rules", ())
            if crop_id in rule["crops"]
        ]
