'use strict';
// HomeKit bridge (owner 2026-12-13, from the Home Assistant top 100: "homekit"): Home shows chosen devices and rooms in
// Apple Home, so Siri, the Home app, widgets and Apple Watch can switch them. HomeKit Accessory Protocol over IP,
// written from the public HAP specification (non-commercial version) and checked against aiohomekit, the controller
// library Home Assistant uses: SRP-6a pair-setup (3072-bit group, SHA-512), Ed25519 long-term keys, X25519 pair-verify,
// HKDF-SHA512 and ChaCha20-Poly1305 session frames, the HAP JSON over HTTP/1.1, events, and its own mDNS (Bonjour)
// announcement. No npm packages: Node's crypto has every primitive.
const net = require('node:net');
const dgram = require('node:dgram');
const os = require('node:os');
const crypto = require('node:crypto');

// ── TLV8 ──
const T = { method: 0, id: 1, salt: 2, pk: 3, proof: 4, enc: 5, state: 6, err: 7, retry: 8, cert: 9, sig: 0x0a, perms: 0x0b, frag: 0x0c, flags: 0x13, sep: 0xff };
function tlvEnc(list) {
  const out = [];
  for (const [t, v0] of list) {
    const v = Buffer.isBuffer(v0) ? v0 : typeof v0 === 'number' ? Buffer.from([v0]) : Buffer.from(String(v0));
    if (!v.length) { out.push(Buffer.from([t, 0])); continue; }
    for (let i = 0; i < v.length; i += 255) { const c = v.subarray(i, i + 255); out.push(Buffer.from([t, c.length]), c); }
  }
  return Buffer.concat(out);
}
function tlvDec(b) {
  const o = {}; let i = 0, last = -1;
  while (i + 2 <= b.length) { const t = b[i], n = b[i + 1]; const v = b.subarray(i + 2, i + 2 + n); i += 2 + n; o[t] = t === last && o[t] ? Buffer.concat([o[t], v]) : Buffer.from(v); last = t; }
  return o;
}

// ── SRP-6a as HomeKit uses it (see aiohomekit/crypto/srp.py) ──
const N = BigInt('0x' + crypto.getDiffieHellman('modp15').getPrime('hex'));   // RFC 5054 3072-bit group = RFC 3526 group 15
const g = 5n; const NLEN = 384;
const H = (...b) => crypto.createHash('sha512').update(Buffer.concat(b)).digest();
const big = b => BigInt('0x' + (Buffer.from(b).toString('hex') || '0'));
const buf = (n, len) => { let h = n.toString(16); if (h.length % 2) h = '0' + h; const b = Buffer.from(h, 'hex'); return len && b.length < len ? Buffer.concat([Buffer.alloc(len - b.length), b]) : b; };
const modpow = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; e >>= 1n; b = b * b % m; } return r; };
const K_SRP = big(H(buf(N), buf(g, NLEN)));
const H_GROUP = (() => { const a = H(buf(N)), b = H(buf(g)); return Buffer.from(a.map((x, i) => x ^ b[i])); })();
function srpStart(pin) {
  const salt = crypto.randomBytes(16); const x = big(H(salt, H(Buffer.from('Pair-Setup:' + pin))));
  const v = modpow(g, x, N); const b = big(crypto.randomBytes(32)); const B = (K_SRP * v + modpow(g, b, N)) % N;
  return { salt, v, b, B, Bb: buf(B, NLEN) };
}
function srpFinish(s, Ab, M1) {
  const A = big(Ab); if (A % N === 0n) return null;
  const Apad = buf(A, NLEN); const u = big(H(Apad, s.Bb));
  const S = modpow(A * modpow(s.v, u, N) % N, s.b, N); const K = H(buf(S, NLEN));
  const M = H(H_GROUP, H(Buffer.from('Pair-Setup')), s.salt, Apad, s.Bb, K);
  if (!crypto.timingSafeEqual(M, Buffer.concat([Buffer.alloc(Math.max(0, 64 - M1.length)), M1]).subarray(0, 64))) return null;
  return { K, M2: H(Apad, M, K) };
}

// ── crypto helpers ──
const hkdf = (key, salt, info) => Buffer.from(crypto.hkdfSync('sha512', key, Buffer.from(salt), Buffer.from(info), 32));
const nonce8 = s => Buffer.concat([Buffer.alloc(4), Buffer.from(s)]);
const nonceN = n => { const b = Buffer.alloc(12); b.writeBigUInt64LE(BigInt(n), 4); return b; };
function seal(key, nonce, data, aad = Buffer.alloc(0)) { const c = crypto.createCipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 }); c.setAAD(aad, { plaintextLength: data.length }); return Buffer.concat([c.update(data), c.final(), c.getAuthTag()]); }
function open(key, nonce, data, aad = Buffer.alloc(0)) { if (data.length < 16) return null; const d = crypto.createDecipheriv('chacha20-poly1305', key, nonce, { authTagLength: 16 }); d.setAAD(aad, { plaintextLength: data.length - 16 }); d.setAuthTag(data.subarray(data.length - 16)); try { return Buffer.concat([d.update(data.subarray(0, data.length - 16)), d.final()]); } catch { return null; } }
const rawPub = k => Buffer.from(k.export({ format: 'jwk' }).x, 'base64url');
const edPub = raw => crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: Buffer.from(raw).toString('base64url') }, format: 'jwk' });
const xPub = raw => crypto.createPublicKey({ key: { kty: 'OKP', crv: 'X25519', x: Buffer.from(raw).toString('base64url') }, format: 'jwk' });

// ── HAP characteristic and service types (short UUIDs) and formats ──
const C = {
  identify: ['14', 'bool', ['pw']], manufacturer: ['20', 'string', ['pr']], model: ['21', 'string', ['pr']], name: ['23', 'string', ['pr']], serial: ['30', 'string', ['pr']], firmware: ['52', 'string', ['pr']], version: ['37', 'string', ['pr', 'ev']],
  on: ['25', 'bool', ['pr', 'pw', 'ev']], inUse: ['26', 'bool', ['pr', 'ev']], brightness: ['8', 'int', ['pr', 'pw', 'ev'], { unit: 'percentage', minValue: 0, maxValue: 100, minStep: 1 }],
  curTemp: ['11', 'float', ['pr', 'ev'], { unit: 'celsius', minValue: -50, maxValue: 100, minStep: 0.1 }], hum: ['10', 'float', ['pr', 'ev'], { unit: 'percentage', minValue: 0, maxValue: 100, minStep: 1 }],
  contact: ['6A', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }], motion: ['22', 'bool', ['pr', 'ev']], leak: ['70', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }], smoke: ['76', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }],
  occupancy: ['71', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }], lux: ['6B', 'float', ['pr', 'ev'], { unit: 'lux', minValue: 0.0001, maxValue: 100000 }],
  curPos: ['6D', 'uint8', ['pr', 'ev'], { unit: 'percentage', minValue: 0, maxValue: 100, minStep: 1 }], tgtPos: ['7C', 'uint8', ['pr', 'pw', 'ev'], { unit: 'percentage', minValue: 0, maxValue: 100, minStep: 1 }], posState: ['72', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 2, validValues: [0, 1, 2] }],
  curHC: ['F', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }], tgtHC: ['33', 'uint8', ['pr', 'pw', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }],
  tgtTemp: ['35', 'float', ['pr', 'pw', 'ev'], { unit: 'celsius', minValue: 5, maxValue: 25, minStep: 0.5 }], units: ['36', 'uint8', ['pr', 'pw', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }],
  battLow: ['79', 'uint8', ['pr', 'ev'], { minValue: 0, maxValue: 1, validValues: [0, 1] }],
};
const S = { info: '3E', proto: 'A2', outlet: '47', light: '43', temp: '8A', hum: '82', contact: '80', motion: '85', leak: '83', smoke: '87', occupancy: '86', lux: '84', cover: '8C', thermostat: '4A' };
// which HomeKit service a Home item becomes, its characteristics and how values map both ways
function serviceFor(x) {
  const v = x.values || {}; const b = v.battery != null ? [['battLow', () => (x.values || {}).battery != null && x.values.battery <= 20 ? 1 : 0]] : [];
  const rd = p => () => (x.values || {})[p];
  switch (x.kind) {
    case 'outlet': case 'switch': return { type: S.outlet, chars: [['on', () => !!x.values.on, 'on'], ['inUse', () => x.values.power != null ? x.values.power > 2 : !!x.values.on]] };
    case 'light': return { type: S.light, chars: [['on', () => !!x.values.on, 'on'], ...(v.brightness != null && (x.writable || []).includes('brightness') ? [['brightness', () => Math.round(x.values.brightness || 0), 'brightness']] : [])] };
    case 'temp': return { type: S.temp, chars: [['curTemp', () => num(x.values.temp)], ...b] };
    case 'hum': return { type: S.hum, chars: [['hum', () => num(x.values.hum)], ...b] };
    case 'contact': return { type: S.contact, chars: [['contact', () => x.values.contact ? 1 : 0], ...b] };
    case 'motion': return { type: S.motion, chars: [['motion', () => !!x.values.motion], ...b] };
    case 'leak': return { type: S.leak, chars: [['leak', () => x.values.leak ? 1 : 0], ...b] };
    case 'smoke': return { type: S.smoke, chars: [['smoke', () => x.values.smoke ? 1 : 0], ...b] };
    case 'occupancy': return { type: S.occupancy, chars: [['occupancy', () => x.values.occupancy ? 1 : 0]] };
    case 'lux': return { type: S.lux, chars: [['lux', () => Math.max(0.0001, num(x.values.lux) || 0)]] };
    case 'cover': return { type: S.cover, chars: [['curPos', () => Math.round(x.values.position || 0)], ['tgtPos', () => Math.round(x.values.targetPosition ?? x.values.position ?? 0), 'targetPosition'], ['posState', () => 2]] };
    case 'room': return { type: S.thermostat, chars: [['curHC', () => x.values.heating && x.values.target > 5 ? 1 : 0], ['tgtHC', () => x.values.target != null && x.values.target > 5 ? 1 : 0, 'mode'], ['curTemp', () => num(x.values.temp)], ['tgtTemp', () => Math.max(5, Math.min(25, num(x.values.target) ?? 20)), 'target'], ['units', () => 0, 'units'], ...(x.values.hum != null ? [['hum', () => num(x.values.hum)]] : [])] };
    default: return null;
  }
  function num(n) { return typeof n === 'number' && Number.isFinite(n) ? n : 0; }
}

// ── mDNS: answer for _hap._tcp.local and announce ──
function dnsName(n) { return Buffer.concat([...n.split('.').filter(Boolean).map(l => { const b = Buffer.from(l); return Buffer.concat([Buffer.from([b.length]), b]); }), Buffer.from([0])]); }
function readName(b, i) { const parts = []; let jumped = false, end = i, guard = 0; while (i < b.length && guard++ < 50) { const n = b[i]; if (n === 0) { i++; break; } if ((n & 0xc0) === 0xc0) { if (!jumped) end = i + 2; i = ((n & 0x3f) << 8) | b[i + 1]; jumped = true; continue; } parts.push(b.subarray(i + 1, i + 1 + n).toString()); i += 1 + n; } return { name: parts.join('.').toLowerCase(), next: jumped ? end : i }; }
function rr(name, type, cls, ttl, data) { const h = Buffer.alloc(10); h.writeUInt16BE(type, 0); h.writeUInt16BE(cls, 2); h.writeUInt32BE(ttl, 4); h.writeUInt16BE(data.length, 8); return Buffer.concat([dnsName(name), h, data]); }
function lanIps(pref) {
  const out = []; for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  const ok = ip => /^(192\.168\.|10\.)/.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip) && !/^172\.(1[7-9]|2\d|3[01])\.0\.1$/.test(ip);   // skip docker bridges x.x.0.1
  const l = pref ? [pref] : out.filter(ok); return l.length ? l : out.slice(0, 1);
}
function mdns(getInfo) {
  let sock = null; const T_PTR = 12, T_SRV = 33, T_TXT = 16, T_A = 1;
  function packet(ttl) {
    const i = getInfo(); const svc = '_hap._tcp.local', inst = `${i.name}.${svc}`, host = `${i.host}.local`;
    const txt = Buffer.concat(Object.entries(i.txt).map(([k, v]) => { const b = Buffer.from(`${k}=${v}`); return Buffer.concat([Buffer.from([b.length]), b]); }));
    const srv = Buffer.concat([Buffer.from([0, 0, 0, 0]), (() => { const p = Buffer.alloc(2); p.writeUInt16BE(i.port); return p; })(), dnsName(host)]);
    const ans = [rr(svc, T_PTR, 1, ttl ? 4500 : 0, dnsName(inst)), rr('_services._dns-sd._udp.local', T_PTR, 1, ttl ? 4500 : 0, dnsName(svc)), rr(inst, T_SRV, 0x8001, ttl ? 120 : 0, srv), rr(inst, T_TXT, 0x8001, ttl ? 4500 : 0, txt),
      ...i.ips.map(ip => rr(host, T_A, 0x8001, ttl ? 120 : 0, Buffer.from(ip.split('.').map(Number))))];
    const h = Buffer.alloc(12); h.writeUInt16BE(0x8400, 2); h.writeUInt16BE(ans.length, 6); return Buffer.concat([h, ...ans]);
  }
  const send = (ttl = true, to) => { if (sock) try { sock.send(packet(ttl), to ? to.port : 5353, to ? to.address : '224.0.0.251'); } catch {} };
  function onMsg(m, rinfo) {
    if (m.length < 12 || m.readUInt16BE(2) & 0x8000) return; const qd = m.readUInt16BE(4); let i = 12; const want = new Set(['_hap._tcp.local', '_services._dns-sd._udp.local']); const inf = getInfo();
    want.add(`${inf.name}._hap._tcp.local`.toLowerCase()); want.add(`${inf.host}.local`.toLowerCase());
    let hit = false, unicast = false;
    for (let q = 0; q < qd && i < m.length; q++) { const r = readName(m, i); i = r.next + 4; if (want.has(r.name)) { hit = true; if (m.readUInt16BE(i - 2) & 0x8000) unicast = true; } }
    if (hit) send(true, rinfo.port !== 5353 || unicast ? rinfo : null);
  }
  return {
    start() {
      sock = dgram.createSocket({ type: 'udp4', reuseAddr: true });
      sock.on('message', onMsg); sock.on('error', () => {});
      sock.bind(5353, () => { try { sock.setMulticastTTL(255); sock.setMulticastLoopback(true); const ips = getInfo().ips; if (ips.length === 1) sock.setMulticastInterface(ips[0]); } catch {} for (const ip of getInfo().ips) { try { sock.addMembership('224.0.0.251', ip); } catch {} } [0, 1000, 3000].forEach(d => setTimeout(() => send(), d)); });
    },
    announce() { [0, 1000].forEach(d => setTimeout(() => send(), d)); },
    stop() { if (!sock) return; try { send(false); } catch {} const s = sock; sock = null; setTimeout(() => { try { s.close(); } catch {} }, 200); },
    _packet: packet,
  };
}

// ── the bridge ──
// ctx: { getS, setS, items: async () => [...Home items], write: async (item, prop, value) => {}, note, log }
function create(ctx) {
  let server = null, md = null; const conns = new Set(); let lastVals = new Map(); let pollT = null;
  const cfg = () => ({ on: false, ids: [], port: 51830, ...(ctx.getS('hkBridge', null) || {}) });
  function keys() {
    let k = ctx.getS('hkBridgeKeys', null);
    if (!k) {
      const { privateKey } = crypto.generateKeyPairSync('ed25519');
      const id = crypto.randomBytes(6).toString('hex').toUpperCase().match(/../g).join(':');
      const digits = () => { for (;;) { const c = String(crypto.randomInt(0, 1e8)).padStart(8, '0'); if (!/^(\d)\1+$/.test(c) && !['12345678', '87654321'].includes(c)) return c; } };
      k = { id, sk: privateKey.export({ type: 'pkcs8', format: 'pem' }), code: digits(), setupId: crypto.randomBytes(3).toString('base64').replace(/[^A-Z0-9]/gi, 'X').toUpperCase().slice(0, 4).padEnd(4, 'H'), cn: 1, sig: '' };
      ctx.setS('hkBridgeKeys', k);
    }
    return k;
  }
  const pairings = () => ctx.getS('hkBridgePairings', []) || [];
  const setPairings = p => { ctx.setS('hkBridgePairings', p); if (md) md.announce(); };
  const code = () => keys().code.replace(/^(\d{3})(\d{2})(\d{3})$/, '$1-$2-$3');
  // accessory database: aid 1 = bridge, then every chosen item with a stable aid
  let db = null;
  async function build() {
    const c = cfg(); const all = await ctx.items(); const byId = new Map(all.map(x => [x.id, x]));
    const aids = ctx.getS('hkBridgeAids', {}) || {}; let next = Math.max(1, ...Object.values(aids)) + 1; let changed = false;
    const acc = [{ aid: 1, name: 'Home', item: null }];
    for (const id of c.ids) { const x = byId.get(id); if (!x || !serviceFor(x)) continue; if (!aids[id]) { aids[id] = next++; changed = true; } acc.push({ aid: aids[id], name: (ctx.label ? ctx.label(x) : x.name) || x.name, item: x }); if (acc.length > 149) break; }
    if (changed) ctx.setS('hkBridgeAids', aids);
    const chars = new Map(); const out = [];
    for (const a of acc) {
      let iid = 1; const services = [];
      const info = { iid: iid++, type: S.info, characteristics: [] }; const ch = (k, val, extra = {}) => { const [type, format, perms, meta] = C[k]; const o = { iid: iid++, type, format, perms, ...(meta || {}), ...extra }; if (perms.includes('pr')) o.value = val; return o; };
      info.characteristics.push(ch('identify', null), ch('manufacturer', 'Home'), ch('model', a.item ? a.item.kind : 'Bridge'), ch('name', String(a.name || 'Home').slice(0, 64)), ch('serial', a.item ? crypto.createHash('sha1').update(a.item.id).digest('hex').slice(0, 12) : keys().id.replace(/:/g, '')), ch('firmware', '1.0.0'));
      services.push(info);
      if (!a.item) services.push({ iid: iid++, type: S.proto, characteristics: [ch('version', '1.1.0')] });
      else {
        const sv = serviceFor(a.item); const s = { iid: iid++, type: sv.type, primary: true, characteristics: [] };
        for (const [k, get, w] of sv.chars) { const o = ch(k, get()); s.characteristics.push(o); chars.set(`${a.aid}.${o.iid}`, { aid: a.aid, iid: o.iid, k, w, id: a.item.id, get: get, fmt: o.format }); }
        s.characteristics.unshift(ch('name', String(a.name).slice(0, 64))); services.push(s);
      }
      out.push({ aid: a.aid, services });
    }
    // configuration number goes up when the set of accessories/services changes
    const sig = crypto.createHash('sha1').update(JSON.stringify(out.map(a => [a.aid, a.services.map(s => [s.type, s.characteristics.map(x => x.type)])]))).digest('hex');
    const k = keys(); if (k.sig !== sig) { k.sig = sig; k.cn = (k.cn % 65535) + 1; ctx.setS('hkBridgeKeys', k); if (md) md.announce(); }
    db = { at: Date.now(), acc: out, chars, items: byId }; return db;
  }
  async function fresh() { if (!db || Date.now() - db.at > 3000) await build(); return db; }
  const valueOf = (c, items) => { const x = items.get(c.id); if (!x) return null; const sv = serviceFor(x); const e = sv && sv.chars.find(z => z[0] === c.k); return e ? e[1]() : null; };
  // ── one HTTP connection: plain until pair-verify, then encrypted frames ──
  function onConn(sock) {
    const st = { sock, buf: Buffer.alloc(0), enc: null, rx: 0, tx: 0, pv: null, ps: null, ctrl: null, events: new Set(), plain: Buffer.alloc(0) };
    conns.add(st); sock.setNoDelay(true); sock.setTimeout(0);
    sock.on('close', () => conns.delete(st)); sock.on('error', () => conns.delete(st));
    sock.on('data', d => {
      if (st.enc) {
        st.buf = Buffer.concat([st.buf, d]);
        while (st.buf.length >= 2) { const n = st.buf.readUInt16LE(0); if (st.buf.length < 2 + n + 16) break; const aad = st.buf.subarray(0, 2); const p = open(st.enc.c2a, nonceN(st.rx++), st.buf.subarray(2, 2 + n + 16), aad); st.buf = st.buf.subarray(2 + n + 16); if (!p) return sock.destroy(); st.plain = Buffer.concat([st.plain, p]); }
      } else st.plain = Buffer.concat([st.plain, d]);
      handle(st).catch(() => sock.destroy());
    });
  }
  function write(st, raw) {
    if (!st.enc) return st.sock.write(raw);
    const out = []; for (let i = 0; i < raw.length; i += 1024) { const p = raw.subarray(i, i + 1024); const aad = Buffer.alloc(2); aad.writeUInt16LE(p.length); out.push(aad, seal(st.enc.a2c, nonceN(st.tx++), p, aad)); }
    st.sock.write(Buffer.concat(out));
  }
  const reply = (st, status, type, body) => { const b = Buffer.isBuffer(body) ? body : Buffer.from(body == null ? '' : typeof body === 'string' ? body : JSON.stringify(body)); const txt = { 200: 'OK', 204: 'No Content', 207: 'Multi-Status', 400: 'Bad Request', 404: 'Not Found', 405: 'Method Not Allowed', 470: 'Connection Authorization Required', 500: 'Internal Server Error' }[status] || 'OK';
    write(st, Buffer.concat([Buffer.from(`HTTP/1.1 ${status} ${txt}\r\n${b.length || status !== 204 ? `Content-Type: ${type}\r\n` : ''}Content-Length: ${b.length}\r\n\r\n`), b])); };
  async function handle(st) {
    for (;;) {
      const e = st.plain.indexOf('\r\n\r\n'); if (e < 0) return;
      const head = st.plain.subarray(0, e).toString(); const len = Number((/content-length: *(\d+)/i.exec(head) || [])[1] || 0);
      if (st.plain.length < e + 4 + len) return;
      const body = st.plain.subarray(e + 4, e + 4 + len); st.plain = st.plain.subarray(e + 4 + len);
      const [method, path] = head.split(' '); await route(st, method, path, body);
    }
  }
  const TLV_T = 'application/pairing+tlv8', JSON_T = 'application/hap+json';
  async function route(st, method, path, body) {
    const u = new URL(path, 'http://x');
    if (u.pathname === '/pair-setup' && method === 'POST') return pairSetup(st, tlvDec(body));
    if (u.pathname === '/pair-verify' && method === 'POST') return pairVerify(st, tlvDec(body));
    if (u.pathname === '/identify' && method === 'POST') return pairings().length ? reply(st, 400, JSON_T, { status: -70401 }) : reply(st, 204, JSON_T, '');
    if (!st.enc) return reply(st, 470, JSON_T, { status: -70401 });
    if (u.pathname === '/accessories' && method === 'GET') { const d = await build(); const acc = d.acc.map(a => ({ aid: a.aid, services: a.services.map(s => ({ ...s, characteristics: s.characteristics.map(c => { const cc = d.chars.get(`${a.aid}.${c.iid}`); return cc ? { ...c, value: valueOf(cc, d.items) } : c; }) })) })); return reply(st, 200, JSON_T, { accessories: acc }); }
    if (u.pathname === '/characteristics' && method === 'GET') {
      const d = await fresh(); const ids = String(u.searchParams.get('id') || '').split(',').filter(Boolean); let bad = false;
      const out = ids.map(s => { const [aid, iid] = s.split('.').map(Number); const c = d.chars.get(`${aid}.${iid}`); if (aid === 1 || !c) { if (aid !== 1) bad = true; return aid === 1 ? { aid, iid, value: null } : { aid, iid, status: -70409 }; } const v = valueOf(c, d.items); return { aid, iid, value: v, ...(bad ? { status: 0 } : {}) }; });
      return reply(st, bad ? 207 : 200, JSON_T, { characteristics: bad ? out.map(x => ({ status: 0, ...x })) : out });
    }
    if (u.pathname === '/characteristics' && method === 'PUT') {
      let j; try { j = JSON.parse(body.toString()); } catch { return reply(st, 400, JSON_T, { status: -70410 }); }
      const d = await fresh(); const res = []; let bad = false;
      for (const w of j.characteristics || []) {
        const key = `${w.aid}.${w.iid}`; const c = d.chars.get(key);
        if (w.ev !== undefined) { if (c || w.aid === 1) { if (w.ev) st.events.add(key); else st.events.delete(key); res.push({ aid: w.aid, iid: w.iid, status: 0 }); } else { bad = true; res.push({ aid: w.aid, iid: w.iid, status: -70409 }); } }
        if (w.value !== undefined) {
          if (w.aid === 1) { res.push({ aid: 1, iid: w.iid, status: 0 }); continue; }   // identify on the bridge
          if (!c || !c.w) { bad = true; res.push({ aid: w.aid, iid: w.iid, status: -70404 }); continue; }
          if (c.w === 'units') { res.push({ aid: w.aid, iid: w.iid, status: 0 }); continue; }
          try { const x = d.items.get(c.id); const v = c.fmt === 'bool' ? (w.value === true || w.value === 1) : Number(w.value); await ctx.write(x, c.w, v); lastVals.set(key, v); res.push({ aid: w.aid, iid: w.iid, status: 0 }); db = null; }
          catch (e) { bad = true; res.push({ aid: w.aid, iid: w.iid, status: -70402 }); ctx.log && ctx.log('hk write ' + c.id + ' ' + e.message); }
        }
      }
      return bad ? reply(st, 207, JSON_T, { characteristics: res }) : reply(st, 204, JSON_T, '');
    }
    if (u.pathname === '/pairings' && method === 'POST') return pairingsReq(st, tlvDec(body));
    return reply(st, 404, JSON_T, { status: -70409 });
  }
  // ── pair-setup M1..M6 ──
  let setupBusy = null, setupTries = 0;
  async function pairSetup(st, t) {
    const s = t[T.state] && t[T.state][0]; const err = (state, e) => reply(st, 200, TLV_T, tlvEnc([[T.state, state], [T.err, e]]));
    if (s === 1) {
      if (pairings().length) return err(2, 6);                       // already paired: unavailable
      if (setupTries >= 100) return err(2, 5);
      if (setupBusy && setupBusy.st !== st && Date.now() - setupBusy.at < 60000) return err(2, 7);
      st.ps = srpStart(code()); setupBusy = { st, at: Date.now() };
      return reply(st, 200, TLV_T, tlvEnc([[T.state, 2], [T.pk, st.ps.Bb], [T.salt, st.ps.salt]]));
    }
    if (s === 3) {
      if (!st.ps) return err(4, 2); setupTries++;
      const r = srpFinish(st.ps, t[T.pk] || Buffer.alloc(0), t[T.proof] || Buffer.alloc(0)); if (!r) { st.ps = null; setupBusy = null; return err(4, 2); }
      st.ps.K = r.K; return reply(st, 200, TLV_T, tlvEnc([[T.state, 4], [T.proof, r.M2]]));
    }
    if (s === 5) {
      if (!st.ps || !st.ps.K) return err(6, 2);
      const key = hkdf(st.ps.K, 'Pair-Setup-Encrypt-Salt', 'Pair-Setup-Encrypt-Info'); const p = open(key, nonce8('PS-Msg05'), t[T.enc] || Buffer.alloc(0)); if (!p) return err(6, 2);
      const sub = tlvDec(p); const cid = sub[T.id], cpk = sub[T.pk], csig = sub[T.sig]; if (!cid || !cpk || !csig || cpk.length !== 32) return err(6, 2);
      const X = hkdf(st.ps.K, 'Pair-Setup-Controller-Sign-Salt', 'Pair-Setup-Controller-Sign-Info');
      if (!crypto.verify(null, Buffer.concat([X, cid, cpk]), edPub(cpk), csig)) return err(6, 2);
      setPairings([{ id: cid.toString(), pk: cpk.toString('hex'), admin: 1 }]);
      const k = keys(); const sk = crypto.createPrivateKey(k.sk); const apk = rawPub(crypto.createPublicKey(sk));
      const AX = hkdf(st.ps.K, 'Pair-Setup-Accessory-Sign-Salt', 'Pair-Setup-Accessory-Sign-Info');
      const sig = crypto.sign(null, Buffer.concat([AX, Buffer.from(k.id), apk]), sk);
      const enc = seal(key, nonce8('PS-Msg06'), tlvEnc([[T.id, k.id], [T.pk, apk], [T.sig, sig]]));
      st.ps = null; setupBusy = null; setupTries = 0; ctx.note && ctx.note('paired');
      return reply(st, 200, TLV_T, tlvEnc([[T.state, 6], [T.enc, enc]]));
    }
    return err(2, 1);
  }
  // ── pair-verify M1..M4, then the session keys ──
  async function pairVerify(st, t) {
    const s = t[T.state] && t[T.state][0]; const err = (state, e) => reply(st, 200, TLV_T, tlvEnc([[T.state, state], [T.err, e]]));
    if (s === 1) {
      const cpk = t[T.pk]; if (!cpk || cpk.length !== 32) return err(2, 2);
      const { privateKey, publicKey } = crypto.generateKeyPairSync('x25519'); const apk = rawPub(publicKey);
      const shared = crypto.diffieHellman({ privateKey, publicKey: xPub(cpk) });
      const k = keys(); const sk = crypto.createPrivateKey(k.sk);
      const sig = crypto.sign(null, Buffer.concat([apk, Buffer.from(k.id), cpk]), sk);
      const key = hkdf(shared, 'Pair-Verify-Encrypt-Salt', 'Pair-Verify-Encrypt-Info');
      st.pv = { cpk, apk, shared, key };
      return reply(st, 200, TLV_T, tlvEnc([[T.state, 2], [T.pk, apk], [T.enc, seal(key, nonce8('PV-Msg02'), tlvEnc([[T.id, k.id], [T.sig, sig]]))]]));
    }
    if (s === 3) {
      if (!st.pv) return err(4, 2);
      const p = open(st.pv.key, nonce8('PV-Msg03'), t[T.enc] || Buffer.alloc(0)); if (!p) return err(4, 2);
      const sub = tlvDec(p); const cid = (sub[T.id] || Buffer.alloc(0)).toString(); const pr = pairings().find(x => x.id === cid); if (!pr) return err(4, 2);
      if (!crypto.verify(null, Buffer.concat([st.pv.cpk, Buffer.from(cid), st.pv.apk]), edPub(Buffer.from(pr.pk, 'hex')), sub[T.sig] || Buffer.alloc(64))) return err(4, 2);
      reply(st, 200, TLV_T, tlvEnc([[T.state, 4]]));
      st.enc = { c2a: hkdf(st.pv.shared, 'Control-Salt', 'Control-Write-Encryption-Key'), a2c: hkdf(st.pv.shared, 'Control-Salt', 'Control-Read-Encryption-Key') }; st.ctrl = pr; st.pv = null; st.buf = Buffer.alloc(0);
      return;
    }
    return err(2, 1);
  }
  // ── add / remove / list pairings (admins only) ──
  function pairingsReq(st, t) {
    const m = t[T.method] && t[T.method][0]; const err = e => reply(st, 200, TLV_T, tlvEnc([[T.state, 2], [T.err, e]]));
    if (!st.ctrl || !st.ctrl.admin) return err(2);
    let P = pairings();
    if (m === 3) { const id = (t[T.id] || Buffer.alloc(0)).toString(); const pk = t[T.pk]; if (!id || !pk || pk.length !== 32) return err(1); const old = P.find(x => x.id === id); if (old && old.pk !== pk.toString('hex')) return err(1); P = P.filter(x => x.id !== id).concat([{ id, pk: pk.toString('hex'), admin: t[T.perms] && t[T.perms][0] ? 1 : 0 }]).slice(0, 16); setPairings(P); return reply(st, 200, TLV_T, tlvEnc([[T.state, 2]])); }
    if (m === 4) {
      const id = (t[T.id] || Buffer.alloc(0)).toString(); P = P.filter(x => x.id !== id); if (!P.some(x => x.admin)) P = []; setPairings(P);
      reply(st, 200, TLV_T, tlvEnc([[T.state, 2]]));
      for (const c of [...conns]) if (c.ctrl && !P.some(x => x.id === c.ctrl.id)) setTimeout(() => c.sock.destroy(), 300);
      if (!P.length) ctx.note && ctx.note('unpaired');
      return;
    }
    if (m === 5) { const list = []; P.forEach((x, i) => { if (i) list.push([T.sep, Buffer.alloc(0)]); list.push([T.id, x.id], [T.pk, Buffer.from(x.pk, 'hex')], [T.perms, x.admin ? 1 : 0]); }); return reply(st, 200, TLV_T, tlvEnc([[T.state, 2], ...list])); }
    return err(1);
  }
  // ── events: every 3 s compare values, tell subscribed controllers ──
  async function poll() {
    if (![...conns].some(c => c.events.size)) return;
    try { db = null; const d = await fresh(); const ch = [];
      for (const [key, c] of d.chars) { const v = valueOf(c, d.items); if (lastVals.has(key) && lastVals.get(key) !== v) ch.push({ key, aid: c.aid, iid: c.iid, value: v }); lastVals.set(key, v); }
      if (!ch.length) return;
      for (const st of conns) { const mine = ch.filter(x => st.events.has(x.key)); if (!mine.length || !st.enc) continue; const b = Buffer.from(JSON.stringify({ characteristics: mine.map(({ key, ...x }) => x) })); write(st, Buffer.concat([Buffer.from(`EVENT/1.0 200 OK\r\nContent-Type: ${JSON_T}\r\nContent-Length: ${b.length}\r\n\r\n`), b])); }
    } catch {}
  }
  function info() { const k = keys(), c = cfg(); return { name: c.name || `Home ${k.id.slice(-5).replace(':', '')}`, host: 'Home-' + k.id.replace(/:/g, '').slice(-6), port: c.port, ips: lanIps(c.ip), txt: { 'c#': k.cn, ff: 0, id: k.id, md: 'Home', pv: '1.1', 's#': 1, sf: pairings().length ? 0 : 1, ci: 2, sh: crypto.createHash('sha512').update(k.setupId + k.id).digest().subarray(0, 4).toString('base64') } }; }
  // X-HM:// setup URI for the QR code (category bridge, IP)
  function setupUri() { const k = keys(); let p = 0n; p |= 0n; p <<= 4n; p |= 0n; p <<= 8n; p |= 2n; p <<= 4n; p |= 2n; p <<= 27n; p |= BigInt(Number(k.code)) & 0x7ffffffn; return 'X-HM://' + p.toString(36).toUpperCase().padStart(9, '0') + k.setupId; }
  return {
    async start(opts = {}) {
      opts = { ...((typeof ctx.opts === 'function' ? ctx.opts() : ctx.opts) || {}), ...opts }; if (server) return; const c = cfg(); if (!c.on && !opts.force) return;
      keys(); await build().catch(() => {});
      server = net.createServer(onConn); await new Promise((ok, no) => { server.once('error', no); server.listen(opts.port ?? c.port, opts.host || '0.0.0.0', ok); });
      if (!opts.noMdns) { md = mdns(info); md.start(); }
      pollT = setInterval(poll, 3000);
    },
    async stop() { clearInterval(pollT); pollT = null; if (md) { md.stop(); md = null; } for (const c of conns) c.sock.destroy(); conns.clear(); if (server) { const s = server; server = null; await new Promise(r => s.close(() => r())); } },
    status() { const c = cfg(); return { on: !!c.on, running: !!server, port: server ? server.address().port : c.port, paired: pairings().length > 0, controllers: pairings().length, code: code(), uri: setupUri(), ids: c.ids, name: info().name, ips: info().ips }; },
    reset() { setPairings([]); ctx.setS('hkBridgeKeys', null); ctx.setS('hkBridgeAids', {}); for (const c of conns) c.sock.destroy(); },
    refresh() { db = null; build().catch(() => {}); },
    supported: x => !!serviceFor(x),
    _tlv: { tlvEnc, tlvDec }, _srp: { srpStart, srpFinish, K_SRP, N }, _mdns: () => md, _packet: () => mdns(info)._packet(true),
  };
}
module.exports = { create, serviceFor, _tlv: { tlvEnc, tlvDec }, _K: K_SRP, _srp: { N, K_SRP } };
