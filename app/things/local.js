'use strict';
// Devices with an open local HTTP API, no cloud, no bridge app. Each module returns the same items as the
// HomeKit side ({key, kind, name, values, writable, range}), so the app shows and switches them the same way.
//   shelly   Shelly Gen1 (/status, /relay) and Gen2/3/4 Plus/Pro (JSON-RPC /rpc), relays, dimmers, covers, H&T
//   hue      Philips Hue bridge (local API, key made by pressing the bridge button), lights and sensors
//   tasmota  any plug/relay/bulb with Tasmota firmware (/cm commands), power meter and sensors
//   wled     WLED LED strips (/json)
const { req } = require('./http');
const base = u => String(u || '').replace(/\/+$/, '');
const auth = c => ({ user: c.user || undefined, pass: c.pass || undefined });
async function getJson(url, c, opt = {}) {
  const r = await req(url, { ...auth(c), timeout: 6000, ...opt });
  if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  try { return JSON.parse(r.buf.toString()); } catch { throw new Error('no answer'); }
}
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : null;
const pct = { brightness: [0, 100, 1] };

// Shelly status -> items (shared by the local API and Shelly Cloud). Gen2+: status + config of Shelly.GetStatus/GetConfig;
// Gen1: /status + /settings.
function shellyGen2(st, cf, devName) {
  const out = []; cf = cf || {};
  const dev = devName || (cf.sys && cf.sys.device && cf.sys.device.name) || 'Shelly';
      for (const [k, v] of Object.entries(st)) {
        const [type, id] = k.split(':'); const name = (cf[k] && cf[k].name) || (id > 0 ? `${dev} ${Number(id) + 1}` : dev);
        if (type === 'switch') out.push({ key: k, kind: 'outlet', name, values: { on: !!v.output, power: num(v.apower), energy: v.aenergy ? num(v.aenergy.total) : null }, writable: ['on'], range: {} });
        else if (type === 'light') out.push({ key: k, kind: 'light', name, values: { on: !!v.output, brightness: num(v.brightness) }, writable: ['on', 'brightness'], range: pct });
        else if (type === 'cover') out.push({ key: k, kind: 'cover', name, values: { position: num(v.current_pos), targetPosition: num(v.target_pos ?? v.current_pos), power: num(v.apower) }, writable: ['targetPosition'], range: { targetPosition: [0, 100, 1] } });
        // Pro 3EM / Pro EM / EM Gen3 at the house connection: power drawn from the grid, negative = fed in (solar surplus)
        else if (type === 'em') out.push({ key: k, kind: 'meter', name, values: { power: num(v.total_act_power) }, writable: [], range: {} });
        else if (type === 'em1') out.push({ key: k, kind: 'meter', name, values: { power: num(v.act_power) }, writable: [], range: {} });
        else if (type === 'temperature') out.push({ key: k, kind: 'temp', name, values: { temp: num(v.tC) }, writable: [], range: {} });
        else if (type === 'humidity') out.push({ key: k, kind: 'hum', name, values: { hum: num(v.rh) }, writable: [], range: {} });
        else if (type === 'smoke') out.push({ key: k, kind: 'smoke', name, values: { smoke: !!v.alarm }, writable: [], range: {} });   // Plus Smoke
        else if (type === 'flood') out.push({ key: k, kind: 'leak', name, values: { leak: !!v.alarm }, writable: [], range: {} });     // Flood Gen4
      }
  return out;
}
function shellyGen1(st, se, devName) {
  const out = []; se = se || {};
  const dev = devName || se.name || (se.device && se.device.hostname) || 'Shelly';
      const nm = (arr, i) => (arr && arr[i] && arr[i].name) || (i > 0 ? `${dev} ${i + 1}` : dev);
      if (se.mode !== 'roller') (st.relays || []).forEach((r, i) => out.push({ key: 'relay:' + i, kind: 'outlet', name: nm(se.relays, i), values: { on: !!r.ison, power: num(((st.meters || st.emeters || [])[i] || {}).power) }, writable: ['on'], range: {} }));
      (st.lights || []).forEach((l, i) => out.push({ key: 'light:' + i, kind: 'light', name: nm(se.lights, i), values: { on: !!l.ison, brightness: num(l.brightness) }, writable: ['on', 'brightness'], range: pct }));
      (st.rollers || []).forEach((r, i) => out.push({ key: 'roller:' + i, kind: 'cover', name: nm(se.rollers, i), values: { position: num(r.current_pos), targetPosition: num(r.current_pos), power: num(r.power) }, writable: ['targetPosition'], range: { targetPosition: [0, 100, 1] } }));
      // Shelly 3EM / EM (Gen1): the phases together, negative = fed in
      if (Array.isArray(st.emeters) && st.emeters.length && !(st.relays || []).length) out.push({ key: 'emeters', kind: 'meter', name: dev, values: { power: num(st.emeters.reduce((a, e) => a + (Number(e.power) || 0), 0)) }, writable: [], range: {} });
      const bat = st.bat && st.bat.value != null ? num(st.bat.value) : null;
      if (st.sensor && st.sensor.state) out.push({ key: 'sensor', kind: 'contact', name: dev, values: { contact: st.sensor.state === 'open' ? 1 : 0, battery: bat }, writable: [], range: {} });   // Door/Window 1+2
      if (typeof st.flood === 'boolean') out.push({ key: 'flood', kind: 'leak', name: dev, values: { leak: st.flood, battery: bat }, writable: [], range: {} });
      // Shelly Gas: alarm_state none / mild / heavy (test = self-test, not an alarm)
      if (st.gas_sensor && st.gas_sensor.alarm_state) out.push({ key: 'gas', kind: 'gas', name: dev, values: { gas: ['mild', 'heavy'].includes(st.gas_sensor.alarm_state), ppm: st.concentration && st.concentration.is_valid !== false ? num(st.concentration.ppm) : null }, writable: [], range: {} });
      if (typeof st.smoke === 'boolean') out.push({ key: 'smoke', kind: 'smoke', name: dev, values: { smoke: st.smoke, battery: bat }, writable: [], range: {} });
      if (st.tmp && st.hum) { out.push({ key: 'tmp', kind: 'temp', name: dev, values: { temp: num(st.tmp.tC ?? st.tmp.value) }, writable: [], range: {} }); out.push({ key: 'hum', kind: 'hum', name: dev, values: { hum: num(st.hum.value) }, writable: [], range: {} }); }
  return out;
}

// ── Shelly ──
const shelly = {
  kind: 'shelly', label: { de: 'Shelly (Relais, Dimmer, Rollladen, Tür/Fenster, Rauch, Gas, Wasser)', en: 'Shelly (relay, dimmer, blind, door/window, smoke, gas, water)', ro: 'Shelly (releu, dimmer, jaluzea, usa/geam, fum, gaz, apa)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text' }, { k: 'pass', type: 'password', secret: true }],
  async gen(c) { const j = await getJson(base(c.url) + '/shelly', c); return j.gen >= 2 ? 2 : 1; },
  async items(c) {
    const b = base(c.url);
    if ((await this.gen(c)) >= 2) {
      const [st, cf] = await Promise.all([getJson(b + '/rpc/Shelly.GetStatus', c), getJson(b + '/rpc/Shelly.GetConfig', c).catch(() => ({}))]);
      return shellyGen2(st, cf);
    }
    const [st, se] = await Promise.all([getJson(b + '/status', c), getJson(b + '/settings', c).catch(() => ({}))]);
    return shellyGen1(st, se);
  },
  async act(c, key, prop, value) {
    const b = base(c.url); const [type, id] = String(key).split(':'); if (!/^\d+$/.test(id || '')) throw new Error('thing');
    if ((await this.gen(c)) >= 2) {
      let q;
      if (type === 'switch' && prop === 'on') q = `Switch.Set?id=${id}&on=${!!value}`;
      else if (type === 'light' && prop === 'on') q = `Light.Set?id=${id}&on=${!!value}`;
      else if (type === 'light' && prop === 'brightness') q = `Light.Set?id=${id}&on=${value > 0}&brightness=${Math.round(value)}`;
      else if (type === 'cover' && prop === 'targetPosition') q = `Cover.GoToPosition?id=${id}&pos=${Math.round(value)}`;
      else throw new Error('not writable');
      await getJson(`${b}/rpc/${q}`, c);
    } else {
      let q;
      if (type === 'relay' && prop === 'on') q = `relay/${id}?turn=${value ? 'on' : 'off'}`;
      else if (type === 'light' && prop === 'on') q = `light/${id}?turn=${value ? 'on' : 'off'}`;
      else if (type === 'light' && prop === 'brightness') q = `light/${id}?turn=${value > 0 ? 'on' : 'off'}&brightness=${Math.round(value)}`;
      else if (type === 'roller' && prop === 'targetPosition') q = `roller/${id}?go=to_pos&roller_pos=${Math.round(value)}`;
      else throw new Error('not writable');
      await getJson(`${b}/${q}`, c);
    }
  },
};

// ── Philips Hue bridge (local API v1, still served by every bridge) ──
const hue = {
  kind: 'hue', label: { de: 'Philips Hue Bridge', en: 'Philips Hue Bridge', ro: 'Philips Hue Bridge' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'key', type: 'password', secret: true }],
  // no key yet: ask the bridge for one (works for 30 s after pressing the round button on the bridge)
  async prepare(c) {
    if (c.key) return c;
    const r = await req(base(c.url) + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ devicetype: 'heizlokal#app' }), timeout: 6000 });
    let j; try { j = JSON.parse(r.buf.toString()); } catch { throw new Error('no answer'); }
    const ok = Array.isArray(j) && j[0] && j[0].success && j[0].success.username;
    if (!ok) throw new Error(Array.isArray(j) && j[0] && j[0].error && j[0].error.type === 101 ? 'link' : 'no answer');
    return { ...c, key: ok };
  },
  api(c) { if (!/^[\w-]{8,80}$/.test(c.key || '')) throw new Error('link'); return `${base(c.url)}/api/${c.key}`; },
  async items(c) {
    const a = this.api(c); const [lights, sensors] = await Promise.all([getJson(a + '/lights', {}), getJson(a + '/sensors', {}).catch(() => ({}))]);
    if (Array.isArray(lights)) throw new Error(lights[0] && lights[0].error && lights[0].error.type === 1 ? 'link' : 'no answer');
    const out = [];
    for (const [id, l] of Object.entries(lights)) {
      const dim = l.state && l.state.bri != null; const reach = !l.state || l.state.reachable !== false;
      out.push({ key: 'l' + id, kind: 'light', name: l.name || 'Hue ' + id, values: { on: !!(l.state && l.state.on), brightness: dim ? Math.round(l.state.bri / 2.54) : null, reachable: reach }, writable: dim ? ['on', 'brightness'] : ['on'], range: pct });
    }
    for (const [id, s] of Object.entries(sensors || {})) {
      if (s.type === 'ZLLTemperature' && s.state && s.state.temperature != null) out.push({ key: 's' + id, kind: 'temp', name: s.name, values: { temp: s.state.temperature / 100 }, writable: [], range: {} });
      else if (s.type === 'ZLLPresence' && s.state) out.push({ key: 's' + id, kind: 'motion', name: s.name, values: { motion: !!s.state.presence }, writable: [], range: {} });
      else if (s.type === 'ZLLLightLevel' && s.state && s.state.lightlevel != null) out.push({ key: 's' + id, kind: 'lux', name: s.name, values: { lux: Math.round(Math.pow(10, (s.state.lightlevel - 1) / 10000)) }, writable: [], range: {} });
    }
    return out;
  },
  async act(c, key, prop, value) {
    const m = /^l(\d+)$/.exec(String(key)); if (!m) throw new Error('not writable');
    let body; if (prop === 'on') body = { on: !!value }; else if (prop === 'brightness') body = value > 0 ? { on: true, bri: Math.max(1, Math.min(254, Math.round(value * 2.54))) } : { on: false }; else throw new Error('not writable');
    const r = await req(`${this.api(c)}/lights/${m[1]}/state`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeout: 6000 });
    const j = JSON.parse(r.buf.toString() || '[]'); const e = Array.isArray(j) && j.find(x => x.error); if (e) throw new Error(e.error.description || 'refused');
  },
};

// ── Tasmota ──
const tasmota = {
  kind: 'tasmota', label: { de: 'Tasmota (Steckdose, Relais, Lampe)', en: 'Tasmota (plug, relay, bulb)', ro: 'Tasmota (priza, releu, bec)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text' }, { k: 'pass', type: 'password', secret: true }],
  cmd(c, cmnd) { const q = new URLSearchParams({ cmnd }); if (c.pass) { q.set('user', c.user || 'admin'); q.set('password', c.pass); } return getJson(`${base(c.url)}/cm?${q}`, {}); },
  async items(c) {
    const j = await this.cmd(c, 'Status 0'); if (j.WARNING || j.Command === 'Error') throw new Error('login');
    const sts = j.StatusSTS || {}; const st = j.Status || {}; const sns = j.StatusSNS || {};
    const names = Array.isArray(st.FriendlyName) ? st.FriendlyName : [st.DeviceName || 'Tasmota'];
    const out = []; const keys = Object.keys(sts).filter(k => /^POWER\d*$/.test(k)).sort();
    const power = sns.ENERGY ? num(sns.ENERGY.Power) : null;
    keys.forEach((k, i) => {
      const dim = sts.Dimmer != null && i === 0;
      out.push({ key: k, kind: dim ? 'light' : 'outlet', name: names[i] || `${names[0]} ${i + 1}`, values: { on: sts[k] === 'ON', brightness: dim ? num(sts.Dimmer) : null, power: i === 0 ? power : null }, writable: dim ? ['on', 'brightness'] : ['on'], range: pct });
    });
    // reading head on the electricity meter (Tasmota SML script): current power, negative = fed in
    for (const [s0, v] of Object.entries(sns)) { if (!v || typeof v !== 'object' || s0 === 'ENERGY') continue; const pk = Object.keys(v).find(k => /^(Power_curr|power_curr|Power_cur|16_7_0|Leistung|Power)$/.test(k)); if (pk && Number.isFinite(Number(v[pk])) && !keys.length) out.push({ key: 'sml:' + s0, kind: 'meter', name: `${names[0]} ${s0}`, values: { power: num(v[pk]) }, writable: [], range: {} }); }
    for (const [s, v] of Object.entries(sns)) {
      if (!v || typeof v !== 'object' || s === 'ENERGY') continue;
      if (v.Temperature != null) out.push({ key: s + ':t', kind: 'temp', name: `${names[0]} ${s}`, values: { temp: num(v.Temperature) }, writable: [], range: {} });
      if (v.Humidity != null) out.push({ key: s + ':h', kind: 'hum', name: `${names[0]} ${s}`, values: { hum: num(v.Humidity) }, writable: [], range: {} });
    }
    return out;
  },
  async act(c, key, prop, value) {
    if (!/^POWER\d*$/.test(String(key))) throw new Error('not writable');
    if (prop === 'on') await this.cmd(c, `${key} ${value ? 'ON' : 'OFF'}`);
    else if (prop === 'brightness') await this.cmd(c, `Dimmer ${Math.max(0, Math.min(100, Math.round(value)))}`);
    else throw new Error('not writable');
  },
};

// ── WLED ──
const wled = {
  kind: 'wled', label: { de: 'WLED LED-Streifen', en: 'WLED LED strip', ro: 'Banda LED WLED' },
  fields: [{ k: 'url', type: 'url', req: true }],
  async items(c) {
    const j = await getJson(base(c.url) + '/json', c);
    return [{ key: 'main', kind: 'light', name: (j.info && j.info.name) || 'WLED', values: { on: !!(j.state && j.state.on), brightness: j.state ? Math.round(j.state.bri / 2.55) : null }, writable: ['on', 'brightness'], range: pct }];
  },
  async act(c, key, prop, value) {
    let body; if (prop === 'on') body = { on: !!value }; else if (prop === 'brightness') body = value > 0 ? { on: true, bri: Math.max(1, Math.min(255, Math.round(value * 2.55))) } : { on: false }; else throw new Error('not writable');
    const r = await req(base(c.url) + '/json/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), timeout: 6000 });
    if (r.status !== 200) throw new Error('HTTP ' + r.status);
  },
};

// ── Shelly Cloud: the same Shelly devices from anywhere, through Shelly's own cloud (no device in the house needed).
// Key and server from the Shelly app: User settings > Authorization cloud key. The cloud allows ~1 request per second.
const scCache = new Map();   // key -> { at, items }
let scQueue = Promise.resolve();
const scCall = (c, p, form) => (scQueue = scQueue.catch(() => {}).then(async () => {
  const srv = base(c.server); if (!/^https:\/\/[\w.-]+\.shelly\.cloud(:\d+)?$/.test(srv)) throw new Error('field:server');
  const r = await req(srv + p, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...form, auth_key: c.authkey || '' }).toString(), timeout: 10000 });
  await new Promise(ok => setTimeout(ok, 1100));
  let j; try { j = JSON.parse(r.buf.toString()); } catch { throw new Error('no answer'); }
  if (r.status === 401 || (j && j.isok === false && /auth|key/i.test(JSON.stringify(j.errors || '')))) throw new Error('login');
  if (r.status !== 200 || !j || j.isok === false) throw new Error((j && j.errors && Object.keys(j.errors)[0]) || 'HTTP ' + r.status);
  return j.data || {};
}));
const shellycloud = {
  kind: 'shellycloud', label: { de: 'Shelly Cloud (von überall)', en: 'Shelly Cloud (from anywhere)', ro: 'Shelly Cloud (de oriunde)' },
  fields: [{ k: 'server', type: 'url', req: true }, { k: 'authkey', type: 'password', secret: true, req: true }],
  async items(c) {
    const ck = (c.server || '') + (c.authkey || ''); const hit = scCache.get(ck); if (hit && Date.now() - hit.at < 15000) return hit.items;
    const all = await scCall(c, '/device/all_status', {});
    let names = {}; try { const l = await scCall(c, '/interface/device/get_all_lists', {}); names = (l && l.devices) || {}; } catch {}
    const out = [];
    for (const [id, st] of Object.entries(all.devices_status || {})) {
      const info = st._dev_info || {}; const nm = (names[id] && names[id].name) || (info.code ? `Shelly ${info.code}` : `Shelly ${id}`);
      const gen2 = info.gen === 'G2' || info.gen === 'G3' || info.gen === 'G4' || Object.keys(st).some(k => /^(switch|light|cover):\d+$/.test(k));
      const its = gen2 ? shellyGen2(st, {}, nm) : shellyGen1(st, {}, nm);
      for (const x of its) out.push({ ...x, key: id + '.' + x.key, reachable: info.online !== false });
    }
    scCache.set(ck, { at: Date.now(), items: out }); return out;
  },
  async act(c, key, prop, value) {
    const k = String(key); const dot = k.indexOf('.'); const id = k.slice(0, dot), local = k.slice(dot + 1); const [type, ch] = local.split(':');
    if (!/^[\w]{4,40}$/.test(id) || !/^\d+$/.test(ch || '')) throw new Error('not writable');
    if (prop === 'on' && (type === 'switch' || type === 'relay')) await scCall(c, '/device/relay/control', { id, channel: ch, turn: value ? 'on' : 'off' });
    else if (prop === 'on' && type === 'light') await scCall(c, '/device/light/control', { id, channel: ch, turn: value ? 'on' : 'off' });
    else if (prop === 'brightness' && type === 'light') await scCall(c, '/device/light/control', { id, channel: ch, turn: value > 0 ? 'on' : 'off', brightness: String(Math.round(value)) });
    else if (prop === 'targetPosition' && (type === 'cover' || type === 'roller')) await scCall(c, '/device/relay/roller/settings/topos', { id, channel: ch, pos: String(Math.round(value)) });
    else throw new Error('not writable');
    scCache.clear();
  },
};

// ── Robot vacuum with Valetudo (open firmware, works without the vendor cloud: Roborock, Dreame, Xiaomi ...) ──
const VAC_STATES = ['idle', 'docked', 'cleaning', 'returning', 'paused', 'error', 'manual_control', 'moving'];
const valetudo = {
  kind: 'valetudo', label: { de: 'Saugroboter (Valetudo)', en: 'Robot vacuum (Valetudo)', ro: 'Aspirator robot (Valetudo)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text' }, { k: 'pass', type: 'password', secret: true }],
  async items(c) {
    const b = base(c.url); const [attrs, robot] = await Promise.all([getJson(b + '/api/v2/robot/state/attributes', c), getJson(b + '/api/v2/robot', c).catch(() => ({}))]);
    if (!Array.isArray(attrs)) throw new Error('no answer');
    const st = attrs.find(a => a.__class === 'StatusStateAttribute') || {}; const bt = attrs.find(a => a.__class === 'BatteryStateAttribute') || {};
    const status = VAC_STATES.includes(st.value) ? st.value : 'idle';
    return [{ key: 'robot', kind: 'vacuum', name: [robot.manufacturer, robot.modelName].filter(Boolean).join(' ') || 'Valetudo', values: { status, on: status === 'cleaning' || status === 'moving', battery: num(bt.level), error: st.value === 'error' ? (st.metaData && st.metaData.error_description) || null : null }, writable: ['clean', 'dock'], range: {} }];
  },
  async act(c, key, prop, value) {
    const action = prop === 'clean' ? (value ? 'start' : 'pause') : prop === 'dock' ? 'home' : null; if (!action || key !== 'robot') throw new Error('not writable');
    const r = await req(base(c.url) + '/api/v2/robot/capabilities/BasicControlCapability', { ...auth(c), method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }), timeout: 6000 });
    if (r.status === 401) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  },
};

// ── ebusd: reads the boiler / heat pump on the eBUS (Vaillant, Wolf, Saunier Duval, Kromschröder ...) through an
// eBUS adapter and ebusd started with --httpport=8889. Read only: Home shows the values and never writes to the bus.
const ebusd = {
  kind: 'ebusd', label: { de: 'Heizung über eBUS (ebusd, nur lesen)', en: 'Heating via eBUS (ebusd, read only)', ro: 'Centrala prin eBUS (ebusd, doar citire)' },
  fields: [{ k: 'url', type: 'url', req: true }],
  async items(c) {
    const j = await getJson(base(c.url) + '/data?maxage=600', c); const out = [];
    for (const [circ, cv] of Object.entries(j || {})) {
      if (circ === 'global' || !cv || !cv.messages) continue;
      for (const [mn, mv] of Object.entries(cv.messages)) {
        const f = mv && mv.fields || {}; const fk = Object.keys(f).find(k => f[k] && typeof f[k].value === 'number'); if (!fk) continue;
        const v = f[fk].value, unit = String(f[fk].unit || ''), nm = `${circ} ${mn}`;
        if (/°C|^C$/i.test(unit) || /temp/i.test(mn + fk)) { if (v > -40 && v < 120) out.push({ key: `${circ}.${mn}`, kind: 'temp', name: nm, values: { temp: v }, writable: [], range: {} }); }
        else if (/^%$/.test(unit) || /modulation|partload/i.test(mn)) out.push({ key: `${circ}.${mn}`, kind: 'pct', name: nm, values: { pct: v }, writable: [], range: {} });
        else if (/bar/i.test(unit) || /pressure/i.test(mn)) out.push({ key: `${circ}.${mn}`, kind: 'pressure', name: nm, values: { bar: v }, writable: [], range: {} });
        if (out.length >= 60) return out;
      }
    }
    return out;
  },
};

for (const K of [shelly, hue, tasmota, wled, valetudo, shellycloud, ebusd]) {
  K.multi = true;   // one entry, several devices behind it
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  for (const f of ['items', 'act', 'gen', 'api', 'cmd', 'prepare']) if (K[f]) K[f] = K[f].bind(K);
}
module.exports = { shelly, hue, tasmota, wled, valetudo, shellycloud, ebusd };
