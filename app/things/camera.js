'use strict';
// IP camera: still picture and live view, always through this server (the camera never has to be reachable from outside).
//   snapshot  any camera with a JPEG URL (Reolink, Hikvision, Dahua, Axis, Foscam, Amcrest, Instar, ...)
//   go2rtc    any RTSP/ONVIF/Tapo/Ring camera via a go2rtc server (base URL + stream name)
//   mjpeg     camera that offers an MJPEG stream URL (still picture = first frame)
const { req } = require('./http');
const label = { de: 'Kamera', en: 'Camera', ro: 'Camera' };
const fields = [
  { k: 'mode', type: 'select', options: ['snapshot', 'go2rtc', 'mjpeg'], def: 'snapshot' },
  { k: 'url', type: 'url', req: true },
  { k: 'stream', type: 'text', when: { mode: 'go2rtc' } },
  { k: 'user', type: 'text' },
  { k: 'pass', type: 'password', secret: true },
];
const isJpeg = b => b && b.length > 3 && b[0] === 0xff && b[1] === 0xd8;
const base = u => String(u || '').replace(/\/+$/, '');
const auth = c => ({ user: c.user || undefined, pass: c.pass || undefined });
function stillUrl(c) { return c.mode === 'go2rtc' ? `${base(c.url)}/api/frame.jpeg?src=${encodeURIComponent(c.stream || '')}` : c.url; }
// go2rtc gives MJPEG only for streams with a transcoding source, so it gets fast still pictures instead (works for every stream)
function liveUrl(c) { return c.mode === 'mjpeg' ? c.url : null; }
// first JPEG frame of an MJPEG stream
async function firstFrame(c) {
  const r = await req(c.url, { ...auth(c), stream: true, timeout: 10000 });
  if (r.status !== 200) { r.abort && r.abort(); throw new Error('HTTP ' + r.status); }
  const rd = r.res.body.getReader(); let buf = Buffer.alloc(0);
  try {
    while (buf.length < 4e6) {
      const { value, done } = await rd.read(); if (done) break; buf = Buffer.concat([buf, Buffer.from(value)]);
      const s = buf.indexOf(Buffer.from([0xff, 0xd8])); const e = s >= 0 ? buf.indexOf(Buffer.from([0xff, 0xd9]), s + 2) : -1;
      if (e > 0) return buf.subarray(s, e + 2);
    }
  } finally { r.abort(); }
  throw new Error('no picture');
}
async function snap(c) {
  if (c.mode === 'demo') return { type: 'image/svg+xml', buf: Buffer.from(demoSvg()) };
  const buf = c.mode === 'mjpeg' ? await firstFrame(c) : await (async () => { const r = await req(stillUrl(c), { ...auth(c), timeout: 10000 }); if (r.status === 401) throw new Error('login'); if (r.status === 404 && c.mode === 'go2rtc') throw new Error('stream'); if (r.status !== 200) throw new Error('HTTP ' + r.status); return r.buf; })();
  if (!isJpeg(buf)) throw new Error('not a picture');
  return { type: 'image/jpeg', buf };
}
// live: pipe the MJPEG stream to the browser (closes with the browser, at the latest after maxMs)
async function live(c, res, maxMs = 5 * 60000) {
  const u = liveUrl(c); if (!u) return false;
  const r = await req(u, { ...auth(c), stream: true, timeout: maxMs });
  if (r.status !== 200) { r.abort(); throw new Error('HTTP ' + r.status); }
  res.writeHead(200, { 'Content-Type': r.headers.get('content-type') || 'multipart/x-mixed-replace', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  const stop = () => { try { r.abort(); } catch {} try { res.end(); } catch {} };
  res.on('close', stop); setTimeout(stop, maxMs).unref();
  const rd = r.res.body.getReader();
  (async () => { try { for (;;) { const { value, done } = await rd.read(); if (done) break; if (!res.write(Buffer.from(value))) await new Promise(ok => res.once('drain', ok)); } } catch {} stop(); })();
  return true;
}
// background check every few minutes: must not wake a battery camera, so go2rtc is only asked whether the stream exists
async function check(c) {
  if (c.mode !== 'go2rtc') return poll(c);
  const r = await req(`${base(c.url)}/api/streams`, { ...auth(c), timeout: 6000 });
  if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  let j; try { j = JSON.parse(r.buf.toString()); } catch { throw new Error('not go2rtc'); }
  if (!j || !Object.prototype.hasOwnProperty.call(j, c.stream || '')) throw new Error('stream');
  return { ok: true, live: false };
}
async function poll(c) { const s = await snap(c); return { ok: true, size: s.buf.length, live: !!liveUrl(c) }; }
function demoSvg() {
  const d = new Date(); const tm = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); const day = d.getHours() >= 7 && d.getHours() < 17;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"><rect width="640" height="360" fill="${day ? '#bfe3fb' : '#1e2a44'}"/><rect y="230" width="640" height="130" fill="${day ? '#7fbf6a' : '#2f4a35'}"/><rect x="380" y="130" width="190" height="130" fill="${day ? '#f3e2c7' : '#5b5346'}"/><path d="M365 135 475 70 585 135z" fill="#b5523b"/><rect x="455" y="190" width="40" height="70" fill="#6b4a2f"/><rect x="400" y="160" width="40" height="34" fill="${day ? '#9fd0f0' : '#ffd27a'}"/><circle cx="120" cy="${day ? 80 : 70}" r="32" fill="${day ? '#ffd45a' : '#f4f1e1'}"/><rect x="90" y="200" width="14" height="60" fill="#6b4a2f"/><circle cx="97" cy="185" r="40" fill="${day ? '#4f9a4a' : '#24402a'}"/><text x="16" y="342" font-family="sans-serif" font-size="20" fill="#fff" stroke="#000" stroke-width=".6">Garten · ${tm}</text></svg>`;
}
module.exports = { kind: 'camera', label, fields, snap, live, poll, check, liveUrl };
