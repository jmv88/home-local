'use strict';
// History for every device value (owner 2026-12-13: what Home Assistant's recorder + long-term statistics do).
// Every 5 minutes each number or on/off value of every device is written down (rooms have their own samples table).
// Raw points are kept 10 days; hourly min / mean / max are kept for good, so a year still fits in a few MB.
// Energy per device comes from the same data: mean power (W) of an hour = Wh in that hour.
// Better than the original: the base load (what runs all the time, e.g. at 3 in the night) is found by itself and
// shown in euros per year, and every device with power gets its cost without setting up "energy sensors".

const H = 3600000, KEEP_RAW = 10 * 86400000;

function create(ctx) {
  const { db } = ctx;
  db.exec(`CREATE TABLE IF NOT EXISTS hist (id TEXT, prop TEXT, at INTEGER, v REAL);
CREATE INDEX IF NOT EXISTS hist_i ON hist (id, prop, at);
CREATE TABLE IF NOT EXISTS hist_h (id TEXT, prop TEXT, hour INTEGER, mn REAL, av REAL, mx REAL, n INTEGER, PRIMARY KEY (id, prop, hour));
CREATE TABLE IF NOT EXISTS hist_names (id TEXT PRIMARY KEY, name TEXT, kind TEXT, at INTEGER);`);
  const ins = db.prepare('INSERT INTO hist VALUES (?,?,?,?)');
  const SKIP = new Set(['targetPosition', 'lockTarget', 'hue', 'saturation', 'colorTemp', 'speed', 'purifierState', 'inUse']);

  // one reading per device value; called every 5 minutes
  async function tick(now = Date.now()) {
    let items = []; try { items = await ctx.items(); } catch { return 0; }
    let n = 0;
    for (const x of items) {
      if (!x || !x.id || x.id.startsWith('r:') || !x.values) continue;
      let any = false;
      for (const [k, v] of Object.entries(x.values)) {
        if (SKIP.has(k) || !/^[a-zA-Z]{1,20}$/.test(k) || (x.unknown && k === 'on')) continue;   // on/off not known (e.g. TV via Alexa): not written down
        const num = typeof v === 'boolean' ? (v ? 1 : 0) : typeof v === 'number' && Number.isFinite(v) ? v : null; if (num == null) continue;
        ins.run(x.id, k, now, num); n++; any = true;
      }
      if (any) db.prepare('INSERT INTO hist_names VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, kind=excluded.kind, at=excluded.at').run(x.id, String(x.name || x.id).slice(0, 80), String(x.kind || ''), now);
    }
    rollup(now); return n;
  }
  // finished hours -> hist_h; raw points older than 10 days removed
  function rollup(now = Date.now()) {
    const cur = Math.floor(now / H) * H;
    const last = ctx.getS('histRolled', 0) || 0; const from = last || (db.prepare('SELECT MIN(at) m FROM hist').get().m ?? cur);
    if (from < cur) {
      db.prepare(`INSERT INTO hist_h SELECT id, prop, (at / ${H}) * ${H} hr, MIN(v), AVG(v), MAX(v), COUNT(*) FROM hist WHERE at >= ? AND at < ? GROUP BY id, prop, hr
        ON CONFLICT(id, prop, hour) DO UPDATE SET mn = excluded.mn, av = excluded.av, mx = excluded.mx, n = excluded.n`).run(Math.floor(from / H) * H, cur);
      ctx.setS('histRolled', cur);
    }
    db.prepare('DELETE FROM hist WHERE at < ?').run(now - KEEP_RAW);
  }
  // points for a chart: raw for up to 2 days, hourly means up to 60 days, daily means beyond
  function series(id, prop, range, now = Date.now()) {
    const span = { '24h': 86400000, '7d': 7 * 86400000, '30d': 30 * 86400000, '1y': 365 * 86400000 }[range] || 86400000;
    const from = now - span;
    if (span <= 2 * 86400000) return db.prepare('SELECT at, v, v mn, v mx FROM hist WHERE id=? AND prop=? AND at >= ? ORDER BY at').all(id, prop, from);
    const hrs = db.prepare('SELECT hour at, av v, mn, mx FROM hist_h WHERE id=? AND prop=? AND hour >= ? ORDER BY hour').all(id, prop, from);
    // the current, not yet rolled up hours from the raw table
    const lastH = hrs.length ? hrs[hrs.length - 1].at : from;
    const tail = db.prepare(`SELECT (at / ${H}) * ${H} at, AVG(v) v, MIN(v) mn, MAX(v) mx FROM hist WHERE id=? AND prop=? AND at >= ? GROUP BY 1 ORDER BY 1`).all(id, prop, lastH + H);
    const all = hrs.concat(tail);
    if (span <= 60 * 86400000) return all;
    const days = new Map(); for (const r of all) { const d = new Date(r.at); d.setHours(12, 0, 0, 0); const k = d.getTime(); const o = days.get(k) || { at: k, s: 0, n: 0, mn: Infinity, mx: -Infinity }; o.s += r.v; o.n++; o.mn = Math.min(o.mn, r.mn); o.mx = Math.max(o.mx, r.mx); days.set(k, o); }
    return [...days.values()].map(o => ({ at: o.at, v: o.s / o.n, mn: o.mn, mx: o.mx }));
  }
  function list() {
    const props = db.prepare('SELECT id, prop, COUNT(*) n, MIN(at) first FROM hist GROUP BY id, prop').all();
    const old = db.prepare('SELECT id, prop, MIN(hour) first FROM hist_h GROUP BY id, prop').all();
    const names = Object.fromEntries(db.prepare('SELECT * FROM hist_names').all().map(r => [r.id, r]));
    const m = new Map();
    for (const r of props.concat(old)) { const k = r.id; const o = m.get(k) || { id: k, name: (names[k] || {}).name || k, kind: (names[k] || {}).kind || '', props: {} }; o.props[r.prop] = Math.min(o.props[r.prop] ?? Infinity, r.first); m.set(k, o); }
    return [...m.values()].map(o => ({ ...o, props: Object.keys(o.props), since: Math.min(...Object.values(o.props)) }));
  }
  function csv(id, prop, range) {
    const rows = series(id, prop, range); const esc = s => /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    return 'time;value;min;max\n' + rows.map(r => [new Date(r.at).toISOString(), ...[r.v, r.mn, r.mx].map(x => String(Math.round(x * 1000) / 1000))].map(esc).join(';')).join('\n') + '\n';
  }
  // energy per device with power: kWh today / 7 / 30 days, year estimate, base load (lowest hour of the night)
  // Devices without a power meter (PCs, TVs, lights, purifier): an estimate from the time they were on, with a
  // typical wattage per kind the user can change per device. Only when the user switched it on (est.on).
  const EST_KINDS = { pc: [60, 1], tv: [80, 0.5], light: [8, 0.3], purifier: [25, 0.5] };
  function estCandidates() {
    const names = db.prepare('SELECT * FROM hist_names').all().filter(r => EST_KINDS[r.kind]);
    const metered = new Set(db.prepare("SELECT DISTINCT id FROM hist WHERE prop='power' UNION SELECT DISTINCT id FROM hist_h WHERE prop='power'").all().map(r => r.id));
    return names.filter(r => !metered.has(r.id)).map(r => ({ id: r.id, name: r.name, kind: r.kind, defOn: EST_KINDS[r.kind][0], defOff: EST_KINDS[r.kind][1] }));
  }
  function estDevice(c, w, now) {
    const on = w && w.on > 0 && w.on < 5000 ? w.on : c.defOn, off = w && w.off >= 0 && w.off < 500 ? w.off : c.defOff;
    const from = now - 30 * 86400000;
    const h = db.prepare("SELECT hour at, av v FROM hist_h WHERE id=? AND prop='on' AND hour >= ?").all(c.id, from);
    const lastH = h.length ? Math.max(...h.map(x => x.at)) : from - H;
    const hrs = h.concat(db.prepare(`SELECT (at / ${H}) * ${H} at, AVG(v) v FROM hist WHERE id=? AND prop='on' AND at >= ? GROUP BY 1`).all(c.id, Math.max(from, lastH + H)));
    const wh = x => x.v * on + (1 - x.v) * off;   // mean watts of the hour = Wh
    const d0 = new Date(now); d0.setHours(0, 0, 0, 0);
    const kwh = f => hrs.filter(x => x.at >= f).reduce((s, x) => s + wh(x), 0) / 1000;
    const days = hrs.length ? Math.max(1, (now - Math.min(...hrs.map(x => x.at))) / 86400000) : 0;
    const d30 = kwh(from), onH = hrs.filter(x => x.at >= now - 7 * 86400000).reduce((s, x) => s + x.v, 0);
    return { id: c.id, name: c.name, kind: c.kind, est: true, wOn: on, wOff: off, onH7: Math.round(onH * 10) / 10, today: kwh(d0.getTime()), d7: kwh(now - 7 * 86400000), d30, days: Math.round(days * 10) / 10, year: days >= 1 ? d30 / Math.min(30, days) * 365 : null, base: null, baseYear: null };
  }
  function energy(ct, now = Date.now(), est = null) {
    const devs = db.prepare("SELECT DISTINCT id FROM hist WHERE prop='power' UNION SELECT DISTINCT id FROM hist_h WHERE prop='power'").all().map(r => r.id);
    const names = Object.fromEntries(db.prepare('SELECT * FROM hist_names').all().map(r => [r.id, r]));
    const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const today = d0.getTime();
    const hours = (id, from) => { const h = db.prepare('SELECT hour at, av v FROM hist_h WHERE id=? AND prop=? AND hour >= ?').all(id, 'power', from); const lastH = h.length ? Math.max(...h.map(x => x.at)) : from - H; const tail = db.prepare(`SELECT (at / ${H}) * ${H} at, AVG(v) v FROM hist WHERE id=? AND prop='power' AND at >= ? GROUP BY 1`).all(id, Math.max(from, lastH + H)); return h.concat(tail); };
    const out = devs.map(id => {
      const h30 = hours(id, now - 30 * 86400000);
      const kwh = from => h30.filter(x => x.at >= from).reduce((s, x) => s + Math.max(0, x.v), 0) / 1000;
      const night = h30.filter(x => x.at >= now - 7 * 86400000 && [2, 3, 4].includes(new Date(x.at).getHours())).map(x => x.v);
      const base = night.length >= 3 ? Math.max(0, Math.min(...night)) : null;
      const days = h30.length ? Math.max(1, (now - Math.min(...h30.map(x => x.at))) / 86400000) : 0;
      const d30 = kwh(now - 30 * 86400000);
      return { id, name: (names[id] || {}).name || id, today: kwh(today), d7: kwh(now - 7 * 86400000), d30, days: Math.round(days * 10) / 10, year: days >= 1 ? d30 / Math.min(30, days) * 365 : null, base, baseYear: base != null ? base * 24 * 365 / 1000 : null };
    });
    const cands = estCandidates();
    if (est && est.on) for (const c of cands) { const d = estDevice(c, (est.w || {})[c.id], now); if (d.days) out.push(d); }   // no on/off data (state unknown): left out
    // devices that run all the time with a fixed power the user entered (router, server, Echo, ...)
    if (est && est.on) (est.fixed || []).forEach((f, i) => {
      const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const k = h => f.w * h / 1000;
      out.push({ id: 'fix:' + i, name: f.name, kind: 'fixed', est: true, fixed: true, wOn: f.w, wOff: f.w, onH7: 168, today: k((now - d0.getTime()) / H), d7: k(168), d30: k(720), days: 30, year: k(8760), base: f.w, baseYear: k(8760) });
    });
    out.sort((a, b) => (b.year || 0) - (a.year || 0));
    const eur = k => k == null || ct == null ? null : Math.round(k * ct) / 100;
    return { ct, estOn: !!(est && est.on), estFixed: (est && est.fixed) || [], estCands: cands.map(c => ({ ...c, w: ((est || {}).w || {})[c.id] || null })), devices: out.map(d => ({ ...d, eurYear: eur(d.year), eurBase: eur(d.baseYear), eur30: eur(d.d30) })), base: out.reduce((s, d) => s + (d.base || 0), 0), baseEurYear: eur(out.reduce((s, d) => s + (d.baseYear || 0), 0)) };
  }
  return { tick, rollup, series, list, csv, energy };
}
module.exports = { create };
