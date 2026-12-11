'use strict';
// Features from the comparison with other apps (owner 2026-12-11 "fa tot ce au altii"). Rule based, no AI, local.
//  - heating check (GModG): when the boiler/heat pump has to be checked and optimised, reminder, data for the installer
//  - tenant mode (HeizkostenV): monthly consumption info from the landlord, compared with the weather and Home's data
//  - heating oil orders: what was paid, price per 100 l, when to order (from the tank forecast)
//  - year on year: heating hours per degree day, this month against the same month last year
//  - mould risk in three levels (DIN 4108-2 surface humidity at the cold wall)
//  - bedtime (Shortcut "I go to bed"): the night temperature now, until the morning block
//  - two controllers fighting: the thermostat is changed back right after Home set it (Apple Home, tado app, another hub)
// Every function is a setting with its own guide text in the app (public/plus.js).

const DAY = 86400000;
const ymd = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const ym = d => ymd(d).slice(0, 7);
const kdOf = m => (m < 15 ? 20 - m : 0);   // degree days as in Germany (VDI 4710: 20/15)
const num = (x, lo, hi) => { const v = Number(x); return x !== '' && x != null && Number.isFinite(v) && v >= lo && v <= hi ? v : null; };

function create(ctx) {
  const { db, getS, setS, notify, note, TK, roomName, live, planFor, dayType, tankForecast, meterNow, esat, onceEvery } = ctx;

  // ── heating check ──
  // GModG (in force since 29.7.2026): water-based heating systems are checked and optimised by an expert; systems from
  // before October 2009 by 30.9.2027, later ones within the year after their 15th year. Not legal advice.
  const heaterCfg = () => ({ year: null, month: null, kind: null, checked: null, remind: true, ...(getS('heater', {}) || {}) });
  function heaterDue(h = heaterCfg()) {
    if (!h.year || h.kind === 'district') return null;
    const start = new Date(h.year, (h.month || 1) - 1, 1);
    const due = start < new Date(2009, 9, 1) ? new Date(2027, 8, 30) : new Date(h.year + 16, (h.month || 1) - 1, 1);
    const days = Math.ceil((due - Date.now()) / DAY);
    return { due: ymd(due), days, done: !!h.checked, checked: h.checked || null, old: start < new Date(2009, 9, 1) };
  }
  function heaterTick() {
    const h = heaterCfg(), d = heaterDue(h); if (!d || d.done || !h.remind) return;
    for (const lim of [180, 60, 14]) if (d.days <= lim && d.days > lim - 30 && onceEvery('heaterDue' + lim + d.due, 200 * DAY)) {
      note(null, TK('heaterDue', { d: d.days, x: d.due })); notify('report', TK('heaterT'), TK('heaterDue', { d: d.days, x: d.due }), 'heater'); break;
    }
  }

  // ── heating hours and degree days per month (shared by year on year and the tenant view) ──
  let monthCache = { at: 0, v: null };
  function months(now = Date.now()) {
    if (monthCache.v && now - monthCache.at < 6 * 3600000) return monthCache.v;
    const from = new Date(new Date(now).getFullYear() - 1, new Date(now).getMonth() - 1, 1).getTime();
    const rows = db.prepare("SELECT aid, at, heating, LEAD(at) OVER (PARTITION BY aid ORDER BY at) nx FROM samples WHERE at >= ? AND aid NOT IN ('out', 'sun') AND aid NOT LIKE 'th:%'").all(from);
    const ms = {};   // month -> room -> [ms per radiator]
    const per = {}; for (const r of rows) { if (r.heating !== 1) continue; const k = ym(r.at) + '|' + r.aid; per[k] = (per[k] || 0) + Math.min((r.nx || r.at + 300000) - r.at, 1800000); }
    for (const [k, v] of Object.entries(per)) { const [m, aid] = k.split('|'); const room = roomName(aid) || aid; ((ms[m] = ms[m] || {})[room] = ms[m][room] || []).push(v); }
    const days = {}; for (const o of db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at >= ? AND temp IS NOT NULL").all(from)) (days[ymd(o.at)] = days[ymd(o.at)] || []).push(o.temp);
    const dm = { ...((getS('dayMeans', null) || {}).days || {}) };
    for (const [d, l] of Object.entries(days)) if (l.length >= 6) dm[d] = l.reduce((a, b) => a + b, 0) / l.length;
    const kd = {}, kdn = {}; for (const [d, t] of Object.entries(dm)) if (d >= ymd(from)) { kd[d.slice(0, 7)] = (kd[d.slice(0, 7)] || 0) + kdOf(t); kdn[d.slice(0, 7)] = (kdn[d.slice(0, 7)] || 0) + 1; }
    const out = {};
    for (const m of new Set([...Object.keys(ms), ...Object.keys(kd)])) {
      const rooms = ms[m] || {}; const hours = Object.values(rooms).reduce((a, l) => a + l.reduce((x, y) => x + y, 0) / l.length, 0) / 3600000;
      out[m] = { m, hours: Math.round(hours * 10) / 10, kd: kd[m] != null ? Math.round(kd[m]) : null, kdDays: kdn[m] || 0 };
    }
    monthCache = { at: now, v: out }; return out;
  }
  // year on year: heating hours per degree day against the same month a year before (only months with enough weather)
  function yoy(now = Date.now()) {
    const M = months(now), list = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(new Date(now).getFullYear(), new Date(now).getMonth() - i, 1), k = ym(d), p = ym(new Date(d.getFullYear() - 1, d.getMonth(), 1));
      const c = M[k]; if (!c || !c.hours) continue;
      const per = c.kd && c.kdDays >= 10 && c.kd >= 30 ? c.hours / c.kd : null;
      const q = M[p], pper = q && q.kd && q.kdDays >= 10 && q.kd >= 30 && q.hours ? q.hours / q.kd : null;
      list.push({ m: k, hours: c.hours, kd: c.kd, perKd: per != null ? Math.round(per * 100) / 100 : null, prev: q ? { hours: q.hours, kd: q.kd, perKd: pper != null ? Math.round(pper * 100) / 100 : null } : null, pct: per != null && pper ? Math.round((per / pper - 1) * 100) : null });
    }
    return { months: list, since: Object.keys(M).sort()[0] || null };
  }

  // ── tenant mode (HeizkostenV) ──
  // remote-readable meters: monthly consumption info from the landlord / metering company (ista, Techem, Brunata,
  // Minol, ...). The tenant types the monthly figure; Home puts it next to the weather and its own heating hours.
  const hkvCfg = () => ({ on: false, unit: 'units', info: null, reads: [], ...(getS('hkv', {}) || {}) });
  function hkvView(now = Date.now()) {
    const c = hkvCfg(), M = months(now);
    const rows = [...c.reads].sort((a, b) => (a.m < b.m ? -1 : 1)).map(r => { const x = M[r.m] || {}; const per = x.kd && x.kdDays >= 10 && x.kd >= 30 ? r.v / x.kd : null; return { ...r, kd: x.kd ?? null, hours: x.hours ?? null, perKd: per != null ? Math.round(per * 1000) / 1000 : null }; });
    for (let i = 0; i < rows.length; i++) { const p = rows.find(q => q.m === ym(new Date(Number(rows[i].m.slice(0, 4)) - 1, Number(rows[i].m.slice(5)) - 1, 1))); rows[i].pct = p && p.perKd && rows[i].perKd ? Math.round((rows[i].perKd / p.perKd - 1) * 100) : null; }
    // missing months: the last 3 full months without a figure (the info is due every month)
    const missing = []; for (let i = 1; i <= 3; i++) { const k = ym(new Date(new Date(now).getFullYear(), new Date(now).getMonth() - i, 1)); if (!c.reads.some(r => r.m === k)) missing.push(k); }
    return { ...c, rows, missing };
  }

  // ── heating oil orders ──
  const oilCfg = () => ({ orders: [], lead: 21, ...(getS('oil', {}) || {}) });
  function oilView() {
    const c = oilCfg(), o = [...c.orders].sort((a, b) => (a.d < b.d ? -1 : 1));
    const per100 = x => (x.l > 0 && x.eur > 0 ? Math.round(x.eur / x.l * 10000) / 100 : null);
    const rows = o.map(x => ({ ...x, per100: per100(x) }));
    const last = rows.length ? rows[rows.length - 1] : null;
    const L = rows.reduce((a, x) => a + (x.l || 0), 0), E = rows.reduce((a, x) => a + (x.eur || 0), 0);
    const f = tankForecast ? tankForecast() : null; const mt = meterNow ? meterNow() : null;
    const perYear = mt && mt.tank && mt.use && mt.use.year ? Math.round(mt.use.year / (ctx.KWH_PER_L || 10)) : null;   // litres per normal year from the readings (kWh / 10)
    const orderBy = f && f.on ? ymd(Date.parse(f.on) - c.lead * DAY) : null;
    return { rows, lead: c.lead, avg100: L > 0 && E > 0 ? Math.round(E / L * 10000) / 100 : null, last100: last && last.per100, perYear, costYear: perYear && last && last.per100 ? Math.round(perYear * last.per100 / 100) : null, orderBy, tank: f };
  }

  // ── mould risk in three levels ──
  // DIN 4108-2: the inner wall surface is at least outside + 0.7 x (inside - outside) (fRsi 0.7); mould can grow at
  // 80 % relative humidity on that surface, 70 % is the warning step. Without a cold outside: the room humidity itself.
  function mouldLevel(z, w = getS('weather', null)) {
    if (!z || z.humidity == null || z.temp == null) return null;
    const cold = w && w.temp != null && Date.now() - (w.at || 0) < 3 * 3600000 && w.temp < 12;
    if (cold) {
      const wall = w.temp + 0.7 * (z.temp - w.temp), rh = Math.min(100, esat(z.temp) * z.humidity / 100 / esat(wall) * 100);
      return { level: rh >= 80 ? 'high' : rh >= 70 ? 'mid' : 'low', wall: Math.round(wall * 10) / 10, rh: Math.round(rh), model: 'wall' };
    }
    return { level: z.humidity >= 70 ? 'high' : z.humidity >= 60 ? 'mid' : 'low', rh: Math.round(z.humidity), model: 'room' };
  }

  // ── bedtime ──
  // geo hook s=sleep: every room to its night temperature (the plan's value at 03:00) until the morning block of the plan
  // (first rise after 04:00), at most 14 h; s=wake ends it. Early start for the morning still works.
  const sleepOn = (now = Date.now()) => { const s = getS('sleep', null); return s && s.at && now - s.at < 14 * 3600000 ? s : null; };
  function sleepTemp(aid, now = new Date()) {
    const s = sleepOn(now.getTime()); if (!s) return null;
    const base = new Date(s.at); const morning = new Date(base); if (base.getHours() >= 12) morning.setDate(morning.getDate() + 1); morning.setHours(0, 0, 0, 0);
    const plan = planFor(aid, dayType(morning)); if (!plan.length) return null;
    const at = m => { let t = plan[0].temp; for (const b of plan) if (b.min <= m) t = b.temp; return t; };
    const night = at(180); const rise = plan.find(b => b.min >= 240 && b.temp > night);
    const until = morning.getTime() + (rise ? rise.min : 420) * 60000;
    return now.getTime() < until ? { temp: night, until } : null;
  }
  function sleepSet(state, who) {
    if (state === 'sleep') { setS('sleep', { at: Date.now(), by: who || null }); note(null, TK('sleepOn', { n: who ? ', ' + who : '' })); }
    else if (sleepOn()) { setS('sleep', null); note(null, TK('sleepOff', { n: who ? ', ' + who : '' })); }
  }

  // ── controllers fighting ──
  // the thermostat changed within 10 min after Home set it, 3 times in 24 h in one room: something else controls it
  function fightLog(aid, temp, sentTemp) {
    const L = (getS('fights', []) || []).filter(x => Date.now() - x.at < DAY); L.push({ at: Date.now(), aid, temp, sent: sentTemp }); setS('fights', L.slice(-100));
  }
  function fights(now = Date.now()) {
    const L = (getS('fights', []) || []).filter(x => now - x.at < DAY), by = {};
    for (const x of L) (by[x.aid] = by[x.aid] || []).push(x);
    return Object.entries(by).filter(([, l]) => l.length >= 3).map(([aid, l]) => ({ aid, kind: 'fight', n: l.length, t: l[l.length - 1].temp, s: l[l.length - 1].sent }));
  }

  // ── heat pump readiness ──
  // heat load from the yearly heat use (meter readings, normal year) / 2000 full-load hours (VDI 4650 style rule of
  // thumb for Germany; 1800..2400 as the range), and the flow temperature test: turn the boiler down to 55 °C on cold
  // days (curve or max flow) and let Home record which rooms still reach their temperature.
  const hpCfg = () => ({ from: null, to: null, flow: 55, ...(getS('hpTest', {}) || {}) });
  function hpTest(now = Date.now()) {
    const c = hpCfg(); if (!c.from) return { ...c, rooms: [] };
    const to = c.to || now; const rooms = [];
    for (const z of db.prepare("SELECT DISTINCT aid FROM samples WHERE at BETWEEN ? AND ? AND aid NOT IN ('out', 'sun') AND aid NOT LIKE 'th:%'").all(c.from, to)) {
      const S = db.prepare('SELECT at, temp, target FROM samples WHERE aid=? AND at BETWEEN ? AND ? ORDER BY at').all(z.aid, c.from, to);
      let rose = 0, prev = null, n = 0, cold = 0, gap = 0;
      for (const x of S) { if (prev != null && x.target != null && x.target > prev + 0.4) rose = x.at; prev = x.target; if (x.target == null || x.temp == null || x.target < 18 || x.at - rose < 2 * 3600000) continue; n++; const d = x.target - x.temp; if (d > 0.7) { cold++; gap += d; } }
      if (n >= 12) rooms.push({ aid: z.aid, name: roomName(z.aid) || z.aid, share: Math.round(cold / n * 100), gap: cold ? Math.round(gap / cold * 10) / 10 : 0, ok: cold / n < 0.1 });
    }
    return { ...c, rooms, cold: (() => { const o = db.prepare("SELECT MIN(temp) t FROM samples WHERE aid='out' AND at BETWEEN ? AND ?").get(c.from, to); return o && o.t != null ? Math.round(o.t * 10) / 10 : null; })() };
  }
  function hpView() {
    const mt = meterNow ? meterNow() : null, h = heaterCfg();
    const eff = { oil: 0.85, gas: 0.9, pellet: 0.85 }[h.kind] || 0.9;   // useful heat from the fuel
    const kwh = mt && mt.use && mt.use.year ? mt.use.year * eff : null;
    return { kwhHeat: kwh != null ? Math.round(kwh) : null, loadKw: kwh ? Math.round(kwh / 2000 * 10) / 10 : null, loadLo: kwh ? Math.round(kwh / 2400 * 10) / 10 : null, loadHi: kwh ? Math.round(kwh / 1800 * 10) / 10 : null, test: hpTest() };
  }

  // ── API ──
  async function api(req, res, p, m, user, readBody, send) {
    const admin = user.role === 'admin' || user.role == null || user.role === 'demo';
    if (p === '/api/plus' && m === 'GET') return send(res, 200, { fuel: (getS('tariff', null) || {}).fuel || null, hp: hpView(), heater: { ...heaterCfg(), due: heaterDue() }, hkv: hkvView(), oil: oilView(), yoy: yoy() });
    if (p === '/api/hpcheck') {
      if (m === 'GET') return send(res, 200, hpView());
      if (!admin) return send(res, 403, { error: 'family' }); const b = await readBody(req); const c = hpCfg();
      if (b.start) { c.from = Date.now(); c.to = null; c.flow = num(b.flow, 35, 75) || 55; } else if (b.stop) c.to = Date.now(); else if (b.clear) { c.from = null; c.to = null; }
      setS('hpTest', c); return send(res, 200, hpView());
    }
    if (p === '/api/heater' && m === 'POST') {
      if (!admin) return send(res, 403, { error: 'family' }); const b = await readBody(req);
      const kind = ['oil', 'gas', 'hp', 'district', 'pellet', 'other'].includes(b.kind) ? b.kind : null;
      const year = num(b.year, 1950, new Date().getFullYear()), month = num(b.month, 1, 12);
      const checked = typeof b.checked === 'string' && /^\d{4}-\d\d-\d\d$/.test(b.checked) ? b.checked : null;
      setS('heater', { year, month, kind, checked, remind: b.remind !== false }); return send(res, 200, { ...heaterCfg(), due: heaterDue() });
    }
    if (p === '/api/hkv' && m === 'POST') {
      if (!admin) return send(res, 403, { error: 'family' }); const b = await readBody(req); const c = hkvCfg();
      if (typeof b.on === 'boolean') c.on = b.on; if (['units', 'kWh'].includes(b.unit)) c.unit = b.unit; if (b.info === true || b.info === false || b.info === null) c.info = b.info;
      if (b.add) { const mm = String(b.add.m || ''), v = num(b.add.v, 0, 1e6); if (!/^\d{4}-\d\d$/.test(mm) || v == null) return send(res, 400, { error: 'read' }); c.reads = c.reads.filter(r => r.m !== mm).concat({ m: mm, v }).slice(-60); }
      if (b.del) c.reads = c.reads.filter(r => r.m !== String(b.del));
      setS('hkv', c); return send(res, 200, hkvView());
    }
    if (p === '/api/oil' && m === 'POST') {
      if (!admin) return send(res, 403, { error: 'family' }); const b = await readBody(req); const c = oilCfg();
      if (b.lead != null) { const l = num(b.lead, 3, 90); if (l == null) return send(res, 400, { error: 'lead' }); c.lead = Math.round(l); }
      if (b.add) { const d = String(b.add.d || ''), l = num(b.add.l, 1, 100000), eur = num(b.add.eur, 0, 1e6); if (!/^\d{4}-\d\d-\d\d$/.test(d) || l == null || eur == null) return send(res, 400, { error: 'order' }); c.orders = c.orders.concat({ d, l, eur }).slice(-50); }
      if (b.del) c.orders = c.orders.filter(o => o.d !== String(b.del));
      setS('oil', c); return send(res, 200, oilView());
    }
    return null;
  }

  // ── text for the installer report ──
  function reportHtml(X, e, b) {
    const h = heaterCfg(), d = heaterDue(h), y = yoy(); const parts = [];
    const hp = hpView(); const low = b && b.rooms ? b.rooms.filter(r => r.verdict === 'low') : [];
    if (hp.loadKw || hp.test.rooms.length || low.length) parts.push(`<h2>${e(X('rpHp'))}</h2>${hp.loadKw ? `<p>${e(X('rpHpLoad', { k: hp.kwhHeat, a: hp.loadLo, b: hp.loadHi }))}</p>` : ''}${hp.test.rooms.length ? `<p>${e(X('rpHpTest', { f: hp.test.flow, o: hp.test.cold ?? '--' }))}</p><div class="w"><table><tr><th>${e(X('rpRoom'))}</th><th>${e(X('rpCold'))}</th><th>K</th></tr>${hp.test.rooms.map(r => `<tr><td>${e(r.name)}</td><td>${r.share} %</td><td>${r.gap}</td></tr>`).join('')}</table></div>` : ''}${low.length ? `<p>${e(X('rpHpLow', { r: low.map(r => r.name).join(', ') }))}</p>` : ''}<p><small>${e(X('rpHpNote'))}</small></p>`);
    if (h.year) parts.push(`<h2>${e(X('rpHeater'))}</h2><p>${e(X('rpHeaterP', { y: h.year, k: X('kind_' + (h.kind || 'other')) }))}${d ? ' · ' + e(d.done ? X('rpChecked', { x: d.checked }) : X('rpDue', { x: d.due })) : ''}</p>`);
    const rows = y.months.filter(r => r.perKd != null).slice(0, 12);
    if (rows.length) parts.push(`<h2>${e(X('rpYoy'))}</h2><div class="w"><table><tr><th>${e(X('rpMonth'))}</th><th>h</th><th>Kd</th><th>h/Kd</th><th>${e(X('rpPrev'))}</th></tr>${rows.map(r => `<tr><td>${e(r.m)}</td><td>${r.hours}</td><td>${r.kd ?? '--'}</td><td>${r.perKd}</td><td>${r.pct != null ? (r.pct > 0 ? '+' : '') + r.pct + ' %' : '--'}</td></tr>`).join('')}</table></div><p><small>${e(X('rpYoyNote'))}</small></p>`);
    return parts.join('');
  }

  return { api, heaterTick, heaterDue, heaterCfg, yoy, months, hkvView, oilView, mouldLevel, sleepOn, sleepTemp, sleepSet, fightLog, fights, reportHtml, _reset: () => { monthCache = { at: 0, v: null }; } };
}

// texts the server writes (log, push, report); the app has its own in public/plus.js
const MSG = {
  de: { rpHp: 'Bereit für eine Wärmepumpe?', rpHpLoad: 'Heizwärme im Normaljahr etwa {k} kWh: Heizlast grob {a} bis {b} kW (2400 bis 1800 Volllaststunden).', rpHpTest: 'Vorlauftest mit {f}° (kälteste Stunde draußen {o}°): Anteil der Zeit, in der der Raum mehr als 0,7 K unter dem Soll blieb.', rpRoom: 'Raum', rpCold: 'zu kalt', rpHpLow: 'Diese Räume bekommen im Vergleich wenig Wärme (Heizkörper klein oder schlecht abgeglichen), zuerst prüfen: {r}', rpHpNote: 'Grobe Abschätzung aus Messwerten, ersetzt keine Heizlastberechnung nach DIN EN 12831. Bleiben alle Räume beim Vorlauftest warm, reichen die Heizkörper meist für eine Wärmepumpe.', heaterT: 'Heizungsprüfung', heaterDue: 'Die Heizungsprüfung und -optimierung (GModG) ist in {d} Tagen fällig (bis {x}). Jetzt einen Termin mit dem Installateur vereinbaren; den Bericht für den Installateur gibt es unter Sparen.', sleepOn: 'Gute Nacht{n}: alle Räume auf die Nachttemperatur bis zum Morgen', sleepOff: 'Guten Morgen{n}: wieder nach Zeitplan',
    rpHeater: 'Heizungsanlage', rpHeaterP: 'Baujahr {y}, {k}', rpDue: 'Heizungsprüfung (GModG) fällig bis {x}', rpChecked: 'Heizungsprüfung erledigt am {x}', rpYoy: 'Heizstunden je Gradtag (Vorjahresvergleich)', rpMonth: 'Monat', rpPrev: 'gegenüber Vorjahr', rpYoyNote: 'Heizstunden = Summe der Zeit, in der die Thermostate geheizt haben (je Raum gemittelt); Gradtage nach VDI 4710 (20/15) aus der gemessenen Außentemperatur. Weniger Stunden je Gradtag = sparsamer bei gleichem Wetter.',
    kind_oil: 'Ölheizung', kind_gas: 'Gasheizung', kind_hp: 'Wärmepumpe', kind_district: 'Fernwärme', kind_pellet: 'Pellets', kind_other: 'Heizung', hl_fight: '{t}° wurde 3-mal kurz nach Home wieder umgestellt: steuert noch eine andere App oder Automation (Apple Home, tado-App, anderer Hub) diesen Heizkörper?' },
  en: { rpHp: 'Ready for a heat pump?', rpHpLoad: 'Heat in a normal year about {k} kWh: heat load roughly {a} to {b} kW (2400 to 1800 full-load hours).', rpHpTest: 'Flow test at {f}° (coldest hour outside {o}°): share of the time the room stayed more than 0.7 K below its target.', rpRoom: 'Room', rpCold: 'too cold', rpHpLow: 'These rooms get little heat compared with the rest (radiator small or poorly balanced), check them first: {r}', rpHpNote: 'Rough estimate from measurements, not a heat load calculation per DIN EN 12831. If every room stays warm in the flow test, the radiators are usually enough for a heat pump.', heaterT: 'Heating check', heaterDue: 'The heating check and optimisation (GModG) is due in {d} days (by {x}). Book the installer now; the report for the installer is under Saving.', sleepOn: 'Good night{n}: all rooms at the night temperature until the morning', sleepOff: 'Good morning{n}: back on the schedule',
    rpHeater: 'Heating system', rpHeaterP: 'Built {y}, {k}', rpDue: 'Heating check (GModG) due by {x}', rpChecked: 'Heating check done on {x}', rpYoy: 'Heating hours per degree day (year on year)', rpMonth: 'Month', rpPrev: 'vs last year', rpYoyNote: 'Heating hours = time the thermostats were heating (averaged per room); degree days per VDI 4710 (20/15) from the measured outside temperature. Fewer hours per degree day = more economical in the same weather.',
    kind_oil: 'oil heating', kind_gas: 'gas heating', kind_hp: 'heat pump', kind_district: 'district heating', kind_pellet: 'pellets', kind_other: 'heating', hl_fight: 'Changed 3 times right after Home set it (now {t}°): is another app or automation (Apple Home, tado app, another hub) also controlling this radiator?' },
  ro: { rpHp: 'Pregatit pentru o pompa de caldura?', rpHpLoad: 'Caldura intr-un an normal cam {k} kWh: sarcina termica aproximativ {a} pana la {b} kW (2400 pana la 1800 ore la plina sarcina).', rpHpTest: 'Test de tur la {f}° (cea mai rece ora afara {o}°): cat din timp camera a ramas cu peste 0,7 K sub temperatura dorita.', rpRoom: 'Camera', rpCold: 'prea rece', rpHpLow: 'Aceste camere primesc putina caldura fata de restul (calorifer mic sau prost echilibrat), verifica-le intai: {r}', rpHpNote: 'Estimare aproximativa din masuratori, nu inlocuieste calculul sarcinii termice dupa DIN EN 12831. Daca toate camerele raman calde la testul de tur, caloriferele ajung de obicei pentru o pompa de caldura.', heaterT: 'Verificarea incalzirii', heaterDue: 'Verificarea si optimizarea incalzirii (GModG) e scadenta in {d} zile (pana la {x}). Programeaza instalatorul acum; raportul pentru instalator e la Economii.', sleepOn: 'Noapte buna{n}: toate camerele la temperatura de noapte pana dimineata', sleepOff: 'Buna dimineata{n}: din nou dupa program',
    rpHeater: 'Instalatia de incalzire', rpHeaterP: 'Construita in {y}, {k}', rpDue: 'Verificarea (GModG) scadenta pana la {x}', rpChecked: 'Verificarea facuta pe {x}', rpYoy: 'Ore de incalzire pe grad-zi (fata de anul trecut)', rpMonth: 'Luna', rpPrev: 'fata de anul trecut', rpYoyNote: 'Ore de incalzire = timpul in care termostatele au incalzit (media pe camera); grade-zile dupa VDI 4710 (20/15) din temperatura masurata afara. Mai putine ore pe grad-zi = mai economic la aceeasi vreme.',
    kind_oil: 'centrala pe motorina', kind_gas: 'centrala pe gaz', kind_hp: 'pompa de caldura', kind_district: 'termoficare', kind_pellet: 'peleti', kind_other: 'incalzire', hl_fight: 'Schimbat de 3 ori imediat dupa ce Home l-a setat (acum {t}°): mai controleaza alta aplicatie sau automatizare (Apple Home, aplicatia tado, alt hub) acest calorifer?' },
};

module.exports = { create, MSG, kdOf };
