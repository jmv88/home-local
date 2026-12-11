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
