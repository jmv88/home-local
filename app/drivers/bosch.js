// Driver: Bosch Smart Home Controller (I and II), local API as documented by Bosch (github.com/BoschSmartHome/bosch-shc-api-docs).
// Pairing: Home makes its own key and self-signed certificate, the user presses the button on the controller and gives the
// system password once; the controller then trusts that certificate (port 8443 to register, 8444 for everything else).
// The controller's own certificate is remembered at pairing and checked on every connection (trust on first use).
// Rooms with radiator thermostats (virtual ROOM_CLIMATE_CONTROL device) become rooms in Home; plugs, light switches, blinds,
// window contacts, motion detectors and smoke detectors show up under Devices.
'use strict';
const crypto = require('node:crypto');
const https = require('node:https');
const { assertPublic } = require('../netguard');

// ── minimal X.509: a self-signed certificate for the client key (the controller only wants "a" certificate) ──
const der = (tag, body) => { const n = body.length; const len = n < 128 ? Buffer.from([n]) : n < 256 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 255]); return Buffer.concat([Buffer.from([tag]), len, body]); };
const seq = (...a) => der(0x30, Buffer.concat(a)), set = (...a) => der(0x31, Buffer.concat(a));
const oid = s => { const p = s.split('.').map(Number); const out = [40 * p[0] + p[1]]; for (const v of p.slice(2)) { const b = []; let x = v; do { b.unshift(x & 127); x >>= 7; } while (x); for (let i = 0; i < b.length - 1; i++) b[i] |= 128; out.push(...b); } return der(0x06, Buffer.from(out)); };
const int = b => der(0x02, b[0] & 128 ? Buffer.concat([Buffer.from([0]), b]) : b);
const utc = d => der(0x17, Buffer.from(d.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z'));
const gen = d => der(0x18, Buffer.from(d.toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z'));
const time = d => d.getUTCFullYear() < 2050 ? utc(d) : gen(d);
function selfSigned(cn, days = 3650) {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const alg = seq(oid('1.2.840.113549.1.1.11'), Buffer.from([5, 0]));
  const name = seq(set(seq(oid('2.5.4.3'), der(0x0c, Buffer.from(cn)))));
  const now = new Date(Date.now() - 86400000), end = new Date(Date.now() + days * 86400000);
  const tbs = seq(der(0xa0, int(Buffer.from([2]))), int(crypto.randomBytes(12)), alg, name, seq(time(now), time(end)), name, publicKey.export({ type: 'spki', format: 'der' }));
  const sig = crypto.sign('sha256', tbs, privateKey);
  const pem = (b, t) => `-----BEGIN ${t}-----\n${b.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END ${t}-----\n`;
  return { cert: pem(seq(tbs, alg, der(0x03, Buffer.concat([Buffer.from([0]), sig]))), 'CERTIFICATE'), key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}

function create(cfg) {
  const host = String(cfg.host || '').trim(); let cache = null, meta = null, seenFp = null;
  function call(port, method, path, body, headers = {}, opts = {}) {
    return new Promise((ok, no) => {
      const data = body == null ? null : Buffer.from(JSON.stringify(body));
      const q = https.request({ host, port, method, path, timeout: 10000, agent: false, rejectUnauthorized: false, cert: opts.noCert ? undefined : cfg.cert, key: opts.noCert ? undefined : cfg.key,
        headers: { 'Content-Type': 'application/json', 'api-version': '3.2', ...(data ? { 'Content-Length': data.length } : {}), ...headers } }, r => {
        const fp = r.socket.getPeerCertificate && r.socket.getPeerCertificate().fingerprint256;
        if (cfg.fp && fp !== cfg.fp) { r.destroy(); return no(new Error('certificate changed')); } if (fp) seenFp = fp;   // fresh connection each time (agent: false), so the certificate is always there
        const ch = []; r.on('data', c => ch.push(c)); r.on('end', () => { const t = Buffer.concat(ch).toString(); let j = null; try { j = t ? JSON.parse(t) : null; } catch {} ok({ status: r.statusCode, j, fp }); });
      });
      q.on('timeout', () => q.destroy(new Error('timeout'))); q.on('error', e => no(new Error( e.message === 'timeout' ? 'timeout' : 'no answer')));
      if (data) q.write(data); q.end();
    });
  }
  async function get(path) { const r = await call(8444, 'GET', path); if (r.status === 401 || r.status === 403) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status); return r.j; }
  async function put(path, body) { const r = await call(8444, 'PUT', path, body); if (r.status === 401 || r.status === 403) throw new Error('login'); if (r.status >= 300) throw new Error('HTTP ' + r.status); cache = null; }
  async function read() {
    if (cache && Date.now() - cache.at < 5000) return cache;
    if (!meta || Date.now() - meta.at > 10 * 60000) { const [devices, rooms] = await Promise.all([get('/smarthome/devices'), get('/smarthome/rooms')]); meta = { at: Date.now(), devices: devices || [], rooms: Object.fromEntries((rooms || []).map(r => [r.id, r.name])) }; }
    const sv = {}; for (const s of (await get('/smarthome/services')) || []) { if (!s || !s.deviceId) continue; (sv[s.deviceId] = sv[s.deviceId] || {})[s.id] = s.state || {}; }
    cache = { at: Date.now(), devices: meta.devices, rooms: meta.rooms, sv }; return cache;
  }
  const S = (c, id, svc) => (c.sv[id] || {})[svc] || null;
  return {
    name: 'bosch',
    fp: () => seenFp,
    async status() {
      const c = await read();
      const zones = c.devices.filter(d => d.deviceModel === 'ROOM_CLIMATE_CONTROL').map(d => {
        const rc = S(c, d.id, 'RoomClimateControl') || {}, tl = S(c, d.id, 'TemperatureLevel') || {}, hu = S(c, d.id, 'HumidityLevel') || {};
        const inRoom = c.devices.filter(x => x.roomId === d.roomId && x.id !== d.id);
        const valves = inRoom.map(x => S(c, x.id, 'ValveTappet')).filter(Boolean).map(v => Number(v.position)).filter(Number.isFinite);
        const win = inRoom.some(x => (S(c, x.id, 'ShutterContact') || {}).value === 'OPEN');
        const sp = Number(rc.setpointTemperature); const off = rc.roomControlMode === 'OFF' || (Number.isFinite(sp) && sp <= 5);
        const temp = Number.isFinite(Number(tl.temperature)) ? Number(tl.temperature) : null;
        return { aid: d.id, name: c.rooms[d.roomId] || d.name || 'Raum', temp, target: off || !Number.isFinite(sp) ? null : sp, mode: off ? 0 : rc.operationMode === 'AUTOMATIC' ? 3 : 1,
          heating: !off && (valves.length ? Math.max(...valves) > 5 : temp != null && temp < sp - 0.2) ? 1 : 0, valve: valves.length ? Math.max(...valves) : null,
          humidity: Number.isFinite(Number(hu.humidity)) ? Number(hu.humidity) : null, batteryLow: inRoom.some(x => /LOW|CRITICAL/.test(x.batteryLevel || '')) ? 1 : 0, window: win, offline: d.status && d.status !== 'AVAILABLE' };
      });
      return { paired: true, at: Date.now(), zones };
    },
    async set(id, target, mode) {
      const p = `/smarthome/devices/${encodeURIComponent(id)}/services/RoomClimateControl/state`;
      if (Number(mode) === 3 && target == null) return put(p, { '@type': 'climateControlState', operationMode: 'AUTOMATIC' }).then(() => ({ ok: true }));
      if (Number(mode) === 0) return put(p, { '@type': 'climateControlState', operationMode: 'MANUAL', setpointTemperature: 5 }).then(() => ({ ok: true }));
      await put(p, { '@type': 'climateControlState', operationMode: 'MANUAL', setpointTemperature: Math.max(5, Math.min(30, Math.round(Number(target) * 2) / 2)) }); return { ok: true };
    },
    async discover() { const c = await read(); return c.devices.filter(d => d.deviceModel === 'ROOM_CLIMATE_CONTROL').map(d => ({ id: d.id, name: c.rooms[d.roomId] || d.name, model: 'Bosch', paired: true, category: 9 })); },
    async pair() { return { ok: true }; },
    async unpair() { return { ok: true }; },
    async test() { meta = null; cache = null; const c = await read(); return { thermostats: c.devices.filter(d => d.deviceModel === 'ROOM_CLIMATE_CONTROL').length, plugs: c.devices.filter(d => S(c, d.id, 'PowerSwitch')).length, devices: c.devices.length }; },
    async things() {
      const c = await read(); const out = [];
      for (const d of c.devices) {
        if (d.deviceModel === 'ROOM_CLIMATE_CONTROL') continue;
        const name = d.name || d.id, key = d.id, bat = /LOW|CRITICAL/.test(d.batteryLevel || '') ? { battery: 10 } : {};
        const ps = S(c, d.id, 'PowerSwitch'), bs = S(c, d.id, 'BinarySwitch'), sh = S(c, d.id, 'ShutterControl'), sc = S(c, d.id, 'ShutterContact'), mo = S(c, d.id, 'LatestMotion'), sm = S(c, d.id, 'SmokeDetectorCheck') || S(c, d.id, 'Alarm');
        const pm = S(c, d.id, 'PowerMeter');
        if (ps) out.push({ key, kind: /LIGHT|BSM/.test(d.deviceModel || '') ? 'light' : 'outlet', name, values: { on: ps.switchState === 'ON', power: pm && Number.isFinite(Number(pm.powerConsumption)) ? Number(pm.powerConsumption) : null }, writable: ['on'], range: {} });
        else if (bs) out.push({ key, kind: 'light', name, values: { on: !!bs.on }, writable: ['on'], range: {} });
        else if (sh) out.push({ key, kind: 'cover', name, values: { position: Math.round((Number(sh.level) || 0) * 100) }, writable: ['targetPosition'], range: { targetPosition: [0, 100, 1] } });
        else if (sc) out.push({ key, kind: 'contact', name, values: { contact: sc.value === 'OPEN' ? 1 : 0, ...bat }, writable: [], range: {} });
        else if (mo) out.push({ key, kind: 'motion', name, values: { motion: !!mo.latestMotionDetected && Date.now() - Date.parse(mo.latestMotionDetected) < 120000, ...bat }, writable: [], range: {} });
        else if (sm && d.deviceModel && /SD|SMOKE/.test(d.deviceModel)) out.push({ key, kind: 'smoke', name, values: { smoke: /ALARM|PRIMARY|SECONDARY/.test(String(sm.value || sm.alarmState || '')) && !/IDLE_OFF|ALARM_OFF/.test(String(sm.value || sm.alarmState || '')), ...bat }, writable: [], range: {} });
        const tl = S(c, d.id, 'TemperatureLevel'), hu = S(c, d.id, 'HumidityLevel');
        if (d.deviceModel === 'THB' || d.deviceModel === 'TWINGUARD' || d.deviceModel === 'WRC2') { if (tl && Number.isFinite(Number(tl.temperature))) out.push({ key: key + '#t', kind: 'temp', name, values: { temp: Number(tl.temperature) }, writable: [], range: {} }); if (hu && Number.isFinite(Number(hu.humidity))) out.push({ key: key + '#h', kind: 'hum', name, values: { hum: Number(hu.humidity) }, writable: [], range: {} }); }
      }
      return out;
    },
    async thing(id, prop, value) {
      if (!/^[\w:.\-]{3,80}$/.test(id)) throw new Error('not writable');
      const c = await read(); const p = s => `/smarthome/devices/${encodeURIComponent(id)}/services/${s}/state`;
      if (prop === 'on' && S(c, id, 'PowerSwitch')) return put(p('PowerSwitch'), { '@type': 'powerSwitchState', switchState: value ? 'ON' : 'OFF' });
      if (prop === 'on' && S(c, id, 'BinarySwitch')) return put(p('BinarySwitch'), { '@type': 'binarySwitchState', on: !!value });
      if (prop === 'targetPosition' && S(c, id, 'ShutterControl')) return put(p('ShutterControl'), { '@type': 'shutterControlState', level: Math.max(0, Math.min(1, Number(value) / 100)) });
      throw new Error('not writable');
    },
  };
}
// pairing: key + certificate, then POST /smarthome/clients on 8443 with the system password while the button was pressed
async function pair(host, password, label = 'Home') {
  host = String(host || '').trim(); if (!/^[\w.\-]{1,100}$/.test(host)) throw new Error('url');
  await assertPublic('https://' + host);
  const { cert, key } = selfSigned('oss home ' + crypto.randomBytes(3).toString('hex'));
  const id = 'oss_home_' + crypto.randomBytes(4).toString('hex');
  const r = await new Promise((ok, no) => { const data = Buffer.from(JSON.stringify({ '@type': 'client', id, name: 'OSS ' + label, primaryRole: 'ROLE_RESTRICTED_CLIENT', certificate: cert }));
    const q = https.request({ host, port: 8443, method: 'POST', path: '/smarthome/clients', timeout: 10000, agent: false, rejectUnauthorized: false, headers: { 'Content-Type': 'application/json', 'Content-Length': data.length, Systempassword: Buffer.from(String(password || '')).toString('base64') } }, rs => {
      const fp = rs.socket.getPeerCertificate && rs.socket.getPeerCertificate().fingerprint256; rs.resume(); rs.on('end', () => ok({ status: rs.statusCode, fp })); });
    q.on('timeout', () => q.destroy(new Error('timeout'))); q.on('error', e => no(new Error( e.message === 'timeout' ? 'timeout' : 'no answer'))); q.write(data); q.end(); });
  if (r.status === 401 || r.status === 403) throw new Error('bosch password');
  if (r.status === 400 || r.status === 404 || r.status === 503) throw new Error('bosch button');
  if (r.status >= 300) throw new Error('HTTP ' + r.status);
  return { host, id, cert, key };
}
module.exports = { create, pair, selfSigned };
