// "If Home stops" in Settings (0.98.0, owner 2026-12-17): what every room does when Home is off, the safety switches,
// a mail from the portal when Home cannot be reached, and Home's week plan copied into the tado app
Object.assign(L.de, { fsT: 'Wenn Home ausfällt', fsP: 'Strom weg, Rechner aus, Internet weg: hier steht, was dann jeder Raum macht, und wie du vorsorgst.',
  fsRooms: 'Was die Räume dann machen', fsOwn: 'Folgt ab der nächsten Schaltzeit dem eigenen Plan der FRITZ!Box.', fsLast: 'Bleibt bei {t}°, bis jemand es ändert.', fsLastOff: 'Bleibt aus (Frostschutz), bis jemand es ändert.',
  fsLastNone: 'Bleibt bei der zuletzt gesetzten Temperatur.', fsMixed: 'Teils eigener Plan der FRITZ!Box, teils bleibt die zuletzt gesetzte Temperatur.',
  fsCold: 'Wird kühl, wenn Home länger aus ist.', fsWarm: 'Heizt weiter so warm, auch wenn niemand da ist.',
  fsHk: 'tado: Steht in der tado App die manuelle Änderung auf „bis zur nächsten Planänderung“, folgt der Thermostat danach wieder dem tado Plan. Damit das dein Plan ist, kopiere ihn unten in die tado App.',
  fsSafe: 'Vorsorge', fsOn: 'an', fsOff: 'aus', fsHeal: 'Beschädigte Datenbank von selbst reparieren', fsDaily: 'Jeden Tag sichern', fsBk: 'Einstellen unter Datensicherung.',
  fsMail: 'Mail an mich, wenn Home länger als 1 Stunde nicht erreichbar ist', fsMailP: 'Das Home-Portal merkt, wenn Home sich nicht mehr meldet, und schreibt dir einmal, und noch einmal, sobald es wieder geht.',
  fsMailLink: 'Dafür Home zuerst unter „Fernzugriff über home.jurma.site“ verbinden.', fsBoot: 'Der Rechner mit Home sollte nach einem Stromausfall von selbst starten (im BIOS: nach Stromausfall einschalten). Ein Raspberry Pi startet immer von selbst.',
  tdeBtn: 'Zeitplan in die tado App kopieren', tdeP: 'Dann heizt tado auch ohne Home nach deinem Plan. Feiertage, Abwesenheit und Vorheizen kennt tado nicht. Nach Änderungen am Plan erneut kopieren.',
  tdeAt: 'Zuletzt kopiert: {d}', tdeHow: 'Du bestätigst einmal bei tado (eigene tado Seite). Home schreibt den Wochenplan der gewählten Räume in die tado App und vergisst den Zugang danach.',
  tdeFrom: 'Plan von Home', tdeNone: 'nicht kopieren', tdeApply: 'In die tado App kopieren', tdeDone: '{n} Räume kopiert.', tdeDone1: '1 Raum kopiert.', tdeFail: 'Nicht geklappt: {r}', tdeDoneP: 'Die alten Zeitpläne in der tado App werden dabei ersetzt.' });
Object.assign(L.en, { fsT: 'If Home stops', fsP: 'Power cut, computer off, no internet: what every room does then, and how to be prepared.',
  fsRooms: 'What the rooms do then', fsOwn: 'Follows the FRITZ!Box\'s own plan from its next switching time.', fsLast: 'Stays at {t}° until someone changes it.', fsLastOff: 'Stays off (frost protection) until someone changes it.',
  fsLastNone: 'Stays at the temperature set last.', fsMixed: 'Partly the FRITZ!Box\'s own plan, partly stays at the temperature set last.',
  fsCold: 'Gets cool if Home is off for long.', fsWarm: 'Keeps heating this warm, even when nobody is home.',
  fsHk: 'tado: if the tado app ends manual changes "at the next schedule change", the thermostat then follows the tado plan again. To make that your plan, copy it into the tado app below.',
  fsSafe: 'Be prepared', fsOn: 'on', fsOff: 'off', fsHeal: 'Repair a damaged database by itself', fsDaily: 'Back up every day', fsBk: 'Set under Backup.',
  fsMail: 'Mail me if Home cannot be reached for more than 1 hour', fsMailP: 'The Home portal notices when Home stops reporting and writes to you once, and once more when it works again.',
  fsMailLink: 'For this, first connect Home under "Remote access through home.jurma.site".', fsBoot: 'The computer running Home should start by itself after a power cut (in the BIOS: power on after power loss). A Raspberry Pi always starts by itself.',
  tdeBtn: 'Copy the schedule into the tado app', tdeP: 'Then tado heats by your plan even without Home. tado does not know holidays, away times or early start. Copy again after changing the plan.',
  tdeAt: 'Last copied: {d}', tdeHow: 'You approve once at tado (tado\'s own page). Home writes the week plan of the chosen rooms into the tado app and forgets the access afterwards.',
  tdeFrom: 'Plan from Home', tdeNone: 'do not copy', tdeApply: 'Copy into the tado app', tdeDone: '{n} rooms copied.', tdeDone1: '1 room copied.', tdeFail: 'Did not work: {r}', tdeDoneP: 'The old schedules in the tado app are replaced.' });
Object.assign(L.ro, { fsT: 'Daca Home se opreste', fsP: 'Pana de curent, calculator oprit, fara internet: aici vezi ce face atunci fiecare camera si cum te pregatesti.',
  fsRooms: 'Ce fac atunci camerele', fsOwn: 'Urmeaza programul propriu al FRITZ!Box de la urmatoarea ora de comutare.', fsLast: 'Ramane la {t}° pana o schimba cineva.', fsLastOff: 'Ramane oprit (protectie la inghet) pana il schimba cineva.',
  fsLastNone: 'Ramane la ultima temperatura setata.', fsMixed: 'Partial programul propriu al FRITZ!Box, partial ramane la ultima temperatura setata.',
  fsCold: 'Se raceste daca Home e oprit mult timp.', fsWarm: 'Incalzeste mai departe la fel de cald, chiar daca nu e nimeni acasa.',
  fsHk: 'tado: daca in aplicatia tado schimbarea manuala tine „pana la urmatoarea schimbare din program”, termostatul revine apoi la programul tado. Ca acela sa fie programul tau, copiaza-l mai jos in aplicatia tado.',
  fsSafe: 'Pregatire', fsOn: 'pornit', fsOff: 'oprit', fsHeal: 'Repara singur o baza de date stricata', fsDaily: 'Backup in fiecare zi', fsBk: 'Se seteaza la Backup.',
  fsMail: 'Trimite-mi un email daca Home nu raspunde mai mult de 1 ora', fsMailP: 'Portalul Home observa cand Home nu mai raspunde si iti scrie o data, si inca o data cand merge din nou.',
  fsMailLink: 'Pentru asta, conecteaza intai Home la „Acces de la distanta prin home.jurma.site”.', fsBoot: 'Calculatorul cu Home ar trebui sa porneasca singur dupa o pana de curent (in BIOS: pornire dupa pierderea curentului). Un Raspberry Pi porneste mereu singur.',
  tdeBtn: 'Copiaza programul in aplicatia tado', tdeP: 'Atunci tado incalzeste dupa programul tau si fara Home. tado nu stie de sarbatori, plecari sau preincalzire. Copiaza din nou dupa ce schimbi programul.',
  tdeAt: 'Copiat ultima data: {d}', tdeHow: 'Confirmi o data la tado (pagina tado). Home scrie programul saptamanal al camerelor alese in aplicatia tado si apoi uita accesul.',
  tdeFrom: 'Programul din Home', tdeNone: 'nu copia', tdeApply: 'Copiaza in aplicatia tado', tdeDone: '{n} camere copiate.', tdeDone1: 'O camera copiata.', tdeFail: 'Nu a mers: {r}', tdeDoneP: 'Programele vechi din aplicatia tado sunt inlocuite.' });

async function fsSection(el) {
  if (!el) return;
  let v; try { v = await api('/api/failsafe'); } catch { el.closest('section').remove(); return; }
  const admin = !S.role || S.role === 'admin';
  const loc = lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE';
  const line = r => {
    const what = r.behave === 'own' ? t('fsOwn') : r.behave === 'mixed' ? t('fsMixed') : r.off ? t('fsLastOff') : r.stays != null ? t('fsLast', { t: tmp(r.stays) }) : t('fsLastNone');
    const risk = r.risk ? `<br><span class="err">${t(r.risk === 'cold' ? 'fsCold' : 'fsWarm')}</span>` : '';
    return `<li><b>${esc(r.name)}</b><br><span class="muted">${what}</span>${risk}</li>`;
  };
  const st = on => `<b>${on ? t('fsOn') : t('fsOff')}</b>`;
  const hk = v.rooms.some(r => r.hk);
  el.innerHTML = `<p class="muted">${t('fsP')}</p>
    <h4>${t('fsRooms')}</h4><ul class="fsl">${v.rooms.map(line).join('')}</ul>
    ${hk ? `<p class="muted small13">${t('fsHk')}</p>` : ''}
    ${hk && admin && !v.demo ? `<button type="button" class="btn" id="tde">${t('tdeBtn')}</button><p class="muted small13">${t('tdeP')}${v.tadoAt ? ' ' + t('tdeAt', { d: new Date(v.tadoAt).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' }) }) : ''}</p>` : ''}
    <h4>${t('fsSafe')}</h4>
    ${v.hosted ? '' : `<p>${t('fsHeal')}: ${st(v.heal)}<br>${t('fsDaily')}: ${st(v.daily)}<br><span class="muted small13">${t('fsBk')}</span></p>`}
    ${v.cloudOn && !v.hosted && !v.demo && admin ? `<label class="sw"><input type="checkbox" id="fsmail"${v.alert ? ' checked' : ''}${v.linked ? '' : ' disabled'}> <span>${t('fsMail')}</span></label>
      <p class="muted small13">${t('fsMailP')}${v.linked ? '' : ' ' + t('fsMailLink')}</p>` : ''}
    ${v.hosted ? '' : `<p class="muted small13">${t('fsBoot')}</p>`}`;
  const m = el.querySelector('#fsmail'); if (m) m.onchange = async () => { try { await api('/api/failsafe', { alert: m.checked }); } catch { m.checked = !m.checked; } };
  const b = el.querySelector('#tde'); if (b) b.onclick = () => tadoExportSheet(() => fsSection(el));
}

// Home's plan -> tado app: approve at tado, choose which Home room goes into which tado room
async function tadoExportSheet(after) {
  const c = openSheet(`<h2>${t('tdeBtn')}</h2><p class="muted">${t('tdeHow')}</p><p class="err" id="tdeerr"></p><div id="tdebox"><button class="btn primary" id="tdego">${t('tdiStart')}</button></div>`);
  const err = m => { c.querySelector('#tdeerr').textContent = m; }, box = c.querySelector('#tdebox');
  c.querySelector('#tdego').onclick = async () => {
    let r; try { r = await api('/api/tado-export', { step: 'start' }); } catch (x) { return err(t(x.code === 'demo' ? 'tdiDemo' : 'tdiErr')); }
    box.innerHTML = `<p>${t('tdiCode', { c: esc(r.code) })}</p><a class="btn primary" href="${esc(r.uri)}" target="_blank" rel="noopener">${t('tdiOpen')}</a><p class="muted">${t('tdiWait')}</p>`;
    const t0 = Date.now();
    while (!$('#sheet').hidden && c.contains(box) && Date.now() - t0 < 6 * 60000) {
      await new Promise(f => setTimeout(f, 5000));
      let q; try { q = await api('/api/tado-export', { step: 'poll' }); } catch (x) { return err(x.code === 'expired' ? t('tdiExp') : t('tdiErr')); }
      if (q.state !== 'ok') continue;
      if (window.roomTr) trNames(q.rooms);   // Home's room names in the chosen language (tado's own names stay as they are)
      box.innerHTML = q.zones.map((z, i) => `<div class="card"><b>${esc(z.name)}</b>
        <label>${t('tdeFrom')}<select data-tz="${i}"><option value="">${t('tdeNone')}</option>${q.rooms.map(r2 => `<option value="${esc(r2.aid)}" ${r2.aid === z.match ? 'selected' : ''}>${esc(r2.name)}</option>`).join('')}</select></label></div>`).join('')
        + `<p class="muted small13">${t('tdeDoneP')}</p><button class="btn primary" id="tdeap">${t('tdeApply')}</button>`;
      box.querySelector('#tdeap').onclick = async e => {
        e.target.disabled = true;
        const items = [...box.querySelectorAll('[data-tz]')].filter(x => x.value).map(x => ({ zone: q.zones[Number(x.dataset.tz)].id, aid: x.value }));
        try { const a = await api('/api/tado-export', { step: 'apply', items }); box.innerHTML = `<p><b>${t(a.n === 1 ? 'tdeDone1' : 'tdeDone', { n: a.n })}</b></p>${a.failed.length ? `<p class="err">${t('tdeFail', { r: a.failed.map(esc).join(', ') })}</p>` : ''}`; if (after) after(); }
        catch (x) { e.target.disabled = false; err(x.code === 'expired' ? t('tdiExp') : t('tdiErr')); }
      };
      return;
    }
  };
}
