'use strict';
// Carries out what app/voice.js understood, through Home's own API (the same calls the buttons make, as the person who
// spoke), and words the answer. Owner 2026-12-21: voice commands in German and Romanian, from the app, Telegram and
// later Alexa; airing switches the heating off until the room warms again (window shut), at most `airMax` minutes.
const voice = require('./voice.js');

// the rules' room names -> the words a room of this house may be called by
const ALIAS = {
  Wohnzimmer: ['wohnzimmer', 'sufragerie', 'living', 'stube', 'wohnraum'],
  Schlafzimmer: ['schlafzimmer', 'dormitor', 'schlafraum'],
  Arbeitszimmer: ['arbeitszimmer', 'buro', 'birou', 'office'],
  Badezimmer: ['badezimmer', 'bad', 'baie', 'baia'],
};
function roomsOf(state, name) {
  const zones = (state && state.zones) || [];
  if (name === 'all') return zones;
  const words = ALIAS[name] || [voice.norm(name)];
  const hit = zones.filter(z => { const n = voice.norm(z.name); return words.some(w => n === w || n.split(' ').includes(w)); });
  return hit;
}
// a room's name in the speaker's language ('Badezimmer' -> 'baie'), as the app shows it; other rooms keep their own name
function nameOf(z, L) {
  const n = voice.norm(z.name), k = Object.keys(ALIAS).find(k => ALIAS[k].some(w => n === w || n.split(' ')[0] === w));
  if (!k) return z.name;
  const own = voice.NAMES[L === 'ro' ? 'ro' : 'de'][k];
  return n.split(' ').length > 1 ? z.name : own[0].toUpperCase() + own.slice(1);
}
const minRo = m => m + (m >= 20 ? ' de' : '');
const f1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
const T = {
  de: { noRoom: 'Diesen Raum gibt es hier nicht.', fail: 'Das hat nicht geklappt: {e}', until: ' Um {t} geht es zurück zum Zeitplan.', airMax: ' Sobald es wieder wärmer wird (Fenster zu), spätestens nach {m} Minuten, heizt es wieder.',
    pause: ' Für {h} Stunden, dann wieder nach Zeitplan.', comeAt: 'Um {t} schalte ich auf zu Hause, damit es um {a} warm ist.', home: 'Willkommen: wieder nach Zeitplan.',
    status: '{r}: {t} Grad{s}{h}{w}.', set: ', eingestellt {v}', off: ', Heizung aus', hum: ', Luftfeuchte {v} %', win: ', Fenster offen', maybe: ', Fenster oder Tür offen?',
    week: 'Diese Woche {h} Heizstunden{p}. Am meisten: {n}.', pct: ' ({v} gegenüber der Vorwoche)', notYet: 'Das kann ich nur für die Woche sagen. ', off2: 'Die Sprachbefehle sind in den Einstellungen ausgeschaltet.' },
  ro: { noRoom: 'Camera asta nu exista aici.', fail: 'Nu a mers: {e}', until: ' La {t} revine la program.', airMax: ' Cand se incalzeste din nou (geamuri inchise), cel tarziu dupa {m} minute, porneste la loc.',
    pause: ' Pentru {h} ore, apoi dupa program.', comeAt: 'La {t} trec pe acasa, ca sa fie cald la {a}.', home: 'Bine ati venit: din nou dupa program.',
    status: '{r}: {t} grade{s}{h}{w}.', set: ', setat {v}', off: ', caldura oprita', hum: ', umiditate {v} %', win: ', geam deschis', maybe: ', geam sau usa deschisa?',
    week: 'Saptamana asta {h} ore de incalzire{p}. Cel mai mult: {n}.', pct: ' ({v} fata de saptamana trecuta)', notYet: 'Pot spune doar pentru saptamana. ', off2: 'Comenzile vocale sunt oprite in setari.' },
};
const tr = (L, k, v = {}) => T[L === 'ro' ? 'ro' : 'de'][k].replace(/\{(\w+)\}/g, (m, x) => v[x] ?? '');
const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
// "HH:MM" -> the next time it comes, as ms
function atMs(s, now) { const [h, m] = s.split(':').map(Number); const d = new Date(now); d.setHours(h, m, 0, 0); if (d.getTime() <= now) d.setDate(d.getDate() + 1); return d.getTime(); }

// ctx: { call(path, body) -> json (throws {message}), state() -> the app state, weekly(), later(kind, at, data), cfg: { airMax, pauseHours } }
async function run(a, ctx, now = Date.now()) {
  const L = a.lang, st = await ctx.state();
  const rooms = a.room ? roomsOf(st, a.room) : [];
  if (a.room && !rooms.length) return { reply: tr(L, 'noRoom'), done: false };
  let reply = voice.say({ ...a }) || '';
  try {
    switch (a.action) {
      case 'set_temperature':
      case 'change_temperature':
        for (const z of rooms) {
          const base = z.target != null && !z.off ? z.target : z.temp != null ? Math.round(z.temp * 2) / 2 : 20;
          const v = a.action === 'set_temperature' ? a.temp : base + a.delta;
          await ctx.call('/api/set', { aid: z.aid, target: Math.max(5, Math.min(25, v)) });
        }
        if (a.action === 'change_temperature' && rooms.length === 1) { const z = rooms[0]; const base = z.target != null && !z.off ? z.target : Math.round((z.temp ?? 20) * 2) / 2; reply = reply.replace(/\.$/, '') + ` (${f1(Math.max(5, Math.min(25, base + a.delta)))}°).`; }
        if (a.until) { const at = atMs(a.until, now); for (const z of rooms) ctx.later('resume', at, { aid: z.aid }); reply += tr(L, 'until', { t: a.until }); }
        return { reply, done: true };
      case 'heating_off':
        if (a.air || a.minutes) {
          const minutes = a.minutes || ctx.cfg.airMax;
          for (const z of rooms) await ctx.call('/api/vent', { aid: z.aid, minutes, air: !a.minutes });
          if (!a.minutes) reply += tr(L, 'airMax', { m: L === 'ro' ? minRo(minutes) : minutes });
          return { reply, done: true };
        }
        await ctx.call('/api/pause', a.room === 'all' ? { all: true, hours: ctx.cfg.pauseHours } : { aid: rooms[0].aid, hours: ctx.cfg.pauseHours });
        return { reply: reply + tr(L, 'pause', { h: ctx.cfg.pauseHours }), done: true };
      case 'resume_schedule':
        if (a.room === 'all') await ctx.call('/api/pause', { all: true, stop: true }).catch(() => {});
        for (const z of rooms) {
          if (z.vent) await ctx.call('/api/vent', { aid: z.aid, stop: true }).catch(() => {});
          if (a.room !== 'all' && st.pause) await ctx.call('/api/pause', { aid: z.aid, stop: true }).catch(() => {});
          await ctx.call('/api/resume', { aid: z.aid });
        }
        ctx.later('drop', 0, { aids: rooms.map(z => z.aid) });
        return { reply, done: true };
      case 'set_presence':
        if (a.mode === 'away') { await ctx.call('/api/away', { on: true }); return { reply, done: true }; }
        if (a.at) {   // switch back to 'home' an hour early, so the rooms are warm when they arrive
          const arrive = atMs(a.at, now), back = Math.max(now, arrive - 60 * 60000);
          if (back <= now + 60000) { await ctx.call('/api/away', { on: false }); return { reply, done: true }; }
          ctx.later('home', back, {}); return { reply: tr(L, 'comeAt', { t: hm(back), a: a.at }), done: true };
        }
        await ctx.call('/api/away', { on: false }); return { reply: tr(L, 'home'), done: true };
      case 'room_status':
        return { reply: rooms.map(z => tr(L, 'status', { r: nameOf(z, L), t: z.temp != null ? f1(z.temp) : '?',
          s: z.off ? tr(L, 'off') : z.target != null ? tr(L, 'set', { v: f1(z.target) }) : '',
          h: z.humidity != null ? tr(L, 'hum', { v: Math.round(z.humidity) }) : '',
          w: z.open && z.open.state === 'open' || z.window ? tr(L, 'win') : z.open && z.open.state === 'maybe' ? tr(L, 'maybe') : '' })).join(' '), done: true };
      case 'energy_report': {
        const w = await ctx.weekly();
        const top = (w.rooms || [])[0];
        return { reply: (a.period !== 'week' ? tr(L, 'notYet') : '') + tr(L, 'week', { h: f1(w.hours || 0), p: w.pct != null ? tr(L, 'pct', { v: (w.pct > 0 ? '+' : '') + w.pct + ' %' }) : '', n: top ? top.name : '-' }), done: true };
      }
    }
  } catch (e) { return { reply: tr(L, 'fail', { e: e.message || String(e) }), done: false }; }
  return { reply, done: false };
}
module.exports = { run, roomsOf, tr, ALIAS };
