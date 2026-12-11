"""Samples the chosen thermostats, learns each room and (where switched on) sets the temperature.

Every 5 minutes: current temperature, heating yes/no and the outside temperature are stored (30 days, HA storage).
Every minute: rooms with control on get the temperature their comfort period wants, preheating and lowering early
like the Home app. A temperature changed by hand is left alone until the next start or end of the comfort period.
"""
from __future__ import annotations

from datetime import datetime, timedelta
import logging
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.const import ATTR_TEMPERATURE, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.helpers.update_coordinator import DataUpdateCoordinator
from homeassistant.util import dt as dt_util

from . import model as M
from .const import CONF_CLIMATES, CONF_OUTSIDE, CONF_ROOMS, DOMAIN, KEEP_DAYS, SAMPLE_MINUTES, STORE_VERSION

_LOGGER = logging.getLogger(__name__)

ROOM_DEFAULTS: dict[str, Any] = {
    "control": False, "start": "06:30", "end": "22:00", "comfort": 21.0, "eco": 18.0,
    "days": ["0", "1", "2", "3", "4", "5", "6"], "early_start": True, "early_off": False, "dip": 0.5, "slow": False,
    "schedule": None, "windows": [], "window_temp": 7.0,
}
HOME_STATES = ("home", "on")


def hm_to_min(v: str) -> int:
    h, m = str(v).split(":")[:2]
    return int(h) * 60 + int(m)


def room_cfg(entry: ConfigEntry, entity_id: str) -> dict[str, Any]:
    return {**ROOM_DEFAULTS, **(entry.options.get(CONF_ROOMS, {}).get(entity_id) or {})}


class HeizungCoordinator(DataUpdateCoordinator[dict[str, Any]]):
    """data = {entity_id: {rate, rate_median, k, insulation, preheat, wanted, why, samples}}"""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        super().__init__(hass, _LOGGER, name=DOMAIN, update_interval=timedelta(minutes=SAMPLE_MINUTES))
        self.entry = entry
        self.store: Store = Store(hass, STORE_VERSION, f"{DOMAIN}.{entry.entry_id}")
        self.hist: dict[str, Any] = {"rooms": {}, "out": [], "sent": {}, "hand": {}}
        self._models: dict[str, tuple[float, M.WarmModel, float | None]] = {}
        self._unsub = None

    @property
    def climates(self) -> list[str]:
        return list(self.entry.data.get(CONF_CLIMATES, []))

    async def async_load(self) -> None:
        stored = await self.store.async_load()
        if isinstance(stored, dict):
            self.hist.update(stored)
        self._unsub = async_track_time_interval(self.hass, self._control_tick, timedelta(minutes=1))

    async def async_unload(self) -> None:
        if self._unsub:
            self._unsub()
        await self.store.async_save(self.hist)

    # ── reading Home Assistant ──
    def outside(self) -> float | None:
        eid = self.entry.data.get(CONF_OUTSIDE)
        st = self.hass.states.get(eid) if eid else None
        if st is None or st.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return None
        try:
            return float(st.attributes.get(ATTR_TEMPERATURE) if eid.startswith("weather.") else st.state)
        except (TypeError, ValueError):
            return None

    def read_room(self, entity_id: str) -> tuple[float | None, bool, float | None, str | None]:
        """current temperature, heating now, target, hvac mode"""
        st = self.hass.states.get(entity_id)
        if st is None or st.state in (STATE_UNAVAILABLE, STATE_UNKNOWN):
            return None, False, None, None
        cur, target = st.attributes.get("current_temperature"), st.attributes.get(ATTR_TEMPERATURE)
        action = st.attributes.get("hvac_action")
        heating = action == "heating" if action is not None else (
            st.state in ("heat", "auto", "heat_cool") and cur is not None and target is not None and target > cur + 0.3)
        return cur, heating, target, st.state

    # ── learning ──
    def model_of(self, entity_id: str) -> tuple[M.WarmModel, float | None]:
        now = dt_util.utcnow().timestamp()
        cached = self._models.get(entity_id)
        if cached and now - cached[0] < 3600:
            return cached[1], cached[2]
        rows = M.samples_from(self.hist["rooms"].get(entity_id, []))
        out = [(float(x["at"]), float(x["t"])) for x in self.hist["out"]]
        res = (now, M.warm_model(rows, out), M.loss_k(rows, out))
        self._models[entity_id] = res
        return res[1], res[2]

    async def _async_update_data(self) -> dict[str, Any]:
        now = dt_util.utcnow().timestamp()
        keep = now - KEEP_DAYS * 86400
        o = self.outside()
        if o is not None:
            self.hist["out"] = [x for x in self.hist["out"] if x["at"] > keep - 86400] + [{"at": now, "t": o}]
        for eid in self.climates:
            cur, heating, _, _ = self.read_room(eid)
            rows = [x for x in self.hist["rooms"].get(eid, []) if x["at"] > keep]
            if cur is not None:
                rows.append({"at": now, "t": cur, "h": 1 if heating else 0})
            self.hist["rooms"][eid] = rows
        self.store.async_delay_save(lambda: self.hist, 60)
        return self.compute()

    def compute(self) -> dict[str, Any]:
        o = self.outside()
        data: dict[str, Any] = {}
        for eid in self.climates:
            cfg = room_cfg(self.entry, eid)
            model, k = self.model_of(eid)
            cur, heating, target, mode = self.read_room(eid)
            d = self.decide(eid, cfg, o, cur)
            want, why = (d[0], d[1]) if d else (None, None)
            data[eid] = {
                "rate": model.rate(o), "rate_median": model.median, "learned_outside": model.b is not None,
                "k": k, "insulation": M.insulation(k),
                "preheat": round(M.preheat_minutes(float(cfg["comfort"]), cur, model.rate(o), cfg["slow"])) if cur is not None else None,
                "wanted": want, "why": "manual" if eid in self.hist["hand"] else why,
                "samples": len(self.hist["rooms"].get(eid, [])), "control": bool(cfg["control"]),
            }
        return data

    # ── control ──
    @staticmethod
    def _minute() -> int:
        n = dt_util.now()
        return n.hour * 60 + n.minute

    def plan_now(self, cfg: dict[str, Any]) -> tuple[M.Plan, int] | None:
        """The plan and the minute to look at it: a Home Assistant schedule helper (relative to now) or the fixed period."""
        sch = cfg.get("schedule")
        if sch:
            st = self.hass.states.get(sch)
            if st is None or st.state not in ("on", "off"):
                return None
            nxt = st.attributes.get("next_event")
            if isinstance(nxt, str):
                nxt = dt_util.parse_datetime(nxt)
            delta = int((nxt - dt_util.now()).total_seconds() // 60) if nxt else 100000
            delta = max(1, delta)
            comfort, eco = float(cfg["comfort"]), float(cfg["eco"])
            if st.state == "on":
                return M.Plan(start=-1, end=delta, comfort=comfort, eco=eco), 0
            return M.Plan(start=delta, end=delta + 100000, comfort=comfort, eco=eco), 0
        plan = self.plan_of(cfg)
        return (plan, self._minute()) if plan else None

    def nobody_home(self) -> bool:
        ents = self.entry.options.get("presence") or []
        if not ents:
            return False
        states = [self.hass.states.get(e) for e in ents]
        known = [s for s in states if s is not None and s.state not in (STATE_UNAVAILABLE, STATE_UNKNOWN)]
        return bool(known) and not any(s.state in HOME_STATES for s in known)

    def window_open(self, cfg: dict[str, Any]) -> bool:
        return any((st := self.hass.states.get(w)) is not None and st.state == "on" for w in cfg.get("windows") or [])

    def decide(self, eid: str, cfg: dict[str, Any], o: float | None, cur: float | None) -> tuple[float, str, str] | None:
        """(temperature, reason, phase); phase changes when the plan, a window or presence changes (ends a hand change)."""
        pm = self.plan_now(cfg)
        if not pm:
            return None
        plan, minute = pm
        model, k = self.model_of(eid)
        want, why = M.wanted(plan, minute, cur, o, model, k, cfg["early_start"], cfg["early_off"], float(cfg["dip"]), cfg["slow"])
        phase = f"{plan.temp_at(minute)}"
        if self.window_open(cfg):
            return float(cfg.get("window_temp") or 7), "window", "window"
        if self.nobody_home():
            if want > plan.eco or why == "early":
                want, why = plan.eco, "away"
            phase += "|away"
        return want, why, phase

    def plan_of(self, cfg: dict[str, Any]) -> M.Plan | None:
        start, end = hm_to_min(cfg["start"]), hm_to_min(cfg["end"])
        if end <= start:
            return None
        today = str(dt_util.now().weekday())
        if today not in [str(d) for d in cfg["days"]]:
            return M.Plan(start=0, end=0, comfort=float(cfg["comfort"]), eco=float(cfg["eco"]))  # eco all day
        return M.Plan(start=start, end=end, comfort=float(cfg["comfort"]), eco=float(cfg["eco"]))

    @callback
    def _control_tick(self, _now: datetime | None = None) -> None:
        self.hass.async_create_task(self.async_control())

    async def async_control(self) -> None:
        o = self.outside()
        for eid in self.climates:
            cfg = room_cfg(self.entry, eid)
            cur, _, target, mode = self.read_room(eid)
            d = self.decide(eid, cfg, o, cur) if cfg["control"] else None
            if not d:
                self.hist["hand"].pop(eid, None)
                continue
            if mode in (None, "off") or target is None:
                continue  # switched off in Home Assistant: leave it
            want, why, phase = d
            sent = self.hist["sent"].get(eid)
            hand = self.hist["hand"].get(eid)
            if hand is not None:
                if hand == phase:
                    continue  # changed by hand: kept until the plan itself changes
                self.hist["hand"].pop(eid, None)
                sent = None  # the plan moved on: ours again
            now = dt_util.utcnow().timestamp()
            if sent is not None and abs(float(target) - float(sent["temp"])) >= 0.25:
                lagging = sent.get("prev") is not None and abs(float(target) - float(sent["prev"])) < 0.25 and now - sent["at"] < 120
                if lagging:
                    continue  # the thermostat has not reported our value yet
                self.hist["hand"][eid] = phase
                _LOGGER.info("%s changed by hand to %s, kept until the next plan change", eid, target)
                continue
            if abs(float(target) - want) >= 0.25:
                await self.hass.services.async_call("climate", "set_temperature", {"entity_id": eid, ATTR_TEMPERATURE: want}, blocking=True)
                _LOGGER.debug("%s -> %s (%s)", eid, want, why)
                self.hist["sent"][eid] = {"temp": want, "prev": target, "at": now}
            elif sent is None or abs(float(sent["temp"]) - want) >= 0.25:
                self.hist["sent"][eid] = {"temp": want, "prev": target, "at": now}
        self.store.async_delay_save(lambda: self.hist, 60)
        self.async_set_updated_data(self.compute())
