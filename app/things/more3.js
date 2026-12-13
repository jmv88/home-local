'use strict';
// Third batch from the Home Assistant top 100 (owner 2026-12-13), all local:
//   kasa       TP-Link Kasa plugs, power strips and dimmers (local protocol on port 9999, no account)
//   tapo       TP-Link Tapo plugs P100/P110/P115 (local KLAP protocol; the TP-Link account e-mail and password are only
//              used to compute the local key, nothing goes to the cloud)
//   samsungtv  Samsung TVs since 2016 (Tizen): on/standby, switch off; switch on with Wake-on-LAN (MAC)
//   cast       Chromecast, Google TV, Nest speakers and TVs with Chromecast built in: what is playing, volume, stop
const net = require('node:net');
const tls = require('node:tls');
const dgram = require('node:dgram');
const crypto = require('node:crypto');
const { req } = require('./http');
const { assertPublic } = require('../netguard');
const wsc = require('./wsc');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const hostOf = h => { h = String(h || '').trim().replace(/^[a-z]+:\/\//i, '').replace(/[/].*$/, ''); if (!/^[\w.\-]{1,100}(:\d{2,5})?$/.test(h)) throw new Error('field:host'); const [a, p] = h.split(':'); return { h: a, port: p ? Number(p) : null }; };
const guard = async h => { await assertPublic('http://' + h); };
let store = { get: () => ({}), set: () => {} };   // small values kept by the server (Samsung TV tokens)

// ── Kasa: JSON, "autokey" XOR with 171, 4-byte length in front ──
const kEnc = s => { const b = Buffer.from(s); let k = 171; const o = Buffer.alloc(4 + b.length); o.writeUInt32BE(b.length, 0); for (let i = 0; i < b.length; i++) { k = k ^ b[i]; o[4 + i] = k; } return o; };
const kDec = b => { let k = 171; const o = Buffer.alloc(b.length); for (let i = 0; i < b.length; i++) { o[i] = k ^ b[i]; k = b[i]; } return o.toString(); };
function kasaCall(h, port, obj, timeout = 5000) {
  return new Promise((ok, no) => {
    const s = net.connect({ host: h, port: port || 9999, timeout }); let buf = Buffer.alloc(0);
    s.once('connect', () => s.write(kEnc(JSON.stringify(obj))));
    s.on('data', d => { buf = Buffer.concat([buf, d]); if (buf.length >= 4 && buf.length >= 4 + buf.readUInt32BE(0)) { s.destroy(); try { ok(JSON.parse(kDec(buf.subarray(4, 4 + buf.readUInt32BE(0))))); } catch { no(new Error('no answer')); } } });
    s.once('timeout', () => { s.destroy(); no(new Error('timeout')); }); s.once('error', () => no(new Error('no answer')));
  });
}
const kasa = {
  kind: 'kasa', label: { de: 'TP-Link Kasa (Steckdose, Steckdosenleiste, Dimmer)', en: 'TP-Link Kasa (plug, power strip, dimmer)', ro: 'TP-Link Kasa (priza, prelungitor, dimmer)' },
  fields: [{ k: 'host', type: 'text', req: true }],
  async items(c) {
    const { h, port } = hostOf(c.host); await guard(h);
    const j = await kasaCall(h, port, { system: { get_sysinfo: {} }, emeter: { get_realtime: {} } }); const si = j.system && j.system.get_sysinfo; if (!si) throw new Error('no answer');
    const em = j.emeter && j.emeter.get_realtime && j.emeter.get_realtime.err_code === 0 ? j.emeter.get_realtime : null;
    const pw = em ? (num(em.power_mw) != null ? em.power_mw / 1000 : num(em.power)) : null;
    if (Array.isArray(si.children) && si.children.length) return si.children.slice(0, 12).map((ch, i) => ({ key: 'c' + i, kind: 'outlet', name: ch.alias || `${si.alias} ${i + 1}`, values: { on: ch.state === 1 }, writable: ['on'], range: {}, _id: ch.id })).map(({ _id, ...x }) => x);
    if (num(si.brightness) != null) return [{ key: 'main', kind: 'light', name: si.alias || 'Kasa', values: { on: si.relay_state === 1, brightness: si.brightness }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } }];
    return [{ key: 'main', kind: 'outlet', name: si.alias || 'Kasa', values: { on: si.relay_state === 1, power: pw == null ? null : Math.round(pw * 10) / 10 }, writable: ['on'], range: {} }];
  },
  async act(c, key, prop, value) {
    const { h, port } = hostOf(c.host); await guard(h); let cmd;
    if (prop === 'on' && key === 'main') cmd = { system: { set_relay_state: { state: value ? 1 : 0 } } };
    else if (prop === 'on' && /^c\d{1,2}$/.test(key)) { const si = (await kasaCall(h, port, { system: { get_sysinfo: {} } })).system.get_sysinfo; const ch = (si.children || [])[Number(key.slice(1))]; if (!ch) throw new Error('not writable'); cmd = { context: { child_ids: [ch.id] }, system: { set_relay_state: { state: value ? 1 : 0 } } }; }
    else if (prop === 'brightness' && key === 'main') cmd = { 'smartlife.iot.dimmer': { set_brightness: { brightness: Math.max(1, Math.min(100, Math.round(Number(value)))) } } };
    else throw new Error('not writable');
    const r = await kasaCall(h, port, cmd); const e = JSON.stringify(r).match(/"err_code":(-?\d+)/); if (e && e[1] !== '0') throw new Error('kasa ' + e[1]);
  },
};

// ── Tapo KLAP: handshake with seeds and the hash of the account, then AES-128-CBC with a sequence number ──
const sha = (alg, ...b) => crypto.createHash(alg).update(Buffer.concat(b.map(x => Buffer.isBuffer(x) ? x : Buffer.from(x)))).digest();
const klapSessions = new Map();
async function klap(h, port, user, pass) {
  const id = `${h}:${port}:${user}`; const old = klapSessions.get(id); if (old && Date.now() - old.at < 20 * 60000) return old;
  const base = `http://${h}${port ? ':' + port : ''}/app`; const auth = sha('sha256', sha('sha1', String(user || '')), sha('sha1', String(pass || '')));
  const ls = crypto.randomBytes(16);
  const r1 = await req(base + '/handshake1', { method: 'POST', body: ls, timeout: 6000 }).catch(e => { throw new Error(e.message === 'timeout' ? 'timeout' : 'no answer'); });
  if (r1.status !== 200 || r1.buf.length < 48) throw new Error('no answer');
  const rs = r1.buf.subarray(0, 16), sh = r1.buf.subarray(16, 48); const cookie = String(r1.headers.get('set-cookie') || '').split(';')[0];
  if (!sha('sha256', ls, rs, auth).equals(sh)) throw new Error('login');
  const r2 = await req(base + '/handshake2', { method: 'POST', body: sha('sha256', rs, ls, auth), headers: { Cookie: cookie }, timeout: 6000 });
  if (r2.status !== 200) throw new Error('login');
  const ivf = sha('sha256', 'iv', ls, rs, auth);
  const s = { at: Date.now(), base, cookie, key: sha('sha256', 'lsk', ls, rs, auth).subarray(0, 16), iv: ivf.subarray(0, 12), seq: ivf.readInt32BE(28), sig: sha('sha256', 'ldk', ls, rs, auth).subarray(0, 28) };
  klapSessions.set(id, s); return s;
}
async function tapoCall(c, method, params) {
  const { h, port } = hostOf(c.host); await guard(h);
  for (let tries = 0; tries < 2; tries++) {
    const s = await klap(h, port, c.user, c.pass);
    s.seq = (s.seq + 1) | 0; const sq = Buffer.alloc(4); sq.writeInt32BE(s.seq); const iv = Buffer.concat([s.iv, sq]);
    const ci = crypto.createCipheriv('aes-128-cbc', s.key, iv); const ct = Buffer.concat([ci.update(JSON.stringify(params ? { method, params } : { method })), ci.final()]);
    const r = await req(`${s.base}/request?seq=${s.seq}`, { method: 'POST', body: Buffer.concat([sha('sha256', s.sig, sq, ct), ct]), headers: { Cookie: s.cookie }, timeout: 6000 });
    if (r.status === 403 || r.status === 401) { klapSessions.delete(`${h}:${port}:${c.user}`); continue; }
    if (r.status !== 200 || r.buf.length <= 32) throw new Error('no answer');
    const de = crypto.createDecipheriv('aes-128-cbc', s.key, iv); let j; try { j = JSON.parse(Buffer.concat([de.update(r.buf.subarray(32)), de.final()]).toString()); } catch { throw new Error('no answer'); }
    if (j.error_code !== 0) throw new Error('tapo ' + j.error_code); return j.result || {};
  }
  throw new Error('login');
}
const tapo = {
  kind: 'tapo', label: { de: 'TP-Link Tapo Steckdose (P100, P110, P115)', en: 'TP-Link Tapo plug (P100, P110, P115)', ro: 'Priza TP-Link Tapo (P100, P110, P115)' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'user', type: 'text', req: true }, { k: 'pass', type: 'password', secret: true, req: true }],
  async items(c) {
    const d = await tapoCall(c, 'get_device_info'); let pw = null;
    try { const e = await tapoCall(c, 'get_energy_usage'); if (num(e.current_power) != null) pw = Math.round(e.current_power / 100) / 10; } catch {}
    let name = 'Tapo'; try { name = Buffer.from(String(d.nickname || ''), 'base64').toString('utf8') || d.model || name; } catch {}
    return [{ key: 'main', kind: 'outlet', name: name.slice(0, 60), values: { on: !!d.device_on, power: pw }, writable: ['on'], range: {} }];
  },
  async act(c, key, prop, value) { if (key !== 'main' || prop !== 'on') throw new Error('not writable'); await tapoCall(c, 'set_device_info', { device_on: !!value }); },
};

// ── Samsung TV: state over http :8001, keys over the remote-control WebSocket :8002 (the TV asks once to allow) ──
function wake(mac, bcast) {
  const pkt = Buffer.concat([Buffer.alloc(6, 0xff), ...Array(16).fill(Buffer.from(mac, 'hex'))]);
  return new Promise((ok, no) => { const s = dgram.createSocket('udp4'); s.once('error', e => { s.close(); no(e); }); s.bind(() => { s.setBroadcast(true); s.send(pkt, 9, bcast, e => { s.close(); e ? no(e) : ok(); }); }); });
}
const macOf = m => { const hex = String(m || '').replace(/[^0-9a-f]/gi, ''); return hex.length === 12 ? hex.toLowerCase() : null; };
async function tvState(h, port) {
  try { const r = await req(`http://${h}:${port || 8001}/api/v2/`, { timeout: 3000 }); if (r.status !== 200) return { on: false }; const d = (JSON.parse(r.buf.toString()).device) || {}; return { on: (d.PowerState || 'on') === 'on', name: d.name || null, model: d.modelName || null }; }
  catch { return { on: false }; }
}
function tvKey(c, keyName) {
  const { h, port } = hostOf(c.host); const toks = store.get('tvTokens') || {}; const name = Buffer.from('Home').toString('base64');
  const url = `wss://${h}:${port ? port + 1 : 8002}/api/v2/channels/samsung.remote.control?name=${name}` + (toks[h] ? `&token=${encodeURIComponent(toks[h])}` : '');
  return wsc.session(url, (ws, done, fail) => ({ message: m => {
    let j = {}; try { j = JSON.parse(m); } catch {}
    if (j.event === 'ms.channel.connect') {
      if (j.data && j.data.token) { const t = store.get('tvTokens') || {}; t[h] = String(j.data.token).slice(0, 40); store.set('tvTokens', t); }
      ws.send(JSON.stringify({ method: 'ms.remote.control', params: { Cmd: 'Click', DataOfCmd: keyName, Option: 'false', TypeOfRemote: 'SendRemoteKey' } }));
      setTimeout(() => done(true), 400);
    } else if (j.event === 'ms.channel.unauthorized') fail(new Error('tv denied'));
  } }), { timeout: 30000 });
}
const samsungtv = {
  kind: 'samsungtv', label: { de: 'Samsung-Fernseher (ab 2016)', en: 'Samsung TV (2016 and later)', ro: 'Televizor Samsung (din 2016)' },
  fields: [{ k: 'host', type: 'text', req: true }, { k: 'mac', type: 'text' }, { k: 'bcast', type: 'text', def: '255.255.255.255' }],
  async items(c) {
    const { h, port } = hostOf(c.host); await guard(h); const st = await tvState(h, port);
    return [{ key: 'tv', kind: 'tv', name: st.name || 'Samsung TV', values: { on: st.on }, writable: macOf(c.mac) ? ['on'] : (st.on ? ['on'] : []), range: {} }];
  },
  async act(c, key, prop, value) {
    if (key !== 'tv' || prop !== 'on') throw new Error('not writable');
    const { h, port } = hostOf(c.host); await guard(h); const st = await tvState(h, port);
    if (value) { if (st.on) return; const mac = macOf(c.mac); if (!mac) throw new Error('tv on'); const b = String(c.bcast || '255.255.255.255').trim(); if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(b)) throw new Error('field:bcast'); return wake(mac, b); }
    if (!st.on) return;   // KEY_POWER would switch an off TV on
    await tvKey(c, 'KEY_POWER');
  },
};

// ── Chromecast: TLS on 8009, messages are protobuf CastMessage with a JSON payload ──
const pbStr = (f, s) => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([(f << 3) | 2]), varint(b.length), b]); };
function varint(n) { const o = []; do { let b = n & 127; n >>>= 7; if (n) b |= 128; o.push(b); } while (n); return Buffer.from(o); }
function castMsg(ns, dest, payload) { const body = Buffer.concat([Buffer.from([0x08, 0]), pbStr(2, 'sender-0'), pbStr(3, dest), pbStr(4, ns), Buffer.from([0x28, 0]), pbStr(6, JSON.stringify(payload))]); const l = Buffer.alloc(4); l.writeUInt32BE(body.length); return Buffer.concat([l, body]); }
function castParse(b) {
  const out = {}; let i = 0;
  const rv = () => { let r = 0, s = 0, x; do { x = b[i++]; r |= (x & 127) << s; s += 7; } while (x & 128 && i < b.length); return r >>> 0; };
  while (i < b.length) { const t = rv(), f = t >> 3, w = t & 7; if (w === 0) out[f] = rv(); else if (w === 2) { const n = rv(); out[f] = b.subarray(i, i + n).toString(); i += n; } else break; }
  return out;
}
const NS_CONN = 'urn:x-cast:com.google.cast.tp.connection', NS_RECV = 'urn:x-cast:com.google.cast.receiver';
function castTalk(h, port, msgs, want) {
  return new Promise((ok, no) => {
    const s = tls.connect({ host: h, port: port || 8009, rejectUnauthorized: false, timeout: 6000 }); let buf = Buffer.alloc(0); let fin = false;
    const end = (e, v) => { if (fin) return; fin = true; s.destroy(); e ? no(e) : ok(v); };
    s.once('secureConnect', () => { s.write(castMsg(NS_CONN, 'receiver-0', { type: 'CONNECT' })); for (const m of msgs) s.write(castMsg(NS_RECV, 'receiver-0', m)); });
    s.on('data', d => { buf = Buffer.concat([buf, d]); while (buf.length >= 4 && buf.length >= 4 + buf.readUInt32BE(0)) { const m = castParse(buf.subarray(4, 4 + buf.readUInt32BE(0))); buf = buf.subarray(4 + buf.readUInt32BE(0)); let j = null; try { j = JSON.parse(m[6] || 'null'); } catch {} if (j && m[4] === NS_RECV && want(j)) return end(null, j); } });
    s.once('timeout', () => end(new Error('timeout'))); s.once('error', () => end(new Error('no answer')));
    setTimeout(() => end(new Error('timeout')), 7000);
  });
}
async function castStatus(c) { const { h, port } = hostOf(c.host); await guard(h); return (await castTalk(h, port, [{ type: 'GET_STATUS', requestId: 1 }], j => j.type === 'RECEIVER_STATUS')).status || {}; }
const cast = {
  kind: 'cast', label: { de: 'Chromecast / Google TV / Nest-Lautsprecher', en: 'Chromecast / Google TV / Nest speaker', ro: 'Chromecast / Google TV / boxa Nest' },
  fields: [{ k: 'host', type: 'text', req: true }],
  async items(c) {
    const st = await castStatus(c); const app = (st.applications || []).find(a => !a.isIdleScreen);
    const vol = st.volume && num(st.volume.level) != null ? Math.round(st.volume.level * 100) : null;
    return [{ key: 'cast', kind: 'speaker', name: 'Chromecast', values: { on: !!app, volume: vol, title: app ? [app.displayName, app.statusText && app.statusText !== app.displayName ? app.statusText : null].filter(Boolean).join(' - ').slice(0, 120) : null }, writable: app ? ['volume', 'stop'] : ['volume'], range: { volume: [0, 100, 1] } }];
  },
  async act(c, key, prop, value) {
    if (key !== 'cast') throw new Error('not writable'); const { h, port } = hostOf(c.host); await guard(h);
    if (prop === 'volume') { await castTalk(h, port, [{ type: 'SET_VOLUME', volume: { level: Math.max(0, Math.min(100, Number(value) || 0)) / 100 }, requestId: 2 }], j => j.type === 'RECEIVER_STATUS'); return; }
    if (prop === 'stop' || (prop === 'on' && value === false)) { const st = await castStatus(c); const app = (st.applications || []).find(a => !a.isIdleScreen); if (!app) return; await castTalk(h, port, [{ type: 'STOP', sessionId: app.sessionId, requestId: 3 }], j => j.type === 'RECEIVER_STATUS'); return; }
    throw new Error('not writable');
  },
};

for (const K of [kasa, tapo, samsungtv, cast]) {
  K.multi = true; K.single = K === samsungtv || K === cast;
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { kasa, tapo, samsungtv, cast, setStore: s => { store = s; }, _kasa: { kEnc, kDec }, _cast: { castMsg, castParse }, _klap: klapSessions };
