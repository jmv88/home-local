'use strict';
// Public holidays in Germany (nationwide + per state), computed, no internet. A holiday is heated like a weekend day.
// state: '' (off), 'DE' (nationwide only) or 'DE-BW', 'DE-BY', ... (nationwide + that state).
const STATES = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'];
function easter(y) {   // Gauss / Meeus (Gregorian)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, month - 1, day);
}
const fmt = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
// Buß- und Bettag: the Wednesday before 23 November
const bussBettag = y => { const d = new Date(y, 10, 22); while (d.getDay() !== 3) d.setDate(d.getDate() - 1); return d; };
function holidays(y, state) {
  if (!state) return {};
  const st = String(state).replace(/^DE-?/, ''); const e = easter(y); const o = {};
  const put = (d, n) => { o[fmt(d)] = n; };
  put(new Date(y, 0, 1), 'Neujahr'); put(add(e, -2), 'Karfreitag'); put(add(e, 1), 'Ostermontag'); put(new Date(y, 4, 1), 'Tag der Arbeit');
  put(add(e, 39), 'Christi Himmelfahrt'); put(add(e, 50), 'Pfingstmontag'); put(new Date(y, 9, 3), 'Tag der Deutschen Einheit');
  put(new Date(y, 11, 25), '1. Weihnachtstag'); put(new Date(y, 11, 26), '2. Weihnachtstag');
  const has = l => l.includes(st);
  if (has(['BW', 'BY', 'ST'])) put(new Date(y, 0, 6), 'Heilige Drei Könige');
  if (has(['BE', 'MV'])) put(new Date(y, 2, 8), 'Frauentag');
  if (has(['BB'])) { put(e, 'Ostersonntag'); put(add(e, 49), 'Pfingstsonntag'); }
  if (has(['BW', 'BY', 'HE', 'NW', 'RP', 'SL'])) put(add(e, 60), 'Fronleichnam');
  if (has(['SL'])) put(new Date(y, 7, 15), 'Mariä Himmelfahrt');
  if (has(['TH'])) put(new Date(y, 8, 20), 'Weltkindertag');
  if (has(['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH'])) put(new Date(y, 9, 31), 'Reformationstag');
  if (has(['BW', 'BY', 'NW', 'RP', 'SL'])) put(new Date(y, 10, 1), 'Allerheiligen');
  if (has(['SN'])) put(bussBettag(y), 'Buß- und Bettag');
  return o;
}
const cache = {};
function isHoliday(d, state) { if (!state) return null; const y = d.getFullYear(), k = y + state; if (!cache[k]) cache[k] = holidays(y, state); return cache[k][fmt(d)] || null; }
module.exports = { holidays, isHoliday, easter, STATES };
