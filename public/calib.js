'use strict';
// Calibration per thermostat (owner 2026-12-17). tado lets outside apps change only the temperature offset of a
// thermostat; after a change the thermostat runs its valve calibration again. In the owner's house this goes through the
// house engine's tado access (/api/calib); elsewhere the guide only.
Object.assign(L.de, { calT: 'Thermostate kalibrieren', calP: 'Wenn ein Thermostat falsch misst oder das Ventil nicht richtig schließt: hier die Temperatur korrigieren. Danach fährt das Thermostat sein Ventil neu an (kurzes Motorgeräusch, etwa 1 bis 2 Minuten).',
  calRead: 'Aktuelle Korrekturen lesen', calNotRead: 'noch nicht gelesen', calMeas: 'tado misst {t}°', calOff: 'Korrektur {o}°', calRef: 'Thermometer in der Raummitte zeigt', calNew: 'neue Korrektur: {o}°', calApply: 'Übernehmen und neu kalibrieren',
  calDone: 'Gespeichert. Das Thermostat kalibriert sich jetzt neu.', calErr: 'Das hat nicht geklappt. Später noch einmal versuchen.', calLeft: 'tado-Abfragen heute noch frei: {n}',
  calGuide: 'Ventil neu einlernen ohne Korrektur: am Thermostat die Batterien kurz herausnehmen und wieder einsetzen; es fährt das Ventil dann neu an. Oder in der tado App beim Gerät die Kalibrierung starten.',
  calNone: 'In diesem Home geht die Kalibrierung über die App des Herstellers:', calBadRef: 'Bitte eine Temperatur zwischen 5 und 35 Grad eingeben.' });
Object.assign(L.en, { calT: 'Calibrate thermostats', calP: 'When a thermostat measures wrongly or the valve does not close properly: correct the temperature here. The thermostat then runs its valve again (short motor noise, about 1 to 2 minutes).',
  calRead: 'Read the current corrections', calNotRead: 'not read yet', calMeas: 'tado measures {t}°', calOff: 'correction {o}°', calRef: 'A thermometer in the middle of the room shows', calNew: 'new correction: {o}°', calApply: 'Apply and calibrate again',
  calDone: 'Saved. The thermostat is calibrating again now.', calErr: 'That did not work. Please try again later.', calLeft: 'tado requests left today: {n}',
  calGuide: 'Re-learn the valve without a correction: take the batteries out of the thermostat for a moment and put them back; it then runs the valve again. Or start the calibration at the device in the tado app.',
  calNone: 'In this Home the calibration is done in the maker\'s app:', calBadRef: 'Please enter a temperature between 5 and 35 degrees.' });
Object.assign(L.ro, { calT: 'Calibreaza termostatele', calP: 'Cand un termostat masoara gresit sau ventilul nu inchide bine: corectezi aici temperatura. Apoi termostatul isi reia reglarea ventilului (un zgomot scurt de motor, cam 1-2 minute).',
  calRead: 'Citeste corectiile actuale', calNotRead: 'inca necitit', calMeas: 'tado masoara {t}°', calOff: 'corectie {o}°', calRef: 'Un termometru in mijlocul camerei arata', calNew: 'corectie noua: {o}°', calApply: 'Aplica si calibreaza din nou',
  calDone: 'Salvat. Termostatul se calibreaza acum din nou.', calErr: 'Nu a mers. Te rog incearca mai tarziu.', calLeft: 'Cereri tado ramase azi: {n}',
  calGuide: 'Ventilul se reinvata si fara corectie: scoate bateriile din termostat pentru cateva secunde si pune-le la loc; atunci isi reia reglarea ventilului. Sau pornesti calibrarea la aparat in aplicatia tado.',
  calNone: 'In acest Home calibrarea se face in aplicatia producatorului:', calBadRef: 'Te rog scrie o temperatura intre 5 si 35 de grade.' });

async function calibSection(el) {
  if (!el) return;
  let v; try { v = await api('/api/calib'); } catch { v = { available: false }; }
  const sg = x => (x > 0 ? '+' : '') + tmp(x);
  if (!v.available) { el.innerHTML = `<p class="muted">${t('calNone')}</p><p>${t('calGuide')}</p>`; return; }
  const nm = r => esc(window.casaName ? casaName(r, lang) : r);
  el.innerHTML = `<p class="muted">${t('calP')}</p><button class="btn" id="calrd">${t('calRead')}</button>${v.left != null ? `<p class="muted small13">${t('calLeft', { n: v.left })}</p>` : ''}
    ${v.rooms.map(r => r.devices.map(d => `<div class="card calrow" data-sn="${esc(d.serial)}"><b>${nm(r.room)}</b><p class="muted small13">${r.temp != null ? t('calMeas', { t: tmp(r.temp) }) : ''} · ${d.offset != null ? t('calOff', { o: sg(d.offset) }) : t('calNotRead')}</p>
      <form class="row2"><label>${t('calRef')}<input name="ref" inputmode="decimal" maxlength="5" placeholder="${r.temp != null ? tmp(r.temp) : '21'}"></label><button class="btn"${d.offset == null ? ' disabled' : ''}>${t('calApply')}</button></form><p class="muted small13" data-new></p><p class="err" data-err></p></div>`).join('')).join('')}
    <p class="muted">${t('calGuide')}</p>`;
  el.querySelector('#calrd').onclick = async e => { e.target.disabled = true; try { await api('/api/calib', { op: 'read' }); } catch {} calibSection(el); };
  el.querySelectorAll('.calrow').forEach(row => {
    const r = v.rooms.find(x => x.devices.some(d => d.serial === row.dataset.sn)), d = r.devices.find(x => x.serial === row.dataset.sn), f = row.querySelector('form');
    const calc = () => { const ref = Number(String(f.ref.value).replace(',', '.')); if (!f.ref.value || !(ref >= 5 && ref <= 35) || r.temp == null || d.offset == null) return null; return Math.round(Math.max(-9.9, Math.min(10, d.offset + ref - r.temp)) * 10) / 10; };
    f.ref.oninput = () => { const o = calc(); row.querySelector('[data-new]').textContent = o != null ? t('calNew', { o: sg(o) }) : ''; };
    f.onsubmit = async e => {
      e.preventDefault(); const o = calc(); const er = row.querySelector('[data-err]'); if (o == null) { er.textContent = t('calBadRef'); return; }
      f.querySelector('button').disabled = true;
      try { await api('/api/calib', { serial: d.serial, offset: o }); er.className = 'ok'; er.textContent = t('calDone'); d.offset = o; } catch { er.className = 'err'; er.textContent = t('calErr'); f.querySelector('button').disabled = false; }
    };
  });
}
