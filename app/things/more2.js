'use strict';
// Second batch from the Home Assistant top 100 (owner 2026-12-13): what households use most and works locally / free.
//   printer   ink and toner levels, state and page counter of any network printer over IPP (HP, Brother, Canon, Epson ...)
//   netdev    a computer or other device in the home network: reachable or not, and waking it with Wake-on-LAN
//   pvfc      solar forecast for today and tomorrow from forecast.solar (free, no account) for the house location
//   http      a value from any address that answers with JSON (other systems, own scripts), path like "data.temp"
const net = require('node:net');
const dgram = require('node:dgram');
const { req } = require('./http');
const { assertPublic } = require('../netguard');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const hostOf = h => { h = String(h || '').trim().replace(/^[a-z]+:\/\//i, '').replace(/[/].*$/, ''); if (!/^[\w.\-]{1,100}$/.test(h)) throw new Error('field:host'); return h; };
let locFn = () => null;   // the house location (Options > General), set by the server

// ── IPP Get-Printer-Attributes ──
function ippBody(uri) {
  const parts = [Buffer.from([2, 0, 0, 0x0b, 0, 0, 0, 1, 0x01])];
  const attr = (tag, name, value) => { const n = Buffer.from(name), v = Buffer.from(value); const b = Buffer.alloc(5 + n.length + v.length); b[0] = tag; b.writeUInt16BE(n.length, 1); n.copy(b, 3); b.writeUInt16BE(v.length, 3 + n.length); v.copy(b, 5 + n.length); parts.push(b); };
  attr(0x47, 'attributes-charset', 'utf-8'); attr(0x48, 'attributes-natural-language', 'en'); attr(0x45, 'printer-uri', uri);
  ['printer-state', 'printer-state-reasons', 'marker-names', 'marker-levels', 'marker-colors', 'printer-make-and-model', 'printer-impressions-completed', 'printer-name'].forEach((n, i) => i ? attr(0x44, '', n) : attr(0x44, 'requested-attributes', n));
  parts.push(Buffer.from([0x03])); return Buffer.concat(parts);
}
function ippParse(b) {
  const out = {}; let i = 8, last = null;
  while (i < b.length) {
    const tag = b[i++]; if (tag === 0x03) break; if (tag < 0x10) continue;
    if (i + 2 > b.length) break; const nl = b.readUInt16BE(i); i += 2; const name = b.toString('utf8', i, i + nl); i += nl;
    if (i + 2 > b.length) break; const vl = b.readUInt16BE(i); i += 2; const raw = b.subarray(i, i + vl); i += vl;
    const val = (tag === 0x21 || tag === 0x23) && raw.length === 4 ? raw.readInt32BE(0) : raw.toString('utf8');
    if (name) { last = name; out[name] = [val]; } else if (last) out[last].push(val);
  }
  return out;
}
const PSTATE = { 3: 'idle', 4: 'printing', 5: 'stopped' };
const printer = {
  kind: 'printer', label: { de: 'Drucker (Tinte, Toner, Zustand)', en: 'Printer (ink, toner, state)', ro: 'Imprimanta (cerneala, toner, stare)' },
  fields: [{ k: 'host', type: 'text', req: true }],
  async items(c) {
    const m = /^([\w.\-]{1,100})(?::(\d{2,5}))?$/.exec(String(c.host || '').trim().replace(/^[a-z]+:\/\//i, '').replace(/\/.*$/, '')); if (!m) throw new Error('field:host');
    const h = m[1], pt = Number(m[2]) || 631; let a = null, last = null;
    for (const path of ['/ipp/print', '/ipp', '/']) {
      try {
        const r = await req(`http://${h}:${pt}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/ipp' }, body: ippBody(`ipp://${h}:${pt}${path}`), timeout: 6000 });
        if (r.status !== 200 || r.buf.length < 8 || r.buf.readUInt16BE(2) > 0xff) { last = 'no answer'; continue; }
        a = ippParse(r.buf); if (a['printer-state']) break;
      } catch (e) { last = e.message === 'timeout' ? 'timeout' : 'no answer'; }
    }
    if (!a || !a['printer-state']) throw new Error(last || 'no answer');
    const names = a['marker-names'] || [], levels = a['marker-levels'] || [], colors = a['marker-colors'] || [];
    const markers = names.map((n, i) => ({ name: String(n).slice(0, 40), level: num(levels[i]) != null && levels[i] >= 0 ? levels[i] : null, color: /^#[0-9a-f]{6}/i.test(colors[i] || '') ? String(colors[i]).slice(0, 7) : null })).slice(0, 8);
    const lv = markers.map(m => m.level).filter(x => x != null);
    const reasons = (a['printer-state-reasons'] || []).filter(r => r && r !== 'none').map(String).slice(0, 6);
    return [{ key: 'printer', kind: 'printer', name: String((a['printer-make-and-model'] || a['printer-name'] || ['Drucker'])[0]).slice(0, 60),
      values: { state: PSTATE[a['printer-state'][0]] || 'idle', ink: lv.length ? Math.min(...lv) : null, pages: num((a['printer-impressions-completed'] || [])[0]), low: reasons.some(r => /supply-low|supply-empty|toner-low|marker-supply-low/.test(r)), markers, reasons }, writable: [], range: {} }];
  },
};

// ── device in the network: reachable (TCP: an answer, even "refused", means the device is on) and Wake-on-LAN ──
function reach(h, ms = 1500) {
  const ports = [445, 22, 3389, 80, 443, 5357, 62078, 8009];
  return new Promise(ok => {
    let left = ports.length, done = false; const fin = v => { if (!done) { done = true; ok(v); } };
    for (const p of ports) {
      const s = net.connect({ host: h, port: p, timeout: ms });
      const end = up => { s.destroy(); if (up) fin(true); else if (--left === 0) fin(false); };
      s.once('connect', () => end(true)); s.once('timeout', () => end(false)); s.once('error', e => end(e.code === 'ECONNREFUSED'));
    }
  });
}
const macOf = m => { const hex = String(m || '').replace(/[^0-9a-f]/gi, ''); return hex.length === 12 ? hex.toLowerCase() : null; };
function wake(mac, bcast) {
  const pkt = Buffer.concat([Buffer.alloc(6, 0xff), ...Array(16).fill(Buffer.from(mac, 'hex'))]);
  return new Promise((ok, no) => {
    const s = dgram.createSocket('udp4');
    s.once('error', e => { s.close(); no(e); });
    s.bind(() => { s.setBroadcast(true); let n = 0; for (const port of [9, 7]) s.send(pkt, port, bcast, e => { if (e) { s.close(); return no(e); } if (++n === 2) { s.close(); ok(); } }); });
  });
}
const netdev = {
  kind: 'netdev', label: { de: 'Computer / Gerät im Netz (erreichbar, Wake-on-LAN)', en: 'Computer / network device (reachable, Wake-on-LAN)', ro: 'Calculator / aparat in retea (accesibil, Wake-on-LAN)' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'mac', type: 'text' }, { k: 'bcast', type: 'text', def: '255.255.255.255' }],
  async items(c) {
    const h = hostOf(c.host); await assertPublic('http://' + h);
    const up = await reach(h); const canWake = !!macOf(c.mac);
    return [{ key: 'dev', kind: 'pc', name: h, values: { on: up }, writable: canWake ? ['on'] : [], range: {} }];
  },
  async act(c, key, prop, value) {
    if (key !== 'dev' || prop !== 'on') throw new Error('not writable');
    if (!value) throw new Error('wol off');
    const mac = macOf(c.mac); if (!mac) throw new Error('not writable');
    const b = String(c.bcast || '255.255.255.255').trim(); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(b)) throw new Error('field:bcast');
    if (process.env.HOSTED === '1') throw new Error('hosted');
    await wake(mac, b);
  },
};

// ── forecast.solar: estimate for the roof (kWp, tilt, direction) at the house location; free API, 12 calls an hour ──
const fcCache = new Map();
const pvfc = {
  kind: 'pvfc', label: { de: 'Solarprognose (forecast.solar, ohne Konto)', en: 'Solar forecast (forecast.solar, no account)', ro: 'Prognoza solara (forecast.solar, fara cont)' },
  fields: [{ k: 'kwp', type: 'text', req: true }, { k: 'tilt', type: 'text', def: '30' }, { k: 'az', type: 'text', def: '0' }],
  async items(c) {
    const loc = locFn(); if (!loc || !Number.isFinite(Number(loc.lat))) throw new Error('no location');
    const kwp = Number(String(c.kwp).replace(',', '.')), tilt = Number(c.tilt), az = Number(c.az);
    if (!(kwp > 0 && kwp <= 1000) || !(tilt >= 0 && tilt <= 90) || !(az >= -180 && az <= 180)) throw new Error('field:kwp');
    const url = `${process.env.FORECAST_SOLAR_URL || 'https://api.forecast.solar'}/estimate/${Number(loc.lat).toFixed(4)}/${Number(loc.lon).toFixed(4)}/${tilt}/${az}/${kwp}`;
    const old = fcCache.get(url); let j = old && Date.now() - old.at < 60 * 60000 ? old.j : null;
    if (!j) {
      try { const r = await req(url, { timeout: 10000, headers: { Accept: 'application/json' } }); if (r.status === 429 && old) j = old.j; else if (r.status !== 200) throw new Error('HTTP ' + r.status); else { j = JSON.parse(r.buf.toString()); fcCache.set(url, { at: Date.now(), j }); } }
      catch (e) { if (old) j = old.j; else throw new Error(e.message === 'timeout' ? 'timeout' : String(e.message).startsWith('HTTP') ? e.message : 'no answer'); }
    }
    const R = j && j.result || {}; const days = R.watt_hours_day || {}; const watts = R.watts || {};
    const ds = Object.keys(days).sort(); const today = new Date(); const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const t0 = iso(today), t1 = iso(new Date(today.getTime() + 86400000));
    const now = Date.now(); let w = 0; const pts = Object.entries(watts).map(([k, v]) => [Date.parse(k.replace(' ', 'T')), v]).filter(x => Number.isFinite(x[0])).sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < pts.length - 1; i++) if (pts[i][0] <= now && now < pts[i + 1][0]) { const f = (now - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); w = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f; }
    const kwh = d => days[d] == null ? null : Math.round(days[d] / 100) / 10;
    return [{ key: 'fc', kind: 'pvfc', name: 'Solarprognose', values: { today: kwh(t0) ?? kwh(ds[0]), tomorrow: kwh(t1), now: Math.round(w) }, writable: [], range: {} }];
  },
};

// ── a number from any JSON address ──
const pick = (o, path) => String(path || '').split('.').filter(Boolean).reduce((x, k) => x == null ? x : Array.isArray(x) && /^\d+$/.test(k) ? x[Number(k)] : x[k], o);
const http = {
  kind: 'http', label: { de: 'Wert von einer Adresse (JSON)', en: 'Value from an address (JSON)', ro: 'Valoare de la o adresa (JSON)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'path', type: 'text' }, { k: 'suffix', type: 'text' }, { k: 'user', type: 'text' }, { k: 'pass', type: 'password', secret: true }],
  async items(c) {
    const r = await req(c.url, { user: c.user || undefined, pass: c.pass || undefined, timeout: 8000, headers: { Accept: 'application/json' } });
    if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
    let j; try { j = JSON.parse(r.buf.toString()); } catch { throw new Error('no json'); }
    let v = pick(j, c.path); if (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))) v = Number(v);
    if (typeof v === 'boolean') return [{ key: 'v', kind: 'flag', name: c.path || 'Wert', values: { on: v }, writable: [], range: {} }];
    if (!Number.isFinite(v)) throw new Error('no value');
    return [{ key: 'v', kind: 'value', name: c.path || 'Wert', values: { value: Math.round(v * 1000) / 1000, unit: String(c.suffix || '').slice(0, 12) }, writable: [], range: {} }];
  },
};

for (const K of [printer, netdev, pvfc, http]) {
  K.multi = true; K.single = K !== printer;   // one item: shown with the name the user gave
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { printer, netdev, pvfc, http, setLoc: f => { locFn = f; }, _ipp: { ippBody, ippParse }, _pick: pick };
