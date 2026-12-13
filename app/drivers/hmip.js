// Driver: Homematic IP (and classic Homematic) through a CCU3 / RaspberryMatic / piVCCU on the home network, with the
// JSON-RPC interface of the CCU web UI (/api/homematic.cgi: Session.login, Device.listAllDetail, Interface.getParamset,
// Interface.setValue). The Homematic IP Access Point alone has no local interface, a CCU is needed (as for Home Assistant).
// Radiator thermostats (HmIP-eTRV, -eTRV-2, -eTRV-E, HmIP-WTH wall thermostats) become rooms; plugs, switches, dimmers,
// blinds, window contacts, motion, smoke and water sensors show up under Devices.
'use strict';
const { req } = require('../things/http');
const num = v => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? n : null; };
const bool = v => v === true || v === 'true' || v === '1' || v === 1;
const CLIMATE = ['HEATING_CLIMATECONTROL_TRANSCEIVER', 'CLIMATECONTROL_RT_TRANSCEIVER', 'THERMALCONTROL_TRANSMIT'];
function create(cfg) {
  const base = String(cfg.url || 'http://ccu3-webui').replace(/\/+$/, ''); let sid = null; let cache = null, devs = null;
  async function rpc(method, params = {}, again = true) {
    if (!sid && method !== 'Session.login') await login();
    const body = JSON.stringify({ version: '1.1', method, params: method === 'Session.login' ? params : { ...params, _session_id_: sid } });
    const r = await req(base + '/api/homematic.cgi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, timeout: 10000 }).catch(e => { throw new Error(e.message === 'timeout' ? 'timeout' : 'no answer'); });
    if (r.status !== 200) throw new Error(r.status === 404 ? 'no CCU' : 'HTTP ' + r.status);
    let j; try { j = JSON.parse(r.buf.toString()); } catch { throw new Error('no CCU'); }
    if (j.error) {
      if (again && method !== 'Session.login' && /access denied|session|401|invalid/i.test(String(j.error.message))) { sid = null; return rpc(method, params, false); }
      throw new Error(method === 'Session.login' ? 'login' : String(j.error.message || 'error').slice(0, 80));
    }
    return j.result;
  }
  async function login() { const s = await rpc('Session.login', { username: cfg.user || 'Admin', password: cfg.pass || '' }); if (!s || typeof s !== 'string') throw new Error('login'); sid = s; }
  async function listDevices() { if (!devs || Date.now() - devs.at > 10 * 60000) devs = { at: Date.now(), d: (await rpc('Device.listAllDetail')) || [] }; return devs.d; }
  const vals = (iface, address) => rpc('Interface.getParamset', { interface: iface, address, paramsetKey: 'VALUES' }).catch(() => ({}));
  // one pass over every device: what each channel is and its values
  async function read() {
    if (cache && Date.now() - cache.at < 5000) return cache.d;
    const out = [];
    for (const d of await listDevices()) {
      if (!d || !Array.isArray(d.channels) || !/^(HmIP-RF|BidCos-RF|BidCos-Wired)$/.test(d.interface)) continue;
      const ch0 = d.channels.find(c => Number(c.index) === 0); const maint = ch0 ? await vals(d.interface, ch0.address) : {};
      const seen = new Set(); const dev = { address: d.address, name: d.name || d.address, type: d.type, iface: d.interface, low: bool(maint.LOW_BAT), unreach: bool(maint.UNREACH), chans: [] };
      for (const c of d.channels) {
        const ty = c.channelType; if (!ty || Number(c.index) === 0) continue;
        // switch/dimmer/blind actuators have 3 virtual channels for one output: keep the first of each type
        if (/VIRTUAL_RECEIVER$/.test(ty)) { if (seen.has(ty)) continue; seen.add(ty); }
        if (!/CLIMATE|THERMAL|SWITCH|DIMMER|BLIND|SHUTTER|CONTACT|ROTARY_HANDLE|MOTION|PRESENCE|SMOKE|WATER|ENERGIE_METER|WEATHER/.test(ty)) continue;
        dev.chans.push({ address: c.address, type: ty, name: c.name || dev.name, v: await vals(d.interface, c.address) });
      }
      // Homematic IP actuators: *_TRANSMITTER reports the real state, the first *_VIRTUAL_RECEIVER takes commands
      for (const pre of ['SWITCH', 'DIMMER', 'BLIND', 'SHUTTER']) {
        const tx = dev.chans.find(c => c.type === pre + '_TRANSMITTER'), rx = dev.chans.find(c => c.type === pre + '_VIRTUAL_RECEIVER');
        if (tx && rx) { tx.write = rx.address; dev.chans = dev.chans.filter(c => c !== rx); } else if (rx) rx.write = rx.address;
      }
      for (const c of dev.chans) if (!c.write && /^(SWITCH|DIMMER|BLIND|SHUTTER)$/.test(c.type)) c.write = c.address;   // classic Homematic
      if (dev.chans.length) out.push(dev);
    }
    cache = { at: Date.now(), d: out }; return out;
  }
  const climateOf = d => d.chans.find(c => CLIMATE.includes(c.type));
  async function setV(dev, chAddr, key, type, value) { await rpc('Interface.setValue', { interface: dev.iface, address: chAddr, valueKey: key, type, value }); cache = null; }
  const find = async addr => { const d = (await read()).find(x => x.address === addr); if (!d) throw new Error('unknown aid'); return d; };
  return {
    name: 'hmip',
    async status() {
      const zones = (await read()).filter(climateOf).map(d => {
        const c = climateOf(d), v = c.v; const sp = num(v.SET_POINT_TEMPERATURE); const off = sp != null && sp <= 4.5;
        const auto = num(v.SET_POINT_MODE) === 0 || num(v.CONTROL_MODE) === 0;
        const level = num(v.LEVEL); const temp = num(v.ACTUAL_TEMPERATURE);
        return { aid: d.address, name: d.name, temp, target: off ? null : sp, mode: off ? 0 : auto ? 3 : 1, heating: !off && (level != null ? level > 0.05 : temp != null && sp != null && temp < sp - 0.2) ? 1 : 0,
          humidity: num(v.HUMIDITY), valve: level == null ? null : Math.round(level * 100), batteryLow: d.low ? 1 : 0, window: num(v.WINDOW_STATE) === 1, offline: d.unreach };
      });
      return { paired: true, at: Date.now(), zones };
    },
    // mode 0 off (4.5 °C = OFF on Homematic IP), 3 back to the CCU week program, otherwise manual target
    async set(addr, target, mode) {
      const d = await find(addr); const c = climateOf(d); if (!c) throw new Error('unknown aid');
      if (Number(mode) === 3 && target == null) { await setV(d, c.address, 'CONTROL_MODE', 'int', 0); return { ok: true }; }
      await setV(d, c.address, 'CONTROL_MODE', 'int', 1).catch(() => {});
      await setV(d, c.address, 'SET_POINT_TEMPERATURE', 'double', Number(mode) === 0 ? 4.5 : Math.max(5, Math.min(30, Math.round(Number(target) * 2) / 2)));
      return { ok: true };
    },
    async discover() { return (await read()).filter(climateOf).map(d => ({ id: d.address, name: d.name, model: d.type, paired: true, category: 9 })); },
    async pair() { await login(); return { ok: true }; },
    async unpair() { try { if (sid) await rpc('Session.logout'); } catch {} sid = null; return { ok: true }; },
    async test() { await login(); devs = null; cache = null; const d = await read(); return { thermostats: d.filter(climateOf).length, plugs: d.filter(x => x.chans.some(c => /SWITCH/.test(c.type))).length, devices: d.length }; },
    async things() {
      const out = [];
      for (const d of await read()) {
        const bat = { battery: null, ...(d.low ? { battery: 10 } : {}) };
        for (const c of d.chans) {
          const v = c.v, key = c.address, name = c.name;
          if (/^SWITCH(_VIRTUAL_RECEIVER|_TRANSMITTER)?$/.test(c.type)) { const pw = d.chans.find(x => x.type === 'ENERGIE_METER_TRANSMITTER'); out.push({ key, kind: 'outlet', name, values: { on: bool(v.STATE), power: pw ? num(pw.v.POWER) : null }, writable: c.write ? ['on'] : [], range: {} }); }
          else if (/^DIMMER/.test(c.type)) out.push({ key, kind: 'light', name, values: { on: (num(v.LEVEL) || 0) > 0, brightness: Math.round((num(v.LEVEL) || 0) * 100) }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } });
          else if (/^(BLIND|SHUTTER)(_VIRTUAL_RECEIVER|_TRANSMITTER)?$/.test(c.type)) out.push({ key, kind: 'cover', name, values: { position: Math.round((num(v.LEVEL) || 0) * 100) }, writable: ['targetPosition'], range: { targetPosition: [0, 100, 1] } });
          else if (/SHUTTER_CONTACT|ROTARY_HANDLE/.test(c.type)) out.push({ key, kind: 'contact', name, values: { contact: (num(v.STATE) || 0) > 0 ? 1 : 0, ...bat }, writable: [], range: {} });
          else if (/MOTION|PRESENCE/.test(c.type)) out.push({ key, kind: 'motion', name, values: { motion: bool(v.MOTION ?? v.PRESENCE_DETECTION_STATE), ...bat }, writable: [], range: {} });
          else if (/SMOKE/.test(c.type)) out.push({ key, kind: 'smoke', name, values: { smoke: (num(v.SMOKE_DETECTOR_ALARM_STATUS) || 0) > 0, ...bat }, writable: [], range: {} });
          else if (/WATER/.test(c.type)) out.push({ key, kind: 'leak', name, values: { leak: bool(v.WATERLEVEL_DETECTED) || bool(v.MOISTURE_DETECTED), ...bat }, writable: [], range: {} });
          else if (/WEATHER|CLIMATE_TRANSCEIVER/.test(c.type) && !CLIMATE.includes(c.type) && num(v.ACTUAL_TEMPERATURE) != null) { out.push({ key: key + ':t', kind: 'temp', name, values: { temp: num(v.ACTUAL_TEMPERATURE) }, writable: [], range: {} }); if (num(v.HUMIDITY) != null) out.push({ key: key + ':h', kind: 'hum', name, values: { hum: num(v.HUMIDITY) }, writable: [], range: {} }); }
        }
      }
      return out;
    },
    async thing(key, prop, value) {
      if (!/^[\w-]{4,30}:\d{1,2}$/.test(key)) throw new Error('not writable');
      const d = await find(key.split(':')[0]); const c = d.chans.find(x => x.address === key); if (!c || !c.write) throw new Error('not writable'); const w = c.write;
      if (prop === 'on' && /^SWITCH/.test(c.type)) return setV(d, w, 'STATE', 'boolean', !!value);
      if (/^DIMMER/.test(c.type) && (prop === 'on' || prop === 'brightness')) return setV(d, w, 'LEVEL', 'double', prop === 'on' ? (value ? 1 : 0) : Math.max(0, Math.min(1, Number(value) / 100)));
      if (prop === 'targetPosition' && /BLIND|SHUTTER/.test(c.type)) return setV(d, w, 'LEVEL', 'double', Math.max(0, Math.min(1, Number(value) / 100)));
      throw new Error('not writable');
    },
  };
}
module.exports = { create };
