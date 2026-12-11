// Simulated house for demos and tests: 4 rooms (5 radiators) with a simple heat model, no tado needed (HK_URL=mock).
'use strict';
function create() {
  const initial = () => [
    { aid: 2, name: 'Wohnzimmer', temp: 20.6, target: 21, mode: 3, humidity: 46, loss: 0.5, power: 2.2 },
    { aid: 3, name: 'Arbeitszimmer', temp: 19.8, target: 20, mode: 3, humidity: 44, loss: 0.6, power: 2.6 },
    { aid: 4, name: 'Bad', temp: 21.4, target: 22, mode: 3, humidity: 61, loss: 1.3, power: 3.4, batteryLow: 1 },
    { aid: 5, name: 'Schlafzimmer', temp: 18.9, target: 18, mode: 3, humidity: 52, loss: 0.4, power: 1.8 },
    { aid: 6, name: 'Wohnzimmer Fenster', temp: 20.4, target: 21, mode: 3, humidity: 47, loss: 0.55, power: 2.0 },   // second radiator in the living room
  ];
  const rooms = initial();
  let paired = true; let last = Date.now();
  function step() {
    const h = (Date.now() - last) / 3600000; last = Date.now();
    for (const r of rooms) {
      const heat = r.mode !== 0 && r.temp < r.target - 0.1;
      if (r.windowUntil && Date.now() < r.windowUntil) { r.temp -= 40 * h; r.humidity = Math.max(35, r.humidity - 20 * h); r.heating = 0; r.temp = Math.round(r.temp * 100) / 100; continue; }
      r.heating = heat ? 1 : 0;
      r.temp += (heat ? r.power : 0) * h - r.loss * h * (r.temp - 8) / 12;
      r.temp = Math.round(r.temp * 100) / 100;
    }
  }
  async function call(method, p, body) {
    step();
    if (p === '/status') return paired ? { paired: true, at: Date.now(), zones: rooms.map(r => ({ aid: r.aid, name: r.name, temp: Math.round(r.temp * 10) / 10, target: r.target, mode: r.mode, heating: r.heating, humidity: Math.round(r.humidity), batteryLow: r.batteryLow || 0, battery: null })) } : { paired: false };
    if (p === '/set') { const r = rooms.find(x => x.aid === Number(body.aid)); if (!r) throw new Error('unknown aid'); if (body.target != null) r.target = Number(body.target); if (body.mode != null) r.mode = Number(body.mode); return { ok: true }; }
    if (p === '/discover') return [{ id: 'aa:bb:cc:dd:ee:ff', name: 'tado Internet Bridge IB1234567890', model: 'IB01', paired: paired, category: 2 }];
    if (p === '/pair') { if (!/^\d{3}-?\d{2}-?\d{3}$/.test(String(body.pin))) throw new Error('code must have 8 digits'); paired = true; return { ok: true }; }
    if (p === '/unpair') { paired = false; return { ok: true }; }
    throw new Error('not found');
  }
  return {
    name: 'mock',
    status: () => call('GET', '/status'),
    set: (aid, target, mode) => call('POST', '/set', { aid, target, mode }),
    discover: () => call('GET', '/discover'),
    pair: (id, pin) => call('POST', '/pair', { id, pin }),
    unpair: () => call('POST', '/unpair'),
    // demo: a room thermometer in the living room (reads a bit cooler than the radiator) and a window contact in the bathroom
    sens: { contactOpen: false, tempDelta: -0.8 },
    async sensors() { const lr = rooms.find(r => r.aid === 2), bad = rooms.find(r => r.aid === 4); const now = Date.now();
      return [{ id: 's1', name: 'Thermometer Wohnzimmer', model: 'Aqara WSDCGQ11LM', kind: 'temp', temp: Math.round((lr.temp + this.sens.tempDelta) * 10) / 10, hum: Math.round(lr.humidity), contact: null, battery: 82, at: now },
        { id: 's2', name: 'Fensterkontakt Bad', model: 'Aqara MCCGQ11LM', kind: 'contact', temp: null, hum: null, contact: !this.sens.contactOpen, battery: 64, at: now }]; },
    locks: {}, async lock(aid, on) { this.locks[aid] = !!on; return { ok: true }; }, caps: () => ({ lock: true, ext: false }),   // demo: like a Zigbee model with child lock
    // demo HomeKit accessories (a bridge with lights, a plug, a purifier, sensors, a blind and a lock)
    hk: [
      { key: 'hk-demo/2/8', kind: 'light', name: 'Stehlampe', values: { on: true, brightness: 60 }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } },
      { key: 'hk-demo/3/8', kind: 'light', name: 'Esstisch', values: { on: false, brightness: 80 }, writable: ['on', 'brightness'], range: { brightness: [0, 100, 1] } },
      { key: 'hk-demo/4/8', kind: 'outlet', name: 'Kaffeemaschine', values: { on: false, inUse: false }, writable: ['on'], range: {} },
      { key: 'hk-demo/5/8', kind: 'purifier', name: 'Luftreiniger', values: { active: 1, purifierState: 2, speed: 40 }, writable: ['active', 'speed'], range: { speed: [0, 100, 1] } },
      { key: 'hk-demo/5/12', kind: 'air', name: 'Luftreiniger', values: { airQuality: 1, pm25: 4 }, writable: [], range: {} },
      { key: 'hk-demo/6/8', kind: 'contact', name: 'Haustür', values: { contact: 0 }, writable: [], range: {} },
      { key: 'hk-demo/7/8', kind: 'cover', name: 'Rollladen Wohnzimmer', values: { position: 100, targetPosition: 100 }, writable: ['targetPosition'], range: { targetPosition: [0, 100, 1] } },
      { key: 'hk-demo/8/8', kind: 'lock', name: 'Türschloss', values: { lock: 1, lockTarget: 1 }, writable: ['lockTarget'], range: {} },
      { key: 'hk-demo/9/8', kind: 'motion', name: 'Flur Bewegung', values: { motion: false }, writable: [], range: {} },
    ],
    things() { return JSON.parse(JSON.stringify(this.hk)); },
    thing(key, prop, value) { const t = this.hk.find(x => x.key === key); if (!t || !t.writable.includes(prop)) throw new Error('not writable'); t.values[prop] = value;
      if (prop === 'targetPosition') t.values.position = value; if (prop === 'lockTarget') t.values.lock = value; if (prop === 'active') t.values.purifierState = value ? 2 : 0; if (prop === 'brightness' && value > 0) t.values.on = true; },
    rooms,
    openWindow(aid, minutes) { const r = rooms.find(x => x.aid === Number(aid)); if (r) r.windowUntil = Date.now() + minutes * 60000; },
    reset() { const f = initial(); rooms.forEach((r, i) => Object.assign(r, f[i])); paired = true; last = Date.now(); },
  };
}
module.exports = { create };
