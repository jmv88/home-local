// Matter: the common standard of Apple, Google, Amazon, Samsung, IKEA, Eve, Aqara, Philips Hue, Nanoleaf, TP-Link, Meross,
// Roborock, Ecovacs ... Every device with the Matter logo works, whatever the brand. The controller is the open-source
// python-matter-server (Apache 2.0, runs next to Home, docker compose profile "matter"); we talk to it over its WebSocket
// API (MATTER_URL=ws://127.0.0.1:5580/ws).
// Pairing: the 11-digit code or the QR code (MT:...) of the device. A device that is already in Apple Home / Google Home /
// Alexa stays there: in that app "Turn on pairing mode" / "Linked Matter apps" gives a new code, and Home joins as a
// second controller over the network (multi-admin) - no Bluetooth needed.
// Items for the devices page use the same format as HomeKit ({key, kind, name, values, writable, range}), key "<node>/<endpoint>".
'use strict';

// clusters and attributes ("endpoint/cluster/attribute" in the server's node data)
const CL = { descriptor: 29, basic: 40, power: 47, onoff: 6, level: 8, boolean: 69, smoke: 92, occupancy: 1030, temp: 1026, hum: 1029, lock: 257, cover: 258, rvcRun: 84, rvcState: 97, thermostat: 513 };
// device types (Matter spec) -> kind on the devices page
const DT = { 0x100: 'light', 0x101: 'light', 0x10C: 'light', 0x10D: 'light', 0x10A: 'outlet', 0x10B: 'outlet', 0x103: 'switch', 0x104: 'switch',
  0x15: 'contact', 0x43: 'leak', 0x76: 'smoke', 0x107: 'motion', 0x302: 'temp', 0x307: 'hum', 0x74: 'vacuum', 0x0A: 'lock', 0x202: 'cover' };
const RVC_STATE = { 0: 'idle', 1: 'cleaning', 2: 'paused', 3: 'error', 0x40: 'returning', 0x41: 'cleaning', 0x42: 'docked', 0x43: 'docked' };

function itemsOf(node) {
  const a = node.attributes || {}; const g = (ep, cl, at) => a[`${ep}/${cl}/${at}`];
  const label = g(0, CL.basic, 5) || g(0, CL.basic, 3) || 'Matter ' + node.node_id;
  const battery = (() => { for (const k of Object.keys(a)) { const m = /^(\d+)\/47\/12$/.exec(k); if (m && a[k] != null) return Math.round(a[k] / 2); } return null; })();
  const eps = [...new Set(Object.keys(a).map(k => Number(k.split('/')[0])))].filter(e => e > 0).sort((x, y) => x - y);
  const out = [];
  for (const ep of eps) {
    const types = (g(ep, CL.descriptor, 0) || []).map(t => t.deviceType ?? t['0'] ?? t.device_type);
    const kind = types.map(t => DT[t]).find(Boolean); if (!kind) continue;
    const v = {}; let writable = []; const range = {};
    if (kind === 'light' || kind === 'outlet' || kind === 'switch') {
      v.on = g(ep, CL.onoff, 0) === true; writable = ['on'];
      const lv = g(ep, CL.level, 0); if (lv != null && kind === 'light') { v.brightness = Math.round(lv / 254 * 100); writable.push('brightness'); range.brightness = [0, 100, 1]; }
    } else if (kind === 'contact') { const s = g(ep, CL.boolean, 0); v.contact = s == null ? null : s ? 0 : 1; }   // StateValue true = closed (contact)
    else if (kind === 'leak') v.leak = g(ep, CL.boolean, 0) === true;
    else if (kind === 'smoke') { v.smoke = (g(ep, CL.smoke, 1) || 0) > 0; v.coDetected = (g(ep, CL.smoke, 2) || 0) > 0; }
    else if (kind === 'motion') v.motion = ((g(ep, CL.occupancy, 0) || 0) & 1) === 1;
    else if (kind === 'temp') v.temp = g(ep, CL.temp, 0) != null ? g(ep, CL.temp, 0) / 100 : null;
    else if (kind === 'hum') v.hum = g(ep, CL.hum, 0) != null ? g(ep, CL.hum, 0) / 100 : null;
    else if (kind === 'lock') { const s = g(ep, CL.lock, 0); v.lock = s === 1 ? 1 : s === 2 ? 0 : null; writable = ['lockTarget']; }
    else if (kind === 'cover') { const p = g(ep, CL.cover, 14); v.position = p == null ? null : Math.round(100 - p / 100); v.targetPosition = v.position; writable = ['targetPosition']; range.targetPosition = [0, 100, 1]; }
    else if (kind === 'vacuum') { const s = g(ep, CL.rvcState, 4); v.status = RVC_STATE[s] || 'idle'; v.on = v.status === 'cleaning'; writable = ['clean', 'dock']; }
    if (battery != null) v.battery = battery;
    out.push({ key: `${node.node_id}/${ep}`, kind, name: eps.length > 1 && out.length ? `${label} ${out.length + 1}` : label, values: v, writable, range, reachable: node.available !== false });
  }
  return out;
}

// thermostats (device type 0x301, e.g. tado X, Eve Thermo, Aqara E1 over Matter) are heating rooms, not devices-page items.
// Thermostat cluster 513: 0 LocalTemperature, 18 OccupiedHeatingSetpoint (both 1/100 °C), 21/22 heat limits,
// 28 SystemMode (0 off, 1 auto, 4 heat), 41 ThermostatRunningState (bit 0 = heating), 8 PIHeatingDemand (%)
const TH = 0x301;
function zonesOf(node) {
  const a = node.attributes || {}; const g = (ep, cl, at) => a[`${ep}/${cl}/${at}`];
  const label = g(0, CL.basic, 5) || g(0, CL.basic, 3) || 'Matter ' + node.node_id;
  const eps = [...new Set(Object.keys(a).map(k => Number(k.split('/')[0])))].filter(e => e > 0 && (g(e, CL.descriptor, 0) || []).some(t => (t.deviceType ?? t['0'] ?? t.device_type) === TH));
  return eps.map((ep, i) => {
    const c = v => v == null ? null : Math.round(v / 10) / 10;
    const temp = c(g(ep, CL.thermostat, 0)), sp = c(g(ep, CL.thermostat, 18)), mode = g(ep, CL.thermostat, 28);
    const run = g(ep, CL.thermostat, 41), dem = g(ep, CL.thermostat, 8);
    const heating = run != null ? (run & 1 ? 1 : 0) : dem != null ? (dem > 0 ? 1 : 0) : temp != null && sp != null && temp < sp - 0.2 ? 1 : 0;
    let battery = null; for (const k of Object.keys(a)) { const m = /^(\d+)\/47\/12$/.exec(k); if (m && a[k] != null) battery = Math.round(a[k] / 2); }
    return { aid: `${node.node_id}-${ep}`, name: eps.length > 1 ? `${label} ${i + 1}` : label, temp, target: mode === 0 ? null : sp, mode: mode === 0 ? 0 : 3, heating: mode === 0 ? 0 : heating,
      humidity: null, battery, batteryLow: battery == null ? null : battery < 15 ? 1 : 0, offline: node.available === false,
      min: c(g(ep, CL.thermostat, 21)) ?? 5, max: c(g(ep, CL.thermostat, 22)) ?? 30 };
  });
}

function create(url) {
  let ws = null, ready = false, err = null, seq = 0, retry = 1000;
  const wait = new Map(); const nodes = new Map(); let info = null;
  function connect() {
    try { ws = new WebSocket(url); } catch (e) { err = e.message; return setTimeout(connect, retry); }
    ws.onopen = () => { err = null; retry = 1000; call('start_listening').then(list => { nodes.clear(); for (const n of list || []) nodes.set(n.node_id, n); ready = true; }).catch(e => { err = e.message; }); };
    ws.onmessage = ev => {
      let j; try { j = JSON.parse(ev.data); } catch { return; }
      if (j.fabric_id != null && j.sdk_version) { info = j; return; }   // server_info on connect
      if (j.message_id && wait.has(j.message_id)) { const w = wait.get(j.message_id); wait.delete(j.message_id); clearTimeout(w.tm); return j.error_code != null ? w.no(new Error(j.details || 'matter error ' + j.error_code)) : w.ok(j.result); }
      if (j.event === 'node_added' || j.event === 'node_updated') nodes.set(j.data.node_id, j.data);
      else if (j.event === 'node_removed') nodes.delete(j.data);
      else if (j.event === 'attribute_updated') { const [id, path, val] = j.data; const n = nodes.get(id); if (n) n.attributes[path] = val; }
      else if (j.event === 'node_event') {}
    };
    ws.onclose = () => { ready = false; for (const w of wait.values()) { clearTimeout(w.tm); w.no(new Error('matter offline')); } wait.clear(); setTimeout(connect, retry); retry = Math.min(retry * 2, 60000); };
    ws.onerror = e => { err = (e && e.message) || 'matter offline'; };
  }
  function call(command, args = {}, ms = 15000) {
    return new Promise((ok, no) => {
      if (!ws || ws.readyState !== 1) return no(new Error('matter offline'));
      const id = String(++seq); const tm = setTimeout(() => { wait.delete(id); no(new Error('timeout')); }, ms);
      wait.set(id, { ok, no, tm }); ws.send(JSON.stringify({ message_id: id, command, args }));
    });
  }
  connect();
  const cmd = (node_id, endpoint_id, cluster_id, command_name, payload = {}) => call('device_command', { node_id, endpoint_id, cluster_id, command_name, payload });
  const parse = key => { const m = /^(\d+)\/(\d+)$/.exec(String(key)); if (!m) throw new Error('thing'); return [Number(m[1]), Number(m[2])]; };
  return {
    name: 'matter',
    info: () => ({ connected: !!ws && ws.readyState === 1 && ready, error: err, nodes: nodes.size, sdk: info && info.sdk_version, bluetooth: !!(info && info.bluetooth_enabled), wifi: !!(info && info.wifi_credentials_set) }),
    // heating rooms: only when there are Matter thermostats (no zones key otherwise, so a Matter outage never empties the rooms)
    async status() { if (!ready) return { paired: false }; const zones = [...nodes.values()].flatMap(zonesOf); return zones.length ? { paired: true, at: Date.now(), zones } : { paired: false }; },
    async set(aid, target, mode) {
      const m = /^(\d+)-(\d+)$/.exec(String(aid)); if (!m) throw new Error('unknown aid'); const node = Number(m[1]), ep = Number(m[2]);
      const n = nodes.get(node); const z = n && zonesOf(n).find(x => x.aid === aid); if (!z) throw new Error('unknown aid');
      const w = (at, value) => call('write_attribute', { node_id: node, attribute_path: `${ep}/${CL.thermostat}/${at}`, value }, 20000);
      if (Number(mode) === 0) { await w(28, 0); return { ok: true }; }
      if (n.attributes[`${ep}/${CL.thermostat}/28`] === 0) await w(28, 4);   // off -> heat
      if (target != null) await w(18, Math.round(Math.max(z.min, Math.min(z.max, Number(target))) * 100));
      return { ok: true };
    },
    async things() { if (!ready) throw new Error(err || 'matter offline'); return [...nodes.values()].flatMap(itemsOf); },
    nodes: () => [...nodes.values()].map(n => ({ id: n.node_id, name: (n.attributes || {})['0/40/5'] || (n.attributes || {})['0/40/3'] || 'Matter ' + n.node_id, vendor: (n.attributes || {})['0/40/1'] || '', available: n.available !== false })),
    // code: 11/21-digit manual code (dashes allowed) or the QR text "MT:..."
    async pair(code) {
      const c = String(code || '').trim(); const digits = c.replace(/[\s-]/g, '');
      if (!/^MT:[0-9A-Z.\-]{10,}$/.test(c) && !/^\d{11}(\d{10})?$/.test(digits)) throw new Error('code');
      const n = await call('commission_with_code', { code: c.startsWith('MT:') ? c : digits, network_only: !(info && info.bluetooth_enabled) }, 180000);
      if (n && n.node_id != null) nodes.set(n.node_id, n);
      return { ok: true, node: n && n.node_id };
    },
    async wifi(ssid, pass) { await call('set_wifi_credentials', { ssid: String(ssid), credentials: String(pass) }); return { ok: true }; },
    async remove(id) { await call('remove_node', { node_id: Number(id) }, 30000); nodes.delete(Number(id)); return { ok: true }; },
    async thing(key, prop, value) {
      const [node, ep] = parse(key); const n = nodes.get(node); if (!n) throw new Error('thing');
      const it = itemsOf(n).find(x => x.key === key); if (!it || !it.writable.includes(prop)) throw new Error('not writable');
      if (prop === 'on') return cmd(node, ep, CL.onoff, value ? 'On' : 'Off');
      if (prop === 'brightness') return Number(value) > 0 ? cmd(node, ep, CL.level, 'MoveToLevelWithOnOff', { level: Math.max(1, Math.min(254, Math.round(Number(value) * 2.54))), transitionTime: 0, optionsMask: 0, optionsOverride: 0 }) : cmd(node, ep, CL.onoff, 'Off');
      if (prop === 'lockTarget') return cmd(node, ep, CL.lock, Number(value) ? 'LockDoor' : 'UnlockDoor', {}, 20000);
      if (prop === 'targetPosition') return cmd(node, ep, CL.cover, 'GoToLiftPercentage', { liftPercent100thsValue: Math.round((100 - Math.max(0, Math.min(100, Number(value)))) * 100) });
      if (prop === 'clean' && !value) return cmd(node, ep, CL.rvcState, 'Pause');
      if (prop === 'clean' || prop === 'dock') {   // run mode with the Cleaning tag (0x4001) / Idle tag (0x4000); docking: GoHome (Matter 1.4) or idle mode
        if (prop === 'dock') { try { return await cmd(node, ep, CL.rvcState, 'GoHome'); } catch {} }
        if (prop === 'clean' && (n.attributes[`${ep}/${CL.rvcState}/4`] === 2)) { try { return await cmd(node, ep, CL.rvcState, 'Resume'); } catch {} }
        const modes = n.attributes[`${ep}/${CL.rvcRun}/0`] || []; const tag = prop === 'clean' ? 0x4001 : 0x4000;
        const m = modes.find(x => (x.modeTags || x['2'] || []).some(t => (t.value ?? t['1']) === tag)); if (!m) throw new Error('not writable');
        return cmd(node, ep, CL.rvcRun, 'ChangeToMode', { newMode: m.mode ?? m['1'] });
      }
      throw new Error('not writable');
    },
    close: () => { try { ws && ws.close(); } catch {} },
  };
}
module.exports = { create, itemsOf, zonesOf };
