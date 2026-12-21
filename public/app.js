'use strict';
// Home - web UI (no framework). Views: login / setup / home / plan / settings / log.
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const L = {
  de: {
    home: 'Zuhause', plan: 'Zeitplan', settings: 'Einstellungen', log: 'Verlauf', login: 'Anmelden', name: 'Name', pass: 'Passwort',
    welcome: 'Willkommen bei Home', welcomeP: 'Lege ein Konto für dieses Gerät an. Das Passwort braucht mindestens 8 Zeichen.', create: 'Konto anlegen',
    wrong: 'Name oder Passwort falsch', wait: 'Zu viele Versuche, bitte 15 Minuten warten', pass8: 'Mindestens 8 Zeichen', lanfirst: 'Das erste Konto lässt sich nur im Heimnetz anlegen. Öffne Home einmal im WLAN zu Hause.',
    setupT: 'Thermostate verbinden', setupP: 'Zwei Wege, auch gemischt: über HomeKit (tado, Netatmo, ecobee, Eve ...) oder Zigbee-Heizkörperthermostate ohne Hersteller-Bridge über einen USB-Stick.', hkT: 'HomeKit: tado, Netatmo, ecobee, Eve', hkP: 'Gerät oder Bridge muss im selben Netzwerk sein. Den 8-stelligen HomeKit-Code findest du als Aufkleber oder QR-Code auf dem Gerät.', qrBtn: 'QR-Code scannen', qrT: 'HomeKit-Code scannen', qrP: 'Kamera auf den QR-Code mit dem Haus-Symbol halten.', qrPhoto: 'Foto vom Code verwenden', qrBad: 'Kein HomeKit-Code erkannt. Näher ran oder die 8 Ziffern eintippen.', qrNoCam: 'Kamera nicht verfügbar: Foto vom Code verwenden oder die 8 Ziffern eintippen.', zbT: 'Zigbee (ohne Bridge, mit USB-Stick)', zbOff: 'Nicht eingerichtet. Mit einem Zigbee-USB-Stick (z. B. Sonoff ZBDongle, ca. 25 EUR) funktionieren Heizkörperthermostate von Sonoff, Aqara, Bosch, Danfoss, Eurotronic, Moes und vielen mehr ohne eigene Bridge. Anleitung im Handbuch.', zbOn: 'Verbunden, {n} Thermostate', zbConn: 'Verbinde...', zbAdd: 'Neues Thermostat anlernen', zbJoin: 'Anlernen aktiv, noch {s} s: jetzt am Thermostat die Pairing-Taste drücken (meist 5 s halten).', zbHint: 'Nach dem Anlernen erscheint das Thermostat nach etwa einer Minute unter Zuhause.', setupLater: 'Du kannst später jederzeit weitere Thermostate hinzufügen. Kameras und andere Geräte findest du unten unter Geräte, auch ohne Thermostat.', devices: 'Geräte',
    search: 'Im Netzwerk suchen', searching: 'Suche im Netzwerk...', none: 'Nichts gefunden. Ist das Gerät eingesteckt und im selben Netzwerk?', code: 'HomeKit-Code', connect: 'Verbinden', pairing: 'Verbinde... das kann 1-2 Minuten dauern',
    alreadyPaired: 'ist schon mit einem anderen HomeKit-Gerät verbunden (z. B. Apple Home). Entferne sie dort zuerst.',
    heating: 'heizt', idle: 'heizt nicht', off: 'aus', set: 'Soll', hum: 'Luftfeuchte', schedOn: 'Eigener Zeitplan', schedOff: 'Hersteller-Plan',
    from: 'ab {t}: {v}°', until: 'bis {t}, dann Zeitplan', outTile: 'Außerhalb von Home geändert · bis {t}', outSheet: 'Um {a} außerhalb von Home geändert (tado-App, Thermostat, Apple Home oder Alexa): {p}° -> {v}°. Gilt bis {t}, dann Zeitplan.', resume: 'Zurück zum Zeitplan', why: { coming: 'Gleich kommt jemand heim', calAway: 'Unterwegs (Kalender)', plan: 'Zeitplan', early: 'Vorheizen', coast: 'Früher abgesenkt', away: 'Abwesend', device: 'Gerät an', vacation: 'Urlaub', summer: 'Sommer', frost: 'Mindesttemperatur', hp: 'Wärmepumpe: flach absenken', cheap: 'Strom günstig: Wärme speichern', dear: 'Strom teuer: etwas weniger' },
    battery: 'Batterie schwach', noLive: 'Keine Verbindung zur Bridge', noLiveP: 'Werte sind veraltet. Prüfe Strom und Netzwerk der tado Bridge.',
    away: 'Abwesend', awayP: 'Alle Räume auf {t}°', home2: 'Alle da', awayUntil: 'bis', awayOn: 'Abwesend einschalten', awayOff: 'Wir sind zurück',
    pToday: 'gilt heute', pWeP: 'Feiertage, freie Tage und „Heute zu Hause“ heizen nach dem Wochenendplan.', pFloor: 'Nie unter {t}°: niedrigere Werte gelten als {t}°.', daysL: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], pWeek: 'Die Woche', pOwn: 'eigener Plan', pEditDay: '{d} bearbeiten', pOwnP: 'Dieser Tag hat einen eigenen Plan.', pFromP: 'Dieser Tag folgt dem Plan {p}.', pSaveFor: 'Speichern für', pOnly: 'nur {d}', pAllWork: 'alle Werktage ({d})', pAllWe: 'das ganze Wochenende ({d})', pAllWeek: 'die ganze Woche', pAllRooms: 'Für alle Räume', pReset: 'Zurück zum Plan {p}', work: 'Werktage', weekend: 'Wochenende', addRow: 'Zeile hinzufügen', save: 'Speichern', saved: 'Gespeichert', copyTo: 'Auf alle Räume kopieren',
    logMore: 'und {n} Mal davor, seit {t}', useSched: 'Home-Zeitplan verwenden', useSchedP: 'Aus: der Raum folgt weiter dem Zeitplan in der App des Herstellers (z. B. tado).',
    rate: 'Aufheizen: ca. {r}° pro Stunde (gelernt)', lang: 'Sprache', weekendDays: 'Wochenend-Tage', holidays: 'Freie Tage (wie Wochenende)', holidaysP: 'Ein Datum pro Zeile, z. B. 2026-12-24',
    tdiDemo: 'In der Demo nicht möglich.', tdiBtn: 'Zeitplan aus der tado App übernehmen', tdiP: 'Einmalig: die Zeiten und Temperaturen aus der tado App in Home kopieren.', tdiHow: 'Du bestätigst einmal bei tado (eigene tado Seite), Home liest die Zeitpläne deiner Räume und vergisst den Zugang sofort wieder. Danach entscheidest du, welcher Raum was bekommt.', tdiStart: 'Bei tado anmelden', tdiCode: 'Code bei tado: <b>{c}</b>', tdiOpen: 'tado Seite öffnen', tdiWait: 'Nach der Bestätigung geht es hier von selbst weiter.', tdiExp: 'Zu lange gewartet. Bitte noch einmal.', tdiErr: 'tado antwortet gerade nicht. Später noch einmal.', tdiSkip: 'Kann nicht übernommen werden (zu viele Zeiten oder nicht lesbar).', tdiSun: 'Sonntag ist in {a} anders als Samstag; übernommen wird der Samstag für das Wochenende.', tdiWeek: 'In {a} sind die Werktage verschieden; übernommen wird der Montag für alle Werktage.', tdiTo: 'Übernehmen für', tdiNone: 'nicht übernehmen', tdiApply: 'Übernehmen', tdiDone: 'Übernommen für {n} Räume.', tdiDone1: 'Übernommen für 1 Raum.', tdiDoneP: 'Damit Home danach heizt, im Zeitplan des Raums „Home-Zeitplan verwenden“ einschalten.', sunA: 'Sonne einrechnen: in sonnigen Räumen später vorheizen', sunP: 'Home lernt, wie schnell sich jeder Raum bei Sonne ohne Heizung erwärmt, und rechnet die vorhergesagte Sonne beim Vorheizen mit ein.', sunL: 'Gelernt (pro Stunde bei voller Sonne): {r}.', sunN: 'Noch kein Raum gelernt (braucht ein paar sonnige Tage).', early: 'Vorheizen: Raum ist zur Startzeit schon warm', eoff: 'Früher absenken: vor einer kühleren Zeit schon abdrehen, solange der Raum warm genug bleibt', eoffDip: 'Darf dabei höchstens abkühlen um', eoffP: 'Home rechnet aus der gemessenen Auskühlung jedes Raums und der Außentemperatur, wie viele Minuten (bis 60) das reicht. Spart einige Prozent.', password: 'Passwort ändern', oldPass: 'Altes Passwort', newPass: 'Neues Passwort', logout: 'Abmelden', unpair: 'Bridge trennen', unpairQ: 'Bridge wirklich trennen? Danach muss sie neu verbunden werden.',
    demo: 'Demo: simuliertes Haus', demoSet: 'In der Demo sind Konto, Bridge und Einstellungen gesperrt. Das Demo-Haus wird jede Stunde zurückgesetzt.', demoBanner: 'Live-Demo: probiere alles aus, nichts geht kaputt', readonly: 'Nur lesen', days: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], today: 'Heute: {d}', dWork: 'Werktag', dWeekend: 'Wochenende / frei',
    rooms: 'Räume', general: 'Allgemein: Tage, Ort, Fenster', setShort: 'Optionen', energy: 'Sparen', why2: { autoAway: 'Niemand da', keep: 'Zeitplan ab fester Uhrzeit', vacation: 'Urlaub', calAway: 'Unterwegs (Kalender)' }, presT: 'Anwesenheit (Handys im WLAN)', presP: 'Sind alle Handys der Familie aus dem WLAN weg, wird automatisch gespart. Auf den Handys muss nichts installiert werden. iPhone: WLAN > (i) > Private WLAN-Adresse auf "Fest" stellen.', presOn: 'Automatisch sparen, wenn niemand da ist', awayAfter: 'Als weg zählen nach (Minuten)', awayTemp: 'Dann höchstens (°C)', vacAfter: 'Urlaubsmodus nach (Stunden)', vacTemp: 'Im Urlaub höchstens (°C)', scan: 'Netzwerk durchsuchen', myPhones: 'Handys der Familie', otherDev: 'Andere Geräte im Netzwerk', isPhone: 'ist ein Handy', phoneName: 'Name (z. B. Anna)', add: 'Hinzufügen', del: 'Entfernen', atHome: 'zu Hause', gone: 'weg', seen: 'zuletzt {t}', likely: 'wahrscheinlich ein Handy', nobody: 'Niemand zu Hause', vacMode: 'Urlaubsmodus', since: 'seit {t}', homeWho: 'Zu Hause: {u}', simGo: 'Simulation: alle gehen weg', simBack: 'Simulation: alle kommen zurück', enT: 'Spar-Plan', enP: 'Aus den Messungen jedes Raums: wie schnell er auskühlt, wenn die Heizung aus ist (Dämmung), und ein sparsamerer Zeitplan mit geschätzter Ersparnis.', insul: { good: 'gut gedämmt', mid: 'mittel gedämmt', poor: 'schlecht gedämmt' }, coolRate: 'kühlt bei 10° Unterschied nach draußen um {t}° pro Stunde ab', learningE: 'Lernt noch: braucht einige Tage Messungen mit Außentemperatur (Ort in den Einstellungen setzen).', perDD: '{t} Heizstunden pro Gradtag', saving: 'ca. {t}% weniger Heizbedarf', current: 'Jetzt', eco: 'Spar-Vorschlag', apply: 'Spar-Zeitplan übernehmen', applied: 'Übernommen', etip: { tooWarm: 'Tagsüber {t}°: jedes Grad weniger spart rund 6% Heizenergie.', noSetback: 'Nachts keine Absenkung: {t}° weniger in der Nacht sparen hier am meisten.', poor: 'Kühlt schnell aus: Absenkung lohnt sich besonders, Fenster und Rollläden nachts schließen.', good: 'Gut gedämmt: Absenkung bringt wenig, dafür früher vorheizen.', learning: '' }, enTotal: 'Ganzes Haus: ca. {t}% weniger Heizbedarf mit allen Vorschlägen', winMaybe: 'Fenster oder Tür offen?', winMaybeP: 'Seit {a} kühlt der Raum schnell ab: Fenster oder Tür offen? Der Heizkörper bleibt, wie er ist.', winTile: 'Fenster offen · Heizung aus', winTileBack: 'Fenster offen? Heizung wieder an', winAlert: 'Fenster in {n} seit {m} Min. offen. Vergessen?', winAlertNew: 'Offenes Fenster in {n} erkannt, Heizkörper ist aus.', winClosedBtn: 'Ist zu', winDemo: 'Fenster öffnen (Simulation)', winDemoP: 'Die Temperatur fällt jetzt schnell, nach 1-3 Minuten wird das offene Fenster erkannt.', winSet: 'Offene Fenster erkennen', winSetP: 'Fällt die Temperatur plötzlich, geht der Heizkörper aus. Steigt sie wieder, geht er wieder an.', sens: 'Empfindlichkeit', sensO: { low: 'niedrig (1,2° Abfall)', mid: 'mittel (0,8°)', high: 'hoch (0,5°)' }, remind: 'Erinnern nach (Minuten)', maxOff: 'Heizung spätestens wieder an nach (Minuten)', adv: { mould: 'Schimmelgefahr: {r}% Luftfeuchte. Jetzt {m} Minuten Stoßlüften, Fenster ganz auf.', humid: 'Luft ist feucht ({r}%). {m} Minuten Stoßlüften.', shower: 'Nach dem Duschen: {m} Minuten lüften, Tür zum Rest der Wohnung zu lassen.', noVent: 'Feucht ({r}%), aber die Luft draußen ist gerade feuchter ({o} g/m³ zu {i} g/m³ innen). Lüften hilft jetzt nicht, später versuchen oder etwas wärmer heizen.', dry: 'Luft ist trocken ({r}%). Nur kurz lüften (3-5 Minuten) und nicht überheizen.', cold: 'Unter 16°: Wände kühlen aus, an kalten Stellen kann Schimmel entstehen. Mindestens 16-17° halten.', ok: 'Luft in Ordnung ({r}%). 2-3 Mal am Tag {m} Minuten Stoßlüften reicht.' },
    ventGo: 'Lüften starten ({m} Min.)', ventOn: 'Lüften läuft: Heizkörper aus bis {t}', ventStop: 'Fertig gelüftet', stats: 'Statistik', rg: { day: 'Tag', week: 'Woche', month: 'Monat', year: 'Jahr' },
    sHeat: 'Heizzeit', sAvg: 'Ø Temperatur', sMinMax: 'Min / Max', sHum: 'Ø Luftfeuchte', sHumid: 'über 60% Feuchte', sOut: 'Ø draußen', h: 'Std.', vsPrev: '{p} Heizzeit gegenüber dem Zeitraum davor', air: 'Luft & Lüften', place: 'Ort für das Wetter draußen', placeP: 'Für die Lüftungs-Tipps (feuchte Luft draußen, Lüftdauer). Wird nur an Open-Meteo gesendet.', find: 'Suchen', none2: 'Kein Ort gesetzt', remove: 'Entfernen', outside: 'Draußen', months: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'], now: 'Jetzt', wall: 'Wandanzeige', chart: 'Letzte 24 Stunden', noLog: 'Noch keine Einträge', err: 'Fehler', at: 'um',
  },
  en: {
    home: 'Home', plan: 'Schedule', settings: 'Settings', log: 'Log', login: 'Sign in', name: 'Name', pass: 'Password',
    welcome: 'Welcome to Home', welcomeP: 'Create an account for this device. The password needs at least 8 characters.', create: 'Create account',
    wrong: 'Wrong name or password', wait: 'Too many attempts, please wait 15 minutes', pass8: 'At least 8 characters', lanfirst: 'The first account can only be created on the home network. Open Home once on your home Wi-Fi.',
    setupT: 'Connect thermostats', setupP: 'Two ways, also mixed: via HomeKit (tado, Netatmo, ecobee, Eve ...) or Zigbee radiator thermostats without a vendor bridge, through a USB stick.', hkT: 'HomeKit: tado, Netatmo, ecobee, Eve', hkP: 'Device or bridge must be on the same network. The 8-digit HomeKit code is on a sticker or QR code on the device.', qrBtn: 'Scan QR code', qrT: 'Scan the HomeKit code', qrP: 'Point the camera at the QR code with the house symbol.', qrPhoto: 'Use a photo of the code', qrBad: 'No HomeKit code found. Move closer or type the 8 digits.', qrNoCam: 'Camera not available: use a photo of the code or type the 8 digits.', zbT: 'Zigbee (no bridge, USB stick)', zbOff: 'Not set up. With a Zigbee USB stick (e.g. Sonoff ZBDongle, about 25 EUR) radiator thermostats from Sonoff, Aqara, Bosch, Danfoss, Eurotronic, Moes and many more work without their own bridge. See the manual.', zbOn: 'Connected, {n} thermostats', zbConn: 'Connecting...', zbAdd: 'Add a new thermostat', zbJoin: 'Pairing open, {s} s left: press the pairing button on the thermostat now (usually hold 5 s).', zbHint: 'After pairing, the thermostat shows up under Home after about a minute.', setupLater: 'You can add more thermostats any time. Cameras and other devices are under Devices below, even without a thermostat.', devices: 'Devices',
    search: 'Search the network', searching: 'Searching the network...', none: 'Nothing found. Is the device plugged in and on the same network?', code: 'HomeKit code', connect: 'Connect', pairing: 'Connecting... this can take 1-2 minutes',
    alreadyPaired: 'is already paired with another HomeKit controller (e.g. Apple Home). Remove it there first.',
    heating: 'heating', idle: 'not heating', off: 'off', set: 'Set', hum: 'Humidity', schedOn: 'Own schedule', schedOff: 'maker schedule',
    from: 'from {t}: {v}°', until: 'until {t}, then schedule', outTile: 'Changed outside Home · until {t}', outSheet: 'Changed outside Home at {a} (tado app, thermostat, Apple Home or Alexa): {p}° -> {v}°. Kept until {t}, then schedule.', resume: 'Back to schedule', why: { coming: 'Someone is coming home soon', calAway: 'Out (calendar)', plan: 'Schedule', early: 'Preheating', coast: 'Lowered early', away: 'Away', device: 'Device on', vacation: 'Vacation', summer: 'Summer', frost: 'Minimum temperature', hp: 'Heat pump: shallow setback', cheap: 'Power cheap: storing heat', dear: 'Power dear: a little less' },
    battery: 'Battery low', noLive: 'No connection to the bridge', noLiveP: 'Values are out of date. Check power and network of the tado bridge.',
    away: 'Away', awayP: 'All rooms at {t}°', home2: 'Everyone home', awayUntil: 'until', awayOn: 'Switch to away', awayOff: 'We are back',
    pToday: 'today', pWeP: 'Public holidays, days off and “At home today” heat by the weekend plan.', pFloor: 'Never below {t}°: lower values count as {t}°.', daysL: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], pWeek: 'The week', pOwn: 'own plan', pEditDay: 'Edit {d}', pOwnP: 'This day has its own plan.', pFromP: 'This day follows the {p} plan.', pSaveFor: 'Save for', pOnly: 'only {d}', pAllWork: 'all workdays ({d})', pAllWe: 'the whole weekend ({d})', pAllWeek: 'the whole week', pAllRooms: 'For all rooms', pReset: 'Back to the {p} plan', work: 'Workdays', weekend: 'Weekend', addRow: 'Add row', save: 'Save', saved: 'Saved', copyTo: 'Copy to all rooms',
    logMore: 'and {n} times before, since {t}', useSched: 'Use the Home schedule', useSchedP: 'Off: the room keeps following the schedule in the maker\'s app (e.g. tado).',
    rate: 'Warms up about {r}° per hour (learned)', lang: 'Language', weekendDays: 'Weekend days', holidays: 'Days off (like weekend)', holidaysP: 'One date per line, e.g. 2026-12-24',
    tdiDemo: 'Not possible in the demo.', tdiBtn: 'Take the schedule over from the tado app', tdiP: 'Once: copy the times and temperatures from the tado app into Home.', tdiHow: 'You approve once at tado (tado\'s own page), Home reads your rooms\' schedules and forgets the access right away. Then you decide which room gets what.', tdiStart: 'Sign in at tado', tdiCode: 'Code at tado: <b>{c}</b>', tdiOpen: 'Open the tado page', tdiWait: 'After approving, this continues by itself.', tdiExp: 'Waited too long. Please try again.', tdiErr: 'tado is not answering right now. Try again later.', tdiSkip: 'Cannot be taken over (too many times or unreadable).', tdiSun: 'Sunday differs from Saturday in {a}; Saturday is used for the weekend.', tdiWeek: 'The work days differ in {a}; Monday is used for all work days.', tdiTo: 'Use for', tdiNone: 'do not take over', tdiApply: 'Take over', tdiDone: 'Taken over for {n} rooms.', tdiDone1: 'Taken over for 1 room.', tdiDoneP: 'For Home to heat by it, switch on "Use schedule" in the room\'s schedule.', sunA: 'Count the sun in: preheat sunny rooms later', sunP: 'Home learns how fast each room warms in sunshine without heating and counts the forecast sun in when preheating.', sunL: 'Learned (per hour in full sun): {r}.', sunN: 'No room learned yet (needs a few sunny days).', early: 'Preheat: room is warm at the start time', eoff: 'Lower early: turn down before a cooler period while the room stays warm enough', eoffDip: 'May cool down by at most', eoffP: 'From each room\'s measured cool-down and the outside temperature, Home works out how many minutes (up to 60) that allows. Saves a few percent.', password: 'Change password', oldPass: 'Old password', newPass: 'New password', logout: 'Sign out', unpair: 'Disconnect bridge', unpairQ: 'Really disconnect the bridge? It has to be paired again afterwards.',
    demo: 'Demo: simulated house', demoSet: 'In the demo, account, bridge and settings are locked. The demo house resets every hour.', demoBanner: 'Live demo: try anything, nothing breaks', readonly: 'Read only', days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], today: 'Today: {d}', dWork: 'workday', dWeekend: 'weekend / day off',
    rooms: 'Rooms', general: 'General: days, place, windows', setShort: 'Settings', energy: 'Save', why2: { autoAway: 'Nobody home', keep: 'Schedule from a set time', vacation: 'Vacation', calAway: 'Out (calendar)' }, presT: 'Presence (phones on Wi-Fi)', presP: 'When all family phones have left the Wi-Fi, the house saves automatically. Nothing to install on the phones. iPhone: Wi-Fi > (i) > set Private Wi-Fi Address to "Fixed".', presOn: 'Save automatically when nobody is home', awayAfter: 'Count as gone after (minutes)', awayTemp: 'Then at most (°C)', vacAfter: 'Vacation mode after (hours)', vacTemp: 'On vacation at most (°C)', scan: 'Scan the network', myPhones: 'Family phones', otherDev: 'Other devices on the network', isPhone: 'is a phone', phoneName: 'Name (e.g. Anna)', add: 'Add', del: 'Remove', atHome: 'home', gone: 'away', seen: 'last {t}', likely: 'probably a phone', nobody: 'Nobody home', vacMode: 'Vacation mode', since: 'since {t}', homeWho: 'Home: {u}', simGo: 'Simulation: everybody leaves', simBack: 'Simulation: everybody comes back', enT: 'Saving plan', enP: 'From each room\'s measurements: how fast it cools down with the heating off (insulation), and a thriftier schedule with an estimated saving.', insul: { good: 'well insulated', mid: 'average insulation', poor: 'poorly insulated' }, coolRate: 'cools {t}° per hour at 10° difference to outside', learningE: 'Still learning: needs a few days of measurements with outdoor temperature (set the place in Settings).', perDD: '{t} heating hours per degree day', saving: 'about {t}% less heat demand', current: 'Now', eco: 'Eco proposal', apply: 'Apply eco schedule', applied: 'Applied', etip: { tooWarm: '{t}° during the day: every degree less saves about 6% heating energy.', noSetback: 'No setback at night: {t}° less at night saves most here.', poor: 'Cools down fast: setback pays off most; close windows and shutters at night.', good: 'Well insulated: setback brings little, preheat earlier instead.', learning: '' }, enTotal: 'Whole house: about {t}% less heat demand with all proposals', winMaybe: 'Window or door open?', winMaybeP: 'The room has been cooling fast since {a}: window or door open? The radiator stays as it is.', winTile: 'Window open · heating off', winTileBack: 'Window open? Heating back on', winAlert: 'Window in {n} open for {m} min. Forgotten?', winAlertNew: 'Open window detected in {n}, radiator is off.', winClosedBtn: 'It is closed', winDemo: 'Open the window (simulation)', winDemoP: 'The temperature now falls fast; after 1-3 minutes the open window is detected.', winSet: 'Detect open windows', winSetP: 'If the temperature drops suddenly, the radiator goes off. When it rises again, it goes back on.', sens: 'Sensitivity', sensO: { low: 'low (1.2° drop)', mid: 'medium (0.8°)', high: 'high (0.5°)' }, remind: 'Remind after (minutes)', maxOff: 'Heating back on at the latest after (minutes)', adv: { mould: 'Mould risk: {r}% humidity. Air the room for {m} minutes now, window wide open.', humid: 'Humid air ({r}%). Air the room for {m} minutes.', shower: 'After the shower: air for {m} minutes, keep the door to the rest of the flat closed.', noVent: 'Humid ({r}%), but the air outside is even wetter right now ({o} g/m³ vs {i} g/m³ inside). Airing won\'t help now; try later or heat a little more.', dry: 'Dry air ({r}%). Air only briefly (3-5 minutes) and do not overheat.', cold: 'Below 16°: walls cool down and mould can grow on cold spots. Keep at least 16-17°.', ok: 'Air is fine ({r}%). Airing 2-3 times a day for {m} minutes is enough.' },
    ventGo: 'Start airing ({m} min)', ventOn: 'Airing: radiator off until {t}', ventStop: 'Done airing', stats: 'Statistics', rg: { day: 'Day', week: 'Week', month: 'Month', year: 'Year' },
    sHeat: 'Heating time', sAvg: 'Avg temperature', sMinMax: 'Min / max', sHum: 'Avg humidity', sHumid: 'above 60% humidity', sOut: 'Avg outside', h: 'h', vsPrev: '{p} heating time compared with the period before', air: 'Air & airing', place: 'Place for the outdoor weather', placeP: 'Used for the airing tips (humid air outside, how long to air). Only sent to Open-Meteo.', find: 'Search', none2: 'No place set', remove: 'Remove', outside: 'Outside', months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], now: 'Now', wall: 'Wall display', chart: 'Last 24 hours', noLog: 'No entries yet', err: 'Error', at: 'at',
  },
  ro: {
    home: 'Casa', plan: 'Program', settings: 'Setari', log: 'Jurnal', login: 'Intra', name: 'Nume', pass: 'Parola',
    welcome: 'Bun venit la Home', welcomeP: 'Fa un cont pentru acest aparat. Parola are minim 8 caractere.', create: 'Creeaza contul',
    wrong: 'Nume sau parola gresita', wait: 'Prea multe incercari, asteapta 15 minute', pass8: 'Minim 8 caractere', lanfirst: 'Primul cont se poate crea doar din reteaua de acasa. Deschide Home o data pe Wi-Fi-ul de acasa.',
    setupT: 'Leaga termostatele', setupP: 'Doua cai, se pot si combina: prin HomeKit (tado, Netatmo, ecobee, Eve ...) sau capete de calorifer Zigbee fara bridge de la producator, printr-un stick USB.', hkT: 'HomeKit: tado, Netatmo, ecobee, Eve', hkP: 'Aparatul sau bridge-ul trebuie sa fie in aceeasi retea. Codul HomeKit de 8 cifre e pe un abtibild sau cod QR pe aparat.', qrBtn: 'Scaneaza codul QR', qrT: 'Scaneaza codul HomeKit', qrP: 'Tine camera spre codul QR cu simbolul de casa.', qrPhoto: 'Foloseste o poza cu codul', qrBad: 'Nu am recunoscut un cod HomeKit. Apropie-te sau scrie cele 8 cifre.', qrNoCam: 'Camera nu e disponibila: foloseste o poza cu codul sau scrie cele 8 cifre.', zbT: 'Zigbee (fara bridge, cu stick USB)', zbOff: 'Neconfigurat. Cu un stick Zigbee USB (ex. Sonoff ZBDongle, cam 25 EUR) merg capete de calorifer Sonoff, Aqara, Bosch, Danfoss, Eurotronic, Moes si multe altele, fara bridge propriu. Vezi manualul.', zbOn: 'Conectat, {n} termostate', zbConn: 'Conectez...', zbAdd: 'Adauga un termostat nou', zbJoin: 'Adaugare activa, inca {s} s: apasa acum butonul de pairing pe termostat (de obicei 5 s).', zbHint: 'Dupa adaugare, termostatul apare la Acasa in cam un minut.', setupLater: 'Poti adauga oricand alte termostate. Camerele si alte aparate sunt jos, la Dispozitive, si fara termostat.', devices: 'Aparate',
    search: 'Cauta in retea', searching: 'Caut in retea...', none: 'Nu am gasit nimic. E aparatul in priza si in aceeasi retea?', code: 'Cod HomeKit', connect: 'Leaga', pairing: 'Leg... poate dura 1-2 minute',
    alreadyPaired: 'e deja legat de alt aparat HomeKit (ex. Apple Home). Scoate-l de acolo intai.',
    heating: 'incalzeste', idle: 'nu incalzeste', off: 'oprit', set: 'Setat', hum: 'Umiditate', schedOn: 'Program propriu', schedOff: 'program tado',
    from: 'de la {t}: {v}°', until: 'pana la {t}, apoi program', outTile: 'Schimbat din afara Home · pana la {t}', outSheet: 'Schimbat din afara Home la {a} (aplicatia tado, termostat, Apple Home sau Alexa): {p}° -> {v}°. Pastrat pana la {t}, apoi program.', resume: 'Inapoi la program', why: { coming: 'Vine cineva acasa curand', calAway: 'Plecat (calendar)', plan: 'Program', early: 'Pornire anticipata', coast: 'Coborat mai devreme', away: 'Plecati', device: 'Aparat pornit', vacation: 'Vacanta', summer: 'Vara', frost: 'Temperatura minima', hp: 'Pompa de caldura: coborare mica', cheap: 'Curent ieftin: stocheaza caldura', dear: 'Curent scump: putin mai putin' },
    battery: 'Baterie slaba', noLive: 'Fara legatura cu bridge-ul', noLiveP: 'Valorile sunt vechi. Verifica curentul si reteaua bridge-ului tado.',
    away: 'Plecati', awayP: 'Toate camerele la {t}°', home2: 'Toti acasa', awayUntil: 'pana la', awayOn: 'Porneste Plecati', awayOff: 'Ne-am intors',
    pToday: 'azi', pWeP: 'Sarbatorile, zilele libere si „Azi acasa” merg dupa planul de weekend.', pFloor: 'Niciodata sub {t}°: valorile mai mici conteaza ca {t}°.', daysL: ['Duminica', 'Luni', 'Marti', 'Miercuri', 'Joi', 'Vineri', 'Sambata'], pWeek: 'Saptamana', pOwn: 'plan propriu', pEditDay: 'Modifica {d}', pOwnP: 'Ziua aceasta are planul ei.', pFromP: 'Ziua aceasta urmeaza planul {p}.', pSaveFor: 'Salveaza pentru', pOnly: 'doar {d}', pAllWork: 'toate zilele lucratoare ({d})', pAllWe: 'tot weekendul ({d})', pAllWeek: 'toata saptamana', pAllRooms: 'Pentru toate camerele', pReset: 'Inapoi la planul {p}', work: 'Zile lucratoare', weekend: 'Weekend', addRow: 'Adauga rand', save: 'Salveaza', saved: 'Salvat', copyTo: 'Copiaza la toate camerele',
    logMore: 'si inca de {n} ori inainte, de la {t}', useSched: 'Foloseste programul Home', useSchedP: 'Oprit: camera urmeaza in continuare programul din aplicatia producatorului (ex. tado).',
    rate: 'Se incalzeste cu ~{r}° pe ora (invatat)', lang: 'Limba', weekendDays: 'Zile de weekend', holidays: 'Zile libere (ca weekendul)', holidaysP: 'O data pe rand, ex. 2026-12-24',
    tdiDemo: 'Nu se poate in demo.', tdiBtn: 'Preia programul din aplicatia tado', tdiP: 'O singura data: copiaza orele si temperaturile din aplicatia tado in Home.', tdiHow: 'Confirmi o data la tado (pagina tado), Home citeste programele camerelor si uita imediat accesul. Apoi alegi ce camera primeste ce.', tdiStart: 'Conectare la tado', tdiCode: 'Codul la tado: <b>{c}</b>', tdiOpen: 'Deschide pagina tado', tdiWait: 'Dupa confirmare continua singur aici.', tdiExp: 'S-a asteptat prea mult. Mai incearca o data.', tdiErr: 'tado nu raspunde acum. Incearca mai tarziu.', tdiSkip: 'Nu se poate prelua (prea multe ore sau necitibil).', tdiSun: 'In {a} duminica e altfel decat sambata; pentru weekend se ia sambata.', tdiWeek: 'In {a} zilele lucratoare difera; se ia lunea pentru toate.', tdiTo: 'Preia pentru', tdiNone: 'nu prelua', tdiApply: 'Preia', tdiDone: 'Preluat pentru {n} camere.', tdiDone1: 'Preluat pentru o camera.', tdiDoneP: 'Ca Home sa incalzeasca dupa el, porneste „Foloseste programul Home” in programul camerei.', sunA: 'Tine cont de soare: camerele insorite pornesc mai tarziu', sunP: 'Home invata cat de repede se incalzeste fiecare camera la soare, fara caldura, si tine cont de soarele din prognoza la pornirea din timp.', sunL: 'Invatat (pe ora, la soare plin): {r}.', sunN: 'Nicio camera invatata inca (are nevoie de cateva zile cu soare).', early: 'Pornire anticipata: camera e calda la ora din program', eoff: 'Coborare mai devreme: inainte de o perioada mai rece, opreste caldura cat timp camera ramane destul de calda', eoffDip: 'Poate sa se raceasca cel mult cu', eoffP: 'Home calculeaza din racirea masurata a fiecarei camere si din temperatura de afara cate minute (pana la 60) ajung. Economiseste cateva procente.', password: 'Schimba parola', oldPass: 'Parola veche', newPass: 'Parola noua', logout: 'Iesi', unpair: 'Deconecteaza bridge-ul', unpairQ: 'Sigur deconectezi bridge-ul? Va trebui legat din nou.',
    demo: 'Demo: casa simulata', demoSet: 'In demo, contul, bridge-ul si setarile sunt blocate. Casa demo se reseteaza la fiecare ora.', demoBanner: 'Demo live: incearca orice, nu se strica nimic', readonly: 'Doar citire', days: ['Du', 'Lu', 'Ma', 'Mi', 'Jo', 'Vi', 'Sa'], today: 'Azi: {d}', dWork: 'zi lucratoare', dWeekend: 'weekend / liber',
    rooms: 'Camere', general: 'General: zile, localitate, geamuri', setShort: 'Setari', energy: 'Economie', why2: { autoAway: 'Nimeni acasa', keep: 'Program de la ora stabilita', vacation: 'Vacanta', calAway: 'Plecat (calendar)' }, presT: 'Prezenta (telefoanele in Wi-Fi)', presP: 'Cand toate telefoanele familiei au iesit din Wi-Fi, casa economiseste singura. Nu se instaleaza nimic pe telefoane. iPhone: Wi-Fi > (i) > Adresa Wi-Fi privata pe "Fixa".', presOn: 'Economiseste automat cand nu e nimeni acasa', awayAfter: 'Considera plecat dupa (minute)', awayTemp: 'Atunci maxim (°C)', vacAfter: 'Mod vacanta dupa (ore)', vacTemp: 'In vacanta maxim (°C)', scan: 'Cauta in retea', myPhones: 'Telefoanele familiei', otherDev: 'Alte aparate din retea', isPhone: 'e telefon', phoneName: 'Nume (ex. Ana)', add: 'Adauga', del: 'Sterge', atHome: 'acasa', gone: 'plecat', seen: 'vazut {t}', likely: 'probabil telefon', nobody: 'Nimeni acasa', vacMode: 'Mod vacanta', since: 'de la {t}', homeWho: 'Acasa: {u}', simGo: 'Simulare: pleaca toti', simBack: 'Simulare: se intorc toti', enT: 'Plan de economisire', enP: 'Din masuratorile fiecarei camere: cat de repede se raceste cu caloriferul oprit (izolatia) si un program mai economic cu economia estimata.', insul: { good: 'bine izolata', mid: 'izolatie medie', poor: 'slab izolata' }, coolRate: 'se raceste cu {t}° pe ora la 10° diferenta fata de afara', learningE: 'Inca invata: are nevoie de cateva zile de masuratori cu temperatura de afara (seteaza localitatea in Setari).', perDD: '{t} ore de incalzire pe grad-zi', saving: 'cam {t}% mai putina caldura', current: 'Acum', eco: 'Propunere economica', apply: 'Aplica programul economic', applied: 'Aplicat', etip: { tooWarm: 'Ziua {t}°: fiecare grad in minus economiseste cam 6% din energie.', noSetback: 'Noaptea fara scadere: {t}° mai putin noaptea aduce aici cea mai mare economie.', poor: 'Se raceste repede: scaderea temperaturii merita cel mai mult; inchide geamurile si rulourile noaptea.', good: 'Bine izolata: scaderea aduce putin, mai bine pornire mai devreme.', learning: '' }, enTotal: 'Toata casa: cam {t}% mai putina caldura cu toate propunerile', winMaybe: 'Geam sau usa deschisa?', winMaybeP: 'Din {a} camera se raceste repede: geam sau usa deschisa? Caloriferul ramane cum e.', winTile: 'Geam deschis · calorifer oprit', winTileBack: 'Geam deschis? Caloriferul a repornit', winAlert: 'Geamul in {n} e deschis de {m} min. L-ai uitat?', winAlertNew: 'Geam deschis detectat in {n}, caloriferul e oprit.', winClosedBtn: 'E inchis', winDemo: 'Deschide geamul (simulare)', winDemoP: 'Temperatura scade acum repede; dupa 1-3 minute geamul deschis e detectat.', winSet: 'Detecteaza geamurile deschise', winSetP: 'Daca temperatura scade brusc, caloriferul se opreste. Cand urca din nou, porneste la loc.', sens: 'Sensibilitate', sensO: { low: 'mica (scadere 1,2°)', mid: 'medie (0,8°)', high: 'mare (0,5°)' }, remind: 'Aminteste dupa (minute)', maxOff: 'Caloriferul porneste oricum dupa (minute)', adv: { mould: 'Risc de mucegai: umiditate {r}%. Aeriseste acum {m} minute, geamul larg deschis.', humid: 'Aer umed ({r}%). Aeriseste {m} minute.', shower: 'Dupa dus: aeriseste {m} minute, cu usa spre restul casei inchisa.', noVent: 'Umed ({r}%), dar afara aerul e acum si mai umed ({o} g/m³ fata de {i} g/m³ inauntru). Aerisitul nu ajuta acum; incearca mai tarziu sau incalzeste putin mai mult.', dry: 'Aer uscat ({r}%). Aeriseste doar scurt (3-5 minute) si nu supraincalzi.', cold: 'Sub 16°: peretii se racesc si pe locurile reci poate aparea mucegai. Tine minim 16-17°.', ok: 'Aerul e in regula ({r}%). Ajunge sa aerisesti de 2-3 ori pe zi cate {m} minute.' },
    ventGo: 'Aerisesc acum ({m} min)', ventOn: 'Aerisire: calorifer oprit pana la {t}', ventStop: 'Am terminat', stats: 'Statistica', rg: { day: 'Zi', week: 'Saptamana', month: 'Luna', year: 'An' },
    sHeat: 'Timp de incalzire', sAvg: 'Temperatura medie', sMinMax: 'Min / max', sHum: 'Umiditate medie', sHumid: 'peste 60% umiditate', sOut: 'Medie afara', h: 'ore', vsPrev: '{p} timp de incalzire fata de perioada dinainte', air: 'Aer si aerisire', place: 'Localitatea pentru vremea de afara', placeP: 'Pentru sfaturile de aerisire (aer umed afara, cat timp sa aerisesti). Se trimite doar la Open-Meteo.', find: 'Cauta', none2: 'Nicio localitate', remove: 'Sterge', outside: 'Afara', months: ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'], now: 'Acum', wall: 'Panou perete', chart: 'Ultimele 24 de ore', noLog: 'Inca nimic', err: 'Eroare', at: 'la',
  },
};
let lang = 'de'; let me = null; let S = null; let view = 'home'; let planAid = null; let planDay = null;
const t = (k, v = {}) => { const s = (L[lang] || L.de)[k] ?? L.de[k] ?? k; return typeof s === 'string' ? s.replace(/\{(\w+)\}/g, (_, x) => v[x]) : s; };
// next plan change on a tile: only a real change; another day gets its short weekday name ("So ab 07:30")
const nextTxt = (n, cur) => { if (!n || n.temp === cur) return ''; const d = Math.floor(n.min / 1440); const pre = d >= 1 ? t('days')[(new Date().getDay() + d) % 7] + ' ' : ''; return pre + t('from', { t: hhmm(n.min), v: tmp(n.temp) }); };
const hhmm = min => { min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); };
const tmp = v => v == null ? '--' : Number(v).toFixed(1).replace('.', lang === 'en' ? '.' : ',');
// common room names ("Sufragerie", "tado Birou") in the reader's language; names the user made up stay as they are
function trNames(o) { if (Array.isArray(o)) o.forEach(trNames); else if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (k === 'name' && typeof o[k] === 'string') o[k] = roomTr(o[k], lang); else if (typeof o[k] === 'object') trNames(o[k]); } }
async function api(p, body) {
  let r;
  try { r = await fetch(p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); }
  catch (e) { if (typeof netDown === 'function') netDown(true); throw e; }
  if (typeof netDown === 'function') netDown(r.status === 502 || r.status === 504 || (r.status >= 520 && r.status <= 530));
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && j.error === 'login') { me = null; boot(); throw Object.assign(new Error('login'), { code: 'login' }); }
  if (r.status === 403 && j.error === 'family') alert(t('famNo'));
  if (r.status === 409 && j.error === 'via') alert(t('viaNo'));
  if (!r.ok) throw Object.assign(new Error(j.error || r.status), { code: j.error });
  if (!body && window.roomTr && /^\/api\/(state|energy|weekly|log|stats|rooms|balance|health|sensors|doctor|care|plan|failsafe)/.test(p)) trNames(j);
  return j;
}
const I = {};   // icons: public/icons.js (Home's own set, loaded last)

function shell(inner) {
  const tabs = ['home', 'things', 'plan', 'energy', 'log', 'settings'].map(v => `<button data-v="${v}" class="${view === v ? 'on' : ''}" aria-label="${t(v)}">${I[v]}<span>${v === 'settings' ? t('setShort') : v === 'things' ? t('thShort') : t(v)}</span></button>`).join('');
  $('#app').innerHTML = `${S && S.demo ? `<div class="banner">${me && me.publicDemo ? t('demoBanner') + ' · <a href="/kaufen">' + t('aboutApp') + '</a> · <a href="https://github.com/jmv88/home-local" rel="noopener">GitHub</a>' : t('demo')}</div>` : ''}${S && S.readonly && !S.demo ? `<div class="banner">${t('readonly')}</div>` : ''}${inner}<nav class="tabs">${tabs}</nav>`;
}

function auth(first) {
  document.body.className = 'bg';
  $('#app').innerHTML = `<form class="card auth" id="auth">
    <div class="logo">${I.home}</div><h1>${first ? t('welcome') : 'Home'}</h1>${first ? `<p>${t('welcomeP')}</p>` : ''}
    <label>${t('name')}<input name="name" autocomplete="username" required maxlength="40"></label>
    <label>${t('pass')}<input name="pass" type="password" autocomplete="${first ? 'new-password' : 'current-password'}" required></label>
    ${first ? '' : `<label id="codel" hidden>${t('codeAsk')}<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label>`}
    <p class="err" id="aerr"></p><button class="btn primary">${first ? t('create') : t('login')}</button>
    ${first ? '' : `<div id="pkbox"></div><button type="button" class="btn wide" id="qgo">${t('qlBtn')}</button><button type="button" class="linkbtn" id="fgo">${t('fgLink')}</button>`}
    <div class="langs">${['de', 'en', 'ro'].map(l => `<button type="button" data-lang="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div></form>`;
  $('#auth').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api(first ? '/api/register' : '/api/login', { name: f.get('name'), pass: f.get('pass'), code: f.get('code') || undefined }); boot(); }
    catch (x) {
      if (x.code === 'code' || x.code === 'codeWrong') { const cl = $('#codel'); cl.hidden = false; cl.querySelector('input').required = true; cl.querySelector('input').focus(); $('#aerr').textContent = x.code === 'code' ? '' : t('codeWrong'); return; }
      $('#aerr').textContent = t(x.code === 'wait' ? 'wait' : x.code === 'pass8' ? 'pass8' : 'wrong');
    }
  };
  $('#app').querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; auth(first); });
  const fg = $('#fgo'); if (fg) fg.onclick = () => forgot($('#auth').name.value);
  const qg = $('#qgo'); if (qg) qg.onclick = () => qrLogin();
  if (!first && window.pkLoginButton) pkLoginButton($('#pkbox'), boot);
}
function qrcBind() {
    if ($('#qrscan')) $('#qrscan').onclick = () => scanQR(id => qrAsk({ id }), txt => (/#qr=([\w-]{20,60})$/.exec(String(txt)) || [])[1] || null);
    if ($('#qrc')) $('#qrc').onsubmit = e => { e.preventDefault(); const v = e.target.c.value.trim(); if (v) { qrAsk({ code: v }); e.target.reset(); } };
}
// QR login: this device shows a QR code and a short code, the phone where Home is logged in approves (owner 2026-12-13)
let qrTimer = null;
async function qrLogin() {
  clearTimeout(qrTimer);
  let j; try { j = await api('/api/qrlogin/start', {}); } catch (x) { $('#aerr') ? $('#aerr').textContent = t(x.code === 'wait' ? 'wait' : 'netDown') : 0; return; }
  $('#app').innerHTML = `<div class="card auth" id="qrl"><div class="logo">${I.home}</div><h1>${t('qlT')}</h1><p>${t('qlP')}</p>
    <div class="qrlog">${j.svg}</div><p class="muted">${t('qlCodeP')}</p><p class="qrcode">${esc(j.code)}</p>
    <p class="err" id="qerr"></p><button type="button" class="linkbtn" id="qback">${t('fgBack')}</button></div>`;
  $('#qback').onclick = () => { clearTimeout(qrTimer); auth(false); };
  const poll = async () => {
    if (!$('#qrl')) return;
    let r; try { r = await api(`/api/qrlogin/poll?id=${encodeURIComponent(j.id)}&s=${encodeURIComponent(j.secret)}`); } catch { r = { gone: true }; }
    if (r.ok) return boot();
    if (r.denied || r.expired || r.gone) { $('#qrl .qrlog').innerHTML = ''; $('#qerr').textContent = t(r.denied ? 'qlDenied' : 'qlExpired'); const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = t('qlAgain'); b.onclick = qrLogin; $('#qerr').after(b); return; }
    qrTimer = setTimeout(poll, 2000);
  };
  qrTimer = setTimeout(poll, 2000);
}
// the phone: a QR code was scanned (#qr=...) or a code typed in Settings -> ask before logging that device in
async function qrAsk(q) {
  let i; try { i = await api('/api/qrlogin/info', q); } catch (x) { alert(t(x.code === 'wait' ? 'wait' : 'qlGone')); return; }
  const c = openSheet(`<section><h2>${t('qlAskT')}</h2><p>${t('qlAskP', { d: esc(i.device), n: esc(me.user || '') })}</p><p class="${i.here ? 'muted' : 'err'}">${t(i.here ? 'qlHere' : 'qlElse')}</p>
    <div class="row2"><button class="btn" id="qno">${t('qlNo')}</button><button class="btn primary" id="qyes">${t('qlYes')}</button></div></section>`);
  const ans = async ok => { try { await api('/api/qrlogin/answer', { id: i.id, ok }); } catch {} closeSheet(); if (ok) alert(t('qlDone')); };
  c.querySelector('#qyes').onclick = () => ans(true); c.querySelector('#qno').onclick = () => ans(false);
}
// forgot password: code by push to the account's phones (or from the server log), then a new password
function forgot(name) {
  $('#app').innerHTML = `<form class="card auth" id="fg1"><div class="logo">${I.home}</div><h1>${t('fgT')}</h1><p>${t('fgP')}</p>
    <label>${t('name')}<input name="name" autocomplete="username" required maxlength="40" value="${esc(name || '')}"></label>
    <p class="err" id="ferr"></p><button class="btn primary">${t('fgSend')}</button><button type="button" class="linkbtn" id="fback">${t('fgBack')}</button></form>`;
  $('#fback').onclick = () => auth(false);
  $('#fg1').onsubmit = async e => {
    e.preventDefault(); const n = new FormData(e.target).get('name');
    try { await api('/api/forgot', { name: n }); } catch (x) { $('#ferr').textContent = t(x.code === 'wait' ? 'wait' : 'netDown'); return; }
    $('#app').innerHTML = `<form class="card auth" id="fg2"><div class="logo">${I.home}</div><h1>${t('fgT')}</h1><p>${t('fgSent')}</p>
      <label>${t('fgCode')}<input name="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="6"></label>
      <label>${t('fgNew')}<input name="pass" type="password" autocomplete="new-password" required minlength="8"></label>
      <p class="err" id="ferr"></p><button class="btn primary">${t('fgSave')}</button><button type="button" class="linkbtn" id="fback">${t('fgBack')}</button></form>`;
    $('#fback').onclick = () => auth(false);
    $('#fg2').onsubmit = async e2 => {
      e2.preventDefault(); const f = new FormData(e2.target);
      try { await api('/api/forgot/reset', { name: n, code: f.get('code'), pass: f.get('pass') }); boot(); }
      catch (x) { $('#ferr').textContent = t(x.code === 'pass8' ? 'pass8' : 'fgBad'); }
    };
  };
}

// HomeKit setup QR: "X-HM://" + 9 base36 chars + 4-char setup id; the low 27 bits are the 8-digit code
function hkCodeFromQR(txt) {
  const m = /^X-HM:\/\/([0-9A-Z]{9})([0-9A-Z]{4})?$/i.exec(String(txt || '').trim()); if (!m) { const d = String(txt || '').replace(/\D/g, ''); return d.length === 8 ? d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5) : null; }
  let v = 0n; for (const ch of m[1].toUpperCase()) v = v * 36n + BigInt(parseInt(ch, 36));
  const c = String(Number(v & 0x7FFFFFFn)).padStart(8, '0');
  return c.slice(0, 3) + '-' + c.slice(3, 5) + '-' + c.slice(5);
}
let qrLib = null;
const loadQR = () => qrLib || (qrLib = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = '/vendor/jsQR.js'; sc.onload = () => ok(window.jsQR); sc.onerror = no; document.head.appendChild(sc); }));
async function scanQR(onCode, parse = hkCodeFromQR) {
  const card = openSheet(`<h2>${t('qrT')}</h2><p class="muted">${t('qrP')}</p><div class="qrbox"><video playsinline muted></video><canvas hidden></canvas></div><p class="err" id="qrerr"></p><label class="btn" id="qrphoto">${t('qrPhoto')}<input type="file" accept="image/*" capture="environment" hidden></label>`);
  const video = card.querySelector('video'), canvas = card.querySelector('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  let stream = null, done = false;
  const stop = () => { done = true; if (stream) stream.getTracks().forEach(tr => tr.stop()); };
  const found = txt => { const c = parse(txt); if (!c) { card.querySelector('#qrerr').textContent = t('qrBad'); return false; } stop(); closeSheet(); onCode(c); return true; };
  const decode = async src => {
    if ('BarcodeDetector' in window) { try { const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(src); if (r[0]) return r[0].rawValue; } catch {} }
    const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height; if (!w) return null;
    const sc = Math.min(1, 900 / Math.max(w, h)); canvas.width = Math.round(w * sc); canvas.height = Math.round(h * sc);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    const jsQR = await loadQR(); const r = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height); return r ? r.data : null;
  };
  card.querySelector('#qrphoto input').onchange = async e => { const f = e.target.files[0]; if (!f) return; const img = new Image(); img.src = URL.createObjectURL(f); await img.decode(); const txt = await decode(img); if (!txt || !found(txt)) card.querySelector('#qrerr').textContent = t('qrBad'); };
  $('#sheet').querySelectorAll('[data-close]').forEach(x => x.addEventListener('click', stop));
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = stream; await video.play();
    const loop = async () => { if (done) return; const txt = await decode(video).catch(() => null); if (txt && found(txt)) return; setTimeout(loop, 250); };
    loop();
  } catch { card.querySelector('.qrbox').hidden = true; card.querySelector('#qrerr').textContent = t('qrNoCam'); }
}
async function zigbeeBox(el) {
  if (!el) return;
  let z; try { z = await api('/api/zigbee'); } catch { el.hidden = true; return; }
  if (!z.on) { el.innerHTML = `<h3>${t('zbT')}</h3><p class="muted">${t('zbOff')}</p>`; return; }
  const left = Math.max(0, Math.round((z.permitUntil - Date.now()) / 1000));
  el.innerHTML = `<h3>${t('zbT')}</h3><p class="muted">${z.connected ? t('zbOn', { n: z.devices }) : esc(z.error || t('zbConn'))}</p>
    ${z.devices ? `<ul class="zbl">${z.devices.map(d => `<li><b>${esc(d.name)}</b><small>${esc(d.model)}</small></li>`).join('')}</ul>` : ''}
    ${z.connected ? (left ? `<p class="ok">${t('zbJoin', { s: left })}</p>` : `<button class="btn primary" id="zbp">${t('zbAdd')}</button>`) : ''}<p class="hint">${t('zbHint')}</p>`;
  const b = el.querySelector('#zbp'); if (b) b.onclick = async () => { await api('/api/zigbee/permit', {}); zigbeeBox(el); };
  if (left) setTimeout(() => { if (document.body.contains(el)) zigbeeBox(el); }, 5000);
}
async function setup() {
  document.body.className = 'bg';
  try { const th = await api('/api/things'); if (th.admin && !th.setup && !th.things.length && !(th.hk || []).length && !(th.ext || []).length && !(me && me.publicDemo)) { view = 'things'; return thingsView(); } } catch { }   // brand-new Home: the questions first
  if (me && me.hosted) {   // Home without installation: no home network here; the FRITZ!Box via MyFRITZ!, the rest under Devices
    shell(`<header class="top"><div><h1>${t('hostSetupT')}</h1><p>${t('hostSetupP')}</p></div></header><section class="card" id="fz"></section><p class="foot">${t('setupLater')}</p>`);
    bindTabs(); fritzBox($('#fz'), async () => boot()); return;
  }
  shell(`<header class="top"><div><h1>${t('setupT')}</h1><p>${t('setupP')}</p></div></header>
    ${me && !me.publicDemo ? `<p class="card muted gsdemo">${t('gsDemo')} <a href="https://demo-heizung.jurma.site/" target="_blank" rel="noopener">${t('gsDemoL')}</a></p>` : ''}
    <section class="card setup"><h3>${t('hkT')}</h3><p class="muted">${t('hkP')}</p><button class="btn primary" id="find">${t('search')}</button><div id="found"></div><p class="err" id="serr"></p></section>
    <section class="card" id="zb"></section>${S && S.paired ? '' : `<p class="foot">${t('setupLater')}</p>`}`);
  zigbeeBox($('#zb'));
  $('#find').onclick = async () => {
    $('#found').innerHTML = `<p class="muted">${t('searching')}</p>`; $('#serr').textContent = '';
    try {
      const { devices } = await api('/api/setup/discover');
      const thermo = devices.filter(d => d.category === 2 || d.category === 9 || /tado|^IB|netatmo|ecobee|eve thermo/i.test(d.name + ' ' + d.model));
      const list = thermo.length ? thermo : devices;
      if (!list.length) { $('#found').innerHTML = `<p>${t('none')}</p>`; return; }
      $('#found').innerHTML = list.map(d => `<form class="dev" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><small>${esc(d.model || '')} · ${esc(d.id)}</small>
        ${d.paired ? `<p class="warn">${esc(d.name)} ${t('alreadyPaired')}</p>` : `<label>${t('code')}<input name="pin" inputmode="numeric" autocomplete="off" placeholder="123-45-678" required pattern="\\d{3}-?\\d{2}-?\\d{3}"></label><div class="row2"><button type="button" class="btn" data-qr>${t('qrBtn')}</button><button class="btn primary">${t('connect')}</button></div>`}</form>`).join('');
      $('#found').querySelectorAll('[data-qr]').forEach(b => b.onclick = () => scanQR(code => { const f = b.closest('form'); f.querySelector('[name=pin]').value = code; f.requestSubmit(); }));
      $('#found').querySelectorAll('form').forEach(f => f.onsubmit = async e => {
        e.preventDefault(); $('#serr').textContent = ''; const b = f.querySelector('button:not([data-qr])'); b.disabled = true; b.textContent = t('pairing');
        try { await api('/api/setup/pair', { id: f.dataset.id, pin: new FormData(f).get('pin') }); boot(); }
        catch (x) { $('#serr').textContent = t('err') + ': ' + x.message; b.disabled = false; b.textContent = t('connect'); }
      });
    } catch (x) { $('#serr').textContent = t('err') + ': ' + x.message; }
  };
  bindTabs();
}

// small state icons on a room tile: window open (blue; pale with a question mark = the room cooled fast, window or door) and battery
const battIcon = z => { const low = z.batteryLow || z.batt === 'low'; if (!low && z.batt !== 'ok') return '';
  const w = z.battery != null ? Math.max(1.5, Math.min(1, z.battery / 100) * 14) : low ? 3 : 14;
  return `<span class="ti ${low ? 'low' : 'ok'}" role="img" aria-label="${esc(battTxt(z))}" title="${esc(battTxt(z))}"><svg viewBox="0 0 24 24"><rect x="1.5" y="7" width="18" height="10" rx="2.6" class="tl"/><path d="M21 10.3v3.4c.9-.2 1.5-.9 1.5-1.7s-.6-1.5-1.5-1.7z" class="tf"/><rect x="3.5" y="9" width="${w}" height="6" rx="1.2" class="tf"/></svg></span>`; };
const openTxt = z => t(z.open.state === 'open' ? 'winTile' : 'winMaybe');
const openIcon = z => !z.open ? '' : `<span class="ti win ${z.open.state === 'open' ? '' : 'maybe'}" role="img" aria-label="${esc(openTxt(z))}" title="${esc(openTxt(z))}"><svg viewBox="0 0 24 24"><path d="M4 3.5h16v17H4z" class="tl"/><path d="M4 3.5l9 3.2v17L4 20.5z" class="tf"/></svg>${z.open.state === 'open' ? '' : '<i>?</i>'}</span>`;

function zoneTile(z) {
  const hot = z.heating; const on = !z.off;
  let sub = z.off ? t('off') : `${t('set')} ${tmp(z.target)}°`;
  let line = '';
  if (z.fail) line = t('failTile');
  else if (z.stuck) line = t('stuckTile');
  else if (z.boost) line = t('boostOn', { t: new Date(z.boost.until).toTimeString().slice(0, 5) });
  else if (z.window) line = z.window.heatingBack ? t('winTileBack') : t('winTile');
  else if (z.open) line = openTxt(z);
  else if (z.override) line = t(z.override.src === 'outside' ? 'outTile' : 'until', { t: new Date(z.override.until).toTimeString().slice(0, 5) });
  else if (z.plan && z.plan.why !== 'plan') line = t('why')[z.plan.why] || t('why2')[z.plan.why];
  else if (z.plan && nextTxt(z.plan.next, z.plan.temp)) line = nextTxt(z.plan.next, z.plan.temp);
  else if (!z.sched) line = t('schedOff');
  return `<button class="acc ${on ? 'on' : ''} ${z.window || z.open ? 'winopen' : ''}" data-aid="${z.aid}">
    ${ring(z)}
    <span class="acc-t"><b>${esc(z.name)}</b>${z.members && z.members.length > 1 ? `<small class="nrad">${t('moreRads', { n: z.members.length })}</small>` : ''}<small>${hot ? `<em class="hchip">${t('heating')}</em> ` : ''}${sub}</small>${line ? `<small class="line">${esc(line)}</small>` : ''}</span>
    <span class="tis">${openIcon(z)}${battIcon(z)}</span></button>`;
}

function home() {
  document.body.className = 'bg';
  const z = S.zones; const away = S.away && (!S.away.until || Date.now() < S.away.until);
  const avg = z.filter(x => x.temp != null); const heatingN = z.filter(x => x.heating).length;
  const d = new Date();
  const stale = !S.ok;
  const batt = z.filter(x => x.batteryLow);
  const helpTipHtml = localStorage.getItem('tl_helpseen') ? '' : `<div class="alert soft tip"><b>${t('helpTip')}</b><div class="row2"><button class="btn small primary" id="hopen">${t('helpOpen')}</button><button class="btn small" id="hhide">${t('dismiss')}</button></div></div>`;
  shell(`${heroCard(z, avg, heatingN, away, d)}
    ${stale ? `<div class="alert"><b>${t('noLive')}</b><small>${t('noLiveP')}</small></div>` : ''}
    ${z.filter(x => x.window).map(x => `<div class="alert win ${x.window.forgotten ? 'big' : ''}"><b>${esc(x.window.forgotten ? t('winAlert', { n: x.name, m: x.window.minutes }) : t('winAlertNew', { n: x.name }))}</b><button class="btn small" data-winok="${esc(x.aid)}">${t('winClosedBtn')}</button></div>`).join('')}
    ${batt.map(x => `<div class="alert soft"><b>${t('battery')}: ${esc(x.name)}</b></div>`).join('')}
    <section class="card gs" id="gs" hidden></section>
    <section class="card hc" id="hc" hidden></section>
    <section class="card lc" id="lc" hidden></section>
    ${homeBlocks({ favs: '<section class="favs" id="favs" hidden></section>', rooms: `<div class="hrow"><h2 class="h">${t('rooms')}</h2><span class="hacts">${!me.publicDemo && S.role !== 'family' ? `<button class="lnk" id="radd">+ ${t('radShort')}</button>` : ''}<button class="lnk" id="redit">${t('edit')}</button></span></div><div class="accs">${z.map(zoneTile).join('')}</div>
    ${z.map(x => adviceBox(x, true)).join('') ? `<div class="advs">${z.map(x => adviceBox(x, true)).join('')}</div>` : ''}`, scenes: `<div class="scenes"><button class="scene ${away || (S.presence && S.presence.state !== 'home') ? '' : 'on'}" data-away="0"><span class="acc-ic">${I.home}</span><b>${S.presence && S.presence.state !== 'home' ? (S.presence.state === 'vacation' ? t('vacMode') : t('nobody')) : t('home2')}</b>${S.presence ? `<small>${S.presence.state === 'home' ? esc(t('homeWho', { u: (S.presence.who || []).map(n => window.casaName ? casaName(n, lang) : n).join(', ') || '-' })) : t('since', { t: new Date(S.presence.since).toTimeString().slice(0, 5) })}</small>` : ''}</button>
      <button class="scene ${away ? 'on' : ''}" data-away="1"><span class="acc-ic">${I.leaf}</span><b>${t('away')}</b>${away ? `<small>${S.away.via ? (S.away.temp ? t('awayViaOn', { t: tmp(S.away.temp) }) : '') : t('awayP', { t: tmp(S.away.temp) })}</small>` : ''}</button>
      ${window.pauseScene && !me.publicDemo ? pauseScene() : ''}
      ${window.voiceScene && !me.publicDemo ? voiceScene() : ''}
      ${S.dayProfile && !me.publicDemo && S.role !== 'family' ? `<button class="scene wide ${S.dayProfile.home ? 'on' : ''}" data-dayhome="${S.dayProfile.home ? 0 : 1}"><span class="acc-ic">${I.plan}</span><b>${t('dhT')}</b><small>${S.dayProfile.home ? t('dhOn') : S.dayProfile.feiertag ? t('dhFt', { n: esc(S.dayProfile.feiertag) }) : S.dayProfile.today === 'weekend' ? t('dhWe') : t('dhP')}</small></button>` : ''}</div>${S.demo && S.presence ? `<div class="row2 simrow"><button class="btn small" data-sim="${S.presence.state === 'home' ? 1 : 0}">${S.presence.state === 'home' ? t('simGo') : t('simBack')}</button></div>` : ''}`, week: '<section class="card week" id="wk"></section>' })}
    ${helpTipHtml}
    <p class="foot"><button class="lnk" id="hlay">${t('hlEdit')}</button></p>
    <p class="foot">Home · ${S.at ? new Date(S.at).toTimeString().slice(0, 5) : ''}</p>`);
  bindTabs();
  $('#app').querySelectorAll('[data-aid]').forEach(b => b.onclick = () => room(b.dataset.aid));
  bindVent($('#app'), refresh);
  bindWin($('#app'), refresh);
  $('#app').querySelectorAll('[data-sim]').forEach(b => b.onclick = () => { b.disabled = true; api('/api/demo-presence', { gone: b.dataset.sim === '1' }).then(() => setTimeout(refresh, 1800)); });
  const ho = $('#hopen'); if (ho) { ho.onclick = () => openHelp('home'); $('#hhide').onclick = () => { localStorage.setItem('tl_helpseen', '1'); home(); }; }
  weekCard($('#wk')); healthCard($('#hc')); if (window.startCard) startCard($('#gs')); learnCard($('#lc'));
  if (window.homeAfter) homeAfter();
  $('#redit').onclick = () => { view = 'rooms'; render(); scrollTo(0, 0); };
  const ra = $('#radd'); if (ra) ra.onclick = () => { addState = { step: 1, kind: null, known: (S.devices || []).map(d => d.aid) }; view = 'add'; render(); scrollTo(0, 0); };
  $('#towall').onclick = () => { location.hash = 'wand'; view = 'wall'; render(); };
  $('#app').querySelectorAll('[data-dayhome]').forEach(b => b.onclick = () => api('/api/day-home', { on: b.dataset.dayhome === '1' }).then(refresh));
  if (window.pauseBind) pauseBind($('#app'));
  if (window.voiceBind) voiceBind($('#app'));
  $('#app').querySelectorAll('[data-away]').forEach(b => b.onclick = () => b.dataset.away === '1' ? awaySheet() : api('/api/away', { on: false }).then(refresh));
}

function advText(a) { return t('adv')[a.code].replace('{r}', a.rh).replace('{m}', a.minutes).replace('{o}', tmp(a.outAH)).replace('{i}', tmp(a.inAH)); }
function adviceBox(z, compact) {
  if (z.vent && z.vent.pause && compact) return '';   // home page: the heating pause scene shows it once for all rooms
  if (z.vent && z.vent.pause) return `<div class="adv vent"><b>${esc(compact ? z.name + ': ' : '')}${t('psOn', { t: new Date(z.vent.until).toTimeString().slice(0, 5) })}</b><button class="btn small" data-psstop="${esc(z.aid)}">${t('psStop')}</button></div>`;
  if (z.vent && z.vent.guard) return `<div class="adv vent"><b>${esc(compact ? z.name + ': ' : '')}${t('gdOn', { t: new Date(z.vent.until).toTimeString().slice(0, 5) })}</b><button class="btn small" data-vstop="${esc(z.aid)}">${t('gdStop')}</button></div>`;
  if (z.vent) return `<div class="adv vent"><b>${esc(compact ? z.name + ': ' : '')}${t('ventOn', { t: new Date(z.vent.until).toTimeString().slice(0, 5) })}</b><button class="btn small" data-vstop="${esc(z.aid)}">${t('ventStop')}</button></div>`;
  if (z.window) return '';   // the window is open already: no airing tips
  const a = (z.advice || []).filter(x => !compact || x.level === 'high' || x.level === 'mid');
  return a.map(x => `<div class="adv ${x.level}"><span>${compact ? `<b>${esc(z.name)}:</b> ` : ''}${esc(advText(x))}</span>${['mould', 'humid', 'shower'].includes(x.code) ? `<button class="btn small primary" data-vent="${esc(z.aid)}" data-min="${x.minutes}">${t('ventGo', { m: x.minutes })}</button>` : ''}</div>`).join('');
}
function bindVent(root, after) {
  root.querySelectorAll('[data-vent]').forEach(b => b.onclick = e => { e.stopPropagation(); api('/api/vent', { aid: b.dataset.vent, minutes: Number(b.dataset.min) }).then(after); });
  root.querySelectorAll('[data-vstop]').forEach(b => b.onclick = e => { e.stopPropagation(); api('/api/vent', { aid: b.dataset.vstop, stop: true }).then(() => setTimeout(after, 1600)); });
}
function bindWin(root, after) {
  root.querySelectorAll('[data-winok]').forEach(b => b.onclick = e => { e.stopPropagation(); api('/api/window', { aid: b.dataset.winok, closed: true }).then(() => setTimeout(after, 1600)); });
  root.querySelectorAll('[data-winsim]').forEach(b => b.onclick = e => { e.stopPropagation(); api('/api/demo-window', { aid: b.dataset.winsim }).then(() => { b.disabled = true; b.textContent = t('winDemoP'); }); });
}
function bucketLabel(at, kind) {
  const d = new Date(at);
  if (kind === 'hour') return String(d.getHours()).padStart(2, '0');
  if (kind === 'day') return d.getDate() + '.';
  return t('months')[d.getMonth()];
}
function statsChart(r) {
  const B = r.buckets; if (!B.length) return '';
  const W = 340, H = 130, pad = 22, n = B.length, bw = (W - pad) / n;
  const maxH = Math.max(0.5, ...B.map(b => b.heatH || 0));
  const ts = B.filter(b => b.avgT != null).map(b => b.avgT); const lo = Math.floor(Math.min(...ts, 18) - 0.5), hi = Math.ceil(Math.max(...ts, 21) + 0.5);
  const yT = v => H - 8 - ((v - lo) / (hi - lo)) * (H - 20), yHum = v => H - 8 - (v / 100) * (H - 20);
  const xc = i => pad + i * bw + bw / 2;
  const bars = B.map((b, i) => b.heatH ? `<rect x="${(pad + i * bw + bw * 0.15).toFixed(1)}" width="${(bw * 0.7).toFixed(1)}" y="${(H - 8 - (b.heatH / maxH) * (H - 30)).toFixed(1)}" height="${((b.heatH / maxH) * (H - 30)).toFixed(1)}" rx="2" class="hbar"><title>${b.heatH} ${t('h')}</title></rect>` : '').join('');
  const path = (k, y) => { let d = '', on = false; B.forEach((b, i) => { if (b[k] == null) { on = false; return; } d += (on ? 'L' : 'M') + xc(i).toFixed(1) + ' ' + y(b[k]).toFixed(1) + ' '; on = true; }); return d; };
  const every = Math.ceil(n / 8);
  const labels = B.map((b, i) => i % every === 0 ? `<text x="${xc(i).toFixed(1)}" y="${H + 6}" class="ax" text-anchor="middle">${bucketLabel(b.at, r.bucket)}</text>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H + 10}" class="svgc stats"><text x="0" y="12" class="ax">${hi}°</text><text x="0" y="${H - 8}" class="ax">${lo}°</text>${bars}<path d="${path('avgH', yHum)}" class="hl"/><path d="${path('avgT', yT)}" class="cl"/>${labels}</svg>
    <div class="legend"><span class="lg-h">${t('sHeat')}</span><span class="lg-t">${t('sAvg')}</span><span class="lg-u">${t('sHum')}</span></div>`;
}
async function loadStats(el, aid, range) {
  el.querySelectorAll('[data-rg]').forEach(b => b.classList.toggle('on', b.dataset.rg === range));
  const r = await api(`/api/stats?aid=${encodeURIComponent(aid)}&range=${range}`);
  const s = r.sum;
  const pct = r.prev && r.prev.heatH > 0 ? Math.round((s.heatH - r.prev.heatH) / r.prev.heatH * 100) : null;
  el.querySelector('.stbody').innerHTML = statsChart(r) + `<div class="kpis">
    <div><small>${t('sHeat')}</small><b>${tmp(s.heatH)} ${t('h')}</b></div>
    <div><small>${t('sAvg')}</small><b>${tmp(s.avgT)}°</b></div>
    <div><small>${t('sMinMax')}</small><b>${tmp(s.minT)}° / ${tmp(s.maxT)}°</b></div>
    <div><small>${t('sHum')}</small><b>${s.avgH ?? '--'}%</b></div>
    <div><small>${t('sHumid')}</small><b>${tmp(s.humidH)} ${t('h')}</b></div>
    ${r.outAvg != null ? `<div><small>${t('sOut')}</small><b>${tmp(r.outAvg)}°</b></div>` : ''}</div>
    ${pct != null ? `<p class="muted cmp ${pct > 0 ? 'up' : 'down'}">${t('vsPrev', { p: (pct > 0 ? '+' : '') + pct + '%' })}</p>` : ''}`;
}

// wall display: every thermostat big and readable, for a tablet on the wall (/#wand)
// wall display: keep the screen on (Wake Lock API) and the clock running
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wakeLock && !document.hidden) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch {} }
function releaseWake() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'wall') keepAwake(); });
setInterval(() => { const c = document.getElementById('wclock'); if (c) c.textContent = new Date().toTimeString().slice(0, 5); }, 10000);
function wall() {
  document.body.className = 'bg wallmode';
  const d = new Date(); const z = S.zones;
  $('#app').innerHTML = `<header class="wtop"><b id="wclock">${d.toTimeString().slice(0, 5)}</b><span>${t('days')[d.getDay()]}, ${d.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { day: 'numeric', month: 'long' })}</span>
      ${S.outdoor ? `<span class="wout">${t('outside')} ${tmp(S.outdoor.temp)}° · ${Math.round(S.outdoor.hum)}%</span>` : ''}${!S.ok ? `<em>${t('noLive')}</em>` : ''}<button class="wexit" id="wx">${t('home')}</button></header>
    <div class="wgrid">${z.map(x => `<div class="wt ${x.heating ? 'hot' : ''} ${x.off ? 'off' : ''}">
      <div class="wn">${esc(x.name)}${x.batteryLow ? ` <span class="wb">${I.batt}</span>` : ''}</div>
      <div class="wv">${tmp(x.temp)}<small>°</small></div>
      <div class="ws"><span>${x.off ? t('off') : t('set') + ' ' + tmp(x.target) + '°'}</span>${x.humidity != null ? `<span>${Math.round(x.humidity)}%</span>` : ''}</div>
      ${x.window ? `<div class="wa win">${esc(x.window.forgotten ? t('winAlert', { n: x.name, m: x.window.minutes }) : t('winTile'))}</div>` : x.open ? `<div class="wa win">${esc(openTxt(x))}</div>` : ''}
      ${(x.advice || []).some(a => a.level === 'high' || a.level === 'mid') ? `<div class="wa">${esc(advText(x.advice.find(a => a.level === 'high' || a.level === 'mid')))}</div>` : ''}
      <div class="wl">${x.heating ? t('heating') : x.override ? t(x.override.src === 'outside' ? 'outTile' : 'until', { t: new Date(x.override.until).toTimeString().slice(0, 5) }) : x.plan && nextTxt(x.plan.next, x.plan.temp) ? nextTxt(x.plan.next, x.plan.temp) : '&nbsp;'}</div></div>`).join('')}</div>`;
  $('#wx').onclick = () => { location.hash = ''; view = 'home'; releaseWake(); render(); };
  keepAwake();
}

function closeSheet() { $('#sheet').hidden = true; document.body.classList.remove('locked'); }
// take the schedule over from the tado app once: approve at tado, pick which tado zone goes to which room
async function tadoImportSheet() {
  const c = openSheet(`<h2>${t('tdiBtn')}</h2><p class="muted">${t('tdiHow')}</p><p class="err" id="tderr"></p><div id="tdbox"><button class="btn primary" id="tdgo">${t('tdiStart')}</button></div>`);
  const err = m => { c.querySelector('#tderr').textContent = m; }, box = c.querySelector('#tdbox');
  c.querySelector('#tdgo').onclick = async () => {
    let r; try { r = await api('/api/tado-import', { step: 'start' }); } catch (x) { return err(t(x.code === 'demo' ? 'tdiDemo' : 'tdiErr')); }
    box.innerHTML = `<p>${t('tdiCode', { c: esc(r.code) })}</p><a class="btn primary" href="${esc(r.uri)}" target="_blank" rel="noopener">${t('tdiOpen')}</a><p class="muted">${t('tdiWait')}</p>`;
    const t0 = Date.now();
    while (!$('#sheet').hidden && c.contains(box) && Date.now() - t0 < 6 * 60000) {
      await new Promise(f => setTimeout(f, 5000));
      let q; try { q = await api('/api/tado-import', { step: 'poll' }); } catch (x) { return err(x.code === 'expired' ? t('tdiExp') : t('tdiErr')); }
      if (q.state !== 'ok') continue;
      return importPick(box, q, '/api/tado-import', err);
    }
  };
}
// the rooms read from another app (tado, Netatmo): show each one's times, pick the Home room, save
function importPick(box, q, url, err, app = 'tado') {
      const hm = r2 => r2.map(x => `${hhmm(x.min)} ${tmp(x.temp)}°`).join(', ');
      if (!q.zones.length) { box.innerHTML = `<p>${t('tdiNoRooms')}</p>`; return; }
      box.innerHTML = q.zones.map((z, i) => `<div class="card"><b>${esc(z.name)}</b>${z.error || z.tooMany ? `<p class="muted">${t('tdiSkip')}</p>` : `
        <p class="muted small13">${t('work')}: ${hm(z.work)}<br>${t('weekend')}: ${hm(z.weekend)}</p>${z.sundayDiffers ? `<p class="muted small13">${t('tdiSun', { a: app })}</p>` : ''}${z.weekDiffers ? `<p class="muted small13">${t('tdiWeek', { a: app })}</p>` : ''}
        <label>${t('tdiTo')}<select data-tz="${i}"><option value="">${t('tdiNone')}</option>${q.rooms.map(r2 => `<option value="${esc(r2.aid)}" ${r2.aid === z.match ? 'selected' : ''}>${esc(r2.name)}</option>`).join('')}</select></label>`}</div>`).join('') + `<button class="btn primary" id="tdap">${t('tdiApply')}</button>`;
      box.querySelector('#tdap').onclick = async () => {
        const items = [...box.querySelectorAll('[data-tz]')].filter(x => x.value).map(x => ({ name: q.zones[Number(x.dataset.tz)].name, aid: x.value }));
        try { const a = await api(url, { step: 'apply', items }); box.innerHTML = `<p><b>${t(a.n === 1 ? 'tdiDone1' : 'tdiDone', { n: a.n })}</b></p><p class="muted">${t('tdiDoneP')}</p>`; plan(); } catch (x) { err(t(x.code === 'expired' ? 'tdiExp' : 'tdiErr')); }
      };
}
function openSheet(html) { const s = $('#sheet'); document.body.classList.add('locked'); s.querySelector('.sheet-card').innerHTML = `<button class="x" data-close aria-label="close">&times;</button>` + html; s.hidden = false; s.querySelectorAll('[data-close]').forEach(x => x.onclick = closeSheet); return s.querySelector('.sheet-card'); }

function awaySheet() {
  if (S.awayVia) {   // the house engine: same as its Plec button
    const c = openSheet(`<h2>${t('away')}</h2><p class="muted">${t('awayViaP')}</p><p class="err" id="awerr"></p><button class="btn primary" id="awgo">${t('awayOn')}</button>`);
    c.querySelector('#awgo').onclick = async ev => { ev.target.disabled = true; try { await api('/api/away', { on: true }); closeSheet(); refresh(); } catch (x) { c.querySelector('#awerr').textContent = x.message; ev.target.disabled = false; } };
    return;
  }
  const c = openSheet(`<h2>${t('away')}</h2><label>°C<input id="awt" type="number" min="5" max="21" step="0.5" value="17"></label>
    <label>${t('awayUntil')}<input id="awu" type="date"></label><button class="btn primary" id="awgo">${t('awayOn')}</button>`);
  c.querySelector('#awgo').onclick = async () => {
    const u = c.querySelector('#awu').value; const until = u ? new Date(u + 'T00:00').getTime() : null;   // away ends at the start of the return day; the schedule takes over from there
    await api('/api/away', { on: true, temp: Number(c.querySelector('#awt').value), until }); closeSheet(); refresh();
  };
}

async function room(aid) {
  const z = S.zones.find(x => x.aid === aid); if (!z) return;
  const c = openSheet(`<input class="rname" id="rn" value="${esc(z.name)}" maxlength="40" aria-label="${t('name')}">
    <div class="big"><div><small>${t('now')}</small><b>${tmp(z.temp)}°</b><small${z.humidity != null ? ' data-hum class="hu-link"' : ''}>${z.humidity != null ? t('hum') + ' ' + Math.round(z.humidity) + '%' : ''}</small></div>
      <div class="dial"><button data-d="-0.5" aria-label="minus">&minus;</button><output id="tg">${tmp(z.target)}°</output><button data-d="0.5" aria-label="plus">+</button></div></div>
    ${z.fail ? `<div class="alert"><b>${t('failRoom')}</b></div>` : ''}${z.stuck ? `<div class="alert"><b>${t('stuckRoom')}</b></div>` : ''}
    ${z.sensor ? `<p class="muted">${t('sensFrom', { n: esc(z.sensor), t: tmp(z.trvTemp) })}</p>` : ''}
    <div class="row2 qacts">${z.boost ? `<button class="btn" id="bstop">${t('boostOn', { t: new Date(z.boost.until).toTimeString().slice(0, 5) })} · ${t('stop')}</button>` : `<button class="btn" id="boost">${t('boostBtn', { t: S.boostMin || 30 })}</button>`}${window.pauseSheet && !(z.vent && z.vent.pause) ? `<button class="btn" data-psroom="${esc(z.aid)}">${t('psBtn')}</button>` : ''}</div>
    ${z.override ? `<p class="${z.override.src === 'outside' ? 'alert' : 'muted'}">${z.override.src === 'outside' ? t('outSheet', { a: new Date(z.override.at).toTimeString().slice(0, 5), p: z.override.prev != null ? tmp(z.override.prev) : '?', v: z.override.temp != null ? tmp(z.override.temp) : tmp(z.target), t: new Date(z.override.until).toTimeString().slice(0, 5) }) : t('until', { t: new Date(z.override.until).toTimeString().slice(0, 5) })}</p><button class="btn" id="resume">${t('resume')}</button>` : ''}
    <label class="sw"><input type="checkbox" id="sch" ${z.sched ? 'checked' : ''}><span><b>${t('useSched')}</b><small>${t('useSchedP')}</small></span></label>
    ${z.sched ? `<button class="btn" id="toplan">${t('plan')}</button>` : ''}
    <p class="muted">${t('rate', { r: tmp(z.rate) })}</p>
    ${z.open && !z.window ? `<p class="alert win" id="ropen">${esc(t(z.open.state === 'open' ? 'winTile' : 'winMaybeP', { a: new Date(z.open.since).toTimeString().slice(0, 5) }))}</p>` : ''}
    ${z.members && z.members.length > 1 ? '' : `<p class="${z.batteryLow ? 'alert' : 'muted'}" id="rbat">${battTxt(z)}</p>`}
    ${z.members && z.members.length > 1 ? `<h3>${t('radiators')}</h3><ul class="mlist">${z.members.map(m => `<li><span>${esc(m.name)} · ${battTxt(m)}</span><b>${tmp(m.temp)}°</b><small>${m.heating ? t('heating') : ''}</small></li>`).join('')}</ul>` : ''}<button class="lnk" id="rmgr">${t('manage')}</button>
    ${S.role !== 'family' ? `<details class="devr" id="sensd"><summary>${t('sensT')}</summary><div class="drb"></div></details>` : ''}
    ${S.role !== 'family' ? `<details class="devr" id="limd"><summary>${t('limT')}</summary><div class="drb"></div></details>` : ''}
    ${S.role !== 'family' ? `<details class="devr" id="devr"><summary>${t('drT')}</summary><div class="drb"></div></details>` : ''}
    ${z.window ? `<div class="alert win"><b>${esc(z.window.forgotten ? t('winAlert', { n: z.name, m: z.window.minutes }) : t('winAlertNew', { n: z.name }))}</b><button class="btn small" data-winok="${esc(z.aid)}">${t('winClosedBtn')}</button></div>` : ''}
    <h3>${t('air')}</h3><div id="advb">${adviceBox(z)}</div>${S.demo && !z.window ? `<button class="btn small" data-winsim="${esc(z.aid)}">${t('winDemo')}</button>` : ''}
    <h3>${t('stats')}</h3><div class="stats-box" id="stb"><div class="seg">${['day', 'week', 'month', 'year'].map(r => `<button data-rg="${r}">${t('rg')[r]}</button>`).join('')}</div><div class="stbody"></div></div>`);
  c.querySelector('#rn').onchange = e => { const v = e.target.value.trim(); if (v) api('/api/rooms', { op: 'rename', id: z.roomId, name: v }).then(refresh); };
  devRuleBox(c.querySelector('#devr'), z); limitsBox(c.querySelector('#limd'), z); sensorBox(c.querySelector('#sensd'), z);
  if (window.pauseBind) pauseBind(c, () => refresh().then(() => room(aid)));
  const bo = c.querySelector('#boost'); if (bo) bo.onclick = () => api('/api/boost', { aid }).then(() => refresh().then(() => room(aid))).catch(e => alert(t(e.code === 'readonly' ? 'roNo' : 'err') + (e.code === 'readonly' ? '' : ': ' + e.message)));
  const bs = c.querySelector('#bstop'); if (bs) bs.onclick = () => api('/api/boost', { aid, stop: true }).then(() => setTimeout(() => refresh().then(() => room(aid)), 1600));
  const mg = c.querySelector('#rmgr'); if (mg) mg.onclick = () => { closeSheet(); view = 'rooms'; render(); scrollTo(0, 0); };
  let target = z.target ?? 21; let timer;
  c.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
    target = Math.max(z.limits && z.limits.min || 5, Math.min(z.limits && z.limits.max || 25, target + Number(b.dataset.d))); c.querySelector('#tg').textContent = tmp(target) + '°';
    clearTimeout(timer); timer = setTimeout(() => api('/api/set', { aid, target }).then(refresh).catch(e => alert(t('err') + ': ' + e.message)), 900);
  });
  const r = c.querySelector('#resume'); if (r) r.onclick = () => api('/api/resume', { aid }).then(() => { closeSheet(); refresh(); });
  c.querySelector('#sch').onchange = e => api('/api/zone', { aid, sched: e.target.checked }).then(() => { refresh().then(() => room(aid)); });
  const tp = c.querySelector('#toplan'); if (tp) tp.onclick = () => { closeSheet(); planAid = aid; view = 'plan'; render(); };
  bindVent(c, () => refresh().then(() => room(aid)));
  bindWin(c, () => refresh().then(() => room(aid)));
  const stb = c.querySelector('#stb'); stb.querySelectorAll('[data-rg]').forEach(b => b.onclick = () => loadStats(stb, aid, b.dataset.rg));
  loadStats(stb, aid, 'day');
}

function chart(rows) {
  if (rows.length < 2) return `<p class="muted">--</p>`;
  const W = 320, H = 110, t0 = rows[0].at, t1 = rows[rows.length - 1].at;
  const vals = rows.flatMap(r => [r.temp, r.target]).filter(v => v != null); const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.5);
  const x = at => ((at - t0) / Math.max(1, t1 - t0)) * W, y = v => H - ((v - lo) / Math.max(0.1, hi - lo)) * H;
  const line = k => rows.filter(r => r[k] != null).map((r, i) => (i ? 'L' : 'M') + x(r.at).toFixed(1) + ' ' + y(r[k]).toFixed(1)).join(' ');
  const heat = rows.map((r, i) => r.heating && rows[i + 1] ? `<rect x="${x(r.at).toFixed(1)}" y="${H - 6}" width="${Math.max(1, x(rows[i + 1].at) - x(r.at)).toFixed(1)}" height="6" class="hb"/>` : '').join('');
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="svgc"><text x="0" y="10" class="ax">${hi}°</text><text x="0" y="${H}" class="ax">${lo}°</text>${heat}<path d="${line('target')}" class="tl"/><path d="${line('temp')}" class="cl"/>
    <text x="${W}" y="${H + 13}" class="ax" text-anchor="end">${new Date(t1).toTimeString().slice(0, 5)}</text><text x="20" y="${H + 13}" class="ax">${new Date(t0).toTimeString().slice(0, 5)}</text></svg>`;
}

async function plan() {
  document.body.className = 'bg';
  const zones = S.zones; if (!zones.length) { shell(`<p class="card">--</p>`); return bindTabs(); }
  if (!zones.some(z => z.aid === planAid)) planAid = zones[0].aid;
  const p = await api('/api/plan?aid=' + encodeURIComponent(planAid));
  const z = zones.find(x => x.aid === planAid);
  const wk = (p.weekendDays || [0, 6]).map(Number), dset = day => [1, 2, 3, 4, 5, 6, 0].filter(d => (day === 'weekend') === wk.includes(d));
  const dlab = day => { const l = dset(day), D = t('days'); if (!l.length) return ''; const ord = [1, 2, 3, 4, 5, 6, 0], run = l.length > 2 && l.every((d, i) => !i || ord.indexOf(d) === ord.indexOf(l[i - 1]) + 1); return run ? D[l[0]] + '–' + D[l[l.length - 1]] : l.map(d => D[d]).join(', '); };
  const ord = [1, 2, 3, 4, 5, 6, 0], D = t('days'), DL = t('daysL'), todayD = new Date().getDay(), fl = p.house && p.house.minTemp ? Number(p.house.minTemp) : 0;
  const own = d => !!(p.days && p.days['d' + d] && p.days['d' + d].length), eff = d => own(d) ? p.days['d' + d] : (wk.includes(d) ? p.weekend : p.work);
  if (planDay == null) planDay = todayD; const pd = planDay, grpLab = wk.includes(pd) ? t('pAllWe', { d: dlab('weekend') }) : t('pAllWork', { d: dlab('work') });
  const defRows = wk.includes(pd) ? [{ min: 0, temp: 18 }, { min: 480, temp: 21 }, { min: 1350, temp: 18 }] : [{ min: 0, temp: 18 }, { min: 360, temp: 21 }, { min: 480, temp: 19 }, { min: 1020, temp: 21 }, { min: 1320, temp: 18 }];
  const week = `<div class="card pweek"><h3>${t('pWeek')}</h3>${ord.map(d => `<button type="button" class="pwk${d === pd ? ' on' : ''}" data-pdw="${d}"><span class="pwk-d"><b>${D[d]}${d === todayD && (p.todayOwn ?? true) ? ` <span class="pill">${t('pToday')}</span>` : ''}</b><small>${own(d) ? t('pOwn') : wk.includes(d) ? t('weekend') : t('work')}</small></span>${eff(d).length ? planBar(eff(d), true) : '<span class="muted">--</span>'}</button>`).join('')}
    <div class="pax pwk-ax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div><p class="muted small13">${t('pWeP')}</p>${fl ? `<p class="muted small13">${t('pFloor', { t: tmp(fl) })}</p>` : ''}</div>`;
  const editor = `<h3>${t('pEditDay', { d: DL[pd] })}</h3><p class="muted small13">${own(pd) ? t('pOwnP') : t('pFromP', { p: wk.includes(pd) ? t('weekend') : t('work') })}</p>
    <div class="day" data-day="d${pd}" data-min="${fl || 5}"><div class="pdraw"></div><details class="pexact"><summary>${t('pExact')}</summary>${(eff(pd).length ? eff(pd) : defRows).map(r => row(r, fl)).join('')}<button type="button" class="btn small" data-add>${t('addRow')}</button></details></div>
    <fieldset class="pscope"><legend>${t('pSaveFor')}</legend>${[['day', t('pOnly', { d: DL[pd] })], ['group', grpLab], ['week', t('pAllWeek')]].map(([k, l]) => `<label class="psr"><input type="radio" name="scope" value="${k}" ${(own(pd) ? k === 'day' : k === 'group') ? 'checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>
    <label class="sw"><input type="checkbox" name="allRooms"><span><b>${t('pAllRooms')}</b></span></label>`;
  shell(`<header class="top"><div><h1>${t('plan')}</h1></div></header>
    <div class="chips">${zones.map(x => `<button class="chip ${x.aid === planAid ? 'on' : ''}" data-pz="${x.aid}">${esc(x.name)}</button>`).join('')}</div>
    ${p.house ? `<p class="card muted hsp">${t('houseP')}${p.house.local ? '' : ' ' + t('houseOff')}</p>` : ''}
    ${week}
    <form class="card" id="pf">${!z.sched && !p.house ? `<p class="warn">${t('useSchedP')}</p><label class="sw"><input type="checkbox" id="sch2"><span><b>${t('useSched')}</b></span></label>` : ''}
      ${editor}
      <p class="err" id="perr"></p><div class="row2"><button class="btn primary">${t('save')}</button>${own(pd) ? `<button type="button" class="btn" id="pdreset">${t('pReset', { p: wk.includes(pd) ? t('weekend') : t('work') })}</button>` : ''}</div></form>
    ${p.house && S.role !== 'family' ? `<form class="card" id="nf"><h3>${t('nightT')}</h3><p class="muted">${t('nightP')}</p><div class="row2"><label>${esc(roomTr(p.house.night.bedroom, lang))}<input type="number" name="temp" min="16" max="25" step="0.5" inputmode="decimal" value="${p.house.night.temp}"></label><label>${t('nightRest')}<input type="number" name="rest" min="16" max="25" step="0.5" inputmode="decimal" value="${p.house.night.rest}"></label></div>${['tv', 'windows', 'leaveWindows'].map(k => `<label class="sw"><input type="checkbox" name="${k}" ${p.house.night[k] ? 'checked' : ''}><span><b>${t('nf_' + k)}</b></span></label>`).join('')}<p class="err" id="nerr"></p><button class="btn">${t('save')}</button></form>` : ''}
    ${p.house && S.role !== 'family' ? '<div id="hauto"></div>' : ''}
    ${S.role !== 'family' ? `<div class="card"><button class="btn" id="wiz">${t('wizBtn')}</button>${p.house ? '' : `<button class="btn" id="tdi">${t('tdiBtn')}</button><p class="muted">${t('tdiP')}</p>${window.moveoverButtons ? moveoverButtons() : ''}`}</div>` : ''}`);
  bindTabs(); if (window.houseAuto) houseAuto($('#hauto')); const nf = $('#nf'); if (nf) nf.onsubmit = async e => { e.preventDefault(); try { await api('/api/house/night', { temp: Number(nf.temp.value), rest: Number(nf.rest.value), tv: nf.tv.checked, windows: nf.windows.checked, leaveWindows: nf.leaveWindows.checked }); $('#nerr').textContent = t('saved'); } catch (x) { $('#nerr').textContent = t('err') + ': ' + x.message; } };
  const wz = $('#wiz'); if (wz) wz.onclick = () => planWizard(planAid);
  const ti = $('#tdi'); if (ti) ti.onclick = tadoImportSheet; if (window.moveoverBind) moveoverBind();
  $('#app').querySelectorAll('[data-pz]').forEach(b => b.onclick = () => { planAid = b.dataset.pz; plan(); });
  $('#app').querySelectorAll('[data-add]').forEach(b => b.onclick = () => { b.insertAdjacentHTML('beforebegin', row({ min: 12 * 60, temp: 20 })); bindDel(); });
  bindDel(); if (window.planDraw) $('#pf').querySelectorAll('.day').forEach(planDraw);
  const s2 = $('#sch2'); if (s2) s2.onchange = () => api('/api/zone', { aid: planAid, sched: s2.checked }).then(refresh);
  const collect = () => [...$('#pf').querySelectorAll('.day .prow')].map(r => ({ time: r.querySelector('[type=time]').value, temp: Number(r.querySelector('[type=number]').value) }));
  const pf = $('#pf'), saveDay = async (scope, rows) => { try { await api('/api/plan/day', { aid: planAid, dow: pd, scope, rows, allRooms: pf.allRooms.checked }); await plan(); const e2 = $('#perr'); if (e2) e2.textContent = t('saved'); } catch (x) { $('#perr').textContent = t('err') + ': ' + x.message; } };
  pf.onsubmit = e => { e.preventDefault(); saveDay(pf.querySelector('[name=scope]:checked').value, collect()); };
  const rs = $('#pdreset'); if (rs) rs.onclick = () => saveDay('reset', []);
  $('#app').querySelectorAll('[data-pdw]').forEach(b => b.onclick = () => { planDay = Number(b.dataset.pdw); plan().then(() => { const f = $('#pf'); if (f) f.scrollIntoView({ block: 'start' }); }); });
}
function row(r, fl) { return `<div class="prow"><input type="time" step="60" value="${hhmm(r.min)}" required><input type="number" inputmode="decimal" min="${fl || 5}" max="25" step="0.5" value="${r.temp}" required><span>°C</span><button type="button" class="del" aria-label="x">&times;</button></div>`; }
function bindDel() { $('#app').querySelectorAll('.del').forEach(b => b.onclick = () => { const d = b.closest('.day'); if (d.querySelectorAll('.prow').length > 1) b.closest('.prow').remove(); }); }

function planBar(plan, noAx) {
  if (!plan.length) return '';
  const lo = 15, hi = 23;   // svg (the page's CSP allows no inline styles)
  const seg = plan.map((b, i) => { const end = i + 1 < plan.length ? plan[i + 1].min : 1440; const f = Math.max(0, Math.min(1, (b.temp - lo) / (hi - lo)));
    const x = b.min * 340 / 1440, w = (end - b.min) * 340 / 1440;
    return `<rect x="${x.toFixed(2)}" y="0" width="${w.toFixed(2)}" height="26" fill="hsl(${Math.round(210 - 190 * f)} 80% ${Math.round(82 - 20 * f)}%)"><title>${hhmm(b.min)} ${tmp(b.temp)}°</title></rect>${end - b.min >= 120 ? `<text x="${(x + w / 2).toFixed(2)}" y="17" text-anchor="middle">${tmp(b.temp)}°</text>` : ''}`; }).join('');
  return `<svg class="pbar" viewBox="0 0 340 26" preserveAspectRatio="none">${seg}</svg>${noAx ? '' : '<div class="pax"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>'}`;
}
async function energyView() {
  document.body.className = 'bg';
  const e = await api('/api/energy');
  const withPct = e.rooms.filter(r => r.savingPct != null);
  const total = withPct.length ? Math.round(withPct.reduce((a, r) => a + r.savingPct, 0) / withPct.length) : null;
  shell(`<header class="top"><div><h1>${t('enT')}</h1><p>${t('enP')}</p></div></header>
    ${moneyCard(e, total)}
    <section class="card" id="balc"></section>
    ${e.rooms.map(r => `<section class="card eroom"><div class="erh"><h2>${esc(r.name)}</h2>${r.insulation ? `<span class="ins ${r.insulation}">${t('insul')[r.insulation]}</span>` : ''}</div>
      ${r.k != null ? `<p class="muted">${t('coolRate', { t: tmp(r.k * 10) })}${r.heatPerDD ? ' · ' + t('perDD', { t: r.heatPerDD < 0.05 ? '< ' + tmp(0.1) : tmp(r.heatPerDD) }) : ''}</p>` : `<p class="muted">${t('learningE')}</p>`}
      ${r.tips.filter(x => x.code !== 'learning').map(x => `<p class="etip">${esc(t('etip')[x.code].replace('{t}', x.code === 'noSetback' ? x.setback : tmp(x.temp)))}</p>`).join('')}
      ${r.work.length ? `<div class="pcmp"><small>${t('current')} · ${t('work')}</small>${planBar(r.work)}<small>${t('eco')} · ${t('work')}</small>${planBar(r.eco.work)}</div>` : `<p class="hint">${t('enNoPlan')}</p><button class="btn small" data-toplan="${esc(r.aid)}">${t('enToPlan')}</button>`}
      ${r.savingPct ? `<div class="row2 eact"><b class="save">${t('saving', { t: r.savingPct })}${eurRoom(e, r.aid)}</b><button class="btn primary small" data-apply="${esc(r.aid)}">${t('apply')}</button></div>` : ''}
    </section>`).join('')}`);
  bindTabs(); bindMoney(e); balanceCard($('#balc')); if (window.plusCards) plusCards($('#balc')); if (window.histEnergyCard) histEnergyCard($('#balc')); { const b = $('#balc'); if (b && window.dynCard) { const d = document.createElement('section'); d.className = 'card'; d.hidden = true; b.before(d); dynCard(d); } }
  $('#app').querySelectorAll('[data-toplan]').forEach(b => b.onclick = () => { planAid = b.dataset.toplan; view = 'plan'; render(); scrollTo(0, 0); });
  $('#app').querySelectorAll('[data-apply]').forEach(b => b.onclick = async () => { b.disabled = true; await api('/api/energy/apply', { aid: b.dataset.apply }); b.textContent = t('applied'); setTimeout(energyView, 900); });
}

async function logView() {
  document.body.className = 'bg';
  const { rows: raw } = await api('/api/log?lang=' + lang);
  // the same message over and over (motion in the yard every 10 minutes): one line, how many and since when
  const key = m => String(m || '').replace(/\d{1,2}[:.]\d{2}/g, '#');
  const rows = []; for (const r of raw) { const l = rows[rows.length - 1]; if (l && key(l.msg) === key(r.msg) && l.name === r.name) { l.n++; l.from = r.at; } else rows.push({ ...r, n: 1, from: r.at }); }
  const hm = at => new Date(at).toLocaleTimeString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { hour: '2-digit', minute: '2-digit' });
  shell(`<header class="top"><div><h1>${t('log')}</h1></div></header><div class="card list">${rows.length ? rows.map(r => `<div class="li"><small>${new Date(r.at).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</small><span><b>${esc(r.name || '')}</b> ${esc(r.msg)}${r.n > 1 ? `<small class="lmore">${t('logMore', { n: r.n - 1, t: hm(r.from) })}</small>` : ''}</span></div>`).join('') : `<p class="muted">${t('noLog')}</p>`}</div>`);
  bindTabs();
}

async function settings() {
  document.body.className = 'bg';
  if (S && S.role === 'family') {
    shell(`<header class="top"><div><h1>${t('settings')}</h1><p>${t('famIs', { n: esc(me.user) })}</p></div></header>
      <div class="card langc"><label>${t('lang')}<select id="langsel">${['de', 'en', 'ro'].map(l => `<option value="${l}" ${lang === l ? 'selected' : ''}>${{ de: 'Deutsch', en: 'English', ro: 'Romana' }[l]}</option>`).join('')}</select></label></div>
      <section class="card" id="pushc"></section>
      <section class="card"><h3>${t('feelT')}</h3><div id="feelc"></div></section>
      ${window.voiceSection ? `<section class="card"><h3>${t('vcSet')}</h3><div id="vcc"></div></section>` : ''}
      <form class="card" id="pw"><h3>${t('password')}</h3><label>${t('oldPass')}<input type="password" name="old" autocomplete="current-password" required></label><label>${t('newPass')}<input type="password" name="pass" autocomplete="new-password" required minlength="8"></label><p class="err" id="pwerr"></p><button class="btn">${t('save')}</button></form>
      ${me.publicDemo ? '' : `<form class="card" id="qrc"><h3>${t('qlDevT')}</h3><p class="muted">${t('qlDevP')}</p><div class="row2"><input name="c" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="ABC-DEF"><button class="btn">${t('qlDevGo')}</button></div><button type="button" class="btn wide" id="qrscan">${t('qlScan')}</button></form>`}
      <div class="card" id="helpc"></div>
      <div class="card row2"><button class="btn" id="hlp">${t('help')}</button><button class="btn" id="lo">${t('logout')}</button></div>`);
    bindTabs(); pushSection($('#pushc')); if (window.feelSection) feelSection($('#feelc')); lanSection(); helpSection(); { const g = document.createElement('section'); g.className = 'card'; g.innerHTML = `<h3>${t('geoT')}</h3><div></div>`; $('#pushc').closest('.card, section').after(g); geoSection(g.querySelector('div')); }
    $('#langsel').onchange = async e => { lang = e.target.value; localStorage.setItem('tl_lang', lang); sessionStorage.setItem('tl_dlang', lang); await api('/api/lang', { lang }); me.lang = lang; pushLang(); S = await api('/api/state'); settings(); };
    $('#pw').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await api('/api/password', { old: f.get('old'), pass: f.get('pass') }); $('#pwerr').textContent = t('saved'); e.target.reset(); } catch (x) { $('#pwerr').textContent = t(x.code === 'pass8' ? 'pass8' : 'wrong'); } };
    if (me.cloud) $('#pw').innerHTML = `<p class="muted">${t('clAccP')}</p><a class="btn" href="/konto">${t('clAcc')}</a>`;
    $('#lo').onclick = () => api('/api/logout', {}).then(boot); $('#hlp').onclick = () => openHelp('settings');
    qrcBind();
    return;
  }
  if (me.publicDemo) {
    shell(`<header class="top"><div><h1>${t('settings')}</h1></div></header><div class="card"><label>${t('lang')}<select id="dl">${['de', 'en', 'ro'].map(l => `<option value="${l}" ${lang === l ? 'selected' : ''}>${{ de: 'Deutsch', en: 'English', ro: 'Romana' }[l]}</option>`).join('')}</select></label><p class="muted">${t('demoSet')}</p></div><section class="card" id="pres"></section>`);
    $('#app .card').insertAdjacentHTML('afterend', `<section class="card"><h3>${t('feelT')}</h3><div id="feelc"></div></section>`); if (window.feelSection) feelSection($('#feelc'));
    bindTabs(); presSection(); $('#dl').onchange = e => { lang = e.target.value; localStorage.setItem('tl_lang', lang); sessionStorage.setItem('tl_dlang', lang); settings(); }; return;
  }
  const s = await api('/api/settings');
  const F = (title, inner, id) => `<section class="card fold"><details${id ? ` data-k="${id}"` : ''}><summary>${title}</summary><div class="foldb">${inner}</div></details></section>`;
  shell(`<header class="top"><div><h1>${t('settings')}</h1></div></header>
    <div class="card langc"><label>${t('lang')}<select id="langsel">${['de', 'en', 'ro'].map(l => `<option value="${l}" ${lang === l ? 'selected' : ''}>${{ de: 'Deutsch', en: 'English', ro: 'Romana' }[l]}</option>`).join('')}</select></label></div>
    <div class="card"><h3>${t('roomsT')}</h3><div class="row2"><button class="btn" id="mgr">${t('manage')}</button><button class="btn" id="adddev">${t('addRad')}</button><button class="btn" id="hlp">${t('help')}</button></div></div>
    ${F(t('pushT'), '<div id="pushc"></div>', 'push')}
    ${F(t('feelT'), '<div id="feelc"></div>', 'feel')}
    ${me.lanOn || me.lan ? F(t('lanT'), '<div id="lanc"></div>', 'lan') : ''}
    ${F(t('general'), `<form id="sf">
      <fieldset><legend>${t('weekendDays')}</legend><div class="days">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="dchip"><input type="checkbox" name="wd" value="${d}" ${s.weekend.includes(d) ? 'checked' : ''}><span>${t('days')[d]}</span></label>`).join('')}</div></fieldset>
      <label>${t('ftL')}<select name="ft"><option value="">${t('ftOff')}</option><option value="DE" ${s.feiertage === 'DE' ? 'selected' : ''}>${t('ftDE')}</option>${['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'].map(k => `<option value="DE-${k}" ${s.feiertage === 'DE-' + k ? 'selected' : ''}>${t('ftS')[k]}</option>`).join('')}</select></label>
      <label>${t('holidays')}<textarea name="hol" rows="3" placeholder="${t('holidaysP')}">${esc(s.holidays.join('\n'))}</textarea></label>
      <fieldset><legend>${t('place')}</legend><p class="muted">${t('placeP')}</p><p><b id="locn">${s.location ? esc(s.location.name) : t('none2')}</b>${s.location ? ` <button type="button" class="btn small" id="locx">${t('remove')}</button>` : ''}</p>
        <div class="row2"><input id="locq" placeholder="Frankfurt"><button type="button" class="btn" id="locf">${t('find')}</button></div><div id="locr"></div></fieldset>
      <fieldset><legend>${t('winSet')}</legend>
        <label class="sw"><input type="checkbox" name="won" ${s.window.on ? 'checked' : ''}><span><b>${t('winSet')}</b><small>${t('winSetP')}</small></span></label>
        <label>${t('sens')}<select name="wsens">${['low', 'mid', 'high'].map(k => `<option value="${k}" ${s.window.sens === k ? 'selected' : ''}>${t('sensO')[k]}</option>`).join('')}</select></label>
        <div class="row2"><label>${t('remind')}<input type="number" name="wrem" min="5" max="120" value="${s.window.remind}"></label><label>${t('maxOff')}<input type="number" name="wmax" min="10" max="180" value="${s.window.max}"></label></div>
        <label>${t('coolL')}<select name="wcool">${[0, 0.5, 0.8, 1].map(v => `<option value="${v}" ${Number(s.window.cool ?? 0.5) === v ? 'selected' : ''}>${v ? t('coolO', { t: tmp(v) }) : t('coolOff')}</option>`).join('')}</select></label><p class="muted">${t('coolP')}</p></fieldset>
      <label class="sw"><input type="checkbox" name="early" ${s.earlyStart ? 'checked' : ''}><span><b>${t('early')}</b></span></label>
      <label class="sw"><input type="checkbox" name="eoff" ${s.earlyOff ? 'checked' : ''}><span><b>${t('eoff')}</b></span></label>
      <label>${t('eoffDip')}<select name="eoffdip">${[0.3, 0.5, 0.8, 1].map(v => `<option value="${v}" ${Number(s.earlyOffDip ?? 0.5) === v ? 'selected' : ''}>${tmp(v)}°</option>`).join('')}</select></label><p class="muted">${t('eoffP')}</p>
      <label class="sw"><input type="checkbox" name="learn" ${s.learnOn ? 'checked' : ''}><span><b>${t('lnA')}</b></span></label><p class="muted">${t('lnP')}</p>
      <label class="sw"><input type="checkbox" name="sun" ${s.sunAware ? 'checked' : ''}><span><b>${t('sunA')}</b></span></label><p class="muted">${t('sunP')} ${(s.sunRooms || []).length ? t('sunL', { r: s.sunRooms.map(x => `${esc(x.name)} +${tmp(Math.round(x.g * 10) / 10)}°`).join(', ') }) : t('sunN')}</p>
      <p class="err" id="serr2"></p><button class="btn primary">${t('save')}</button></form>`, 'gen')}
    ${F(t('careT'), '<div id="carec"></div>', 'care')}
    ${F(t('hlT'), '<div id="hlc"></div>', 'health')}
    ${S.role === 'family' ? '' : F(t('fsT'), '<div id="fsc"></div>', 'failsafe')}
    ${S.role === 'family' || me.publicDemo ? '' : F(t('calT'), '<div id="calc"></div>', 'calib')}
    ${me.publicDemo ? '' : F(t('secT'), '<div id="secc"></div>', 'security')}
    ${F(t('presT'), '<div id="pres"></div>', 'pres')}
    ${F(t('geoT'), '<div id="geoc"></div>', 'geo')}
    ${F(t('haT'), '<div id="hac"></div>', 'ha')}
    ${S.role === 'family' ? '' : F(t('hkbT'), '<div id="hkbc"></div>', 'hkb')}
    ${F(t('famT'), '<div id="fam"></div>', 'fam')}
    ${F(t('icsT'), '<div id="icsc"></div>', 'ics')}
    ${me.publicDemo || S.role === 'family' ? '' : F(t('wgT'), '<div id="wgc"></div>', 'widget')}
    ${me.publicDemo || me.hosted || S.role === 'family' ? '' : F(t('dnsT'), '<div id="dnsc"></div>', 'dns')}
    ${F(t('bkT'), '<div id="bkc"></div>', 'backup')}
    <div class="card" id="cloudc"></div>
    <div class="card" id="docc"></div>
    <div class="card" id="helpc"></div>
    ${F(t('password'), `<form id="pw"><label>${t('oldPass')}<input type="password" name="old" autocomplete="current-password" required></label><label>${t('newPass')}<input type="password" name="pass" autocomplete="new-password" required minlength="8"></label><p class="err" id="pwerr"></p><button class="btn">${t('save')}</button></form>`, 'pw')}
    ${me.publicDemo ? '' : `<form class="card" id="qrc"><h3>${t('qlDevT')}</h3><p class="muted">${t('qlDevP')}</p><div class="row2"><input name="c" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="ABC-DEF"><button class="btn">${t('qlDevGo')}</button></div><button type="button" class="btn wide" id="qrscan">${t('qlScan')}</button></form>`}
    <div class="card"><button class="btn" id="lo">${t('logout')}</button> <button class="btn danger" id="up">${t('unpair')}</button></div>
    <div class="card"><button class="btn" id="news">${t('newsBtn', { v: esc(me.version || '') })}</button><div id="upd"></div></div>`);
  bindTabs();
  $('#sf').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    await api('/api/settings', { weekend: f.getAll('wd').map(Number), holidays: String(f.get('hol')).split(/\s+/).filter(Boolean), earlyStart: !!f.get('early'), learnOn: !!f.get('learn'), feiertage: String(f.get('ft') || ''), earlyOff: !!f.get('eoff'), sunAware: !!f.get('sun'), earlyOffDip: Number(f.get('eoffdip')), window: { on: !!f.get('won'), sens: f.get('wsens'), remind: Number(f.get('wrem')), max: Number(f.get('wmax')), cool: Number(f.get('wcool')) } });
    settings();
  };
  $('#langsel').onchange = async e => { lang = e.target.value; localStorage.setItem('tl_lang', lang); sessionStorage.setItem('tl_dlang', lang); await api('/api/settings', { lang }); pushLang(); S = await api('/api/state'); me.lang = lang; settings(); };
  $('#news').onclick = () => { view = 'news'; render(); scrollTo(0, 0); }; updSection($('#upd'));
  presSection(); pushSection($('#pushc')); if (window.feelSection) feelSection($('#feelc')); if (window.voiceSection) voiceSection($('#vcc')); lanSection(); helpSection(); cloudSection(); doctorSection(); if (window.calibSection) calibSection($('#calc')); if (window.fsSection) fsSection($('#fsc')); if (window.secSection) secSection($('#secc')); famSection($('#fam')); careSection($('#carec')); geoSection($('#geoc')); haSection($('#hac')); hkbSection($('#hkbc')); healthSection($('#hlc')); icsSection($('#icsc')); if (window.widgetSection) widgetSection($('#wgc')); bkSection($('#bkc')); if (window.dnsSection && $('#dnsc')) dnsSection($('#dnsc'));
  $('#app').querySelectorAll('.fold details').forEach(d => { const k = 'tl_fold_' + d.dataset.k; if (localStorage.getItem(k) === '1') d.open = true; d.addEventListener('toggle', () => localStorage.setItem(k, d.open ? '1' : '0')); });
  $('#adddev').onclick = () => { addState = { step: 1, kind: null, known: (S.devices || []).map(d => d.aid) }; view = 'add'; render(); scrollTo(0, 0); };
  $('#mgr').onclick = () => { view = 'rooms'; render(); scrollTo(0, 0); };
  $('#hlp').onclick = () => openHelp('settings');
  $('#locf').onclick = async () => {
    const { results } = await api('/api/geocode?q=' + encodeURIComponent($('#locq').value));
    $('#locr').innerHTML = results.map((r, i) => `<button type="button" class="btn small" data-li="${i}">${esc(r.name)}, ${esc(r.region)}</button>`).join(' ') || '--';
    $('#locr').querySelectorAll('[data-li]').forEach(b => b.onclick = async () => { const r = results[Number(b.dataset.li)]; await api('/api/settings', { location: { name: r.name + ', ' + r.region, lat: r.lat, lon: r.lon } }); settings(); });
  };
  const lx = $('#locx'); if (lx) lx.onclick = async () => { await api('/api/settings', { location: null }); settings(); };
  $('#pw').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await api('/api/password', { old: f.get('old'), pass: f.get('pass') }); $('#pwerr').textContent = t('saved'); e.target.reset(); } catch (x) { $('#pwerr').textContent = t(x.code === 'pass8' ? 'pass8' : 'wrong'); } };
  if (me.cloud) $('#pw').innerHTML = `<p class="muted">${t('clAccP')}</p><a class="btn" href="/konto">${t('clAcc')}</a>`;
  $('#lo').onclick = () => api('/api/logout', {}).then(boot);
  qrcBind();
  $('#up').onclick = () => { if (confirm(t('unpairQ'))) api('/api/setup/unpair', {}).then(boot).catch(e => alert(e.message)); };
}

async function presSection() {
  const el = $('#pres'); if (!el) return;
  const P = await api('/api/presence'); const c = P.cfg;
  const ago = at => at ? new Date(at).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '--';
  el.innerHTML = `<h3>${t('presT')}</h3><p class="muted">${t('presP')}</p>
    <form id="pcf"><label class="sw"><input type="checkbox" name="on" ${c.on ? 'checked' : ''}><span><b>${t('presOn')}</b></span></label>
      <div class="row2"><label>${t('awayAfter')}<input type="number" name="awayAfter" value="${c.awayAfter}" min="5" max="240"></label><label>${t('awayTemp')}<input type="number" step="0.5" name="awayTemp" value="${c.awayTemp}" min="5" max="21"></label></div>
      <div class="row2"><label>${t('vacAfter')}<input type="number" name="vacAfter" value="${c.vacAfter}" min="6" max="168"></label><label>${t('vacTemp')}<input type="number" step="0.5" name="vacTemp" value="${c.vacTemp}" min="5" max="19"></label></div>
      <label class="sw"><input type="checkbox" name="arrive" ${c.arrive ? 'checked' : ''}><span><b>${t('arrA')}</b></span></label><p class="muted">${t('arrP')}</p>
      <label class="sw"><input type="checkbox" name="keepOn" ${c.keepFrom ? 'checked' : ''}><span><b>${t('keepA')}</b></span></label><label>${t('keepAt')}<input type="time" name="keepFrom" value="${esc(c.keepFrom || '15:00')}"></label><p class="muted">${t('keepP')}</p>
      ${P.usual && P.usual.length ? `<p class="muted">${t('arrL')} ${P.usual.map(u => `${t('days')[u.dow]} ${String(Math.floor(u.min / 60)).padStart(2, '0')}:${String(u.min % 60).padStart(2, '0')}`).join(', ')}</p>` : `<p class="muted">${t('arrN')}</p>`}
      <button class="btn">${t('save')}</button></form>
    <h3>${t('myPhones')}</h3>${P.phones.map(x => `<div class="li2"><span><b>${esc(x.name)}</b><small>${esc(x.host || x.mac)} · ${x.home ? t('atHome') : t('gone')} · ${t('seen', { t: ago(x.last_seen) })}</small></span><button class="btn small" data-pdel="${esc(x.mac)}">${t('del')}</button></div>`).join('') || '<p class="muted">--</p>'}
    <h3>${t('otherDev')}</h3><button class="btn small" id="pscan">${t('scan')}</button>
    ${P.devices.map(d => `<div class="li2"><span><b>${esc(d.host || d.ip)}</b><small>${esc(d.vendor || d.mac)}${d.phone ? ' · ' + t('likely') : ''}</small></span><span class="padd"><input placeholder="${t('phoneName')}" data-pn="${esc(d.mac)}"><button class="btn small" data-padd="${esc(d.mac)}">${t('add')}</button></span></div>`).join('')}`;
  el.querySelector('#pcf').onsubmit = async ev => { ev.preventDefault(); const f = new FormData(ev.target); await api('/api/presence/cfg', { on: !!f.get('on'), awayAfter: Number(f.get('awayAfter')), awayTemp: Number(f.get('awayTemp')), vacAfter: Number(f.get('vacAfter')), vacTemp: Number(f.get('vacTemp')), arrive: !!f.get('arrive'), keepFrom: f.get('keepOn') ? String(f.get('keepFrom') || '').slice(0, 5) : '' }).catch(x => alert(x.message)); presSection(); };
  el.querySelector('#pscan').onclick = async () => { await api('/api/presence/scan', {}); presSection(); };
  el.querySelectorAll('[data-padd]').forEach(b => b.onclick = async () => { const n = el.querySelector(`[data-pn="${b.dataset.padd}"]`).value.trim(); await api('/api/presence/phone', { mac: b.dataset.padd, name: n || 'Handy', on: true }).catch(x => alert(x.message)); presSection(); });
  el.querySelectorAll('[data-pdel]').forEach(b => b.onclick = async () => { await api('/api/presence/phone', { mac: b.dataset.pdel, on: false }).catch(x => alert(x.message)); presSection(); });
}
function bindTabs() { $('#app').querySelectorAll('.tabs [data-v]').forEach(b => b.onclick = () => { view = b.dataset.v; render(); scrollTo(0, 0); }); }
async function refresh() { S = await api('/api/state'); if (view === 'home' && $('#sheet').hidden) home(); else if (view === 'wall') wall(); return S; }
function render() { document.documentElement.lang = lang;
  if (!S.paired && !['settings', 'help', 'things'].includes(view)) return setup();
  ({ home, plan, energy: energyView, log: logView, settings, wall, rooms: roomsView, add: addView, help: helpView, news: newsView, things: thingsView })[view]();
}
async function boot() {
  me = await fetch('/api/hello').then(r => r.json());
  // logged in: the account's language wins over what this browser remembered (home-screen app and Safari keep separate storage)
  // the public demo always opens in German (owner 2026-12-11); a language picked during the visit holds until the tab closes
  if (me.publicDemo) { const ql = new URLSearchParams(location.search).get('lang'); if (ql && L[ql]) sessionStorage.setItem('tl_dlang', ql); lang = sessionStorage.getItem('tl_dlang') || 'de'; }   // ?lang=en for links from English pages
  else lang = (me.user && me.lang) || localStorage.getItem('tl_lang') || me.lang || (navigator.language || 'de').slice(0, 2);
  if (!L[lang]) lang = 'en';
  if (me.user && !me.publicDemo) localStorage.setItem('tl_lang', lang); sessionStorage.setItem('tl_dlang', lang);
  document.documentElement.lang = lang;
  if (!me.user) return auth(!me.users);
  if (location.hash === '#wand') view = 'wall';
  S = await api('/api/state'); render();
  if (typeof afterBoot === 'function') afterBoot();
  { const m = /^#qr=([\w-]{20,60})$/.exec(location.hash); if (m && !me.publicDemo) { history.replaceState(null, '', location.pathname + location.search); qrAsk({ id: m[1] }); } }
}
boot();
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && me.user && (view === 'home' || view === 'wall') && $('#sheet').hidden) refresh().catch(() => {}); });   // back to the app: fresh values at once
setInterval(() => { if (me && me.user && (view === 'home' || view === 'wall') && $('#sheet').hidden && !document.hidden) refresh().catch(() => {}); }, 30000);
