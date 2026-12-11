// Driver: AVM FRITZ!DECT radiator thermostats (301, 302, Comet DECT and FRITZ!-compatible DECT thermostats) through the
// FRITZ!Box home automation HTTP interface (AHA), only on the home network. Login: FRITZ!Box user with the right
// "Smart Home". Device id = AIN. Also lists FRITZ!DECT plugs (200/210) and sensors (440) for the devices page.
'use strict';
const crypto = require('node:crypto');
const { req } = require('../things/http');
const tag = (x, n) => { const m = new RegExp(`<${n}(?:\\s[^>]*)?>([\\s\\S]*?)</${n}>`).exec(x); return m ? m[1] : null; };
const attr = (x, n) => { const m = new RegExp(`\\s${n}="([^"]*)"`).exec(x); return m ? m[1] : null; };
const unxml = s => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const T = v => { const n = Number(v); return n >= 16 && n <= 56 ? n / 2 : n === 254 ? 28 : null; };   // tsoll/tist steps of 0.5 °C; 254 = on (max), 253 = off
// FRITZ!OS 7.24+: PBKDF2 challenge "2$iter1$salt1$iter2$salt2"; older: MD5 over UTF-16LE
function answer(ch, pass) {
  if (ch.startsWith('2$')) {
    const [, i1, s1, i2, s2] = ch.split('$');
    const h1 = crypto.pbkdf2Sync(Buffer.from(pass, 'utf8'), Buffer.from(s1, 'hex'), Number(i1), 32, 'sha256');
    return `${s2}$${crypto.pbkdf2Sync(h1, Buffer.from(s2, 'hex'), Number(i2), 32, 'sha256').toString('hex')}`;
  }
  return `${ch}-${crypto.createHash('md5').update(Buffer.from(`${ch}-${pass}`.replace(/[^\x00-\xff]/g, '.'), 'utf16le')).digest('hex')}`;
}
function parse(xml) {
  const out = [];
  for (const m of xml.matchAll(/<device\s([^>]*)>([\s\S]*?)<\/device>/g)) {
    const a = ' ' + m[1], b = m[2]; const raw = unxml(attr(a, 'identifier') || ''); const ain = raw.replace(/\s/g, '');
    const d = { ain, raw, name: unxml(tag(b, 'name')) || ain, product: unxml(attr(a, 'productname')), present: tag(b, 'present') === '1' };
    const c = tag(b, 'temperature'); if (c) d.temp = Number(tag(c, 'celsius')) / 10;
    const h = tag(b, 'hkr');
    if (h) d.hkr = { tist: T(tag(h, 'tist')), tsoll: Number(tag(h, 'tsoll')), komfort: T(tag(h, 'komfort')), absenk: T(tag(h, 'absenk')), batt: tag(h, 'battery') != null ? Number(tag(h, 'battery')) : null,
      battLow: tag(h, 'batterylow') === '1', window: tag(h, 'windowopenactiv') === '1', boost: tag(h, 'boostactive') === '1', next: T(tag(tag(h, 'nextchange') || '', 'tchange')), lock: tag(h, 'lock') === '1' };
    const sw = tag(b, 'switch'); if (sw) d.sw = { on: tag(sw, 'state') === '1', lock: tag(sw, 'lock') === '1' };
    const pm = tag(b, 'powermeter'); if (pm) d.power = Number(tag(pm, 'power')) / 1000;
    const hu = tag(b, 'humidity'); if (hu) d.hum = Number(tag(hu, 'rel_humidity'));
    // DECT 350 window/door contact and HAN-FUN detectors: <alert><state>1</state> = open / triggered
    const al = tag(b, 'alert'); if (al != null) { const ut = Number(tag(tag(b, 'etsiunitinfo') || '', 'unittype')); d.alert = { on: tag(al, 'state') === '1', kind: ut === 516 ? 'motion' : ut === 518 ? 'leak' : ut === 514 || ut === 515 || /350/.test(d.product || '') ? 'contact' : null }; }
    // DECT 500 and other bulbs: <simpleonoff> + <levelcontrol>
    const so = tag(b, 'simpleonoff'); if (so && !d.sw) { const lv = tag(b, 'levelcontrol'); d.light = { on: tag(so, 'state') === '1', level: lv ? Number(tag(lv, 'levelpercentage')) : null }; }
    const bt = tag(b, 'battery'); if (bt != null && !h) d.batt = Number(bt);
    out.push(d);
  }
  return out;
}
function create(cfg) {
  const base = String(cfg.url || 'http://fritz.box').replace(/\/+$/, ''); let sid = null; let cache = null;
  async function login() {
    const x = (await req(base + '/login_sid.lua?version=2', { timeout: 8000 })).buf.toString();
    if (!/<SessionInfo>/.test(x)) throw new Error('no FRITZ!Box');
    const block = Number(tag(x, 'BlockTime') || 0); if (block > 0) throw new Error('blocked ' + block + ' s');
    const user = cfg.user || (/<User last="1">([^<]*)<\/User>/.exec(x) || [])[1] || '';
    const body = new URLSearchParams({ username: user, response: answer(tag(x, 'Challenge'), cfg.pass || '') }).toString();
    const y = (await req(base + '/login_sid.lua?version=2', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body, timeout: 8000 })).buf.toString();
    const s = tag(y, 'SID'); if (!s || /^0+$/.test(s)) throw new Error('login');
    if (/<Rights>/.test(y) && !/HomeAuto/.test(y)) throw new Error('rights');   // user without the Smart Home right
    sid = s;
  }
  async function cmd(q) {
    for (let i = 0; i < 2; i++) {
      if (!sid) await login();
      const r = await req(`${base}/webservices/homeautoswitch.lua?${q}&sid=${sid}`, { timeout: 8000 });
      if (r.status === 403 || r.status === 401) { sid = null; continue; }
      if (r.status !== 200) throw new Error('HTTP ' + r.status);
      return r.buf.toString();
    }
    throw new Error('login');
  }
  async function list() { const d = parse(await cmd('switchcmd=getdevicelistinfos')); cache = { at: Date.now(), d }; return d; }
  const fresh = async () => cache && Date.now() - cache.at < 5000 ? cache.d : list();
  const enc = encodeURIComponent;
  const rawOf = async id => { const x = (await fresh()).find(y => y.ain === id); if (!x) throw new Error('unknown aid'); return x.raw; };   // the box wants the AIN as it gives it (with the space)
  return {
    name: 'fritz',
    async status() {
      const d = await list(); const zones = d.filter(x => x.hkr).map(x => {
        const h = x.hkr; const off = h.tsoll === 253;
        return { aid: x.ain, name: x.name, temp: x.temp ?? h.tist, target: off ? null : T(h.tsoll), mode: off ? 0 : 3, heating: !off && h.tist != null && T(h.tsoll) != null && h.tist < T(h.tsoll) - 0.2 ? 1 : 0,
          humidity: x.hum ?? null, batteryLow: h.battLow ? 1 : 0, battery: h.batt, window: h.window, offline: !x.present };
      });
      return { paired: true, at: Date.now(), zones };
    },
    // target in 0.5 °C steps (8-28); mode 0 = off; mode 3 = back to the FRITZ!Box schedule (the temperature of the current period)
    async set(ain, target, mode) {
      let p;
      if (Number(mode) === 0) p = 253;
      else if (Number(mode) === 3 && target == null) { const x = (await fresh()).find(y => y.ain === ain); if (!x || !x.hkr) throw new Error('unknown aid'); const h = x.hkr; const now = h.next === h.absenk ? h.komfort : h.absenk; p = Math.round((now ?? 20) * 2); }
      else p = Math.round(Math.max(8, Math.min(28, Number(target))) * 2);
      await cmd(`switchcmd=sethkrtsoll&ain=${enc(await rawOf(ain))}&param=${p}`); cache = null; return { ok: true };
    },
    async discover() { return (await list()).filter(x => x.hkr).map(x => ({ id: x.ain, name: x.name, model: x.product, paired: true, category: 9 })); },
    async pair() { await login(); return { ok: true }; },
    async unpair() { return { ok: true }; },
    async test() { await login(); const d = await list(); return { thermostats: d.filter(x => x.hkr).length, plugs: d.filter(x => x.sw).length, devices: d.length }; },
    // plugs and other sensors for the devices page (same item format as HomeKit accessories)
    async things() {
      const out = [];
      for (const x of await fresh()) {
        if (x.sw) out.push({ key: x.ain, kind: 'outlet', name: x.name, values: { on: x.sw.on, power: x.power ?? null }, writable: x.sw.lock ? [] : ['on'], range: {} });
        else if (x.light) out.push({ key: x.ain, kind: 'light', name: x.name, values: { on: x.light.on, brightness: x.light.level, reachable: x.present }, writable: x.light.level != null ? ['on', 'brightness'] : ['on'], range: { brightness: [0, 100, 1] } });
        else if (x.alert && x.alert.kind) { const v = { battery: x.batt ?? null }; if (x.alert.kind === 'contact') v.contact = x.alert.on ? 1 : 0; else if (x.alert.kind === 'motion') v.motion = x.alert.on; else v.leak = x.alert.on; out.push({ key: x.ain, kind: x.alert.kind, name: x.name, values: v, writable: [], range: {} }); }
        else if (!x.hkr && x.temp != null) { out.push({ key: x.ain + ':t', kind: 'temp', name: x.name, values: { temp: x.temp }, writable: [], range: {} }); if (x.hum != null) out.push({ key: x.ain + ':h', kind: 'hum', name: x.name, values: { hum: x.hum }, writable: [], range: {} }); }
      }
      return out;
    },
    async thing(ain, prop, value) {
      if (!/^[\w-]{4,30}$/.test(ain)) throw new Error('not writable');
      const x = (await fresh()).find(y => y.ain === ain); const a = enc(await rawOf(ain));
      if (x && x.light) {
        if (prop === 'on') await cmd(`switchcmd=setsimpleonoff&onoff=${value ? 1 : 0}&ain=${a}`);
        else if (prop === 'brightness') { const l = Math.max(0, Math.min(100, Math.round(Number(value)))); await cmd(l > 0 ? `switchcmd=setlevelpercentage&level=${l}&ain=${a}` : `switchcmd=setsimpleonoff&onoff=0&ain=${a}`); if (l > 0) await cmd(`switchcmd=setsimpleonoff&onoff=1&ain=${a}`); }
        else throw new Error('not writable');
      } else if (prop === 'on') await cmd(`switchcmd=${value ? 'setswitchon' : 'setswitchoff'}&ain=${a}`);
      else throw new Error('not writable');
      cache = null;
    },
  };
}
module.exports = { create, parse, answer };
