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
module.exports = { list, probe, guess };
