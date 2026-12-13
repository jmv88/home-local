'use strict';
// Fifth batch from the Home Assistant top 100 (owner 2026-12-13):
//   zwave  Z-Wave devices through Z-Wave JS UI / zwave-js-server (WebSocket, port 3000): switches, dimmers, sensors,
//          meters, door contacts. Same server Home Assistant uses, so one Z-Wave stick serves both.
//   unifi  UniFi Network (UniFi OS console or Cloud Key): which phones are connected right now -> presence per person
const https = require('node:https');
const wsc = require('./wsc');
const { assertPublic } = require('../netguard');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;

// ── Z-Wave JS server: start_listening returns the whole network with every value ──
const CC = { BIN_SW: 37, ML_SW: 38, BIN_SENS: 48, ML_SENS: 49, METER: 50, NOTIF: 113, BATT: 128 };
async function zwState(c) {
  const u = String(c.url || '').trim(); let url; try { url = new URL(u); } catch { throw new Error('field:url'); } if (!/^wss?:$/.test(url.protocol)) throw new Error('field:url');
  await assertPublic('http://' + url.host);
  return wsc.session(url.href, (ws, done, fail) => {
    let step = 0;
    return { message: m => {
      let j = {}; try { j = JSON.parse(m); } catch { return; }
      if (j.type === 'version' && step === 0) { step = 1; ws.send(JSON.stringify({ messageId: 'schema', command: 'set_api_schema', schemaVersion: Math.min(Number(j.maxSchemaVersion) || 0, 35) })); }
      else if (j.type === 'result' && j.messageId === 'schema') { step = 2; ws.send(JSON.stringify({ messageId: 'listen', command: 'start_listening' })); }
      else if (j.type === 'result' && j.messageId === 'listen') { if (!j.success) return fail(new Error('no answer')); done(j.result && j.result.state || {}); }
    } };
  }, { timeout: 10000 });
}
function zwItems(state) {
  const out = [];
  for (const n of (state.nodes || []).slice(0, 120)) {
    if (!n || n.isControllerNode || n.nodeId === 1) continue;
    const vals = n.values || []; const nm = n.name || (n.deviceConfig && [n.deviceConfig.manufacturer, n.deviceConfig.label].filter(Boolean).join(' ')) || 'Z-Wave ' + n.nodeId;
    const v = (cc, prop, ep) => vals.find(x => x.commandClass === cc && x.property === prop && (ep == null || (x.endpoint || 0) === ep));
    const batt = v(CC.BATT, 'level'); const b = batt && num(batt.value) != null ? { battery: batt.value } : {};
    const eps = [...new Set(vals.filter(x => x.commandClass === CC.BIN_SW || x.commandClass === CC.ML_SW).map(x => x.endpoint || 0))];
    for (const ep of eps) {
      const k = `${n.nodeId}.${ep}`; const name = eps.length > 1 && ep ? `${nm} ${ep}` : nm;
      const ml = v(CC.ML_SW, 'currentValue', ep), bs = v(CC.BIN_SW, 'currentValue', ep); const pw = vals.find(x => x.commandClass === CC.METER && (x.endpoint || 0) === ep && x.metadata && /^W$/.test(x.metadata.unit || ''));
      if (ml) out.push({ key: k, kind: 'light', name, values: { on: (num(ml.value) || 0) > 0, brightness: Math.round(Math.min(99, num(ml.value) || 0) / 99 * 100) }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } });
      else if (bs) out.push({ key: k, kind: 'outlet', name, values: { on: bs.value === true, power: pw ? num(pw.value) : null }, writable: ['on'], range: {} });
    }
    for (const s of vals.filter(x => x.commandClass === CC.ML_SENS && num(x.value) != null)) {
      const lab = String(s.property || (s.metadata && s.metadata.label) || ''); const unit = s.metadata && s.metadata.unit || '';
      if (/temperature/i.test(lab) && /C/.test(unit)) out.push({ key: `${n.nodeId}.t${s.endpoint || 0}`, kind: 'temp', name: nm, values: { temp: Math.round(s.value * 10) / 10, ...b }, writable: [], range: {} });
      else if (/humidity/i.test(lab)) out.push({ key: `${n.nodeId}.h${s.endpoint || 0}`, kind: 'hum', name: nm, values: { hum: Math.round(s.value) }, writable: [], range: {} });
      else if (/illuminance/i.test(lab)) out.push({ key: `${n.nodeId}.l${s.endpoint || 0}`, kind: 'lux', name: nm, values: { lux: Math.round(s.value) }, writable: [], range: {} });
    }
    const door = vals.find(x => x.commandClass === CC.NOTIF && /door state/i.test(String(x.propertyKey || '') + ' ' + String(x.metadata && x.metadata.label || '')));
    if (door) out.push({ key: `${n.nodeId}.door`, kind: 'contact', name: nm, values: { contact: num(door.value) === 22 ? 1 : 0, ...b }, writable: [], range: {} });   // 22 open, 23 closed
    const motion = vals.find(x => x.commandClass === CC.NOTIF && /motion sensor status|home security/i.test(String(x.propertyKey || '') + ' ' + String(x.property || '')) && /motion/i.test(JSON.stringify(x.metadata && x.metadata.states || {})));
    if (motion) out.push({ key: `${n.nodeId}.motion`, kind: 'motion', name: nm, values: { motion: num(motion.value) === 8, ...b }, writable: [], range: {} });
    const water = vals.find(x => x.commandClass === CC.NOTIF && /water alarm/i.test(String(x.property || '')));
    if (water) out.push({ key: `${n.nodeId}.leak`, kind: 'leak', name: nm, values: { leak: (num(water.value) || 0) > 0, ...b }, writable: [], range: {} });
    const smoke = vals.find(x => x.commandClass === CC.NOTIF && /smoke alarm/i.test(String(x.property || '')));
    if (smoke) out.push({ key: `${n.nodeId}.smoke`, kind: 'smoke', name: nm, values: { smoke: (num(smoke.value) || 0) > 0, ...b }, writable: [], range: {} });
    if (out.length >= 120) break;
  }
  return out;
}
const zwave = {
  kind: 'zwave', label: { de: 'Z-Wave (über Z-Wave JS UI)', en: 'Z-Wave (via Z-Wave JS UI)', ro: 'Z-Wave (prin Z-Wave JS UI)' },
  fields: [{ k: 'url', type: 'text', req: true, def: 'ws://127.0.0.1:3000' }],
  async items(c) { return zwItems(await zwState(c)); },
  async act(c, key, prop, value) {
    const m = /^(\d{1,3})\.(\d{1,2})$/.exec(key); if (!m || !['on', 'brightness'].includes(prop)) throw new Error('not writable');
    const nodeId = Number(m[1]), endpoint = Number(m[2]); const st = await zwState(c); const node = (st.nodes || []).find(n => n.nodeId === nodeId); if (!node) throw new Error('not writable');
    const ml = (node.values || []).some(x => x.commandClass === CC.ML_SW && (x.endpoint || 0) === endpoint);
    const valueId = { commandClass: ml ? CC.ML_SW : CC.BIN_SW, endpoint, property: 'targetValue' };
    const value2 = ml ? (prop === 'on' ? (value ? 255 : 0) : Math.round(Math.max(0, Math.min(100, Number(value))) / 100 * 99)) : !!value;   // 255 = last level
    if (!ml && prop !== 'on') throw new Error('not writable');
    await wsc.session(new URL(c.url).href, (ws, done, fail) => ({ message: x => {
      let j = {}; try { j = JSON.parse(x); } catch { return; }
      if (j.type === 'version') ws.send(JSON.stringify({ messageId: 'set', command: 'node.set_value', nodeId, valueId, value: value2 }));
      else if (j.type === 'result' && j.messageId === 'set') j.success ? done(true) : fail(new Error('zwave ' + (j.errorCode || 'error')));
    } }), { timeout: 10000 });
  },
};

// ── UniFi Network: login on the console, list of connected clients ──
function uniReq(u, { method = 'GET', body, cookie, csrf } = {}) {
  return new Promise((ok, no) => {
    const data = body ? Buffer.from(JSON.stringify(body)) : null;
    const q = https.request({ host: u.hostname, port: u.port || 443, method, path: u.pathname + u.search, rejectUnauthorized: false, agent: false, timeout: 8000,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(data ? { 'Content-Length': data.length } : {}), ...(cookie ? { Cookie: cookie } : {}), ...(csrf ? { 'X-CSRF-Token': csrf } : {}) } }, r => {
      const ch = []; r.on('data', x => ch.push(x)); r.on('end', () => { let j = null; try { j = JSON.parse(Buffer.concat(ch).toString()); } catch {} ok({ status: r.statusCode, headers: r.headers, j }); });
    });
    q.on('timeout', () => q.destroy(new Error('timeout'))); q.on('error', e => no(new Error(e.message === 'timeout' ? 'timeout' : 'no answer'))); if (data) q.write(data); q.end();
  });
}
// "Anna=aa:bb:cc:dd:ee:ff, Ben=11-22-33-44-55-66" or only MAC addresses
const macs = s => { const seen = new Set(); return String(s || '').split(/[,;\n]+/).map(e => { const m = /^\s*(?:([^=]{1,40})=)?\s*([0-9a-f:\-. ]{12,17})\s*$/i.exec(e); if (!m) return null; const hex = m[2].replace(/[^0-9a-f]/gi, '').toLowerCase(); if (hex.length !== 12 || seen.has(hex)) return null; seen.add(hex); return { mac: hex.match(/../g).join(':'), name: (m[1] || '').trim() }; }).filter(Boolean).slice(0, 20); };
const unifi = {
  kind: 'unifi', label: { de: 'UniFi Netzwerk (wer ist zu Hause, nach Handy)', en: 'UniFi Network (who is home, by phone)', ro: 'Retea UniFi (cine e acasa, dupa telefon)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text', req: true }, { k: 'pass', type: 'password', secret: true, req: true }, { k: 'macs', type: 'text', req: true }, { k: 'site', type: 'text', def: 'default' }],
  async items(c) {
    const u = new URL(String(c.url).replace(/\/+$/, '')); await assertPublic(u.href); const site = /^[\w-]{1,40}$/.test(c.site || '') ? c.site : 'default'; const want = macs(c.macs); if (!want.length) throw new Error('field:macs');
    // UniFi OS (Dream Machine, Cloud Key Gen2+): /api/auth/login + /proxy/network/...; older controllers: /api/login + /api/...
    let os = true; let r = await uniReq(new URL('/api/auth/login', u), { method: 'POST', body: { username: c.user, password: c.pass, rememberMe: false } });
    if (r.status === 404) { os = false; r = await uniReq(new URL('/api/login', u), { method: 'POST', body: { username: c.user, password: c.pass } }); }
    if (r.status === 401 || r.status === 400 || r.status === 403) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
    const cookie = (r.headers['set-cookie'] || []).map(x => x.split(';')[0]).join('; '); const csrf = r.headers['x-csrf-token'];
    const s = await uniReq(new URL(`${os ? '/proxy/network' : ''}/api/s/${site}/stat/sta`, u), { cookie, csrf });
    if (s.status !== 200 || !s.j || !Array.isArray(s.j.data)) throw new Error('no answer');
    const on = new Map(s.j.data.map(x => [String(x.mac || '').toLowerCase(), x]));
    return want.map(w => { const x = on.get(w.mac); return { key: w.mac.replace(/:/g, ''), kind: 'occupancy', name: w.name || w.mac, values: { occupancy: !!x }, writable: [], range: {} }; });
  },
};

for (const K of [zwave, unifi]) {
  K.multi = true;
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { zwave, unifi, _zwItems: zwItems, _macs: macs };
