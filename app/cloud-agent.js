'use strict';
// Remote access through home.jurma.site (docs/cloud-plan.md, stage 2): this Home long-polls the portal for
// requests of its members and answers them through an internal listener on 127.0.0.1 (random port + per-process
// secret). Nothing is opened in the router; the portal never sees the house's database.
const http = require('node:http'), crypto = require('node:crypto');

const SECRET = crypto.randomBytes(24).toString('hex');
let inner = null, innerPort = 0, running = false, stopFlag = false, lastOk = 0, lastErr = '';

function startInner(server) {
  if (inner) return Promise.resolve();
  inner = http.createServer((q, r) => server.emit('request', q, r));
  inner.on('connection', so => { so.isRelay = true; });
  return new Promise(res => inner.listen(0, '127.0.0.1', () => { innerPort = inner.address().port; res(); }));
}

// identity of a relayed request: only on the internal listener and with this process's secret
function relayUser(req) {
  if (!req.socket || !req.socket.isRelay) return null;
  const s = Buffer.from(String(req.headers['x-relay-secret'] || '')), w = Buffer.from(SECRET);
  if (s.length !== w.length || !crypto.timingSafeEqual(s, w)) return null;
  try { return JSON.parse(Buffer.from(String(req.headers['x-relay-user'] || ''), 'base64').toString()); } catch { return null; }
}

function runLocal(r) {
  return new Promise(resolve => {
    const headers = { ...(r.headers || {}), 'x-relay-secret': SECRET, 'x-relay-user': Buffer.from(JSON.stringify(r.user || {})).toString('base64') };
    const body = Buffer.from(String(r.body || ''), 'base64'); if (body.length) headers['content-length'] = body.length;
    const q = http.request({ host: '127.0.0.1', port: innerPort, method: r.method || 'GET', path: String(r.path || '/'), headers, timeout: 18000 }, res => {
      const a = []; let n = 0;
      res.on('data', c => { n += c.length; if (n <= 8 * 1024 * 1024) a.push(c); });
      res.on('end', () => {
        const h = {}; for (const k of ['content-type', 'cache-control', 'location', 'etag', 'content-disposition', 'service-worker-allowed', 'content-security-policy']) if (res.headers[k]) h[k] = res.headers[k];
        resolve({ id: r.id, status: n > 8 * 1024 * 1024 ? 502 : res.statusCode, headers: h, body: Buffer.concat(a).toString('base64') });
      });
    });
    q.on('timeout', () => q.destroy(new Error('timeout')));
    q.on('error', e => resolve({ id: r.id, status: 502, headers: { 'content-type': 'application/json' }, body: Buffer.from(JSON.stringify({ error: e.message })).toString('base64') }));
    q.end(body);
  });
}

async function loop(get, version) {
  if (running) return; running = true; stopFlag = false;
  let backoff = 1000, first = true;
  while (!stopFlag) {
    const c = get(); if (!c || !c.key) break;
    try {
      const r = await fetch(c.url + '/relay/pull', { method: 'POST', headers: { authorization: 'Bearer ' + c.key, 'x-home-version': version, 'x-home-alert': c.alert ? '1' : '0', 'content-type': 'application/json', ...(first ? { 'x-first': '1' } : {}) }, body: '{}', signal: AbortSignal.timeout(40000) });
      if (r.status === 401) { lastErr = 'key'; break; }   // unlinked in the portal
      if (!r.ok) throw new Error('pull ' + r.status);
      const j = await r.json(); lastOk = Date.now(); lastErr = ''; backoff = 1000; first = false;
      for (const q of j.requests || []) runLocal(q).then(a => fetch(c.url + '/relay/push', { method: 'POST', headers: { authorization: 'Bearer ' + c.key, 'content-type': 'application/json' }, body: JSON.stringify({ answers: [a] }), signal: AbortSignal.timeout(30000) }).catch(e => { lastErr = e.message; }));
    } catch (e) {
      lastErr = e.message; await new Promise(r => setTimeout(r, backoff)); backoff = Math.min(backoff * 2, 60000);
    }
  }
  running = false;
}

async function link(url, code) {   // code: the 8-character portal code, or { email, pass, name } (sign in with the account, no code)
  const login = code && typeof code === 'object';
  const r = await fetch(url + (login ? '/relay/link-login' : '/relay/link'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(login ? code : { code }), signal: AbortSignal.timeout(15000) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'link'), { code: j.error || 'link' });
  lastOk = Date.now(); lastErr = '';   // the portal just answered
  return { url, house: j.house, name: j.name, key: j.key, at: Date.now() };
}
async function unlink(c) {
  stopFlag = true;
  if (c && c.key) await fetch(c.url + '/relay/bye', { method: 'POST', headers: { authorization: 'Bearer ' + c.key, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(10000) }).catch(() => {});
}
const status = () => ({ running, lastOk, lastErr, online: running && Date.now() - lastOk < 60000 });

module.exports = { startInner, relayUser, loop, link, unlink, status };
