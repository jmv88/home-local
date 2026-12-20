// Driver: Zigbee radiator thermostats WITHOUT a vendor bridge - a cheap USB stick (Sonoff ZBDongle-E/-P, SLZB, ConBee)
// + zigbee2mqtt + Mosquitto. Works with every thermostat zigbee2mqtt supports (Sonoff TRVZB, Aqara E1, Bosch BTH-RA,
// Danfoss Ally, Eurotronic Spirit, Moes/Tuya TRVs, Popp, Hama, ...): we read the "climate" expose of each device,
// so new models need no code here. Device id = IEEE address (stable even if the device is renamed).
'use strict';
const mqtt = require('../mqtt');

function climateOf(dev) {   // the climate expose and the names its features use on this model
  const ex = (dev.definition && dev.definition.exposes) || [];
  const c = ex.find(e => e.type === 'climate'); if (!c) return null;
  const f = Object.fromEntries((c.features || []).map(x => [x.name, x]));
  const sp = f.occupied_heating_setpoint || f.current_heating_setpoint || f.heating_setpoint;
  if (!sp) return null;
  const flat = ex.flatMap(e => e.features ? [e, ...e.features] : [e]);
  const has = n => flat.some(e => e.property === n || e.name === n);
  return {
    setpoint: sp.property || sp.name, min: sp.value_min ?? 5, max: sp.value_max ?? 30, step: sp.value_step || 0.5,
    modes: (f.system_mode && f.system_mode.values) || [],
    preset: (flat.find(e => (e.property || e.name) === 'preset' && e.values) || {}).values || null,
    battery: has('battery'), batteryLow: has('battery_low'),
    lock: (() => { const e = flat.find(x => (x.property || x.name) === 'child_lock'); return e ? { prop: e.property || 'child_lock', on: e.value_on ?? 'LOCK', off: e.value_off ?? 'UNLOCK' } : null; })(),
    ext: ['external_temperature_input', 'external_measured_room_sensor', 'remote_temperature', 'external_temperature'].find(has) || null,
    sensorSel: (flat.find(x => (x.property || x.name) === 'temperature_sensor_select' && x.values) || {}).values || null,
  };
}
function sensorKind(dev) {   // a room thermometer (temperature, no climate) or a window/door contact
  const ex = (dev.definition && dev.definition.exposes) || [];
  const flat = ex.flatMap(e => e.features ? [e, ...e.features] : [e]); const has = n => flat.some(e => e.property === n || e.name === n);
  if (has('contact')) return 'contact'; if (has('temperature')) return 'temp'; return null;
}
// everything else on the stick for the devices page: lights, plugs/switches, door/window contacts, smoke, water, motion,
// CO, temperature. Read from the exposes, so every model zigbee2mqtt knows works without code here.
const BIN = { contact: 'contact', smoke: 'smoke', water_leak: 'leak', occupancy: 'motion', presence: 'motion', carbon_monoxide: 'co', gas: 'gas' };
function thingDefs(dev) {
  const ex = (dev.definition && dev.definition.exposes) || []; const out = [];
  for (const e of ex) {
    if (e.type === 'light' || e.type === 'switch') {
      const f = Object.fromEntries((e.features || []).map(x => [x.name, x])); if (!f.state) continue;
      const ep = e.endpoint || (f.state.property !== 'state' ? f.state.property.replace(/^state_?/, '') : '');
      out.push({ key: ep ? 'sw_' + ep : 'sw', kind: e.type === 'light' ? 'light' : 'outlet', state: f.state.property, on: f.state.value_on ?? 'ON', off: f.state.value_off ?? 'OFF',
        bri: f.brightness ? { prop: f.brightness.property, max: f.brightness.value_max || 254 } : null });
    }
  }
  const flat = ex.flatMap(e => e.features ? [e, ...e.features] : [e]); const has = n => flat.find(x => (x.property || x.name) === n);
  for (const [prop, kind] of Object.entries(BIN)) if (has(prop) && !out.some(o => o.key === kind)) out.push({ key: kind, kind, prop });
  if (!out.length) { if (has('temperature')) out.push({ key: 'temp', kind: 'temp', prop: 'temperature' }); if (has('humidity')) out.push({ key: 'hum', kind: 'hum', prop: 'humidity' }); }
  if (out.length && has('power')) out.forEach(o => { if (o.kind === 'outlet') o.power = true; });
  return out;
}
function thingItems(dev, s) {
  const items = []; const batt = s.battery != null ? Number(s.battery) : null;
  for (const t of thingDefs(dev)) {
    const v = {}; let writable = [];
    if (t.state) { v.on = s[t.state] === t.on; writable = ['on']; if (t.bri) { v.brightness = s[t.bri.prop] != null ? Math.round(Number(s[t.bri.prop]) / t.bri.max * 100) : null; writable.push('brightness'); } if (t.power) v.power = s.power != null ? Number(s.power) : null; }
    else if (t.kind === 'contact') v.contact = s.contact == null ? null : s.contact === true ? 0 : 1;   // zigbee2mqtt: true = closed (same 0/1 as HomeKit)
    else if (t.kind === 'leak') v.leak = s.water_leak === true;
    else if (t.kind === 'smoke') v.smoke = s[t.prop] === true;
    else if (t.kind === 'co') v.coDetected = s.carbon_monoxide === true;
    else if (t.kind === 'gas') v.gas = s.gas === true;   // natural gas / LPG detectors (Heiman, Tuya ...)
    else if (t.kind === 'motion') v.motion = s[t.prop] === true;
    else if (t.kind === 'temp') v.temp = s.temperature != null ? Number(s.temperature) : null;
    else if (t.kind === 'hum') v.hum = s.humidity != null ? Number(s.humidity) : null;
    if (batt != null) v.battery = batt;
    items.push({ key: dev.ieee_address + ':' + t.key, kind: t.kind, name: dev.friendly_name, values: v, writable, range: t.bri ? { brightness: [0, 100, 1] } : {} });
  }
  return items;
}
function zoneOf(dev, s, c) {
  const pick = (...k) => { for (const x of k) if (s[x] != null) return s[x]; return null; };
  const mode = s.system_mode === 'off' ? 0 : s.system_mode === 'auto' ? 3 : 1;
  const running = s.running_state != null ? /heat/.test(String(s.running_state)) : pick('pi_heating_demand', 'position', 'valve_position') != null ? Number(pick('pi_heating_demand', 'position', 'valve_position')) > 0 : null;
  const battery = s.battery != null ? Number(s.battery) : null;
  return {
    aid: dev.ieee_address, name: dev.friendly_name, model: (dev.definition && (dev.definition.vendor + ' ' + dev.definition.model)) || '',
    temp: pick('local_temperature', 'temperature'), target: pick(c.setpoint), mode,
    heating: running == null ? null : running ? 1 : 0, humidity: pick('humidity'),
    valve: pick('position', 'valve_position', 'pi_heating_demand') != null ? Number(pick('position', 'valve_position', 'pi_heating_demand')) : null,
    battery, batteryLow: s.battery_low == null && battery == null ? null : s.battery_low === true || (battery != null && battery <= 15),
    lastSeen: s.last_seen || null, online: !s.__stale,
  };
}

function create(url, base = 'zigbee2mqtt') {
  const c = mqtt.connect(url, { clientId: 'home-local-z2m' });
  const devices = new Map();    // ieee -> device info from bridge/devices
  const sensorDevs = new Map(); // ieee -> thermometers and window/door contacts
  const thingDevs = new Map();  // ieee -> lights, plugs, contacts, smoke/water/motion sensors (devices page)
  const byName = new Map();     // friendly_name -> ieee
  const state = new Map();      // ieee -> last state payload
  const info = { version: null, permitUntil: 0, at: 0 };
  c.subscribe(base + '/bridge/devices'); c.subscribe(base + '/bridge/info'); c.subscribe(base + '/+');
  c.on('message', (topic, payload) => {
    let j; try { j = JSON.parse(payload.toString()); } catch { return; }
    if (topic === base + '/bridge/devices' && Array.isArray(j)) {
      devices.clear(); byName.clear(); sensorDevs.clear(); thingDevs.clear();
      for (const d of j) {
        if (d.type === 'Coordinator') continue;
        if (climateOf(d)) { devices.set(d.ieee_address, d); byName.set(d.friendly_name, d.ieee_address); continue; }
        if (sensorKind(d)) { sensorDevs.set(d.ieee_address, d); byName.set(d.friendly_name, d.ieee_address); }
        if (thingDefs(d).length) { thingDevs.set(d.ieee_address, d); byName.set(d.friendly_name, d.ieee_address); }
      }
      return;
    }
    if (topic === base + '/bridge/info') { info.version = j.version || null; info.permitUntil = j.permit_join ? (j.permit_join_end || Date.now() + 60000) : 0; return; }
    const name = topic.slice(base.length + 1); if (name.includes('/')) return;
    const ieee = byName.get(name); if (!ieee) return;
    state.set(ieee, { ...(state.get(ieee) || {}), ...j, __at: Date.now() }); info.at = Date.now();
  });
  const major = () => Number(String(info.version || '1').split('.')[0]) || 1;
  return {
    name: 'zigbee',
    async status() {
      if (!c.state.connected) return { paired: false, error: c.state.error || 'MQTT connecting', zones: [] };
      const zones = [];
      for (const [ieee, d] of devices) { const cl = climateOf(d); const s = state.get(ieee); if (s) zones.push(zoneOf(d, s, cl)); }
      return { paired: devices.size > 0, at: info.at || Date.now(), zones };
    },
    async set(ieee, target, mode) {
      const d = devices.get(ieee); if (!d) throw new Error('unknown zigbee device');
      const cl = climateOf(d); const msg = {};
      if (target != null) msg[cl.setpoint] = Math.min(cl.max, Math.max(cl.min, Math.round(target / cl.step) * cl.step));
      if (cl.modes.length) msg.system_mode = mode === 0 ? (cl.modes.includes('off') ? 'off' : cl.modes[0]) : (cl.modes.includes('heat') ? 'heat' : cl.modes.find(m => m !== 'off') || cl.modes[0]);
      else if (mode === 0) msg[cl.setpoint] = cl.min;   // no off mode on this model: lowest setpoint = frost protection
      if (cl.preset && cl.preset.includes('manual')) msg.preset = 'manual';   // Tuya/Moes: leave their own schedule
      c.publish(base + '/' + d.friendly_name + '/set', msg);
      state.set(ieee, { ...(state.get(ieee) || {}), ...msg });
      return { ok: true };
    },
    async sensors() {
      const out = [];
      for (const [ieee, d] of sensorDevs) { const s = state.get(ieee); if (!s) continue;
        out.push({ id: ieee, name: d.friendly_name, model: d.definition ? d.definition.vendor + ' ' + d.definition.model : '', kind: sensorKind(d),
          temp: s.temperature != null ? Number(s.temperature) : null, hum: s.humidity != null ? Number(s.humidity) : null,
          contact: s.contact == null ? null : s.contact === true, battery: s.battery != null ? Number(s.battery) : null, at: s.__at || null }); }
      return out;
    },
    async lock(ieee, on) {
      const d = devices.get(ieee); const cl = d && climateOf(d); if (!cl || !cl.lock) return { ok: false };
      c.publish(base + '/' + d.friendly_name + '/set', { [cl.lock.prop]: on ? cl.lock.on : cl.lock.off }); return { ok: true };
    },
    // room temperature from a separate sensor, written into the thermostat (Sonoff TRVZB, Danfoss Ally, Bosch...)
    async extTemp(ieee, temp) {
      const d = devices.get(ieee); const cl = d && climateOf(d); if (!cl || !cl.ext) return { ok: false };
      const msg = { [cl.ext]: Math.round(temp * 10) / 10 };
      if (cl.sensorSel && cl.sensorSel.includes('external')) msg.temperature_sensor_select = 'external';
      c.publish(base + '/' + d.friendly_name + '/set', msg); return { ok: true };
    },
    async things() { const out = []; for (const [ieee, d] of thingDevs) out.push(...thingItems(d, state.get(ieee) || {})); return out; },
    async thing(key, prop, value) {
      const [ieee, k] = String(key).split(':'); const d = thingDevs.get(ieee); const t = d && thingDefs(d).find(x => x.key === k);
      if (!t || !t.state) throw new Error('not writable');
      let msg;
      if (prop === 'on') msg = { [t.state]: value ? t.on : t.off };
      else if (prop === 'brightness' && t.bri) msg = value > 0 ? { [t.state]: t.on, [t.bri.prop]: Math.max(1, Math.round(Number(value) / 100 * t.bri.max)) } : { [t.state]: t.off };
      else throw new Error('not writable');
      c.publish(base + '/' + d.friendly_name + '/set', msg); state.set(ieee, { ...(state.get(ieee) || {}), ...msg }); return { ok: true };
    },
    caps(ieee) { const d = devices.get(ieee); const cl = d && climateOf(d); return cl ? { lock: !!cl.lock, ext: !!cl.ext } : {}; },
    // "pairing" for Zigbee = open the network for new devices (4 minutes), then press the button on the thermostat
    async discover() {
      return [...devices.values()].map(d => ({ id: d.ieee_address, name: d.friendly_name, model: d.definition ? d.definition.vendor + ' ' + d.definition.model : '', paired: true }));
    },
    async pair() {
      c.publish(base + '/bridge/request/permit_join', major() >= 2 ? { time: 240 } : { value: true, time: 240 });
      info.permitUntil = Date.now() + 240000; return { ok: true, permitUntil: info.permitUntil };
    },
    async unpair() { return { ok: true }; },   // removing devices stays in zigbee2mqtt (keeps the network intact)
    info: () => ({ connected: c.state.connected, error: c.state.error, version: info.version, permitUntil: info.permitUntil, devices: devices.size }),
    close: () => c.end(),
  };
}
module.exports = { create, climateOf, zoneOf, sensorKind, thingDefs, thingItems };
