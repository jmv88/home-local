// "Wenn-Dann" rules and scenes (server: app/automate.js). Devices > Automations: scenes to start with one tap,
// rules written as a sentence, ready-made examples, a test button that switches nothing, and a "why" history.
Object.assign(L.de, {
  auT: 'Automationen', auCard: 'Wenn-Dann-Regeln und Szenen: Licht bei Sonnenuntergang, Meldung wenn die Waschmaschine fertig ist ...',
  auP: 'Regeln laufen in Home, ohne Internet. Jede Regel liest sich wie ein Satz; „Testen“ zeigt, was jetzt passieren würde, ohne etwas zu schalten.',
  auScenes: 'Szenen', auScenesP: 'Mehrere Geräte mit einem Tipp, z. B. „Filmabend“. Auch aus Regeln startbar.', auRules: 'Regeln',
  auNewScene: 'Neue Szene', auNewRule: 'Neue Regel', auStart: 'Starten', auStarted: 'Gestartet', auEdit: 'Bearbeiten', auDel: 'Löschen', auDelQ: '„{n}“ löschen?',
  auName: 'Name', auWhen: 'Wenn', auIf: 'und nur wenn', auThen: 'dann', auAddIf: '+ Bedingung', auAddDo: '+ Aktion', auTest: 'Testen', auRunNow: 'Jetzt ausführen', auSave: 'Speichern',
  auNoRules: 'Noch keine Regeln. Fang mit einer Vorlage an.', auNoScenes: 'Noch keine Szenen.', auTpl: 'Vorlagen', auEmpty: 'Leere Regel',
  auW: { time: 'Uhrzeit', sun: 'Sonnenauf- oder -untergang', value: 'Ein Gerät oder Raum meldet', presence: 'Anwesenheit ändert sich', price: 'Strompreis' },
  auC: { time: 'Uhrzeit zwischen', days: 'an diesen Tagen', presence: 'Anwesenheit', sun: 'Tag oder Nacht', value: 'Ein Gerät oder Raum' },
  auD: { device: 'Gerät schalten', room: 'Raumtemperatur', push: 'Mitteilung senden', scene: 'Szene starten', wait: 'Warten', http: 'Adresse aufrufen (HTTP)' }, auUrl: 'Adresse', auBody: 'Inhalt (bei POST, freiwillig)', auHttpP: 'Ruft eine Adresse auf, z. B. ein anderes System oder eigenes Skript im Heimnetz.',
  auAt: 'um', auEv: { rise: 'Sonnenaufgang', set: 'Sonnenuntergang' }, auOff: 'Minuten davor (-) oder danach (+)', auFor: 'mindestens Minuten lang (0 = sofort)',
  auHome: 'jemand zu Hause', auAway: 'niemand zu Hause', auCheap: 'günstige Stunde beginnt', auDear: 'teure Stunde beginnt', auDay: 'Tag', auNight: 'Nacht', auFrom: 'von', auTo: 'bis',
  auOn: 'ein', auOffSw: 'aus', auBright: 'Helligkeit %', auTemp: 'Temperatur °', auText: 'Text', auMin: 'Minuten', auYes: 'ja', auNo: 'nein', auSnap: 'Aktuellen Zustand übernehmen',
  auPickDev: 'Geräte für die Szene', auRoomNote: 'Gilt bis zur nächsten Änderung im Zeitplan, danach heizt der Raum wieder nach Plan.',
  auProps: { temp: 'Temperatur', hum: 'Luftfeuchte', target: 'Solltemperatur', window: 'Fenster offen', heating: 'heizt', power: 'Leistung (W)', on: 'eingeschaltet', contact: 'Kontakt geschlossen', open: 'offen', motion: 'Bewegung', occupancy: 'Anwesenheit', brightness: 'Helligkeit', lux: 'Helligkeit (lx)', battery: 'Batterie %', co2: 'CO₂ (ppm)', leak: 'Wasser', smoke: 'Rauch', energy: 'Energie (kWh)', position: 'Position %' },
  auS: {
    time: 'Um {at}{d}', sun: '{o}{e}{d}', value: 'Wenn {n}: {p} {op} {v}{f}', presence: 'Wenn {s}', price: 'Wenn eine {l}',
    cTime: 'zwischen {a} und {b}', cDays: 'am {d}', cPres: '{s}', cSun: 'am {x}', cValue: '{n}: {p} {op} {v}',
    dDevice: '{n} {v}', dBright: '{n} auf {v} %', dRoom: '{n} auf {v}°', dPush: 'Mitteilung „{v}“', dScene: 'Szene „{v}“', dWait: '{v} Min. warten', dHttp: '{m} {v} aufrufen',
    min: ' (seit {m} Min.)', before: '{m} Min. vor ', after: '{m} Min. nach ', wd: 'werktags', we: 'am Wochenende', every: '',
  },
  auLast: 'Zuletzt: {x}', auNever: 'Noch nie ausgelöst', auWhy: 'Warum? (letzte Läufe)',
  auK: { run: 'ausgeführt', hand: 'von Hand ausgeführt', skip: 'übersprungen', loop: 'pausiert (zu oft)', cont: 'nach dem Warten weiter' },
  auFail: 'Bedingung nicht erfüllt: {x}', auErrAct: 'Fehler bei {x}: {e}',
  auTestT: 'Test: es wurde nichts geschaltet', auTrigNow: 'Auslöser trifft gerade zu', auTrigNot: 'Auslöser trifft gerade nicht zu', auTrigNext: 'Nächstes Mal: {x}', auTrigUnknown: 'Sonnenzeiten fehlen (Ort in den Einstellungen wählen)', auCur: 'jetzt: {v}',
  auWould: 'Alle Bedingungen sind erfüllt: kommt der Auslöser, läuft die Regel.', auWouldNot: 'Eine Bedingung ist gerade nicht erfüllt: die Regel würde jetzt nicht laufen.', auActOk: 'erreichbar', auActMissing: 'gerade nicht erreichbar',
  auErr: { name: 'Bitte einen Namen eingeben.', do: 'Mindestens eine Aktion (außer Warten).', when: 'Bitte den Auslöser vollständig ausfüllen.', time: 'Uhrzeit ungültig.', value: 'Bitte Gerät, Wert und Vergleich wählen.' },
  auNoPres: 'Anwesenheit ist noch nicht eingerichtet (Einstellungen > Anwesenheit).', auNoPrice: 'Kein Strompreis eingerichtet (Sparen > Strom).',
  auTpls: { dusk: 'Licht bei Sonnenuntergang', washer: 'Waschmaschine fertig', away: 'Alles aus, wenn niemand zu Hause ist', humid: 'Warnung bei hoher Luftfeuchte', cold: 'Raum zu kalt: Mitteilung', morning: 'Morgens Licht an, werktags' },
  auTplText: { washer: 'Die Waschmaschine ist fertig.', humid: 'Luftfeuchte über 65 %: bitte lüften.', cold: 'Ein Raum ist unter 17° gefallen.' },
});
Object.assign(L.en, {
  auT: 'Automations', auCard: 'If-then rules and scenes: lights at sunset, a message when the washing machine is done ...',
  auP: 'Rules run inside Home, without the internet. Every rule reads like a sentence; "Test" shows what would happen now without switching anything.',
  auScenes: 'Scenes', auScenesP: 'Several devices with one tap, e.g. "Movie night". Can also be started by rules.', auRules: 'Rules',
  auNewScene: 'New scene', auNewRule: 'New rule', auStart: 'Start', auStarted: 'Started', auEdit: 'Edit', auDel: 'Delete', auDelQ: 'Delete "{n}"?',
  auName: 'Name', auWhen: 'When', auIf: 'and only if', auThen: 'then', auAddIf: '+ Condition', auAddDo: '+ Action', auTest: 'Test', auRunNow: 'Run now', auSave: 'Save',
  auNoRules: 'No rules yet. Start with an example.', auNoScenes: 'No scenes yet.', auTpl: 'Examples', auEmpty: 'Empty rule',
  auW: { time: 'Time of day', sun: 'Sunrise or sunset', value: 'A device or room reports', presence: 'Presence changes', price: 'Power price' },
  auC: { time: 'Time between', days: 'on these days', presence: 'Presence', sun: 'Day or night', value: 'A device or room' },
  auD: { device: 'Switch a device', room: 'Room temperature', push: 'Send a message', scene: 'Start a scene', wait: 'Wait', http: 'Call an address (HTTP)' }, auUrl: 'Address', auBody: 'Body (for POST, optional)', auHttpP: 'Calls an address, e.g. another system or your own script in the home network.',
  auAt: 'at', auEv: { rise: 'Sunrise', set: 'Sunset' }, auOff: 'Minutes before (-) or after (+)', auFor: 'for at least minutes (0 = at once)',
  auHome: 'someone at home', auAway: 'nobody at home', auCheap: 'cheap hour starts', auDear: 'expensive hour starts', auDay: 'Day', auNight: 'Night', auFrom: 'from', auTo: 'to',
  auOn: 'on', auOffSw: 'off', auBright: 'Brightness %', auTemp: 'Temperature °', auText: 'Text', auMin: 'Minutes', auYes: 'yes', auNo: 'no', auSnap: 'Take the current state',
  auPickDev: 'Devices for the scene', auRoomNote: 'Holds until the next change in the schedule, then the room heats by the plan again.',
  auProps: { temp: 'Temperature', hum: 'Humidity', target: 'Set temperature', window: 'Window open', heating: 'heating', power: 'Power (W)', on: 'switched on', contact: 'Contact closed', open: 'open', motion: 'Motion', occupancy: 'Occupancy', brightness: 'Brightness', lux: 'Light (lx)', battery: 'Battery %', co2: 'CO₂ (ppm)', leak: 'Water', smoke: 'Smoke', energy: 'Energy (kWh)', position: 'Position %' },
  auS: {
    time: 'At {at}{d}', sun: '{o}{e}{d}', value: 'When {n}: {p} {op} {v}{f}', presence: 'When {s}', price: 'When a {l}',
    cTime: 'between {a} and {b}', cDays: 'on {d}', cPres: '{s}', cSun: 'by {x}', cValue: '{n}: {p} {op} {v}',
    dDevice: '{n} {v}', dBright: '{n} to {v} %', dRoom: '{n} to {v}°', dPush: 'message "{v}"', dScene: 'scene "{v}"', dWait: 'wait {v} min', dHttp: 'call {m} {v}',
    min: ' (for {m} min)', before: '{m} min before ', after: '{m} min after ', wd: 'on workdays', we: 'at the weekend', every: '',
  },
  auLast: 'Last: {x}', auNever: 'Not triggered yet', auWhy: 'Why? (last runs)',
  auK: { run: 'ran', hand: 'run by hand', skip: 'skipped', loop: 'paused (too often)', cont: 'continued after waiting' },
  auFail: 'condition not met: {x}', auErrAct: 'error at {x}: {e}',
  auTestT: 'Test: nothing was switched', auTrigNow: 'The trigger holds right now', auTrigNot: 'The trigger does not hold right now', auTrigNext: 'Next time: {x}', auTrigUnknown: 'Sun times missing (pick the place in the settings)', auCur: 'now: {v}',
  auWould: 'All conditions are met: when the trigger comes, the rule runs.', auWouldNot: 'A condition is not met right now: the rule would not run now.', auActOk: 'reachable', auActMissing: 'not reachable right now',
  auErr: { name: 'Please enter a name.', do: 'At least one action (other than waiting).', when: 'Please fill in the trigger.', time: 'Time not valid.', value: 'Please pick device, value and comparison.' },
  auNoPres: 'Presence is not set up yet (Settings > Presence).', auNoPrice: 'No power price set up (Saving > Electricity).',
  auTpls: { dusk: 'Lights at sunset', washer: 'Washing machine done', away: 'Everything off when nobody is home', humid: 'Warning at high humidity', cold: 'Room too cold: message', morning: 'Lights on in the morning, workdays' },
  auTplText: { washer: 'The washing machine is done.', humid: 'Humidity above 65 %: please air the room.', cold: 'A room has dropped below 17°.' },
});
Object.assign(L.ro, {
  auT: 'Automatizari', auCard: 'Reguli daca-atunci si scene: lumina la apus, mesaj cand masina de spalat a terminat ...',
  auP: 'Regulile ruleaza in Home, fara internet. Fiecare regula se citeste ca o propozitie; „Testeaza” arata ce s-ar intampla acum, fara sa porneasca nimic.',
  auScenes: 'Scene', auScenesP: 'Mai multe aparate cu o singura atingere, de ex. „Seara de film”. Pot fi pornite si din reguli.', auRules: 'Reguli',
  auNewScene: 'Scena noua', auNewRule: 'Regula noua', auStart: 'Porneste', auStarted: 'Pornita', auEdit: 'Modifica', auDel: 'Sterge', auDelQ: 'Stergi „{n}”?',
  auName: 'Nume', auWhen: 'Cand', auIf: 'si doar daca', auThen: 'atunci', auAddIf: '+ Conditie', auAddDo: '+ Actiune', auTest: 'Testeaza', auRunNow: 'Ruleaza acum', auSave: 'Salveaza',
  auNoRules: 'Inca nu ai reguli. Incepe cu un exemplu.', auNoScenes: 'Inca nu ai scene.', auTpl: 'Exemple', auEmpty: 'Regula goala',
  auW: { time: 'Ora', sun: 'Rasarit sau apus', value: 'Un aparat sau o camera arata', presence: 'Se schimba cine e acasa', price: 'Pretul curentului' },
  auC: { time: 'Ora intre', days: 'in zilele', presence: 'Cine e acasa', sun: 'Zi sau noapte', value: 'Un aparat sau o camera' },
  auD: { device: 'Porneste/opreste un aparat', room: 'Temperatura camerei', push: 'Trimite un mesaj', scene: 'Porneste o scena', wait: 'Asteapta', http: 'Apeleaza o adresa (HTTP)' }, auUrl: 'Adresa', auBody: 'Continut (la POST, optional)', auHttpP: 'Apeleaza o adresa, de ex. alt sistem sau un script propriu din reteaua de acasa.',
  auAt: 'la', auEv: { rise: 'Rasarit', set: 'Apus' }, auOff: 'Minute inainte (-) sau dupa (+)', auFor: 'cel putin minute (0 = imediat)',
  auHome: 'cineva acasa', auAway: 'nimeni acasa', auCheap: 'incepe o ora ieftina', auDear: 'incepe o ora scumpa', auDay: 'Zi', auNight: 'Noapte', auFrom: 'de la', auTo: 'pana la',
  auOn: 'pornit', auOffSw: 'oprit', auBright: 'Luminozitate %', auTemp: 'Temperatura °', auText: 'Text', auMin: 'Minute', auYes: 'da', auNo: 'nu', auSnap: 'Ia starea de acum',
  auPickDev: 'Aparatele din scena', auRoomNote: 'Tine pana la urmatoarea schimbare din program, apoi camera se incalzeste iar dupa plan.',
  auProps: { temp: 'Temperatura', hum: 'Umiditate', target: 'Temperatura setata', window: 'Geam deschis', heating: 'incalzeste', power: 'Putere (W)', on: 'pornit', contact: 'Contact inchis', open: 'deschis', motion: 'Miscare', occupancy: 'Prezenta', brightness: 'Luminozitate', lux: 'Lumina (lx)', battery: 'Baterie %', co2: 'CO₂ (ppm)', leak: 'Apa', smoke: 'Fum', energy: 'Energie (kWh)', position: 'Pozitie %' },
  auS: {
    time: 'La {at}{d}', sun: '{o}{e}{d}', value: 'Cand {n}: {p} {op} {v}{f}', presence: 'Cand {s}', price: 'Cand {l}',
    cTime: 'intre {a} si {b}', cDays: 'in {d}', cPres: '{s}', cSun: 'ziua/noaptea: {x}', cValue: '{n}: {p} {op} {v}',
    dDevice: '{n} {v}', dBright: '{n} la {v} %', dRoom: '{n} la {v}°', dPush: 'mesaj „{v}”', dScene: 'scena „{v}”', dWait: 'asteapta {v} min', dHttp: 'apeleaza {m} {v}',
    min: ' (de {m} min)', before: 'cu {m} min inainte de ', after: 'la {m} min dupa ', wd: 'in zilele lucratoare', we: 'in weekend', every: '',
  },
  auLast: 'Ultima data: {x}', auNever: 'Nu s-a declansat inca', auWhy: 'De ce? (ultimele rulari)',
  auK: { run: 'a rulat', hand: 'rulata de mana', skip: 'sarita', loop: 'oprita (prea des)', cont: 'continuata dupa asteptare' },
  auFail: 'conditie neindeplinita: {x}', auErrAct: 'eroare la {x}: {e}',
  auTestT: 'Test: nu s-a pornit nimic', auTrigNow: 'Declansatorul e indeplinit acum', auTrigNot: 'Declansatorul nu e indeplinit acum', auTrigNext: 'Data viitoare: {x}', auTrigUnknown: 'Lipsesc orele soarelui (alege locul in setari)', auCur: 'acum: {v}',
  auWould: 'Toate conditiile sunt indeplinite: cand vine declansatorul, regula ruleaza.', auWouldNot: 'O conditie nu e indeplinita acum: regula nu ar rula acum.', auActOk: 'se poate', auActMissing: 'nu raspunde acum',
  auErr: { name: 'Scrie un nume.', do: 'Cel putin o actiune (in afara de asteptare).', when: 'Completeaza declansatorul.', time: 'Ora nu e valida.', value: 'Alege aparatul, valoarea si comparatia.' },
  auNoPres: 'Prezenta nu e configurata inca (Setari > Prezenta).', auNoPrice: 'Nu e configurat pretul curentului (Economii > Curent).',
  auTpls: { dusk: 'Lumina la apus', washer: 'Masina de spalat a terminat', away: 'Totul oprit cand nu e nimeni acasa', humid: 'Avertizare la umiditate mare', cold: 'Camera prea rece: mesaj', morning: 'Dimineata lumina, in zilele lucratoare' },
  auTplText: { washer: 'Masina de spalat a terminat.', humid: 'Umiditate peste 65 %: aeriseste.', cold: 'O camera a scazut sub 17°.' },
});
L.de.guide.push(['Automationen', 'Geräte > Automationen: Szenen schalten mehrere Geräte mit einem Tipp. Regeln: Wenn (Uhrzeit, Sonne, Gerätewert, Anwesenheit, Strompreis), nur wenn (Bedingungen), dann (schalten, Raumtemperatur, Mitteilung, Szene, warten). „Testen“ zeigt ohne zu schalten, was jetzt passieren würde; „Warum?“ zeigt die letzten Läufe mit Grund. Ein Wert mit „mindestens Minuten“ (z. B. Leistung unter 5 W seit 3 Minuten) meldet das Ende einer Waschmaschine. Eine Regel, die öfter als 12-mal in der Stunde läuft, pausiert von selbst.']);
L.en.guide.push(['Automations', 'Devices > Automations: scenes switch several devices with one tap. Rules: when (time, sun, device value, presence, power price), only if (conditions), then (switch, room temperature, message, scene, wait). "Test" shows what would happen now without switching; "Why?" shows the last runs with the reason. A value held "for at least minutes" (e.g. power below 5 W for 3 minutes) tells you a washing machine is done. A rule that runs more than 12 times an hour pauses by itself.']);
L.ro.guide.push(['Automatizari', 'Aparate > Automatizari: scenele pornesc mai multe aparate cu o atingere. Reguli: cand (ora, soare, valoarea unui aparat, prezenta, pretul curentului), doar daca (conditii), atunci (porneste/opreste, temperatura camerei, mesaj, scena, asteapta). „Testeaza” arata ce s-ar intampla acum fara sa porneasca nimic; „De ce?” arata ultimele rulari cu motivul. O valoare tinuta „cel putin minute” (de ex. puterea sub 5 W de 3 minute) iti spune ca masina de spalat a terminat. O regula care ruleaza de peste 12 ori pe ora face singura pauza.']);

let AU = null;
const AU_ORD = { erstes: 1, zweites: 2, drittes: 3, viertes: 4, 'fünftes': 5, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const auItemName = x => { if (!x) return '?'; if (x.tn && L.de[x.tn]) return t(x.tn); if (x.id === 'c:purifier') return t('nmPurifier'); const m = /^(\S+) (licht|light)$/i.exec(x.name || ''); if (x.id.startsWith('c:') && m && AU_ORD[m[1].toLowerCase()]) return t('nmLight', { n: AU_ORD[m[1].toLowerCase()] }); if (x.id.startsWith('c:') && window.casaName) return casaName(x.name, lang); return roomTr(x.name, lang); };   // house-engine names are Romanian data: always through casaName
const auItem = id => (AU && AU.items || []).find(x => x.id === id);
const auPropL = p => (t('auProps') || {})[p] || p;
const auVal = (p, v) => typeof v === 'boolean' ? (p === 'on' ? (v ? t('auOn') : t('auOffSw')) : v ? t('auYes') : t('auNo')) : v == null ? '--' : (typeof v === 'number' ? String(Math.round(v * 10) / 10).replace('.', lang === 'en' ? '.' : ',') : esc(v));
const auOp = op => ({ '>': '>', '<': '<', '=': '=', '!=': '≠' }[op] || op);
const auDays = d => { if (!d || d.length === 7) return ''; const s = [...d].sort().join(); if (s === '1,2,3,4,5') return ' ' + t('auS').wd; if (s === '0,6') return ' ' + t('auS').we; return ' (' + [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => t('days')[x]).join(', ') + ')'; };
const auFill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
function auWhenTxt(w) {
  const S2 = t('auS');
  if (w.type === 'time') return auFill(S2.time, { at: w.at, d: auDays(w.days) });
  if (w.type === 'sun') return auFill(S2.sun, { o: w.off ? auFill(w.off < 0 ? S2.before : S2.after, { m: Math.abs(w.off) }) : '', e: w.off && lang !== 'de' ? t('auEv')[w.ev].toLowerCase() : t('auEv')[w.ev], d: auDays(w.days) });
  if (w.type === 'value') return auFill(S2.value, { n: esc(auItemName(auItem(w.id))), p: auPropL(w.prop), op: typeof w.v === 'boolean' ? '=' : auOp(w.op), v: auVal(w.prop, w.v), f: w.forMin ? auFill(S2.min, { m: w.forMin }) : '' });
  if (w.type === 'presence') return auFill(S2.presence, { s: w.state === 'away' ? t('auAway') : t('auHome') });
  if (w.type === 'price') return auFill(S2.price, { l: w.level === 'dear' ? t('auDear') : t('auCheap') });
  return '';
}
function auIfTxt(c) {
  const S2 = t('auS');
  if (c.type === 'time') return auFill(S2.cTime, { a: c.from, b: c.to });
  if (c.type === 'days') return auFill(S2.cDays, { d: [1, 2, 3, 4, 5, 6, 0].filter(x => c.days.includes(x)).map(x => t('days')[x]).join(', ') });
  if (c.type === 'presence') return auFill(S2.cPres, { s: c.state === 'away' ? t('auAway') : t('auHome') });
  if (c.type === 'sun') return auFill(S2.cSun, { x: c.is === 'night' ? t('auNight') : t('auDay') });
  if (c.type === 'value') return auFill(S2.cValue, { n: esc(auItemName(auItem(c.id))), p: auPropL(c.prop), op: typeof c.v === 'boolean' ? '=' : auOp(c.op), v: auVal(c.prop, c.v) });
  return '';
}
function auDoTxt(a) {
  const S2 = t('auS');
  if (a.type === 'device') return a.prop === 'brightness' ? auFill(S2.dBright, { n: esc(auItemName(auItem(a.id))), v: a.v }) : auFill(S2.dDevice, { n: esc(auItemName(auItem(a.id))), v: a.v ? t('auOn') : t('auOffSw') });
  if (a.type === 'room') return auFill(S2.dRoom, { n: esc(auItemName(auItem(a.id))), v: auVal('temp', a.temp) });
  if (a.type === 'push') return auFill(S2.dPush, { v: esc(a.text) });
  if (a.type === 'scene') { const s = (AU.scenes || []).find(x => x.id === a.sid); return auFill(S2.dScene, { v: esc(s ? s.name : '?') }); }
  if (a.type === 'wait') return auFill(S2.dWait, { v: a.min });
  if (a.type === 'http') return auFill(S2.dHttp, { m: a.method, v: esc(a.url.length > 48 ? a.url.slice(0, 45) + '...' : a.url) });
  return '';
}
const auSentence = r => `${auWhenTxt(r.when)}${r.if.length ? ', ' + t('auIf') + ' ' + r.if.map(auIfTxt).join(', ') : ''}: ${r.do.map(auDoTxt).join(', ')}`;
const auWhen = ms => new Date(ms).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
function auRunTxt(x, r) {
  let s = `${auWhen(x.at)}: ${t('auK')[x.kind] || x.kind}`;
  if (x.kind === 'skip' || x.kind === 'loop') { const i = (x.conds || []).findIndex(c => !c.ok); if (i >= 0 && r.if[i]) s += ' · ' + t('auFail', { x: auIfTxt(r.if[i]) }); }
  for (const [i, a] of (x.acts || []).entries()) if (!a.ok) { const d = r.do.find(y => (y.id || y.sid) === a.id && y.type === a.type) || r.do[i]; s += ' · ' + t('auErrAct', { x: d ? auDoTxt(d) : a.type, e: esc(a.err || '') }); }
  return s;
}

// templates: filled with the first matching device of this house
function auTemplates() {
  const it = AU.items, lights = it.filter(x => x.kind === 'light' || (typeof (x.values || {}).brightness === 'number' && typeof (x.values || {}).on === 'boolean'));
  const sw = it.filter(x => !x.id.startsWith('r:') && typeof (x.values || {}).on === 'boolean'), pw = it.filter(x => typeof (x.values || {}).power === 'number');
  const rooms = it.filter(x => x.id.startsWith('r:')), hum = it.filter(x => typeof (x.values || {}).hum === 'number');
  const T2 = t('auTpls'), TX = t('auTplText'), out = [];
  if (lights.length || sw.length) out.push({ k: 'dusk', r: { name: T2.dusk, when: { type: 'sun', ev: 'set', off: -15, days: [0, 1, 2, 3, 4, 5, 6] }, if: [], do: [{ type: 'device', id: (lights[0] || sw[0]).id, prop: 'on', v: true }] } });
  if (pw.length) out.push({ k: 'washer', r: { name: T2.washer, when: { type: 'value', id: pw[0].id, prop: 'power', op: '<', v: 5, forMin: 3 }, if: [], do: [{ type: 'push', text: TX.washer }] } });
  if (sw.length && AU.presence) out.push({ k: 'away', r: { name: T2.away, when: { type: 'presence', state: 'away' }, if: [], do: sw.slice(0, 4).map(x => ({ type: 'device', id: x.id, prop: 'on', v: false })) } });
  if (hum.length) out.push({ k: 'humid', r: { name: T2.humid, when: { type: 'value', id: hum[0].id, prop: 'hum', op: '>', v: 65, forMin: 30 }, if: [{ type: 'time', from: '07:00', to: '22:00' }], do: [{ type: 'push', text: TX.humid }] } });
  if (rooms.length) out.push({ k: 'cold', r: { name: T2.cold, when: { type: 'value', id: rooms[0].id, prop: 'temp', op: '<', v: 17, forMin: 20 }, if: [], do: [{ type: 'push', text: TX.cold }] } });
  if (lights.length || sw.length) out.push({ k: 'morning', r: { name: T2.morning, when: { type: 'time', at: '06:30', days: [1, 2, 3, 4, 5] }, if: [{ type: 'sun', is: 'night' }], do: [{ type: 'device', id: (lights[0] || sw[0]).id, prop: 'on', v: true }, { type: 'wait', min: 60 }, { type: 'device', id: (lights[0] || sw[0]).id, prop: 'on', v: false }] } });
  return out;
}

async function autosEntry(el) {
  if (!el) return;
  el.insertAdjacentHTML('beforeend', `<button class="card casa-link" id="auopen"><b>${t('auT')}</b><small>${t('auCard')}</small></button>`);
  el.querySelector('#auopen').onclick = () => autosSheet();
}
async function autosSheet() {
  const c = openSheet(`<section id="aus"><h2>${t('auT')}</h2><p class="muted">...</p></section>`);
  const box = c.querySelector('#aus');
  try { AU = await api('/api/autos'); } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const ro = !(S && S.role === 'admin' || (S && S.role == null)) || (me && me.publicDemo);
  const draw = () => {
    const scenes = AU.scenes.map(s => `<div class="aurow"><span><b>${esc(s.name)}</b><small>${s.do.map(auDoTxt).join(', ')}</small></span><span class="aubtns"><button class="btn primary" data-srun="${s.id}">${t('auStart')}</button>${ro ? '' : `<button class="wbtn" data-sedit="${s.id}">${t('auEdit')}</button>`}</span></div>`).join('') || `<p class="muted">${t('auNoScenes')}</p>`;
    const rules = AU.rules.map(r => { const last = (AU.runs[r.id] || [])[0]; return `<div class="aurow"><span><b>${esc(r.name)}</b><small>${auSentence(r)}</small><small class="muted">${last ? t('auLast', { x: auRunTxt(last, r) }) : t('auNever')}</small></span><span class="aubtns">${ro ? '' : `<label class="sw mini"><input type="checkbox" data-ron="${r.id}" ${r.on !== false ? 'checked' : ''} aria-label="${esc(r.name)}"><span></span></label><button class="wbtn" data-redit="${r.id}">${t('auEdit')}</button>`}</span></div>`; }).join('') || `<p class="muted">${t('auNoRules')}</p>`;
    box.innerHTML = `<h2>${t('auT')}</h2><p class="muted">${t('auP')}</p>
      <h3>${t('auScenes')}</h3><p class="muted"><small>${t('auScenesP')}</small></p>${scenes}${ro ? '' : `<button class="btn wide" id="aunews">${t('auNewScene')}</button>`}
      <h3>${t('auRules')}</h3>${rules}
      ${ro ? '' : `<button class="btn primary wide" id="aunewr">${t('auNewRule')}</button><h3>${t('auTpl')}</h3><div class="autpl">${auTemplates().map((x, i) => `<button class="wbtn" data-tpl="${i}">${esc(x.r.name)}</button>`).join('')}</div>`}
      <p class="err" id="auerr"></p>`;
    box.querySelectorAll('[data-srun]').forEach(b => b.onclick = async () => { b.disabled = true; try { const r = await api('/api/scenes/run', { id: b.dataset.srun }); b.textContent = r.acts.every(x => x.ok) ? t('auStarted') : '!'; } catch (e) { box.querySelector('#auerr').textContent = e.message; } setTimeout(() => { b.disabled = false; b.textContent = t('auStart'); }, 2500); });
    if (ro) return;
    const tpls = auTemplates();
    box.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => ruleEditor(JSON.parse(JSON.stringify(tpls[Number(b.dataset.tpl)].r)), draw));
    box.querySelector('#aunewr').onclick = () => ruleEditor({ name: '', on: true, when: { type: 'time', at: '07:00', days: [0, 1, 2, 3, 4, 5, 6] }, if: [], do: [] }, draw);
    box.querySelector('#aunews').onclick = () => sceneEditor({ name: '', do: [] }, draw);
    box.querySelectorAll('[data-redit]').forEach(b => b.onclick = () => ruleEditor(JSON.parse(JSON.stringify(AU.rules.find(r => r.id === b.dataset.redit))), draw));
    box.querySelectorAll('[data-sedit]').forEach(b => b.onclick = () => sceneEditor(JSON.parse(JSON.stringify(AU.scenes.find(s => s.id === b.dataset.sedit))), draw));
    box.querySelectorAll('[data-ron]').forEach(x => x.onchange = async () => { const rules = AU.rules.map(r => r.id === x.dataset.ron ? { ...r, on: x.checked } : r); try { Object.assign(AU, await api('/api/autos', { rules })); } catch (e) { box.querySelector('#auerr').textContent = e.message; } });
  };
  AU.redraw = draw; draw();
}
async function auSave(part, back) {
  try { Object.assign(AU, await api('/api/autos', part)); AU = await api('/api/autos'); autosSheet(); return true; }
  catch (e) { return (t('auErr') || {})[e.code] || e.message; }
}

// ── editors ──
const auSel = (name, opts, sel, cls = '') => `<select name="${name}" class="${cls}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(sel) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const auNumProps = x => Object.entries((x && x.values) || {}).filter(([k, v]) => typeof v === 'number' || typeof v === 'boolean').map(([k]) => k);
const auItemOpts = filter => (AU.items || []).filter(filter).map(x => [x.id, auItemName(x)]);
function auDaysPick(name, days) { return `<div class="audays">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="audy"><input type="checkbox" name="${name}" value="${d}" ${days.includes(d) ? 'checked' : ''}><span>${t('days')[d]}</span></label>`).join('')}</div>`; }
function auValueFields(prefix, o, withFor) {
  const x = auItem(o.id) || (AU.items || []).find(i => auNumProps(i).length); const props = auNumProps(x);
  const prop = props.includes(o.prop) ? o.prop : props[0]; const isBool = x && typeof x.values[prop] === 'boolean';
  return `<label>${t('auC').value}${auSel(prefix + 'id', auItemOpts(i => auNumProps(i).length), x && x.id, 'aure')}</label>
    <div class="${isBool ? 'row2' : 'row3'}"><div class="aufld">${auSel(prefix + 'prop', props.map(p => [p, auPropL(p)]), prop, 'aure')}</div>
    ${isBool ? `<div class="aufld">${auSel(prefix + 'v', [['true', t('auYes')], ['false', t('auNo')]], String(o.v === false ? 'false' : 'true'))}</div><input type="hidden" name="${prefix}op" value="=">`
      : `<div class="aufld">${auSel(prefix + 'op', [['<', '<'], ['>', '>'], ['=', '='], ['!=', '≠']], o.op || '<')}</div><div class="aufld"><input type="number" step="any" inputmode="decimal" name="${prefix}v" value="${typeof o.v === 'number' ? o.v : (x && typeof x.values[prop] === 'number' ? Math.round(x.values[prop]) : '')}"></div>`}</div>
    ${withFor ? `<label>${t('auFor')}<input type="number" min="0" max="1440" name="${prefix}for" value="${o.forMin || 0}"></label>` : ''}
    <p class="muted"><small>${x ? t('auCur', { v: auVal(prop, x.values[prop]) }) : ''}</small></p>`;
}
function auReadValue(f, prefix) {
  const id = f[prefix + 'id'] && f[prefix + 'id'].value, prop = f[prefix + 'prop'] && f[prefix + 'prop'].value, vEl = f[prefix + 'v'];
  const x = auItem(id); const isBool = x && typeof x.values[prop] === 'boolean';
  const v = isBool ? vEl.value === 'true' : vEl.value === '' ? null : Number(vEl.value);
  return { id, prop, op: isBool ? '=' : f[prefix + 'op'].value, v, forMin: f[prefix + 'for'] ? Number(f[prefix + 'for'].value) || 0 : 0 };
}
function ruleEditor(r, back) {
  const c = openSheet('<form id="aurf" class="auform"></form>'); const f = c.querySelector('#aurf');
  const draw = () => {
    const w = r.when;
    const whenF = w.type === 'time' ? `<label>${t('auAt')}<input type="time" name="wat" value="${esc(w.at || '07:00')}" step="60"></label>${auDaysPick('wdays', w.days || [0, 1, 2, 3, 4, 5, 6])}`
      : w.type === 'sun' ? `<div class="row2"><div class="aufld">${auSel('wev', [['set', t('auEv').set], ['rise', t('auEv').rise]], w.ev || 'set')}</div><label>${t('auOff')}<input type="number" min="-240" max="240" name="woff" value="${w.off || 0}"></label></div>${auDaysPick('wdays', w.days || [0, 1, 2, 3, 4, 5, 6])}${AU.sun ? '' : `<p class="muted"><small>${t('auTrigUnknown')}</small></p>`}`
      : w.type === 'value' ? auValueFields('w', w, true)
      : w.type === 'presence' ? `<div class="aufld">${auSel('wst', [['away', t('auAway')], ['home', t('auHome')]], w.state || 'away')}</div>${AU.presence ? '' : `<p class="muted"><small>${t('auNoPres')}</small></p>`}`
      : `<div class="aufld">${auSel('wlv', [['cheap', t('auCheap')], ['dear', t('auDear')]], w.level || 'cheap')}</div>${AU.price ? '' : `<p class="muted"><small>${t('auNoPrice')}</small></p>`}`;
    const ifF = r.if.map((x, i) => `<div class="card aupart" data-if="${i}"><div class="hrow"><b>${t('auC')[x.type]}</b><button type="button" class="lnk" data-ifdel="${i}">${t('auDel')}</button></div>${
      x.type === 'time' ? `<div class="row2"><label>${t('auFrom')}<input type="time" name="i${i}from" value="${esc(x.from || '06:00')}" step="60"></label><label>${t('auTo')}<input type="time" name="i${i}to" value="${esc(x.to || '22:00')}" step="60"></label></div>`
      : x.type === 'days' ? auDaysPick('i' + i + 'days', x.days || [1, 2, 3, 4, 5])
      : x.type === 'presence' ? auSel('i' + i + 'st', [['home', t('auHome')], ['away', t('auAway')]], x.state || 'home')
      : x.type === 'sun' ? auSel('i' + i + 'is', [['night', t('auNight')], ['day', t('auDay')]], x.is || 'night')
      : auValueFields('i' + i, x, false)}</div>`).join('');
    const devs = auItemOpts(x => !x.id.startsWith('r:') && typeof (x.values || {}).on === 'boolean'), rooms = auItemOpts(x => x.id.startsWith('r:'));
    const doF = r.do.map((a, i) => `<div class="card aupart" data-do="${i}"><div class="hrow"><b>${t('auD')[a.type]}</b><button type="button" class="lnk" data-dodel="${i}">${t('auDel')}</button></div>${
      a.type === 'device' ? `<div class="row2"><div class="aufld">${auSel('d' + i + 'id', devs, a.id)}</div><div class="aufld">${auSel('d' + i + 'how', [['on', t('auOn')], ['off', t('auOffSw')], ['dim', t('auBright')]], a.prop === 'brightness' ? 'dim' : a.v ? 'on' : 'off', 'aure')}</div></div>${a.prop === 'brightness' ? `<label>${t('auBright')}<input type="number" min="0" max="100" name="d${i}v" value="${a.v ?? 50}"></label>` : ''}`
      : a.type === 'room' ? `<div class="row2"><div class="aufld">${auSel('d' + i + 'id', rooms, a.id)}</div><label>${t('auTemp')}<input type="number" min="5" max="25" step="0.5" name="d${i}t" value="${a.temp ?? 21}"></label></div><p class="muted"><small>${t('auRoomNote')}</small></p>`
      : a.type === 'push' ? `<label>${t('auText')}<input name="d${i}text" maxlength="200" value="${esc(a.text || '')}"></label>`
      : a.type === 'scene' ? auSel('d' + i + 'sid', AU.scenes.map(s => [s.id, s.name]), a.sid)
      : a.type === 'http' ? `<p class="muted"><small>${t('auHttpP')}</small></p><div class="row2"><div class="aufld">${auSel('d' + i + 'm', [['GET', 'GET'], ['POST', 'POST']], a.method || 'GET', 'aure')}</div><div></div></div><label>${t('auUrl')}<input name="d${i}url" type="url" inputmode="url" maxlength="300" placeholder="http://" value="${esc(a.url || '')}"></label>${a.method === 'POST' ? `<label>${t('auBody')}<input name="d${i}body" maxlength="1000" value="${esc(a.body || '')}"></label>` : ''}`
      : `<label>${t('auMin')}<input type="number" min="1" max="720" name="d${i}min" value="${a.min || 10}"></label>`}</div>`).join('');
    const doTypes = ['device', 'room', 'push', 'scene', 'wait', 'http'].filter(k => (k !== 'device' || devs.length) && (k !== 'room' || rooms.length) && (k !== 'scene' || AU.scenes.length));
    const runs = (AU.runs[r.id] || []);
    f.innerHTML = `<h2>${esc(r.name || t('auNewRule'))}</h2>
      <label>${t('auName')}<input name="name" maxlength="60" value="${esc(r.name)}" required></label>
      <h3>${t('auWhen')}</h3><div class="aufld">${auSel('wtype', Object.entries(t('auW')), w.type, 'aure')}</div>${whenF}
      <h3>${t('auIf')}</h3>${ifF}<div class="aufld">${auSel('ifadd', [['', t('auAddIf')], ...Object.entries(t('auC'))], '', 'aure')}</div>
      <h3>${t('auThen')}</h3>${doF}<div class="aufld">${auSel('doadd', [['', t('auAddDo')], ...doTypes.map(k => [k, t('auD')[k]])], '', 'aure')}</div>
      <div id="autest"></div><p class="err" id="aurerr"></p>
      <div class="row2"><button type="button" class="btn" id="aut">${t('auTest')}</button><button class="btn primary">${t('auSave')}</button></div>
      ${r.id ? `<div class="row2"><button type="button" class="btn" id="aurun">${t('auRunNow')}</button><button type="button" class="btn" id="aurdel">${t('auDel')}</button></div>` : ''}
      ${runs.length ? `<details><summary>${t('auWhy')}</summary><ul class="auruns">${runs.map(x => `<li>${auRunTxt(x, r)}</li>`).join('')}</ul></details>` : ''}`;
    f.querySelectorAll('.aure').forEach(s => s.onchange = () => { read(); if (s.name === 'wtype') r.when = s.value === 'time' ? { type: 'time', at: '07:00', days: [0, 1, 2, 3, 4, 5, 6] } : s.value === 'sun' ? { type: 'sun', ev: 'set', off: 0, days: [0, 1, 2, 3, 4, 5, 6] } : s.value === 'value' ? { type: 'value', op: '<' } : s.value === 'presence' ? { type: 'presence', state: 'away' } : { type: 'price', level: 'cheap' };
      if (s.name === 'ifadd' && s.value) r.if.push(s.value === 'time' ? { type: 'time', from: '06:00', to: '22:00' } : s.value === 'days' ? { type: 'days', days: [1, 2, 3, 4, 5] } : s.value === 'presence' ? { type: 'presence', state: 'home' } : s.value === 'sun' ? { type: 'sun', is: 'night' } : { type: 'value', op: '<' });
      if (s.name === 'doadd' && s.value) r.do.push(s.value === 'device' ? { type: 'device', id: devs[0][0], prop: 'on', v: true } : s.value === 'room' ? { type: 'room', id: rooms[0][0], temp: 21 } : s.value === 'push' ? { type: 'push', text: '' } : s.value === 'http' ? { type: 'http', method: 'GET', url: '' } : s.value === 'scene' ? { type: 'scene', sid: AU.scenes[0].id } : { type: 'wait', min: 10 });
      draw(); });
    f.querySelectorAll('[data-ifdel]').forEach(b => b.onclick = () => { read(); r.if.splice(Number(b.dataset.ifdel), 1); draw(); });
    f.querySelectorAll('[data-dodel]').forEach(b => b.onclick = () => { read(); r.do.splice(Number(b.dataset.dodel), 1); draw(); });
    f.querySelector('#aut').onclick = async () => { read(); const out = f.querySelector('#autest'); f.querySelector('#aurerr').textContent = '';
      try { const T2 = await api('/api/autos/test', { rule: r }); const tr = T2.trigger;
        const trig = tr.next != null ? t('auTrigNext', { x: auWhen(tr.next) }) : tr.type === 'sun' && tr.known === false ? t('auTrigUnknown') : tr.now === true ? t('auTrigNow') : tr.now === false ? t('auTrigNot') : '';
        out.innerHTML = `<div class="card auout"><b>${t('auTestT')}</b><ul>${trig ? `<li>${auWhenTxt(r.when)}: ${trig}${tr.cur != null ? ' (' + t('auCur', { v: auVal(r.when.prop, tr.cur) }) + ')' : ''}</li>` : ''}${T2.conds.map((x, i) => `<li class="${x.ok ? 'auok' : 'aubad'}">${auIfTxt(r.if[i])}: ${x.ok ? t('auYes') : t('auNo')}${x.cur != null && x.cur !== undefined ? ' (' + t('auCur', { v: auVal(r.if[i].prop, x.cur) }) + ')' : ''}</li>`).join('')}${T2.acts.map((x, i) => ['device', 'room', 'scene'].includes(r.do[i].type) ? `<li class="${x.ok ? 'auok' : 'aubad'}">${auDoTxt(r.do[i])}: ${x.ok ? t('auActOk') : t('auActMissing')}</li>` : `<li>${auDoTxt(r.do[i])}</li>`).join('')}</ul><p><b>${T2.wouldRun ? t('auWould') : t('auWouldNot')}</b></p></div>`;
      } catch (e) { f.querySelector('#aurerr').textContent = (t('auErr') || {})[e.code] || e.message; } };
    const run = f.querySelector('#aurun'); if (run) run.onclick = async () => { run.disabled = true; try { await api('/api/autos/run', { id: r.id }); AU = await api('/api/autos'); draw(); } catch (e) { f.querySelector('#aurerr').textContent = e.message; } };
    const del = f.querySelector('#aurdel'); if (del) del.onclick = async () => { if (!confirm(t('auDelQ', { n: r.name }))) return; const res = await auSave({ rules: AU.rules.filter(x => x.id !== r.id) }); if (res !== true) f.querySelector('#aurerr').textContent = res; };
    f.onsubmit = async ev => { ev.preventDefault(); read(); const rules = r.id ? AU.rules.map(x => x.id === r.id ? r : x) : [...AU.rules, r]; const res = await auSave({ rules }); if (res !== true) f.querySelector('#aurerr').textContent = res; };
  };
  const days = n => [...f.querySelectorAll(`[name="${n}"]:checked`)].map(x => Number(x.value));
  const read = () => {
    r.name = f.elements.namedItem('name').value; const w = r.when;
    if (w.type === 'time') { w.at = f.wat.value; w.days = days('wdays'); }
    else if (w.type === 'sun') { w.ev = f.wev.value; w.off = Number(f.woff.value) || 0; w.days = days('wdays'); }
    else if (w.type === 'value' && f.wid) Object.assign(w, auReadValue(f, 'w'));
    else if (w.type === 'presence') w.state = f.wst.value; else if (w.type === 'price') w.level = f.wlv.value;
    r.if.forEach((x, i) => {
      if (x.type === 'time') { x.from = f['i' + i + 'from'].value; x.to = f['i' + i + 'to'].value; }
      else if (x.type === 'days') x.days = days('i' + i + 'days');
      else if (x.type === 'presence') x.state = f['i' + i + 'st'].value; else if (x.type === 'sun') x.is = f['i' + i + 'is'].value;
      else if (x.type === 'value' && f['i' + i + 'id']) { const v = auReadValue(f, 'i' + i); delete v.forMin; Object.assign(x, v); }
    });
    r.do.forEach((a, i) => {
      if (a.type === 'device') { a.id = f['d' + i + 'id'].value; const how = f['d' + i + 'how'].value; if (how === 'dim') { a.prop = 'brightness'; a.v = f['d' + i + 'v'] ? Number(f['d' + i + 'v'].value) : 50; } else { a.prop = 'on'; a.v = how === 'on'; } }
      else if (a.type === 'room') { a.id = f['d' + i + 'id'].value; a.temp = Number(f['d' + i + 't'].value); }
      else if (a.type === 'push') a.text = f['d' + i + 'text'].value; else if (a.type === 'scene') a.sid = f['d' + i + 'sid'].value; else if (a.type === 'wait') a.min = Number(f['d' + i + 'min'].value);
      else if (a.type === 'http') { a.method = f['d' + i + 'm'].value; a.url = f['d' + i + 'url'].value.trim(); a.body = f['d' + i + 'body'] ? f['d' + i + 'body'].value : ''; }
    });
  };
  draw();
}
function sceneEditor(s, back) {
  const c = openSheet('<form id="ausf" class="auform"></form>'); const f = c.querySelector('#ausf');
  const devs = (AU.items || []).filter(x => (!x.id.startsWith('r:') && typeof (x.values || {}).on === 'boolean') || x.id.startsWith('r:'));
  const draw = () => {
    const has = id => s.do.find(a => a.id === id && (a.prop === 'on' || a.type === 'room'));
    const bright = id => s.do.find(a => a.id === id && a.prop === 'brightness');
    f.innerHTML = `<h2>${esc(s.name || t('auNewScene'))}</h2><label>${t('auName')}<input name="name" maxlength="60" value="${esc(s.name)}" required></label>
      <h3>${t('auPickDev')}</h3>${devs.map(x => { const a = has(x.id), b = bright(x.id), room = x.id.startsWith('r:'); return `<div class="aurow"><label class="sw"><input type="checkbox" data-pick="${esc(x.id)}" ${a ? 'checked' : ''}><span><b>${esc(auItemName(x))}</b></span></label>${a ? room ? `<input type="number" class="aunum" min="5" max="25" step="0.5" data-t="${esc(x.id)}" value="${a.temp}">` : `${auSel('h_' + x.id, [['on', t('auOn')], ['off', t('auOffSw')]], a.v ? 'on' : 'off')}${typeof (x.values || {}).brightness === 'number' ? `<input type="number" class="aunum" min="0" max="100" data-b="${esc(x.id)}" value="${b ? b.v : ''}" placeholder="%">` : ''}` : ''}</div>`; }).join('')}
      <button type="button" class="btn wide" id="ausnap">${t('auSnap')}</button><p class="err" id="auserr"></p>
      <div class="row2"><button class="btn primary">${t('auSave')}</button>${s.id ? `<button type="button" class="btn" id="ausdel">${t('auDel')}</button>` : ''}</div>`;
    f.querySelectorAll('[data-pick]').forEach(x => x.onchange = () => { read(); const id = x.dataset.pick; if (x.checked) { const it = auItem(id); s.do.push(id.startsWith('r:') ? { type: 'room', id, temp: (it.values.target ?? 21) } : { type: 'device', id, prop: 'on', v: true }); } else s.do = s.do.filter(a => a.id !== id); draw(); });
    f.querySelector('#ausnap').onclick = async () => { read(); const ids = [...new Set(s.do.map(a => a.id))]; if (!ids.length) return; try { s.do = (await api('/api/scenes/snap', { ids })).do; draw(); } catch (e) { f.querySelector('#auserr').textContent = e.message; } };
    const del = f.querySelector('#ausdel'); if (del) del.onclick = async () => { if (!confirm(t('auDelQ', { n: s.name }))) return; const res = await auSave({ scenes: AU.scenes.filter(x => x.id !== s.id), rules: AU.rules }); if (res !== true) f.querySelector('#auserr').textContent = res; };
    f.onsubmit = async ev => { ev.preventDefault(); read(); const scenes = s.id ? AU.scenes.map(x => x.id === s.id ? s : x) : [...AU.scenes, s]; const res = await auSave({ scenes }); if (res !== true) f.querySelector('#auserr').textContent = res; };
  };
  const read = () => {
    s.name = f.elements.namedItem('name').value; const out = [];
    for (const a of s.do) {
      if (a.type === 'room') { const el = f.querySelector(`[data-t="${CSS.escape(a.id)}"]`); out.push({ ...a, temp: el ? Number(el.value) : a.temp }); continue; }
      if (a.prop !== 'on') continue; const sel = f.querySelector(`[name="h_${CSS.escape(a.id)}"]`); const on = sel ? sel.value === 'on' : a.v; out.push({ ...a, v: on });
      const b = f.querySelector(`[data-b="${CSS.escape(a.id)}"]`); if (on && b && b.value !== '') out.push({ type: 'device', id: a.id, prop: 'brightness', v: Number(b.value) });
    }
    s.do = out;
  };
  draw();
}
