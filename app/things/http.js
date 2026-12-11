'use strict';
// fetch for devices in the home network: timeout, Basic and Digest authentication (most IP cameras use Digest)
const crypto = require('node:crypto');
const { assertPublic } = require('../netguard');
const md5 = s => crypto.createHash('md5').update(s).digest('hex');
let nc = 0;
async function req(url, { user, pass, timeout = 8000, method = 'GET', headers = {}, body, stream = false } = {}) {
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) throw new Error('only http/https');
  await assertPublic(u.href);   // hosted Home: never our own network
  if (u.username && !user) { user = decodeURIComponent(u.username); pass = decodeURIComponent(u.password); }
  u.username = ''; u.password = '';
  const go = async h => {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), timeout);
    try { const r = await fetch(u, { method, headers: { ...headers, ...h }, body, signal: ac.signal, redirect: 'manual' }); if (!stream) { const buf = Buffer.from(await r.arrayBuffer()); clearTimeout(tm); return { status: r.status, headers: r.headers, buf }; } clearTimeout(tm); return { status: r.status, headers: r.headers, res: r, abort: () => ac.abort() }; }
    catch (e) { clearTimeout(tm); throw new Error(e.name === 'AbortError' ? 'timeout' : (e.cause && e.cause.code) || e.message); }
  };
  let r = await go(user ? {} : {});
  if (r.status !== 401 || !user) return r;
  const wa = r.headers.get('www-authenticate') || '';
  if (r.res) r.abort();
  if (/^basic/i.test(wa)) return go({ Authorization: 'Basic ' + Buffer.from(`${user}:${pass || ''}`).toString('base64') });
  const f = k => { const m = wa.match(new RegExp(k + '="?([^",]+)"?', 'i')); return m ? m[1] : ''; };
  const realm = f('realm'), nonce = f('nonce'), opaque = f('opaque'), qop = /auth/.test(f('qop')) ? 'auth' : '';
  const path = u.pathname + u.search; const n = (++nc).toString(16).padStart(8, '0'); const cn = crypto.randomBytes(8).toString('hex');
  const ha1 = md5(`${user}:${realm}:${pass || ''}`), ha2 = md5(`${method}:${path}`);
  const resp = qop ? md5(`${ha1}:${nonce}:${n}:${cn}:${qop}:${ha2}`) : md5(`${ha1}:${nonce}:${ha2}`);
  return go({ Authorization: `Digest username="${user}", realm="${realm}", nonce="${nonce}", uri="${path}", response="${resp}"${qop ? `, qop=${qop}, nc=${n}, cnonce="${cn}"` : ''}${opaque ? `, opaque="${opaque}"` : ''}, algorithm=MD5` });
}
module.exports = { req };
