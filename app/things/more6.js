'use strict';
// Last part of the Home Assistant top 100 list (owner 2026-12-13):
//   dlna       DLNA / UPnP media renderers (TVs, AV receivers, network speakers): what plays, play/pause, volume
//   androidtv  Android TV / Google TV (Sony, Philips, TCL, Hisense, Chromecast with Google TV, Nvidia Shield) through
//              the "Android TV Remote" protocol v2 the Google TV app uses: pairing with the code on the TV screen,
//              then on/off, volume and the app in front. Same protocol as Home Assistant's androidtv_remote.
const dgram = require('node:dgram');
const tls = require('node:tls');
const crypto = require('node:crypto');
const { req } = require('./http');
const { assertPublic } = require('../netguard');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const hostOf = h => { h = String(h || '').trim().replace(/^[a-z]+:\/\//i, '').replace(/[/].*$/, ''); if (!/^[\w.\-]{1,100}(:\d{2,5})?$/.test(h)) throw new Error('field:host'); const [a, p] = h.split(':'); return { h: a, port: p ? Number(p) : null }; };
let store = { get: () => null, set: () => {} };

// ── DLNA: find the renderer (SSDP), read its description, SOAP to AVTransport / RenderingControl ──
const xmlv = (x, n) => { const m = new RegExp(`<(?:\\w+:)?${n}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${n}>`).exec(x || ''); return m ? m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').trim() : null; };
const locCache = new Map();
function ssdp(host, timeout = 3000) {
  return new Promise(ok => {
    const s = dgram.createSocket('udp4'); let done = false; const fin = v => { if (done) return; done = true; clearTimeout(t); try { s.close(); } catch {} ok(v); };
    const t = setTimeout(() => fin(null), timeout);
    s.on('message', (m, r) => { if (r.address !== host) return; const l = /^location:\s*(\S+)/im.exec(m.toString()); if (l) fin(l[1]); });
    s.on('error', () => fin(null));
    s.bind(0, () => {
      const q = st => Buffer.from(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 1\r\nST: ${st}\r\n\r\n`);
      for (const st of ['urn:schemas-upnp-org:device:MediaRenderer:1', 'urn:schemas-upnp-org:service:AVTransport:1']) { s.send(q(st), 1900, host); if (!/^127\./.test(host)) try { s.send(q(st), 1900, '239.255.255.250'); } catch {} }
    });
  });
}
async function dlnaDev(c) {
  let loc = String(c.url || '').trim();
  if (!loc) {
    const { h } = hostOf(c.host); const k = locCache.get(h);
    if (k && Date.now() - k.at < 600000) loc = k.loc; else { await assertPublic('http://' + h); loc = await ssdp(h); if (!loc) throw new Error('no dlna'); locCache.set(h, { loc, at: Date.now() }); }
  }
  let u; try { u = new URL(loc); } catch { throw new Error('field:url'); }
  const r = await req(u.href, { timeout: 5000 }); if (r.status !== 200) { locCache.clear(); throw new Error('no dlna'); }
  const x = r.buf.toString(); const base = xmlv(x, 'URLBase') || u.href; const svc = {};
  for (const m of x.matchAll(/<service>([\s\S]*?)<\/service>/g)) { const ty = xmlv(m[1], 'serviceType') || ''; const cu = xmlv(m[1], 'controlURL'); const k = /AVTransport/.test(ty) ? 'avt' : /RenderingControl/.test(ty) ? 'rc' : null; if (k && cu && !svc[k]) svc[k] = { url: new URL(cu, base).href, type: ty }; }
  if (!svc.avt) throw new Error('no dlna');
  return { name: xmlv(x, 'friendlyName') || 'DLNA', model: [xmlv(x, 'manufacturer'), xmlv(x, 'modelName')].filter(Boolean).join(' '), svc };
}
async function soap(s, action, args = '') {
  const body = `<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${action} xmlns:u="${s.type}"><InstanceID>0</InstanceID>${args}</u:${action}></s:Body></s:Envelope>`;
  const r = await req(s.url, { method: 'POST', timeout: 5000, headers: { 'Content-Type': 'text/xml; charset="utf-8"', SOAPACTION: `"${s.type}#${action}"` }, body });
  if (r.status !== 200) throw new Error(r.status === 500 ? 'dlna ' + (xmlv(r.buf.toString(), 'errorCode') || 'error') : 'HTTP ' + r.status);
  return r.buf.toString();
}
const dlna = {
  kind: 'dlna', label: { de: 'DLNA-Gerät (Fernseher, Receiver, Lautsprecher)', en: 'DLNA device (TV, receiver, speaker)', ro: 'Aparat DLNA (televizor, receiver, boxa)' },
  fields: [{ k: 'host', type: 'text', req: true }],
  async items(c) {
    const d = await dlnaDev(c);
    const [ti, pi, vol] = await Promise.all([soap(d.svc.avt, 'GetTransportInfo'), soap(d.svc.avt, 'GetPositionInfo').catch(() => ''), d.svc.rc ? soap(d.svc.rc, 'GetVolume', '<Channel>Master</Channel>').catch(() => '') : '']);
    const state = xmlv(ti, 'CurrentTransportState') || ''; const meta = xmlv(pi, 'TrackMetaData') || '';
    const title = [xmlv(meta, 'creator'), xmlv(meta, 'title')].filter(Boolean).join(' - ').slice(0, 120) || null; const v = num(Number(xmlv(vol, 'CurrentVolume') ?? NaN));
    return [{ key: 'player', kind: 'speaker', name: d.name, values: { on: state === 'PLAYING', volume: v, title: state === 'PLAYING' ? title : null }, writable: ['on', 'stop', ...(v != null ? ['volume'] : [])], range: { volume: [0, 100, 1] } }];
  },
  async act(c, key, prop, value) {
    if (key !== 'player') throw new Error('not writable'); const d = await dlnaDev(c);
    if (prop === 'on') { if (value) return soap(d.svc.avt, 'Play', '<Speed>1</Speed>'); return soap(d.svc.avt, 'Pause').catch(() => soap(d.svc.avt, 'Stop')); }   // not every renderer can pause
    if (prop === 'stop') return soap(d.svc.avt, 'Stop');
    if (prop === 'volume' && d.svc.rc) return soap(d.svc.rc, 'SetVolume', `<Channel>Master</Channel><DesiredVolume>${Math.round(Math.max(0, Math.min(100, Number(value) || 0)))}</DesiredVolume>`);
    throw new Error('not writable');
  },
};

// ── tiny protobuf ──
function varint(n) { const o = []; n = Number(n); do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; o.push(b); } while (n); return Buffer.from(o); }
// pb([[field, value]]): number -> varint, boolean -> varint, string/Buffer -> bytes, array -> nested message
function pb(list) { return Buffer.concat(list.filter(([, v]) => v != null).map(([f, v]) => { if (typeof v === 'number' || typeof v === 'boolean') return Buffer.concat([varint(f << 3), varint(Number(v))]); const b = Array.isArray(v) ? pb(v) : Buffer.from(v); return Buffer.concat([varint((f << 3) | 2), varint(b.length), b]); })); }
function pbDec(b) {
  const o = {}; let i = 0; const rv = () => { let r = 0, m = 1, x; do { x = b[i++]; r += (x & 127) * m; m *= 128; } while (x & 128 && i < b.length); return r; };
  while (i < b.length) { const k = rv(), f = Math.floor(k / 8), w = k & 7; let v; if (w === 0) v = rv(); else if (w === 2) { const n = rv(); v = b.subarray(i, i + n); i += n; } else if (w === 5) { v = b.readUInt32LE(i); i += 4; } else if (w === 1) { i += 8; continue; } else break; (o[f] = o[f] || []).push(v); }
  return o;
}
const one = (o, f) => o && o[f] && o[f][0];
const frame = m => Buffer.concat([varint(m.length), m]);
// reads length-prefixed messages from a socket
function reader(sock, onMsg) { let b = Buffer.alloc(0); sock.on('data', d => { b = Buffer.concat([b, d]); for (;;) { let n = 0, m = 1, i = 0, x; do { if (i >= b.length) return; x = b[i++]; n += (x & 127) * m; m *= 128; } while (x & 128); if (b.length < i + n) return; const msg = b.subarray(i, i + n); b = b.subarray(i + n); onMsg(pbDec(msg)); } }); }

// ── Android TV Remote v2 ──
const KEY = { power: 26, volUp: 24, volDown: 25, playPause: 85 };
const atvCreds = h => (store.get('atvRemote') || {})[h] || null;
function atvSaveCreds(h, v) { const all = { ...(store.get('atvRemote') || {}) }; if (v) all[h] = v; else delete all[h]; store.set('atvRemote', all); }
const pending = new Map();   // host -> { sock, cert, at } waiting for the code on the TV
function connectTls(h, port, cred, timeout = 6000) {
  return new Promise((ok, no) => {
    const s = tls.connect({ host: h, port, cert: cred.cert, key: cred.key, rejectUnauthorized: false, timeout }, () => ok(s));
    s.once('error', e => no(new Error(e.code === 'ECONNREFUSED' || e.code === 'EHOSTUNREACH' ? 'no answer' : /alert|handshake|certificate/i.test(e.message) ? 'tv pair' : 'no answer')));
    s.once('timeout', () => { s.destroy(); no(new Error('timeout')); });
  });
}
// pairing step 1: the TV shows a 6-character code
async function atvPairStart(h, ports) {
  const old = pending.get(h); if (old) { try { old.sock.destroy(); } catch {} pending.delete(h); }
  const cred = require('../drivers/bosch').selfSigned('Home'); const sock = await connectTls(h, ports.pair, cred);
  const q = []; let wake = null; reader(sock, m => { q.push(m); if (wake) wake(); });
  const next = () => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), 10000); const go = () => { if (q.length) { clearTimeout(t); wake = null; const m = q.shift(); if (one(m, 2) !== 200) return no(new Error('tv denied')); ok(m); } else wake = go; }; go(); });
  const send = body => sock.write(frame(pb([[1, 2], [2, 200], ...body])));
  send([[10, [[1, 'atvremote'], [2, 'Home']]]]); await next();
  send([[20, [[1, [[1, 3], [2, 6]]], [3, 1]]]]); await next();
  send([[30, [[1, [[1, 3], [2, 6]]], [2, 1]]]]); await next();
  pending.set(h, { sock, cred, next, send, at: Date.now() }); setTimeout(() => { const p = pending.get(h); if (p && p.sock === sock) { sock.destroy(); pending.delete(h); } }, 180000);
}
// step 2: secret = SHA-256(client modulus, client exponent, server modulus, server exponent, code[2:]); its first byte must equal code[0:2]
function atvSecret(clientCertPem, serverCert, code) {
  const ck = crypto.createPublicKey(clientCertPem).export({ format: 'jwk' }); const hx = s => { s = s.replace(/^0x/i, '').replace(/^0+/, ''); return Buffer.from(s.length % 2 ? '0' + s : s, 'hex'); };
  const cn = Buffer.from(ck.n, 'base64url').toString('hex'), ce = Buffer.from(ck.e, 'base64url').toString('hex');
  const h = crypto.createHash('sha256').update(hx(cn)).update(hx('0' + ce.replace(/^0+/, ''))).update(hx(serverCert.modulus)).update(hx('0' + String(serverCert.exponent).replace(/^0x/i, ''))).update(Buffer.from(code.slice(2), 'hex')).digest();
  return h;
}
async function atvPairFinish(h, code) {
  const p = pending.get(h); if (!p) throw new Error('tv code');
  code = String(code).trim().toUpperCase(); if (!/^[0-9A-F]{6}$/.test(code)) throw new Error('field:code');
  const sc = p.sock.getPeerCertificate(); const secret = atvSecret(p.cred.cert, sc, code);
  if (secret[0] !== parseInt(code.slice(0, 2), 16)) throw new Error('tv wrong code');
  p.send([[40, [[1, secret]]]]); try { await p.next(); } catch (e) { throw new Error(e.message === 'tv denied' ? 'tv wrong code' : e.message); } finally { p.sock.destroy(); pending.delete(h); }
  atvSaveCreds(h, { cert: p.cred.cert, key: p.cred.key });
}
// one remote session: answer configure / set_active / ping, collect what the TV tells, optionally send keys
function atvSession(h, port, cred, keys = [], wait = 2500) {
  return connectTls(h, port, cred).then(sock => new Promise((ok, no) => {
    const st = { on: null, volume: null, max: null, muted: null, app: null }; let active = false, sent = false;
    const send = body => sock.write(frame(pb(body)));
    const fin = () => { clearTimeout(t); sock.destroy(); ok(st); };
    const t = setTimeout(fin, wait + 4000);
    sock.on('error', () => { clearTimeout(t); no(new Error('no answer')); });
    reader(sock, m => {
      if (m[1]) send([[1, [[1, 622], [2, [[1, 'Home'], [2, 'Home'], [3, 1], [4, '1'], [5, 'home.local'], [6, '1.0.0']]]]]]);
      if (m[2]) { send([[2, [[1, 622]]]]); active = true; }
      if (m[8]) send([[9, [[1, one(pbDec(m[8][0]), 1) || 0]]]]);
      if (m[40]) st.on = !!one(pbDec(m[40][0]), 1);
      if (m[50]) { const v = pbDec(m[50][0]); st.max = one(v, 6) ?? st.max; st.volume = one(v, 7) ?? 0; st.muted = !!one(v, 8); }
      if (m[20]) { const ai = pbDec(one(pbDec(m[20][0]), 1) || Buffer.alloc(0)); const pkg = one(ai, 12); if (pkg) st.app = pkg.toString().slice(0, 80); }
      if (active && !sent && st.on != null) { sent = true; for (const k of keys) send([[10, [[1, k], [2, 3]]]]); setTimeout(fin, keys.length ? 800 : wait); }
    });
  }));
}
const APPS = { 'com.netflix.ninja': 'Netflix', 'com.google.android.youtube.tv': 'YouTube', 'com.amazon.amazonvideo.livingroom': 'Prime Video', 'com.disney.disneyplus': 'Disney+', 'com.spotify.tv.android': 'Spotify', 'com.google.android.tvlauncher': null, 'com.google.android.apps.tv.launcherx': null };
const androidtv = {
  kind: 'androidtv', label: { de: 'Android TV / Google TV', en: 'Android TV / Google TV', ro: 'Android TV / Google TV' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'code', type: 'text' }],
  ports: { pair: 6467, remote: 6466 },
  async items(c) {
    const { h, port } = hostOf(c.host); await assertPublic('http://' + h); const ports = port ? { pair: port + 1, remote: port } : this.ports;
    let cred = atvCreds(h);
    if (!cred) {
      if (c.code && pending.has(h)) { await atvPairFinish(h, c.code); cred = atvCreds(h); }
      else { await atvPairStart(h, ports); throw new Error('tv code'); }   // the TV now shows a code: type it in and save again
    }
    let s; try { s = await atvSession(h, ports.remote, cred); } catch (e) { if (e.message === 'tv pair') atvSaveCreds(h, null); throw e; }
    const app = s.app && Object.prototype.hasOwnProperty.call(APPS, s.app) ? APPS[s.app] : s.app;
    return [{ key: 'tv', kind: 'tv', name: 'Android TV', values: { on: !!s.on, volume: s.volume != null && s.max ? Math.round(s.volume / s.max * 100) : null, muted: s.muted, title: s.on ? app : null }, writable: ['on', 'volume'], range: { volume: [0, 100, 1] } }];
  },
  async act(c, key, prop, value) {
    if (key !== 'tv') throw new Error('not writable');
    const { h, port } = hostOf(c.host); const ports = port ? { pair: port + 1, remote: port } : this.ports; const cred = atvCreds(h); if (!cred) throw new Error('tv code');
    const s = await atvSession(h, ports.remote, cred, [], 800);
    if (prop === 'on') { if (!!value === !!s.on) return; await atvSession(h, ports.remote, cred, [KEY.power]); return; }
    if (prop === 'volume') {
      if (s.volume == null || !s.max) throw new Error('not writable');
      const want = Math.round(Math.max(0, Math.min(100, Number(value) || 0)) / 100 * s.max); const d = want - s.volume; if (!d) return;
      await atvSession(h, ports.remote, cred, Array(Math.min(30, Math.abs(d))).fill(d > 0 ? KEY.volUp : KEY.volDown)); return;
    }
    throw new Error('not writable');
  },
};

// ── Apple TV: pyatv in the Python side of Home (hk/atv.py, Docker image); two pairing steps, each with a code on the TV ──
async function hkPost(path, body) {
  const base = String(process.env.HK_URL || ''); if (!/^https?:\/\//.test(base)) throw new Error('atv docker');
  let r; try { r = await fetch(base.replace(/\/+$/, '') + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(65000) }); } catch { throw new Error('atv docker'); }
  if (r.status === 404) throw new Error('atv docker'); const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error === 'atv missing' ? 'atv docker' : String(j.error || 'HTTP ' + r.status).slice(0, 60)); return j;
}
const appletv = {
  kind: 'appletv', label: { de: 'Apple TV', en: 'Apple TV', ro: 'Apple TV' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'code', type: 'text' }],
  async items(c) {
    const { h } = hostOf(c.host); await assertPublic('http://' + h);
    let s; try { s = await hkPost('/atv/state', { host: h }); }
    catch (e) {
      if (e.message !== 'tv code') throw e;
      const code = String(c.code || '').trim(); const last = atvCodeUsed.get(h);
      const r = await hkPost('/atv/pair', code && code !== last ? { host: h, pin: code } : { host: h }); if (code) atvCodeUsed.set(h, code);
      if (r.code) throw new Error(r.code === 'AirPlay' ? 'tv code2' : 'tv code');
      s = await hkPost('/atv/state', { host: h });
    }
    return [{ key: 'tv', kind: 'tv', name: s.name || 'Apple TV', values: { on: !!s.on, playing: s.playing, volume: num(s.volume), title: s.on ? (s.title || s.app || null) : null }, writable: ['on', 'volume'], range: { volume: [0, 100, 1] } }];
  },
  async act(c, key, prop, value) {
    if (key !== 'tv' || !['on', 'volume'].includes(prop)) throw new Error('not writable');
    const { h } = hostOf(c.host); await hkPost('/atv/cmd', { host: h, prop, value });
  },
};
const atvCodeUsed = new Map();   // a code is only good once: the next save starts the next step
for (const K of [dlna, androidtv, appletv]) {
  K.multi = true; K.single = true;
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { dlna, androidtv, appletv, setStore: s => { store = s; }, _pb: { pb, pbDec, frame }, _atvSecret: atvSecret, _pending: pending };
