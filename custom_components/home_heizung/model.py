"""Heating model, the same rules as the Home app (github.com/jmv88/home-local, app/server.js + app/energy.js).

Pure Python, no Home Assistant imports, so it can be tested on its own.
Samples are tuples (at_seconds, temp, heating) per room, outside samples (at_seconds, temp).
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Sequence

DEFAULT_RATE = 1.5  # degrees per hour until learned


def _median(values: Sequence[float]) -> float | None:
    if not values:
        return None
    s = sorted(values)
    return s[len(s) // 2]


class _OutsideAt:
    """Outside temperature at a time: the latest sample before it, if not older than 3 hours (samples sorted)."""

    def __init__(self, out: Sequence[tuple[float, float]]):
        self.out = out
        self.j = 0

    def __call__(self, at: float) -> float | None:
        out = self.out
        if not out:
            return None
        while self.j + 1 < len(out) and out[self.j + 1][0] <= at:
            self.j += 1
        return out[self.j][1] if abs(out[self.j][0] - at) < 3 * 3600 else None


@dataclass
class WarmModel:
    median: float
    a: float | None = None  # rate = a + b * outside
    b: float | None = None

    def rate(self, outside: float | None = None) -> float:
        """Degrees per hour while heating; colder outside -> slower, clamped to 0.4-2x the median."""
        if outside is None or self.a is None or self.b is None:
            return self.median
        r = self.a + self.b * outside
        return round(max(self.median * 0.4, min(self.median * 2, r)), 2)


def warm_model(rows: Sequence[tuple[float, float | None, bool]], out: Sequence[tuple[float, float]] = ()) -> WarmModel:
    """Warm-up speed learned from heating periods: a 15-45 minute step inside one heating run.

    Needs 5 steps for a median; with 12 steps over at least 5 K outside range a line over the outside temperature.
    """
    outside_at = _OutsideAt(out)
    rates: list[float] = []
    pairs: list[tuple[float, float]] = []
    for i, (at_i, t_i, h_i) in enumerate(rows):
        if not h_i or t_i is None:
            continue
        for j in range(i + 1, len(rows)):
            at_j, t_j, h_j = rows[j]
            dt = (at_j - at_i) / 3600
            if dt > 0.75 or not h_j:
                break
            if dt >= 0.25 and t_j is not None:
                r = (t_j - t_i) / dt
                if 0.1 < r < 8:
                    rates.append(r)
                    o = outside_at(at_i)
                    if o is not None:
                        pairs.append((o, r))
                break
    if len(rates) < 5:
        return WarmModel(DEFAULT_RATE)
    med = round(_median(rates), 2)
    model = WarmModel(med)
    if len(pairs) >= 12:
        xs = [p[0] for p in pairs]
        n = len(pairs)
        mx = sum(xs) / n
        my = sum(p[1] for p in pairs) / n
        sxx = sum((x - mx) ** 2 for x in xs)
        sxy = sum((p[0] - mx) * (p[1] - my) for p in pairs)
        if max(xs) - min(xs) >= 5 and sxx > 0:
            b = sxy / sxx
            if b > 0:  # colder outside -> slower warm-up
                model.a, model.b = my - b * mx, b
    return model


def loss_k(rows: Sequence[tuple[float, float | None, bool]], out: Sequence[tuple[float, float]]) -> float | None:
    """Cooling constant per hour and degree of inside-outside difference, from about one hour without heating.

    Above 0.4/h is an open window, not the walls. Needs 6 measurements.
    """
    if not out:
        return None
    outside_at = _OutsideAt(out)
    ks: list[float] = []
    for i, (at_a, t_a, h_a) in enumerate(rows):
        if h_a or t_a is None:
            continue
        for n in range(i + 1, len(rows)):
            at_b, t_b, h_b = rows[n]
            dt = (at_b - at_a) / 3600
            if h_b or dt > 1.6:
                break
            if dt >= 0.9:
                o = outside_at(at_a)
                if o is None or t_a - o < 4 or t_b is None:
                    break
                k = (t_a - t_b) / dt / (t_a - o)
                if 0.002 < k < 0.4:
                    ks.append(k)
                break
    return round(_median(ks) * 1000) / 1000 if len(ks) >= 6 else None


def insulation(k: float | None) -> str | None:
    if k is None:
        return None
    return "good" if k < 0.035 else "mid" if k < 0.07 else "poor"


def preheat_minutes(target: float, current: float, rate: float, slow_system: bool = False) -> float:
    """Minutes the room needs from current to target (at most 150, heat pump / floor heating 300)."""
    return min(300 if slow_system else 150, max(0.0, (target - current) / max(rate, 0.05) * 60))


def coast_minutes(k: float | None, current: float, outside: float | None, dip: float = 0.5) -> float:
    """Minutes the heat may go off early while the room loses at most `dip` degrees (at most 60)."""
    if not k or outside is None or current - outside <= 3:
        return 0.0
    return min(60.0, dip / (k * (current - outside)) * 60)


@dataclass
class Plan:
    """One comfort period per day: comfort from `start` to `end` (minutes after midnight), eco outside it."""

    start: int
    end: int
    comfort: float
    eco: float

    def temp_at(self, minute: int) -> float:
        return self.comfort if self.start <= minute < self.end else self.eco


def wanted(plan: Plan, minute: int, current: float | None, outside: float | None, model: WarmModel,
           k: float | None, early_start: bool = True, early_off: bool = False, dip: float = 0.5,
           slow_system: bool = False) -> tuple[float, str]:
    """The temperature to set now and why: 'plan', 'early' (preheating) or 'coast' (lowered early)."""
    temp = plan.temp_at(minute)
    cur = current if current is not None else temp
    if early_start and temp < plan.comfort and minute < plan.start:
        lead = preheat_minutes(plan.comfort, cur, model.rate(outside), slow_system)
        if plan.start - minute <= lead:
            return plan.comfort, "early"
    if early_off and temp == plan.comfort and plan.eco < plan.comfort and minute < plan.end:
        lead = coast_minutes(k, cur, outside, dip)
        if lead and plan.end - minute <= lead:
            return plan.eco, "coast"
    return temp, "plan"


def samples_from(history: Iterable[dict]) -> list[tuple[float, float | None, bool]]:
    """Rows from stored dicts {at, t, h}."""
    return [(float(x["at"]), x.get("t"), bool(x.get("h"))) for x in history]
