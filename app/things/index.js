'use strict';
// devices beyond the heating ("things"): one module per kind. A module has
//   label {de,en,ro}, fields [{k, type, secret?, req?, options?, when?}], poll(cfg) -> state, optional snap/live/act
const KINDS = { camera: require('./camera'), ...require('./local') };
const MORE = require('./more'); for (const k of ['sunspec', 'esphome', 'sonos']) KINDS[k] = MORE[k];
const MORE3 = require('./more3'); for (const k of ['kasa', 'tapo', 'samsungtv', 'cast']) KINDS[k] = MORE3[k];
const MORE4 = require('./more4'); for (const k of ['synology', 'sysmon', 'gridco2', 'reolink']) KINDS[k] = MORE4[k];
const MORE6 = require('./more6'); for (const k of ['dlna', 'androidtv', 'appletv']) KINDS[k] = MORE6[k];
const MORE5 = require('./more5'); for (const k of ['zwave', 'unifi']) KINDS[k] = MORE5[k];
const MORE2 = require('./more2'); for (const k of ['printer', 'netdev', 'pvfc', 'http']) KINDS[k] = MORE2[k];
const SECRET = '••••••';
// cfg for the browser: secrets never leave the server
function publicCfg(kind, cfg) { const K = KINDS[kind]; const o = { ...cfg }; if (K) for (const f of K.fields) if (f.secret && o[f.k]) o[f.k] = SECRET; return o; }
// cfg from the browser: keep the old secret when the placeholder comes back, check types
function cleanCfg(kind, input, old = {}) {
  const K = KINDS[kind]; if (!K) throw new Error('kind');
  const out = {};
  for (const f of K.fields) {
    let v = input[f.k]; if (v == null || v === '') v = f.def ?? '';
    if (f.secret && v === SECRET) v = old[f.k] || '';
    v = String(v).trim().slice(0, 500);
    if (f.type === 'select' && !f.options.includes(v)) throw new Error('field:' + f.k);
    if (f.type === 'url' && v) { let u; try { u = new URL(v); } catch { throw new Error('field:' + f.k); } if (!/^https?:$/.test(u.protocol)) throw new Error('field:' + f.k); }
    const shown = !f.when || Object.entries(f.when).every(([a, b]) => out[a] === b);
    if (f.req && shown && !v) throw new Error('field:' + f.k);
    out[f.k] = shown ? v : '';
  }
  return out;
}
// hosted on our server: only what works over the internet (cameras with a public address, Shelly Cloud)
const kinds = () => Object.values(KINDS).filter(K => process.env.HOSTED !== '1' || ['camera', 'shellycloud', 'pvfc', 'http', 'gridco2'].includes(K.kind)).map(K => ({ kind: K.kind, label: K.label, multi: !!K.multi, fields: K.fields.map(f => ({ ...f })) }));
module.exports = { KINDS, SECRET, publicCfg, cleanCfg, kinds };
