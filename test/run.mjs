// Home tests: schedule maths, scheduler with the simulated house, API auth. Run: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { createRequire } from 'node:module';
import cp from 'node:child_process';
// every Home started by a test is stopped when the run ends, also after a failed assertion (no leftover servers)
const KIDS = new Set(); process.on('exit', () => { for (const c of KIDS) try { c.kill(); } catch {} });
const kid = (...a) => { const c = cp.spawn(...a); KIDS.add(c); return c; };
const require = createRequire(import.meta.url);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-test-'));
process.env.NETATMO_API = 'http://127.0.0.1:39995/api';   // fake Netatmo for the schedule import (0.103.0)
process.env.TADO_LOGIN = 'http://127.0.0.1:39996/oauth2'; process.env.TADO_API = 'http://127.0.0.1:39996/api/v2';   // fake tado for the plan copy (0.98.0)
process.env.HK_URL = 'mock'; process.env.PRICES_URL = 'off'; process.env.UPDATE_URL = 'off'; process.env.DYN_URL = 'off'; process.env.DATA = tmp; process.env.LAN_LISTEN = '127.0.0.1:39998';   // the licence code is tested here; the free default in its own process below
const sched = require('../app/schedule.js');
let n = 0; const ok = (name) => { n++; console.log('ok', n, name); };
{ const cl = require('./i18n-keys.cjs')(); assert.deepEqual(cl, [], 'a text key is defined by two files with different texts (the later file wins): ' + cl.join('; ')); ok('texts: no key defined twice by different files'); }

// schedule maths
const day = [{ min: 0, temp: 18 }, { min: 360, temp: 21 }, { min: 1320, temp: 18 }];
assert.equal(sched.tempAt(day, 0), 18); assert.equal(sched.tempAt(day, 359), 18); assert.equal(sched.tempAt(day, 360), 21); assert.equal(sched.tempAt(day, 1439), 18); ok('tempAt');
assert.deepEqual(sched.nextChange(day, day, 100), { min: 360, temp: 21 });
assert.deepEqual(sched.nextChange(day, day, 1330), { min: 1440 + 360, temp: 21 }); ok('nextChange today/tomorrow');
assert.deepEqual(sched.clean([{ time: '06:00', temp: 21 }, { time: '22:00', temp: 18 }]), [{ min: 0, temp: 18 }, { min: 360, temp: 21 }, { min: 1320, temp: 18 }]); ok('clean adds midnight block');
assert.equal(sched.clean([{ time: '25:00', temp: 20 }]).error, 'time'); assert.equal(sched.clean([{ time: '06:00', temp: 40 }]).error, 'temp'); ok('clean rejects bad input');

// insights
const ins2 = require('../app/insights.js');
assert.ok(Math.abs(ins2.absHum(20, 50) - 8.6) < 0.2); assert.ok(Math.abs(ins2.dewPoint(20, 50) - 9.3) < 0.2); ok('absolute humidity and dew point');
assert.equal(ins2.ventMinutes(-3), 5); assert.equal(ins2.ventMinutes(12), 15); assert.equal(ins2.ventMinutes(null), 10); ok('airing minutes by outside temperature');
assert.equal(ins2.advise({ temp: 21, humidity: 72 }, [], { temp: 3, hum: 80 })[0].code, 'mould');
assert.equal(ins2.advise({ temp: 21, humidity: 63 }, [], { temp: 24, hum: 85 })[0].code, 'noVent');
assert.equal(ins2.advise({ temp: 22, humidity: 75 }, [{ at: Date.now() - 20 * 60000, hum: 55 }], { temp: 3, hum: 80 })[0].code, 'shower');
assert.equal(ins2.advise({ temp: 22, humidity: 30 }, [], null)[0].code, 'dry');
assert.equal(ins2.advise({ temp: 21, humidity: 48 }, [], null)[0].code, 'ok'); ok('airing advice rules');
{ const t0 = Date.now() - 3 * 3600000; const rows = []; for (let i = 0; i < 36; i++) rows.push({ at: t0 + i * 300000, temp: 20, hum: 50, heating: i < 12 ? 1 : 0 });
  const r = ins2.stats(rows, 'day'); assert.equal(r.buckets.length >= 24, true); assert.equal(r.sum.heatH, 1); ok('stats: heating hours from samples'); }

// energy: a room that loses 5% of the difference to outside per hour
const en = require('../app/energy.js');
{ const out = [], smp = []; const t0 = Date.now() - 5 * 86400000; let T = 21;
  for (let at = t0; at < Date.now(); at += 1800000) { out.push({ at, temp: 2 }); const heat = new Date(at).getHours() < 8; smp.push({ at, temp: Math.round(T * 100) / 100, heating: heat ? 1 : 0 }); T = heat ? Math.min(21, T + 1) : T - (T - 2) * 0.05 * 0.5; }
  const k = en.lossK(smp, out); assert.ok(k > 0.04 && k < 0.06, 'k=' + k); assert.equal(en.insulation(k), 'mid'); ok('heat loss measured from cooling');
  const work = [{ min: 0, temp: 21 }, { min: 360, temp: 22 }, { min: 1320, temp: 21 }];
  const eco = en.ecoDay(work, 'mid', 'Wohnzimmer'); assert.ok(eco.find(b => b.min === 0).temp <= 19.5 && eco.find(b => b.min === 360).temp === 21.5); ok('eco plan: setback at night, a little less by day');
  const r = en.roomPlan({ name: 'Wohnzimmer', samples: smp, out, work, weekend: work, dayType: () => 'work' }); assert.ok(r.savingPct >= 3 && r.savingPct < 40, 'saving ' + r.savingPct); ok('saving estimate ' + r.savingPct + '%'); }

// Alexa (0.108.0): a test certificate the Home under test accepts in place of Amazon's (only with NODE_ENV=test)
cp.execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', path.join(tmp, 'ax-k.pem'), '-out', path.join(tmp, 'ax-c.pem'), '-days', '2', '-subj', '/CN=echo-api.amazon.com'], { stdio: 'ignore' });
process.env.ALEXA_TEST = '1'; process.env.NODE_ENV = 'test'; process.env.ALEXA_TEST_CERT = path.join(tmp, 'ax-c.pem');
// scheduler against the simulated house
const app = require('../app/server.js');
delete process.env.ALEXA_TEST; delete process.env.NODE_ENV;
await app.poll();
assert.ok(app.live.ok && app.live.zones.length === 5); ok('mock house polled');
{ // tado over HomeKit does not tell its battery: filled in from the house engine by serial number, never guessed
  const zs = [{ name: 'tado Smart Radiator Thermostat VA1234567890' }, { name: 'tado Smart Radiator Thermostat VA2222222222' }, { name: 'tado Smart Radiator Thermostat VA3333333333' }, { name: 'Eve VA1234567890', battery: 80 }];
  app.battFromHouse(zs, { VA1234567890: { low: true }, VA2222222222: { low: false } });
  assert.deepEqual(zs.map(app.battOf), ['low', 'ok', null, 'ok']); assert.equal(app.battOf({ batteryLow: null, battery: null }), null);
  ok('battery: from the thermostat, else from the house engine by serial number; unknown stays unknown');
  const E = { VA1234567890: { state: 'open', since: 5 }, VA2222222222: { state: 'maybe', since: 6 } };
  assert.deepEqual(zs.map(z => app.openOf(z, null, null, E)), [{ state: 'open', since: 5 }, { state: 'maybe', since: 6 }, null, { state: 'open', since: 5 }]);
  assert.deepEqual(app.openOf(zs[2], { since: 7, restored: false }, null, E), { state: 'open', since: 7 }); assert.deepEqual(app.openOf(zs[2], null, { at: 8 }, null), { state: 'maybe', since: 8 });
  const T0 = 1e12; app.st.maybe.x = { at: T0, low: 22, lowAt: T0 }; app.maybeTrack({ aid: 'x', temp: 21.5 }, T0 + 20 * 60000); app.maybeTrack({ aid: 'x', temp: 21.7 }, T0 + 45 * 60000); assert.equal(app.st.maybe.x.low, 21.5);
  app.maybeTrack({ aid: 'x', temp: 21.8 }, T0 + 46 * 60000); assert.ok(!app.st.maybe.x);
  app.st.maybe.x = { at: T0, low: 22, lowAt: T0 }; app.maybeTrack({ aid: 'x', temp: 22 }, T0 + 30 * 60000); assert.ok(!app.st.maybe.x);
  ok('window on the tile: open (engine or own), maybe after a fast drop, gone when it warms up or stops cooling');
}
const id = 'mock:2';
const all = [{ min: 0, temp: 19.5 }];
const ins = app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)');
for (const d of ['work', 'weekend']) for (const r of all) ins.run(id, d, r.min, r.temp);
app.db.prepare('UPDATE zones SET sched_on=1 WHERE aid=?').run(id);
await app.scheduleTick(); await app.poll();
assert.equal(app.live.zones.find(z => z.aid === id).target, 19.5); ok('scheduler sets the planned temperature');
// someone turns the wheel: kept, not overwritten
app.st.sent[id].at = Date.now() - 120000;
await (async () => { const r = app.live.zones.find(z => z.aid === id); r.target = 23; })();
await app.scheduleTick();
assert.ok(app.st.override[id] && app.st.override[id].temp === 23 && app.st.override[id].src === 'outside' && app.st.override[id].prev === 19.5); ok('manual change detected and kept, marked as outside Home with the temperature before');
delete app.st.override[id]; delete app.st.sent[id];
await app.poll(); await app.scheduleTick(); await app.poll();
assert.equal(app.live.zones.find(z => z.aid === id).target, 19.5); ok('back to plan after override ends');
// early start: plan jumps from 18 to 22 in 30 min, room at ~20.6 with 1.5°/h -> lead ~56 min -> preheat now
const now = new Date(); const m = now.getHours() * 60 + now.getMinutes();
if (m < 1380) {
  app.db.prepare('DELETE FROM blocks WHERE aid=?').run(id);
  for (const d of ['work', 'weekend']) { ins.run(id, d, 0, 18); ins.run(id, d, m + 30, 22); }
  const w = app.wanted(id);
  assert.equal(w.temp, 22); assert.equal(w.why, 'early'); ok('preheat before the next block');
}
// early switch-off: k = 0.05/h, inside ~20.6, outside 0.6 -> 1 K/h -> a 0.5 K dip allows 30 min
if (m > 60 && m < 1380) {
  app.db.prepare('DELETE FROM blocks WHERE aid=?').run(id);
  for (const d of ['work', 'weekend']) { ins.run(id, d, 0, 21); ins.run(id, d, m + 20, 17); }
  app.kCache.set(id, { at: Date.now(), v: 0.05 }); const zz = app.live.zones.find(z => z.aid === id); const t0 = zz.temp; zz.temp = 20.6;
  app.setS('weather', { at: Date.now(), temp: 0.6 });
  assert.equal(app.wanted(id).why, 'plan', 'off by default');
  app.setS('earlyOff', true); let w2 = app.wanted(id); assert.equal(w2.temp, 17); assert.equal(w2.why, 'coast');
  app.setS('earlyOffDip', 0.3); assert.equal(app.wanted(id).why, 'plan', '0.3 K allows only 18 min, the change is 20 min away');
  app.setS('weather', { at: Date.now(), temp: 19 }); app.setS('earlyOffDip', 0.5); assert.equal(app.wanted(id).why, 'plan', 'warm outside: no early switch-off');
  app.setS('earlyOff', false); app.setS('earlyOffDip', 0.5); app.setS('weather', null); app.kCache.clear(); zz.temp = t0;
  ok('early switch-off: lowers before a cooler block while the room stays within the allowed dip (setting)');
}
{ // warm-up speed follows the outside temperature: 20 heating hours, outside from -6 to +12, rate 0.6 + 0.05 x outside
  const sm = app.db.prepare('INSERT INTO samples (at, aid, temp, heating) VALUES (?,?,?,?)'); const base0 = Date.now() - 5 * 86400000;
  for (let i = 0; i < 20; i++) { const at = base0 + i * 4 * 3600000, o = -6 + i * 0.95, r = 0.6 + 0.05 * o + 0.6; sm.run(at - 600000, 'out', o, 0); sm.run(at, 'wtest', 18, 1); sm.run(at + 1800000, 'wtest', 18 + r / 2, 1); sm.run(at + 3600000, 'wtest', 18 + r, 0); }
  const cold = app.warmRate('wtest', -5), mild = app.warmRate('wtest', 10), med = app.warmRate('wtest');
  assert.ok(cold < med && med < mild, `cold ${cold} < median ${med} < mild ${mild}`); assert.ok(Math.abs(cold - 0.95) < 0.1, 'cold ' + cold);
  app.db.prepare("DELETE FROM samples WHERE aid IN ('wtest','out')").run(); ok('preheat speed learned per outside temperature (earlier start on cold days)');
}
{ // meter readings: 30 days at 5° outside = 30 x 15 Kd = 450 Kd; 300 m³ x 10 = 3000 kWh -> 3000 x 3600 / 450 = 24000 kWh a year
  const { meterYear } = await import('../app/energy.js').then(m => m.default || m);
  const dayOut = {}; for (let i = 0; i < 30; i++) dayOut[new Date(Date.parse('2026-01-01') + i * 86400000).toISOString().slice(0, 10)] = i % 10 ? 5 : null;
  Object.keys(dayOut).forEach(k => dayOut[k] == null && delete dayOut[k]);
  const r = meterYear([{ d: '2026-01-01', v: 1000 }, { d: '2026-01-31', v: 1300 }], 10, dayOut);
  assert.equal(r.kwh, 3000); assert.equal(r.days, 30); assert.equal(r.perDay, 100); assert.equal(r.year, 24000, 'missing days filled with the average');
  assert.equal(meterYear([{ d: '2026-01-01', v: 1000 }, { d: '2026-01-31', v: 1300 }], 10, {}).year, null, 'no weather -> no yearly figure');
  assert.equal(meterYear([{ d: '2026-01-01', v: 1000 }, { d: '2026-01-03', v: 1010 }], 10, dayOut), null, 'under a week');
  const tk = meterYear([{ d: '2026-01-01', v: 2000 }, { d: '2026-01-11', v: 1900 }, { d: '2026-01-16', v: 2800 }, { d: '2026-01-26', v: 2700 }], 10, dayOut, true);
  assert.equal(tk.units, 200); assert.equal(tk.days, 20, 'oil tank: the period with the delivery is left out');
  const sm = app.db.prepare('INSERT INTO samples (at, aid, temp) VALUES (?,?,?)'); const t0 = Date.now() - 40 * 86400000;
  for (let h = 0; h < 40 * 24; h += 3) sm.run(t0 + h * 3600000, 'out', 5);
  const d = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  app.setS('meter', { unit: 'm3', factor: 10, reads: [{ d: d(35), v: 1000 }, { d: d(5), v: 1300 }] }); app.setS('tariff', { fuel: 'gas', auto: false, price: 0.1, kwhYear: null, area: 100 });
  const mo = app.moneyNow([{ heatH: 100, dd: 300 }]); assert.ok(mo.fromMeter && Math.abs(mo.kwhYear - 24000) < 800, 'costs use the meter ' + mo.kwhYear); assert.equal(mo.estimated, false);
  app.setS('tariff', { fuel: 'gas', auto: false, price: 0.1, kwhYear: 15000, area: 100 }); assert.equal(app.moneyNow([{ heatH: 100, dd: 300 }]).kwhYear, 15000, 'the bill figure wins');
  app.setS('meter', null); app.setS('tariff', null); app.db.prepare("DELETE FROM samples WHERE aid='out'").run();
  ok('meter readings: real use, yearly figure by degree-days, costs use it when no bill figure');
}
{ // cheapest window: hourly prices, 3 h run within 12 h; plug timer switches on, then off
  const h0 = Math.floor(Date.now() / 3600000) * 3600; const pr = [100, 90, 80, 60, 20, 25, 30, 70, 120, 130, 140, 150, 160, 10, 10, 10, 10];
  app.setS('dynPrices', { at: Date.now(), s: pr.map((_, i) => h0 + i * 3600), p: pr });
  const c = app.cheapest(3, 12); assert.equal(c.at, (h0 + 4 * 3600) * 1000, 'hours 4-6 are the cheapest 3 h within 12 h'); assert.equal(c.avg, 2.5); assert.equal(c.nowAvg, 9);
  assert.equal(app.cheapest(3, 2).at > Date.now() + 3600000, true, 'within 2 h: starts at hour 2 at the latest');
  app.setS('dynPrices', { at: Date.now(), s: pr.map((_, i) => h0 + i * 3600), p: [5, ...pr.slice(1)] }); assert.equal(app.cheapest(1, 12).delayMin, 0, 'now is cheapest');
  app.setS('dynPrices', null); assert.equal(app.cheapest(3, 12), null);
  const hk = app.DRV.mock.hk; hk.push({ key: 'hk-demo/20/9', kind: 'outlet', name: 'Spüler', values: { on: false }, writable: ['on'], range: {} });
  const now = Date.now(); app.setS('thingAt', [{ id: 'h:hk-demo/20/9', at: now + 60000, offAt: now + 3 * 3600000, done: false }]);
  await app.thingAtTick(now); assert.equal(hk.at(-1).values.on, false, 'not yet');
  await app.thingAtTick(now + 61000); assert.equal(hk.at(-1).values.on, true, 'on at the time');
  await app.thingAtTick(now + 3 * 3600000 + 1000); assert.equal(hk.at(-1).values.on, false, 'off again'); assert.equal((app.getS('thingAt', []) || []).length, 0);
  hk.pop(); ok('cheapest start (exchange price) and plug switched on later, off again after the run');
}
{ // oil tank: 450 l over 450 Kd = 1 l per Kd; 5 deg outside = 15 Kd a day = 15 l a day
  const sm = app.db.prepare('INSERT INTO samples (at, aid, temp) VALUES (?,?,?)'); const t0 = Date.now() - 40 * 86400000;
  for (let h = 0; h < 40 * 24; h += 3) sm.run(t0 + h * 3600000, 'out', 5);
  const d = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10); const norm = {}; for (let i = 0; i < 366; i++) norm[new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(5, 10)] = 5;
  app.setS('tariff', { fuel: 'oil', auto: true, price: null, kwhYear: null, area: 80 }); app.setS('wxOutlook', { at: Date.now(), fc: {}, norm });
  app.setS('meter', { reads: [{ d: d(35), v: 2000 }, { d: d(5), v: 1550 }], reserve: 200, remind: true });
  const f = app.tankForecast(); assert.ok(Math.abs(f.now - 1475) <= 16, 'litres now ' + f.now); assert.ok(Math.abs(f.days - 85) <= 1, 'days ' + f.days);
  const nt0 = app.db.prepare("SELECT COUNT(*) n FROM log WHERE msg LIKE '%tankLow%'").get().n;
  await app.tankTick(); assert.equal(app.db.prepare("SELECT COUNT(*) n FROM log WHERE msg LIKE '%tankLow%'").get().n, nt0, 'no reminder 85 days ahead');
  app.setS('meter', { ...app.getS('meter'), reserve: 1100 }); assert.ok(app.tankForecast().days <= 28);
  await app.tankTick(); await app.tankTick(); assert.equal(app.db.prepare("SELECT COUNT(*) n FROM log WHERE msg LIKE '%tankLow%'").get().n, nt0 + 1, 'reminded once per reading');
  app.setS('meter', null); app.setS('tariff', null); app.setS('wxOutlook', null); app.db.prepare("DELETE FROM samples WHERE aid='out'").run();
  ok('oil tank: litres now and the day it runs low, reminder 4 weeks before, once');
}
{ // sun: a room without heating by day warms 1 deg/h per 1000 W/m2; nights cool with k 0.05 at 0 deg outside
  const ins = app.db.prepare('INSERT INTO samples (at, aid, temp, heating) VALUES (?,?,?,?)'); const d0 = new Date(); d0.setHours(0, 0, 0, 0); const t0 = d0.getTime() - 20 * 86400000;
  let T = 20; for (let at = t0; at < d0.getTime(); at += 600000) {
    const h = new Date(at).getHours() + new Date(at).getMinutes() / 60, day = Math.floor((at - t0) / 86400000), heat = h >= 7 && h < 9 && T < 20;
    const sun = h >= 8 && h < 16 ? (150 + 40 * (day % 15)) * Math.sin((h - 8) / 8 * Math.PI) : 0;
    T += ((heat ? 2 : 0) - 0.05 * T + sun / 1000) / 6;
    ins.run(at, 'sunroom', Math.round(T * 100) / 100, heat ? 1 : 0); if (at % 1800000 === 0) { ins.run(at, 'out', 0, 0); ins.run(at, 'sun', Math.round(sun), 0); }
  }
  app.sunCache.clear(); const g = app.sunGainCalc('sunroom'); assert.ok(g && Math.abs(g - 1) < 0.3, 'sun gain ' + g);
  assert.equal(app.sunExtra('sunroom', Date.now(), Date.now() + 3600000), 0, 'off by default');
  const w0 = app.getS('weather'); app.setS('sunAware', true); app.setS('weather', { at: Date.now(), temp: 0, hours: [[Date.now(), 0, 600], [Date.now() + 3600000, 0, 600]] });
  assert.ok(Math.abs(app.sunExtra('sunroom', Date.now(), Date.now() + 3600000) - 0.6 * g) < 0.01, 'sun extra from forecast');
  app.setS('sunAware', false); app.setS('weather', w0); app.db.prepare("DELETE FROM samples WHERE aid IN ('sunroom','sun','out')").run(); app.sunCache.clear();
  ok('sun: learned free warming per room, used for preheating only with the setting');
}
{ // flow temperature advice: wait without cold days; lower when every room is fast and holds easily; keep when one is tight
  assert.equal(app.flowAdvice().state, 'wait');
  const ins = app.db.prepare('INSERT INTO samples (at, aid, temp, hum, target, heating) VALUES (?,?,?,?,?,?)'); const t0 = Date.now() - 6 * 86400000;
  for (let at = t0; at < Date.now(); at += 1800000) ins.run(at, 'out', 1, null, null, 0);
  const fill = (heatShare) => { app.db.prepare("DELETE FROM samples WHERE aid LIKE 'mock:%'").run(); for (const aid of ['mock:2', 'mock:3']) for (let i = 0, at = t0; at < Date.now(); at += 600000, i++) {
    const warm = i % 30 < 3; ins.run(at, aid, warm ? 19 + (i % 30) * 0.4 : 21, null, 21, warm || (i % 10) < heatShare ? 1 : 0); } app.rateCache.clear(); };
  fill(2); const a = app.flowAdvice(); assert.equal(a.state, 'lower', JSON.stringify(a));
  fill(8); const b = app.flowAdvice(); assert.equal(b.state, 'keep', JSON.stringify(b)); assert.ok(b.tight.length >= 1);
  app.db.prepare("DELETE FROM samples WHERE aid IN ('mock:2','mock:3','out')").run(); app.rateCache.clear();
  ok('flow temperature advice: wait / lower / keep from cold-day warm-up and holding time');
}
{ // device check: slow radiator (air), stuck reading, two thermostats disagreeing
  const ins = app.db.prepare('INSERT INTO samples (at, aid, temp, hum, target, heating) VALUES (?,?,?,?,?,?)'); const now = Date.now(), t0 = now - 25 * 86400000;
  app.db.prepare("DELETE FROM samples WHERE aid LIKE 'mock:%' OR aid='out'").run();
  for (let at = t0; at < now; at += 1800000) ins.run(at, 'out', 3, null, null, 0);
  // mock:2 warms 2 deg/h before, 0.6 deg/h in the last 5 days: heating bursts of 1 h every 6 h
  for (let i = 0, at = t0; at < now; at += 600000, i++) { const k = i % 36, heat = k < 6, slow = at > now - 5 * 86400000; ins.run(at, 'mock:2', heat ? 19 + k * (slow ? 0.1 : 0.33) : 20, null, 21, heat ? 1 : 0); }
  // mock:3: the same 20.0 for 12 h while heating switches
  for (let at = now - 13 * 3600000, i = 0; at < now; at += 600000, i++) ins.run(at, 'mock:3', 20, null, 21, i % 6 < 2 ? 1 : 0);
  const l = app.healthSlow(now); const k = l.map(x => x.kind + ':' + x.aid);
  assert.ok(k.includes('slow:mock:2'), JSON.stringify(l)); assert.ok(k.includes('frozen:mock:3'), JSON.stringify(l)); assert.ok(!k.includes('slow:mock:3'));
  app.db.prepare("DELETE FROM samples WHERE aid LIKE 'mock:%' OR aid='out'").run();
  ok('device check: slower radiator and stuck sensor are noticed, with what to do');
}
{ // calendar as schedule: holiday / out / at home kinds; at home makes a workday a weekend day, out lowers while it lasts
  const ics = require('../app/ics.js');
  const day = new Date(); day.setDate(day.getDate() + ((8 - day.getDay()) % 7 || 7)); day.setHours(0, 0, 0, 0);   // next Monday
  const ymd = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  const txt = `BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Homeoffice\nDTSTART;VALUE=DATE:${ymd(day)}\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Urlaub Italien\nDTSTART;VALUE=DATE:20300101\nDTEND;VALUE=DATE:20300105\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Dienstreise Berlin\nDTSTART:20000101T080000\nDTEND:20991231T180000\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:Zahnarzt\nDTSTART:20300101T080000\nEND:VEVENT\nEND:VCALENDAR`;
  const ev = ics.parse(txt, ics.KINDS); assert.deepEqual(ev.map(e => e.kind).sort(), ['away', 'home', 'vac']);
  assert.ok(ics.parse(txt).every(e => e.kind === 'vac'), 'old call: holidays only');
  const c0 = app.getS('icsCache', null); app.setS('icsCache', { at: Date.now(), events: ev });
  assert.equal(app.dayType(day), 'weekend', 'home office day heated like a weekend'); assert.equal(app.dayType(new Date(day.getTime() + 86400000 + 9 * 3600000)), 'work');
  const lim = app.awayLimit(); assert.ok(lim && lim.why === 'calAway', JSON.stringify(lim));
  app.setS('icsCache', c0);
  ok('calendar as schedule: holiday, out and at-home events');
}
{ // usual coming home: 3 returns around 17:30 on the same weekday -> learned; with the setting, heating starts before it
  app.setS('arrivals', []); const d = new Date(); d.setHours(17, 30, 0, 0);
  for (const [w, m] of [[1, 0], [2, 20], [3, -15]]) { const x = new Date(d.getTime() - w * 7 * 86400000); x.setMinutes(x.getMinutes() + m); app.arriveLog(x.getTime(), 5 * 3600000); }
  app.arriveLog(Date.now(), 3600000);   // back after 1 h: not counted
  const u = app.usualArrival(d); assert.ok(u && u.min === 17 * 60 + 30 && u.n === 3, JSON.stringify(u));
  const aid = 'mock:2', at = new Date(d.getTime() - 20 * 60000);
  const c0 = app.getS('presenceCfg', {}); app.setS('presenceCfg', { ...c0, arrive: false }); assert.equal(app.comingSoon(aid, 21, at), false, 'off by default');
  app.setS('presenceCfg', { ...c0, arrive: true }); assert.equal(app.comingSoon(aid, 21, at), true); assert.equal(app.comingSoon(aid, 21, new Date(d.getTime() - 5 * 3600000)), false, 'not hours before');
  app.setS('presenceCfg', c0); app.setS('arrivals', []);
  ok('usual coming home: learned per weekday, preheating before it only with the setting');
}
{ // setting keepFrom: from a set time the schedule runs even when nobody is home (vacation still lowers)
  const c0 = app.getS('presenceCfg', {}), p0 = app.getS('presence', null), aid = 'mock:2';
  const hadPh = app.db.prepare('SELECT COUNT(*) n FROM phones').get().n; if (!hadPh) app.db.prepare('INSERT INTO phones (mac, name) VALUES (?, ?)').run('02:00:00:00:00:99', 'T');
  app.setS('presenceCfg', { ...c0, on: true, awayTemp: 16, arrive: false, keepFrom: '' }); app.setS('presence', { state: 'away', since: Date.now() });
  const at = h => { const d = new Date(); d.setHours(h, 30, 0, 0); return d; };
  const off = app.wanted(aid, at(16)); assert.equal(off.why, 'autoAway', JSON.stringify(off)); assert.equal(off.temp, 16);
  app.setS('presenceCfg', { ...app.getS('presenceCfg'), keepFrom: '14:45' });
  const on = app.wanted(aid, at(16)); assert.equal(on.why, 'keep', JSON.stringify(on)); assert.ok(on.temp > 16);
  assert.equal(app.wanted(aid, at(13)).why, 'autoAway', 'before the time still lowered');
  assert.equal(app.keepNow(at(14)), false); assert.equal(app.keepNow(at(15)), true);
  app.setS('presence', { state: 'vacation', since: Date.now() }); assert.notEqual(app.wanted(aid, at(16)).why, 'keep', 'vacation still lowers');
  app.setS('presenceCfg', c0); if (p0) app.setS('presence', p0); else app.db.prepare("DELETE FROM settings WHERE k='presence'").run(); if (!hadPh) app.db.prepare('DELETE FROM phones WHERE mac=?').run('02:00:00:00:00:99');
  ok('keep heating from a set time even when nobody is home (setting, off by default)');
}
{ // mould at cold walls: surface humidity from the outside temperature; airing advice only when the air outside is drier
  const w = { at: Date.now(), temp: 0, hum: 80 };
  assert.equal(app.mouldRisk({ temp: 21, humidity: 45 }, w), null, '45 % is fine');
  const r = app.mouldRisk({ temp: 20, humidity: 65 }, w); assert.ok(r && r.rh >= 80 && r.wall === 14 && r.air === true, JSON.stringify(r));
  assert.equal(app.mouldRisk({ temp: 20, humidity: 65 }, { ...w, temp: 15 }), null, 'mild outside: walls warm enough');
  { const m = app.R(app.TK('mouldWall', r), 'de'); assert.ok(!/\{\w+\}/.test(m) && m.includes('65 %') && m.includes('14°'), m); }   // multi-letter placeholders filled in (log + push)
  assert.equal(app.mouldRisk({ temp: 15, humidity: 85 }, { ...w, temp: 11.9, hum: 100 }).air, false, 'mild and humid outside: keep warm instead');
  ok('mould at cold walls: wall surface humidity, airing or keep-warm advice');
}
{ // profiles: public holidays per state, at home today
  const ft = require('../app/feiertage.js');
  assert.equal(ft.easter(2026).getDate(), 5); assert.equal(ft.easter(2027).getMonth(), 2); assert.equal(ft.easter(2027).getDate(), 28);
  const h = ft.holidays(2026, 'DE-HE'); assert.equal(h['2026-04-03'], 'Karfreitag'); assert.equal(h['2026-06-04'], 'Fronleichnam'); assert.ok(!h['2026-10-31']);
  assert.equal(ft.holidays(2026, 'DE-SN')['2026-11-18'], 'Buß- und Bettag'); assert.ok(!ft.holidays(2026, 'DE')['2026-06-04']);
  const d = new Date(2026, 5, 4, 12); assert.equal(app.dayType(d), 'work', 'off by default');
  app.setS('feiertage', 'DE-HE'); assert.equal(app.dayType(d), 'weekend'); app.setS('feiertage', '');
  ok('public holidays per German state (computed), heated like the weekend with the setting');
}
{ // seasons: transition season by forecast (setting), blinds down on hot sunny days and up at 18 h (setting)
  const c0 = app.getS('care', {}), w0 = app.getS('weather', null), now = Date.now();
  const ins = app.db.prepare('INSERT INTO samples (at, aid, temp, hum, target, heating) VALUES (?,?,?,?,?,?)'); app.db.prepare("DELETE FROM samples WHERE aid='out'").run();
  for (let at = now - 23 * 3600000; at < now; at += 3600000) ins.run(at, 'out', 15, null, null, 0);
  app.setS('weather', { at: now, temp: 15, max: 30, hours: Array.from({ length: 30 }, (_, i) => [now + i * 3600000 - 3 * 3600000, 19, 700]) });
  app.setS('care', { ...c0, summerOn: true, summerAbove: 17, summerFc: false }); assert.equal(app.summerNow(), false);
  app.setS('care', { ...c0, summerOn: true, summerAbove: 17, summerFc: true }); assert.equal(app.summerNow(), true, 'warm forecast in the transition season');
  app.setS('care', c0); app.db.prepare("DELETE FROM samples WHERE aid='out'").run();
  app.setS('shade', { on: true, ids: ['h:x1'], above: 26 }); app.setS('shadeState', {});
  const d = new Date(); d.setHours(13, 0, 0, 0); app.setS('weather', { at: d.getTime(), temp: 28, max: 31, hours: [[d.getTime(), 28, 650]] });
  await app.shadeTick(d); assert.equal(app.getS('shadeState').down, app.getS('shadeState').down && d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  const e = new Date(d); e.setHours(18, 5); await app.shadeTick(e); assert.ok(app.getS('shadeState').up, 'up again at 18 h');
  app.setS('shade', {}); app.setS('shadeState', {}); app.setS('weather', w0);
  ok('seasons: forecast for the transition season, heat protection with the blinds');
}
{ // tado schedule import: real block format (three-day timetable), off -> 5, merged neighbours, fake tado for the flow
  const ti = require('../app/tadoimport.js');
  const B = (d, a, b, c, on = true) => ({ dayType: d, start: a, end: b, setting: { type: 'HEATING', power: on ? 'ON' : 'OFF', temperature: on ? { celsius: c } : null } });
  const blocks = [B('MONDAY_TO_FRIDAY', '00:00', '06:30', 18), B('MONDAY_TO_FRIDAY', '06:30', '08:00', 21.3), B('MONDAY_TO_FRIDAY', '08:00', '16:00', 0, false), B('MONDAY_TO_FRIDAY', '16:00', '22:00', 21), B('MONDAY_TO_FRIDAY', '22:00', '00:00', 18),
    B('SATURDAY', '00:00', '00:00', 20), B('SUNDAY', '00:00', '00:00', 20)];
  const pl = ti.plans(blocks);
  assert.deepEqual(pl.work, [{ min: 0, temp: 18 }, { min: 390, temp: 21.5 }, { min: 480, temp: 5 }, { min: 960, temp: 21 }, { min: 1320, temp: 18 }]);
  assert.deepEqual(pl.weekend, [{ min: 0, temp: 20 }]); assert.equal(pl.sundayDiffers, false);
  const J = (o, st = 200) => ({ ok: st < 300, status: st, json: async () => o });
  let pend = true; const fake = async (u, o) => {
    if (u.endsWith('/device_authorize')) return J({ device_code: 'd1', user_code: 'ABC123', verification_uri_complete: 'https://login.tado.com/oauth2/device?user_code=ABC123', expires_in: 300, interval: 5 });
    if (u.endsWith('/token')) return pend ? J({ error: 'authorization_pending' }, 400) : J({ access_token: 'tok' });
    assert.equal(o.headers.authorization, 'Bearer tok');
    if (u.endsWith('/me')) return J({ homes: [{ id: 7 }] }); if (u.endsWith('/homes/7/zones')) return J([{ id: 1, name: 'Wohnzimmer', type: 'HEATING' }, { id: 9, name: 'Warmwasser', type: 'HOT_WATER' }]);
    if (u.endsWith('/activeTimetable')) return J({ id: 1, type: 'THREE_DAY' }); if (u.endsWith('/timetables/1/blocks')) return J(blocks); return J({}, 404); };
  const st = await ti.start(fake); assert.equal(st.code, 'ABC123'); assert.equal(await ti.token('d1', fake), null); pend = false; assert.equal(await ti.token('d1', fake), 'tok');
  const zs = await ti.read('tok', fake); assert.equal(zs.length, 1); assert.deepEqual(zs[0].work, pl.work);
  ok('tado schedule import: blocks to Home plans, device login, only heating zones');
}
{ // texts from the house engine (Romanian) in the reader's language; unknown lines left out in de/en
  const { casaTr, casaName, inkName } = require('../public/casa-i18n.js');
  assert.equal(casaTr('Miscare in curte la 12:13 si nu e nimeni acasa. Vezi inregistrarea.', 'de'), 'Bewegung im Hof um 12:13, niemand zu Hause. Siehe Aufnahme.');
  assert.equal(casaTr('Dormitor: schimbat de mana la 21,5 °C, ramane asa pana la 14:45', 'en'), 'Bedroom: set by hand to 21,5 °C, stays so until 14:45');
  assert.equal(casaTr('PC principal: agentul s-a conectat', 'de'), 'Haupt-PC: Agent verbunden');
  assert.equal(casaTr('Ceva nou si necunoscut', 'de'), null); assert.equal(casaTr('Ceva nou si necunoscut', 'ro'), 'Ceva nou si necunoscut');
  assert.equal(casaName('Televizor Toshiba', 'de'), 'Fernseher Toshiba'); assert.equal(casaName('Server (acesta)', 'en'), 'Server (this one)'); assert.equal(casaName('Televizor Toshiba', 'ro'), 'Televizor Toshiba');
  assert.equal(inkName('Negru', 'de'), 'Schwarz');
  // guard (owner 2026-12-17, German screen showed "PC principal"): house-engine device names never stay Romanian in de/en,
  // and every screen names devices through auItemName, which sends house-engine items (id c:...) through casaName
  const RO = /\b(principal|Televizor(ul)?|oaspeti|Imprimanta|Masina|Purificator(ul)?|al 2-lea|acesta)\b/;
  for (const n of ['PC principal', 'Televizor Samsung', 'Televizor Toshiba', 'NucBox G5 (al 2-lea PC)', 'Wi-Fi oaspeti', 'Imprimanta HP', 'Masina de spalat vase', 'Purificator', 'Server (acesta)', 'Camera Tapo C545D'])
    for (const l of ['de', 'en']) assert.ok(!RO.test(casaName(n, l)), `${n} in ${l}: ${casaName(n, l)}`);
  { const src = f => fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8');
    assert.ok(/const auItemName = [^\n]*x\.id\.startsWith\('c:'\) && window\.casaName\) return casaName\(x\.name, lang\)/.test(src('autos.js')), 'auItemName translates house-engine names');
    assert.ok(/const hiName = x => \(typeof auItemName === 'function' \? auItemName\(x\)/.test(src('hist.js')), 'history and power lists name devices through auItemName');
    assert.ok(/\|failsafe\)\/\.test\(p\)\) trNames\(j\)/.test(src('app.js')) && /trNames\(q\.rooms\)/.test(src('failsafe.js')), 'the If-Home-stops page and the tado copy name rooms in the chosen language');
    assert.ok(/S\.presence\.who \|\| \[\]\)\.map\(n => window\.casaName \? casaName\(n, lang\)/.test(src('app.js')), 'who is home: house-engine names in the chosen language'); }
  ok('house engine texts translated (journal, device names, inks); untranslated lines hidden in German/English');
}
// HTTP: auth required, register once, no path traversal
await new Promise(r => app.server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + app.server.address().port;
assert.equal((await fetch(base + '/api/state')).status, 401); ok('state needs login');
let r = await fetch(base + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'a', pass: 'short' }) });
assert.equal(r.status, 400); ok('short password refused');
r = await fetch(base + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.9' }, body: JSON.stringify({ name: 'x', pass: 'longenough1' }) });
assert.equal(r.status, 403); assert.equal((await r.json()).error, 'lanfirst'); ok('fresh install: the first account cannot be created from the internet');
r = await fetch(base + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-proto': 'https' }, body: JSON.stringify({ name: 'a', pass: 'longenough1' }) });
assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie'), /; Secure/); const cookie = r.headers.get('set-cookie').split(';')[0];
r = await fetch(base + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'b', pass: 'longenough1' }) });
assert.equal(r.status, 403); ok('second register refused');
{ // password guessing: per address (10 in 15 min) and per name from rotating addresses (30 an hour)
  const lg = ip => fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify({ name: 'a', pass: 'wrongwrong' }) });
  for (let i = 0; i < 10; i++) assert.equal((await lg('198.51.100.1')).status, 401);
  assert.equal((await lg('198.51.100.1')).status, 429);
  for (let i = 0; i < 20; i++) assert.equal((await lg('198.51.100.' + (10 + i))).status, 401);
  assert.equal((await lg('198.51.100.99')).status, 429, 'name locked after 30 wrong passwords from many addresses');
  r = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '198.51.100.98' }, body: JSON.stringify({ name: 'a', pass: 'longenough1' }) });
  assert.equal(r.status, 429, 'even the right password waits while the name is locked');
  app.fails.clear(); ok('password guessing limited per address and per name');
}
{ // updates: button only with a running updater (heartbeat file), request file for it; nightly auto update as a setting
  const D = process.env.DATA; const req = path.join(D, 'update-request'); const P = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  app.setS('latest', { version: '99.0.0', at: Date.now() });
  let u = await (await fetch(base + '/api/update', { headers: { cookie } })).json(); assert.equal(u.newer, true); assert.equal(u.updater, false);
  assert.equal((await P('/api/update', {})).status, 409, 'no updater, no button');
  fs.writeFileSync(path.join(D, '.updater'), String(Math.floor(Date.now() / 1000)));
  u = await (await fetch(base + '/api/update', { headers: { cookie } })).json(); assert.equal(u.updater, true);
  assert.equal((await P('/api/update', {})).status, 200); assert.ok(fs.existsSync(req)); fs.unlinkSync(req);
  app.autoUpdate(new Date(2026, 0, 5, 3, 30)); assert.ok(!fs.existsSync(req), 'auto update off by default');
  assert.equal((await P('/api/update/auto', { on: true })).status, 200);
  app.autoUpdate(new Date(2026, 0, 5, 14, 0)); assert.ok(!fs.existsSync(req), 'only at night');
  app.autoUpdate(new Date(2026, 0, 5, 3, 30)); assert.ok(fs.existsSync(req), 'at night'); fs.unlinkSync(req);
  app.autoUpdate(new Date(2026, 0, 5, 3, 40)); assert.ok(!fs.existsSync(req), 'once per version');
  fs.writeFileSync(path.join(D, '.updater'), String(Math.floor(Date.now() / 1000) - 600)); assert.equal(app.updaterOn(), false, 'stale heartbeat');
  app.setS('latest', null); app.setS('autoUpdate', false); ok('update now through the updater, nightly updates as a setting');
}
r = await fetch(base + '/api/state', { headers: { cookie } }); const st = await r.json();
assert.equal(st.zones.length, 5); ok('state with session');
{ // home-network address: ticket from the online app logs in on the LAN listener only
  const http = await import('node:http');
  const ls = http.createServer((q, s2) => app.server.emit('request', q, s2)); ls.on('connection', so => { so.isLan = true; });
  await new Promise(res => ls.listen(0, '127.0.0.1', res)); const lb = 'http://127.0.0.1:' + ls.address().port;
  const h1 = await (await fetch(base + '/api/hello', { headers: { cookie } })).json(); assert.equal(h1.lanOn, true); assert.equal(h1.lan, false);
  const tk = await (await fetch(base + '/api/lan', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: '{}' })).json();
  assert.ok(tk.url.startsWith('http://127.0.0.1:39998/lan?t=')); const t1 = new URL(tk.url).searchParams.get('t');
  let rr = await fetch(base + '/lan?t=' + t1, { redirect: 'manual' }); assert.equal(rr.headers.get('set-cookie'), null);   // not over the internet address
  rr = await fetch(lb + '/lan?t=bad' + t1, { redirect: 'manual' }); assert.equal(rr.headers.get('set-cookie'), null);
  rr = await fetch(lb + '/lan?t=' + t1, { redirect: 'manual' }); assert.equal(rr.status, 302); const lc = rr.headers.get('set-cookie').split(';')[0];
  const h2 = await (await fetch(lb + '/api/hello', { headers: { cookie: lc } })).json(); assert.equal(h2.user, 'a'); assert.equal(h2.lan, true);
  assert.equal((await fetch(lb + '/api/state', { headers: { cookie: lc } })).status, 200);
  const tk2 = await (await fetch(base + '/api/lan', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ old: t1 }) })).json();
  rr = await fetch(lb + '/lan?t=' + t1, { redirect: 'manual' }); assert.equal(rr.headers.get('set-cookie'), null);   // renewed: the old one is gone
  assert.ok(tk2.url !== tk.url); assert.equal((await (await fetch(lb + '/api/lan', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: lc }, body: '{}' })).json()).url, null);
  ls.close(); ok('home-network address: ticket login only on the LAN listener, renewed ticket replaces the old');
}
{ // slow cooling (door open after the shower): a message only, the radiator is not switched; once per hour; off with cool 0
  const zid = 'mock:4'; await app.poll(); const z = app.live.zones.find(x => x.aid === zid); const mode0 = z.mode;
  app.st.ring[zid] = [{ at: Date.now() - 14 * 60000, temp: z.temp + 0.6 }];
  await app.windowTick(); assert.ok(app.st.cool[zid] > 0 && !app.st.win[zid]); await app.poll(); assert.equal(app.live.zones.find(x => x.aid === zid).mode, mode0);
  const lg = app.db.prepare("SELECT msg FROM log WHERE aid=? ORDER BY at DESC LIMIT 1").get(zid); assert.ok(lg.msg.includes('coolLog'));
  const t0 = app.st.cool[zid]; app.st.ring[zid] = [{ at: Date.now() - 10 * 60000, temp: z.temp + 0.7 }]; await app.windowTick(); assert.equal(app.st.cool[zid], t0);
  let rs = await fetch(base + '/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ window: { on: true, sens: 'mid', remind: 15, max: 45, cool: 0 } }) }); assert.equal(rs.status, 200);
  assert.equal((await (await fetch(base + '/api/settings', { headers: { cookie } })).json()).window.cool, 0);
  delete app.st.cool[zid]; app.st.ring[zid] = [{ at: Date.now() - 10 * 60000, temp: z.temp + 0.7 }]; await app.windowTick(); assert.ok(!app.st.cool[zid]);
  await fetch(base + '/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ window: { on: true, sens: 'mid', remind: 15, max: 45, cool: 0.5 } }) });
  ok('fast cooling: message only, once per hour, can be switched off');
}
r = await fetch(base + '/api/internal-nothing/../../package.json'); assert.notEqual((await r.text()).includes('"name": "home-local"'), true);
r = await fetch(base + '/..%2fpackage.json'); assert.ok(!(await r.text()).includes('"engines"')); ok('no file outside public');
r = await fetch(base + '/api/set', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ aid: 'mock:3', target: 22.5 }) });
assert.equal(r.status, 200); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:3').target, 22.5); ok('set from the UI');
r = await fetch(base + '/api/vent', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ aid: 'mock:5', minutes: 5 }) });
assert.equal(r.status, 200); await app.scheduleTick(); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:5').mode, 0);
app.st.vent['mock:5'].until = 0; await app.scheduleTick(); await app.poll(); assert.notEqual(app.live.zones.find(z => z.aid === 'mock:5').mode, 0); ok('airing turns the radiator off and back on');
{ // open window: temperature 1.2° higher 5 minutes ago -> radiator off; rises again -> back on
  const zid = 'mock:3'; delete app.st.sent[zid];
  await app.poll(); const z = app.live.zones.find(x => x.aid === zid);
  app.st.ring[zid] = [{ at: Date.now() - 5 * 60000, temp: z.temp + 1.2 }];
  await app.windowTick(); await app.poll();
  assert.ok(app.st.win[zid]); assert.equal(app.live.zones.find(x => x.aid === zid).mode, 0); ok('open window detected, radiator off');
  r = await fetch(base + '/api/state', { headers: { cookie } }); assert.ok((await r.json()).zones.find(x => x.aid === zid).window); ok('window shown in state');
  app.st.win[zid].since -= 5 * 60000; app.st.win[zid].minT -= 0.5;
  await app.windowTick(); await app.poll();
  assert.ok(!app.st.win[zid]); assert.notEqual(app.live.zones.find(x => x.aid === zid).mode, 0); ok('window closed, radiator back on');
}
{ // rooms: two radiators in one room act together
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  let S1 = await (await fetch(base + '/api/state', { headers: { cookie } })).json();
  const wz = S1.devices.find(d => d.aid === 'mock:2').room_id;
  r = await post('/api/rooms', { op: 'assign', aid: 'mock:6', room: wz }); assert.equal(r.status, 200);
  S1 = await (await fetch(base + '/api/state', { headers: { cookie } })).json();
  assert.equal(S1.zones.length, 4); const room = S1.zones.find(z => z.roomId === wz); assert.equal(room.members.length, 2); ok('radiator joins a room: 4 rooms, 2 radiators in one');
  await post('/api/set', { aid: room.aid, target: 23 }); await app.poll();
  assert.equal(app.live.zones.find(z => z.aid === 'mock:2').target, 23); assert.equal(app.live.zones.find(z => z.aid === 'mock:6').target, 23); ok('room temperature goes to every radiator');
  await post('/api/plan', { aid: 'mock:2', work: [{ time: '00:00', temp: 19 }, { time: '07:00', temp: 21.5 }] });
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM blocks WHERE aid='mock:6' AND day='work'").get().n, 2); ok('one schedule for the room');
  { // week editor: one weekday's own plan, its group, the whole week, back to the group plan
    const wed = new Date(); wed.setDate(wed.getDate() + ((3 - wed.getDay() + 7) % 7 || 7)); wed.setHours(10, 0, 0, 0); const thu = new Date(wed.getTime() + 86400000);
    let r2 = await post('/api/plan/day', { aid: 'mock:2', dow: 3, scope: 'day', rows: [{ time: '00:00', temp: 18 }, { time: '09:00', temp: 23.5 }] }); assert.equal(r2.status, 200);
    assert.equal(app.db.prepare("SELECT COUNT(*) n FROM blocks WHERE aid='mock:6' AND day='d3'").get().n, 2, 'both radiators of the room');
    if (app.dayType(wed) === 'work') { assert.equal(app.wanted('mock:2', wed).temp, 23.5, 'Wednesday uses its own plan'); assert.equal(app.wanted('mock:2', thu).temp, 21.5, 'Thursday the workday plan'); }
    let pg = await (await fetch(base + '/api/plan?aid=mock:2', { headers: { cookie } })).json(); assert.equal(pg.days.d3.length, 2); assert.equal(pg.work.length, 2);
    assert.equal((await post('/api/plan/day', { aid: 'mock:2', dow: 9, scope: 'day', rows: [{ time: '00:00', temp: 18 }] })).status, 400);
    assert.equal((await post('/api/plan/day', { aid: 'mock:2', dow: 3, scope: 'x', rows: [{ time: '00:00', temp: 18 }] })).status, 400);
    await post('/api/plan/day', { aid: 'mock:2', dow: 1, scope: 'group', rows: [{ time: '00:00', temp: 20 }] });
    pg = await (await fetch(base + '/api/plan?aid=mock:2', { headers: { cookie } })).json(); assert.equal(pg.days.d3, undefined, 'all workdays: own workday plans gone'); assert.deepEqual(pg.work, [{ min: 0, temp: 20 }]);
    await post('/api/plan/day', { aid: 'mock:2', dow: 6, scope: 'day', rows: [{ time: '00:00', temp: 19 }] }); await post('/api/plan/day', { aid: 'mock:2', dow: 6, scope: 'reset' });
    pg = await (await fetch(base + '/api/plan?aid=mock:2', { headers: { cookie } })).json(); assert.equal(pg.days.d6, undefined, 'back to the weekend plan');
    const we0 = pg.weekend; await post('/api/plan/day', { aid: 'mock:2', dow: 2, scope: 'week', rows: [{ time: '00:00', temp: 21 }], allRooms: true });
    for (const a of ['mock:2', 'mock:3']) { const q = await (await fetch(base + '/api/plan?aid=' + a, { headers: { cookie } })).json(); assert.deepEqual([q.work, q.weekend], [[{ min: 0, temp: 21 }], [{ min: 0, temp: 21 }]], 'whole week, all rooms ' + a); }
    await post('/api/plan', { aid: 'mock:2', work: [{ time: '00:00', temp: 19 }, { time: '07:00', temp: 21.5 }], weekend: we0.map(r => ({ time: String(Math.floor(r.min / 60)).padStart(2, '0') + ':' + String(r.min % 60).padStart(2, '0'), temp: r.temp })) });
    ok('week editor: a weekday\'s own plan, all workdays, back to the weekend plan, whole week for all rooms');
  }
  for (const a of ['mock:2', 'mock:6']) { delete app.st.sent[a]; delete app.st.override[a]; }
  await app.poll(); const z2 = app.live.zones.find(x => x.aid === 'mock:2');
  app.st.ring['mock:2'] = [{ at: Date.now() - 5 * 60000, temp: z2.temp + 1.5 }]; app.st.ring['mock:6'] = [];
  await app.windowTick(); await app.poll();
  assert.equal(app.live.zones.find(x => x.aid === 'mock:6').mode, 0); assert.ok(app.st.win['mock:6'] && app.st.win['mock:6'].linked); ok('window seen by one radiator: whole room off');
  await post('/api/window', { aid: 'mock:2' }); await app.scheduleTick(); await app.poll();
  assert.ok(!app.st.win['mock:2'] && !app.st.win['mock:6']); assert.notEqual(app.live.zones.find(x => x.aid === 'mock:6').mode, 0); ok('marked closed: whole room back on');
  await post('/api/rooms', { op: 'rename', id: wz, name: 'Wohnküche' }); await post('/api/rooms', { op: 'move', id: wz, dir: 1 });
  S1 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(S1.zones[1].name, 'Wohnküche'); ok('rename and reorder rooms');
  await post('/api/rooms', { op: 'assign', aid: 'mock:6', room: 'new', name: 'Esszimmer' });
  S1 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(S1.zones.length, 5); assert.ok(S1.zones.some(z => z.name === 'Esszimmer'));
  await post('/api/rooms', { op: 'delete', id: S1.zones.find(z => z.name === 'Esszimmer').roomId });
  S1 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(S1.zones.length, 5); ok('new room, delete room (radiator keeps its own room)');
}
{ // room follows a device on the network
  const S2 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); const rid = S2.devices.find(d => d.aid === 'mock:3').room_id;
  r = await fetch(base + '/api/devrule', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ room: rid, mac: 'b8:27:eb:44:19:02', temp: 24, from: '00:00', to: '24:00' }) }); assert.equal(r.status, 200);
  await new Promise(res => setTimeout(res, 300));
  app.db.prepare("UPDATE zones SET sched_on=1 WHERE aid='mock:3'").run(); app.db.prepare("DELETE FROM blocks WHERE aid='mock:3'").run(); app.db.prepare("INSERT INTO blocks VALUES ('mock:3','work',0,19),('mock:3','weekend',0,19)").run();
  let w = app.wanted('mock:3'); assert.equal(w.temp, 24); assert.equal(w.why, 'device'); ok('device on -> room warm');
  app.db.prepare("UPDATE netdev SET last_seen=? WHERE mac='b8:27:eb:44:19:02'").run(Date.now() - 20 * 60000);
  w = app.wanted('mock:3'); assert.equal(w.temp, 19); ok('device off -> back to schedule');
  await fetch(base + '/api/devrule', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ room: rid, mac: null }) });
}
{ // presence: phones gone -> away temperature; back -> plan
  r = await fetch(base + '/api/presence/phone', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ mac: 'a6:31:8e:20:11:7c', name: 'Anna', on: true }) }); assert.equal(r.status, 200);
  await fetch(base + '/api/presence/scan', { method: 'POST', headers: { cookie } });
  let ps = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(ps.presence.state, 'home'); ok('phone at home');
  app.db.prepare("UPDATE zones SET sched_on=1").run(); app.db.prepare("DELETE FROM blocks").run();
  for (const z of ['mock:2', 'mock:3', 'mock:4', 'mock:5', 'mock:6']) for (const d of ['work', 'weekend']) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(z, d, 0, 21);
  await fetch(base + '/api/demo-presence', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ gone: true }) });
  ps = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(ps.presence.state, 'away');
  for (const k of Object.keys(app.st.override)) delete app.st.override[k];
  await app.poll(); await app.scheduleTick(); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:2').target, 17); ok('nobody home -> 17 degrees');
  await fetch(base + '/api/demo-presence', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ gone: false }) });
  await app.poll(); await app.scheduleTick(); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:2').target, 21); ok('back home -> plan');
  { // rooms on the manufacturer's plan (the default for new customers): away must still lower them, to the client's choice
    const pc = b => fetch(base + '/api/presence/cfg', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
    await pc({ on: true, awayAfter: 20, awayTemp: 16, vacAfter: 24, vacTemp: 12 });
    app.db.prepare("UPDATE zones SET sched_on=0").run(); const mk = app.DRV.mock.rooms;
    mk.find(x => x.aid === 2).target = 21; mk.find(x => x.aid === 2).mode = 3;   // follows tado's own plan
    mk.find(x => x.aid === 3).target = 22.5; mk.find(x => x.aid === 3).mode = 1; // set by hand
    mk.find(x => x.aid === 5).target = 15; mk.find(x => x.aid === 5).mode = 3;   // already below: leave it
    await app.poll();
    await fetch(base + '/api/demo-presence', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ gone: true }) });
    await app.poll(); await app.scheduleTick(); await app.poll();
    const zz = a => app.live.zones.find(z => z.aid === a);
    assert.equal(zz('mock:2').target, 16); assert.equal(zz('mock:3').target, 16); assert.equal(zz('mock:5').target, 15); assert.equal(zz('mock:2').mode, 1);
    assert.equal(app.getS('awayHeld')['mock:2'].mode, 3, 'remembered for after a restart');
    await app.scheduleTick(); await app.poll(); assert.equal(zz('mock:2').target, 16); ok('nobody home: manufacturer-plan rooms lowered to the client\'s 16 degrees, colder rooms left alone');
    const P = app.getS('presence'); P.since = Date.now() - 25 * 3600000; app.setS('presence', P); await app.presTick(true);
    assert.equal(app.getS('presence').state, 'vacation'); await app.scheduleTick(); await app.poll(); assert.equal(zz('mock:2').target, 12); ok('after 24 h away: vacation temperature 12 degrees');
    await fetch(base + '/api/demo-presence', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ gone: false }) });
    await app.poll(); await app.scheduleTick(); await app.poll();
    assert.equal(zz('mock:2').mode, 3, 'back to its own plan'); assert.equal(zz('mock:3').target, 22.5); assert.equal(zz('mock:3').mode, 1, 'hand-set value back');
    assert.deepEqual(app.getS('awayHeld'), {}); ok('someone home: back to the manufacturer plan / the hand-set temperature');
    await pc({ on: true, awayAfter: 20, awayTemp: 17, vacAfter: 24, vacTemp: 15 });
  }
  r = await fetch(base + '/api/energy', { headers: { cookie } }); assert.equal((await r.json()).rooms.length, 5); ok('energy endpoint');
}
r = await fetch(base + '/api/stats?aid=mock:2&range=week', { headers: { cookie } }); assert.equal((await r.json()).buckets.length >= 7, true); ok('stats endpoint');
{ // free and open source: every function, no trial, no licence key
  const st = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.equal(st.license.open, true); assert.equal(st.gifts, false);
  assert.equal((await fetch(base + '/api/energy', { headers: { cookie } })).status, 200);
  assert.equal((await fetch(base + '/api/stats?aid=mock:2&range=week', { headers: { cookie } })).status, 200);
  assert.equal((await fetch(base + '/api/license', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: '{"key":"HL1.x.y"}' })).status, 404); ok('free: all functions, no licence endpoint');
}
{ // zigbee driver against an in-process MQTT broker speaking real MQTT 3.1.1 packets
  const net = await import('node:net'); const mq = require('../app/mqtt.js');
  const clients = new Set(), retained = new Map(); const sent = [];
  const deliver = (topic, payload) => { for (const c of clients) if ([...c.subs].some(f => mq.matches(f, topic))) c.sock.write(mq.publishPacket(topic, payload)); };
  const broker = net.createServer(sock => { const c = { sock, subs: new Set(), rest: Buffer.alloc(0) }; clients.add(c);
    sock.on('data', d => { const [pk, r] = mq.parse(Buffer.concat([c.rest, d])); c.rest = r;
      for (const p of pk) {
        if (p.type === 1) sock.write(Buffer.from([0x20, 2, 0, 0]));
        else if (p.type === 8) { let i = 2; const pid = p.body.subarray(0, 2); while (i < p.body.length) { const l = p.body.readUInt16BE(i); const tp = p.body.subarray(i + 2, i + 2 + l).toString(); i += 3 + l; c.subs.add(tp); for (const [rt, rp] of retained) if (mq.matches(tp, rt)) sock.write(mq.publishPacket(rt, rp)); } sock.write(Buffer.concat([Buffer.from([0x90, 3]), pid, Buffer.from([0])])); }
        else if (p.type === 3) { sent.push([p.topic, JSON.parse(p.payload)]); deliver(p.topic, p.payload); }
      } });
    sock.on('close', () => clients.delete(c)); sock.on('error', () => {}); });
  await new Promise(r => broker.listen(0, '127.0.0.1', r));
  const port = broker.address().port;
  const climate = (sp, modes) => ({ type: 'climate', features: [{ name: 'local_temperature', property: 'local_temperature' }, { name: sp, property: sp, value_min: 5, value_max: 30, value_step: 0.5 }, { name: 'system_mode', property: 'system_mode', values: modes }] });
  retained.set('zigbee2mqtt/bridge/info', JSON.stringify({ version: '2.1.0', permit_join: false }));
  retained.set('zigbee2mqtt/bridge/devices', JSON.stringify([{ type: 'Coordinator', ieee_address: '0x00', friendly_name: 'Coordinator' },
    { type: 'EndDevice', ieee_address: '0xa1', friendly_name: 'Küche', definition: { vendor: 'SONOFF', model: 'TRVZB', exposes: [climate('occupied_heating_setpoint', ['off', 'auto', 'heat']), { type: 'numeric', name: 'battery', property: 'battery' }] } },
    { type: 'EndDevice', ieee_address: '0xb2', friendly_name: 'Flur', definition: { vendor: 'Moes', model: 'BRT-100', exposes: [climate('current_heating_setpoint', []), { type: 'enum', name: 'preset', property: 'preset', values: ['programming', 'manual'] }] } },
    { type: 'EndDevice', ieee_address: '0xd4', friendly_name: 'Thermo', definition: { vendor: 'Aqara', model: 'WSDCGQ11LM', exposes: [{ type: 'numeric', name: 'temperature', property: 'temperature' }, { type: 'numeric', name: 'humidity', property: 'humidity' }] } },
    { type: 'EndDevice', ieee_address: '0xe5', friendly_name: 'Fenster', definition: { vendor: 'Aqara', model: 'MCCGQ11LM', exposes: [{ type: 'binary', name: 'contact', property: 'contact', value_on: false, value_off: true }] } },
    { type: 'EndDevice', ieee_address: '0xf6', friendly_name: 'Bosch', definition: { vendor: 'Bosch', model: 'BTH-RA', exposes: [climate('occupied_heating_setpoint', ['heat']), { type: 'binary', name: 'child_lock', property: 'child_lock', value_on: 'LOCK', value_off: 'UNLOCK' }, { type: 'numeric', name: 'remote_temperature', property: 'remote_temperature' }] } },
    { type: 'EndDevice', ieee_address: '0xc3', friendly_name: 'Lampe', definition: { vendor: 'IKEA', model: 'LED', exposes: [{ type: 'light' }] } },
    { type: 'Router', ieee_address: '0xc4', friendly_name: 'Stehlampe', definition: { vendor: 'IKEA', model: 'LED2', exposes: [{ type: 'light', features: [{ name: 'state', property: 'state', value_on: 'ON', value_off: 'OFF' }, { name: 'brightness', property: 'brightness', value_max: 254 }] }] } },
    { type: 'Router', ieee_address: '0xc5', friendly_name: 'Steckdose', definition: { vendor: 'Nous', model: 'A1Z', exposes: [{ type: 'switch', features: [{ name: 'state', property: 'state', value_on: 'ON', value_off: 'OFF' }] }, { type: 'numeric', name: 'power', property: 'power' }] } },
    { type: 'EndDevice', ieee_address: '0xc6', friendly_name: 'Rauchmelder', definition: { vendor: 'Heiman', model: 'HS1SA', exposes: [{ type: 'binary', name: 'smoke', property: 'smoke' }, { type: 'numeric', name: 'battery', property: 'battery' }] } },
    { type: 'EndDevice', ieee_address: '0xc7', friendly_name: 'Gasmelder', definition: { vendor: 'Heiman', model: 'HS1CG', exposes: [{ type: 'binary', name: 'gas', property: 'gas' }] } }]));
  const zb = require('../app/drivers/zigbee.js').create('mqtt://127.0.0.1:' + port);
  for (let i = 0; i < 50 && !zb.info().connected; i++) await new Promise(r => setTimeout(r, 20));
  await new Promise(r => setTimeout(r, 100));
  deliver('zigbee2mqtt/Küche', JSON.stringify({ local_temperature: 19.5, occupied_heating_setpoint: 21, system_mode: 'heat', running_state: 'heat', battery: 12 }));
  deliver('zigbee2mqtt/Flur', JSON.stringify({ local_temperature: 18, current_heating_setpoint: 17, preset: 'programming' }));
  deliver('zigbee2mqtt/Thermo', JSON.stringify({ temperature: 20.4, humidity: 51 })); deliver('zigbee2mqtt/Fenster', JSON.stringify({ contact: false, battery: 90 }));
  deliver('zigbee2mqtt/Bosch', JSON.stringify({ local_temperature: 22, occupied_heating_setpoint: 20, system_mode: 'heat' }));
  await new Promise(r => setTimeout(r, 100));
  const sn = await zb.sensors(); assert.equal(sn.length, 2); assert.equal(sn.find(x => x.id === '0xd4').temp, 20.4); assert.equal(sn.find(x => x.id === '0xe5').contact, false); ok('zigbee: room thermometer and window contact read');
  await zb.lock('0xf6', true); await zb.extTemp('0xf6', 20.44); assert.deepEqual(zb.caps('0xf6'), { lock: true, ext: true }); assert.deepEqual(zb.caps('0xa1'), { lock: false, ext: false });
  await new Promise(r => setTimeout(r, 100));
  assert.ok(sent.some(x => x[0] === 'zigbee2mqtt/Bosch/set' && x[1].child_lock === 'LOCK')); assert.ok(sent.some(x => x[0] === 'zigbee2mqtt/Bosch/set' && x[1].remote_temperature === 20.4)); ok('zigbee: child lock and external room temperature sent');
  let st = await zb.status(); assert.equal(st.zones.length, 3, JSON.stringify(st));
  const k = st.zones.find(z => z.aid === '0xa1'); assert.equal(k.temp, 19.5); assert.equal(k.target, 21); assert.equal(k.heating, 1); assert.equal(k.batteryLow, true); assert.equal(k.mode, 1); ok('zigbee: thermostats found from exposes, light ignored');
  await zb.set('0xa1', 22.3, 1); await zb.set('0xb2', 20, 0); await zb.pair(); await new Promise(r => setTimeout(r, 100));
  const find = t => sent.filter(x => x[0] === t).pop()[1];
  assert.deepEqual(find('zigbee2mqtt/Küche/set'), { occupied_heating_setpoint: 22.5, system_mode: 'heat' });
  assert.deepEqual(find('zigbee2mqtt/Flur/set'), { current_heating_setpoint: 5, preset: 'manual' });
  assert.deepEqual(find('zigbee2mqtt/bridge/request/permit_join'), { time: 240 }); ok('zigbee: set temperature, off without off-mode, manual preset, permit join (z2m 2.x)');
  deliver('zigbee2mqtt/Stehlampe', JSON.stringify({ state: 'ON', brightness: 127 })); deliver('zigbee2mqtt/Steckdose', JSON.stringify({ state: 'OFF', power: 0 })); deliver('zigbee2mqtt/Rauchmelder', JSON.stringify({ smoke: true, battery: 15 })); deliver('zigbee2mqtt/Gasmelder', JSON.stringify({ gas: true }));
  await new Promise(r => setTimeout(r, 100));
  const th = await zb.things(); const byK = k => th.find(x => x.kind === k);
  assert.equal(byK('light').values.brightness, 50); assert.deepEqual(byK('light').writable, ['on', 'brightness']); assert.equal(byK('outlet').values.on, false); assert.equal(byK('smoke').values.smoke, true); assert.equal(byK('smoke').values.battery, 15); assert.equal(byK('gas').values.gas, true); assert.equal(byK('gas').name, 'Gasmelder');
  assert.equal(byK('contact').values.contact, 1, 'window contact open (z2m contact:false)'); assert.ok(!th.some(x => x.name === 'Lampe'), 'light without state feature skipped');
  await zb.thing('0xc5:sw', 'on', true); await zb.thing('0xc4:sw', 'brightness', 100); await new Promise(r => setTimeout(r, 100));
  assert.deepEqual(find('zigbee2mqtt/Steckdose/set'), { state: 'ON' }); assert.deepEqual(find('zigbee2mqtt/Stehlampe/set'), { state: 'ON', brightness: 254 });
  await assert.rejects(zb.thing('0xc6:smoke', 'on', true)); ok('zigbee: lights, plugs, smoke and gas detectors and door contact on the devices page, switched via MQTT');
  { // Home Assistant bridge: discovery config + state, a setpoint from HA comes back
    const got = []; const rooms = [{ aid: 'mock:2', name: 'Wohnzimmer', temp: 20.5, target: 21, off: false, heating: true, humidity: 45 }];
    const ha = require('../app/habridge.js').create('mqtt://127.0.0.1:' + port, { rooms: () => rooms, setRoom: async (aid, v) => got.push([aid, v]) });
    for (let i = 0; i < 50 && !ha.info().connected; i++) await new Promise(r => setTimeout(r, 20));
    await new Promise(r => setTimeout(r, 50)); ha.sync(); await new Promise(r => setTimeout(r, 100));
    const cfg = sent.find(x => x[0] === 'homeassistant/climate/heizlokal_mock_2/config'); assert.ok(cfg); assert.equal(cfg[1].temperature_command_topic, 'heizlokal/mock_2/set');
    assert.deepEqual(sent.find(x => x[0] === 'heizlokal/mock_2/state')[1], { temp: 20.5, target: 21, hum: 45, mode: 'heat', action: 'heating' });
    deliver('heizlokal/mock_2/set', '22.5'); await new Promise(r => setTimeout(r, 100)); assert.deepEqual(got, [['mock:2', 22.5]]);
    ha.close(); ok('Home Assistant bridge: discovery, state, setpoint from HA');
  }
  zb.close(); broker.close(); for (const c of clients) c.sock.destroy();
}
{ // web push: encryption round trip as the browser would decrypt it, VAPID signature, subscription stored
  const pl = require('../app/push.js'); const crypto = await import('node:crypto');
  const ua = crypto.createECDH('prime256v1'); ua.generateKeys(); const auth = crypto.randomBytes(16).toString('base64url');
  const sub = { endpoint: 'https://push.example.com/abc', keys: { p256dh: ua.getPublicKey().toString('base64url'), auth } };
  const body = pl.encrypt(sub, JSON.stringify({ title: 'Bad', body: 'Fenster offen' }));
  assert.equal(JSON.parse(pl.decrypt(body, ua, auth)).body, 'Fenster offen'); ok('push message encrypted for the browser (RFC 8291)');
  const keys = pl.vapidKeys(); const h = pl.vapidHeader(sub.endpoint, keys, 'https://heizlokal.de');
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(h); const [hd, pd, sg] = jwt.split('.');
  const pub = Buffer.from(k, 'base64url'); const key = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') }, format: 'jwk' });
  assert.ok(crypto.verify('sha256', Buffer.from(hd + '.' + pd), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sg, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(pd, 'base64url')).aud, 'https://push.example.com'); ok('VAPID token signed (RFC 8292)');
  const post = b => fetch(base + '/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  assert.equal((await post({ sub, topics: ['window', 'nonsense'] })).status, 200);
  const g = await (await fetch(base + '/api/push?endpoint=' + encodeURIComponent(sub.endpoint), { headers: { cookie } })).json();
  assert.equal(g.subscribed, true); assert.deepEqual(g.mine, ['window']); assert.equal(g.key.length, 87); ok('subscription with topics stored');
  assert.equal((await post({ sub: { endpoint: 'http://evil/x', keys: sub.keys } })).status, 400); ok('non-https endpoint refused');
  await post({ op: 'off', sub }); assert.equal(app.db.prepare('SELECT COUNT(*) n FROM push_subs').get().n, 0);
  const w = await (await fetch(base + '/api/weekly', { headers: { cookie } })).json(); assert.ok(Array.isArray(w.rooms) && typeof w.hours === 'number'); ok('weekly report');
  { // counted as a difference: early in the morning the real preheat may count 'early' itself while the test runs (06:20 on 2026-12-30)
    const r0 = await (await fetch(base + '/api/review', { headers: { cookie } })).json(); const a0 = r0.acts || {};
    app.smartCount('early'); app.smartCount('early'); app.smartCount('away'); app.smartCount('plan');
    const r = await (await fetch(base + '/api/review', { headers: { cookie } })).json();
    assert.ok(r.acts.early - (a0.early || 0) >= 2); assert.equal(r.acts.away - (a0.away || 0), 1); assert.ok(!('plan' in r.acts)); assert.ok(typeof r.hours === 'number');
    ok('weekly review: counts what Home did by itself'); }
  { const post = (u, b) => fetch(base + u, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    const today = new Date(); const wasWe = app.dayType(today) === 'weekend';
    assert.equal((await post('/api/day-home', { on: true })).status, 200); assert.equal(app.dayType(today), 'weekend');
    await post('/api/day-home', { on: false }); assert.equal(app.dayType(today) === 'weekend', wasWe);
    ok('at home today: one tap, heated like a weekend day'); }
  { const post = (u, b) => fetch(base + u, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    assert.equal((await fetch(base + '/api/widget?k=x')).status, 404, 'no key yet');
    await post('/api/widget-key', { op: 'new' }); const K = await (await fetch(base + '/api/widget-key', { headers: { cookie } })).json(); assert.match(K.key, /^[0-9a-f]{32}$/);
    const w = await (await fetch(base + '/api/widget?k=' + K.key)).json(); assert.ok(Array.isArray(w.rooms) && w.rooms.length && 'house' in w, JSON.stringify(w).slice(0, 200));
    assert.equal((await fetch(base + '/api/widget?k=' + K.key.replace(/.$/, c => c === '0' ? '1' : '0'))).status, 404, 'wrong key');
    await post('/api/widget-key', { op: 'off' }); assert.equal((await fetch(base + '/api/widget?k=' + K.key)).status, 404, 'off');
    ok('iPhone widget: secret read-only link, wrong or old key refused'); }
  { const c0 = app.getS('care', {}), p0 = app.getS('dynPrices', null); const t0 = Math.floor(Date.now() / 3600000) * 3600;
    app.setS('care', { ...c0, dyn: true }); app.setS('dynPrices', { at: Date.now(), s: Array.from({ length: 96 }, (_, i) => t0 + i * 900), p: Array.from({ length: 96 }, (_, i) => 50 + 40 * Math.sin(i / 96 * 2 * Math.PI)) });
    const d = await (await fetch(base + '/api/dyn', { headers: { cookie } })).json();
    assert.equal(d.hours.length, 24); assert.ok(d.hours.some(h => h.level === 'cheap') && d.hours.some(h => h.level === 'dear'));
    app.setS('care', c0); app.setS('dynPrices', p0); ok('dynamic tariff: next 24 h hourly with cheap and dear hours'); }
  { // learning from hand changes: 3 workdays around 18:00 at 22.5 -> proposal; apply changes the plan; no -> gone
    const post = (u, b) => fetch(base + u, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify(b) });
    const aid = 'mock:2'; const before = await (await fetch(base + '/api/plan?aid=' + aid, { headers: { cookie } })).json();
    const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    await post('/api/plan', { aid, work: [{ time: '06:00', temp: 21 }, { time: '22:00', temp: 18 }], weekend: before.weekend.map(r => ({ time: hm(r.min), temp: r.temp })) });
    app.setS('manualLog', []); const days = []; for (let d = 1; days.length < 3 && d < 20; d++) { const x = new Date(Date.now() - d * 86400000); if (x.getDay() >= 1 && x.getDay() <= 5) days.push(x); }
    days.forEach((x, i) => { x.setHours(18, i * 10, 0, 0); app.manualLog(aid, 22.5, x); });
    const L = await (await fetch(base + '/api/learn', { headers: { cookie } })).json();
    assert.equal(L.list.length, 1, JSON.stringify(L)); assert.equal(L.list[0].temp, 22.5); assert.equal(L.list[0].min, 18 * 60 + 15); assert.equal(L.list[0].day, 'work');
    assert.equal((await post('/api/learn', { op: 'yes', id: L.list[0].id })).status, 200);
    const after = await (await fetch(base + '/api/plan?aid=' + aid, { headers: { cookie } })).json();
    assert.deepEqual(after.work.filter(r => r.min > 0).map(r => [r.min, r.temp]), [[360, 21], [1095, 22.5], [1320, 18]], JSON.stringify(after.work));
    assert.equal((await (await fetch(base + '/api/learn', { headers: { cookie } })).json()).list.length, 0, 'plan already says so');
    assert.deepEqual(app.learnRows([{ min: 1080, temp: 21 }], 1095, 22), [{ min: 1080, temp: 22 }]);
    await post('/api/plan', { aid, work: before.work.map(r => ({ time: hm(r.min), temp: r.temp })), weekend: before.weekend.map(r => ({ time: hm(r.min), temp: r.temp })) }); app.setS('manualLog', []);
    ok('learning from hand changes: proposal after 3 days, applied to the plan on yes'); }
  { const h = await (await fetch(base + '/api/check', { headers: { cookie } })).json(); assert.ok(Array.isArray(h.list) && h.push === true); ok('device check API'); }
}
{ // family account: may set temperatures, may not change schedules or settings
  const post = (u, b, c = cookie) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: c }, body: JSON.stringify(b) });
  assert.equal((await post('/api/users', { op: 'add', name: 'Kind', pass: 'kurz' })).status, 400);
  assert.equal((await post('/api/users', { op: 'add', name: 'Kind', pass: 'familie123' })).status, 200);
  r = await post('/api/login', { name: 'Kind', pass: 'familie123' }, ''); assert.equal(r.status, 200); const fc = r.headers.get('set-cookie').split(';')[0];
  const fs2 = await (await fetch(base + '/api/state', { headers: { cookie: fc } })).json(); assert.equal(fs2.role, 'family');
  assert.equal((await post('/api/set', { aid: 'mock:3', target: 20 }, fc)).status, 200);
  assert.equal((await post('/api/plan', { aid: 'mock:3', work: [{ time: '00:00', temp: 18 }] }, fc)).status, 403);
  assert.equal((await post('/api/settings', { lang: 'en' }, fc)).status, 403);
  assert.equal((await post('/api/users', { op: 'add', name: 'X', pass: 'xxxxxxxx1' }, fc)).status, 403);
  assert.equal((await fetch(base + '/api/users', { headers: { cookie: fc } })).status, 403); ok('family: temperatures yes, schedules/settings/users no');
  assert.equal((await post('/api/things', { kind: 'camera', cfg: { mode: 'snapshot', url: 'http://127.0.0.1:9/x' } }, fc)).status, 403);
  { const tj = await (await fetch(base + '/api/things', { headers: { cookie: fc } })).json(); assert.equal(tj.admin, false); assert.ok(tj.things.every(x => x.cfg === undefined)); ok('family: sees cameras, cannot add or read their settings'); }
  const id = (await (await fetch(base + '/api/users', { headers: { cookie } })).json()).users.find(u => u.name === 'Kind').id;
  assert.equal((await post('/api/users', { op: 'add', name: 'Voll', pass: 'familie123', full: true })).status, 200);
  r = await post('/api/login', { name: 'Voll', pass: 'familie123' }, ''); const vc = r.headers.get('set-cookie').split(';')[0];
  assert.equal((await post('/api/settings', { earlyStart: true }, vc)).status, 200);
  assert.equal((await post('/api/plan', { aid: 'mock:3', work: [{ time: '00:00', temp: 18 }] }, vc)).status !== 403, true);
  assert.equal((await post('/api/users', { op: 'add', name: 'X2', pass: 'xxxxxxxx1' }, vc)).status, 403);
  assert.equal((await fetch(base + '/api/users', { headers: { cookie: vc } })).status, 403); ok('full family access: settings and plans yes, invitations no');
  const vid = (await (await fetch(base + '/api/users', { headers: { cookie } })).json()).users.find(u => u.name === 'Voll').id;
  await post('/api/users', { op: 'role', id: vid, full: false }); assert.equal((await post('/api/settings', { earlyStart: true }, vc)).status, 403); ok('switch to temperatures only');
  await post('/api/users', { op: 'del', id: vid });
  for (let i = 1; i <= 9; i++) assert.equal((await post('/api/users', { op: 'add', name: 'A' + i, pass: 'familie123' })).status, 200);
  assert.equal((await post('/api/users', { op: 'add', name: 'A10', pass: 'familie123' })).status, 409); ok('max 10 family logins');
  { await post('/api/care', { humMin: 45, humMax: 55, humMould: 50 }); const hs = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.deepEqual(hs.hum, { min: 45, max: 55, mould: 60 }); await post('/api/care', { humMin: 40, humMax: 60, humMould: 70 }); ok('humidity range setting'); }
  { const dr = await (await post('/api/doctor', {})).json(); assert.ok(dr.at > 0 && Array.isArray(dr.checks) && dr.checks.some(c => c.code === 'db' && c.ok)); ok('self-check runs'); }
  { const nr = await (await fetch(base + '/api/network', { headers: { cookie } })).json(); assert.ok(Array.isArray(nr.devices) && Array.isArray(nr.homekit)); ok('network list'); }
  { // forgot password: code only works once, 5 tries, family password by the main user
    const logs = []; const ol = console.log; console.log = (...a) => { logs.push(a.join(' ')); };
    assert.equal((await post('/api/forgot', { name: 'A1' })).status, 200); console.log = ol;
    const code = (logs.join('\n').match(/code for "A1": (\d{6})/) || [])[1]; assert.ok(code);
    assert.equal((await post('/api/forgot/reset', { name: 'A1', code: code === '000000' ? '000001' : '000000', pass: 'neuespasswort' })).status, 400);
    const rr = await post('/api/forgot/reset', { name: 'A1', code, pass: 'neuespasswort' }); assert.equal(rr.status, 200);
    assert.equal((await post('/api/forgot/reset', { name: 'A1', code, pass: 'anderes12345' })).status, 400);
    assert.equal((await post('/api/forgot', { name: 'gibtsnicht' })).status, 200);
    const a2 = (await (await fetch(base + '/api/users', { headers: { cookie } })).json()).users.find(u => u.name === 'A2').id;
    assert.equal((await post('/api/users', { op: 'pass', id: a2, pass: 'kurz' })).status, 400);
    assert.equal((await post('/api/users', { op: 'pass', id: a2, pass: 'neuesfam123' })).status, 200);
    assert.equal((await post('/api/login', { name: 'A2', pass: 'neuesfam123' }, '')).status, 200); ok('forgot password code + family password by main user');
  }
  await post('/api/users', { op: 'del', id }); assert.equal((await fetch(base + '/api/state', { headers: { cookie: fc } })).status, 401); ok('family member removed, session gone');
}
{ const ic = require('../app/ics.js');
  const txt = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261224\r\nDTEND;VALUE=DATE:20261228\r\nSUMMARY:Urlaub Rumä\r\n nien\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART:20261210T090000Z\r\nDTEND:20261210T100000Z\r\nSUMMARY:Zahnarzt\r\nEND:VEVENT\r\nEND:VCALENDAR';
  const ev = ic.parse(txt); assert.equal(ev.length, 1); assert.equal(ev[0].title, 'Urlaub Rumänien'); assert.equal(new Date(ev[0].from).getDate(), 24); ok('calendar holidays (ICS, folded lines, all-day)'); }
{ const en = require('../app/energy.js');
  const m = en.money({ price: 0.12, kwhYear: 10000 }, [{ aid: 'a', heatH: 30, dd: 300, savingPct: 10 }, { aid: 'b', heatH: 10, dd: 300, savingPct: 0 }]);
  assert.equal(m.costYear, 1200); assert.equal(m.rooms[0].costYear, 900); assert.equal(m.saveYear, 90);
  assert.ok(Math.abs(m.kwhPerHour - 10000 / (40 * 3600 / 300)) < 1e-9);
  assert.equal(en.money({ price: 0.1, area: 100 }, [{ aid: 'a', heatH: 0, dd: 0 }]).costYear, 1300);
  const ma = en.money({ price: 0.12, kwhYear: 7000, area: 70 }, [{ aid: 'a', heatH: 10, dd: 300, insulation: 'mid' }]); assert.equal(ma.perM2, 100); assert.equal(ma.cls, 'D'); assert.equal(ma.eurM2Month, 1);
  assert.equal(en.money({ price: 0.1, area: 100 }, [{ aid: 'a', heatH: 0, dd: 0, insulation: 'good' }]).kwhYear, 7000);
  assert.equal(en.money({ price: 0.3, area: 90, fuel: 'heatpump' }, [{ aid: 'a', heatH: 0, dd: 0, insulation: 'mid' }]).kwhYear, 3600);
  assert.equal(en.energyClass(29), 'A+'); assert.equal(en.energyClass(260), 'H');
  assert.equal(en.money(null, []), null);
  const pr = require('../app/prices.js');
  let ef = pr.effective({ fuel: 'oil', auto: true, kwhYear: 1000 }, null); assert.equal(ef.kwhYear, 10000); assert.ok(Math.abs(ef.price - pr.builtin().prices.oil / 10) < 1e-9); assert.equal(ef.unit, 'l');
  ef = pr.effective({ fuel: 'gas', price: 0.2 }, { year: 2099, prices: { gas: 0.5 } }); assert.equal(ef.price, 0.2);
  ef = pr.effective({ fuel: 'gas', auto: true }, { year: 2099, updated: '2099-01-02', prices: { gas: 0.33 } }); assert.equal(ef.price, 0.33); assert.equal(ef.std.source, 'live');
  assert.equal(pr.clean({ prices: { gas: 99, oil: 1.1 } }).prices.gas, undefined); assert.equal(pr.clean({ prices: { gas: 'x' } }), null);
  ok('standard prices: oil in litres, own price wins, live list, bad values rejected'); ok('money: yearly cost, saving per room, area estimate');
  r = await fetch(base + '/api/tariff', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ fuel: 'gas', price: '0,12', kwhYear: '12000' }) }); assert.equal(r.status, 200);
  const E = await (await fetch(base + '/api/energy', { headers: { cookie } })).json(); assert.ok(E.money && E.money.costYear > 0); assert.equal(E.tariff.price, 0.12);
  r = await fetch(base + '/api/tariff', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ fuel: 'oil', auto: true, kwhYear: '1200', area: '80' }) }); assert.equal(r.status, 200);
  const E2 = await (await fetch(base + '/api/energy', { headers: { cookie } })).json(); assert.equal(E2.eff.unit, 'l'); assert.equal(E2.money.kwhYear, 12000); assert.equal(E2.money.perM2, 150);
  r = await fetch(base + '/api/tariff', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ fuel: 'gas', auto: false, price: '' }) }); assert.equal(r.status, 400);
  const W = await (await fetch(base + '/api/weekly', { headers: { cookie } })).json(); assert.ok(W.eur && W.eur.now >= 0); ok('tariff saved, energy + weekly in euros'); }
{ const c = await (await fetch(base + '/api/changelog')).json(); assert.equal(c.version, require('../package.json').version); assert.equal(c.entries[0].v, c.version, 'changelog has an entry for this version');
  for (const e of c.entries) for (const l of ['de', 'en', 'ro']) assert.ok(e[l] && e[l].length, e.v + ' ' + l); ok('changelog: current version first, all 3 languages'); }
{ const L1 = await (await fetch(base + '/api/log?lang=ro', { headers: { cookie } })).json(); const L2 = await (await fetch(base + '/api/log?lang=de', { headers: { cookie } })).json();
  assert.ok(L1.rows.length && !L1.rows.some(r => String(r.msg).includes('\u0001'))); assert.notEqual(JSON.stringify(L1.rows.map(r => r.msg)), JSON.stringify(L2.rows.map(r => r.msg))); ok('log in the reader\'s language'); }
{ const { roomTr } = require('../public/rooms-i18n.js');
  assert.equal(roomTr('Sufragerie', 'de'), 'Wohnzimmer'); assert.equal(roomTr('tado Birou', 'en'), 'tado Office'); assert.equal(roomTr('Heizkörper Wand', 'ro'), 'Calorifer perete');
  assert.equal(roomTr('Melindas Zimmer', 'ro'), 'Melindas Zimmer'); assert.equal(roomTr('Birourile', 'de'), 'Birourile'); assert.equal(roomTr('Küche', 'ro'), 'Bucatarie'); ok('room names in the reader\'s language, own names unchanged'); }
{ // care: limits, frost floor, boost, summer, heating failure
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const S3 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); const rid = S3.devices.find(d => d.aid === 'mock:3').room_id;
  assert.equal((await post('/api/limits', { room: rid, min: 18, max: 21, lock: true })).status, 200);
  await post('/api/set', { aid: 'mock:3', target: 25 }); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:3').target, 21);
  await post('/api/set', { aid: 'mock:3', target: 10 }); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === 'mock:3').target, 18); ok('room min/max clamp manual changes');
  app.db.prepare("UPDATE zones SET sched_on=1 WHERE aid='mock:3'").run(); app.db.prepare("DELETE FROM blocks WHERE aid='mock:3'").run(); app.db.prepare("INSERT INTO blocks VALUES ('mock:3','work',0,24),('mock:3','weekend',0,24)").run();
  assert.equal(app.wanted('mock:3').temp, 21); ok('schedule capped by the room maximum');
  assert.equal((await post('/api/limits', { room: rid, min: null, max: null, lock: false })).status, 200);
  app.db.prepare("DELETE FROM blocks WHERE aid='mock:3'").run(); app.db.prepare("INSERT INTO blocks VALUES ('mock:3','work',0,5),('mock:3','weekend',0,5)").run();
  assert.equal(app.wanted('mock:3').temp, 7); assert.equal(app.wanted('mock:3').why, 'frost'); ok('frost floor 7°');
  const now = Date.now(); const ins = app.db.prepare("INSERT INTO samples (aid, at, temp) VALUES ('out', ?, ?)");
  for (let i = 0; i < 12; i++) ins.run(now - i * 3600000, 20);
  app.db.prepare("DELETE FROM blocks WHERE aid='mock:3'").run(); app.db.prepare("INSERT INTO blocks VALUES ('mock:3','work',0,21),('mock:3','weekend',0,21)").run();
  assert.equal(app.wanted('mock:3').why, 'summer'); assert.equal(app.wanted('mock:3').temp, 7); ok('summer mode when it is warm outside');
  app.db.prepare("DELETE FROM samples WHERE aid='out' AND at > ?").run(now - 13 * 3600000);
  app.db.prepare("UPDATE zones SET sched_on=0 WHERE aid='mock:3'").run();
  assert.equal((await post('/api/boost', { aid: 'mock:3', minutes: 5 })).status, 200); await app.poll();
  assert.equal(app.live.zones.find(z => z.aid === 'mock:3').target, 25); assert.ok(app.st.boost['mock:3']);
  app.st.boost['mock:3'].until = 0; await app.scheduleTick(); await app.poll(); assert.ok(!app.st.boost['mock:3']); assert.notEqual(app.live.zones.find(z => z.aid === 'mock:3').target, 25); ok('boost and back');
  { const c0 = await (await fetch(base + '/api/care', { headers: { cookie } })).json(); assert.equal(c0.quietFrom, 22); assert.equal(c0.boostMin, 30);
    assert.equal((await post('/api/care', { quietFrom: 23, quietTo: 5, boostMin: 60 })).status, 200);
    const c1 = await (await fetch(base + '/api/care', { headers: { cookie } })).json(); assert.equal(c1.quietFrom, 23); assert.equal(c1.quietTo, 5); assert.equal(c1.boostMin, 60);
    await post('/api/boost', { aid: 'mock:3' }); const left = (app.st.boost['mock:3'].until - Date.now()) / 60000; assert.ok(left > 58 && left <= 60, 'boost ' + left);
    app.st.boost['mock:3'].until = 0; await app.scheduleTick(); await app.poll(); await post('/api/care', { quietFrom: 22, quietTo: 6, boostMin: 30 }); ok('night quiet hours and boost length are settings');
    await post('/api/care', { exDay: 2, exHour: 7, weekDay: 0, weekHour: 18 }); const c2 = await (await fetch(base + '/api/care', { headers: { cookie } })).json();
    assert.deepEqual([c2.exDay, c2.exHour, c2.weekDay, c2.weekHour], [2, 7, 0, 18]); await post('/api/care', { exDay: 4, exHour: 11, weekDay: 1, weekHour: 9 }); ok('valve exercise and weekly report: day and hour are settings'); }
  const z = { aid: 'mock:3', temp: 17, target: 21, mode: 1 }; app.failCheck(z); app.st.fail['mock:3'].since -= 3 * 3600000; app.failCheck(z); assert.ok(app.st.fail['mock:3'].alerted); ok('heating failure detected after 2 hours');
  { // room sensor: temperature from the thermometer, offset calibration for thermostats without an external input
    await post('/api/sensors', { room: rid, temp: 'mock:s1', contacts: [] }); await app.poll();
    const zz = app.live.zones.find(x => x.aid === 'mock:3'); assert.equal(zz.sensor, 'Thermometer Wohnzimmer'); assert.ok(zz.trvTemp != null);
    const want = Math.round((zz.trvTemp - zz.temp) * 2) / 2; await app.calTick(); assert.equal(app.st.off['mock:3'] || 0, Math.abs(want) >= 0.5 ? want : 0);
    await app.poll(); const z2 = app.live.zones.find(x => x.aid === 'mock:3'); assert.equal(z2.target, zz.target); ok('room sensor replaces the thermostat temperature, offset calibration');
    const H = await (await fetch(base + '/api/health', { headers: { cookie } })).json(); assert.ok(H.devices.some(d => d.kind === 'sensor')); assert.ok(H.devices.some(d => d.kind === 'trv' && d.trvTemp != null)); ok('device health list');
    await post('/api/sensors', { room: rid, temp: null, contacts: ['mock:s2'] }); await app.poll(); await app.calTick(); assert.ok(!app.st.off['mock:3']);
    delete app.st.win['mock:3']; app.DRV.mock.sens.contactOpen = true; await app.poll(); await app.windowTick(); assert.ok(!app.st.win['mock:3']);
    app.st.cOpen['mock:3'] -= 31000; await app.windowTick(); assert.ok(app.st.win['mock:3'] && app.st.win['mock:3'].contact);
    app.DRV.mock.sens.contactOpen = false; await app.poll(); await app.windowTick(); assert.ok(!app.st.win['mock:3']); ok('window contact: off after 30 s, back when closed');
    await post('/api/sensors', { room: rid, temp: null, contacts: [] });
    const zs = { aid: 'mock:3', temp: 22.5, target: 21, mode: 1, heating: 1 }; app.stuckCheck(zs); app.st.stuck['mock:3'].since -= 2 * 3600000; app.stuckCheck(zs); assert.ok(app.st.stuck['mock:3'].alerted); delete app.st.stuck['mock:3']; ok('valve that does not close detected');
  }
  { const en = require('../app/energy.js');
    const b = en.balance([{ name: 'A', rate: 1.5, learned: true, k: 0.05 }, { name: 'B', rate: 1.4, learned: true, k: 0.05 }, { name: 'C', rate: 0.3, learned: true, k: 0.08 }, { name: 'D', rate: 4, learned: true, k: 0.03 }, { name: 'E', rate: 1.5, learned: false, k: null }]);
    assert.equal(b.ready, true); assert.equal(b.rooms[2].verdict, 'low'); assert.equal(b.rooms[3].verdict, 'high'); assert.equal(b.rooms[0].verdict, 'ok'); assert.equal(b.rooms[4].verdict, null);
    assert.equal(en.balance([{ name: 'A', rate: 1, learned: true, k: null }]).ready, false); ok('balance check: under-/oversupplied radiators');
    const H = await fetch(base + '/api/balance?format=html&lang=de', { headers: { cookie } }); assert.equal(H.status, 200); assert.match(await H.text(), /Abgleich-Check/); ok('installer report page');
    { // radiator balancing assistant (0.102.0): note a valve change, before/after warm-up, wait 3 days, next room
      const t0 = Date.now() - 10 * 86400000, ins = app.db.prepare('INSERT INTO samples (aid, at, temp, heating) VALUES (?,?,?,?)');
      for (let d = 0; d < 10; d++) for (let q = 0; q < 4; q++) ins.run('mock:3', t0 + d * 86400000 + q * 1200000, 18 + q * (d < 5 ? 0.3 : 0.6), 1);
      const at = t0 + 5 * 86400000 - 60000;
      assert.equal((await post('/api/balance/step', { aid: 'mock:3', note: '' })).status, 400);
      assert.equal((await post('/api/balance/step', { aid: 'mock:3', note: 'Voreinstellung 4 auf 5' })).status, 200);
      app.db.prepare('UPDATE bal_steps SET at=? WHERE aid=?').run(at, 'mock:3');
      let bb = await (await fetch(base + '/api/balance', { headers: { cookie } })).json(); const st = bb.rooms.find(r => r.aid === 'mock:3').steps[0];
      assert.equal(st.note, 'Voreinstellung 4 auf 5'); assert.ok(st.before.rate > 0.8 && st.before.rate < 1, JSON.stringify(st)); assert.ok(st.after.rate > 1.7 && st.after.rate < 1.9, JSON.stringify(st));
      assert.ok(!bb.next || !bb.next.wait, 'old change: no waiting');
      app.db.prepare('UPDATE bal_steps SET at=? WHERE aid=?').run(Date.now() - 3600000, 'mock:3');
      bb = await (await fetch(base + '/api/balance', { headers: { cookie } })).json(); assert.ok(bb.next && bb.next.wait > Date.now(), 'just changed: wait');
      assert.equal((await post('/api/balance/step', { del: st.id })).status, 200); app.db.prepare("DELETE FROM samples WHERE aid='mock:3' AND at >= ? AND at < ?").run(t0, t0 + 10 * 86400000);
      ok('radiator balancing: valve change noted, warm-up before and after, wait 3 days after a change');
    }
    app.db.prepare("UPDATE zones SET sched_on=1 WHERE aid='mock:3'").run(); app.db.prepare("DELETE FROM blocks WHERE aid='mock:3'").run(); app.db.prepare("INSERT INTO blocks VALUES ('mock:3','work',0,16),('mock:3','work',360,21),('mock:3','weekend',0,16),('mock:3','weekend',360,21)").run();
    const h = new Date(); h.setHours(2, 0, 0, 0); assert.equal(app.wanted('mock:3', h).temp, 16);
    await post('/api/care', { hp: true }); assert.equal(app.wanted('mock:3', h).temp, 19); assert.equal(app.wanted('mock:3', h).why, 'hp'); await post('/api/care', { hp: false });
    { const t0 = Math.floor(h.getTime() / 1000) - 600; const S2 = [], P2 = []; for (let i = 0; i < 96; i++) { S2.push(t0 + i * 900); P2.push(i < 4 ? 20 : 100 + i); }
      app.setS('dynPrices', { at: Date.now(), s: S2, p: P2 }); await post('/api/care', { dyn: true });
      assert.equal(app.wanted('mock:3', h).why, 'cheap'); assert.equal(app.wanted('mock:3', h).temp, 17);
      P2.fill(300, 0, 4); app.setS('dynPrices', { at: Date.now(), s: S2, p: P2 }); assert.equal(app.wanted('mock:3', h).why, 'dear'); assert.equal(app.wanted('mock:3', h).temp, 15);
      await post('/api/care', { dyn: false }); assert.equal(app.wanted('mock:3', h).temp, 16); ok('dynamic tariff: +1° when cheap, -1° when dear'); }
    app.db.prepare("UPDATE zones SET sched_on=0 WHERE aid='mock:3'").run(); ok('heat pump mode: shallow setback');
  }
  { const g = await (await fetch(base + '/api/geo', { headers: { cookie } })).json(); assert.ok(g.key.length >= 20);
    assert.equal((await fetch(base + '/hook/geo?k=wrong-key-wrong-key-123&s=away')).status, 404);
    assert.equal((await fetch(base + '/hook/geo?k=' + g.key + '&s=away')).status, 200); assert.equal(app.getS('away').by, 'geo');
    assert.equal((await fetch(base + '/hook/geo?k=' + g.key + '&s=home')).status, 200); assert.equal(app.getS('away'), null); ok('location link: away when everyone is out, home again'); }
  z.temp = 18; app.failCheck(z); assert.ok(!app.st.fail['mock:3'].alerted); delete app.st.fail['mock:3'];
}

{ // cameras: a fake IP camera with Digest login, a JPEG snapshot and an MJPEG stream
  const http = await import('node:http'); const crypto = await import('node:crypto');
  const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7), Buffer.from([0xff, 0xd9])]);
  const md5 = x => crypto.createHash('md5').update(x).digest('hex'); let snaps = 0;
  const cam = http.createServer((q, s) => {
    const a = q.headers.authorization || ''; const f = k => (a.match(new RegExp(k + '="?([^",]+)"?')) || [])[1];
    const good = /^Digest /.test(a) && f('response') === md5(`${md5('admin:cam:geheim')}:${f('nonce')}:${f('nc')}:${f('cnonce')}:auth:${md5(q.method + ':' + f('uri'))}`);
    if (!good) { s.writeHead(401, { 'WWW-Authenticate': 'Digest realm="cam", nonce="abc123", qop="auth"' }); return s.end(); }
    if (q.url.startsWith('/snap')) { snaps++; s.writeHead(200, { 'Content-Type': 'image/jpeg' }); return s.end(JPG); }
    if (q.url.startsWith('/api/streams')) { s.writeHead(200, { 'Content-Type': 'application/json' }); return s.end('{"hof":{}}'); }
    if (q.url.startsWith('/api/frame.jpeg?src=hof')) { snaps++; s.writeHead(200, { 'Content-Type': 'image/jpeg' }); return s.end(JPG); }
    if (q.url.startsWith('/html')) { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end('<html>'); }
    s.writeHead(200, { 'Content-Type': 'multipart/x-mixed-replace; boundary=f' }); const iv = setInterval(() => s.write(Buffer.concat([Buffer.from('--f\r\nContent-Type: image/jpeg\r\n\r\n'), JPG, Buffer.from('\r\n')])), 50); s.on('close', () => clearInterval(iv));
  });
  await new Promise(ok2 => cam.listen(0, '127.0.0.1', ok2)); const cu = 'http://127.0.0.1:' + cam.address().port;
  const post = b => fetch(base + '/api/things', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const th = require('../app/things/index.js');
  assert.throws(() => th.cleanCfg('camera', { mode: 'snapshot', url: 'file:///etc/passwd' }), /field:url/); assert.throws(() => th.cleanCfg('camera', { mode: 'evil', url: cu }), /field:mode/);
  assert.equal(th.cleanCfg('camera', { mode: 'snapshot', url: cu, stream: 'x' }).stream, '', 'go2rtc-only field dropped'); ok('camera settings are checked');
  let r = await (await post({ kind: 'camera', cfg: { mode: 'snapshot', url: cu + '/snap', user: 'admin', pass: 'falsch' }, test: true })).json(); assert.equal(r.state.ok, false); assert.equal(r.state.error, 'login');
  r = await (await post({ kind: 'camera', cfg: { mode: 'snapshot', url: cu + '/html', user: 'admin', pass: 'geheim' }, test: true })).json(); assert.equal(r.state.error, 'not a picture');
  r = await (await post({ kind: 'camera', name: 'Hof', cfg: { mode: 'snapshot', url: cu + '/snap', user: 'admin', pass: 'geheim' } })).json(); assert.equal(r.state.ok, true); const id = r.id; ok('camera added with Digest login, wrong password and non-image detected');
  const list = await (await fetch(base + '/api/things', { headers: { cookie } })).json(); const c1 = list.things.find(x => x.id === id);
  assert.equal(c1.cfg.pass, th.SECRET); assert.ok(!JSON.stringify(list).includes('geheim')); ok('camera password never sent to the browser');
  r = await fetch(base + '/api/things/snap?id=' + id, { headers: { cookie } }); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.deepEqual(Buffer.from(await r.arrayBuffer()), JPG);
  assert.equal((await fetch(base + '/api/things/snap?id=' + id)).status, 401); ok('still picture through the app, only when logged in');
  const n0 = snaps; await Promise.all([1, 2, 3].map(() => fetch(base + '/api/things/snap?id=' + id, { headers: { cookie } }).then(x => x.arrayBuffer()))); assert.ok(snaps - n0 <= 1, 'cache'); ok('viewers share one camera request');
  r = await (await post({ id, name: 'Hof', cfg: { ...c1.cfg, mode: 'mjpeg', url: cu + '/mjpeg' } })).json(); assert.equal(r.state.ok, true, JSON.stringify(r)); assert.equal(r.state.live, true); ok('edit keeps the stored password; MJPEG first frame');
  { const ac = new AbortController(); const lr = await fetch(base + '/api/things/live?id=' + id, { headers: { cookie }, signal: ac.signal }); assert.match(lr.headers.get('content-type'), /multipart/); const rd = lr.body.getReader(); let got = 0; while (got < 600) { const { value } = await rd.read(); got += value.length; } ac.abort(); ok('live stream passes through'); }
  { const cm = require('../app/things/camera.js'); const g = { mode: 'go2rtc', url: cu + '/', stream: 'hof', user: 'admin', pass: 'geheim' };
    const n1 = snaps; assert.equal((await cm.check(g)).ok, true); assert.equal(snaps, n1, 'no picture taken'); await assert.rejects(cm.check({ ...g, stream: 'weg' }), /stream/);
    assert.equal((await cm.snap(g)).type, 'image/jpeg'); ok('go2rtc: background check without waking the camera, still picture'); }
  await post({ op: 'del', id }); assert.equal((await fetch(base + '/api/things/snap?id=' + id, { headers: { cookie } })).status, 404); ok('camera removed');
  cam.closeAllConnections(); cam.close();
}

{ // HomeKit accessories (simulated bridge): listed, switched, wrong values refused
  const post = b => fetch(base + '/api/things/act', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const l = await (await fetch(base + '/api/things', { headers: { cookie } })).json(); assert.ok(l.hkOn); const lamp = l.hk.find(x => x.kind === 'light'); assert.ok(lamp && l.hk.some(x => x.kind === 'lock') && l.hk.some(x => x.kind === 'cover'));
  assert.equal((await post({ id: lamp.id, prop: 'brightness', value: 30 })).status, 200);
  assert.equal((await (await fetch(base + '/api/things', { headers: { cookie } })).json()).hk.find(x => x.id === lamp.id).values.brightness, 30);
  assert.equal((await post({ id: lamp.id, prop: 'brightness', value: 'viel' })).status, 400);
  assert.equal((await post({ id: lamp.id, prop: 'temp', value: 3 })).status, 400);
  assert.equal((await post({ id: 'h:' + l.hk.find(x => x.kind === 'contact').key, prop: 'contact', value: 1 })).status, 400);
  assert.equal((await post({ id: lamp.id, prop: 'on;rm', value: true })).status, 400); ok('HomeKit accessories: list, dim a lamp, refuse bad values and read-only sensors'); }
{ // alarms: a water sensor goes off -> push at once to every phone (even an old subscription without the topic), not repeated
  const pl = require('../app/push.js'); const orig = pl.send; const sent = []; pl.send = async (sub, body) => { sent.push(JSON.parse(body)); return 201; };
  app.db.prepare('INSERT INTO push_subs (endpoint, p256dh, auth, topics, lang) VALUES (?,?,?,?,?)').run('https://push.example.com/old', 'x', 'y', '["window"]', 'de');
  const hk = app.DRV.mock.hk; hk.push({ key: 'hk-demo/10/8', kind: 'leak', name: 'Waschküche', values: { leak: 1 }, writable: [], range: {} });
  await app.alarmTick(); assert.equal(sent.length, 1); assert.match(sent[0].body, /Wasser erkannt: Waschküche/);
  await app.alarmTick(); assert.equal(sent.length, 1, 'not again within 30 min'); ok('water alarm pushed to every phone, once');
  hk.pop(); sent.length = 0;
  const id = Number(app.db.prepare("INSERT INTO things (kind, name, cfg, state, at, sort) VALUES ('camera','Einfahrt',?,?,?,99)").run(JSON.stringify({ mode: 'snapshot', url: 'http://127.0.0.1:9/x.jpg' }), JSON.stringify({ ok: false, offSince: Date.now() - 11 * 60000 }), Date.now()).lastInsertRowid);
  app.db.prepare("UPDATE push_subs SET topics='[\"things\"]'").run();
  await app.thingsTick(); assert.equal(sent.length, 1); assert.match(sent[0].body, /Einfahrt ist seit 10 Minuten/); await app.thingsTick(); assert.equal(sent.length, 1); ok('camera offline 10 min -> one push');
  app.db.prepare('DELETE FROM things WHERE id=?').run(id); app.db.prepare('DELETE FROM push_subs').run(); pl.send = orig;
}
{ // Shelly Gen1 + Gen2, Hue bridge, Tasmota, WLED: fake devices on the local network
  const http = await import('node:http'); const log = [];
  const g2 = { 'switch:0': { output: false, apower: 0 }, 'cover:0': { current_pos: 100 } }, g1 = { relays: [{ ison: true }], meters: [{ power: 41.5 }] };
  const hueL = { 1: { name: 'Sofa', state: { on: false, bri: 127, reachable: true } }, 2: { name: 'Flur', state: { on: true, reachable: true } } }; let hueLinked = false;
  const tas = { POWER: 'OFF' }; const wl = { on: true, bri: 255 };
  const dev = http.createServer((q, s) => { let body = ''; q.on('data', c => body += c); q.on('end', () => {
    const u = new URL(q.url, 'http://x'); const J = o => { s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); }; log.push(q.method + ' ' + q.url);
    const [, who] = u.pathname.split('/'); const rest = u.pathname.split('/').slice(2).join('/');
    if (who === 'g2') { if (rest === 'shelly') return J({ gen: 2 }); if (rest === 'rpc/Shelly.GetStatus') return J({ ...g2, sys: {} }); if (rest === 'rpc/Shelly.GetConfig') return J({ sys: { device: { name: 'Küche' } }, 'switch:0': { name: 'Wasserkocher' }, 'cover:0': { name: null } });
      if (rest === 'rpc/Switch.Set') { g2['switch:0'].output = u.searchParams.get('on') === 'true'; return J({ was_on: false }); } if (rest === 'rpc/Cover.GoToPosition') { g2['cover:0'].current_pos = Number(u.searchParams.get('pos')); return J(null); } }
    if (who === 'g1') { if (rest === 'shelly') return J({ type: 'SHSW-PM' }); if (rest === 'status') return J(g1); if (rest === 'settings') return J({ name: 'Waschmaschine', mode: 'relay', relays: [{ name: null }] });
      if (rest === 'relay/0') { g1.relays[0].ison = u.searchParams.get('turn') === 'on'; return J({ ison: g1.relays[0].ison }); } }
    if (who === 'hue') { if (rest === 'api' && q.method === 'POST') return J(hueLinked ? [{ success: { username: 'abcdefghijkl1234' } }] : [{ error: { type: 101, description: 'link button not pressed' } }]);
      if (!rest.startsWith('api/abcdefghijkl1234/')) return J([{ error: { type: 1, description: 'unauthorized user' } }]); const r2 = rest.slice(21);
      if (r2 === 'lights') return J(hueL); if (r2 === 'sensors') return J({ 5: { type: 'ZLLTemperature', name: 'Bewegungsmelder Flur', state: { temperature: 2104 } }, 6: { type: 'ZLLPresence', name: 'Bewegungsmelder Flur', state: { presence: true } } });
      const m = /^lights\/(\d+)\/state$/.exec(r2); if (m && q.method === 'PUT') { Object.assign(hueL[m[1]].state, JSON.parse(body)); return J([{ success: {} }]); } }
    if (who === 'tas') { const c = u.searchParams.get('cmnd'); if (u.searchParams.get('password') !== 'pw') return J({ WARNING: 'Need user=<username>&password=<password>' });
      if (c === 'Status 0') return J({ Status: { DeviceName: 'Heizlüfter', FriendlyName: ['Heizlüfter'] }, StatusSTS: { ...tas }, StatusSNS: { ENERGY: { Power: tas.POWER === 'ON' ? 1800 : 0 }, AM2301: { Temperature: 18.2, Humidity: 61 } } });
      const m = /^POWER (ON|OFF)$/.exec(c); if (m) { tas.POWER = m[1]; return J({ POWER: m[1] }); } }
    if (who === 'wled') { if (rest === 'json') return J({ state: wl, info: { name: 'Regal' } }); if (rest === 'json/state' && q.method === 'POST') { Object.assign(wl, JSON.parse(body)); return J({ success: true }); } }
    s.writeHead(404); s.end(); }); });
  await new Promise(r => dev.listen(0, '127.0.0.1', r)); const du = 'http://127.0.0.1:' + dev.address().port;
  const post = b => fetch(base + '/api/things', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const act = b => fetch(base + '/api/things/act', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const ids = [];
  for (const [kind, cfg] of [['shelly', { url: du + '/g2' }], ['shelly', { url: du + '/g1' }], ['tasmota', { url: du + '/tas', pass: 'pw' }], ['wled', { url: du + '/wled' }]]) { const r = await (await post({ kind, cfg })).json(); assert.equal(r.state.ok, true, kind + JSON.stringify(r)); ids.push(r.id); }
  let r = await (await post({ kind: 'hue', name: 'Hue', cfg: { url: du + '/hue' } })).json(); assert.equal(r.state.error, 'link'); assert.equal(r.id, undefined, 'nothing saved before the button');
  hueLinked = true; r = await (await post({ kind: 'hue', name: 'Hue', cfg: { url: du + '/hue' } })).json(); assert.equal(r.state.ok, true); assert.equal(r.state.n, 4); ids.push(r.id);
  ok('Shelly Gen1/Gen2, Tasmota (password), WLED added; Hue key only after the bridge button');
  let l = await (await fetch(base + '/api/things', { headers: { cookie } })).json(); assert.ok(!JSON.stringify(l).includes('abcdefghijkl1234') && !JSON.stringify(l).includes('"pw"'), 'keys stay on the server');
  const by = n => l.hk.find(x => x.name === n);
  assert.equal(by('Wasserkocher').kind, 'outlet'); assert.equal(by('Küche').kind, 'cover'); assert.equal(by('Waschmaschine').values.power, 41.5); assert.equal(by('Sofa').values.brightness, 50);
  assert.deepEqual(by('Flur').writable, ['on'], 'non-dimmable Hue lamp'); assert.equal(by('Heizlüfter').kind, 'outlet'); assert.ok(l.hk.some(x => x.kind === 'hum' && x.values.hum === 61)); assert.equal(by('Regal').values.brightness, 100);
  assert.ok(l.hk.some(x => x.kind === 'motion' && x.values.motion) && l.hk.some(x => x.kind === 'temp' && x.values.temp === 21.04)); ok('every channel listed with the right kind, power, brightness and sensors');
  for (const [n, prop, v] of [['Wasserkocher', 'on', true], ['Küche', 'targetPosition', 30], ['Waschmaschine', 'on', false], ['Sofa', 'brightness', 80], ['Heizlüfter', 'on', true], ['Regal', 'brightness', 20]]) assert.equal((await act({ id: by(n).id, prop, value: v })).status, 200, n);
  assert.equal(g2['switch:0'].output, true); assert.equal(g2['cover:0'].current_pos, 30); assert.equal(g1.relays[0].ison, false); assert.equal(hueL[1].state.bri, 203); assert.equal(hueL[1].state.on, true); assert.equal(tas.POWER, 'ON'); assert.equal(wl.bri, 51);
  assert.equal((await act({ id: by('Bewegungsmelder Flur').id, prop: 'on', value: true })).status, 400); assert.equal((await act({ id: `d:${ids[0]}:switch:0/../x`, prop: 'on', value: true })).status, 404);
  assert.equal((await act({ id: by('Regal').id, prop: 'on', value: 'ja' })).status, 400); ok('switched, dimmed and moved on the real device APIs; sensors and odd ids refused');
  dev.close(); dev.closeAllConnections();
  l = await (await fetch(base + '/api/things', { headers: { cookie } })).json(); assert.ok(l.hk.filter(x => x.kind === 'error').length >= 5); ok('a device that is offline shows as a message, the page still loads');
  for (const id of ids) await post({ op: 'del', id });
}
{ // FRITZ!Box with FRITZ!DECT 301 thermostats and a DECT 200 plug (PBKDF2 login like FRITZ!OS 7.5x)
  const http = await import('node:http'); const crypto = await import('node:crypto'); const cmds = [];
  const dev = { '09995 0123456': { name: 'Bad', tsoll: 44, tist: 41, komfort: 44, absenk: 34, next: 34, c: 205 }, '09995 0654321': { name: 'Küche FRITZ', tsoll: 253, tist: 38, komfort: 42, absenk: 32, next: 42, c: 190 } };
  let plug = true; const SID = '9f1a2b3c4d5e6f70';
  const xml = () => '<devicelist version="1">' + Object.entries(dev).map(([ain, d]) => `<device identifier="${ain}" id="1" functionbitmask="320" fwversion="05.16" manufacturer="AVM" productname="FRITZ!DECT 301"><present>1</present><txbusy>0</txbusy><name>${d.name}</name><battery>80</battery><batterylow>0</batterylow><temperature><celsius>${d.c}</celsius><offset>0</offset></temperature><hkr><tist>${d.tist}</tist><tsoll>${d.tsoll}</tsoll><absenk>${d.absenk}</absenk><komfort>${d.komfort}</komfort><lock>0</lock><devicelock>0</devicelock><errorcode>0</errorcode><windowopenactiv>0</windowopenactiv><boostactive>0</boostactive><batterylow>0</batterylow><battery>80</battery><nextchange><endperiod>1700000000</endperiod><tchange>${d.next}</tchange></nextchange></hkr></device>`).join('')
    + `<device identifier="11657 0272633" id="17" functionbitmask="35712" fwversion="04.25" manufacturer="AVM" productname="FRITZ!DECT 200"><present>1</present><name>Waschmaschine &amp; Trockner</name><switch><state>${plug ? 1 : 0}</state><mode>manuell</mode><lock>0</lock><devicelock>0</devicelock></switch><powermeter><voltage>230000</voltage><power>512000</power><energy>1234</energy></powermeter><temperature><celsius>215</celsius><offset>0</offset></temperature></device></devicelist>`;
  const box = http.createServer((q, s) => { let body = ''; q.on('data', c => body += c); q.on('end', () => {
    const u = new URL(q.url, 'http://x'); s.writeHead(200, { 'Content-Type': 'text/xml' });
    if (u.pathname === '/login_sid.lua') {
      if (q.method === 'POST') { const f = new URLSearchParams(body); const h1 = crypto.pbkdf2Sync('Geheim!1', Buffer.from('A1B2', 'hex'), 1000, 32, 'sha256'); const want = 'C3D4$' + crypto.pbkdf2Sync(h1, Buffer.from('C3D4', 'hex'), 500, 32, 'sha256').toString('hex');
        const ok2 = f.get('response') === want && f.get('username') === 'fritz1234'; return s.end(`<SessionInfo><SID>${ok2 ? SID : '0000000000000000'}</SID><Challenge>2$1000$A1B2$500$C3D4</Challenge><BlockTime>0</BlockTime><Rights>${ok2 ? '<Name>HomeAuto</Name><Access>2</Access>' : ''}</Rights></SessionInfo>`); }
      return s.end('<SessionInfo><SID>0000000000000000</SID><Challenge>2$1000$A1B2$500$C3D4</Challenge><BlockTime>0</BlockTime><Rights></Rights><Users><User last="1">fritz1234</User></Users></SessionInfo>');
    }
    if (u.pathname === '/webservices/homeautoswitch.lua') {
      if (u.searchParams.get('sid') !== SID) { s.writeHead(403); return s.end(); }
      const c = u.searchParams.get('switchcmd'); const ain = u.searchParams.get('ain'); cmds.push(c + ' ' + (ain || '') + ' ' + (u.searchParams.get('param') || ''));
      if (c === 'getdevicelistinfos') return s.end(xml());
      if (c === 'sethkrtsoll') { dev[ain].tsoll = Number(u.searchParams.get('param')); return s.end(u.searchParams.get('param') + '\n'); }
      if (c === 'setswitchon' || c === 'setswitchoff') { plug = c === 'setswitchon'; return s.end(plug ? '1\n' : '0\n'); }
    }
    s.end('');
  }); });
  await new Promise(r => box.listen(0, '127.0.0.1', r)); const bu = 'http://127.0.0.1:' + box.address().port;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  let r = await post('/api/fritz', { url: bu, user: '', pass: 'falsch' }); assert.equal(r.status, 400); assert.equal((await r.json()).error, 'login');
  r = await post('/api/fritz', { url: 'file:///etc', pass: 'x' }); assert.equal(r.status, 400);
  r = await (await post('/api/fritz', { url: bu, user: '', pass: 'Geheim!1' })).json(); assert.equal(r.thermostats, 2); assert.equal(r.plugs, 1);
  const g = await (await fetch(base + '/api/fritz', { headers: { cookie } })).json(); assert.equal(g.on, true); assert.ok(!JSON.stringify(g).includes('Geheim')); ok('FRITZ!Box: PBKDF2 login, last user taken, wrong password refused, password stays on the server');
  const st = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); const all = JSON.stringify(st);
  assert.ok(all.includes('fritz:099950123456') && all.includes('Küche FRITZ'), 'thermostats in the house');
  const { DRV } = require('../app/server.js'); const z = (await DRV.fritz.status()).zones; const bad = z.find(x => x.aid === '099950123456'), ku = z.find(x => x.name === 'Küche FRITZ');
  assert.equal(bad.target, 22); assert.equal(bad.temp, 20.5); assert.equal(bad.heating, 1); assert.equal(bad.mode, 3); assert.equal(ku.mode, 0); assert.equal(ku.target, null);
  await DRV.fritz.set('099950123456', 19.5, 1); assert.equal(dev['09995 0123456'].tsoll, 39);
  await DRV.fritz.set('099950123456', null, 0); assert.equal(dev['09995 0123456'].tsoll, 253);
  await DRV.fritz.set('099950654321', null, 3); assert.equal(dev['09995 0654321'].tsoll, 32, 'resume = temperature of the current period');
  await DRV.fritz.set('099950123456', 40, 1); assert.equal(dev['09995 0123456'].tsoll, 56, 'clamped to 28 °C'); ok('FRITZ!DECT: temperature, off, back to schedule, limits');
  const l = await (await fetch(base + '/api/things', { headers: { cookie } })).json(); const pl = l.hk.find(x => x.id === 'f:116570272633');
  assert.equal(pl.name, 'Waschmaschine & Trockner'); assert.equal(pl.values.power, 512); assert.equal(pl.values.on, true);
  assert.equal((await post('/api/things/act', { id: pl.id, prop: 'on', value: false })).status, 200); assert.equal(plug, false);
  assert.equal((await post('/api/things/act', { id: 'f:1165&switchcmd=x', prop: 'on', value: true })).status, 400); ok('FRITZ!DECT 200 plug: listed with power, switched, odd ids refused');
  assert.equal((await post('/api/fritz', { off: true })).status, 200); assert.ok(!DRV.fritz); box.close(); box.closeAllConnections(); ok('FRITZ!Box disconnected');
}
{ // HEAT_VIA: a second server in read-only mode passes manual changes to the controller that owns the heating
  const http = await import('node:http'); const { spawn } = await import('node:child_process'); const got = [];
  const ctl = http.createServer((q, s) => { let b = ''; q.on('data', c => b += c); q.on('end', () => { const jb = b ? JSON.parse(b) : {}; s.writeHead(200, { 'Content-Type': 'application/json' }); if (q.method === 'GET' && /^\/(house|events)$/.test(q.url)) return s.end('{}'); if (q.url === '/things') return s.end(JSON.stringify({ things: [{ id: 'purifier', kind: 'purifier', name: 'L', on: false }] })); if (q.url === '/things/act') { got.push({ act: jb }); return s.end('{"ok":true}'); } if (q.url === '/check') return s.end(JSON.stringify({ role: jb.pass === 'alteparola' ? 'owner' : jb.pass === 'familie99' ? 'family' : null })); got.push(jb); s.end('{"ok":true}'); }); });
  await new Promise(r => ctl.listen(0, '127.0.0.1', r));
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-via-'));
  const ch = kid(process.execPath, ['app/server.js'], { env: { ...process.env, DATA: d2, PORT: String(41000 + Math.floor(Math.random() * 2000)), HOST: '127.0.0.1', READONLY: '1', HEAT_VIA: 'http://127.0.0.1:' + ctl.address().port + '/internal/heat', LEGACY_LOGIN: 'http://127.0.0.1:' + ctl.address().port + '/check', CASA_URL: 'http://127.0.0.1:' + ctl.address().port + '/' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((ok2, bad) => { let o = ''; ch.stdout.on('data', c => { o += c; const m = o.match(/on 127\.0\.0\.1:(\d+)/); if (m) ok2(m[1]); }); setTimeout(() => bad(new Error('no start ' + o)), 15000); });
  const b2 = 'http://127.0.0.1:' + port; const j = (u, b, c) => fetch(b2 + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(c ? { cookie: c } : {}) }, body: JSON.stringify(b) });
  const rr = await j('/api/register', { name: 'Ana', pass: 'parola1234' }); const c2 = rr.headers.get('set-cookie').split(';')[0];
  await new Promise(r => setTimeout(r, 2500));
  const st2 = await (await fetch(b2 + '/api/state', { headers: { cookie: c2 } })).json(); assert.equal(st2.readonly, false); assert.equal(st2.via, true);
  const aid = st2.zones[0].zones ? st2.zones[0].zones[0].aid : st2.zones[0].aid;
  assert.equal((await j('/api/set', { aid, target: 21.5 }, c2)).status, 200); assert.equal(got[0].action, 'set'); assert.equal(got[0].temp, 21.5); assert.equal(got[0].who, 'Ana'); assert.ok(got[0].room);
  assert.equal((await j('/api/resume', { aid }, c2)).status, 200); assert.equal(got[1].action, 'auto');
  assert.equal((await j('/api/boost', { aid, minutes: 5 }, c2)).status, 200); assert.equal(got[2].action, 'set'); assert.equal(got[2].temp, 25);
  assert.equal((await j('/api/boost', { aid, stop: true }, c2)).status, 200); await new Promise(r => setTimeout(r, 800)); assert.equal(got[3].action, 'auto');
  assert.equal((await j('/api/vent', { aid, minutes: 5 }, c2)).status, 200); assert.equal(got[4].action, 'off');
  assert.equal((await j('/api/vent', { aid, stop: true }, c2)).status, 200); await new Promise(r => setTimeout(r, 800)); assert.equal(got[5].action, 'auto'); assert.equal(got.length, 6);
  assert.equal((await j('/api/zone', { aid, sched: false }, c2)).status, 409, 'plan on/off stays with the controller'); assert.equal((await j('/api/zone', { aid, name: 'Küche' }, c2)).status, 200, 'a name is only a label');
  assert.equal((await j('/api/setup/unpair', {}, c2)).status, 409); ok('read-only with HEAT_VIA: manual changes, boost and airing go to the owning controller, nothing else writes');
  { const tl = await (await fetch(b2 + '/api/things', { headers: { cookie: c2 } })).json(); assert.equal(tl.ext[0].id, 'c:purifier');
    assert.equal((await j('/api/things/act', { id: 'c:purifier', on: true, evil: 'x' }, c2)).status, 200); assert.deepEqual(got.at(-1).act, { id: 'purifier', on: true });
    assert.equal((await j('/api/things/act', { id: 'purifier', on: true }, c2)).status, 400); ok('house engine devices listed and switched through the app'); }
  assert.equal((await j('/api/login', { name: ' ANA ', pass: 'parola1234' })).status, 200); ok('login name without case and spaces');
  assert.equal((await j('/api/login', { name: 'egal', pass: 'alteparola' })).status, 200);
  assert.equal((await j('/api/login', { name: 'egal', pass: 'gresit-gresit' })).status, 401);
  assert.equal((await j('/api/login', { name: '', pass: 'familie99' })).status, 200); ok('previous panel passwords log in (owner and family)');
  ch.kill(); ctl.close(); fs.rmSync(d2, { recursive: true, force: true });
}
{ // default since 0.33: free for everyone, every function, no licence banner
  const { spawn } = await import('node:child_process'); const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-free-')); const port = 43000 + Math.floor(Math.random() * 2000);
  const env = { ...process.env, DATA: d3, PORT: String(port), HOST: '127.0.0.1' }; delete env.LAN_LISTEN;
  const ch3 = kid(process.execPath, ['app/server.js'], { env, stdio: 'ignore' }); const b3 = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 50; i++) { try { await fetch(b3 + '/api/hello'); break; } catch { await new Promise(r => setTimeout(r, 100)); } }
  const rr = await fetch(b3 + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'f', pass: 'longenough1' }) }); const c3 = rr.headers.get('set-cookie').split(';')[0];
  const s3 = await (await fetch(b3 + '/api/state', { headers: { cookie: c3 } })).json(); assert.equal(s3.license.open, true); assert.equal(s3.license.licensed, true); assert.equal(s3.gifts, false);
  assert.equal((await fetch(b3 + '/api/presence', { headers: { cookie: c3 } })).status, 200);
  for (const body of ['{', 'x']) assert.equal((await fetch(b3 + '/api/shade', { method: 'POST', headers: { cookie: c3, 'Content-Type': 'application/json' }, body })).status, 400);   // broken input: 400, not a server error
  assert.equal((await fetch(b3 + '/api/shade', { method: 'POST', headers: { cookie: c3, 'Content-Type': 'application/json' }, body: 'null' })).status < 500, true);
  ch3.kill(); fs.rmSync(d3, { recursive: true, force: true }); ok('free by default: all functions, no licence');
}
{ // FRITZ!DECT 350 contact, DECT 500 bulb; Shelly door/window, flood, Plus Smoke; Valetudo robot vacuum
  const http = await import('node:http');
  const fz = require('../app/drivers/fritz.js');
  const d = fz.parse('<devicelist><device identifier="12345 6789" functionbitmask="8208" productname="FRITZ!DECT 350"><present>1</present><name>Terrassentür</name><battery>90</battery><alert><state>1</state></alert></device>'
    + '<device identifier="13077 0012345-1" functionbitmask="237572" productname="FRITZ!DECT 500"><present>1</present><name>Esstisch</name><simpleonoff><state>1</state></simpleonoff><levelcontrol><level>128</level><levelpercentage>50</levelpercentage></levelcontrol></device>'
    + '<device identifier="11324 0000001-1" functionbitmask="8208"><present>1</present><name>Keller Wasser</name><etsiunitinfo><etsideviceid>406</etsideviceid><unittype>518</unittype></etsiunitinfo><alert><state>0</state></alert></device></devicelist>');
  assert.deepEqual(d[0].alert, { on: true, kind: 'contact' }); assert.equal(d[0].batt, 90); assert.deepEqual(d[1].light, { on: true, level: 50 }); assert.equal(d[2].alert.kind, 'leak');
  const { shelly, valetudo } = require('../app/things/local.js'); let vac = 'docked'; const puts = [];
  const srv = http.createServer((q, s) => { let body = ''; q.on('data', c => body += c); q.on('end', () => { s.setHeader('Content-Type', 'application/json');
    if (q.url === '/shelly') return s.end(JSON.stringify({ type: 'SHDW-2' }));
    if (q.url === '/status') return s.end(JSON.stringify({ sensor: { state: 'open', is_valid: true }, bat: { value: 18 }, tmp: { tC: 21 }, lux: { value: 40 }, gas_sensor: { sensor_state: 'normal', self_test_state: 'not_completed', alarm_state: 'mild' }, concentration: { ppm: 120, is_valid: true } }));
    if (q.url === '/settings') return s.end(JSON.stringify({ name: 'Balkontür' }));
    if (q.url === '/api/v2/robot') return s.end(JSON.stringify({ manufacturer: 'Roborock', modelName: 'S5', implementation: 'RoborockS5ValetudoRobot' }));
    if (q.url === '/api/v2/robot/state/attributes') return s.end(JSON.stringify([{ __class: 'StatusStateAttribute', value: vac }, { __class: 'BatteryStateAttribute', level: 87 }]));
    if (q.url === '/api/v2/robot/capabilities/BasicControlCapability' && q.method === 'PUT') { puts.push(JSON.parse(body).action); vac = 'cleaning'; return s.end('"OK"'); }
    s.statusCode = 404; s.end('{}'); }); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const su = 'http://127.0.0.1:' + srv.address().port;
  const sh = await shelly.items({ url: su }); const dw = sh.find(x => x.kind === 'contact'); assert.equal(dw.values.contact, 1); assert.equal(dw.values.battery, 18); assert.equal(dw.name, 'Balkontür'); const gs = sh.find(x => x.kind === 'gas'); assert.equal(gs.values.gas, true); assert.equal(gs.values.ppm, 120);
  let v = await valetudo.items({ url: su }); assert.equal(v[0].kind, 'vacuum'); assert.equal(v[0].name, 'Roborock S5'); assert.equal(v[0].values.status, 'docked'); assert.equal(v[0].values.on, false); assert.equal(v[0].values.battery, 87);
  await valetudo.act({ url: su }, 'robot', 'clean', 1); await valetudo.act({ url: su }, 'robot', 'dock', 1); await valetudo.act({ url: su }, 'robot', 'clean', 0); assert.deepEqual(puts, ['start', 'home', 'pause']);
  v = await valetudo.items({ url: su }); assert.equal(v[0].values.on, true); await assert.rejects(valetudo.act({ url: su }, 'robot', 'on', true));
  srv.close(); ok('devices: FRITZ contact/bulb/water, Shelly door/window + Gas, Valetudo vacuum start/pause/dock');
  const { itemsOf } = require('../app/drivers/matter.js');
  const it = itemsOf({ node_id: 7, available: true, attributes: { '0/40/1': 'IKEA', '0/40/3': 'TRADFRI', '0/40/5': 'Stehlampe', '1/29/0': [{ '0': 257, '1': 1 }], '1/6/0': true, '1/8/0': 127,
    '2/29/0': [{ '0': 21, '1': 1 }], '2/69/0': false, '3/29/0': [{ '0': 118, '1': 1 }], '3/92/1': 1, '3/92/2': 0, '4/29/0': [{ '0': 116, '1': 1 }], '4/97/4': 66, '4/47/12': 180, '5/29/0': [{ '0': 0x10A, '1': 1 }], '5/6/0': false, '6/29/0': [{ '0': 0x11, '1': 1 }] } });
  const mk = k => it.find(x => x.kind === k);
  assert.equal(it.length, 5, 'power source endpoint without a known type is skipped'); assert.equal(mk('light').values.brightness, 50); assert.deepEqual(mk('light').writable, ['on', 'brightness']); assert.equal(mk('light').name, 'Stehlampe');
  assert.equal(mk('contact').values.contact, 1); assert.equal(mk('smoke').values.smoke, true); assert.equal(mk('vacuum').values.status, 'docked'); assert.equal(mk('vacuum').values.battery, 90); assert.equal(mk('outlet').values.on, false); assert.equal(mk('outlet').key, '7/5');
  ok('matter: lights, contacts, smoke alarms, vacuums, plugs read from node attributes (any brand)');
}
{ // hosted on our server: customer addresses must not reach our own network
  const ng = require('../app/netguard.js');
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.178.34', '172.20.0.1', '100.64.0.1', '169.254.1.1', '::1', 'fd7a:115c:a1e0::1', 'fe80::1', '::ffff:127.0.0.1']) assert.equal(ng.privateIp(ip), true, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '2606:4700:4700::1111']) assert.equal(ng.privateIp(ip), false, ip);
  await ng.assertPublic('http://127.0.0.1:3093/');   // not hosted: allowed (devices at home ARE private)
  process.env.HOSTED = '1';
  try {
    for (const u of ['http://127.0.0.1:3093/', 'http://localhost/', 'http://fritz.box/', 'http://[::1]/', 'http://192.168.178.1/', 'http://x.local/']) await assert.rejects(ng.assertPublic(u), /address/, u);
    await ng.assertPublic('https://93.184.215.14/');
    const { req } = require('../app/things/http.js'); await assert.rejects(req('http://127.0.0.1:1/'), /address/);
    const th = require('../app/things/index.js'); assert.deepEqual(th.kinds().map(k => k.kind).sort(), ['camera', 'gridco2', 'http', 'pvfc', 'shellycloud']);
  } finally { delete process.env.HOSTED; }
  ok('hosted: private, loopback and home-network addresses refused, only internet device kinds offered');
}
{ // comparison features (app/plus.js): heating check, mould levels, bedtime, fighting controllers, tenant, oil, year on year
  const P = app.plus; const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  app.setS('heater', { year: 2005, kind: 'oil' }); assert.equal(P.heaterDue().due, '2027-09-30');
  app.setS('heater', { year: 2015, month: 6, kind: 'gas' }); assert.equal(P.heaterDue().due, '2031-06-01');
  app.setS('heater', { year: 2015, kind: 'district' }); assert.equal(P.heaterDue(), null);
  let r = await post('/api/heater', { kind: 'oil', year: 2008, month: 3, checked: null, remind: true }); assert.equal(r.status, 200); assert.equal((await r.json()).due.due, '2027-09-30');
  assert.equal((await post('/api/heater', { kind: 'oil', year: 1800 })).status, 200); assert.equal(app.getS('heater').year, null, 'impossible year dropped');
  const w = { temp: 0, hum: 80, at: Date.now() };
  assert.equal(P.mouldLevel({ temp: 21, humidity: 60 }, w).level, 'high'); assert.equal(P.mouldLevel({ temp: 21, humidity: 50 }, w).level, 'mid'); assert.equal(P.mouldLevel({ temp: 21, humidity: 45 }, w).level, 'low');
  assert.equal(P.mouldLevel({ temp: 21, humidity: 65 }, { ...w, temp: 18 }).model, 'room'); assert.equal(P.mouldLevel({ temp: 21, humidity: 65 }, { ...w, temp: 18 }).level, 'mid');
  // bedtime: night value of the plan (03:00) until the morning rise, then the plan again
  app.db.prepare("DELETE FROM blocks WHERE aid='x:sleep'").run(); for (const d of ['work', 'weekend']) for (const [mm, tt] of [[0, 18], [390, 21], [1320, 18]]) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run('x:sleep', d, mm, tt);
  const D = new Date(2027, 0, 13, 21, 30); app.setS('sleep', { at: D.getTime() });
  assert.deepEqual(P.sleepTemp('x:sleep', new Date(2027, 0, 13, 22, 0)), { temp: 18, until: new Date(2027, 0, 14, 6, 30).getTime() });
  assert.equal(P.sleepTemp('x:sleep', new Date(2027, 0, 14, 6, 45)), null, 'morning block: over');
  app.setS('sleep', null); app.db.prepare("DELETE FROM blocks WHERE aid='x:sleep'").run();
  { const g = await (await fetch(base + '/api/geo', { headers: { cookie } })).json(); assert.equal((await fetch(base + '/hook/geo?k=' + g.key + '&s=sleep')).status, 200); assert.ok(P.sleepOn()); assert.equal((await fetch(base + '/hook/geo?k=' + g.key + '&s=wake')).status, 200); assert.equal(P.sleepOn(), null); }
  // two controllers: 3 changes right after Home set it -> device check item
  app.setS('fights', []); for (let i = 0; i < 3; i++) P.fightLog('mock:2', 23, 21); assert.ok(P.fights().some(x => x.aid === 'mock:2' && x.kind === 'fight' && x.n === 3));
  assert.ok((await (await fetch(base + '/api/check', { headers: { cookie } })).json()).list.some(x => x.kind === 'fight'), 'fight in the device check'); app.setS('fights', []);
  // tenant + oil through the API
  r = await post('/api/hkv', { on: true, unit: 'units', add: { m: '2026-11', v: 123.5 } }); let k = await r.json(); assert.ok(k.on && k.rows.some(x => x.m === '2026-11' && x.v === 123.5));
  assert.equal((await post('/api/hkv', { add: { m: 'x', v: 1 } })).status, 400); k = await (await post('/api/hkv', { del: '2026-11' })).json(); assert.equal(k.rows.length, 0);
  r = await post('/api/oil', { lead: 21, add: { d: '2026-10-01', l: 2000, eur: 2300 } }); let o = await r.json(); assert.equal(o.rows[0].per100, 115); assert.equal(o.avg100, 115);
  assert.equal((await post('/api/oil', { add: { d: '2026-10-02', l: -5, eur: 1 } })).status, 400); app.setS('oil', null);
  const pl = await (await fetch(base + '/api/plus', { headers: { cookie } })).json(); assert.ok(Array.isArray(pl.yoy.months) && pl.heater && pl.hkv && pl.oil);
  await post('/api/heater', { kind: 'oil', year: 2008 });
  const rep = await (await fetch(base + '/api/balance?format=html&lang=de', { headers: { cookie } })).text(); assert.match(rep, /Heizungsanlage/); assert.match(rep, /GModG/); assert.doesNotMatch(rep, /60b/);
  app.setS('heater', null); app.setS('hkv', null);
  ok('comparison features: heating check due dates, mould levels, bedtime, two controllers, tenant and oil entries, installer report');
}
{ // electricity rules: surplus with hysteresis, hand-off hold, cheap hours of § 14a module 3, SG-Ready limits
  const { createRequire } = await import('node:module'); const rq = createRequire(import.meta.url);
  const ER = rq('../app/energyrules.js'); const store = {}; const acts = []; let grid = 0; const dev = { 'd:1:switch:0': false, 'd:2:switch:0': false, 'd:2:switch:1': false };
  const er = ER.create({ getS: (k, d) => (k in store ? store[k] : d), setS: (k, v) => { store[k] = v; }, note: () => {}, TK: k => k, dynNow: () => null, fetchJson: async () => ({ result: { gridPower: grid } }),
    deviceItems: async () => [{ id: 'd:9:em:0', kind: 'meter', name: 'EM', values: { power: grid } }, ...Object.entries(dev).map(([id, on]) => ({ id, kind: 'outlet', name: id, values: { on } }))],
    thingAct: async (id, prop, v) => { acts.push([id, v]); dev[id] = v; } });
  er.clean({ meter: { src: 'thing', id: 'd:9:em:0' }, rules: [{ id: 'd:1:switch:0', mode: 'surplus', minW: 300, minOn: 10 }] });
  let T = new Date(2027, 4, 10, 12, 0).getTime(); const at = () => new Date(T += 60000);
  grid = -500; await er.tick(at()); await er.tick(at()); assert.equal(dev['d:1:switch:0'], false, 'needs 3 readings'); await er.tick(at()); assert.equal(dev['d:1:switch:0'], true, 'surplus -> on');
  grid = 50; for (let i = 0; i < 4; i++) await er.tick(at()); assert.equal(dev['d:1:switch:0'], true, 'small import is fine');
  grid = 400; for (let i = 0; i < 3; i++) await er.tick(at()); assert.equal(dev['d:1:switch:0'], true, 'minOn 10 min'); for (let i = 0; i < 6; i++) await er.tick(at()); assert.equal(dev['d:1:switch:0'], false, 'import -> off');
  grid = -800; for (let i = 0; i < 3; i++) await er.tick(at()); assert.equal(dev['d:1:switch:0'], true); dev['d:1:switch:0'] = false; for (let i = 0; i < 5; i++) await er.tick(at()); assert.equal(dev['d:1:switch:0'], false, 'off by hand: 3 h hold');
  acts.length = 0; dev['d:3:x'] = true; // a plug switched on by hand is never switched off by a rule
  er.clean({ meter: null, rules: [{ id: 'd:3:x', mode: 'cheap' }], m14a: { nt: [['22:00', '06:00']], ht: [['17:00', '20:00']], ct: { nt: 5, st: 10, ht: 15 } }, hpKwh: 4000 });
  T = new Date(2027, 4, 10, 12, 0).getTime(); await er.tick(at()); assert.equal(dev['d:3:x'], true); assert.equal(er.tier(new Date(2027, 4, 10, 23, 0)), 'nt'); assert.equal(er.tier(new Date(2027, 4, 10, 18, 0)), 'ht'); assert.equal(er.tier(new Date(2027, 4, 10, 12, 0)), 'st');
  assert.equal(er.m14aGain(4000), 33);
  // SG-Ready: dear hour -> pause at most 2 h, then normal
  er.clean({ rules: [], sg: { r1: 'd:2:switch:0', r2: 'd:2:switch:1', block: true, cheap: true }, m14a: { nt: [['22:00', '06:00']], ht: [['17:00', '20:00']] } });
  T = new Date(2027, 4, 10, 17, 0).getTime(); await er.tick(at()); assert.deepEqual([dev['d:2:switch:0'], dev['d:2:switch:1']], [false, true], 'pause in the high tier');
  T += 125 * 60000; await er.tick(at()); assert.deepEqual([dev['d:2:switch:0'], dev['d:2:switch:1']], [false, false], 'pause at most 2 h');
  T = new Date(2027, 4, 10, 23, 0).getTime(); await er.tick(at()); assert.deepEqual([dev['d:2:switch:0'], dev['d:2:switch:1']], [true, false], 'run more in the low tier');
  assert.throws(() => er.clean({ meter: { src: 'evcc', url: 'ftp://x' } }));
  const r = await fetch(base + '/api/erules', { headers: { cookie } }); assert.equal(r.status, 200); const j = await r.json(); assert.ok(j.cfg && j.live && Array.isArray(j.items));
  const hp = await (await fetch(base + '/api/hpcheck', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ start: true, flow: 55 }) })).json(); assert.ok(hp.test.from && hp.test.flow === 55);
  { // ebusd /data: temperatures, modulation, pressure; read only
    const http = await import('node:http'); const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify({ global: { version: '23.2' }, bai: { messages: { FlowTemp: { fields: { temp: { value: 47.5, unit: '°C' }, sensor: { value: 'ok' } } }, PartloadHcKW: { fields: { '0': { value: 38, unit: '' } } }, WaterPressure: { fields: { press: { value: 1.6, unit: 'bar' } } }, Status01: { fields: { '0': { value: 'on' } } } } } })); }).listen(0, '127.0.0.1');
    await new Promise(r => srv.once('listening', r));
    const K = rq('../app/things/index.js').KINDS.ebusd; const it = await K.items({ url: 'http://127.0.0.1:' + srv.address().port });
    srv.close(); assert.deepEqual(it.map(x => [x.kind, Object.values(x.values)[0]]), [['temp', 47.5], ['pct', 38], ['pressure', 1.6]]); assert.ok(it.every(x => !x.writable.length) && !K.act);
  }
  ok('electricity rules: solar surplus with hysteresis and minimum time, hand-off hold, § 14a tiers and gain, SG-Ready pause limit, heat pump flow test');
}
{ // "Wenn-Dann" rules and scenes (app/automate.js) with a fake house and a fake clock
  const A = require('../app/automate.js'); const SS = {}; const dev = { 'd:1:a': { on: false, power: 300 }, 'd:1:b': { on: false, brightness: 0 }, 'r:mock:1': { temp: 20, target: 21 } };
  let T = new Date(2027, 0, 11, 6, 59).getTime(); let pres = 'home'; let price = 'mid'; const pushes = [], notes = [], rooms = [];
  const items = async () => Object.entries(dev).map(([id, values]) => ({ id, kind: id.startsWith('r:') ? 'room' : 'outlet', name: id, values: { ...values } }));
  const a = A.create({ getS: (k, d) => k in SS ? JSON.parse(SS[k]) : d, setS: (k, v) => { SS[k] = JSON.stringify(v); }, items, act: async (id, prop, v) => { if (id === 'd:9:x') throw new Error('offline'); dev[id][prop] = v; },
    roomSet: async (id, t) => { rooms.push([id, t]); dev[id].target = t; }, push: async (who, text) => pushes.push(text), note: m => notes.push(m), TK: (k, v) => k + ':' + (v.n || ''),
    presence: () => pres, sun: () => ({ rise: new Date(2027, 0, 11, 8, 10).getTime(), set: new Date(2027, 0, 11, 16, 40).getTime() }), price: () => price, now: () => new Date(T) });
  const tick = async (min = 1) => { T += min * 60000; await a.tick(); };
  assert.throws(() => A.cleanRule({ name: 'x', when: { type: 'time', at: '25:00' }, do: [{ type: 'push', text: 'x' }] }));
  assert.throws(() => A.cleanRule({ name: 'x', when: { type: 'time', at: '07:00' }, do: [{ type: 'wait', min: 5 }] }), 'only waiting is not a rule');
  assert.throws(() => A.cleanRule({ name: '', when: { type: 'time', at: '07:00' }, do: [{ type: 'push', text: 'x' }] }));
  assert.equal(A.cleanRule({ name: 'x', when: { type: 'time', at: '07:00' }, do: [{ type: 'device', id: 'r:mock:1', prop: 'on', v: true }, { type: 'push', text: 'y' }] }).do.length, 1, 'a room is not a switch');
  a.save({ scenes: [{ id: 'evening', name: 'Abend', do: [{ type: 'device', id: 'd:1:b', prop: 'brightness', v: 40 }, { type: 'device', id: 'd:1:b', prop: 'on', v: true }] }],
    rules: [
      { id: 'morning', name: 'Morgens', when: { type: 'time', at: '07:00', days: [1, 2, 3, 4, 5] }, if: [{ type: 'presence', state: 'home' }], do: [{ type: 'device', id: 'd:1:a', prop: 'on', v: true }, { type: 'wait', min: 30 }, { type: 'device', id: 'd:1:a', prop: 'on', v: false }] },
      { id: 'washer', name: 'Waschmaschine fertig', when: { type: 'value', id: 'd:1:a', prop: 'power', op: '<', v: 5, forMin: 3 }, do: [{ type: 'push', text: 'Waschmaschine ist fertig' }] },
      { id: 'dusk', name: 'Dämmerung', when: { type: 'sun', ev: 'set', off: -10 }, do: [{ type: 'scene', sid: 'evening' }] },
      { id: 'cold', name: 'Kalt', when: { type: 'value', id: 'r:mock:1', prop: 'temp', op: '<', v: 18 }, if: [{ type: 'time', from: '06:00', to: '22:00' }], do: [{ type: 'room', id: 'r:mock:1', temp: 22 }] },
      { id: 'gone', name: 'Weg', when: { type: 'presence', state: 'away' }, do: [{ type: 'device', id: 'd:9:x', prop: 'on', v: false }, { type: 'push', text: 'Alle weg' }] },
      { id: 'bad', name: 'Kaputt', when: { type: 'time', at: '07:00', days: [0] }, do: [{ type: 'scene', sid: 'nope' }, { type: 'push', text: 'z' }] },
    ] });
  assert.equal(JSON.parse(SS.autos).rules.find(r => r.id === 'bad').do.length, 1, 'a missing scene is dropped on save');
  await a.tick(); assert.equal(dev['d:1:a'].on, false, '06:59: nothing yet');
  await tick(); assert.equal(dev['d:1:a'].on, true, '07:00 on a Monday, someone home -> on'); await a.tick(); assert.equal(JSON.parse(SS.autosRuns).morning.length, 1, 'once per minute only');
  await tick(29); assert.equal(dev['d:1:a'].on, true); await tick(1); assert.equal(dev['d:1:a'].on, false, 'after waiting 30 min -> off');
  // washer: power must stay low for 3 minutes, start-up never fires
  dev['d:1:a'].power = 300; await tick(); dev['d:1:a'].power = 2; await tick(); await tick(); assert.equal(pushes.length, 0, 'not yet 3 min'); await tick(); await tick(); assert.deepEqual(pushes, ['Waschmaschine ist fertig']);
  await tick(); await tick(); assert.equal(pushes.length, 1, 'fires once per drop'); dev['d:1:a'].power = 1500; await tick(); dev['d:1:a'].power = 1; await tick(); await tick(3); assert.equal(pushes.length, 2, 'again after the next run');
  // sunset -10 min runs the scene; cold room inside the time window
  T = new Date(2027, 0, 11, 16, 29).getTime(); await tick(); assert.deepEqual(dev['d:1:b'], { on: true, brightness: 40 }, 'scene at sunset - 10');
  dev['r:mock:1'].temp = 17.5; await tick(); assert.deepEqual(rooms, [['r:mock:1', 22]], 'room below 18 -> 22');
  // presence edge with a failing device: the rest still runs, the trace has the error
  pres = 'away'; await tick(); assert.equal(pushes.at(-1), 'Alle weg'); const tr = JSON.parse(SS.autosRuns).gone[0]; assert.equal(tr.acts[0].ok, false); assert.equal(tr.acts[1].ok, true); assert.ok(notes.includes('autoErr:Weg'));
  // a condition that fails is traced as skipped
  T = new Date(2027, 0, 12, 6, 59).getTime(); await tick(); const mr = JSON.parse(SS.autosRuns).morning[0]; assert.equal(mr.kind, 'skip'); assert.equal(mr.conds[0].ok, false);
  // loop protection: 12 runs per hour at most
  a.save({ rules: [{ id: 'loop', name: 'Schleife', when: { type: 'value', id: 'd:1:a', prop: 'on', op: '=', v: true }, do: [{ type: 'push', text: 'l' }] }] });
  const p0 = pushes.length; dev['d:1:a'].on = false; await tick(); for (let i = 0; i < 15; i++) { dev['d:1:a'].on = true; await tick(); dev['d:1:a'].on = false; await tick(); }
  assert.equal(pushes.length - p0, 12, 'at most 12 an hour'); assert.ok(notes.includes('autoLoop:Schleife'));
  // test button: nothing switched, every part explained
  const before = JSON.stringify(dev); const tt = await a.test({ name: 'T', when: { type: 'value', id: 'r:mock:1', prop: 'temp', op: '<', v: 18 }, if: [{ type: 'presence', state: 'home' }], do: [{ type: 'device', id: 'd:1:a', prop: 'on', v: true }, { type: 'device', id: 'd:7:gone', prop: 'on', v: true }] });
  assert.equal(JSON.stringify(dev), before); assert.equal(tt.trigger.now, true); assert.equal(tt.trigger.cur, 17.5); assert.equal(tt.conds[0].ok, false); assert.deepEqual(tt.acts.map(x => x.ok), [true, false]); assert.equal(tt.wouldRun, false);
  const t2 = await a.test({ name: 'T', when: { type: 'time', at: '07:00', days: [1] }, do: [{ type: 'push', text: 'x' }] }); assert.equal(new Date(t2.trigger.next).getDay(), 1);
  assert.deepEqual(await a.snapshot(['d:1:b', 'r:mock:1', 'x:none']), [{ type: 'device', id: 'd:1:b', prop: 'on', v: true }, { type: 'device', id: 'd:1:b', prop: 'brightness', v: 40 }, { type: 'room', id: 'r:mock:1', temp: 22 }]);
  // through the server: list, save, test, run a scene on the simulated house
  const g = await (await fetch(base + '/api/autos', { headers: { cookie } })).json(); assert.ok(Array.isArray(g.items) && g.items.some(x => x.id.startsWith('r:')) && g.items.some(x => x.id.startsWith('h:')));
  const lamp = g.items.find(x => x.id.startsWith('h:') && typeof (x.values || {}).on === 'boolean');
  const sv = await fetch(base + '/api/autos', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ scenes: [{ name: 'Alles an', do: [{ type: 'device', id: lamp.id, prop: 'on', v: true }] }], rules: [] }) }); assert.equal(sv.status, 200); const sj = await sv.json();
  const rs = await fetch(base + '/api/scenes/run', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ id: sj.scenes[0].id }) }); assert.equal(rs.status, 200); assert.ok((await rs.json()).acts[0].ok);
  const bad = await fetch(base + '/api/autos', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ rules: [{ name: 'x', when: { type: 'nope' }, do: [] }] }) }); assert.equal(bad.status, 400);
  const te = await fetch(base + '/api/autos/test', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ rule: { name: 'x', when: { type: 'time', at: '07:00' }, do: [{ type: 'device', id: lamp.id, prop: 'on', v: false }] } }) }); assert.equal(te.status, 200); assert.ok((await te.json()).acts[0].ok);
  ok('rules and scenes: time + days + presence, wait, value held for minutes (washer done), sunset offset, room temperature, failing device traced, skipped runs traced, loop protection, test without switching, scene from current state, API');
}
{ // history of every device value, hourly roll-up, energy per device and base load (app/history.js)
  const { DatabaseSync } = await import('node:sqlite'); const mdb = new DatabaseSync(':memory:'); const SS = {};
  let W = 2000; const lamp = { on: true, brightness: 50 };
  const Hs = require('../app/history.js').create({ db: mdb, getS: (k, d) => k in SS ? SS[k] : d, setS: (k, v) => { SS[k] = v; },
    items: async () => [{ id: 'd:1:fridge', kind: 'outlet', name: 'Kühlschrank', values: { on: true, power: W } }, { id: 'h:x/1', kind: 'light', name: 'Lampe', values: lamp }, { id: 'c:tv:x', kind: 'tv', name: 'TV', unknown: true, values: { on: true } }, { id: 'r:z', kind: 'room', name: 'R', values: { temp: 20 } }, { id: 'h:x/2', kind: 'sensor', name: 'S', values: { label: 'x', temp: null } }] });
  const t0 = new Date(2027, 0, 4, 0, 0).getTime();   // Monday 00:00
  for (let m = 0; m < 4 * 24 * 60; m += 5) { const h = new Date(t0 + m * 60000).getHours(); W = h >= 2 && h < 5 ? 40 : 2000; lamp.on = h >= 18; await Hs.tick(t0 + m * 60000); }
  const now = t0 + 4 * 24 * 60 * 60000 - 60000;
  assert.equal(mdb.prepare("SELECT COUNT(*) n FROM hist WHERE id='r:z'").get().n, 0, 'rooms not here'); assert.equal(mdb.prepare("SELECT COUNT(*) n FROM hist WHERE id='c:tv:x'").get().n, 0, 'unknown on/off not written down'); assert.equal(mdb.prepare("SELECT COUNT(*) n FROM hist WHERE id='h:x/2'").get().n, 0, 'no numbers, nothing kept');
  const hh = mdb.prepare("SELECT * FROM hist_h WHERE id='d:1:fridge' AND prop='power' ORDER BY hour").all(); assert.equal(hh.length, 4 * 24 - 1, 'finished hours rolled up'); assert.equal(hh[0].av, 2000); assert.equal(hh[3].av, 40);
  const s24 = Hs.series('h:x/1', 'on', '24h', now); assert.ok(s24.length > 280 && s24.length <= 289, 'raw 5-minute points for a day');
  const s7 = Hs.series('d:1:fridge', 'power', '7d', now); assert.equal(s7.length, 96, 'hours for a week (finished + current)');
  const e = Hs.energy(35, now); const f = e.devices.find(d => d.id === 'd:1:fridge');
  assert.ok(Math.abs(f.today - (21 * 2 + 3 * 0.04) ) < 2.1, 'kWh today ' + f.today); assert.equal(f.base, 40, 'base load = lowest night hour'); assert.equal(Math.round(f.baseYear), 350); assert.equal(f.eurBase, Math.round(350.4 * 35) / 100);
  assert.ok(f.year > 15000 && f.year < 16500, 'year estimate ' + f.year); assert.equal(e.devices.length, 1, 'only devices with power');
  assert.match(Hs.csv('d:1:fridge', 'power', '7d'), /^time;value;min;max\n\d{4}-/);
  // devices without a meter: estimate from on-time, only when switched on, watts per device
  assert.deepEqual(e.estCands.map(c => c.id), ['h:x/1'], 'lamp is a candidate, fridge (metered) is not'); assert.equal(e.estOn, false);
  const e2 = Hs.energy(35, now, { on: true, w: {} }); const l2 = e2.devices.find(d => d.id === 'h:x/1');
  assert.ok(l2 && l2.est, 'estimated lamp listed'); assert.ok(Math.abs(l2.d7 - 4 * (6 * 8 + 18 * 0.3) / 1000) < 0.01, 'kWh from on-time ' + l2.d7); assert.ok(Math.abs(l2.onH7 - 24) < 0.6, 'on hours ' + l2.onH7);
  const l3 = Hs.energy(35, now, { on: true, w: { 'h:x/1': { on: 100, off: 0 } } }).devices.find(d => d.id === 'h:x/1'); assert.ok(Math.abs(l3.d7 - 2.4) < 0.05, 'own watts ' + l3.d7); assert.equal(l3.wOn, 100);
  const e4 = Hs.energy(35, now, { on: true, w: {}, fixed: [{ name: 'Router', w: 10 }] }); const rt = e4.devices.find(d => d.fixed);
  assert.equal(rt.name, 'Router'); assert.equal(Math.round(rt.year), 88, 'always on: 10 W x 8760 h'); assert.equal(rt.base, 10); assert.equal(e4.estFixed.length, 1);
  assert.equal(Hs.energy(35, now, { on: false, fixed: [{ name: 'Router', w: 10 }] }).devices.some(d => d.fixed), false, 'nothing while switched off');
  // raw points older than 10 days go, hours stay
  await Hs.tick(t0 + 12 * 86400000); assert.equal(mdb.prepare("SELECT COUNT(*) n FROM hist WHERE at < ?").get(t0 + 2 * 86400000).n, 0); assert.ok(mdb.prepare("SELECT COUNT(*) n FROM hist_h").get().n > 200);
  assert.ok(Hs.list().some(x => x.id === 'h:x/1' && x.props.includes('brightness') && x.name === 'Lampe'));
  // through the server
  const r1 = await fetch(base + '/api/hist?id=x&prop=on', { headers: { cookie } }); assert.equal(r1.status, 400);
  const r2 = await fetch(base + '/api/hist?id=h:hk-demo/2/8&prop=on&range=7d', { headers: { cookie } }); assert.equal(r2.status, 200); assert.ok(Array.isArray((await r2.json()).points));
  const r3 = await fetch(base + '/api/hist/energy', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ ct: 31.5 }) }); assert.equal((await r3.json()).ct, 31.5);
  const r4 = await fetch(base + '/api/hist/energy', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ ct: -3 }) }); assert.equal(r4.status, 400);
  const pj = b => fetch(base + '/api/hist/energy', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  assert.equal((await (await fetch(base + '/api/hist/energy', { headers: { cookie } })).json()).estOn, false, 'estimate off by default');
  assert.equal((await (await pj({ estOn: true })).json()).estOn, true); assert.equal((await pj({ estW: { id: 'c:pc:1', on: 9999 } })).status, 400); assert.equal((await pj({ estW: { id: 'bad id!', on: 5 } })).status, 400);
  assert.equal((await (await pj({ estW: { id: 'c:pc:1', on: 15, off: '' } })).json()).ct, 31.5, 'price kept when only watts change'); assert.equal((await pj({ estFixed: [{ name: 'Router', w: 'x' }] })).status, 400); assert.equal((await pj({ estFixed: Array(31).fill({ name: 'a', w: 1 }) })).status, 400);
  assert.deepEqual((await (await pj({ estFixed: [{ name: ' Router ', w: 11.26 }, { name: '', w: '' }] })).json()).estFixed, [{ name: 'Router', w: 11.3 }], 'saved, empty rows dropped');
  assert.equal((await (await pj({ estOn: false })).json()).estOn, false);
  ok('history: every device value every 5 min, hourly roll-up kept, raw 10 days, chart ranges, CSV, energy per device with base load and year estimate, estimate from on-time for devices without a meter, API');
}
{ // start page per person: blocks, order, favourites; favourite devices switch through one route
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  const lj = await (await post('/api/layout', { order: ['week', 'bogus', 'rooms'], hidden: ['scenes', 'x'], favs: ['scene:abc', 'h:hk-demo/2/8', 'r:mock:1', '<script>', 'h:hk-demo/2/8'] })).json();
  assert.deepEqual(lj, { order: ['week', 'rooms', 'favs', 'scenes'], hidden: ['scenes'], favs: ['scene:abc', 'h:hk-demo/2/8'] });
  const st2 = await (await fetch(base + '/api/state', { headers: { cookie } })).json(); assert.deepEqual(st2.layout, lj);
  assert.equal((await post('/api/fav/act', { id: 'h:hk-demo/3/8', on: true })).status, 200); assert.equal((await post('/api/fav/act', { id: 'h:hk-demo/3/8', on: 'yes' })).status, 400); assert.equal((await post('/api/fav/act', { id: 'r:mock:1', on: true })).status, 400);
  ok('start page: blocks order and hidden per person, favourites cleaned, favourite devices switch');
}
{ // new integrations against simulated devices that answer as the official documents describe
  const net = await import('node:net'); const http = await import('node:http'); const MK = require('../app/things/index.js').KINDS;
  // SunSpec over Modbus TCP: "SunS" at 40000, model 1 (common), 103 (three-phase inverter, int+SF), 203 (meter), end marker
  const R = new Array(200).fill(0); const w = (a, v) => { R[a - 40000] = v & 0xffff; }; const ws = (a, txt, n) => { for (let i = 0; i < n; i++) w(a + i, ((txt.charCodeAt(2 * i) || 0) << 8) | (txt.charCodeAt(2 * i + 1) || 0)); };
  w(40000, 0x5375); w(40001, 0x6e53); w(40002, 1); w(40003, 66); ws(40004, 'SMA', 16); ws(40020, 'STP 10.0', 16);
  let a = 40070; w(a, 103); w(a + 1, 50); const d = a + 2; w(d + 12, 4321); w(d + 13, 0); w(d + 22, 0); w(d + 23, 52340); w(d + 24, 3); w(d + 32, 412); w(d + 35, -1); w(d + 36, 4);
  a = 40122; w(a, 203); w(a + 1, 105); const m0 = a + 2; w(m0 + 16, -1520); w(m0 + 20, 0); w(m0 + 36, 0); w(m0 + 37, 9000); w(m0 + 44, 0); w(m0 + 45, 12000); w(m0 + 52, 0);
  a = 40122 + 107; // end marker beyond our array: answer 0xffff
  const reg = i => (i - 40000 >= 0 && i - 40000 < R.length) ? R[i - 40000] : 0xffff;
  const msrv = net.createServer(sk => { sk.on('data', q => { const id = q.readUInt16BE(0), fn = q.readUInt8(7), ad = q.readUInt16BE(8), n = q.readUInt16BE(10);
    if (fn !== 3 || ad < 40000) { const e = Buffer.alloc(9); e.writeUInt16BE(id, 0); e.writeUInt16BE(3, 4); e.writeUInt8(q.readUInt8(6), 6); e.writeUInt8(0x83, 7); e.writeUInt8(2, 8); return sk.write(e); }
    const b = Buffer.alloc(9 + n * 2); b.writeUInt16BE(id, 0); b.writeUInt16BE(3 + n * 2, 4); b.writeUInt8(q.readUInt8(6), 6); b.writeUInt8(3, 7); b.writeUInt8(n * 2, 8); for (let i = 0; i < n; i++) b.writeUInt16BE(reg(ad + i), 9 + i * 2); sk.write(b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => msrv.once('listening', r));
  const si = await MK.sunspec.items({ host: '127.0.0.1', port: String(msrv.address().port), unit: '3' }); msrv.close();
  assert.equal(si.length, 2); assert.equal(si[0].name, 'SMA STP 10.0'); assert.deepEqual(si[0].values, { solar: 4321, energy: 52340, dc: 0, temp: 41.2, status: 'mppt' });
  assert.equal(si[1].kind, 'meter'); assert.equal(si[1].values.power, -1520); assert.equal(si[1].values.imp, 12); assert.equal(si[1].values.exp, 9);
  await assert.rejects(MK.sunspec.items({ host: '127.0.0.1', port: '1', unit: '1' })); await assert.rejects(MK.sunspec.items({ host: 'a b', port: '502' }));
  // ESPHome web_server: /events sends every state once; POST /switch/<id>/turn_on
  const calls = []; const esrv = http.createServer((q, r) => {
    if (q.url === '/events') { r.writeHead(200, { 'Content-Type': 'text/event-stream' }); r.write('event: ping\ndata: {"title":"x"}\n\n');
      for (const e of [{ id: 'sensor-wohnzimmer_temperatur', name: 'Wohnzimmer Temperatur', value: 21.46, state: '21.5 °C' }, { id: 'sensor-wohnzimmer_feuchte', name: 'Wohnzimmer Feuchte', value: 48, state: '48 %' }, { id: 'switch-pumpe', name: 'Pumpe', value: true, state: 'ON' }, { id: 'light-flur', name: 'Flur', state: 'ON', brightness: 128 }, { id: 'binary_sensor-haustuer', name: 'Haustür', value: false, state: 'OFF' }, { id: 'sensor-leistung', name: 'Leistung', value: 0.35, state: '0.35 kW' }])
        r.write('event: state\ndata: ' + JSON.stringify(e) + '\n\n'); return; }
    calls.push(q.method + ' ' + q.url); r.end(); }).listen(0, '127.0.0.1'); await new Promise(r => esrv.once('listening', r));
  const ec = { url: 'http://127.0.0.1:' + esrv.address().port }; const ei = await MK.esphome.items(ec);
  assert.deepEqual(ei.map(x => x.kind), ['temp', 'hum', 'outlet', 'light', 'contact', 'meter']); assert.equal(ei[0].values.temp, 21.5); assert.equal(ei[3].values.brightness, 50); assert.equal(ei[5].values.power, 350);
  await MK.esphome.act(ec, 'switch-pumpe', 'on', false); await MK.esphome.act(ec, 'light-flur', 'brightness', 40); await assert.rejects(MK.esphome.act(ec, 'sensor-leistung', 'on', true)); await assert.rejects(MK.esphome.act(ec, 'switch-../x', 'on', true));
  esrv.closeAllConnections(); esrv.close(); assert.deepEqual(calls, ['POST /switch/pumpe/turn_off', 'POST /light/flur/turn_on?brightness=102']);
  // Sonos: device description + AVTransport / RenderingControl SOAP
  const sc = []; let vol = 25, st = 'PLAYING'; const ssrv = http.createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => {
    if (q.url === '/xml/device_description.xml') return r.end('<root><device><roomName>Küche</roomName></device></root>');
    const act = /#(\w+)"/.exec(q.headers.soapaction || '')[1]; sc.push(act);
    const body = act === 'GetTransportInfo' ? `<CurrentTransportState>${st}</CurrentTransportState>` : act === 'GetVolume' ? `<CurrentVolume>${vol}</CurrentVolume>` : act === 'GetPositionInfo' ? '<TrackMetaData>&lt;DIDL-Lite&gt;&lt;dc:title&gt;Song&lt;/dc:title&gt;&lt;dc:creator&gt;Band&lt;/dc:creator&gt;&lt;/DIDL-Lite&gt;</TrackMetaData>' : '';
    if (act === 'SetVolume') vol = Number(/<DesiredVolume>(\d+)/.exec(b)[1]); if (act === 'Pause') st = 'PAUSED_PLAYBACK';
    r.end(`<s:Envelope><s:Body><u:${act}Response>${body}</u:${act}Response></s:Body></s:Envelope>`); }); }).listen(1400, '127.0.0.1');
  const ok1400 = await new Promise(r => { ssrv.once('listening', () => r(true)); ssrv.once('error', () => r(false)); });
  if (ok1400) {
    const so = await MK.sonos.items({ host: '127.0.0.1' }); assert.deepEqual(so[0].values, { on: true, volume: 25, title: 'Band - Song' }); assert.equal(so[0].name, 'Küche');
    await MK.sonos.act({ host: '127.0.0.1' }, 'player', 'volume', 140); await MK.sonos.act({ host: '127.0.0.1' }, 'player', 'on', false); assert.equal(vol, 100); assert.equal(st, 'PAUSED_PLAYBACK');
    ssrv.close();
  }
  await assert.rejects(MK.sonos.items({ host: 'x/../y z' }));
  ok('integrations: SunSpec inverter + meter over Modbus TCP, ESPHome states and switching, Sonos play/pause/volume' + (ok1400 ? '' : ' (Sonos port busy, skipped)'));
}
{ // Homematic IP through a simulated CCU (JSON-RPC) and Bosch Smart Home through a simulated controller (TLS with client certificate)
  const http = await import('node:http'); const https = require('node:https');
  const H = require('../app/drivers/hmip.js'); const calls = []; let sess = 0;
  const V = { '0001:0': { LOW_BAT: false, UNREACH: false }, '0001:1': { ACTUAL_TEMPERATURE: '19.600000', SET_POINT_TEMPERATURE: '21.000000', SET_POINT_MODE: '1', LEVEL: '0.350000', HUMIDITY: '', WINDOW_STATE: '0' },
    '0002:0': { LOW_BAT: true }, '0002:1': { STATE: '2' }, '0003:0': {}, '0003:2': { STATE: true }, '0003:3': { STATE: true }, '0003:4': { STATE: false }, '0003:6': { POWER: '12.500000' } };
  const DEVS = [{ address: '0001', name: 'Bad Thermostat', type: 'HmIP-eTRV-2', interface: 'HmIP-RF', channels: [{ address: '0001:0', index: 0, channelType: 'MAINTENANCE' }, { address: '0001:1', index: 1, channelType: 'HEATING_CLIMATECONTROL_TRANSCEIVER', name: 'Bad' }] },
    { address: '0002', name: 'Fenster Küche', type: 'HmIP-SRH', interface: 'HmIP-RF', channels: [{ address: '0002:0', index: 0, channelType: 'MAINTENANCE' }, { address: '0002:1', index: 1, channelType: 'ROTARY_HANDLE_TRANSCEIVER', name: 'Fenster Küche' }] },
    { address: '0003', name: 'Steckdose', type: 'HmIP-PSM', interface: 'HmIP-RF', channels: [{ address: '0003:0', index: 0, channelType: 'MAINTENANCE' }, { address: '0003:2', index: 2, channelType: 'SWITCH_TRANSMITTER', name: 'Steckdose' }, { address: '0003:3', index: 3, channelType: 'SWITCH_VIRTUAL_RECEIVER' }, { address: '0003:4', index: 4, channelType: 'SWITCH_VIRTUAL_RECEIVER' }, { address: '0003:6', index: 6, channelType: 'ENERGIE_METER_TRANSMITTER' }] }];
  const ccu = http.createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => { const j = JSON.parse(b); const P = j.params || {}; let res = null, err = null;
    if (j.method === 'Session.login') { if (P.username === 'Admin' && P.password === 'pw') res = 'S' + (++sess); else err = { message: 'invalid username or password' }; }
    else if (P._session_id_ !== 'S' + sess) err = { message: 'access denied' };
    else if (j.method === 'Device.listAllDetail') res = DEVS; else if (j.method === 'Interface.getParamset') res = V[P.address] || {};
    else if (j.method === 'Interface.setValue') { calls.push([P.address, P.valueKey, P.value]); res = true; }
    r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify({ version: '1.1', result: res, error: err })); }); }).listen(0, '127.0.0.1');
  await new Promise(r => ccu.once('listening', r)); const cu = 'http://127.0.0.1:' + ccu.address().port;
  await assert.rejects(H.create({ url: cu, user: 'Admin', pass: 'no' }).test(), /login/);
  const hm = H.create({ url: cu, user: 'Admin', pass: 'pw' }); assert.deepEqual(await hm.test(), { thermostats: 1, plugs: 1, devices: 3 });
  const hz = (await hm.status()).zones; assert.deepEqual(hz, [{ aid: '0001', name: 'Bad Thermostat', temp: 19.6, target: 21, mode: 1, heating: 1, humidity: null, valve: 35, batteryLow: 0, window: false, offline: false }]);
  const ht = await hm.things(); assert.deepEqual(ht.map(x => [x.key, x.kind]), [['0002:1', 'contact'], ['0003:2', 'outlet']]); assert.equal(ht[0].values.contact, 1); assert.equal(ht[0].values.battery, 10); assert.equal(ht[1].values.power, 12.5);
  await hm.set('0001', 22.3, 1); await hm.set('0001', null, 3); await hm.set('0001', null, 0); await hm.thing('0003:2', 'on', false); await assert.rejects(hm.thing('0002:1', 'on', true));
  sess++;   // the CCU forgot the session: one new login, then it works
  await hm.thing('0003:2', 'on', true);
  ccu.close(); assert.deepEqual(calls, [['0001:1', 'CONTROL_MODE', 1], ['0001:1', 'SET_POINT_TEMPERATURE', 22.5], ['0001:1', 'CONTROL_MODE', 0], ['0001:1', 'CONTROL_MODE', 1], ['0001:1', 'SET_POINT_TEMPERATURE', 4.5], ['0003:3', 'STATE', false], ['0003:3', 'STATE', true]]);
  // Bosch: pairing on 8443 (system password + button), then 8444 only with the paired client certificate
  const B = require('../app/drivers/bosch.js'); const srvC = B.selfSigned('shc'); let paired = null; const puts = []; let button = true;
  const S1 = https.createServer({ ...srvC }, (q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => {
    if (q.method === 'POST' && q.url === '/smarthome/clients') { if (Buffer.from(q.headers.systempassword || '', 'base64').toString() !== 'sys') { r.statusCode = 401; return r.end(); } if (!button) { r.statusCode = 400; return r.end(); } const j = JSON.parse(b); assert.ok(j.id.startsWith('oss_') && j.certificate.includes('BEGIN CERTIFICATE')); paired = j.certificate; r.statusCode = 201; return r.end(); }
    r.statusCode = 404; r.end(); }); }).listen(0, '127.0.0.1');
  const S2 = https.createServer({ ...srvC, requestCert: true, rejectUnauthorized: false }, (q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => {
    const pc = q.socket.getPeerCertificate(); if (!pc || !pc.raw || !paired || new (require('node:crypto').X509Certificate)(paired).fingerprint256 !== pc.fingerprint256) { r.statusCode = 401; return r.end(); }
    r.setHeader('Content-Type', 'application/json');
    if (q.url === '/smarthome/devices') return r.end(JSON.stringify([{ id: 'roomClimateControl_hz_1', deviceModel: 'ROOM_CLIMATE_CONTROL', roomId: 'hz_1', name: '-RoomClimateControl-', status: 'AVAILABLE' }, { id: 'hdm:HomeMaticIP:TRV1', deviceModel: 'TRV', roomId: 'hz_1', name: 'Thermostat', batteryLevel: 'OK' }, { id: 'hdm:HomeMaticIP:PSM1', deviceModel: 'PSM', roomId: 'hz_1', name: 'Kaffee' }, { id: 'hdm:HomeMaticIP:SWD1', deviceModel: 'SWD', roomId: 'hz_1', name: 'Fenster', batteryLevel: 'LOW_BATTERY' }]));
    if (q.url === '/smarthome/rooms') return r.end(JSON.stringify([{ id: 'hz_1', name: 'Wohnzimmer' }]));
    if (q.url === '/smarthome/services') return r.end(JSON.stringify([{ id: 'RoomClimateControl', deviceId: 'roomClimateControl_hz_1', state: { operationMode: 'AUTOMATIC', setpointTemperature: 21.5, roomControlMode: 'HEATING' } }, { id: 'TemperatureLevel', deviceId: 'roomClimateControl_hz_1', state: { temperature: 20.1 } }, { id: 'ValveTappet', deviceId: 'hdm:HomeMaticIP:TRV1', state: { position: 40 } }, { id: 'PowerSwitch', deviceId: 'hdm:HomeMaticIP:PSM1', state: { switchState: 'OFF' } }, { id: 'PowerMeter', deviceId: 'hdm:HomeMaticIP:PSM1', state: { powerConsumption: 0 } }, { id: 'ShutterContact', deviceId: 'hdm:HomeMaticIP:SWD1', state: { value: 'OPEN' } }]));
    if (q.method === 'PUT') { puts.push([decodeURIComponent(q.url), JSON.parse(b)]); r.statusCode = 204; return r.end(); }
    r.statusCode = 404; r.end(); }); }).listen(0, '127.0.0.1');
  await Promise.all([new Promise(r => S1.once('listening', r)), new Promise(r => S2.once('listening', r))]);
  const https0 = https.request; https.request = (o, cb) => https0({ ...o, port: o.port === 8443 ? S1.address().port : o.port === 8444 ? S2.address().port : o.port }, cb);   // the test servers are not on 8443/8444
  try {
    await assert.rejects(B.pair('127.0.0.1', 'wrong'), /bosch password/); button = false; await assert.rejects(B.pair('127.0.0.1', 'sys'), /bosch button/); button = true;
    const cfg = await B.pair('127.0.0.1', 'sys'); assert.ok(cfg.key.includes('PRIVATE KEY') && !JSON.stringify(cfg).includes('"sys"'));
    await assert.rejects(B.create({ host: '127.0.0.1', ...B.selfSigned('other') }).test(), /login/);   // a certificate the controller does not know
    const bd = B.create(cfg); assert.deepEqual(await bd.test(), { thermostats: 1, plugs: 1, devices: 4 }); cfg.fp = bd.fp(); assert.ok(/^[0-9A-F:]{95}$/.test(cfg.fp));
    const b2 = B.create(cfg); const bz = (await b2.status()).zones;
    assert.deepEqual(bz, [{ aid: 'roomClimateControl_hz_1', name: 'Wohnzimmer', temp: 20.1, target: 21.5, mode: 3, heating: 1, valve: 40, humidity: null, batteryLow: 1, window: true, offline: false }]);
    const bt = await b2.things(); assert.deepEqual(bt.map(x => [x.kind, x.name]), [['outlet', 'Kaffee'], ['contact', 'Fenster']]);
    await b2.set('roomClimateControl_hz_1', 19, 1); await b2.set('roomClimateControl_hz_1', null, 3); await b2.thing('hdm:HomeMaticIP:PSM1', 'on', true); await assert.rejects(b2.thing('hdm:HomeMaticIP:SWD1', 'on', true));
    assert.deepEqual(puts.map(x => [x[0].replace('/smarthome/devices/', ''), x[1].setpointTemperature ?? x[1].operationMode ?? x[1].switchState]), [['roomClimateControl_hz_1/services/RoomClimateControl/state', 19], ['roomClimateControl_hz_1/services/RoomClimateControl/state', 'AUTOMATIC'], ['hdm:HomeMaticIP:PSM1/services/PowerSwitch/state', 'ON']]);
    await assert.rejects(B.create({ ...cfg, fp: 'AA:' + cfg.fp.slice(3) }).test(), /certificate changed/);   // another device on the controller's address
  } finally { https.request = https0; S1.close(); S2.close(); }
  // app routes: readonly/hosted refused is covered by the guards; here the API answers and keeps secrets on the server
  const g = await (await fetch(base + '/api/ext/hmip', { headers: { cookie } })).json(); assert.equal(g.on, false);
  assert.equal((await fetch(base + '/api/ext/hmip', { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify({ url: 'ftp://x' }) })).status, 400);
  ok('Homematic IP via CCU (rooms, plugs via receiver channel, contacts, session renew) and Bosch Smart Home (pairing, client certificate, pinned controller certificate)');
}
{ // printer (IPP), network device + Wake-on-LAN, solar forecast, JSON value, HTTP action in rules
  const http = await import('node:http'); const M2 = require('../app/things/more2.js'); const MK = require('../app/things/index.js').KINDS;
  const ipp = http.createServer((q, r) => { const ch = []; q.on('data', x => ch.push(x)); q.on('end', () => {
    const b = Buffer.concat(ch); assert.equal(b.readUInt16BE(2), 0x0b); if (q.url !== '/ipp/print') { r.statusCode = 404; return r.end(); }
    const out = [Buffer.from([2, 0, 0, 0, 0, 0, 0, 1, 0x04])]; const at = (tag, name, v) => { const n = Buffer.from(name); const vb = typeof v === 'number' ? (() => { const x = Buffer.alloc(4); x.writeInt32BE(v); return x; })() : Buffer.from(v); const h = Buffer.alloc(5 + n.length); h[0] = tag; h.writeUInt16BE(n.length, 1); n.copy(h, 3); h.writeUInt16BE(vb.length, 3 + n.length); out.push(h, vb); };
    at(0x23, 'printer-state', 3); at(0x44, 'printer-state-reasons', 'marker-supply-low-warning'); at(0x41, 'marker-names', 'Black'); at(0x41, '', 'Cyan'); at(0x21, 'marker-levels', 55); at(0x21, '', 8); at(0x41, 'marker-colors', '#000000'); at(0x41, '', '#00FFFF');
    at(0x41, 'printer-make-and-model', 'HP OfficeJet Pro 9010'); at(0x21, 'printer-impressions-completed', 1234); out.push(Buffer.from([3])); r.setHeader('Content-Type', 'application/ipp'); r.end(Buffer.concat(out)); }); }).listen(0, '127.0.0.1');
  await new Promise(r => ipp.once('listening', r));
  const pr = await MK.printer.items({ host: '127.0.0.1:' + ipp.address().port }); ipp.close();
  assert.equal(pr[0].name, 'HP OfficeJet Pro 9010'); assert.deepEqual({ ...pr[0].values, markers: pr[0].values.markers.length }, { state: 'idle', ink: 8, pages: 1234, low: true, markers: 2, reasons: ['marker-supply-low-warning'] });
  // network device: localhost answers (refused = on), TEST-NET does not; Wake-on-LAN only with a MAC and only "on"
  assert.equal((await MK.netdev.items({ host: '127.0.0.1', mac: '' }))[0].values.on, true); const nd = await MK.netdev.items({ host: '192.0.2.1', mac: 'AA:BB:CC:DD:EE:FF' }); assert.deepEqual([nd[0].values.on, nd[0].writable], [false, ['on']]);
  await MK.netdev.act({ host: '127.0.0.1', mac: 'AA-BB-CC-DD-EE-FF', bcast: '127.0.0.1' }, 'dev', 'on', true); await assert.rejects(MK.netdev.act({ mac: 'AA-BB-CC-DD-EE-FF', bcast: '127.0.0.1' }, 'dev', 'on', false), /wol off/); await assert.rejects(MK.netdev.act({ mac: '12', bcast: '127.0.0.1' }, 'dev', 'on', true));
  // solar forecast (answers like api.forecast.solar) at the house location
  const d0 = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; const d1 = new Date(d0.getTime() + 86400000);
  let fcCalls = 0; const fc = http.createServer((q, r) => { fcCalls++; assert.ok(/^\/estimate\/50\.1100\/8\.6800\/35\/-20\/9\.8$/.test(q.url), q.url); r.end(JSON.stringify({ result: { watts: { [iso(d0) + ' 00:00:00']: 1000, [iso(d0) + ' 23:59:59']: 1000 }, watt_hours_day: { [iso(d0)]: 23456, [iso(d1)]: 8100 } } })); }).listen(0, '127.0.0.1');
  await new Promise(r => fc.once('listening', r)); process.env.FORECAST_SOLAR_URL = 'http://127.0.0.1:' + fc.address().port;
  await assert.rejects(MK.pvfc.items({ kwp: '9,8', tilt: '35', az: '-20' }), /no location/); M2.setLoc(() => ({ lat: 50.11, lon: 8.68 }));
  const f1 = await MK.pvfc.items({ kwp: '9,8', tilt: '35', az: '-20' }); const f2 = await MK.pvfc.items({ kwp: '9,8', tilt: '35', az: '-20' }); fc.close(); delete process.env.FORECAST_SOLAR_URL;
  assert.deepEqual(f1[0].values, { today: 23.5, tomorrow: 8.1, now: 1000 }); assert.deepEqual(f2[0].values, f1[0].values); assert.equal(fcCalls, 1, 'one call an hour');
  await assert.rejects(MK.pvfc.items({ kwp: '0', tilt: '35', az: '0' }), /field:kwp/); M2.setLoc(() => null);
  // JSON value with a path
  const js = http.createServer((q, r) => r.end(JSON.stringify({ sensors: [{ temp: '21.37' }], door: true, txt: 'x' }))).listen(0, '127.0.0.1'); await new Promise(r => js.once('listening', r)); const ju = 'http://127.0.0.1:' + js.address().port;
  assert.deepEqual((await MK.http.items({ url: ju, path: 'sensors.0.temp', suffix: '°C' }))[0].values, { value: 21.37, unit: '°C' }); assert.equal((await MK.http.items({ url: ju, path: 'door' }))[0].kind, 'flag'); await assert.rejects(MK.http.items({ url: ju, path: 'txt' }), /no value/);
  js.close();
  // HTTP action in a rule: cleaned, called, failure reported in the trace
  const A = require('../app/automate.js'); const SS = {}; const hc = [];
  const a = A.create({ getS: (k, d) => k in SS ? JSON.parse(SS[k]) : d, setS: (k, v) => { SS[k] = JSON.stringify(v); }, items: async () => [], act: async () => {}, roomSet: async () => {}, push: async () => {}, note: () => {}, TK: k => k, presence: () => 'home', sun: () => null, price: () => 'mid', now: () => new Date(2027, 0, 11, 12, 0),
    http: async x => { hc.push([x.method, x.url, x.body]); if (/fail/.test(x.url)) throw new Error('HTTP 500'); } });
  const c = a.save({ rules: [{ name: 'Hook', when: { type: 'time', at: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }, if: [], do: [{ type: 'http', method: 'POST', url: 'http://192.168.178.9/hook', body: '{"a":1}' }, { type: 'http', url: 'ftp://x' }, { type: 'http', method: 'GET', url: 'http://h/fail' }] }] });
  assert.equal(c.rules[0].do.length, 2); await a.runRule(c.rules[0].id, 'u'); assert.deepEqual(hc, [['POST', 'http://192.168.178.9/hook', '{"a":1}'], ['GET', 'http://h/fail', '']]);
  ok('printer over IPP, network device + Wake-on-LAN, solar forecast (cached an hour), JSON value, HTTP action in rules');
}
{ // TP-Link Kasa + Tapo (KLAP), Samsung TV (http + WebSocket), Chromecast (TLS + protobuf) against simulated devices
  const net = require('node:net'), tls = require('node:tls'), http = require('node:http'), crypto = require('node:crypto');
  const M3 = require('../app/things/more3.js'); const MK = require('../app/things/index.js').KINDS; const srvC = require('../app/drivers/bosch.js').selfSigned('dev');
  const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(s.address().port)));
  // Kasa: strip with two sockets and a plug with energy meter
  const { kEnc, kDec } = M3._kasa; let kstate = [1, 0]; const ksent = [];
  const kas = net.createServer(sk => { let b = Buffer.alloc(0); sk.on('data', d => { b = Buffer.concat([b, d]); if (b.length < 4 || b.length < 4 + b.readUInt32BE(0)) return; const q = JSON.parse(kDec(b.subarray(4))); ksent.push(q); let r;
    if (q.system && q.system.get_sysinfo) r = { system: { get_sysinfo: { alias: 'Leiste', children: [{ id: 'ID00', state: kstate[0], alias: 'Lampe' }, { id: 'ID01', state: kstate[1], alias: 'Radio' }] } }, emeter: { get_realtime: { err_code: -1 } } };
    else { const i = q.context.child_ids[0] === 'ID01' ? 1 : 0; kstate[i] = q.system.set_relay_state.state; r = { system: { set_relay_state: { err_code: 0 } } }; }
    sk.end(kEnc(JSON.stringify(r))); }); });
  const kp = await listen(kas); const kc = { host: '127.0.0.1:' + kp };
  const ki = await MK.kasa.items(kc); assert.deepEqual(ki.map(x => [x.key, x.name, x.values.on]), [['c0', 'Lampe', true], ['c1', 'Radio', false]]);
  await MK.kasa.act(kc, 'c1', 'on', true); assert.deepEqual(kstate, [1, 1]); assert.deepEqual(ksent.at(-1).context, { child_ids: ['ID01'] }); kas.close();
  assert.equal(kDec(kEnc('{"a":1}').subarray(4)), '{"a":1}');
  // Tapo KLAP: the device checks the account hash, then talks AES with sequence numbers
  const user = 'a@b.de', pass = 'geheim'; const H = (alg, ...b) => crypto.createHash(alg).update(Buffer.concat(b.map(x => Buffer.isBuffer(x) ? x : Buffer.from(x)))).digest();
  const auth = H('sha256', H('sha1', user), H('sha1', pass)); let ses = null, on = false; const tseen = [];
  const tps = http.createServer((q, r) => { const ch = []; q.on('data', x => ch.push(x)); q.on('end', () => { const b = Buffer.concat(ch);
    if (q.url === '/app/handshake1') { const rs = crypto.randomBytes(16); ses = { ls: b, rs, ok: false }; r.setHeader('Set-Cookie', 'TP_SESSIONID=abc;TIMEOUT=86400'); return r.end(Buffer.concat([rs, H('sha256', b, rs, auth)])); }
    if (q.url === '/app/handshake2') { if (q.headers.cookie !== 'TP_SESSIONID=abc' || !b.equals(H('sha256', ses.rs, ses.ls, auth))) { r.statusCode = 403; return r.end(); } ses.ok = true; return r.end(); }
    const m = /^\/app\/request\?seq=(-?\d+)$/.exec(q.url); if (!m || !ses || !ses.ok) { r.statusCode = 403; return r.end(); }
    const seq = Number(m[1]); const sq = Buffer.alloc(4); sq.writeInt32BE(seq); const ivf = H('sha256', 'iv', ses.ls, ses.rs, auth); const iv = Buffer.concat([ivf.subarray(0, 12), sq]); const key = H('sha256', 'lsk', ses.ls, ses.rs, auth).subarray(0, 16);
    const sig = H('sha256', 'ldk', ses.ls, ses.rs, auth).subarray(0, 28); assert.ok(b.subarray(0, 32).equals(H('sha256', sig, sq, b.subarray(32))), 'signature');
    const de = crypto.createDecipheriv('aes-128-cbc', key, iv); const j = JSON.parse(Buffer.concat([de.update(b.subarray(32)), de.final()]).toString()); tseen.push(j.method);
    const res = j.method === 'get_device_info' ? { device_on: on, nickname: Buffer.from('Waschmaschine').toString('base64'), model: 'P110' } : j.method === 'get_energy_usage' ? { current_power: 1850000 } : j.method === 'set_device_info' ? ((on = j.params.device_on), {}) : null;
    const ci = crypto.createCipheriv('aes-128-cbc', key, iv); const ct = Buffer.concat([ci.update(JSON.stringify({ error_code: res ? 0 : -1, result: res })), ci.final()]); r.end(Buffer.concat([H('sha256', sig, sq, ct), ct])); }); });
  const tpp = await listen(tps); const tc = { host: '127.0.0.1:' + tpp, user, pass };
  await assert.rejects(MK.tapo.items({ ...tc, pass: 'falsch' }), /login/);
  const ti = await MK.tapo.items(tc); assert.deepEqual(ti[0].values, { on: false, power: 1850 }); assert.equal(ti[0].name, 'Waschmaschine');
  await MK.tapo.act(tc, 'main', 'on', true); assert.equal(on, true); assert.deepEqual(tseen, ['get_device_info', 'get_energy_usage', 'set_device_info']); tps.close();
  // Samsung: info on :8001, remote over wss :8002 (here: port + 1), token remembered, KEY_POWER only when on
  const kv = {}; M3.setStore({ get: k => kv[k], set: (k, v) => { kv[k] = v; } }); let tvOn = true; const keys = [];
  const info = http.createServer((q, r) => r.end(JSON.stringify({ device: { name: '[TV] Wohnzimmer', modelName: 'QE55', PowerState: tvOn ? 'on' : 'standby' } })));
  const ip = await listen(info);
  const wss = tls.createServer({ ...srvC }, sk => { let b = Buffer.alloc(0), up = false; sk.on('data', d => { b = Buffer.concat([b, d]);
    if (!up) { const e = b.indexOf('\r\n\r\n'); if (e < 0) return; const head = b.subarray(0, e).toString(); b = b.subarray(e + 4); up = true; const k = /Sec-WebSocket-Key: (.*)/i.exec(head)[1].trim();
      sk.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
      const msg = JSON.stringify({ event: 'ms.channel.connect', data: /token=/.test(head) ? {} : { token: '12345678' } }); sk.write(Buffer.concat([Buffer.from([0x81, msg.length]), Buffer.from(msg)])); }
    while (b.length >= 6) { const op = b[0] & 15; let n = b[1] & 127, o = 2; if (n === 126) { n = b.readUInt16BE(2); o = 4; } if (b.length < o + 4 + n) return; const m = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + n).map((x, i) => x ^ m[i & 3])); b = b.subarray(o + 4 + n); if (op === 8) return; try { const j = JSON.parse(p.toString()); keys.push(j.params.DataOfCmd); tvOn = false; } catch {} }
  }); });
  await new Promise(r => wss.listen(ip + 1, '127.0.0.1', r)).catch(() => {});
  const sc = { host: '127.0.0.1:' + ip, mac: '' };
  if (wss.listening) {
    assert.deepEqual((await MK.samsungtv.items(sc))[0].values, { on: true }); await MK.samsungtv.act(sc, 'tv', 'on', false); assert.deepEqual(keys, ['KEY_POWER']); assert.equal(kv.tvTokens['127.0.0.1'], '12345678');
    await MK.samsungtv.act(sc, 'tv', 'on', false); assert.deepEqual(keys, ['KEY_POWER'], 'no KEY_POWER for a TV in standby'); await assert.rejects(MK.samsungtv.act(sc, 'tv', 'on', true), /tv on/);
    wss.close();
  }
  info.close();
  // Chromecast: CONNECT + GET_STATUS, SET_VOLUME, STOP
  const { castMsg, castParse } = M3._cast; let vol = 0.4, app = { appId: 'CC1AD845', displayName: 'Spotify', statusText: 'Song', sessionId: 's1', isIdleScreen: false }; const cseen = [];
  const cs = tls.createServer({ ...srvC }, sk => { let b = Buffer.alloc(0); sk.on('data', d => { b = Buffer.concat([b, d]); while (b.length >= 4 && b.length >= 4 + b.readUInt32BE(0)) { const m = castParse(b.subarray(4, 4 + b.readUInt32BE(0))); b = b.subarray(4 + b.readUInt32BE(0)); const j = JSON.parse(m[6]); cseen.push(j.type);
    if (j.type === 'SET_VOLUME') vol = j.volume.level; if (j.type === 'STOP') { assert.equal(j.sessionId, 's1'); app = null; }
    if (j.type !== 'CONNECT') { const out = castMsg('urn:x-cast:com.google.cast.receiver', 'sender-0', { type: 'RECEIVER_STATUS', requestId: j.requestId, status: { volume: { level: vol, muted: false }, applications: app ? [app] : [{ appId: 'E8C28D3C', isIdleScreen: true, displayName: 'Backdrop' }] } }); sk.write(out); } } }); });
  const cp = await listen(cs); const cc = { host: '127.0.0.1:' + cp };
  assert.deepEqual((await MK.cast.items(cc))[0].values, { on: true, volume: 40, title: 'Spotify - Song' });
  await MK.cast.act(cc, 'cast', 'volume', 25); assert.equal(vol, 0.25); await MK.cast.act(cc, 'cast', 'stop', 1); assert.equal(app, null);
  const c2 = (await MK.cast.items(cc))[0]; assert.deepEqual([c2.values.on, c2.writable], [false, ['volume']]); cs.close();
  ok('TP-Link Kasa (strip) and Tapo (KLAP login, AES, power), Samsung TV (token, KEY_POWER only when on), Chromecast (status, volume, stop)' + (wss.listening ? '' : ' (TV port busy, skipped)'));
}
{ // Synology (login, session renew), this computer, grid share (Energy-Charts), Reolink motion
  const http = require('node:http'); const M4 = require('../app/things/more4.js'); const MK = require('../app/things/index.js').KINDS;
  const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(s.address().port)));
  let sid = 0; const logins = [];
  const syn = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); const P = Object.fromEntries(u.searchParams); r.setHeader('Content-Type', 'application/json');
    if (u.pathname === '/webapi/auth.cgi') { logins.push(P.account); return r.end(JSON.stringify(P.passwd === 'pw' ? { success: true, data: { sid: 'S' + (++sid) } } : { success: false, error: { code: 400 } })); }
    if (P._sid !== 'S' + sid) return r.end(JSON.stringify({ success: false, error: { code: 119 } }));
    if (P.api === 'SYNO.Core.System') return r.end(JSON.stringify({ success: true, data: { model: 'DS920+', sys_temp: 41 } }));
    if (P.api === 'SYNO.Storage.CGI.Storage') return r.end(JSON.stringify({ success: true, data: { volumes: [{ id: 'volume_1', vol_path: '/volume1', status: 'normal', size: { total: '8000000000000', used: '6000000000000' } }], disks: [{ status: 'normal' }, { status: 'normal' }] } }));
    r.end('{}'); });
  const sp = await listen(syn); const sc = { url: 'http://127.0.0.1:' + sp, user: 'home', pass: 'pw' };
  await assert.rejects(MK.synology.items({ ...sc, pass: 'no' }), /login/);
  const si = await MK.synology.items(sc); assert.deepEqual(si.map(x => [x.kind, x.values.temp ?? x.values.pct ?? x.values.ok]), [['temp', 41], ['disk', 75], ['health', true]]); assert.equal(si[1].values.free, 2000);
  sid++;   // session expired on the NAS: one new login
  await MK.synology.items(sc); assert.ok(logins.filter(x => x === 'home').length <= 3); syn.close();
  const sm = await MK.sysmon.items({}); assert.ok(sm.some(x => x.key === 'cpu' && x.values.pct >= 0 && x.values.pct <= 100) && sm.some(x => x.key === 'mem'));
  // Energy-Charts /signal: share now and the greenest quarter hour of the next day, cached 15 min
  const t0 = Math.floor(Date.now() / 900000) * 900; let gc = 0;
  const ec = http.createServer((q, r) => { gc++; assert.equal(q.url, '/signal?country=de'); r.end(JSON.stringify({ unix_seconds: [t0 - 900, t0, t0 + 900, t0 + 1800], share: [40, 52.4, 81.2, 60], signal: [0, 1, 2, 1] })); });
  process.env.ENERGY_CHARTS_URL = 'http://127.0.0.1:' + await listen(ec); M4._reset();
  const g = await MK.gridco2.items({}); await MK.gridco2.items({}); ec.close(); delete process.env.ENERGY_CHARTS_URL; M4._reset();
  assert.deepEqual(g[0].values, { share: 52, signal: 1, bestAt: (t0 + 900) * 1000, bestShare: 81 }); assert.equal(gc, 1);
  // Reolink GetMdState
  let md = 1; const ro = http.createServer((q, r) => { const P = Object.fromEntries(new URL(q.url, 'http://x').searchParams); r.end(JSON.stringify(P.password === 'pw' ? [{ cmd: 'GetMdState', code: 0, value: { state: md } }] : [{ cmd: 'GetMdState', code: 1, error: { detail: 'login failed', rspCode: -6 } }])); });
  const rc = { url: 'http://127.0.0.1:' + await listen(ro), user: 'admin', pass: 'pw', ch: '0' };
  assert.equal((await MK.reolink.items(rc))[0].values.motion, true); md = 0; assert.equal((await MK.reolink.items(rc))[0].values.motion, false); await assert.rejects(MK.reolink.items({ ...rc, pass: 'x' }), /login/); ro.close();
  ok('Synology NAS (volume, temperature, disks, session renew), this computer, grid share from Energy-Charts (cached), Reolink motion');
}
{ // Z-Wave JS server (WebSocket) and UniFi Network (UniFi OS login, clients) against simulated servers
  const net = require('node:net'), https = require('node:https'), crypto = require('node:crypto'); const MK = require('../app/things/index.js').KINDS; const srvC = require('../app/drivers/bosch.js').selfSigned('dev');
  const nodes = [{ nodeId: 1, isControllerNode: true, values: [] },
    { nodeId: 5, name: 'Stehlampe', values: [{ commandClass: 38, endpoint: 0, property: 'currentValue', value: 49 }, { commandClass: 38, endpoint: 0, property: 'targetValue', value: 49 }] },
    { nodeId: 6, name: 'Steckdose', values: [{ commandClass: 37, endpoint: 0, property: 'currentValue', value: true }, { commandClass: 50, endpoint: 0, property: 'value', propertyKey: 66049, value: 12.4, metadata: { unit: 'W' } }] },
    { nodeId: 7, name: 'Bad Sensor', values: [{ commandClass: 49, endpoint: 0, property: 'Air temperature', value: 21.26, metadata: { unit: '°C' } }, { commandClass: 49, endpoint: 0, property: 'Humidity', value: 64, metadata: { unit: '%' } }, { commandClass: 128, property: 'level', value: 80 }] },
    { nodeId: 8, name: 'Haustür', values: [{ commandClass: 113, property: 'Access Control', propertyKey: 'Door state', value: 22, metadata: { label: 'Door state' } }] }];
  const sets = [];
  const zw = net.createServer(sk => { let b = Buffer.alloc(0), up = false; const send = o => { const p = Buffer.from(JSON.stringify(o)); sk.write(Buffer.concat([p.length < 126 ? Buffer.from([0x81, p.length]) : Buffer.from([0x81, 126, p.length >> 8, p.length & 255]), p])); };
    sk.on('data', d => { b = Buffer.concat([b, d]);
      if (!up) { const e = b.indexOf('\r\n\r\n'); if (e < 0) return; const k = /Sec-WebSocket-Key: (.*)/i.exec(b.subarray(0, e).toString())[1].trim(); b = b.subarray(e + 4); up = true;
        sk.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`); send({ type: 'version', driverVersion: '14.0.0', serverVersion: '3.0.0', minSchemaVersion: 0, maxSchemaVersion: 40 }); }
      while (b.length >= 6) { const op = b[0] & 15; let n = b[1] & 127, o = 2; if (n === 126) { n = b.readUInt16BE(2); o = 4; } if (b.length < o + 4 + n) return; const m = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + n).map((x, i) => x ^ m[i & 3])); b = b.subarray(o + 4 + n); if (op === 8) return sk.end();
        const j = JSON.parse(p.toString());
        if (j.command === 'set_api_schema') { assert.equal(j.schemaVersion, 35); send({ type: 'result', messageId: j.messageId, success: true, result: {} }); }
        else if (j.command === 'start_listening') send({ type: 'result', messageId: j.messageId, success: true, result: { state: { controller: {}, nodes } } });
        else if (j.command === 'node.set_value') { sets.push([j.nodeId, j.valueId.commandClass, j.valueId.property, j.value]); send({ type: 'result', messageId: j.messageId, success: true, result: { success: true } }); } } }); });
  await new Promise(r => zw.listen(0, '127.0.0.1', r)); const zc = { url: 'ws://127.0.0.1:' + zw.address().port };
  const zi = await MK.zwave.items(zc);
  assert.deepEqual(zi.map(x => [x.key, x.kind, Object.values(x.values)[0]]), [['5.0', 'light', true], ['6.0', 'outlet', true], ['7.t0', 'temp', 21.3], ['7.h0', 'hum', 64], ['8.door', 'contact', 1]]);
  assert.equal(zi[0].values.brightness, 49); assert.equal(zi[1].values.power, 12.4); assert.equal(zi[2].values.battery, 80);
  await MK.zwave.act(zc, '5.0', 'brightness', 100); await MK.zwave.act(zc, '5.0', 'on', false); await MK.zwave.act(zc, '6.0', 'on', false); await assert.rejects(MK.zwave.act(zc, '7.t0', 'on', true));
  assert.deepEqual(sets, [[5, 38, 'targetValue', 99], [5, 38, 'targetValue', 0], [6, 37, 'targetValue', false]]); zw.close();
  await assert.rejects(MK.zwave.items({ url: 'http://x' }), /field:url/);
  // UniFi OS: login with cookie + CSRF, clients of the site
  const uni = https.createServer({ ...srvC }, (q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => { r.setHeader('Content-Type', 'application/json');
    if (q.url === '/api/auth/login') { const j = JSON.parse(b); if (j.password !== 'pw') { r.statusCode = 401; return r.end('{}'); } r.setHeader('Set-Cookie', ['TOKEN=abc; path=/; HttpOnly']); r.setHeader('X-CSRF-Token', 'c1'); return r.end('{}'); }
    if (q.url === '/proxy/network/api/s/default/stat/sta') { if (q.headers.cookie !== 'TOKEN=abc') { r.statusCode = 401; return r.end('{}'); } return r.end(JSON.stringify({ meta: { rc: 'ok' }, data: [{ mac: 'aa:bb:cc:dd:ee:ff', hostname: 'iPhone-Anna' }, { mac: '00:11:22:33:44:55' }] })); }
    r.statusCode = 404; r.end('{}'); }); });
  await new Promise(r => uni.listen(0, '127.0.0.1', r)); const uc = { url: 'https://127.0.0.1:' + uni.address().port, user: 'home', pass: 'pw', macs: 'Anna=AA-BB-CC-DD-EE-FF, Ben=11:22:33:44:55:66', site: 'default' };
  const ui = await MK.unifi.items(uc); assert.deepEqual(ui.map(x => [x.name, x.values.occupancy]), [['Anna', true], ['Ben', false]]);
  await assert.rejects(MK.unifi.items({ ...uc, pass: 'x' }), /login/); await assert.rejects(MK.unifi.items({ ...uc, macs: 'nix' }), /field:macs/); uni.close();
  ok('Z-Wave JS (schema, values, dimmer/switch commands, sensors, door) and UniFi presence (UniFi OS login, cookie, CSRF)');
}
{ // "If Home stops" (0.98.0): per-room behaviour, Home's week plan into tado (blocks, timetable, fake tado), mail choice
  const ti = require('../app/tadoimport.js'), fsm = require('../app/failsafe.js');
  const day = ti.toBlocks([{ min: 360, temp: 21 }, { min: 480, temp: 17 }, { min: 1380, temp: 4 }], 'MONDAY');
  assert.deepEqual(day.map(b => [b.start, b.end, b.setting.power, b.setting.temperature && b.setting.temperature.celsius]), [['00:00', '06:00', 'OFF', null], ['06:00', '08:00', 'ON', 21], ['08:00', '23:00', 'ON', 17], ['23:00', '00:00', 'OFF', null]], 'covers the whole day, 5 and below = off, evening carries over to 00:00');
  assert.deepEqual(ti.toBlocks([{ min: 0, temp: 20 }, { min: 600, temp: 20 }], 'X').length, 1, 'equal neighbours merged'); assert.equal(ti.toBlocks([], 'X'), null);
  const wd = [{ min: 0, temp: 18 }, { min: 390, temp: 21 }], we = [{ min: 0, temp: 18 }, { min: 480, temp: 21 }];
  assert.equal(ti.timetable([wd, wd, wd, wd, wd, wd, wd]).id, 0); assert.equal(ti.timetable([we, wd, wd, wd, wd, wd, we]).id, 1);
  const t2 = ti.timetable([we, wd, wd, we, wd, wd, we]); assert.equal(t2.id, 2); assert.deepEqual(Object.keys(t2.days), ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']);
  assert.equal(t2.days.WEDNESDAY[1].start, '08:00'); assert.equal(ti.timetable([[], [], [], [], [], [], []]), null);
  const R = (z, ids) => fsm.room(z, ids);
  assert.equal(R({ aid: 'fritz:1', target: 21, mode: 1 }, ['fritz:1']).behave, 'own');
  assert.deepEqual(R({ aid: 'homekit:a', target: 20.5, mode: 1 }, ['homekit:a']), { aid: 'homekit:a', drv: ['homekit'], hk: true, behave: 'last', off: false, stays: 20.5, risk: null });
  assert.equal(R({ aid: 'zigbee:x', target: 22, mode: 0 }, ['zigbee:x']).risk, 'cold'); assert.equal(R({ aid: 'zigbee:x', target: 25, mode: 1 }, ['zigbee:x']).risk, 'warm');
  assert.equal(R({ aid: 'fritz:1', target: 21, mode: 1 }, ['fritz:1', 'zigbee:x']).behave, 'mixed'); assert.equal(R({ aid: 'fritz:1', target: 5, mode: 0 }, ['fritz:1']).risk, null, 'own plan takes over: no risk');
  // the page data and the mail choice
  const H = { 'Content-Type': 'application/json', cookie };
  const g = await (await fetch(base + '/api/failsafe', { headers: { cookie } })).json();
  assert.ok(g.rooms.length >= 1 && g.rooms.every(r => r.name && ['own', 'last', 'mixed'].includes(r.behave)), JSON.stringify(g.rooms[0])); assert.equal(g.alert, false, 'mail off by default');
  assert.equal((await fetch(base + '/api/failsafe', { method: 'POST', headers: H, body: JSON.stringify({ alert: true }) })).status, 200); assert.equal(app.getS('fsAlert'), true);
  await fetch(base + '/api/failsafe', { method: 'POST', headers: H, body: JSON.stringify({ alert: false }) }); assert.equal(app.getS('fsAlert'), false);
  // copy into a fake tado: login, rooms, the timetable written with blocks; access forgotten afterwards
  const http = require('node:http'); const puts = [];
  const fake = http.createServer((q, r) => { let body = ''; q.on('data', c => body += c); q.on('end', () => {
    const J = (o, st = 200) => { r.writeHead(st, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (q.url.endsWith('/device_authorize')) return J({ device_code: 'd1', user_code: 'XYZ789', verification_uri_complete: 'https://login.tado.com/x', expires_in: 300, interval: 5 });
    if (q.url.endsWith('/token')) return J({ access_token: 'tok2' });
    if (q.headers.authorization !== 'Bearer tok2') return J({}, 401);
    if (q.url.endsWith('/me')) return J({ homes: [{ id: 5 }] }); if (q.url.endsWith('/homes/5/zones')) return J([{ id: 3, name: g.rooms[0].name, type: 'HEATING' }, { id: 8, name: 'Warmwasser', type: 'HOT_WATER' }]);
    if (q.method === 'PUT') { puts.push([q.url, JSON.parse(body)]); return J({}); } return J({}, 404); }); });
  await new Promise(r => fake.listen(39996, '127.0.0.1', r));
  try {
    const aid = g.rooms[0].aid; const keep = app.db.prepare('SELECT * FROM blocks WHERE aid=?').all(aid);
    app.db.prepare('DELETE FROM blocks WHERE aid=?').run(aid);
    for (const [d, mn, tp] of [['work', 0, 17], ['work', 390, 21], ['work', 1320, 17], ['weekend', 0, 17], ['weekend', 480, 21.5], ['weekend', 1380, 17]]) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(aid, d, mn, tp);
    const X = b => fetch(base + '/api/tado-export', { method: 'POST', headers: H, body: JSON.stringify(b) }).then(async r => [r.status, await r.json()]);
    assert.equal((await X({ step: 'poll' }))[0], 400, 'start first');
    let [s1, j] = await X({ step: 'start' }); assert.equal(s1, 200); assert.equal(j.code, 'XYZ789');
    [s1, j] = await X({ step: 'poll' }); assert.equal(j.state, 'ok'); assert.deepEqual(j.zones.map(z => z.id), [3], 'heating rooms only'); assert.equal(j.zones[0].match, aid, 'matched by name');
    [s1, j] = await X({ step: 'apply', items: [{ zone: 3, aid }, { zone: 99, aid }] }); assert.equal(s1, 200); assert.equal(j.n, 1);
    assert.deepEqual(puts.map(x => x[0].replace('/api/v2/homes/5/zones/3/schedule', '')), ['/activeTimetable', '/timetables/1/blocks/MONDAY_TO_FRIDAY', '/timetables/1/blocks/SATURDAY', '/timetables/1/blocks/SUNDAY']);
    assert.deepEqual(puts[0][1], { id: 1 }); assert.deepEqual(puts[1][1].map(b => [b.start, b.end, b.setting.temperature.celsius]), [['00:00', '06:30', 17], ['06:30', '22:00', 21], ['22:00', '00:00', 17]]);
    assert.equal(puts[2][1][1].setting.temperature.celsius, 21.5);
    assert.equal((await X({ step: 'apply', items: [{ zone: 3, aid }] }))[0], 400, 'the access is gone after the copy');
    assert.ok((await (await fetch(base + '/api/failsafe', { headers: { cookie } })).json()).tadoAt > 0);
    app.db.prepare('DELETE FROM blocks WHERE aid=?').run(aid); for (const k of keep) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(k.aid, k.day, k.min, k.temp);
  } finally { fake.close(); }
  ok('if Home stops: room behaviour, plan copied into tado (smallest timetable, whole days, off), mail choice off by default');
}
{ // valve guard (owner 2026-12-17): valve open while clearly too warm -> room off until near the target, then back; off by default
  const H = { 'Content-Type': 'application/json', cookie }; const z = app.live.zones[0]; const aid = z.aid; const keep = { ...z };
  const ids = app.members(aid);
  Object.assign(z, { temp: 23, target: 21, heating: 1, mode: 1 }); app.st.stuck[aid] = { since: Date.now() - 25 * 60000 };
  await app.guardCheck(z, app.st.stuck[aid]); assert.ok(!app.st.vent[aid], 'off by default');
  assert.equal((await fetch(base + '/api/care', { method: 'POST', headers: H, body: JSON.stringify({ valveGuard: 1.5 }) })).status, 200);
  await app.guardCheck(z, { since: Date.now() - 5 * 60000 }); assert.ok(!app.st.vent[aid], 'not before 20 minutes');
  await app.guardCheck(z, app.st.stuck[aid]); assert.ok(app.st.vent[aid] && app.st.vent[aid].guard, 'guard started'); assert.ok(ids.every(a => app.st.vent[a]), 'whole room');
  assert.equal(app.st.vent[aid].guard.end, 21.5);
  const room = (await (await fetch(base + '/api/state', { headers: { cookie } })).json()).zones.find(x => x.aid === aid); assert.equal(room.vent.guard, true);
  z.temp = 22.5; await app.scheduleTick(); assert.ok(app.st.vent[aid], 'still too warm: stays off');
  z.temp = 21.4; await app.scheduleTick(); assert.ok(!app.st.vent[aid], 'cooled: back on');
  for (const a of ids) delete app.st.vent[a]; delete app.st.stuck[aid]; Object.assign(z, keep);
  await fetch(base + '/api/care', { method: 'POST', headers: H, body: JSON.stringify({ valveGuard: 0 }) });
  assert.deepEqual(await (await fetch(base + '/api/calib', { headers: { cookie } })).json(), { available: false }, 'calibration only through the house engine');
  ok('valve guard: off by default; open valve 1.5° too warm for 20 min -> room off until within half a degree, then back');
}
{ // switching over from Netatmo (0.103.0): pasted token, the active schedule per room, chosen rooms saved, token not kept
  const H = { 'Content-Type': 'application/json', cookie }; const http = require('node:http');
  const N = b => fetch(base + '/api/netatmo-import', { method: 'POST', headers: H, body: JSON.stringify(b) }).then(async r => [r.status, await r.json()]);
  const aid = app.live.zones[0].aid, rname = app.live.zones[0].name; const keep = app.db.prepare('SELECT * FROM blocks WHERE aid=?').all(aid);
  const fake = http.createServer((q, r) => { const J = (o, st = 200) => { r.writeHead(st, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
    if (q.headers.authorization !== 'Bearer 5f0c|abcdefabcdefabcdef1234567890') return J({ error: { code: 2 } }, 403);
    if (q.url === '/api/homesdata') return J({ body: { homes: [{ id: 'h1', name: 'Haus', rooms: [{ id: 'r1', name: rname }, { id: 'r2', name: 'Keller' }],
      schedules: [{ id: 's0', type: 'therm', selected: false, timetable: [], zones: [] }, { id: 's1', type: 'therm', selected: true,
        timetable: [{ zone_id: 1, m_offset: 0 }, ...[0, 1, 2, 3, 4].flatMap(d => [{ zone_id: 0, m_offset: d * 1440 + 390 }, { zone_id: 1, m_offset: d * 1440 + 1320 }]), { zone_id: 0, m_offset: 5 * 1440 + 480 }, { zone_id: 1, m_offset: 5 * 1440 + 1380 }, { zone_id: 0, m_offset: 6 * 1440 + 480 }, { zone_id: 1, m_offset: 6 * 1440 + 1380 }],
        zones: [{ id: 0, type: 0, rooms: [{ id: 'r1', therm_setpoint_temperature: 21 }] }, { id: 1, type: 1, rooms_temp: [{ room_id: 'r1', temp: 17 }] }] }] }] } });
    J({}, 404); });
  await new Promise(r => fake.listen(39995, '127.0.0.1', r));
  try {
    assert.deepEqual(await N({ step: 'read', token: 'short' }), [400, { error: 'token' }]);
    assert.deepEqual(await N({ step: 'read', token: 'wrongwrongwrongwrongwrong' }), [400, { error: 'token' }], 'Netatmo refuses the token');
    assert.equal((await N({ step: 'apply', items: [] }))[0], 400, 'read first');
    const [s1, j] = await N({ step: 'read', token: ' 5f0c|abcdefabcdefabcdef1234567890 ' }); assert.equal(s1, 200);
    assert.deepEqual(j.zones.map(z => z.name), [rname], 'only rooms the schedule sets'); const z = j.zones[0]; assert.equal(z.match, aid, 'matched by name');
    assert.deepEqual(z.work, [{ min: 0, temp: 17 }, { min: 390, temp: 21 }, { min: 1320, temp: 17 }]); assert.deepEqual(z.weekend, [{ min: 0, temp: 17 }, { min: 480, temp: 21 }, { min: 1380, temp: 17 }]);
    assert.equal(z.sundayDiffers, false); assert.equal(z.weekDiffers, false);
    const [s2, k] = await N({ step: 'apply', items: [{ name: rname, aid }] }); assert.equal(s2, 200); assert.equal(k.n, 1);
    assert.deepEqual(app.db.prepare("SELECT min, temp FROM blocks WHERE aid=? AND day='weekend' ORDER BY min").all(aid).map(x => [x.min, x.temp]), [[0, 17], [480, 21], [1380, 17]]);
    assert.equal((await N({ step: 'apply', items: [{ name: rname, aid }] }))[0], 400, 'gone after the copy');
  } finally { fake.close(); app.db.prepare('DELETE FROM blocks WHERE aid=?').run(aid); for (const x of keep) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(x.aid, x.day, x.min, x.temp); }
  ok('switching from Netatmo: pasted token, active schedule per room, saved into the chosen room, token not kept');
}
{ // Matter thermostats (tado X, Eve Thermo ...) are heating rooms (0.103.0)
  const M = require('../app/drivers/matter.js'); const sent = []; const Real = globalThis.WebSocket;
  class FakeWS { constructor() { this.readyState = 1; setTimeout(() => this.onopen && this.onopen(), 5); }
    send(t) { const j = JSON.parse(t); sent.push(j); const res = j.command === 'start_listening' ? [{ node_id: 7, available: true, attributes: { '0/40/3': 'Smart Radiator Thermostat X', '1/29/0': [{ '0': 769, '1': 1 }], '1/513/0': 1950, '1/513/18': 2000, '1/513/28': 4, '1/513/41': 1, '1/47/12': 160, '1/513/21': 500, '1/513/22': 2500 } }] : null;
      setTimeout(() => this.onmessage({ data: JSON.stringify({ message_id: j.message_id, result: res }) }), 2); }
    close() {} }
  globalThis.WebSocket = FakeWS;
  try {
    const d = M.create('ws://x'); await new Promise(r => setTimeout(r, 60));
    const s = await d.status(); assert.equal(s.zones.length, 1); assert.deepEqual([s.zones[0].aid, s.zones[0].temp, s.zones[0].target, s.zones[0].heating, s.zones[0].battery], ['7-1', 19.5, 20, 1, 80]);
    assert.equal((await d.things()).length, 0, 'not also a device');
    await d.set('7-1', 30, 1); assert.deepEqual(sent.at(-1).args, { node_id: 7, attribute_path: '1/513/18', value: 2500 }, 'clamped to the thermostat limit');
    await d.set('7-1', null, 0); assert.deepEqual(sent.at(-1).args, { node_id: 7, attribute_path: '1/513/28', value: 0 });
    assert.deepEqual(M.create.length, 1); d.close();
  } finally { globalThis.WebSocket = Real; }
  ok('Matter thermostats (tado X ...): room temperature, target, heating, battery; target written within its limits, off');
}
{ // voice commands (owner 2026-12-21): German and Romanian sentences, carried out through Home's own API as the speaker
  const H = { 'Content-Type': 'application/json', cookie }, V = text => fetch(base + '/api/voice', { method: 'POST', headers: H, body: JSON.stringify({ text }) }).then(r => r.json());
  const C = b => fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify(b) });
  const zn = n => app.live.zones.find(z => z.name === n);
  let r = await V('Stell das Bad auf 23 Grad'); assert.equal(r.off, true, 'off until switched on in Options'); assert.equal(r.done, false);
  await C({ on: true });
  r = await V('Stell das Bad auf 23 Grad'); assert.equal(r.done, true, r.reply); await app.poll(); assert.equal(zn('Bad').target, 23);
  r = await V('ein Grad wärmer im Bad'); assert.equal(r.done, true, r.reply); await app.poll(); assert.equal(zn('Bad').target, 24); assert.match(r.reply, /24/);
  r = await V('Schlafzimer auf 20 Grad'); assert.equal(r.asking, true); assert.match(r.reply, /Schlafzimmer/, 'misheard word: asked about');
  r = await V('da'); assert.equal(r.done, true, r.reply); await app.poll(); assert.equal(zn('Schlafzimmer').target, 20);
  let w = await (await fetch(base + '/api/voice', { headers: { cookie } })).json(); assert.equal(w.words.schlafzimer, 'schlafzimmer', 'the word is learned');
  r = await V('Schlafzimer auf 19 Grad'); assert.equal(r.done, true, 'learned word understood at once'); await app.poll(); assert.equal(zn('Schlafzimmer').target, 19);
  r = await V('aerisire in toata casa'); assert.equal(r.done, true, r.reply); assert.match(r.reply, /30 de minute/);
  const vs = Object.values(app.st.vent); assert.ok(vs.length >= 4 && vs.every(v => v.air && v.until - Date.now() <= 30 * 60000 + 5000), 'airing: every radiator off, at most 30 min');
  const b = zn('Bad'), v = app.st.vent[b.aid]; v.air.at -= 6 * 60000; v.air.low = b.temp; b.temp += 0.5; await app.scheduleTick();
  assert.equal(app.st.vent[b.aid], undefined, 'airing: the bath warms again (window shut) -> heating back before the 30 min');
  r = await V('inapoi la program peste tot'); assert.equal(r.done, true, r.reply); await app.scheduleTick(); assert.equal(Object.keys(app.st.vent).length, 0, 'back to the schedule ends the airing');
  r = await V('cat e de cald in baie?'); assert.match(r.reply, /^Baie: \d/, 'status in the speaker\'s language: ' + r.reply);
  r = await V('Mach das Licht an'); assert.equal(r.done, false); r = await V('ce mai faci'); assert.equal(r.done, false);
  w = await (await fetch(base + '/api/voice', { headers: { cookie } })).json(); assert.ok(w.misses.some(x => x.text === 'ce mai faci'), 'not understood: kept to learn');
  await C({ forget: 'schlafzimer' }); await C({ clearMisses: true }); await C({ on: false });
  ok('voice commands: off by default; German and Romanian; misheard word asked about and learned; airing ends when the room warms again; status; not understood kept');
}
{ // Alexa skill (0.108.0): Amazon-signed requests only, the first skill pinned, German answers, asking back in German
  const crypto = await import('node:crypto'), axKey = fs.readFileSync(path.join(tmp, 'ax-k.pem'));
  const H = { 'Content-Type': 'application/json', cookie };
  await fetch(base + '/api/voice/alexa', { method: 'POST', headers: H, body: JSON.stringify({ make: true }) });
  let a = await (await fetch(base + '/api/voice/alexa', { headers: { cookie } })).json(); assert.ok(a.key && a.key.length >= 20 && !a.app);
  const req = (o, app2 = 'amzn1.ask.skill.mine') => Buffer.from(JSON.stringify({ version: '1.0', session: { new: true, application: { applicationId: app2 } }, request: { timestamp: new Date().toISOString(), ...o } }));
  const say = (o, opts = {}) => { const raw = opts.raw || req(o, opts.app); return fetch(base + '/hook/alexa/' + (opts.key || a.key), { method: 'POST', headers: { 'content-type': 'application/json', signaturecertchainurl: opts.url || 'https://s3.amazonaws.com/echo.api/echo-api-cert.pem', 'signature-256': crypto.sign('sha256', opts.signed || raw, axKey).toString('base64') }, body: raw }); };
  const said = s => say({ type: 'IntentRequest', intent: { name: 'Befehl', slots: { satz: { name: 'satz', value: s } } } }).then(r => r.json());
  const zn = n => app.live.zones.find(z => z.name === n);
  await fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify({ on: true }) });
  let r = await said('Bad auf 22 Grad'); assert.equal(r.response.shouldEndSession, true); assert.match(r.response.outputSpeech.text, /22/); await app.poll(); assert.equal(zn('Bad').target, 22);
  a = await (await fetch(base + '/api/voice/alexa', { headers: { cookie } })).json(); assert.equal(a.app, 'amzn1.ask.skill.mine', 'the first skill is pinned'); assert.equal(a.last.text, 'Bad auf 22 Grad');
  assert.equal((await say({ type: 'LaunchRequest' }, { app: 'amzn1.ask.skill.other' })).status, 403, 'another skill is refused');
  assert.equal((await say({ type: 'LaunchRequest' }, { key: 'x'.repeat(32) })).status, 404, 'wrong key');
  assert.equal((await say({ type: 'LaunchRequest' }, { url: 'https://evil.example/echo.api/c.pem' })).status, 400, 'certificate not from Amazon');
  assert.equal((await say({ type: 'LaunchRequest' }, { signed: Buffer.from('other') })).status, 400, 'bad signature');
  assert.equal((await say({ type: 'LaunchRequest', timestamp: new Date(Date.now() - 300000).toISOString() })).status, 400, 'old request');
  r = await (await say({ type: 'LaunchRequest' })).json(); assert.equal(r.response.shouldEndSession, false);
  r = await said('Schlafzimer auf 20 Grad'); assert.equal(r.response.shouldEndSession, false, 'asks back, session stays open'); assert.match(r.response.outputSpeech.text, /^Meinst du/, 'asked in German: ' + r.response.outputSpeech.text);
  r = await (await say({ type: 'IntentRequest', intent: { name: 'AMAZON.YesIntent' } })).json(); assert.equal(r.response.shouldEndSession, true); await app.poll(); assert.equal(zn('Schlafzimmer').target, 20);
  r = await said('baia pe 21 de grade'); assert.match(r.response.outputSpeech.text, /Bad|Badezimmer/, 'Alexa answers in German: ' + r.response.outputSpeech.text);
  const mdl = await (await fetch(base + '/api/voice/alexa-model', { headers: { cookie } })).json(); assert.equal(mdl.interactionModel.languageModel.invocationName, 'meine heizung');
  assert.equal((await fetch(base + '/api/voice/alexa', { method: 'POST', headers: H, body: JSON.stringify({ invocation: 'heizung' }) })).status, 400, 'invocation name needs two words');
  await fetch(base + '/api/voice/alexa', { method: 'POST', headers: H, body: JSON.stringify({ drop: true }) });
  assert.equal((await say({ type: 'LaunchRequest' })).status, 404, 'disconnected: the link is gone');
  await fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify({ forget: 'schlafzimer' }) }); await fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify({ on: false }) });
  ok('Alexa: only Amazon-signed fresh requests, first skill pinned, German answers, asks back in German with the session open, disconnect');
}
{ // iPhone app (0.109.0): own key per account, widget state and voice commands without login, Siri language, disconnect
  const H = { 'Content-Type': 'application/json', cookie };
  let a = await (await fetch(base + '/api/app-link', { headers: { cookie } })).json(); assert.equal(a.key, null, 'no app linked at first');
  assert.equal((await fetch(base + '/api/app-link')).status, 401, 'the link needs a login');
  a = await (await fetch(base + '/api/app-link', { method: 'POST', headers: H, body: JSON.stringify({ make: true }) })).json(); assert.ok(a.key && a.key.length >= 20);
  const st2 = await (await fetch(base + '/hook/app/' + a.key + '/state?lang=en')).json(); assert.ok(Array.isArray(st2.rooms) && st2.rooms.length, 'widget state without login'); assert.equal(st2.label, 'Home');
  const say = (text, lang) => fetch(base + '/hook/app/' + a.key, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, lang }) });
  await fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify({ on: true }) });
  let r = await (await say('Bad auf 21 Grad', 'de')).json(); assert.equal(r.done, true, r.reply); await app.poll(); assert.equal(app.live.zones.find(z => z.name === 'Bad').target, 21);
  r = await (await say('cat e de cald in baie?', 'de')).json(); assert.doesNotMatch(r.reply, /^Baie/, 'Siri in German: answered in German: ' + r.reply);
  assert.equal((await say('', 'de')).status, 400); assert.equal((await fetch(base + '/hook/app/' + 'x'.repeat(32) + '/state')).status, 404, 'wrong key');
  assert.equal((await fetch(base + '/hook/app/constructor/state')).status, 404, 'no object keys');
  a = await (await fetch(base + '/api/app-link', { headers: { cookie } })).json(); assert.equal(a.last.text, 'cat e de cald in baie?');
  const old = a.key; a = await (await fetch(base + '/api/app-link', { method: 'POST', headers: H, body: JSON.stringify({ make: true }) })).json(); assert.notEqual(a.key, old, 'a new link replaces the old');
  assert.equal((await fetch(base + '/hook/app/' + old + '/state')).status, 404, 'the old link is gone');
  await fetch(base + '/api/app-link', { method: 'POST', headers: H, body: JSON.stringify({ drop: true }) });
  assert.equal((await fetch(base + '/hook/app/' + a.key + '/state')).status, 404, 'disconnected');
  await fetch(base + '/api/voice/cfg', { method: 'POST', headers: H, body: JSON.stringify({ on: false }) });
  ok('iPhone app: own key, widget state and commands without login, Siri language, a new link replaces the old, disconnect');
}
{ // heating pause (0.99.0): one room or the whole house off for hours, ends below the lowest temperature or at the end
  const H = { 'Content-Type': 'application/json', cookie }; const P = b => fetch(base + '/api/pause', { method: 'POST', headers: H, body: JSON.stringify(b) }).then(async r => [r.status, await r.json()]);
  const Sx = async () => (await fetch(base + '/api/state', { headers: { cookie } })).json();
  const z0 = app.live.zones[0]; const aid = z0.aid;
  assert.equal((await P({ aid: 'nope', hours: 2 }))[0], 404);
  let [s1, j] = await P({ aid, hours: 2, floor: 15 }); assert.equal(s1, 200); assert.ok(j.n >= 1);
  assert.ok(app.st.vent[aid] && app.st.vent[aid].pause && app.st.vent[aid].pause.floor === 15); assert.ok(Math.abs(app.st.vent[aid].until - Date.now() - 2 * 3600000) < 5000);
  await app.scheduleTick(); await app.poll(); assert.equal(app.live.zones.find(z => z.aid === aid).mode, 0, 'radiator off during the pause');
  let st0 = await Sx(); assert.ok(st0.pause && !st0.pause.all); assert.equal(st0.pause.n, 1, 'counts rooms, not radiators'); assert.equal(st0.pauseCfg.floor, 15, 'the choice is remembered'); assert.equal(st0.pauseCfg.hours, 2);
  assert.ok(st0.zones.find(z => z.aid === aid).vent.pause);
  // the room cools below the lowest temperature: Home heats again by itself and says why
  app.live.zones.find(z => z.aid === aid).temp = 13.6; await app.scheduleTick();
  assert.equal(app.st.vent[aid], undefined, 'ended early'); const lg = await (await fetch(base + '/api/log', { headers: { cookie } })).json();
  assert.ok(JSON.stringify(lg).includes('Raum nur noch 14°') || JSON.stringify(lg).includes('room only 14°') || JSON.stringify(lg).includes('doar 14°'), 'log names the reason');
  await app.poll();
  // whole house, then ended by hand
  [s1, j] = await P({ all: true, hours: 99, floor: 99 }); assert.equal(s1, 200); assert.ok(Object.values(app.st.vent).every(v => v.pause));
  const any = Object.values(app.st.vent)[0]; assert.equal(any.pause.floor, 15, 'unknown floor -> the last choice'); assert.ok(Math.abs(any.until - Date.now() - 3 * 3600000) < 5000, 'unknown hours -> 3');
  st0 = await Sx(); assert.equal(st0.pause.all, true);
  await P({ all: true, stop: true }); await app.scheduleTick(); assert.equal(Object.keys(app.st.vent).length, 0); assert.equal((await Sx()).pause, null);
  await app.poll(); await app.scheduleTick(); await app.poll();
  ok('heating pause: room or whole house, remembered choice, lowest temperature ends it early, stop by hand');
}
{ // night quiet (0.100.0): one move at the start to the night's lowest plan temperature, then still; one move up if too cool
  const z = app.live.zones.find(x => app.db.prepare('SELECT room_id FROM zones WHERE aid=?').get(x.aid)?.room_id != null) || app.live.zones[0]; const aid = z.aid;
  const rid = app.db.prepare('SELECT room_id FROM zones WHERE aid=?').get(aid).room_id;
  const keepCare = app.getS('care', {}), keepLim = app.getS('roomLimits', {}), keepBlocks = app.db.prepare('SELECT * FROM blocks WHERE aid=?').all(aid), keepSched = app.db.prepare('SELECT sched_on FROM zones WHERE aid=?').get(aid).sched_on;
  const now = new Date(), hh = now.getHours();
  app.setS('care', { ...keepCare, quietFrom: hh, quietTo: (hh + 4) % 24, quietFloor: 16 }); app.setS('roomLimits', { ...keepLim, [rid]: { quiet: true } });
  const q = app.quietOf(aid); assert.ok(q && q.floor === 16 && q.end - Date.now() > 3 * 3600000 - 3600000);
  const m0 = hh * 60 + now.getMinutes(), lowAt = (m0 + 90) % 1440;
  // plan: 21 now, 17 in 90 minutes (every day type)
  app.db.prepare('DELETE FROM blocks WHERE aid=?').run(aid); app.db.prepare('UPDATE zones SET sched_on=1 WHERE aid=?').run(aid);
  for (const d of ['work', 'weekend', 'd0', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6']) { app.db.prepare('DELETE FROM blocks WHERE aid=? AND day=?').run(aid, d); }
  for (const d of ['work', 'weekend']) { app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(aid, d, 0, 21); app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(aid, d, lowAt, 17); }
  if (lowAt < m0) for (const d of ['work', 'weekend']) app.db.prepare('UPDATE blocks SET temp=21 WHERE aid=? AND day=? AND min=0').run(aid, d);
  assert.equal(app.nightLow(aid, q), 17, 'lowest temperature of the night');
  delete app.st.quiet[aid]; delete app.st.sent[aid]; delete app.st.override[aid];
  app.live.zones.find(x => x.aid === aid).temp = 19; await app.scheduleTick(); await app.poll();
  assert.equal(app.live.zones.find(x => x.aid === aid).target, 17, 'one move straight to the night temperature'); assert.equal(app.st.quiet[aid].moves, 1);
  app.db.prepare('UPDATE blocks SET temp=23 WHERE aid=? AND min=0').run(aid); app.live.zones.find(x => x.aid === aid).temp = 18; await app.scheduleTick(); await app.poll();
  assert.equal(app.live.zones.find(x => x.aid === aid).target, 17, 'then the motor stays still');
  app.live.zones.find(x => x.aid === aid).temp = 15.5; await app.scheduleTick(); await app.poll();
  assert.equal(app.live.zones.find(x => x.aid === aid).target, 23, 'too cool: one move up'); assert.equal(app.st.quiet[aid].cold, true);
  app.live.zones.find(x => x.aid === aid).temp = 15; app.db.prepare('UPDATE blocks SET temp=19 WHERE aid=? AND min=0').run(aid); await app.scheduleTick(); await app.poll();
  assert.equal(app.live.zones.find(x => x.aid === aid).target, 23, 'and still again');
  app.setS('care', { ...keepCare, quietFrom: (hh + 2) % 24, quietTo: (hh + 4) % 24 }); assert.equal(app.quietOf(aid), null, 'outside the hours');
  app.setS('care', keepCare); app.setS('roomLimits', keepLim); app.db.prepare('DELETE FROM blocks WHERE aid=?').run(aid); for (const k of keepBlocks) app.db.prepare('INSERT INTO blocks VALUES (?,?,?,?)').run(k.aid, k.day, k.min, k.temp);
  app.db.prepare('UPDATE zones SET sched_on=? WHERE aid=?').run(keepSched, aid); delete app.st.quiet[aid]; delete app.st.sent[aid]; await app.scheduleTick(); await app.poll();
  ok('night quiet: one move to the night temperature, then still, one move up below the chosen limit');
}
{ // sign-in security (0.101.0): passkeys with a software authenticator (P-256, Ed25519, RSA) and one-time codes
  const wa = require('../app/webauthn.js'); const SK = require('./softkey.cjs'); const rp = new URL(base).hostname, origin = base;
  const mk = SK.mk, regCred = (k, c, o = origin) => SK.regCred(k, c, o, rp), getCred = (k, c, o = origin) => SK.getCred(k, c, o, rp);
  const H = { 'Content-Type': 'application/json', cookie }; const SEC = b => fetch(base + '/api/security', { method: 'POST', headers: H, body: JSON.stringify(b) }).then(async r => [r.status, await r.json()]);
  const PL = b => fetch(base + '/api/passkey-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(async r => [r.status, await r.json(), r.headers.get('set-cookie')]);
  let g = await (await fetch(base + '/api/security', { headers: { cookie } })).json(); assert.deepEqual(g.passkeys, []); assert.equal(g.totp, false); assert.equal(g.host, rp);
  assert.equal((await PL({ op: 'options' }))[1].has, false);
  const keys = [mk('ec'), mk('ed'), mk('rsa')];
  for (const k of keys) { const [, o] = await SEC({ op: 'pkOptions' }); assert.equal(o.rp.id, rp); const [st2, r2] = await SEC({ op: 'pkAdd', name: 'Test ' + k.kind, cred: regCred(k, o.challenge) }); assert.equal(st2, 200, JSON.stringify(r2)); }
  { const [, o] = await SEC({ op: 'pkOptions' }); assert.equal(o.exclude.length, 3); assert.equal((await SEC({ op: 'pkAdd', cred: regCred(mk('ec'), o.challenge, 'https://evil.example') }))[0], 400, 'foreign origin refused');
    assert.equal((await SEC({ op: 'pkAdd', cred: regCred(mk('ec'), o.challenge) }))[0], 400, 'a challenge works once'); }
  for (const k of keys) {
    let [, o] = await PL({ op: 'options' }); assert.equal(o.has, true); k.counter++;
    const [s1, j1, ck1] = await PL({ op: 'verify', cred: getCred(k, o.challenge) }); assert.equal(s1, 200, k.kind + JSON.stringify(j1)); assert.match(ck1, /tl_s=/);
    assert.equal((await PL({ op: 'verify', cred: getCred(k, o.challenge) }))[0], 401, 'challenge used up');
  }
  { const k = keys[0]; let [, o] = await PL({ op: 'options' }); const c = getCred(k, o.challenge); c.signature = getCred(keys[1], o.challenge).signature; assert.equal((await PL({ op: 'verify', cred: c }))[0], 401, 'wrong signature');
    [, o] = await PL({ op: 'options' }); assert.equal((await PL({ op: 'verify', cred: getCred(k, o.challenge) }))[0], 401, 'same counter again = cloned key');
    [, o] = await PL({ op: 'options' }); k.counter += 5; assert.equal((await PL({ op: 'verify', cred: getCred(k, o.challenge, 'https://evil.example') }))[0], 401, 'foreign origin');
    [, o] = await PL({ op: 'options' }); assert.equal((await PL({ op: 'verify', cred: getCred(k, o.challenge) }))[0], 200); }
  g = await (await fetch(base + '/api/security', { headers: { cookie } })).json(); assert.equal(g.passkeys.length, 3); assert.ok(g.passkeys[0].last > 0);
  assert.equal((await SEC({ op: 'pkDel', id: g.passkeys[2].id }))[1].passkeys.length, 2);
  // one-time codes: switch on with a code from the app, then the login asks for it; each code once; off with the password
  const [, n] = await SEC({ op: 'totpNew' }); const secret = n.secret.replace(/\s/g, ''); assert.match(n.uri, /^otpauth:\/\/totp\/Home%3Aa\?secret=/); assert.match(n.svg, /^<svg/);
  assert.equal((await SEC({ op: 'totpOn', code: '000000' === wa.totpAt(secret, Math.floor(Date.now() / 30000)) ? '111111' : '000000' }))[0], 400);
  assert.equal((await SEC({ op: 'totpOn', code: wa.totpAt(secret, Math.floor(Date.now() / 30000) - 1) }))[0], 200);
  const LG = b => fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.' + Math.floor(Math.random() * 200) }, body: JSON.stringify({ name: 'a', pass: 'longenough1', ...b }) }).then(async r => [r.status, await r.json()]);
  assert.deepEqual(await LG({}), [401, { error: 'code' }], 'password alone is not enough');
  assert.equal((await LG({ code: '12345' }))[1].error, 'codeWrong');
  const now0 = wa.totpAt(secret, Math.floor(Date.now() / 30000)); assert.equal((await LG({ code: now0 }))[0], 200); assert.equal((await LG({ code: now0 }))[1].error, 'codeWrong', 'a code works once');
  assert.equal((await SEC({ op: 'totpOff', pass: 'nope' }))[0], 400); assert.equal((await SEC({ op: 'totpOff', pass: 'longenough1' }))[0], 200); assert.equal((await LG({}))[0], 200, 'off again');
  for (const k of (await (await fetch(base + '/api/security', { headers: { cookie } })).json()).passkeys) await SEC({ op: 'pkDel', id: k.id });
  ok('sign-in security: passkeys (P-256, Ed25519, RSA; origin, challenge once, counter, signature), one-time codes as second step');
}
{ // HomeKit bridge: a controller written here from the HAP spec pairs (SRP + Ed25519), verifies (X25519), reads and switches
  const net = require('node:net'), crypto = require('node:crypto'); const HAP = require('../app/hap.js'); const { tlvEnc, tlvDec } = HAP._tlv;
  const long = crypto.randomBytes(600); assert.deepEqual(tlvDec(tlvEnc([[6, 1], [3, long], [1, 'ab']])), { 6: Buffer.from([1]), 3: long, 1: Buffer.from('ab') });   // fragments of 255
  assert.equal(HAP.serviceFor({ kind: 'outlet', values: { on: 1 } }).type, '47'); assert.equal(HAP.serviceFor({ kind: 'pc', values: {} }), null);
  const H = { 'Content-Type': 'application/json', cookie }; const api = async (b) => { const r = await fetch(base + '/api/hkbridge', b ? { method: 'POST', headers: H, body: JSON.stringify(b) } : { headers: { cookie } }); return [r.status, await r.json()]; };
  let [st, g] = await api(); assert.equal(st, 200); assert.equal(g.on, false); assert.equal(g.running, false); assert.match(g.code, /^\d{3}-\d{2}-\d{3}$/);
  const room = g.items.find(x => x.kind === 'room'), sw = g.items.find(x => x.kind === 'outlet' || x.kind === 'light'); assert.ok(room && sw, 'mock has a room and a switch');
  [st, g] = await api({ on: true, ids: [room.id, sw.id, 'x:nope', '<script>'] }); assert.equal(st, 200); assert.ok(g.running); assert.deepEqual(g.ids, [room.id, sw.id, 'x:nope']);
  const sk = net.connect(g.port, '127.0.0.1'); await new Promise(r => sk.once('connect', r));
  let enc = null, rx = 0, tx = 0, inb = Buffer.alloc(0); const waiters = []; const nonce = n => { const b = Buffer.alloc(12); b.writeBigUInt64LE(BigInt(n), 4); return b; };
  const seal = (k, n, d, aad = Buffer.alloc(0)) => { const c = crypto.createCipheriv('chacha20-poly1305', k, n, { authTagLength: 16 }); c.setAAD(aad, { plaintextLength: d.length }); return Buffer.concat([c.update(d), c.final(), c.getAuthTag()]); };
  const open = (k, n, d, aad = Buffer.alloc(0)) => { const x = crypto.createDecipheriv('chacha20-poly1305', k, n, { authTagLength: 16 }); x.setAAD(aad, { plaintextLength: d.length - 16 }); x.setAuthTag(d.subarray(-16)); return Buffer.concat([x.update(d.subarray(0, -16)), x.final()]); };
  let plain = Buffer.alloc(0);
  sk.on('data', d => { if (enc) { inb = Buffer.concat([inb, d]); while (inb.length >= 2) { const n = inb.readUInt16LE(0); if (inb.length < n + 18) break; plain = Buffer.concat([plain, open(enc.a2c, nonce(rx++), inb.subarray(2, n + 18), inb.subarray(0, 2))]); inb = inb.subarray(n + 18); } } else plain = Buffer.concat([plain, d]); pump(); });
  function pump() { const e = plain.indexOf('\r\n\r\n'); if (e < 0 || !waiters.length) return; const head = plain.subarray(0, e).toString(); const len = Number((/content-length: *(\d+)/i.exec(head) || [])[1] || 0); if (plain.length < e + 4 + len) return; const body = plain.subarray(e + 4, e + 4 + len); plain = plain.subarray(e + 4 + len); waiters.shift()({ status: Number(head.split(' ')[1]), head, body }); pump(); }
  const req = (method, path, body, type = 'application/pairing+tlv8') => new Promise(r => { waiters.push(r); const b = body || Buffer.alloc(0); const raw = Buffer.concat([Buffer.from(`${method} ${path} HTTP/1.1\r\nHost: x\r\nContent-Type: ${type}\r\nContent-Length: ${b.length}\r\n\r\n`), b]);
    if (!enc) return sk.write(raw); const aad = Buffer.alloc(2); aad.writeUInt16LE(raw.length); sk.write(Buffer.concat([aad, seal(enc.c2a, nonce(tx++), raw, aad)])); });
  assert.equal((await req('GET', '/accessories')).status, 470);   // nothing without pairing
  const { N, K_SRP } = HAP._srp; const Hs = (...b) => crypto.createHash('sha512').update(Buffer.concat(b)).digest(); const big = b => BigInt('0x' + b.toString('hex')); const pad = (n, l) => Buffer.from(n.toString(16).padStart(l * 2, '0'), 'hex');
  const mp = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; e >>= 1n; b = b * b % m; } return r; };
  async function setup(pin) {
    const m2 = tlvDec((await req('POST', '/pair-setup', tlvEnc([[6, 1], [0, 0]]))).body); assert.equal(m2[6][0], 2); if (m2[7]) return { err: m2[7][0] };
    const salt = m2[2], Bb = m2[3]; assert.equal(Bb.length, 384); const a = big(crypto.randomBytes(32)), A = mp(5n, a, N), Ab = pad(A, 384);
    const u = big(Hs(Ab, Bb)), x = big(Hs(salt, Hs(Buffer.from('Pair-Setup:' + pin)))); let base = (big(Bb) - K_SRP * mp(5n, x, N)) % N; if (base < 0n) base += N;
    const K = Hs(pad(mp(base, a + u * x, N), 384)); const hg = Buffer.from(Hs(pad(N, 384)).map((v, i) => v ^ Hs(Buffer.from([5]))[i]));
    const M1 = Hs(hg, Hs(Buffer.from('Pair-Setup')), salt, Ab, Bb, K);
    const m4 = tlvDec((await req('POST', '/pair-setup', tlvEnc([[6, 3], [3, Ab], [4, M1]]))).body); if (m4[7]) return { err: m4[7][0] }; assert.deepEqual(m4[4], Hs(Ab, M1, K));
    return { K };
  }
  assert.equal((await setup('000-00-000')).err, 2);   // wrong code
  const { K } = await setup(g.code); const hk = (salt, info) => Buffer.from(crypto.hkdfSync('sha512', K, salt, info, 32));
  const ctrl = crypto.generateKeyPairSync('ed25519'); const cpk = Buffer.from(ctrl.publicKey.export({ format: 'jwk' }).x, 'base64url'); const cid = Buffer.from('test-controller');
  const sig = crypto.sign(null, Buffer.concat([hk('Pair-Setup-Controller-Sign-Salt', 'Pair-Setup-Controller-Sign-Info'), cid, cpk]), ctrl.privateKey); const ek = hk('Pair-Setup-Encrypt-Salt', 'Pair-Setup-Encrypt-Info');
  const m6 = tlvDec((await req('POST', '/pair-setup', tlvEnc([[6, 5], [5, seal(ek, Buffer.concat([Buffer.alloc(4), Buffer.from('PS-Msg05')]), tlvEnc([[1, cid], [3, cpk], [10, sig]]))]]))).body);
  const acc = tlvDec(open(ek, Buffer.concat([Buffer.alloc(4), Buffer.from('PS-Msg06')]), m6[5])); const apkLT = acc[3];
  assert.ok(crypto.verify(null, Buffer.concat([hk('Pair-Setup-Accessory-Sign-Salt', 'Pair-Setup-Accessory-Sign-Info'), acc[1], apkLT]), crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: apkLT.toString('base64url') }, format: 'jwk' }), acc[10]));
  assert.equal(tlvDec((await req('POST', '/pair-setup', tlvEnc([[6, 1], [0, 0]]))).body)[7][0], 6);   // already paired: nobody else can pair
  // pair-verify
  const eph = crypto.generateKeyPairSync('x25519'); const epk = Buffer.from(eph.publicKey.export({ format: 'jwk' }).x, 'base64url');
  const v2 = tlvDec((await req('POST', '/pair-verify', tlvEnc([[6, 1], [3, epk]]))).body); const shared = crypto.diffieHellman({ privateKey: eph.privateKey, publicKey: crypto.createPublicKey({ key: { kty: 'OKP', crv: 'X25519', x: v2[3].toString('base64url') }, format: 'jwk' }) });
  const vk = Buffer.from(crypto.hkdfSync('sha512', shared, 'Pair-Verify-Encrypt-Salt', 'Pair-Verify-Encrypt-Info', 32)); const sub = tlvDec(open(vk, Buffer.concat([Buffer.alloc(4), Buffer.from('PV-Msg02')]), v2[5]));
  assert.ok(crypto.verify(null, Buffer.concat([v2[3], sub[1], epk]), crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: apkLT.toString('base64url') }, format: 'jwk' }), sub[10]));
  const s3 = crypto.sign(null, Buffer.concat([epk, cid, v2[3]]), ctrl.privateKey);
  assert.equal(tlvDec((await req('POST', '/pair-verify', tlvEnc([[6, 3], [5, seal(vk, Buffer.concat([Buffer.alloc(4), Buffer.from('PV-Msg03')]), tlvEnc([[1, cid], [10, s3]]))]]))).body)[6][0], 4);
  enc = { c2a: Buffer.from(crypto.hkdfSync('sha512', shared, 'Control-Salt', 'Control-Write-Encryption-Key', 32)), a2c: Buffer.from(crypto.hkdfSync('sha512', shared, 'Control-Salt', 'Control-Read-Encryption-Key', 32)) };
  const A = JSON.parse((await req('GET', '/accessories')).body).accessories; assert.equal(A.length, 3); assert.equal(A[0].aid, 1);
  const svc = A.flatMap(a => a.services.filter(s => s.primary).map(s => [a.aid, s])); const th = svc.find(([, s]) => s.type === '4A'); const on = svc.flatMap(([aid, s]) => s.characteristics.filter(c => c.type === '25').map(c => [aid, c]))[0];
  assert.ok(th && on); const tg = th[1].characteristics.find(c => c.type === '35');
  const r1 = await req('GET', `/characteristics?id=${on[0]}.${on[1].iid},${th[0]}.${tg.iid}`); assert.equal(r1.status, 200);
  const put = await req('PUT', '/characteristics', Buffer.from(JSON.stringify({ characteristics: [{ aid: on[0], iid: on[1].iid, value: !on[1].value }, { aid: th[0], iid: tg.iid, value: 19 }] })), 'application/hap+json'); assert.equal(put.status, 204);
  let its = []; for (let i = 0; i < 20; i++) { its = (await (await fetch(base + '/api/autos', { headers: { cookie } })).json()).items || []; if (its.find(x => x.id === room.id).values.target === 19) break; await new Promise(r => setTimeout(r, 250)); }
  assert.equal(its.find(x => x.id === sw.id).values.on, !on[1].value); assert.equal(its.find(x => x.id === room.id).values.target, 19);
  const bad = await req('PUT', '/characteristics', Buffer.from(JSON.stringify({ characteristics: [{ aid: th[0], iid: th[1].characteristics.find(c => c.type === '11').iid, value: 30 }] })), 'application/hap+json'); assert.equal(bad.status, 207);   // current temperature is read-only
  [st, g] = await api(); assert.ok(g.paired); assert.equal(g.controllers, 1);
  // removing the only admin pairing unpairs the bridge and drops the connection
  const rm = tlvDec((await req('POST', '/pairings', tlvEnc([[6, 1], [0, 4], [1, cid]]))).body); assert.equal(rm[6][0], 2); await new Promise(r => sk.once('close', r));
  [st, g] = await api(); assert.equal(g.paired, false);
  [st, g] = await api({ on: false }); assert.equal(g.running, false);
  ok('HomeKit bridge: pairing (SRP, wrong code refused, only one owner), pair-verify, encrypted session, read, switch and room target via Apple Home, unpair');
}
{ // DLNA renderer (SSDP + SOAP), Android TV Remote v2 (pairing with the code on the TV, remote session), Apple TV via the Python side
  const http = await import('node:http'); const dgram = require('node:dgram'), tls = require('node:tls'), crypto = require('node:crypto'); const M6 = require('../app/things/more6.js'); const MK = require('../app/things/index.js').KINDS;
  const soapLog = []; let playing = true, vol = 30;
  const dl = http.createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => {
    if (q.url === '/desc.xml') return r.end(`<root><device><friendlyName>Wohnzimmer TV</friendlyName><manufacturer>LG</manufacturer><serviceList><service><serviceType>urn:schemas-upnp-org:service:AVTransport:1</serviceType><controlURL>/avt</controlURL></service><service><serviceType>urn:schemas-upnp-org:service:RenderingControl:1</serviceType><controlURL>rc</controlURL></service></serviceList></device></root>`);
    const act = /#(\w+)"/.exec(q.headers.soapaction)[1]; soapLog.push(q.url + ' ' + act);
    if (act === 'Pause') { r.statusCode = 500; return r.end('<s:Envelope><s:Body><s:Fault><detail><UPnPError><errorCode>701</errorCode></UPnPError></detail></s:Fault></s:Body></s:Envelope>'); }
    if (act === 'Stop') playing = false; if (act === 'Play') playing = true; if (act === 'SetVolume') vol = Number(/<DesiredVolume>(\d+)/.exec(b)[1]);
    r.end(`<s:Envelope><s:Body><u:${act}Response>${act === 'GetTransportInfo' ? `<CurrentTransportState>${playing ? 'PLAYING' : 'STOPPED'}</CurrentTransportState>` : act === 'GetVolume' ? `<CurrentVolume>${vol}</CurrentVolume>` : act === 'GetPositionInfo' ? '<TrackMetaData>&lt;DIDL-Lite&gt;&lt;item&gt;&lt;dc:title&gt;Tagesschau&lt;/dc:title&gt;&lt;/item&gt;&lt;/DIDL-Lite&gt;</TrackMetaData>' : ''}</u:${act}Response></s:Body></s:Envelope>`); }); }).listen(0, '127.0.0.1');
  await new Promise(r => dl.once('listening', r));
  const ss = dgram.createSocket({ type: 'udp4', reuseAddr: true }); ss.on('message', (m, ri) => { if (/M-SEARCH/.test(m) && /MediaRenderer/.test(m)) ss.send(Buffer.from(`HTTP/1.1 200 OK\r\nST: urn:schemas-upnp-org:device:MediaRenderer:1\r\nLOCATION: http://127.0.0.1:${dl.address().port}/desc.xml\r\n\r\n`), ri.port, ri.address); });
  await new Promise(r => ss.bind(1900, '127.0.0.1', r));
  const di = await MK.dlna.items({ host: '127.0.0.1' }); assert.deepEqual(di[0].values, { on: true, volume: 30, title: 'Tagesschau' }); assert.equal(di[0].name, 'Wohnzimmer TV');
  await MK.dlna.act({ host: '127.0.0.1' }, 'player', 'on', false); await MK.dlna.act({ host: '127.0.0.1' }, 'player', 'volume', 55);   // pause refused -> stop
  assert.deepEqual([playing, vol], [false, 55]); assert.ok(soapLog.includes('/rc SetVolume')); ss.close(); dl.close();
  // Android TV: the mock TV computes its code the way the TV does, from both certificates
  const tvC = require('../app/drivers/bosch.js').selfSigned('tv'); const keys = []; let tvOn = true, tvVol = 10; let shown = null;
  const { pb, pbDec, frame } = M6._pb; const rd = (sk, f) => { let b = Buffer.alloc(0); sk.on('data', d => { b = Buffer.concat([b, d]); while (b.length && b.length > b[0]) { const m = pbDec(b.subarray(1, 1 + b[0])); b = b.subarray(1 + b[0]); f(m); } }); };
  const hx = s => Buffer.from(s.length % 2 ? '0' + s : s, 'hex');
  const pairSrv = tls.createServer({ ...tvC, requestCert: true, rejectUnauthorized: false }, sk => rd(sk, m => {
    const ok = body => sk.write(frame(pb([[1, 2], [2, 200], ...body])));
    if (m[10]) ok([[11, [[1, 'TV']]]]); else if (m[20]) ok([[20, [[1, [[1, 3], [2, 6]]], [3, 1]]]]);
    else if (m[30]) { ok([[31, []]]); const cl = sk.getPeerCertificate(), me = new crypto.X509Certificate(tvC.cert).publicKey.export({ format: 'jwk' }); const tail = crypto.randomBytes(2).toString('hex').toUpperCase();
      const h = crypto.createHash('sha256').update(hx(cl.modulus)).update(hx('0' + cl.exponent.slice(2))).update(Buffer.from(me.n, 'base64url')).update(hx('0' + Buffer.from(me.e, 'base64url').toString('hex').replace(/^0+/, ''))).update(Buffer.from(tail, 'hex')).digest();
      shown = { code: h.subarray(0, 1).toString('hex').toUpperCase() + tail, secret: h }; }
    else if (m[40]) { const sec = pbDec(m[40][0])[1][0]; sk.write(frame(pb([[1, 2], [2, shown && sec.equals(shown.secret) ? 200 : 402], [41, []]]))); } }));
  const remSrv = tls.createServer({ ...tvC, requestCert: true, rejectUnauthorized: false }, sk => { let step = 0; const send = b => sk.write(frame(pb(b)));
    send([[1, [[1, 1], [2, [[1, 'BRAVIA']]]]]]);
    rd(sk, m => { if (m[1] && step === 0) { step = 1; send([[2, [[1, 1]]]]); } else if (m[2] && step === 1) { step = 2; send([[8, [[1, 7]]]]); send([[40, [[1, tvOn]]]]); send([[50, [[6, 50], [7, tvVol], [8, false]]]]); send([[20, [[1, [[12, 'com.netflix.ninja']]]]]]); }
      else if (m[9]) assert.equal(pbDec(m[9][0])[1][0], 7); else if (m[10]) { const k = pbDec(m[10][0])[1][0]; keys.push(k); if (k === 26) tvOn = !tvOn; if (k === 24) tvVol++; if (k === 25) tvVol--; } }); });
  let P = 46466; for (;; P += 2) { try { await new Promise((ok, no) => { remSrv.once('error', no); remSrv.listen(P, '127.0.0.1', ok); }); await new Promise((ok, no) => { pairSrv.once('error', no); pairSrv.listen(P + 1, '127.0.0.1', ok); }); break; } catch { remSrv.close(); } }
  const store = {}; M6.setStore({ get: k => store[k] ?? null, set: (k, v) => { store[k] = v; } }); const ac = { host: '127.0.0.1:' + P };
  await assert.rejects(MK.androidtv.items(ac), /tv code/); assert.match(shown.code, /^[0-9A-F]{6}$/);
  const wrong = (shown.code.slice(0, 2) === '00' ? '01' : '00') + shown.code.slice(2); await assert.rejects(MK.androidtv.items({ ...ac, code: wrong }), /tv wrong code/);   // first byte check, nothing sent
  await assert.rejects(MK.androidtv.items(ac), /tv code/); const ai = await MK.androidtv.items({ ...ac, code: shown.code.toLowerCase() });
  assert.deepEqual(ai[0].values, { on: true, volume: 20, muted: false, title: 'Netflix' }); assert.ok(store.atvRemote['127.0.0.1'].cert);
  await MK.androidtv.act(ac, 'tv', 'volume', 30); assert.equal(tvVol, 15); await MK.androidtv.act(ac, 'tv', 'on', true); assert.deepEqual(keys.filter(k => k === 26), []);
  await MK.androidtv.act(ac, 'tv', 'on', false); assert.equal(tvOn, false); remSrv.close(); pairSrv.close();
  // Apple TV: Home's Python side answers (pairing in two steps)
  let paired = 0; const pins = []; const hk = http.createServer((q, r) => { let b = ''; q.on('data', x => b += x); q.on('end', () => { const j = JSON.parse(b || '{}'); r.setHeader('Content-Type', 'application/json');
    if (q.url === '/atv/state') { if (paired < 2) { r.statusCode = 400; return r.end('{"error":"tv code"}'); } return r.end(JSON.stringify({ name: 'Apple TV 4K', on: true, playing: true, title: 'Ted Lasso', volume: 40 })); }
    if (q.url === '/atv/pair') { if (j.pin) { pins.push(j.pin); paired++; } return r.end(JSON.stringify(paired === 0 ? { code: 'Companion' } : paired === 1 ? { code: 'AirPlay' } : { paired: true })); }
    if (q.url === '/atv/cmd') return r.end(JSON.stringify({ ok: true, ...j })); r.statusCode = 404; r.end('{}'); }); }).listen(0, '127.0.0.1');
  await new Promise(r => hk.once('listening', r)); const hk0 = process.env.HK_URL; process.env.HK_URL = 'http://127.0.0.1:' + hk.address().port;
  try {
    await assert.rejects(MK.appletv.items({ host: '127.0.0.1' }), /tv code$/); await assert.rejects(MK.appletv.items({ host: '127.0.0.1', code: '1234' }), /tv code2/);
    await assert.rejects(MK.appletv.items({ host: '127.0.0.1', code: '1234' }), /tv code2/);   // same code again is not sent twice
    const at = await MK.appletv.items({ host: '127.0.0.1', code: '5678' }); assert.deepEqual(pins, ['1234', '5678']); assert.deepEqual(at[0].values, { on: true, playing: true, volume: 40, title: 'Ted Lasso' });
    process.env.HK_URL = 'mock'; await assert.rejects(MK.appletv.items({ host: '127.0.0.1' }), /atv docker/);
  } finally { process.env.HK_URL = hk0; hk.close(); }
  ok('DLNA (SSDP, description, pause falls back to stop, volume), Android TV Remote v2 (code from both certificates, wrong code, volume keys, power) and Apple TV pairing in two steps');
}
if (!fs.existsSync(new URL('../casa/public/i18n.js', import.meta.url))) ok('house engine pages: skipped, casa/ is not part of this copy (public repo)');
else { // the house engine's pages (/casa/, Romanian source) follow the language chosen in Home
  const vm = require('node:vm'); const src = fs.readFileSync(new URL('../casa/public/i18n.js', import.meta.url), 'utf8');
  const load = lang => { const w = { alert() {}, confirm() {}, prompt() {} }; vm.runInNewContext(src, { window: w, document: { documentElement: { getAttribute: () => lang }, body: null, addEventListener() {} }, MutationObserver: class { observe() {} }, Intl }); return w.casaUiTr; };
  const de = load('de'), en = load('en'); assert.equal(load('ro'), undefined);
  assert.equal(de('Setari avansate ale casei'), 'Erweiterte Hauseinstellungen'); assert.equal(en('Dispozitive'), 'Devices');
  assert.equal(de('Baie: fereastra deschisa, caldura oprita'), 'Bad: Fenster offen, Wärme aus');
  assert.equal(en('Maine vine gunoiul: gunoi menajer (negru) si hartie (albastru), scoate-l diseara'), 'Tomorrow is bin day: general waste (black) and paper (blue), put it out tonight');
  assert.equal(de('Rares-s-S24-FE · sta acasa'), 'Rares-s-S24-FE · bleibt zu Hause'); assert.equal(de('4.8 zile urmarit · plecari in 5 zile · 70 h in retea'), '4.8 Tage verfolgt · weg an 5 Tagen · 70 h im Netz');
  assert.equal(de('Text, den es nicht gibt'), 'Text, den es nicht gibt');
  ok('house engine pages: Romanian texts shown in German / English (exact, with numbers, rooms, bins, alerts)');
}
{ // nobody at home: per-device message / switch off and on again / always on (app/awaydev.js)
  const A = require('../app/awaydev.js'); const S = {}; let T = 1e12, P = 'home'; const acts = [], pushes = [], notes = [];
  const items = [{ id: 'd:1:a', name: 'TV', values: { on: true } }, { id: 'd:1:b', name: 'PC', values: { on: true } }, { id: 'd:1:c', name: 'Router', values: { on: true } }, { id: 'd:1:d', name: 'Lamp', values: { on: true } }];
  const ad = A.create({ getS: (k, d) => k in S ? JSON.parse(JSON.stringify(S[k])) : d, setS: (k, v) => { S[k] = v; }, items: async () => items, now: () => T, presence: () => P, TK: (k, v) => k + (v && v.n ? ':' + v.n : ''), note: m => notes.push(m), push: (a, b) => pushes.push(b),
    act: async (id, prop, v) => { acts.push(id + '=' + v); items.find(x => x.id === id).values.on = v; } });
  assert.deepEqual(A.clean({ 'd:1:a': { mode: 'x' } }), {});
  assert.deepEqual(A.clean({ 'bad id': { mode: 'off' }, 'd:1:a': { mode: 'off', min: 7, back: true } }), { 'd:1:a': { mode: 'off', min: 15, back: true } });
  ad.save({ 'd:1:a': { mode: 'off', min: 15, back: true }, 'd:1:b': { mode: 'tell', min: 30 }, 'd:1:c': { mode: 'keep' } });
  await ad.tick(); assert.equal(acts.length, 0);                                  // at home: nothing
  P = 'away'; await ad.tick(); T += 10 * 60000; await ad.tick(); assert.equal(acts.length, 0);   // gone 10 min: not yet
  T += 6 * 60000; await ad.tick(); assert.deepEqual(acts, ['d:1:a=false']); assert.deepEqual(notes, ['adOffN:TV']); assert.equal(pushes.length, 0);
  T += 15 * 60000; await ad.tick(); await ad.tick(); assert.deepEqual(pushes, ['adTell:PC']); assert.equal(acts.length, 1);   // PC: one message, not switched
  assert.equal(items[3].values.on, true);                                          // a device without a choice stays as it is
  P = 'home'; await ad.tick(); assert.deepEqual(acts, ['d:1:a=false', 'd:1:a=true']); assert.equal(items[1].values.on, true);   // only what Home switched off comes back
  P = 'away'; T += 60 * 60000; await ad.tick(); T += 16 * 60000; await ad.tick(); assert.equal(acts.length, 3);   // a new absence acts again
  items[2].values.on = false; await ad.tick(); T += 60000; await ad.tick(); assert.equal(items[2].values.on, false);
  T += 61000; await ad.tick(); assert.equal(items[2].values.on, true); assert.ok(pushes.includes('adKeepOn:Router'));   // always on: back on after 2 min
  items[2].values.on = false; items[2].offline = true; T += 300000; await ad.tick(); await ad.tick(); assert.equal(items[2].values.on, false);   // unreachable: left alone
  { // night time, standby, idle computer, the week's count (separate state)
    const S2 = {}; const d0 = new Date(2026, 11, 14, 23, 50).getTime(); let T2 = d0, P2 = 'home'; const A2 = [], N2 = [], PU = [];
    const it = [{ id: 'd:2:tv', name: 'TV', values: { on: true } }, { id: 'd:2:pl', name: 'Plug', values: { on: true, power: 0.6 } }, { id: 'c:pc:1', kind: 'pc', name: 'PC', values: { on: true, idleMin: 10, cpu: 5 } }];
    const a2 = A.create({ getS: (k, d) => k in S2 ? JSON.parse(JSON.stringify(S2[k])) : d, setS: (k, v) => { S2[k] = v; }, items: async () => it, now: () => T2, presence: () => P2, TK: (k, v) => k + (v && v.n ? ':' + v.n : '') + (v && v.list ? ':' + v.list : ''), note: m => N2.push(m), push: (a, b) => PU.push(b),
      act: async (id, prop, v) => { A2.push(id + '=' + v); it.find(x => x.id === id).values.on = v; } });
    assert.deepEqual(A.clean({ 'd:2:tv': { mode: 'keep', night: '23:00', idleMin: 30 } }), { 'd:2:tv': { mode: 'keep', min: 15, back: false } });   // always on: nothing that switches off
    assert.deepEqual(A.clean({ 'd:2:tv': { mode: '', night: '25:00', standbyW: 0 } }), {});
    a2.save({ 'd:2:tv': { night: '00:00', nightDo: 'off' }, 'd:2:pl': { standbyW: 2, standbyMin: 30 }, 'c:pc:1': { idleMin: 30 } });
    S2.awayDevReport = true;
    await a2.tick(); assert.equal(A2.length, 0);
    T2 += 11 * 60000; await a2.tick(); assert.deepEqual(A2, ['d:2:tv=false']); assert.ok(N2.includes('adNightN:TV'));   // 00:01: night off
    it[0].values.on = true; T2 += 10 * 60000; await a2.tick(); assert.equal(A2.length, 1);                         // once a night
    T2 += 25 * 60000; await a2.tick(); assert.deepEqual(A2, ['d:2:tv=false', 'd:2:pl=false']); assert.ok(N2.includes('adStandbyN:Plug'));   // 35 min under 2 W
    it[2].values.idleMin = 31; it[2].values.cpu = 80; await a2.tick(); assert.equal(A2.length, 2);                   // busy: not put to sleep
    it[2].values.cpu = 3; await a2.tick(); await a2.tick(); assert.deepEqual(A2.slice(2), ['c:pc:1=false']);       // idle and quiet: once
    assert.deepEqual(A.clean({ 'c:pc:1': { idleMin: 720, idleDo: 'tell' } }), { 'c:pc:1': { mode: '', min: 15, back: false, idleMin: 720, idleDo: 'tell' } });
    assert.deepEqual(A.clean({ 'c:pc:1': { idleMin: 45 } }), {});   // not one of the choices
    { // idle computer, message only: nothing switched, one message until it is used again
      const S3 = {}, A3 = [], P3 = []; const pc = { id: 'c:pc:2', kind: 'pc', name: 'PC2', values: { on: true, idleMin: 700, cpu: 2 } };
      const a3 = A.create({ getS: (k, d) => k in S3 ? JSON.parse(JSON.stringify(S3[k])) : d, setS: (k, v) => { S3[k] = v; }, items: async () => [pc], now: () => d0, presence: () => 'home', TK: (k, v) => k + (v && v.n ? ':' + v.n : '') + (v && v.d ? ':' + v.d : ''), note: () => {}, push: (a, b) => P3.push(b), act: async (id, p, v) => A3.push(id + '=' + v) });
      a3.save({ 'c:pc:2': { idleMin: 720, idleDo: 'tell' } });
      await a3.tick(); assert.equal(P3.length, 0);
      pc.values.idleMin = 725; await a3.tick(); await a3.tick(); assert.deepEqual(P3, ['adIdleTell:PC2:12.1 h']); assert.equal(A3.length, 0);
      pc.values.idleMin = 1; await a3.tick(); pc.values.idleMin = 730; await a3.tick(); assert.equal(P3.length, 2);   // used again, then idle again
    }
    // the week: minutes on while nobody at home, message on Monday
    it.forEach(x => { x.values.on = true; }); it[1].values.power = 50; it[2].values.idleMin = 0; P2 = 'away';
    for (let k = 0; k < 40; k++) { T2 += 60000; await a2.tick(); }
    assert.ok(a2.view().week['d:2:pl'] >= 38, JSON.stringify(a2.view().week));
    const mon = new Date(2026, 11, 21, 8, 0).getTime(); T2 = mon; await a2.tick(); assert.ok(PU.some(x => /^adRep:/.test(x) && /Plug \d+ min/.test(x)), JSON.stringify(PU));
    assert.ok(a2.view().lastWeek['d:2:pl'] >= 38); assert.equal(A._weekOf(mon), '2026-12-21');
  }
  // the API: main user sets and clears one device's choice; nothing switched for anyone who has not chosen
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(b) });
  let r = await post('/api/awaydev', { id: 'd:9:x', mode: 'off', min: 30, back: true }); assert.equal(r.status, 200); assert.deepEqual((await r.json()).cfg['d:9:x'], { mode: 'off', min: 30, back: true });
  assert.equal((await post('/api/awaydev', { id: '<x>', mode: 'off' })).status, 400);
  r = await post('/api/awaydev', { id: 'd:9:x', mode: '' }); assert.deepEqual((await r.json()).cfg, {});
  ok('nobody at home: per device message, switch off (on again when someone is back), always on; set in the device sheet');
}
app.server.close(); fs.rmSync(tmp, { recursive: true, force: true });
{ // house engine (CASA_URL + HEAT_VIA): its plan drives the rooms and is edited through Home; proposals keep the house rule
  const http = await import('node:http'); const { spawn } = await import('node:child_process'); const posted = [];
  let plan = { Wohnzimmer: { work: [['00:00', 22], ['07:30', 21], ['14:45', 22]], weekend: [['00:00', 22]], custom: false } }; let presence = { mode: 'home', since: Date.now() }; const limits = {}; let wants = null, engine = { source: 'casa', homeOk: false }, rwhy = 'program', rov = null;
  const eng = http.createServer((q, s) => { let b = ''; q.on('data', c => b += c); q.on('end', () => {
    s.writeHead(200, { 'Content-Type': 'application/json' });
    if (q.method === 'POST' && q.url === '/away') { posted.push({ url: q.url, body: JSON.parse(b) }); presence = { mode: JSON.parse(b).on ? 'away' : 'home', since: Date.now() }; return s.end('{"ok":true}'); }
    if (q.method === 'POST' && q.url === '/limits') { const x = JSON.parse(b); posted.push({ url: q.url, body: x }); if (x.min || x.max) limits[x.room] = { min: x.min, max: x.max }; else delete limits[x.room]; return s.end('{"ok":true}'); }
    if (q.method === 'GET' && q.url === '/house') return s.end(JSON.stringify({ presence, limits, plan, engine, local: true, night: { temp: 21, rest: 22, bedroom: 'Schlafzimmer' }, minTemp: 21, rooms: plan ? Object.fromEntries(Object.keys(plan).map(k => [k, { want: 22, why: rwhy, next: { at: Date.now() + 3600000, target: 21 }, override: rov }])) : {} }));
    if (q.method === 'POST' && q.url === '/wants') { wants = JSON.parse(b).rooms; return s.end('{"ok":true}'); }
    if (q.method === 'POST' && q.url === '/source') { const x = JSON.parse(b); if (!wants) { s.writeHead(409); return s.end('{"error":"nohome"}'); } engine = { source: x.source, homeOk: true, homeAt: Date.now() }; posted.push({ url: q.url, body: x }); return s.end('{"ok":true}'); }
    if (q.method === 'GET' && q.url === '/events') return s.end(JSON.stringify({ events: [{ at: Date.now(), kind: 'auto', text: 'Comanda din Heizlokal: purifier {"on":true}' }] }));
    if (q.url === '/things') return s.end('{"things":[]}');
    posted.push({ url: q.url, body: b ? JSON.parse(b) : {} }); s.end('{"ok":true}'); }); });
  await new Promise(r => eng.listen(0, '127.0.0.1', r));
  const d4 = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-house-'));
  const ch4 = kid(process.execPath, ['app/server.js'], { env: { ...process.env, DATA: d4, PORT: String(43100 + Math.floor(Math.random() * 1500)), HOST: '127.0.0.1', READONLY: '1', HEAT_VIA: 'http://127.0.0.1:' + eng.address().port + '/heat', CASA_URL: 'http://127.0.0.1:' + eng.address().port }, stdio: ['ignore', 'pipe', 'pipe'] });
  const port = await new Promise((ok2, bad) => { let o = ''; ch4.stdout.on('data', c => { o += c; const m = o.match(/on 127\.0\.0\.1:(\d+)/); if (m) ok2(m[1]); }); setTimeout(() => bad(new Error('no start ' + o)), 15000); });
  const b4 = 'http://127.0.0.1:' + port; const j = (u, b, c) => fetch(b4 + u, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(c ? { cookie: c } : {}) }, body: JSON.stringify(b) });
  const c4 = (await j('/api/register', { name: 'Ana', pass: 'parola1234' })).headers.get('set-cookie').split(';')[0];
  await new Promise(r => setTimeout(r, 1500));
  const g = async u => (await fetch(b4 + u, { headers: { cookie: c4 } })).json();
  const st4 = await g('/api/state'); const z0 = st4.zones.find(z => z.name === 'Wohnzimmer'), z1 = z0;
  const other = st4.zones.find(z => z.name !== 'Wohnzimmer'); assert.ok(!other.house); assert.equal((await j('/api/plan', { aid: other.aid, work: [], weekend: [] }, c4)).status, 404);   // a room the house plan does not know: nothing to edit
  assert.equal(z1.house, true); assert.equal(z1.sched, true); assert.equal(z1.plan.temp, 22); assert.equal(z1.plan.next.temp, 21);
  const p4 = await g('/api/plan?aid=' + encodeURIComponent(z0.aid)); assert.deepEqual(p4.work, [{ min: 0, temp: 22 }, { min: 450, temp: 21 }, { min: 885, temp: 22 }]); assert.equal(p4.house.night.rest, 22);
  assert.equal((await j('/api/plan', { aid: z0.aid, work: [{ time: '00:00', temp: 21.5 }, { time: '06:00', temp: 22 }], weekend: [{ time: '00:00', temp: 22 }] }, c4)).status, 200);
  const pp = posted.find(x => x.url === '/house/plan'); assert.equal(pp.body.room, z0.name); assert.deepEqual(pp.body.work, [['00:00', 21.5], ['06:00', 22]]); assert.equal(pp.body.who, 'Ana');
  assert.equal((await j('/api/plan/day', { aid: z0.aid, dow: 5, scope: 'day', rows: [{ time: '00:00', temp: 18 }, { time: '06:00', temp: 23 }] }, c4)).status, 200);
  { const q = posted.filter(x => x.url === '/house/plan').pop().body; assert.deepEqual(q.days.d5, [['00:00', 21], ['06:00', 23]], 'Friday own plan, nothing below the house minimum ' + JSON.stringify(q)); assert.ok(q.work && q.weekend); }
  ok('week editor in the house: a weekday plan goes to the engine, floored at the house minimum');
  assert.equal((await j('/api/house/night', { temp: 30, rest: 22 }, c4)).status, 400); assert.equal((await j('/api/house/night', { temp: 21, rest: 22 }, c4)).status, 200);
  assert.deepEqual(posted.filter(x => x.url === '/house/night').pop().body, { temp: 21, rest: 22 });
  const en = await g('/api/energy'); const er = en.rooms.find(r => r.aid === z0.aid); assert.equal(er.sched, true);
  assert.ok([...er.eco.work, ...er.eco.weekend].every(b => b.temp >= 21), 'proposal never below the away minimum ' + JSON.stringify(er.eco));
  assert.ok(er.eco.work.filter(b => b.min < 360).every(b => b.temp >= 22), 'night blocks keep the other-rooms night temperature ' + JSON.stringify(er.eco.work));
  assert.ok(!(er.tips || []).some(t => t.code === 'noSetback'));
  const lg = await g('/api/log?lang=de'); const lgr = await g('/api/log?lang=ro'); assert.ok(lgr.rows.some(r => r.msg === 'Din Home: purificator')); assert.ok(lg.rows.some(r => r.msg === 'Von Home: Luftreiniger'));
  // away = the engine's Plec / Am venit; limits are kept by the engine (it writes the temperatures), Home shows them
  assert.equal((await g('/api/state')).awayVia, true); assert.equal((await j('/api/away', { on: true, temp: 15 }, c4)).status, 200);
  assert.deepEqual(posted.filter(x => x.url === '/away').pop().body, { on: true, who: 'Ana' }); let sa = await g('/api/state'); assert.equal(sa.away.via, true); assert.equal(sa.away.temp, 21);
  assert.equal((await j('/api/away', { on: false }, c4)).status, 200); assert.equal((await g('/api/state')).away, null);
  assert.equal((await j('/api/care', { frost: 8 }, c4)).status, 409, 'care rules stay refused');
  const rid = z0.roomId || (await g('/api/state')).zones.find(z => z.aid === z0.aid).roomId;
  assert.ok(rid, 'room id');
  {
    assert.equal((await j('/api/limits', { room: rid, min: 18, max: 22 }, c4)).status, 200); const lp = posted.filter(x => x.url === '/limits').pop().body; assert.equal(lp.min, 18); assert.equal(lp.max, 22); assert.equal(lp.who, 'Ana');
    assert.equal((await j('/api/limits', { room: rid, min: 23, max: 20 }, c4)).status, 400);
  }
  // engine switch (plan B): Home sends its temperatures every minute; Program switches who leads; the engine's 'home:<why>' shows Home's reason
  assert.ok(wants && wants.Wohnzimmer && wants.Wohnzimmer.temp >= 21 && wants.Wohnzimmer.why, 'wants sent ' + JSON.stringify(wants));
  let ev = await g('/api/engine'); assert.equal(ev.source, 'casa'); assert.ok(ev.wantsAt > 0);
  assert.equal((await j('/api/engine', { source: 'x' }, c4)).status, 400);
  const ej = await j('/api/engine', { source: 'home' }, c4); assert.equal(ej.status, 200); assert.equal((await ej.json()).source, 'home'); assert.equal(posted.filter(x => x.url === '/source').pop().body.who, 'Ana');
  rwhy = 'home:early'; await j('/api/engine', { source: 'home' }, c4); assert.equal((await g('/api/state')).zones.find(z => z.aid === z0.aid).plan.why, 'early');
  ok('engine switch: Home sends its temperatures, Program switches who leads, Home\'s reason shown');
  // a change outside Home (tado app, thermostat): the room says what, before, when, until; journal line (owner 2026-12-18)
  rov = { until: Date.now() + 3600000, target: 23.5 }; await j('/api/engine', { source: 'home' }, c4);
  const zo = (await g('/api/state')).zones.find(z => z.aid === z0.aid).override;
  assert.ok(zo && zo.src === 'outside' && zo.prev === 22 && zo.temp === 23.5 && zo.at > Date.now() - 60000, 'outside override ' + JSON.stringify(zo));
  const lj = JSON.stringify(await g('/api/log')); assert.ok(/23[.,]5/.test(lj) && /tado/.test(lj), 'journal ' + lj.slice(0, 300));
  rov = null; await j('/api/engine', { source: 'home' }, c4); assert.equal((await g('/api/state')).zones.find(z => z.aid === z0.aid).override, null);
  ok('change outside Home: room shows it came from outside (before, new, when, until), journal line, cleared when it ends');
  ch4.kill(); eng.close(); fs.rmSync(d4, { recursive: true, force: true });
  ok('house engine: rooms follow its plan, Program edits it, night temperatures, proposals keep the house rule, its journal in Log');
}
{ // backup and restore: database without sessions + HomeKit pairing keys; restore swaps at the next start, old kept
  const { spawn } = await import('node:child_process'); const zl = await import('node:zlib'); const { DatabaseSync } = await import('node:sqlite');
  const d5 = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-bk-')); const hk5 = path.join(d5, 'homekit'); fs.mkdirSync(hk5); fs.writeFileSync(path.join(hk5, 'pairing.json'), '{"tado":{"k":"one"}}');
  const port = 44700 + Math.floor(Math.random() * 1000); const env = { ...process.env, DATA: d5, HK_DATA: hk5, PORT: String(port), HOST: '127.0.0.1', HK_URL: 'mock' }; delete env.LAN_LISTEN;
  const b5 = 'http://127.0.0.1:' + port; let ch5;
  const start = async () => { ch5 = kid(process.execPath, ['app/server.js'], { env, stdio: 'ignore' }); for (let i = 0; i < 80; i++) { try { await fetch(b5 + '/api/hello'); return; } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error('no start'); };
  await start();
  const rr = await fetch(b5 + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'bk', pass: 'longenough1' }) }); const c5 = rr.headers.get('set-cookie').split(';')[0];
  const post = (u, b) => fetch(b5 + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: c5 }, body: JSON.stringify(b) });
  await post('/api/settings', { holidays: ['2026-12-24'] });
  const gz = Buffer.from(await (await fetch(b5 + '/api/backup', { headers: { cookie: c5 } })).arrayBuffer());
  const bj = JSON.parse(zl.gunzipSync(gz).toString()); assert.equal(bj.app, 'home'); assert.ok(bj.files['homekit/pairing.json']);
  const tf = path.join(d5, 'check.db'); fs.writeFileSync(tf, Buffer.from(bj.db, 'base64')); const tdb = new DatabaseSync(tf); assert.equal(tdb.prepare('SELECT count(*) n FROM sessions').get().n, 0, 'no sessions in the backup'); tdb.close();
  await post('/api/settings', { holidays: ['2027-01-01'] }); fs.writeFileSync(path.join(hk5, 'pairing.json'), '{}');
  let r5 = await fetch(b5 + '/api/restore', { method: 'POST', headers: { cookie: c5, 'Content-Type': 'application/octet-stream' }, body: Buffer.from('not a backup') });
  assert.equal(r5.status, 400); assert.equal((await r5.json()).error, 'badfile');
  const exited = new Promise(r => ch5.on('exit', r));
  r5 = await fetch(b5 + '/api/restore', { method: 'POST', headers: { cookie: c5, 'Content-Type': 'application/octet-stream' }, body: gz }); assert.equal(r5.status, 200);
  await exited; await start();
  assert.equal((await fetch(b5 + '/api/state', { headers: { cookie: c5 } })).status, 401, 'old session gone after restore');
  const lr = await fetch(b5 + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'bk', pass: 'longenough1' }) }); const c6 = lr.headers.get('set-cookie').split(';')[0];
  const set5 = await (await fetch(b5 + '/api/settings', { headers: { cookie: c6 } })).json(); assert.deepEqual(set5.holidays, ['2026-12-24']);
  assert.equal(fs.readFileSync(path.join(hk5, 'pairing.json'), 'utf8'), '{"tado":{"k":"one"}}'); assert.ok(fs.readdirSync(d5).some(f => /^before-restore-.*\.db$/.test(f)));
  ch5.kill(); fs.rmSync(d5, { recursive: true, force: true }); ok('backup: download without sessions, restore brings back settings and HomeKit pairings, previous state kept');
}
{ // weekly automatic backup, newest 4 kept
  app.setS('backupLast', 0); app.autoBackup(); assert.equal(app.listBackups().length, 1);
  app.autoBackup(); assert.equal(app.listBackups().length, 1, 'not again within the week');
  app.setS('backupAuto', false); app.setS('backupLast', 0); app.autoBackup(); assert.equal(app.listBackups().length, 1, 'setting off'); app.setS('backupAuto', true);
  ok('automatic weekly backup in data/backups, can be switched off');
}
{ // damaged database: with the setting on, Home goes back to the newest good automatic backup by itself
  const d7 = fs.mkdtempSync(path.join(os.tmpdir(), 'heal-')); const port = 45800 + Math.floor(Math.random() * 1000); const b7 = 'http://127.0.0.1:' + port;
  const env = { ...process.env, DATA: d7, PORT: String(port), HOST: '127.0.0.1', HK_URL: 'mock' }; delete env.LAN_LISTEN; delete env.HK_DATA;
  let ch7; const start = async () => { ch7 = kid(process.execPath, ['app/server.js'], { env, stdio: 'ignore' }); for (let i = 0; i < 100; i++) { try { await fetch(b7 + '/api/hello'); return; } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error('no start'); };
  const stop = async () => { const ex = new Promise(r => ch7.once('exit', r)); ch7.kill(); await ex; };
  await start();
  const rr = await fetch(b7 + '/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'heal', pass: 'longenough1' }) }); const c7 = rr.headers.get('set-cookie').split(';')[0];
  const post = (u, b) => fetch(b7 + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: c7 }, body: JSON.stringify(b) });
  assert.equal((await post('/api/backup/auto', { daily: true, heal: true })).status, 200);
  const inf = await (await fetch(b7 + '/api/backup/info', { headers: { cookie: c7 } })).json(); assert.ok(inf.daily && inf.heal && inf.auto, JSON.stringify(inf));
  assert.ok(fs.existsSync(path.join(d7, 'auto-restore.on')));
  await post('/api/settings', { holidays: ['2026-12-31'] });
  // the newest automatic backup = the state with user and holiday (an older, emptier one stays behind it)
  fs.mkdirSync(path.join(d7, 'backups'), { recursive: true });
  fs.writeFileSync(path.join(d7, 'backups', 'home-backup-2099-01-01.gz'), Buffer.from(await (await fetch(b7 + '/api/backup', { headers: { cookie: c7 } })).arrayBuffer()));
  fs.writeFileSync(path.join(d7, 'backups', 'home-backup-2099-01-02.gz'), 'broken');   // newest file unusable: the next one is taken
  await stop();
  const dbf = fs.readdirSync(d7).find(f => /^(tado-local|home)\.db$/.test(f)); const fp = path.join(d7, dbf);
  for (const x of ['-wal', '-shm']) fs.rmSync(fp + x, { force: true });
  const buf = fs.readFileSync(fp); buf.fill(0x5a, 100, Math.min(buf.length, 8192)); fs.writeFileSync(fp, buf);   // schema pages overwritten
  await start();
  assert.ok(fs.readdirSync(d7).some(f => /^before-restore-.*\.db$/.test(f)), 'damaged copy kept');
  const lr = await fetch(b7 + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'heal', pass: 'longenough1' }) }); assert.equal(lr.status, 200, 'login after the repair');
  const c8 = lr.headers.get('set-cookie').split(';')[0];
  const st8 = await (await fetch(b7 + '/api/settings', { headers: { cookie: c8 } })).json(); assert.deepEqual(st8.holidays, ['2026-12-31']);
  assert.ok(!fs.existsSync(path.join(d7, 'healed.json')), 'the message was given');
  assert.equal((await post('/api/backup/auto', { heal: false })).status, 401);   // old session is gone with the restore
  const p8 = (u, b) => fetch(b7 + u, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie: c8 }, body: JSON.stringify(b) });
  await p8('/api/backup/auto', { heal: false }); assert.ok(!fs.existsSync(path.join(d7, 'auto-restore.on')), 'switched off');
  await stop(); fs.rmSync(d7, { recursive: true, force: true });
  ok('damaged database: newest good automatic backup restored by itself (setting), damaged copy kept, daily backups');
}
{ // DNS filter: block lists (adblock, hosts, plain), NXDOMAIN for blocked names and their subdomains, allow/own lists, pause, cache with TTLs counting down
  const require2 = (await import('node:module')).createRequire(import.meta.url); const D = require2('../app/dns.js');
  const d8 = fs.mkdtempSync(path.join(os.tmpdir(), 'dns-')); fs.mkdirSync(path.join(d8, 'dns'));
  fs.writeFileSync(path.join(d8, 'dns', 'pro.txt'), '[Adblock Plus]\n! c\n||ads.example.net^\n' + Array.from({ length: 1200 }, (_, i) => `||t${i}.track.example^`).join('\n'));
  fs.writeFileSync(path.join(d8, 'dns', 'tif.txt'), '# hosts\n0.0.0.0 evil.example.org\nplain.example.com\n');
  const S8 = { dns: { on: false } }; let asked = 0;
  const ask = async b => { asked++; const q = D._wire.question(b); const r = Buffer.alloc(q.qend + 16); b.copy(r, 0, 0, q.qend); r[2] = 0x81; r[3] = 0x80; r.writeUInt16BE(1, 6);
    r.writeUInt16BE(0xc00c, q.qend); r.writeUInt16BE(1, q.qend + 2); r.writeUInt16BE(1, q.qend + 4); r.writeUInt32BE(300, q.qend + 6); r.writeUInt16BE(4, q.qend + 10); r.set([1, 2, 3, 4], q.qend + 12); return r; };
  const f = D.create({ dataDir: d8, getS: (k, def) => S8[k] ?? def, setS: (k, v) => { S8[k] = v; }, ask });
  await f.start(); assert.equal(f.view().total, 1203, 'names from both lists');
  const mk = (name, type = 1) => { const parts = name.split('.'); const b = Buffer.alloc(12 + parts.reduce((a, p) => a + p.length + 1, 1) + 4); b.writeUInt16BE(0x1234, 0); b[2] = 1; b.writeUInt16BE(1, 4); let o = 12; for (const p of parts) { b[o++] = p.length; b.write(p, o, 'latin1'); o += p.length; } b[o++] = 0; b.writeUInt16BE(type, o); b.writeUInt16BE(1, o + 2); return b; };
  const rc = async name => { const r = await f._t.answer(mk(name)); assert.equal(r.readUInt16BE(0), 0x1234, 'same id'); return r[3] & 15; };
  assert.equal(await rc('ads.example.net'), 3); assert.equal(await rc('x.ads.example.net'), 3, 'subdomain blocked');
  assert.equal(await rc('evil.example.org'), 3); assert.equal(await rc('plain.example.com'), 3); assert.equal(await rc('t77.track.example'), 3);
  assert.equal(await rc('example.net'), 0, 'parent of a blocked name is not blocked'); assert.equal(await rc('mask.icloud.com'), 3, 'Private Relay canary');
  await f.set({ allowAdd: 'ads.example.net' }); assert.equal(await rc('x.ads.example.net'), 0, 'allowed');
  await f.set({ blockAdd: 'https://Mine.Example.com/' }); assert.equal(await rc('a.mine.example.com'), 3, 'own block list');
  await assert.rejects(f.set({ allowAdd: 'not a name' }));
  await f.set({ pause: 5 }); assert.equal(await rc('evil.example.org'), 0, 'paused'); assert.ok(f.view().pauseUntil > Date.now()); await f.set({ pause: 0 }); assert.equal(await rc('evil.example.org'), 3);
  asked = 0; const r1 = await f._t.answer(mk('cache.example.com')); const r2 = await f._t.answer(mk('cache.example.com')); assert.equal(asked, 1, 'second answer from the cache');
  assert.deepEqual([...r2.subarray(r2.length - 4)], [1, 2, 3, 4]);
  const ent = f._t.cache.get('cache.example.com|1|1'); ent.t0 -= 100000; const r3 = await f._t.answer(mk('cache.example.com')); assert.ok(D._wire.ttls(r3).min <= 200 && D._wire.ttls(r3).min >= 199, 'TTL counts down ' + D._wire.ttls(r3).min);
  const v = f.view(); assert.ok(v.today.q >= 10 && v.today.blocked >= 6 && v.today.cached >= 2 && v.top.length);
  // listening on a port when switched on, a real UDP question
  const port = 46900 + Math.floor(Math.random() * 500); await f.set({ on: true, }); S8.dns.port = port; await f.set({ on: false }); await f.set({ on: true });
  for (let i = 0; i < 30 && !f.view().listening; i++) await new Promise(r => setTimeout(r, 50));
  const dg = await import('node:dgram'); const sock = dg.createSocket('udp4');
  const got = await new Promise((ok, bad) => { sock.on('message', m => ok(m)); sock.send(mk('ads.example.net.x.evil.example.org'), port, '127.0.0.1'); setTimeout(() => bad(new Error('no udp answer')), 3000); }); sock.close();
  assert.equal(got[3] & 15, 3, 'blocked over UDP');
  f.stop(); fs.rmSync(d8, { recursive: true, force: true });
  ok('DNS filter: lists in 3 formats, subdomains, allow/own lists, pause, Private Relay canary, cache with TTL countdown, UDP');
}
console.log('ALL OK', n); process.exit(0);
