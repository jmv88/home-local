'use strict';
// Electricity rules (owner 2026-12-11 "fa tot ce au altii"): what Home Assistant, evcc and Homey do with solar and
// cheap hours, as plain settings. Rule based, local, no cloud.
//  - surplus: a plug/relay goes on while the house feeds solar power into the grid (meter at the house connection:
//    Shelly 3EM/EM, Tasmota reading head, or evcc), off again when the house draws from the grid
//  - cheap: on in the cheap hours (exchange price from the dynamic tariff, or the low tier of § 14a EnWG module 3)
//  - SG-Ready heat pump: two relays give the heat pump "run more" (surplus / cheap) or, if allowed, "pause" (dear hours)
//  - § 14a module 3: the grid operator's time windows (low / standard / high tier), the current tier everywhere
// Home only switches back what it switched on itself; a hand change wins until the rule's next cycle.

const MIN = 60000;
const hm = s => { const m = /^([01]\d|2[0-3]):([0-5]\d)$|^24:00$/.exec(String(s)); return m ? (m[1] ? Number(m[1]) * 60 + Number(m[2]) : 1440) : null; };
const inWin = (wins, min) => (wins || []).some(([a, b]) => { const x = hm(a), y = hm(b); return x != null && y != null && (x <= y ? min >= x && min < y : min >= x || min < y); });

function create(ctx) {
  const { getS, setS, note, TK, deviceItems, thingAct, dynNow, fetchJson } = ctx;
  const cfg = () => ({ meter: null, rules: [], sg: null, m14a: null, ...(getS('erules', {}) || {}) });
  const st = { at: 0, surplus: null, src: null, err: null, rules: {}, sg: null, hist: [] };

  // § 14a module 3: tier now (nt low, st standard, ht high); windows are the grid operator's, per quarter if wanted
  function tier(now = new Date()) {
    const m = cfg().m14a; if (!m || !m.on) return null;
    const q = Math.floor(now.getMonth() / 3) + 1; if (Array.isArray(m.quarters) && m.quarters.length && !m.quarters.includes(q)) return 'st';
    const min = now.getHours() * 60 + now.getMinutes();
    return inWin(m.nt, min) ? 'nt' : inWin(m.ht, min) ? 'ht' : 'st';
  }
  const cheapNow = now => { const t = tier(now); if (t === 'nt') return true; const d = dynNow(now.getTime()); return !!(d && d.level === 'cheap'); };
  const dearNow = now => { const t = tier(now); if (t === 'ht') return true; const d = dynNow(now.getTime()); return !!(d && d.level === 'dear'); };

  // watts fed into the grid right now (positive = surplus); null when the meter cannot be read
  async function readSurplus(items) {
    const m = cfg().meter; if (!m) return null;
    if (m.src === 'evcc') {
      const j = await fetchJson(String(m.url).replace(/\/+$/, '') + '/api/state'); const r = j && (j.result || j);
      const g = Number(r && (r.gridPower ?? (r.grid && r.grid.power))); if (!Number.isFinite(g)) throw new Error('evcc');
      return Math.round(-g);
    }
    const x = items.find(i => i.id === m.id); const p = x && x.values && Number(x.values.power);
    if (!x || !Number.isFinite(p)) throw new Error('meter');
    return Math.round(-p);
  }

  async function sw(id, on, why, name) {
    await thingAct(id, 'on', on); note(null, TK(on ? 'erOn' : 'erOff', { n: name || id, w: TK('erWhy_' + why) }));
  }

  async function tick(now = new Date()) {
    const c = cfg(); if (!c.rules.length && !(c.sg && c.sg.on)) { st.surplus = null; return; }
    const need = c.rules.some(r => r.on !== false && r.mode !== 'cheap') || (c.sg && c.sg.on && c.sg.minW);
    let items = []; try { items = await deviceItems(); } catch {}
    if (need) { try { st.surplus = await readSurplus(items); st.src = c.meter && c.meter.src; st.err = null; } catch (e) { st.surplus = null; st.err = String(e.message || e).slice(0, 80); } }
    st.at = now.getTime(); if (st.surplus != null) { st.hist.push(st.surplus); st.hist = st.hist.slice(-5); }
    const last3 = st.hist.slice(-3); const isOver = w => last3.length === 3 && last3.every(v => v >= w); const isUnder = () => last3.length === 3 && last3.every(v => v < -100);
    for (const r of c.rules) {
      if (r.on === false) continue;
      const S = st.rules[r.id] = st.rules[r.id] || { mine: false, since: 0, hold: null };
      const it = items.find(i => i.id === r.id); if (!it) continue; const isOn = !!(it.values && it.values.on);
      if (S.mine && !isOn && now - S.since >= 50000) { S.mine = false; S.hold = now.getTime() + 3 * 3600 * 1000; }   // switched off by hand: leave it 3 h
      if (S.hold && now < S.hold) continue; S.hold = null;
      const minOn = (Number(r.minOn) || 10) * MIN;
      const cheap = r.mode !== 'surplus' && cheapNow(now);
      const sun = r.mode !== 'cheap' && st.surplus != null && isOver(Number(r.minW) || 300);
      const stop = (r.mode === 'cheap' ? !cheapNow(now) : r.mode === 'surplus' ? isUnder() || st.surplus == null : isUnder() && !cheapNow(now));
      try {
        if (!isOn && (sun || cheap)) { await sw(r.id, true, sun ? 'sun' : 'cheap', it.name); S.mine = true; S.since = now.getTime(); }
        else if (isOn && S.mine && stop && now - S.since >= minOn) { await sw(r.id, false, r.mode === 'cheap' ? 'cheapEnd' : 'grid', it.name); S.mine = false; S.since = now.getTime(); }
      } catch (e) { S.err = String(e.message || e).slice(0, 80); }
    }
    // SG-Ready: relay 1 on = "run more" (SG state 3), relay 2 on = pause (state 1, at most 2 h, 3 times a day)
    if (c.sg && c.sg.on && c.sg.r1) {
      const G = st.sg = st.sg || { state: 'normal', since: 0, blocks: [] };
      G.blocks = G.blocks.filter(t => now - t < 86400000);
      const boost = (st.surplus != null && c.sg.minW && isOver(Number(c.sg.minW))) || (c.sg.cheap && cheapNow(now));
      const block = c.sg.block && c.sg.r2 && dearNow(now) && !boost;
      let want = boost ? 'boost' : block ? 'block' : 'normal';
      if (want === 'block' && G.state !== 'block' && G.blocks.length >= 3) want = 'normal';
      if (G.state === 'block' && now - G.since >= 2 * 3600000) want = 'normal';
      if (G.state === 'boost' && want !== 'boost' && now - G.since < 30 * MIN) want = 'boost';   // the compressor runs at least 30 min
      if (want !== G.state) {
        try {
          await thingAct(c.sg.r1, 'on', want === 'boost'); if (c.sg.r2) await thingAct(c.sg.r2, 'on', want === 'block');
          note(null, TK('sg_' + want)); if (want === 'block') G.blocks.push(now.getTime()); G.state = want; G.since = now.getTime(); G.err = null;
        } catch (e) { G.err = String(e.message || e).slice(0, 80); }
      }
    }
  }

  function clean(b) {
    const c = cfg(); const id = x => (typeof x === 'string' && /^[dzmfh]:[\w:.-]{1,120}$/.test(x) ? x : null);
    if (b.meter !== undefined) {
      if (!b.meter) c.meter = null;
      else if (b.meter.src === 'evcc') { let u; try { u = new URL(String(b.meter.url)); } catch { throw Object.assign(new Error('url'), { code: 'url' }); } if (!/^https?:$/.test(u.protocol)) throw Object.assign(new Error('url'), { code: 'url' }); c.meter = { src: 'evcc', url: u.origin }; }
      else { if (!id(b.meter.id)) throw Object.assign(new Error('meter'), { code: 'meter' }); c.meter = { src: 'thing', id: b.meter.id }; }
    }
    if (Array.isArray(b.rules)) c.rules = b.rules.filter(r => r && id(r.id)).slice(0, 20).map(r => ({ id: r.id, on: r.on !== false, mode: ['surplus', 'cheap', 'both'].includes(r.mode) ? r.mode : 'surplus', minW: Math.max(50, Math.min(20000, Math.round(Number(r.minW) || 300))), minOn: Math.max(1, Math.min(240, Math.round(Number(r.minOn) || 10))) }));
    if (b.sg !== undefined) c.sg = b.sg && id(b.sg.r1) ? { on: b.sg.on !== false, r1: b.sg.r1, r2: id(b.sg.r2), minW: b.sg.minW ? Math.max(200, Math.min(20000, Math.round(Number(b.sg.minW)))) : null, cheap: !!b.sg.cheap, block: !!b.sg.block } : null;
    if (b.m14a !== undefined) {
      const wins = l => (Array.isArray(l) ? l : []).filter(w => Array.isArray(w) && hm(w[0]) != null && hm(w[1]) != null).slice(0, 6).map(w => [String(w[0]), String(w[1])]);
      const ct = x => { const v = Number(x); return Number.isFinite(v) && v >= 0 && v < 100 ? Math.round(v * 100) / 100 : null; };
      c.m14a = b.m14a ? { on: b.m14a.on !== false, nt: wins(b.m14a.nt), ht: wins(b.m14a.ht), quarters: Array.isArray(b.m14a.quarters) ? b.m14a.quarters.map(Number).filter(q => q >= 1 && q <= 4) : [], ct: { nt: ct(b.m14a.ct && b.m14a.ct.nt), st: ct(b.m14a.ct && b.m14a.ct.st), ht: ct(b.m14a.ct && b.m14a.ct.ht) } } : null;
    }
    if (b.hpKwh !== undefined) { const v = Number(b.hpKwh); c.hpKwh = Number.isFinite(v) && v > 0 && v < 100000 ? Math.round(v) : null; }
    setS('erules', c); st.hist = []; return c;
  }
  // § 14a module 3: what the windows are worth for a device that can wait (heat pump, wallbox), per year
  function m14aGain(kwhYear) {
    const m = cfg().m14a; if (!m || !m.ct || m.ct.nt == null || m.ct.st == null || !(kwhYear > 0)) return null;
    // a heat pump draws about a third of its power in the low hours anyway; with the rules it can shift about half of it
    const shift = 0.5 - 1 / 3; return Math.round(kwhYear * shift * (m.ct.st - m.ct.nt) / 100);
  }
  const view = () => ({ cfg: cfg(), live: { at: st.at, surplus: st.surplus, err: st.err, tier: tier(), cheap: cheapNow(new Date()), dear: dearNow(new Date()), sg: st.sg && { state: st.sg.state, since: st.sg.since, err: st.sg.err }, rules: st.rules } });
  return { tick, clean, view, tier, cheapNow, dearNow, m14aGain, _st: st };
}

const MSG = {
  de: { erOn: '{n} eingeschaltet: {w}', erOff: '{n} ausgeschaltet: {w}', erWhy_sun: 'Solarstrom-Überschuss', erWhy_cheap: 'günstige Stunde', erWhy_cheapEnd: 'günstige Stunden vorbei', erWhy_grid: 'kein Überschuss mehr', sg_boost: 'Wärmepumpe: SG-Ready "mehr laufen" (Überschuss oder günstiger Strom)', sg_block: 'Wärmepumpe: SG-Ready Pause (teure Stunde)', sg_normal: 'Wärmepumpe: SG-Ready normal' },
  en: { erOn: '{n} switched on: {w}', erOff: '{n} switched off: {w}', erWhy_sun: 'solar surplus', erWhy_cheap: 'cheap hour', erWhy_cheapEnd: 'cheap hours over', erWhy_grid: 'no surplus any more', sg_boost: 'Heat pump: SG-Ready "run more" (surplus or cheap power)', sg_block: 'Heat pump: SG-Ready pause (dear hour)', sg_normal: 'Heat pump: SG-Ready normal' },
  ro: { erOn: '{n} pornit: {w}', erOff: '{n} oprit: {w}', erWhy_sun: 'surplus solar', erWhy_cheap: 'ora ieftina', erWhy_cheapEnd: 'orele ieftine s-au terminat', erWhy_grid: 'nu mai e surplus', sg_boost: 'Pompa de caldura: SG-Ready "merge mai mult" (surplus sau curent ieftin)', sg_block: 'Pompa de caldura: SG-Ready pauza (ora scumpa)', sg_normal: 'Pompa de caldura: SG-Ready normal' },
};

module.exports = { create, MSG, inWin, hm };
