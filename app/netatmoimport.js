'use strict';
// One-time import of the heating schedule from the Netatmo Energy app (0.103.0), like tadoimport.js.
// Netatmo has no device login for outside apps: the user makes a free app at dev.netatmo.com, uses its token
// generator (scope read_thermostat) and pastes the access token here. Home reads the active schedule once and
// forgets the token right away (nothing is kept).
// Netatmo week schedule: timetable [{zone_id, m_offset}] with m_offset = minutes since Monday 00:00, and zones
// [{id, name, rooms: [{id, therm_setpoint_temperature}]}] (older answers: rooms_temp [{room_id, temp}]).
const API = process.env.NETATMO_API || 'https://api.netatmo.com/api';   // overridable for tests
const WEEK = 7 * 1440;
const clamp = t => Math.max(5, Math.min(25, Math.round(Number(t) * 2) / 2));
// the temperature a zone gives a room, or null when the zone does not name the room
function zoneTemp(z, roomId) {
  const a = (z.rooms || []).find(r => String(r.id) === String(roomId)); if (a && a.therm_setpoint_temperature != null) return clamp(a.therm_setpoint_temperature);
  const b = (z.rooms_temp || []).find(r => String(r.room_id) === String(roomId)); if (b && b.temp != null) return clamp(b.temp);
  return null;
}
// one room's rows [{min, temp}] for day d (0 = Monday) from a Netatmo schedule
function dayRows(sch, roomId, d) {
  const tt = (sch.timetable || []).map(x => ({ m: Number(x.m_offset) % WEEK, z: (sch.zones || []).find(z => String(z.id) === String(x.zone_id ?? x.id)) })).filter(x => x.z && Number.isFinite(x.m)).sort((a, b) => a.m - b.m);
  if (!tt.length) return [];
  const d0 = d * 1440, d1 = d0 + 1440;
  let cur = null; for (const x of tt) if (x.m <= d0) cur = x; if (!cur) cur = tt[tt.length - 1];   // before the first change of the week: the last one of the week before
  const out = []; let last = zoneTemp(cur.z, roomId) ?? 5;
  out.push({ min: 0, temp: last });
  for (const x of tt) if (x.m > d0 && x.m < d1) { const t = zoneTemp(x.z, roomId); if (t == null || t === last) continue; last = t; out.push({ min: x.m - d0, temp: t }); }
  return out;
}
// all rooms of the active schedule -> [{name, work, weekend, sundayDiffers, weekDiffers, tooMany}] (same shape as tado)
function plans(home) {
  const sch = (home.schedules || []).filter(s => !s.type || s.type === 'therm'); const s = sch.find(x => x.selected) || sch[0];
  if (!s) return [];
  return (home.rooms || []).filter(r => (s.zones || []).some(z => zoneTemp(z, r.id) != null)).map(r => {
    const days = [0, 1, 2, 3, 4, 5, 6].map(d => dayRows(s, r.id, d)), J = JSON.stringify;
    return { name: r.name || 'Room', work: days[0], weekend: days[5], sundayDiffers: J(days[5]) !== J(days[6]), weekDiffers: [1, 2, 3, 4].some(d => J(days[d]) !== J(days[0])), tooMany: days.some(x => x.length > 12) };
  });
}
async function read(tok, f = fetch) {
  const r = await f(API + '/homesdata', { headers: { authorization: 'Bearer ' + String(tok).trim() }, signal: AbortSignal.timeout(15000) });
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error('token'), { code: 'token' });
  if (!r.ok) throw new Error('netatmo ' + r.status);
  const j = await r.json(); const homes = ((j.body || {}).homes || []).filter(h => (h.schedules || []).length);
  if (!homes.length) throw Object.assign(new Error('no schedule'), { code: 'empty' });
  return homes.flatMap(h => plans(h).map(p => homes.length > 1 ? { ...p, name: (h.name ? h.name + ' · ' : '') + p.name } : p));
}
module.exports = { read, plans, dayRows };
