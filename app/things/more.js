'use strict';
// More local integrations (owner 2026-12-13: "fa tot" after the Home Assistant comparison). Same item shape as local.js.
//   sunspec  solar inverters and meters over Modbus TCP with the SunSpec register map (SMA, Fronius, Kostal, SolarEdge,
//            Huawei SUN2000 with SunSpec, Sungrow, ABB/FIMER, Kaco ...). Read only.
//   esphome  ESPHome devices with the web_server component (REST + /events), sensors, switches, lights
//   sonos    Sonos speakers (UPnP on port 1400): play/pause, volume, what is playing
// Written from the official documents (SunSpec Information Model, ESPHome web_server REST API, Sonos UPnP services);
// tested against simulated devices in test/run.mjs that answer as those documents describe.
const net = require('node:net');
const { req } = require('./http');
const { assertPublic } = require('../netguard');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const base = u => String(u || '').replace(/\/+$/, '');
const auth = c => ({ user: c.user || undefined, pass: c.pass || undefined });

// ── Modbus TCP: function 3 (read holding registers), one request at a time on one connection ──
function modbus(host, port, unit, timeout = 5000) {
  let sock = null, tid = 0, buf = Buffer.alloc(0), wait = null;
  const open = () => new Promise((ok, no) => {
    sock = net.connect({ host, port, timeout }); sock.once('connect', ok); sock.once('error', e => { no(e); if (wait) wait.no(e); });
    sock.on('timeout', () => { sock.destroy(new Error('timeout')); });
    sock.on('data', d => { buf = Buffer.concat([buf, d]); if (buf.length >= 6 && wait) { const len = buf.readUInt16BE(4) + 6; if (buf.length >= len) { const f = buf.subarray(0, len); buf = buf.subarray(len); const w = wait; wait = null; w.ok(f); } } });
  });
  async function read(addr, n) {
    const id = ++tid & 0xffff; const q = Buffer.alloc(12); q.writeUInt16BE(id, 0); q.writeUInt16BE(0, 2); q.writeUInt16BE(6, 4); q.writeUInt8(unit, 6); q.writeUInt8(3, 7); q.writeUInt16BE(addr, 8); q.writeUInt16BE(n, 10);
    const f = await new Promise((ok, no) => { wait = { ok, no }; const tm = setTimeout(() => { if (wait) { wait = null; no(new Error('timeout')); } }, timeout); sock.write(q); wait.ok = x => { clearTimeout(tm); ok(x); }; });
    if (f.readUInt8(7) & 0x80) throw Object.assign(new Error('modbus ' + f.readUInt8(8)), { code: f.readUInt8(8) });
    return f.subarray(9, 9 + f.readUInt8(8));
  }
  return { open, read, close: () => sock && sock.destroy() };
}
const S16 = (b, i) => b.readInt16BE(i * 2), U16 = (b, i) => b.readUInt16BE(i * 2), U32 = (b, i) => b.readUInt32BE(i * 2), F32 = (b, i) => b.readFloatBE(i * 2);
const sf = (v, s) => (v === -32768 || v === 0xffff || s === -32768) ? null : v * Math.pow(10, s);   // "not implemented" values
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
const str = (b, i, n) => b.subarray(i * 2, (i + n) * 2).toString('latin1').replace(/\0.*$/s, '').trim();
const ST = { 1: 'off', 2: 'sleeping', 3: 'starting', 4: 'mppt', 5: 'throttled', 6: 'stopping', 7: 'fault', 8: 'standby' };
// one model's registers (the model id and length words are already read)
function inverter(id, b) {
  if (id >= 101 && id <= 103) {
    const W = sf(S16(b, 12), S16(b, 13)), WH = sf(U32(b, 22), S16(b, 24)), DCW = sf(S16(b, 29), S16(b, 30)), T = sf(S16(b, 32), S16(b, 35)) ?? sf(S16(b, 31), S16(b, 35));
    return { solar: W == null ? null : Math.max(0, Math.round(W)), energy: WH == null ? null : r1(WH / 1000), dc: DCW == null ? null : Math.round(DCW), temp: r1(T), status: ST[U16(b, 36)] || 'unknown' };
  }
  if (id >= 111 && id <= 113) {
    const f = i => { const v = F32(b, i); return Number.isFinite(v) ? v : null; };
    const W = f(20), WH = f(30), T = f(40) ?? f(38);
    return { solar: W == null ? null : Math.max(0, Math.round(W)), energy: WH == null ? null : r1(WH / 1000), dc: f(36) == null ? null : Math.round(f(36)), temp: r1(T), status: ST[U16(b, 46)] || 'unknown' };
  }
  return null;
}
function meter(id, b) {
  if (id >= 201 && id <= 204) { const W = sf(S16(b, 16), S16(b, 20)); const s = S16(b, 52); return { power: W == null ? null : Math.round(W), imp: r1(sf(U32(b, 44), s) / 1000), exp: r1(sf(U32(b, 36), s) / 1000) }; }
  if (id >= 211 && id <= 214) { const W = F32(b, 16); return { power: Number.isFinite(W) ? Math.round(W) : null, imp: r1(F32(b, 46) / 1000), exp: r1(F32(b, 38) / 1000) }; }
  return null;
}
const sunspec = {
  kind: 'sunspec', label: { de: 'Wechselrichter / Zähler über Modbus (SunSpec: SMA, Fronius, Kostal, SolarEdge ...)', en: 'Inverter / meter via Modbus (SunSpec: SMA, Fronius, Kostal, SolarEdge ...)', ro: 'Invertor / contor prin Modbus (SunSpec: SMA, Fronius, Kostal, SolarEdge ...)' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'port', type: 'text', def: '502' }, { k: 'unit', type: 'text', def: '1' }],
  async items(c) {
    const host = String(c.host || '').trim(); if (!/^[\w.\-:]{1,100}$/.test(host)) throw new Error('field:host');
    const port = Number(c.port) || 502, unit = Number(c.unit) >= 0 && Number(c.unit) <= 247 ? Number(c.unit) : 1;
    await assertPublic('http://' + (host.includes(':') ? `[${host}]` : host));
    const m = modbus(host, port, unit); await m.open().catch(e => { throw new Error(e.message === 'timeout' ? 'timeout' : 'no answer'); });
    try {
      let at = null;   // SunSpec map starts at 40000, 0 or 50000 with the marker "SunS"
      for (const a of [40000, 0, 50000]) { try { const b = await m.read(a, 2); if (b.toString('latin1') === 'SunS') { at = a + 2; break; } } catch {} }
      if (at == null) throw new Error('no sunspec');
      const out = []; let name = 'Wechselrichter', n = 0;
      for (let k = 0; k < 20; k++) {
        const h = await m.read(at, 2); const id = U16(h, 0), len = U16(h, 1); if (id === 0xffff || !len) break;
        if (id === 1 || (id >= 101 && id <= 113) || (id >= 201 && id <= 214)) {
          const b = await m.read(at + 2, Math.min(len, 120));
          if (id === 1) name = [str(b, 0, 16), str(b, 16, 16)].filter(Boolean).join(' ') || name;
          const iv = inverter(id, b); if (iv) out.push({ key: 'inv' + n++, kind: 'solar', name, values: iv, writable: [], range: {} });
          const mt = meter(id, b); if (mt) out.push({ key: 'meter' + n++, kind: 'meter', name: name + ' Zähler', values: mt, writable: [], range: {} });
        }
        at += 2 + len;
      }
      if (!out.length) throw new Error('no sunspec');
      return out;
    } finally { m.close(); }
  },
};

// ── ESPHome web_server: GET /events (server-sent events) sends the state of every entity once on connect ──
async function espEvents(c, ms = 2500) {
  const r = await req(base(c.url) + '/events', { ...auth(c), timeout: ms + 3000, stream: true, headers: { Accept: 'text/event-stream' } });
  if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  const st = {}; let text = ''; const dec = new TextDecoder(); const t0 = Date.now();
  try {
    const rd = r.res.body.getReader();
    while (Date.now() - t0 < ms) {
      const x = await Promise.race([rd.read(), new Promise(ok => setTimeout(() => ok({ wait: true }), ms - (Date.now() - t0)))]);
      if (x.wait || x.done) break; text += dec.decode(x.value, { stream: true });
    }
  } finally { try { r.abort(); } catch {} }
  for (const blk of text.split(/\n\n/)) {
    const ev = (/^event: ?(.*)$/m.exec(blk) || [])[1]; const data = (/^data: ?(.*)$/m.exec(blk) || [])[1];
    if (ev !== 'state' || !data) continue; try { const j = JSON.parse(data); if (j && typeof j.id === 'string') st[j.id] = j; } catch {}
  }
  return Object.values(st);
}
const esphome = {
  kind: 'esphome', label: { de: 'ESPHome (Sensoren, Schalter, Lampen)', en: 'ESPHome (sensors, switches, lamps)', ro: 'ESPHome (senzori, intrerupatoare, becuri)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text' }, { k: 'pass', type: 'password', secret: true }],
  async items(c) {
    const out = [];
    for (const e of await espEvents(c)) {
      const [dom] = e.id.split('-'); const name = e.name || e.id.slice(dom.length + 1).replace(/_/g, ' '); const key = e.id;
      if (dom === 'switch') out.push({ key, kind: 'outlet', name, values: { on: e.value === true || e.state === 'ON' }, writable: ['on'], range: {} });
      else if (dom === 'light') out.push({ key, kind: 'light', name, values: { on: e.state === 'ON', brightness: num(e.brightness) == null ? null : Math.round(e.brightness / 2.55) }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } });
      else if (dom === 'binary_sensor') out.push({ key, kind: /door|window|fenster|tür|contact/i.test(name) ? 'contact' : /motion|bewegung|pir|presence/i.test(name) ? 'motion' : 'contact', name, values: /motion|bewegung|pir|presence/i.test(name) ? { motion: e.value === true } : { contact: e.value === true ? 1 : 0 }, writable: [], range: {} });
      else if (dom === 'sensor' && num(e.value) != null) {
        const u = String(e.state || '').replace(/^[-\d.\s]+/, '').trim();
        if (/°C/.test(u)) out.push({ key, kind: 'temp', name, values: { temp: r1(e.value) }, writable: [], range: {} });
        else if (/^%$/.test(u) && /hum|feucht/i.test(name + e.id)) out.push({ key, kind: 'hum', name, values: { hum: Math.round(e.value) }, writable: [], range: {} });
        else if (/^k?W$/.test(u)) out.push({ key, kind: 'meter', name, values: { power: Math.round(u === 'kW' ? e.value * 1000 : e.value) }, writable: [], range: {} });
        else if (/^lx$/.test(u)) out.push({ key, kind: 'lux', name, values: { lux: Math.round(e.value) }, writable: [], range: {} });
        else if (/^ppm$/.test(u) && /co2/i.test(name + e.id)) out.push({ key, kind: 'air', name, values: { co2: Math.round(e.value) }, writable: [], range: {} });
        else if (/^%$/.test(u)) out.push({ key, kind: 'pct', name, values: { pct: Math.round(e.value) }, writable: [], range: {} });
      }
      if (out.length >= 60) break;
    }
    return out;
  },
  async act(c, key, prop, value) {
    const m = /^(switch|light)-([\w-]{1,80})$/.exec(key); if (!m || !['on', 'brightness'].includes(prop)) throw new Error('not writable');
    let path = `/${m[1]}/${m[2]}/` + (prop === 'on' ? (value ? 'turn_on' : 'turn_off') : 'turn_on');
    if (prop === 'brightness') { if (m[1] !== 'light') throw new Error('not writable'); path += '?brightness=' + Math.round(Math.max(0, Math.min(100, Number(value))) * 2.55); }
    const r = await req(base(c.url) + path, { ...auth(c), method: 'POST', timeout: 6000 });
    if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  },
};

// ── Sonos: UPnP SOAP on port 1400 ──
const xmlv = (x, n) => { const m = new RegExp(`<${n}>([\\s\\S]*?)</${n}>`).exec(x); return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&') : null; };
async function soap(c, path, svc, action, args = '') {
  const body = `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${action} xmlns:u="urn:schemas-upnp-org:service:${svc}:1"><InstanceID>0</InstanceID>${args}</u:${action}></s:Body></s:Envelope>`;
  const r = await req(sonosBase(c) + path, { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'text/xml; charset="utf-8"', SOAPACTION: `"urn:schemas-upnp-org:service:${svc}:1#${action}"` }, body });
  if (r.status !== 200) throw new Error(r.status === 500 ? 'sonos ' + (xmlv(r.buf.toString(), 'errorCode') || 'error') : 'HTTP ' + r.status);
  return r.buf.toString();
}
const sonosBase = c => { const h = String(c.host || '').trim().replace(/^https?:\/\//, '').replace(/[:/].*$/, ''); if (!/^[\w.\-]{1,100}$/.test(h)) throw new Error('field:host'); return `http://${h}:1400`; };
const AVT = '/MediaRenderer/AVTransport/Control', RC = '/MediaRenderer/RenderingControl/Control';
const sonos = {
  kind: 'sonos', label: { de: 'Sonos-Lautsprecher', en: 'Sonos speaker', ro: 'Boxa Sonos' },
  fields: [{ k: 'host', type: 'text', req: true }],
  async items(c) {
    const [desc, ti, vol, pi] = await Promise.all([req(sonosBase(c) + '/xml/device_description.xml', { timeout: 5000 }).then(r => r.buf.toString()),
      soap(c, AVT, 'AVTransport', 'GetTransportInfo'), soap(c, RC, 'RenderingControl', 'GetVolume', '<Channel>Master</Channel>'), soap(c, AVT, 'AVTransport', 'GetPositionInfo').catch(() => '')]);
    const name = xmlv(desc, 'roomName') || xmlv(desc, 'friendlyName') || 'Sonos';
    const state = xmlv(ti, 'CurrentTransportState') || ''; const meta = xmlv(pi, 'TrackMetaData') || '';
    const title = [xmlv(meta, 'dc:creator'), xmlv(meta, 'dc:title')].filter(Boolean).join(' - ').slice(0, 120) || null;
    return [{ key: 'player', kind: 'speaker', name, values: { on: state === 'PLAYING', volume: num(Number(xmlv(vol, 'CurrentVolume'))), title: state === 'PLAYING' ? title : null }, writable: ['on', 'volume'], range: { volume: [0, 100, 1] } }];
  },
  async act(c, key, prop, value) {
    if (key !== 'player') throw new Error('not writable');
    if (prop === 'on') return soap(c, AVT, 'AVTransport', value ? 'Play' : 'Pause', value ? '<Speed>1</Speed>' : '');
    if (prop === 'volume') return soap(c, RC, 'RenderingControl', 'SetVolume', `<Channel>Master</Channel><DesiredVolume>${Math.round(Math.max(0, Math.min(100, Number(value) || 0)))}</DesiredVolume>`);
    throw new Error('not writable');
  },
};

for (const K of [sunspec, esphome, sonos]) {
  K.multi = true;
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { sunspec, esphome, sonos, _modbus: modbus };
