// Home Assistant bridge over MQTT discovery: every room appears in Home Assistant as a climate entity
// (current temperature, setpoint, heat/off), changes from Home Assistant come back as manual changes here.
'use strict';
const mqtt = require('./mqtt');

function create(url, { rooms, setRoom, prefix = 'homeassistant', base = 'heizlokal' }) {
  const c = mqtt.connect(url, { clientId: 'heizlokal-ha' });
  const known = new Set(); let last = '';
  const slug = id => String(id).replace(/[^a-zA-Z0-9_]/g, '_');
  c.subscribe(base + '/+/set'); c.subscribe(prefix + '/status');
  c.on('message', (topic, payload) => {
    if (topic === prefix + '/status') { if (String(payload) === 'online') { known.clear(); last = ''; } return; }   // HA restarted: announce again
    const m = topic.match(new RegExp('^' + base + '/([^/]+)/set$')); if (!m) return;
    const v = Number(String(payload)); const r = rooms().find(x => slug(x.aid) === m[1]);
    if (r && Number.isFinite(v)) setRoom(r.aid, v).catch(() => {});
  });
  function sync() {
    if (!c.state.connected) return false;
    const list = rooms();
    for (const r of list) {
      const id = slug(r.aid);
      if (!known.has(id)) {
        c.publish(`${prefix}/climate/${base}_${id}/config`, {
          name: null, unique_id: `${base}_${id}`, object_id: `${base}_${id}`,
          device: { identifiers: [`${base}_${id}`], name: r.name, manufacturer: 'Home', model: 'Raum', via_device: base },
          current_temperature_topic: `${base}/${id}/state`, current_temperature_template: '{{ value_json.temp }}',
          temperature_state_topic: `${base}/${id}/state`, temperature_state_template: '{{ value_json.target }}',
          temperature_command_topic: `${base}/${id}/set`, current_humidity_topic: `${base}/${id}/state`, current_humidity_template: '{{ value_json.hum }}',
          mode_state_topic: `${base}/${id}/state`, mode_state_template: '{{ value_json.mode }}', modes: ['heat', 'off'],
          action_topic: `${base}/${id}/state`, action_template: '{{ value_json.action }}',
          min_temp: 5, max_temp: 25, temp_step: 0.5, temperature_unit: 'C', precision: 0.1,
        }, true);
        known.add(id);
      }
    }
    const st = JSON.stringify(list.map(r => [r.aid, r.temp, r.target, r.off, r.heating, r.humidity]));
    if (st !== last) {
      for (const r of list) c.publish(`${base}/${slug(r.aid)}/state`, { temp: r.temp, target: r.target, hum: r.humidity ?? null, mode: r.off ? 'off' : 'heat', action: r.off ? 'off' : r.heating ? 'heating' : 'idle' }, true);
      last = st;
    }
    return true;
  }
  return { sync, info: () => ({ connected: c.state.connected, error: c.state.error, rooms: known.size }), close: () => c.end() };
}
module.exports = { create };
