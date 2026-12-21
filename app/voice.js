'use strict';
// Home voice/text commands without an LLM: German and Romanian sentences -> one Home action, or null ("not understood").
// Never guesses: a sentence with nothing clear in it is not understood rather than half-understood.
const ROOMS = [
  ['Wohnzimmer', /\b(wohnzimmer|wohnzimmers|stube|sufrageri[ae]|sufrageria|living)\b/],
  ['Schlafzimmer', /\b(schlafzimmer|schlafzimmers|dormitor|dormitorul|dormitorului)\b/],
  ['Arbeitszimmer', /\b(arbeitszimmer|arbeitszimmers|buro|bueros?|buros|birou|biroul|biroului|office)\b/],
  ['Badezimmer', /\b(bad|badezimmer|bades|baie|baia|baii)\b/],
];
const ALL = /\b(uberall|ueberall|alle raume|allen raumen|alle zimmer|ganze[nm]? haus|ganze wohnung|im haus|peste tot|toate camerele|in toate|tot|toata casa|in casa|casa)\b/;
const NUM = { ein: 1, eins: 1, eine: 1, einen: 1, einem: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwolf: 12,
  un: 1, unu: 1, o: 1, una: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6, sapte: 7, opt: 8, noua: 9, zece: 10, unsprezece: 11, doisprezece: 12, douasprezece: 12,
  zwanzig: 20, douazeci: 20, dreissig: 30, treizeci: 30, achtzehn: 18, neunzehn: 19, optsprezece: 18, nouasprezece: 19, sechzehn: 16, siebzehn: 17, saisprezece: 16, saptesprezece: 17, funfzehn: 15, cincisprezece: 15 };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9.:?+\- ]/g, ' ').replace(/\s+/g, ' ').trim();
// "zweiundzwanzig" / "douazeci si doi" -> 22; other number words -> digits
function words(t) {
  t = t.replace(/\b(ein|zwei|drei|vier|funf|sechs|sieben|acht|neun)und(zwanzig|dreissig)\b/g, (m, a, b) => String(NUM[b] + NUM[a === 'ein' ? 'eins' : a]));
  t = t.replace(/\b(douazeci|treizeci) si (unu|un|doi|doua|trei|patru|cinci|sase|sapte|opt|noua)\b/g, (m, b, a) => String(NUM[b] + NUM[a]));
  return t.replace(/\b[a-z]+\b/g, w => NUM[w] != null && !['o', 'un', 'ein', 'eine', 'einen', 'einem', 'una'].includes(w) ? String(NUM[w]) : w);
}
const RO = /\b(in|pe|pana|grade|grad|mai|opreste|porneste|cat|ce|de|la|si|acasa|plecam|venim|camera|baie|dormitor|birou|sufragerie|e|este|ora|ore|minute|azi|saptamana|luna|cald|rece|tot|toate|toata|casa|acum|aici)\b/g;
// words only Romanian has count double: 'aerisire in casa' is Romanian
const RO2 = /\b(caldura|aerisire|aerisesc|aerisim|opreste|porneste|dormitorul|sufrageria|biroul|baia|incalzirea|scazuta|ridicata|plecam|venim|grade)\b/g;
const lang = t => (t.match(RO) || []).length + (t.match(RO2) || []).length >= 2 ? 'ro' : 'de';
const pad = n => String(n).padStart(2, '0');
// the next time this clock time comes (5 -> 17:00 at noon); "morgens/dimineata" and "abends/seara" decide it
function clock(h, m, t, now, morn, eve) {
  if (h > 23 || m > 59) return null;
  if (eve && h < 12) h += 12; else if (morn && h === 12) h = 0;
  else if (!morn && !eve && h <= 12) { const nowM = now.getHours() * 60 + now.getMinutes(); if (h * 60 + m <= nowM && (h + 12) * 60 + m > nowM && h < 12) h += 12; }
  return pad(h) + ':' + pad(m);
}
function timeOf(t, now) {
  const morn = /\b(morgens|fruh|morgen fruh|dimineata|dimineata|de dimineata)\b/.test(t), eve = /\b(abends|abend|nachmittags|seara|dupa amiaza|dupa-amiaza|dupamasa)\b/.test(t);
  let m;
  if ((m = /\b(?:bis|um|ab|gegen|pana la|pana|la|de la|catre) halb (\d{1,2})\b/.exec(t))) return clock((Number(m[1]) + 23) % 24, 30, t, now, morn, eve);
  if ((m = /\b(?:bis|um|gegen) viertel nach (\d{1,2})\b/.exec(t))) return clock(Number(m[1]), 15, t, now, morn, eve);
  if ((m = /\b(?:bis|um|gegen) viertel vor (\d{1,2})\b/.exec(t))) return clock((Number(m[1]) + 23) % 24, 45, t, now, morn, eve);
  if ((m = /\b(?:bis|um|ab|gegen|pana la|pana|la|de la) (\d{1,2})(?:[:.](\d{2}))?(?: ?uhr)?(?: si (jumatate|un sfert))?\b(?! ?(?:grad|grade|°|minut|min|stund|ore|ora\b))/.exec(t)))
    return clock(Number(m[1]), m[2] ? Number(m[2]) : m[3] === 'jumatate' ? 30 : m[3] ? 15 : 0, t, now, morn, eve);
  if ((m = /\b(?:bis|pana la|pana) (mittag|pranz|amiaza)\b/.exec(t))) return '12:00';
  if ((m = /\b(?:bis|pana la|pana) (mitternacht|miezul noptii)\b/.exec(t))) return '00:00';
  return null;
}
function minutesOf(t) {
  let m;
  if (/\b(halbe stunde|halbe std|jumatate de ora|o jumatate de ora)\b/.test(t)) return 30;
  if (/\b(viertelstunde|un sfert de ora)\b/.test(t)) return 15;
  if ((m = /\b(\d{1,3}|eine|einen|einer|o|un) ?(?:de )?(minuten|minute|min|minut)\b/.exec(t))) return /^\d/.test(m[1]) ? Number(m[1]) : 1;
  if ((m = /\b(\d{1,2}|eine|einen|einer|o|un) ?(?:de )?(stunden|stunde|std|ore|ora)\b/.exec(t))) return (/^\d/.test(m[1]) ? Number(m[1]) : 1) * 60;
  return null;
}
function roomOf(t) {
  const found = ROOMS.filter(([, re]) => re.test(t)).map(([n]) => n);
  if (found.length === 1) return found[0];
  if (found.length > 1) return 'many';
  return ALL.test(t) ? 'all' : null;
}
const WAKE = /^(?:(?:hey|hei|hai|ok|okay)\s+)?(?:alexa|echo|computer|ziggy|amazon)\b\s*/;
function parse(text, now = new Date()) {
  const raw = norm(text).replace(WAKE, ''), t = words(raw), L = lang(raw), room = roomOf(t);
  const question = /\?$/.test(String(text).trim()) || /^(wie|wieviel|warum|wieso|was|ist|sind|hat|cat|ce|de ce|e |este|sunt|cum|unde)\b/.test(t);
  const r = (action, args) => ({ action, ...args, lang: L });
  if (room === 'many') return { action: null, why: 'rooms', lang: L };
  // questions
  if (/\b(wie ?viel|wieviel|verbrauch|energie|geheizt|kosten|cat am incalzit|cat am consumat|consum|consumul|energia|cat a costat)\b/.test(t) && question) {
    const period = /\b(heute|azi|astazi)\b/.test(t) ? 'today' : /\b(monat|luna|luna asta|lunii)\b/.test(t) ? 'month' : /\b(woche|saptaman[aai]+)\b/.test(t) ? 'week' : 'today';
    return r('energy_report', { period });
  }
  const wh = /^(wie|warum|wieso|weshalb|was|cat|ce|de ce|cum|unde)\b/.test(t);
  if (!wh && !/\?$/.test(String(text).trim()) && /\b(zu kalt|zu warm|zu heiss|prea frig|e frig|prea rece|prea cald|mi e frig|imi e frig)\b/.test(t)) {
    if (!room) return { action: null, why: 'room', lang: L };
    return r('change_temperature', { room, delta: /\b(zu warm|zu heiss|prea cald)\b/.test(t) ? -1 : 1 });
  }
  const about = room || /\b(warm|kalt|heiss|temperatur|temperatura|grad|grade|cald|rece|frig|fenster|geam|geamul|fereastra|offen|deschis|feuchte|luftfeuchtigkeit|umiditate|umiditatea|heizt|heizung|caldura|incalz)/.test(t);
  if (about && question || /\b(fenster|geam|geamul|fereastra|offen|deschis|temperatur|temperatura|feuchte|umiditate|luftfeuchtigkeit)\b/.test(t) && !/\b(\d{1,2}) ?(grad|grade)\b/.test(t)) return r('room_status', { room: room || 'all' });
  // presence
  const at = timeOf(t, now);
  if (/\b(wir (fahren|gehen|sind)( jetzt)?( alle)? (weg|los|aus dem haus)|alle (sind )?weg|niemand (ist )?(da|zu hause)|plecam|am plecat|plec(am)? toti|nu (e|este) nimeni acasa|iesim)\b/.test(t)) return r('set_presence', { mode: 'away' });
  if (/\b(wir (sind|kommen)\b.*\b(zu ?hause|heim|nach ?hause|zuruck|da)|bin (gleich )?(zu ?hause|da|zuruck)|venim acasa|ajungem acasa|ajung acasa|vin acasa|ne intoarcem|suntem acasa)\b/.test(t)) return r('set_presence', { mode: 'home', ...(at ? { at } : {}) });
  // back to the schedule
  if (/\b(zeitplan|wie geplant|nach plan|normalbetrieb|automatik|automatisch|programul?|la program|dupa program|normal|wie immer|ca de obicei|automat)\b/.test(t)) return r('resume_schedule', { room: room || 'all' });
  // off
  const heat = room || /\b(heizung|heizungen|heizen|caldura|caldurile|incalzirea|calorifer|caloriferul|thermostat|termostat|termostatul)\b/.test(t);
  if (/\b(licht|lampe|musik|radio|fernseher|tv|lumina|lumini|lampa|muzica|televizor)\b/.test(t) && !/\b(heizung|caldura|incalzirea|grad|grade)\b/.test(t)) return { action: null, why: 'notours', lang: L };
  const off = heat && /\b(aus|ausschalten|ausmachen|abschalten|abdrehen|opreste|oprit|opri|stinge|inchide caldura)\b/.test(t) || /\b(lufte|luften|aerisesc|aerisim|aerisire|aerisirea|aerisi)\b/.test(t) || /\b(alles aus|opreste tot|stinge tot)\b/.test(t);
  if (off) {
    const min = minutesOf(t);
    const air = /\b(lufte|luften|aerisesc|aerisim|aerisire|aerisirea|aerisi)\b/.test(t);
    return r('heating_off', { room: room || 'all', ...(room ? {} : { roomGuessed: true }), ...(min ? { minutes: min } : {}), ...(air ? { air: true } : {}) });
  }
  if (heat && /\b(an|anmachen|einschalten|anschalten|porneste|pornit|porni|da drumul)\b/.test(t)) return r('resume_schedule', { room: room || 'all' });
  // temperature: relative
  const up = /\b(warmer|waermer|mehr|hoher|rauf|hoch|mai cald|mai multa caldura|mai sus|creste|mai ridicata|mai ridicat|mai mare|ridica)\b/.test(t), down = /\b(kalter|kaelter|weniger|niedriger|runter|kuhler|mai rece|mai putin|mai jos|scade|mai racoare|mai scazuta|mai scazut|mai mica|mai mic|coboara)\b/.test(t);
  const cold = /\b(zu kalt|prea frig|e frig|prea rece|mi e frig|imi e frig)\b/.test(t), hot = /\b(zu warm|zu heiss|prea cald)\b/.test(t);
  let m = /\b(\d{1,2}(?:\.5)?) ?(?:grad|grade|°|c)\b/.exec(t) || /\b(?:auf|pe) (\d{1,2}(?:\.5)?)\b(?! ?(?:uhr|minut|min|stund|ore|ora\b|:))/.exec(t);
  const n = m ? Number(m[1]) : null;
  if ((up || down) && !(n != null && n >= 5 && /\b(auf|pe|la) \d/.test(t))) {
    if (!room) return { action: null, why: 'room', lang: L };
    const d = n != null && n <= 5 ? n : /\b(1|ein|un) ?(grad|grade)\b/.test(t) || n == null ? 1 : null;
    if (d == null) return { action: null, why: 'number', lang: L };
    return r('change_temperature', { room, delta: up ? d : -d, ...(at ? { until: at } : {}) });
  }
  if (cold || hot) { if (!room) return { action: null, why: 'room', lang: L }; return r('change_temperature', { room, delta: cold ? 1 : -1 }); }
  if (n != null) {
    if (n < 5 || n > 30) return { action: null, why: 'temp', lang: L };
    if (!room) return { action: null, why: 'room', lang: L };
    return r('set_temperature', { room, temp: n, ...(at ? { until: at } : {}) });
  }
  return { action: null, why: 'none', lang: L };
}
// what Home says back before doing it
const NAMES = { de: { Wohnzimmer: 'Wohnzimmer', Schlafzimmer: 'Schlafzimmer', Arbeitszimmer: 'Arbeitszimmer', Badezimmer: 'Bad', all: 'alle Räume' },
  ro: { Wohnzimmer: 'sufragerie', Schlafzimmer: 'dormitor', Arbeitszimmer: 'birou', Badezimmer: 'baie', all: 'toate camerele' } };
function say(a) {
  if (a) delete a.roomGuessed;
  const de = a.lang !== 'ro', N = NAMES[de ? 'de' : 'ro'], room = N[a.room];
  const until = a.until ? (de ? ` bis ${a.until}` : ` pana la ${a.until}`) : '';
  switch (a.action) {
    case 'set_temperature': { const v = String(a.temp).replace('.', ','); return de ? `${room}: ${v} Grad${until}.` : `${room}: ${v} grade${until}.`; }
    case 'change_temperature': return de ? `${room}: ${Math.abs(a.delta)} Grad ${a.delta > 0 ? 'wärmer' : 'kälter'}${until}.` : `${room}: cu ${Math.abs(a.delta)} ${Math.abs(a.delta) === 1 ? 'grad' : 'grade'} mai ${a.delta > 0 ? 'cald' : 'rece'}${until}.`;
    case 'heating_off': { const IN = de ? { Wohnzimmer: 'im Wohnzimmer', Schlafzimmer: 'im Schlafzimmer', Arbeitszimmer: 'im Arbeitszimmer', Badezimmer: 'im Bad', all: 'im ganzen Haus' } : { Wohnzimmer: 'in sufragerie', Schlafzimmer: 'in dormitor', Arbeitszimmer: 'in birou', Badezimmer: 'in baie', all: 'in toata casa' };
      return de ? `${a.air ? 'Lüften: ' : ''}Heizung ${IN[a.room]} aus${a.minutes ? ` für ${a.minutes} Minuten` : ''}.` : `${a.air ? 'Aerisire: o' : 'O'}presc caldura ${IN[a.room]}${a.minutes ? ` pentru ${a.minutes}${a.minutes >= 20 ? ' de' : ''} minute` : ''}.`; }
    case 'resume_schedule': return de ? `${room}: zurück zum Zeitplan.` : `${room}: inapoi la program.`;
    case 'set_presence': return a.mode === 'away' ? (de ? 'Alle weg: ich spare.' : 'Ati plecat: economisesc.') : (de ? `Ihr kommt${a.at ? ` um ${a.at}` : ''} heim: ich heize vor.` : `Veniti acasa${a.at ? ` la ${a.at}` : ''}: incalzesc dinainte.`);
    case 'room_status': return null;   // answered from the data
    case 'energy_report': return null;
    default: return de ? ({ notours: 'Das gehört nicht zur Heizung.', room: 'Welcher Raum?', rooms: 'Bitte nur einen Raum oder "alle".', temp: 'Diese Temperatur geht nicht (5 bis 30 Grad).', number: 'Wie viel Grad?' }[a.why] || 'Das habe ich nicht verstanden.')
      : ({ notours: 'Asta nu tine de incalzire.', room: 'Care camera?', rooms: 'Te rog o singura camera sau "toate".', temp: 'Temperatura asta nu merge (5 pana la 30 de grade).', number: 'Cate grade?' }[a.why] || 'N-am inteles.');
  }
}

// ── words it does not know: the closest known word, asked back; a 'yes' teaches it for good (owner 2026-12-21) ──
// [word, language, what it means for the rules (the word put in its place), the same thing in the other language]
const VOCAB = [
  ['wohnzimmer', 'de', 'wohnzimmer', 'sufragerie'], ['stube', 'de', 'wohnzimmer', 'sufragerie'], ['sufragerie', 'ro', 'sufragerie', 'Wohnzimmer'], ['sufrageria', 'ro', 'sufragerie', 'Wohnzimmer'],
  ['schlafzimmer', 'de', 'schlafzimmer', 'dormitor'], ['dormitor', 'ro', 'dormitor', 'Schlafzimmer'], ['dormitorul', 'ro', 'dormitor', 'Schlafzimmer'],
  ['arbeitszimmer', 'de', 'arbeitszimmer', 'birou'], ['buro', 'de', 'buro', 'birou'], ['birou', 'ro', 'birou', 'Büro'], ['biroul', 'ro', 'birou', 'Büro'],
  ['badezimmer', 'de', 'badezimmer', 'baie'], ['baie', 'ro', 'baie', 'Bad'], ['baia', 'ro', 'baie', 'Bad'],
  ['heizung', 'de', 'heizung', 'caldura'], ['caldura', 'ro', 'caldura', 'Heizung'], ['ausschalten', 'de', 'aus', 'opreste'], ['opreste', 'ro', 'opreste', 'ausschalten'],
  ['einschalten', 'de', 'an', 'porneste'], ['porneste', 'ro', 'porneste', 'einschalten'], ['warmer', 'de', 'warmer', 'mai cald'], ['kalter', 'de', 'kalter', 'mai rece'],
  ['zeitplan', 'de', 'zeitplan', 'program'], ['program', 'ro', 'program', 'Zeitplan'], ['programul', 'ro', 'program', 'Zeitplan'],
  ['luften', 'de', 'luften', 'aerisesc'], ['lufte', 'de', 'luften', 'aerisesc'], ['aerisesc', 'ro', 'aerisesc', 'lüften'], ['aerisim', 'ro', 'aerisesc', 'lüften'],
  ['grad', 'de', 'grad', 'grade'], ['grade', 'ro', 'grade', 'Grad'], ['minuten', 'de', 'minuten', 'minute'], ['minute', 'ro', 'minute', 'Minuten'], ['stunde', 'de', 'stunde', 'ora'],
  ['uberall', 'de', 'uberall', 'peste tot'], ['plecam', 'ro', 'plecam', 'wir gehen weg'], ['acasa', 'ro', 'acasa', 'zu Hause'], ['hause', 'de', 'hause', 'acasa'],
  ['temperatur', 'de', 'temperatur', 'temperatura'], ['temperatura', 'ro', 'temperatura', 'Temperatur'], ['fenster', 'de', 'fenster', 'geam'], ['geamul', 'ro', 'geam', 'Fenster'],
  ['energie', 'de', 'energie', 'energie'], ['luftfeuchtigkeit', 'de', 'luftfeuchtigkeit', 'umiditate'], ['umiditate', 'ro', 'umiditate', 'Luftfeuchtigkeit'],
];
const ROOM_WORDS = new Set(['wohnzimmer', 'sufragerie', 'schlafzimmer', 'dormitor', 'arbeitszimmer', 'buro', 'birou', 'badezimmer', 'baie']);
const SHOW = { buro: 'Büro', luftfeuchtigkeit: 'Luftfeuchtigkeit', hause: 'Hause', uberall: 'überall', luften: 'lüften', lufte: 'lüfte', warmer: 'wärmer', kalter: 'kälter' };
// ordinary words of both languages: never asked about
const STOP = new Set(('alexa hey hei hai ok okay echo computer amazon mach mache machen stell stelle stellen bitte das der die den dem des ein eine einen einem im in ins auf bis um ab fur mit und oder ist es sind wir ich mir mich du ihr sie er '
  + 'jetzt noch mal wieder heute morgen alle allen so zu sehr etwas bisschen dort hier da wie was warum wieso viel wieviel haben hat hast geheizt diese diesen dieser woche monat '
  + 'fa pune pe la pana si sau e este sunt am ai al a ale cu de din in la mai putin mult foarte acum azi maine toate tot toti te rog va rog ce cat cum de ce ne noi eu tu el ea asta acesta aceasta '
  + 'saptamana luna seara dimineata ora ore jumatate sfert putin vreau as vrea poti poate pentru dupa inainte inapoi').split(' '));
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
const sound = w => w.replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/ie/g, 'i').replace(/th/g, 't').replace(/tz/g, 'z').replace(/y/g, 'i').replace(/(.)\1+/g, '$1');
// the closest known word for one the rules do not know, if close enough
function guess(text, mem = {}) {
  const known = new Set([...VOCAB.map(v => v[0]), ...Object.keys(mem.words || {})]);
  let best = null;
  for (const w of norm(text).split(' ')) {
    if (w.length < 3 || /\d/.test(w) || STOP.has(w) || known.has(w) || NUM[w] != null) continue;
    for (const v of VOCAB) {
      const dist = Math.min(lev(w, v[0]), lev(sound(w), sound(v[0])));
      const max = v[0].length <= 4 ? 1 : v[0].length <= 8 ? 2 : 3;
      if (dist <= max && (!best || dist / v[0].length < best.score)) best = { word: w, v, score: dist / v[0].length };
    }
  }
  return best && { word: best.word, known: best.v[0], lang: best.v[1], means: best.v[2], other: best.v[3] };
}
const YES = /^(ja|jo|jawohl|genau|richtig|stimmt|klar|da|sigur|exact|corect|asa|yes)\b/, NO = /^(nein|ne|nee|falsch|nu|gresit|no)\b/;
// the conversation: state = { pending, words (learned), misses }. Returns { reply, action|null } and updates state.
// askIn: 'other' (a German word is asked about in Romanian and the other way round, owner 2026-12-21), 'same', or 'de'
// (Alexa: it has no Romanian, so everything is asked and answered in German).
function talk(state, text, now = new Date(), askIn = 'other') {
  state.words = state.words || {}; state.misses = state.misses || [];
  const t = norm(text);
  if (state.pending && (YES.test(t) || NO.test(t))) {
    const p = state.pending; state.pending = null;
    if (NO.test(t)) { state.misses.push({ text: p.text, at: now.getTime() }); return { reply: p.lang === 'ro' && askIn !== 'de' ? 'Bine, nu fac nimic. Spune altfel, te rog.' : 'Gut, ich mache nichts. Sag es bitte anders.', action: null }; }
    state.words[p.word] = p.means;   // learned: next time it is understood at once
    return talk(state, p.text, now, askIn);
  }
  if (state.pending?.room && !YES.test(t)) {   // answer to 'which room?'
    const a = parse(learned(state.pending.text + ' ' + text, state), now);
    if (askIn === 'de') a.lang = 'de';
    if (a.action) { state.pending = null; return { reply: say(a) || '', action: a }; }
  }
  state.pending = null;
  const a = parse(learned(text, state), now);
  if (askIn === 'de') a.lang = 'de';
  const g = guess(learned(text, state), state);
  // understood, but the room was not said: a misheard room word ('in bae') is asked about before the whole house goes off
  if (a.action && !(a.roomGuessed && g && ROOM_WORDS.has(g.means))) { delete a.roomGuessed; return { reply: say(a) || '', action: a }; }
  if (g) {
    const asRo = askIn === 'de' ? false : askIn === 'other' ? g.lang === 'de' : a.lang === 'ro';
    const shown = SHOW[g.known] || (g.lang === 'de' && !/^(lufte|luften|ausschalten|einschalten|warmer|kalter|uberall|hause)$/.test(g.known) ? g.known[0].toUpperCase() + g.known.slice(1) : g.known);
    state.pending = { text, word: g.word, means: g.means, lang: asRo ? 'ro' : 'de' };
    return { reply: asRo ? `Ai vrut sa spui „${shown}” (${g.other})?` : `Meinst du „${shown}“ (${g.other})?`, action: null };
  }
  if (a.why === 'room') { state.pending = { text, room: true }; return { reply: say(a), action: null }; }
  state.misses.push({ text, at: now.getTime() });
  return { reply: say(a), action: null };
}
const learned = (text, state) => { const w = state.words || {}; return Object.keys(w).length ? norm(text).split(' ').map(x => w[x] || x).join(' ') : text; };
module.exports = { parse, say, norm, talk, guess, NAMES };
