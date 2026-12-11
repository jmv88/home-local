// Features from the comparison with other apps (server: app/plus.js): heating check, tenant mode, oil orders,
// year on year, mould levels, bedtime, two controllers fighting. Cards on the Saving page, links in Location, guide.
Object.assign(L.de, {
  hcT2: 'Heizungsprüfung (GModG)', hcP2: 'Nach dem Gebäudemodernisierungsgesetz muss eine Fachkraft die Heizung prüfen und optimieren: Anlagen von vor Oktober 2009 bis 30.9.2027, neuere innerhalb des Jahres nach dem 15. Betriebsjahr. Home erinnert rechtzeitig und gibt dem Installateur seine Messwerte mit. Ohne Gewähr, Details beim Installateur oder der Verbraucherzentrale.',
  hcKind: 'Heizung', hcYear: 'Baujahr', hcMonth: 'Monat (wenn bekannt)', hcChecked: 'Prüfung erledigt am', hcRemind: 'Rechtzeitig erinnern (180, 60 und 14 Tage vorher)', hcDue: 'Fällig bis {x} (in {d} Tagen)', hcOver: 'Fällig seit {x}', hcDone: 'Erledigt am {x}', hcNone: 'Für Fernwärme gilt diese Prüfung nicht.', hcReport: 'Bericht für den Installateur',
  pxKinds: { oil: 'Öl', gas: 'Gas', hp: 'Wärmepumpe', district: 'Fernwärme', pellet: 'Pellets', other: 'Andere' },
  tnT: 'Mieter: monatliche Verbrauchsinfo', tnP: 'Mit fernablesbaren Zählern (ista, Techem, Brunata, Minol ...) muss der Vermieter jeden Monat den Verbrauch mitteilen; bis 31.12.2026 müssen alle Zähler fernablesbar sein. Trag die Monatswerte ein: Home stellt sie neben das Wetter und die eigenen Heizstunden.', tnOn: 'Ich wohne zur Miete (Heizkostenabrechnung)',
  tnUnit: 'Einheit', tnUnits: 'Einheiten (Heizkostenverteiler)', tnMonthL: 'Monat', tnVal: 'Wert', tnAdd: 'Hinzufügen', tnInfo: 'Ich bekomme die monatliche Verbrauchsinfo', tnRight: 'Kommt die monatliche Info nicht (oder sind die Zähler ab 2027 nicht fernablesbar), darfst du deinen Heizkostenanteil nach der Heizkostenverordnung kürzen: um 3 % je fehlender Pflicht, zusammen bis 6 %. Ohne Gewähr, Rat beim Mieterverein.', tnMissing: 'Noch kein Wert für: {m}', tnPer: 'je Gradtag', tnVs: 'Vorjahr',
  oiT: 'Heizöl-Bestellungen', oiP: 'Was du bezahlt hast, der Preis je 100 Liter und wann du bestellen solltest (aus der Tankprognose, mit Vorlauf).', oiDate: 'Datum', oiL: 'Liter', oiEur: 'Euro gesamt', oiAvg: 'Durchschnitt {p} € je 100 l', oiLast: 'Zuletzt {p} € je 100 l', oiYear: 'Normales Jahr: etwa {l} l, zum letzten Preis {e} €', oiBy: 'Bestellen bis etwa {x} (Tank erreicht die Reserve am {y})', oiLead: 'Vorlauf für die Lieferung (Tage)', oiNone: 'Noch keine Bestellung eingetragen.',
  yoT: 'Vorjahresvergleich', yoP: 'Heizstunden je Gradtag: das Wetter ist herausgerechnet. Weniger = sparsamer als im gleichen Monat vor einem Jahr.', yoHow: 'Wie gerechnet', yoHowP: 'Heizstunden: die Zeit, in der die Thermostate geheizt haben (je Raum gemittelt, alle Räume zusammen). Gradtage nach VDI 4710: für jeden Tag mit weniger als 15° draußen 20 minus Tagesmittel. Monate mit zu wenig Wetterdaten bleiben leer.', yoNone: 'Noch zu wenig Daten (ein voller Monat mit Wetter nötig).', yoNoPrev: 'kein Vorjahr',
  mlT: 'Schimmelrisiko', ml_low: 'niedrig', ml_mid: 'erhöht', ml_high: 'hoch', mlWall: 'kalte Außenwand etwa {w}°, dort {r} % (DIN 4108-2)',
  slHook: 'Ich gehe schlafen (Nachttemperatur bis zum Morgen)', slWake: 'Ich bin wach (wieder nach Zeitplan)',
  hcS_fight: 'wird von anderer App umgestellt', hcL_fight: 'Kurz nachdem Home die Temperatur gesetzt hat, wurde sie {n}-mal in 24 Stunden wieder geändert (zuletzt auf {t}°). Vermutlich steuert noch etwas anderes diesen Heizkörper: eine Automation in Apple Home, der Zeitplan in der Hersteller-App oder ein anderer Hub. Dort ausschalten, sonst arbeiten beide gegeneinander.',
});
Object.assign(L.en, {
  hcT2: 'Heating check (GModG)', hcP2: 'Under the German Building Modernisation Act an expert has to check and optimise the heating: systems from before October 2009 by 30.9.2027, newer ones within the year after their 15th year. Home reminds you in time and gives the installer its measurements. No guarantee; details from the installer or the Verbraucherzentrale.',
  hcKind: 'Heating', hcYear: 'Year built', hcMonth: 'Month (if known)', hcChecked: 'Check done on', hcRemind: 'Remind me in time (180, 60 and 14 days before)', hcDue: 'Due by {x} (in {d} days)', hcOver: 'Due since {x}', hcDone: 'Done on {x}', hcNone: 'This check does not apply to district heating.', hcReport: 'Report for the installer',
  pxKinds: { oil: 'Oil', gas: 'Gas', hp: 'Heat pump', district: 'District heating', pellet: 'Pellets', other: 'Other' },
  tnT: 'Tenant: monthly consumption info', tnP: 'With remote-readable meters (ista, Techem, Brunata, Minol ...) the landlord has to tell you the consumption every month; by 31.12.2026 all meters must be remote-readable. Enter the monthly figures: Home puts them next to the weather and its own heating hours.', tnOn: 'I rent (heating cost bill)',
  tnUnit: 'Unit', tnUnits: 'units (heat cost allocators)', tnMonthL: 'Month', tnVal: 'Value', tnAdd: 'Add', tnInfo: 'I get the monthly consumption info', tnRight: 'If the monthly info does not come (or the meters are not remote-readable from 2027), you may cut your share of the heating costs under the Heizkostenverordnung: by 3 % for each missing duty, up to 6 % together. No guarantee; ask a tenants\' association.', tnMissing: 'No value yet for: {m}', tnPer: 'per degree day', tnVs: 'last year',
  oiT: 'Heating oil orders', oiP: 'What you paid, the price per 100 litres and when to order (from the tank forecast, with lead time).', oiDate: 'Date', oiL: 'Litres', oiEur: 'Euro total', oiAvg: 'Average {p} € per 100 l', oiLast: 'Last {p} € per 100 l', oiYear: 'Normal year: about {l} l, at the last price {e} €', oiBy: 'Order by about {x} (tank reaches the reserve on {y})', oiLead: 'Lead time for delivery (days)', oiNone: 'No order entered yet.',
  yoT: 'Year on year', yoP: 'Heating hours per degree day: the weather is taken out. Lower = more economical than in the same month a year ago.', yoHow: 'How it is calculated', yoHowP: 'Heating hours: the time the thermostats were heating (averaged per room, all rooms together). Degree days per VDI 4710: for every day below 15° outside, 20 minus the daily mean. Months with too little weather data stay empty.', yoNone: 'Not enough data yet (one full month with weather needed).', yoNoPrev: 'no last year',
  mlT: 'Mould risk', ml_low: 'low', ml_mid: 'elevated', ml_high: 'high', mlWall: 'cold outer wall about {w}°, {r} % there (DIN 4108-2)',
  slHook: 'I am going to bed (night temperature until the morning)', slWake: 'I am awake (back on the schedule)',
  hcS_fight: 'changed by another app', hcL_fight: 'Right after Home set the temperature it was changed again {n} times in 24 hours (last to {t}°). Something else probably controls this radiator: an automation in Apple Home, the schedule in the maker\'s app or another hub. Switch that off, otherwise both work against each other.',
});
Object.assign(L.ro, {
  hcT2: 'Verificarea incalzirii (GModG)', hcP2: 'Dupa legea germana GModG, un specialist trebuie sa verifice si sa optimizeze incalzirea: instalatiile de dinainte de octombrie 2009 pana la 30.9.2027, cele mai noi in anul de dupa al 15-lea an de functionare. Home iti aminteste la timp si ii da instalatorului masuratorile lui. Fara garantie; detalii la instalator sau la Verbraucherzentrale.',
  hcKind: 'Incalzire', hcYear: 'Anul fabricatiei', hcMonth: 'Luna (daca o stii)', hcChecked: 'Verificare facuta pe', hcRemind: 'Aminteste-mi la timp (cu 180, 60 si 14 zile inainte)', hcDue: 'Scadenta pana la {x} (in {d} zile)', hcOver: 'Scadenta din {x}', hcDone: 'Facuta pe {x}', hcNone: 'Verificarea nu se aplica la termoficare.', hcReport: 'Raport pentru instalator',
  pxKinds: { oil: 'Motorina', gas: 'Gaz', hp: 'Pompa de caldura', district: 'Termoficare', pellet: 'Peleti', other: 'Alta' },
  tnT: 'Chirias: informarea lunara despre consum', tnP: 'Cu contoare citite de la distanta (ista, Techem, Brunata, Minol ...), proprietarul trebuie sa iti spuna consumul in fiecare luna; pana la 31.12.2026 toate contoarele trebuie sa poata fi citite de la distanta. Trece valorile lunare: Home le pune langa vreme si langa orele lui de incalzire.', tnOn: 'Stau cu chirie (decont la incalzire)',
  tnUnit: 'Unitate', tnUnits: 'unitati (repartitoare)', tnMonthL: 'Luna', tnVal: 'Valoare', tnAdd: 'Adauga', tnInfo: 'Primesc informarea lunara despre consum', tnRight: 'Daca informarea lunara nu vine (sau contoarele nu se pot citi de la distanta din 2027), ai voie sa reduci partea ta din costul incalzirii dupa Heizkostenverordnung: cu 3 % pentru fiecare obligatie lipsa, impreuna pana la 6 %. Fara garantie; intreaba o asociatie de chiriasi.', tnMissing: 'Inca nicio valoare pentru: {m}', tnPer: 'pe grad-zi', tnVs: 'anul trecut',
  oiT: 'Comenzi de motorina', oiP: 'Cat ai platit, pretul pe 100 de litri si cand sa comanzi (din prognoza rezervorului, cu timp de livrare).', oiDate: 'Data', oiL: 'Litri', oiEur: 'Euro total', oiAvg: 'In medie {p} € pe 100 l', oiLast: 'Ultima data {p} € pe 100 l', oiYear: 'Un an normal: cam {l} l, la ultimul pret {e} €', oiBy: 'Comanda pana pe la {x} (rezervorul ajunge la rezerva pe {y})', oiLead: 'Timp de livrare (zile)', oiNone: 'Nicio comanda trecuta inca.',
  yoT: 'Fata de anul trecut', yoP: 'Ore de incalzire pe grad-zi: vremea e scoasa din calcul. Mai putin = mai economic decat in aceeasi luna de acum un an.', yoHow: 'Cum se calculeaza', yoHowP: 'Ore de incalzire: timpul in care termostatele au incalzit (media pe camera, toate camerele impreuna). Grade-zile dupa VDI 4710: pentru fiecare zi cu mai putin de 15° afara, 20 minus media zilei. Lunile cu prea putine date de vreme raman goale.', yoNone: 'Inca prea putine date (e nevoie de o luna intreaga cu vreme).', yoNoPrev: 'fara anul trecut',
  mlT: 'Risc de mucegai', ml_low: 'mic', ml_mid: 'crescut', ml_high: 'mare', mlWall: 'peretele exterior rece cam {w}°, acolo {r} % (DIN 4108-2)',
  slHook: 'Merg la culcare (temperatura de noapte pana dimineata)', slWake: 'M-am trezit (din nou dupa program)',
  hcS_fight: 'schimbat de alta aplicatie', hcL_fight: 'Imediat dupa ce Home a setat temperatura, a fost schimbata din nou de {n} ori in 24 de ore (ultima data la {t}°). Probabil mai controleaza ceva acest calorifer: o automatizare in Apple Home, programul din aplicatia producatorului sau alt hub. Opreste-l acolo, altfel lucreaza unul impotriva celuilalt.',
});
for (const l of ['de', 'en', 'ro']) L[l].why = { ...L[l].why, sleep: { de: 'Nachtruhe', en: 'Bedtime', ro: 'Somn' }[l] };
// guide chapters (appended)
L.de.guide.push(
  ['Heizungsprüfung (GModG)', 'Sparen > Heizungsprüfung: Art der Heizung und Baujahr eintragen. Home zeigt, bis wann die Prüfung fällig ist, und erinnert 180, 60 und 14 Tage vorher.\n"Bericht für den Installateur" öffnet eine druckbare Seite mit Aufheizrate und Wärmeverlust je Raum, dem Abgleich-Check und den Heizstunden je Gradtag. Nach der Prüfung das Datum eintragen.'],
  ['Mieter: Verbrauchsinfo', 'Sparen > Mieter: einschalten und jeden Monat den Wert aus der Verbrauchsinfo (App oder Brief von ista, Techem, Brunata ...) eintragen. Home rechnet ihn je Gradtag um und vergleicht mit dem Vorjahr.\nFehlt ein Monat, zeigt Home das an und erklärt das Kürzungsrecht.'],
  ['Heizöl bestellen', 'Sparen > Heizöl-Bestellungen: jede Lieferung mit Datum, Litern und Gesamtpreis eintragen. Mit Tankständen unter Zählerstände rechnet Home aus, wann die Reserve erreicht ist, und nennt mit dem Vorlauf ein Bestelldatum.'],
  ['Vorjahresvergleich', 'Sparen > Vorjahresvergleich: Heizstunden je Gradtag für jeden Monat, verglichen mit dem gleichen Monat vor einem Jahr. So siehst du, ob du wirklich sparst, auch wenn der Winter kälter oder milder war.'],
  ['Schlafenszeit', 'Einstellungen > Standort: der Link "Ich gehe schlafen" senkt alle Räume sofort auf ihre Nachttemperatur bis zum Morgenblock des Zeitplans. In der Kurzbefehle-App als Automation "Schlafenszeit beginnt" oder als Knopf anlegen. "Ich bin wach" beendet es früher.'],
  ['Schimmelrisiko', 'Tippe auf die Luftfeuchte: jeder Raum zeigt das Schimmelrisiko niedrig, erhöht oder hoch. Bei Kälte draußen rechnet Home die Feuchte an der kalten Außenwand nach DIN 4108-2 (80 % = hoch, 70 % = erhöht), sonst gilt die Raumfeuchte.'],
  ['Zwei Steuerungen gleichzeitig', 'Ändert sich ein Thermostat 3-mal in 24 Stunden kurz nachdem Home ihn gestellt hat, meldet der Gerätecheck "wird von anderer App umgestellt". Dann läuft noch ein Zeitplan in der Hersteller-App, eine Automation in Apple Home oder ein anderer Hub: dort ausschalten.'],
);
L.en.guide.push(
  ['Heating check (GModG)', 'Saving > Heating check: enter the type of heating and the year built. Home shows the due date and reminds you 180, 60 and 14 days before.\n"Report for the installer" opens a printable page with warm-up rate and heat loss per room, the balancing check and the heating hours per degree day. Enter the date once the check is done.'],
  ['Tenant: consumption info', 'Saving > Tenant: switch it on and enter the value from the monthly consumption info (app or letter from ista, Techem, Brunata ...). Home converts it per degree day and compares with last year.\nIf a month is missing Home shows it and explains the right to cut the bill.'],
  ['Ordering heating oil', 'Saving > Heating oil orders: enter every delivery with date, litres and total price. With tank levels under meter readings Home works out when the reserve is reached and names an order date with the lead time.'],
  ['Year on year', 'Saving > Year on year: heating hours per degree day for every month, compared with the same month a year ago. You see whether you really save, even if the winter was colder or milder.'],
  ['Bedtime', 'Settings > Location: the link "I am going to bed" lowers every room to its night temperature at once, until the morning block of the schedule. Add it in the Shortcuts app as an automation "When bedtime starts" or as a button. "I am awake" ends it earlier.'],
  ['Mould risk', 'Tap the humidity: every room shows the mould risk low, elevated or high. When it is cold outside Home works out the humidity at the cold outer wall per DIN 4108-2 (80 % = high, 70 % = elevated), otherwise the room humidity counts.'],
  ['Two controllers at once', 'If a thermostat changes 3 times in 24 hours right after Home set it, the device check reports "changed by another app". Then a schedule in the maker\'s app, an Apple Home automation or another hub is still running: switch it off there.'],
);
L.ro.guide.push(
  ['Verificarea incalzirii (GModG)', 'Economii > Verificarea incalzirii: trece tipul incalzirii si anul fabricatiei. Home arata pana cand e scadenta si iti aminteste cu 180, 60 si 14 zile inainte.\n"Raport pentru instalator" deschide o pagina de printat cu viteza de incalzire si pierderea de caldura pe camera, verificarea echilibrarii si orele de incalzire pe grad-zi. Dupa verificare trece data.'],
  ['Chirias: informarea despre consum', 'Economii > Chirias: porneste si trece in fiecare luna valoarea din informarea despre consum (aplicatia sau scrisoarea de la ista, Techem, Brunata ...). Home o calculeaza pe grad-zi si o compara cu anul trecut.\nDaca lipseste o luna, Home o arata si explica dreptul de a reduce decontul.'],
  ['Comanda de motorina', 'Economii > Comenzi de motorina: trece fiecare livrare cu data, litrii si pretul total. Cu nivelurile rezervorului la indexuri, Home calculeaza cand se ajunge la rezerva si iti da o data de comanda, cu timpul de livrare.'],
  ['Fata de anul trecut', 'Economii > Fata de anul trecut: orele de incalzire pe grad-zi pentru fiecare luna, comparate cu aceeasi luna de acum un an. Vezi daca economisesti cu adevarat, chiar daca iarna a fost mai rece sau mai blanda.'],
  ['Ora de culcare', 'Setari > Locatie: linkul "Merg la culcare" coboara imediat toate camerele la temperatura lor de noapte, pana la blocul de dimineata din program. In aplicatia Scurtaturi pune-l ca automatizare "Cand incepe ora de culcare" sau ca buton. "M-am trezit" il opreste mai devreme.'],
  ['Risc de mucegai', 'Apasa pe umiditate: fiecare camera arata riscul de mucegai mic, crescut sau mare. Cand e frig afara, Home calculeaza umiditatea la peretele exterior rece dupa DIN 4108-2 (80 % = mare, 70 % = crescut), altfel conteaza umiditatea camerei.'],
  ['Doua comenzi in acelasi timp', 'Daca un termostat se schimba de 3 ori in 24 de ore imediat dupa ce Home l-a setat, verificarea dispozitivelor arata "schimbat de alta aplicatie". Atunci inca merge un program in aplicatia producatorului, o automatizare in Apple Home sau alt hub: opreste-l acolo.'],
);

// ── cards on the Saving page ──
const pxDate = s => { if (!s) return ''; const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', d ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'long', year: 'numeric' }); };
const pxEur = v => v == null ? '--' : Number(v).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', { maximumFractionDigits: 2, minimumFractionDigits: v % 1 ? 2 : 0 });
async function plusCards(anchor) {
  if (!anchor) return;
  let P; try { P = await api('/api/plus'); } catch { return; }
  const ro = !(S && S.role !== 'family') || (me && me.publicDemo);
  const box = document.createElement('div'); anchor.after(box);
  const fuel = P.fuel;
  const draw = () => {
    const h = P.heater, d = h.due;
    const heater = `<form class="card" id="hcf"><h2>${t('hcT2')}</h2><p class="muted">${t('hcP2')}</p>
      ${d ? `<p class="${d.done ? 'ok' : d.days < 60 ? 'warn' : ''}"><b>${d.done ? t('hcDone', { x: pxDate(d.checked) }) : d.days < 0 ? t('hcOver', { x: pxDate(d.due) }) : t('hcDue', { x: pxDate(d.due), d: d.days })}</b></p>` : h.kind === 'district' ? `<p class="muted">${t('hcNone')}</p>` : ''}
      ${ro ? '' : `<div class="row2"><label>${t('hcKind')}<select name="kind"><option value=""></option>${Object.entries(t('pxKinds')).map(([k, v]) => `<option value="${k}" ${h.kind === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label><label>${t('hcYear')}<input type="number" name="year" min="1950" max="${new Date().getFullYear()}" inputmode="numeric" value="${h.year || ''}"></label></div>
      <div class="row2"><label>${t('hcMonth')}<input type="number" name="month" min="1" max="12" inputmode="numeric" value="${h.month || ''}"></label><label>${t('hcChecked')}<input type="date" name="checked" value="${esc(h.checked || '')}"></label></div>
      <label class="sw"><input type="checkbox" name="remind" ${h.remind !== false ? 'checked' : ''}><span><b>${t('hcRemind')}</b></span></label>
      <p class="err" id="hcerr"></p><div class="row2"><button class="btn">${t('save')}</button><button type="button" class="btn" id="hcrep">${t('hcReport')}</button></div>`}</form>`;
    const k = P.hkv;
    const hkv = `<form class="card" id="hkf"><h2>${t('tnT')}</h2>${ro ? '' : `<label class="sw"><input type="checkbox" name="on" ${k.on ? 'checked' : ''}><span><b>${t('tnOn')}</b></span></label>`}
      ${k.on ? `<p class="muted">${t('tnP')}</p>
        ${k.rows.length ? `<div class="w"><table class="tbl"><tr><th>${t('tnMonthL')}</th><th>${t('tnVal')}</th><th>${t('tnPer')}</th><th>${t('tnVs')}</th>${ro ? '' : '<th></th>'}</tr>${k.rows.slice().reverse().map(r => `<tr><td>${esc(pxDate(r.m))}</td><td>${pxEur(r.v)}</td><td>${r.perKd != null ? pxEur(r.perKd) : '--'}</td><td>${r.pct != null ? (r.pct > 0 ? '+' : '') + r.pct + ' %' : '--'}</td>${ro ? '' : `<td><button type="button" class="lnk" data-hkdel="${esc(r.m)}">×</button></td>`}</tr>`).join('')}</table></div>` : ''}
        ${k.missing.length ? `<p class="warn">${t('tnMissing', { m: k.missing.map(pxDate).join(', ') })}</p>` : ''}
        ${ro ? '' : `<div class="row2"><label>${t('tnMonthL')}<input type="month" name="m" value="${new Date(Date.now() - 20 * 86400000).toISOString().slice(0, 7)}"></label><label>${t('tnVal')}<input type="number" name="v" min="0" step="any" inputmode="decimal"></label></div>
        <label>${t('tnUnit')}<select name="unit"><option value="units" ${k.unit !== 'kWh' ? 'selected' : ''}>${t('tnUnits')}</option><option value="kWh" ${k.unit === 'kWh' ? 'selected' : ''}>kWh</option></select></label>
        <label class="sw"><input type="checkbox" name="info" ${k.info !== false ? 'checked' : ''}><span><b>${t('tnInfo')}</b></span></label>`}
        <p class="muted"><small>${t('tnRight')}</small></p>
        ${ro ? '' : `<p class="err" id="hkerr"></p><button class="btn">${t('tnAdd')}</button>`}` : ''}</form>`;
    const o = P.oil;
    const oil = fuel === 'oil' || o.rows.length ? `<form class="card" id="oif"><h2>${t('oiT')}</h2><p class="muted">${t('oiP')}</p>
      ${o.rows.length ? `<div class="w"><table class="tbl"><tr><th>${t('oiDate')}</th><th>${t('oiL')}</th><th>€</th><th>€/100 l</th>${ro ? '' : '<th></th>'}</tr>${o.rows.slice().reverse().map(r => `<tr><td>${esc(pxDate(r.d))}</td><td>${pxEur(r.l)}</td><td>${pxEur(r.eur)}</td><td>${r.per100 != null ? pxEur(r.per100) : '--'}</td>${ro ? '' : `<td><button type="button" class="lnk" data-oidel="${esc(r.d)}">×</button></td>`}</tr>`).join('')}</table></div>
        <p>${o.avg100 != null ? t('oiAvg', { p: pxEur(o.avg100) }) : ''}${o.last100 != null ? ' · ' + t('oiLast', { p: pxEur(o.last100) }) : ''}</p>${o.perYear ? `<p class="muted">${t('oiYear', { l: pxEur(o.perYear), e: o.costYear != null ? pxEur(o.costYear) : '--' })}</p>` : ''}` : `<p class="muted">${t('oiNone')}</p>`}
      ${o.orderBy ? `<p class="${Date.parse(o.orderBy) - Date.now() < 14 * 86400000 ? 'warn' : ''}"><b>${t('oiBy', { x: pxDate(o.orderBy), y: pxDate(o.tank.on) })}</b></p>` : ''}
      ${ro ? '' : `<div class="row2"><label>${t('oiDate')}<input type="date" name="d" value="${new Date().toISOString().slice(0, 10)}"></label><label>${t('oiL')}<input type="number" name="l" min="1" step="1" inputmode="numeric"></label></div>
        <div class="row2"><label>${t('oiEur')}<input type="number" name="eur" min="0" step="0.01" inputmode="decimal"></label><label>${t('oiLead')}<input type="number" name="lead" min="3" max="90" inputmode="numeric" value="${o.lead}"></label></div>
        <p class="err" id="oierr"></p><button class="btn">${t('save')}</button>`}</form>` : '';
    const y = P.yoy;
    const yo = `<section class="card"><h2>${t('yoT')}</h2><p class="muted">${t('yoP')}</p>
      ${y.months.some(r => r.perKd != null) ? `<div class="w"><table class="tbl"><tr><th>${t('tnMonthL')}</th><th>h</th><th>${t('tnPer')}</th><th>${t('tnVs')}</th></tr>${y.months.map(r => `<tr><td>${esc(pxDate(r.m))}</td><td>${pxEur(r.hours)}</td><td>${r.perKd != null ? pxEur(r.perKd) : '--'}</td><td class="${r.pct == null ? '' : r.pct <= 0 ? 'ok' : 'warn'}">${r.pct != null ? (r.pct > 0 ? '+' : '') + r.pct + ' %' : t('yoNoPrev')}</td></tr>`).join('')}</table></div>` : `<p class="muted">${t('yoNone')}</p>`}
      <details><summary>${t('yoHow')}</summary><p class="muted">${t('yoHowP')}</p></details></section>`;
    box.innerHTML = yo + heater + oil + hkv;
    const err = (id, x) => { const e = box.querySelector(id); if (e) e.textContent = x && x.code ? x.code : t('hsFail'); };
    const hf = box.querySelector('#hcf'); if (hf && !ro) {
      hf.onsubmit = async ev => { ev.preventDefault(); try { P.heater = await api('/api/heater', { kind: hf.kind.value || null, year: hf.year.value ? Number(hf.year.value) : null, month: hf.month.value ? Number(hf.month.value) : null, checked: hf.checked.value || null, remind: hf.remind.checked }); draw(); box.querySelector('#hcerr').textContent = t('saved'); } catch (x) { err('#hcerr', x); } };
      hf.querySelector('#hcrep').onclick = () => window.open('/api/balance?format=html&lang=' + lang, '_blank');
    }
    const kf = box.querySelector('#hkf'); if (kf && !ro) {
      kf.on.onchange = async () => { try { P.hkv = await api('/api/hkv', { on: kf.on.checked }); draw(); } catch (x) { err('#hkerr', x); } };
      kf.onsubmit = async ev => { ev.preventDefault(); if (!kf.v) return; try { P.hkv = await api('/api/hkv', { unit: kf.unit.value, info: kf.info.checked, ...(kf.v.value !== '' ? { add: { m: kf.m.value, v: Number(kf.v.value) } } : {}) }); draw(); } catch (x) { err('#hkerr', x); } };
      kf.querySelectorAll('[data-hkdel]').forEach(b => b.onclick = async () => { P.hkv = await api('/api/hkv', { del: b.dataset.hkdel }); draw(); });
    }
    const of = box.querySelector('#oif'); if (of && !ro) {
      of.onsubmit = async ev => { ev.preventDefault(); try { P.oil = await api('/api/oil', { lead: Number(of.lead.value), ...(of.l.value && of.eur.value ? { add: { d: of.d.value, l: Number(of.l.value), eur: Number(of.eur.value) } } : {}) }); draw(); } catch (x) { err('#oierr', x); } };
      of.querySelectorAll('[data-oidel]').forEach(b => b.onclick = async () => { P.oil = await api('/api/oil', { del: b.dataset.oidel }); draw(); });
    }
  };
  draw();
}
