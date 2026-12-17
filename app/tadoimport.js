'use strict';
// One-time import of the heating schedule from the tado app (owner 2026-12-11), so a new house does not type it again.
// tado's own device-code login (the same public app id the tado apps and PyTado use): the user opens a tado link and
// approves; Home reads each heating zone's active timetable and forgets the token right away (nothing is kept).
// About 2 + 2 per zone calls, well inside tado's daily limit.
const CLIENT = '1bb50063-6b0c-4d11-bd99-387f4a91cc46';
const LOGIN = process.env.TADO_LOGIN || 'https://login.tado.com/oauth2', API = process.env.TADO_API || 'https://my.tado.com/api/v2';   // overridable for tests

async function start(f = fetch) {
  const r = await f(`${LOGIN}/device_authorize`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: CLIENT, scope: 'offline_access' }), signal: AbortSignal.timeout(15000) });
  const j = await r.json(); if (!r.ok || !j.device_code) throw new Error('tado login ' + r.status);
  return { device: j.device_code, code: j.user_code, uri: j.verification_uri_complete || j.verification_uri, interval: Math.max(5, j.interval || 5), until: Date.now() + (j.expires_in || 300) * 1000 };
}
// null while the user has not approved yet; the access token once approved
async function token(device, f = fetch) {
  const r = await f(`${LOGIN}/token`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: CLIENT, device_code: device, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }), signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({}));
  if (j.access_token) return j.access_token;
  if (j.error === 'authorization_pending' || j.error === 'slow_down') return null;
  throw new Error(j.error || 'tado token ' + r.status);
}
const hm = s => { const m = /^(\d{2}):(\d{2})$/.exec(s || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
// tado blocks of one day type -> Home rows [{min, temp}]; heating off -> 5 (frost protection), equal neighbours merged
function rows(blocks) {
  const out = [];
  for (const b of blocks.slice().sort((x, y) => hm(x.start) - hm(y.start))) {
    const min = hm(b.start); if (min == null) continue;
    const s = b.setting || {}; let t = s.power === 'ON' && s.temperature ? Number(s.temperature.celsius) : 5;
    t = Math.max(5, Math.min(25, Math.round(t * 2) / 2));
    if (out.length && out[out.length - 1].temp === t) continue;
    out.push({ min, temp: t });
  }
  return out;
}
// all blocks of a timetable -> { work, weekend, sundayDiffers } (Home knows work days and weekend days)
function plans(blocks) {
  const of = (...types) => { for (const t of types) { const l = blocks.filter(b => b.dayType === t); if (l.length) return l; } return []; };
  const work = rows(of('MONDAY_TO_FRIDAY', 'MONDAY_TO_SUNDAY', 'MONDAY'));
  const sat = rows(of('SATURDAY', 'MONDAY_TO_SUNDAY')), sun = rows(of('SUNDAY', 'MONDAY_TO_SUNDAY'));
  const weekdays = ['TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'].map(d => JSON.stringify(rows(of(d))));
  const weekDiffers = blocks.some(b => b.dayType === 'TUESDAY') && weekdays.some(x => x !== JSON.stringify(work));
  return { work, weekend: sat, sundayDiffers: JSON.stringify(sat) !== JSON.stringify(sun), weekDiffers, tooMany: work.length > 12 || sat.length > 12 };
}
async function read(tok, f = fetch) {
  const get = async p => { const r = await f(API + p, { headers: { authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('tado ' + r.status); return r.json(); };
  const me = await get('/me'); const home = (me.homes || [])[0]; if (!home) throw new Error('no home');
  const zones = (await get(`/homes/${home.id}/zones`)).filter(z => z.type === 'HEATING');
  const out = [];
  for (const z of zones) {
    try {
      const tt = await get(`/homes/${home.id}/zones/${z.id}/schedule/activeTimetable`);
      out.push({ name: z.name, ...plans(await get(`/homes/${home.id}/zones/${z.id}/schedule/timetables/${tt.id}/blocks`)) });
    } catch (e) { out.push({ name: z.name, error: e.message }); }
  }
  return out;
}
module.exports = { start, token, read, plans, rows, CLIENT };

// ── the other way (0.98.0, owner 2026-12-17): Home's week plan copied into the tado app, so tado heats by the same plan
// when Home is off (tado goes back to its own plan at the next time block, if the tado app is set that way).
// Same one-time login; the token is forgotten after the copy. About 2 + 2..8 calls per room.
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
// one day of Home rows [{min, temp}] -> tado blocks covering 00:00-24:00; 5 degrees and below = heating off
function toBlocks(rowsIn, dayType) {
  const r = (rowsIn || []).filter(x => Number.isFinite(Number(x.min)) && Number.isFinite(Number(x.temp))).map(x => ({ min: Math.max(0, Math.min(1439, Math.round(Number(x.min)))), temp: Math.max(5, Math.min(25, Math.round(Number(x.temp) * 10) / 10)) })).sort((a, b) => a.min - b.min);
  if (!r.length) return null;
  if (r[0].min > 0) r.unshift({ min: 0, temp: r[r.length - 1].temp });   // before the first change: the evening value carries over
  const m = []; for (const x of r) { if (m.length && m[m.length - 1].min === x.min) m[m.length - 1] = x; else if (!m.length || m[m.length - 1].temp !== x.temp) m.push(x); }
  return m.map((x, i) => ({ dayType, start: hhmm(x.min), end: i + 1 < m.length ? hhmm(m[i + 1].min) : '00:00', geolocationOverride: false,
    setting: x.temp <= 5 ? { type: 'HEATING', power: 'OFF', temperature: null } : { type: 'HEATING', power: 'ON', temperature: { celsius: x.temp } } }));
}
// week = rows per weekday, index 0 = Sunday. The smallest tado timetable that holds it: 0 one day, 1 Mon-Fri/Sat/Sun, 2 seven days
function timetable(week) {
  const k = i => JSON.stringify(toBlocks(week[i], 'X')); const mf = [1, 2, 3, 4, 5].map(k);
  if (week.every(d => !d || !d.length)) return null;
  if ([0, 6].every(i => k(i) === mf[0]) && mf.every(x => x === mf[0])) return { id: 0, days: { MONDAY_TO_SUNDAY: toBlocks(week[1], 'MONDAY_TO_SUNDAY') } };
  if (mf.every(x => x === mf[0])) return { id: 1, days: { MONDAY_TO_FRIDAY: toBlocks(week[1], 'MONDAY_TO_FRIDAY'), SATURDAY: toBlocks(week[6], 'SATURDAY'), SUNDAY: toBlocks(week[0], 'SUNDAY') } };
  const N = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
  return { id: 2, days: Object.fromEntries([1, 2, 3, 4, 5, 6, 0].map(i => [N[i], toBlocks(week[i], N[i])])) };
}
async function zones(tok, f = fetch) {
  const get = async p => { const r = await f(API + p, { headers: { authorization: 'Bearer ' + tok }, signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('tado ' + r.status); return r.json(); };
  const me = await get('/me'); const home = (me.homes || [])[0]; if (!home) throw new Error('no home');
  return { home: home.id, zones: (await get(`/homes/${home.id}/zones`)).filter(z => z.type === 'HEATING').map(z => ({ id: z.id, name: z.name })) };
}
async function write(tok, home, zone, tt, f = fetch) {
  const put = async (p, body) => { const r = await f(API + p, { method: 'PUT', headers: { authorization: 'Bearer ' + tok, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error('tado ' + r.status); };
  const base = `/homes/${home}/zones/${zone}/schedule`;
  await put(base + '/activeTimetable', { id: tt.id });
  for (const [day, blocks] of Object.entries(tt.days)) if (blocks) await put(`${base}/timetables/${tt.id}/blocks/${day}`, blocks);
}
Object.assign(module.exports, { toBlocks, timetable, zones, write });
