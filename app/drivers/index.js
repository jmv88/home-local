// Driver registry. Each driver: { name, status(), set(devId, target, mode), discover(), pair(id, pin), unpair() }.
// status() -> { paired, at, error?, zones: [{ aid, name, temp, target, mode (0 off, 1 heat, 3 auto), heating (1/0), humidity, batteryLow, battery }] }
// homekit: tado V3/V3+, Netatmo, ecobee, Eve ... via hk/hk_server.py
// zigbee:  radiator thermostats without a vendor bridge, USB stick + zigbee2mqtt (MQTT_URL=mqtt://127.0.0.1:1883)
// matter:  every device with the Matter logo (lights, plugs, sensors, locks, blinds, vacuums) via python-matter-server (MATTER_URL=ws://127.0.0.1:5580/ws)
'use strict';
function load(env) {
  if (env.HK_URL === 'mock') return { mock: require('./mock').create() };
  const d = {};
  if (env.HK_URL !== 'off') d.homekit = require('./homekit').create(env.HK_URL);
  if (env.MATTER_URL && env.MATTER_URL !== 'off') d.matter = require('./matter').create(env.MATTER_URL);
  if (env.MQTT_URL) d.zigbee = require('./zigbee').create(env.MQTT_URL, env.Z2M_BASE || 'zigbee2mqtt');
  return d;
}
module.exports = { load };
