'use strict';
// Home DNS: an ad, tracker and malware blocker for the whole house, written for Home (owner 2026-12-15).
// Devices ask "where is example.com?"; a name on the block lists gets "does not exist" (NXDOMAIN, so a router
// in front never retries elsewhere), every other question goes out ENCRYPTED (DNS over HTTPS, HTTP/2, one kept-open
// connection) and the answer is cached, so the second question for a name is answered at once.
// Nothing is kept about who asked what: only counters and the last blocked names, in memory.
const dgram = require('node:dgram'), net = require('node:net'), http2 = require('node:http2'), fs = require('node:fs'), path = require('node:path');

const UPSTREAMS = {
  quad9: { name: 'Quad9 (CH)', urls: ['https://9.9.9.9/dns-query', 'https://149.112.112.112/dns-query'] },
  cloudflare: { name: 'Cloudflare', urls: ['https://1.1.1.1/dns-query', 'https://1.0.0.1/dns-query'] },
  mullvad: { name: 'Mullvad (SE)', urls: ['https://194.242.2.2/dns-query'] },
};
const HZ = 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/adblock/';
const LISTS = {
  pro: { url: HZ + 'pro.txt', def: true },          // ads, tracking, telemetry, phishing (HaGeZi Multi PRO)
  tif: { url: HZ + 'tif.mini.txt', def: true },     // malware, phishing, scams (HaGeZi Threat Intelligence)
  light: { url: HZ + 'light.txt', def: false },     // fewer entries, almost never in the way
  proplus: { url: HZ + 'pro.plus.txt', def: false },// stricter
};
// names that tell browsers and iPhones to stop going around the house DNS (Firefox DoH canary, iCloud Private Relay)
const BYPASS = ['use-application-dns.net', 'mask.icloud.com', 'mask-h2.icloud.com'];
const DAY = 86400000;

// 64-bit fingerprint of a name: two different 32-bit hashes side by side
function fp(n) {
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < n.length; i++) { const c = n.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return (BigInt(a >>> 0) << 32n) | BigInt(b >>> 0);
}
function hashSet(list) {
  const arr = BigUint64Array.from(list).sort(); let k = 0;
  for (let i = 0; i < arr.length; i++) if (i === 0 || arr[i] !== arr[k - 1]) arr[k++] = arr[i];
  const a = arr.slice(0, k);
  return { size: k, has: n => { const h = fp(n); let lo = 0, hi = k - 1; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] === h) return true; if (a[m] < h) lo = m + 1; else hi = m - 1; } return false; } };
}

// ── DNS wire format: just what is needed ──
function readName(b, o) {   // -> [name, offset after the name in place]
  const parts = []; let jumped = false, end = o, n = 0;
  while (n++ < 128) {
    if (o >= b.length) throw new Error('short');
    const l = b[o];
    if (l === 0) { if (!jumped) end = o + 1; break; }
    if ((l & 0xc0) === 0xc0) { if (!jumped) end = o + 2; o = ((l & 0x3f) << 8) | b[o + 1]; jumped = true; continue; }
    parts.push(b.toString('latin1', o + 1, o + 1 + l)); o += l + 1;
  }
  return [parts.join('.').toLowerCase(), end];
}
function question(b) {
  if (b.length < 12 || b.readUInt16BE(4) !== 1) return null;
  const [name, o] = readName(b, 12); if (o + 4 > b.length) return null;
  return { id: b.readUInt16BE(0), name, type: b.readUInt16BE(o), cls: b.readUInt16BE(o + 2), qend: o + 4 };
}
// answer "does not exist" (or an empty answer), question copied
function reply(q, b, rcode) {
  const out = Buffer.alloc(q.qend); b.copy(out, 0, 0, q.qend);
  out[2] = 0x80 | (b[2] & 0x79); out[3] = 0x80 | rcode;   // QR, opcode + RD kept, RA, rcode
  out.writeUInt16BE(1, 4); out.writeUInt16BE(0, 6); out.writeUInt16BE(0, 8); out.writeUInt16BE(0, 10);
  return out;
}
// where the TTLs sit in an answer, and the smallest one (for the cache)
function ttls(b) {
  const at = []; let min = Infinity;
  const an = b.readUInt16BE(6), ns = b.readUInt16BE(8), ar = b.readUInt16BE(10);
  let o = 12; for (let i = b.readUInt16BE(4); i > 0; i--) o = readName(b, o)[1] + 4;
  for (let i = 0; i < an + ns + ar; i++) {
    o = readName(b, o)[1]; const type = b.readUInt16BE(o); const ttl = b.readUInt32BE(o + 4); const len = b.readUInt16BE(o + 8);
    if (type !== 41) { at.push(o + 4); if (i < an + ns) min = Math.min(min, ttl); }   // OPT has no TTL
    o += 10 + len; if (o > b.length) throw new Error('short');
  }
  return { at, min: min === Infinity ? 60 : min };
}

function create({ dataDir, getS, setS, note, ask }) {   // ask: replaces the internet in tests
  const dir = path.join(dataDir, 'dns');
  const cfg = () => ({ on: false, port: 5335, host: '127.0.0.1', upstream: 'quad9', lists: Object.keys(LISTS).filter(k => LISTS[k].def), allow: [], block: [], pauseUntil: 0, bypass: true, ...(getS('dns', {}) || {}) });
  let block = hashSet([]), allow = new Set(), own = new Set(), listInfo = {}, udp = null, udp6 = null, tcp = null, listening = '', lastErr = '';
  const cache = new Map();   // "name|type|class" -> { buf, until, at: [ttl offsets], t0 }
  const day = () => new Date().toISOString().slice(0, 10);
  let st = { day: day(), q: 0, blocked: 0, cached: 0, failed: 0, ms: 0, up: 0, top: new Map(), last: [] };
  const roll = () => { if (st.day !== day()) { const h = getS('dnsDays', []) || []; h.unshift({ d: st.day, q: st.q, b: st.blocked }); setS('dnsDays', h.slice(0, 30)); st = { day: day(), q: 0, blocked: 0, cached: 0, failed: 0, ms: 0, up: 0, top: new Map(), last: [] }; } };

  const norm = d => String(d || '').trim().toLowerCase().replace(/^\*\./, '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/\.$/, '');
  const okName = d => /^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/.test(d) && d.length < 254;
  function rebuildOwn() { const c = cfg(); allow = new Set((c.allow || []).map(norm)); own = new Set((c.block || []).map(norm)); }
  // the name or one of its parents on a list
  const hit = (set, name) => { for (let n = name; ; ) { if (set.has(n)) return n; const i = n.indexOf('.'); if (i < 0) return null; n = n.slice(i + 1); } };
  function isBlocked(name) {
    const c = cfg();
    if (c.bypass && BYPASS.includes(name)) return 'bypass';
    if (hit(allow, name)) return null;
    if (hit(own, name)) return 'own';
    if (c.pauseUntil && Date.now() < c.pauseUntil) return null;
    return hit(block, name) ? 'list' : null;
  }

  // ── block lists: downloaded once a day, kept in data/dns, read again at start ──
  function parse(txt) {
    const out = [];
    for (let l of txt.split('\n')) {
      l = l.trim(); if (!l || l[0] === '!' || l[0] === '#' || l[0] === '[') continue;
      let m = /^\|\|([^\^\/$]+)\^$/.exec(l);                                   // adblock ||name^
      if (!m) m = /^(?:0\.0\.0\.0|127\.0\.0\.1|::)\s+(\S+)/.exec(l);           // hosts file
      if (!m) m = /^([a-z0-9_.-]+)$/i.exec(l);                                 // one name per line
      if (m) { const d = norm(m[1]); if (okName(d) && d !== 'localhost') out.push(d); }
    }
    return out;
  }
  // kept as sorted 64-bit fingerprints (a few MB instead of 100+ MB of strings); a wrong match is about 1 in 10^13
  function loadLists() {
    const c = cfg(); const all = [];
    for (const id of c.lists || []) { try { const f = path.join(dir, id + '.txt'); const names = parse(fs.readFileSync(f, 'utf8')); for (const n of names) all.push(fp(n)); listInfo[id] = { n: names.length, at: fs.statSync(f).mtimeMs }; } catch { listInfo[id] = listInfo[id] || { n: 0, at: 0 }; } }
    block = hashSet(all);
  }
  async function refreshLists(force) {
    const c = cfg(); fs.mkdirSync(dir, { recursive: true }); let changed = false;
    for (const id of c.lists || []) {
      const L = LISTS[id]; if (!L) continue; const f = path.join(dir, id + '.txt');
      let at = 0; try { at = fs.statSync(f).mtimeMs; } catch {}
      if (!force && Date.now() - at < DAY) continue;
      try {
        const r = await fetch(L.url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('HTTP ' + r.status);
        const t = await r.text(); if (parse(t).length < 1000) throw new Error('list too short');
        fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); changed = true;
      } catch (e) { lastErr = 'list ' + id + ': ' + e.message; }
    }
    if (changed || force || !block.size) loadLists();
  }

  // ── encrypted upstream: DNS over HTTPS on one HTTP/2 connection per server ──
  const sessions = new Map();
  function session(url) {
    const o = new URL(url).origin; let s = sessions.get(o);
    if (s && !s.closed && !s.destroyed) return s;
    s = http2.connect(o); s.on('error', () => {}); s.on('close', () => sessions.delete(o)); s.setTimeout(120000, () => s.close());
    sessions.set(o, s); return s;
  }
  function doh(url, q) {
    return new Promise((ok, bad) => {
      const u = new URL(url); let req; const t = setTimeout(() => { try { req.close(); } catch {} bad(new Error('timeout')); }, 2500);
      try { req = session(url).request({ ':method': 'POST', ':path': u.pathname, 'content-type': 'application/dns-message', accept: 'application/dns-message', 'content-length': q.length }); } catch (e) { clearTimeout(t); return bad(e); }
      const ch = []; let status = 0;
      req.on('response', h => { status = h[':status']; }); req.on('data', d => ch.push(d));
      req.on('end', () => { clearTimeout(t); const b = Buffer.concat(ch); if (status === 200 && b.length >= 12) ok(b); else bad(new Error('HTTP ' + status)); });
      req.on('error', e => { clearTimeout(t); bad(e); }); req.end(q);
    });
  }
  async function upstream(b) {
    const q = Buffer.from(b); q.writeUInt16BE(0, 0);   // DoH asks for id 0 (better for caches)
    const urls = (UPSTREAMS[cfg().upstream] || UPSTREAMS.quad9).urls.concat(UPSTREAMS[cfg().upstream === 'cloudflare' ? 'quad9' : 'cloudflare'].urls);
    let err; for (const u of urls) { try { const t = Date.now(); const r = await doh(u, q); st.ms += Date.now() - t; st.up++; return r; } catch (e) { err = e; } }
    throw err || new Error('no upstream');
  }

  async function answer(b) {
    roll(); let q; try { q = question(b); } catch { q = null; }
    if (!q) return null;
    st.q++;
    const why = isBlocked(q.name);
    if (why) {
      st.blocked++; st.top.set(q.name, (st.top.get(q.name) || 0) + 1);
      if (st.top.size > 3000) st.top = new Map([...st.top].sort((a, c) => c[1] - a[1]).slice(0, 1000));
      st.last.unshift({ at: Date.now(), name: q.name, why }); st.last.length = Math.min(st.last.length, 50);
      return reply(q, b, 3);
    }
    const key = q.name + '|' + q.type + '|' + q.cls; const c = cache.get(key); const now = Date.now();
    if (c && c.until > now) {
      st.cached++; const out = Buffer.from(c.buf); out.writeUInt16BE(q.id, 0); const age = Math.floor((now - c.t0) / 1000);
      for (const o of c.at) out.writeUInt32BE(Math.max(1, out.readUInt32BE(o) - age), o);
      return out;
    }
    try {
      const r = await (ask || upstream)(b); r.writeUInt16BE(q.id, 0);
      const rcode = r[3] & 0x0f;
      if (rcode === 0 || rcode === 3) { try { const t = ttls(r); const life = Math.max(10, Math.min(3600, t.min)); cache.set(key, { buf: Buffer.from(r), until: now + life * 1000, at: t.at, t0: now }); if (cache.size > 20000) cache.delete(cache.keys().next().value); } catch {} }
      return r;
    } catch (e) { st.failed++; lastErr = 'upstream: ' + e.message; return reply(q, b, 2); }   // SERVFAIL: the DNS in front tries its next server
  }

  function listen() {
    stop(); const c = cfg(); if (!c.on) return;
    const host = process.env.DNS_LISTEN ? process.env.DNS_LISTEN.replace(/:\d+$/, '').replace(/^\[|\]$/g, '') : c.host;
    const port = process.env.DNS_LISTEN && /:(\d+)$/.test(process.env.DNS_LISTEN) ? Number(/:(\d+)$/.exec(process.env.DNS_LISTEN)[1]) : Number(c.port) || 5335;
    const v6 = host.includes(':');
    udp = dgram.createSocket(v6 ? 'udp6' : 'udp4');
    udp.on('message', (m, r) => { answer(m).then(out => { if (out) udp && udp.send(out, r.port, r.address); }).catch(() => {}); });
    udp.on('error', e => { lastErr = 'udp: ' + e.message; listening = ''; });
    udp.bind(port, host, () => { listening = host + ':' + port; });
    tcp = net.createServer(sock => {
      let buf = Buffer.alloc(0); sock.setTimeout(10000, () => sock.destroy()); sock.on('error', () => {});
      sock.on('data', d => { buf = Buffer.concat([buf, d]);
        while (buf.length >= 2 && buf.length >= 2 + buf.readUInt16BE(0)) { const m = buf.subarray(2, 2 + buf.readUInt16BE(0)); buf = buf.subarray(2 + m.length);
          answer(Buffer.from(m)).then(out => { if (out && !sock.destroyed) { const l = Buffer.alloc(2); l.writeUInt16BE(out.length); sock.write(Buffer.concat([l, out])); } }).catch(() => {}); } });
    });
    tcp.on('error', e => { lastErr = 'tcp: ' + e.message; });
    tcp.listen(port, host);
  }
  function stop() { for (const s of [udp, udp6]) try { s && s.close(); } catch {} try { tcp && tcp.close(); } catch {} udp = udp6 = tcp = null; listening = ''; for (const s of sessions.values()) try { s.close(); } catch {} sessions.clear(); }

  async function start() { rebuildOwn(); loadLists(); listen(); if (cfg().on) refreshLists(false).catch(() => {}); }
  async function tick() { if (cfg().on) { roll(); await refreshLists(false); } }

  function view() {
    const c = cfg(); roll();
    return { on: !!c.on, listening, error: lastErr, upstream: c.upstream, upstreams: Object.fromEntries(Object.entries(UPSTREAMS).map(([k, v]) => [k, v.name])),
      lists: Object.keys(LISTS).map(id => ({ id, on: (c.lists || []).includes(id), n: (listInfo[id] || {}).n || 0, at: (listInfo[id] || {}).at || 0 })), total: block.size,
      allow: c.allow || [], block: c.block || [], pauseUntil: c.pauseUntil && c.pauseUntil > Date.now() ? c.pauseUntil : 0, bypass: c.bypass !== false,
      today: { q: st.q, blocked: st.blocked, cached: st.cached, failed: st.failed, ms: st.up ? Math.round(st.ms / st.up) : 0 },
      top: [...st.top].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([name, n]) => ({ name, n })), last: st.last.slice(0, 25), days: getS('dnsDays', []) || [], cacheSize: cache.size };
  }
  async function set(b) {
    const c = cfg(); const was = JSON.stringify([c.on, c.port, c.host]), wasLists = JSON.stringify(c.lists);
    if ('on' in b) c.on = !!b.on;
    if ('upstream' in b && UPSTREAMS[b.upstream]) { c.upstream = b.upstream; for (const s of sessions.values()) try { s.close(); } catch {} sessions.clear(); cache.clear(); }
    if (Array.isArray(b.lists)) c.lists = b.lists.filter(x => LISTS[x]);
    if ('bypass' in b) c.bypass = !!b.bypass;
    if ('pause' in b) c.pauseUntil = Number(b.pause) > 0 ? Date.now() + Math.min(Number(b.pause), 24 * 60) * 60000 : 0;
    for (const k of ['allow', 'block']) {
      if (b[k + 'Add']) { const d = norm(b[k + 'Add']); if (!okName(d)) throw new Error('name'); c[k] = [...new Set([...(c[k] || []), d])].slice(0, 2000); }
      if (b[k + 'Del']) c[k] = (c[k] || []).filter(x => x !== norm(b[k + 'Del']));
    }
    setS('dns', c); rebuildOwn();
    if (JSON.stringify(c.lists) !== wasLists) { loadLists(); refreshLists(false).catch(() => {}); }
    if (JSON.stringify([c.on, c.port, c.host]) !== was) { listen(); if (c.on) refreshLists(false).catch(() => {}); }
    if (note && 'on' in b) note(c.on ? 'dnsOn' : 'dnsOff');
    return view();
  }
  return { start, stop, tick, view, set, refreshLists, _t: { answer, isBlocked, parse, question, ttls, cache, block: () => block, setBlock: names => { block = hashSet(names.map(fp)); } } };
}
module.exports = { create, UPSTREAMS, LISTS, _wire: { readName, question, reply, ttls } };
