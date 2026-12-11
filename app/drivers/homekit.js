// Driver: any HomeKit thermostat on the local network (tado V3/V3+ bridge, Netatmo, ecobee, Eve, ...).
// Talks to hk/hk_server.py (aiohomekit) over HTTP on localhost. Device ids are the HomeKit accessory ids.
'use strict';
function create(url) {
  async function call(method, p, body) {
    const r = await fetch(url + p, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(p === '/pair' ? 300000 : 25000) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'HomeKit ' + r.status);
    return j;
  }
  return {
    name: 'homekit',
    status: () => call('GET', '/status'),                      // {paired, zones:[{aid,name,temp,target,mode,heating,humidity,batteryLow,battery}]}
    // first pairing: numeric accessory ids (unchanged ids for existing installs); further pairings "alias/aid"
    set: (aid, target, mode) => call('POST', '/set', { aid: /\//.test(String(aid)) ? String(aid) : Number(aid), target, mode }),
    things: () => call('GET', '/things'),                     // {things:[{key, alias, aid, kind, name, values, writable, range}]}
    thing: (key, prop, value) => call('POST', '/thing', { key, prop, value }),
    // older hk_server (owner's casa-homekit) has no /pairings: fall back to the aliases in /health
    pairings: () => call('GET', '/pairings').catch(async e => {
      if (!/not found|404/.test(e.message)) throw e;
      const h = await call('GET', '/health');
      return { pairings: (h.loaded || h.saved || []).map(alias => ({ alias, id: null })) };
    }),
    discover: () => call('GET', '/discover'),
    pair: (id, pin) => call('POST', '/pair', { id, pin }),
    unpair: alias => call('POST', '/unpair', alias ? { alias } : {}),
  };
}
module.exports = { create };
