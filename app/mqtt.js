// Minimal MQTT 3.1.1 client (QoS 0, no dependencies): connect, subscribe, publish, keep-alive, auto-reconnect.
// Enough to talk to a local Mosquitto that zigbee2mqtt uses.
'use strict';
const net = require('node:net');
const { EventEmitter } = require('node:events');

const str = s => { const b = Buffer.from(s, 'utf8'); const l = Buffer.alloc(2); l.writeUInt16BE(b.length); return Buffer.concat([l, b]); };
function varLen(n) { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return Buffer.from(o); }
const packet = (type, flags, body) => Buffer.concat([Buffer.from([(type << 4) | flags]), varLen(body.length), body]);

function connectPacket({ clientId, username, password, keepalive }) {
  let flags = 0x02;   // clean session
  const payload = [str(clientId)];
  if (username) { flags |= 0x80; payload.push(str(username)); }
  if (password) { flags |= 0x40; payload.push(str(password)); }
  const ka = Buffer.alloc(2); ka.writeUInt16BE(keepalive);
  return packet(1, 0, Buffer.concat([str('MQTT'), Buffer.from([4, flags]), ka, ...payload]));
}
function publishPacket(topic, message, retain) { return packet(3, retain ? 1 : 0, Buffer.concat([str(topic), Buffer.from(message)])); }
function subscribePacket(id, topics) {
  const pid = Buffer.alloc(2); pid.writeUInt16BE(id);
  return packet(8, 2, Buffer.concat([pid, ...topics.map(t => Buffer.concat([str(t), Buffer.from([0])]))]));
}
// split a byte stream into complete packets; returns [packets, rest]
function parse(buf) {
  const out = []; let i = 0;
  while (i + 2 <= buf.length) {
    let mult = 1, len = 0, j = i + 1, b;
    do { if (j >= buf.length) return [out, buf.subarray(i)]; b = buf[j++]; len += (b & 127) * mult; mult *= 128; } while (b & 128 && mult <= 2097152);
    if (j + len > buf.length) break;
    const type = buf[i] >> 4, flags = buf[i] & 15, body = buf.subarray(j, j + len);
    if (type === 3) {
      const tl = body.readUInt16BE(0); const topic = body.subarray(2, 2 + tl).toString('utf8');
      const off = 2 + tl + (((flags >> 1) & 3) ? 2 : 0);
      out.push({ type, topic, payload: body.subarray(off), retain: !!(flags & 1) });
    } else out.push({ type, flags, body });
    i = j + len;
  }
  return [out, buf.subarray(i)];
}
// "zigbee2mqtt/+" matches "zigbee2mqtt/Bad", "a/#" matches everything below a/
function matches(filter, topic) {
  const f = filter.split('/'), t = topic.split('/');
  for (let i = 0; i < f.length; i++) { if (f[i] === '#') return true; if (i >= t.length || (f[i] !== '+' && f[i] !== t[i])) return false; }
  return f.length === t.length;
}

function connect(url, opts = {}) {
  const u = new URL(url);
  const ev = new EventEmitter();
  const subs = new Set(); let sock = null, rest = Buffer.alloc(0), ping = null, pid = 1, closed = false, retry = 1000;
  const state = { connected: false, error: null };
  function open() {
    sock = net.connect(Number(u.port) || 1883, u.hostname);
    sock.setNoDelay(true);
    sock.on('connect', () => sock.write(connectPacket({ clientId: opts.clientId || 'home-local-' + process.pid, username: decodeURIComponent(u.username || ''), password: decodeURIComponent(u.password || ''), keepalive: 60 })));
    sock.on('data', d => {
      const [pk, r] = parse(Buffer.concat([rest, d])); rest = r;
      for (const p of pk) {
        if (p.type === 2) {   // CONNACK
          const rc = p.body[1];
          if (rc !== 0) { state.error = 'MQTT refused (' + rc + (rc === 5 || rc === 4 ? ': user/password' : '') + ')'; sock.destroy(); continue; }
          state.connected = true; state.error = null; retry = 1000;
          if (subs.size) sock.write(subscribePacket(pid++ & 0xffff || 1, [...subs]));
          clearInterval(ping); ping = setInterval(() => sock && sock.write(Buffer.from([0xc0, 0])), 30000);
          ev.emit('connect');
        } else if (p.type === 3) ev.emit('message', p.topic, p.payload, p.retain);
      }
    });
    sock.on('error', e => { state.error = e.code === 'ECONNREFUSED' ? 'MQTT broker not reachable (' + u.host + ')' : e.message; });
    sock.on('close', () => {
      state.connected = false; clearInterval(ping); rest = Buffer.alloc(0);
      ev.emit('close');
      if (!closed) { setTimeout(open, retry); retry = Math.min(retry * 2, 30000); }
    });
  }
  open();
  return Object.assign(ev, {
    state,
    subscribe(t) { subs.add(t); if (state.connected) sock.write(subscribePacket(pid++ & 0xffff || 1, [t])); },
    publish(t, msg, retain) { if (!state.connected) throw new Error(state.error || 'MQTT not connected'); sock.write(publishPacket(t, typeof msg === 'string' ? msg : JSON.stringify(msg), retain)); },
    end() { closed = true; clearInterval(ping); if (sock) { try { sock.write(Buffer.from([0xe0, 0])); } catch {} sock.end(); } },
  });
}
module.exports = { connect, parse, matches, publishPacket, connectPacket, subscribePacket };
