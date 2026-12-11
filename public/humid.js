'use strict';
// Humidity in detail (owner 2026-12-10): tap the humidity on the home card. Per room: value, rating against the
// recommended range (a setting, default 40-60 %), mould risk on cold walls (dew point), and whether airing helps now
// (absolute humidity outside lower than inside).
Object.assign(L.de, { huT: 'Luftfeuchte', huP: 'Empfohlen in Wohnräumen: {a} bis {b} %. Darunter trocknen Schleimhäute und Holz aus, darüber steigt die Schimmelgefahr, ab {m} % deutlich.',
  huHouse: 'Ganzes Zuhause', huOut: 'Draußen {t}° und {h} %', huAirYes: 'Lüften senkt die Feuchte jetzt: draußen ist {d} g Wasser pro m³ weniger in der Luft als drinnen.', huAirNo: 'Lüften senkt die Feuchte jetzt kaum: die Luft draußen ist ähnlich feucht oder feuchter.',
  huDry: 'zu trocken', huOk: 'gut', huHigh: 'etwas feucht', huWet: 'zu feucht', huMould: 'Schimmelgefahr', huDew: 'Taupunkt {t}°',
  huColdWall: 'An kalten Außenwänden und Fensterecken (etwa {w}°) kann sich Feuchte niederschlagen.',
  huTipDry: ['Im Winter nicht dauerhaft kippen, sondern 5 Minuten stoßlüften.', 'Nicht überheizen: 20 bis 21° reichen, warme Luft wirkt trockener.', 'Pflanzen oder Wäsche im Raum trocknen geben Feuchte ab.'],
  huTipWet: ['2 bis 3 mal am Tag 5 bis 10 Minuten stoßlüften (Fenster ganz auf, im Frühling und Herbst 15 Minuten).', 'Nach Duschen und Kochen sofort lüften, Tür zu den anderen Räumen dabei schließen.', 'Den Raum nicht unter 16° auskühlen lassen.', 'Schränke etwa 5 cm von Außenwänden abrücken.'],
  huNone: 'Keine Feuchtewerte: die Thermostate oder Sensoren melden keine Luftfeuchte.', huSet: 'Empfohlener Bereich (Einstellung)', huMin: 'von %', huMax: 'bis %', huMouldAt: 'Schimmel-Warnung ab %', huSave: 'Speichern', huSaved: 'Gespeichert.', huNoRight: 'Nur der Hauptnutzer kann das ändern.', huTips: 'Was hilft' });
Object.assign(L.en, { huT: 'Humidity', huP: 'Recommended in living rooms: {a} to {b} %. Below, mucous membranes and wood dry out; above, the risk of mould rises, clearly from {m} %.',
  huHouse: 'Whole home', huOut: 'Outside {t}° and {h} %', huAirYes: 'Airing lowers the humidity now: outside there is {d} g less water per m³ in the air than inside.', huAirNo: 'Airing hardly lowers the humidity now: the air outside is about as humid or more.',
  huDry: 'too dry', huOk: 'good', huHigh: 'a bit humid', huWet: 'too humid', huMould: 'mould risk', huDew: 'dew point {t}°',
  huColdWall: 'On cold outer walls and window corners (about {w}°) moisture can condense.',
  huTipDry: ['In winter do not keep windows tilted; air fully for 5 minutes instead.', 'Do not overheat: 20 to 21° is enough, warm air feels drier.', 'Plants or drying laundry in the room add moisture.'],
  huTipWet: ['Air 2 to 3 times a day for 5 to 10 minutes with the window wide open (15 minutes in spring and autumn).', 'Air right after showering and cooking, with the door to other rooms closed.', 'Do not let the room cool below 16°.', 'Keep wardrobes about 5 cm away from outer walls.'],
  huNone: 'No humidity values: the thermostats or sensors do not report humidity.', huSet: 'Recommended range (setting)', huMin: 'from %', huMax: 'to %', huMouldAt: 'Mould warning from %', huSave: 'Save', huSaved: 'Saved.', huNoRight: 'Only the main user can change this.', huTips: 'What helps' });
Object.assign(L.ro, { huT: 'Umiditate', huP: 'Recomandat in camere: intre {a} si {b} %. Sub, se usuca mucoasele si lemnul; peste, creste riscul de mucegai, clar de la {m} %.',
  huHouse: 'Toata casa', huOut: 'Afara {t}° si {h} %', huAirYes: 'Aerisirea scade acum umiditatea: afara sunt cu {d} g de apa pe m³ mai putin in aer decat inauntru.', huAirNo: 'Aerisirea abia scade acum umiditatea: aerul de afara e la fel de umed sau mai umed.',
  huDry: 'prea uscat', huOk: 'bine', huHigh: 'putin umed', huWet: 'prea umed', huMould: 'risc de mucegai', huDew: 'punct de roua {t}°',
  huColdWall: 'Pe peretii exteriori reci si in colturile ferestrelor (cam {w}°) se poate condensa umezeala.',
  huTipDry: ['Iarna nu tine geamul rabatat; aeriseste larg 5 minute.', 'Nu supraincalzi: 20-21° ajung, aerul cald pare mai uscat.', 'Plantele sau rufele puse la uscat in camera dau umezeala.'],
  huTipWet: ['Aeriseste de 2-3 ori pe zi cate 5-10 minute cu geamul larg deschis (15 minute primavara si toamna).', 'Aeriseste imediat dupa dus si gatit, cu usa spre celelalte camere inchisa.', 'Nu lasa camera sa se raceasca sub 16°.', 'Departeaza dulapurile cam 5 cm de peretii exteriori.'],
  huNone: 'Nu exista valori de umiditate: termostatele sau senzorii nu trimit umiditatea.', huSet: 'Interval recomandat (setare)', huMin: 'de la %', huMax: 'pana la %', huMouldAt: 'Avertizare mucegai de la %', huSave: 'Salveaza', huSaved: 'Salvat.', huNoRight: 'Doar utilizatorul principal poate schimba asta.', huTips: 'Ce ajuta' });

const huAbs = (tc, rh) => 6.112 * Math.exp(17.67 * tc / (tc + 243.5)) * rh * 2.1674 / (273.15 + tc);   // g water per m³
const huDew = (tc, rh) => { const g = Math.log(Math.max(1, rh) / 100) + 17.62 * tc / (243.12 + tc); return 243.12 * g / (17.62 - g); };
function huRate(z, H) {
  const h = z.humidity; if (h == null) return null;
  // cold outer wall ~ 4° below room air: dew point at or above it = condensation in corners
  const wall = z.temp != null ? z.temp - 4 : null, dew = z.temp != null ? huDew(z.temp, h) : null;
  const mould = h >= H.mould || (dew != null && wall != null && dew >= wall);
  const k = h < H.min ? 'dry' : mould ? 'mould' : h > H.max + 5 ? 'wet' : h > H.max ? 'high' : 'ok';
  return { k, dew, wall };
}
const huLabel = k => t({ dry: 'huDry', ok: 'huOk', high: 'huHigh', wet: 'huWet', mould: 'huMould' }[k]);
const huCls = k => ({ dry: 'warn', ok: 'ok', high: 'warn', wet: 'err', mould: 'err' }[k]);
function huBar(h, H) {
  const pos = Math.max(0, Math.min(100, h));
  return `<div class="hu-bar"><span class="hu-ok" data-l="${H.min}" data-w="${H.max - H.min}"></span><span class="hu-dot" data-l="${pos}"></span></div>`;
}
function humSheet() {
  const H = (S && S.hum) || { min: 40, max: 60, mould: 70 };
  const z = (S.zones || []).filter(x => x.humidity != null);
  const w = S.outdoor;
  let body = `<h2>${t('huT')}</h2><p class="muted">${t('huP', { a: H.min, b: H.max, m: H.mould })}</p>`;
  if (!z.length) body += `<p class="muted">${t('huNone')}</p>`;
  else {
    const avg = Math.round(z.reduce((a, x) => a + x.humidity, 0) / z.length);
    const tIn = z.filter(x => x.temp != null); const tAvg = tIn.length ? tIn.reduce((a, x) => a + x.temp, 0) / tIn.length : 20;
    const ra = huRate({ humidity: avg, temp: tAvg }, H);
    body += `<div class="card"><b>${t('huHouse')}: ${avg} %</b> <span class="${huCls(ra.k)}">${huLabel(ra.k)}</span>${huBar(avg, H)}`;
    if (w && w.temp != null && w.hum != null) {
      const d = huAbs(tAvg, avg) - huAbs(w.temp, w.hum);
      body += `<p class="muted">${t('huOut', { t: tmp(w.temp), h: Math.round(w.hum) })}. ${d >= 1 ? t('huAirYes', { d: d.toFixed(1).replace('.', lang === 'en' ? '.' : ',') }) : t('huAirNo')}</p>`;
    }
    body += `</div>`;
    let anyDry = false, anyWet = false;
    for (const x of z) {
      const r = huRate(x, H); if (r.k === 'dry') anyDry = true; if (['high', 'wet', 'mould'].includes(r.k)) anyWet = true;
      body += `<div class="card"><b>${esc(x.name)}: ${Math.round(x.humidity)} %</b> <span class="${huCls(r.k)}">${huLabel(r.k)}</span>${huBar(x.humidity, H)}
        <small class="muted">${x.temp != null ? tmp(x.temp) + '° · ' + t('huDew', { t: tmp(r.dew) }) : ''}</small>${r.k === 'mould' && r.wall != null ? `<p class="muted">${t('huColdWall', { w: tmp(r.wall) })}</p>` : ''}${x.mould ? `<p class="muted">${t('mlT')}: <span class="${{ low: 'ok', mid: 'warn', high: 'err' }[x.mould.level]}">${t('ml_' + x.mould.level)}</span>${x.mould.model === 'wall' ? ' · ' + t('mlWall', { w: tmp(x.mould.wall), r: x.mould.rh }) : ''}</p>` : ''}</div>`;
    }
    const tips = [...(anyWet ? t('huTipWet') : []), ...(anyDry ? t('huTipDry') : [])];
    if (tips.length) body += `<h3>${t('huTips')}</h3><ul>${tips.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  if (!me.publicDemo) body += `<fieldset><legend>${t('huSet')}</legend><div class="row2"><label>${t('huMin')}<input type="number" name="hmin" min="20" max="60" value="${H.min}"></label><label>${t('huMax')}<input type="number" name="hmax" min="40" max="80" value="${H.max}"></label><label>${t('huMouldAt')}<input type="number" name="hmould" min="55" max="90" value="${H.mould}"></label></div><button class="btn" id="husave">${t('huSave')}</button> <span id="humsg" class="muted"></span></fieldset>`;
  const c = openSheet(body);
  // positions set from script: the page's security policy blocks inline style attributes
  c.querySelectorAll('.hu-bar [data-l]').forEach(e => { e.style.left = e.dataset.l + '%'; if (e.dataset.w) e.style.width = e.dataset.w + '%'; });
  const sv = c.querySelector('#husave');
  if (sv) sv.onclick = async () => {
    const q = n => Number(c.querySelector(`[name=${n}]`).value);
    try { await api('/api/care', { humMin: q('hmin'), humMax: q('hmax'), humMould: q('hmould') }); await refresh(); humSheet(); c.querySelector('#humsg').textContent = t('huSaved'); }
    catch (x) { c.querySelector('#humsg').textContent = /family|403/.test(x.message) ? t('huNoRight') : x.message; }
  };
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.sky-house, [data-hum]')) humSheet(); });
