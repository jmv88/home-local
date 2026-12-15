'use strict';
// Self-check with automatic repairs (owner 2026-12-10). Runs every 5 minutes and on demand.
// A problem that is still there after the repairs of 3 runs in a row (about 15 minutes) becomes a ticket for the
// portal operator (home.jurma.site, admin page + Telegram) with house, account and the exact problem; when it clears,
// the ticket is closed again by itself. Without a portal link the problem is only written to the app's log.
const fs = require('node:fs');

function create(ctx) {
  // ctx: { db, DRV, reloadDrivers, poll, live, things, netlist, thingsTick, cloud, getS, setS, note, VERSION, dataDir }
  const state = { at: 0, running: false, checks: [], repairs: [] };
  const streak = new Map();          // code -> consecutive failed runs
  const seen = new Map();            // zone aid -> last time it was reported by its system
  const sentTickets = new Map();     // code -> { at } open tickets we reported
  let lastDbCheck = 0, dbOk = true;

  const repaired = (code, text) => { state.repairs.unshift({ at: Date.now(), code, text }); state.repairs.length = Math.min(state.repairs.length, 30); ctx.note(null, text); };

  async function ticket(p, resolved) {
    const c = ctx.cloud(); if (!c || !c.key) return false;
    try {
      const r = await fetch(c.url + '/relay/ticket', { method: 'POST', headers: { authorization: 'Bearer ' + c.key, 'content-type': 'application/json' },
        body: JSON.stringify({ code: p.code, title: p.title, detail: p.detail, device: p.device || null, version: ctx.VERSION, resolved: !!resolved }), signal: AbortSignal.timeout(15000) });
      return r.ok;
    } catch { return false; }
  }

  async function run() {
    if (state.running) return state; state.running = true;
    const checks = [];   // { code, title, ok, repaired?, detail, device? }
    try {
      // 1. connection to the heating systems (HomeKit, Zigbee, FRITZ!): reconnect the drivers, poll again
      if (Object.keys(ctx.DRV).length) {
        let ok = ctx.live.ok, fix = false;
        if (!ok) { try { ctx.reloadDrivers(); await ctx.poll(); if (!ctx.live.ok) { await new Promise(r => setTimeout(r, 5000)); await ctx.poll(); } ok = ctx.live.ok; if (ok) { fix = true; repaired('heating', 'Selbstdiagnose: Verbindung zur Heizung neu aufgebaut'); } } catch {} }
        checks.push({ code: 'heating', title: 'Verbindung zur Heizung', ok, repaired: fix, detail: ok ? '' : `Keine Antwort vom Heizungssystem: ${ctx.live.error || 'unbekannt'}` });
      }
      // 2. each radiator/thermostat: still reported by its system?
      const now = Date.now();
      for (const z of ctx.live.zones || []) seen.set(z.aid, now);
      if (ctx.live.ok) {
        for (const [aid, t] of seen) {
          if (now - t > 7 * 86400000) { seen.delete(aid); continue; }
          if (now - t < 30 * 60000) continue;
          const name = (ctx.db.prepare('SELECT name FROM zones WHERE aid=?').get(aid) || {}).name || aid;
          checks.push({ code: 'zone:' + aid, title: 'Thermostat ' + name, ok: false, device: name, detail: `${name} meldet sich seit ${Math.round((now - t) / 60000)} Minuten nicht mehr (Batterie, Funk oder aus dem System entfernt)` });
        }
      }
      // 3. devices (Shelly, Tasmota, WLED, Hue, cameras): offline -> look for a new IP address of the same device
      for (const r of ctx.db.prepare('SELECT * FROM things').all()) {
        const s = JSON.parse(r.state || 'null');
        if (!s || s.ok !== false || !s.offSince || now - s.offSince < 15 * 60000) {
          checks.push({ code: 'thing:' + r.id, title: r.name, ok: true });
          // remember the device's own name while it works: finds it again after an address change
          const cfg = JSON.parse(r.cfg || '{}');
          if (s && s.ok && !cfg._fpName && ['shelly', 'tasmota', 'wled', 'hue'].includes(r.kind)) { try { const f = await ctx.netlist.probe(new URL(cfg.url).hostname); if (f.kind === r.kind && f.name) ctx.db.prepare('UPDATE things SET cfg=? WHERE id=?').run(JSON.stringify({ ...cfg, _fpName: f.name }), r.id); } catch {} }
          continue;
        }
        let fixed = false;
        try { fixed = await moveIp(r); } catch {}
        if (fixed) { repaired('thing:' + r.id, `Selbstdiagnose: ${r.name} hat eine neue Adresse im WLAN (${fixed}), angepasst`); await ctx.thingsTick().catch(() => {}); }
        const s2 = JSON.parse((ctx.db.prepare('SELECT state FROM things WHERE id=?').get(r.id) || {}).state || 'null');
        const ok = !!(s2 && s2.ok !== false);
        checks.push({ code: 'thing:' + r.id, title: r.name, ok, repaired: ok && fixed, device: r.name, detail: ok ? '' : `${r.name} (${r.kind}) antwortet seit ${Math.round((now - s.offSince) / 60000)} Minuten nicht: ${(s2 && s2.error) || s.error || ''}. Im WLAN unter einer neuen Adresse nicht gefunden.` });
      }
      // 4. remote access through the portal
      const c = ctx.cloud();
      if (c && c.key) {
        let st = ctx.cloudStatus();
        if (!st.online && st.lastErr !== 'key') { ctx.cloudRestart(); await new Promise(r => setTimeout(r, 3000)); st = ctx.cloudStatus(); if (st.online) repaired('cloud', 'Selbstdiagnose: Fernzugriff neu verbunden'); }
        checks.push({ code: 'cloud', title: 'Fernzugriff home.jurma.site', ok: st.online || st.lastErr === 'key', detail: st.online ? '' : `Keine Verbindung zum Portal: ${st.lastErr || 'unbekannt'}` });
      }
      // 5. database, once a day
      if (now - lastDbCheck > 86400000) { lastDbCheck = now; let r = ''; try { r = (ctx.db.prepare('PRAGMA quick_check').get() || {}).quick_check; } catch (e) { r = e.message; } dbOk = r === 'ok';
        if (!dbOk && ctx.dbHeal && ctx.dbHeal(String(r).slice(0, 200))) repaired('db', 'Selbstdiagnose: Datenbank beschädigt, neueste gute Sicherung wird zurückgespielt, Home startet neu'); }
      checks.push({ code: 'db', title: 'Datenbank', ok: dbOk, detail: dbOk ? '' : 'Die Datenbank meldet Fehler (PRAGMA quick_check). Sicherung zurückspielen.' });
      // 6. disk space of the data folder
      try {
        const f = fs.statfsSync(ctx.dataDir); const free = f.bavail * f.bsize;
        if (free < 300e6) { try { ctx.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } catch {} }
        const free2 = (() => { const g = fs.statfsSync(ctx.dataDir); return g.bavail * g.bsize; })();
        checks.push({ code: 'disk', title: 'Speicherplatz', ok: free2 >= 300e6, detail: free2 >= 300e6 ? '' : `Nur noch ${Math.round(free2 / 1e6)} MB frei im Datenordner` });
      } catch {}

      // streaks -> tickets (3 runs in a row), cleared problems close their ticket
      for (const ch of checks) {
        if (ch.ok) {
          streak.delete(ch.code);
          if (sentTickets.has(ch.code)) { if (await ticket({ code: ch.code, title: ch.title, detail: 'wieder in Ordnung' }, true)) sentTickets.delete(ch.code); }
          continue;
        }
        const n = (streak.get(ch.code) || 0) + 1; streak.set(ch.code, n);
        if (n === 3) ctx.note(null, `Selbstdiagnose: ${ch.detail}`);
        if (n >= 3 && !sentTickets.has(ch.code)) { if (await ticket(ch)) sentTickets.set(ch.code, { at: Date.now() }); }
        ch.ticket = sentTickets.has(ch.code); ch.runs = n;
      }
      // a thing that was removed: close its ticket
      for (const code of [...sentTickets.keys()]) if (!checks.find(x => x.code === code)) { if (await ticket({ code, title: code, detail: 'entfernt' }, true)) sentTickets.delete(code); }
      state.checks = checks; state.at = Date.now();
    } finally { state.running = false; }
    return state;
  }

  // a device that went offline: same kind found at another address (DHCP gave it a new one)?
  async function moveIp(r) {
    const K = ctx.things.KINDS[r.kind]; if (!K || !['shelly', 'tasmota', 'wled', 'hue'].includes(r.kind)) return false;
    const cfg = JSON.parse(r.cfg || '{}'); let old; try { old = new URL(cfg.url); } catch { return false; }
    const used = new Set(ctx.db.prepare('SELECT cfg FROM things WHERE id<>?').all(r.id).map(x => { try { return new URL(JSON.parse(x.cfg || '{}').url).hostname; } catch { return ''; } }));
    const rows = ctx.db.prepare('SELECT * FROM netdev WHERE last_seen>?').all(Date.now() - 3600000).filter(d => d.ip !== old.hostname && !used.has(d.ip));
    const cands = [];
    for (const d of rows) { const f = await ctx.netlist.probe(d.ip).catch(() => ({})); if (f.kind === r.kind) cands.push({ d, f }); }
    // the right one: same name as before, otherwise the only free device of that kind
    const pick = cands.find(x => x.f.name && cfg._fpName && x.f.name === cfg._fpName) || (cands.length === 1 ? cands[0] : null);
    if (!pick) return false;
    const url = `${old.protocol}//${pick.d.ip}${old.port ? ':' + old.port : ''}${old.pathname === '/' ? '' : old.pathname}`;
    const ncfg = { ...cfg, url, _fpName: pick.f.name || cfg._fpName };
    try { await K.poll(ncfg); } catch { return false; }
    ctx.db.prepare('UPDATE things SET cfg=? WHERE id=?').run(JSON.stringify(ncfg), r.id);
    return pick.d.ip;
  }

  return { run, state };
}
module.exports = { create };
