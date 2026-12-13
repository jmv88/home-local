'use strict';
// Per-device choices for when nobody is at home (set in each device's sheet, all off until the user picks one):
//   tell  - a message when the device is still on N minutes after everyone left
//   off   - switch it off N minutes after everyone left; with "back" it is switched on again when someone comes home
//           (only what Home itself switched off, nothing else)
//   keep  - always on: never switched off by this rule; if it goes off, Home switches it on again after 2 minutes
//           (router or fridge on a smart plug)
// Settings: awayDev {id: {mode, min, back}}, state in awayDevSt {since, done: {id: 'off'|'tell'}, offAt: {id: ms}}.
const MODES = ['tell', 'off', 'keep'];
const ID = /^[a-z]:[\w:./-]{1,120}$/;

function clean(b) {
  const out = {};
  for (const [id, v] of Object.entries(b && typeof b === 'object' ? b : {})) {
    if (!ID.test(id) || !v || !MODES.includes(v.mode)) continue;
    const min = Math.round(Number(v.min)); out[id] = { mode: v.mode, min: [0, 5, 15, 30, 60, 120].includes(min) ? min : 15, back: v.mode === 'off' && v.back === true };
  }
  if (Object.keys(out).length > 300) throw Object.assign(new Error('too many'), { code: 'value' });
  return out;
}

function create(ctx) {
  // ctx: getS, setS, items() -> [{id, name, values:{on}, canOff?}], act(id, 'on', bool), presence() -> 'home'|'away'|null,
  //      push(title, text), note(msg), TK(key, vars), label(item) -> name in the chosen language, now() -> ms
  const now = () => (ctx.now ? ctx.now() : Date.now());
  const cfg = () => ctx.getS('awayDev', {}) || {};
  let busy = false;
  async function tick() {
    const c = cfg(); if (!Object.keys(c).length || busy) return;
    busy = true;
    try {
      const S = ctx.getS('awayDevSt', null) || { since: null, done: {}, offAt: {} }; S.done = S.done || {}; S.offAt = S.offAt || {};
      const p = ctx.presence(); const t = now(); const items = await ctx.items();
      const find = id => items.find(x => x.id === id);
      const nm = x => (ctx.label ? ctx.label(x) : x.name) || x.id;
      if (p === 'away') {
        if (!S.since) S.since = t;
        for (const [id, r] of Object.entries(c)) {
          if ((r.mode !== 'off' && r.mode !== 'tell') || S.done[id] || t - S.since < r.min * 60000) continue;
          const x = find(id); if (!x || !x.values || x.values.on !== true) continue;
          if (r.mode === 'off') {
            try { await ctx.act(id, 'on', false); S.done[id] = 'off'; ctx.note(ctx.TK('adOffN', { n: nm(x) })); }
            catch (e) { S.done[id] = 'fail'; ctx.push(ctx.TK('adT'), ctx.TK('adFail', { n: nm(x), e: e.message })); }
          } else { S.done[id] = 'tell'; ctx.push(ctx.TK('adT'), ctx.TK('adTell', { n: nm(x), m: Math.round((t - S.since) / 60000) })); }
        }
      } else if (p === 'home') {
        for (const [id, how] of Object.entries(S.done)) {
          if (how !== 'off' || !c[id] || !c[id].back) continue;
          const x = find(id); if (!x || !x.values || x.values.on !== false) continue;
          try { await ctx.act(id, 'on', true); ctx.note(ctx.TK('adBackN', { n: nm(x) })); } catch {}
        }
        S.since = null; S.done = {};
      }
      // always on: back on after 2 minutes off (not when the device cannot be reached)
      for (const [id, r] of Object.entries(c)) {
        if (r.mode !== 'keep') { delete S.offAt[id]; continue; }
        const x = find(id); if (!x || !x.values || x.offline || x.values.on !== false) { delete S.offAt[id]; continue; }
        if (!S.offAt[id]) { S.offAt[id] = t; continue; }
        if (t - S.offAt[id] < 120000) continue;
        delete S.offAt[id];
        try { await ctx.act(id, 'on', true); ctx.push(ctx.TK('adT'), ctx.TK('adKeepOn', { n: nm(x) })); } catch (e) { ctx.push(ctx.TK('adT'), ctx.TK('adFail', { n: nm(x), e: e.message })); }
      }
      ctx.setS('awayDevSt', S);
    } finally { busy = false; }
  }
  return { tick, clean, view: () => ({ cfg: cfg(), st: ctx.getS('awayDevSt', null) }), save: b => { const c = clean(b); ctx.setS('awayDev', c); return c; } };
}

const MSG = {
  de: { adT: 'Niemand zu Hause', adTell: '{n} ist noch an, seit {m} Min. ist niemand zu Hause.', adOffN: '{n} ausgeschaltet: niemand zu Hause', adBackN: '{n} wieder eingeschaltet: jemand ist heimgekommen', adKeepOn: '{n} war aus und ist wieder eingeschaltet (immer an).', adFail: '{n} ließ sich nicht schalten: {e}' },
  en: { adT: 'Nobody at home', adTell: '{n} is still on, nobody has been at home for {m} min.', adOffN: '{n} switched off: nobody at home', adBackN: '{n} switched on again: someone came home', adKeepOn: '{n} was off and is switched on again (always on).', adFail: '{n} could not be switched: {e}' },
  ro: { adT: 'Nu e nimeni acasa', adTell: '{n} e inca pornit, nu e nimeni acasa de {m} min.', adOffN: '{n} oprit: nu e nimeni acasa', adBackN: '{n} pornit la loc: a venit cineva acasa', adKeepOn: '{n} era oprit si a fost pornit la loc (mereu pornit).', adFail: '{n} nu a putut fi comandat: {e}' },
};
module.exports = { create, clean, MSG };
