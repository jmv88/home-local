'use strict';
// Per-device choices for when nobody is at home (set in each device's sheet, all off until the user picks one):
//   tell  - a message when the device is still on N minutes after everyone left
//   off   - switch it off N minutes after everyone left; with "back" it is switched on again when someone comes home
//           (only what Home itself switched off, nothing else)
//   keep  - always on: never switched off by this rule; if it goes off, Home switches it on again after 2 minutes
//           (router or fridge on a smart plug)
//   night   - at a chosen time switch off / send a message if still on (TV after 01:00, "good night" per device)
//   standby - switch off when it draws less than N watts for M minutes (plugs that measure power)
//   idle    - a computer not touched for N minutes (and not busy) is put to sleep, or with idleDo 'tell' only a message
//             (once, until it is used again; needs the newer Home program on it)
//   week    - minutes each device was on while nobody was at home; a message on Monday if awayDevReport is on
// Settings: awayDev {id: {mode, min, back, night, nightDo, standbyW, standbyMin, idleMin, idleDo}}, awayDevReport; state awayDevSt.
const MODES = ['tell', 'off', 'keep'];
const IDLE = [15, 30, 60, 90, 120, 180, 240, 360, 720];   // minutes
const ID = /^[a-z]:[\w:./-]{1,120}$/;
const HM = /^([01]\d|2[0-3]):[0-5]\d$/;
const pick = (v, list, def) => list.includes(Number(v)) ? Number(v) : def;

// one device's choices; an entry stays only when something is chosen
function clean1(v) {
  if (!v || typeof v !== 'object') return null;
  const mode = MODES.includes(v.mode) ? v.mode : '', keep = mode === 'keep';
  const e = { mode, min: pick(v.min, [0, 5, 15, 30, 60, 120], 15), back: mode === 'off' && v.back === true };
  if (!keep && typeof v.night === 'string' && HM.test(v.night)) { e.night = v.night; e.nightDo = v.nightDo === 'tell' ? 'tell' : 'off'; }
  if (!keep && v.standbyW != null && v.standbyW !== '') { const w = Number(v.standbyW); if (Number.isFinite(w) && w > 0 && w <= 200) { e.standbyW = Math.round(w * 10) / 10; e.standbyMin = pick(v.standbyMin, [10, 30, 60, 120], 30); } }
  if (!keep && v.idleMin != null && v.idleMin !== '') { const i = pick(v.idleMin, IDLE, 0); if (i) { e.idleMin = i; e.idleDo = v.idleDo === 'tell' ? 'tell' : 'off'; } }
  return mode || e.night || e.standbyW || e.idleMin ? e : null;
}
function clean(b) {
  const out = {};
  for (const [id, v] of Object.entries(b && typeof b === 'object' ? b : {})) { if (!ID.test(id)) continue; const e = clean1(v); if (e) out[id] = e; }
  if (Object.keys(out).length > 300) throw Object.assign(new Error('too many'), { code: 'value' });
  return out;
}
const weekOf = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const dayOf = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const dur = m => m < 60 ? Math.round(m) + ' min' : (Math.round(m / 6) / 10) + ' h';

function create(ctx) {
  // ctx: getS, setS, items() -> [{id, name, values:{on, power?, idleMin?, cpu?}, offline?}], act(id, 'on', bool),
  //      presence() -> 'home'|'away'|null, push(title, text), note(msg), TK(key, vars), label(item), now() -> ms
  const now = () => (ctx.now ? ctx.now() : Date.now());
  const cfg = () => ctx.getS('awayDev', {}) || {};
  let busy = false;
  async function tick() {
    if (busy) return; busy = true;
    try {
      const c = cfg();
      const S = ctx.getS('awayDevSt', null) || {}; for (const k of ['done', 'offAt', 'night', 'low', 'idle']) S[k] = S[k] || {};
      const p = ctx.presence(); const t = now(); const items = await ctx.items();
      const find = id => items.find(x => x.id === id);
      const nm = x => (ctx.label ? ctx.label(x) : x.name) || x.id;
      const off = async (id, x, key) => { try { await ctx.act(id, 'on', false); ctx.note(ctx.TK(key, { n: nm(x) })); return true; } catch (e) { ctx.push(ctx.TK('adT'), ctx.TK('adFail', { n: nm(x), e: e.message })); return false; } };
      // nobody at home: message / switch off (and on again)
      if (p === 'away') {
        if (!S.since) S.since = t;
        for (const [id, r] of Object.entries(c)) {
          if ((r.mode !== 'off' && r.mode !== 'tell') || S.done[id] || t - S.since < r.min * 60000) continue;
          const x = find(id); if (!x || !x.values || x.values.on !== true) continue;
          if (r.mode === 'off') S.done[id] = (await off(id, x, 'adOffN')) ? 'off' : 'fail';
          else { S.done[id] = 'tell'; ctx.push(ctx.TK('adT'), ctx.TK('adTell', { n: nm(x), m: Math.round((t - S.since) / 60000) })); }
        }
      } else if (p === 'home') {
        for (const [id, how] of Object.entries(S.done)) {
          if (how !== 'off' || !c[id] || !c[id].back) continue;
          const x = find(id); if (!x || !x.values || x.values.on !== false) continue;
          try { await ctx.act(id, 'on', true); ctx.note(ctx.TK('adBackN', { n: nm(x) })); } catch {}
        }
        S.since = null; S.done = {};
      }
      const nowD = new Date(t), mNow = nowD.getHours() * 60 + nowD.getMinutes();
      for (const [id, r] of Object.entries(c)) {
        const x = find(id); const v = x && x.values;
        // always on: back on after 2 minutes off (not when the device cannot be reached)
        if (r.mode === 'keep') {
          if (!v || x.offline || v.on !== false) { delete S.offAt[id]; continue; }
          if (!S.offAt[id]) { S.offAt[id] = t; continue; }
          if (t - S.offAt[id] < 120000) continue;
          delete S.offAt[id];
          try { await ctx.act(id, 'on', true); ctx.push(ctx.TK('adT'), ctx.TK('adKeepOn', { n: nm(x) })); } catch (e) { ctx.push(ctx.TK('adT'), ctx.TK('adFail', { n: nm(x), e: e.message })); }
          continue;
        }
        delete S.offAt[id];
        if (!v) continue;
        // at night: at the chosen time (up to an hour late, once a day) switch off or send a message if still on
        if (r.night) {
          const [h, m] = r.night.split(':').map(Number), at = h * 60 + m, late = (mNow - at + 1440) % 1440;
          if (late < 60 && S.night[id] !== dayOf(t - late * 60000)) {
            S.night[id] = dayOf(t - late * 60000);
            if (v.on === true) { if (r.nightDo === 'tell') ctx.push(ctx.TK('adNightT'), ctx.TK('adNightTell', { n: nm(x), t: r.night })); else await off(id, x, 'adNightN'); }
          }
        }
        // standby: on, but drawing less than N watts for M minutes -> off
        if (r.standbyW && v.on === true && typeof v.power === 'number' && v.power < r.standbyW) {
          if (!S.low[id]) S.low[id] = t;
          else if (t - S.low[id] >= r.standbyMin * 60000) { delete S.low[id]; await off(id, x, 'adStandbyN'); }
        } else delete S.low[id];
        // computer not touched for N minutes (and not busy) -> sleep or a message; once until it is used again
        if (r.idleMin && v.on === true && typeof v.idleMin === 'number') {
          if (v.idleMin < r.idleMin) delete S.idle[id];
          else if (!S.idle[id] && (v.cpu == null || v.cpu < 25)) { S.idle[id] = t; if (r.idleDo === 'tell') ctx.push(ctx.TK('adIdleTT'), ctx.TK('adIdleTell', { n: nm(x), d: dur(v.idleMin) })); else await off(id, x, 'adIdleN'); }
        }
      }
      // this week: how long each device was on while nobody was at home; optional message on Monday
      const wk = weekOf(t);
      if (!S.wk || S.wk.k !== wk) {
        if (S.wk && ctx.getS('awayDevReport', false)) {
          const top = Object.entries(S.wk.m || {}).filter(([, m]) => m >= 30).sort((a, b) => b[1] - a[1]).slice(0, 5);
          if (top.length) ctx.push(ctx.TK('adRepT'), ctx.TK('adRep', { list: top.map(([id, m]) => { const x = find(id); return (x ? nm(x) : id) + ' ' + dur(m); }).join(', ') }));
        }
        S.prevWk = S.wk || null; S.wk = { k: wk, m: {} };
      }
      const dt = S.lastT ? Math.min(5, Math.max(0, (t - S.lastT) / 60000)) : 0; S.lastT = t;
      if (p === 'away' && dt) for (const x of items) if (x.values && x.values.on === true && x.kind !== 'room') S.wk.m[x.id] = Math.round(((S.wk.m[x.id] || 0) + dt) * 10) / 10;
      ctx.setS('awayDevSt', S);
    } finally { busy = false; }
  }
  const view = () => { const S = ctx.getS('awayDevSt', null) || {}; return { cfg: cfg(), report: !!ctx.getS('awayDevReport', false), week: (S.wk && S.wk.m) || {}, lastWeek: (S.prevWk && S.prevWk.m) || {} }; };
  return { tick, clean, view, save: b => { const c = clean(b); ctx.setS('awayDev', c); return c; } };
}

const MSG = {
  de: { adT: 'Niemand zu Hause', adTell: '{n} ist noch an, seit {m} Min. ist niemand zu Hause.', adOffN: '{n} ausgeschaltet: niemand zu Hause', adBackN: '{n} wieder eingeschaltet: jemand ist heimgekommen', adKeepOn: '{n} war aus und ist wieder eingeschaltet (immer an).', adFail: '{n} ließ sich nicht schalten: {e}', adNightT: 'Nacht', adNightTell: '{n} ist um {t} noch an.', adNightN: '{n} ausgeschaltet: Nachtzeit', adStandbyN: '{n} ausgeschaltet: nur noch Standby', adIdleN: '{n} schlafen gelegt: lange nicht benutzt', adIdleTT: 'Computer nicht benutzt', adIdleTell: '{n} ist an und seit {d} nicht benutzt.', adRepT: 'Woche: an, während niemand zu Hause war', adRep: '{list}' },
  en: { adT: 'Nobody at home', adTell: '{n} is still on, nobody has been at home for {m} min.', adOffN: '{n} switched off: nobody at home', adBackN: '{n} switched on again: someone came home', adKeepOn: '{n} was off and is switched on again (always on).', adFail: '{n} could not be switched: {e}', adNightT: 'Night', adNightTell: '{n} is still on at {t}.', adNightN: '{n} switched off: night time', adStandbyN: '{n} switched off: only standby left', adIdleN: '{n} put to sleep: not used for a long time', adIdleTT: 'Computer not used', adIdleTell: '{n} is on and has not been used for {d}.', adRepT: 'Week: on while nobody was at home', adRep: '{list}' },
  ro: { adT: 'Nu e nimeni acasa', adTell: '{n} e inca pornit, nu e nimeni acasa de {m} min.', adOffN: '{n} oprit: nu e nimeni acasa', adBackN: '{n} pornit la loc: a venit cineva acasa', adKeepOn: '{n} era oprit si a fost pornit la loc (mereu pornit).', adFail: '{n} nu a putut fi comandat: {e}', adNightT: 'Noapte', adNightTell: '{n} e inca pornit la {t}.', adNightN: '{n} oprit: e noapte', adStandbyN: '{n} oprit: mai era doar in standby', adIdleN: '{n} pus in somn: nefolosit de mult', adIdleTT: 'Calculator nefolosit', adIdleTell: '{n} e pornit si nu a fost folosit de {d}.', adRepT: 'Saptamana: pornite cand nu era nimeni acasa', adRep: '{list}' },
};
module.exports = { create, clean, MSG, _weekOf: weekOf };
