"""The activity calendar: everything to do in the user's own garden, month by month.

Built from the plants in the garden and the year plan, for the climate of the garden.
It looks twelve months ahead from this month. The jobs and their texts are in
data/activities.json.

Months are counted as year * 12 + month - 1 here, so that periods can cross the new year.
"""

from __future__ import annotations

from collections.abc import Collection, Iterable
from dataclasses import dataclass, field
from datetime import date, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import HomeAssistant, callback
from homeassistant.util import dt as dt_util

from .climate import feed_season, season_start, water_season
from .const import (
    ACTION_HARVEST,
    ACTION_PLANT_OUT,
    ACTION_SOW_INDOORS,
    ACTION_SOW_OUTDOORS,
    ACTIONS,
    DEFAULT_LANGUAGE,
    DOMAIN,
    IN_GROUND_ACTIONS,
    INDOOR_START_DAYS,
    LANGUAGES,
    LOG_CARE,
    LOG_CUTTINGS,
    LOG_FERTILIZE,
    LOG_PRICK_OUT,
    LOG_SET_OUT,
    LOG_THIN,
    LOG_WATER,
)
from .data import MoestuinData
from .garden import Bed, GardenPlant, fertilize_season
from .i18n import pick
from .jobs import Jobs
from .locations import COVERED, OPEN
from .pruning import PRUNING_JOBS
from .soils import bed_soil
from .tasks import job_key
from .water import bed_water_status

MONTHS_AHEAD = 12
CATEGORIES = ("sow", "plant", "thin", "cuttings", "water", "feed", "care", "harvest")

MAX_RAISING_MONTHS = 5  # longest time between sowing indoors and planting out
MAX_LIFE_MONTHS = 14  # an annual never stands longer than this
PRICK_OUT_DAYS = (14, 35)  # after sowing indoors
THIN_DAYS = (21, 45)  # after sowing outdoors
DONE_ONCE_DAYS = 150  # a job that is done once comes back only after this many days
MONTH_DAYS = 30


@dataclass(slots=True)
class _Subject:
    """A plant in the garden, or a crop in the year plan that is not started yet."""

    plant: GardenPlant
    location: str
    bed: Bed | None
    perennial: bool
    harvest_after: int  # years before the first harvest
    sow_indoors: list[int] = field(default_factory=list)  # months in which it can still be sown
    starts: dict[int, str] = field(default_factory=dict)  # month in which it can go in the ground: action
    raised: date | None = None  # sown indoors, waiting to be planted out
    planted: date | None = None  # in the ground since
    block_id: str | None = None  # in the year plan


def _index(day: date) -> int:
    return day.year * 12 + day.month - 1


def _month(index: int) -> int:
    return index % 12 + 1


def _span(day: date, first: int, last: int) -> range:
    """Return the months between two numbers of days after a date."""
    return range(_index(day + timedelta(days=first)), _index(day + timedelta(days=last)) + 1)


class ActivityCalendar:
    """Works out the activities for one garden on one day."""

    def __init__(self, data: MoestuinData, jobs: Jobs, today: date, dry_beds: Collection[str] = ()) -> None:
        """Initialize."""
        self._data = data
        self._jobs = jobs
        self._zone = data.crops.zone
        self._today = today
        self._dry_beds = dry_beds
        self._now = _index(today)
        self._horizon = range(self._now, self._now + MONTHS_AHEAD)
        # Per month and job: the plants it is for.
        self._found: dict[int, dict[str, dict[str, dict[str, Any]]]] = {i: {} for i in self._horizon}

    def build(self) -> list[dict[str, Any]]:
        """Return the months, each with its jobs and the plants they are for."""
        subjects = [*self._garden_subjects(), *self._planned_subjects()]
        for subject in subjects:
            self._add_subject(subject)
        if subjects:
            for job_id, job in self._jobs.jobs.items():
                if name := job.get("general"):
                    months = self._jobs.season(name, self._zone)
                    for index in self._horizon:
                        if _month(index) in months:
                            self._found[index].setdefault(job_id, {})
        self._put_off()
        order = list(self._jobs.jobs)
        return [
            {
                "year": index // 12,
                "month": _month(index),
                "jobs": [
                    {
                        "job": job_id,
                        "category": self._jobs.jobs[job_id]["category"],
                        "plants": sorted(plants.values(), key=lambda item: (item["done"], item["name"].casefold())),
                    }
                    for job_id, plants in sorted(jobs.items(), key=lambda item: order.index(item[0]))
                ],
            }
            for index, jobs in self._found.items()
        ]

    # ---------- what is there to look after ----------

    def _garden_subjects(self) -> Iterable[_Subject]:
        garden = self._data.garden
        for plant in garden.growing:
            crop = self._data.crops.get(plant.crop_id) if plant.crop_id else None
            info = self._data.year_plans.yields.get(crop)
            subject = _Subject(
                plant=plant,
                location=garden.location_of(plant),
                bed=garden.find_bed(plant.bed_id),
                perennial=bool(info and info.perennial),
                harvest_after=info.harvest_after if info else 0,
            )
            started = {
                action: [date.fromisoformat(item["date"]) for item in plant.log if item["action"] == action]
                for action in (ACTION_SOW_INDOORS, *IN_GROUND_ACTIONS)
            }
            if ground := [day for action in IN_GROUND_ACTIONS for day in started[action]]:
                subject.planted = min(ground)
            else:
                if started[ACTION_SOW_INDOORS]:
                    subject.raised = max(started[ACTION_SOW_INDOORS])
                self._possible_starts(subject)
            yield subject

    def _possible_starts(self, subject: _Subject) -> None:
        """Fill in when a plant that is not in the ground yet can be sown and planted."""
        if planned := subject.plant.planned:
            # The user picked a day: only that month counts. A day that has passed can still be done.
            chosen = max(_index(subject.plant.planned_on), self._now)
            if planned["action"] != ACTION_SOW_INDOORS:
                subject.starts = {chosen: planned["action"]}
                return
        months = subject.plant.months(subject.location)
        put_in = LOG_SET_OUT if subject.plant.kind in ("bulb", "tuber") else ACTION_PLANT_OUT
        for index in self._horizon:
            month = _month(index)
            if month in months[ACTION_PLANT_OUT]:
                if subject.raised and index - _index(subject.raised) > MAX_RAISING_MONTHS:
                    continue
                subject.starts[index] = put_in
            elif month in months[ACTION_SOW_OUTDOORS] and not subject.raised:
                subject.starts[index] = ACTION_SOW_OUTDOORS
        if planned and not subject.raised:
            subject.starts = {
                start: action for start, action in subject.starts.items()
                if chosen < start <= chosen + MAX_RAISING_MONTHS and action == put_in
            }
        self._keep_one_season(subject)
        if subject.raised:
            return
        if planned:
            subject.sow_indoors = [chosen]
            return
        grown_inside = not months[ACTION_PLANT_OUT] and not months[ACTION_SOW_OUTDOORS]  # sprouts
        out = [i for i in subject.starts if _month(i) in months[ACTION_PLANT_OUT]]
        subject.sow_indoors = [
            i
            for i in self._horizon
            if _month(i) in months[ACTION_SOW_INDOORS]
            and (grown_inside or any(0 < start - i <= MAX_RAISING_MONTHS for start in out))
        ]

    def _keep_one_season(self, subject: _Subject) -> None:
        """Leave out next year's chance: what is planted this summer is not sown again in spring."""
        first = season_start(self._zone) - 1  # the garden year begins in this month, counted from 0
        previous = None
        for index in sorted(subject.starts):
            if previous is None:
                year = (index - first) // 12
            elif (index - first) // 12 != year and index != previous + 1:
                del subject.starts[index]
                continue
            previous = index

    def _planned_subjects(self) -> Iterable[_Subject]:
        """Return the crops of the year plan that are not in the garden yet."""
        plan = self._data.year_plans.current(self._today)
        if plan is None:
            return
        garden = self._data.garden
        begin = plan.year * 12 + plan.start - 1  # months in the plan are counted from here
        # A plant on the list that is not started yet is used for the plan, so don't show it twice.
        waiting = {plant.crop_id for plant in garden.growing if not plant.log}
        for block in plan.blocks:
            crop = self._data.crops.get(block.crop_id)
            if crop is None or crop.id in waiting or block.plant_uid:
                continue
            bed = garden.find_bed(block.bed_id)
            plant = GardenPlant.from_crop(crop, self._data.language)
            plant.uid = f"plan-{block.id}"
            plant.details["climate"] = self._zone
            plant.details["feed_months"] = list(feed_season(self._zone))
            plant.details["ground"] = bed_soil(bed, garden.soil)
            subject = _Subject(
                plant=plant,
                location=bed.location if bed else OPEN,
                bed=bed,
                perennial=block.perennial,
                harvest_after=block.harvest_after,
                block_id=block.id,
            )
            start = begin + block.ground_month - 1
            if start < self._now:
                continue  # this one was skipped
            subject.starts = {start: block.ground_action}
            if block.sow_action and block.sow_month:
                sow = begin + block.sow_month - 1
                if block.sow_action == ACTION_SOW_INDOORS:
                    subject.sow_indoors = [sow]
                else:
                    subject.starts[sow] = block.sow_action
            yield subject

    # ---------- life of a plant ----------

    def _life(self, subject: _Subject, start: int, ready: int) -> range:
        """Return the months a plant stands in the garden, up to the end of its harvest."""
        if subject.perennial:
            return range(start, self._horizon.stop)
        harvest = subject.plant.months(subject.location)[ACTION_HARVEST]
        if not harvest:  # no calendar known: until the end of the usual season
            season = water_season(self._zone)
            end = start + 1
            while _month(end) in season and end < start + MAX_LIFE_MONTHS:
                end += 1
            return range(start, end)
        for index in range(max(start, ready), start + MAX_LIFE_MONTHS):
            if _month(index) in harvest and _month(index + 1) not in harvest:
                if subject.plant.crop_id in self._jobs.quick:
                    index = min(index, max(ready, start) + 1)
                return range(start, index + 1)
        return range(start, start + MAX_LIFE_MONTHS)

    def _ready(self, subject: _Subject, start: date, action: str) -> int:
        """Return the first month in which there can be something to harvest."""
        if subject.harvest_after:
            return (start.year + subject.harvest_after) * 12
        days = subject.plant.details.get("days_to_harvest") or 0
        if action != ACTION_SOW_OUTDOORS:
            days = max(days - INDOOR_START_DAYS, 0)
        return _index(start + timedelta(days=days))

    # ---------- the jobs of one plant ----------

    def _add_subject(self, subject: _Subject) -> None:
        plant = subject.plant
        self._add_done(plant)
        for index in subject.sow_indoors:
            self._add(index, ACTION_SOW_INDOORS, subject)
            if self._pricks_out(plant):
                self._add(index + 1, LOG_PRICK_OUT, subject)
        if subject.raised and self._pricks_out(plant):
            for index in _span(subject.raised, *PRICK_OUT_DAYS):
                self._add(index, LOG_PRICK_OUT, subject)
        for index, action in subject.starts.items():
            self._add(index, action, subject)

        lives: set[int] = set()
        harvest: set[int] = set()
        if subject.planted:
            action = next(
                item["action"]
                for item in plant.log
                if item["action"] in IN_GROUND_ACTIONS and item["date"] == subject.planted.isoformat()
            )
            ready = self._ready(subject, subject.planted, action)
            life = self._life(subject, _index(subject.planted), ready)
            lives.update(life)
            if plant.picked:  # all harvested: nothing left to look after
                lives &= set(range(self._now))
            else:
                harvest.update(range(ready, life.stop))
            if action == ACTION_SOW_OUTDOORS and self._thins(plant):
                self._add_thin(_span(subject.planted, *THIN_DAYS), subject)
        elif subject.starts:
            # In the plan a crop is sown first and planted later: count from that last step.
            for index in subject.starts if subject.block_id is None else (max(subject.starts),):
                action = subject.starts[index]
                ready = self._ready(subject, date(index // 12, _month(index), 1), action)
                life = self._life(subject, index, ready)
                lives.update(life)
                harvest.update(range(ready, life.stop))
            for index, action in subject.starts.items():
                if action == ACTION_SOW_OUTDOORS and self._thins(plant):
                    self._add_thin((index + 1,), subject)
        if not lives:
            return

        self._add_rules(subject, lives)
        self._add_water(subject, lives)
        self._add_feeds(subject, lives)
        months = plant.months(subject.location)[ACTION_HARVEST]
        job = "dig_in" if plant.kind == "green_manure" else ACTION_HARVEST
        for index in () if plant.pick else harvest & lives:
            if _month(index) in months:
                self._add(index, job, subject)

    def _pricks_out(self, plant: GardenPlant) -> bool:
        return plant.crop_id not in self._jobs.no_pricking_out and bool(plant.details.get(ACTION_PLANT_OUT))

    def _thins(self, plant: GardenPlant) -> bool:
        return plant.crop_id not in self._jobs.no_thinning and plant.kind in ("seed", None)

    def _add_thin(self, months: Iterable[int], subject: _Subject) -> None:
        spacing = subject.plant.details.get("spacing_cm")
        for index in months:
            self._add(index, LOG_THIN, subject, spacing_cm=spacing)

    def _add_rules(self, subject: _Subject, lives: set[int]) -> None:
        """Add the extra jobs of a crop: earthing up, pruning, cuttings."""
        starts = [_index(subject.planted)] if subject.planted else sorted(subject.starts)
        first = starts[0]
        for job_id, rule in self._jobs.rules_for(subject.plant.crop_id):
            if "before" in rule:
                if not subject.planted:
                    for index in range(first - rule["before"][0], first - rule["before"][1] + 1):
                        self._add(index, job_id, subject)
            elif "after" in rule:
                low, high = rule["after"]
                for start in starts:
                    if subject.planted:
                        months = _span(subject.planted, low * MONTH_DAYS, high * MONTH_DAYS)
                    else:
                        months = range(start + low, start + high + 1)
                    for index in set(months) & lives:
                        self._add(index, job_id, subject)
            else:
                wanted = self._jobs.season(rule["season"], self._zone)
                for index in lives:
                    if _month(index) in wanted and index - first >= rule["min_age"]:
                        self._add(index, job_id, subject)

    def _add_water(self, subject: _Subject, lives: set[int]) -> None:
        season = set(water_season(self._zone))
        if subject.location in COVERED:  # no rain gets in, and spring starts earlier
            season |= {(month - 2) % 12 + 1 for month in season}
        dry = subject.plant.bed_id in self._dry_beds and subject.planted is not None
        for index in lives:
            if _month(index) in season or (dry and index == self._now):
                self._add(
                    index, LOG_WATER, subject,
                    due=dry and index == self._now, litres=subject.plant.details.get("water_l_m2_week"),
                )

    def _add_feeds(self, subject: _Subject, lives: set[int]) -> None:
        plant = subject.plant
        if not (interval := plant.fertilize_interval):
            return
        if subject.planted:
            upcoming = self._data.garden.next_feed(plant, self._today)
            if upcoming is None:
                return
            # What was missed is to do today, and the next feeds are counted from there.
            day = max(upcoming, self._today)
            while _index(day) in self._horizon:
                if _index(day) in lives:
                    self._add(_index(day), LOG_FERTILIZE, subject, day=day, due=day <= self._today, every_days=interval)
                day = fertilize_season(day + timedelta(days=interval), plant.feed_months)
            return
        first = min(lives) + (1 if interval >= MONTH_DAYS - 2 else 0)
        for index in lives:
            if index >= first and _month(index) in plant.feed_months:
                self._add(index, LOG_FERTILIZE, subject, every_days=interval)

    # ---------- collecting ----------

    def _add_done(self, plant: GardenPlant) -> None:
        """Show what was done this month, so finished jobs stay visible with a tick."""
        for item in plant.log:
            day = date.fromisoformat(item["date"])
            if _index(day) != self._now or item["action"] == LOG_WATER or item.get("id") == "start":
                continue
            job_id = item.get("job") or item["action"]
            if job_id not in self._jobs.jobs:
                continue  # a photo or a problem
            bed = self._data.garden.find_bed(plant.bed_id)
            entry = self._entry(self._now, job_id, plant, self._data.garden.location_of(plant), bed, None)
            entry["done"] = True
            entry["done_dates"].append(item["date"])

    def _put_off(self) -> None:
        """Move the jobs that the user put off to the chosen day."""
        for key, until in self._data.garden.put_off.items():
            if until <= self._today.isoformat():
                continue
            job_id, _, ref = key.partition(":")
            target = _index(date.fromisoformat(until))
            keys = {
                item_key
                for index in self._horizon
                for item_key, item in (self._found[index].get(job_id) or {}).items()
                if ref in (item["uid"], item["block_id"])
            }
            if len(keys) != 1:
                continue
            ref = keys.pop()
            open_entry = (self._found[self._now].get(job_id) or {}).get(ref)
            if open_entry is None or (open_entry["done"] and not open_entry["dates"]):
                # Feeding already counts from the chosen day.
                entry = (self._found[target].get(job_id) or {}).get(ref) if target in self._horizon else None
                if entry and until in entry["dates"]:
                    entry["postponed"] = until
                continue
            later = {**open_entry, "done": False, "due": False, "done_dates": []}
            for index in range(self._now, min(target, self._horizon.stop)):
                plants = self._found[index].get(job_id) or {}
                if (entry := plants.pop(ref, None)) and entry["done_dates"]:
                    plants[ref] = {**entry, "done": True, "due": False, "dates": []}  # keep the tick
                elif entry and not plants and "general" not in self._jobs.jobs[job_id]:
                    del self._found[index][job_id]
            if target not in self._horizon:
                continue
            entry = self._found[target].setdefault(job_id, {}).setdefault(ref, later)
            dates = {day for day in [*open_entry["dates"], *entry["dates"]] if day > until and day[:7] == until[:7]}
            entry.update({"due": False, "done": False, "dates": sorted({until, *dates}), "postponed": until})

    def _done_before(self, plant: GardenPlant, job_id: str, index: int) -> bool:
        """Return whether a job that is done once was already done."""
        if job_id in (LOG_WATER, LOG_FERTILIZE, ACTION_HARVEST) or self._jobs.jobs[job_id].get("repeat"):
            return False
        return any(
            (item.get("job") or item["action"]) == job_id
            and (index - _index(date.fromisoformat(item["date"]))) * MONTH_DAYS < DONE_ONCE_DAYS
            for item in plant.log
        )

    def _entry(
        self, index: int, job_id: str, plant: GardenPlant, location: str, bed: Bed | None, block_id: str | None
    ) -> dict[str, Any]:
        return self._found[index].setdefault(job_id, {}).setdefault(
            plant.uid,
            {
                "uid": None if block_id else plant.uid,
                "block_id": block_id,
                "name": plant.name,
                "crop_id": plant.crop_id,
                "icon": plant.details.get("icon"),
                "location": location,
                "bed": bed.name if bed else None,
                "done": False,
                "due": False,
                "dates": [],
                "done_dates": [],
            },
        )

    def _add(
        self,
        index: int,
        job_id: str,
        subject: _Subject,
        day: date | None = None,
        due: bool = False,
        **extra: Any,
    ) -> None:
        if index not in self._horizon or self._done_before(subject.plant, job_id, index):
            return
        entry = self._entry(index, job_id, subject.plant, subject.location, subject.bed, subject.block_id)
        entry["due"] = entry["due"] or due
        if day:
            entry["dates"].append(day.isoformat())
            entry["done"] = False  # fed this month, and another feed is still to come
        entry.update({key: value for key, value in extra.items() if value is not None})


def log_action_for(job_id: str, category: str) -> str:
    """Return how a job is recorded in the planting diary."""
    if job_id in (*ACTIONS, LOG_SET_OUT, LOG_FERTILIZE, LOG_WATER, LOG_THIN, LOG_PRICK_OUT):
        return job_id
    return LOG_CUTTINGS if category == "cuttings" else LOG_CARE


def activities(hass: HomeAssistant, data: MoestuinData, today: date, language: str) -> dict[str, Any]:
    """Return the activity calendar of the garden with its texts."""
    jobs = data.jobs
    dry = {
        bed.id for bed in data.garden.beds if bed_water_status(hass, data.garden, bed, data.weather.data, today)["needs"]
    }
    months = ActivityCalendar(data, jobs, today, dry).build()
    for month in months:
        month["tasks"] = []
    last = date(months[-1]["year"], months[-1]["month"], 28) + timedelta(days=4)
    last -= timedelta(days=last.day)  # the last day of the last month
    first = _index(today)
    for task in data.garden.tasks:
        by_month: dict[int, list[str]] = {}
        for day in task.times(last):
            by_month.setdefault(max(_index(day), first), []).append(day.isoformat())
        for index, dates in by_month.items():
            months[index - first]["tasks"].append({"id": task.id, "title": task.title, "notes": task.notes, "dates": dates})
    for month in months:
        month["tasks"].sort(key=lambda item: (item["dates"][0], item["title"].casefold()))
    return {
        "zone": data.crops.zone,
        "categories": list(CATEGORIES),
        "months": months,
        "jobs": {
            job_id: {
                "category": job["category"],
                "title": pick(job["title"], language),
                "tip": pick(job["tip"], language),
                "action": log_action_for(job_id, job["category"]),
                "pictures": job_id in PRUNING_JOBS,
            }
            for job_id, job in jobs.jobs.items()
        },
    }


@callback
def async_register_activities(hass: HomeAssistant) -> None:
    """Register the websocket command."""
    websocket_api.async_register_command(hass, ws_activities)


@websocket_api.websocket_command(
    {vol.Required("type"): "moestuin/activities", vol.Optional("language", default=DEFAULT_LANGUAGE): vol.In(LANGUAGES)}
)
@callback
def ws_activities(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the activity calendar."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            result = activities(hass, entry.runtime_data, dt_util.now().date(), msg["language"])
            connection.send_result(msg["id"], result)
            return
    connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Harvestino is not loaded")
