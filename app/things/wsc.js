'use strict';
// Minimal WebSocket client (RFC 6455) for TVs in the home network: text frames, client masking, ping/pong, ws:// and
// wss:// (TVs use self-signed certificates, so wss does not check them). Home keeps no npm dependencies.
const net = require('node:net');
const tls = require('node:tls');
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
function connect(url, { timeout = 6000, headers = {} } = {}) {
  const u = new URL(url); const secure = u.protocol === 'wss:'; const port = Number(u.port) || (secure ? 443 : 80);
  const ev = new EventEmitter(); const key = crypto.randomBytes(16).toString('base64');
  const sock = secure ? tls.connect({ host: u.hostname, port, rejectUnauthorized: false, servername: net.isIP(u.hostname) ? undefined : u.hostname }) : net.connect({ host: u.hostname, port });
  let buf = Buffer.alloc(0), open = false, closed = false;
  const tm = setTimeout(() => { if (!open) fail(new Error('timeout')); }, timeout);
  const fail = e => { if (closed) return; closed = true; clearTimeout(tm); sock.destroy(); ev.emit(open ? 'close' : 'error', e); };
  sock.on('error', e => fail(e)); sock.on('close', () => { if (!closed) { closed = true; clearTimeout(tm); ev.emit(open ? 'close' : 'error', new Error('closed')); } });
  sock.once(secure ? 'secureConnect' : 'connect', () => {
    sock.write(`GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\n${Object.entries(headers).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`);
  });
  function frame(op, data) {
    const p = Buffer.isBuffer(data) ? data : Buffer.from(String(data)); const m = crypto.randomBytes(4); const n = p.length;
    const h = n < 126 ? Buffer.from([0x80 | op, 0x80 | n]) : n < 65536 ? Buffer.from([0x80 | op, 0x80 | 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 0x80 | 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })();
    const x = Buffer.alloc(n); for (let i = 0; i < n; i++) x[i] = p[i] ^ m[i & 3];
    return Buffer.concat([h, m, x]);
  }
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    if (!open) {
      const e = buf.indexOf('\r\n\r\n'); if (e < 0) return;
      const head = buf.subarray(0, e).toString(); buf = buf.subarray(e + 4);
      const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
      if (!/^HTTP\/1\.1 101/.test(head) || !new RegExp('sec-websocket-accept: *' + acc.replace(/[+/=]/g, '\\$&'), 'i').test(head)) return fail(new Error('no websocket'));
      open = true; clearTimeout(tm); ev.emit('open');
    }
    while (buf.length >= 2) {
      const op = buf[0] & 15; let n = buf[1] & 127, o = 2; if (buf[1] & 128) return fail(new Error('masked'));
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; }
      if (buf.length < o + n) return; const p = buf.subarray(o, o + n); buf = buf.subarray(o + n);
      if (op === 1 || op === 2 || op === 0) ev.emit('message', op === 2 ? p : p.toString());
      else if (op === 9) sock.write(frame(10, p)); else if (op === 8) { try { sock.write(frame(8, Buffer.alloc(0))); } catch {} fail(new Error('closed')); }
    }
  });
  ev.send = s => { if (!closed) sock.write(frame(1, s)); };
  ev.close = () => { if (!closed) { try { sock.write(frame(8, Buffer.alloc(0))); } catch {} closed = true; clearTimeout(tm); sock.end(); } };
  return ev;
}
// one exchange: open, send what `talk` wants, resolve with what it returns (it gets every message), close
function session(url, talk, { timeout = 8000, headers } = {}) {
  return new Promise((ok, no) => {
    const ws = connect(url, { timeout, headers }); let done = false;
    const end = (e, v) => { if (done) return; done = true; clearTimeout(tm); ws.close(); e ? no(e) : ok(v); };
    const tm = setTimeout(() => end(new Error('timeout')), timeout);
    ws.on('error', e => end(new Error(e.message === 'timeout' ? 'timeout' : 'no answer')));
    ws.on('close', () => end(new Error('closed')));
    const ctl = talk(ws, v => end(null, v), e => end(e));
    ws.on('open', () => ctl.open && ctl.open()); ws.on('message', m => ctl.message && ctl.message(m));
  });
}
module.exports = { connect, session };
