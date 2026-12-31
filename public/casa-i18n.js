// Texts that come from the house engine (casa, written in Romanian): device names, ink colours and journal lines.
// Shown in the reader's language (owner 2026-12-11: "German set -> everything German"). A journal line with no
// translation here is left out in German and English (it stays in the engine's own pages); Romanian shows it as is.
// Used by the browser (window.casaTr / casaName) and by the server (require).
(function (g) {
  'use strict';
  const roomTr = (typeof module !== 'undefined' && module.exports) ? require('./rooms-i18n.js').roomTr : g.roomTr;
  // parts of device names, [ro, de, en]
  const NAME = [
    ['Masina de spalat vase', 'Spülmaschine', 'Dishwasher'], ['Televizorul', 'Der Fernseher', 'The TV'], ['Televizor', 'Fernseher', 'TV'],
    ['Imprimanta', 'Drucker', 'Printer'], ['PC principal', 'Haupt-PC', 'Main PC'], ['(al 2-lea PC)', '(zweiter PC)', '(second PC)'],
    ['(acesta)', '(dieser)', '(this one)'], ['(la Toshiba)', '(am Toshiba)', '(on the Toshiba)'], ['(purificator)', '(Luftreiniger)', '(air purifier)'],
    ['Purificatorul', 'Der Luftreiniger', 'The air purifier'], ['Purificator', 'Luftreiniger', 'Air purifier'], ['Camera', 'Kamera', 'Camera'],
    ['Wi-Fi oaspeti', 'Gäste-WLAN', 'Guest Wi-Fi'],
  ];
  const INK = { Color: ['Farbe', 'Colour'], Negru: ['Schwarz', 'Black'], Galben: ['Gelb', 'Yellow'], Cyan: ['Cyan', 'Cyan'], Magenta: ['Magenta', 'Magenta'] };
  const L = { de: 0, en: 1 };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function casaName(name, lang) {
    if (typeof name !== 'string' || !(lang in L)) return name;
    let s = name; for (const [ro, ...tr] of NAME) s = s.replace(new RegExp('(^|\\s)' + esc(ro) + '(?=$|\\s|[:.,])', 'g'), (m, pre) => pre + tr[L[lang]]);
    return roomTr ? roomTr(s, lang) : s;
  }
  const inkName = (n, lang) => (lang in L && INK[n]) ? INK[n][L[lang]] : n;
  const onOff = { oprit: ['aus', 'off'], pornit: ['an', 'on'], oprita: ['aus', 'off'], pornita: ['an', 'on'] };
  const FIXED = {   // inner parts of "Reparat singur: ..." and "Din Home: ..."
    'Site-urile serverului': ['Websites des Servers', 'server websites'], 'Purificator': ['Luftreiniger', 'air purifier'], 'Incalzirea tado': ['tado Heizung', 'tado heating'],
    'Backup-ul de noapte': ['nächtliches Backup', 'nightly backup'], 'legatura HomeKit': ['HomeKit-Verbindung', 'HomeKit link'], 'Legatura locala HomeKit': ['lokale HomeKit-Verbindung', 'local HomeKit link'],
    'bec oprit': ['Lampe aus', 'light off'], 'bec pornit': ['Lampe an', 'light on'], 'purificator': ['Luftreiniger', 'air purifier'], 'masina de spalat vase': ['Spülmaschine', 'dishwasher'], 'toate becurile': ['alle Lampen', 'all lights'],
  };
  const fixed = (s, i) => { for (const [k, v] of Object.entries(FIXED)) if (s === k || s.startsWith(k + ' ')) return v[i]; return null; };
  // [regex on the Romanian line, de, en]; a function gets (i, ...groups) with i = 0 de / 1 en, a string uses $1...
  const N = (s, i) => casaName(s, ['de', 'en'][i]);
  const RULES = [
    [/^Miscare in curte la (\d+:\d+) si nu e nimeni acasa\. Vezi inregistrarea\.$/, 'Bewegung im Hof um $1, niemand zu Hause. Siehe Aufnahme.', 'Motion in the yard at $1 while nobody is home. See the recording.'],
    [/^Setarile automatizarilor au fost schimbate$/, 'Automatik-Einstellungen geändert', 'Automation settings changed'],
    [/^(.+): agentul s-a conectat$/, (i, d) => N(d, i) + [': Agent verbunden', ': agent connected'][i]],
    [/^(.+): cheie noua pentru agentul PC$/, (i, d) => N(d, i) + [': neuer Schlüssel für den PC-Agenten', ': new key for the PC agent'][i]],
    [/^Autentificare reusita/, 'Anmeldung erfolgreich', 'Signed in'],
    [/^Parola gresita de la /, 'Falsches Passwort bei einer Anmeldung', 'Wrong password at a sign-in'],
    [/^Parola schimbata, celelalte sesiuni inchise$/, 'Passwort geändert, andere Sitzungen beendet', 'Password changed, other sessions closed'],
    [/^Incalzire setata manual la ([\d.]+) C \(zona \d+\) pana la urmatoarea schimbare din program$/, 'Heizung von Hand auf $1 °C bis zur nächsten Planänderung', 'Heating set by hand to $1 °C until the next schedule change'],
    [/^Purificatorul a fost (oprit|pornit)/, (i, o) => ['Luftreiniger ', 'Air purifier '][i] + onOff[o][i]],
    [/^Purificator: treapta (mica|low)/, 'Luftreiniger: niedrige Stufe', 'Air purifier: low'],
    [/^Purificator: treapta (mare|high)/, 'Luftreiniger: hohe Stufe', 'Air purifier: high'],
    [/^Purificator schimbat de mana: il las asa (\d+) ore$/, 'Luftreiniger von Hand geändert: bleibt $1 Stunden so', 'Air purifier changed by hand: left like that for $1 hours'],
    [/^Aerul e din nou bun: am oprit purificatorul\.$/, 'Luft wieder gut: Luftreiniger aus.', 'Air good again: air purifier off.'],
    [/^Aerul e bun de o ora: am oprit purificatorul\. Porneste singur din nou cand aerul se strica\.$/, 'Die Luft ist seit einer Stunde gut: Luftreiniger aus. Er geht von selbst wieder an, wenn die Luft schlechter wird.', 'The air has been good for an hour: air purifier off. It starts again by itself when the air gets worse.'],
    [/^Aer rau in casa: am pornit purificatorul pe treapta mare\.$/, 'Schlechte Luft im Haus: Luftreiniger auf hoher Stufe.', 'Bad air in the house: air purifier on high.'],
    [/^Aerul e din nou curat: purificatorul inapoi pe treapta mica\.$/, 'Luft wieder sauber: Luftreiniger zurück auf niedrig.', 'Air clean again: air purifier back to low.'],
    [/^Aerul s-a inrautatit: purificatorul trece pe treapta mare\.$/, 'Luft schlechter: Luftreiniger auf hohe Stufe.', 'Air got worse: air purifier to high.'],
    [/^Nu a mers: treapta purificatorului/, 'Luftreiniger-Stufe hat nicht geklappt, neuer Versuch folgt', 'Air purifier level did not work, will retry'],
    [/^Reusit la reincercare: treapta purificatorului$/, 'Luftreiniger-Stufe beim zweiten Versuch geklappt', 'Air purifier level worked on retry'],
    [/^Trezire trimisa catre (.+)$/, (i, d) => ['Aufwecken gesendet an ', 'Wake-up sent to '][i] + N(d, i)],
    [/^Televizor (oprit|pornit) prin Fire TV \(Alexa\)$/, (i, o) => ['Fernseher ', 'TV '][i] + onOff[o][i] + [' über Fire TV (Alexa)', ' via Fire TV (Alexa)'][i]],
    [/^Din Home: (.+)$/, (i, x) => { const f = fixed(x, i); return f ? ['Von Home: ', 'From Home: '][i] + f : null; }],
    [/^Comanda din Heizlokal: (purifier|dishwasher|lights?)\b/, (i, x) => ['Von Home: ', 'From Home: '][i] + { purifier: ['Luftreiniger', 'air purifier'], dishwasher: ['Spülmaschine', 'dishwasher'] }[x]?.[i] || ['Von Home: Lampe', 'From Home: light'][i]],
    [/^Plecat de acasa/, 'Alle sind weg (alle Handys außer Haus): Szene „Ich gehe“ ausgeführt.', 'Everybody left (all phones away): "Leaving" scene done.'],
    [/^Acasa \(/, 'Jemand ist nach Hause gekommen: Heizung wieder nach Plan.', 'Somebody came home: heating back on schedule.'],
    [/^(\S+): temperatura scade repede, de la ([\d,]+) la ([\d,]+) °C in (\d+) min\. Usa sau geamul e deschis\?$/, (i, r, a, b, m) => N(r, i) + [`: kühlt schnell ab, von ${a} auf ${b} °C in ${m} min. Tür oder Fenster offen?`, `: cooling fast, from ${a} to ${b} °C in ${m} min. Door or window open?`][i]],
    [/^(\S+): temperatura scade dupa dus \(usa deschisa\), nu e geam deschis: caldura ramane cum e$/, (i, r) => N(r, i) + [': kühlt nach dem Duschen ab (Tür offen), kein offenes Fenster: die Heizung bleibt wie sie ist', ': cooling after the shower (door open), not an open window: the heating stays as it is'][i]],
    [/^(\S+): schimbat din Home de (.+)$/, (i, r, w) => N(r, i) + [': in Home geändert von ', ': changed in Home by '][i] + w],
    [/^Program (\S+) schimbat din aplicatia Home de (.+)$/, (i, r, w) => ['Zeitplan ', 'Schedule '][i] + N(r, i) + [' in Home geändert von ', ' changed in Home by '][i] + w],
    [/^(\S+): schimbat de mana la oprit, ramane asa pana la (\d+:\d+)$/, (i, r, h) => N(r, i) + [`: von Hand ausgeschaltet, bleibt so bis ${h}`, `: switched off by hand, stays so until ${h}`][i]],
    [/^(\S+): schimbat de mana la ([\d,]+) °C, ramane asa pana la (\d+:\d+)$/, (i, r, t, h) => N(r, i) + [`: von Hand auf ${t} °C, bleibt so bis ${h}`, `: set by hand to ${t} °C, stays so until ${h}`][i]],
    [/^Preincalzire (\S+): ([\d,]+) °C pentru (\d+) min/, (i, r, t, m) => ['Vorheizen ', 'Preheating '][i] + N(r, i) + `: ${t} °C ` + ['für ', 'for '][i] + m + ' min'],
    [/^Fereastra deschisa in (\S+): caldura oprita automat/, (i, r) => ['Fenster offen in ', 'Window open in '][i] + N(r, i) + [': Heizung automatisch aus', ': heating off automatically'][i]],
    [/^Programul de incalzire e condus local de panou/, 'Der Heizplan läuft lokal über HomeKit (ohne tado Cloud)', 'The heating schedule runs locally via HomeKit (no tado cloud)'],
    [/^Legatura HomeKit a revenit/, 'HomeKit-Verbindung wieder da', 'HomeKit link is back'],
    [/^Reparat singur: (.+)$/, (i, x) => ['Selbst repariert', 'Fixed by itself'][i] + (fixed(x, i) ? ': ' + fixed(x, i) : '')],
    [/^Backup-ul de noapte .*merge din nou\.?$/, 'Nächtliches Backup läuft wieder', 'Nightly backup works again'],
    [/^Backup-ul de noapte .*nu merge/, 'Nächtliches Backup klappt gerade nicht, neuer Versuch folgt', 'Nightly backup is failing, retrying'],
    [/^Site-ul (\S+) merge din nou$/, 'Website $1 läuft wieder', 'Website $1 is back'],
    [/^Site-ul (\S+) nu raspunde/, 'Website $1 antwortet nicht', 'Website $1 is not answering'],
    [/^(.+): (repornit|blocat|sunet comutat|mesaj afisat) din panou$/, (i, d, w) => N(d, i) + ': ' + { repornit: ['neu gestartet', 'restarted'], blocat: ['gesperrt', 'locked'], 'sunet comutat': ['Ton aus/an', 'sound muted/unmuted'], 'mesaj afisat': ['Nachricht angezeigt', 'message shown'] }[w][i]],
    [/^(.+): agentul se actualizeaza singur$/, (i, d) => N(d, i) + [': Agent aktualisiert sich selbst', ': agent updates itself'][i]],
    [/^(.+): comanda "(.+)" a esuat \((.*)\)$/, (i, d) => N(d, i) + [': Befehl hat nicht geklappt', ': command failed'][i]],
    [/^(\S+): oprit din afara \((odata cu alte camere|fereastra deschisa)\), nu de mana: il pornesc la loc( cand se inchide fereastra)?$/, (i, r, why, win) => N(r, i) + [`: von außen ausgeschaltet (${why === 'fereastra deschisa' ? 'Fenster offen' : 'zusammen mit anderen Räumen'}), nicht von Hand: ich schalte es wieder ein${win ? ', sobald das Fenster zu ist' : ''}`, `: switched off from outside (${why === 'fereastra deschisa' ? 'window open' : 'together with other rooms'}), not by hand: I switch it on again${win ? ' once the window is shut' : ''}`][i]],
    [/^(\S+): pornit la loc pe ([\d,]+) °C$/, (i, r, t) => N(r, i) + [`: wieder eingeschaltet auf ${t} °C`, `: switched on again at ${t.replace(',', '.')} °C`][i]],
    [/^(\S+): termostatul e oprit de (.+), iar programul ar vrea ([\d,]+) °C\./, (i, r, d, t) => N(r, i) + [`: Thermostat seit ${d.replace('zile', 'Tagen')} aus, laut Plan ${t} °C`, `: thermostat off for ${d.replace('zile', 'days').replace(',', '.')}, the plan wants ${t.replace(',', '.')} °C`][i]],
    [/^(.+): oprit din panou$/, (i, d) => N(d, i) + [': ausgeschaltet', ': switched off'][i]],
    [/^(.+): pus in somn din panou$/, (i, d) => N(d, i) + [': in den Ruhezustand versetzt', ': put to sleep'][i]],
    [/^(.+): monitoare (pornite|oprite) din panou$/, (i, d, o) => N(d, i) + [': Bildschirme ', ': screens '][i] + (o === 'pornite' ? ['an', 'on'][i] : ['aus', 'off'][i])],
    [/^(.+) oprit din panou$/, (i, d) => N(d, i) + [' ausgeschaltet', ' switched off'][i]],
    [/^Inainte de culcare: (.+) e pornit\.$/, (i, d) => ['Vor dem Schlafengehen: ', 'Before bed: '][i] + N(d, i) + [' ist noch an.', ' is still on.'][i]],
    [/^Inainte de culcare: maine vine gunoiul/, 'Vor dem Schlafengehen: morgen wird Müll abgeholt.', 'Before bed: bins are collected tomorrow.'],
    [/^Maine dimineata vine gunoiul/, 'Morgen früh wird Müll abgeholt. Heute Abend rausstellen.', 'Bins are collected tomorrow morning. Put them out tonight.'],
    [/^Programul tado nou e activ/, 'Neuer tado Zeitplan ist aktiv', 'New tado schedule is active'],
    [/^Analiza telefoanelor: (\d+) sugestii$/, 'Handy-Analyse: $1 Vorschläge', 'Phone analysis: $1 suggestions'],
    [/^Echo a spus: (.*)$/s, (i, x) => ['Echo hat gesagt: ', 'Echo said: '][i] + (casaTr(x, ['de', 'en'][i]) || x)],
    [/^Masina de spalat vase a terminat\. Deschide usa putin/, 'Die Spülmaschine ist fertig. Bitte die Tür einen Spalt öffnen, damit das Geschirr trocknet.', 'The dishwasher is done. Open the door a little so the dishes dry.'],
    [/^Vasele sunt gata de o ora si usa e inca inchisa/, 'Das Geschirr ist seit einer Stunde fertig und die Tür noch zu: bitte einen Spalt öffnen, sonst bleibt es nass und riecht.', 'The dishes have been done for an hour and the door is still closed: open it a little, or they stay wet and smell.'],
    [/^Masina de vase: pune (sare|agent de clatire)/, (i, k) => [k === 'sare' ? 'Die Spülmaschine braucht bald Salz.' : 'Die Spülmaschine braucht bald Klarspüler.', k === 'sare' ? 'The dishwasher needs salt soon.' : 'The dishwasher needs rinse aid soon.'][i]],
    [/^Mesaj de proba din panoul casei/, 'Testnachricht aus Home. Nachrichten kommen hier an.', 'Test message from Home. Messages arrive here.'],
    [/^Programul tado nu s-a putut scrie \((.*)\), reincerc in (\d+) min$/s, (i, e, m) => [`tado Zeitplan konnte nicht geschrieben werden (${e}), neuer Versuch in ${m} min`, `Could not write the tado schedule (${e}), trying again in ${m} min`][i]],
    [/^Masina de spalat vase: programul s-a terminat$/, 'Spülmaschine: Programm fertig', 'Dishwasher: programme finished'],
    [/^Wi-Fi oaspeti (oprit|pornit)/, (i, o) => ['Gäste-WLAN ', 'Guest Wi-Fi '][i] + onOff[o][i]],
    [/^Dispozitiv nou in retea: (.+)$/, (i, d) => ['Neues Gerät im Netz: ', 'New device on the network: '][i] + N(d, i)],
    [/^Reguli schimbate pentru (.+)$/, (i, d) => ['Regeln geändert für ', 'Rules changed for '][i] + N(d, i)],
    [/^Alexa conectata la panou$/, 'Alexa verbunden', 'Alexa connected'],
    [/^Alexa deconectata de la panou$/, 'Alexa getrennt', 'Alexa disconnected'],
    [/^Soarele la pornirea din timp: (pornit|oprit)/, (i, o) => ['Sonne beim Vorheizen: ', 'Sun when preheating: '][i] + onOff[o][i]],
    [/^Zile ca weekend din Home: ([^;]*)(?:; zile libere: (.*))?$/, (i, w, d) => { const D = { Du: ['So', 'Sun'], Lu: ['Mo', 'Mon'], Ma: ['Di', 'Tue'], Mi: ['Mi', 'Wed'], Jo: ['Do', 'Thu'], Vi: ['Fr', 'Fri'], Sa: ['Sa', 'Sat'] }; const ww = w === 'niciuna' ? ['keine', 'none'][i] : w.split(', ').map(x => (D[x] || [x, x])[i]).join(', '); return ['Wie Wochenende geheizt (aus Home): ', 'Heated like the weekend (from Home): '][i] + ww + (d ? ['; freie Tage: ', '; days off: '][i] + (i ? d : d.replace(/(\d{4})-(\d\d)-(\d\d)/g, '$3.$2.$1')) : ''); }],
    [/^Imprimanta: cerneala pe terminate/, 'Drucker: Tinte fast leer', 'Printer: ink running low'],
    [/^Imprimanta: pagina de intretinere printata/, 'Drucker: Pflegeseite gedruckt (Tinte trocknet nicht ein)', 'Printer: care page printed (ink does not dry)'],
    // dishwasher errors shown in the Home sheet (owner 2026-12-14: Romanian error in the German app)
    [/^Lipseste permisiunea de comanda/, 'Home Connect erlaubt das Starten noch nicht: oben „Starten erlauben“ tippen.', 'Home Connect does not allow starting yet: tap "Allow starting" above.'],
    [/^Masina nu accepta pornirea acum/, 'Die Maschine nimmt den Start gerade nicht an: einschalten, Tür schließen und am Gerät „Fernstart“ aktivieren.', 'The machine does not accept the start now: switch it on, close the door and enable "Remote start" on it.'],
    [/^Masina nu accepta oprirea de la distanta acum/, 'Die Maschine lässt sich gerade nicht aus der Ferne stoppen.', 'The machine cannot be stopped remotely right now.'],
    [/^Home Connect nu e conectat$/, 'Home Connect ist nicht verbunden.', 'Home Connect is not connected.'],
    [/^Program necunoscut$/, 'Unbekanntes Programm.', 'Unknown programme.'],
    [/^Pornirea intarziata: intre 1 minut si 24 de ore$/, 'Startverzögerung: 1 Minute bis 24 Stunden.', 'Delayed start: 1 minute to 24 hours.'],
    [/^(.+) conectat(?:: .*)?$/, (i, d) => /^(FRITZ!Box|Sensibo|Home Connect)$/.test(d) ? d + [' verbunden', ' connected'][i] : null],
  ];
  // the journal line in the reader's language; null = no translation (left out in German and English)
  function casaTr(text, lang) {
    if (typeof text !== 'string') return null; if (lang === 'ro') return text.replace(/^Comanda din Heizlokal: (\w+).*$/, (x, id) => 'Din Home: ' + ({ purifier: 'purificator', dishwasher: 'masina de spalat vase', lights: 'toate becurile' }[id] || 'bec')); if (!(lang in L)) return null; const i = L[lang];
    for (const [re, ...tr] of RULES) { const m = re.exec(text); if (!m) continue; const t = tr.length === 1 ? tr[0] : tr[i]; const out = typeof t === 'function' ? t(i, ...m.slice(1)) : t.replace(/\$(\d)/g, (x, n) => { const v = m[n] ?? ''; return i === 0 ? v.replace(/^(-?\d+)\.(\d+)$/, '$1,$2') : v; }); if (out == null) return null; return roomTr ? roomTr(out, lang) : out; }
    return null;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { casaTr, casaName, inkName };
  else { g.casaTr = casaTr; g.casaName = casaName; g.casaInk = inkName; }
})(typeof window !== 'undefined' ? window : this);
