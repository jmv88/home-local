// History of every device value and electricity per device (server: app/history.js).
// Devices > "Device history": pick a device and a value, 24 h / 7 / 30 days / 1 year, min-max band, CSV download.
// Saving > "Electricity per device": kWh and euros per device, year estimate, base load at night.
Object.assign(L.de, {
  hiT: 'Verlauf der Geräte', hiCard: 'Jeder Messwert jedes Geräts: Temperatur, Leistung, ein/aus ... als Kurve, bis zu einem Jahr, mit CSV-Export.',
  hiP: 'Home schreibt alle 5 Minuten jeden Wert auf. Die einzelnen Punkte bleiben 10 Tage, die Stundenwerte (Minimum, Mittel, Maximum) für immer.',
  hiNone: 'Noch keine Werte. Die ersten erscheinen etwa 5 Minuten nach dem Start.', hiDev: 'Gerät', hiVal: 'Wert', hiCsv: 'Als CSV laden', hiSince: 'Aufgezeichnet seit {x}',
  hiR: { '24h': '24 Std.', '7d': '7 Tage', '30d': '30 Tage', '1y': '1 Jahr' }, hiMin: 'Min.', hiMax: 'Max.', hiAvg: 'Mittel', hiOnShare: 'eingeschaltet {p} % der Zeit', hiNoData: 'Keine Werte in diesem Zeitraum.',
  heT: 'Strom je Gerät', heP: 'Aus der Leistung der Geräte mit Messung (Steckdosen, Zähler), auf Wunsch auch geschätzt für Geräte ohne Messung. Die Grundlast ist, was nachts zwischen 2 und 5 Uhr mindestens läuft.',
  heToday: 'heute', he30: '30 Tage', heYear: 'im Jahr etwa', heBase: 'Grundlast {w} W, etwa {e} im Jahr', heBaseAll: 'Alle Geräte zusammen laufen nachts mindestens mit {w} W: etwa {e} im Jahr nur dafür.',
  heEstOn: 'Geräte ohne Messung schätzen', heEstOnP: 'PCs, Fernseher, Lampen und Luftreiniger: aus der Zeit, in der sie an waren, mal einer typischen Leistung. Eine Schätzung, keine Messung.',
  heEst: 'geschätzt, {h} Std. an in 7 Tagen', heEstW: 'Leistung je Gerät', heEstWP: 'Leer = typischer Wert. An = eingeschaltet, Aus = Standby.', heWOn: 'An (W)', heWOff: 'Aus (W)', heEstSum: 'Davon geschätzt: etwa {e} im Jahr.',
  heFixT: 'Weitere Geräte, immer an', heFixP: 'Geräte ohne Messung, die Tag und Nacht laufen (Router, Server, Lautsprecher ...), mit ihrer Leistung.', heFixName: 'Name', heFixAdd: 'Gerät hinzufügen', heFixDel: 'Entfernen', heFixed: 'immer an, {w} W (geschätzt)',
  heCt: 'Strompreis (ct/kWh)', heCtStd: 'leer = Durchschnitt in Deutschland', heLearn: 'Noch {d} Tage Messung, dann ist die Jahresschätzung belastbar.',
});
Object.assign(L.en, {
  hiT: 'Device history', hiCard: 'Every reading of every device: temperature, power, on/off ... as a curve, up to a year, with CSV export.',
  hiP: 'Home writes down every value every 5 minutes. Single points are kept 10 days, hourly values (minimum, mean, maximum) for good.',
  hiNone: 'No values yet. The first ones appear about 5 minutes after the start.', hiDev: 'Device', hiVal: 'Value', hiCsv: 'Download as CSV', hiSince: 'Recorded since {x}',
  hiR: { '24h': '24 h', '7d': '7 days', '30d': '30 days', '1y': '1 year' }, hiMin: 'Min', hiMax: 'Max', hiAvg: 'Mean', hiOnShare: 'switched on {p} % of the time', hiNoData: 'No values in this period.',
  heT: 'Electricity per device', heP: 'From the power of devices that measure it (plugs, meters), and if you like estimated for devices without a meter. The base load is what runs at least at night between 2 and 5.',
  heToday: 'today', he30: '30 days', heYear: 'per year about', heBase: 'base load {w} W, about {e} a year', heBaseAll: 'All devices together run at least {w} W at night: about {e} a year just for that.',
  heEstOn: 'Estimate devices without a meter', heEstOnP: 'PCs, TVs, lamps and purifier: from the time they were on, times a typical power. An estimate, not a measurement.',
  heEst: 'estimated, on {h} h in 7 days', heEstW: 'Power per device', heEstWP: 'Empty = typical value. On = switched on, Off = standby.', heWOn: 'On (W)', heWOff: 'Off (W)', heEstSum: 'Of this estimated: about {e} a year.',
  heFixT: 'Other devices, always on', heFixP: 'Devices without a meter that run day and night (router, server, speakers ...), with their power.', heFixName: 'Name', heFixAdd: 'Add device', heFixDel: 'Remove', heFixed: 'always on, {w} W (estimated)',
  heCt: 'Power price (ct/kWh)', heCtStd: 'empty = German average', heLearn: '{d} more days of measuring, then the year estimate is reliable.',
});
Object.assign(L.ro, {
  hiT: 'Istoricul aparatelor', hiCard: 'Fiecare valoare a fiecarui aparat: temperatura, putere, pornit/oprit ... ca grafic, pana la un an, cu export CSV.',
  hiP: 'Home noteaza fiecare valoare la fiecare 5 minute. Punctele raman 10 zile, valorile pe ora (minim, medie, maxim) pentru totdeauna.',
  hiNone: 'Inca nu sunt valori. Primele apar la cam 5 minute dupa pornire.', hiDev: 'Aparat', hiVal: 'Valoare', hiCsv: 'Descarca CSV', hiSince: 'Inregistrat din {x}',
  hiR: { '24h': '24 h', '7d': '7 zile', '30d': '30 zile', '1y': '1 an' }, hiMin: 'Min.', hiMax: 'Max.', hiAvg: 'Medie', hiOnShare: 'pornit {p} % din timp', hiNoData: 'Nu sunt valori in perioada asta.',
  heT: 'Curent pe aparat', heP: 'Din puterea aparatelor care o masoara (prize, contoare) si, daca vrei, estimat pentru aparatele fara contor. Consumul de baza e ce merge cel putin noaptea intre 2 si 5.',
  heToday: 'azi', he30: '30 zile', heYear: 'pe an cam', heBase: 'consum de baza {w} W, cam {e} pe an', heBaseAll: 'Toate aparatele impreuna merg noaptea cu cel putin {w} W: cam {e} pe an doar pentru asta.',
  heEstOn: 'Estimeaza aparatele fara contor', heEstOnP: 'PC-uri, televizoare, lampi si purificator: din timpul cat au fost pornite, inmultit cu un consum tipic. E o estimare, nu o masurare.',
  heEst: 'estimat, pornit {h} h in 7 zile', heEstW: 'Consum pe aparat', heEstWP: 'Gol = valoare tipica. Pornit = in functiune, Oprit = standby.', heWOn: 'Pornit (W)', heWOff: 'Oprit (W)', heEstSum: 'Din asta estimat: cam {e} pe an.',
  heFixT: 'Alte aparate, pornite mereu', heFixP: 'Aparate fara contor care merg zi si noapte (router, server, boxe ...), cu consumul lor.', heFixName: 'Nume', heFixAdd: 'Adauga aparat', heFixDel: 'Sterge', heFixed: 'pornit mereu, {w} W (estimat)',
  heCt: 'Pretul curentului (ct/kWh)', heCtStd: 'gol = media din Germania', heLearn: 'Inca {d} zile de masurat, apoi estimarea pe an e sigura.',
});
L.de.guide.push(['Verlauf und Strom je Gerät', 'Geräte > Verlauf der Geräte: jedes Gerät und jeder Wert als Kurve (24 Stunden bis 1 Jahr), mit Minimum und Maximum, als CSV ladbar. Sparen > Strom je Gerät: kWh heute und in 30 Tagen, Kosten im Jahr und die Grundlast in der Nacht, für alle Geräte mit Leistungsmessung.']);
L.en.guide.push(['History and electricity per device', 'Devices > Device history: every device and every value as a curve (24 hours to 1 year), with minimum and maximum, downloadable as CSV. Saving > Electricity per device: kWh today and in 30 days, cost per year and the base load at night, for every device that measures power.']);
L.ro.guide.push(['Istoric si curent pe aparat', 'Aparate > Istoricul aparatelor: fiecare aparat si fiecare valoare ca grafic (24 de ore pana la 1 an), cu minim si maxim, de descarcat ca CSV. Economii > Curent pe aparat: kWh azi si in 30 de zile, costul pe an si consumul de baza noaptea, pentru toate aparatele care masoara puterea.']);

const hiNum = (v, d = 1) => v == null ? '--' : Number(v).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: d });
const hiEur = v => v == null ? '--' : Number(v).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: v >= 100 ? 0 : 2 });
const hiName = x => (typeof auItemName === 'function' ? auItemName(x) : roomTr(x.name, lang));
const hiProp = p => (t('auProps') || {})[p] || p;
function hiChart(pts, bool, range) {
  if (pts.length < 2) return `<p class="muted">${t('hiNoData')}</p>`;
  const W = 320, H = 120, t0 = pts[0].at, t1 = pts[pts.length - 1].at;
  let lo = Math.min(...pts.map(p => p.mn ?? p.v)), hi = Math.max(...pts.map(p => p.mx ?? p.v)); if (bool) { lo = 0; hi = 1; } if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.08; const pos = lo >= 0; lo -= bool ? 0 : pad; hi += bool ? 0 : pad; if (pos) lo = Math.max(0, lo);
  const x = at => ((at - t0) / Math.max(1, t1 - t0)) * W, y = v => H - ((v - lo) / (hi - lo)) * H;
  const band = pts.some(p => p.mn != null && p.mx != null && p.mx - p.mn > 1e-9) ? `<path class="hiband" d="${pts.map((p, i) => (i ? 'L' : 'M') + x(p.at).toFixed(1) + ' ' + y(p.mx).toFixed(1)).join(' ')} ${pts.slice().reverse().map(p => 'L' + x(p.at).toFixed(1) + ' ' + y(p.mn).toFixed(1)).join(' ')} Z"/>` : '';
  const line = bool ? pts.map((p, i) => (i ? `L${x(p.at).toFixed(1)} ${y(pts[i - 1].v).toFixed(1)} ` : 'M') + x(p.at).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ') : pts.map((p, i) => (i ? 'L' : 'M') + x(p.at).toFixed(1) + ' ' + y(p.v).toFixed(1)).join(' ');
  const fmt = at => { const d = new Date(at); return range === '24h' ? d.toTimeString().slice(0, 5) : d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'numeric' }); };
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="svgc hichart">${band}<path d="${line}" class="cl"/>${bool ? '' : `<text x="2" y="10" class="ax">${hiNum(hi)}</text><text x="2" y="${H - 2}" class="ax">${hiNum(lo)}</text>`}
    <text x="0" y="${H + 13}" class="ax">${fmt(t0)}</text><text x="${W}" y="${H + 13}" class="ax" text-anchor="end">${fmt(t1)}</text></svg>`;
}
async function histEntry(el) {
  if (!el) return;
  el.insertAdjacentHTML('beforeend', `<button class="card casa-link" id="hiopen"><b>${t('hiT')}</b><small>${t('hiCard')}</small></button>`);
  el.querySelector('#hiopen').onclick = () => histSheet();
}
async function histSheet(pre) {
  const c = openSheet(`<section id="his"><h2>${t('hiT')}</h2><p class="muted">...</p></section>`); const box = c.querySelector('#his');
  let L2; try { L2 = (await api('/api/hist/list')).list; } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  if (!L2.length) { box.innerHTML = `<h2>${t('hiT')}</h2><p class="muted">${t('hiP')}</p><p>${t('hiNone')}</p>`; return; }
  L2.sort((a, b) => hiName(a).localeCompare(hiName(b)));
  let cur = (pre && L2.find(x => x.id === pre)) || L2[0]; let prop = cur.props.includes('power') ? 'power' : cur.props.includes('temp') ? 'temp' : cur.props[0]; let range = '24h';
  const draw = async () => {
    box.innerHTML = `<h2>${t('hiT')}</h2><p class="muted">${t('hiP')}</p>
      <label>${t('hiDev')}<select id="hidev">${L2.map(x => `<option value="${esc(x.id)}" ${x.id === cur.id ? 'selected' : ''}>${esc(hiName(x))}</option>`).join('')}</select></label>
      <label>${t('hiVal')}<select id="hiprop">${cur.props.map(p => `<option value="${esc(p)}" ${p === prop ? 'selected' : ''}>${esc(hiProp(p))}</option>`).join('')}</select></label>
      <div class="seg">${['24h', '7d', '30d', '1y'].map(r => `<button class="${r === range ? 'on' : ''}" data-r="${r}">${t('hiR')[r]}</button>`).join('')}</div>
      <div id="hich"><p class="muted">...</p></div>
      <p class="muted"><small>${t('hiSince', { x: new Date(cur.since).toLocaleDateString(lang === 'en' ? 'en-GB' : 'de-DE') })}</small></p>
      <a class="btn wide" id="hicsv" href="/api/hist/csv?id=${encodeURIComponent(cur.id)}&prop=${encodeURIComponent(prop)}&range=${range}" download>${t('hiCsv')}</a>`;
    box.querySelector('#hidev').onchange = e => { cur = L2.find(x => x.id === e.target.value); prop = cur.props.includes(prop) ? prop : cur.props.includes('power') ? 'power' : cur.props[0]; draw(); };
    box.querySelector('#hiprop').onchange = e => { prop = e.target.value; draw(); };
    box.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { range = b.dataset.r; draw(); });
    let j; try { j = await api(`/api/hist?id=${encodeURIComponent(cur.id)}&prop=${encodeURIComponent(prop)}&range=${range}`); } catch (e) { box.querySelector('#hich').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
    const pts = j.points, bool = pts.length && pts.every(p => (p.mn ?? p.v) >= 0 && (p.mx ?? p.v) <= 1) && ['on', 'contact', 'motion', 'occupancy', 'open', 'leak', 'smoke', 'window', 'heating', 'active'].includes(prop);
    const vals = pts.map(p => p.v); const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
    box.querySelector('#hich').innerHTML = hiChart(pts, bool, range) + (pts.length ? `<p class="muted">${bool ? t('hiOnShare', { p: Math.round(avg * 100) }) : `${t('hiMin')} ${hiNum(Math.min(...pts.map(p => p.mn ?? p.v)))} · ${t('hiAvg')} ${hiNum(avg)} · ${t('hiMax')} ${hiNum(Math.max(...pts.map(p => p.mx ?? p.v)))}`}</p>` : '');
  };
  draw();
}
async function histEnergyCard(anchor) {
  if (!anchor) return; let E; try { E = await api('/api/hist/energy'); } catch { return; }
  if (!E.devices.length && !(E.estCands || []).length) return;
  const ro = !(S && S.role !== 'family') || (me && me.publicDemo);
  const el = document.createElement('section'); el.className = 'card'; anchor.after(el);
  const draw = () => {
    const minDays = E.devices.length ? Math.min(...E.devices.map(d => d.days)) : 99; const estY = E.devices.filter(d => d.est).reduce((a, d) => a + (d.eurYear || 0), 0);
    el.innerHTML = `<h2>${t('heT')}</h2><p class="muted">${t('heP')}</p>
      ${E.devices.map(d => `<div class="herow"><span><b>${esc(hiName(d))}</b><small>${t('heToday')} ${hiNum(d.today, 2)} kWh · ${t('he30')} ${hiNum(d.d30, 1)} kWh${d.eur30 != null ? ' (' + hiEur(d.eur30) + ')' : ''}</small>${d.fixed ? `<small class="muted">${t('heFixed', { w: hiNum(d.wOn, 1) })}</small>` : d.est ? `<small class="muted">${t('heEst', { h: hiNum(d.onH7, 1) })}</small>` : ''}${!d.fixed && d.base != null && d.base >= 1 ? `<small>${t('heBase', { w: hiNum(d.base, 0), e: hiEur(d.eurBase) })}</small>` : ''}</span><span class="hey">${d.eurYear != null ? `<small>${t('heYear')}</small><b>${hiEur(d.eurYear)}</b>` : ''}</span></div>`).join('')}
      ${E.base >= 1 && E.baseEurYear != null ? `<p class="etip">${t('heBaseAll', { w: hiNum(E.base, 0), e: hiEur(E.baseEurYear) })}</p>` : ''}
      ${minDays < 7 ? `<p class="muted"><small>${t('heLearn', { d: Math.ceil(7 - minDays) })}</small></p>` : ''}
      ${E.estOn && estY > 0 ? `<p class="muted"><small>${t('heEstSum', { e: hiEur(estY) })}</small></p>` : ''}
      ${ro ? '' : `<label class="sw"><input type="checkbox" id="heest" ${E.estOn ? 'checked' : ''}><span><b>${t('heEstOn')}</b><small>${t('heEstOnP')}</small></span></label>`}
      ${!ro && E.estOn && E.estCands.length ? `<details class="hew"><summary>${t('heEstW')}</summary><p class="muted"><small>${t('heEstWP')}</small></p>${E.estCands.map(c => `<div class="hewrow" data-id="${esc(c.id)}"><b>${esc(hiName(c))}</b><label>${t('heWOn')}<input type="number" inputmode="decimal" min="1" max="4999" step="1" data-w="on" value="${c.w && c.w.on != null ? c.w.on : ''}" placeholder="${c.defOn}"></label><label>${t('heWOff')}<input type="number" inputmode="decimal" min="0" max="499" step="0.1" data-w="off" value="${c.w && c.w.off != null ? c.w.off : ''}" placeholder="${c.defOff}"></label></div>`).join('')}</details>` : ''}
      ${!ro && E.estOn ? `<details class="hew hefix"><summary>${t('heFixT')}</summary><p class="muted"><small>${t('heFixP')}</small></p>${(E.estFixed || []).map((f, i) => `<div class="hewrow hefrow"><label>${t('heFixName')}<input type="text" maxlength="60" data-f="name" value="${esc(f.name)}"></label><label>W<input type="number" inputmode="decimal" min="0.1" max="4999" step="0.1" data-f="w" value="${f.w}"></label><button class="wbtn" data-fdel="${i}">${t('heFixDel')}</button></div>`).join('')}<button class="btn wide" id="hefadd">${t('heFixAdd')}</button></details>` : ''}
      ${ro ? '' : `<label>${t('heCt')}<input type="number" inputmode="decimal" step="0.1" min="1" max="199" id="hect" value="${E.ct ?? ''}" placeholder="${t('heCtStd')}"></label>`}`;
    const es = el.querySelector('#heest'); if (es) es.onchange = async () => { try { E = await api('/api/hist/energy', { estOn: es.checked }); draw(); } catch {} };
    el.querySelectorAll('.hewrow[data-id] input').forEach(i => i.onchange = async () => { const row = i.closest('.hewrow'); const v = k => row.querySelector(`[data-w="${k}"]`).value; try { E = await api('/api/hist/energy', { estW: { id: row.dataset.id, on: v('on'), off: v('off') } }); const o = [...el.querySelectorAll('details.hew')].map(d => d.open); draw(); el.querySelectorAll('details.hew').forEach((d, i) => { if (o[i] != null) d.open = o[i]; }); } catch {} });
    const fixSave = async (list, keepOpen = true) => { const o = [...el.querySelectorAll('details.hew')].map(d => d.open); try { E = await api('/api/hist/energy', { estFixed: list }); } catch (e) { return; } draw(); el.querySelectorAll('details.hew').forEach((d, i) => { if (o[i] != null) d.open = o[i] || (keepOpen && d.classList.contains('hefix')); }); };
    const fixRows = () => [...el.querySelectorAll('.hefrow')].map(r => ({ name: r.querySelector('[data-f="name"]').value, w: r.querySelector('[data-f="w"]').value }));
    el.querySelectorAll('.hefrow input').forEach(i => i.onchange = () => { const L3 = fixRows(); if (L3.every(f => f.name.trim() && Number(f.w) > 0)) fixSave(L3); });
    el.querySelectorAll('[data-fdel]').forEach(b => b.onclick = () => { const L3 = fixRows(); L3.splice(Number(b.dataset.fdel), 1); fixSave(L3.filter(f => f.name.trim() && Number(f.w) > 0)); });
    const fa = el.querySelector('#hefadd'); if (fa) fa.onclick = () => { const r = document.createElement('div'); r.className = 'hewrow hefrow'; r.innerHTML = `<label>${t('heFixName')}<input type="text" maxlength="60" data-f="name"></label><label>W<input type="number" inputmode="decimal" min="0.1" max="4999" step="0.1" data-f="w"></label>`; fa.before(r); r.querySelectorAll('input').forEach(i => i.onchange = () => { const L3 = fixRows(); if (L3.every(f => f.name.trim() && Number(f.w) > 0)) fixSave(L3); }); r.querySelector('input').focus(); };
    const ct = el.querySelector('#hect'); if (ct) ct.onchange = async () => { try { E = await api('/api/hist/energy', { ct: ct.value === '' ? null : Number(ct.value) }); draw(); } catch {} };
  };
  draw();
}
