'use strict';
// Fourth batch from the Home Assistant top 100 (owner 2026-12-13):
//   synology  Synology NAS (DSM Web API): volumes full in %, system temperature, state; read only
//   sysmon    the computer Home runs on (HA: systemmonitor / Raspberry Pi): CPU load, memory, disk, temperature
//   gridco2   how green the German power grid is right now (Energy-Charts, Fraunhofer ISE, free, no account):
//             renewable share, traffic light and CO2 per kWh, for rules like "washing machine when the grid is green"
//   reolink   Reolink cameras: motion now (local HTTP API); the picture itself stays on the camera page
const os = require('node:os');
const fs = require('node:fs');
const { req } = require('./http');
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const base = u => String(u || '').replace(/\/+$/, '');
async function getJson(url, opt = {}) {
  const r = await req(url, { timeout: 8000, ...opt }).catch(e => { throw new Error(e.message === 'timeout' ? 'timeout' : 'no answer'); });
  if (r.status === 401 || r.status === 403) throw new Error('login'); if (r.status !== 200) throw new Error('HTTP ' + r.status);
  try { return JSON.parse(r.buf.toString()); } catch { throw new Error('no answer'); }
}

// ── Synology: login (session "Home"), system info, storage ──
const synoSid = new Map();
async function synoCall(c, api, method, version, extra = '') {
  const b = base(c.url); const key = b + '|' + c.user;
  for (let i = 0; i < 2; i++) {
    if (!synoSid.has(key)) {   // one login at a time, parallel calls wait for it
      const p = getJson(`${b}/webapi/auth.cgi?api=SYNO.API.Auth&version=3&method=login&account=${encodeURIComponent(c.user || '')}&passwd=${encodeURIComponent(c.pass || '')}&session=Home&format=sid`)
        .then(j => { if (!j.success) throw new Error(j.error && j.error.code === 403 ? 'syno 2fa' : 'login'); return j.data.sid; });
      synoSid.set(key, p); p.catch(() => synoSid.delete(key));
    }
    const sp = synoSid.get(key); const sid = await sp;
    const j = await getJson(`${b}/webapi/entry.cgi?api=${api}&version=${version}&method=${method}${extra}&_sid=${encodeURIComponent(sid)}`);
    if (j.success) return j.data || {};
    if (j.error && [105, 106, 107, 119].includes(j.error.code)) { if (synoSid.get(key) === sp) synoSid.delete(key); continue; }   // session gone: log in again
    throw new Error('syno ' + (j.error ? j.error.code : '?'));
  }
  throw new Error('login');
}
const synology = {
  kind: 'synology', label: { de: 'Synology NAS (Speicher, Temperatur)', en: 'Synology NAS (storage, temperature)', ro: 'Synology NAS (spatiu, temperatura)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text', req: true }, { k: 'pass', type: 'password', secret: true, req: true }],
  async items(c) {
    const [sys, sto] = await Promise.all([synoCall(c, 'SYNO.Core.System', 'info', 1).catch(() => ({})), synoCall(c, 'SYNO.Storage.CGI.Storage', 'load_info', 1)]);
    const name = sys.model || 'Synology'; const out = [];
    if (num(sys.sys_temp) != null) out.push({ key: 'temp', kind: 'temp', name, values: { temp: num(sys.sys_temp) }, writable: [], range: {} });
    for (const v of (sto.volumes || []).slice(0, 8)) {
      const tot = num(v.size && v.size.total), used = num(v.size && v.size.used); if (!tot) continue;
      out.push({ key: 'vol' + String(v.id || v.vol_path || out.length).replace(/[^\w]/g, ''), kind: 'disk', name: `${name} ${String(v.vol_path || v.id || '').replace(/^\//, '')}`, values: { pct: Math.round(used / tot * 1000) / 10, free: Math.round((tot - used) / 1e9), ok: !/crashed|degrade|attention/i.test(String(v.status || '')) }, writable: [], range: {} });
    }
    const bad = (sto.disks || []).filter(d => /crashed|failing|warning|abnormal/i.test(String(d.status || d.smart_status || ''))).length;
    if ((sto.disks || []).length) out.push({ key: 'disks', kind: 'health', name: name + ' HDD', values: { ok: bad === 0 }, writable: [], range: {} });
    if (!out.length) throw new Error('no answer');
    return out;
  },
};

// ── the computer Home runs on ──
let cpuPrev = null;
function cpuPct() {
  const t = os.cpus().reduce((a, c) => { for (const [k, v] of Object.entries(c.times)) a[k === 'idle' ? 'idle' : 'busy'] += v; return a; }, { idle: 0, busy: 0 });
  const p = cpuPrev; cpuPrev = t; if (!p) return Math.round(Math.min(100, os.loadavg()[0] / os.cpus().length * 100));
  const di = t.idle - p.idle, db = t.busy - p.busy; return di + db > 0 ? Math.round(db / (di + db) * 100) : 0;
}
function cpuTemp() {
  try { for (const z of fs.readdirSync('/sys/class/thermal')) { if (!z.startsWith('thermal_zone')) continue; const v = Number(fs.readFileSync(`/sys/class/thermal/${z}/temp`, 'utf8')); if (v > 1000 && v < 120000) return Math.round(v / 100) / 10; } } catch {}
  return null;
}
const sysmon = {
  kind: 'sysmon', label: { de: 'Dieser Computer (auf dem Home läuft)', en: 'This computer (running Home)', ro: 'Acest calculator (pe care ruleaza Home)' },
  fields: [],
  async items() {
    const out = [{ key: 'cpu', kind: 'pct', name: 'CPU', tn: 'nmCpu', values: { pct: cpuPct() }, writable: [], range: {} },
      { key: 'mem', kind: 'pct', name: 'RAM', tn: 'nmRam', values: { pct: Math.round((1 - os.freemem() / os.totalmem()) * 100) }, writable: [], range: {} }];
    try { const s = fs.statfsSync(process.env.DATA || '/'); out.push({ key: 'disk', kind: 'disk', name: 'Disk', tn: 'nmDisk', values: { pct: Math.round((1 - s.bavail / s.blocks) * 1000) / 10, free: Math.round(s.bavail * s.bsize / 1e9), ok: true }, writable: [], range: {} }); } catch {}
    const t = cpuTemp(); if (t != null) out.push({ key: 'temp', kind: 'temp', name: 'CPU', tn: 'nmCpuT', values: { temp: t }, writable: [], range: {} });
    return out;
  },
};

// ── Energy-Charts (Fraunhofer ISE): renewable share and traffic light for Germany ──
let gridCache = null;
const gridco2 = {
  kind: 'gridco2', label: { de: 'Wie grün ist der Strom gerade (Energy-Charts, Deutschland)', en: 'How green is the power right now (Energy-Charts, Germany)', ro: 'Cat de verde e curentul acum (Energy-Charts, Germania)' },
  fields: [],
  async items() {
    const b = process.env.ENERGY_CHARTS_URL || 'https://api.energy-charts.info';
    if (!gridCache || Date.now() - gridCache.at > 15 * 60000) {
      try { const j = await getJson(b + '/signal?country=de'); gridCache = { at: Date.now(), j }; }
      catch (e) { if (!gridCache) throw e; }
    }
    const j = gridCache.j; const ts = j.unix_seconds || []; const now = Date.now() / 1000; let i = -1;
    for (let k = 0; k < ts.length; k++) if (ts[k] <= now) i = k;
    if (i < 0) throw new Error('no value');
    const share = num((j.share || [])[i]), sig = num((j.signal || [])[i]);
    // best hour in the next 24 h: highest share
    let best = null; for (let k = i; k < ts.length && ts[k] < now + 86400; k++) { const s = num((j.share || [])[k]); if (s != null && (!best || s > best.s)) best = { s, at: ts[k] * 1000 }; }
    return [{ key: 'grid', kind: 'grid', name: 'Strommix', tn: 'nmGrid', values: { share: share == null ? null : Math.round(share), signal: sig, bestAt: best ? best.at : null, bestShare: best ? Math.round(best.s) : null }, writable: [], range: {} }];
  },
};

// ── Reolink: motion detection state ──
const reolink = {
  kind: 'reolink', label: { de: 'Reolink-Kamera (Bewegung)', en: 'Reolink camera (motion)', ro: 'Camera Reolink (miscare)' },
  fields: [{ k: 'url', type: 'url', req: true }, { k: 'user', type: 'text', req: true }, { k: 'pass', type: 'password', secret: true, req: true }, { k: 'ch', type: 'text', def: '0' }],
  async items(c) {
    const ch = Math.max(0, Math.min(63, Number(c.ch) || 0));
    const j = await getJson(`${base(c.url)}/api.cgi?cmd=GetMdState&channel=${ch}&user=${encodeURIComponent(c.user || '')}&password=${encodeURIComponent(c.pass || '')}`);
    const x = Array.isArray(j) ? j[0] : j; if (!x || x.code !== 0) throw new Error(x && x.error && /login|password|auth/i.test(String(x.error.detail || '')) ? 'login' : 'no answer');
    return [{ key: 'md' + ch, kind: 'motion', name: 'Reolink', values: { motion: !!(x.value && x.value.state) }, writable: [], range: {} }];
  },
};

for (const K of [synology, sysmon, gridco2, reolink]) {
  K.multi = true; K.single = K === reolink;
  K.poll = async c => { const it = await K.items(c); return { ok: true, n: it.length }; };
  K.items = K.items.bind(K);
}
module.exports = { synology, sysmon, gridco2, reolink, _reset: () => { gridCache = null; synoSid.clear(); } };
