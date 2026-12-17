// Heating pause (0.99.0, owner 2026-12-17): one room or the whole house off for 1-8 hours, e.g. when the fireplace or
// the oven heats. Below the chosen lowest temperature Home heats again by itself; at the end the plan takes over.
Object.assign(L.de, { psT: 'Heizpause', psP: 'Kamin an, Ofen läuft, viele Gäste: die Heizung macht Pause.', psOn: 'Heizpause bis {t}', psOnAll: 'Heizpause im ganzen Haus bis {t}',
  psOnN: 'Heizpause in {n} Räumen bis {t}', psOn1: 'Heizpause in 1 Raum bis {t}', psStop: 'Beenden', psHow: 'Die Heizung geht aus. Danach heizt Home wieder nach Plan.',
  psWhere: 'Wo', psRoom: 'Nur {r}', psAll: 'Ganzes Haus', psLong: 'Wie lange', psH: '{h} Std.', psFloor: 'Wird ein Raum kühler als', psFloorP: 'heizt Home dort von selbst wieder.',
  psGo: 'Heizpause starten', psBtn: 'Heizpause' });
Object.assign(L.en, { psT: 'Heating pause', psP: 'Fireplace lit, oven on, lots of guests: the heating takes a break.', psOn: 'Heating pause until {t}', psOnAll: 'Heating pause in the whole house until {t}',
  psOnN: 'Heating pause in {n} rooms until {t}', psOn1: 'Heating pause in 1 room until {t}', psStop: 'End', psHow: 'The heating goes off. Afterwards Home heats by the plan again.',
  psWhere: 'Where', psRoom: 'Only {r}', psAll: 'Whole house', psLong: 'How long', psH: '{h} h', psFloor: 'If a room gets cooler than', psFloorP: 'Home heats there again by itself.',
  psGo: 'Start heating pause', psBtn: 'Heating pause' });
Object.assign(L.ro, { psT: 'Pauza de incalzire', psP: 'Semineul arde, cuptorul merge, multi musafiri: incalzirea face pauza.', psOn: 'Pauza de incalzire pana la {t}', psOnAll: 'Pauza de incalzire in toata casa pana la {t}',
  psOnN: 'Pauza de incalzire in {n} camere pana la {t}', psOn1: 'Pauza de incalzire intr-o camera pana la {t}', psStop: 'Opreste', psHow: 'Incalzirea se opreste. Dupa aceea Home incalzeste din nou dupa program.',
  psWhere: 'Unde', psRoom: 'Doar {r}', psAll: 'Toata casa', psLong: 'Cat timp', psH: '{h} ore', psFloor: 'Daca o camera se raceste sub', psFloorP: 'Home incalzeste acolo din nou singur.',
  psGo: 'Porneste pauza', psBtn: 'Pauza de incalzire' });
const psTime = ms => new Date(ms).toTimeString().slice(0, 5);
// the scene on the home page (whole house): off -> opens the sheet, on -> shows until when and ends on tap
function pauseScene() {
  const p = S.pause;
  return `<button class="scene wide ${p ? 'on' : ''}" data-psscene="1"><span class="acc-ic">${I.fire || ''}</span><b>${t('psT')}</b><small>${p ? (p.all ? t('psOnAll', { t: psTime(p.until) }) : t(p.n === 1 ? 'psOn1' : 'psOnN', { n: p.n, t: psTime(p.until) })) + ' · ' + t('psStop') : t('psP')}</small></button>`;
}
function pauseBind(root, after) {
  const done = after || (() => refresh());
  root.querySelectorAll('[data-psscene]').forEach(b => b.onclick = () => S.pause ? api('/api/pause', { all: true, stop: true }).then(() => setTimeout(done, 1600)) : pauseSheet(null, done));
  root.querySelectorAll('[data-psroom]').forEach(b => b.onclick = e => { e.stopPropagation(); pauseSheet(b.dataset.psroom, done); });
  root.querySelectorAll('[data-psstop]').forEach(b => b.onclick = e => { e.stopPropagation(); api('/api/pause', { aid: b.dataset.psstop, stop: true }).then(() => setTimeout(done, 1600)); });
}
function pauseSheet(aid, done) {
  const z = aid && (S.zones || []).find(x => x.aid === aid); const cfg = S.pauseCfg || { floor: 16, hours: 3 };
  const c = openSheet(`<h2>${t('psT')}</h2><p class="muted">${t('psHow')}</p>
    ${z ? `<label>${t('psWhere')}<select id="psw"><option value="room">${esc(t('psRoom', { r: z.name }))}</option><option value="all">${t('psAll')}</option></select></label>` : ''}
    <label>${t('psLong')}<select id="psh">${[1, 2, 3, 4, 6, 8].map(h => `<option value="${h}"${h === cfg.hours ? ' selected' : ''}>${t('psH', { h })}</option>`).join('')}</select></label>
    <label>${t('psFloor')}<select id="psf">${[14, 15, 16, 17, 18].map(f => `<option value="${f}"${f === cfg.floor ? ' selected' : ''}>${f}°</option>`).join('')}</select></label>
    <p class="muted small13">${t('psFloorP')}</p><p class="err" id="pserr"></p>
    <button class="btn primary" id="psgo">${t('psGo')}</button>`);
  c.querySelector('#psgo').onclick = async e => {
    e.target.disabled = true; const w = c.querySelector('#psw');
    const body = { hours: Number(c.querySelector('#psh').value), floor: Number(c.querySelector('#psf').value), ...(z && w.value === 'room' ? { aid } : { all: true }) };
    try { await api('/api/pause', body); closeSheet(); setTimeout(done, 1200); }
    catch (x) { e.target.disabled = false; c.querySelector('#pserr').textContent = t(x.code === 'readonly' ? 'roNo' : 'err'); }
  };
}
