// Home - web app: house view, local schedule, setup wizard. No dependencies (Node 22: node:http, node:sqlite).
//   HK_URL   HomeKit side (hk_server.py), default http://127.0.0.1:3098 ; "mock" = simulated house for demos
//   PORT     web port, default 3099 ; DATA dir for home.db (older installs: tado-local.db) ; READONLY=1 never writes to the thermostats
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto'), zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');
const sched = require('./schedule');
const insights = require('./insights');
const weather = require('./weather');
const tadoImport = require('./tadoimport');
const netatmoImport = require('./netatmoimport');
const failsafe = require('./failsafe');
const wa = require('./webauthn');
const energy = require('./energy');
const presence = require('./presence');
const cloudAgent = require('./cloud-agent');
const netlist = require('./netlist');
const doctorLib = require('./doctor');
const feiertage = require('./feiertage');
const ics = require('./ics');
const prices = require('./prices');
const { roomTr } = require('../public/rooms-i18n.js');
const { casaTr } = require('../public/casa-i18n.js');
const PRICES_URL = process.env.PRICES_URL || 'https://demo-heizung.jurma.site/prices.json';
const drivers = require('./drivers');
const things = require('./things');

const PORT = Number(process.env.PORT || 3099);
const HOST = process.env.HOST || '0.0.0.0';
const DATA = process.env.DATA || path.join(__dirname, '..', 'data');
const PUBLIC_DEMO = process.env.PUBLIC_DEMO === '1';   // open online demo: simulated house, no accounts, reset every hour
const HK_URL = PUBLIC_DEMO ? 'mock' : (process.env.HK_URL || 'http://127.0.0.1:3098');
const READONLY = process.env.READONLY === '1';
const HOSTED = process.env.HOSTED === '1';   // runs for a customer on our server (portal 'Home without installation'): no home network here
// HEAT_VIA: another controller owns the heating (owner's house: the old home panel writes tado through the cloud);
// automations here stay off like READONLY, but a person's manual change is passed on to it
const HEAT_VIA = READONLY ? (process.env.HEAT_VIA || '') : '';
const CASA_URL = (process.env.CASA_URL || '').replace(/\/+$/, '');
// the same app on the home network (no TLS, no Cloudflare), for when the internet is down: LAN_LISTEN=192.168.178.20:3098
const LAN_LISTEN = PUBLIC_DEMO ? '' : (process.env.LAN_LISTEN || '');
const LAN_URL = LAN_LISTEN ? (process.env.LAN_URL || 'http://' + LAN_LISTEN).replace(/\/+$/, '') : '';
async function heatVia(aid, action, temp, who) {
  const r = db.prepare('SELECT COALESCE(r.name, z.name) n FROM zones z LEFT JOIN rooms r ON r.id = z.room_id WHERE z.aid=?').get(String(aid));
  const res = await fetch(HEAT_VIA, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room: r ? r.n : '', action, temp, who }), signal: AbortSignal.timeout(30000) });
  const j = await res.json().catch(() => ({})); if (!res.ok) throw new Error(j.error || 'HTTP ' + res.status);
  setTimeout(poll, 1500); return j;
}
// ── the house engine (HEAT_VIA + CASA_URL, owner's house): its plan drives the rooms; Home shows and edits it ──
let house = null, houseAt = 0, houseErrAt = 0;
async function houseTick() {
  if (!(HEAT_VIA && CASA_URL)) return;
  let why = null;
  try { const r = await fetch(CASA_URL + '/house', { signal: AbortSignal.timeout(15000) }); if (r.ok) { const j = await r.json(); if (j && j.plan && typeof j.plan === 'object') { house = j; houseAt = Date.now(); limitsFromHouse(j.limits); houseManual(); shadowTick(); daysPush(); } else why = 'no plan'; } else why = 'HTTP ' + r.status; } catch (e) { why = e.name === 'TimeoutError' ? 'timeout 15 s' : e.message; }
  // the wanted temperatures go out every minute even when this read failed (the last house is kept): a slow or failing
  // /house no longer looks like 'Home is silent' to the engine (6 false messages in the night of 2026-12-30)
  if (why && Date.now() - houseErrAt > 10 * 60000) { houseErrAt = Date.now(); console.error(new Date().toISOString(), 'house read failed:', why); }
  await wantsPush();
}
// Feiertage, Wochenend-Tage, Freie Tage, 'Heute zu Hause' and calendar 'home' events also count in the owner's house:
// the engine gets the weekend weekdays and the other weekend-like dates of the next 120 days (when they change, else every 6 h)
let daysSent = '', daysAt = 0;
async function daysPush() {
  if (!(HEAT_VIA && CASA_URL)) return;
  const weekend = (getS('weekend', [0, 6]) || []).map(Number), dates = [], d0 = new Date(); d0.setHours(12, 0, 0, 0);
  for (let i = 0; i < 120; i++) { const d = new Date(d0.getTime() + i * 86400000); if (!weekend.includes(d.getDay()) && dayType(d) === 'weekend') dates.push(sched.ymd(d)); }
  const body = JSON.stringify({ weekend, dates });
  if (body === daysSent && Date.now() - daysAt < 6 * 3600000) return;
  try { const r = await fetch(CASA_URL + '/days', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: AbortSignal.timeout(5000) }); if (r.ok) { daysSent = body; daysAt = Date.now(); } } catch {}
}
// shadow check before the engine switch: every 5 min Home works out what it would set in each room (wanted(), same
// plan) and compares it with what the house engine sets; nothing is written. Per room: minutes alike / different,
// and the last 200 differences (start, end, both values and reasons). GET /api/shadow
let shadowAt = 0;
function shadowTick() {
  if (!house || !house.rooms || Date.now() - shadowAt < 5 * 60000) return; shadowAt = Date.now();
  const S = getS('shadow', null) || { since: Date.now(), rooms: {}, eps: [] }; const now = Date.now();
  for (const r of db.prepare('SELECT r.name, MIN(z.aid) aid FROM rooms r JOIN zones z ON z.room_id = r.id GROUP BY r.id').all()) {
    const lv0 = house.rooms[r.name]; if (!lv0 || lv0.want == null) continue;
    const lv = { ...lv0, want: lv0.own != null ? lv0.own : lv0.want, why: lv0.own != null ? lv0.ownWhy : lv0.why };   // compare with the engine's OWN plan, also after the switch
    let w = null; try { w = wanted(r.aid); } catch {} if (!w) continue;
    const hand = !!(lv.override && lv.override.until > now);
    const R = S.rooms[r.name] || (S.rooms[r.name] = { same: 0, diff: 0, hand: 0 });
    const open = S.eps.find(e => e.room === r.name && !e.to);
    if (hand) { R.hand += 5; if (open) open.to = now; continue; }
    const same = Math.abs(w.temp - lv.want) < 0.25;
    R[same ? 'same' : 'diff'] += 5;
    if (same) { if (open) open.to = now; continue; }
    if (open && open.casa === lv.want && open.home === w.temp && open.why === w.why) continue;
    if (open) open.to = now;
    S.eps.push({ room: r.name, from: now, to: null, casa: lv.want, cwhy: HOUSE_WHY[lv.why] || lv.why, home: w.temp, why: w.why });
  }
  S.eps = S.eps.slice(-200); setS('shadow', S);
}
// engine switch (owner 2026-12-11, plan B): every minute Home sends what it wants in each room to the house engine
// (/internal/wants). The engine's setting heat_source decides who leads: 'home' -> it writes these (floor, hand changes,
// open windows and raises stay its own), 'casa' -> its own plan. Home silent 10 min -> the engine's own plan by itself.
let wantsAt = 0;
async function wantsPush() {
  if (!(HEAT_VIA && CASA_URL) || !houseOn() || !house.rooms) return;
  const rooms = {};
  for (const r of db.prepare('SELECT r.name, MIN(z.aid) aid FROM rooms r JOIN zones z ON z.room_id = r.id GROUP BY r.id').all()) {
    if (!house.rooms[r.name]) continue;
    let w = null; try { w = wanted(r.aid); } catch {} if (w && Number.isFinite(w.temp)) rooms[r.name] = { temp: w.temp, why: w.why };
  }
  if (!Object.keys(rooms).length) return;
  try { const res = await fetch(CASA_URL + '/wants', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rooms }), signal: AbortSignal.timeout(5000) }); if (res.ok) wantsAt = Date.now(); else wantsErr('HTTP ' + res.status); } catch (e) { wantsErr(e.name === 'TimeoutError' ? 'timeout 5 s' : e.message); }
}
let wantsErrAt = 0;
function wantsErr(why) { if (Date.now() - wantsErrAt > 10 * 60000) { wantsErrAt = Date.now(); console.error(new Date().toISOString(), 'wants push failed:', why); } }
const shadowSum = () => { const S = getS('shadow', null); if (!S) return null; let same = 0, diff = 0; for (const r of Object.values(S.rooms || {})) { same += r.same || 0; diff += r.diff || 0; } return { since: S.since, same, diff, eps: (S.eps || []).length, open: (S.eps || []).filter(e => !e.to).length }; };
// a change by hand noticed by the house engine (thermostat wheel, Apple Home): learn it, unless it came from this app
function houseManual() {
  for (const [k, lv] of Object.entries(house.rooms || {})) {
    const ov = !!(lv && lv.override), was = houseOvSeen[k]; houseOvSeen[k] = ov;
    if (!ov) { delete houseOut[k]; continue; }
    if (was !== false || (st.appSet && Date.now() - st.appSet.at < 180000 && roomName(st.appSet.aid) === k)) continue;
    const z = live.zones.find(x => roomName(x.aid) === k); if (!z) continue;
    const temp = lv.override.target != null ? lv.override.target : z.target; if (temp != null) manualLog(z.aid, temp);
    outsideChange(z.aid, k, lv.want, temp, lv.override.until);
  }
}
// a temperature changed outside Home (tado app, thermostat wheel, Apple Home, Alexa): tado does not say by whom or where,
// only that it changed. Shown on the room (what, before, when, until when), in the journal and as a push (topic 'hand',
// owner 2026-12-18: "if someone changes it from tado we must see exactly that in our app")
const houseOut = {};
function outsideChange(aid, room, prev, temp, until) {
  const u = until ? new Date(until).toTimeString().slice(0, 5) : '';
  const v = { p: prev != null ? Number(prev) : '?', t: temp != null ? Number(temp) : 0, u }, key = temp != null ? 'outside' : 'outsideOff';
  houseOut[room] = { at: Date.now(), prev: prev != null ? Number(prev) : null, temp: temp != null ? Number(temp) : null };
  note(aid, TK(key, v)); notify('hand', roomName(aid), TK(key, v), 'hand' + aid);
}
// the engine keeps the per-room limits (it writes the temperatures); Home shows them: copy min/max by room name
function limitsFromHouse(L) {
  if (!L || typeof L !== 'object') return; const R = getS('roomLimits', {}) || {}; let ch = false; const norm = x => String(x || '').toLowerCase().replace(/^tado\s+/, '');
  for (const r of db.prepare('SELECT id, name FROM rooms').all()) {
    const h = Object.entries(L).find(([k]) => norm(k) === norm(r.name)); const cur = R[r.id] || {}; const min = h ? h[1].min || null : null, max = h ? h[1].max || null : null;
    if ((cur.min || null) !== min || (cur.max || null) !== max) { R[r.id] = { ...cur, min, max }; ch = true; }
  }
  if (ch) setS('roomLimits', R);
}
const houseOn = () => !!(house && house.plan && typeof house.plan === 'object' && Date.now() - houseAt < 5 * 60000);
const roomOfAid = aid => (db.prepare('SELECT COALESCE(r.name, z.name) n FROM zones z LEFT JOIN rooms r ON r.id = z.room_id WHERE z.aid=?').get(String(aid)) || {}).n || '';
const hm2min = x => { const [h, mm] = String(x).split(':').map(Number); return h * 60 + mm; };
const HOUSE_WHY = { program: 'plan', 'pornire din timp': 'early', 'calculatorul e pornit': 'device', 'minim cat lipsiti': 'away', 'acasa in zi de lucru': 'homeday', 'venim acasa': 'coming', 'nimeni acasa': 'away', 'vine cineva curand': 'coming' };
const houseWhy = w => /^home:\w+$/.test(String(w || '')) ? String(w).slice(5) : HOUSE_WHY[w] || 'plan';   // 'home:<why>': the engine wrote Home's own temperature
function houseZone(room, v) {
  if (!v || !houseOn() || !house.plan[room.name]) return v;
  const lv = house.rooms && house.rooms[room.name];
  const out = { ...v, sched: true, house: true };
  if (lv) {
    const mid = new Date(); mid.setHours(0, 0, 0, 0);
    { const wy = houseWhy(lv.why); if (houseWhyLast[room.name] !== undefined && houseWhyLast[room.name] !== wy) smartCount(wy); houseWhyLast[room.name] = wy; }
    out.plan = { temp: lv.want, why: houseWhy(lv.why), next: lv.next && lv.next.at && Math.abs(lv.next.target - lv.want) >= 0.1 ? { min: Math.round((lv.next.at - mid.getTime()) / 60000), temp: lv.next.target } : null };
    out.override = lv.override ? { until: lv.override.until, temp: lv.override.target ?? null, ...(houseOut[room.name] ? { src: 'outside', at: houseOut[room.name].at, prev: houseOut[room.name].prev } : {}) } : null;
  }
  return out;
}
async function houseCall(p, body, ms = 10000) {
  const r = await fetch(CASA_URL + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); await houseTick(); return j;
}
const PUB = path.join(__dirname, '..', 'public');
const VERSION = require('../package.json').version;

fs.mkdirSync(DATA, { recursive: true });
const DBFILE = fs.existsSync(path.join(DATA, 'tado-local.db')) ? path.join(DATA, 'tado-local.db') : path.join(DATA, 'home.db');   // older installs keep their file
const HK_DATA = process.env.HK_DATA || '';   // HomeKit pairing keys (Docker: /data/homekit)
// a restore uploaded in Settings is put in place here, before the database is opened; the old files are kept next to it
function applyRestore() {
  const R = path.join(DATA, 'restore-pending'); if (!fs.existsSync(path.join(R, 'home.db'))) return;
  const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  for (const ext of ['', '-wal', '-shm']) if (fs.existsSync(DBFILE + ext)) fs.renameSync(DBFILE + ext, path.join(DATA, 'before-restore-' + ts + '.db' + ext));
  fs.renameSync(path.join(R, 'home.db'), DBFILE);
  const hk = path.join(R, 'homekit');
  if (HK_DATA && fs.existsSync(hk)) { fs.mkdirSync(HK_DATA, { recursive: true }); for (const f of fs.readdirSync(hk)) fs.copyFileSync(path.join(hk, f), path.join(HK_DATA, f)); }
  const why = path.join(R, 'healed.json');   // put there by the automatic repair: Home says so once it runs
  if (fs.existsSync(why)) fs.writeFileSync(path.join(DATA, 'healed.json'), JSON.stringify({ ...JSON.parse(fs.readFileSync(why, 'utf8')), kept: 'before-restore-' + ts + '.db' }));
  fs.rmSync(R, { recursive: true, force: true });
  console.log('backup restored, previous database kept as before-restore-' + ts + '.db');
}
applyRestore();
// damaged database: with "restore by itself" on, the newest automatic backup that passes the check takes its place
// (the damaged files stay next to it). The switch is a file, because the settings live in the database that broke.
const HEAL_FLAG = path.join(DATA, 'auto-restore.on');
function dbDamage(open) {
  try { const r = open().prepare('PRAGMA quick_check').get().quick_check; return r === 'ok' ? '' : String(r).slice(0, 200); }
  catch (e) { return /malformed|not a database|corrupt/i.test(e.message) ? e.message.slice(0, 200) : ''; }   // other errors (disk, rights) a backup does not fix
}
function healStage(reason) {
  if (!fs.existsSync(HEAL_FLAG)) return null;
  for (const f of listBackups()) {
    try {
      stageRestore(fs.readFileSync(path.join(DATA, 'backups', f)));
      fs.rmSync(path.join(DATA, 'restore-pending', 'homekit'), { recursive: true, force: true });   // the pairings on disk are newer than the backup's
      fs.writeFileSync(path.join(DATA, 'restore-pending', 'healed.json'), JSON.stringify({ at: Date.now(), from: f, reason }));
      return f;
    } catch {}
  }
  console.error('database damaged, no good automatic backup to go back to:', reason);
  return null;
}
if (fs.existsSync(HEAL_FLAG) && fs.existsSync(DBFILE)) {
  let t = null; const bad = dbDamage(() => (t = new DatabaseSync(DBFILE)));
  try { if (t) t.close(); } catch {}
  if (bad && healStage(bad)) applyRestore();
}
const db = new DatabaseSync(DBFILE);
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT UNIQUE, pass TEXT, role TEXT DEFAULT 'admin');
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER, exp INTEGER);
CREATE TABLE IF NOT EXISTS lan_tickets (hash TEXT PRIMARY KEY, user_id INTEGER, exp INTEGER);
CREATE TABLE IF NOT EXISTS zones (aid TEXT PRIMARY KEY, name TEXT, sched_on INTEGER DEFAULT 0, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS blocks (aid TEXT, day TEXT, min INTEGER, temp REAL, PRIMARY KEY (aid, day, min));
CREATE TABLE IF NOT EXISTS samples (at INTEGER, aid TEXT, temp REAL, hum REAL, target REAL, heating INTEGER);
CREATE INDEX IF NOT EXISTS samples_at ON samples (aid, at);
CREATE TABLE IF NOT EXISTS log (at INTEGER, aid TEXT, msg TEXT);
CREATE TABLE IF NOT EXISTS netdev (mac TEXT PRIMARY KEY, ip TEXT, host TEXT, vendor TEXT, first_seen INTEGER, last_seen INTEGER);
CREATE TABLE IF NOT EXISTS phones (mac TEXT PRIMARY KEY, name TEXT);
CREATE TABLE IF NOT EXISTS rooms (id INTEGER PRIMARY KEY, name TEXT, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS things (id INTEGER PRIMARY KEY, kind TEXT, name TEXT, room_id INTEGER, cfg TEXT, state TEXT, at INTEGER, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS push_subs (endpoint TEXT PRIMARY KEY, p256dh TEXT, auth TEXT, user_id INTEGER, topics TEXT, created INTEGER);`);
db.exec('CREATE TABLE IF NOT EXISTS pw_resets (user_id INTEGER PRIMARY KEY, hash TEXT, exp INTEGER, tries INTEGER)');
const forgotHits = new Map();
try { db.exec('ALTER TABLE push_subs ADD COLUMN lang TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN lang TEXT'); } catch {}
// sign-in security (0.101.0): passkeys (Face ID, fingerprint, Windows Hello) and one-time codes from an authenticator app
db.exec('CREATE TABLE IF NOT EXISTS bal_steps (id INTEGER PRIMARY KEY, aid TEXT, at INTEGER, note TEXT)');   // radiator balancing: what was changed when (0.102.0)
db.exec('CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, user_id INTEGER, jwk TEXT, rp TEXT, counter INTEGER, name TEXT, created INTEGER, last INTEGER)');
try { db.exec('ALTER TABLE users ADD COLUMN totp TEXT'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN totp_used INTEGER'); } catch {}
try { db.exec('ALTER TABLE users ADD COLUMN cloud_id INTEGER'); } catch {}   // account id at home.jurma.site (remote access)   // each person's own app language (all their phones)
if (!db.prepare("SELECT 1 FROM pragma_table_info('zones') WHERE name='room_id'").get()) db.exec('ALTER TABLE zones ADD COLUMN room_id INTEGER');

// ── rooms: a room holds one or more radiator thermostats; everything set on a room goes to all of them ──
function ensureRooms() {
  const lone = db.prepare('SELECT z.aid, z.name, z.sort FROM zones z LEFT JOIN rooms r ON r.id = z.room_id WHERE r.id IS NULL').all();
  for (const z of lone) {
    const id = db.prepare('INSERT INTO rooms (name, sort) VALUES (?, ?)').run(z.name, (db.prepare('SELECT MAX(sort) m FROM rooms').get().m ?? -1) + 1).lastInsertRowid;
    db.prepare('UPDATE zones SET room_id=? WHERE aid=?').run(Number(id), z.aid);
  }
  db.prepare('DELETE FROM rooms WHERE id NOT IN (SELECT room_id FROM zones WHERE room_id IS NOT NULL)').run();
}
// all thermostats in the same room as aid (aid first)
function members(aid) {
  const r = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(String(aid));
  if (!r || r.room_id == null) return [String(aid)];
  const list = db.prepare('SELECT aid FROM zones WHERE room_id=? ORDER BY sort, aid').all(r.room_id).map(x => x.aid);
  return [String(aid), ...list.filter(a => a !== String(aid))];
}
const siblings = aid => members(aid).slice(1);

const getS = (k, d = null) => { const r = db.prepare('SELECT v FROM settings WHERE k=?').get(k); return r ? JSON.parse(r.v) : d; };
const setS = (k, v) => db.prepare('INSERT INTO settings (k,v) VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v').run(k, JSON.stringify(v));
const MSG = {
  de: { outside: 'Außerhalb von Home geändert (tado-App, Thermostat, Apple Home oder Alexa): {p}° -> {t}°, gilt bis {u}', outsideOff: 'Außerhalb von Home ausgeschaltet (tado-App, Thermostat, Apple Home oder Alexa), war {p}°, gilt bis {u}', guardOn: 'Ventil-Wächter: Ventil offen bei {t}° (Soll {s}°), Raum aus, bis er abgekühlt ist', guardEnd: 'Ventil-Wächter: {t}°, Raum wieder nach Plan', netatmoImported: 'Zeitplan aus der Netatmo App übernommen: {r}', quiet: 'Nachtruhe', quietCold: 'Nachtruhe, Raum zu kühl', pauseStart: 'Heizpause {h} h: Heizung aus, unter {f}° heizt Home wieder', pauseAll: 'Heizpause im ganzen Haus {h} h: Heizung aus, unter {f}° heizt Home wieder', pauseEnd: 'Heizpause beendet, Heizung wieder nach Plan', pauseCold: 'Heizpause beendet: Raum nur noch {t}°, Heizung wieder an', tadoExported: 'Zeitplan in die tado App kopiert: {r}', shadeDown: 'Hitzeschutz: {n} Rollläden heruntergefahren (heute bis {t}°)', shadeUp: 'Hitzeschutz: {n} Rollläden wieder hoch', dayHomeOn: 'Heute zu Hause: der Tag wird wie ein Wochenendtag geheizt', dayHomeOff: 'Heute zu Hause beendet: wieder der Werktagsplan', mouldWall: 'Schimmelgefahr an kalten Wänden: {hum} % Luftfeuchte, die Außenwand hat nur etwa {wall}°. Jetzt 5 Minuten stoßlüften (Fenster ganz auf), danach Fenster zu.', mouldWallWarm: 'Schimmelgefahr an kalten Wänden: {hum} % Luftfeuchte, die Außenwand hat nur etwa {wall}°. Lüften hilft gerade kaum (draußen ist es feucht): den Raum warm halten, nicht unter 18°.', learnDone: 'Zeitplan angepasst: ab {h} {t}° (aus deinen Änderungen gelernt)', hl_slow: 'Heizt deutlich langsamer als sonst (etwa {p} % langsamer bei gleichem Wetter). Heizkörper entlüften; hilft das nicht, Ventilstift prüfen.', hl_frozen: 'Der Thermostat meldet seit 12 Stunden genau {t}°, obwohl geheizt wurde. Batterien kurz herausnehmen und wieder einsetzen.', hl_silent: 'Seit {h} Stunden keine Messung von diesem Thermostat. Batterien und Funkverbindung prüfen.', hl_apart: 'Zwei Thermostate im selben Raum messen {d}° Unterschied. Einer hängt vielleicht in der Sonne, am Heizkörper oder hinter dem Vorhang.', tadoImported: 'Zeitplan aus der tado App übernommen: {r}', tankT: 'Heizöl', tankLow: 'Das Heizöl reicht noch etwa {d} Tage (jetzt um die {l} Liter im Tank). Zeit zum Bestellen.', coolLog: 'Kühlt schnell ab: {t}° in {m} Minuten (Tür oder Fenster offen?)', pushCool: 'Kühlt schnell ab: {t}° weniger in {m} Minuten. Tür oder Fenster offen? Die Heizung bleibt wie sie ist.', awayHold: 'Niemand zu Hause: auf {t}° abgesenkt', awayBack: 'Wieder jemand da: zurück zum eigenen Plan', alarmLeak: 'Wasser erkannt: {n}', logMatterPair: 'Matter-Gerät verbunden', alarmSmoke: 'Rauch erkannt: {n}', alarmCo: 'Kohlenmonoxid erkannt: {n}', alarmGas: 'Gas erkannt: {n}. Fenster auf, keine Schalter und kein Feuer, Haus verlassen, Notruf 112', pushThingOff: '{n} ist seit 10 Minuten nicht erreichbar', thingOn: '{n} wieder erreichbar', thingOff: '{n} nicht erreichbar', cheap: 'Strom gerade günstig: Wärme speichern', dear: 'Strom gerade teuer: etwas weniger', geoAway: 'Alle unterwegs (Standort, zuletzt {n}): abgesenkt', geoHome: '{n} kommt nach Hause (Standort): Zeitplan wieder normal', balT: 'Abgleich-Check', balP: 'Wie schnell jeder Heizkörper seinen Raum erwärmt, verglichen mit dem Wärmeverlust des Raums und dem Rest der Wohnung (letzte 30 Tage).', balRoom: 'Raum', balRel: 'Versorgung zum Mittel', balVerdict: 'Ergebnis', bal_low: 'unterversorgt: Voreinstellung am Ventil erhöhen, entlüften', bal_high: 'überversorgt: Voreinstellung am Ventil verringern', bal_ok: 'in Ordnung', bal_curveDown: 'Alle Räume heizen sehr schnell auf: die Vorlauftemperatur (Heizkurve) kann wahrscheinlich 1-2 Stufen niedriger.', bal_curveUp: 'Alle Räume heizen langsam auf: die Vorlauftemperatur (Heizkurve) ist vermutlich zu niedrig.', bal_curveOk: 'Heizkurve passt zu den gemessenen Aufheizzeiten.', balNote: 'Software-Auswertung aus gemessenen Daten, kein zertifizierter hydraulischer Abgleich nach Verfahren A/B. Als Grundlage für den Installateur gedacht (z. B. Heizungsprüfung und -optimierung nach dem Gebäudemodernisierungsgesetz, GModG).', balPrint: 'Drucken / als PDF speichern', winContact: 'Fenster offen ({n}): Heizung aus', stuckLog: 'Ventil schließt nicht: {t}° bei {s}° Soll, heizt trotzdem', pushStuck: 'Ventil schließt nicht: {t}° bei {s}° Soll, der Heizkörper heizt weiter. Ventilstift prüfen oder Thermostat neu kalibrieren.', boostStart: 'Boost: {t} Minuten volle Leistung', boostEnd: 'Boost vorbei', pushFrost: 'Frostgefahr: nur {t}°', failLog: 'Heizt nicht: seit 2 Stunden {t}° statt {s}°', pushFail: 'Heizkörper heizt nicht: seit 2 Stunden {t}° statt {s}°. Ventil, Batterie oder Heizung prüfen.', exercise: 'Sommer: alle Ventile kurz bewegt (gegen Festsitzen)', summer: 'Sommer', frost: 'Mindesttemperatur', num: '{t}', pushWinLong: 'Fenster seit {t} Minuten offen. Vergessen?', pushBatt: 'Batterie schwach: {n}', pushAir: '{n}: {t}', pushOff: 'Keine Verbindung zu den Thermostaten seit {t} Minuten', pushOn: 'Verbindung zu den Thermostaten wieder da', pushWeek: 'Diese Woche {t} Heizstunden ({p} gegenüber der Vorwoche). Am meisten: {n}.', pushWeekPow: 'Diese Woche {t} Heizstunden ({p} gegenüber der Vorwoche). Am meisten: {n}. Strom der Geräte (gemessen und geschätzt): {k} kWh in 7 Tagen, etwa {e} €.', pushWeekT: 'Heizung: Wochenbericht', pushTest: 'Test: Benachrichtigungen funktionieren.', heat: 'Heizung', mould: 'Schimmelgefahr, {t}% Luftfeuchte. Jetzt lüften.', ecoApplied: 'Spar-Zeitplan übernommen (geschätzt {t}% weniger Heizbedarf)', presHome: 'Jemand ist zu Hause ({u}): Zeitplan läuft', presAway: 'Niemand zu Hause: alle Räume höchstens {t}°', presVac: 'Seit einem Tag niemand da: Urlaubsmodus, höchstens {t}°', autoAway: 'Niemand da', device: 'Gerät an', vacation: 'Urlaub', winOpen: 'Offenes Fenster erkannt (Temperatur {t}° gefallen): Heizkörper aus', winClosed: 'Fenster zu: Heizkörper wieder an', winLong: 'Fenster scheint seit {t} Minuten offen: Heizkörper wieder an, bitte Fenster prüfen', winUser: 'Als geschlossen markiert', ventStart: 'Lüften {t} Minuten: Heizkörper aus', ventEnd: 'Lüften beendet, Heizkörper wieder an', over: 'Manuelle Änderung beendet, Zeitplan läuft wieder', manual: 'Von Hand auf {t}° gestellt, gilt bis zur nächsten Änderung im Zeitplan', plan: 'Zeitplan', coming: 'Gleich kommt jemand heim', calAway: 'Unterwegs (Kalender)', early: 'Vorheizen', away: 'Abwesend', err: 'Fehler beim Setzen: {t}', user: '{u} hat {t}° eingestellt' },
  en: { outside: 'Changed outside Home (tado app, thermostat, Apple Home or Alexa): {p}° -> {t}°, kept until {u}', outsideOff: 'Switched off outside Home (tado app, thermostat, Apple Home or Alexa), was {p}°, kept until {u}', guardOn: 'Valve guard: valve open at {t}° (set {s}°), room off until it has cooled down', guardEnd: 'Valve guard: {t}°, room back on its plan', netatmoImported: 'Schedule taken over from the Netatmo app: {r}', quiet: 'Night quiet', quietCold: 'Night quiet, room too cool', pauseStart: 'Heating pause {h} h: heating off, below {f}° Home heats again', pauseAll: 'Heating pause in the whole house {h} h: heating off, below {f}° Home heats again', pauseEnd: 'Heating pause finished, heating back to plan', pauseCold: 'Heating pause ended: room only {t}°, heating back on', tadoExported: 'Schedule copied into the tado app: {r}', shadeDown: 'Heat protection: {n} blinds lowered (up to {t}° today)', shadeUp: 'Heat protection: {n} blinds up again', dayHomeOn: 'At home today: the day is heated like a weekend day', dayHomeOff: 'At home today ended: back to the workday plan', mouldWall: 'Mould risk on cold walls: {hum} % humidity, the outer wall is only about {wall}°. Air the room for 5 minutes now (window wide open), then close it.', mouldWallWarm: 'Mould risk on cold walls: {hum} % humidity, the outer wall is only about {wall}°. Airing hardly helps right now (humid outside): keep the room warm, not below 18°.', learnDone: 'Schedule adjusted: from {h} {t}° (learned from your changes)', hl_slow: 'Heats clearly slower than usual (about {p} % slower in the same weather). Bleed the radiator; if that does not help, check the valve pin.', hl_frozen: 'The thermostat has reported exactly {t}° for 12 hours although the heating ran. Take the batteries out briefly and put them back.', hl_silent: 'No reading from this thermostat for {h} hours. Check the batteries and the radio connection.', hl_apart: 'Two thermostats in the same room differ by {d}°. One may be in the sun, at the radiator or behind a curtain.', tadoImported: 'Schedule taken over from the tado app: {r}', tankT: 'Heating oil', tankLow: 'The heating oil lasts about {d} more days (now around {l} litres in the tank). Time to order.', coolLog: 'Cooling fast: {t}° in {m} minutes (door or window open?)', pushCool: 'Cooling fast: {t}° lower in {m} minutes. Door or window open? The heating stays as it is.', awayHold: 'Nobody home: lowered to {t}°', awayBack: 'Someone is home again: back to its own plan', alarmLeak: 'Water detected: {n}', logMatterPair: 'Matter device connected', alarmSmoke: 'Smoke detected: {n}', alarmCo: 'Carbon monoxide detected: {n}', alarmGas: 'Gas detected: {n}. Open the windows, no switches and no flames, leave the house, call 112', pushThingOff: '{n} has not been reachable for 10 minutes', thingOn: '{n} reachable again', thingOff: '{n} not reachable', cheap: 'Power cheap right now: storing heat', dear: 'Power expensive right now: a little less', geoAway: 'Everyone out (location, last {n}): lowered', geoHome: '{n} is coming home (location): schedule back to normal', balT: 'Balance check', balP: 'How fast each radiator warms its room, compared with the room’s heat loss and the rest of the home (last 30 days).', balRoom: 'Room', balRel: 'Supply vs. average', balVerdict: 'Result', bal_low: 'undersupplied: raise the valve presetting, bleed the radiator', bal_high: 'oversupplied: lower the valve presetting', bal_ok: 'fine', bal_curveDown: 'Every room warms very fast: the flow temperature (heating curve) can probably go 1-2 steps lower.', bal_curveUp: 'Every room warms slowly: the flow temperature (heating curve) is probably too low.', bal_curveOk: 'The heating curve fits the measured warm-up times.', balNote: 'Software analysis of measured data, not a certified hydraulic balancing (method A/B). Meant as a basis for the installer (e.g. the heating check and optimisation under the German Building Modernisation Act, GModG).', balPrint: 'Print / save as PDF', winContact: 'Window open ({n}): heating off', stuckLog: 'Valve does not close: {t}° at {s}° set, still heating', pushStuck: 'Valve does not close: {t}° at {s}° set, the radiator keeps heating. Check the valve pin or recalibrate the thermostat.', boostStart: 'Boost: {t} minutes full power', boostEnd: 'Boost over', pushFrost: 'Frost risk: only {t}°', failLog: 'Not heating: {t}° instead of {s}° for 2 hours', pushFail: 'Radiator is not heating: {t}° instead of {s}° for 2 hours. Check the valve, battery or boiler.', exercise: 'Summer: all valves moved briefly (against sticking)', summer: 'Summer', frost: 'Minimum temperature', num: '{t}', pushWinLong: 'Window open for {t} minutes. Forgotten?', pushBatt: 'Battery low: {n}', pushAir: '{n}: {t}', pushOff: 'No connection to the thermostats for {t} minutes', pushOn: 'Connection to the thermostats is back', pushWeek: 'This week {t} heating hours ({p} compared with last week). Most: {n}.', pushWeekPow: 'This week {t} heating hours ({p} compared with last week). Most: {n}. Electricity of the devices (measured and estimated): {k} kWh in 7 days, about €{e}.', pushWeekT: 'Heating: weekly report', pushTest: 'Test: notifications work.', heat: 'Heating', mould: 'Mould risk, {t}% humidity. Air the room now.', ecoApplied: 'Eco schedule applied (estimated {t}% less heat demand)', presHome: 'Someone is home ({u}): schedule runs', presAway: 'Nobody home: all rooms at most {t}°', presVac: 'Nobody home for a day: vacation mode, at most {t}°', autoAway: 'Nobody home', device: 'Device on', vacation: 'Vacation', winOpen: 'Open window detected (temperature fell {t}°): radiator off', winClosed: 'Window closed: radiator back on', winLong: 'Window seems open for {t} minutes: radiator switched back on, please check the window', winUser: 'Marked as closed', ventStart: 'Airing for {t} minutes: radiator off', ventEnd: 'Airing finished, radiator back on', over: 'Manual change ended, schedule resumes', manual: 'Set by hand to {t}°, kept until the next change in the schedule', plan: 'Schedule', coming: 'Someone is coming home soon', calAway: 'Out (calendar)', early: 'Preheating', away: 'Away', err: 'Could not set: {t}', user: '{u} set {t}°' },
  ro: { outside: 'Schimbat din afara Home (aplicatia tado, termostat, Apple Home sau Alexa): {p}° -> {t}°, pastrat pana la {u}', outsideOff: 'Oprit din afara Home (aplicatia tado, termostat, Apple Home sau Alexa), era {p}°, pastrat pana la {u}', guardOn: 'Paza ventilului: ventil deschis la {t}° (setat {s}°), camera oprita pana se raceste', guardEnd: 'Paza ventilului: {t}°, camera din nou dupa program', netatmoImported: 'Program preluat din aplicatia Netatmo: {r}', quiet: 'Liniste noaptea', quietCold: 'Liniste noaptea, camera prea rece', pauseStart: 'Pauza de incalzire {h} h: incalzirea oprita, sub {f}° Home incalzeste din nou', pauseAll: 'Pauza de incalzire in toata casa {h} h: incalzirea oprita, sub {f}° Home incalzeste din nou', pauseEnd: 'Pauza de incalzire terminata, incalzirea revine la program', pauseCold: 'Pauza de incalzire oprita: in camera doar {t}°, incalzirea pornita din nou', tadoExported: 'Program copiat in aplicatia tado: {r}', shadeDown: 'Protectie la caldura: {n} jaluzele coborate (azi pana la {t}°)', shadeUp: 'Protectie la caldura: {n} jaluzele ridicate la loc', dayHomeOn: 'Azi acasa: ziua e incalzita ca o zi de weekend', dayHomeOff: 'Azi acasa oprit: inapoi la programul de lucru', mouldWall: 'Risc de mucegai pe peretii reci: umiditate {hum} %, peretele exterior are doar cam {wall}°. Aeriseste acum 5 minute (geamul larg deschis), apoi inchide.', mouldWallWarm: 'Risc de mucegai pe peretii reci: umiditate {hum} %, peretele exterior are doar cam {wall}°. Aerisirea nu ajuta acum (afara e umed): tine camera calda, nu sub 18°.', learnDone: 'Program schimbat: de la {h} {t}° (invatat din schimbarile tale)', hl_slow: 'Incalzeste mult mai incet decat de obicei (cam {p} % mai incet la aceeasi vreme). Aeriseste caloriferul; daca nu ajuta, verifica tija ventilului.', hl_frozen: 'Termostatul arata de 12 ore exact {t}°, desi s-a incalzit. Scoate bateriile putin si pune-le la loc.', hl_silent: 'De {h} ore nicio masuratoare de la acest termostat. Verifica bateriile si legatura radio.', hl_apart: 'Doua termostate din aceeasi camera arata {d}° diferenta. Unul poate e in soare, langa calorifer sau dupa perdea.', tadoImported: 'Programul preluat din aplicatia tado: {r}', tankT: 'Motorina', tankLow: 'Motorina mai ajunge cam {d} zile (acum in jur de {l} litri in rezervor). E timpul sa comanzi.', coolLog: 'Se raceste repede: {t}° in {m} minute (usa sau geamul deschis?)', pushCool: 'Se raceste repede: cu {t}° mai putin in {m} minute. Usa sau geamul e deschis? Caldura ramane cum e.', awayHold: 'Nimeni acasa: coborat la {t}°', awayBack: 'E cineva acasa: inapoi la programul propriu', alarmLeak: 'Apa detectata: {n}', logMatterPair: 'Aparat Matter conectat', alarmSmoke: 'Fum detectat: {n}', alarmCo: 'Monoxid de carbon detectat: {n}', alarmGas: 'Gaz detectat: {n}. Deschide geamurile, nu atinge intrerupatoare si nu aprinde foc, iesi din casa, suna la 112', pushThingOff: '{n} nu raspunde de 10 minute', thingOn: '{n} raspunde din nou', thingOff: '{n} nu raspunde', cheap: 'Curent ieftin acum: stocheaza caldura', dear: 'Curent scump acum: putin mai putin', geoAway: 'Toti plecati (locatie, ultimul {n}): temperatura coborata', geoHome: '{n} vine acasa (locatie): programul revine la normal', balT: 'Abgleich-Check (echilibrare)', balP: 'Cat de repede incalzeste fiecare calorifer camera lui, comparat cu pierderile camerei si cu restul locuintei (ultimele 30 de zile).', balRoom: 'Camera', balRel: 'Alimentare fata de medie', balVerdict: 'Rezultat', bal_low: 'subalimentat: mareste presetarea ventilului, aeriseste caloriferul', bal_high: 'supraalimentat: micsoreaza presetarea ventilului', bal_ok: 'in regula', bal_curveDown: 'Toate camerele se incalzesc foarte repede: temperatura pe tur (curba de incalzire) poate scadea probabil 1-2 trepte.', bal_curveUp: 'Toate camerele se incalzesc greu: temperatura pe tur (curba de incalzire) e probabil prea mica.', bal_curveOk: 'Curba de incalzire se potriveste cu timpii de incalzire masurati.', balNote: 'Analiza software din date masurate, nu o echilibrare hidraulica certificata (metoda A/B). E gandita ca baza pentru instalator (de ex. verificarea si optimizarea incalzirii dupa legea germana GModG).', balPrint: 'Printeaza / salveaza PDF', winContact: 'Geam deschis ({n}): incalzirea oprita', stuckLog: 'Ventilul nu inchide: {t}° la {s}° setat, tot incalzeste', pushStuck: 'Ventilul nu inchide: {t}° la {s}° setat, caloriferul tot incalzeste. Verifica pinul ventilului sau recalibreaza termostatul.', boostStart: 'Boost: {t} minute la maxim', boostEnd: 'Boost terminat', pushFrost: 'Risc de inghet: doar {t}°', failLog: 'Nu incalzeste: de 2 ore {t}° in loc de {s}°', pushFail: 'Caloriferul nu incalzeste: de 2 ore {t}° in loc de {s}°. Verifica ventilul, bateria sau centrala.', exercise: 'Vara: toate ventilele miscate scurt (contra blocarii)', summer: 'Vara', frost: 'Temperatura minima', num: '{t}', pushWinLong: 'Geamul e deschis de {t} minute. L-ai uitat?', pushBatt: 'Baterie slaba: {n}', pushAir: '{n}: {t}', pushOff: 'Nicio legatura cu termostatele de {t} minute', pushOn: 'Legatura cu termostatele a revenit', pushWeek: 'Saptamana asta {t} ore de incalzire ({p} fata de saptamana trecuta). Cel mai mult: {n}.', pushWeekPow: 'Saptamana asta {t} ore de incalzire ({p} fata de saptamana trecuta). Cel mai mult: {n}. Curentul aparatelor (masurat si estimat): {k} kWh in 7 zile, cam {e} €.', pushWeekT: 'Incalzire: raport saptamanal', pushTest: 'Test: notificarile merg.', heat: 'Incalzire', mould: 'Risc de mucegai, umiditate {t}%. Aeriseste acum.', ecoApplied: 'Programul economic aplicat (estimat {t}% mai putina caldura)', presHome: 'E cineva acasa ({u}): merge programul', presAway: 'Nimeni acasa: toate camerele maxim {t}°', presVac: 'De o zi nimeni acasa: mod vacanta, maxim {t}°', autoAway: 'Nimeni acasa', device: 'Aparat pornit', vacation: 'Vacanta', winOpen: 'Geam deschis detectat (temperatura a scazut cu {t}°): calorifer oprit', winClosed: 'Geam inchis: caloriferul revine', winLong: 'Geamul pare deschis de {t} minute: caloriferul a fost repornit, verifica geamul', winUser: 'Marcat ca inchis', ventStart: 'Aerisire {t} minute: calorifer oprit', ventEnd: 'Aerisire terminata, caloriferul revine', over: 'Modificarea manuala s-a terminat, revine programul', manual: 'Setat manual la {t}°, pastrat pana la urmatoarea schimbare din program', plan: 'Program', coming: 'Vine cineva acasa curand', calAway: 'Plecat (calendar)', early: 'Pornire anticipata', away: 'Plecati', err: 'Eroare la setare: {t}', user: '{u} a setat {t}°' },
};
// features from the comparison with other apps (heating check, tenant mode, oil orders, year on year, mould levels,
// bedtime, two controllers fighting): app/plus.js; its texts join the table above
const plus = require('./plus').create({ db: { prepare: (...a) => db.prepare(...a) }, getS: (...a) => getS(...a), setS: (...a) => setS(...a), notify: (...a) => notify(...a), note: (...a) => note(...a), TK: (...a) => TK(...a),
  roomName: a => roomName(a), live: null, planFor: (...a) => planFor(...a), dayType: d => dayType(d), tankForecast: () => tankForecast(), meterNow: () => meterNow(), esat: x => esat(x), onceEvery: (...a) => onceEvery(...a), KWH_PER_L: prices.KWH_PER_L });
for (const lg of ['de', 'en', 'ro']) Object.assign(MSG[lg], require('./plus').MSG[lg], require('./energyrules').MSG[lg]);
// electricity rules: solar surplus, cheap hours, SG-Ready heat pump, evcc, § 14a module 3 (app/energyrules.js)
const erules = require('./energyrules').create({ getS: (...a) => getS(...a), setS: (...a) => setS(...a), note: (...a) => note(...a), TK: (...a) => TK(...a), deviceItems: () => deviceItems(), thingAct: (...a) => thingAct(...a), dynNow: t => dynNow(t),
  fetchJson: async u => { const r = await require('./things/http.js').req(u, { timeout: 5000 }); if (r.status !== 200) throw new Error('HTTP ' + r.status); return JSON.parse(r.buf.toString()); } });
// "Wenn-Dann" rules and scenes (app/automate.js): devices and rooms ('r:<aid>') in one rule language
for (const lg of ['de', 'en', 'ro']) Object.assign(MSG[lg], require('./automate').MSG[lg]);
let itemsCache = { at: 0, list: [] };
async function autoItems() {
  if (Date.now() - itemsCache.at > 25000) { let list = []; try { list = await deviceItems(); } catch {} itemsCache = { at: Date.now(), list }; }
  let rooms = []; try { rooms = roomsView().map(r => ({ id: 'r:' + r.aid, kind: 'room', name: r.name, values: { temp: r.temp, hum: r.humidity, target: r.target, window: !!r.window, heating: !!r.heating } })); } catch {}
  let casa = [];   // owner's house: lights and the purifier live in the house engine
  if (CASA_URL && !PUBLIC_DEMO) { if (Date.now() - (itemsCache.casaAt || 0) > 25000) { try { const r = await fetch(CASA_URL + '/things', { signal: AbortSignal.timeout(5000) }); if (r.ok) itemsCache.casa = (await r.json()).things.filter(x => ['light', 'purifier', 'pc', 'tv', 'guest'].includes(x.kind)).map(x => ({ id: 'c:' + x.id, kind: x.kind, name: x.name, ...(x.stateUnknown ? { unknown: true } : {}), offline: x.reachable === false || x.online === false, ...(x.canOff != null ? { canOn: !!x.canOn, canOff: !!x.canOff } : {}), values: x.kind === 'light' ? { on: !!x.on, ...(x.dim ? { brightness: x.level ?? null } : {}) } : { on: !!x.on, ...(x.idleMin != null ? { idleMin: x.idleMin, cpu: x.cpu ?? null } : {}) } })); } catch {} itemsCache.casaAt = Date.now(); } casa = itemsCache.casa || []; }
  return itemsCache.list.concat(casa, rooms);
}
async function casaAct(id, prop, v) {
  const body = { id: id.slice(2) }; if (prop === 'on') body.on = !!v; else if (prop === 'brightness') body.level = Math.round(v); else throw new Error('prop');
  const r = await fetch(CASA_URL + '/things/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'HTTP ' + r.status); }
}
async function roomSet(id, temp, who) {
  const aid = String(id).slice(2); if (!live.zones.some(z => z.aid === aid)) throw new Error('room');
  const t = clampRoom(aid, Math.round(Math.max(5, Math.min(25, Number(temp))) * 2) / 2);
  if (HEAT_VIA) { await heatVia(aid, 'set', t, who); note(aid, TK('user', { u: who, t: Number(t) })); return; }
  if (READONLY) throw new Error('readonly');
  await manualSet(aid, t, who);
}
function autosPresence() { const p = presState(); if (HEAT_VIA && CASA_URL && houseOn() && house.presence) return house.presence.mode === 'away' ? 'away' : 'home'; if (getS('away', null) && (!getS('away').until || Date.now() < getS('away').until)) return 'away'; return p ? (p.state === 'home' ? 'home' : 'away') : null; }
const autos = require('./automate').create({ getS: (...a) => getS(...a), setS: (...a) => setS(...a), items: () => autoItems(),
  http: async a => { const r = await require('./things/http').req(a.url, { method: a.method, body: a.method === 'POST' && a.body ? a.body : undefined, headers: a.method === 'POST' && a.body ? { 'Content-Type': /^\s*[[{]/.test(a.body) ? 'application/json' : 'text/plain' } : {}, timeout: 8000 }); if (r.status >= 400) throw new Error('HTTP ' + r.status); },
  act: async (id, prop, v) => { if (id.startsWith('c:')) { if (!CASA_URL) throw new Error('thing'); await casaAct(id, prop, v); itemsCache.casaAt = 0; return; } await thingAct(id, prop, v); itemsCache.at = 0; }, roomSet: (...a) => roomSet(...a),
  push: (title, text) => notify('auto', title, text, 'auto' + title), note: msg => note(null, msg), TK: (...a) => TK(...a),
  presence: () => autosPresence(),
  sun: () => { const w = getS('weather', null); if (!w || w.sunrise == null || w.sunset == null) return null; const d0 = new Date().setHours(0, 0, 0, 0); return new Date(w.sunrise).setHours(0, 0, 0, 0) === d0 ? { rise: w.sunrise, set: w.sunset } : { rise: w.sunrise + 86400000 * Math.round((d0 - new Date(w.sunrise).setHours(0, 0, 0, 0)) / 86400000), set: w.sunset + 86400000 * Math.round((d0 - new Date(w.sunset).setHours(0, 0, 0, 0)) / 86400000) }; },
  price: t => { const d = dynNow(t); if (d) return d.level; try { if (erules.cheapNow(new Date(t))) return 'cheap'; if (erules.dearNow(new Date(t))) return 'dear'; } catch {} return null; } });
// per-device "nobody at home" choices (app/awaydev.js): message / switch off (and on again) / always on
for (const lg of ['de', 'en', 'ro']) Object.assign(MSG[lg], require('./awaydev').MSG[lg]);
// DNS filter for the whole house (ads, tracking, malware; encrypted upstream). Off until switched on; never hosted/demo.
Object.assign(MSG.de, { dnsOn: 'DNS-Filter eingeschaltet', dnsOff: 'DNS-Filter ausgeschaltet' }); Object.assign(MSG.en, { dnsOn: 'DNS filter switched on', dnsOff: 'DNS filter switched off' }); Object.assign(MSG.ro, { dnsOn: 'Filtrul DNS pornit', dnsOff: 'Filtrul DNS oprit' });
const dnsf = require('./dns').create({ dataDir: DATA, getS: (k, d) => getS(k, d), setS: (k, v) => setS(k, v), note: k => note(null, TK(k)) });
const awayDev = require('./awaydev').create({ getS: (k, d) => getS(k, d), setS: (k, v) => setS(k, v), items: () => autoItems(), TK: (...a) => TK(...a),
  act: (id, prop, v) => awayAct(id, prop, v), presence: () => autosPresence(), push: (title, text) => notify('auto', title, text, 'away' + text), note: msg => note(null, msg),
  label: x => x.id.startsWith('c:') ? require('../public/casa-i18n.js').casaName(x.name, getS('lang', 'de')) : x.kind === 'room' ? require('../public/rooms-i18n.js').roomTr(x.name, getS('lang', 'de')) : x.name });
async function awayAct(id, prop, v) { if (id.startsWith('c:')) { if (!CASA_URL) throw new Error('thing'); await casaAct(id, prop, v); itemsCache.casaAt = 0; return; } await thingAct(id, prop, v); itemsCache.at = 0; }
// HomeKit bridge (app/hap.js): chosen devices and rooms in Apple Home / Siri; off until the user switches it on
Object.assign(MSG.de, { dbHealed: 'Die Datenbank war beschädigt. Home hat die Sicherung {f} zurückgespielt, der beschädigte Stand liegt als {k} im Datenordner.' });
Object.assign(MSG.en, { dbHealed: 'The database was damaged. Home restored the backup {f}; the damaged state is kept as {k} in the data folder.' });
Object.assign(MSG.ro, { dbHealed: 'Baza de date era stricata. Home a pus inapoi backup-ul {f}; starea stricata ramane ca {k} in folderul de date.' });
Object.assign(MSG.de, { qrLogged: '{n} hat ein Gerät per QR angemeldet ({d})' }); Object.assign(MSG.en, { qrLogged: '{n} signed in a device by QR ({d})' }); Object.assign(MSG.ro, { qrLogged: '{n} a logat un dispozitiv prin QR ({d})' });
for (const lg of ['de', 'en', 'ro']) Object.assign(MSG[lg], { de: { hkbPaired: 'Apple Home verbunden', hkbUnpaired: 'Apple Home getrennt' }, en: { hkbPaired: 'Apple Home connected', hkbUnpaired: 'Apple Home disconnected' }, ro: { hkbPaired: 'Apple Home conectat', hkbUnpaired: 'Apple Home deconectat' } }[lg]);
const hkb = require('./hap').create({ opts: () => hkMock ? { noMdns: true, host: '127.0.0.1', port: 0 } : process.env.HAP_MDNS === 'off' ? { noMdns: true } : {}, getS: (k, d) => getS(k, d), setS: (k, v) => setS(k, v), items: () => autoItems(), log: m => console.error(m),
  label: x => x.kind === 'room' ? require('../public/rooms-i18n.js').roomTr(x.name, getS('lang', 'de')) : x.name,
  note: k => note(null, TK(k === 'paired' ? 'hkbPaired' : 'hkbUnpaired')),
  write: async (x, prop, v) => {
    if (x.kind === 'room') {   // Apple Home "off" = frost protection 5°, "heat" = back to the last wish (else 20°)
      if (prop === 'mode') { const last = getS('hkbLast', {}) || {}; return roomSet(x.id, v ? (last[x.id] || 20) : 5, 'Apple Home'); }
      const t = Math.round(Number(v) * 2) / 2; if (t > 5) setS('hkbLast', { ...(getS('hkbLast', {}) || {}), [x.id]: t }); return roomSet(x.id, t, 'Apple Home');
    }
    if (x.id.startsWith('c:')) { if (!CASA_URL) throw new Error('thing'); await casaAct(x.id, prop, v); itemsCache.casaAt = 0; return; }
    await thingAct(x.id, prop, v); itemsCache.at = 0;
  } });
// history of every device value + energy per device (app/history.js)
const hist = require('./history').create({ db: { prepare: (...a) => db.prepare(...a), exec: (...a) => db.exec(...a) }, items: () => autoItems(), getS: (...a) => getS(...a), setS: (...a) => setS(...a) });
const powerCt = () => { const v = Number(getS('powerCt', null)); if (v > 0 && v < 200) return v; const p = prices.standard(getS('priceFeed', null)).prices.power; return p ? Math.round(p * 1000) / 10 : null; };
const deg = v => getS('lang', 'de') === 'en' ? String(v) : String(v).replace('.', ',');
const T = (k, v = {}) => TL(getS('lang', 'de'), k, v);
// texts in any language: numbers get the language's decimal sign
const TL = (lg, k, v = {}) => { const M = MSG[lg] || MSG.de; const s = M[k] ?? MSG.de[k] ?? k; return s.replace(/\{(\w+)\}/g, (_, x) => typeof v[x] === 'number' ? (lg === 'en' ? String(v[x]) : String(v[x]).replace('.', ',')) : (v[x] ?? '')); };
// stored/sent texts keep the key, so each reader sees them in their own language
const TK = (k, v = {}) => '\u0001' + JSON.stringify([k, v]);
function R(msg, lg) {
  if (typeof msg !== 'string' || msg[0] !== '\u0001') return msg;
  try { const [k, v] = JSON.parse(msg.slice(1)); if (k === 'whyT') return TL(lg, v.w) + ': ' + TL(lg, 'num', { t: v.t }) + '°'; return TL(lg, k, v); } catch { return ''; }
}
if (!getS('installedAt')) setS('installedAt', Date.now());
// free and open source for everyone since 0.33: every function, no trial, no licence key
const lic = () => PUBLIC_DEMO ? { plan: 'open', licensed: true, open: true, demo: true } : { plan: 'open', licensed: true, open: true };
const FAMILY_MAX = 10;   // other people's logins in one home
// support chat with the developer in the Home portal (free Home account; messages reach the owner on Telegram)
const SUPPORT_URL = process.env.SUPPORT_URL === 'off' ? null : process.env.SUPPORT_URL || 'https://home.jurma.site/konto#support';   // Home's own support chat (portal)
const CLOUD_URL = (process.env.CLOUD_URL || 'https://home.jurma.site').replace(/\/$/, '');
// remote access is offered once the portal is public at home.jurma.site (docs/cloud-plan.md stage 4); until then only with CLOUD_URL/CLOUD=on
// the portal link plus the 'mail me if Home is unreachable' choice (0.98.0), sent with every relay call
const cloudCfg = () => { const c = getS('cloud', null); return c && { ...c, alert: !!getS('fsAlert', false) }; };
const CLOUD_ON = process.env.CLOUD !== 'off';   // portal public at home.jurma.site since 2026-12-10
// ── push notifications to the family's phones ──
const pushLib = require('./push');
const PUSH_SUBJECT = process.env.PUSH_SUBJECT || 'https://heizlokal.de';
const TOPICS = ['window', 'battery', 'air', 'device', 'things', 'presence', 'report', 'hand'];   // hand: temperature changed outside Home (2026-12-18)   // + 'alarm' (water, smoke, CO): always sent
const vapid = () => getS('vapid') || (setS('vapid', pushLib.vapidKeys()), getS('vapid'));
const roomName = aid => { const r = aid && db.prepare('SELECT COALESCE(r.name, z.name) n FROM zones z LEFT JOIN rooms r ON r.id = z.room_id WHERE z.aid=?').get(String(aid)); return r ? r.n : T('heat'); };
// push to one account's phones only (password reset code); title/body as {de,en,ro}
async function pushUser(uid, title, body) {
  let n = 0;
  for (const s of db.prepare('SELECT * FROM push_subs WHERE user_id=?').all(uid)) {
    const lg = s.lang || getS('lang', 'de');
    try { const code = await pushLib.send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: title[lg] || title.de, body: body[lg] || body.de, tag: 'forgot', url: '/' }), vapid(), PUSH_SUBJECT); if (code < 300) n++; } catch (e) { console.error('push', e.message); }
  }
  return n;
}
async function notify(topic, title, body, tag) {
  if (PUBLIC_DEMO) return 0;
  let n = 0;
  for (const s of db.prepare('SELECT * FROM push_subs').all()) {
    const topics = JSON.parse(s.topics || '[]'); if (topic !== 'test' && topic !== 'alarm' && topic !== 'auto' && !topics.includes(topic)) continue;   // 'auto': a message the user wrote into a rule
    try {
      const lg = s.lang || getS('lang', 'de');
      const code = await pushLib.send({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title: roomTr(R(title, lg), lg), body: roomTr(R(body, lg), lg), tag: tag || topic, url: '/' }), vapid(), PUSH_SUBJECT);
      if (code === 404 || code === 410) db.prepare('DELETE FROM push_subs WHERE endpoint=?').run(s.endpoint); else if (code < 300) n++;
      else console.error('push', code);
    } catch (e) { console.error('push', e.message); }
  }
  return n;
}
const snapCache = new Map();   // thing id -> last picture (several viewers share one camera request)
// device status every 2 minutes, log line when one goes offline / comes back
async function thingsTick() {
  for (const r of db.prepare('SELECT * FROM things').all()) {
    const K = things.KINDS[r.kind]; if (!K) continue;
    let s; try { s = { ...(await (K.check || K.poll)(JSON.parse(r.cfg || '{}'))), error: null }; } catch (e) { s = { ok: false, error: String(e.message).slice(0, 120) }; }
    const was = JSON.parse(r.state || 'null');
    if (was && was.ok !== s.ok) note(null, TK(s.ok ? 'thingOn' : 'thingOff', { n: r.name }));
    s.offSince = s.ok ? null : (was && was.ok === false && was.offSince) || Date.now();
    if (!s.ok && Date.now() - s.offSince >= 10 * 60000 && !(was && was.offSent)) { s.offSent = true; notify('things', r.name, TK('pushThingOff', { n: r.name }), 'thing' + r.id); } else if (!s.ok && was && was.offSent) s.offSent = true;
    db.prepare('UPDATE things SET state=?, at=? WHERE id=?').run(JSON.stringify(s), Date.now(), r.id);
  }
}
// water, smoke and CO sensors of every connected system: push at once (again after 30 min if still on)
async function deviceItems() {
  let out = [];
  if (hkMock && hkMock.things) out = hkMock.things().map(x => ({ ...x, id: 'h:' + x.key }));
  else if (DRV.homekit) { try { out = (await DRV.homekit.things()).things.map(x => ({ ...x, id: 'h:' + x.key })); } catch {} }
  for (const r of db.prepare('SELECT * FROM things').all()) { const K = things.KINDS[r.kind]; if (!K || !K.multi) continue; try { out = out.concat((await K.items(JSON.parse(r.cfg || '{}'))).map(x => ({ ...x, id: `d:${r.id}:${x.key}`, ...(K.single && r.name ? { name: r.name } : {}) }))); } catch {} }
  if (DRV.fritz && DRV.fritz.things) { try { out = out.concat((await DRV.fritz.things()).map(x => ({ ...x, id: 'f:' + x.key }))); } catch {} }
  for (const n of Object.keys(EXT)) if (DRV[n]) { try { out = out.concat((await DRV[n].things()).map(x => ({ ...x, id: EXT[n].pfx + ':' + x.key }))); } catch {} }
  if (DRV.zigbee && DRV.zigbee.things) { try { out = out.concat((await DRV.zigbee.things()).map(x => ({ ...x, id: 'z:' + x.key }))); } catch {} }
  if (DRV.matter) { try { out = out.concat((await DRV.matter.things()).map(x => ({ ...x, id: 'm:' + x.key }))); } catch {} }
  return out;
}
let matterJob = null;   // Matter pairing in progress / last result
const alarmOn = x => (x.kind === 'leak' && x.values.leak) ? 'alarmLeak' : (x.kind === 'smoke' && x.values.smoke) ? 'alarmSmoke' : (x.kind === 'co' && x.values.coDetected) ? 'alarmCo' : (x.kind === 'gas' && x.values.gas) ? 'alarmGas' : null;
async function alarmTick() {
  for (const x of await deviceItems()) {
    const k = alarmOn(x); if (!k) continue;
    if (onceEvery('alarm' + x.id, 30 * 60000)) { note(null, TK(k, { n: x.name })); await notify('alarm', TK(k, { n: x.name }), TK(k, { n: x.name }), 'alarm' + x.id); }
  }
}
const once = new Map();   // key -> time of the last message, against repeats
const onceEvery = (key, ms) => { const l = once.get(key) || 0; if (Date.now() - l < ms) return false; once.set(key, Date.now()); return true; };
const note = (aid, msg) => { db.prepare('INSERT INTO log VALUES (?,?,?)').run(Date.now(), aid, msg); };

// ── drivers: every thermostat gets the id "<driver>:<device id>", e.g. "homekit:2" ──
const DRV = drivers.load({ HK_URL, MQTT_URL: process.env.MQTT_URL, Z2M_BASE: process.env.Z2M_BASE, MATTER_URL: process.env.MATTER_URL });
const fritzDrv = require('./drivers/fritz');
// more heating systems set up in the app (2026-12-13): Homematic IP via CCU, Bosch Smart Home Controller. Rooms come from
// status() like every driver; their plugs/sensors are things with the prefix below.
const EXT = { hmip: { mod: require('./drivers/hmip'), pfx: 'p', label: 'Homematic IP' }, bosch: { mod: require('./drivers/bosch'), pfx: 'b', label: 'Bosch Smart Home' } };
const EXT_P = Object.fromEntries(Object.entries(EXT).map(([n, e]) => [e.pfx, n]));
const extStart = () => { if (HK_URL === 'mock' || HOSTED) return; for (const n of Object.keys(EXT)) { const c = getS('ext_' + n, null); if (c) DRV[n] = EXT[n].mod.create(c); } };
const hkMock = DRV.mock || null;
const drvOf = id => { const i = String(id).indexOf(':'); return [DRV[String(id).slice(0, i)], String(id).slice(i + 1)]; };
async function setZone(id, target, mode = 1) {
  const [d, dev] = drvOf(id); if (!d) throw new Error('unknown device');
  const off = st.off[id] || 0;   // room sensor calibration: the thermostat measures next to the hot radiator
  return d.set(dev, target == null ? target : Math.max(5, Math.min(30, target + off)), mode);
}
// ── room sensors: a separate thermometer in the room and window/door contacts (Zigbee) ──
const roomSens = rid => ({ temp: null, contacts: [], ...(((getS('roomSensors', {}) || {})[rid]) || {}) });
const SENS_FRESH = 2 * 3600000;
function applySensors(zones, sensors) {
  const byId = Object.fromEntries(sensors.map(x => [x.id, x]));
  for (const z of zones) {
    const zr = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(z.aid); if (!zr || !zr.room_id) continue;
    const rs = roomSens(zr.room_id); const sn = rs.temp && byId[rs.temp];
    if (st.off[z.aid] && z.target != null) z.target = Math.round((z.target - st.off[z.aid]) * 2) / 2;   // show what the user set, not the corrected value
    if (sn && sn.temp != null && Date.now() - (sn.at || 0) < SENS_FRESH) { z.trvTemp = z.temp; z.temp = sn.temp; z.sensor = sn.name; if (sn.hum != null && z.humidity == null) z.humidity = sn.hum; }
  }
}
// keep thermostats calibrated to the room sensor: external input where the model has one, otherwise an offset on the setpoint
async function calTick() {
  if (READONLY) return;
  for (const z of live.zones) {
    const [d, dev] = drvOf(z.aid);
    if (z.trvTemp == null || z.temp == null) { if (st.off[z.aid]) { const o = st.off[z.aid]; delete st.off[z.aid]; if (z.target != null) try { await setZone(z.aid, z.target, z.mode || 1); } catch {} } continue; }
    const caps = d && d.caps ? d.caps(dev) : {};
    if (caps.ext) { const e = st.ext[z.aid]; if (!e || Math.abs(e.t - z.temp) >= 0.2 || Date.now() - e.at > 10 * 60000) { try { await d.extTemp(dev, z.temp); st.ext[z.aid] = { t: z.temp, at: Date.now() }; } catch {} } continue; }
    const want = Math.max(-5, Math.min(5, Math.round((z.trvTemp - z.temp) * 2) / 2)); const cur = st.off[z.aid] || 0;
    if (Math.abs(want - cur) >= 0.5 && z.target != null && z.mode !== 0) { st.off[z.aid] = want; try { await setZone(z.aid, z.target, z.mode || 1); } catch {} }
  }
}
const main = () => DRV.homekit || DRV.mock || DRV.zigbee;        // the driver the setup wizard pairs with (more drivers: Zigbee, Matter)
const live = { at: 0, ok: false, zones: [], sensors: [], error: null, paired: false };
// battery: 'low', 'ok' or null = the thermostat does not tell. tado over HomeKit never does; there the house engine's
// tado account fills it in by serial number (the name the bridge gives ends in it).
function battOf(z) { return z.batteryLow === 1 || z.batteryLow === true ? 'low' : z.battery != null || z.batteryLow === 0 || z.batteryLow === false ? 'ok' : null; }
function battFromHouse(zones, B = house && Date.now() - houseAt < 26 * 3600000 ? house.batt : null) {
  if (!B) return;
  for (const z of zones) if (z.battery == null && z.batteryLow == null) { const m = /\b[A-Z]{2}\d{6,}\b/.exec(z.name || ''); const b = m && B[m[0]]; if (b) z.batteryLow = b.low ? 1 : 0; }
}
// window on the room tile: 'open' = heating off for it, 'maybe' = the room cooled fast (window or door). The house engine watches
// the windows in its house (by serial number, at most 5 min old); without one Home's own detection below.
function openOf(z, w, mb, E = house && Date.now() - houseAt < 5 * 60000 ? house.open : null) {
  if (w) return { state: w.restored ? 'maybe' : 'open', since: w.since };
  const m = /\b[A-Z]{2}\d{6,}\b/.exec(z.name || ''), e = E && m && E[m[0]];
  if (e && (e.state === 'open' || e.state === 'maybe')) return { state: e.state, since: e.since };
  return mb ? { state: 'maybe', since: mb.at } : null;
}
function maybeTrack(z, now) {
  const m = st.maybe[z.aid]; if (!m) return;
  if (now - m.at >= 3600000) delete st.maybe[z.aid];   // at most an hour (slow cooling kept it up for hours)
  else if (z.temp < m.low) { m.low = z.temp; m.lowAt = now; } else if (z.temp >= m.low + 0.3 - 1e-6 || now - m.lowAt >= 30 * 60000) delete st.maybe[z.aid];
}
async function poll() {
  const zones = [], sensors = []; let ok = false, paired = false, err = null, at = 0;
  for (const [name, d] of Object.entries(DRV)) {
    try {
      const s = await d.status();
      if (s.paired) paired = true;
      if (s.error) err = s.error;
      if (s.zones) { ok = true; at = Math.max(at, s.at || Date.now()); for (const z of s.zones) zones.push({ ...z, aid: name + ':' + z.aid, driver: name, ...(z.offline === true ? { online: false } : {}) }); }   // FRITZ, Homematic, Bosch, Matter say 'offline'
      if (d.sensors) for (const x of await d.sensors()) sensors.push({ ...x, id: name + ':' + x.id });
    } catch (e) { err = e.message; }
  }
  live.paired = paired; live.error = err; live.ok = ok;
  if (ok) {
    battFromHouse(zones); applySensors(zones, sensors); live.zones = zones; live.at = at; live.sensors = sensors;
    const ins = db.prepare('INSERT OR IGNORE INTO zones (aid, name, sort) VALUES (?,?,?)');
    zones.forEach((z, i) => ins.run(z.aid, z.name, i));
    ensureRooms();
  }
}

// ── presence: the family's phones on the Wi-Fi -> away / vacation automatically ──
const presCfg = () => ({ on: true, awayAfter: 20, awayTemp: 17, vacAfter: 24, vacTemp: 15, arrive: false, ...(getS('presenceCfg', {}) || {}) });
// setting 'keepFrom' (HH:MM, empty = off): from this time on the schedule runs even when nobody is home (warm when you come back)
const keepNow = (now = new Date()) => { const k = String(presCfg().keepFrom || ''); return /^\d\d:\d\d$/.test(k) && now.getHours() * 60 + now.getMinutes() >= Number(k.slice(0, 2)) * 60 + Number(k.slice(3, 5)); };
// usual coming-home time (owner 2026-12-11): every return after at least 2 h away is kept 6 weeks. Same weekday first,
// else the same kind of day; at least 3 returns that lie close together (middle half within 90 min) -> the median.
function arriveLog(at = Date.now(), awayFor = 0) {
  if (awayFor < 2 * 3600000) return; const d = new Date(at);
  const L = (getS('arrivals', []) || []).filter(x => at - x.at < 42 * 86400000); L.push({ at, dow: d.getDay(), min: d.getHours() * 60 + d.getMinutes(), day: dayType(d) }); setS('arrivals', L.slice(-300));
}
function usualArrival(d = new Date()) {
  const L = getS('arrivals', []) || []; const pick = l => { if (l.length < 3) return null; const ms = l.map(x => x.min).sort((a, b) => a - b); const q1 = ms[Math.floor(ms.length / 4)], q3 = ms[Math.floor(ms.length * 3 / 4)]; return q3 - q1 <= 90 ? { min: ms[ms.length >> 1], n: l.length } : null; };
  return pick(L.filter(x => x.dow === d.getDay())) || pick(L.filter(x => x.day === dayType(d)));
}
// while everybody is away: start heating so the room is warm at the usual time (setting arrive, default off)
function comingSoon(aid, target, now = new Date()) {
  if (!presCfg().arrive) return false; const u = usualArrival(now); if (!u) return false;
  const m = now.getHours() * 60 + now.getMinutes(); const z = live.zones.find(x => x.aid === aid);
  const need = z && z.temp != null ? Math.max(0, target - z.temp) : 1; const lead = Math.max(30, Math.min(180, need / Math.max(0.3, warmRate(aid)) * 60));
  return m >= u.min - lead && m < u.min + 60;
}
const demoPres = { gone: false };
let presAt = 0; const netScan = { running: false };
async function presTick(force) {
  const cfg = presCfg();
  const phones = db.prepare('SELECT * FROM phones').all();
  const rules = Object.values(getS('devRules', {}) || {}).filter(r => r && r.mac);
  if ((!force && ((!phones.length || !cfg.on) && !rules.length || Date.now() - presAt < 2 * 60000))) return;
  presAt = Date.now();
  let found;
  try { found = hkMock ? presence.demoScan(demoPres) : await presence.scan(); } catch (e) { console.error('presence', e.message); return; }
  const up = db.prepare('INSERT INTO netdev (mac, ip, host, vendor, first_seen, last_seen) VALUES (?,?,?,?,?,?) ON CONFLICT(mac) DO UPDATE SET ip=excluded.ip, host=CASE WHEN excluded.host<>\'\' THEN excluded.host ELSE netdev.host END, vendor=excluded.vendor, last_seen=excluded.last_seen');
  for (const d of found) up.run(d.mac, d.ip, d.host, d.vendor, presAt, presAt);
  db.prepare('DELETE FROM netdev WHERE last_seen < ? AND mac NOT IN (SELECT mac FROM phones)').run(Date.now() - 30 * 86400000);
  if (!phones.length || !cfg.on) return;
  const P = getS('presence', { state: 'home', since: Date.now(), armed: false });
  const seen = db.prepare('SELECT p.name, n.last_seen FROM phones p JOIN netdev n ON n.mac=p.mac').all();
  const home = seen.filter(x => Date.now() - x.last_seen < cfg.awayAfter * 60000);
  if (home.length) P.armed = true;                                  // only acts after a phone was seen at home once
  let next = P.state;
  if (home.length) next = 'home';
  else if (P.armed) next = (P.state === 'vacation' || (P.state === 'away' && Date.now() - P.since > cfg.vacAfter * 3600000)) ? 'vacation' : 'away';
  if (next !== P.state) {
    if (next === 'home' && P.state === 'away') arriveLog(Date.now(), Date.now() - P.since);
    P.state = next; P.since = Date.now();
    note(null, TK(next === 'home' ? 'presHome' : next === 'away' ? 'presAway' : 'presVac', { t: Number(next === 'away' ? cfg.awayTemp : cfg.vacTemp), u: home.map(x => x.name).join(', ') }));
    Object.keys(st.sent).forEach(k => delete st.sent[k]);
    notify('presence', TK('heat'), TK(next === 'home' ? 'presHome' : next === 'away' ? 'presAway' : 'presVac', { t: Number(next === 'away' ? cfg.awayTemp : cfg.vacTemp), u: home.map(x => x.name).join(', ') }), 'presence');
  }
  P.who = home.map(x => x.name);
  setS('presence', P);
}
const presState = () => { const c = presCfg(); if (!c.on || !db.prepare('SELECT 1 FROM phones LIMIT 1').get()) return null; return getS('presence', null); };

// ── outdoor weather every 30 min (only if a place is set) ──
let wxAt = 0;
async function wxTick() {
  const loc = getS('location', null); if (!loc || loc.demo || Date.now() - wxAt < 30 * 60000) return;
  wxAt = Date.now();
  try { const w = await weather.current(loc.lat, loc.lon); setS('weather', w); db.prepare('INSERT INTO samples VALUES (?,?,?,?,?,?)').run(w.at, 'out', w.temp, w.hum, null, 0);
    const sh = (w.hours || []).filter(x => x[2] != null).sort((a, b) => Math.abs(a[0] - w.at) - Math.abs(b[0] - w.at))[0]; if (sh && Math.abs(sh[0] - w.at) < 3600000) db.prepare('INSERT INTO samples VALUES (?,?,?,?,?,?)').run(w.at, 'sun', sh[2], null, null, 0); } catch (e) { console.error('weather', e.message); }
}
// outside temperature to expect between two times: mean of the forecast hours (weather fetch), else the current
function outdoorMean(from, to) {
  const w = getS('weather', null); if (!w) return null; const h = (w.hours || []).filter(x => x[0] >= from - 1800000 && x[0] <= to + 1800000);
  if (h.length && Date.now() - w.at < 6 * 3600000) return h.reduce((a, x) => a + x[1], 0) / h.length;
  return Date.now() - w.at < 3 * 3600000 ? w.temp : null;
}
const outdoor = () => { const w = getS('weather', null); return w && Date.now() - w.at < 3 * 3600000 ? w : null; };

// ── open window: the temperature falls fast -> radiator off; rises again -> window closed, radiator back ──
const winCfg = () => ({ on: true, sens: 'mid', remind: 15, max: 45, cool: 0.5, ...(getS('window', {}) || {}) });   // cool: message when a room loses this much in 15 min (door open after the shower), 0 = off
const DROP = { low: 1.2, mid: 0.8, high: 0.5 };
// the room cools fast but not like an open window (e.g. bathroom door opened after the shower): only a message,
// the heating stays as it is; once per room per hour. Off with cool = 0 (Settings > General > windows).
function coolTick(z, ring, cfg, now) {
  if (!cfg.cool || CASA_URL) return;   // with a house engine (CASA_URL) the engine sends this message
  const win = ring.filter(r => now - r.at <= 15 * 60000 + 30000); if (win.length < 2) return;
  let peak = win[0]; for (const r of win) if (r.temp >= peak.temp) peak = r;
  const d = Math.round((peak.temp - z.temp) * 10) / 10; if (d < cfg.cool) return;
  if (cfg.on && !st.vent[z.aid] && win.some(r => now - r.at <= 12 * 60000 && r.temp - z.temp >= DROP[cfg.sens])) return;   // an open window: that message comes instead
  if (now - (st.cool[z.aid] || 0) < 3600000) return; st.cool[z.aid] = now; st.maybe[z.aid] = { at: now, low: z.temp, lowAt: now };
  const m = Math.max(1, Math.round((now - peak.at) / 60000));
  smartCount('cool'); note(z.aid, TK('coolLog', { t: d, m })); notify('window', roomName(z.aid), TK('pushCool', { t: d, m }), 'cool' + z.aid);
}
async function restoreAfter(aid, prev) {
  delete st.sent[aid];
  const zr = db.prepare('SELECT sched_on FROM zones WHERE aid=?').get(aid);
  if (!READONLY && !(zr && zr.sched_on)) { try { await setZone(aid, prev.target ?? 20, prev.mode || 1); } catch {} }
}
async function releaseLinked(aid, restore, keep) {
  for (const [k, v] of Object.entries(st.win)) if (v.linked === aid) {
    if (restore && !v.restored) await restoreAfter(k, v.prev);
    if (keep) v.restored = true; else { delete st.win[k]; st.ring[k] = []; }
  }
}
async function windowTick() {
  if (!live.ok) return;
  const cfg = winCfg(); const now = Date.now();
  for (const z of live.zones) {
    if (z.temp == null) continue;
    maybeTrack(z, now);
    const ring = st.ring[z.aid] = (st.ring[z.aid] || []).filter(r => now - r.at < 40 * 60000);
    if (!ring.length || ring[ring.length - 1].temp !== z.temp || now - ring[ring.length - 1].at > 60000) ring.push({ at: now, temp: z.temp });
    let w = st.win[z.aid];
    // real window/door contacts: open for 30 s -> off; all closed -> back at once. A contact that has not reported for 2 h counts as closed.
    const zr0 = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(z.aid); const cts = zr0 && zr0.room_id ? roomSens(zr0.room_id).contacts : [];
    if (cts.length) {
      const open = (live.sensors || []).filter(x => cts.includes(x.id) && x.contact === false && now - (x.at || 0) < SENS_FRESH);
      if (open.length) { st.cOpen[z.aid] = st.cOpen[z.aid] || now; } else delete st.cOpen[z.aid];
      if (!w && open.length && now - st.cOpen[z.aid] >= 30000 && cfg.on && !st.vent[z.aid]) {
        st.win[z.aid] = { since: now, minT: z.temp, peak: z.temp, prev: { target: z.target, mode: z.mode }, restored: false, contact: true };
        if (!READONLY && z.mode !== 0) { try { await setZone(z.aid, z.target ?? 18, 0); } catch {} }
        smartCount('window'); note(z.aid, TK('winContact', { n: open[0].name })); notify('window', roomName(z.aid), TK('winContact', { n: open[0].name }), 'win' + z.aid);
        continue;
      }
      if (w && w.contact) {
        const mins = (now - w.since) / 60000;
        if (!open.length) { delete st.win[z.aid]; st.ring[z.aid] = [{ at: now, temp: z.temp }]; if (!w.restored) await restoreAfter(z.aid, w.prev); note(z.aid, TK('winClosed')); continue; }
        if (!w.reminded && mins >= cfg.remind) { w.reminded = true; notify('window', roomName(z.aid), TK('pushWinLong', { t: Math.round(mins) }), 'win' + z.aid); }
        if (!w.restored && (mins >= cfg.max * 2 || z.temp < 10)) { w.restored = true; await restoreAfter(z.aid, w.prev); note(z.aid, TK('winLong', { t: Math.round(mins) })); }
        continue;
      }
      if (!w) continue;   // with contacts the room does not guess from the temperature
    }
    if (w && w.linked) continue;                       // switched off because another radiator in the room saw the window
    if (!w) {
      coolTick(z, ring, cfg, now);
      if (!cfg.on || st.vent[z.aid]) continue;
      const recent = ring.filter(r => now - r.at <= 12 * 60000); if (recent.length < 2) continue;
      let peak = recent[0]; for (const r of recent) if (r.temp >= peak.temp) peak = r;
      const after = recent.filter(r => r.at >= peak.at);
      if (peak.temp - z.temp >= DROP[cfg.sens] && z.temp <= Math.min(...after.map(r => r.temp)) + 0.1) {
        st.win[z.aid] = { since: now, minT: z.temp, peak: peak.temp, prev: { target: z.target, mode: z.mode }, restored: false };
        if (!READONLY && z.mode !== 0) { try { await setZone(z.aid, z.target ?? 18, 0); } catch {} }
        for (const sb of siblings(z.aid)) {             // same room: all radiators off
          const o = live.zones.find(x => x.aid === sb); if (!o || st.win[sb]) continue;
          st.win[sb] = { since: now, minT: o.temp, peak: o.temp, prev: { target: o.target, mode: o.mode }, restored: false, linked: z.aid };
          if (!READONLY && o.mode !== 0) { try { await setZone(sb, o.target ?? 18, 0); } catch {} }
        }
        note(z.aid, TK('winOpen', { t: Number(Math.round((peak.temp - z.temp) * 10) / 10) }));
        notify('window', roomName(z.aid), TK('winOpen', { t: Number(Math.round((peak.temp - z.temp) * 10) / 10) }), 'win' + z.aid);
      }
      continue;
    }
    w.minT = Math.min(w.minT, z.temp);
    const mins = (now - w.since) / 60000;
    if (!w.reminded && mins >= cfg.remind) { w.reminded = true; notify('window', roomName(z.aid), TK('pushWinLong', { t: Math.round(mins) }), 'win' + z.aid); }
    if (mins > 3 && z.temp >= w.minT + 0.3) {        // warming up again: window closed
      delete st.win[z.aid]; st.ring[z.aid] = [{ at: now, temp: z.temp }];
      if (!w.restored) await restoreAfter(z.aid, w.prev);
      await releaseLinked(z.aid, !w.restored);
      note(z.aid, TK('winClosed')); continue;
    }
    if (!w.restored && (mins >= cfg.max || z.temp < 10)) {   // safety: never leave a room unheated for long or near frost
      w.restored = true; await restoreAfter(z.aid, w.prev); await releaseLinked(z.aid, true, true); note(z.aid, TK('winLong', { t: Math.round(mins) }));
    }
  }
}

// ── samples every 5 min, kept 400 days ──
let lastSample = 0;
function sample() {
  if (!live.ok || Date.now() - lastSample < 5 * 60000) return;
  lastSample = Date.now();
  const ins = db.prepare('INSERT INTO samples VALUES (?,?,?,?,?,?)');
  for (const z of live.zones) ins.run(lastSample, z.aid, z.temp, z.humidity, z.target, z.heating === 1 ? 1 : 0);
  db.prepare('DELETE FROM samples WHERE at < ?').run(Date.now() - 400 * 86400000);
  db.prepare('DELETE FROM log WHERE at < ?').run(Date.now() - 60 * 86400000);
}

// ── local schedule: every minute, per room with the schedule switched on ──
const st = { quiet: {}, sent: {}, override: {}, vent: {}, win: {}, ring: {}, boost: {}, fail: {}, off: {}, ext: {}, stuck: {}, cOpen: {}, cool: {}, maybe: {} };   // win[aid] = open window detected; ring[aid] = recent temperatures   // vent[aid] = {until, prev:{target, mode}}   // sent[aid] = {temp, at}; override[aid] = {until, temp}
function savePlan(aid, day, rows) {
  db.exec('BEGIN');
  for (const a of members(aid)) {
    db.prepare('DELETE FROM blocks WHERE aid=? AND day=?').run(a, day);
    const ins = db.prepare('INSERT INTO blocks VALUES (?,?,?,?)');
    for (const r of rows) ins.run(a, day, r.min, r.temp);
  }
  db.exec('COMMIT');
}
let tadoImp = null, tadoExp = null;
function planFor(aid, day) {
  const hp = houseOn() && house.plan[roomOfAid(aid)];   // owner's house: the engine's plan is the real one
  if (hp) return ((/^d[0-6]$/.test(day) ? (hp.days || {})[day] : hp[day]) || []).map(([tm, c]) => ({ min: hm2min(tm), temp: c }));
  return db.prepare('SELECT min, temp FROM blocks WHERE aid=? AND day=? ORDER BY min').all(aid, day);
}
// the plan of a date: the weekday's own plan (d0..d6) if it has one, else workdays / weekend. Holidays, days off and
// 'at home' days follow the weekend plan (2026-12-15)
function planOn(aid, date) {
  const type = dayType(date), normal = type === ((getS('weekend', [0, 6]) || []).map(Number).includes(date.getDay()) ? 'weekend' : 'work');
  if (normal) { const own = planFor(aid, 'd' + date.getDay()); if (own.length) return own; }
  return planFor(aid, type);
}
const planDays = aid => Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => ['d' + d, planFor(aid, 'd' + d)]));
// owner's house rule for proposals: never below the away minimum, at night the bedroom / other rooms night temperatures
const houseFloor = aid => { if (!houseOn()) return null; const n = house.night || {}; return { min: house.minTemp || 0, night: roomOfAid(aid) === n.bedroom ? n.temp : n.rest }; };
// a 'home' event in the calendar (home office, sick, day off) that covers part of the day 06-18 makes it a weekend-like day
function calHome(d) { const cal = getS('icsCache', null); if (!cal) return false; const a = new Date(d).setHours(6, 0, 0, 0), b = new Date(d).setHours(18, 0, 0, 0); return (cal.events || []).some(e => e.kind === 'home' && e.from < b && e.to > a); }
// profiles (owner 2026-12-11): weekend days, own days off, public holidays of the chosen German state, 'at home today'
// with one tap (home office, sick), and 'at home' events from the calendar -> the day is heated like a weekend day
function dayType(d) { const holidays = getS('holidays', []); const ymd = sched.ymd(d); return (getS('weekend', [0, 6]).includes(d.getDay()) || holidays.includes(ymd) || (getS('dayHome', []) || []).includes(ymd) || feiertage.isHoliday(d, getS('feiertage', '')) || calHome(d)) ? 'weekend' : 'work'; }
const rateCache = new Map();
const learnedRate = aid => { const v = warmRateCalc(aid).med; const n = db.prepare('SELECT COUNT(*) n FROM samples WHERE aid=? AND heating=1 AND at > ?').get(aid, Date.now() - 30 * 86400000).n; return n >= 12 ? v : null; };
// the room's cooling constant (per hour and degree of inside-outside difference), from the last 30 days, cached 6 h
const kCache = new Map();
function lossKOf(aid) {
  const c = kCache.get(aid); if (c && Date.now() - c.at < 6 * 3600000) return c.v;
  const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - 31 * 86400000);
  const v = energy.lossK(db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, Date.now() - 30 * 86400000), out);
  kCache.set(aid, { at: Date.now(), v }); return v;
}
// degrees per hour while heating. With the outside temperature known (setting-free, automatic once there is enough
// data: 12 measurements over at least 5 K of outside range) the rate follows a line rate = a + b * outside, so on cold
// days preheating starts earlier; otherwise the 30-day median, default 1.5
function warmRate(aid, outT) {
  let c = rateCache.get(aid); if (!c || Date.now() - c.at >= 10 * 60000) { c = { at: Date.now(), v: warmRateCalc(aid) }; rateCache.set(aid, c); }
  const v = c.v; if (outT == null || !v.fit) return v.med;
  const r = v.fit.a + v.fit.b * outT; return Math.round(Math.max(v.med * 0.4, Math.min(v.med * 2, r)) * 100) / 100;
}
// schedule import from another app (tado, Netatmo): rooms to choose from, with a guess by name; then save the chosen ones
let netImp = null;
function importOffer(zones) {
  const norm = x => String(x || '').toLowerCase().replace(/^(tado|netatmo)\s+/, '').trim();
  const rooms = live.zones.map(z => ({ aid: z.aid, name: roomName(z.aid) }));
  return { rooms, zones: zones.map(z => ({ ...z, match: (rooms.find(r => norm(r.name) === norm(z.name)) || live.zones.find(x => norm(x.name) === norm(z.name)) || {}).aid || null })) };
}
function importApply(zones, items, key) {
  let n = 0; const names = [];
  for (const it of Array.isArray(items) ? items : []) {
    const z = zones.find(x => x.name === it.name), aid = String(it.aid || '');
    if (!z || z.error || z.tooMany || !live.zones.some(x => x.aid === aid)) continue;
    for (const day of ['work', 'weekend']) { const rows = sched.clean(z[day]); if (!rows.error && rows.length) savePlan(aid, day, rows); }
    for (const a of members(aid)) delete st.sent[a]; n++; names.push(roomName(aid));
  }
  note(null, TK(key, { r: names.join(', ') })); setTimeout(scheduleTick, 50);
  return n;
}
// warm-up rates (degrees per hour while heating) from samples: pairs 15-45 minutes apart inside one heating run
function warmRates(rows) {
  const rates = [];
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i].heating || rows[i].temp == null) continue;
    for (let j = i + 1; j < rows.length; j++) {
      const dt = (rows[j].at - rows[i].at) / 3600000; if (dt > 0.75 || !rows[j].heating) break;
      if (dt >= 0.25 && rows[j].temp != null) { const r = (rows[j].temp - rows[i].temp) / dt; if (r > 0.1 && r < 8) rates.push(r); break; }
    }
  }
  return rates;
}
// radiator balancing (0.102.0): the median warm-up rate of a room between two times, with how many measurements it has
function warmRateWin(aid, from, to) {
  const r = warmRates(db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at >= ? AND at < ? ORDER BY at').all(aid, from, to)).sort((a, b) => a - b);
  const o = db.prepare("SELECT AVG(temp) t FROM samples WHERE aid='out' AND at >= ? AND at < ?").get(from, to).t;   // the weather: colder outside = slower
  return { rate: r.length >= 5 ? Math.round(r[r.length >> 1] * 100) / 100 : null, n: r.length, out: o == null ? null : Math.round(o) };
}
function warmRateCalc(aid) {
  const rows = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, Date.now() - 30 * 86400000);
  const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - 31 * 86400000);
  let k = 0; const outAt = at => { while (k + 1 < out.length && out[k + 1].at <= at) k++; return out.length && Math.abs(out[k].at - at) < 3 * 3600000 ? out[k].temp : null; };
  const rates = [], pairs = [];
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i].heating || rows[i].temp == null) continue;
    for (let j = i + 1; j < rows.length; j++) {
      const dt = (rows[j].at - rows[i].at) / 3600000;
      if (dt > 0.75) break;
      if (!rows[j].heating) break;
      if (dt >= 0.25 && rows[j].temp != null) { const r = (rows[j].temp - rows[i].temp) / dt; if (r > 0.1 && r < 8) { rates.push(r); const o = outAt(rows[i].at); if (o != null) pairs.push([o, r]); } break; }
    }
  }
  if (rates.length < 5) return { med: 1.5, fit: null };   // not learned yet (see learnedRate)
  rates.sort((a, b) => a - b); const med = Math.round(rates[rates.length >> 1] * 100) / 100;
  let fit = null;
  if (pairs.length >= 12) {
    const xs = pairs.map(p => p[0]), n = pairs.length, mx = xs.reduce((s, x) => s + x, 0) / n, my = pairs.reduce((s, p) => s + p[1], 0) / n;
    const sxx = pairs.reduce((s, p) => s + (p[0] - mx) ** 2, 0), sxy = pairs.reduce((s, p) => s + (p[0] - mx) * (p[1] - my), 0);
    if (Math.max(...xs) - Math.min(...xs) >= 5 && sxx > 0) { const b = sxy / sxx; if (b > 0) fit = { a: my - b * mx, b }; }   // colder outside -> slower warm-up
  }
  return { med, fit };
}
function geoApply(name, sv) {
  const hooks = Object.values(getS('geoHooks', {}) || {}).filter(x => x.state); const away = getS('away', null);
  if (sv === 'away' && hooks.length && hooks.every(x => x.state === 'away')) { if (!away) { setS('away', { temp: presCfg().awayTemp, until: null, at: Date.now(), by: 'geo' }); note(null, TK('geoAway', { n: name })); } }
  else if (sv === 'home' && away && away.by === 'geo') { setS('away', null); note(null, TK('geoHome', { n: name })); }
  Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50);
}
// dynamic electricity tariff (Tibber, aWATTar, Rabot...): day-ahead exchange price DE-LU from energy-charts.info (CC BY 4.0, Bundesnetzagentur | SMARD.de)
let dynAt = 0;
async function dynTick(force) {
  if ((!careCfg().dyn && !force) || process.env.DYN_URL === 'off' || Date.now() - dynAt < (force ? 600000 : 3600000)) return; dynAt = Date.now();
  const d0 = new Date(), d1 = new Date(Date.now() + 86400000); const f = d => d.toISOString().slice(0, 10);
  try {
    const r = await fetch((process.env.DYN_URL || 'https://api.energy-charts.info/price') + '?bzn=DE-LU&start=' + f(d0) + '&end=' + f(d1), { signal: AbortSignal.timeout(20000) });
    const j = await r.json(); if (!Array.isArray(j.unix_seconds) || !Array.isArray(j.price)) throw new Error('format');
    setS('dynPrices', { at: Date.now(), s: j.unix_seconds.slice(0, 400), p: j.price.slice(0, 400).map(Number) });
  } catch (e) { console.error('dyn', e.message); }
}
// where does now stand among the prices of the next 24 h? 'cheap' (lowest quarter), 'dear' (highest quarter) or null
function dynNow(now = Date.now()) {
  const d = getS('dynPrices', null); if (!d || !careCfg().dyn) return null;
  const t = now / 1000; let i = -1; for (let k = 0; k < d.s.length; k++) if (d.s[k] <= t) i = k; else break;
  if (i < 0 || t - d.s[i] > 3600) return null;
  const win = []; for (let k = i; k < d.s.length && d.s[k] < t + 86400; k++) if (d.p[k] != null) win.push(d.p[k]);
  if (win.length < 16) return null;
  const sorted = [...win].sort((a, b) => a - b); const q1 = sorted[Math.floor(sorted.length * 0.25)], q3 = sorted[Math.floor(sorted.length * 0.75)];
  const p = d.p[i]; return { price: p, level: p <= q1 ? 'cheap' : p >= q3 ? 'dear' : 'mid', min: sorted[0], max: sorted[sorted.length - 1] };
}
// cheapest start for a run of durH hours that has to begin within withinH hours (exchange price, also useful with a
// fixed tariff: cheap hours are the hours with much wind and sun). Window starts on the price slots (15 or 60 min).
function cheapest(durH, withinH, now = Date.now()) {
  const d = getS('dynPrices', null); if (!d || !d.s || !d.s.length) return null;
  const t = now / 1000, step = d.s.length > 1 ? d.s[1] - d.s[0] : 3600, n = Math.max(1, Math.round(durH * 3600 / step));
  const avgFrom = i => { let a = 0; for (let k = i; k < i + n; k++) { if (d.p[k] == null) return null; a += d.p[k]; } return a / n; };
  let i0 = -1; for (let k = 0; k < d.s.length; k++) if (d.s[k] <= t) i0 = k; else break; if (i0 < 0 || t - d.s[i0] > step) return null;
  const nowAvg = avgFrom(i0); if (nowAvg == null) return null;
  let best = { i: i0, avg: nowAvg };
  for (let i = i0 + 1; i + n <= d.s.length && d.s[i] <= t + withinH * 3600; i++) { const a = avgFrom(i); if (a != null && a < best.avg - 0.01) best = { i, avg: a }; }
  const at = best.i === i0 ? now : d.s[best.i] * 1000;
  return { at, delayMin: Math.max(0, Math.round((at - now) / 60000)), ends: at + durH * 3600000, avg: Math.round(best.avg) / 10, nowAvg: Math.round(nowAvg) / 10, pct: nowAvg > 0 ? Math.round((1 - best.avg / nowAvg) * 100) : 0 };
}
// ── care: frost floor, summer mode, valve exercise, per-room limits ──
const careCfg = () => ({ frost: 7, summerOn: true, summerAbove: 17, exercise: true, hp: false, dyn: false, dynShift: 1, quietFrom: 22, quietTo: 6, quietFloor: 0, valveGuard: 0, boostMin: 30, exDay: 4, exHour: 11, weekDay: 1, weekHour: 9, humMin: 40, humMax: 60, humMould: 70, ...(getS('care', {}) || {}) });
const roomOf = aid => { const r = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(String(aid)); return r ? r.room_id : null; };
const limitsOf = aid => { const L = (getS('roomLimits', {}) || {})[roomOf(aid)] || {}; return { min: Number(L.min) || null, max: Number(L.max) || null, lock: !!L.lock, quiet: !!L.quiet }; };
function clampRoom(aid, t) { const c = careCfg(), L = limitsOf(aid); let v = Math.max(t, c.frost); if (L.min) v = Math.max(v, L.min); if (L.max) v = Math.min(v, L.max); return v; }
// summer: mean outdoor temperature of the last 24 h above the threshold (needs a place for the weather)
function summerNow() {
  const c = careCfg(); if (!c.summerOn) return false;
  const o = db.prepare("SELECT AVG(temp) t, COUNT(*) n FROM samples WHERE aid='out' AND at > ?").get(Date.now() - 24 * 3600000);
  if (o && o.n >= 6 && o.t != null && o.t >= c.summerAbove) return true;
  // spring and autumn (setting summerFc, default off): the next 24 h are forecast warm enough and the last day was not far
  // off -> no heating now, instead of heating in the morning of a day that gets warm anyway
  if (c.summerFc && o && o.n >= 6 && o.t != null && o.t >= c.summerAbove - 3) { const f = fcMean(Date.now(), Date.now() + 24 * 3600000); if (f != null && f >= c.summerAbove) return true; }
  return false;
}
function fcMean(a, b) { const w = getS('weather', null); const l = ((w && w.hours) || []).filter(h => h[0] >= a && h[0] < b && h[1] != null); return l.length >= 12 ? l.reduce((x, h) => x + h[1], 0) / l.length : null; }
// heat protection in summer (owner 2026-12-11, setting shade, default off): the chosen blinds go down on hot sunny days
// (forecast maximum at or above 'above', sunshine now) between 11 and 17 h, and up again at 18 h. Once per day each way.
const shadeCfg = () => ({ on: false, ids: [], above: 26, ...(getS('shade', {}) || {}) });
async function shadeTick(now = new Date()) {
  const c = shadeCfg(); if (!c.on || !c.ids.length) return; const w = getS('weather', null); if (!w) return;
  const S0 = getS('shadeState', {}) || {}, day = sched.ymd(now), h = now.getHours();
  const rad = ((w.hours || []).filter(x => Math.abs(x[0] - now.getTime()) < 3600000)[0] || [])[2];
  const hot = w.max != null && w.max >= c.above && rad != null && rad >= 400;
  let act = null; if (h >= 11 && h < 17 && hot && S0.down !== day) act = 'down'; else if (h >= 18 && S0.down === day && S0.up !== day) act = 'up';
  if (!act) return;
  for (const id of c.ids) { try { await thingAct(id, 'targetPosition', act === 'down' ? 0 : 100); } catch (e) { console.error('shade', id, e.message); } }
  S0[act] = day; setS('shadeState', S0); smartCount(act === 'down' ? 'shade' : 'shadeUp'); note(null, TK(act === 'down' ? 'shadeDown' : 'shadeUp', { n: c.ids.length, t: w.max }));
}
// free heat from the sun (owner 2026-12-11): how much faster a room warms in sunshine without heating, in degrees per hour
// per 1000 W/m2 of sunlight on the ground. From 30 days of daytime hours without heating: drift + learned cooling
// (k from the room's night cool-downs) = gain, as a line over the measured sunlight. Needs 8 hours with >= 250 W/m2
// and a clear slope; else null. Used only with the setting sunAware: preheating counts the sun in and starts later.
const sunCache = new Map();
function sunGainCalc(aid) {
  const c = sunCache.get(aid); if (c && Date.now() - c.at < 6 * 3600000) return c.v;
  const since = Date.now() - 30 * 86400000;
  const rows = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? AND temp IS NOT NULL ORDER BY at').all(aid, since);
  const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(since - 86400000);
  const sun = db.prepare("SELECT at, temp FROM samples WHERE aid='sun' AND at > ? ORDER BY at").all(since - 86400000);
  const hr = at => new Date(at).getHours();
  const k = energy.lossK(rows.filter(r => hr(r.at) >= 20 || hr(r.at) < 6), out);
  const near = (l, at, w) => { let lo = 0, hi = l.length - 1; if (hi < 0) return null; while (lo < hi) { const md = (lo + hi) >> 1; if (l[md].at < at) lo = md + 1; else hi = md; } const c2 = [l[lo], l[lo - 1]].filter(Boolean).sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0]; return Math.abs(c2.at - at) <= w ? c2.temp : null; };
  let v = null;
  if (k) {
    const pairs = [];
    for (let i = 0; i < rows.length; i++) {
      const a = rows[i]; if (a.heating || hr(a.at) < 9 || hr(a.at) >= 16) continue;
      for (let j = i + 1; j < rows.length; j++) {
        const b = rows[j], dt = (b.at - a.at) / 3600000; if (b.heating || dt > 1.6) break;
        if (dt >= 0.9) { const o = near(out, a.at, 3 * 3600000), sv = near(sun, (a.at + b.at) / 2, 3600000); if (o != null && sv != null) pairs.push([sv, (b.temp - a.temp) / dt + k * (a.temp - o)]); i = j - 1; break; }
      }
    }
    const xs = pairs.map(p => p[0]);
    if (pairs.length >= 8 && xs.filter(x => x >= 250).length >= 8) {
      const n = pairs.length, mx = xs.reduce((q, x) => q + x, 0) / n, my = pairs.reduce((q, p) => q + p[1], 0) / n;
      const sxx = pairs.reduce((q, p) => q + (p[0] - mx) ** 2, 0), sxy = pairs.reduce((q, p) => q + (p[0] - mx) * (p[1] - my), 0);
      const g = sxx > 0 ? sxy / sxx * 1000 : 0; if (g >= 0.2) v = Math.round(Math.min(3, g) * 100) / 100;
    }
  }
  sunCache.set(aid, { at: Date.now(), v }); return v;
}
// extra degrees per hour from the sun expected between two times (forecast sunlight), only with the setting
function sunExtra(aid, from, to) {
  if (!getS('sunAware', false)) return 0; const g = sunGainCalc(aid); if (!g) return 0;
  const w = getS('weather', null); const h = ((w && w.hours) || []).filter(x => x[2] != null && x[0] >= from - 1800000 && x[0] <= to + 1800000);
  if (!h.length || Date.now() - w.at > 6 * 3600000) return 0;
  return g * h.reduce((q, x) => q + x[2], 0) / h.length / 1000;
}
function wanted(aid, now = new Date()) {
  const m = now.getHours() * 60 + now.getMinutes();
  const today = planOn(aid, now);
  if (!today.length) return null;
  const tom = new Date(now.getTime() + 86400000);
  const plan = { today, tomorrow: planOn(aid, tom) };
  let temp = sched.tempAt(plan.today, m);
  const nx = sched.nextChange(plan.today, plan.tomorrow, m);
  let why = 'plan';
  const z = live.zones.find(x => x.aid === aid);
  if (nx && nx.temp > temp && getS('earlyStart', true)) {
    const cur = z && z.temp != null ? z.temp : temp;
    const atNx = new Date(now).setHours(0, 0, 0, 0) + nx.min * 60000; const from = Math.min(Date.now(), atNx); const lead = Math.min(careCfg().hp ? 300 : 150, Math.max(0, (nx.temp - cur) / (warmRate(aid, outdoorMean(from, atNx)) + sunExtra(aid, from, atNx)) * 60));
    if (nx.min - m <= lead) { temp = nx.temp; why = 'early'; }
  }
  // early switch-off (setting, default off): before a lower block, lower already while the room stays within the allowed dip;
  // minutes = dip / cooling speed, cooling speed = k (learned from the room's own cool-downs) x (inside - outside), at most 60
  if (why === 'plan' && nx && nx.temp < temp && nx.min > m && getS('earlyOff', false)) {
    const k = lossKOf(aid), o = outdoor(), cur = z && z.temp != null ? z.temp : temp;
    if (k && o && o.temp != null && cur - o.temp > 3) {
      const lead = Math.min(60, (Number(getS('earlyOffDip', 0.5)) || 0.5) / (k * (cur - o.temp)) * 60);
      if (nx.min - m <= lead) { temp = nx.temp; why = 'coast'; }
    }
  }
  // bedtime (Shortcut 'I go to bed' / button): the night temperature now, until the morning block (plus.js)
  if (why === 'plan') { const sl = plus.sleepTemp(aid, now); if (sl && temp > sl.temp) { temp = sl.temp; why = 'sleep'; } }
  // heat pump / floor heating: slow systems, deep setbacks cost more than they save -> at most 2 K below the day's comfort
  if (careCfg().hp && why === 'plan') { const top = Math.max(...plan.today.map(b => b.temp)); if (temp < top - 2) { temp = top - 2; why = 'hp'; } }
  // dynamic tariff: store heat when power is cheap, hold back when it is dear (only on normal plan phases)
  if (['plan', 'hp', 'early'].includes(why) && temp > careCfg().frost) { const dn = dynNow(now.getTime()); if (dn && dn.level !== 'mid') { const sh = Number(careCfg().dynShift) || 1; temp = dn.level === 'cheap' ? temp + sh : temp - sh; why = dn.level; } }
  // room follows a device: e.g. the office is kept warm while the PC is on (seen on the network)
  const rr = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(aid); const rule = rr && (getS('devRules', {}) || {})[rr.room_id];
  if (rule && rule.mac) {
    const d = db.prepare('SELECT last_seen FROM netdev WHERE mac=?').get(rule.mac);
    const [f, t2] = [rule.from || '00:00', rule.to || '24:00'].map(x => Number(x.slice(0, 2)) * 60 + Number(x.slice(3, 5)));
    if (d && Date.now() - d.last_seen < 7 * 60000 && m >= f && m < t2 && temp < rule.temp) { temp = rule.temp; why = 'device'; }
  }
  const cal = getS('icsCache', null);
  if (cal && (cal.events || []).some(e => (!e.kind || e.kind === 'vac') && now.getTime() >= e.from && now.getTime() < e.to)) { const lim = presCfg().vacTemp; if (temp > lim) { temp = lim; why = 'vacation'; } }
  if (cal && (cal.events || []).some(e => e.kind === 'away' && now.getTime() >= e.from && now.getTime() < e.to)) { const lim = presCfg().awayTemp; if (temp > lim) { temp = lim; why = 'calAway'; } }
  const away = getS('away', null);
  if (away && (!away.until || Date.now() < away.until)) { temp = Math.min(temp, away.temp || 17); why = 'away'; }
  const ps = presState();
  if (ps && ps.state !== 'home') { const c = presCfg(); const lim = ps.state === 'vacation' ? c.vacTemp : c.awayTemp; if (temp > lim) { if (ps.state === 'away' && keepNow(now)) why = 'keep'; else if (ps.state === 'away' && comingSoon(aid, temp, now)) why = 'coming'; else { temp = lim; why = ps.state === 'vacation' ? 'vacation' : 'autoAway'; } } }
  if (summerNow() && temp > careCfg().frost) { temp = careCfg().frost; why = 'summer'; }
  const cl = clampRoom(aid, temp); if (cl !== temp) { if (cl > temp && why !== 'summer') why = 'frost'; temp = cl; }
  return { temp, why, next: nx };
}
// nobody home / away switch / vacation in the calendar -> the most a room may get (null = no limit)
function awayLimit() {
  let lim = null; const lower = (t, why) => { if (lim == null || t < lim.temp) lim = { temp: Number(t), why }; };
  const cal = getS('icsCache', null);
  if (cal && (cal.events || []).some(e => (!e.kind || e.kind === 'vac') && Date.now() >= e.from && Date.now() < e.to)) lower(presCfg().vacTemp, 'vacation');
  if (cal && (cal.events || []).some(e => e.kind === 'away' && Date.now() >= e.from && Date.now() < e.to)) lower(presCfg().awayTemp, 'calAway');
  const away = getS('away', null); if (away && (!away.until || Date.now() < away.until)) lower(away.temp || 17, 'away');
  const ps = presState(); if (ps && ps.state !== 'home' && !(ps.state === 'away' && keepNow())) lower(ps.state === 'vacation' ? presCfg().vacTemp : presCfg().awayTemp, ps.state === 'vacation' ? 'vacation' : 'autoAway');
  return lim;
}
// rooms that keep the manufacturer's own plan (tado, FRITZ!, Netatmo ...): away still lowers them; when someone is
// home again they go back to their own plan (or to the hand-set value they had). Remembered across restarts.
async function holdAway() {
  if (READONLY) return false;
  const lim = awayLimit(); const held = getS('awayHeld', {}) || {}; let changed = false;
  for (const zr of db.prepare('SELECT * FROM zones WHERE sched_on IS NULL OR sched_on=0').all()) {
    const aid = zr.aid; if (st.vent[aid] || st.boost[aid] || (st.win[aid] && !st.win[aid].restored)) continue;
    const z = live.zones.find(x => x.aid === aid); if (!z) continue;
    if (lim) {
      const t = clampRoom(aid, lim.temp);
      if (z.mode !== 0 && (z.target == null || z.target > t + 0.1)) {
        if (!held[aid]) held[aid] = { target: z.target, mode: z.mode, at: Date.now() };
        try { await setZone(aid, t, 1); changed = true; note(aid, TK('awayHold', { t })); } catch (e) { console.error('away', aid, e.message); }
      }
    } else if (held[aid]) {
      const h = held[aid]; delete held[aid];
      try { if (h.mode === 1 && h.target != null) await setZone(aid, h.target, 1); else if (h.mode === 0) await setZone(aid, h.target ?? 18, 0); else await setZone(aid, null, 3); changed = true; note(aid, TK('awayBack')); }
      catch (e) { held[aid] = h; console.error('away back', aid, e.message); }
    }
  }
  setS('awayHeld', held); return changed;
}
// HEAT_VIA (owner's house): boost and airing are sent to the house engine as a manual setting, and at the end the
// room goes back to the engine's plan ('auto'); one call per room, even when it has two radiators
const viaRoomOf = aid => (db.prepare('SELECT room_id FROM zones WHERE aid=?').get(String(aid)) || {}).room_id;
async function viaBack(aid) {
  const rid = viaRoomOf(aid);
  if (rid != null && members(aid).some(a => a !== aid && (st.boost[a] || st.vent[a]))) return;   // the other radiator of the room ends it
  try { await heatVia(aid, 'auto', null, 'Home'); } catch (e) { console.error('via back', aid, e.message); }
}
// night quiet (0.100.0): null outside the quiet hours or for rooms without it; else the night's id, its end and the floor
function quietOf(aid, now = new Date()) {
  if (!limitsOf(aid).quiet) return null;
  const c = careCfg(), qf = c.quietFrom, qt = c.quietTo, hh = now.getHours(); if (qf === qt) return null;
  const inQ = qf < qt ? hh >= qf && hh < qt : hh >= qf || hh < qt; if (!inQ) return null;
  const start = new Date(now); start.setMinutes(0, 0, 0); if (qf > qt && hh < qt) start.setDate(start.getDate() - 1); start.setHours(qf);
  const end = new Date(start); end.setHours(qt); if (end <= start) end.setDate(end.getDate() + 1);
  return { id: start.getTime(), end: end.getTime(), floor: Math.max(c.frost + 1, Number(c.quietFloor) || 0) };
}
// the lowest plan temperature from now until the quiet hours end (sampled every 15 minutes)
function nightLow(aid, q, now = new Date()) {
  let low = Infinity;
  for (let t = now.getTime(); t < q.end; t += 15 * 60000) { const d = new Date(t); const v = sched.tempAt(planOn(aid, d), d.getHours() * 60 + d.getMinutes()); if (v != null) low = Math.min(low, v); }
  return Number.isFinite(low) ? low : 18;
}
// heating pause (0.99.0): which rooms are paused, until when (for the home page)
function pauseState() {
  const p = Object.entries(st.vent).filter(([, v]) => v.pause && Date.now() < v.until); if (!p.length) return null;
  const all = new Set((live.zones || []).map(z => z.aid));
  const rooms = new Set(p.map(([a]) => viaRoomOf(a) ?? a));   // rooms, not radiators
  return { until: Math.max(...p.map(([, v]) => v.until)), n: rooms.size, all: [...all].every(a => p.some(([x]) => x === a)), floor: p[0][1].pause.floor };
}
async function scheduleTick() {
  if (!live.ok) return;
  let changed = false;
  // airing: radiator off while the window is open, then back
  for (const [aid, v] of Object.entries(st.vent)) {
    const z = live.zones.find(x => x.aid === aid); if (!z) continue;
    const cold = v.pause && z.temp != null && z.temp < v.pause.floor;   // heating pause (fireplace): never let a room get too cool
    const cooled = v.guard && z.temp != null && z.temp <= v.guard.end;   // valve guard: back on once the room is near its target again
    if (v.air && z.temp != null) v.air.low = Math.min(v.air.low, z.temp);
    const shut = v.air && z.temp != null && Date.now() - v.air.at >= 5 * 60000 && z.temp >= v.air.low + 0.3;   // airing (voice): warmer again = window shut
    if (Date.now() < v.until && !cold && !cooled && !shut) { if (z.mode !== 0 && !READONLY) { try { await setZone(aid, z.target ?? 18, 0); changed = true; } catch {} } continue; }
    delete st.vent[aid]; delete st.sent[aid]; st.ring[aid] = [];
    if (HEAT_VIA && v.via) await viaBack(aid);
    const zr = db.prepare('SELECT sched_on FROM zones WHERE aid=?').get(aid);
    if (!READONLY && !(zr && zr.sched_on)) { try { await setZone(aid, v.prev.target ?? 20, v.prev.mode || 1); changed = true; } catch {} }
    note(aid, v.guard ? TK('guardEnd', { t: z.temp }) : v.pause ? (cold ? TK('pauseCold', { t: Math.round(z.temp) }) : TK('pauseEnd')) : TK('ventEnd'));
  }
  // boost: radiator fully up for a while, then back (schedule or the old value)
  for (const [aid, v] of Object.entries(st.boost)) {
    if (Date.now() < v.until) continue;
    delete st.boost[aid]; delete st.sent[aid];
    if (HEAT_VIA && !v.silent) await viaBack(aid);
    const zr = db.prepare('SELECT sched_on FROM zones WHERE aid=?').get(aid);
    if (!READONLY && !(zr && zr.sched_on)) { try { await setZone(aid, v.prev.target ?? 20, v.prev.mode || 1); changed = true; } catch {} }
    if (!v.silent) note(aid, TK('boostEnd'));
  }
  if (await holdAway()) changed = true;
  const zones = db.prepare('SELECT * FROM zones WHERE sched_on=1').all();
  for (const zr of zones) {
    if (st.vent[zr.aid] || st.boost[zr.aid] || (st.win[zr.aid] && !st.win[zr.aid].restored)) continue;
    const z = live.zones.find(x => x.aid === zr.aid); if (!z) continue;
    let w = wanted(zr.aid); if (!w) continue;
    const sent = st.sent[zr.aid];
    const ov = st.override[zr.aid];
    if (ov && Date.now() < ov.until) continue;
    if (ov) { delete st.override[zr.aid]; note(zr.aid, TK('over')); }
    // someone changed it by hand (tado app, thermostat wheel, Apple Home): keep it until the next change in the plan
    if (sent && z.target != null && Math.abs(z.target - sent.temp) >= 0.25 && Date.now() - sent.at > 90000) {
      const now = new Date(); const m = now.getHours() * 60 + now.getMinutes();
      const until = w.next ? now.getTime() + (w.next.min - m) * 60000 : now.getTime() + 6 * 3600000;
      if (Date.now() - sent.at < 10 * 60000 && !sent.dry) plus.fightLog(zr.aid, z.target, sent.temp);   // changed back right after Home set it
      st.override[zr.aid] = { until, temp: z.target, src: 'outside', at: Date.now(), prev: sent.temp }; st.sent[zr.aid] = { temp: z.target, at: Date.now() };
      manualLog(zr.aid, z.target); outsideChange(zr.aid, roomName(zr.aid), sent.temp, z.target, until); delete houseOut[roomName(zr.aid)]; continue;
    }
    // night quiet (bedrooms, 0.100.0): in the night hours (Settings > care, default 22-6) the thermostat motor moves at
    // most once at the start, straight to the lowest plan temperature of the night, then stays still. Exception: the
    // room gets cooler than the chosen limit (or near frost): one move up, then still again.
    { const q = quietOf(zr.aid);
      if (q) {
        const qs = st.quiet[zr.aid] && st.quiet[zr.aid].id === q.id ? st.quiet[zr.aid] : (st.quiet[zr.aid] = { id: q.id, moves: 0, cold: false });
        const cold = z.temp != null && z.temp < q.floor;
        if (cold && !qs.cold) { qs.cold = true; w = { ...w, temp: Math.max(w.temp, q.floor + 1), why: 'quietCold' }; }
        else if (!qs.moves) w = { ...w, temp: Math.min(w.temp, nightLow(zr.aid, q)), why: 'quiet' };
        else continue;
        qs.moves++;
      } else delete st.quiet[zr.aid]; }
    const need = z.target == null || Math.abs(z.target - w.temp) >= 0.25 || z.mode === 0;
    if (!need) { if (!sent) st.sent[zr.aid] = { temp: w.temp, at: Date.now() }; continue; }
    if (READONLY) { st.sent[zr.aid] = { temp: w.temp, at: Date.now(), dry: true }; continue; }
    try {
      await setZone(zr.aid, w.temp, 1);
      st.sent[zr.aid] = { temp: w.temp, at: Date.now() }; changed = true;
      note(zr.aid, TK('whyT', { w: w.why, t: w.temp })); smartCount(w.why);
    } catch (e) { note(zr.aid, TK('err', { t: e.message })); }
  }
  if (changed) setTimeout(poll, 1500);
}

// ── auth ──
function hash(pw, salt = crypto.randomBytes(16).toString('hex')) { return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex'); }
function check(pw, h) { const [salt, k] = String(h).split(':'); const a = Buffer.from(crypto.scryptSync(pw, salt, 32).toString('hex')); const b = Buffer.from(k || ''); return a.length === b.length && crypto.timingSafeEqual(a, b); }
function cookies(req) { return Object.fromEntries((req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0])); }
// a member coming through home.jurma.site: mapped to a local user by the portal's account id (created on first visit)
function relayLocalUser(ru) {
  if (!ru || !Number.isInteger(ru.id) || ru.id <= 0) return null;
  const role = ['admin', 'family_full', 'family'].includes(ru.role) ? ru.role : 'family';
  let u = db.prepare('SELECT * FROM users WHERE cloud_id=?').get(ru.id);
  if (!u && role === 'admin') u = db.prepare("SELECT * FROM users WHERE cloud_id IS NULL AND (role='admin' OR role IS NULL) ORDER BY id LIMIT 1").get();
  if (!u && role !== 'admin') u = db.prepare("SELECT * FROM users WHERE cloud_id IS NULL AND role LIKE 'family%' AND lower(name)=lower(?)").get(String(ru.name || ''));
  if (u && u.cloud_id == null) db.prepare('UPDATE users SET cloud_id=? WHERE id=?').run(ru.id, u.id);
  if (!u) {
    let nm = String(ru.name || 'Home').trim().slice(0, 36) || 'Home'; const base = nm;
    for (let i = 2; db.prepare('SELECT 1 FROM users WHERE name=?').get(nm); i++) nm = base + ' ' + i;
    db.prepare('INSERT INTO users (name, pass, role, lang, cloud_id) VALUES (?,?,?,?,?)').run(nm, hash(crypto.randomBytes(18).toString('hex')), role, ['de', 'en', 'ro'].includes(ru.lang) ? ru.lang : null, ru.id);
    u = db.prepare('SELECT * FROM users WHERE cloud_id=?').get(ru.id);
  }
  if ((u.role || 'admin') !== role) { db.prepare('UPDATE users SET role=? WHERE id=?').run(role, u.id); u.role = role; }
  return { id: u.id, name: u.name, role: u.role || 'admin', lang: u.lang, exp: Date.now() + 60000, cloud: true };
}
const qr = require('./qr.js');
const qrPend = new Map(), qrHits = new Map(), QR_ABC = 'ACDEFGHJKLMNPQRTUVWXY3479';
// "Windows · Chrome" from a browser's user agent, for the question on the phone
const uaWords = ua => { const os = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '?';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : ''; return os + (br ? ' · ' + br : ''); };
// voice commands (app/voicerun.js) use Home's own API as the person who spoke: a random key known only to this process,
// accepted only on a connection from this machine that did not come in on the home-network listener
const VOICE_KEY = require('node:crypto').randomBytes(24).toString('hex');
function userOf(req) {
  if (req.headers['x-home-voice'] === VOICE_KEY && LOOPBACK(req.socket.remoteAddress) && !isLan(req)) {
    const u = db.prepare('SELECT id, name, role, lang FROM users WHERE id=?').get(Number(req.headers['x-home-voice-user'])); if (u) return u;
  }
  const ru = cloudAgent.relayUser(req); if (ru) { const u = relayLocalUser(ru); if (u) u.padmin = ru.padmin === true; return u; }
  const t = cookies(req).tl_s; if (!t) return null;
  const r = db.prepare('SELECT u.id, u.name, u.role, u.lang, s.exp FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=?').get(t);
  return r && r.exp > Date.now() ? r : null;
}
const isLan = req => !!(req.socket && req.socket.isLan);   // came in on the home-network address
// the client's address: proxy headers count only when the request comes from a proxy on this machine (Cloudflare tunnel,
// nginx), otherwise anybody could send a made-up header and get around the password-guessing limit
const LOOPBACK = a => /^(127\.|::1$|::ffff:127\.)/.test(String(a || ''));
const ipOf = req => {
  const a = req.socket.remoteAddress; if (isLan(req) || !LOOPBACK(a)) return a;
  const h = req.headers, xf = String(h['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean);
  return String(h['cf-connecting-ip'] || h['x-real-ip'] || xf[xf.length - 1] || a);
};
// home network, VPN or this machine: where the very first account may be created
const PRIVATE_IP = a => /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(a) || /^(::1$|f[cd][0-9a-f]{2}:|fe80:)/i.test(a);
// the session cookie gets "Secure" when the page came over HTTPS (through a proxy on this machine)
const viaHttps = req => LOOPBACK(req.socket.remoteAddress) && (String(req.headers['x-forwarded-proto'] || '') === 'https' || /"scheme":"https"/.test(String(req.headers['cf-visitor'] || '')));
const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const hasUsers = () => !!db.prepare('SELECT 1 FROM users LIMIT 1').get();
// passkeys: open challenges (5 minutes), the page's host and the origins a browser may sign for
const waChal = new Map();
const waTidy = () => { const n = Date.now(); for (const [k, v] of waChal) if (v.exp < n) waChal.delete(k); while (waChal.size > 500) waChal.delete(waChal.keys().next().value); };
const hostOf = req => String(req.headers.host || 'localhost').replace(/:\d+$/, '').toLowerCase();
const originsOf = req => { const h = String(req.headers.host || '').toLowerCase(); return [(viaHttps(req) ? 'https://' : 'http://') + h, 'https://' + h.replace(/:443$/, ''), ...(/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(h) ? ['http://' + h] : [])]; };
const fails = new Map();   // ip -> [times], slows down password guessing

// ── http ──
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
function send(res, code, obj, headers = {}) {
  const body = typeof obj === 'string' ? obj : JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': typeof obj === 'string' ? 'text/plain; charset=utf-8' : 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(body);
}
function readBody(req) {
  return new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > 1e5) { bad(Object.assign(new Error('too big'), { status: 413 })); req.destroy(); } else ch.push(c); }); req.on('end', () => { try { const j = ch.length ? JSON.parse(Buffer.concat(ch).toString()) : {}; ok(j !== null && typeof j === 'object' ? j : {}); } catch { bad(Object.assign(new Error('bad json'), { status: 400 })); } }); });
}
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin', 'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'" };

function roomView(room, zrs) {
  const v = zrs.map(zoneView); const lead = v[0];
  if (v.length === 1) return { ...lead, name: room.name, roomId: room.id, members: [{ aid: lead.aid, name: lead.name, temp: lead.temp, target: lead.target, heating: lead.heating, batteryLow: lead.batteryLow, battery: lead.battery, batt: lead.batt }] };
  const avg = k => { const a = v.map(x => x[k]).filter(x => x != null); return a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length * 10) / 10 : null; };
  const adv = v.flatMap(x => x.advice || []); const rank = { high: 0, mid: 1, low: 2 };
  return { ...lead, name: room.name, roomId: room.id, temp: avg('temp'), humidity: avg('humidity'),
    heating: v.some(x => x.heating), off: v.every(x => x.off), batteryLow: v.some(x => x.batteryLow),
    battery: v.some(x => x.battery != null) ? Math.min(...v.filter(x => x.battery != null).map(x => x.battery)) : null, batt: v.some(x => x.batt === 'low') ? 'low' : v.every(x => x.batt === 'ok') ? 'ok' : null,
    open: v.map(x => x.open).sort((a, b) => (a ? a.state === 'open' ? 0 : 1 : 2) - (b ? b.state === 'open' ? 0 : 1 : 2))[0] || null,
    window: v.map(x => x.window).find(Boolean) || null, vent: v.map(x => x.vent).find(Boolean) || null, boost: v.map(x => x.boost).find(Boolean) || null, fail: v.some(x => x.fail),
    advice: adv.length ? [adv.sort((a, b) => (rank[a.level] ?? 3) - (rank[b.level] ?? 3))[0]] : [],
    members: v.map(x => ({ aid: x.aid, name: x.name, temp: x.temp, target: x.target, heating: x.heating, batteryLow: x.batteryLow, battery: x.battery, batt: x.batt })) };
}
async function manualSet(aid, t, who) {
  for (const a of members(aid)) {                 // every radiator in the room
    await setZone(a, t, 1);
    delete st.vent[a]; delete st.win[a]; st.ring[a] = [];   // the user decided: no automatic restore later
    const zr = db.prepare('SELECT * FROM zones WHERE aid=?').get(a);
    if (zr && zr.sched_on) { const w = wanted(a); const now = new Date(); const mm = now.getHours() * 60 + now.getMinutes(); st.override[a] = { until: w && w.next ? now.getTime() + (w.next.min - mm) * 60000 : now.getTime() + 6 * 3600000, temp: t }; }
    st.sent[a] = { temp: t, at: Date.now() };
  }
  note(aid, TK('user', { u: who, t: Number(t) }));
  setTimeout(poll, 1500);
}
// Home Assistant bridge (MQTT discovery), switched on in the settings
let HA = null, haUrl = null;
function haTick() {
  const cfg = getS('haBridge', null); const url = cfg && cfg.on && cfg.url;
  if (url !== haUrl) { if (HA) { HA.close(); HA = null; } haUrl = url || null; if (url) HA = require('./habridge').create(url, { rooms: () => roomsView(), setRoom: async (aid, v) => { if (READONLY) return; await manualSet(aid, clampRoom(aid, Math.round(Math.max(5, Math.min(25, v)) * 2) / 2), 'Home Assistant'); } }); }
  if (HA) { try { HA.sync(); } catch {} }
}
function widgetData(lg) {
  const rooms = roomsView().map(r => ({ name: roomTr(r.name, lg), t: r.temp ?? null, s: r.target ?? null, h: !!r.heating, hum: r.humidity ?? null }));
  const w = getS('weather', null), ps = presState(); const ts = rooms.map(r => r.t).filter(x => x != null);
  let next = null; for (const r of roomsView()) { const n = r.plan && r.plan.next; if (!n) continue; const mid = new Date(); mid.setHours(0, 0, 0, 0); let at = mid.getTime() + n.min * 60000; if (at < Date.now()) at += 86400000; if (!next || at < next.at) next = { at, temp: n.temp, room: roomTr(r.name, lg) }; }
  return { at: Date.now(), house: ts.length ? Math.round(ts.reduce((a, b) => a + b, 0) / ts.length * 10) / 10 : null, out: w && w.temp != null ? Math.round(w.temp * 10) / 10 : null,
    who: ps ? ps.state : null, next: next ? { ...next, hm: new Date(next.at).toTimeString().slice(0, 5) } : null, rooms, label: { de: 'Zuhause', en: 'Home', ro: 'Acasa' }[lg] || 'Home', outL: { de: 'Draußen', en: 'Outside', ro: 'Afara' }[lg] || 'Outside' };
}
function roomsView() {
  ensureRooms();
  const all = db.prepare('SELECT * FROM zones ORDER BY sort, aid').all();
  return db.prepare('SELECT * FROM rooms ORDER BY sort, id').all().map(r => { const zr = all.filter(z => z.room_id === r.id); return zr.length ? houseZone(r, roomView(r, zr)) : null; }).filter(Boolean);
}
function zoneView(zr) {
  const z = live.zones.find(x => x.aid === zr.aid) || {};
  const w = zr.sched_on ? wanted(zr.aid) : null;
  const ov = st.override[zr.aid];
  return {
    aid: zr.aid, name: zr.name, sched: !!zr.sched_on, temp: z.temp ?? null, target: z.target ?? null, humidity: z.humidity ?? null,
    heating: z.heating === 1, off: z.mode === 0, batteryLow: z.batteryLow === 1 || z.batteryLow === true, battery: z.battery ?? null, batt: battOf(z),
    plan: w ? { temp: w.temp, why: w.why, next: w.next } : null,
    override: ov && Date.now() < ov.until ? { until: ov.until, temp: ov.temp, src: ov.src || null, at: ov.at || null, prev: ov.prev ?? null } : null,
    rate: warmRate(zr.aid),
    window: st.win[zr.aid] ? { since: st.win[zr.aid].since, minutes: Math.round((Date.now() - st.win[zr.aid].since) / 60000), forgotten: (Date.now() - st.win[zr.aid].since) / 60000 >= winCfg().remind, heatingBack: st.win[zr.aid].restored } : null,
    open: openOf(z, st.win[zr.aid], st.maybe[zr.aid]),
    vent: st.vent[zr.aid] ? { until: st.vent[zr.aid].until, pause: !!st.vent[zr.aid].pause, guard: !!st.vent[zr.aid].guard } : null,
    boost: st.boost[zr.aid] && !st.boost[zr.aid].silent ? { until: st.boost[zr.aid].until } : null,
    fail: st.fail[zr.aid] && st.fail[zr.aid].alerted ? true : false, valve: z.valve ?? null, sensor: z.sensor || null, trvTemp: z.trvTemp ?? null, stuck: !!(st.stuck[zr.aid] && st.stuck[zr.aid].alerted), lock: limitsOf(zr.aid).lock, limits: limitsOf(zr.aid), caps: (() => { const [d, dev] = drvOf(zr.aid); return d && d.caps ? d.caps(dev) : {}; })(),
    advice: insights.advise(z, db.prepare('SELECT at, temp, hum FROM samples WHERE aid=? AND at > ? ORDER BY at').all(zr.aid, Date.now() - 3 * 3600000), outdoor()),
  };
}

async function api(req, res, url) {
  const p = url.pathname; const m = req.method;
  if (p === '/internal/hk-event' && m === 'POST') { const ra = req.socket.remoteAddress; if (!/^(::ffff:)?127\.0\.0\.1$|^::1$/.test(ra)) return send(res, 403, { error: 'local only' }); await readBody(req).catch(() => ({})); setTimeout(poll, 300); return send(res, 200, { ok: true }); }
  // "coming home" from the phone's location (iPhone Shortcuts / Android Tasker automation): one secret link per person
  if (p === '/hook/geo') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const hooks = getS('geoHooks', {}) || {}; const k = String(url.searchParams.get('k') || ''); const h = k.length >= 20 && hooks[k];
    const sv = String(url.searchParams.get('s') || ''); if (!h || !['home', 'away', 'coming', 'sleep', 'wake'].includes(sv)) return send(res, 404, { error: 'hook' });
    if (sv === 'sleep' || sv === 'wake') { plus.sleepSet(sv, h.name); Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50); return send(res, 200, { ok: true, state: sv }); }
    // owner's house: arriving / on the way home warms the rooms through the house engine
    if (CASA_URL && HEAT_VIA && sv !== 'away') { try { await houseCall('/coming', { who: h.name }); } catch (e) { console.error('coming', e.message); } if (sv === 'coming') return send(res, 200, { ok: true, state: sv }); }
    if (sv === 'coming') return send(res, 200, { ok: true, state: sv });
    h.state = sv; h.at = Date.now(); setS('geoHooks', hooks); geoApply(h.name, sv); return send(res, 200, { ok: true, state: sv });
  }
  // Alexa skill (0.108.0): Amazon's signature is checked here, the first skill that calls is pinned, then it runs like the Command button as that person
  if (p.startsWith('/hook/alexa/') && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const raw = await readRaw(req), hooks = getS('alexaHooks', {}) || {}, k = p.slice(12), h = k.length >= 20 && hooks[k];
    if (!h) return send(res, 404, { error: 'hook' });
    const bad = await alexa.verify(req.headers, raw, ALEXA_TEST); if (bad) { console.error('alexa refused:', bad); return send(res, 400, { error: 'alexa', why: bad }); }
    const b = JSON.parse(raw.toString('utf8')), app = String((b.session && b.session.application && b.session.application.applicationId) || (b.context && b.context.System && b.context.System.application && b.context.System.application.applicationId) || '');
    if (h.app && h.app !== app) return send(res, 403, { error: 'skill' });
    const u = db.prepare('SELECT id, name, role, lang FROM users WHERE id=?').get(h.uid); if (!u) return send(res, 404, { error: 'hook' });
    let heard = null;
    const out = await alexa.handle(b, async text => { heard = text; const o = await voiceText(u, text, 'alexa'); return o; });
    h.app = h.app || app; h.at = Date.now(); if (heard) h.last = { text: heard, reply: out.response && out.response.outputSpeech ? out.response.outputSpeech.text : '' };
    setS('alexaHooks', { ...(getS('alexaHooks', {}) || {}), [k]: h });
    return send(res, 200, out);
  }
  // iPhone app (0.109.0): its widgets and Siri use a key of their own, no login (like the Alexa link). GET .../state = the
  // widget summary, POST {text, lang} = a voice command as that person (the same as the Command button)
  if (p.startsWith('/hook/app/')) {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const [k, what] = p.slice(10).split('/'), hooks = getS('appHooks', {}) || {}, h = k && k.length >= 20 && Object.prototype.hasOwnProperty.call(hooks, k) && hooks[k];
    const u = h && db.prepare('SELECT id, name, role, lang FROM users WHERE id=?').get(h.uid);
    if (!u) return send(res, 404, { error: 'hook' });
    const lg = ['de', 'en', 'ro'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : /^(de|en|ro)/.test(u.lang || '') ? u.lang.slice(0, 2) : getS('lang', 'de');
    if (what === 'state' && m === 'GET') return send(res, 200, widgetData(lg), { 'Cache-Control': 'no-store' });
    if (!what && m === 'POST') {
      const b = await readBody(req).catch(() => ({})), text = String(b.text || '').trim().slice(0, 300);
      if (!text) return send(res, 400, { error: 'text' });
      const o = await voiceText(u, text, 'app', ['de', 'ro'].includes(b.lang) ? b.lang : null);
      h.at = Date.now(); h.last = { text, reply: o.reply }; setS('appHooks', { ...(getS('appHooks', {}) || {}), [k]: h });
      return send(res, 200, o);
    }
    return send(res, 404, { error: 'hook' });
  }
  if (p === '/api/changelog') { let c = []; try { c = JSON.parse(fs.readFileSync(path.join(__dirname, 'changelog.json'), 'utf8')); } catch {} return send(res, 200, { version: VERSION, latest: getS('latest', null), entries: c }); }
  if (PUBLIC_DEMO) {
    if (m === 'POST') { const ip = ipOf(req); const f = (fails.get('d' + ip) || []).filter(x => Date.now() - x < 60000); if (f.length >= 60) return send(res, 429, { error: 'wait' }); f.push(Date.now()); fails.set('d' + ip, f); }
  if (p === '/api/hello') return send(res, 200, { users: true, user: 'Demo', version: VERSION, demo: true, publicDemo: true, readonly: false, lang: 'de' });
    if (['/api/register', '/api/login', '/api/logout', '/api/password', '/api/setup/pair', '/api/setup/unpair', '/api/settings'].includes(p) && m === 'POST') return send(res, 403, { error: 'demo' });
    if (p === '/api/zone' && m === 'POST') { const b = await readBody(req); if (b.sched == null) return send(res, 403, { error: 'demo' }); db.prepare('UPDATE zones SET sched_on=? WHERE aid=?').run(b.sched ? 1 : 0, String(b.aid)); return send(res, 200, { ok: true }); }
  }
  // hosted on our server: nothing that looks at a local network (it would be OURS), no local radios/bridges
  if (HOSTED && (['/api/network', '/api/presence/scan', '/api/presence/phone', '/api/setup/discover', '/api/setup/pair', '/api/setup/unpair', '/api/hk/pairings', '/api/hk/unpair', '/api/matter', '/api/zigbee', '/api/zigbee/permit', '/api/lan'].includes(p) || (p === '/api/ha' && m === 'POST'))) return send(res, 404, { error: 'hosted' });
  if (p === '/api/hello') { const u = userOf(req); return send(res, 200, { users: hasUsers(), hosted: HOSTED, cloud: !!(req.socket && req.socket.isRelay), padmin: !!(u && u.padmin), user: u ? u.name : null, version: VERSION, demo: !!hkMock, readonly: READONLY && !HEAT_VIA, via: !!HEAT_VIA, lang: (u && u.lang) || getS('lang', 'de'), lan: isLan(req), lanOn: !!LAN_URL }); }
  if (p === '/api/register' && m === 'POST') {
    if (hasUsers()) return send(res, 403, { error: 'exists' });
    // a fresh install reachable from the internet: the first (admin) account only from the home network, so a stranger
    // cannot claim it first; REGISTER_ANYWHERE=1 lifts this for setups that need it
    if (!PRIVATE_IP(ipOf(req)) && process.env.REGISTER_ANYWHERE !== '1') return send(res, 403, { error: 'lanfirst' });
    const b = await readBody(req);
    if (!b.name || String(b.pass || '').length < 8) return send(res, 400, { error: 'pass8' });
    db.prepare('INSERT INTO users (name, pass) VALUES (?,?)').run(String(b.name).slice(0, 40), hash(String(b.pass)));
    return login(res, String(b.name), req);
  }
  // QR login (owner 2026-12-13): a PC shows a QR code and a short code; the phone where you are logged in to Home approves it,
  // the PC gets its own session. Pending logins live 3 minutes in memory; the PC polls with a secret that is not in the QR.
  if (p.startsWith('/api/qrlogin/') && !PUBLIC_DEMO) {
    const now = Date.now(); for (const [k, x] of qrPend) if (x.exp < now - 60000) qrPend.delete(k);
    if (p === '/api/qrlogin/start' && m === 'POST') {
      const ip = ipOf(req), f = (qrHits.get(ip) || []).filter(t => now - t < 15 * 60000);
      if (f.length >= 20 || qrPend.size > 500) return send(res, 429, { error: 'wait' }); f.push(now); qrHits.set(ip, f);
      const id = crypto.randomBytes(24).toString('base64url'), secret = crypto.randomBytes(24).toString('base64url');
      let code; do { code = Array.from(crypto.randomBytes(6), b => QR_ABC[b % QR_ABC.length]).join(''); } while ([...qrPend.values()].some(x => x.code === code));
      const host = /^[\w.:-]{1,100}$/.test(String(req.headers.host || '')) ? req.headers.host : 'localhost';
      qrPend.set(id, { secret: sha(secret), code, exp: now + 180000, ip, ua: String(req.headers['user-agent'] || '').slice(0, 300), user: null });
      const link = `${viaHttps(req) ? 'https' : 'http'}://${host}/#qr=${id}`;
      return send(res, 200, { id, secret, code: code.slice(0, 3) + '-' + code.slice(3), svg: qr.svg(link), exp: 180 });
    }
    if (p === '/api/qrlogin/poll' && m === 'GET') {
      const x = qrPend.get(String(url.searchParams.get('id') || ''));
      if (!x || x.secret !== sha(String(url.searchParams.get('s') || ''))) return send(res, 404, { error: 'gone' });
      if (x.denied) { qrPend.delete(url.searchParams.get('id')); return send(res, 200, { denied: true }); }
      if (!x.user) return send(res, 200, x.exp < now ? { expired: true } : { wait: true, left: Math.round((x.exp - now) / 1000) });
      qrPend.delete(url.searchParams.get('id'));
      const u = db.prepare('SELECT name FROM users WHERE id=?').get(x.user); if (!u) return send(res, 404, { error: 'gone' });
      return login(res, u.name, req);
    }
    // the phone: what asks to be logged in (by the id from the QR or the short code), then yes / no
    const u = userOf(req); if (!u) return send(res, 401, { error: 'login' });
    const b = m === 'POST' ? await readBody(req) : {};
    const tries = (qrHits.get('u:' + u.id) || []).filter(t => now - t < 15 * 60000);
    if (tries.length >= 10) return send(res, 429, { error: 'wait' });
    const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const hit = b.id ? [String(b.id), qrPend.get(String(b.id))] : code.length === 6 ? [...qrPend.entries()].find(([, x]) => x.code === code) : null;
    const x = hit && hit[1];
    if (!x || x.exp < now || x.user || x.denied) { tries.push(now); qrHits.set('u:' + u.id, tries); return send(res, 404, { error: 'gone' }); }
    if (p === '/api/qrlogin/info' && m === 'POST') return send(res, 200, { id: hit[0], device: uaWords(x.ua), here: x.ip === ipOf(req), left: Math.round((x.exp - now) / 1000) });
    if (p === '/api/qrlogin/answer' && m === 'POST') {
      if (b.ok === true) { x.user = u.id; note(null, TK('qrLogged', { n: u.name, d: uaWords(x.ua) })); } else x.denied = true;
      return send(res, 200, { ok: true });
    }
    return send(res, 404, { error: 'not found' });
  }
  if (p === '/api/login' && m === 'POST') {
    const ip = ipOf(req); const f = (fails.get(ip) || []).filter(t => Date.now() - t < 15 * 60000);
    if (f.length >= 10) return send(res, 429, { error: 'wait' });
    const b = await readBody(req);
    // per name too (guessing from many addresses): 30 wrong passwords in an hour lock that name for the rest of the hour
    const nk = 'n:' + String(b.name || '').trim().toLowerCase().slice(0, 40); const fn = (fails.get(nk) || []).filter(t => Date.now() - t < 3600000);
    if (fn.length >= 30) return send(res, 429, { error: 'wait' });
    // name without case and spaces (phones write "Anna" on their own)
    let u = db.prepare('SELECT * FROM users WHERE lower(name)=lower(?)').get(String(b.name || '').trim());
    if (!u || !check(String(b.pass || ''), u.pass)) {
      u = await legacyLogin(String(b.pass || ''));   // the passwords of a previous panel keep working (owner's house)
      if (!u) { f.push(Date.now()); fails.set(ip, f); fn.push(Date.now()); fails.set(nk, fn); return send(res, 401, { error: 'wrong' }); }
    }
    const tu = db.prepare('SELECT totp, totp_used FROM users WHERE id=?').get(u.id) || {};
    if (tu.totp) {   // the second step: the 6-digit code from the authenticator app
      if (!String(b.code || '').trim()) return send(res, 401, { error: 'code' });
      const step = wa.totpCheck(tu.totp, b.code, tu.totp_used ?? -1);
      if (step == null) { f.push(Date.now()); fails.set(ip, f); fn.push(Date.now()); fails.set(nk, fn); return send(res, 401, { error: 'codeWrong' }); }
      db.prepare('UPDATE users SET totp_used=? WHERE id=?').run(step, u.id);
    }
    return login(res, u.name, req);
  }
  // passkey login (0.101.0): options with a fresh challenge, then the browser's answer; no name needed
  if (p === '/api/passkey-login' && m === 'POST' && !PUBLIC_DEMO) {
    const ip = ipOf(req); const f = (fails.get(ip) || []).filter(t => Date.now() - t < 15 * 60000);
    if (f.length >= 10) return send(res, 429, { error: 'wait' });
    const b = await readBody(req);
    if (b.op === 'options') { const c = wa.challenge(); waChal.set('login:' + c, { exp: Date.now() + 300000 }); waTidy(); return send(res, 200, { challenge: c, rpId: hostOf(req), has: db.prepare('SELECT COUNT(*) n FROM passkeys WHERE rp=?').get(hostOf(req)).n > 0 }); }
    const cr = b.cred || {}; let chal = null; try { chal = JSON.parse(wa.unb64u(cr.clientDataJSON).toString()).challenge; } catch {}
    const ch = chal && waChal.get('login:' + chal); if (ch) waChal.delete('login:' + chal);
    const pk = db.prepare('SELECT * FROM passkeys WHERE id=?').get(String(cr.id || ''));
    if (!ch || ch.exp < Date.now() || !pk) { f.push(Date.now()); fails.set(ip, f); return send(res, 401, { error: 'passkey' }); }
    try {
      const n = wa.verifyAuth(cr, chal, originsOf(req), { jwk: JSON.parse(pk.jwk), rpId: pk.rp, counter: pk.counter });
      db.prepare('UPDATE passkeys SET counter=?, last=? WHERE id=?').run(n, Date.now(), pk.id);
    } catch (e) { f.push(Date.now()); fails.set(ip, f); return send(res, 401, { error: 'passkey' }); }
    const u = db.prepare('SELECT name FROM users WHERE id=?').get(pk.user_id); if (!u) return send(res, 401, { error: 'passkey' });
    return login(res, u.name, req);
  }
  // forgot password: a 6-digit code goes as push to the phones of that account (no e-mail needed) and into the server log
  // (docker logs / pm2 logs) for whoever runs the machine. 15 minutes, 5 tries, the answer never says whether the name exists.
  if (p === '/api/forgot' && m === 'POST' && !PUBLIC_DEMO) {
    const ip = ipOf(req); const f = (forgotHits.get(ip) || []).filter(t => Date.now() - t < 3600000);
    if (f.length >= 5) return send(res, 429, { error: 'wait' }); f.push(Date.now()); forgotHits.set(ip, f);
    const b = await readBody(req); const u = db.prepare('SELECT * FROM users WHERE lower(name)=lower(?)').get(String(b.name || '').trim());
    if (u) {
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
      db.prepare('DELETE FROM pw_resets WHERE user_id=?').run(u.id);
      db.prepare('INSERT INTO pw_resets (user_id, hash, exp, tries) VALUES (?,?,?,0)').run(u.id, sha(code), Date.now() + 15 * 60000);
      console.log(`[forgot] password reset code for "${u.name}": ${code} (15 min)`);
      await pushUser(u.id, { de: 'Passwort zurücksetzen', en: 'Reset password', ro: 'Resetare parola' }, { de: `Code: ${code}. Gilt 15 Minuten. Nicht angefragt? Einfach ignorieren.`, en: `Code: ${code}. Valid for 15 minutes. Not you? Just ignore it.`, ro: `Cod: ${code}. Valabil 15 minute. Nu ai cerut? Ignora mesajul.` });
    }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/forgot/reset' && m === 'POST' && !PUBLIC_DEMO) {
    const b = await readBody(req); const u = db.prepare('SELECT * FROM users WHERE lower(name)=lower(?)').get(String(b.name || '').trim());
    const r = u && db.prepare('SELECT * FROM pw_resets WHERE user_id=?').get(u.id);
    if (!r || r.exp < Date.now() || r.tries >= 5) return send(res, 400, { error: 'code' });
    db.prepare('UPDATE pw_resets SET tries=tries+1 WHERE user_id=?').run(u.id);
    const got = Buffer.from(sha(String(b.code || '').trim())), want = Buffer.from(r.hash);
    if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return send(res, 400, { error: 'code' });
    if (String(b.pass || '').length < 8) return send(res, 400, { error: 'pass8' });
    db.prepare('UPDATE users SET pass=?, totp=NULL, totp_used=NULL WHERE id=?').run(hash(String(b.pass)), u.id);   // lost phone: the codes go off too
    db.prepare('DELETE FROM pw_resets WHERE user_id=?').run(u.id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); db.prepare('DELETE FROM lan_tickets WHERE user_id=?').run(u.id);
    return login(res, u.name, req);
  }
  // iPhone widget (owner 2026-12-11): read-only house summary with a secret key (no login), for Scriptable or Shortcuts
  if (p === '/api/widget' && m === 'GET') {
    const W = getS('widget', null), k = Buffer.from(String(url.searchParams.get('k') || '')), want = Buffer.from(String((W && W.key) || ''));
    if (!W || !W.key || k.length !== want.length || !crypto.timingSafeEqual(k, want)) return send(res, 404, { error: 'nf' });
    return send(res, 200, widgetData(W.lang || getS('lang', 'de')), { 'Cache-Control': 'no-store' });
  }
  const user = PUBLIC_DEMO ? { id: 0, name: 'Demo', role: 'demo' } : userOf(req);
  if (!user) return send(res, 401, { error: 'login' });
  // family accounts: may change temperatures, air rooms, mark windows, set away, get notifications; nothing else
  const FAMILY_OK = ['/api/voice', '/api/app-link', '/api/lan', '/api/lang', '/api/things/act', '/api/logout', '/api/set', '/api/resume', '/api/vent', '/api/boost', '/api/geo', '/api/window', '/api/away', '/api/push', '/api/password', '/api/sleep', '/api/scenes/run', '/api/layout', '/api/fav/act'];
  // home-network link: a ticket that logs this person in on the LAN address (only accepted there), so the app
  // still opens on the home Wi-Fi when the internet is down. Renewed by the app, the old one is dropped.
  if (p === '/api/lan' && m === 'POST') {
    if (!LAN_URL || isLan(req) || !user.id) return send(res, 200, { url: null });
    const b = await readBody(req).catch(() => ({}));
    if (b.old) db.prepare('DELETE FROM lan_tickets WHERE hash=? AND user_id=?').run(sha(b.old), user.id);
    db.prepare('DELETE FROM lan_tickets WHERE exp < ?').run(Date.now());
    const tk = crypto.randomBytes(24).toString('hex');
    db.prepare('INSERT INTO lan_tickets VALUES (?,?,?)').run(sha(tk), user.id, Date.now() + 180 * 86400000);
    return send(res, 200, { url: LAN_URL + '/lan?t=' + tk, base: LAN_URL });
  }
  if (user.role === 'family' && m === 'POST' && !FAMILY_OK.includes(p)) return send(res, 403, { error: 'family' });
  if (p === '/api/sleep' && m === 'POST') { const b = await readBody(req); plus.sleepSet(b.on ? 'sleep' : 'wake', user.name); Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50); return send(res, 200, { sleep: plus.sleepOn() }); }
  if (p === '/api/hist/list' && m === 'GET') return send(res, 200, { list: hist.list() });
  if ((p === '/api/hist' || p === '/api/hist/csv') && m === 'GET') {
    const id = url.searchParams.get('id') || '', prop = url.searchParams.get('prop') || '', range = url.searchParams.get('range') || '24h';
    if (!/^[a-z]:[\w:.\-/]{1,160}$/.test(id) || !/^[a-zA-Z]{1,20}$/.test(prop) || !['24h', '7d', '30d', '1y'].includes(range)) return send(res, 400, { error: 'hist' });
    if (p === '/api/hist') return send(res, 200, { id, prop, range, points: hist.series(id, prop, range) });
    const body = hist.csv(id, prop, range); res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="home-${prop}-${range}.csv"`, 'Cache-Control': 'no-store' }); return res.end(body);
  }
  if (p === '/api/hist/energy' && m === 'GET') return send(res, 200, hist.energy(powerCt(), Date.now(), getS('estPower', null)));
  if (p === '/api/hist/energy' && m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); const b = await readBody(req);
    if ('ct' in b) { const v = b.ct == null || b.ct === '' ? null : Number(b.ct); if (v != null && !(v > 0 && v < 200)) return send(res, 400, { error: 'ct' }); setS('powerCt', v); }
    // estimate for devices without a meter: on/off switch and watts per device (off by default)
    if ('estOn' in b || b.estW || Array.isArray(b.estFixed)) { const e = getS('estPower', null) || { on: false, w: {} }; if ('estOn' in b) e.on = !!b.estOn;
      if (!e.w) e.w = {};
      if (b.estW) { const id = String(b.estW.id || ''); if (!/^[\w:.\-]{1,80}$/.test(id)) return send(res, 400, { error: 'id' });
        const on = b.estW.on === '' || b.estW.on == null ? null : Number(b.estW.on), off = b.estW.off === '' || b.estW.off == null ? null : Number(b.estW.off);
        if ((on != null && !(on > 0 && on < 5000)) || (off != null && !(off >= 0 && off < 500))) return send(res, 400, { error: 'watt' });
        if (on == null && off == null) delete e.w[id]; else e.w[id] = { on, off }; }
      if (Array.isArray(b.estFixed)) { if (b.estFixed.length > 30) return send(res, 400, { error: 'fixed' });
        const fx = []; for (const f of b.estFixed) { const name = String((f && f.name) || '').trim().slice(0, 60), w = Number(f && f.w);
          if (!name && !(w > 0)) continue; if (!name || !(w > 0 && w < 5000)) return send(res, 400, { error: 'fixed' }); fx.push({ name, w: Math.round(w * 10) / 10 }); }
        e.fixed = fx; }
      setS('estPower', e); }
    return send(res, 200, hist.energy(powerCt(), Date.now(), getS('estPower', null))); }
  // start page per person: which blocks, in which order, and favourite scenes / devices
  if (p === '/api/layout' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req); const BL = ['favs', 'rooms', 'scenes', 'week'];
    const order = (Array.isArray(b.order) ? b.order : []).filter(x => BL.includes(x)); for (const x of BL) if (!order.includes(x)) order.push(x);
    const hidden = (Array.isArray(b.hidden) ? b.hidden : []).filter(x => BL.includes(x));
    const favs = [...new Set((Array.isArray(b.favs) ? b.favs : []).filter(x => typeof x === 'string' && (/^scene:[a-z0-9]{1,12}$/.test(x) || /^[a-qs-z]:[\w:.\-/]{1,160}$/.test(x))))].slice(0, 24);
    const all = getS('homeLayout', {}) || {}; all[user.id] = { order, hidden, favs }; setS('homeLayout', all); return send(res, 200, all[user.id]);
  }
  if (p === '/api/fav/act' && m === 'POST') {
    const b = await readBody(req); const id = String(b.id || ''); if (!/^[a-qs-z]:[\w:.\-/]{1,160}$/.test(id) || typeof b.on !== 'boolean') return send(res, 400, { error: 'fav' });
    try { if (id.startsWith('c:')) { if (!CASA_URL || PUBLIC_DEMO) return send(res, 404, { error: 'thing' }); await casaAct(id, 'on', b.on); itemsCache.casaAt = 0; } else { await thingAct(id, 'on', b.on); itemsCache.at = 0; } return send(res, 200, { ok: true }); }
    catch (e) { return send(res, 400, { error: String(e.message).slice(0, 80) }); }
  }
  if (p === '/api/awaydev' && m === 'GET') return send(res, 200, awayDev.view());
  if (p === '/api/awaydev' && m === 'POST') {   // one device's choices {id, mode, min, back, night, nightDo, standbyW, standbyMin, idleMin} (nothing chosen = removed), or {report}
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (/^family/.test(user.role || '')) return send(res, 403, { error: 'admin' });
    const b = await readBody(req); if (typeof b.report === 'boolean') { setS('awayDevReport', b.report); return send(res, 200, awayDev.view()); }
    const id = String(b.id || ''); if (!/^[a-z]:[\w:./-]{1,120}$/.test(id)) return send(res, 400, { error: 'value' });
    const c = { ...(getS('awayDev', {}) || {}) }; const { id: _i, ...e } = b; c[id] = e;
    try { return send(res, 200, { cfg: awayDev.save(c) }); } catch (e) { return send(res, 400, { error: e.code || 'value' }); }
  }
  if (p === '/api/autos' && m === 'GET') {   // rules, scenes, their traces and what can be picked
    let items = []; try { items = await autoItems(); } catch {}
    return send(res, 200, { ...autos.view(), items: items.map(x => ({ id: x.id, kind: x.kind, name: x.name, ...(x.tn ? { tn: x.tn } : {}), values: x.values || {} })), sun: (() => { const w = getS('weather', null); return w ? { rise: w.sunrise, set: w.sunset } : null; })(), presence: !!(presState() || (HEAT_VIA && CASA_URL)), price: !!(dynNow() || erules.tier()), demo: PUBLIC_DEMO });
  }
  if (p === '/api/autos' && m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); try { const c = autos.save(await readBody(req)); return send(res, 200, { ...autos.view(), ...c }); } catch (e) { return send(res, 400, { error: e.code || 'autos' }); } }
  if (p === '/api/autos/test' && m === 'POST') { try { return send(res, 200, await autos.test((await readBody(req)).rule)); } catch (e) { return send(res, 400, { error: e.code || 'autos' }); } }
  if (p === '/api/autos/run' && m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); try { return send(res, 200, { acts: await autos.runRule(String((await readBody(req)).id || ''), user.name) }); } catch (e) { return send(res, 400, { error: e.code || 'autos' }); } }
  if (p === '/api/scenes/run' && m === 'POST') { try { return send(res, 200, { acts: await autos.runScene(String((await readBody(req)).id || ''), user.name) }); } catch (e) { return send(res, 400, { error: e.code || 'scene' }); } }
  if (p === '/api/scenes/snap' && m === 'POST') { try { return send(res, 200, { do: await autos.snapshot((await readBody(req)).ids) }); } catch (e) { return send(res, 400, { error: 'scene' }); } }
  if (p === '/api/erules') {
    if (m === 'GET') { let items = []; try { items = (await deviceItems()).filter(x => ['outlet', 'meter', 'light'].includes(x.kind)).map(x => ({ id: x.id, kind: x.kind, name: x.name, on: x.values && x.values.on, power: x.values && x.values.power })); } catch {} return send(res, 200, { ...erules.view(), items, gain: erules.m14aGain(Number((getS('erules', {}) || {}).hpKwh) || null) }); }
    if (user.role === 'family') return send(res, 403, { error: 'family' }); if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    try { const c = erules.clean(await readBody(req)); setTimeout(() => erules.tick().catch(() => {}), 50); return send(res, 200, { ...erules.view(), cfg: c }); } catch (e) { return send(res, 400, { error: e.code || 'erules' }); }
  }
  if (['/api/plus', '/api/heater', '/api/hkv', '/api/oil', '/api/hpcheck'].includes(p)) { const r = await plus.api(req, res, p, m, user, readBody, send); if (r != null) return; }
  // full family access: everything except inviting people and pairing/unpairing the thermostats (main user only)
  if (user.role === 'family_full' && (p === '/api/users' || (m === 'POST' && ['/api/setup/pair', '/api/setup/unpair', '/api/register', '/api/hkbridge'].includes(p)))) return send(res, 403, { error: 'family' });
  // with HEAT_VIA the other controller runs airing, boost, away and the care rules: refuse instead of pretending
  if (HEAT_VIA && m === 'POST' && [].concat(CASA_URL ? [] : ['/api/away', '/api/limits']).concat(houseOn() ? [] : ['/api/plan', '/api/copy-plan', '/api/energy/apply']).includes(p)) return send(res, 409, { error: 'via' });   // with the house engine the plan is edited there
  if (p === '/api/lang' && m === 'POST') {   // the person's own language, kept on the account so every phone shows the same
    const b = await readBody(req); if (!['de', 'en', 'ro'].includes(b.lang)) return send(res, 400, { error: 'lang' });
    db.prepare('UPDATE users SET lang=? WHERE id=?').run(b.lang, user.id); return send(res, 200, { ok: true });
  }
  if (p === '/api/cloud' && !CLOUD_ON) return send(res, 404, { error: 'off' });
  if (p === '/api/cloud') {   // remote access through home.jurma.site: link with a code from the portal, unlink
    if (user.role !== 'admin' && user.role != null) return send(res, 403, { error: 'family' });
    const c = getS('cloud', null);
    if (m === 'GET') return send(res, 200, { url: (c && c.url) || CLOUD_URL, linked: !!(c && c.key), name: c && c.name, at: c && c.at, ...cloudAgent.status() });
    const b = await readBody(req);
    if (b.unlink) { await cloudAgent.unlink(c); setS('cloud', null); return send(res, 200, { ok: true }); }
    let what;
    if (b.email) { if (!b.pass) return send(res, 400, { error: 'wrong' }); what = { email: String(b.email).slice(0, 200), pass: String(b.pass).slice(0, 200), otp: String(b.otp || '').slice(0, 10), name: String(b.name || getS('homeName', '') || '').slice(0, 40) }; }
    else { if (!/^[A-Za-z0-9 -]{8,12}$/.test(String(b.code || ''))) return send(res, 400, { error: 'code' }); what = String(b.code); }
    try { const nc = await cloudAgent.link(CLOUD_URL, what); setS('cloud', nc); cloudAgent.loop(cloudCfg, VERSION); return send(res, 200, { ok: true, name: nc.name }); }
    catch (e) { return send(res, 400, { error: ['code', 'wrong', 'unverified', 'wait', 'max', 'otp', 'otpWrong'].includes(e.code) ? e.code : 'net' }); }
  }
  if (p === '/api/users' && m === 'GET') { if (/^family/.test(user.role || '')) return send(res, 403, { error: 'family' }); return send(res, 200, { users: db.prepare('SELECT id, name, role FROM users ORDER BY id').all(), max: FAMILY_MAX }); }
  if (p === '/api/users' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req); const nm = String(b.name || '').trim().slice(0, 40);
    if (b.op === 'add') {
      if (db.prepare("SELECT COUNT(*) n FROM users WHERE role LIKE 'family%'").get().n >= FAMILY_MAX) return send(res, 409, { error: 'fammax', max: FAMILY_MAX });
      if (!nm) return send(res, 400, { error: 'name' }); if (String(b.pass || '').length < 8) return send(res, 400, { error: 'pass8' });
      if (db.prepare('SELECT 1 FROM users WHERE name=?').get(nm)) return send(res, 409, { error: 'exists' });
      db.prepare('INSERT INTO users (name, pass, role) VALUES (?,?,?)').run(nm, hash(String(b.pass)), b.full ? 'family_full' : 'family'); return send(res, 200, { ok: true });
    }
    if (b.op === 'role') { const u = db.prepare('SELECT * FROM users WHERE id=?').get(Number(b.id)); if (!u || !/^family/.test(u.role || '')) return send(res, 400, { error: 'user' }); db.prepare('UPDATE users SET role=? WHERE id=?').run(b.full ? 'family_full' : 'family', u.id); return send(res, 200, { ok: true }); }
    if (b.op === 'pass') { const u = db.prepare('SELECT * FROM users WHERE id=?').get(Number(b.id)); if (!u || !/^family/.test(u.role || '')) return send(res, 404, { error: 'nf' }); if (String(b.pass || '').length < 8) return send(res, 400, { error: 'pass8' }); db.prepare('UPDATE users SET pass=? WHERE id=?').run(hash(String(b.pass)), u.id); db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); db.prepare('DELETE FROM lan_tickets WHERE user_id=?').run(u.id); return send(res, 200, { ok: true }); }
    if (b.op === 'del') { const u = db.prepare('SELECT * FROM users WHERE id=?').get(Number(b.id)); if (!u || !/^family/.test(u.role || '')) return send(res, 400, { error: 'user' }); db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); db.prepare('DELETE FROM lan_tickets WHERE user_id=?').run(u.id); db.prepare('DELETE FROM users WHERE id=?').run(u.id); return send(res, 200, { ok: true }); }
    return send(res, 400, { error: 'op' });
  }
  if (p === '/api/logout' && m === 'POST') { db.prepare('DELETE FROM sessions WHERE token=?').run(cookies(req).tl_s); return send(res, 200, { ok: true }, { 'Set-Cookie': 'tl_s=; Path=/; Max-Age=0' }); }


  // ── devices beyond the heating: cameras now, more kinds follow (app/things) ──
  if (p === '/api/things' && m === 'GET') {
    const rows = db.prepare('SELECT t.*, r.name room FROM things t LEFT JOIN rooms r ON r.id = t.room_id ORDER BY t.sort, t.id').all();
    const admin = !/^family$/.test(user.role || '');
    let hk = [];     // HomeKit accessories of every pairing (lights, plugs, purifiers, sensors, covers, locks ...)
    if (DRV.homekit) { try { hk = (await DRV.homekit.things()).things.filter(x => x.kind !== 'error' || admin).map(x => ({ ...x, id: 'h:' + x.key, hk: true })); } catch (e) { if (!/ECONNREFUSED|not found/.test(e.message)) console.error('hk things', e.message); } }
    if (hkMock && hkMock.things) hk = hkMock.things().map(x => ({ ...x, id: 'h:' + x.key, hk: true }));
    let casa = [];   // CASA_URL: devices run by another local engine (owner's house: purifier, dishwasher, Alexa lights)
    if (CASA_URL) { try { const r = await fetch(CASA_URL + '/things', { signal: AbortSignal.timeout(5000) }); if (r.ok) casa = (await r.json()).things.map(x => ({ ...x, id: 'c:' + x.id, ext: true })); } catch (e) { console.error('casa', e.message); } }
    // Shelly, Hue, Tasmota, WLED: asked live (local network, a few ms), shown like HomeKit accessories
    const loc = (await Promise.all(rows.filter(r => things.KINDS[r.kind] && things.KINDS[r.kind].multi).map(async r => {
      try { return (await Promise.race([things.KINDS[r.kind].items(JSON.parse(r.cfg || '{}')), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 7000))])).map(x => ({ ...x, id: `d:${r.id}:${x.key}`, room: r.room, ...(things.KINDS[r.kind].single && r.name ? { name: r.name } : {}) })); }
      catch (e) { return admin ? [{ id: `d:${r.id}:`, key: '', kind: 'error', name: r.name, error: e.message }] : []; }
    }))).flat();
    hk = hk.concat(loc);
    if (DRV.fritz && DRV.fritz.things) { try { hk = hk.concat((await DRV.fritz.things()).map(x => ({ ...x, id: 'f:' + x.key }))); } catch (e) { if (admin) hk.push({ id: 'f:', key: '', kind: 'error', name: 'FRITZ!Box', error: e.message }); } }
    if (DRV.zigbee && DRV.zigbee.things) { try { hk = hk.concat((await DRV.zigbee.things()).map(x => ({ ...x, id: 'z:' + x.key }))); } catch (e) { if (admin) hk.push({ id: 'z:', key: '', kind: 'error', name: 'Zigbee', error: e.message }); } }
    for (const n of Object.keys(EXT)) if (DRV[n]) { try { hk = hk.concat((await DRV[n].things()).map(x => ({ ...x, id: EXT[n].pfx + ':' + x.key }))); } catch (e) { if (admin) hk.push({ id: EXT[n].pfx + ':', key: '', kind: 'error', name: EXT[n].label, error: e.message }); } }
    if (DRV.matter) { try { hk = hk.concat((await DRV.matter.things()).map(x => ({ ...x, id: 'm:' + x.key }))); } catch (e) { if (admin) hk.push({ id: 'm:', key: '', kind: 'error', name: 'Matter', error: e.message }); } }
    return send(res, 200, { kinds: things.kinds(), admin, casaPanel: casaOn(), ext: casa, hk, hkOn: !!(DRV.homekit || hkMock), matterOn: !!DRV.matter, setup: admin ? getS('setup', null) : null, cloudLinked: !!(getS('cloud', null) || {}).key, things: rows.map(r => ({ id: r.id, kind: r.kind, name: r.name, room_id: r.room_id, room: r.room, at: r.at, state: JSON.parse(r.state || 'null'), cfg: admin ? things.publicCfg(r.kind, JSON.parse(r.cfg || '{}')) : undefined })) });
  }
  if (p === '/api/things' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req);
    if (b.op === 'del') { db.prepare('DELETE FROM things WHERE id=?').run(Number(b.id)); return send(res, 200, { ok: true }); }
    const old = b.id ? db.prepare('SELECT * FROM things WHERE id=?').get(Number(b.id)) : null;
    if (b.id && !old) return send(res, 404, { error: 'thing' });
    const kind = old ? old.kind : String(b.kind || ''); const K = things.KINDS[kind]; if (!K) return send(res, 400, { error: 'kind' });
    let cfg; try { cfg = things.cleanCfg(kind, b.cfg || {}, old ? JSON.parse(old.cfg || '{}') : {}); } catch (e) { return send(res, 400, { error: e.message }); }
    const name = String(b.name || '').trim().slice(0, 60) || K.label[getS('lang', 'de')] || K.label.de;
    const rid = b.room_id && db.prepare('SELECT id FROM rooms WHERE id=?').get(Number(b.room_id)) ? Number(b.room_id) : null;
    let state; try { if (K.prepare) cfg = await K.prepare(cfg); state = { ...(await K.poll(cfg)), error: null }; } catch (e) { state = { ok: false, error: String(e.message).slice(0, 120) }; }
    if (b.test) return send(res, 200, { state });
    if (K.prepare && !state.ok && state.error === 'link') return send(res, 200, { state });
    if (!state.ok && (state.error === 'tv code' || state.error === 'tv code2')) return send(res, 200, { state });   // Android TV: the code on the TV screen goes into the form, then save again   // Hue: nothing saved until the bridge button was pressed
    let id = old ? old.id : null;
    if (old) db.prepare('UPDATE things SET name=?, room_id=?, cfg=?, state=?, at=? WHERE id=?').run(name, rid, JSON.stringify(cfg), JSON.stringify(state), Date.now(), id);
    else id = Number(db.prepare('INSERT INTO things (kind, name, room_id, cfg, state, at, sort) VALUES (?,?,?,?,?,?,(SELECT COALESCE(MAX(sort),-1)+1 FROM things))').run(kind, name, rid, JSON.stringify(cfg), JSON.stringify(state), Date.now()).lastInsertRowid);
    return send(res, 200, { id, state });
  }
  if (p === '/api/cheapest' && m === 'GET') {   // ct/kWh = EUR/MWh / 10
    const q = new URL(req.url, 'http://x').searchParams; const h = Math.min(8, Math.max(0.5, Number(q.get('h')) || 3)), w = Math.min(24, Math.max(1, Number(q.get('within')) || 12));
    await Promise.race([dynTick(true), new Promise(r => setTimeout(r, 10000))]).catch(() => {});
    const c = cheapest(h, w); return c ? send(res, 200, c) : send(res, 404, { error: 'noprices' });
  }
  if (p === '/api/things/at') {   // switch a plug on later (e.g. at the cheapest hour); one waiting switch per device
    const list = (getS('thingAt', []) || []).filter(x => x.at > Date.now() - 3600000);
    if (m === 'GET') return send(res, 200, { list });
    const b = await readBody(req); const id = String(b.id || ''); if (!/^[dzmfh]:[\w:.-]{1,120}$/.test(id)) return send(res, 400, { error: 'thing' });
    const rest = list.filter(x => x.id !== id);
    if (b.cancel) { setS('thingAt', rest); return send(res, 200, { ok: true }); }
    const at = Number(b.at); if (!(at > Date.now() - 60000 && at < Date.now() + 25 * 3600000)) return send(res, 400, { error: 'at' });
    const offAt = Number(b.offAt) > at && Number(b.offAt) < at + 12 * 3600000 ? Number(b.offAt) : null;
    rest.push({ id, at, offAt, by: user.name, done: false }); setS('thingAt', rest.slice(-50)); return send(res, 200, { ok: true });
  }
  if (p === '/api/things/act' && m === 'POST') {
    const b = await readBody(req); const id = String(b.id || '');
    if (id.startsWith('f:')) { if (!DRV.fritz) return send(res, 404, { error: 'thing' }); if (!((b.prop === 'on' && typeof b.value === 'boolean') || (b.prop === 'brightness' && typeof b.value === 'number' && Number.isFinite(b.value)))) return send(res, 400, { error: 'value' }); try { await DRV.fritz.thing(id.slice(2), b.prop, b.value); return send(res, 200, { ok: true }); } catch (e) { return send(res, 400, { error: e.message }); } }
    if (id[1] === ':' && EXT_P[id[0]]) {   // Homematic IP / Bosch
      const n = EXT_P[id[0]]; if (!DRV[n]) return send(res, 404, { error: 'thing' });
      if (!((b.prop === 'on' && typeof b.value === 'boolean') || (['brightness', 'targetPosition'].includes(b.prop) && typeof b.value === 'number' && Number.isFinite(b.value)))) return send(res, 400, { error: 'value' });
      try { await DRV[n].thing(id.slice(2), b.prop, b.value); return send(res, 200, { ok: true }); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (id.startsWith('m:')) {   // Matter device
      if (!DRV.matter) return send(res, 404, { error: 'thing' }); const prop = String(b.prop || ''); const v = b.value;
      if (!/^[a-zA-Z]{1,20}$/.test(prop) || !(typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)))) return send(res, 400, { error: 'value' });
      try { await DRV.matter.thing(id.slice(2), prop, v); return send(res, 200, { ok: true }); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (id.startsWith('z:')) {   // Zigbee light / plug via zigbee2mqtt
      if (!DRV.zigbee || !DRV.zigbee.thing) return send(res, 404, { error: 'thing' });
      if (!((b.prop === 'on' && typeof b.value === 'boolean') || (b.prop === 'brightness' && typeof b.value === 'number' && Number.isFinite(b.value)))) return send(res, 400, { error: 'value' });
      try { await DRV.zigbee.thing(id.slice(2), b.prop, b.value); return send(res, 200, { ok: true }); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (id.startsWith('d:')) {   // Shelly / Hue / Tasmota / WLED
      const mm = /^d:(\d+):([\w:.-]{1,80})$/.exec(id); const prop = String(b.prop || ''); const v = b.value;
      const r = mm && db.prepare('SELECT * FROM things WHERE id=?').get(Number(mm[1])); const K = r && things.KINDS[r.kind];
      if (!K || !K.act) return send(res, 404, { error: 'thing' });
      if (!/^[a-zA-Z]{1,20}$/.test(prop) || !(typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)))) return send(res, 400, { error: 'value' });
      try { await K.act(JSON.parse(r.cfg || '{}'), mm[2], prop, v); return send(res, 200, { ok: true }); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (id.startsWith('h:')) {   // HomeKit accessory: one property at a time
      const prop = String(b.prop || ''); if (!/^[a-zA-Z]{1,20}$/.test(prop)) return send(res, 400, { error: 'prop' });
      const v = b.value; if (!(typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)))) return send(res, 400, { error: 'value' });
      try { if (hkMock && hkMock.thing) hkMock.thing(id.slice(2), prop, v); else if (DRV.homekit) await DRV.homekit.thing(id.slice(2), prop, v); else return send(res, 404, { error: 'thing' }); return send(res, 200, { ok: true }); }
      catch (e) { return send(res, 400, { error: e.message }); }
    }
    if (PUBLIC_DEMO || !CASA_URL) return send(res, 403, { error: 'demo' });
    if (!id.startsWith('c:')) return send(res, 400, { error: 'thing' });
    if (/^c:(pc:|guest$)/.test(id) && /^family/.test(user.role || '')) return send(res, 403, { error: 'admin' });   // computers and the guest Wi-Fi: main users only
    const body = { id: id.slice(2) }; for (const k of ['on', 'fan', 'level', 'program', 'delayMin']) if (b[k] != null) body[k] = b[k]; if (b.auto === true) body.auto = true; if (b.startAt === 2 || b.startAt === 3) body.startAt = b.startAt; if (typeof b.early === 'boolean') body.early = b.early; if (b.stop === true) body.stop = true; if (b.allow === true && id === 'c:dishwasher') { if (/^family/.test(user.role || '')) return send(res, 403, { error: 'admin' }); body.allow = true; } if (b.opts && typeof b.opts === 'object') body.opts = { HalfLoad: b.opts.HalfLoad === true, IntensivZone: b.opts.IntensivZone === true, VarioSpeedPlus: b.opts.VarioSpeedPlus === true };
    try { const r = await fetch(CASA_URL + '/things/act', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(30000) }); const j = await r.json().catch(() => ({})); return send(res, r.ok ? 200 : 400, r.ok ? { ok: true, ...(typeof j.url === 'string' && /^https:\/\/[\w.-]*home-connect\.com\//.test(j.url) ? { url: j.url, code: String(j.code || '').slice(0, 20) } : {}) } : { error: j.error || 'HTTP ' + r.status }); }
    catch (e) { return send(res, 502, { error: e.message }); }
  }
  if ((p === '/api/things/snap' || p === '/api/things/live') && m === 'GET') {
    const r = db.prepare('SELECT * FROM things WHERE id=?').get(Number(url.searchParams.get('id'))); const K = r && things.KINDS[r.kind];
    if (!K || !K.snap) return send(res, 404, { error: 'thing' });
    const cfg = JSON.parse(r.cfg || '{}');
    try {
      if (p === '/api/things/live') { if (await K.live(cfg, res)) return; return send(res, 404, { error: 'nolive' }); }
      const c = snapCache.get(r.id); let s = c && Date.now() - c.at < 900 ? c.s : null;
      if (!s) { s = await K.snap(cfg); snapCache.set(r.id, { at: Date.now(), s }); }
      res.writeHead(200, { 'Content-Type': s.type, 'Cache-Control': 'no-store', 'Content-Length': s.buf.length, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'" });
      return res.end(s.buf);
    } catch (e) { if (!res.headersSent) return send(res, 502, { error: String(e.message).slice(0, 120) }); return; }
  }
  if (p === '/api/weekly') return send(res, 200, weekly());
  if (p === '/api/review') return send(res, 200, review());
  if (p === '/api/shadow' && m === 'GET') return send(res, 200, getS('shadow', null) || { since: null, rooms: {}, eps: [] });
  if (p === '/api/engine') {   // who runs the heating in the owner's house: Home or the house engine (plan B switch)
    if (!(HEAT_VIA && CASA_URL) || !houseOn()) return send(res, 404, { error: 'house' });
    const view = () => ({ source: 'casa', homeOk: false, ...(house.engine || {}), wantsAt, shadow: shadowSum() });
    if (m === 'GET') return send(res, 200, view());
    if (m === 'POST') {
      if (user.role !== 'admin' && user.role != null) return send(res, 403, { error: 'family' });
      const b = await readBody(req); if (!['home', 'casa'].includes(b.source)) return send(res, 400, { error: 'source' });
      if (b.source === 'home') await wantsPush();
      try { await houseCall('/source', { source: b.source, who: user.name }); return send(res, 200, view()); } catch (e) { return send(res, e.message === 'nohome' ? 409 : 502, { error: e.message }); }
    }
  }
  if (p === '/api/shadow' && m === 'DELETE') { if (user.role !== 'admin' && user.role != null) return send(res, 403, { error: 'family' }); setS('shadow', null); return send(res, 200, { ok: true }); }
  if (p === '/api/widget-key' && m === 'GET') { const W = getS('widget', null), c = getS('cloud', null); return send(res, 200, { key: W && W.key || null, cloud: c && c.house ? { url: c.url, house: c.house } : null }); }
  if (p === '/api/widget-key' && m === 'POST') {
    if (PUBLIC_DEMO || /^family$/.test(user.role || '')) return send(res, 403, { error: 'role' });
    const b = await readBody(req); if (b.op === 'off') setS('widget', null); else setS('widget', { key: crypto.randomBytes(16).toString('hex'), lang: user.lang || getS('lang', 'de'), at: Date.now() });
    return send(res, 200, { ok: true });
  }
  if (p === '/api/dyn' && m === 'GET') {   // next 24 h of exchange prices, hourly, with Home's level (cheap / mid / dear)
    const d = getS('dynPrices', null); if (!d || !careCfg().dyn) return send(res, 200, { on: !!careCfg().dyn, hours: [] });
    const t0 = Math.floor(Date.now() / 3600000) * 3600, hrs = [];
    for (let h = 0; h < 24; h++) { const a = t0 + h * 3600, l = []; for (let k = 0; k < d.s.length; k++) if (d.s[k] >= a && d.s[k] < a + 3600 && d.p[k] != null) l.push(d.p[k]); if (l.length) hrs.push({ at: a * 1000, p: Math.round(l.reduce((x, y) => x + y, 0) / l.length * 10) / 10 }); }
    if (hrs.length < 12) return send(res, 200, { on: true, hours: [] });
    const so = hrs.map(x => x.p).sort((a, b) => a - b), q1 = so[Math.floor(so.length * 0.25)], q3 = so[Math.floor(so.length * 0.75)];
    return send(res, 200, { on: true, shift: Number(careCfg().dynShift) || 1, hours: hrs.map(x => ({ ...x, level: x.p <= q1 ? 'cheap' : x.p >= q3 ? 'dear' : 'mid' })) });
  }
  if (p === '/api/day-home' && m === 'POST') {   // 'at home today' (or tomorrow): this day is heated like a weekend day
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req); const d = new Date(Date.now() + (b.tomorrow ? 86400000 : 0)); const k = sched.ymd(d);
    let L = (getS('dayHome', []) || []).filter(x => x >= sched.ymd(new Date())); L = b.on ? [...new Set([...L, k])] : L.filter(x => x !== k); setS('dayHome', L);
    note(null, TK(b.on ? 'dayHomeOn' : 'dayHomeOff', { d: k })); Object.keys(st.sent).forEach(x => delete st.sent[x]); setTimeout(scheduleTick, 50); daysPush();
    return send(res, 200, { ok: true });
  }
  if (p === '/api/learn' && m === 'GET') return send(res, 200, { list: getS('learnOn', true) === false ? [] : learnSuggest(), on: getS('learnOn', true) !== false });
  if (p === '/api/learn' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req);
    if (b.op === 'on') { setS('learnOn', !!b.on); return send(res, 200, { ok: true }); }
    const sg = learnSuggest().find(x => x.id === String(b.id)); if (!sg) return send(res, 404, { error: 'gone' });
    if (b.op === 'no') { const d = getS('learnDismiss', {}) || {}; d[sg.id] = Date.now(); setS('learnDismiss', d); return send(res, 200, { ok: true }); }
    if (b.op === 'yes') { try { await learnApply(sg, user.name); smartCount('learn'); return send(res, 200, { ok: true }); } catch (e) { return send(res, 502, { error: e.message }); } }
    return send(res, 400, { error: 'op' });
  }
  if (p === '/api/check') return send(res, 200, { list: health(), push: getS('healthPush', true) !== false });
  if (p === '/api/check-push' && m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); setS('healthPush', !!(await readBody(req)).on); return send(res, 200, { ok: true }); }
  if (p === '/api/push' && m === 'GET') {
    const ep = url.searchParams.get('endpoint'); const s = ep && db.prepare('SELECT topics FROM push_subs WHERE endpoint=?').get(ep);
    return send(res, 200, { key: vapid().publicKey, topics: TOPICS, subscribed: !!s, mine: s ? JSON.parse(s.topics) : null, devices: db.prepare('SELECT COUNT(*) n FROM push_subs').get().n });
  }
  if (p === '/api/push' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req);
    if (b.op === 'test') return send(res, 200, { sent: await notify('test', TK('heat'), TK('pushTest'), 'test') });
    const sub = b.sub || {}; if (!/^https:\/\//.test(String(sub.endpoint || '')) || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) return send(res, 400, { error: 'sub' });
    if (b.op === 'off') { db.prepare('DELETE FROM push_subs WHERE endpoint=?').run(sub.endpoint); return send(res, 200, { ok: true }); }
    const topics = (Array.isArray(b.topics) ? b.topics : TOPICS).filter(x => TOPICS.includes(x));
    db.prepare('INSERT INTO push_subs (endpoint, p256dh, auth, user_id, topics, created, lang) VALUES (?,?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh, auth=excluded.auth, topics=excluded.topics, lang=excluded.lang').run(String(sub.endpoint), String(sub.keys.p256dh), String(sub.keys.auth), user.id, JSON.stringify(topics), Date.now(), ['de', 'en', 'ro'].includes(b.lang) ? b.lang : null);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/rooms' && m === 'POST') {
    const b = await readBody(req); const nm = x => String(x || '').trim().slice(0, 40);
    const maxSort = () => (db.prepare('SELECT MAX(sort) m FROM rooms').get().m ?? -1) + 1;
    if (b.op === 'rename') { if (!nm(b.name)) return send(res, 400, { error: 'name' }); db.prepare('UPDATE rooms SET name=? WHERE id=?').run(nm(b.name), Number(b.id)); }
    else if (b.op === 'move') {
      const list = db.prepare('SELECT id FROM rooms ORDER BY sort, id').all().map(r => r.id); const i = list.indexOf(Number(b.id)); const j = i + (b.dir < 0 ? -1 : 1);
      if (i >= 0 && j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; list.forEach((id, k) => db.prepare('UPDATE rooms SET sort=? WHERE id=?').run(k, id)); }
    } else if (b.op === 'assign') {           // move a thermostat into a room (existing id, or a new room with name)
      const aid = String(b.aid); const z = db.prepare('SELECT * FROM zones WHERE aid=?').get(aid); if (!z) return send(res, 404, { error: 'device' });
      let rid = Number(b.room);
      if (b.room === 'new') { if (!nm(b.name)) return send(res, 400, { error: 'name' }); rid = Number(db.prepare('INSERT INTO rooms (name, sort) VALUES (?,?)').run(nm(b.name), maxSort()).lastInsertRowid); }
      else if (!db.prepare('SELECT 1 FROM rooms WHERE id=?').get(rid)) return send(res, 404, { error: 'room' });
      const lead = db.prepare('SELECT * FROM zones WHERE room_id=? AND aid<>? ORDER BY sort, aid').get(rid, aid);
      db.prepare('UPDATE zones SET room_id=? WHERE aid=?').run(rid, aid);
      if (lead) {                              // joins a room: takes over its schedule
        db.prepare('UPDATE zones SET sched_on=? WHERE aid=?').run(lead.sched_on, aid);
        db.prepare('DELETE FROM blocks WHERE aid=?').run(aid);
        db.prepare('INSERT INTO blocks SELECT ?, day, min, temp FROM blocks WHERE aid=?').run(aid, lead.aid);
        delete st.sent[aid]; delete st.override[aid];
      }
      ensureRooms(); setTimeout(scheduleTick, 50);
    } else if (b.op === 'device') { if (!nm(b.name)) return send(res, 400, { error: 'name' }); db.prepare('UPDATE zones SET name=? WHERE aid=?').run(nm(b.name), String(b.aid)); }
    else if (b.op === 'delete') {             // its thermostats get their own rooms again
      db.prepare('UPDATE zones SET room_id=NULL WHERE room_id=?').run(Number(b.id)); db.prepare('DELETE FROM rooms WHERE id=?').run(Number(b.id)); ensureRooms();
    } else return send(res, 400, { error: 'op' });
    return send(res, 200, { ok: true });
  }
  if (p === '/api/state') {
    const zones = roomsView().map(z => ({ ...z, mould: plus.mouldLevel(z) }));
    const devices = db.prepare('SELECT z.aid, z.name, z.room_id, r.name room FROM zones z LEFT JOIN rooms r ON r.id = z.room_id ORDER BY r.sort, z.sort, z.aid').all().map(d => { const l = live.zones.find(x => x.aid === d.aid) || {}; return { ...d, driver: d.aid.split(':')[0], model: l.model || null, temp: l.temp ?? null, battery: l.battery ?? null, batteryLow: l.batteryLow === 1 || l.batteryLow === true, batt: battOf(l), online: !!l.aid && l.online !== false }; });
    const rooms = db.prepare('SELECT id, name, sort FROM rooms ORDER BY sort, id').all();
    return send(res, 200, { pause: pauseState(), pauseCfg: { floor: getS('pauseFloor', 16) || 16, hours: getS('pauseHours', 3) || 3 }, layout: (getS('homeLayout', {}) || {})[user.id] || null, dayProfile: { today: dayType(new Date()), home: getS('dayHome', []).includes(sched.ymd(new Date())), feiertag: feiertage.isHoliday(new Date(), getS('feiertage', '')) }, boostMin: careCfg().boostMin, hum: { min: careCfg().humMin, max: careCfg().humMax, mould: careCfg().humMould }, links: (() => { const l = getS('latest', null) || {}; return { donate: process.env.DONATE_URL || l.donate || null, support: process.env.SUPPORT_URL || !l.support || /jurma\.site\/\?support=home/.test(l.support) ? SUPPORT_URL : l.support }; })(), gifts: false, role: user.role || 'admin', devices, rooms, license: lic(), presence: presState(), ok: live.ok, at: live.at, paired: live.paired, error: live.error, zones, outdoor: outdoor(), location: getS('location', null) ? getS('location').name : null, away: HEAT_VIA && CASA_URL ? (houseOn() && house.presence && house.presence.mode === 'away' ? { temp: house.minTemp || null, until: null, at: house.presence.since, via: true } : null) : getS('away', null), awayVia: !!(HEAT_VIA && CASA_URL), dayType: dayType(new Date()), readonly: READONLY && !HEAT_VIA, via: !!HEAT_VIA, demo: !!hkMock });
  }
  if (p === '/api/set' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    let t = Math.round(Math.max(5, Math.min(25, Number(b.target))) * 2) / 2;
    if (!Number.isFinite(t)) return send(res, 400, { error: 'temp' });
    t = clampRoom(aid, t);
    manualLog(aid, t); st.appSet = { aid, at: Date.now() };
    if (HEAT_VIA) { try { await heatVia(aid, 'set', t, user.name); note(aid, TK('user', { u: user.name, t: Number(t) })); return send(res, 200, { ok: true }); } catch (e) { return send(res, 502, { error: e.message }); } }
    if (READONLY) return send(res, 409, { error: 'readonly' });
    await manualSet(aid, t, user.name);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/resume' && m === 'POST' && HEAT_VIA) { const b = await readBody(req); try { await heatVia(b.aid, 'auto', null, user.name); note(String(b.aid), TK('over')); return send(res, 200, { ok: true }); } catch (e) { return send(res, 502, { error: e.message }); } }
  if (p === '/api/resume' && m === 'POST') { const b = await readBody(req); for (const a of members(b.aid)) { delete st.override[a]; delete st.sent[a]; } setTimeout(scheduleTick, 50); return send(res, 200, { ok: true }); }
  if (p === '/api/zone' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    if (HEAT_VIA && b.sched != null) return send(res, 409, { error: 'via' });   // the other controller runs the plan; a name is only a label here
    if (b.name != null) db.prepare('UPDATE zones SET name=? WHERE aid=?').run(String(b.name).slice(0, 40), aid);
    if (b.sched != null) for (const a of members(aid)) { db.prepare('UPDATE zones SET sched_on=? WHERE aid=?').run(b.sched ? 1 : 0, a); delete st.sent[a]; delete st.override[a]; }
    return send(res, 200, { ok: true });
  }
  const hp = houseOn() ? house.plan[roomOfAid(url.searchParams.get('aid') || '')] : null;
  if (p === '/api/plan' && m === 'GET' && hp) {
    const conv = l => (l || []).map(([tm, c]) => ({ min: hm2min(tm), temp: c }));
    return send(res, 200, { work: conv(hp.work), weekend: conv(hp.weekend), days: Object.fromEntries(Object.entries(hp.days || {}).map(([k, v]) => [k, conv(v)])), todayOwn: dayType(new Date()) === ((getS('weekend', [0, 6]) || []).map(Number).includes(new Date().getDay()) ? 'weekend' : 'work'), weekendDays: getS('weekend', [0, 6]), today: dayType(new Date()), house: { custom: !!hp.custom, night: house.night, local: !!house.local, minTemp: house.minTemp } });
  }
  if (p === '/api/house/auto') {
    if (!houseOn()) return send(res, 404, { error: 'house' });
    try {
      if (m === 'GET') { const r = await fetch(CASA_URL + '/house/auto', { signal: AbortSignal.timeout(5000) }); return send(res, r.status, await r.json()); }
      if (m === 'POST') return send(res, 200, await houseCall('/house/auto', await readBody(req)));
    } catch (e) { return send(res, 502, { error: e.message }); }
  }
  if (p === '/api/house/night' && m === 'POST') {
    if (!houseOn()) return send(res, 404, { error: 'house' });
    const b = await readBody(req); const n = x => { const v = Math.round(Number(x) * 2) / 2; return v >= 16 && v <= 25 ? v : null; };
    if (n(b.temp) == null || n(b.rest) == null) return send(res, 400, { error: 'temp' });
    const flags = {}; for (const k of ['tv', 'windows', 'leaveWindows']) if (typeof b[k] === 'boolean') flags[k] = b[k];
    try { return send(res, 200, await houseCall('/house/night', { temp: n(b.temp), rest: n(b.rest), ...flags })); } catch (e) { return send(res, 502, { error: e.message }); }
  }
  // the week editor: rows for one weekday, saved for that day only, its group (workdays / weekend) or the whole week,
  // for this room or every room. In the owner's house nothing below the house minimum (it would not apply anyway).
  if (p === '/api/plan/day' && m === 'POST') {
    const b = await readBody(req); const dow = Number(b.dow), scope = String(b.scope || '');
    if (!Number.isInteger(dow) || dow < 0 || dow > 6 || !['day', 'group', 'week', 'reset'].includes(scope)) return send(res, 400, { error: 'scope' });
    const cl = scope === 'reset' ? [{ min: 0, temp: 20 }] : sched.clean(Array.isArray(b.rows) ? b.rows : []); if (cl.error || !cl.length) return send(res, 400, { error: cl.error || 'rows' });
    const wk = (getS('weekend', [0, 6]) || []).map(Number), grp = [0, 1, 2, 3, 4, 5, 6].filter(d => wk.includes(d) === wk.includes(dow));
    const change = (work, weekend, days, rows) => {
      days = { ...days };
      if (scope === 'day') days['d' + dow] = rows;
      else if (scope === 'reset') delete days['d' + dow];
      else if (scope === 'group') { if (wk.includes(dow)) weekend = rows; else work = rows; grp.forEach(d => delete days['d' + d]); }
      else { work = rows; weekend = rows; days = {}; }
      return { work, weekend, days };
    };
    try {
      if (houseOn()) {
        const fl = Number(house.minTemp) || 0, hh = x => String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0');
        const rows = cl.map(r => [hh(r.min), Math.max(fl, r.temp)]);
        const rooms = b.allRooms ? Object.keys(house.plan) : [roomOfAid(b.aid)]; if (!rooms.every(r => house.plan[r])) return send(res, 404, { error: 'room' });
        for (const room of rooms) { const hp = house.plan[room]; await houseCall('/house/plan', { room, ...change(hp.work, hp.weekend, hp.days || {}, rows), who: user.name }); }
      } else {
        const aids = b.allRooms ? db.prepare('SELECT aid FROM zones').all().map(x => x.aid) : [String(b.aid)];
        for (const aid of aids) {
          const n = change(planFor(aid, 'work'), planFor(aid, 'weekend'), Object.fromEntries(Object.entries(planDays(aid)).filter(([, v]) => v.length)), cl);
          savePlan(aid, 'work', n.work); savePlan(aid, 'weekend', n.weekend);
          for (let d = 0; d < 7; d++) { if (n.days['d' + d]) savePlan(aid, 'd' + d, n.days['d' + d]); else for (const a of members(aid)) db.prepare('DELETE FROM blocks WHERE aid=? AND day=?').run(a, 'd' + d); }
          for (const a of members(aid)) delete st.sent[a];
        }
        setTimeout(scheduleTick, 50);
      }
      return send(res, 200, { ok: true });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }
  if (houseOn() && (p === '/api/plan' || p === '/api/copy-plan') && m === 'POST') {
    const b = await readBody(req);
    const toRows = l => (Array.isArray(l) ? l : []).map(r => [String(r.time || '').slice(0, 5), Number(r.temp)]);
    try {
      if (p === '/api/plan') { const room = roomOfAid(b.aid); if (!house.plan[room]) return send(res, 404, { error: 'room' }); await houseCall('/house/plan', { room, work: toRows(b.work), weekend: toRows(b.weekend), reset: !!b.reset, who: user.name }); }
      else { const src = house.plan[roomOfAid(b.from)]; if (!src) return send(res, 404, { error: 'room' }); for (const to of [...new Set((b.to || []).map(roomOfAid))]) if (to && to !== roomOfAid(b.from) && house.plan[to]) await houseCall('/house/plan', { room: to, work: src.work, weekend: src.weekend, days: src.days || {}, who: user.name }); }
      return send(res, 200, { ok: true });
    } catch (e) { return send(res, 400, { error: e.message }); }
  }
  if (p === '/api/plan' && m === 'GET') {
    const aid = String(url.searchParams.get('aid'));
    return send(res, 200, { work: planFor(aid, 'work'), weekend: planFor(aid, 'weekend'), days: Object.fromEntries(Object.entries(planDays(aid)).filter(([, v]) => v.length)), todayOwn: dayType(new Date()) === ((getS('weekend', [0, 6]) || []).map(Number).includes(new Date().getDay()) ? 'weekend' : 'work'), weekendDays: getS('weekend', [0, 6]), today: dayType(new Date()) });
  }
  if (p === '/api/plan' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    for (const day of ['work', 'weekend']) {
      if (!Array.isArray(b[day])) continue;
      const rows = sched.clean(b[day]);
      if (rows.error) return send(res, 400, { error: rows.error });
      savePlan(aid, day, rows);
    }
    for (const a of members(aid)) delete st.sent[a]; setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true });
  }
  // one-time import of the tado app's schedule (start -> the user approves at tado -> poll -> apply chosen rooms)
  // Netatmo (0.103.0): the user pastes an access token from dev.netatmo.com; read once, token not kept
  if (p === '/api/netatmo-import' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    if (houseOn()) return send(res, 409, { error: 'house' });
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'role' });
    const b = await readBody(req);
    if (b.step === 'read') {
      const tok = String(b.token || '').trim(); if (!/^[\w|.:-]{20,400}$/.test(tok)) return send(res, 400, { error: 'token' });
      try { netImp = { zones: await netatmoImport.read(tok), until: Date.now() + 15 * 60000 }; }
      catch (e) { netImp = null; return send(res, e.code === 'token' ? 400 : e.code === 'empty' ? 404 : 502, { error: e.code === 'token' ? 'token' : e.code === 'empty' ? 'empty' : 'netatmo' }); }
      return send(res, 200, { state: 'ok', ...importOffer(netImp.zones) });
    }
    if (b.step === 'apply') {
      if (!netImp || netImp.until < Date.now()) { netImp = null; return send(res, 400, { error: 'expired' }); }
      const n = importApply(netImp.zones, b.items, 'netatmoImported'); netImp = null; return send(res, 200, { ok: true, n });
    }
    return send(res, 400, { error: 'step' });
  }
  if (p === '/api/tado-import' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    if (houseOn()) return send(res, 409, { error: 'house' });
    const b = await readBody(req);
    if (b.step === 'start') {
      try { tadoImp = await tadoImport.start(); } catch (e) { return send(res, 502, { error: 'tado', detail: e.message }); }
      return send(res, 200, { code: tadoImp.code, uri: tadoImp.uri });
    }
    if (!tadoImp) return send(res, 400, { error: 'start' });
    if (b.step === 'poll') {
      if (!tadoImp.zones) {
        if (Date.now() > tadoImp.until) { tadoImp = null; return send(res, 410, { error: 'expired' }); }
        if (Date.now() - (tadoImp.polled || 0) < tadoImp.interval * 1000) return send(res, 200, { state: 'pending' });
        tadoImp.polled = Date.now();
        let tok; try { tok = await tadoImport.token(tadoImp.device); } catch (e) { tadoImp = null; return send(res, 502, { error: 'tado', detail: e.message }); }
        if (!tok) return send(res, 200, { state: 'pending' });
        try { tadoImp.zones = await tadoImport.read(tok); } catch (e) { tadoImp = null; return send(res, 502, { error: 'tado', detail: e.message }); }
      }
      return send(res, 200, { state: 'ok', ...importOffer(tadoImp.zones) });
    }
    if (b.step === 'apply' && tadoImp.zones) { const n = importApply(tadoImp.zones, b.items, 'tadoImported'); tadoImp = null; return send(res, 200, { ok: true, n }); }
    return send(res, 400, { error: 'step' });
  }
  // sign-in security (0.101.0): own passkeys and one-time codes. Changes need a session on this Home (not via the portal).
  if (p === '/api/security') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const own = () => db.prepare('SELECT id, name, rp, created, last FROM passkeys WHERE user_id=? ORDER BY created').all(user.id);
    const tu = db.prepare('SELECT totp FROM users WHERE id=?').get(user.id) || {};
    if (m === 'GET') return send(res, 200, { passkeys: own(), host: hostOf(req), totp: !!tu.totp, relay: !!cloudAgent.relayUser(req) });
    const b = await readBody(req);
    if (cloudAgent.relayUser(req)) return send(res, 403, { error: 'relay' });
    if (b.op === 'pkOptions') {
      const c = wa.challenge(); waChal.set('reg:' + user.id, { chal: c, exp: Date.now() + 300000 }); waTidy();
      return send(res, 200, { challenge: c, rp: { id: hostOf(req), name: 'Home' }, user: { id: wa.b64u(Buffer.from('u' + user.id)), name: user.name, displayName: user.name }, exclude: own().filter(x => x.rp === hostOf(req)).map(x => x.id) });
    }
    if (b.op === 'pkAdd') {
      const ch = waChal.get('reg:' + user.id); waChal.delete('reg:' + user.id);
      if (!ch || ch.exp < Date.now()) return send(res, 400, { error: 'expired' });
      let r; try { r = wa.verifyReg(b.cred || {}, ch.chal, originsOf(req)); } catch (e) { return send(res, 400, { error: 'passkey', detail: e.message }); }
      if (own().length >= 20) return send(res, 400, { error: 'many' });
      db.prepare('INSERT OR REPLACE INTO passkeys VALUES (?,?,?,?,?,?,?,?)').run(r.id, user.id, JSON.stringify(r.jwk), r.rpId, r.counter, String(b.name || '').trim().slice(0, 40) || null, Date.now(), null);
      return send(res, 200, { ok: true, passkeys: own() });
    }
    if (b.op === 'pkDel') { db.prepare('DELETE FROM passkeys WHERE id=? AND user_id=?').run(String(b.id), user.id); return send(res, 200, { ok: true, passkeys: own() }); }
    if (b.op === 'totpNew') {
      const sec = wa.totpSecret(); waChal.set('totp:' + user.id, { chal: sec, exp: Date.now() + 900000 });
      const uri = wa.totpUri(sec, user.name); return send(res, 200, { secret: sec.replace(/(.{4})/g, '$1 ').trim(), uri, svg: require('./qr').svg(uri) });
    }
    if (b.op === 'totpOn') {
      const ch = waChal.get('totp:' + user.id); if (!ch || ch.exp < Date.now()) return send(res, 400, { error: 'expired' });
      const step = wa.totpCheck(ch.chal, b.code); if (step == null) return send(res, 400, { error: 'code' });
      waChal.delete('totp:' + user.id); db.prepare('UPDATE users SET totp=?, totp_used=? WHERE id=?').run(ch.chal, step, user.id); return send(res, 200, { ok: true });
    }
    if (b.op === 'totpOff') {
      const u = db.prepare('SELECT pass FROM users WHERE id=?').get(user.id);
      if (!u || !check(String(b.pass || ''), u.pass)) return send(res, 400, { error: 'wrong' });
      db.prepare('UPDATE users SET totp=NULL, totp_used=NULL WHERE id=?').run(user.id); return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: 'op' });
  }
  // "If Home stops" (0.98.0): per room what happens when Home is off, the safety settings, the portal's mail if Home is unreachable
  if (p === '/api/failsafe') {
    if (m === 'POST') {
      if ((user.role || 'admin') !== 'admin' || PUBLIC_DEMO) return send(res, 403, { error: 'role' });
      const b = await readBody(req); if ('alert' in b) setS('fsAlert', !!b.alert); return send(res, 200, { ok: true });
    }
    const seen = new Set(), rooms = [];
    for (const z of live.zones || []) {
      const ms = members(z.aid); if (ms.some(a => seen.has(a))) continue; ms.forEach(a => seen.add(a));
      const zr = db.prepare('SELECT sched_on FROM zones WHERE aid=?').get(z.aid) || {};
      rooms.push({ ...failsafe.room(z, ms), name: roomName(z.aid), planned: !!(zr.sched_on || (houseOn() && house.plan[roomOfAid(z.aid)])) });
    }
    const c = getS('cloud', null) || {};
    return send(res, 200, { rooms, heal: fs.existsSync(HEAL_FLAG), daily: !!getS('backupDaily', false), linked: !!c.key, cloudOn: CLOUD_ON, alert: !!getS('fsAlert', false), hosted: HOSTED, demo: PUBLIC_DEMO, tadoAt: getS('tadoExpAt', 0) });
  }
  // Home's week plan into the tado app (start -> approve at tado -> poll: tado rooms -> apply: chosen pairs)
  if (p === '/api/tado-export' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' });
    const b = await readBody(req);
    if (b.step === 'start') {
      try { tadoExp = await tadoImport.start(); } catch (e) { return send(res, 502, { error: 'tado', detail: e.message }); }
      return send(res, 200, { code: tadoExp.code, uri: tadoExp.uri });
    }
    if (!tadoExp) return send(res, 400, { error: 'start' });
    if (b.step === 'poll') {
      if (!tadoExp.tok) {
        if (Date.now() > tadoExp.until) { tadoExp = null; return send(res, 410, { error: 'expired' }); }
        if (Date.now() - (tadoExp.polled || 0) < tadoExp.interval * 1000) return send(res, 200, { state: 'pending' });
        tadoExp.polled = Date.now();
        try { tadoExp.tok = await tadoImport.token(tadoExp.device); } catch (e) { tadoExp = null; return send(res, 502, { error: 'tado', detail: e.message }); }
        if (!tadoExp.tok) return send(res, 200, { state: 'pending' });
        try { Object.assign(tadoExp, await tadoImport.zones(tadoExp.tok)); } catch (e) { tadoExp = null; return send(res, 502, { error: 'tado', detail: e.message }); }
        tadoExp.until = Date.now() + 15 * 60000;   // the choice must be made within 15 minutes, then the access is dropped
      }
      const norm = x => String(x || '').toLowerCase().replace(/^tado\s+/, '').trim();
      const seen = new Set(), rooms = [];
      for (const z of live.zones || []) { const ms = members(z.aid); if (ms.some(a => seen.has(a))) continue; ms.forEach(a => seen.add(a)); rooms.push({ aid: z.aid, name: roomName(z.aid) }); }
      return send(res, 200, { state: 'ok', rooms, zones: tadoExp.zones.map(z => ({ ...z, match: (rooms.find(r => norm(r.name) === norm(z.name)) || {}).aid || null })) });
    }
    if (b.step === 'apply' && tadoExp.tok) {
      if (Date.now() > tadoExp.until) { tadoExp = null; return send(res, 410, { error: 'expired' }); }
      const ex = tadoExp; tadoExp = null; let n = 0; const failed = [], done = [];
      const wk = (getS('weekend', [0, 6]) || []).map(Number);
      for (const it of Array.isArray(b.items) ? b.items.slice(0, 30) : []) {
        const z = ex.zones.find(x => String(x.id) === String(it.zone)), aid = String(it.aid || '');
        if (!z || !(live.zones || []).some(x => x.aid === aid)) continue;
        const week = [0, 1, 2, 3, 4, 5, 6].map(i => { const own = planFor(aid, 'd' + i); return own.length ? own : planFor(aid, wk.includes(i) ? 'weekend' : 'work'); });
        const tt = tadoImport.timetable(week); if (!tt) { failed.push(z.name); continue; }
        try { await tadoImport.write(ex.tok, ex.home, z.id, tt); n++; done.push(roomName(aid)); } catch (e) { failed.push(z.name); }
      }
      if (n) { note(null, TK('tadoExported', { r: done.join(', ') })); setS('tadoExpAt', Date.now()); }
      return send(res, 200, { ok: true, n, failed });
    }
    return send(res, 400, { error: 'step' });
  }
  if (p === '/api/copy-plan' && m === 'POST') {
    const b = await readBody(req); const from = String(b.from);
    const src = db.prepare('SELECT day, min, temp FROM blocks WHERE aid=?').all(from);
    for (const to of [...new Set((b.to || []).flatMap(x => members(x)))]) {
      if (to === from) continue;
      db.prepare('DELETE FROM blocks WHERE aid=?').run(to);
      const ins = db.prepare('INSERT INTO blocks VALUES (?,?,?,?)'); for (const r of src) ins.run(to, r.day, r.min, r.temp);
      delete st.sent[to];
    }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/away' && m === 'POST') {
    const b = await readBody(req);
    if (HEAT_VIA && CASA_URL) { try { await houseCall('/away', { on: !!b.on, who: user.name }, 45000); return send(res, 200, { ok: true }); } catch (e) { return send(res, 502, { error: 'via', detail: e.message }); } }   // = the engine's Plec / Am venit
    if (!b.on) setS('away', null); else setS('away', { temp: Math.max(5, Math.min(21, Number(b.temp) || 17)), until: b.until ? Number(b.until) : null, at: Date.now() });
    Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/stats') {
    const aid = String(url.searchParams.get('aid')); const range = String(url.searchParams.get('range') || 'day');
    if (!insights.RANGES[range]) return send(res, 400, { error: 'range' });
    const span = insights.RANGES[range].span * 2 + 31 * 86400000;
    const rows = db.prepare('SELECT at, temp, hum, target, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, Date.now() - span);
    const out = db.prepare("SELECT at, temp, hum FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - insights.RANGES[range].span);
    const r = insights.stats(rows, range);
    r.outAvg = out.length ? Math.round(out.reduce((a, x) => a + x.temp, 0) / out.length * 10) / 10 : null;
    return send(res, 200, r);
  }
  if (p === '/api/presence' && m === 'GET') {
    const phones = db.prepare('SELECT p.mac, p.name, n.last_seen, n.host, n.vendor FROM phones p LEFT JOIN netdev n ON n.mac=p.mac').all().map(x => ({ ...x, home: x.last_seen && Date.now() - x.last_seen < presCfg().awayAfter * 60000 }));
    const devices = db.prepare('SELECT * FROM netdev WHERE mac NOT IN (SELECT mac FROM phones) ORDER BY last_seen DESC').all().map(d => ({ ...d, phone: presence.looksLikePhone(d) }));
    const usual = [0, 1, 2, 3, 4, 5, 6].map(dw => { const d = new Date(); d.setDate(d.getDate() + ((dw - d.getDay() + 7) % 7)); const u = usualArrival(d); return u ? { dow: dw, min: u.min, n: u.n } : null; }).filter(Boolean);
    return send(res, 200, { usual, cfg: presCfg(), state: presState(), phones, devices, rules: getS('devRules', {}) || {}, demo: !!hkMock });
  }
  if (p === '/api/ics' && m === 'GET') return send(res, 200, { cfg: getS('icsCfg', null), cache: getS('icsCache', null) });
  if (p === '/api/ics' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req);
    if (!b.url) { setS('icsCfg', null); setS('icsCache', null); return send(res, 200, { ok: true }); }
    try { new URL(String(b.url).replace(/^webcal:/i, 'https:')); } catch { return send(res, 400, { error: 'url' }); }
    const match = String(b.match || '').trim().slice(0, 200); if (match) { try { new RegExp(match); } catch { return send(res, 400, { error: 'match' }); } }
    const kw = k => { const v = String(b[k] == null ? ics.KINDS[k] : b[k]).trim().slice(0, 200); try { new RegExp(v); return v; } catch { return ics.KINDS[k]; } };
    setS('icsCfg', { url: String(b.url).slice(0, 1000), match: match || null, home: kw('home'), away: kw('away') }); await icsTick(true); Object.keys(st.sent).forEach(k => delete st.sent[k]);
    return send(res, 200, { ok: true, cache: getS('icsCache', null) });
  }
  if (p === '/api/devrule' && m === 'POST') {
    const b = await readBody(req); const R = getS('devRules', {}) || {}; const id = Number(b.room);
    if (!db.prepare('SELECT 1 FROM rooms WHERE id=?').get(id)) return send(res, 404, { error: 'room' });
    if (!b.mac) delete R[id];
    else { const tm = x => /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(String(x)) ? String(x) : null; R[id] = { mac: String(b.mac).toLowerCase().slice(0, 17), temp: Math.max(5, Math.min(25, Number(b.temp) || 21)), from: tm(b.from) || '06:00', to: tm(b.to) || '23:00' }; }
    setS('devRules', R); Object.keys(st.sent).forEach(k => delete st.sent[k]); presTick(true).then(() => scheduleTick()).catch(() => {});
    return send(res, 200, { ok: true });
  }
  if (p === '/api/setup' && m === 'POST') {   // setup plan on the Devices page: hide it when done
    if (user.role === 'family') return send(res, 403, { error: 'role' });
    const b = await readBody(req); const cur = getS('setup', null) || { devices: [] };
    setS('setup', { ...cur, devices: Array.isArray(b.devices) ? b.devices.filter(d => typeof d === 'string').slice(0, 12) : cur.devices, remote: typeof b.remote === 'boolean' ? b.remote : cur.remote !== false, done: !!b.done }); return send(res, 200, { ok: true });
  }
  if (p === '/api/doctor') {   // self-check: last result, run now
    if (user.role === 'family') return send(res, 403, { error: 'family' });
    if (m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); await doctor.run(); }
    const d = doctor.state; return send(res, 200, { at: d.at, running: d.running, checks: d.checks, repairs: d.repairs, linked: !!(getS('cloud', null) || {}).key });
  }
  if (p === '/api/network/report' && m === 'GET') {   // "not supported yet": anonymous fingerprint for a GitHub issue
    if (user.role === 'family') return send(res, 403, { error: 'family' });
    const mac = String(url.searchParams.get('mac') || '').toLowerCase(); const d = db.prepare('SELECT * FROM netdev WHERE mac=?').get(mac); if (!d) return send(res, 404, { error: 'device' });
    const one = (await netlist.list({ rows: [d], things: [], phones: [], names: {}, looksLikePhone: presence.looksLikePhone }))[0] || {};
    return send(res, 200, { version: VERSION, ...(await netlist.fingerprint({ ...d, type: one.type })) });
  }
  if (p === '/api/network') {   // every device on the home Wi-Fi, what it is, add to Home (main user and full family)
    if (user.role === 'family') return send(res, 403, { error: 'family' });
    if (m === 'POST') {
      const b = await readBody(req); const mac = String(b.mac || '').toLowerCase(); if (!/^[0-9a-f:]{17}$/.test(mac)) return send(res, 400, { error: 'mac' });
      const nm = getS('netNames', {}) || {}; const v = String(b.name || '').trim().slice(0, 40); if (v) nm[mac] = v; else delete nm[mac]; setS('netNames', nm);
      return send(res, 200, { ok: true });
    }
    const last = db.prepare('SELECT MAX(last_seen) t FROM netdev').get().t || 0;
    let scanning = netScan.running;   // the nmap scan takes up to half a minute: in the background, the page asks again
    if (!scanning && (new URL(req.url, 'http://x').searchParams.get('scan') === '1' || Date.now() - last > 3 * 60000)) { netScan.running = scanning = true; presAt = 0; presTick(true).catch(() => {}).finally(() => { netScan.running = false; }); }
    const devices = await netlist.list({ rows: db.prepare('SELECT * FROM netdev').all(), things: db.prepare('SELECT * FROM things').all(), phones: db.prepare('SELECT * FROM phones').all(), names: getS('netNames', {}) || {}, looksLikePhone: presence.looksLikePhone });
    let hk = [];
    if (DRV.homekit && DRV.homekit.discover) {
      try {
        const mine = new Set(((await DRV.homekit.pairings()).pairings || []).map(x => String(x.id || '').toLowerCase()));
        hk = (await DRV.homekit.discover()).map(x => ({ id: x.id, name: x.name, model: x.model, inHome: mine.has(String(x.id).toLowerCase()), elsewhere: x.paired && !mine.has(String(x.id).toLowerCase()) }));
      } catch {}
    }
    return send(res, 200, { devices, homekit: hk, scanning, scannedAt: db.prepare('SELECT MAX(last_seen) t FROM netdev').get().t || null });
  }
  if (p === '/api/presence/scan' && m === 'POST') { await presTick(true); return send(res, 200, { ok: true }); }
  if (p === '/api/presence/phone' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req); const mac = String(b.mac || '').toLowerCase(); if (!/^[0-9a-f:]{17}$/.test(mac)) return send(res, 400, { error: 'mac' });
    if (b.on) db.prepare('INSERT INTO phones VALUES (?,?) ON CONFLICT(mac) DO UPDATE SET name=excluded.name').run(mac, String(b.name || 'Handy').slice(0, 30)); else db.prepare('DELETE FROM phones WHERE mac=?').run(mac);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/presence/cfg' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req);
    setS('presenceCfg', { on: !!b.on, awayAfter: Math.max(5, Math.min(240, Number(b.awayAfter) || 20)), awayTemp: Math.max(5, Math.min(21, Number(b.awayTemp) || 17)), vacAfter: Math.max(6, Math.min(168, Number(b.vacAfter) || 24)), vacTemp: Math.max(5, Math.min(19, Number(b.vacTemp) || 15)), arrive: !!b.arrive, keepFrom: 'keepFrom' in b ? (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(b.keepFrom)) ? String(b.keepFrom) : '') : (presCfg().keepFrom || '') });
    return send(res, 200, { ok: true });
  }
  if (p === '/api/demo-presence' && m === 'POST') {
    if (!hkMock) return send(res, 403, { error: 'demo only' });
    const b = await readBody(req); demoPres.gone = !!b.gone;
    if (b.gone) db.prepare("UPDATE netdev SET last_seen = ? WHERE host IN ('Annas-iPhone','Pixel-8-Tom')").run(Date.now() - 60 * 60000);   // demo: pretend they left an hour ago
    await presTick(true); setTimeout(scheduleTick, 50); setTimeout(poll, 1500);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/meter') {   // real meter readings (gas m³ or kWh) -> actual use and a yearly figure for the costs
    if (m === 'POST') {
      if (user.role === 'family') return send(res, 403, { error: 'family' });
      const b = await readBody(req); const mt = meterCfg();
      if (b.unit === 'm3' || b.unit === 'kWh') mt.unit = b.unit;
      if (b.factor != null) { const f = Number(String(b.factor).replace(',', '.')); if (f >= 5 && f <= 13) mt.factor = f; }
      if (b.del) mt.reads = mt.reads.filter(r => r.d !== b.del);
      if (b.d != null) {
        const v = Number(String(b.v ?? '').replace(',', '.')); if (!/^\d{4}-\d{2}-\d{2}$/.test(b.d) || !(v >= 0 && v < 1e8) || Date.parse(b.d) > Date.now() + 86400000) return send(res, 400, { error: 'reading' });
        mt.reads = mt.reads.filter(r => r.d !== b.d); mt.reads.push({ d: b.d, v }); mt.reads.sort((x, y) => x.d.localeCompare(y.d));
        const i = mt.reads.findIndex(r => r.d === b.d); if (!isTank() && ((i > 0 && mt.reads[i - 1].v > v) || (i < mt.reads.length - 1 && mt.reads[i + 1].v < v))) { mt.reads = mt.reads.filter(r => r.d !== b.d); return send(res, 400, { error: 'order' }); }
        mt.reads = mt.reads.slice(-60);
      }
      if (b.reserve != null && Number(b.reserve) >= 0 && Number(b.reserve) <= 2000) mt.reserve = Math.round(Number(b.reserve)); if (b.remind != null) mt.remind = !!b.remind;
      setS('meter', mt); if (b.d != null) await Promise.race([Promise.all([meterWx(true), tankTick()]), new Promise(r => setTimeout(r, 9000))]); return send(res, 200, { ok: true, meter: meterView() });
    }
    return send(res, 200, meterView());
  }
  if (p === '/api/tariff' && m === 'POST') {
    const b = await readBody(req); const n = (x, lo, hi) => { const v = Number(String(x ?? '').replace(',', '.')); return v >= lo && v <= hi ? v : null; };
    const fuel = prices.RANGE[b.fuel] ? b.fuel : 'gas';
    const tr = { fuel, auto: !!b.auto, price: b.auto ? null : n(b.price, ...prices.RANGE[fuel]), kwhYear: n(b.kwhYear, 100, 200000), area: n(b.area, 10, 2000) };
    if (!tr.auto && !tr.price) return send(res, 400, { error: 'price' });
    setS('tariff', tr); return send(res, 200, { ok: true });
  }
  if (p === '/api/energy' && m === 'GET') {
    const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - 31 * 86400000);
    const rooms = db.prepare('SELECT * FROM zones ORDER BY sort, aid').all().map(zr => {
      const samples = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(zr.aid, Date.now() - 30 * 86400000);
      const r = energy.roomPlan({ name: zr.name, samples, out, work: planFor(zr.aid, 'work'), weekend: planFor(zr.aid, 'weekend'), dayType, floor: houseFloor(zr.aid) });
      return { aid: zr.aid, name: members(zr.aid).length > 1 ? roomName(zr.aid) + ' · ' + zr.name : roomName(zr.aid), sched: !!zr.sched_on || !!(houseOn() && house.plan[roomOfAid(zr.aid)]), work: planFor(zr.aid, 'work'), weekend: planFor(zr.aid, 'weekend'), ...r };
    });
    return send(res, 200, { rooms, hasOutdoor: out.length > 24, tariff: getS('tariff', null), money: moneyNow(rooms), meter: meterView(), flow: flowAdvice(), eff: tariffNow(), std: prices.standard(getS('priceFeed', null)) });
  }
  if (p === '/api/balance' && m === 'GET') {
    const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - 31 * 86400000);
    const rows = db.prepare('SELECT * FROM zones ORDER BY sort, aid').all().map(zr => {
      const samples = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(zr.aid, Date.now() - 30 * 86400000);
      const lr = learnedRate(zr.aid);
      return { aid: zr.aid, name: members(zr.aid).length > 1 ? roomName(zr.aid) + ' · ' + zr.name : roomName(zr.aid), rate: lr ?? warmRate(zr.aid), learned: lr != null, k: energy.lossK(samples, out) };
    });
    const b = energy.balance(rows);
    // what was changed at the valves, with the warm-up rate 3 weeks before and since then (each change until the next one)
    const steps = db.prepare('SELECT * FROM bal_steps ORDER BY at').all();
    for (const r of b.rooms) r.steps = steps.filter(x => x.aid === r.aid).map((x, i, a) => ({ id: x.id, at: x.at, note: x.note,
      before: warmRateWin(r.aid, x.at - 21 * 86400000, x.at), after: warmRateWin(r.aid, x.at, a[i + 1] ? a[i + 1].at : Date.now()) }));
    // the next room to change: first the most over-supplied (it takes water from the others), then the most under-supplied
    const hi = b.rooms.filter(r => r.verdict === 'high').sort((x, y) => y.rel - x.rel), lo = b.rooms.filter(r => r.verdict === 'low').sort((x, y) => x.rel - y.rel);
    const recent = steps.length && Date.now() - steps[steps.length - 1].at < 3 * 86400000;
    b.next = recent ? { wait: steps[steps.length - 1].at + 3 * 86400000 } : (hi[0] || lo[0]) ? { aid: (hi[0] || lo[0]).aid, verdict: (hi[0] || lo[0]).verdict } : null;
    if (url.searchParams.get('format') === 'html') {
      const lg = String(url.searchParams.get('lang') || getS('lang', 'de')); const X = (k, v) => R(TK(k, v), lg);
      const e = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
      const tr = b.rooms.map(r => `<tr><td>${e(roomTr(r.name, lg))}</td><td>${r.learned ? r.rate.toFixed(2) : '--'}</td><td>${r.k != null ? r.k.toFixed(3) : '--'}</td><td>${r.rel != null ? Math.round(r.rel * 100) + ' %' : '--'}</td><td>${r.verdict ? e(X('bal_' + r.verdict)) : '--'}</td></tr>`).join('');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(`<!DOCTYPE html><html lang="${e(lg)}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(X('balT'))}</title><style>body{font:15px/1.5 system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#1d1d1f}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;padding:6px 4px;text-align:left}small{color:#666}.w{overflow-x:auto}table{font-size:14px}@media (max-width:520px){table{font-size:12.5px}td,th{padding:5px 3px}}@media print{button{display:none}}</style>
<h1>${e(X('balT'))}</h1><p>${e(new Date().toLocaleDateString(lg))} · ${e(X('balP'))}</p>
<div class="w"><table><tr><th>${e(X('balRoom'))}</th><th>K/h</th><th>k (1/h·K)</th><th>${e(X('balRel'))}</th><th>${e(X('balVerdict'))}</th></tr>${tr}</table></div>
${b.hint ? `<p><b>${e(X('bal_' + b.hint))}</b></p>` : ''}${plus.reportHtml(X, e, b)}<p><small>${e(X('balNote'))}</small></p><button onclick="print()">${e(X('balPrint'))}</button></html>`);
    }
    return send(res, 200, b);
  }
  // calibration per thermostat (owner 2026-12-17): through the house engine's tado access (owner's house); elsewhere only the guide
  if (p === '/api/calib') {
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'role' });
    if (!(HEAT_VIA && CASA_URL) || PUBLIC_DEMO) return send(res, 200, { available: false });
    const opt = { headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(120000) };
    try {
      const r = m === 'GET' ? await fetch(CASA_URL + '/calib', opt) : await fetch(CASA_URL + '/calib', { ...opt, method: 'POST', body: JSON.stringify({ ...(await readBody(req)), who: user.name }) });
      const j = await r.json().catch(() => ({})); return send(res, r.ok ? 200 : 400, { available: true, ...j });
    } catch (e) { return send(res, 502, { error: 'via' }); }
  }
  if (p === '/api/balance/step' && m === 'POST') {
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'role' });
    const b = await readBody(req);
    if (b.del != null) { db.prepare('DELETE FROM bal_steps WHERE id=?').run(Number(b.del)); return send(res, 200, { ok: true }); }
    const aid = String(b.aid || ''); if (!db.prepare('SELECT 1 FROM zones WHERE aid=?').get(aid)) return send(res, 404, { error: 'room' });
    const note = String(b.note || '').trim().slice(0, 80); if (!note) return send(res, 400, { error: 'note' });
    db.prepare('INSERT INTO bal_steps (aid, at, note) VALUES (?,?,?)').run(aid, Date.now(), note); return send(res, 200, { ok: true });
  }
  if (p === '/api/energy/apply' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    const zr = db.prepare('SELECT * FROM zones WHERE aid=?').get(aid); if (!zr) return send(res, 404, { error: 'room' });
    const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(Date.now() - 31 * 86400000);
    const samples = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, Date.now() - 30 * 86400000);
    const r = energy.roomPlan({ name: zr.name, samples, out, work: planFor(aid, 'work'), weekend: planFor(aid, 'weekend'), dayType, floor: houseFloor(aid) });
    if (houseOn() && house.plan[roomOfAid(aid)]) {   // owner's house: the proposal becomes the house plan of this room
      const rows = d => r.eco[d].map(x => [String(Math.floor(x.min / 60)).padStart(2, '0') + ':' + String(x.min % 60).padStart(2, '0'), x.temp]);
      try { await houseCall('/house/plan', { room: roomOfAid(aid), work: rows('work'), weekend: rows('weekend'), who: user.name }); note(aid, TK('ecoApplied', { t: r.savingPct ?? 0 })); return send(res, 200, { ok: true, savingPct: r.savingPct }); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    db.exec('BEGIN');
    for (const a of members(aid)) { db.prepare('DELETE FROM blocks WHERE aid=?').run(a); const ins = db.prepare('INSERT INTO blocks VALUES (?,?,?,?)'); for (const d of ['work', 'weekend']) for (const x of r.eco[d]) ins.run(a, d, x.min, x.temp); delete st.sent[a]; }
    db.exec('COMMIT'); note(aid, TK('ecoApplied', { t: r.savingPct ?? 0 })); setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/window' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid); let any = false;
    for (const a of members(aid)) { const w = st.win[a]; if (!w) continue; any = true; delete st.win[a]; st.ring[a] = []; if (!w.restored) await restoreAfter(a, w.prev); }
    if (any) { note(aid, TK('winUser')); setTimeout(scheduleTick, 50); setTimeout(poll, 1500); }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/demo-window' && m === 'POST') {
    if (!hkMock) return send(res, 403, { error: 'demo only' });
    const b = await readBody(req); hkMock.openWindow(String(b.aid).split(':')[1], 10); return send(res, 200, { ok: true });
  }
  if (p === '/api/boost' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    if (b.stop) { for (const a of members(aid)) if (st.boost[a]) st.boost[a].until = 0; setTimeout(scheduleTick, 50); return send(res, 200, { ok: true }); }
    if (!live.zones.find(x => x.aid === aid)) return send(res, 404, { error: 'room' });
    if (READONLY && !HEAT_VIA) return send(res, 409, { error: 'readonly' });
    const minutes = Math.max(5, Math.min(120, Number(b.minutes) || careCfg().boostMin || 30)); const L = limitsOf(aid); const temp = Math.min(L.max || 25, 25);
    if (HEAT_VIA) {
      try { await heatVia(aid, 'set', temp, user.name); } catch (e) { return send(res, 502, { error: 'via', detail: e.message }); }
      for (const a of members(aid)) { const z = live.zones.find(x => x.aid === a); if (!z) continue; st.boost[a] = { until: Date.now() + minutes * 60000, temp, prev: { target: z.target, mode: z.mode } }; delete st.vent[a]; }
      note(aid, TK('boostStart', { t: minutes })); return send(res, 200, { ok: true, minutes });
    }
    for (const a of members(aid)) { const z = live.zones.find(x => x.aid === a); if (!z) continue; st.boost[a] = { until: Date.now() + minutes * 60000, temp, prev: { target: z.target, mode: z.mode } }; delete st.vent[a]; try { await setZone(a, temp, 1); } catch {} }
    note(aid, TK('boostStart', { t: minutes })); setTimeout(poll, 1500);
    return send(res, 200, { ok: true, minutes });
  }
  if (p === '/api/limits' && m === 'POST') {
    const b = await readBody(req); const id = Number(b.room); if (!db.prepare('SELECT 1 FROM rooms WHERE id=?').get(id)) return send(res, 404, { error: 'room' });
    const n = (x, lo, hi) => { const v = Number(x); return Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v * 2) / 2 : null; };
    const R = getS('roomLimits', {}) || {}; const L = { min: n(b.min, 5, 25), max: n(b.max, 5, 30), lock: !!b.lock, quiet: !!b.quiet };
    if (L.min && L.max && L.min > L.max) return send(res, 400, { error: 'minmax' });
    if (HEAT_VIA && CASA_URL) {   // the engine writes the temperatures, so it keeps the limits (min/max; no child lock on tado)
      const rn = db.prepare('SELECT name FROM rooms WHERE id=?').get(id).name;
      try { await houseCall('/limits', { room: rn, min: L.min, max: L.max, who: user.name }); } catch (e) { return send(res, 502, { error: 'via', detail: e.message }); }
      return send(res, 200, { ok: true });
    }
    R[id] = L; setS('roomLimits', R);
    // child lock goes to the thermostats that have one (Zigbee); HomeKit radiators have no lock to switch
    for (const z of db.prepare('SELECT aid FROM zones WHERE room_id=?').all(id)) { const [d, dev] = drvOf(z.aid); if (d && d.lock && !READONLY) { try { await d.lock(dev, L.lock); } catch {} } }
    Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true });
  }
  if (p === '/api/geo' && m === 'GET') {
    const hooks = getS('geoHooks', {}) || {}; let k = Object.keys(hooks).find(x => hooks[x].uid === user.id);
    if (!k) { k = crypto.randomBytes(18).toString('base64url'); hooks[k] = { uid: user.id, name: user.name, state: null, at: 0 }; setS('geoHooks', hooks); }
    const c = getS('cloud', null);   // linked to the portal: the links go through it (reachable from anywhere), with the house id
    return send(res, 200, { key: k, state: hooks[k].state, people: Object.values(hooks).map(x => ({ name: x.name, state: x.state, at: x.at })), cloud: c && c.house ? { url: c.url, house: c.house } : null });
  }
  if (p === '/api/geo' && m === 'POST') {   // new link (the old one stops working)
    const hooks = getS('geoHooks', {}) || {}; for (const x of Object.keys(hooks)) if (hooks[x].uid === user.id) delete hooks[x]; setS('geoHooks', hooks); return send(res, 200, { ok: true });
  }
  if (p === '/api/sensors' && m === 'GET') {
    const all = getS('roomSensors', {}) || {};
    return send(res, 200, { sensors: (live.sensors || []).map(x => ({ id: x.id, name: x.name, model: x.model || '', temp: x.temp ?? null, hum: x.hum ?? null, contact: x.contact ?? null, battery: x.battery ?? null, at: x.at || null })), rooms: all });
  }
  if (p === '/api/sensors' && m === 'POST') {
    const b = await readBody(req); const id = Number(b.room); if (!db.prepare('SELECT 1 FROM rooms WHERE id=?').get(id)) return send(res, 404, { error: 'room' });
    const ids = new Set((live.sensors || []).map(x => x.id)); const all = getS('roomSensors', {}) || {};
    all[id] = { temp: b.temp && ids.has(String(b.temp)) ? String(b.temp) : null, contacts: (Array.isArray(b.contacts) ? b.contacts : []).map(String).filter(x => ids.has(x)).slice(0, 8) };
    setS('roomSensors', all); await poll(); calTick().catch(() => {}); return send(res, 200, { ok: true });
  }
  if (p === '/api/health' && m === 'GET') {
    const devs = live.zones.map(z => { const zr = db.prepare('SELECT room_id FROM zones WHERE aid=?').get(z.aid); const r = zr && db.prepare('SELECT name FROM rooms WHERE id=?').get(zr.room_id);
      return { kind: 'trv', id: z.aid, name: z.name, room: r ? r.name : '', model: z.model || '', driver: z.driver, battery: z.battery ?? null, batteryLow: z.batteryLow === 1 || z.batteryLow === true, batt: battOf(z), online: z.online !== false, lastSeen: z.lastSeen || null, valve: z.valve ?? null, temp: z.temp, trvTemp: z.trvTemp ?? null, offset: st.off[z.aid] || 0, fail: !!(st.fail[z.aid] && st.fail[z.aid].alerted), stuck: !!(st.stuck[z.aid] && st.stuck[z.aid].alerted) }; });
    const sens = (live.sensors || []).map(x => ({ kind: 'sensor', id: x.id, name: x.name, model: x.model || '', battery: x.battery ?? null, batteryLow: x.battery != null && x.battery <= 15, online: Date.now() - (x.at || 0) < SENS_FRESH, temp: x.temp ?? null, contact: x.contact ?? null }));
    health(); for (const d of devs) d.checks = healthCache.v.filter(x => x.aid === d.id).map(x => x.kind);
    return send(res, 200, { ok: live.ok, at: live.at, devices: [...devs, ...sens] });
  }
  if (p === '/api/ha' && m === 'GET') { const c = getS('haBridge', null) || { on: false, url: process.env.MQTT_URL || 'mqtt://127.0.0.1:1883' }; return send(res, 200, { ...c, url: String(c.url || '').replace(/:\/\/([^:@/]+):[^@/]+@/, '://$1:***@'), info: HA ? HA.info() : null }); }
  if (p === '/api/hkbridge' && m === 'GET') {
    let items = []; try { items = (await autoItems()).filter(x => hkb.supported(x)).map(x => ({ id: x.id, name: x.name, kind: x.kind, tn: x.tn })); } catch {}
    return send(res, 200, { ...hkb.status(), avail: !PUBLIC_DEMO && !HOSTED, items });
  }
  if (p === '/api/hkbridge' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (HOSTED) return send(res, 403, { error: 'hosted' });
    const b = await readBody(req);
    if (b.reset) { await hkb.stop(); hkb.reset(); if ((getS('hkBridge', null) || {}).on) await hkb.start().catch(() => {}); return send(res, 200, hkb.status()); }
    const c = { on: false, ids: [], port: 51830, ...(getS('hkBridge', null) || {}) };
    if (b.on != null) c.on = !!b.on;
    if (Array.isArray(b.ids)) c.ids = [...new Set(b.ids.map(String).filter(x => /^[a-z]:[\w:./-]{1,120}$/.test(x)))].slice(0, 148);
    if (b.name != null) c.name = String(b.name).replace(/[^\p{L}\p{N} '-]/gu, '').trim().slice(0, 40) || undefined;
    setS('hkBridge', c);
    try { if (!c.on) await hkb.stop(); else { await hkb.start(); hkb.refresh(); } } catch (e) { c.on = false; setS('hkBridge', c); return send(res, 409, { error: e.code === 'EADDRINUSE' ? 'port' : 'start' }); }
    return send(res, 200, hkb.status());
  }
  if (p === '/api/ha' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const b = await readBody(req); let u = String(b.url || '').trim(); const old = (getS('haBridge', null) || {}).url || '';
    if (u.includes(':***@')) { const pw = (old.match(/:\/\/[^:@/]+:([^@/]+)@/) || [])[1]; u = u.replace(':***@', ':' + (pw || '') + '@'); }
    if (b.on && !/^mqtt:\/\/[^\s]+$/.test(u)) return send(res, 400, { error: 'url' });
    setS('haBridge', { on: !!b.on, url: u.slice(0, 200) }); haTick(); setTimeout(haTick, 2000); return send(res, 200, { ok: true });
  }
  if (p === '/api/shade' && m === 'GET') return send(res, 200, shadeCfg());
  if (p === '/api/shade' && m === 'POST') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); const b = await readBody(req); setS('shade', { on: !!b.on, ids: (Array.isArray(b.ids) ? b.ids : []).map(String).filter(x => /^[\w:.-]{1,120}$/.test(x)).slice(0, 30), above: Math.max(20, Math.min(35, Number(b.above) || 26)) }); return send(res, 200, { ok: true }); }
  if (p === '/api/care' && m === 'GET') return send(res, 200, { ...careCfg(), via: !!HEAT_VIA, dynNow: dynNow(), summer: summerNow(), limits: getS('roomLimits', {}) || {} });
  if (p === '/api/care' && m === 'POST') {
    const b = await readBody(req); const c = careCfg();
    if (HEAT_VIA) {   // the house engine keeps frost, summer, night quiet ...; Home itself only does the valve guard here
      if (b.valveGuard == null || ![0, 1, 1.5, 2].includes(Number(b.valveGuard))) return send(res, 409, { error: 'via' });
      c.valveGuard = Number(b.valveGuard); setS('care', c); return send(res, 200, c);
    }
    if (b.frost != null) c.frost = Math.max(5, Math.min(12, Number(b.frost) || 7));
    if (b.summerOn != null) c.summerOn = !!b.summerOn; if (b.summerFc != null) c.summerFc = !!b.summerFc; if (b.summerAbove != null) c.summerAbove = Math.max(12, Math.min(24, Number(b.summerAbove) || 17));
    if (b.exercise != null) c.exercise = !!b.exercise; if (b.hp != null) c.hp = !!b.hp;
    const hr = v => Math.max(0, Math.min(23, Math.round(Number(v)))); if (b.quietFrom != null && Number.isFinite(Number(b.quietFrom))) c.quietFrom = hr(b.quietFrom); if (b.quietTo != null && Number.isFinite(Number(b.quietTo))) c.quietTo = hr(b.quietTo); if (b.quietFloor != null && [0, 14, 15, 16, 17, 18].includes(Number(b.quietFloor))) c.quietFloor = Number(b.quietFloor); if (b.valveGuard != null && [0, 1, 1.5, 2].includes(Number(b.valveGuard))) c.valveGuard = Number(b.valveGuard);
    const dy = v => Math.max(0, Math.min(6, Math.round(Number(v)))); for (const k of ['exDay', 'weekDay']) if (b[k] != null && Number.isFinite(Number(b[k]))) c[k] = dy(b[k]); for (const k of ['exHour', 'weekHour']) if (b[k] != null && Number.isFinite(Number(b[k]))) c[k] = hr(b[k]);
    const pc = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v))));
    if (Number.isFinite(Number(b.humMin)) && b.humMin != null) c.humMin = pc(b.humMin, 20, 60); if (Number.isFinite(Number(b.humMax)) && b.humMax != null) c.humMax = pc(b.humMax, 40, 80); if (Number.isFinite(Number(b.humMould)) && b.humMould != null) c.humMould = pc(b.humMould, 55, 90);
    if (c.humMax <= c.humMin) c.humMax = c.humMin + 5; if (c.humMould <= c.humMax) c.humMould = c.humMax + 5;
    if (b.boostMin != null) c.boostMin = [15, 30, 45, 60, 90, 120].includes(Number(b.boostMin)) ? Number(b.boostMin) : c.boostMin;
    if (b.dyn != null) { c.dyn = !!b.dyn; dynAt = 0; if (c.dyn) setTimeout(() => dynTick().catch(() => {}), 100); } if (b.dynShift != null) c.dynShift = Math.max(0.5, Math.min(2, Number(b.dynShift) || 1));
    setS('care', c); Object.keys(st.sent).forEach(k => delete st.sent[k]); setTimeout(scheduleTick, 50); return send(res, 200, { ok: true });
  }
  if (p === '/api/vent' && m === 'POST') {
    const b = await readBody(req); const aid = String(b.aid);
    if (b.stop) { for (const a of members(aid)) if (st.vent[a]) st.vent[a].until = 0; setTimeout(scheduleTick, 50); return send(res, 200, { ok: true }); }
    if (!live.zones.find(x => x.aid === aid)) return send(res, 404, { error: 'room' });
    const minutes = Math.max(2, Math.min(60, Number(b.minutes) || insights.ventMinutes(outdoor() && outdoor().temp)));
    if (HEAT_VIA) { try { await heatVia(aid, 'off', null, user.name); } catch (e) { return send(res, 502, { error: 'via', detail: e.message }); } }
    for (const a of members(aid)) { const z = live.zones.find(x => x.aid === a); if (z) st.vent[a] = { until: Date.now() + minutes * 60000, prev: { target: z.target, mode: z.mode }, via: !!HEAT_VIA, ...(b.air && z.temp != null ? { air: { at: Date.now(), low: z.temp } } : {}) }; }
    note(aid, TK('ventStart', { t: minutes }));
    setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true, minutes });
  }
  // voice commands (owner 2026-12-21): German and Romanian sentences without an LLM (app/voice.js), carried out through
  // this API as the person who spoke (app/voicerun.js). Off until switched on in Settings.
  if (p === '/api/voice' && m === 'GET') return send(res, 200, { cfg: voiceCfg(), words: getS('voiceWords', {}) || {}, misses: (getS('voiceMisses', []) || []).slice(-30).reverse() });
  if (p === '/api/voice/cfg' && m === 'POST') {
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'family' });
    const b = await readBody(req), c = voiceCfg();
    if (b.forget) { const w = getS('voiceWords', {}) || {}; delete w[String(b.forget)]; setS('voiceWords', w); return send(res, 200, { ok: true }); }
    if (b.clearMisses) { setS('voiceMisses', []); return send(res, 200, { ok: true }); }
    setS('voice', { on: b.on != null ? !!b.on : c.on, askIn: b.askIn != null ? (b.askIn === 'same' ? 'same' : 'other') : c.askIn, airMax: b.airMax != null ? Math.max(10, Math.min(60, Math.round(Number(b.airMax) || 30))) : c.airMax });
    return send(res, 200, { ok: true, cfg: voiceCfg() });
  }
  if (p === '/api/voice' && m === 'POST') {
    const b = await readBody(req), text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (!text) return send(res, 400, { error: 'text' });
    return send(res, 200, await voiceText(user, text));
  }
  // Alexa skill of one's own (0.108.0): settings, the key in the link, the model to paste in Amazon's console
  if (p === '/api/voice/alexa' && m === 'GET') {
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'family' });
    const hooks = getS('alexaHooks', {}) || {}, k = Object.keys(hooks).find(x => hooks[x].uid === user.id), h = k && hooks[k], c = getS('cloud', null);
    return send(res, 200, { key: k || null, app: h ? h.app || null : null, at: h ? h.at || null : null, last: h ? h.last || null : null, invocation: getS('alexaName', 'meine heizung'), cloud: c && c.house ? { url: c.url, house: c.house } : null, on: voiceCfg().on });
  }
  if (p === '/api/voice/alexa' && m === 'POST') {
    if (/^family/.test(user.role || '')) return send(res, 403, { error: 'family' });
    const b = await readBody(req), hooks = getS('alexaHooks', {}) || {};
    if (b.invocation != null) { const n = String(b.invocation).toLowerCase().replace(/[^a-zäöüß ]/g, '').replace(/\s+/g, ' ').trim().slice(0, 50); if (n.split(' ').length < 2) return send(res, 400, { error: 'name' }); setS('alexaName', n); }
    if (b.make || b.unpin || b.drop) {
      const k = Object.keys(hooks).find(x => hooks[x].uid === user.id);
      if (b.unpin && k) hooks[k].app = null;
      if ((b.make || b.drop) && k) delete hooks[k];
      if (b.make) hooks[crypto.randomBytes(24).toString('base64url')] = { uid: user.id, name: user.name, app: null, at: 0 };
      setS('alexaHooks', hooks);
    }
    return send(res, 200, { ok: true });
  }
  // the iPhone app asks the page for its link once after the login (public/iosapp.js); every account its own key
  if (p === '/api/app-link') {
    const hooks = getS('appHooks', {}) || {}, mine = Object.keys(hooks).filter(x => hooks[x].uid === user.id), c = getS('cloud', null);
    if (m === 'POST') {
      const b = await readBody(req).catch(() => ({}));
      if (b.drop || b.make) for (const x of mine) delete hooks[x];
      if (b.make) hooks[crypto.randomBytes(24).toString('base64url')] = { uid: user.id, name: user.name, at: 0, made: Date.now() };
      setS('appHooks', hooks);
    }
    const k = Object.keys(hooks).find(x => hooks[x].uid === user.id), h = k && hooks[k];
    return send(res, 200, { key: k || null, at: h ? h.at || null : null, made: h ? h.made || null : null, last: h ? h.last || null : null, cloud: c && c.house ? { url: c.url, house: c.house } : null });
  }
  if (p === '/api/voice/alexa-model' && m === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename="alexa-modell.json"', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(alexa.model(getS('alexaName', 'meine heizung')), null, 2));
  }
  // heating pause (0.99.0, owner 2026-12-17): one room or the whole house off for 1-8 hours (fireplace, oven, many
  // guests), with a lowest room temperature at which Home heats again by itself. Ends with the plan or the old value.
  if (p === '/api/pause' && m === 'POST') {
    const b = await readBody(req);
    const ids = b.all ? [...new Set((live.zones || []).map(z => z.aid))] : members(String(b.aid));
    if (b.stop) { for (const a of ids) if (st.vent[a] && st.vent[a].pause) st.vent[a].until = 0; setTimeout(scheduleTick, 50); return send(res, 200, { ok: true }); }
    if (!b.all && !live.zones.find(x => x.aid === String(b.aid))) return send(res, 404, { error: 'room' });
    if (READONLY && !HEAT_VIA) return send(res, 409, { error: 'readonly' });
    const hours = [1, 2, 3, 4, 6, 8].includes(Number(b.hours)) ? Number(b.hours) : 3;
    const floor = [14, 15, 16, 17, 18].includes(Number(b.floor)) ? Number(b.floor) : (getS('pauseFloor', 16) || 16);
    setS('pauseFloor', floor); setS('pauseHours', hours);
    const until = Date.now() + hours * 3600000; let n = 0; const done = new Set();
    for (const a of ids) {
      const z = live.zones.find(x => x.aid === a); if (!z) continue;
      if (HEAT_VIA) { const rid = viaRoomOf(a); if (!done.has(rid ?? a)) { done.add(rid ?? a); try { await heatVia(a, 'off', null, user.name); } catch (e) { return send(res, 502, { error: 'via', detail: e.message }); } } }
      st.vent[a] = { until, prev: { target: z.target, mode: z.mode }, via: !!HEAT_VIA, pause: { floor } }; delete st.boost[a]; n++;
    }
    note(b.all ? null : String(b.aid), TK(b.all ? 'pauseAll' : 'pauseStart', { h: hours, f: floor }));
    setTimeout(scheduleTick, 50);
    return send(res, 200, { ok: true, n, until });
  }
  if (p === '/api/geocode') { if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); return send(res, 200, { results: await weather.geocode(String(url.searchParams.get('q') || '').slice(0, 80), getS('lang', 'de')) }); }
  if (p === '/api/history') {
    const aid = String(url.searchParams.get('aid')); const days = Math.min(400, Number(url.searchParams.get('days')) || 1);
    const rows = db.prepare('SELECT at, temp, hum, target, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, Date.now() - days * 86400000);
    return send(res, 200, { rows });
  }
  // ── backup: database (without login sessions) + HomeKit pairing keys, gzip JSON; restore swaps it in at the next start ──
  if (p === '/api/backup' && m === 'GET') {
    if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' });
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' });
    const gz = backupBundle(); const day = new Date().toISOString().slice(0, 10);
    res.writeHead(200, { 'Content-Type': 'application/gzip', 'Content-Disposition': `attachment; filename="home-backup-${day}.gz"`, 'Content-Length': gz.length, 'Cache-Control': 'no-store', ...SEC });
    return res.end(gz);
  }
  if (p === '/api/backup/info' && m === 'GET') return send(res, 200, { auto: getS('backupAuto', true), daily: !!getS('backupDaily', false), heal: fs.existsSync(HEAL_FLAG), last: getS('backupLast', 0), dir: path.join(DATA, 'backups'), files: listBackups().map(f => ({ name: f, size: fs.statSync(path.join(DATA, 'backups', f)).size })) });
  if (p === '/api/dns' && (m === 'GET' || m === 'POST')) {
    if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' });
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (HOSTED) return send(res, 403, { error: 'hosted' });
    if (m === 'GET') return send(res, 200, dnsf.view());
    try { return send(res, 200, await dnsf.set(await readBody(req))); } catch (e) { return send(res, 400, { error: e.message }); }
  }
  if (p === '/api/backup/auto' && m === 'POST') { if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' }); const b = await readBody(req);
    if ('on' in b) setS('backupAuto', !!b.on); if ('daily' in b) setS('backupDaily', !!b.daily);
    if ('heal' in b) { if (b.heal) fs.writeFileSync(HEAL_FLAG, 'on\n'); else fs.rmSync(HEAL_FLAG, { force: true }); }
    return send(res, 200, { ok: true }); }
  if (p === '/api/restore' && m === 'POST') {
    if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' });
    if (PUBLIC_DEMO || HOSTED) return send(res, 403, { error: 'demo' });
    let raw; try { raw = await readRaw(req, 300e6); } catch { return send(res, 413, { error: 'big' }); }
    try { stageRestore(raw); } catch (e) { return send(res, 400, { error: 'badfile', detail: e.message }); }
    send(res, 200, { ok: true });
    console.log('restore staged by ' + user.name + ', restarting'); setTimeout(() => process.exit(0), 800);   // Docker / pm2 start it again
    return;
  }
  // ── updates: the updater container (installer / compose profile) writes data/.updater every 30 s and acts on data/update-request ──
  if (p === '/api/update' && m === 'GET') { const l = getS('latest', null); return send(res, 200, { version: VERSION, latest: l && l.version, newer: !!(l && vnum(l.version) > vnum(VERSION)), updater: updaterOn(), auto: getS('autoUpdate', false), asked: getS('updReq', null) }); }
  if (p === '/api/update' && m === 'POST') {
    if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' });
    if (PUBLIC_DEMO || HOSTED) return send(res, 403, { error: 'demo' });
    if (!updaterOn()) return send(res, 409, { error: 'noupdater' });
    askUpdate(user.name); return send(res, 200, { ok: true });
  }
  if (p === '/api/update/auto' && m === 'POST') { if ((user.role || 'admin') !== 'admin') return send(res, 403, { error: 'role' }); const b = await readBody(req); setS('autoUpdate', !!b.on); return send(res, 200, { ok: true }); }
  if (p === '/api/log') {
    const lg = ['de', 'en', 'ro'].includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : getS('lang', 'de');
    let rows = db.prepare('SELECT l.at, l.msg, z.name FROM log l LEFT JOIN zones z ON z.aid=l.aid ORDER BY l.at DESC LIMIT 100').all().map(r => ({ ...r, msg: R(r.msg, lg) }));
    // the house engine's journal (heating, scenes, devices, network) in the same list
    if (CASA_URL && HEAT_VIA) { try { const r = await fetch(CASA_URL + '/events', { signal: AbortSignal.timeout(4000) }); if (r.ok) rows = rows.concat(((await r.json()).events || []).map(e => ({ at: e.at, msg: casaTr(String(e.text), lg), name: null, kind: e.kind })).filter(e => e.msg)).sort((a, b) => b.at - a.at).slice(0, 120); } catch {} }
    return send(res, 200, { rows });
  }
  if (p === '/api/settings' && m === 'GET') return send(res, 200, { feiertage: getS('feiertage', ''), learnOn: getS('learnOn', true) !== false, location: getS('location', null), lang: getS('lang', 'de'), weekend: getS('weekend', [0, 6]), holidays: getS('holidays', []), earlyStart: getS('earlyStart', true), earlyOff: getS('earlyOff', false), sunAware: getS('sunAware', false), sunRooms: live.zones.map(z => ({ name: z.name, g: sunGainCalc(z.aid) })).filter(x => x.g), earlyOffDip: getS('earlyOffDip', 0.5), window: winCfg() });
  if (p === '/api/settings' && m === 'POST') {
    const b = await readBody(req);
    if (['de', 'en', 'ro'].includes(b.lang)) { setS('lang', b.lang); db.prepare('UPDATE users SET lang=? WHERE id=?').run(b.lang, user.id); }
    if (Array.isArray(b.weekend)) setS('weekend', b.weekend.map(Number).filter(d => d >= 0 && d <= 6));
    if (Array.isArray(b.holidays)) setS('holidays', b.holidays.filter(d => /^\d{4}-\d\d-\d\d$/.test(d)).slice(0, 200));
    if (b.earlyStart != null) setS('earlyStart', !!b.earlyStart);
    if (b.earlyOff != null) setS('earlyOff', !!b.earlyOff);
    if (b.learnOn != null) setS('learnOn', !!b.learnOn);
    setTimeout(daysPush, 100);
    if (b.feiertage != null) { const v = String(b.feiertage); if (v === '' || v === 'DE' || feiertage.STATES.includes(v.replace(/^DE-/, ''))) setS('feiertage', v); }
    if (b.sunAware != null && !!b.sunAware !== !!getS('sunAware', false)) { setS('sunAware', !!b.sunAware); if (CASA_URL) houseCall('/sun', { on: !!b.sunAware, who: user && user.name }).catch(e => console.error('sun via', e.message)); }
    if (b.earlyOffDip != null && [0.3, 0.5, 0.8, 1].includes(Number(b.earlyOffDip))) setS('earlyOffDip', Number(b.earlyOffDip));
    if (b.window && typeof b.window === 'object') setS('window', { on: !!b.window.on, sens: ['low', 'mid', 'high'].includes(b.window.sens) ? b.window.sens : 'mid', remind: Math.max(5, Math.min(120, Number(b.window.remind) || 15)), max: Math.max(10, Math.min(180, Number(b.window.max) || 45)), cool: [0, 0.5, 0.8, 1].includes(Number(b.window.cool)) ? Number(b.window.cool) : winCfg().cool });
    if (b.window && typeof b.window === 'object' && CASA_URL) fetch(CASA_URL + '/window-cool', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cool: winCfg().cool }), signal: AbortSignal.timeout(5000) }).catch(e => console.error('casa window-cool', e.message));   // the house engine does it there
    if (b.location === null) { setS('location', null); setS('weather', null); }
    else if (b.location && Number.isFinite(Number(b.location.lat)) && Number.isFinite(Number(b.location.lon))) { setS('location', { name: String(b.location.name || '').slice(0, 80), lat: Number(b.location.lat), lon: Number(b.location.lon) }); wxAt = 0; wxTick(); }
    return send(res, 200, { ok: true });
  }
  if (p === '/api/password' && m === 'POST') {
    const b = await readBody(req); const u = db.prepare('SELECT * FROM users WHERE id=?').get(user.id);
    if (!check(String(b.old || ''), u.pass)) return send(res, 401, { error: 'wrong' });
    if (String(b.pass || '').length < 8) return send(res, 400, { error: 'pass8' });
    db.prepare('UPDATE users SET pass=? WHERE id=?').run(hash(String(b.pass)), user.id);
    db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').run(user.id, cookies(req).tl_s); db.prepare('DELETE FROM lan_tickets WHERE user_id=?').run(user.id);
    return send(res, 200, { ok: true });
  }
  // setup wizard
  if (p === '/api/zigbee' && m === 'GET') return send(res, 200, DRV.zigbee ? { on: true, ...DRV.zigbee.info(), devices: await DRV.zigbee.discover() } : { on: false });
  if (p === '/api/zigbee/permit' && m === 'POST') { if (!DRV.zigbee) return send(res, 404, { error: 'nozigbee' }); if (READONLY) return send(res, 409, { error: 'readonly' }); return send(res, 200, await DRV.zigbee.pair()); }
  // Homematic IP (CCU address, user, password) and Bosch Smart Home (controller address, system password once, button)
  const em = /^\/api\/ext\/(hmip|bosch)$/.exec(p);
  if (em && m === 'GET') { const n = em[1]; const c = getS('ext_' + n, null) || {}; let info = {}; if (DRV[n]) { try { info = await DRV[n].test(); } catch (e) { info = { error: e.message }; } } return send(res, 200, { on: !!DRV[n], url: c.url || '', host: c.host || '', user: c.user || '', ...info }); }
  if (em && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (READONLY) return send(res, 409, { error: 'readonly' }); if (HOSTED) return send(res, 403, { error: 'hosted' });
    const n = em[1]; const b = await readBody(req);
    if (b.off) { delete DRV[n]; setS('ext_' + n, null); db.prepare('DELETE FROM zones WHERE aid LIKE ?').run(n + ':%'); await poll(); return send(res, 200, { ok: true }); }
    let cfg;
    if (n === 'hmip') {
      const old = getS('ext_hmip', null) || {}; const url = String(b.url || '').trim().replace(/\/+$/, '');
      try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { return send(res, 400, { error: 'url' }); }
      cfg = { url, user: String(b.user || '').trim().slice(0, 60), pass: b.pass === '••••••' ? old.pass || '' : String(b.pass || '').slice(0, 120) };
    } else {
      try { cfg = await EXT.bosch.mod.pair(String(b.host || '').trim(), String(b.pass || '').slice(0, 120)); } catch (e) { return send(res, 400, { error: e.message }); }
    }
    const d = EXT[n].mod.create(cfg); let info; try { info = await d.test(); } catch (e) { return send(res, 400, { error: e.message }); }
    if (d.fp) cfg.fp = d.fp();   // Bosch: remember the controller's certificate
    setS('ext_' + n, cfg); DRV[n] = EXT[n].mod.create(cfg); await poll(); return send(res, 200, { ok: true, ...info });
  }
  if (p === '/api/fritz' && m === 'GET') { const c = getS('fritz', null) || {}; let info = {}; if (DRV.fritz) { try { info = await DRV.fritz.test(); } catch (e) { info = { error: e.message }; } } return send(res, 200, { on: !!DRV.fritz, url: c.url || '', user: c.user || '', ...info }); }
  if (p === '/api/fritz' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (READONLY) return send(res, 409, { error: 'readonly' });
    const b = await readBody(req);
    if (b.off) { delete DRV.fritz; setS('fritz', null); db.prepare("DELETE FROM zones WHERE aid LIKE 'fritz:%'").run(); await poll(); return send(res, 200, { ok: true }); }
    const old = getS('fritz', null) || {}; const url = String(b.url || 'http://fritz.box').trim().replace(/\/+$/, '');
    try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) throw 0; } catch { return send(res, 400, { error: 'url' }); }
    const cfg = { url, user: String(b.user || '').trim().slice(0, 60), pass: b.pass === '••••••' ? old.pass || '' : String(b.pass || '').slice(0, 120) };
    const d = fritzDrv.create(cfg); let info; try { info = await d.test(); } catch (e) { return send(res, 400, { error: e.message }); }
    setS('fritz', cfg); DRV.fritz = d; await poll(); return send(res, 200, { ok: true, ...info });
  }
  // Matter: pair with the device's code (or a code from Apple Home / Google Home / Alexa "pairing mode"), list, remove
  if (p === '/api/matter' && m === 'GET') { if (!DRV.matter) return send(res, 200, { on: false, nodes: [] }); return send(res, 200, { on: true, ...DRV.matter.info(), nodes: DRV.matter.nodes(), job: matterJob }); }
  if (p === '/api/matter' && m === 'POST') {
    if (PUBLIC_DEMO) return send(res, 403, { error: 'demo' }); if (!DRV.matter) return send(res, 404, { error: 'nomatter' });
    const b = await readBody(req);
    try {
      if (b.op === 'pair') {   // runs in the background (up to 3 minutes; the remote relay answers after 18 s), the app asks GET /api/matter
        const code = String(b.code || '').trim(); if (!/^MT:[0-9A-Z.\-]{10,}$/.test(code) && !/^\d{11}(\d{10})?$/.test(code.replace(/[\s-]/g, ''))) return send(res, 400, { error: 'code' });
        if (matterJob && matterJob.running) return send(res, 409, { error: 'busy' });
        matterJob = { running: true, at: Date.now() }; const job = matterJob;
        DRV.matter.pair(code).then(r => { job.running = false; job.ok = true; job.node = r.node; note(null, TK('logMatterPair', {})); })
          .catch(e => { job.running = false; job.error = /commission|timeout/i.test(e.message) ? 'pairfail' : String(e.message).slice(0, 160); });
        return send(res, 200, { started: true });
      }
      if (b.op === 'remove') return send(res, 200, await DRV.matter.remove(Number(b.id)));
      if (b.op === 'wifi') { if (!b.ssid) return send(res, 400, { error: 'ssid' }); return send(res, 200, await DRV.matter.wifi(String(b.ssid).slice(0, 64), String(b.pass || '').slice(0, 128))); }
    } catch (e) { return send(res, 400, { error: e.message }); }
    return send(res, 400, { error: 'op' });
  }
  if (p === '/api/hk/pairings' && m === 'GET') { if (!DRV.homekit) return send(res, 200, { pairings: [] }); try { return send(res, 200, await DRV.homekit.pairings()); } catch (e) { return send(res, 502, { error: e.message }); } }
  if (p === '/api/hk/unpair' && m === 'POST') { if (READONLY) return send(res, 409, { error: 'readonly' }); if (!DRV.homekit) return send(res, 404, { error: 'nohk' }); const b = await readBody(req); const al = String(b.alias || ''); if (!/^[\w-]{1,40}$/.test(al)) return send(res, 400, { error: 'alias' }); const r = await DRV.homekit.unpair(al); if (al === 'tado') db.prepare("DELETE FROM zones WHERE aid LIKE 'homekit:%' AND aid NOT LIKE '%/%'").run(); else db.prepare("DELETE FROM zones WHERE aid LIKE ?").run('homekit:' + al + '/%'); await poll(); return send(res, 200, r); }
  if (p === '/api/setup/discover') return send(res, 200, { devices: await main().discover() });
  if (p === '/api/setup/pair' && m === 'POST') { if (READONLY) return send(res, 409, { error: 'readonly' }); const b = await readBody(req); const r = await main().pair(b.id, b.pin); await poll(); return send(res, 200, r); }
  if (p === '/api/setup/unpair' && m === 'POST') { if (READONLY) return send(res, 409, { error: 'readonly' }); const r = await main().unpair(); db.prepare("DELETE FROM zones WHERE aid LIKE ?").run(main().name + ':%'); await poll(); return send(res, 200, r); }
  return send(res, 404, { error: 'not found' });
}
// LEGACY_LOGIN: local URL that answers {role: 'owner'|'family'|null} for a password of the previous panel
async function legacyLogin(pass) {
  const url = process.env.LEGACY_LOGIN; if (!url || !pass) return null;
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass }), signal: AbortSignal.timeout(8000) });
    const role = r.ok ? (await r.json()).role : null;
    if (role === 'owner') return db.prepare("SELECT * FROM users WHERE role='admin' OR role IS NULL ORDER BY id LIMIT 1").get() || null;
    if (role === 'family') {
      let u = db.prepare("SELECT * FROM users WHERE role LIKE 'family%' ORDER BY id LIMIT 1").get();
      if (!u) { db.prepare("INSERT INTO users (name, pass, role) VALUES ('Familie', ?, 'family')").run(hash(crypto.randomBytes(24).toString('hex'))); u = db.prepare("SELECT * FROM users WHERE name='Familie'").get(); }
      return u;
    }
  } catch (e) { console.error('legacy login', e.message); }
  return null;
}
function login(res, name, req) {
  const u = db.prepare('SELECT id FROM users WHERE name=?').get(name);
  const t = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(t, u.id, Date.now() + 180 * 86400000);
  db.prepare('DELETE FROM sessions WHERE exp < ?').run(Date.now());
  return send(res, 200, { ok: true }, { 'Set-Cookie': `tl_s=${t}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${180 * 86400}${req && viaHttps(req) ? '; Secure' : ''}` });
}

// ── sales page (only on the public demo / product website, never in a customer install) ──
const SITE = PUBLIC_DEMO || process.env.SITE === '1';
const SITE_DIR = path.join(__dirname, '..', 'site');
function site(req, res, url) {
  const dl = process.env.DOWNLOAD_URL || 'https://github.com/jmv88/home-local', give = process.env.DONATE_URL || '';
  const fill = h => h.replaceAll('{{V}}', VERSION).replaceAll('{{DL}}', dl || '#preis').replaceAll('{{DLATTR}}', dl ? 'rel="noopener"' : 'aria-disabled="true"').replaceAll('{{DLTEXT}}', dl ? 'Auf GitHub herunterladen und installieren' : 'Download: in Kürze').replaceAll('{{GIVE}}', give ? `<p class="small">Freiwillig: <a href="${give.replace(/["<>]/g, '')}" rel="noopener">Projekt unterstützen</a>. Es schaltet nichts frei.</p>` : '');
  const page = { '/kaufen': 'kaufen.html', '/site/impressum': 'impressum', '/site/datenschutz': 'datenschutz' }[url.pathname];
  if (page && page.endsWith('.html')) { res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', ...SEC }); return res.end(fill(fs.readFileSync(path.join(SITE_DIR, page), 'utf8'))); }
  if (page) {   // legal pages: the owner's details live in site/<name>.local.html (not in git)
    const f = path.join(SITE_DIR, page + '.local.html');
    if (page === 'impressum' && !fs.existsSync(f) && CLOUD_URL) { res.writeHead(302, { Location: CLOUD_URL.replace(/\/$/, '') + '/impressum' }); return res.end(); }   // one Impressum: the portal's
    const body = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '<p>Angaben folgen in Kürze.</p>';
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', ...SEC });
    return res.end(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Home - ${page === 'impressum' ? 'Impressum' : 'Datenschutz'}</title><link rel="stylesheet" href="/site/site.css?v=${VERSION}"></head><body><nav class="bar"><a class="logo" href="/kaufen"><span class="dot"></span>Home</a></nav><main class="wrap legal"><h1>${page === 'impressum' ? 'Impressum' : 'Datenschutz'}</h1>${body}</main></body></html>`);
  }
  const f = path.normalize(path.join(SITE_DIR, url.pathname.slice(6)));
  if (!f.startsWith(SITE_DIR + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory() || f.endsWith('.html')) return send(res, 404, { error: 'not found' });
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=86400', ...SEC });
  fs.createReadStream(f).pipe(res);
}
// ── the house engine (owner's house, casa/): its pages at /casa/, its API forwarded with the Home login ──
const CASA_BASE = CASA_URL.replace(/\/internal$/, '');
const CASA_KEY = process.env.CASA_KEY || '';
const CASA_PUB = path.join(__dirname, '..', 'casa', 'public');
const casaOn = () => !!(CASA_BASE && CASA_KEY && !PUBLIC_DEMO);
function casaForward(req, res, target, user, raw) {
  const h = { ...req.headers };
  // the Home session cookie stays here; Amazon's own cookies (Alexa login pages) go through
  h.cookie = (h.cookie || '').split(';').map(c => c.trim()).filter(c => c && !c.startsWith('tl_s=')).join('; ');
  if (!h.cookie || !raw) delete h.cookie;
  delete h.origin; delete h['x-home-key']; delete h['x-home-role'];
  h['x-home-key'] = CASA_KEY; h['x-home-role'] = user.role === 'family' ? 'family' : 'owner';
  const u = new URL(target, CASA_BASE);
  const pr = http.request({ host: u.hostname, port: u.port, method: req.method, path: u.pathname + u.search, headers: h, timeout: 60000 }, r => {
    const rh = { ...r.headers }; if (!raw) delete rh['set-cookie'];
    res.writeHead(r.statusCode, rh); r.pipe(res);
  });
  pr.on('timeout', () => pr.destroy(new Error('timeout')));
  pr.on('error', e => { if (!res.headersSent) send(res, 502, { error: 'Motorul casei nu raspunde (' + e.message + ')' }); else res.end(); });
  req.pipe(pr);
}
let alexaAsk = { at: 0, on: false };
async function alexaLogin() {   // while an Alexa login is open, Amazon's pages come through this site (casa/alexa.js)
  if (Date.now() - alexaAsk.at < 5000) return alexaAsk.on;
  try { const r = await fetch(CASA_URL + '/alexa-login', { signal: AbortSignal.timeout(2000) }); alexaAsk = { at: Date.now(), on: !!(await r.json()).login }; } catch { alexaAsk = { at: Date.now(), on: false }; }
  return alexaAsk.on;
}
const CASA_CSP = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
async function casa(req, res, url) {
  const user = userOf(req);
  const p = url.pathname;
  if (p.startsWith('/casa/api/')) {
    if (!user) return send(res, 401, { error: 'login' });
    if (req.method !== 'GET' && req.headers.origin && req.headers.origin !== 'https://' + req.headers.host && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.origin)) return send(res, 403, { error: 'origin' });
    return casaForward(req, res, p.slice(5) + url.search, user, false);
  }
  if (!user) { res.writeHead(302, { Location: '/' }); return res.end(); }
  let f = p === '/casa' || p === '/casa/' ? '/index.html' : p.slice(5);
  if (f === '/perete') f = '/index.html';
  f = path.normalize(path.join(CASA_PUB, f));
  if (!f.startsWith(CASA_PUB + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return send(res, 404, { error: 'not found' });
  if (f.endsWith('.html')) {
    res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', ...SEC, 'Content-Security-Policy': CASA_CSP });
    const lg = ['de', 'en', 'ro'].includes(user.lang) ? user.lang : getS('lang', 'de');   // the engine's pages follow the language chosen in Home
    return res.end(fs.readFileSync(f, 'utf8').replace('<html lang="ro">', `<html lang="${lg}">`).replace(/(\/casa\/(?:app\.js|extra\.js|i18n\.js|style\.css)|\/(?:rooms|casa)-i18n\.js)"/g, `$1?v=${VERSION}"`));
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=86400', ...SEC, 'Content-Security-Policy': CASA_CSP });
  fs.createReadStream(f).pipe(res);
}
// ── voice commands: helpers (see /api/voice) ──
const voice = require('./voice.js'), voiceRun = require('./voicerun.js'), alexa = require('./alexa.js');
// tests only: ALEXA_TEST=1 accepts a test certificate (never in a real install: the test runner sets it for its own server)
const ALEXA_TEST = process.env.ALEXA_TEST === '1' && process.env.NODE_ENV === 'test' ? { skipChain: true, chain: async () => [new crypto.X509Certificate(require('fs').readFileSync(process.env.ALEXA_TEST_CERT))] } : {};
const voiceTalk = new Map();   // user id -> the question waiting for an answer ('did you mean ...?', 'which room?')
const voiceCfg = () => ({ on: false, askIn: 'other', airMax: 30, ...(getS('voice', {}) || {}) });
async function voiceCall(uid, path, body) {
  const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'content-type': 'application/json', 'x-home-voice': VOICE_KEY, 'x-home-voice-user': String(uid) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(60000) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.detail || j.error || 'HTTP ' + r.status); return j;
}
// later steps of a voice command ('until 17:00' -> back to the schedule; 'home at 18:00' -> home an hour before), kept across restarts
function voiceLater(uid, kind, at, data) {
  let l = getS('voiceLater', []) || [];
  if (kind === 'drop') l = l.filter(x => !(x.kind === 'resume' && (data.aids || []).includes(x.aid)));
  else { l = l.filter(x => !(x.kind === kind && x.aid === data.aid)); l.push({ kind, at, uid, ...data }); }
  setS('voiceLater', l);
}
setInterval(async () => {
  const l = getS('voiceLater', []) || [], now = Date.now(), due = l.filter(x => x.at <= now); if (!due.length) return;
  setS('voiceLater', l.filter(x => x.at > now));
  for (const x of due) { try { if (x.kind === 'resume') await voiceCall(x.uid, '/api/resume', { aid: x.aid }); else if (x.kind === 'home') await voiceCall(x.uid, '/api/away', { on: false }); } catch (e) { console.error('voice later', x.kind, e.message); } }
}, 30000);
// one sentence of one person, from the app or Alexa ('alexa': German only, asked back in German, answer within Alexa's few seconds)
async function voiceText(user, text, via, lang = null) {   // lang: the iPhone's Siri language for the app ('de' / 'ro')
  const c = voiceCfg(), L = via === 'alexa' ? 'de' : lang || (/^ro/.test(user.lang || getS('lang', 'de') || 'de') ? 'ro' : 'de');
  if (!c.on) return { reply: voiceRun.tr(L, 'off2'), done: false, off: true };
  const talk = { pending: (voiceTalk.get(user.id) || {}).pending || null, words: getS('voiceWords', {}) || {}, misses: [] };
  const r = voice.talk(talk, text, new Date(), via === 'alexa' || lang === 'de' ? 'de' : c.askIn);
  voiceTalk.set(user.id, { pending: talk.pending });
  setS('voiceWords', talk.words);
  if (talk.misses.length) setS('voiceMisses', [...(getS('voiceMisses', []) || []), ...talk.misses.map(x => ({ ...x, who: user.name + (via === 'alexa' ? ' (Alexa)' : via === 'app' ? ' (iPhone)' : '') }))].slice(-100));
  if (!r.action) return { reply: r.reply, asking: !!talk.pending, done: false };
  const job = voiceRun.run(r.action, { call: (pp, bb) => voiceCall(user.id, pp, bb), state: () => voiceCall(user.id, '/api/state'), weekly: async () => weekly(),
    later: (k, at, d) => voiceLater(user.id, k, at, d), cfg: { airMax: c.airMax, pauseHours: getS('pauseHours', 3) || 3 } });
  // Alexa waits about 8 s, Siri about 10 s: a slow action goes on, the answer comes first
  const out = via === 'alexa' || via === 'app' ? await Promise.race([job, new Promise(ok => setTimeout(() => ok({ reply: L === 'de' ? 'Mache ich, das dauert einen Moment.' : 'Fac acum, dureaza un moment.', done: true }), via === 'app' ? 8000 : 6000))]) : await job;
  return { reply: out.reply, done: out.done, action: r.action.action };
}
function readRaw(req, max = 128 * 1024) {
  return new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > max) { bad(Object.assign(new Error('too big'), { status: 413 })); req.destroy(); } else ch.push(c); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', bad); });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/internal/') || url.pathname.startsWith('/hook/')) return await api(req, res, url);
    if (url.pathname === '/lan') {   // home-network link from the app: log in here with the ticket, then the app
      const tk = String(url.searchParams.get('t') || '');
      const r = isLan(req) && tk.length >= 40 && !userOf(req) && db.prepare('SELECT t.user_id, t.exp FROM lan_tickets t JOIN users u ON u.id=t.user_id WHERE t.hash=?').get(sha(tk));
      if (r && r.exp > Date.now()) {
        const st2 = crypto.randomBytes(32).toString('hex');
        db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(st2, r.user_id, Date.now() + 180 * 86400000);
        res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store', 'Set-Cookie': `tl_s=${st2}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${180 * 86400}` }); return res.end();
      }
      res.writeHead(302, { Location: '/', 'Cache-Control': 'no-store' }); return res.end();
    }
    if (SITE && url.pathname === '/latest.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify({ version: VERSION, donate: process.env.DONATE_URL || null, support: SUPPORT_URL })); }   // donate/support links reach every install with the daily update check
    if (SITE && url.pathname === '/prices.json') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' }); return res.end(fs.readFileSync(path.join(__dirname, '..', 'site', 'prices.json'))); }
    if (SITE && (url.pathname === '/kaufen' || url.pathname.startsWith('/site/'))) return site(req, res, url);
    if (casaOn() && (url.pathname === '/casa' || url.pathname.startsWith('/casa/'))) return await casa(req, res, url);
    if (casaOn() && url.pathname !== '/' && (url.pathname === '/alexa-login' || !fs.existsSync(path.join(PUB, path.normalize(url.pathname)))) && userOf(req) && await alexaLogin()) return casaForward(req, res, url.pathname + url.search, userOf(req), true);
    let f = url.pathname === '/' ? '/index.html' : url.pathname;
    f = path.normalize(path.join(PUB, f));
    if (!f.startsWith(PUB + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
    if (f.endsWith('.html')) {   // version in the asset links, so a new release is never mixed with cached old files
      res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-cache', ...SEC });
      return res.end(fs.readFileSync(f, 'utf8').replace(/((?:src|href)="\/[\w-]+\.(?:js|css))"/g, `$1?v=${VERSION}"`));   // every script and stylesheet, new files included
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': f.endsWith('sw.js') ? 'no-cache' : 'max-age=86400', ...SEC });
    fs.createReadStream(f).pipe(res);
  } catch (e) { if (!res.headersSent) send(res, e.status || 500, { error: e.message }); }
});

// ── public demo: a believable house with plans, a day of history and a few log lines; rebuilt every hour ──
function seedDemo() {
  db.exec('DELETE FROM rooms; DELETE FROM zones; DELETE FROM blocks; DELETE FROM samples; DELETE FROM log; DELETE FROM settings; DELETE FROM things;');
  setS('tariff', { fuel: 'oil', auto: true, price: null, kwhYear: 1000, area: 78 });
  setS('autos', { scenes: [{ id: 'film', name: 'Filmabend', do: [{ type: 'device', id: 'h:hk-demo/2/8', prop: 'on', v: true }, { type: 'device', id: 'h:hk-demo/2/8', prop: 'brightness', v: 30 }, { type: 'device', id: 'h:hk-demo/3/8', prop: 'on', v: false }] }],
    rules: [{ id: 'dusk', name: 'Licht bei Sonnenuntergang', on: true, when: { type: 'sun', ev: 'set', off: -15, days: [0, 1, 2, 3, 4, 5, 6] }, if: [], do: [{ type: 'device', id: 'h:hk-demo/2/8', prop: 'on', v: true }] },
      { id: 'coffee', name: 'Kaffeemaschine nach 2 Stunden aus', on: true, when: { type: 'value', id: 'h:hk-demo/4/8', prop: 'on', op: '=', v: true, forMin: 120 }, if: [], do: [{ type: 'device', id: 'h:hk-demo/4/8', prop: 'on', v: false }] },
      { id: 'door', name: 'Haustür steht offen', on: true, when: { type: 'value', id: 'h:hk-demo/6/8', prop: 'contact', op: '=', v: false, forMin: 5 }, if: [], do: [{ type: 'push', text: 'Die Haustür steht seit 5 Minuten offen.' }] }] });
  { const rid = a => (db.prepare('SELECT room_id FROM zones WHERE aid=?').get(a) || {}).room_id; const rs = {}; if (rid('mock:2')) rs[rid('mock:2')] = { temp: 'mock:s1', contacts: [] }; if (rid('mock:4')) rs[rid('mock:4')] = { temp: null, contacts: ['mock:s2'] }; setS('roomSensors', rs); }
  if (DRV.mock.reset) DRV.mock.reset();
  for (const k of ['sent', 'override', 'vent', 'win', 'ring']) Object.keys(st[k]).forEach(x => delete st[k][x]);
  const plans = {
    2: { work: [[0, 21], [360, 22], [1380, 21]], weekend: [[0, 21], [480, 22.5], [1410, 21]] },   // no real night setback: the saving plan has something to show
    3: { work: [[0, 17], [450, 20.5], [1080, 18]], weekend: [[0, 17]] },
    4: { work: [[0, 18], [330, 22], [450, 19], [1200, 21], [1290, 18]], weekend: [[0, 18], [480, 22], [600, 20], [1290, 18]] },
    5: { work: [[0, 17.5], [1260, 18.5], [1380, 17.5]], weekend: [[0, 17.5], [1290, 18.5], [1410, 17.5]] },
  };
  plans[6] = plans[2];
  const ins = db.prepare('INSERT INTO blocks VALUES (?,?,?,?)'); const zi = db.prepare('INSERT INTO zones (aid, name, sched_on, sort) VALUES (?,?,1,?)');
  DRV.mock.rooms.forEach((r, i) => { zi.run('mock:' + r.aid, r.name, i); for (const d of ['work', 'weekend']) for (const [mm, t] of plans[r.aid][d]) ins.run('mock:' + r.aid, d, mm, t); });
  ensureRooms();   // one room per radiator, then the second living-room radiator joins the living room
  db.prepare("UPDATE zones SET room_id=(SELECT room_id FROM zones WHERE aid='mock:2') WHERE aid='mock:6'").run();
  db.prepare("UPDATE zones SET name='Heizkörper Wand' WHERE aid='mock:2'").run(); db.prepare("UPDATE zones SET name='Heizkörper Fenster' WHERE aid='mock:6'").run();
  db.prepare("INSERT INTO things (kind, name, room_id, cfg, state, at) VALUES ('camera', 'Garten', NULL, ?, ?, ?)").run(JSON.stringify({ mode: 'demo' }), JSON.stringify({ ok: true, live: false, error: null }), Date.now());
  ensureRooms();
  // a year of history (30 min steps, last 2 days 5 min): seasons, plans, showers in the bathroom
  const smp = db.prepare('INSERT INTO samples VALUES (?,?,?,?,?,?)'); const now = Date.now();
  const outT = at => { const d = new Date(at); const doy = (at - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000; const h = d.getHours() + d.getMinutes() / 60; return 10 - 9.5 * Math.cos(2 * Math.PI * (doy - 20) / 365) + 3.5 * Math.sin(2 * Math.PI * (h - 9) / 24) + 2 * Math.sin(at / 3.1e8); };
  const outH = at => Math.round(78 + 12 * Math.cos(2 * Math.PI * ((at / 86400000) % 365) / 365) - 10 * Math.sin(2 * Math.PI * (new Date(at).getHours() - 9) / 24));
  const shower = (at, work) => { const d = new Date(at); const m = d.getHours() * 60 + d.getMinutes(); const times = work ? [340, 405] : [540]; let x = 0; for (const tm of times) if (m >= tm) x = Math.max(x, 24 * Math.pow(0.5, (m - tm) / 35)); return x; };
  db.exec('BEGIN');
  for (const r of DRV.mock.rooms) {
    let temp = 19.5, hum = r.humidity;
    for (let at = now - 365 * 86400000; at < now; at += at < now - 2 * 86400000 ? 1800000 : 300000) {
      const step = at < now - 2 * 86400000 ? 0.5 : 1 / 12;
      const d = new Date(at); const m = d.getHours() * 60 + d.getMinutes(); const day = dayType(d);
      const target = sched.tempAt(plans[r.aid][day].map(([min, temp]) => ({ min, temp })), m);
      const o = outT(at);
      const heat = temp < target - 0.1;
      temp += (heat ? r.power : 0) * step - Math.max(0, temp - o) * r.loss / 12 * step;
      if (!heat && temp < o) temp += (o - temp) * 0.1 * step;
      const season = Math.cos(2 * Math.PI * ((at / 86400000) % 365 - 200) / 365);   // +1 summer, -1 winter
      const baseH = r.humidity + 7 * season + (r.aid === 4 ? shower(at, day === 'work') : 0);
      hum += (baseH - hum) * Math.min(1, step * 1.5);
      smp.run(at, 'mock:' + r.aid, Math.round(temp * 10) / 10, Math.round(hum), target, heat ? 1 : 0);
      if (r.aid === 2 && (at % 3600000) < step * 3600000) smp.run(at, 'out', Math.round(o * 10) / 10, outH(at), null, 0);
    }
  }
  db.exec('COMMIT');
  { const sr = new Date(now); sr.setHours(8, 5, 0, 0); const ss = new Date(now); ss.setHours(16, 25, 0, 0); const h = new Date(now).getHours(); const tt = Math.round(outT(now) * 10) / 10;
    setS('weather', { temp: tt, hum: outH(now), feels: Math.round((tt - 2.5) * 10) / 10, code: tt < 1 ? 71 : h % 6 < 2 ? 1 : h % 6 < 4 ? 2 : 3, day: now >= sr.getTime() && now < ss.getTime(), wind: 14, max: Math.round(tt + 3), min: Math.round(tt - 3), rain: 20, sunrise: sr.getTime(), sunset: ss.getTime(), at: now }); }
  setS('location', { name: 'Frankfurt am Main (Demo)', lat: 50.11, lon: 8.68, demo: true });
  db.exec('DELETE FROM netdev; DELETE FROM phones;'); demoPres.gone = false;
  db.prepare("INSERT INTO phones VALUES ('a6:31:8e:20:11:7c', 'Anna'), ('3a:9f:02:5b:c4:e1', 'Tom')").run();
  presTick(true);
  const lg = db.prepare('INSERT INTO log VALUES (?,?,?)');
  lg.run(now - 5.2 * 3600000, 'mock:4', TK('whyT', { w: 'early', t: 22 })); lg.run(now - 3.9 * 3600000, 'mock:2', TK('whyT', { w: 'plan', t: 19 })); lg.run(now - 1.5 * 3600000, 'mock:3', TK('manual', { t: 21 }));
}

// battery, mould, lost connection, weekly report: checked every minute, each message at most once per period
let lastOk = Date.now(), offSent = false;
// what Home did on its own, per day (for the weekly review): early start, early lowering, away, window, ...
function smartCount(kind, n = 1) {
  if (!kind || kind === 'plan') return; const d = sched.ymd(new Date()); const S0 = getS('smart', {}) || {};
  const o = S0[d] = S0[d] || {}; o[kind] = (o[kind] || 0) + n;
  for (const k of Object.keys(S0)) if (k < sched.ymd(new Date(Date.now() - 21 * 86400000))) delete S0[k];
  setS('smart', S0);
}
const houseWhyLast = {}, houseOvSeen = {};
// weekly review (owner 2026-12-11): this week vs last week, corrected for the weather (degree days), what Home did by
// itself, the warmest and coolest room
function review(now = Date.now()) {
  { const S1 = getS('smart', {}) || {}; if (!Object.keys(S1).length) setS('smart', { [sched.ymd(new Date(now))]: {} }); }
  const w = weekly(now);
  const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(now - 14 * 86400000);
  const ddOf = (a, b) => { const days = {}; for (const o of out) if (o.at >= a && o.at < b) { const k = sched.ymd(new Date(o.at)); (days[k] = days[k] || []).push(o.temp); } const l = Object.values(days).filter(x => x.length >= 6).map(x => x.reduce((q, y) => q + y, 0) / x.length); return l.length >= 2 ? { n: l.length, dd: l.reduce((q, m) => q + Math.max(0, 15 - m), 0) * 7 / l.length, mean: l.reduce((q, m) => q + m, 0) / l.length } : null; };
  const c = ddOf(now - 7 * 86400000, now), p = ddOf(now - 14 * 86400000, now - 7 * 86400000);
  let adj = null; if (c && p && c.n >= 4 && p.n >= 4 && c.dd > 5 && p.dd > 5 && w.prevHours > 0.5) adj = Math.round(((w.hours / c.dd) / (w.prevHours / p.dd) - 1) * 100);
  const S0 = getS('smart', {}) || {}, acts = {}; for (const [d, o] of Object.entries(S0)) if (d >= sched.ymd(new Date(now - 6 * 86400000))) for (const [k, n] of Object.entries(o)) acts[k] = (acts[k] || 0) + n;
  const temps = db.prepare('SELECT aid, AVG(temp) t FROM samples WHERE at > ? AND temp IS NOT NULL AND aid NOT IN (\'out\', \'sun\') AND aid NOT LIKE \'th:%\' GROUP BY aid').all(now - 7 * 86400000)
    .filter(r => live.zones.some(z => z.aid === r.aid)).map(r => ({ name: roomName(r.aid), t: Math.round(r.t * 10) / 10 }));
  const byT = {}; for (const r of temps) (byT[r.name] = byT[r.name] || []).push(r.t); const rt = Object.entries(byT).map(([name, l]) => ({ name, t: Math.round(l.reduce((q, x) => q + x, 0) / l.length * 10) / 10 })).sort((a, b) => b.t - a.t);
  return { ...w, out: c ? Math.round(c.mean * 10) / 10 : null, prevOut: p ? Math.round(p.mean * 10) / 10 : null, adj, acts, since: Object.keys(S0).sort()[0] || null, warm: rt[0] || null, cool: rt.length > 1 ? rt[rt.length - 1] : null };
}
function weekly(now = Date.now()) {
  // heating time = time until the next sample while heating (samples are 5 min apart, older demo data 30 min; gaps capped at 30 min)
  const sum = (from, to) => db.prepare("SELECT aid, SUM(CASE WHEN heating=1 THEN MIN(COALESCE(nx, at + 300000) - at, 1800000) ELSE 0 END) ms FROM (SELECT aid, at, heating, LEAD(at) OVER (PARTITION BY aid ORDER BY at) nx FROM samples WHERE aid<>'out' AND at>=? AND at<?) GROUP BY aid").all(from, to);
  // radiators of one room: average, not sum (two radiators heating one hour = one hour of heating in that room)
  const per = rows => { const o = {}, c = {}; for (const r of rows) { const n = roomName(r.aid); o[n] = (o[n] || 0) + r.ms / 3600000; c[n] = (c[n] || 0) + 1; } for (const n in o) o[n] /= c[n]; return o; };
  const cur = per(sum(now - 7 * 86400000, now)), prev = per(sum(now - 14 * 86400000, now - 7 * 86400000));
  const tot = o => Object.values(o).reduce((a, b) => a + b, 0);
  const rooms = Object.keys({ ...cur, ...prev }).map(n => ({ name: n, h: Math.round((cur[n] || 0) * 10) / 10, prev: Math.round((prev[n] || 0) * 10) / 10 })).sort((a, b) => b.h - a.h);
  const t = tot(cur), p = tot(prev);
  let eur = null; const tf = tariffNow();
  if (tf && tf.price > 0) {
    const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(now - 31 * 86400000);
    const rs = db.prepare('SELECT aid, name FROM zones').all().map(zr => { const smp = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(zr.aid, now - 30 * 86400000); const r = energy.roomPlan({ name: zr.name, samples: smp, out, work: planFor(zr.aid, 'work'), weekend: planFor(zr.aid, 'weekend'), dayType, now }); return { aid: zr.aid, heatH: r.heatH, dd: r.dd, insulation: r.insulation }; });
    // radiators of one room count once (weekly hours are per room too)
    const byRoom = {}; for (const r of rs) { const k = roomName(r.aid); (byRoom[k] = byRoom[k] || []).push(r); }
    const rooms2 = Object.values(byRoom).map(l => ({ heatH: l.reduce((a, r) => a + r.heatH, 0) / l.length, dd: Math.max(...l.map(r => r.dd)), insulation: l[0].insulation }));
    const mo = moneyNow(rooms2);
    if (mo) eur = { now: Math.round(t * mo.kwhPerHour * tf.price * 100) / 100, prev: Math.round(p * mo.kwhPerHour * tf.price * 100) / 100 };
  }
  return { eur, hours: Math.round(t * 10) / 10, prevHours: Math.round(p * 10) / 10, pct: p > 0.5 ? Math.round((t - p) / p * 100) : null, rooms };
}
// valve does not close: still heating although the room is clearly above the setpoint for an hour
function stuckCheck(z) {
  if (z.heating !== 1 && z.heating !== true || z.temp == null || z.target == null || z.mode === 0 || z.temp - z.target < 1) { delete st.stuck[z.aid]; return; }
  const s0 = st.stuck[z.aid] || (st.stuck[z.aid] = { since: Date.now() });
  guardCheck(z, s0).catch(e => console.error('guard', e.message));
  if (!s0.alerted && Date.now() - s0.since > 3600000) { s0.alerted = true; note(z.aid, TK('stuckLog', { t: z.temp, s: z.target })); if (onceEvery('stuck' + z.aid, 24 * 3600000)) notify('device', roomName(z.aid), TK('pushStuck', { t: z.temp, s: z.target }), 'stuck' + z.aid); }
}
// valve guard (owner 2026-12-17, setting care.valveGuard, off = 0): a thermostat keeps its valve open although the room
// is clearly warmer than set (the bathroom stayed at 23 with 21 set). After 20 minutes like that the room goes off,
// like airing, until it is back within half a degree of the target (at most 2 hours), then back to its plan.
async function guardCheck(z, s0, now = Date.now()) {
  const g = Number(careCfg().valveGuard) || 0; if (!g || z.temp - z.target < g || now - s0.since < 20 * 60000) return;
  if (READONLY && !HEAT_VIA) return;
  const ids = members(z.aid); if (ids.some(a => st.vent[a] || st.boost[a] || (st.win[a] && !st.win[a].restored))) return;
  if (HEAT_VIA) await heatVia(z.aid, 'off', null, 'Home');
  for (const a of ids) { const x = live.zones.find(y => y.aid === a); if (x) st.vent[a] = { until: now + 2 * 3600000, prev: { target: x.target, mode: x.mode }, via: !!HEAT_VIA, guard: { end: z.target + 0.5 } }; }
  delete st.stuck[z.aid];
  note(z.aid, TK('guardOn', { t: z.temp, s: z.target }));
  if (onceEvery('guard' + z.aid, 12 * 3600000)) notify('device', roomName(z.aid), TK('guardOn', { t: z.temp, s: z.target }), 'guard' + z.aid);
  setTimeout(scheduleTick, 50);
}
// device check (owner 2026-12-11): what is wrong with a radiator or sensor, each with what to do. Active alarms
// (no heat, valve not closing, battery) plus slow patterns from the history, computed at most once an hour:
//  slow   - warms clearly slower than it used to at the same outside temperature (air in the radiator, valve sticks)
//  frozen - the sensor reports the very same value for 12 h while the heating changed (sensor or device hangs)
//  silent - no reading for 2 h while the other devices report
//  apart  - two thermostats in one room differ by 2 degrees or more over 6 h (one in the sun / at the radiator)
let healthCache = { at: 0, v: [] };
function warmSeries(aid, from, to) {
  const rows = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? AND at <= ? ORDER BY at').all(aid, from, to);
  const out = []; for (let i = 0; i < rows.length; i++) {
    if (!rows[i].heating || rows[i].temp == null) continue;
    for (let j = i + 1; j < rows.length; j++) { const dt = (rows[j].at - rows[i].at) / 3600000; if (dt > 0.75 || !rows[j].heating) break;
      if (dt >= 0.25 && rows[j].temp != null) { const r = (rows[j].temp - rows[i].temp) / dt; if (r > 0.1 && r < 8) out.push({ at: rows[i].at, r }); break; } }
  }
  return out;
}
function healthSlow(now = Date.now()) {
  const res = [];
  const outRows = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(now - 31 * 86400000);
  const outAt = at => { let best = null, d = 3 * 3600000; for (const o of outRows) { const x = Math.abs(o.at - at); if (x < d) { d = x; best = o.temp; } if (o.at > at + d) break; } return best; };
  const med = l => { const a = [...l].sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
  for (const z of live.zones) {
    const aid = z.aid;
    // slow: recent 5 days vs the 25 days before, at a comparable outside temperature (within 4 degrees)
    const old = warmSeries(aid, now - 30 * 86400000, now - 5 * 86400000), rec = warmSeries(aid, now - 5 * 86400000, now);
    if (old.length >= 10 && rec.length >= 5) {
      const oo = old.map(x => ({ ...x, o: outAt(x.at) })), ro = rec.map(x => ({ ...x, o: outAt(x.at) }));
      const ratios = []; for (const x of ro) { const near = oo.filter(y => x.o != null && y.o != null && Math.abs(y.o - x.o) <= 4).map(y => y.r); const base = near.length >= 5 ? med(near) : x.o == null ? med(old.map(y => y.r)) : null; if (base) ratios.push(x.r / base); }
      const m = ratios.length >= 5 ? med(ratios) : null;
      if (m != null && m <= 0.6) res.push({ aid, kind: 'slow', p: Math.round((1 - m) * 100) });
    }
    const last = db.prepare('SELECT at, temp, heating FROM samples WHERE aid=? AND at > ? ORDER BY at').all(aid, now - 12 * 3600000);
    const others = db.prepare("SELECT MAX(at) m FROM samples WHERE aid NOT IN ('out','sun') AND aid<>?").get(aid).m || 0;
    const lastAt = last.length ? last[last.length - 1].at : (db.prepare('SELECT MAX(at) m FROM samples WHERE aid=?').get(aid).m || 0);
    if (lastAt && now - lastAt > 2 * 3600000 && now - others < 30 * 60000) res.push({ aid, kind: 'silent', h: Math.round((now - lastAt) / 3600000) });
    else if (last.length >= 20 && last[0].at < now - 11 * 3600000) {
      const ts = last.map(x => x.temp).filter(x => x != null), hs = new Set(last.map(x => x.heating));
      if (ts.length >= 20 && Math.max(...ts) === Math.min(...ts) && hs.size > 1) res.push({ aid, kind: 'frozen', t: ts[0] });
    }
  }
  // apart: devices of one room
  const byRoom = {}; for (const z of live.zones) { const n = roomName(z.aid); (byRoom[n] = byRoom[n] || []).push(z.aid); }
  for (const [n, l] of Object.entries(byRoom)) if (l.length > 1) {
    const av = l.map(aid => ({ aid, t: (db.prepare('SELECT AVG(temp) t, COUNT(*) c FROM samples WHERE aid=? AND at > ? AND temp IS NOT NULL').get(aid, now - 6 * 3600000)) })).filter(x => x.t.c >= 12).map(x => ({ aid: x.aid, t: x.t.t }));
    if (av.length > 1) { av.sort((a, b) => a.t - b.t); const d = av[av.length - 1].t - av[0].t; if (d >= 2) res.push({ aid: av[av.length - 1].aid, kind: 'apart', d: Math.round(d * 10) / 10, other: av[0].aid }); }
  }
  return res;
}
function health(now = Date.now()) {
  if (now - healthCache.at > 3600000) { try { healthCache = { at: now, v: healthSlow(now) }; } catch (e) { console.error('health', e.message); healthCache = { at: now, v: [] }; } }
  const list = [];
  for (const z of live.zones) {
    if (st.fail[z.aid] && st.fail[z.aid].alerted) list.push({ aid: z.aid, kind: 'fail', t: z.temp, s: z.target });
    if (st.stuck[z.aid] && st.stuck[z.aid].alerted) list.push({ aid: z.aid, kind: 'stuck', t: z.temp, s: z.target });
    if (z.batteryLow === 1 || z.batteryLow === true) list.push({ aid: z.aid, kind: 'batt' });
    { const mr = mouldRisk(z); if (mr) list.push({ aid: z.aid, kind: mr.air === false ? 'mouldWarm' : 'mould', ...mr }); }
  }
  list.push(...healthCache.v.filter(x => live.zones.some(z => z.aid === x.aid)), ...plus.fights(now).filter(x => live.zones.some(z => z.aid === x.aid)));
  return list.map(x => ({ ...x, room: roomName(x.aid), name: (live.zones.find(z => z.aid === x.aid) || {}).name || '', otherName: x.other ? (live.zones.find(z => z.aid === x.other) || {}).name || '' : undefined }));
}
// mould at cold walls (owner 2026-12-11): the wall surface is colder than the room (DIN 4108-2: fRsi 0.7, i.e. surface =
// outside + 0.7 x (inside - outside)); at 80 % relative humidity on that surface mould can grow. With the outside air
// known, also whether airing helps now (less water per m3 outside than inside).
const esat = T => 6.112 * Math.exp(17.62 * T / (243.12 + T));
const absHum = (T, rh) => esat(T) * rh / 100 * 216.7 / (273.15 + T);
function mouldRisk(z, w = getS('weather', null)) {
  if (!z || z.humidity == null || z.temp == null || !w || w.temp == null || Date.now() - (w.at || 0) > 3 * 3600000 || w.temp >= 12) return null;
  const wall = w.temp + 0.7 * (z.temp - w.temp), rh = Math.min(100, esat(z.temp) * z.humidity / 100 / esat(wall) * 100);
  if (rh < 80) return null;
  const air = w.hum != null ? absHum(z.temp, z.humidity) - absHum(w.temp, w.hum) : null;
  return { wall: Math.round(wall * 10) / 10, rh: Math.round(rh), hum: Math.round(z.humidity), air: air == null ? null : air >= 1 };
}
function healthPush() {
  if (getS('healthPush', true) === false) return;
  for (const x of healthCache.v) if (onceEvery('health' + x.kind + x.aid, 3 * 86400000)) { note(x.aid, TK('hl_' + x.kind, x)); notify('device', roomName(x.aid), TK('hl_' + x.kind, x), 'health' + x.kind + x.aid); }
}
// learning from hand changes (owner 2026-12-11): every change by hand (app, thermostat wheel, Apple Home) is kept
// 28 days per room. The same change at about the same time on 3 different days -> a proposal to change the plan.
function manualLog(aid, temp, now = new Date()) {
  const room = roomName(aid); if (!room || temp == null) return;
  const m = now.getHours() * 60 + now.getMinutes(); const pl = planOn(aid, now); const plan = pl.length ? sched.tempAt(pl, m) : null;
  let L = getS('manualLog', []) || []; L = L.filter(x => now.getTime() - x.at < 28 * 86400000);
  const last = L[L.length - 1];
  if (last && last.room === room && Math.abs(now.getTime() - last.at) < 15 * 60000) L.pop();   // corrections within 15 min: the last one counts
  L.push({ at: now.getTime(), room, aid, temp: Number(temp), plan, min: m, day: dayType(now) }); setS('manualLog', L.slice(-400));
}
function learnSuggest(now = Date.now()) {
  const L = (getS('manualLog', []) || []).filter(x => now - x.at < 21 * 86400000 && x.plan != null && Math.abs(x.temp - x.plan) >= 0.5);
  const dis = getS('learnDismiss', {}) || {}; const out = [];
  const groups = {}; for (const x of L) (groups[x.room + '|' + x.day] = groups[x.room + '|' + x.day] || []).push(x);
  for (const l of Object.values(groups)) {
    l.sort((a, b) => a.min - b.min); const used = new Set();
    for (const a of l) {
      if (used.has(a)) continue;
      const near = l.filter(b => !used.has(b) && Math.abs(b.min - a.min) <= 45 && Math.sign(b.temp - b.plan) === Math.sign(a.temp - a.plan));
      const days = new Set(near.map(b => sched.ymd(new Date(b.at))));
      const ts = near.map(b => b.temp).sort((x, y) => x - y);
      if (days.size < 3 || ts[ts.length - 1] - ts[0] > 1) continue;
      near.forEach(b => used.add(b));
      const ms = near.map(b => b.min).sort((x, y) => x - y);
      const min = Math.round(ms[ms.length >> 1] / 15) * 15, temp = Math.round(ts[ts.length >> 1] * 2) / 2;
      const id = [a.room, a.day, min, temp].join('|');
      if (dis[id] && now - dis[id] < 30 * 86400000) continue;
      const aid = (live.zones.find(z => roomName(z.aid) === a.room) || {}).aid || a.aid;
      const cur = planFor(aid, a.day); if (cur.length && Math.abs(sched.tempAt(cur, min) - temp) < 0.5) continue;   // the plan already says so
      out.push({ id, room: a.room, aid, day: a.day, min, temp, plan: near[near.length - 1].plan, n: days.size });
    }
  }
  return out;
}
// the plan rows with the proposal in it: a row within 30 min gets the new temperature, otherwise a new row from that time
function learnRows(rows, min, temp) {
  const r = rows.map(x => ({ ...x })); const near = r.find(x => Math.abs(x.min - min) <= 30);
  if (near) near.temp = temp; else r.push({ min, temp });
  return r.sort((a, b) => a.min - b.min);
}
async function learnApply(sg, who) {
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const days = { work: planFor(sg.aid, 'work'), weekend: planFor(sg.aid, 'weekend') };
  days[sg.day] = learnRows(days[sg.day], sg.min, sg.temp);
  if (houseOn() && house.plan[roomOfAid(sg.aid)]) {
    const rows = l => l.map(r => [hm(r.min), r.temp]);
    await houseCall('/house/plan', { room: roomOfAid(sg.aid), work: rows(days.work), weekend: rows(days.weekend), reset: false, who });
  } else {
    const rows = sched.clean(days[sg.day].map(r => ({ time: hm(r.min), temp: r.temp }))); if (rows.error) throw new Error(rows.error);
    savePlan(sg.aid, sg.day, rows); for (const a of members(sg.aid)) delete st.sent[a]; setTimeout(scheduleTick, 50);
  }
  note(sg.aid, TK('learnDone', { t: sg.temp, h: hm(sg.min) }));
}
// heating failure: the radiator is asked for clearly more than the room has, but the room does not warm up
function failCheck(z) {
  const busy = st.vent[z.aid] || (st.win[z.aid] && !st.win[z.aid].restored) || z.mode === 0 || z.temp == null || z.target == null;
  const gap = z.target - z.temp;
  if (busy || gap < 1.5) { delete st.fail[z.aid]; return; }
  const f = st.fail[z.aid] || (st.fail[z.aid] = { since: Date.now(), t0: z.temp });
  if (z.temp - f.t0 >= 0.4) { st.fail[z.aid] = { since: Date.now(), t0: z.temp }; return; }   // it is warming: fine, start over
  if (!f.alerted && Date.now() - f.since > 2 * 3600000) {
    f.alerted = true; note(z.aid, TK('failLog', { t: z.temp, s: z.target }));
    if (onceEvery('fail' + z.aid, 12 * 3600000)) notify('device', roomName(z.aid), TK('pushFail', { t: z.temp, s: z.target }), 'fail' + z.aid);
  }
}
// summer: once a week every valve opens fully for 5 minutes so it does not get stuck (calcification)
async function exerciseTick() {
  const c = careCfg(); if (!c.exercise || READONLY || !summerNow()) return;
  const d = new Date(); if (d.getDay() !== c.exDay || d.getHours() !== c.exHour) return;
  const wk = d.getFullYear() + '-' + Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 604800000); if (getS('exerciseWeek') === wk) return;
  setS('exerciseWeek', wk);
  for (const z of live.zones) { if (st.vent[z.aid] || st.boost[z.aid]) continue; st.boost[z.aid] = { until: Date.now() + 5 * 60000, temp: 25, silent: true, prev: { target: z.target, mode: z.mode } }; try { await setZone(z.aid, 25, 1); } catch {} }
  note(null, TK('exercise'));
}
async function alertsTick() {
  if (live.ok) { if (offSent) { offSent = false; notify('device', TK('heat'), TK('pushOn'), 'conn'); } lastOk = Date.now(); }
  else if (!offSent && Date.now() - lastOk > 15 * 60000) { offSent = true; notify('device', TK('heat'), TK('pushOff', { t: Math.round((Date.now() - lastOk) / 60000) }), 'conn'); }
  for (const z of live.zones) {
    if ((z.batteryLow === 1 || z.batteryLow === true) && onceEvery('batt' + z.aid, 24 * 3600000)) notify('battery', TK('heat'), TK('pushBatt', { n: roomName(z.aid) }), 'batt' + z.aid);
    { const mr = mouldRisk(z); if (mr && onceEvery('air' + z.aid, 6 * 3600000)) { const k = mr.air === false ? 'mouldWallWarm' : 'mouldWall'; note(z.aid, TK(k, mr)); notify('air', roomName(z.aid), TK(k, mr), 'air' + z.aid); } }
    if (z.humidity >= careCfg().humMould && z.temp != null && onceEvery('air' + z.aid, 6 * 3600000)) notify('air', roomName(z.aid), TK('mould', { t: Math.round(z.humidity) }), 'air' + z.aid);
    if (z.temp != null && z.temp < 5 && onceEvery('frost' + z.aid, 6 * 3600000)) notify('device', roomName(z.aid), TK('pushFrost', { t: z.temp }), 'frost' + z.aid);
    failCheck(z); stuckCheck(z);
  }
  { const a0 = healthCache.at; health(); if (healthCache.at !== a0 && live.ok) healthPush(); }
  exerciseTick().catch(() => {}); shadeTick().catch(() => {}); try { plus.heaterTick(); } catch (e) { console.error("heater", e.message); }
  const d = new Date(); const wk = d.getFullYear() + '-' + Math.floor((d - new Date(d.getFullYear(), 0, 1)) / 604800000);
  if (d.getDay() === careCfg().weekDay && d.getHours() === careCfg().weekHour && getS('weeklySent') !== wk) {
    setS('weeklySent', wk); const w = weekly();
    // electricity of the devices (only when estimating is switched on or something measures power), owner 2026-12-16
    let pw = null; try { const ct = powerCt(), E = hist.energy(ct, Date.now(), getS('estPower', null)); const k7 = E.devices.reduce((a, x) => a + (x.d7 || 0), 0);
      if (E.devices.length && k7 >= 1 && ct) pw = { k: Math.round(k7), e: Math.round(k7 * ct / 100) }; } catch {}
    const wv = { t: Number(w.hours), p: w.pct == null ? '--' : (w.pct > 0 ? '+' : '') + w.pct + '%', n: w.rooms[0] ? w.rooms[0].name : '-' };
    if (w.hours > 0) notify('report', TK('pushWeekT'), pw ? TK('pushWeekPow', { ...wv, ...pw }) : TK('pushWeek', wv), 'week');
  }
}
let latestAt = 0;
async function latestTick() {
  if (Date.now() - latestAt < 24 * 3600000 || process.env.UPDATE_URL === 'off') return; latestAt = Date.now();
  try { const r = await fetch(process.env.UPDATE_URL || 'https://demo-heizung.jurma.site/latest.json', { signal: AbortSignal.timeout(15000) }); const j = await r.json(); if (/^\d+\.\d+\.\d+$/.test(j.version || '')) setS('latest', { version: j.version, at: Date.now(), donate: /^https:\/\//.test(j.donate || '') ? String(j.donate).slice(0, 300) : null, support: /^https:\/\//.test(j.support || '') ? String(j.support).slice(0, 300) : null }); } catch {}
}
let priceAt = 0, priceFails = 0;
async function priceTick(force) {
  if (!force && Date.now() - priceAt < 24 * 3600000) return; priceAt = Date.now();
  if (PRICES_URL === 'off') return;
  try { setS('priceFeed', { ...(await prices.fetchFeed(PRICES_URL)), at: Date.now() }); priceFails = 0; } catch (e) { priceFails++; if (priceFails > 1) console.error('prices', e.message); priceAt = Date.now() - 24 * 3600000 + (priceFails > 1 ? 15 : 2) * 60000; }   // first try after a restart can meet our own server restarting: retry in 2 min, then every 15 min
}
// waiting plug switches (see /api/things/at): on at 'at', off at 'offAt' if given
async function thingAct(id, prop, v) {
  if (id.startsWith('f:')) return DRV.fritz.thing(id.slice(2), prop, v);
  if (id.startsWith('m:')) return DRV.matter.thing(id.slice(2), prop, v);
  if (id[1] === ':' && EXT_P[id[0]]) { const d = DRV[EXT_P[id[0]]]; if (!d) throw new Error('thing'); return d.thing(id.slice(2), prop, v); }
  if (id.startsWith('z:')) return DRV.zigbee.thing(id.slice(2), prop, v);
  if (id.startsWith('h:')) return hkMock && hkMock.thing ? hkMock.thing(id.slice(2), prop, v) : DRV.homekit.thing(id.slice(2), prop, v);
  const mm = /^d:(\d+):([\w:.-]{1,80})$/.exec(id); const r = mm && db.prepare('SELECT * FROM things WHERE id=?').get(Number(mm[1])); const K = r && things.KINDS[r.kind];
  if (!K || !K.act) throw new Error('thing'); return K.act(JSON.parse(r.cfg || '{}'), mm[2], prop, v);
}
async function thingAtTick(now = Date.now()) {
  const list = getS('thingAt', []) || []; if (!list.length) return; let ch = false;
  for (const x of list) {
    if (!x.done && x.at <= now) { x.done = true; ch = true; try { await thingAct(x.id, 'on', true); } catch (e) { x.err = String(e.message || e).slice(0, 100); } }
    if (x.done && x.offAt && x.offAt <= now && !x.offDone) { x.offDone = true; ch = true; try { await thingAct(x.id, 'on', false); } catch (e) { x.err = String(e.message || e).slice(0, 100); } }
  }
  if (ch) setS('thingAt', list.filter(x => !(x.done && (!x.offAt || x.offDone)) || x.at > now - 3600000));
}
const tariffNow = () => prices.effective(getS('tariff', null), getS('priceFeed', null));
const meterCfg = () => ({ unit: 'm3', factor: 10.3, reads: [], reserve: 200, remind: true, ...(getS('meter', null) || {}) });
const isTank = () => (getS('tariff', null) || {}).fuel === 'oil';
function meterNow() {
  const mt = meterCfg(), tank = isTank(); mt.tank = tank; const f = tank ? prices.KWH_PER_L : mt.unit === 'm3' ? mt.factor : 1; if (mt.reads.length < 2) return { ...mt, use: null };
  const days = {}; for (const r of db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at >= ? AND temp IS NOT NULL").all(Date.parse(mt.reads[0].d) - 86400000)) { const k = new Date(r.at).toISOString().slice(0, 10); (days[k] = days[k] || []).push(r.temp); }
  const dayOut = { ...((getS('dayMeans', null) || {}).days || {}) }; for (const k in days) if (days[k].length >= 6) dayOut[k] = days[k].reduce((a, b) => a + b, 0) / days[k].length;
  return { ...mt, use: energy.meterYear(mt.reads, f, dayOut, tank) };
}
function meterView() { const v = meterNow(); return { ...v, forecast: v.tank ? tankForecast() : null };
}
// weather for the meter periods: daily means from Open-Meteo (only the place is sent), once a day and after a new reading
async function meterWx(force) {
  const mt = meterCfg(), loc = getS('location', null); if (mt.reads.length < 2 || !loc || hkMock) return;
  const c = getS('dayMeans', null) || { at: 0, days: {} }; if (!force && Date.now() - c.at < 20 * 3600000) return;
  try { const d = await weather.dailyMeans(loc.lat, loc.lon, mt.reads[0].d); const keep = Object.fromEntries(Object.entries({ ...c.days, ...d }).filter(([k]) => k >= mt.reads[0].d)); setS('dayMeans', { at: Date.now(), days: keep }); }
  catch (e) { setS('dayMeans', { ...c, at: Date.now() - 18 * 3600000 }); console.error('meter weather', e.message); }
}
// oil tank: litres left now and the day it reaches the reserve (the pump cannot take the last litres).
// Use per degree-day from the readings; the days since the last reading from the measured weather, the coming
// 16 days from the forecast, after that a normal year (last year's daily means). Needs 30 Kd of readings.
const kdOf = m => m < 15 ? 20 - m : 0;
function tankForecast(now = Date.now()) {
  const mt = meterNow(); if (!mt.tank || !mt.use || !(mt.use.kd >= 30) || !(mt.use.units > 0)) return null;
  const perKd = mt.use.units / mt.use.kd, last = mt.reads[mt.reads.length - 1]; const ol = getS('wxOutlook', null) || { fc: {}, norm: {} };
  const known = { ...((getS('dayMeans', null) || {}).days || {}) };
  for (const r of db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at >= ? AND temp IS NOT NULL").all(Date.parse(last.d))) { const k = new Date(r.at).toISOString().slice(0, 10); (known['_' + k] = known['_' + k] || []).push(r.temp); }
  const normVals = Object.values(ol.norm); const avg = normVals.length ? normVals.reduce((a, b) => a + b, 0) / normVals.length : 9;
  const meanOf = k => { const l = known['_' + k]; if (l && l.length >= 6) return l.reduce((a, b) => a + b, 0) / l.length; return known[k] ?? ol.fc[k] ?? ol.norm[k.slice(5)] ?? avg; };
  const today = new Date(now).toISOString().slice(0, 10); let litres = last.v;
  for (let t = Date.parse(last.d); new Date(t).toISOString().slice(0, 10) < today; t += 86400000) litres -= perKd * kdOf(meanOf(new Date(t).toISOString().slice(0, 10)));
  const nowL = Math.max(0, litres); let days = 0;
  for (let t = Date.parse(today); litres > mt.reserve && days < 730; t += 86400000, days++) litres -= perKd * kdOf(meanOf(new Date(t).toISOString().slice(0, 10)));
  if (days >= 730) return { now: Math.round(nowL), days: null, on: null, reserve: mt.reserve };
  return { now: Math.round(nowL), days, on: new Date(Date.parse(today) + days * 86400000).toISOString().slice(0, 10), reserve: mt.reserve, forecast: Object.keys(ol.fc).length > 0 };
}
async function tankTick() {
  const mt = meterCfg(), loc = getS('location', null); if (!mt.reads.length || (getS('tariff', null) || {}).fuel !== 'oil') return;
  const ol = getS('wxOutlook', null); if (loc && !hkMock && (!ol || Date.now() - ol.at > 12 * 3600000)) { try { setS('wxOutlook', { at: Date.now(), ...(await weather.outlook(loc.lat, loc.lon)) }); } catch (e) { setS('wxOutlook', { ...(ol || { fc: {}, norm: {} }), at: Date.now() - 10 * 3600000 }); console.error('outlook', e.message); } }
  const f = tankForecast(); const last = mt.reads[mt.reads.length - 1];
  if (f && f.days != null && f.days <= 28 && mt.remind && mt.warned !== last.d) {
    setS('meter', { ...(getS('meter', null) || {}), warned: last.d });
    note(null, TK('tankLow', { d: f.days, l: f.now })); await notify('report', TK('tankT'), TK('tankLow', { d: f.days, l: f.now }), 'tank');
  }
}
// money with the measured yearly use when there are readings and the bill figure was left empty
// flow temperature advice (owner 2026-12-11, advice only, Home never touches the boiler): on cold days (daily mean
// <= 5 deg, at least 3 days in 30) per room the warm-up speed at the coldest outside temperature and the share of time
// it has to heat to HOLD a comfort temperature (target >= 19, room within 0.3 of it). All rooms fast (>= 1.2 deg/h)
// and holding with little heating (< 40 %) -> the water is hotter than needed: lower; any room slow (< 0.6 deg/h) or
// heating most of the time (> 70 %) -> do not lower. Needs 2 rooms with enough data.
function flowAdvice() {
  const since = Date.now() - 30 * 86400000;
  const out = db.prepare("SELECT at, temp FROM samples WHERE aid='out' AND at > ? ORDER BY at").all(since - 86400000);
  const days = {}; for (const o of out) { const k = sched.ymd(new Date(o.at)); (days[k] = days[k] || []).push(o.temp); }
  const cold = new Set(Object.entries(days).filter(([, l]) => l.length >= 6 && l.reduce((a, b) => a + b, 0) / l.length <= 5).map(([k]) => k));
  if (cold.size < 3) return { state: 'wait', cold: cold.size };
  const minOut = Math.min(...out.filter(o => cold.has(sched.ymd(new Date(o.at)))).map(o => o.temp));
  const rooms = [];
  for (const z of live.zones) {
    const rows = db.prepare('SELECT at, temp, target, heating FROM samples WHERE aid=? AND at > ? AND temp IS NOT NULL AND target >= 19').all(z.aid, since);
    const hold = rows.filter(r => cold.has(sched.ymd(new Date(r.at))) && r.temp >= r.target - 0.3);
    const rc = warmRateCalc(z.aid); if (hold.length < 36 || !rc.fit && learnedRate(z.aid) == null) continue;
    const rate = warmRate(z.aid, minOut), duty = hold.filter(r => r.heating).length / hold.length;
    rooms.push({ name: members(z.aid).length > 1 ? roomName(z.aid) + ' · ' + z.name : roomName(z.aid), rate: Math.round(rate * 10) / 10, duty: Math.round(duty * 100) });
  }
  if (rooms.length < 2) return { state: 'wait', cold: cold.size };
  const tight = rooms.filter(r => r.rate < 0.6 || r.duty > 70);
  const slow = rooms.slice().sort((a, b) => a.rate - b.rate)[0];
  if (tight.length) return { state: 'keep', out: minOut, rooms, tight: tight.map(r => r.name) };
  if (rooms.every(r => r.rate >= 1.2 && r.duty < 40)) return { state: 'lower', out: minOut, rooms, slow };
  return { state: 'ok', out: minOut, rooms, slow };
}
function moneyNow(rooms) { const tf = tariffNow(); const mu = meterNow().use; return energy.money(tf && !(tf.kwhYear > 0) && mu && mu.year ? { ...tf, kwhYear: mu.year, fromMeter: true } : tf, rooms); }
let icsAt = 0;
async function icsTick(force) {
  const c = getS('icsCfg', null); if (!c || !c.url) return;
  if (!force && Date.now() - icsAt < 6 * 3600000) return; icsAt = Date.now();
  try { const ev = await ics.load(c.url, { vac: c.match || ics.KINDS.vac, away: c.away == null ? ics.KINDS.away : c.away, home: c.home == null ? ics.KINDS.home : c.home }); setS('icsCache', { at: Date.now(), events: ev.filter(e => e.to > Date.now() - 86400000).slice(0, 200) }); }
  catch (e) { setS('icsCache', { ...(getS('icsCache', {}) || {}), error: e.message, at: Date.now() }); }
}
// ── update helpers ──
const vnum = v => String(v || '0').split('.').reduce((a, x) => a * 1000 + (Number(x) || 0), 0);
const updaterOn = () => { try { return Date.now() / 1000 - Number(fs.readFileSync(path.join(DATA, '.updater'), 'utf8')) < 180; } catch { return false; } };
function askUpdate(who) { fs.writeFileSync(path.join(DATA, 'update-request'), JSON.stringify({ at: Date.now(), from: VERSION, who })); setS('updReq', { at: Date.now(), from: VERSION, who }); console.log('update requested by ' + who); }
// setting "install updates by itself" (default off): at night 3-5 h, once per new version
function autoUpdate(now = new Date()) {
  if (PUBLIC_DEMO || HOSTED || !getS('autoUpdate', false) || !updaterOn()) return;
  const l = getS('latest', null); if (!l || vnum(l.version) <= vnum(VERSION) || getS('updAutoFor', '') === l.version) return;
  const h = now.getHours(); if (h < 3 || h >= 5) return;
  setS('updAutoFor', l.version); askUpdate('auto');
}
// ── backup helpers ──
function backupBundle() {
  const tmp = path.join(DATA, '.backup-' + process.pid + '.db'); fs.rmSync(tmp, { force: true });
  db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
  try { const t = new DatabaseSync(tmp); t.exec('DELETE FROM sessions'); t.close(); } catch {}   // no login sessions in a file that may travel
  const b = { app: 'home', v: VERSION, at: Date.now(), db: fs.readFileSync(tmp).toString('base64'), files: {} };
  fs.rmSync(tmp, { force: true });
  if (HK_DATA && fs.existsSync(HK_DATA)) for (const f of fs.readdirSync(HK_DATA)) { const fp = path.join(HK_DATA, f); if (/\.json$/.test(f) && fs.statSync(fp).isFile() && fs.statSync(fp).size < 5e6) b.files['homekit/' + f] = fs.readFileSync(fp).toString('base64'); }
  return zlib.gzipSync(JSON.stringify(b));
}
function stageRestore(raw) {
  let b; try { b = JSON.parse(zlib.gunzipSync(raw).toString()); } catch { throw new Error('not a Home backup'); }
  if (!b || b.app !== 'home' || typeof b.db !== 'string') throw new Error('not a Home backup');
  const R = path.join(DATA, 'restore-pending'); fs.rmSync(R, { recursive: true, force: true }); fs.mkdirSync(path.join(R, 'homekit'), { recursive: true });
  const f = path.join(R, 'home.db'); fs.writeFileSync(f, Buffer.from(b.db, 'base64'));
  try { const t = new DatabaseSync(f, { readOnly: true }); const ok = t.prepare("SELECT count(*) n FROM sqlite_master WHERE type='table' AND name IN ('users','zones','settings')").get().n === 3 && t.prepare('PRAGMA quick_check').get().quick_check === 'ok'; t.close(); if (!ok) throw new Error('x'); }
  catch { fs.rmSync(R, { recursive: true, force: true }); throw new Error('damaged database'); }
  for (const [k, v] of Object.entries(b.files || {})) { const m = /^homekit\/([\w.-]+\.json)$/.exec(k); if (m) fs.writeFileSync(path.join(R, 'homekit', m[1]), Buffer.from(String(v), 'base64')); }
}
function readRaw(req, max) {
  return new Promise((ok, bad) => { let n = 0; const ch = []; req.on('data', c => { n += c.length; if (n > max) { bad(new Error('too big')); req.destroy(); } else ch.push(c); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', bad); });
}
function listBackups() { try { return fs.readdirSync(path.join(DATA, 'backups')).filter(f => /^home-backup-[\d-]+\.gz$/.test(f)).sort().reverse(); } catch { return []; } }
// automatic: once a week into data/backups, the newest 4 are kept (setting, default on); every day keeps 7 (setting, off by default)
function autoBackup() {
  const daily = !!getS('backupDaily', false);
  if (PUBLIC_DEMO || !getS('backupAuto', true) || Date.now() - (getS('backupLast', 0) || 0) < (daily ? 20 * 3600000 : 7 * 86400000)) return;
  try {
    const dir = path.join(DATA, 'backups'); fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    fs.writeFileSync(path.join(dir, 'home-backup-' + new Date().toISOString().slice(0, 10) + '.gz'), backupBundle(), { mode: 0o600 }); setS('backupLast', Date.now());
    for (const f of listBackups().slice(daily ? 7 : 4)) fs.rmSync(path.join(dir, f), { force: true });
  } catch (e) { console.error('auto backup', e.message); }
}
async function loop() { try { autoBackup(); autoUpdate(); } catch {} meterWx().catch(() => {}); tankTick().catch(e => console.error('tank', e.message)); thingAtTick().catch(e => console.error('thingAt', e.message)); erules.tick().catch(e => console.error('erules', e.message)); try { haTick(); } catch (e) { console.error('ha', e.message); } dynTick().catch(() => {}); calTick().catch(e => console.error('cal', e)); icsTick().catch(() => {}); priceTick().catch(() => {}); latestTick().catch(() => {}); await poll(); sample(); alertsTick().catch(e => console.error('alerts', e)); await wxTick(); await presTick().catch(e => console.error('presence', e)); await scheduleTick().catch(e => console.error('tick', e)); }
{ const fz = getS('fritz', null); if (fz && fz.url && HK_URL !== 'mock') DRV.fritz = fritzDrv.create(fz); }   // FRITZ!Box set up in the app
extStart();
require('./things/more2').setLoc(() => getS('location', null));
require('./things/more3').setStore({ get: k => getS(k, null), set: (k, v) => setS(k, v) });
require('./things/more6').setStore({ get: k => getS(k, null), set: (k, v) => setS(k, v) });   // Android TV pairing certificates   // Samsung TV tokens   // solar forecast at the house location
// self-check with repairs (app/doctor.js): stateless HTTP drivers are created again, the rest keeps its connection
// the database broke while running: stage the newest good backup and restart (pm2 / Docker start Home again)
function dbHeal(reason) { if (!healStage(reason)) return false; setTimeout(() => process.exit(1), 1500); return true; }
{ const hf = path.join(DATA, 'healed.json');   // said once after an automatic restore
  if (fs.existsSync(hf)) { try { const h = JSON.parse(fs.readFileSync(hf, 'utf8')); const m = TK('dbHealed', { f: h.from, k: h.kept }); note(null, m); notify('alarm', m, m, 'dbheal').catch(() => {}); } catch {} fs.rmSync(hf, { force: true }); } }
const doctor = doctorLib.create({ db, DRV, live, things, netlist, getS, setS, note, VERSION, dataDir: DATA, dbHeal,
  poll, thingsTick, reloadDrivers: () => {
    if (DRV.homekit && HK_URL !== 'mock' && HK_URL !== 'off') DRV.homekit = require('./drivers/homekit').create(HK_URL);
    const fz = getS('fritz', null); if (DRV.fritz && fz && fz.url) DRV.fritz = fritzDrv.create(fz);
    for (const n of Object.keys(EXT)) if (DRV[n]) extStart();
  },
  cloud: () => getS('cloud', null), cloudStatus: () => cloudAgent.status(), cloudRestart: () => cloudAgent.loop(cloudCfg, VERSION) });
if (require.main === module) {
  server.listen(PORT, HOST, () => console.log(`Home ${VERSION} on ${HOST}:${PORT}, drivers ${Object.keys(DRV).join(', ')}${READONLY ? ', READONLY' : ''}`));
  if (PUBLIC_DEMO) { seedDemo(); setInterval(seedDemo, 3600000); }
  if (!PUBLIC_DEMO && !HOSTED) hkb.start().catch(e => console.error('homekit bridge', e.message));
  if (!PUBLIC_DEMO && !HOSTED) { dnsf.start().catch(e => console.error('dns', e.message)); setInterval(() => dnsf.tick().catch(e => console.error('dns', e.message)), 3600000); }
  if (!PUBLIC_DEMO) { setTimeout(() => doctor.run().catch(e => console.error('doctor', e.message)), 90000); setInterval(() => doctor.run().catch(e => console.error('doctor', e.message)), 5 * 60000); }
  if (process.env.SETUP && !getS('setup', null)) {   // answers from the setup wizard on home.jurma.site (lang:devices:run:remote), applied once
    const [lg, dv, run, rm] = String(process.env.SETUP).split(':');
    const DEV = ['heat', 'light', 'plug', 'contact', 'smoke', 'vacuum', 'camera', 'apple', 'fritz', 'other'];
    setS('setup', { devices: String(dv || '').split(',').filter(d => DEV.includes(d)), run: ['server', 'pi', 'linux', 'nas'].includes(run) ? run : '', remote: rm !== 'l', done: false, at: Date.now() });
    if (['de', 'en', 'ro'].includes(lg)) setS('lang', lg);
  }
  if (HOSTED && process.env.CLOUD_SEED) { try { const c = JSON.parse(process.env.CLOUD_SEED); if (c && c.key) setS('cloud', { url: CLOUD_URL, house: c.house, name: c.name, key: c.key, at: Date.now() }); } catch {} }   // started by the portal, already linked
  if (!PUBLIC_DEMO) cloudAgent.startInner(server).then(() => { if ((getS('cloud', null) || {}).key) cloudAgent.loop(cloudCfg, VERSION); });
  if (LAN_LISTEN) {   // second address on the home network; retried while the network is not up yet
    const i = LAN_LISTEN.lastIndexOf(':'), lh = LAN_LISTEN.slice(0, i), lp = Number(LAN_LISTEN.slice(i + 1));
    const lan = () => { const ls = http.createServer((q, r) => server.emit('request', q, r)); ls.on('connection', so => { so.isLan = true; }); ls.on('error', e => { console.error('lan listen', e.code); setTimeout(lan, 60000); }); ls.listen(lp, lh, () => console.log(`home network: ${LAN_URL}`)); };
    lan();
  }
  loop(); setInterval(loop, 60000); houseTick(); setInterval(houseTick, 60000); setTimeout(() => thingsTick().catch(() => {}), 5000); setInterval(() => alarmTick().catch(e => console.error('alarm', e.message)), 60000); setInterval(() => autos.tick().catch(e => console.error('autos', e.message)), 30000); setInterval(() => awayDev.tick().catch(e => console.error('awaydev', e.message)), 60000); setTimeout(() => hist.tick().catch(() => {}), 60000); setInterval(() => hist.tick().catch(e => console.error('hist', e.message)), 5 * 60000); setInterval(() => thingsTick().catch(e => console.error('things', e.message)), 120000); setInterval(() => poll().then(windowTick).catch(e => console.error('window', e)), 20000);
}
module.exports = { battOf, battFromHouse, openOf, maybeTrack, members, guardCheck, warmRateWin, quietOf, nightLow, plus, erules, R, TK, keepNow, summerNow, shadeTick, shadeCfg, mouldRisk, arriveLog, usualArrival, comingSoon, dayType, calHome, awayLimit, manualLog, learnSuggest, learnRows, learnApply, health, healthSlow, healthCache: () => healthCache, review, smartCount, rateCache, flowAdvice, sunGainCalc, sunExtra, sunCache, tankForecast, tankTick, cheapest, thingAtTick, moneyNow, meterNow, lossKOf, kCache, fails, autoBackup, listBackups, autoUpdate, updaterOn, alarmTick, thingsTick, DRV, calTick, stuckCheck, failCheck, getS, setS, notify, weekly, alertsTick, db, wanted, warmRate, scheduleTick, presTick, windowTick, poll, live, st, server };
