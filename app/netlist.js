'use strict';
// Every device on the home Wi-Fi (from the presence scan, table netdev), what it is and whether Home can control it.
// Local HTTP fingerprints, nothing leaves the house: Shelly /shelly, Tasmota /cm?cmnd=Status, WLED /json/info, Hue /api/config.
const fp = new Map();   // ip -> { kind, name, at }
async function getJson(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(1500), redirect: 'manual' }); if (!r.ok) throw new Error(String(r.status));
  const t = await r.text(); if (t.length > 200000) throw new Error('big'); return JSON.parse(t);
}
async function probe(ip) {
  if (process.env.HOSTED === '1') return { kind: null, name: '', at: Date.now() };
  const c = fp.get(ip); if (c && Date.now() - c.at < 3600000) return c;
  let res = { kind: null, name: '', at: Date.now() };
  const tries = [
    async () => { const j = await getJson(`http://${ip}/shelly`); if (j && (j.type || j.app || j.gen || j.mac)) return { kind: 'shelly', name: j.name || j.id || j.type || '' }; },
    async () => { const j = await getJson(`http://${ip}/json/info`); if (j && j.ver && j.leds) return { kind: 'wled', name: j.name || '' }; },
    async () => { const j = await getJson(`http://${ip}/api/v2/robot`); if (j && j.modelName && j.implementation) return { kind: 'valetudo', name: [j.manufacturer, j.modelName].filter(Boolean).join(' ') }; },
    async () => { const j = await getJson(`http://${ip}/api/config`); if (j && j.bridgeid) return { kind: 'hue', name: j.name || 'Hue Bridge' }; },
    async () => { const j = await getJson(`http://${ip}/cm?cmnd=Status`); if (j && j.Status) return { kind: 'tasmota', name: j.Status.DeviceName || (j.Status.FriendlyName || [])[0] || '' }; },
  ];
  const found = await Promise.all(tries.map(f => f().catch(() => null)));
  const hit = found.find(Boolean); if (hit) res = { ...hit, at: Date.now() };
  fp.set(ip, res); return res;
}
// rough type for the rest, from maker and name
function guess(d, looksLikePhone) {
  const s = `${d.host} ${d.vendor}`.toLowerCase();
  if (/dishwasher|washer|dryer|oven|fridge|kuehlschrank|miele|siemens|aeg|home-?connect/.test(s)) return 'appliance';
  if (/tapo|camera|kamera|reolink|ring-|^c5\d\dd?\b|^c[12]\d\d\b/.test(s)) return 'camera';
  if (/^hp[0-9a-f]{6}/.test(s)) return 'printer';
  if (/\.1$/.test(d.ip) && !d.vendor) return 'router';
  if (/fritz|avm|router|repeater|speedport|tp-link|netgear|ubiquiti|unifi/.test(s)) return 'router';
  if (/printer|drucker|epson|brother|canon|hewlett|\bhp\b|kyocera/.test(s)) return 'printer';
  if (/tv|fernseher|lg electronics|sony|philips tv|roku|chromecast|fire-?tv|apple-?tv|tizen|webos/.test(s)) return 'tv';
  if (/sonos|echo|alexa|amazon|homepod|google-?home|nest/.test(s)) return 'speaker';
  if (/tado|netatmo|eve|sensibo|ecobee|bosch|homematic/.test(s)) return 'heating';
  if (/iphone|ipad|android|galaxy|pixel|handy|phone/.test(s)) return 'phone';
  if (/raspberry|\bnas\b|synology|qnap|desktop|laptop|macbook|imac|-pc|\bpc\b|windows|ubuntu|intel|dell|lenovo|asus|msi/.test(s)) return 'computer';
  if (/shelly|tasmota|esp|espressif|tuya|sonoff|hue|wled|valetudo|roborock|dreame|camera|kamera|tapo|ring|reolink/.test(s)) return 'smart';
  if (looksLikePhone(d)) return 'phone';
  return 'other';
}
// when the device does not answer the HTTP probe (asleep, other port), its name or maker still tells
const byName = d => { const s = `${d.host} ${d.vendor}`.toLowerCase(); return /shelly/.test(s) ? 'shelly' : /tasmota/.test(s) ? 'tasmota' : /wled/.test(s) ? 'wled' : /valetudo/.test(s) ? 'valetudo' : /hue|philips lighting|signify/.test(s) ? 'hue' : null; };
async function list({ rows, things, phones, names, looksLikePhone }) {
  if (process.env.HOSTED === '1') return [];   // hosted on our server: there is no home network to show
  const recent = rows.filter(d => Date.now() - d.last_seen < 86400000);
  const queue = [...recent]; const out = [];
  await Promise.all(Array.from({ length: 12 }, async () => { for (let d; (d = queue.shift());) { const f = await probe(d.ip).catch(() => ({ kind: null })); out.push({ d, f }); } }));
  return out.map(({ d, f }) => {
    const th = things.find(x => { try { return new URL(JSON.parse(x.cfg || '{}').url || 'http://x').hostname === d.ip; } catch { return false; } });
    const ph = phones.find(p => p.mac === d.mac);
    return { mac: d.mac, ip: d.ip, host: d.host, vendor: d.vendor, name: names[d.mac] || (ph && ph.name) || f.name || d.host || d.vendor || d.ip,
      kind: f.kind || byName(d), type: f.kind || byName(d) ? 'smart' : guess(d, looksLikePhone), online: Date.now() - d.last_seen < 15 * 60000, lastSeen: d.last_seen,
      isNew: Date.now() - d.first_seen < 86400000, inHome: !!th, thing: th ? th.id : null, phone: !!ph };
  }).sort((a, b) => (b.kind ? 1 : 0) - (a.kind ? 1 : 0) || (a.inHome ? 1 : 0) - (b.inHome ? 1 : 0) || String(a.name).localeCompare(String(b.name)));
}
// "not supported yet" report: what the device shows on the network, without anything personal (no IP, MAC, host name)
const PORTS = [[80, 'http'], [443, 'https'], [8080, 'http-alt'], [8081, 'http-alt'], [8443, 'https-alt'], [1883, 'mqtt'], [8883, 'mqtts'], [554, 'rtsp'], [5000, 'upnp/api'],
  [6668, 'tuya'], [55443, 'yeelight'], [9999, 'tp-link kasa'], [4387, 'lifx?'], [5683, 'coap'], [8008, 'cast'], [8009, 'cast'], [1400, 'sonos'], [3232, 'esphome-ota'], [6053, 'esphome-api'], [7000, 'airplay'], [8060, 'roku']];
function portOpen(ip, port) {
  return new Promise(ok => { const so = require('node:net').connect({ host: ip, port, timeout: 800 }); const end = v => { so.destroy(); ok(v); }; so.on('connect', () => end(true)); so.on('timeout', () => end(false)); so.on('error', () => end(false)); });
}
const scrub = (t, d) => String(t || '').replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, '<ip>').replace(/\b([0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, '<mac>').split(d.host || '\u0000').join('<name>').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
async function fingerprint(d) {
  if (process.env.HOSTED === '1') return null;
  const open = []; for (let i = 0; i < PORTS.length; i += 7) { const part = PORTS.slice(i, i + 7); const r = await Promise.all(part.map(([pt]) => portOpen(d.ip, pt))); part.forEach(([pt, n], j) => { if (r[j]) open.push(pt + ' ' + n); }); }
  let http = null;
  for (const proto of ['http', 'https']) {
    if (!open.some(x => x.startsWith(proto === 'http' ? '80 ' : '443 '))) continue;
    try {
      const r = await fetch(`${proto}://${d.ip}/`, { signal: AbortSignal.timeout(2500), redirect: 'manual' });
      const body = (await r.text()).slice(0, 20000); const title = (/<title[^>]*>([^<]*)/i.exec(body) || [])[1];
      http = { status: r.status, server: scrub(r.headers.get('server'), d), title: scrub(title, d), redirect: r.headers.get('location') ? scrub(new URL(r.headers.get('location'), 'http://x').pathname, d) : '' }; break;
    } catch {}
  }
  return { vendor: d.vendor || '', type: d.type || '', ports: open, http };
}
module.exports = { list, probe, guess, fingerprint };
