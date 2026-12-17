'use strict';
// "If Home stops" (0.98.0, owner 2026-12-17): what every room does when Home is switched off or crashes.
// own  = the device has its own plan and goes back to it (FRITZ!Box at its next switching time)
// last = the device keeps the temperature Home set last, until someone changes it
// tado (HomeKit) is 'last' unless the tado app is set to end manual changes at the next time block; then Home's plan,
// copied into the tado app, takes over (see tadoimport.js write).
const OWN = new Set(['fritz']);
function room(z, devIds) {
  const drv = [...new Set(devIds.map(id => String(id).split(':')[0]))];
  const own = drv.filter(d => OWN.has(d)).length;
  const behave = own === drv.length && own ? 'own' : own ? 'mixed' : 'last';
  const off = z.mode === 0 || (z.target != null && z.target <= 5);
  const stays = off ? null : z.target != null ? Number(z.target) : null;
  const risk = behave === 'own' ? null : off || (stays != null && stays < 12) ? 'cold' : stays != null && stays >= 24 ? 'warm' : null;
  return { aid: z.aid, drv, hk: drv.includes('homekit'), behave, off, stays, risk };
}
module.exports = { room, OWN };
