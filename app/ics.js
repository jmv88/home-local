// Holidays from a calendar (ICS link from Google/Apple/Outlook calendar): events whose title matches the keywords
// become vacation days -> vacation temperature. Only start/end/title are read.
'use strict';
function unfold(txt) { return String(txt).replace(/\r?\n[ \t]/g, ''); }
function parseDate(v) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/.exec(v || ''); if (!m) return null;
  if (!m[4]) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();                     // all-day: local midnight
  return m[7] ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
}
// kinds of events (owner 2026-12-11: the calendar becomes the heating plan): vac = holiday (vacation temperature),
// away = out for the day or a few hours (away temperature while it lasts), home = at home on a workday (the day is
// heated like a weekend day). First matching kind wins: away, vac, home (a 'Dienstreise' is not a holiday).
const KINDS = { vac: 'urlaub|ferien|vacation|holiday|concediu|vacanta|reise|trip', away: 'dienstreise|geschäftsreise|business trip|unterwegs|auswärts|delegatie|deplasare|plecat', home: 'home ?office|homeoffice|zu hause|daheim|krank|freier tag|work from home|wfh|sick|day off|acasa|liber|bolnav' };
// -> [{from, to, title, kind}]; match: string (holidays only, as before) or { vac, away, home }
function parse(txt, match = KINDS.vac) {
  const m0 = typeof match === 'string' ? { vac: match } : match;
  const res = Object.entries(m0).filter(([, v]) => v).map(([k, v]) => [k, new RegExp(v, 'i')]); const out = [];
  for (const ev of unfold(txt).split('BEGIN:VEVENT').slice(1)) {
    const body = ev.split('END:VEVENT')[0];
    const get = k => { const m = new RegExp('^' + k + '(?:;[^:\\r\\n]*)?:(.*)$', 'mi').exec(body); return m ? m[1].trim() : ''; };
    const title = get('SUMMARY').replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ');
    const hit = ['away', 'vac', 'home'].map(k => res.find(r => r[0] === k)).filter(Boolean).find(r => r[1].test(title)); if (!hit) continue;
    const from = parseDate(get('DTSTART')); let to = parseDate(get('DTEND'));
    if (from == null) continue; if (to == null) to = from + 86400000;
    out.push({ from, to, title: title.slice(0, 80), kind: hit[0] });
  }
  return out.sort((a, b) => a.from - b.from);
}
async function load(url, match) {
  const u = new URL(String(url).replace(/^webcal:/i, 'https:'));
  if (!/^https?:$/.test(u.protocol)) throw new Error('url');
  await require('./netguard').assertPublic(String(u));
  const r = await fetch(u, { signal: AbortSignal.timeout(20000), redirect: require('./netguard').HOSTED() ? 'error' : 'follow' }); if (!r.ok) throw new Error('HTTP ' + r.status);
  const txt = await r.text(); if (txt.length > 5e6 || !/BEGIN:VCALENDAR/.test(txt)) throw new Error('no calendar');
  return parse(txt, match);
}
module.exports = { parse, load, parseDate, KINDS };
