// Holidays from a calendar (ICS link from Google/Apple/Outlook calendar): events whose title matches the keywords
// become vacation days -> vacation temperature. Only start/end/title are read.
'use strict';
function unfold(txt) { return String(txt).replace(/\r?\n[ \t]/g, ''); }
function parseDate(v) {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/.exec(v || ''); if (!m) return null;
  if (!m[4]) return new Date(+m[1], +m[2] - 1, +m[3]).getTime();                     // all-day: local midnight
  return m[7] ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
}
// -> [{from, to, title}]
function parse(txt, match = 'urlaub|ferien|vacation|holiday|concediu|vacanta|reise|trip') {
  const re = new RegExp(match, 'i'); const out = [];
  for (const ev of unfold(txt).split('BEGIN:VEVENT').slice(1)) {
    const body = ev.split('END:VEVENT')[0];
    const get = k => { const m = new RegExp('^' + k + '(?:;[^:\\r\\n]*)?:(.*)$', 'mi').exec(body); return m ? m[1].trim() : ''; };
    const title = get('SUMMARY').replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ');
    if (!re.test(title)) continue;
    const from = parseDate(get('DTSTART')); let to = parseDate(get('DTEND'));
    if (from == null) continue; if (to == null) to = from + 86400000;
    out.push({ from, to, title: title.slice(0, 80) });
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
module.exports = { parse, load, parseDate };
