'use strict';
// "Wenn-Dann" rules and scenes (owner 2026-12-13: "add everything Home Assistant has, and improve it").
// What Home Assistant calls automations, as plain sentences without YAML:
//   WHEN  a time / sunrise or sunset / a device value (optionally held for N minutes) / presence / an open window /
//         a cheap or dear power hour
//   IF    every condition holds (time window, days, presence, day or night, a device value)
//   THEN  switch or dim a device, set a room temperature (until the next plan change), send a push message,
//         run a scene, wait N minutes
// Better than the original: a test button that shows what would happen now without switching anything, a "why"
// trace for every run and every skipped run, loop protection, and edge triggers that never fire at start-up.
// Rooms are items too ('r:<aid>', values temp, hum, target, window), so one rule language covers heating and devices.

const MIN = 60000;
const hm = s => { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(s || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ID = /^[a-z]:[\w:.\-/]{1,160}$/;
const PROP = /^[a-zA-Z]{1,20}$/;
const OPS = ['>', '<', '=', '!='];
const num = (x, lo, hi) => { const v = Number(x); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null; };
const str = (x, n) => String(x == null ? '' : x).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const newId = () => Math.random().toString(36).slice(2, 10);

function cmp(a, op, b) {
  if (a == null) return false;
  if (typeof b === 'boolean' || typeof a === 'boolean') { const x = !!a, y = !!b; return op === '!=' ? x !== y : x === y; }
  const x = Number(a), y = Number(b); if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return op === '>' ? x > y : op === '<' ? x < y : op === '=' ? Math.abs(x - y) < 1e-9 : Math.abs(x - y) >= 1e-9;
}
const inWindow = (from, to, m) => { const a = hm(from), b = hm(to); if (a == null || b == null) return true; return a <= b ? m >= a && m < b : m >= a || m < b; };

// ── validation: everything a rule may contain, nothing else ──
function cleanWhen(w) {
  if (!w || typeof w !== 'object') throw Object.assign(new Error('when'), { code: 'when' });
  const days = Array.isArray(w.days) ? [...new Set(w.days.map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))] : [0, 1, 2, 3, 4, 5, 6];
  switch (w.type) {
    case 'time': if (hm(w.at) == null) throw Object.assign(new Error('time'), { code: 'time' }); return { type: 'time', at: w.at, days };
    case 'sun': return { type: 'sun', ev: w.ev === 'rise' ? 'rise' : 'set', off: Math.round(num(w.off, -240, 240) || 0), days };
    case 'value': {
      if (!ID.test(String(w.id || '')) || !PROP.test(String(w.prop || '')) || !OPS.includes(w.op)) throw Object.assign(new Error('value'), { code: 'value' });
      const v = typeof w.v === 'boolean' ? w.v : num(w.v, -100000, 100000); if (v == null) throw Object.assign(new Error('value'), { code: 'value' });
      return { type: 'value', id: w.id, prop: w.prop, op: w.op, v, forMin: Math.round(num(w.forMin, 0, 1440) || 0) };
    }
    case 'presence': return { type: 'presence', state: w.state === 'away' ? 'away' : 'home' };
    case 'price': return { type: 'price', level: w.level === 'dear' ? 'dear' : 'cheap' };
    default: throw Object.assign(new Error('when'), { code: 'when' });
  }
}
function cleanIf(c) {
  if (!c || typeof c !== 'object') return null;
  switch (c.type) {
    case 'time': return hm(c.from) != null && hm(c.to) != null ? { type: 'time', from: c.from, to: c.to } : null;
    case 'days': { const d = Array.isArray(c.days) ? [...new Set(c.days.map(Number).filter(x => Number.isInteger(x) && x >= 0 && x <= 6))] : []; return d.length ? { type: 'days', days: d } : null; }
    case 'presence': return { type: 'presence', state: c.state === 'away' ? 'away' : 'home' };
    case 'sun': return { type: 'sun', is: c.is === 'night' ? 'night' : 'day' };
    case 'value': { if (!ID.test(String(c.id || '')) || !PROP.test(String(c.prop || '')) || !OPS.includes(c.op)) return null; const v = typeof c.v === 'boolean' ? c.v : num(c.v, -100000, 100000); return v == null ? null : { type: 'value', id: c.id, prop: c.prop, op: c.op, v }; }
    default: return null;
  }
}
function cleanDo(a) {
  if (!a || typeof a !== 'object') return null;
  switch (a.type) {
    case 'device': {
      if (!ID.test(String(a.id || '')) || String(a.id).startsWith('r:')) return null;
      if (a.prop === 'on' && typeof a.v === 'boolean') return { type: 'device', id: a.id, prop: 'on', v: a.v };
      if (a.prop === 'brightness') { const v = num(a.v, 0, 100); return v == null ? null : { type: 'device', id: a.id, prop: 'brightness', v: Math.round(v) }; }
      return null;
    }
    case 'room': { if (!/^r:[\w:.\-/]{1,160}$/.test(String(a.id || ''))) return null; const t = num(a.temp, 5, 25); return t == null ? null : { type: 'room', id: a.id, temp: Math.round(t * 2) / 2 }; }
    case 'push': { const text = str(a.text, 200); return text ? { type: 'push', text } : null; }
    case 'scene': return typeof a.sid === 'string' && /^[a-z0-9]{1,12}$/.test(a.sid) ? { type: 'scene', sid: a.sid } : null;
    case 'wait': { const m = num(a.min, 1, 720); return m == null ? null : { type: 'wait', min: Math.round(m) }; }
    case 'http': {   // call another system: GET or POST to an address (like Home Assistant's rest_command)
      const url = str(a.url, 300); let u; try { u = new URL(url); } catch { return null; } if (!/^https?:$/.test(u.protocol)) return null;
      const method = a.method === 'POST' ? 'POST' : 'GET'; return { type: 'http', method, url, body: method === 'POST' ? str(a.body, 1000) : '' };
    }
    default: return null;
  }
}
function cleanRule(r) {
  if (!r || typeof r !== 'object') throw Object.assign(new Error('rule'), { code: 'rule' });
  const name = str(r.name, 60); if (!name) throw Object.assign(new Error('name'), { code: 'name' });
  const acts = (Array.isArray(r.do) ? r.do : []).slice(0, 12).map(cleanDo).filter(Boolean);
  if (!acts.some(a => a.type !== 'wait')) throw Object.assign(new Error('do'), { code: 'do' });
  return { id: typeof r.id === 'string' && /^[a-z0-9]{1,12}$/.test(r.id) ? r.id : newId(), name, on: r.on !== false, when: cleanWhen(r.when), if: (Array.isArray(r.if) ? r.if : []).slice(0, 8).map(cleanIf).filter(Boolean), do: acts };
}
function cleanScene(s) {
  if (!s || typeof s !== 'object') throw Object.assign(new Error('scene'), { code: 'scene' });
  const name = str(s.name, 60); if (!name) throw Object.assign(new Error('name'), { code: 'name' });
  const acts = (Array.isArray(s.do) ? s.do : []).slice(0, 40).map(cleanDo).filter(a => a && (a.type === 'device' || a.type === 'room'));
  if (!acts.length) throw Object.assign(new Error('do'), { code: 'do' });
  return { id: typeof s.id === 'string' && /^[a-z0-9]{1,12}$/.test(s.id) ? s.id : newId(), name, do: acts };
}

function create(ctx) {
  // ctx: getS, setS, items() -> device items + room items, act(id, prop, v), roomSet(id, temp, who), push(title, text),
  //      note(msg), TK(key, vars), presence() -> 'home' | 'away' | null, sun() -> {rise, set} (ms, today) | null,
  //      price() -> 'cheap' | 'dear' | 'mid' | null, now() -> Date
  const now = () => (ctx.now ? ctx.now() : new Date());
  const cfg = () => { const c = ctx.getS('autos', null) || {}; return { rules: Array.isArray(c.rules) ? c.rules : [], scenes: Array.isArray(c.scenes) ? c.scenes : [] }; };
  const st = { prev: {}, since: {}, fired: {}, hour: {}, loopNoted: {}, busy: false };
  const runs = () => ctx.getS('autosRuns', {}) || {};
  function trace(rid, entry) { const R = runs(); R[rid] = [{ at: now().getTime(), ...entry }, ...(R[rid] || [])].slice(0, 20); ctx.setS('autosRuns', R); }

  const valOf = (items, id, prop) => { const x = items.find(i => i.id === id); return x && x.values ? x.values[prop] : undefined; };
  // the trigger's condition right now (true / false), for edge detection; time and sun are moments, not states
  function triggerState(w, items, d) {
    if (w.type === 'value') return cmp(valOf(items, w.id, w.prop), w.op, w.v);
    if (w.type === 'presence') { const p = ctx.presence(); return p == null ? null : p === w.state; }
    if (w.type === 'price') { const p = ctx.price(d.getTime()); return p == null ? null : p === w.level; }
    return null;
  }
  function sunAt(w, d) { const s = ctx.sun(); if (!s) return null; const base = w.ev === 'rise' ? s.rise : s.set; return base == null ? null : base + w.off * MIN; }
  // does the trigger fire in this tick?
  function fires(r, items, d) {
    const w = r.when, m = d.getHours() * 60 + d.getMinutes(), day = ymd(d);
    if (w.type === 'time') { if (!w.days.includes(d.getDay()) || m !== hm(w.at)) return false; const k = day + w.at; if (st.fired[r.id] === k) return false; st.fired[r.id] = k; return true; }
    if (w.type === 'sun') {
      if (!w.days.includes(d.getDay())) return false; const at = sunAt(w, d); if (at == null) return false;
      const t = d.getTime(); if (t < at || t - at > 5 * MIN || st.fired[r.id] === day) return false; st.fired[r.id] = day; return true;
    }
    const cur = triggerState(w, items, d); if (cur == null) return false;
    const key = r.id + JSON.stringify(w);
    if (!(key in st.prev)) { st.prev[key] = cur; st.since[key] = cur ? d.getTime() : null; st.fired[key] = cur; return false; }   // start-up: learn, never fire
    if (cur && !st.prev[key]) { st.since[key] = d.getTime(); st.fired[key] = false; }
    if (!cur) { st.since[key] = null; st.fired[key] = false; }
    st.prev[key] = cur;
    if (!cur || st.fired[key]) return false;
    if (w.forMin && d.getTime() - st.since[key] < w.forMin * MIN) return false;
    st.fired[key] = true; return true;
  }
  function condOk(c, items, d) {
    const m = d.getHours() * 60 + d.getMinutes();
    if (c.type === 'time') return { ok: inWindow(c.from, c.to, m) };
    if (c.type === 'days') return { ok: c.days.includes(d.getDay()) };
    if (c.type === 'presence') { const p = ctx.presence(); return { ok: p === c.state, cur: p }; }
    if (c.type === 'sun') { const s = ctx.sun(); if (!s || s.rise == null || s.set == null) return { ok: false, cur: null }; const day = d.getTime() >= s.rise && d.getTime() < s.set; return { ok: c.is === 'day' ? day : !day, cur: day ? 'day' : 'night' }; }
    if (c.type === 'value') { const v = valOf(items, c.id, c.prop); return { ok: cmp(v, c.op, c.v), cur: v ?? null }; }
    return { ok: false };
  }

  async function doActs(acts, who, depth = 0, rid = null) {
    const out = [];
    for (let i = 0; i < acts.length; i++) {
      const a = acts[i];
      try {
        if (a.type === 'wait') {   // the rest runs later (kept across restarts)
          const W = ctx.getS('autosWait', []) || []; W.push({ at: now().getTime() + a.min * MIN, acts: acts.slice(i + 1), who, rid }); ctx.setS('autosWait', W.slice(-50));
          out.push({ type: 'wait', ok: true, min: a.min }); return out;
        }
        if (a.type === 'device') await ctx.act(a.id, a.prop, a.v);
        else if (a.type === 'room') await ctx.roomSet(a.id, a.temp, who);
        else if (a.type === 'push') await ctx.push(who, a.text);
        else if (a.type === 'http') { if (!ctx.http) throw new Error('http'); await ctx.http(a); }
        else if (a.type === 'scene') { if (depth > 2) throw new Error('depth'); const s = cfg().scenes.find(x => x.id === a.sid); if (!s) throw new Error('scene'); await doActs(s.do, who, depth + 1); }
        out.push({ type: a.type, id: a.id || a.sid || null, ok: true });
      } catch (e) { out.push({ type: a.type, id: a.id || a.sid || null, ok: false, err: String(e.message || e).slice(0, 80) }); }
    }
    return out;
  }

  async function tick() {
    if (st.busy) return; st.busy = true;
    try {
      const d = now(); const c = cfg();
      // waiting steps whose time has come
      const W = ctx.getS('autosWait', []) || []; const due = W.filter(x => x.at <= d.getTime());
      if (due.length) { ctx.setS('autosWait', W.filter(x => x.at > d.getTime())); for (const x of due) { const res = await doActs(x.acts, x.who, 0, x.rid); if (x.rid) trace(x.rid, { kind: 'cont', acts: res }); } }
      const active = c.rules.filter(r => r.on !== false); if (!active.length) return;
      let items = []; try { items = await ctx.items(); } catch {}
      for (const r of active) {
        let f = false; try { f = fires(r, items, d); } catch {} if (!f) continue;
        const conds = r.if.map(x => ({ type: x.type, ...condOk(x, items, d) }));
        if (conds.some(x => !x.ok)) { trace(r.id, { kind: 'skip', conds }); continue; }
        const H = (st.hour[r.id] || []).filter(t => d.getTime() - t < 3600000);
        if (H.length >= 12) { if (!st.loopNoted[r.id]) { st.loopNoted[r.id] = true; ctx.note(ctx.TK('autoLoop', { n: r.name })); } trace(r.id, { kind: 'loop', conds }); continue; }
        st.loopNoted[r.id] = false; H.push(d.getTime()); st.hour[r.id] = H;
        const res = await doActs(r.do, r.name, 0, r.id);
        trace(r.id, { kind: 'run', conds, acts: res });
        ctx.note(ctx.TK(res.every(x => x.ok) ? 'autoRan' : 'autoErr', { n: r.name }));
      }
    } finally { st.busy = false; }
  }

  // test without switching anything: does the trigger hold now / when is it next, each condition, each action
  async function test(rule) {
    const r = cleanRule(rule); const d = now(); let items = []; try { items = await ctx.items(); } catch {}
    const w = r.when; const trig = { type: w.type };
    if (w.type === 'time') { const t = hm(w.at); let next = null; for (let i = 0; i < 8 && next == null; i++) { const x = new Date(d); x.setDate(x.getDate() + i); x.setHours(Math.floor(t / 60), t % 60, 0, 0); if (x > d && w.days.includes(x.getDay())) next = x.getTime(); } trig.next = next; }
    else if (w.type === 'sun') { const at = sunAt(w, d); trig.next = at != null && at > d.getTime() ? at : null; trig.known = at != null; }
    else { trig.now = triggerState(w, items, d); if (w.type === 'value') { trig.cur = valOf(items, w.id, w.prop) ?? null; trig.found = items.some(i => i.id === w.id); } }
    const conds = r.if.map(x => ({ type: x.type, ...condOk(x, items, d) }));
    const S = cfg().scenes;
    const acts = r.do.map(a => ({ type: a.type, ok: a.type === 'device' || a.type === 'room' ? items.some(i => i.id === a.id && !i.offline) : a.type === 'scene' ? S.some(s => s.id === a.sid) : true, id: a.id || a.sid || null }));
    return { trigger: trig, conds, acts, wouldRun: conds.every(x => x.ok) };
  }

  function save(b) {
    const c = cfg();
    if (Array.isArray(b.rules)) c.rules = b.rules.slice(0, 60).map(cleanRule);
    if (Array.isArray(b.scenes)) c.scenes = b.scenes.slice(0, 40).map(cleanScene);
    const ids = new Set(c.scenes.map(s => s.id)); for (const r of c.rules) r.do = r.do.filter(a => a.type !== 'scene' || ids.has(a.sid));
    ctx.setS('autos', c);
    const R = runs(); for (const k of Object.keys(R)) if (!c.rules.some(r => r.id === k)) delete R[k]; ctx.setS('autosRuns', R);
    return c;
  }
  async function runRule(id, who) { const r = cfg().rules.find(x => x.id === id); if (!r) throw Object.assign(new Error('rule'), { code: 'rule' }); const res = await doActs(r.do, who, 0, r.id); trace(r.id, { kind: 'hand', acts: res }); return res; }
  async function runScene(id, who) { const s = cfg().scenes.find(x => x.id === id); if (!s) throw Object.assign(new Error('scene'), { code: 'scene' }); const res = await doActs(s.do, who); ctx.note(ctx.TK('sceneRan', { n: s.name })); return res; }
  // a scene from how the chosen devices are right now
  async function snapshot(ids) {
    const items = await ctx.items(); const out = [];
    for (const id of (Array.isArray(ids) ? ids : []).slice(0, 40)) {
      const x = items.find(i => i.id === id); if (!x || !x.values) continue;
      if (id.startsWith('r:')) { if (x.values.target != null) out.push({ type: 'room', id, temp: x.values.target }); continue; }
      if (typeof x.values.on === 'boolean') out.push({ type: 'device', id, prop: 'on', v: x.values.on });
      if (x.values.on && typeof x.values.brightness === 'number') out.push({ type: 'device', id, prop: 'brightness', v: Math.round(x.values.brightness) });
    }
    return out;
  }
  const view = () => ({ ...cfg(), runs: runs(), waiting: (ctx.getS('autosWait', []) || []).map(x => ({ at: x.at, rid: x.rid })) });
  return { tick, test, save, runRule, runScene, snapshot, view, _st: st };
}

const MSG = {
  de: { autoRan: 'Regel „{n}“ ausgeführt', autoErr: 'Regel „{n}“: nicht alles hat geklappt (Details in der Regel)', autoLoop: 'Regel „{n}“ lief über 12-mal in einer Stunde und pausiert, bis es ruhiger wird', sceneRan: 'Szene „{n}“ gestartet' },
  en: { autoRan: 'Rule "{n}" ran', autoErr: 'Rule "{n}": not everything worked (details in the rule)', autoLoop: 'Rule "{n}" ran more than 12 times in an hour and pauses until it calms down', sceneRan: 'Scene "{n}" started' },
  ro: { autoRan: 'Regula „{n}” a rulat', autoErr: 'Regula „{n}”: nu totul a mers (detalii in regula)', autoLoop: 'Regula „{n}” a rulat de peste 12 ori intr-o ora si face pauza pana se linisteste', sceneRan: 'Scena „{n}” pornita' },
};

module.exports = { create, MSG, cleanRule, cleanScene, cmp, inWindow };
