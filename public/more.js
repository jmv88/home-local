// Rooms manager, "add a radiator" assistant and the user guide. Loaded after app.js and uses its helpers.
'use strict';
Object.assign(L.de, {
  roomsT: 'Räume & Heizkörper', edit: 'Bearbeiten', roomsP: 'Ein Raum kann mehrere Heizkörper haben: sie bekommen zusammen dieselbe Temperatur und denselben Zeitplan, und sieht einer ein offenes Fenster, gehen alle im Raum aus.',
  radiators: 'Heizkörper', inRoom: 'Raum', newRoom: '+ Neuer Raum ...', newRoomQ: 'Name des neuen Raums (z. B. Küche)', up: 'nach oben', down: 'nach unten', delRoom: 'Raum auflösen',
  delRoomQ: 'Raum "{n}" auflösen? Seine Heizkörper bekommen wieder je einen eigenen Raum. Zeitpläne bleiben erhalten.', offline: 'nicht erreichbar', addRad: 'Heizkörper hinzufügen', manage: 'Räume & Heizkörper verwalten',
  radName: 'Name des Heizkörpers', roomName: 'Name des Raums', moreRads: '{n} Heizkörper', back: 'Zurück',
  addT: 'Heizkörper hinzufügen', addP: 'Welche Thermostate hast du? Das Hinzufügen dauert meist 5 Minuten.', step: 'Schritt {n} von 3', next: 'Weiter', done: 'Fertig',
  kinds: { tado: ['tado', 'Smartes Heizkörper-Thermostat V3/V3+ mit Internet Bridge'], netatmo: ['Netatmo', 'Smarte Heizkörperthermostate mit Relais'], homekit: ['Andere HomeKit-Geräte', 'Eve Thermo, ecobee und andere mit HomeKit-Code'], zigbee: ['Zigbee-Thermostat', 'Sonoff, Aqara, Bosch, Danfoss, Moes ... mit USB-Stick'], fritz: ['FRITZ!DECT', 'FRITZ!DECT 301/302 und Comet DECT an der FRITZ!Box'] },
  mount: ['Thermostat montieren', [
    'Alten Thermostatkopf abschrauben (Überwurfmutter gegen den Uhrzeigersinn, meist ohne Werkzeug).',
    'Passenden Adapter aufsetzen, falls das Ventil nicht M30 x 1,5 ist (Danfoss RA, RAV, Heimeier ältere: Adapter liegen meist bei).',
    'Neues Thermostat aufschrauben, Batterien einlegen. Es kalibriert sich selbst (fährt das Ventil einmal ganz auf und zu).']],
  howTo: {
    tado: ['tado-Thermostate werden in der tado App angelernt', [
      'In der tado App: Einstellungen > Räume & Geräte > Gerät hinzufügen und den Schritten folgen.',
      'Ist die tado Bridge schon mit dieser App verbunden, erscheint das neue Thermostat danach automatisch hier, meist nach 1-2 Minuten.',
      'Ist die Bridge noch nicht verbunden: unten "Im Netzwerk suchen", dann den HomeKit-Code der Bridge eingeben oder scannen.']],
    netatmo: ['Netatmo-Thermostate laufen über das Netatmo-Relais', [
      'Thermostat zuerst in der Netatmo Energy App mit dem Relais verbinden.',
      'Das Relais einmal hier verbinden: "Im Netzwerk suchen", HomeKit-Code vom Relais (Aufkleber) eingeben oder scannen.',
      'Neue Thermostate am Relais erscheinen danach automatisch.']],
    homekit: ['HomeKit-Thermostat direkt verbinden', [
      'Thermostat einschalten und ins WLAN bringen (Anleitung des Herstellers). Geräte mit Thread brauchen einen Thread-Router im Haus.',
      'War es schon in Apple Home: dort zuerst entfernen, ein HomeKit-Gerät hat immer nur einen Besitzer.',
      '"Im Netzwerk suchen", dann den 8-stelligen HomeKit-Code eingeben oder den QR-Code scannen.']],
    fritz: ['FRITZ!DECT-Thermostate über die FRITZ!Box', [
      'Thermostate wie gewohnt an der FRITZ!Box anmelden (DECT-Taste am Thermostat, dann an der FRITZ!Box).',
      'In der FRITZ!Box unter System > FRITZ!Box-Benutzer einen Benutzer mit dem Recht „Smart Home“ anlegen (oder den vorhandenen nehmen).',
      'Unten Adresse (meist http://fritz.box), Benutzer und Kennwort eingeben: alle Thermostate erscheinen, dazu FRITZ!DECT-Steckdosen unter Geräte.']],
    zigbee: ['Zigbee-Thermostat anlernen', [
      'Einmalig: Zigbee-USB-Stick einrichten (siehe Anleitung, ca. 10 Minuten).',
      'Unten "Neues Thermostat anlernen" drücken: das Netz ist dann 4 Minuten offen.',
      'Am Thermostat die Pairing-Taste drücken (meist 5 Sekunden halten, bis es blinkt). Nach etwa einer Minute erscheint es hier.']],
  },
  connectT: 'Verbinden', assignT: 'In welchen Raum?', assignP: 'Neue Heizkörper bekommen erst einmal einen eigenen Raum. Hier kannst du sie einem vorhandenen Raum zuordnen.', noNew: 'Noch kein neuer Heizkörper zu sehen. Das kann 1-2 Minuten dauern; die Liste aktualisiert sich von selbst.', newFound: 'Neu gefunden',
  help: 'Anleitung', helpT: 'Anleitung', helpTip: 'Neu hier? Die Anleitung erklärt alles in 3 Minuten.', helpOpen: 'Anleitung öffnen', dismiss: 'Ausblenden',
  guide: [
    ['Erste Schritte', 'Unter Zuhause siehst du alle Räume mit aktueller Temperatur. Antippen öffnet den Raum: mit - und + stellst du die Temperatur sofort ein; sie gilt bis zur nächsten Änderung im Zeitplan. "Weiter nach Zeitplan" hebt das auf. Die App auf den Startbildschirm legen: iPhone in Safari Teilen > "Zum Home-Bildschirm"; Android in Chrome Menü (drei Punkte) > "App installieren" bzw. "Zum Startbildschirm hinzufügen".'],
    ['Heizkörper hinzufügen', 'Weg: Optionen > Heizkörper hinzufügen (oder unter Zuhause: "+ Heizkörper").\n1. Hersteller wählen: tado, Netatmo, Eve oder ein anderes HomeKit-Thermostat; oder ein Zigbee-Thermostat (Bosch, Aqara, Sonoff, Danfoss, Moes...), oder FRITZ!DECT über die FRITZ!Box (siehe unten).\n2. HomeKit: ist das Thermostat schon in Apple Home, dort zuerst entfernen (oder zurücksetzen). Dann den 8-stelligen Code auf dem Gerät oder der Verpackung mit der Kamera scannen (oder eintippen) und "Suchen" drücken. Die App findet es im Netzwerk und koppelt es.\n3. Zigbee: der USB-Stick steckt im Rechner. "Suche starten" drücken (4 Minuten), dann das Thermostat in den Kopplungsmodus bringen (meist Taste gedrückt halten, bis es blinkt).\n4. Zum Schluss den Raum wählen und einen Namen geben. Fertig: es erscheint unter Zuhause.', 'add'],
    ['Räume und Heizkörper verwalten', 'Weg: Optionen > Räume & Heizkörper (oder unter Zuhause: "Bearbeiten").\n- Raumname: direkt im oberen Feld des Raums ändern.\n- Reihenfolge: Pfeile hoch/runter.\n- Name eines Heizkörpers (z. B. "Am Fenster"): in seinem Feld.\n- Heizkörper in einen anderen Raum: bei "Raum" den Raum wählen; "+ Neuer Raum" legt einen an.\n- Zwei Heizkörper in einem Raum: in denselben Raum legen. Dann gleiche Temperatur, gleicher Zeitplan, und ein offenes Fenster schaltet beide aus.\n- Raum auflösen: "Raum auflösen", jeder Heizkörper bekommt wieder seinen eigenen Raum.\n- Bei jedem Heizkörper: Modell, Temperatur und Batterie.', 'rooms'],
    ['Heizkörper entfernen', 'Ein Heizkörper, der aus Apple Home oder Zigbee entfernt wurde, verschwindet von selbst aus der Liste. Aus der App entfernen: HomeKit über Optionen > Bridge trennen (alle Geräte dieser Bridge), weitere HomeKit-Geräte unter Geräte > HomeKit-Gerät verbinden > Trennen, oder das Thermostat zurücksetzen; FRITZ!DECT: Heizkörper hinzufügen > FRITZ!DECT > Trennen; Zigbee: zurücksetzen, nach der nächsten Suche ist es weg.'],
    ['Zeitplan', 'Pro Raum ein Plan für Werktage und einen fürs Wochenende; Feiertage zählen wie Wochenende. Jede Zeile gilt ab ihrer Uhrzeit. "Auf alle Räume kopieren" spart Tipparbeit. Vorheizen: die App lernt, wie schnell jeder Raum warm wird, und startet rechtzeitig. Damit ein Raum dem Plan folgt, im Raum "Zeitplan verwenden" einschalten.'],
    ['Fenster offen', 'Fällt die Temperatur plötzlich, erkennt die App ein offenes Fenster und schaltet den Heizkörper (bzw. alle Heizkörper im Raum) aus. Steigt sie wieder, geht es weiter. Nach der eingestellten Zeit kommt eine Erinnerung; spätestens nach der Höchstdauer oder unter 10° wird wieder geheizt. Empfindlichkeit unter Optionen.'],
    ['Lüften & Luft', 'Der Raum zeigt Luftfeuchte und einen Tipp: wann und wie lange lüften, wann Lüften nichts bringt (draußen feuchter), Schimmelgefahr. "Lüften starten" schaltet den Heizkörper für die Lüftzeit aus und danach wieder an.'],
    ['Niemand zu Hause', 'Unter Optionen > Anwesenheit die Handys der Familie auswählen ("Netzwerk durchsuchen"). Sind alle aus dem WLAN, wird nach der eingestellten Zeit abgesenkt, nach einem Tag gilt Urlaubstemperatur. Kommt jemand heim, läuft der Zeitplan wieder. iPhone: im Heim-WLAN "Private WLAN-Adresse" auf "Fest" stellen. Für Urlaub kannst du auch "Abwesend" mit Enddatum setzen.'],
    ['Sparen', 'Der Tab Sparen misst pro Raum die Dämmung (wie schnell er auskühlt) und schlägt einen sparsameren Zeitplan mit geschätzter Ersparnis vor. "Übernehmen" ersetzt den Zeitplan des Raums; ändern kannst du ihn danach jederzeit. Für gute Werte den Ort unter Optionen setzen (Außentemperatur).'],
    ['Statistik & Verlauf', 'Im Raum: Heizzeit, Temperatur und Luftfeuchte pro Tag, Woche, Monat und Jahr, mit Vergleich zum Zeitraum davor. Der Tab Verlauf zeigt, was die App wann gemacht hat und warum.'],
    ['Wandanzeige', 'Oben auf Zuhause "Wandanzeige": alle Räume groß, für ein altes Tablet an der Wand. Die Adresse mit #wand am Ende öffnet direkt die Wandanzeige.'],
    ["Geräte: Kameras, Licht, Steckdosen, Sensoren", "Tab Geräte. Alles läuft lokal über diese App, ohne Cloud.\n- Kamera: \"Gerät hinzufügen\" > Kamera. Standbild-URL (JPEG), go2rtc (RTSP, ONVIF, Tapo ...) oder MJPEG-Stream; mit \"Verbindung testen\" prüfen.\n- HomeKit-Geräte: \"HomeKit-Gerät verbinden\" > \"Im Netzwerk suchen\", dann den 8-stelligen Code eingeben oder den QR-Code scannen. Geht mit Lampen, Steckdosen, Luftreinigern, Sensoren (Tür, Bewegung, Wasser, Rauch), Rollläden, Schlössern und ganzen Bridges (Hue, Aqara, Meross, Nanoleaf ...). Mehrere Geräte möglich; war ein Gerät in Apple Home, dort zuerst entfernen.\n- Shelly, Philips Hue, Tasmota, WLED: \"Gerät hinzufügen\", Art wählen, Adresse im Heimnetz eingeben (z. B. http://192.168.178.40). Hue: Schlüssel leer lassen, den runden Knopf an der Bridge drücken, dann Speichern.\n- Antippen schaltet bzw. öffnet die Steuerung (Helligkeit, Stufe, Position). Schloss öffnen und Garagentor fragen vorher nach.\n- Unter \"Verbundene Systeme\" lassen sich Shelly, Hue usw. bearbeiten oder löschen; HomeKit-Geräte trennt man unter \"HomeKit-Gerät verbinden\"."],
    ["FRITZ!DECT-Thermostate", "Optionen > Heizkörper hinzufügen > FRITZ!DECT. In der FRITZ!Box (System > FRITZ!Box-Benutzer) braucht der Benutzer das Recht \"Smart Home\". Adresse (meist http://fritz.box), Benutzer und Kennwort eingeben: alle Thermostate erscheinen als Heizkörper, FRITZ!DECT-Steckdosen unter Geräte. Das Kennwort bleibt auf dem Home-Rechner."],
    ["Benachrichtigungen", "Optionen > Benachrichtigungen aufs Handy > \"Auf diesem Gerät einschalten\", dann die Themen wählen: Fenster, Batterie, Schimmelgefahr, Thermostate oder Geräte nicht erreichbar, alle weg / jemand heim, Wochenbericht. Wasser-, Rauch- und CO-Alarme kommen immer. Jedes Handy wird einzeln eingeschaltet. iPhone: erst \"Zum Home-Bildschirm\", dann die App von dort öffnen. Android: geht direkt in Chrome."],
    ["Familie", "Optionen > Familie: weitere Personen mit eigenem Login. Sie können Temperaturen ändern, lüften und Geräte schalten, aber keine Zeitpläne oder Einstellungen ändern."],
    ['Wenn etwas nicht geht', 'Keine Werte: Ist der Rechner mit Home an und im selben Netzwerk wie Bridge bzw. USB-Stick? Ein Heizkörper reagiert nicht: Batterie prüfen (Symbol in der Kachel). HomeKit-Gerät lässt sich nicht verbinden: in Apple Home entfernen oder zurücksetzen. Die Thermostate laufen auch ohne Home weiter.'],
  ],
});
Object.assign(L.en, {
  roomsT: 'Rooms & radiators', edit: 'Edit', roomsP: 'A room can have several radiators: they get the same temperature and schedule together, and if one sees an open window, all in the room go off.',
  radiators: 'Radiators', inRoom: 'Room', newRoom: '+ New room ...', newRoomQ: 'Name of the new room (e.g. Kitchen)', up: 'up', down: 'down', delRoom: 'Dissolve room',
  delRoomQ: 'Dissolve room "{n}"? Its radiators get their own rooms again. Schedules are kept.', offline: 'not reachable', addRad: 'Add a radiator', manage: 'Manage rooms & radiators',
  radName: 'Radiator name', roomName: 'Room name', moreRads: '{n} radiators', back: 'Back',
  addT: 'Add a radiator', addP: 'Which thermostats do you have? Adding one usually takes 5 minutes.', step: 'Step {n} of 3', next: 'Next', done: 'Done',
  kinds: { tado: ['tado', 'Smart Radiator Thermostat V3/V3+ with Internet Bridge'], netatmo: ['Netatmo', 'Smart radiator valves with relay'], homekit: ['Other HomeKit devices', 'Eve Thermo, ecobee and others with a HomeKit code'], zigbee: ['Zigbee thermostat', 'Sonoff, Aqara, Bosch, Danfoss, Moes ... with a USB stick'], fritz: ['FRITZ!DECT', 'FRITZ!DECT 301/302 and Comet DECT on a FRITZ!Box'] },
  mount: ['Mount the thermostat', [
    'Unscrew the old thermostat head (union nut anticlockwise, usually by hand).',
    'Fit the right adapter if the valve is not M30 x 1.5 (Danfoss RA, RAV, older Heimeier: adapters are usually in the box).',
    'Screw on the new thermostat and insert the batteries. It calibrates itself (opens and closes the valve once).']],
  howTo: {
    tado: ['tado thermostats are added in the tado app', [
      'In the tado app: Settings > Rooms & Devices > Add device, and follow the steps.',
      'If the tado bridge is already connected to this app, the new thermostat appears here by itself, usually after 1-2 minutes.',
      'Bridge not connected yet: "Search the network" below, then type or scan the bridge\'s HomeKit code.']],
    netatmo: ['Netatmo valves run through the Netatmo relay', [
      'First connect the valve to the relay in the Netatmo Energy app.',
      'Connect the relay here once: "Search the network", type or scan the relay\'s HomeKit code (sticker).',
      'New valves on the relay then appear automatically.']],
    homekit: ['Connect a HomeKit thermostat directly', [
      'Switch the thermostat on and bring it onto the Wi-Fi (maker\'s instructions). Thread devices need a Thread router in the house.',
      'If it was in Apple Home: remove it there first, a HomeKit device only has one owner.',
      '"Search the network", then type the 8-digit HomeKit code or scan the QR code.']],
    fritz: ['FRITZ!DECT thermostats through the FRITZ!Box', [
      'Register the thermostats with the FRITZ!Box as usual (DECT button on the thermostat, then on the FRITZ!Box).',
      'In the FRITZ!Box under System > FRITZ!Box Users, create a user with the "Smart Home" right (or use an existing one).',
      'Enter the address (usually http://fritz.box), user and password below: all thermostats show up, FRITZ!DECT plugs under Devices.']],
    zigbee: ['Pair a Zigbee thermostat', [
      'Once: set up the Zigbee USB stick (see the manual, about 10 minutes).',
      'Press "Add a new thermostat" below: the network stays open for 4 minutes.',
      'Press the pairing button on the thermostat (usually hold 5 seconds until it blinks). It shows up here after about a minute.']],
  },
  connectT: 'Connect', assignT: 'Which room?', assignP: 'New radiators first get a room of their own. Here you can put them into an existing room.', noNew: 'No new radiator yet. This can take 1-2 minutes; the list updates itself.', newFound: 'New',
  help: 'Guide', helpT: 'User guide', helpTip: 'New here? The guide explains everything in 3 minutes.', helpOpen: 'Open the guide', dismiss: 'Hide',
  guide: [
    ['First steps', 'Home shows every room with its current temperature. Tap a room to open it: - and + change the temperature at once; it holds until the next change in the schedule. "Back to schedule" cancels it. Put the app on your home screen: iPhone in Safari Share > "Add to Home Screen"; Android in Chrome menu (three dots) > "Install app" or "Add to Home screen".'],
    ['Add a radiator', 'Path: Settings > Add a radiator (or on Home: "+ Radiator").\n1. Choose the make: tado, Netatmo, Eve or another HomeKit thermostat; or a Zigbee thermostat (Bosch, Aqara, Sonoff, Danfoss, Moes...), or FRITZ!DECT through the FRITZ!Box (see below).\n2. HomeKit: if the thermostat is already in Apple Home, remove it there first (or reset it). Then scan the 8-digit code on the device or box with the camera (or type it) and press "Search". The app finds it on the network and pairs it.\n3. Zigbee: the USB stick is plugged in. Press "Start search" (4 minutes), then put the thermostat in pairing mode (usually hold the button until it blinks).\n4. Finally choose the room and give it a name. Done: it shows on Home.', 'add'],
    ['Manage rooms and radiators', 'Path: Settings > Rooms & radiators (or on Home: "Edit").\n- Room name: type in the room\'s top field.\n- Order on screen: up/down arrows.\n- Radiator name (e.g. "By the window"): type in its field.\n- Move a radiator to another room: pick the room at "Room"; "+ New room" creates one.\n- Two radiators in one room: put them in the same room. They then share temperature and schedule, and an open window turns both off.\n- Split a room: "Dissolve room", each radiator gets its own room again.\n- Each radiator shows model, temperature and battery.', 'rooms'],
    ['Remove a radiator', 'A radiator removed from Apple Home or Zigbee disappears from the list by itself. To remove it from the app: HomeKit via Settings > Disconnect bridge (all devices of that bridge), further HomeKit devices under Devices > Connect a HomeKit device > Disconnect, or reset the thermostat; FRITZ!DECT: Add radiator > FRITZ!DECT > Disconnect; Zigbee: reset it, it is gone after the next search.'],
    ['Schedule', 'Per room one plan for workdays and one for the weekend; public holidays count as weekend. Each line applies from its time. "Copy to all rooms" saves typing. Preheating: the app learns how fast each room warms up and starts in time. For a room to follow the plan, switch on "Use schedule" in the room.'],
    ['Window open', 'If the temperature drops suddenly, the app detects an open window and switches the radiator (or all radiators in the room) off. When it rises again, heating resumes. After the set time you get a reminder; at the latest after the maximum time or below 10° it heats again. Sensitivity in Settings.'],
    ['Airing & air', 'The room shows humidity and a tip: when and how long to air, when airing does not help (wetter outside), mould risk. "Start airing" switches the radiator off for the airing time and back on afterwards.'],
    ['Nobody home', 'Under Settings > Presence pick the family phones ("Scan the network"). When all have left the Wi-Fi, the temperature is lowered after the set time, after a day the vacation temperature applies. When someone comes home the schedule runs again. iPhone: set "Private Wi-Fi Address" to "Fixed" for the home Wi-Fi. For holidays you can also set "Away" with an end date.'],
    ['Saving', 'The Save tab measures each room\'s insulation (how fast it cools down) and proposes a thriftier schedule with an estimated saving. "Apply" replaces the room\'s schedule; you can change it any time afterwards. For good values set the place in Settings (outdoor temperature).'],
    ['Statistics & log', 'In the room: heating time, temperature and humidity per day, week, month and year, compared with the period before. The Log tab shows what the app did, when and why.'],
    ['Wall display', 'At the top of Home, "Wall display": all rooms in large type, for an old tablet on the wall. The address with #wand at the end opens it directly.'],
    ["Devices: cameras, lights, plugs, sensors", "Devices tab. Everything runs locally through this app, no cloud.\n- Camera: \"Add device\" > Camera. Snapshot URL (JPEG), go2rtc (RTSP, ONVIF, Tapo ...) or MJPEG stream; check with \"Test connection\".\n- HomeKit devices: \"Connect a HomeKit device\" > \"Search the network\", then type the 8-digit code or scan the QR code. Works with lights, plugs, air purifiers, sensors (door, motion, water, smoke), blinds, locks and whole bridges (Hue, Aqara, Meross, Nanoleaf ...). Several devices possible; if a device is in Apple Home, remove it there first.\n- Shelly, Philips Hue, Tasmota, WLED: \"Add device\", choose the kind, enter the address in the home network (e.g. http://192.168.178.40). Hue: leave the key empty, press the round button on the bridge, then Save.\n- A tap switches or opens the controls (brightness, speed, position). Unlocking and garage doors ask first.\n- Under \"Connected systems\" Shelly, Hue etc. can be edited or deleted; HomeKit devices are disconnected under \"Connect a HomeKit device\"."],
    ["FRITZ!DECT thermostats", "Settings > Add radiator > FRITZ!DECT. In the FRITZ!Box (System > FRITZ!Box Users) the user needs the \"Smart Home\" right. Enter address (usually http://fritz.box), user and password: all thermostats show up as radiators, FRITZ!DECT plugs under Devices. The password stays on the Home computer."],
    ["Notifications", "Settings > Notifications on the phone > \"Turn on for this device\", then pick the topics: window, battery, mould risk, thermostats or devices not reachable, everybody left / someone home, weekly report. Water, smoke and CO alarms always come through. Each phone is turned on by itself. iPhone: first \"Add to Home Screen\", then open the app from there. Android: works right in Chrome."],
    ["Family", "Settings > Family: more people with their own login. They can change temperatures, air rooms and switch devices, but not change schedules or settings."],
    ['When something does not work', 'No values: is the computer running Home on and on the same network as the bridge or USB stick? A radiator does not react: check the battery (symbol on the tile). A HomeKit device will not connect: remove it from Apple Home or reset it. The thermostats keep working without Home.'],
  ],
});
Object.assign(L.ro, {
  roomsT: 'Camere si calorifere', edit: 'Editeaza', roomsP: 'O camera poate avea mai multe calorifere: primesc impreuna aceeasi temperatura si acelasi program, iar daca unul vede un geam deschis, se opresc toate din camera.',
  radiators: 'Calorifere', inRoom: 'Camera', newRoom: '+ Camera noua ...', newRoomQ: 'Numele camerei noi (ex. Bucatarie)', up: 'sus', down: 'jos', delRoom: 'Desfiinteaza camera',
  delRoomQ: 'Desfiintezi camera "{n}"? Caloriferele ei primesc din nou fiecare camera proprie. Programele raman.', offline: 'nu raspunde', addRad: 'Adauga un calorifer', manage: 'Camere si calorifere',
  radName: 'Numele caloriferului', roomName: 'Numele camerei', moreRads: '{n} calorifere', back: 'Inapoi',
  addT: 'Adauga un calorifer', addP: 'Ce termostate ai? Adaugarea dureaza de obicei 5 minute.', step: 'Pasul {n} din 3', next: 'Mai departe', done: 'Gata',
  kinds: { tado: ['tado', 'Termostat smart V3/V3+ cu Internet Bridge'], netatmo: ['Netatmo', 'Capete smart cu releu'], homekit: ['Alte aparate HomeKit', 'Eve Thermo, ecobee si altele cu cod HomeKit'], zigbee: ['Termostat Zigbee', 'Sonoff, Aqara, Bosch, Danfoss, Moes ... cu stick USB'], fritz: ['FRITZ!DECT', 'FRITZ!DECT 301/302 si Comet DECT pe FRITZ!Box'] },
  mount: ['Monteaza termostatul', [
    'Desurubeaza capul vechi (piulita in sens invers acelor de ceas, de obicei cu mana).',
    'Pune adaptorul potrivit daca ventilul nu e M30 x 1,5 (Danfoss RA, RAV, Heimeier mai vechi: adaptoarele sunt de obicei in cutie).',
    'Insurubeaza termostatul nou si pune bateriile. Se calibreaza singur (deschide si inchide ventilul o data).']],
  howTo: {
    tado: ['Termostatele tado se adauga in aplicatia tado', [
      'In aplicatia tado: Setari > Camere si dispozitive > Adauga dispozitiv, si urmeaza pasii.',
      'Daca bridge-ul tado e deja legat de aceasta aplicatie, termostatul nou apare aici singur, de obicei in 1-2 minute.',
      'Bridge-ul inca nu e legat: mai jos "Cauta in retea", apoi scrie sau scaneaza codul HomeKit al bridge-ului.']],
    netatmo: ['Capetele Netatmo merg prin releul Netatmo', [
      'Leaga intai capul de releu in aplicatia Netatmo Energy.',
      'Leaga releul aici o singura data: "Cauta in retea", scrie sau scaneaza codul HomeKit de pe releu (abtibild).',
      'Capetele noi de pe releu apar apoi automat.']],
    homekit: ['Leaga direct un termostat HomeKit', [
      'Porneste termostatul si conecteaza-l la Wi-Fi (instructiunile producatorului). Aparatele Thread au nevoie de un router Thread in casa.',
      'Daca era in Apple Home: sterge-l intai de acolo, un aparat HomeKit are un singur proprietar.',
      '"Cauta in retea", apoi scrie codul HomeKit de 8 cifre sau scaneaza codul QR.']],
    fritz: ['Termostate FRITZ!DECT prin FRITZ!Box', [
      'Inregistreaza termostatele la FRITZ!Box ca de obicei (butonul DECT pe termostat, apoi pe FRITZ!Box).',
      'In FRITZ!Box la System > FRITZ!Box-Benutzer fa un utilizator cu dreptul „Smart Home” (sau foloseste unul existent).',
      'Mai jos adresa (de obicei http://fritz.box), utilizatorul si parola: apar toate termostatele, iar prizele FRITZ!DECT la Dispozitive.']],
    zigbee: ['Adauga un termostat Zigbee', [
      'O singura data: configureaza stick-ul Zigbee USB (vezi manualul, cam 10 minute).',
      'Apasa mai jos "Adauga un termostat nou": reteaua ramane deschisa 4 minute.',
      'Apasa butonul de pairing pe termostat (de obicei tii 5 secunde pana clipeste). Apare aici in cam un minut.']],
  },
  connectT: 'Leaga', assignT: 'In ce camera?', assignP: 'Caloriferele noi primesc la inceput o camera proprie. Aici le poti muta intr-o camera existenta.', noNew: 'Inca nu se vede niciun calorifer nou. Poate dura 1-2 minute; lista se actualizeaza singura.', newFound: 'Nou',
  help: 'Ghid', helpT: 'Ghid de folosire', helpTip: 'Esti nou? Ghidul explica tot in 3 minute.', helpOpen: 'Deschide ghidul', dismiss: 'Ascunde',
  guide: [
    ['Primii pasi', 'La Acasa vezi toate camerele cu temperatura actuala. Apesi pe o camera ca s-o deschizi: cu - si + schimbi temperatura imediat; ramane pana la urmatoarea schimbare din program. "Inapoi la program" o anuleaza. Pune aplicatia pe ecranul principal: pe iPhone in Safari Partajeaza > "Adauga pe ecranul principal"; pe Android in Chrome meniul (trei puncte) > "Instaleaza aplicatia" sau "Adauga pe ecranul de pornire".'],
    ['Adauga un calorifer', 'Calea: Setari > Adauga un calorifer (sau la Acasa: "+ Calorifer").\n1. Alegi marca: tado, Netatmo, Eve sau alt termostat HomeKit; sau un termostat Zigbee (Bosch, Aqara, Sonoff, Danfoss, Moes...), sau FRITZ!DECT prin FRITZ!Box (vezi mai jos).\n2. HomeKit: daca termostatul e deja in Apple Home, sterge-l intai de acolo (sau reseteaza-l). Apoi scanezi cu camera codul de 8 cifre de pe aparat sau de pe cutie (sau il scrii de mana) si apesi "Cauta". Aplicatia il gaseste in retea si il leaga.\n3. Zigbee: stick-ul USB trebuie sa fie in calculator. Apesi "Porneste cautarea" (4 minute), apoi pui termostatul in modul de imperechere (de obicei tii apasat butonul pana clipeste).\n4. La final alegi camera in care sta caloriferul si ii dai un nume. Gata: apare la Acasa.', 'add'],
    ['Gestioneaza camerele si caloriferele', 'Calea: Setari > Camere si calorifere (sau la Acasa: "Editeaza").\n- Numele camerei: scrii direct in campul de sus al camerei.\n- Ordinea pe ecran: sagetile sus/jos.\n- Numele unui calorifer (ex. "Langa geam"): scrii in campul lui.\n- Muti un calorifer in alta camera: alegi camera la "Camera". Alegi "+ Camera noua" si se face una noua.\n- Doua calorifere in aceeasi camera: muti-le in aceeasi camera. Merg apoi impreuna: aceeasi temperatura, acelasi program, iar un geam deschis le opreste pe amandoua.\n- Desparti o camera: muti un calorifer in "Camera noua". "Desfiinteaza camera": fiecare calorifer primeste iar camera lui.\n- Pe fiecare calorifer vezi modelul, temperatura si bateria.', 'rooms'],
    ['Scoate un calorifer', 'Un calorifer scos din Apple Home sau din Zigbee dispare singur din lista. Ca sa-l scoti din aplicatie: HomeKit, Setari > Deconecteaza bridge-ul (toate de la acel bridge), alte aparate HomeKit la Dispozitive > Conecteaza un aparat HomeKit > Deconecteaza, sau resetezi termostatul; FRITZ!DECT: Adauga calorifer > FRITZ!DECT > Deconecteaza; Zigbee, il resetezi si dispare dupa urmatoarea cautare.'],
    ['Program', 'Pentru fiecare camera un program pentru zilele lucratoare si unul pentru weekend; sarbatorile conteaza ca weekend. Fiecare rand e valabil de la ora lui. "Copiaza in toate camerele" scuteste scrisul. Pornire anticipata: aplicatia invata cat de repede se incalzeste fiecare camera si porneste la timp. Ca o camera sa urmeze programul, porneste in camera "Foloseste programul".'],
    ['Geam deschis', 'Daca temperatura scade brusc, aplicatia recunoaste un geam deschis si opreste caloriferul (sau toate caloriferele din camera). Cand urca din nou, porneste la loc. Dupa timpul setat primesti o amintire; cel tarziu dupa durata maxima sau sub 10° incalzeste iar. Sensibilitatea in Setari.'],
    ['Aerisire si aer', 'Camera arata umiditatea si un sfat: cand si cat sa aerisesti, cand aerisitul nu ajuta (afara e mai umed), risc de mucegai. "Aeriseste acum" opreste caloriferul cat timp aerisesti si il porneste dupa.'],
    ['Nimeni acasa', 'La Setari > Prezenta alegi telefoanele familiei ("Cauta in retea"). Cand toate au iesit din Wi-Fi, dupa timpul setat temperatura scade, dupa o zi trece pe temperatura de vacanta. Cand vine cineva acasa, programul merge din nou. iPhone: la Wi-Fi-ul de acasa pune "Adresa Wi-Fi privata" pe "Fixa". Pentru concediu poti pune si "Plecati" cu data de sfarsit.'],
    ['Economie', 'Pagina Economie masoara izolatia fiecarei camere (cat de repede se raceste) si propune un program mai economic cu economia estimata. "Aplica" inlocuieste programul camerei; il poti schimba oricand dupa. Pentru valori bune seteaza localitatea in Setari (temperatura de afara).'],
    ['Statistici si istoric', 'In camera: timp de incalzire, temperatura si umiditate pe zi, saptamana, luna si an, comparat cu perioada dinainte. Pagina Istoric arata ce a facut aplicatia, cand si de ce.'],
    ['Panou de perete', 'Sus la Acasa, "Panou de perete": toate camerele cu cifre mari, pentru o tableta veche pe perete. Adresa cu #wand la sfarsit il deschide direct.'],
    ["Dispozitive: camere, lumini, prize, senzori", "Tab-ul Dispozitive. Totul merge local prin aplicatia asta, fara cloud.\n- Camera: \"Adauga dispozitiv\" > Camera. URL imagine (JPEG), go2rtc (RTSP, ONVIF, Tapo ...) sau stream MJPEG; verifici cu \"Testeaza conexiunea\".\n- Aparate HomeKit: \"Conecteaza un aparat HomeKit\" > \"Cauta in retea\", apoi codul de 8 cifre sau scanezi QR-ul. Merge cu becuri, prize, purificatoare, senzori (usa, miscare, apa, fum), jaluzele, incuietori si bridge-uri intregi (Hue, Aqara, Meross, Nanoleaf ...). Se pot conecta mai multe; daca aparatul e in Apple Home, sterge-l intai de acolo.\n- Shelly, Philips Hue, Tasmota, WLED: \"Adauga dispozitiv\", alegi tipul, scrii adresa din reteaua de acasa (de ex. http://192.168.178.40). Hue: lasi cheia goala, apesi butonul rotund de pe bridge, apoi Salveaza.\n- O atingere porneste/opreste sau deschide comenzile (intensitate, treapta, pozitie). Descuierea si poarta de garaj cer confirmare.\n- La \"Sisteme conectate\" editezi sau stergi Shelly, Hue etc.; aparatele HomeKit le deconectezi la \"Conecteaza un aparat HomeKit\"."],
    ["Termostate FRITZ!DECT", "Setari > Adauga calorifer > FRITZ!DECT. In FRITZ!Box (System > FRITZ!Box-Benutzer) utilizatorul are nevoie de dreptul \"Smart Home\". Scrii adresa (de obicei http://fritz.box), utilizatorul si parola: toate termostatele apar ca si calorifere, prizele FRITZ!DECT la Dispozitive. Parola ramane pe calculatorul cu Home."],
    ["Notificari", "Setari > Notificari pe telefon > \"Porneste pe acest aparat\", apoi alegi temele: geam, baterie, mucegai, termostate sau aparate fara legatura, toti plecati / vine cineva, raport saptamanal. Alarmele de apa, fum si CO vin intotdeauna. Fiecare telefon se porneste separat. iPhone: intai \"Adauga pe ecranul principal\", apoi deschizi aplicatia de acolo. Android: merge direct din Chrome."],
    ["Familie", "Setari > Familie: alte persoane cu login propriu. Pot schimba temperaturi, aerisi si porni/opri aparate, dar nu pot schimba programe sau setari."],
    ['Daca ceva nu merge', 'Nu apar valori: e pornit calculatorul cu Home si e in aceeasi retea cu bridge-ul sau stick-ul USB? Un calorifer nu reactioneaza: verifica bateria (simbolul din patratel). Un aparat HomeKit nu se leaga: sterge-l din Apple Home sau reseteaza-l. Termostatele merg mai departe si fara Home.'],
  ],
});

const backBar = () => `<button class="btn small backb" data-back>${t('back')}</button>`;
function bindBack(to) { $('#app').querySelectorAll('[data-back]').forEach(b => b.onclick = () => { view = to || 'settings'; render(); scrollTo(0, 0); }); }

// ── rooms & radiators ──
async function roomsView() {
  document.body.className = 'bg';
  const R = S.rooms || [], D = S.devices || [];
  const opt = (d) => R.map(r => `<option value="${r.id}" ${r.id === d.room_id ? 'selected' : ''}>${esc(r.name)}</option>`).join('') + `<option value="new">${t('newRoom')}</option>`;
  shell(`${backBar()}<header class="top"><div><h1>${t('roomsT')}</h1><p>${t('roomsP')}</p></div></header>
    ${R.map((r, i) => { const ds = D.filter(d => d.room_id === r.id); return `<section class="card rm" data-room="${r.id}">
      <div class="rmh"><input class="rmname" value="${esc(r.name)}" maxlength="40" aria-label="${t('roomName')}">
        <button class="ib" data-mv="-1" ${i ? '' : 'disabled'} aria-label="${t('up')}">&#8593;</button><button class="ib" data-mv="1" ${i < R.length - 1 ? '' : 'disabled'} aria-label="${t('down')}">&#8595;</button></div>
      ${ds.map(d => `<div class="rad" data-aid="${esc(d.aid)}"><div class="radl"><input class="radname" value="${esc(d.name)}" maxlength="40" aria-label="${t('radName')}">
          <small>${esc(d.model || d.driver)}${d.temp != null ? ' · ' + tmp(d.temp) + '°' : ''}${d.battery != null ? ' · ' + d.battery + '%' : ''}${d.batteryLow ? ' · ' + t('battery') : ''}${d.online ? '' : ' · ' + t('offline')}</small></div>
        <label class="radsel"><span>${t('inRoom')}</span><select>${opt(d)}</select></label></div>`).join('')}
      ${ds.length > 1 ? `<button class="btn small danger" data-del="${r.id}">${t('delRoom')}</button>` : ''}</section>`; }).join('')}
    <button class="btn primary wide" id="addrad">${t('addRad')}</button>`);
  bindTabs(); bindBack();
  const post = b => api('/api/rooms', b).then(() => refresh()).then(roomsView).catch(e => alert(t('err') + ': ' + e.message));
  $('#app').querySelectorAll('.rm').forEach(sec => {
    const id = Number(sec.dataset.room);
    sec.querySelector('.rmname').onchange = e => { const v = e.target.value.trim(); if (v) post({ op: 'rename', id, name: v }); };
    sec.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => post({ op: 'move', id, dir: Number(b.dataset.mv) }));
    const del = sec.querySelector('[data-del]'); if (del) del.onclick = () => { if (confirm(t('delRoomQ', { n: sec.querySelector('.rmname').value }))) post({ op: 'delete', id }); };
  });
  $('#app').querySelectorAll('.rad').forEach(rw => {
    const aid = rw.dataset.aid;
    rw.querySelector('.radname').onchange = e => { const v = e.target.value.trim(); if (v) post({ op: 'device', aid, name: v }); };
    rw.querySelector('select').onchange = e => {
      if (e.target.value === 'new') { const n = (prompt(t('newRoomQ')) || '').trim(); if (!n) return roomsView(); return post({ op: 'assign', aid, room: 'new', name: n }); }
      post({ op: 'assign', aid, room: Number(e.target.value) });
    };
  });
  $('#addrad').onclick = () => { addState = { step: 1, kind: null, known: (S.devices || []).map(d => d.aid) }; view = 'add'; render(); scrollTo(0, 0); };
}

// ── add-a-radiator assistant: 1 type, 2 mount + how, 3 connect + room ──
let addState = { step: 1, kind: null, known: [] };
let addTimer = null;
function addView() {
  document.body.className = 'bg'; clearTimeout(addTimer);
  const A = addState; const K = t('kinds');
  const steps = `<p class="muted">${t('step', { n: A.step })}</p>`;
  const list = (arr) => `<ol class="steps">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`;
  if (A.step === 1) {
    shell(`${backBar()}<header class="top"><div><h1>${t('addT')}</h1><p>${t('addP')}</p></div></header>${steps}${me.readonly ? `<p class="card hint">${t('roAdd')}</p>` : ''}
      <div class="kinds">${Object.entries(K).map(([k, [n, d]]) => `<button class="kind" data-k="${k}"><b>${esc(n)}</b><small>${esc(d)}</small></button>`).join('')}</div>`);
    bindTabs(); bindBack('rooms');
    $('#app').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { A.kind = b.dataset.k; A.step = 2; addView(); scrollTo(0, 0); });
    return;
  }
  const how = t('howTo')[A.kind]; const mount = t('mount');
  if (A.step === 2) {
    shell(`${backBar()}<header class="top"><div><h1>${esc(K[A.kind][0])}</h1></div></header>${steps}
      <section class="card"><h3>${esc(mount[0])}</h3>${list(mount[1])}</section>
      <section class="card"><h3>${esc(how[0])}</h3>${list(how[1])}</section>
      <button class="btn primary wide" id="nx">${t('next')}</button>`);
    bindTabs(); $('#app').querySelector('[data-back]').onclick = () => { A.step = 1; addView(); };
    $('#nx').onclick = () => { A.step = 3; addView(); scrollTo(0, 0); };
    return;
  }
  // step 3: connect (HomeKit search / Zigbee), then assign the new radiators to rooms
  const fresh = (S.devices || []).filter(d => !A.known.includes(d.aid));
  const R = S.rooms || [];
  shell(`${backBar()}<header class="top"><div><h1>${t('connectT')}</h1></div></header>${steps}
    ${A.kind === 'zigbee' ? `<section class="card" id="zb"></section>` : A.kind === 'fritz' ? `<section class="card" id="fz"></section>` : `<section class="card setup"><h3>${t('hkT')}</h3><p class="muted">${A.kind === 'tado' ? esc(how[1][1]) : t('hkP')}</p><button class="btn" id="find">${t('search')}</button><div id="found"></div><p class="err" id="serr"></p></section>`}
    <section class="card"><h3>${t('assignT')}</h3><p class="muted">${t('assignP')}</p>
      ${fresh.length ? fresh.map(d => `<div class="rad" data-aid="${esc(d.aid)}"><div class="radl"><b>${esc(d.name)}</b><small>${t('newFound')} · ${esc(d.model || d.driver)}${d.temp != null ? ' · ' + tmp(d.temp) + '°' : ''}</small></div>
        <label class="radsel"><span>${t('inRoom')}</span><select>${R.map(r => `<option value="${r.id}" ${r.id === d.room_id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}<option value="new">${t('newRoom')}</option></select></label></div>`).join('') : `<p>${t('noNew')}</p>`}</section>
    <button class="btn primary wide" id="dn">${t('done')}</button>`);
  bindTabs(); $('#app').querySelector('[data-back]').onclick = () => { A.step = 2; addView(); };
  if (A.kind === 'zigbee') zigbeeBox($('#zb'));
  else if (A.kind === 'fritz') fritzBox($('#fz'), async () => { await refresh(); addView(); });
  else $('#find').onclick = async () => {
    $('#found').innerHTML = `<p class="muted">${t('searching')}</p>`;
    try {
      const { devices } = await api('/api/setup/discover');
      $('#found').innerHTML = devices.length ? devices.map(d => `<form class="dev" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><small>${esc(d.model || '')}</small>
        ${d.paired ? `<p class="muted">${t('alreadyPaired')}</p>` : `<label>${t('code')}<input name="pin" inputmode="numeric" autocomplete="off" placeholder="123-45-678" required pattern="\\d{3}-?\\d{2}-?\\d{3}"></label><div class="row2"><button type="button" class="btn" data-qr>${t('qrBtn')}</button><button class="btn primary">${t('connect')}</button></div>`}</form>`).join('') : `<p>${t('none')}</p>`;
      $('#found').querySelectorAll('[data-qr]').forEach(b => b.onclick = () => scanQR(code => { const f = b.closest('form'); f.querySelector('[name=pin]').value = code; f.requestSubmit(); }));
      $('#found').querySelectorAll('form').forEach(f => f.onsubmit = async e => {
        e.preventDefault(); const b = f.querySelector('button:not([data-qr])'); b.disabled = true; b.textContent = t('pairing');
        try { await api('/api/setup/pair', { id: f.dataset.id, pin: new FormData(f).get('pin') }); await refresh(); addView(); }
        catch (x) { $('#serr').textContent = t('err') + ': ' + x.message; b.disabled = false; b.textContent = t('connect'); }
      });
    } catch (x) { $('#serr').textContent = t('err') + ': ' + x.message; }
  };
  $('#app').querySelectorAll('.rad select').forEach(sel => sel.onchange = async () => {
    const aid = sel.closest('.rad').dataset.aid;
    if (sel.value === 'new') { const n = (prompt(t('newRoomQ')) || '').trim(); if (!n) return; await api('/api/rooms', { op: 'assign', aid, room: 'new', name: n }); }
    else await api('/api/rooms', { op: 'assign', aid, room: Number(sel.value) });
    await refresh(); addView();
  });
  $('#dn').onclick = () => { clearTimeout(addTimer); view = 'home'; render(); scrollTo(0, 0); };
  addTimer = setTimeout(async () => { if (view === 'add' && addState.step === 3 && !document.querySelector('.rad select:focus') && !document.querySelector('#found form')) { await refresh().catch(() => {}); if (view === 'add') addView(); } }, 15000);
}

// ── user guide ──
function helpView() {
  document.body.className = 'bg';
  localStorage.setItem('tl_helpseen', '1');
  shell(`${backBar()}<header class="top"><div><h1>${t('helpT')}</h1></div></header>
    <div class="guide">${t('guide').map(([h, p, act], i) => `<details class="card" ${i === 0 || act === 'add' ? 'open' : ''}><summary>${esc(h)}</summary>${p.split('\n').map(l => `<p class="${/^(\d\.|-)/.test(l) ? 'gl' : ''}">${esc(l)}</p>`).join('')}${act && !me.publicDemo ? `<button class="btn primary small" data-gact="${act}">${act === 'add' ? t('addRad') : t('manage')}</button>` : ''}</details>`).join('')}</div>`);
  bindTabs(); bindBack(helpFrom);
  $('#app').querySelectorAll('[data-gact]').forEach(b => b.onclick = () => { if (b.dataset.gact === 'add') addState = { step: 1, kind: null, known: (S.devices || []).map(d => d.aid) }; view = b.dataset.gact === 'add' ? 'add' : 'rooms'; render(); scrollTo(0, 0); });
}
let helpFrom = 'home';
function openHelp(from) { helpFrom = from || view; view = 'help'; render(); scrollTo(0, 0); }

// ── push notifications on this phone ──
Object.assign(L.de, { pushT: 'Benachrichtigungen aufs Handy', pushP: 'Meldungen auch wenn die App zu ist.', pushOn: 'Auf diesem Gerät einschalten', pushOff: 'Auf diesem Gerät ausschalten', pushTestB: 'Test senden', pushIOS: 'iPhone/iPad: zuerst im Safari-Menü "Zum Home-Bildschirm" wählen und die App von dort öffnen (ab iOS 16.4).', pushHttp: 'Benachrichtigungen brauchen eine https-Adresse.', pushDenied: 'Benachrichtigungen sind im Browser blockiert. In den Website-Einstellungen erlauben.', pushActive: 'Aktiv auf diesem Gerät', pushSent: 'Gesendet an {n} Gerät(e)', pushDemo: 'In der Demo nicht verfügbar.',
  topicsL: { window: 'Fenster offen / vergessen', battery: 'Batterie schwach', air: 'Schimmelgefahr (Luftfeuchte)', device: 'Thermostate nicht erreichbar', things: 'Kameras und Geräte nicht erreichbar', presence: 'Alle weg / jemand kommt heim', report: 'Wochenbericht (Montag 9 Uhr)' },
  lnT: 'Home hat etwas gelernt', lnQ: '{r}: du stellst {d} gegen {h} Uhr oft {t}° ein (Plan: {p}°, an {n} Tagen). Soll der Zeitplan das ab jetzt selbst machen?', lnWork: 'werktags', lnWeekend: 'am Wochenende', lnYes: 'Übernehmen', lnNo: 'Nein danke', lnDone: 'Zeitplan angepasst.', lnA: 'Aus meinen Änderungen lernen', lnP: 'Wenn du mehrmals zur gleichen Zeit dieselbe Temperatur von Hand einstellst, schlägt Home vor, den Zeitplan anzupassen. Geändert wird nur, wenn du zustimmst.', hcS_mould: 'Schimmelgefahr: jetzt lüften', hcS_mouldWarm: 'Schimmelgefahr: warm halten', hcL_mould: '{hum} % Luftfeuchte, die kalte Außenwand hat nur etwa {wall}° (dort {rh} %). Jetzt 5 Minuten stoßlüften, Fenster ganz auf, danach zu. Nicht kippen.', hcL_mouldWarm: '{hum} % Luftfeuchte, die kalte Außenwand hat nur etwa {wall}° (dort {rh} %). Draußen ist es gerade feucht, Lüften hilft kaum: Raum warm halten (nicht unter 18°), Möbel etwas von der Wand abrücken.', hcT: 'Home hat etwas bemerkt', hcMore: 'Was tun?', hcP: 'Home vergleicht jeden Heizkörper und Thermostat mit seinem eigenen Verlauf. Das hier passt nicht zum Gewohnten:', hcPush: 'Mitteilung, wenn Home so etwas bemerkt', hcS_fail: 'wird nicht warm', hcS_stuck: 'Ventil schließt nicht', hcS_batt: 'Batterie fast leer', hcS_slow: 'heizt langsamer als sonst', hcS_frozen: 'Messwert hängt', hcS_silent: 'meldet sich nicht', hcS_apart: 'Thermostate messen unterschiedlich', hcL_fail: 'Seit über 2 Stunden {t}° statt {s}°, obwohl geheizt werden soll. Ist die Heizung an (Kessel, Vorlauf)? Heizkörper entlüften, Ventilstift prüfen.', hcL_stuck: 'Schon {t}° bei Soll {s}°, und der Heizkörper heizt weiter. Ventilstift klemmt vielleicht: Thermostat abnehmen und den Stift ein paar Mal eindrücken.', hcL_batt: 'Batterien bald wechseln, sonst regelt der Thermostat nicht mehr.', hcL_slow: 'Heizt etwa {p} % langsamer als sonst bei gleichem Wetter. Meist ist Luft im Heizkörper: entlüften. Hilft das nicht, Ventilstift prüfen.', hcL_frozen: 'Meldet seit 12 Stunden genau {t}°, obwohl geheizt wurde. Batterien kurz herausnehmen und wieder einsetzen.', hcL_silent: 'Seit {h} Stunden keine Messung. Batterien und Funkverbindung (Abstand zur Bridge) prüfen.', hcL_apart: '{d}° Unterschied zu einem anderen Thermostat im selben Raum. Einer hängt vielleicht in der Sonne, direkt am Heizkörper oder hinter einem Vorhang.', arrA: 'Zur gewohnten Heimkehr vorheizen', arrP: 'Home merkt sich, wann die Handys an jedem Wochentag nach Hause kommen. Ist niemand da, wird rechtzeitig vor der gewohnten Zeit wieder geheizt, damit es warm ist, wenn ihr kommt.', arrL: 'Gelernte Heimkehr:', arrN: 'Noch keine gewohnte Heimkehr gelernt (dafür braucht Home drei ähnliche Heimkehrzeiten).', rvA_coming: '{n} Mal vor eurer gewohnten Heimkehr vorgeheizt', dhT: 'Heute zu Hause', dhP: 'Homeoffice, krank, frei: heute wie am Wochenende heizen', dhOn: 'An: heute wird wie am Wochenende geheizt. Nochmal tippen zum Beenden.', dhWe: 'Heute wird sowieso wie am Wochenende geheizt', dhFt: 'Feiertag ({n}): heute wie am Wochenende', ftL: 'Gesetzliche Feiertage wie Wochenende heizen', ftOff: 'Aus', ftDE: 'Nur bundesweite Feiertage', ftS: { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' }, dyT: 'Strompreis der nächsten 24 Stunden', dyCheap: '{n} günstige Stunden: Home heizt {s}° mehr (Wärme speichern).', dyDear: '{n} teure Stunden: Home heizt {s}° weniger.', dyNow: 'Jetzt {p} ct/kWh an der Börse (ohne Steuern und Netzentgelt).', rvA_cheap: '{n} Mal in günstigen Stromstunden Wärme gespeichert', rvA_dear: '{n} Mal in teuren Stromstunden etwas weniger geheizt', careFc: 'Übergangszeit: Wettervorhersage einbeziehen', careFcP: 'Im Frühling und Herbst kein Heizen am Morgen, wenn die nächsten 24 Stunden laut Vorhersage im Mittel über der Sommer-Grenze liegen.', shT: 'Hitzeschutz im Sommer', shP: 'An heißen, sonnigen Tagen fahren die gewählten Rollläden zwischen 11 und 17 Uhr herunter und um 18 Uhr wieder hoch. So bleiben die Räume kühler.', shOn: 'Hitzeschutz an', shAbove: 'Ab einer Höchsttemperatur von (°C)', rvA_shade: '{n} Mal die Rollläden wegen Hitze heruntergefahren', wgT: 'Widget für das iPhone', wgP: 'Zeigt Temperaturen und die nächste Änderung auf dem Home-Bildschirm, ohne die App zu öffnen. Dafür gibt es einen geheimen Link, der nur lesen kann. Wer den Link hat, sieht die Temperaturen: nicht weitergeben.', wgMake: 'Widget-Link erstellen', wgLink: 'Geheimer Link', wgS1: 'Echtes Widget mit der kostenlosen App Scriptable', wgSteps: ['Scriptable aus dem App Store laden.', 'In Scriptable auf + tippen und das Skript unten einfügen (Kopieren-Knopf).', 'Auf dem Home-Bildschirm lange drücken, + tippen, Scriptable wählen, Widget hinzufügen.', 'Das Widget lange drücken, Widget bearbeiten, als Script das neue Skript wählen.'], wgCopy: 'Skript kopieren', wgCopied: 'Kopiert', wgNew: 'Neuer Link', wgOff: 'Link abschalten', wgS2: 'Oder mit Kurzbefehle', wgShort: 'In der App Kurzbefehle: neuer Kurzbefehl, Aktion „Inhalte von URL abrufen“ mit dem Link, dann „Wörterbuchwert abrufen“ für house, dann „Ergebnis anzeigen“. Den Kurzbefehl als Widget auf den Home-Bildschirm legen: ein Tipp zeigt die Temperatur.', gsT: 'Erste Schritte · {n} von {m}', gsHide: 'Ausblenden', gsGo: 'Los', gs_heat: 'Heizung verbinden', gsP_heat: 'Thermostate über HomeKit, Matter, Zigbee, FRITZ! oder Shelly hinzufügen.', gs_place: 'Ort eintragen', gsP_place: 'Für Wetter, Vorheizen und Kosten (Optionen > Allgemein).', gs_plan: 'Zeitplan festlegen', gsP_plan: 'Mit dem Assistenten in einer Minute, später mit dem Finger anpassen.', gs_phones: 'Handys hinzufügen (freiwillig)', gsP_phones: 'Dann senkt Home ab, wenn niemand zu Hause ist.', gsDemo: 'Erst einmal ausprobieren?', gsDemoL: 'Demo-Haus ansehen', rvBtn: 'Wochenrückblick', rvT: 'Deine Woche', rvHours: 'Heizstunden', rvCost: 'Heizkosten', rvOut: 'draußen im Mittel', rvVs: '{p} Heizzeit gegenüber der Vorwoche ({h} h).', rvWx: 'Draußen war es {d}° {w}.', rvColder: 'kälter', rvWarmer: 'wärmer', rvFirst: 'Nächste Woche gibt es hier den Vergleich mit dieser.', rvAdj: 'Wetterbereinigt: {p}', rvAdjP: 'Heizzeit pro Kältegrad, verglichen mit der Vorwoche. Minus heißt: das Haus braucht für dasselbe Wetter weniger.', rvDid: 'Das hat Home von selbst gemacht', rvCounting: 'Home zählt das seit dieser Woche mit. Nächste Woche steht hier, was Home von selbst gemacht hat.', rvNone: 'Diese Woche nichts Besonderes: alles lief nach Plan.', rvRooms: 'Räume', rvWarm: 'Am wärmsten: {r}, im Mittel {t}°', rvCool: 'Am kühlsten: {r}, im Mittel {t}°', rvA_learn: '{n} Mal den Zeitplan nach deinen Änderungen angepasst', rvA_early: '{n} Mal früher angefangen zu heizen, damit es pünktlich warm war', rvA_coast: '{n} Mal früher abgesenkt, weil der Raum warm genug blieb', rvA_away: '{n} Mal abgesenkt, weil niemand zu Hause war', rvA_window: '{n} Mal ein offenes Fenster erkannt', rvA_cool: '{n} Mal gemeldet, dass ein Raum schnell auskühlt', rvA_homeday: '{n} Mal tagsüber warm gehalten, weil jemand zu Hause war', rvA_device: '{n} Mal das Arbeitszimmer warm gehalten, weil der PC lief', weekT: 'Diese Woche', weekP: '{t} Heizstunden', weekVs: '{p} gegenüber Vorwoche', weekNo: 'Noch keine Woche gemessen.' });
Object.assign(L.en, { pushT: 'Notifications on the phone', pushP: 'Alerts even when the app is closed.', pushOn: 'Turn on for this device', pushOff: 'Turn off for this device', pushTestB: 'Send a test', pushIOS: 'iPhone/iPad: first choose "Add to Home Screen" in the Safari menu and open the app from there (iOS 16.4 or later).', pushHttp: 'Notifications need an https address.', pushDenied: 'Notifications are blocked in the browser. Allow them in the site settings.', pushActive: 'Active on this device', pushSent: 'Sent to {n} device(s)', pushDemo: 'Not available in the demo.',
  topicsL: { window: 'Window open / forgotten', battery: 'Battery low', air: 'Mould risk (humidity)', device: 'Thermostats not reachable', things: 'Cameras and devices not reachable', presence: 'Everybody left / someone is home', report: 'Weekly report (Monday 9 am)' },
  lnT: 'Home learned something', lnQ: '{r}: you often set {t}° around {h} {d} (plan: {p}°, on {n} days). Should the schedule do this by itself from now on?', lnWork: 'on workdays', lnWeekend: 'at the weekend', lnYes: 'Apply', lnNo: 'No thanks', lnDone: 'Schedule adjusted.', lnA: 'Learn from my changes', lnP: 'When you set the same temperature by hand at the same time several times, Home suggests changing the schedule. It only changes when you agree.', hcS_mould: 'mould risk: air now', hcS_mouldWarm: 'mould risk: keep warm', hcL_mould: '{hum} % humidity, the cold outer wall is only about {wall}° ({rh} % there). Air for 5 minutes now, window wide open, then close it. Do not just tilt it.', hcL_mouldWarm: '{hum} % humidity, the cold outer wall is only about {wall}° ({rh} % there). It is humid outside right now, airing hardly helps: keep the room warm (not below 18°), move furniture a little away from the wall.', hcT: 'Home noticed something', hcMore: 'What to do?', hcP: 'Home compares each radiator and thermostat with its own history. This does not match the usual:', hcPush: 'Notify me when Home notices something like this', hcS_fail: 'does not get warm', hcS_stuck: 'valve does not close', hcS_batt: 'battery almost empty', hcS_slow: 'heats slower than usual', hcS_frozen: 'reading is stuck', hcS_silent: 'not reporting', hcS_apart: 'thermostats disagree', hcL_fail: 'For over 2 hours {t}° instead of {s}° although it should heat. Is the heating on (boiler, flow)? Bleed the radiator, check the valve pin.', hcL_stuck: 'Already {t}° with target {s}°, and the radiator keeps heating. The valve pin may be stuck: take the thermostat off and press the pin a few times.', hcL_batt: 'Change the batteries soon, otherwise the thermostat stops regulating.', hcL_slow: 'Heats about {p} % slower than usual in the same weather. Usually air in the radiator: bleed it. If that does not help, check the valve pin.', hcL_frozen: 'Has reported exactly {t}° for 12 hours although the heating ran. Take the batteries out briefly and put them back.', hcL_silent: 'No reading for {h} hours. Check the batteries and the radio connection (distance to the bridge).', hcL_apart: '{d}° apart from another thermostat in the same room. One may be in the sun, right at the radiator or behind a curtain.', arrA: 'Preheat for the usual coming home', arrP: 'Home remembers when the phones come home on each weekday. When nobody is home, heating starts in time before the usual time, so it is warm when you arrive.', arrL: 'Learned coming home:', arrN: 'No usual coming-home time learned yet (Home needs three similar times for that).', rvA_coming: 'preheated {n} times before your usual coming home', dhT: 'At home today', dhP: 'Home office, sick, day off: heat like at the weekend today', dhOn: 'On: today is heated like a weekend day. Tap again to end.', dhWe: 'Today is heated like a weekend day anyway', dhFt: 'Public holiday ({n}): heated like a weekend day', ftL: 'Heat public holidays like the weekend', ftOff: 'Off', ftDE: 'Nationwide holidays only (Germany)', ftS: { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' }, dyT: 'Electricity price for the next 24 hours', dyCheap: '{n} cheap hours: Home heats {s}° more (storing heat).', dyDear: '{n} expensive hours: Home heats {s}° less.', dyNow: 'Now {p} ct/kWh on the exchange (without taxes and grid fees).', rvA_cheap: 'stored heat {n} times in cheap power hours', rvA_dear: 'heated a little less {n} times in expensive power hours', careFc: 'Transition season: use the weather forecast', careFcP: 'In spring and autumn no heating in the morning when the next 24 hours are forecast to average above the summer limit.', shT: 'Heat protection in summer', shP: 'On hot, sunny days the chosen blinds go down between 11 and 17 h and up again at 18 h. That keeps the rooms cooler.', shOn: 'Heat protection on', shAbove: 'From a maximum temperature of (°C)', rvA_shade: 'lowered the blinds {n} times because of heat', wgT: 'Widget for the iPhone', wgP: 'Shows temperatures and the next change on the home screen without opening the app. It uses a secret link that can only read. Anyone with the link sees the temperatures: do not pass it on.', wgMake: 'Create widget link', wgLink: 'Secret link', wgS1: 'Real widget with the free app Scriptable', wgSteps: ['Get Scriptable from the App Store.', 'In Scriptable tap + and paste the script below (copy button).', 'On the home screen press and hold, tap +, choose Scriptable, add the widget.', 'Press and hold the widget, Edit Widget, choose the new script as Script.'], wgCopy: 'Copy script', wgCopied: 'Copied', wgNew: 'New link', wgOff: 'Turn link off', wgS2: 'Or with Shortcuts', wgShort: 'In the Shortcuts app: new shortcut, action "Get Contents of URL" with the link, then "Get Dictionary Value" for house, then "Show Result". Put the shortcut on the home screen as a widget: one tap shows the temperature.', gsT: 'First steps · {n} of {m}', gsHide: 'Hide', gsGo: 'Go', gs_heat: 'Connect the heating', gsP_heat: 'Add thermostats via HomeKit, Matter, Zigbee, FRITZ! or Shelly.', gs_place: 'Enter your place', gsP_place: 'For weather, preheating and costs (Settings > General).', gs_plan: 'Set the schedule', gsP_plan: 'With the assistant in a minute, adjust it later with your finger.', gs_phones: 'Add phones (optional)', gsP_phones: 'Then Home lowers the heating when nobody is home.', gsDemo: 'Want to try it first?', gsDemoL: 'See the demo house', rvBtn: 'Weekly review', rvT: 'Your week', rvHours: 'heating hours', rvCost: 'heating cost', rvOut: 'average outside', rvVs: '{p} heating time compared with last week ({h} h).', rvWx: 'Outside it was {d}° {w}.', rvColder: 'colder', rvWarmer: 'warmer', rvFirst: 'Next week this shows the comparison with this one.', rvAdj: 'Weather-adjusted: {p}', rvAdjP: 'Heating time per degree of cold, compared with last week. Minus means the house needs less for the same weather.', rvDid: 'What Home did by itself', rvCounting: 'Home started counting this week. Next week this shows what Home did by itself.', rvNone: 'Nothing special this week: everything ran to plan.', rvRooms: 'Rooms', rvWarm: 'Warmest: {r}, on average {t}°', rvCool: 'Coolest: {r}, on average {t}°', rvA_learn: 'adjusted the schedule {n} times to your changes', rvA_early: 'started heating earlier {n} times so it was warm on time', rvA_coast: 'lowered early {n} times because the room stayed warm enough', rvA_away: 'lowered {n} times because nobody was home', rvA_window: 'noticed an open window {n} times', rvA_cool: 'reported {n} times that a room was cooling fast', rvA_homeday: 'kept warm during the day {n} times because someone was home', rvA_device: 'kept the office warm {n} times because the PC was on', weekT: 'This week', weekP: '{t} heating hours', weekVs: '{p} vs last week', weekNo: 'No full week measured yet.' });
Object.assign(L.ro, { pushT: 'Notificari pe telefon', pushP: 'Mesaje si cand aplicatia e inchisa.', pushOn: 'Porneste pe acest aparat', pushOff: 'Opreste pe acest aparat', pushTestB: 'Trimite un test', pushIOS: 'iPhone/iPad: intai din meniul Safari "Adauga pe ecranul principal" si deschide aplicatia de acolo (iOS 16.4 sau mai nou).', pushHttp: 'Notificarile au nevoie de o adresa https.', pushDenied: 'Notificarile sunt blocate in browser. Permite-le din setarile site-ului.', pushActive: 'Active pe acest aparat', pushSent: 'Trimis la {n} aparat(e)', pushDemo: 'Nu e disponibil in demo.',
  topicsL: { window: 'Geam deschis / uitat', battery: 'Baterie slaba', air: 'Risc de mucegai (umiditate)', device: 'Termostate fara legatura', things: 'Camere si aparate fara legatura', presence: 'Toti au plecat / vine cineva', report: 'Raport saptamanal (luni ora 9)' },
  lnT: 'Home a invatat ceva', lnQ: '{r}: pui des {t}° {d} pe la {h} (plan: {p}°, in {n} zile). Sa faca programul asta singur de acum?', lnWork: 'in zilele lucratoare', lnWeekend: 'in weekend', lnYes: 'Preia', lnNo: 'Nu, multumesc', lnDone: 'Program schimbat.', lnA: 'Invata din schimbarile mele', lnP: 'Cand pui de mai multe ori de mana aceeasi temperatura la aceeasi ora, Home propune sa schimbe programul. Se schimba doar daca esti de acord.', hcS_mould: 'risc de mucegai: aeriseste acum', hcS_mouldWarm: 'risc de mucegai: tine cald', hcL_mould: 'Umiditate {hum} %, peretele exterior rece are doar cam {wall}° (acolo {rh} %). Aeriseste acum 5 minute, geamul larg deschis, apoi inchide. Nu il lasa doar rabatat.', hcL_mouldWarm: 'Umiditate {hum} %, peretele exterior rece are doar cam {wall}° (acolo {rh} %). Afara e umed acum, aerisirea nu ajuta: tine camera calda (nu sub 18°), muta mobila putin de langa perete.', hcT: 'Home a observat ceva', hcMore: 'Ce fac?', hcP: 'Home compara fiecare calorifer si termostat cu istoricul lui. Asta nu se potriveste cu ce e obisnuit:', hcPush: 'Notificare cand Home observa asa ceva', hcS_fail: 'nu se incalzeste', hcS_stuck: 'ventilul nu inchide', hcS_batt: 'baterie aproape goala', hcS_slow: 'incalzeste mai incet decat de obicei', hcS_frozen: 'valoarea s-a blocat', hcS_silent: 'nu mai trimite date', hcS_apart: 'termostatele arata diferit', hcL_fail: 'De peste 2 ore {t}° in loc de {s}°, desi ar trebui sa incalzeasca. Merge centrala (cazan, tur)? Aeriseste caloriferul, verifica tija ventilului.', hcL_stuck: 'Deja {t}° la tinta {s}°, si caloriferul tot incalzeste. Tija ventilului poate e blocata: scoate termostatul si apasa tija de cateva ori.', hcL_batt: 'Schimba bateriile curand, altfel termostatul nu mai regleaza.', hcL_slow: 'Incalzeste cam cu {p} % mai incet decat de obicei la aceeasi vreme. De obicei e aer in calorifer: aeriseste-l. Daca nu ajuta, verifica tija ventilului.', hcL_frozen: 'Arata de 12 ore exact {t}°, desi s-a incalzit. Scoate bateriile putin si pune-le la loc.', hcL_silent: 'De {h} ore nicio masuratoare. Verifica bateriile si legatura radio (distanta pana la bridge).', hcL_apart: '{d}° diferenta fata de alt termostat din aceeasi camera. Unul poate e in soare, chiar langa calorifer sau dupa o perdea.', arrA: 'Incalzeste pentru ora obisnuita de venire acasa', arrP: 'Home tine minte cand vin telefoanele acasa in fiecare zi a saptamanii. Cand nu e nimeni acasa, porneste incalzirea la timp inainte de ora obisnuita, ca sa fie cald cand veniti.', arrL: 'Ore de venire invatate:', arrN: 'Inca nu a invatat ora obisnuita de venire (Home are nevoie de trei ore asemanatoare).', rvA_coming: 'de {n} ori a incalzit inainte de ora voastra obisnuita de venire', dhT: 'Azi acasa', dhP: 'Home office, bolnav, liber: azi incalzeste ca in weekend', dhOn: 'Pornit: azi se incalzeste ca in weekend. Atinge din nou ca sa opresti.', dhWe: 'Azi se incalzeste oricum ca in weekend', dhFt: 'Sarbatoare legala ({n}): ca in weekend', ftL: 'Sarbatorile legale incalzite ca weekendul', ftOff: 'Oprit', ftDE: 'Doar sarbatorile din toata Germania', ftS: { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' }, dyT: 'Pretul curentului in urmatoarele 24 de ore', dyCheap: '{n} ore ieftine: Home incalzeste cu {s}° mai mult (stocheaza caldura).', dyDear: '{n} ore scumpe: Home incalzeste cu {s}° mai putin.', dyNow: 'Acum {p} ct/kWh la bursa (fara taxe si retea).', rvA_cheap: 'de {n} ori a stocat caldura in orele ieftine', rvA_dear: 'de {n} ori a incalzit putin mai putin in orele scumpe', careFc: 'Perioada de tranzitie: tine cont de prognoza', careFcP: 'Primavara si toamna nu incalzeste dimineata daca prognoza pentru urmatoarele 24 de ore e in medie peste limita de vara.', shT: 'Protectie la caldura vara', shP: 'In zilele fierbinti cu soare, jaluzelele alese coboara intre 11 si 17 si urca la loc la 18. Asa camerele raman mai racoroase.', shOn: 'Protectie la caldura pornita', shAbove: 'De la o temperatura maxima de (°C)', rvA_shade: 'de {n} ori a coborat jaluzelele din cauza caldurii', wgT: 'Widget pentru iPhone', wgP: 'Arata temperaturile si urmatoarea schimbare pe ecranul principal, fara sa deschizi aplicatia. Foloseste un link secret care poate doar citi. Cine are linkul vede temperaturile: nu-l da mai departe.', wgMake: 'Creeaza linkul pentru widget', wgLink: 'Link secret', wgS1: 'Widget adevarat cu aplicatia gratuita Scriptable', wgSteps: ['Instaleaza Scriptable din App Store.', 'In Scriptable atinge + si lipeste scriptul de mai jos (butonul de copiere).', 'Pe ecranul principal tine apasat, atinge +, alege Scriptable, adauga widgetul.', 'Tine apasat pe widget, Editeaza widgetul, alege noul script la Script.'], wgCopy: 'Copiaza scriptul', wgCopied: 'Copiat', wgNew: 'Link nou', wgOff: 'Opreste linkul', wgS2: 'Sau cu Scurtaturi', wgShort: 'In aplicatia Scurtaturi: scurtatura noua, actiunea „Obtine continutul URL-ului” cu linkul, apoi „Obtine valoarea din dictionar” pentru house, apoi „Afiseaza rezultatul”. Pune scurtatura ca widget pe ecran: un tap arata temperatura.', gsT: 'Primii pasi · {n} din {m}', gsHide: 'Ascunde', gsGo: 'Hai', gs_heat: 'Conecteaza incalzirea', gsP_heat: 'Adauga termostatele prin HomeKit, Matter, Zigbee, FRITZ! sau Shelly.', gs_place: 'Scrie localitatea', gsP_place: 'Pentru vreme, pornire din timp si costuri (Optionen > General).', gs_plan: 'Stabileste programul', gsP_plan: 'Cu asistentul intr-un minut, apoi il ajustezi cu degetul.', gs_phones: 'Adauga telefoanele (optional)', gsP_phones: 'Atunci Home coboara temperatura cand nu e nimeni acasa.', gsDemo: 'Vrei sa incerci intai?', gsDemoL: 'Vezi casa demonstrativa', rvBtn: 'Rezumatul saptamanii', rvT: 'Saptamana ta', rvHours: 'ore de incalzire', rvCost: 'cost incalzire', rvOut: 'afara, in medie', rvVs: '{p} timp de incalzire fata de saptamana trecuta ({h} h).', rvWx: 'Afara a fost cu {d}° mai {w}.', rvColder: 'frig', rvWarmer: 'cald', rvFirst: 'Saptamana viitoare apare aici comparatia cu aceasta.', rvAdj: 'Fara efectul vremii: {p}', rvAdjP: 'Timp de incalzire pe grad de frig, comparat cu saptamana trecuta. Minus inseamna ca la aceeasi vreme casa are nevoie de mai putin.', rvDid: 'Ce a facut Home singur', rvCounting: 'Home a inceput sa numere saptamana aceasta. Saptamana viitoare apare aici ce a facut Home singur.', rvNone: 'Nimic deosebit saptamana asta: totul a mers dupa program.', rvRooms: 'Camere', rvWarm: 'Cea mai calda: {r}, in medie {t}°', rvCool: 'Cea mai rece: {r}, in medie {t}°', rvA_learn: 'de {n} ori a schimbat programul dupa schimbarile tale', rvA_early: 'de {n} ori a pornit mai devreme, ca sa fie cald la timp', rvA_coast: 'de {n} ori a coborat mai devreme, pentru ca camera a ramas destul de calda', rvA_away: 'de {n} ori a coborat, pentru ca nu era nimeni acasa', rvA_window: 'de {n} ori a observat un geam deschis', rvA_cool: 'de {n} ori a anuntat ca o camera se raceste repede', rvA_homeday: 'de {n} ori a tinut cald ziua, pentru ca era cineva acasa', rvA_device: 'de {n} ori a tinut biroul cald, pentru ca PC-ul era pornit', weekT: 'Saptamana asta', weekP: '{t} ore de incalzire', weekVs: '{p} fata de saptamana trecuta', weekNo: 'Inca nu e masurata o saptamana intreaga.' });

const b64uToBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
async function swReg() { if (!('serviceWorker' in navigator) || !window.isSecureContext) return null; return navigator.serviceWorker.register('/sw.js'); }
async function pushSection(el) {
  if (!el) return;
  if (me.publicDemo) { el.innerHTML = `<h3>${t('pushT')}</h3><p class="muted">${t('pushDemo')}</p>`; return; }
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone;
  if (!window.isSecureContext) { el.innerHTML = `<h3>${t('pushT')}</h3><p class="muted">${t('pushHttp')}</p>`; return; }
  if (!('PushManager' in window) || !('serviceWorker' in navigator)) { el.innerHTML = `<h3>${t('pushT')}</h3><p class="muted">${ios ? t('pushIOS') : t('pushHttp')}</p>`; return; }
  const reg = await swReg(); const sub = await reg.pushManager.getSubscription();
  const info = await api('/api/push' + (sub ? '?endpoint=' + encodeURIComponent(sub.endpoint) : ''));
  const on = !!(sub && info.subscribed); const mine = info.mine || info.topics;
  el.innerHTML = `<h3>${t('pushT')}</h3><p class="muted">${t('pushP')}${Notification.permission === 'denied' ? ' ' + t('pushDenied') : ''}</p>
    ${on ? `<p class="ok">${t('pushActive')}</p>` : ''}
    <p class="muted">${t('pushAlarm')}</p><div class="topics">${info.topics.map(k => `<label class="sw"><input type="checkbox" value="${k}" ${mine.includes(k) ? 'checked' : ''}><span><b>${t('topicsL')[k]}</b></span></label>`).join('')}</div>
    <div class="row2"><button class="btn ${on ? '' : 'primary'}" id="pon">${on ? t('pushOff') : t('pushOn')}</button>${on ? `<button class="btn" id="ptest">${t('pushTestB')}</button>` : ''}</div><p class="err" id="perr2"></p>`;
  const topics = () => [...el.querySelectorAll('.topics input:checked')].map(x => x.value);
  el.querySelectorAll('.topics input').forEach(x => x.onchange = async () => { const s = await reg.pushManager.getSubscription(); if (s) await api('/api/push', { lang, sub: s.toJSON(), topics: topics(), lang }); });
  el.querySelector('#pon').onclick = async () => {
    try {
      if (on) { await api('/api/push', { op: 'off', sub: sub.toJSON() }); await sub.unsubscribe(); return pushSection(el); }
      if (await Notification.requestPermission() !== 'granted') { el.querySelector('#perr2').textContent = t('pushDenied'); return; }
      const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(info.key) });
      await api('/api/push', { sub: s.toJSON(), topics: topics(), lang }); pushSection(el);
    } catch (x) { el.querySelector('#perr2').textContent = t('err') + ': ' + x.message; }
  };
  const tb = el.querySelector('#ptest'); if (tb) tb.onclick = async () => { const r = await api('/api/push', { op: 'test' }); el.querySelector('#perr2').textContent = t('pushSent', { n: r.sent }); };
}

// weekly heating card on the home page
// dynamic tariff: the next 24 hours, cheap hours green (Home stores heat), dear hours red (Home heats a little less)
async function dynCard(el) {
  let d; try { d = await api('/api/dyn'); } catch { return; } if (!d.on || !d.hours.length) return;
  const W = 340, H = 90, mx = Math.max(...d.hours.map(h => h.p), 1), mn = Math.min(0, ...d.hours.map(h => h.p)), bw = W / d.hours.length;
  const y = p => 70 - (p - mn) / (mx - mn || 1) * 62;
  const bars = d.hours.map((h, i) => `<rect x="${(i * bw + 1).toFixed(1)}" y="${Math.min(y(h.p), y(0)).toFixed(1)}" width="${(bw - 2).toFixed(1)}" height="${Math.max(1, Math.abs(y(0) - y(h.p))).toFixed(1)}" class="dy-${h.level}"><title>${new Date(h.at).toTimeString().slice(0, 5)} ${(h.p / 10).toLocaleString(lang, { maximumFractionDigits: 1 })} ct</title></rect>`).join('');
  const lab = d.hours.map((h, i) => new Date(h.at).getHours() % 6 === 0 ? `<text x="${(i * bw + bw / 2).toFixed(1)}" y="${H - 4}" class="pd-ax" text-anchor="middle">${String(new Date(h.at).getHours()).padStart(2, '0')}</text>` : '').join('');
  const nc = d.hours.filter(h => h.level === 'cheap').length, nd = d.hours.filter(h => h.level === 'dear').length;
  el.hidden = false;
  el.innerHTML = `<h3>${t('dyT')}</h3><svg viewBox="0 0 ${W} ${H}" class="pd-svg">${bars}${lab}</svg>
    <p class="muted small13"><span class="dy-k dy-cheap"></span> ${t('dyCheap', { n: nc, s: d.shift })} <span class="dy-k dy-dear"></span> ${t('dyDear', { n: nd, s: d.shift })}</p><p class="muted small13">${t('dyNow', { p: (d.hours[0].p / 10).toLocaleString(lang, { maximumFractionDigits: 1 }) })}</p>`;
}
// learned from hand changes: proposal to change the plan
async function learnCard(el) {
  if (!el || (me && me.publicDemo) || S.role === 'family') return; let r; try { r = await api('/api/learn'); } catch { return; }
  const x = (r.list || [])[0]; if (!x) { el.hidden = true; return; }
  const hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  el.hidden = false;
  el.innerHTML = `<b>${t('lnT')}</b><p>${t('lnQ', { r: esc(roomTr(x.room, lang)), d: t(x.day === 'work' ? 'lnWork' : 'lnWeekend'), h: hm(x.min), t: tmp(x.temp), p: tmp(x.plan), n: x.n })}</p>
    <div class="lc-b"><button class="btn primary small" id="lnyes">${t('lnYes')}</button><button class="btn small" id="lnno">${t('lnNo')}</button></div>`;
  el.querySelector('#lnyes').onclick = async () => { try { await api('/api/learn', { op: 'yes', id: x.id }); el.innerHTML = `<p>${t('lnDone')}</p>`; setTimeout(() => learnCard(el), 2500); } catch { el.innerHTML = `<p>${t('hsFail')}</p>`; } };
  el.querySelector('#lnno').onclick = async () => { await api('/api/learn', { op: 'no', id: x.id }).catch(() => {}); learnCard(el); };
}
// device check: shown on the home page only when Home noticed something
async function healthCard(el) {
  if (!el) return; let h; try { h = await api('/api/check'); } catch { return; }
  if (!h.list || !h.list.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="hc-h"><b>${t('hcT')}</b><button class="lnk" id="hcall">${t('hcMore')}</button></div>` + h.list.slice(0, 3).map(x => `<div class="hc-i"><b>${esc(roomTr(x.room, lang))}</b> ${t('hcS_' + x.kind)}</div>`).join('');
  el.querySelector('#hcall').onclick = () => healthSheet(h);
}
function healthSheet(h) {
  const v = x => ({ ...x, t: tmp(x.t), s: tmp(x.s), d: tmp(x.d), wall: tmp(x.wall) });
  const sh = openSheet(`<h2>${t('hcT')}</h2><p class="muted">${t('hcP')}</p>
    ${h.list.map(x => `<div class="hc-row"><b>${esc(roomTr(x.room, lang))}</b>${x.name && x.name !== x.room ? ` <small>${esc(x.name)}</small>` : ''}<p>${t('hcL_' + x.kind, v(x))}</p></div>`).join('')}
    ${me && me.publicDemo ? '' : `<label class="sw"><input type="checkbox" id="hcpush" ${h.push ? 'checked' : ''}><span><b>${t('hcPush')}</b></span></label>`}`);
  const c = sh.querySelector('#hcpush'); if (c) c.onchange = () => api('/api/check-push', { on: c.checked });
}
async function reviewSheet() {
  let r; try { r = await api('/api/review'); } catch { return; }
  const A = r.acts || {}, act = Object.entries(A).filter(([k, n]) => n > 0 && t('rvA_' + k) !== 'rvA_' + k);
  const pct = v => (v > 0 ? '+' : '') + v + ' %';
  openSheet(`<h2>${t('rvT')}</h2>
    <div class="rv-big"><div><b>${tmp(r.hours)} h</b><small>${t('rvHours')}</small></div>${r.eur ? `<div><b>${eur(r.eur.now)} €</b><small>${t('rvCost')}</small></div>` : ''}${r.out != null ? `<div><b>${tmp(r.out)}°</b><small>${t('rvOut')}</small></div>` : ''}</div>
    ${r.pct != null ? `<p>${t('rvVs', { p: pct(r.pct), h: tmp(r.prevHours) })}${r.prevOut != null && r.out != null && Math.abs(r.out - r.prevOut) >= 0.5 ? ' ' + t('rvWx', { d: tmp(Math.abs(r.out - r.prevOut)), w: r.out < r.prevOut ? t('rvColder') : t('rvWarmer') }) : ''}</p>` : `<p class="muted">${t('rvFirst')}</p>`}
    ${r.adj != null ? `<p><b class="${r.adj > 0 ? 'up' : 'down'}">${t('rvAdj', { p: pct(r.adj) })}</b></p><p class="muted small13">${t('rvAdjP')}</p>` : ''}
    <h3>${t('rvDid')}</h3>${act.length ? `<ul class="rv-list">${act.map(([k, n]) => `<li>${t('rvA_' + k, { n })}</li>`).join('')}</ul>` : `<p class="muted">${!r.since || Date.now() - new Date(r.since).getTime() < 6 * 86400000 ? t('rvCounting') : t('rvNone')}</p>`}
    ${r.warm && r.cool ? `<h3>${t('rvRooms')}</h3><p>${t('rvWarm', { r: esc(roomTr(r.warm.name, lang)), t: tmp(r.warm.t) })}<br>${t('rvCool', { r: esc(roomTr(r.cool.name, lang)), t: tmp(r.cool.t) })}</p>` : ''}`);
}
async function weekCard(el) {
  if (!el) return;
  try {
    const w = await api('/api/weekly');
    if (!w.hours && !w.prevHours) { el.remove(); return; }
    w.rooms = w.rooms.filter(r => r.h >= 0.05 || r.prev >= 0.05);
    const max = Math.max(1, ...w.rooms.map(r => Math.max(r.h, r.prev)));
    el.innerHTML = `<div class="wkh"><b>${t('weekT')}</b><span>${t('weekP', { t: tmp(w.hours) })}${w.pct != null ? ` · <em class="${w.pct > 0 ? 'up' : 'down'}">${t('weekVs', { p: (w.pct > 0 ? '+' : '') + w.pct + '%' })}</em>` : ''}${w.eur ? ` · <b>${t('weekEur', { e: eur(w.eur.now) })}</b> ${w.prevHours > 0 ? `<small>(${t('weekEurVs', { e: eur(w.eur.prev) })})</small>` : ''}` : ''}</span></div>
      <svg viewBox="0 0 340 ${w.rooms.length * 24}" class="wkbars">${w.rooms.map((r, i) => `<text x="0" y="${i * 24 + 15}" class="wkn">${esc(r.name)}</text><rect x="120" y="${i * 24 + 4}" width="${(r.prev / max * 170).toFixed(1)}" height="14" rx="4" class="wkp"/><rect x="120" y="${i * 24 + 7}" width="${(r.h / max * 170).toFixed(1)}" height="8" rx="4" class="wkc"/><text x="340" y="${i * 24 + 15}" text-anchor="end" class="wkv">${tmp(r.h)} h</text>`).join('')}</svg>`;
    el.insertAdjacentHTML('beforeend', `<button class="btn small wkmore" id="wkrev">${t('rvBtn')}</button>`); el.querySelector('#wkrev').onclick = reviewSheet;
  } catch { el.remove(); }
}
if (window.isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {});

// ── family accounts ──
Object.assign(L.de, { famT: 'Familie', famP: 'Weitere Personen mit eigenem Login: sie können Temperaturen ändern, lüften, Fenster als zu markieren und Benachrichtigungen bekommen, aber keine Zeitpläne, Räume oder Einstellungen ändern.', famAdd: 'Person hinzufügen', famName: 'Name', famPass: 'Passwort (mind. 8 Zeichen)', famDel: 'Entfernen', famDelQ: '{n} entfernen?', famIs: 'Angemeldet als {n} (Familie)', famNo: 'Das darf nur der Hauptnutzer ändern.', famMain: 'Hauptnutzer', famMember: 'Familie' });
Object.assign(L.en, { famT: 'Family', famP: 'More people with their own login: they can change temperatures, air rooms, mark windows closed and get notifications, but cannot change schedules, rooms or settings.', famAdd: 'Add person', famName: 'Name', famPass: 'Password (min. 8 characters)', famDel: 'Remove', famDelQ: 'Remove {n}?', famIs: 'Signed in as {n} (family)', famNo: 'Only the main user may change this.', famMain: 'Main user', famMember: 'Family' });
Object.assign(L.ro, { famT: 'Familie', famP: 'Alte persoane cu login propriu: pot schimba temperaturi, aerisi, marca geamuri inchise si primesc notificari, dar nu pot schimba programe, camere sau setari.', famAdd: 'Adauga persoana', famName: 'Nume', famPass: 'Parola (minim 8 caractere)', famDel: 'Sterge', famDelQ: 'Stergi pe {n}?', famIs: 'Conectat ca {n} (familie)', famNo: 'Doar utilizatorul principal poate schimba asta.', famMain: 'Utilizator principal', famMember: 'Familie' });
async function famSection(el) {
  if (!el) return;
  const { users, max } = await api('/api/users');
  const isF = u => /^family/.test(u.role || ''); const fam = users.filter(isF).length;
  el.innerHTML = `<h3>${t('famT')}</h3><p class="muted">${t('famP')}</p>
    <ul class="mlist famlist">${users.map(u => `<li><span>${esc(u.name)}</span><small>${isF(u) ? (u.role === 'family_full' ? t('famFullAcc') : t('famTempAcc')) : t('famMain')}</small>${isF(u) ? `<span class="fbtns"><button class="btn small" data-frole="${u.id}" data-full="${u.role === 'family_full' ? 0 : 1}">${u.role === 'family_full' ? t('famMakeTemp') : t('famMakeFull')}</button><button class="btn small" data-fpw="${u.id}" data-n="${esc(u.name)}">${t('famPw')}</button><button class="btn small" data-fdel="${u.id}" data-n="${esc(u.name)}">${t('famDel')}</button></span>` : '<span></span>'}</li>`).join('')}</ul>
    <p class="muted">${t('famCount', { n: fam, m: max })}</p>
    ${fam >= max ? `<p class="hint">${t('famFull', { m: max })}</p>`
      : `<form id="famf" class="famf"><input name="name" placeholder="${t('famName')}" maxlength="40" required autocomplete="off"><input name="pass" type="password" placeholder="${t('famPass')}" minlength="8" required autocomplete="new-password"><label class="sw"><input type="checkbox" name="full" checked><span><b>${t('famFullAcc')}</b><small>${t('famFullP')}</small></span></label><button class="btn">${t('famAdd')}</button></form>`}<p class="err" id="famerr"></p>`;
  el.querySelectorAll('[data-fdel]').forEach(b => b.onclick = async () => { if (confirm(t('famDelQ', { n: b.dataset.n }))) { await api('/api/users', { op: 'del', id: Number(b.dataset.fdel) }); famSection(el); } });
  el.querySelectorAll('[data-fpw]').forEach(b => b.onclick = async () => { const pw = prompt(t('famPwQ', { n: b.dataset.n })); if (!pw) return; if (pw.length < 8) return alert(t('pass8')); await api('/api/users', { op: 'pass', id: Number(b.dataset.fpw), pass: pw }); alert(t('famPwOk', { n: b.dataset.n })); });
  el.querySelectorAll('[data-frole]').forEach(b => b.onclick = async () => { await api('/api/users', { op: 'role', id: Number(b.dataset.frole), full: b.dataset.full === '1' }); famSection(el); });
  const ff = el.querySelector('#famf');
  if (ff) ff.onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await api('/api/users', { op: 'add', name: f.get('name'), pass: f.get('pass'), full: !!f.get('full') }); famSection(el); } catch (x) { el.querySelector('#famerr').textContent = x.code === 'pass8' ? t('pass8') : x.code === 'fammax' ? t('famFull', { m: max }) : x.code === 'exists' ? t('err') + ': ' + f.get('name') : t('err') + ': ' + x.message; } };
}
Object.assign(L.de, { famCount: '{n} von {m} Familien-Zugängen', famFull: 'Alle {m} Familien-Zugänge sind vergeben. Erst jemanden entfernen.' });
Object.assign(L.en, { famCount: '{n} of {m} family logins', famFull: 'All {m} family logins are in use. Remove someone first.' });
Object.assign(L.ro, { famCount: '{n} din {m} conturi de familie', famFull: 'Toate cele {m} conturi de familie sunt folosite. Sterge intai pe cineva.' });

// ── room follows a device (e.g. office warm while the PC is on) ──
Object.assign(L.de, { drT: 'Heizen, wenn ein Gerät an ist', drP: 'Zum Beispiel: Arbeitszimmer warm, solange der PC im Netzwerk ist. Gilt zusätzlich zum Zeitplan.', drDev: 'Gerät', drNone: '- aus -', drTemp: 'Temperatur', drFrom: 'von', drTo: 'bis', drOn: 'gerade an', drOff: 'gerade aus' });
Object.assign(L.en, { drT: 'Heat while a device is on', drP: 'For example: office warm while the PC is on the network. Works on top of the schedule.', drDev: 'Device', drNone: '- off -', drTemp: 'Temperature', drFrom: 'from', drTo: 'to', drOn: 'on now', drOff: 'off now' });
Object.assign(L.ro, { drT: 'Incalzeste cand un aparat e pornit', drP: 'De exemplu: biroul cald cat timp PC-ul e in retea. Merge pe langa program.', drDev: 'Aparat', drNone: '- oprit -', drTemp: 'Temperatura', drFrom: 'de la', drTo: 'pana la', drOn: 'pornit acum', drOff: 'oprit acum' });
async function devRuleBox(el, z) {
  if (!el) return;
  el.addEventListener('toggle', async () => {
    if (!el.open || el.dataset.loaded) return; el.dataset.loaded = 1;
    const box = el.querySelector('.drb');
    let P; try { P = await api('/api/presence'); } catch (x) { box.innerHTML = esc(x.message); return; }
    const r = (P.rules || {})[z.roomId] || { mac: '', temp: 21, from: '06:00', to: '23:00' };
    const all = [...P.phones.map(p => ({ mac: p.mac, host: p.name, last_seen: p.last_seen })), ...P.devices];
    const label = d => (d.host || d.vendor || d.mac) + ' · ' + (d.last_seen && Date.now() - d.last_seen < 7 * 60000 ? t('drOn') : t('drOff'));
    box.innerHTML = `<p class="muted">${t('drP')}</p><label>${t('drDev')}<select name="mac"><option value="">${t('drNone')}</option>${all.map(d => `<option value="${esc(d.mac)}" ${d.mac === r.mac ? 'selected' : ''}>${esc(label(d))}</option>`).join('')}</select></label>
      <div class="row3"><label>${t('drTemp')}<input name="temp" type="number" inputmode="decimal" min="5" max="25" step="0.5" value="${r.temp}"></label><label>${t('drFrom')}<input name="from" type="time" step="60" value="${r.from}"></label><label>${t('drTo')}<input name="to" type="time" step="60" value="${r.to === '24:00' ? '23:59' : r.to}"></label></div>
      <button class="btn" data-drs>${t('save')}</button><span class="ok" data-drok></span>`;
    box.querySelector('[data-drs]').onclick = async () => {
      const v = n => box.querySelector(`[name=${n}]`).value;
      await api('/api/devrule', { room: z.roomId, mac: v('mac') || null, temp: Number(v('temp')), from: v('from'), to: v('to') });
      box.querySelector('[data-drok]').textContent = ' ' + t('saved');
    };
  });
}

// ── holidays from a calendar link ──
Object.assign(L.de, { icsT: 'Kalender als Zeitplan', icsP: 'Link zu deinem Kalender (ICS, z. B. Google Kalender > Einstellungen > "Privatadresse im iCal-Format", oder iCloud-Freigabe). Home liest nur Titel, Beginn und Ende der Termine. Urlaub: Urlaubstemperatur. Unterwegs: Abwesend-Temperatur, solange der Termin dauert. Zu Hause (Homeoffice, krank, freier Tag): der Werktag wird wie ein Wochenendtag geheizt.', icsUrl: 'Kalender-Link (https:// oder webcal://)', icsMatch: 'Urlaub: Wörter im Titel', icsAway: 'Unterwegs: Wörter im Titel', icsHome: 'Zu Hause: Wörter im Titel', icsK_vac: 'Urlaub', icsK_away: 'Unterwegs', icsK_home: 'Zu Hause', icsSoon: 'Als Nächstes aus dem Kalender:', icsNext: 'Nächster Urlaub: {t}', icsNone: 'Keine passenden Termine im Kalender gefunden.', icsErr: 'Kalender nicht lesbar: {t}', icsDel: 'Entfernen' });
Object.assign(L.en, { icsT: 'Calendar as schedule', icsP: 'Link to your calendar (ICS, e.g. Google Calendar > Settings > "Secret address in iCal format", or an iCloud share). Home reads only the title, start and end of events. Holiday: vacation temperature. Out: away temperature while the event lasts. At home (home office, sick, day off): the workday is heated like a weekend day.', icsUrl: 'Calendar link (https:// or webcal://)', icsMatch: 'Holiday: words in the title', icsAway: 'Out: words in the title', icsHome: 'At home: words in the title', icsK_vac: 'Holiday', icsK_away: 'Out', icsK_home: 'At home', icsSoon: 'Next from the calendar:', icsNext: 'Next holiday: {t}', icsNone: 'No matching events found in the calendar.', icsErr: 'Calendar not readable: {t}', icsDel: 'Remove' });
Object.assign(L.ro, { icsT: 'Calendarul ca program', icsP: 'Linkul calendarului tau (ICS, ex. Google Calendar > Setari > "Adresa secreta in format iCal", sau partajare iCloud). Home citeste doar titlul, inceputul si sfarsitul evenimentelor. Concediu: temperatura de vacanta. Plecat: temperatura de absenta cat tine evenimentul. Acasa (home office, bolnav, liber): ziua lucratoare e incalzita ca o zi de weekend.', icsUrl: 'Link calendar (https:// sau webcal://)', icsMatch: 'Concediu: cuvinte in titlu', icsAway: 'Plecat: cuvinte in titlu', icsHome: 'Acasa: cuvinte in titlu', icsK_vac: 'Concediu', icsK_away: 'Plecat', icsK_home: 'Acasa', icsSoon: 'Urmeaza din calendar:', icsNext: 'Urmatorul concediu: {t}', icsNone: 'Niciun eveniment potrivit gasit in calendar.', icsErr: 'Calendarul nu poate fi citit: {t}', icsDel: 'Sterge' });
// first steps (owner 2026-12-11): a short checklist on the home page of a new Home until everything is set up
function startCard(el) {
  if (!el || me.publicDemo || S.role === 'family' || S.awayVia || localStorage.getItem('tl_gsdone')) return;
  const steps = [
    { k: 'heat', done: (S.zones || []).length > 0, go: () => { view = 'settings'; render(); } },
    { k: 'place', done: !!S.location, go: () => { view = 'settings'; render(); setTimeout(() => { const x = document.querySelector('[name=city], #loc, [data-f=general]'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'center' }); }, 400); } },
    { k: 'plan', done: (S.zones || []).some(z => z.sched), go: () => { view = 'plan'; render(); } },
    { k: 'phones', done: !!S.presence, go: () => { view = 'settings'; render(); setTimeout(() => { const x = document.getElementById('pres'); if (x) x.scrollIntoView({ block: 'start' }); }, 400); } },
  ];
  const n = steps.filter(x => x.done).length; if (n === steps.length) { localStorage.setItem('tl_gsdone', '1'); return; }
  el.hidden = false;
  el.innerHTML = `<div class="hc-h"><b>${t('gsT', { n, m: steps.length })}</b><button class="lnk" id="gsx">${t('gsHide')}</button></div><ol class="gs-l">${steps.map((x, i) => `<li class="${x.done ? 'gsd' : ''}"><span class="gs-n">${x.done ? '<svg viewBox="0 0 24 24" class="gs-ck" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : i + 1}</span><span><b>${t('gs_' + x.k)}</b><small>${t('gsP_' + x.k)}</small></span>${x.done ? '' : `<button class="btn small" data-gs="${i}">${t('gsGo')}</button>`}</li>`).join('')}</ol>`;
  el.querySelectorAll('[data-gs]').forEach(b => b.onclick = () => steps[Number(b.dataset.gs)].go());
  el.querySelector('#gsx').onclick = () => { localStorage.setItem('tl_gsdone', '1'); el.hidden = true; };
}
// iPhone widget: secret read-only link + a ready script for the free app Scriptable (a real home-screen widget)
async function widgetSection(el) {
  if (!el) return; const r = await api('/api/widget-key');
  // through the portal: the portal address (works away from home); else the address this page came from
  const portal = r.cloud ? (me.cloud ? location.origin : /\/\/(127\.|localhost|192\.168\.|10\.)/.test(r.cloud.url) ? null : r.cloud.url) : null;
  const link = r.key ? (portal ? `${portal}/api/widget?h=${encodeURIComponent(r.cloud.house)}&k=${r.key}` : `${location.origin}/api/widget?k=${r.key}`) : null;
  const script = link ? `// Home widget for Scriptable\nconst r = await new Request(${JSON.stringify(link)}).loadJSON()\nconst w = new ListWidget()\nw.backgroundColor = new Color('#fff7ef')\nconst h = w.addText(r.label + ' ' + (r.house == null ? '--' : r.house.toFixed(1).replace('.', ',')) + '°')\nh.font = Font.boldSystemFont(18)\nif (r.out != null) { const o = w.addText(r.outL + ' ' + r.out.toFixed(1).replace('.', ',') + '°'); o.font = Font.systemFont(12) }\nw.addSpacer(4)\nfor (const x of r.rooms.slice(0, config.widgetFamily === 'small' ? 3 : 6)) { const t = w.addText((x.h ? '● ' : '') + x.name + '  ' + (x.t == null ? '--' : x.t.toFixed(1).replace('.', ',')) + '°'); t.font = Font.systemFont(12) }\nif (r.next) { w.addSpacer(4); const n = w.addText(r.next.hm + ' ' + r.next.room + ' ' + r.next.temp + '°'); n.font = Font.systemFont(11); n.textColor = new Color('#c2410c') }\nw.refreshAfterDate = new Date(Date.now() + 15 * 60000)\nScript.setWidget(w); Script.complete()` : '';
  el.innerHTML = `<p class="muted">${t('wgP')}</p>${link ? `
    <label>${t('wgLink')}<input readonly value="${esc(link)}" id="wglink"></label>
    <h3>${t('wgS1')}</h3><ol class="wg-steps">${t('wgSteps').map(x => `<li>${x}</li>`).join('')}</ol>
    <textarea readonly rows="6" id="wgscript">${esc(script)}</textarea><div class="row2"><button class="btn small" id="wgcopy">${t('wgCopy')}</button><button class="btn small" id="wgnew">${t('wgNew')}</button><button class="btn small" id="wgoff">${t('wgOff')}</button></div>
    <h3>${t('wgS2')}</h3><p class="muted">${t('wgShort')}</p>` : `<button class="btn primary" id="wgnew">${t('wgMake')}</button>`}`;
  const cp = el.querySelector('#wgcopy'); if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(script); cp.textContent = t('wgCopied'); } catch { el.querySelector('#wgscript').select(); } };
  el.querySelector('#wgnew').onclick = async () => { await api('/api/widget-key', { op: 'new' }); widgetSection(el); };
  const off = el.querySelector('#wgoff'); if (off) off.onclick = async () => { await api('/api/widget-key', { op: 'off' }); widgetSection(el); };
}
async function icsSection(el) {
  if (!el || me.publicDemo) { if (el) el.remove(); return; }
  const { cfg, cache } = await api('/api/ics');
  const fmt = ms => new Date(ms).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { day: 'numeric', month: 'short' });
  const nx = cache && (cache.events || []).find(e => e.to > Date.now());
  const soon = cache ? (cache.events || []).filter(e => e.to > Date.now()).slice(0, 4) : [];
  el.innerHTML = `<h3>${t('icsT')}</h3><p class="muted">${t('icsP')}</p>
    <form id="icsf" class="famf"><input name="url" type="url" inputmode="url" placeholder="${t('icsUrl')}" value="${esc(cfg ? cfg.url : '')}" autocomplete="off">
    <label>${t('icsMatch')}<input name="match" value="${esc((cfg && cfg.match ? cfg.match : 'urlaub|ferien|vacation|holiday|concediu|vacanta').split('|').join(', '))}"></label>
    <label>${t('icsAway')}<input name="away" value="${esc((cfg && cfg.away != null ? cfg.away : 'dienstreise|geschäftsreise|business trip|unterwegs|auswärts|delegatie|deplasare|plecat').split('|').join(', '))}"></label>
    <label>${t('icsHome')}<input name="home" value="${esc((cfg && cfg.home != null ? cfg.home : 'home ?office|homeoffice|zu hause|daheim|krank|work from home|wfh|sick|day off|acasa|liber|bolnav').split('|').join(', '))}"></label>
    <div class="row2"><button class="btn primary">${t('save')}</button>${cfg ? `<button type="button" class="btn" id="icsx">${t('icsDel')}</button>` : ''}</div></form>
    ${cfg ? `<p class="${cache && cache.error ? 'err' : 'muted'}">${cache && cache.error ? t('icsErr', { t: esc(cache.error) }) : soon.length ? t('icsSoon') + '<br>' + soon.map(e => `${t('icsK_' + (e.kind || 'vac'))}: ${esc(e.title)}, ${fmt(e.from)}${fmt(e.to - 1) !== fmt(e.from) ? ' - ' + fmt(e.to - 1) : ''}`).join('<br>') : t('icsNone')}</p>` : ''}`;
  const kw = v => String(v || '').split(',').map(w => w.trim().replace(/[.*+^${}()|[\]\\]/g, '')).filter(Boolean).join('|');   // '?' kept: 'home ?office'
  el.querySelector('#icsf').onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); try { await api('/api/ics', { url: f.get('url'), match: kw(f.get('match')), away: kw(f.get('away')), home: kw(f.get('home')) }); } catch (x) { alert(t('err') + ': ' + x.message); } icsSection(el); };
  const x = el.querySelector('#icsx'); if (x) x.onclick = async () => { await api('/api/ics', { url: '' }); icsSection(el); };
}

// settings as a list of collapsible sections (like the iPhone settings): short page, tap to open
function foldSettings() {
  const cards = [...document.querySelectorAll('#app > .card, #app > form.card, #app > section.card')];
  cards.forEach((c, i) => {
    const h = c.querySelector(':scope > h3'); if (!h || c.dataset.fold) return;
    c.dataset.fold = 1;
    const d = document.createElement('details'); d.className = 'fold'; const sm = document.createElement('summary'); sm.textContent = h.textContent; h.remove();
    d.appendChild(sm); while (c.firstChild) d.appendChild(c.firstChild); c.appendChild(d);
    const key = 'tl_fold_' + sm.textContent; if (localStorage.getItem(key) === '1') d.open = true;
    d.addEventListener('toggle', () => localStorage.setItem(key, d.open ? '1' : '0'));
  });
}

// ── money: price per kWh -> what heating costs and what the proposals save, in euros ──
Object.assign(L.de, { mnT: 'Was kostet das Heizen?', mnP: 'Preis und Jahresverbrauch stehen auf der Rechnung (Gas, Öl, Strom); ohne Preis nehmen wir den aktuellen Durchschnittspreis. Mit der Wohnfläche dazu gibt es die Energieklasse und die Kosten pro m². Ohne Verbrauch schätzen wir ihn aus der Fläche und der gemessenen Dämmung.', mnFuel: 'Heizung', mnFuels: { gas: 'Gas', oil: 'Heizöl', heatpump: 'Wärmepumpe (Strom)', district: 'Fernwärme', power: 'Strom direkt' }, mnPrice: 'Preis pro kWh (EUR)', mnKwh: 'Verbrauch pro Jahr (kWh)', mnArea: 'Wohnfläche (m²)', mnCost: 'Heizen kostet ca. {c} EUR im Jahr', mnSave: 'Mit allen Spar-Vorschlägen: ca. {s} EUR weniger pro Jahr', mnEst: 'Verbrauch geschätzt: {k} kWh', mnCls: 'Energieklasse {c}: {v} kWh pro m² im Jahr', mnAvg: '{p}% {d} als eine durchschnittliche Wohnung', mnBelow: 'weniger', mnAbove: 'mehr', mnM2: 'ca. {e} EUR pro m² im Monat', mnRoom: ' · ca. {s} EUR/Jahr', mnSet: 'Preis eintragen', mnEdit: 'Preis ändern', weekEur: 'ca. {e} EUR', weekEurVs: 'Vorwoche {e} EUR' });
Object.assign(L.en, { mnT: 'What does heating cost?', mnP: 'Price and yearly use are on the bill (gas, oil, power); without a price we use the current average price. Add the floor area to get the energy class and the cost per m². Without the yearly use we estimate it from the area and the measured insulation.', mnFuel: 'Heating', mnFuels: { gas: 'Gas', oil: 'Heating oil', heatpump: 'Heat pump (power)', district: 'District heating', power: 'Direct electric' }, mnPrice: 'Price per kWh (EUR)', mnKwh: 'Use per year (kWh)', mnArea: 'Floor area (m²)', mnCost: 'Heating costs about {c} EUR a year', mnSave: 'With all proposals: about {s} EUR less per year', mnEst: 'use estimated: {k} kWh', mnCls: 'Energy class {c}: {v} kWh per m² a year', mnAvg: '{p}% {d} than an average flat', mnBelow: 'less', mnAbove: 'more', mnM2: 'about {e} EUR per m² a month', mnRoom: ' · about {s} EUR/year', mnSet: 'Enter the price', mnEdit: 'Change price', weekEur: 'about {e} EUR', weekEurVs: 'week before {e} EUR' });
Object.assign(L.ro, { mnT: 'Cat costa incalzirea?', mnP: 'Pretul si consumul anual sunt pe factura (gaz, motorina, curent); fara pret folosim pretul mediu actual. Cu suprafata apartamentului primesti si clasa energetica si costul pe m². Fara consum il estimam din suprafata si izolatia masurata.', mnFuel: 'Incalzire', mnFuels: { gas: 'Gaz', oil: 'Motorina', heatpump: 'Pompa de caldura (curent)', district: 'Termoficare', power: 'Curent direct' }, mnPrice: 'Pret pe kWh (EUR)', mnKwh: 'Consum pe an (kWh)', mnArea: 'Suprafata apartamentului (m²)', mnCost: 'Incalzirea costa cam {c} EUR pe an', mnSave: 'Cu toate propunerile: cam {s} EUR mai putin pe an', mnEst: 'consum estimat: {k} kWh', mnCls: 'Clasa energetica {c}: {v} kWh pe m² pe an', mnAvg: 'cu {p}% {d} decat un apartament mediu', mnBelow: 'mai putin', mnAbove: 'mai mult', mnM2: 'cam {e} EUR pe m² pe luna', mnRoom: ' · cam {s} EUR/an', mnSet: 'Pune pretul', mnEdit: 'Schimba pretul', weekEur: 'cam {e} EUR', weekEurVs: 'saptamana trecuta {e} EUR' });
const FUELS = ['gas', 'oil', 'heatpump', 'district', 'power'];
const eur = v => Number(v).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { maximumFractionDigits: v < 10 ? 2 : 0, minimumFractionDigits: v < 10 ? 2 : 0 });
const eur3 = v => Number(v).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { maximumFractionDigits: 3, minimumFractionDigits: 2 });
function eurRoom(e, aid) { const r = e.money && e.money.rooms.find(x => x.aid === aid); return r && r.saveYear ? t('mnRoom', { s: eur(r.saveYear) }) : ''; }
const unitOf = f => f === 'oil' ? t('mnL1') : 'kWh';
function moneyCard(e, total) {
  const m = e.money, tf = e.tariff || { fuel: 'gas', auto: true }, std = e.std || { prices: {} }, ef = e.eff;
  const fuel = tf.fuel || 'gas', auto = tf.auto || !(tf.price > 0);
  const stdLine = f => t('mnStd', { p: eur3(std.prices[f]), u: unitOf(f), y: std.year }) + (std.source === 'live' && std.updated ? ' · ' + t('mnUpd', { d: new Date(std.updated).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE') }) : '');
  const form = `<form id="mnf" class="mnf" ${m ? 'hidden' : ''}><p class="muted">${t('mnP')}</p>
    <label>${t('mnFuel')}<select name="fuel">${FUELS.map(k => `<option value="${k}" ${fuel === k ? 'selected' : ''}>${t('mnFuels')[k]}</option>`).join('')}</select></label>
    <label>${t('mnArea')}<input name="area" inputmode="numeric" value="${tf.area || ''}" placeholder="80"></label>
    <label class="sw"><input type="checkbox" name="auto" ${auto ? 'checked' : ''}><span><b>${t('mnAuto')}</b><small id="mnstd">${stdLine(fuel)}</small></span></label>
    <div class="row2 mnr"><label id="mnpl">${t('mnPriceU', { u: unitOf(fuel) })}<input name="price" inputmode="decimal" value="${!auto && tf.price ? String(tf.price).replace('.', ',') : ''}" ${auto ? 'disabled' : ''}></label><label id="mnkl">${t('mnUse', { u: fuel === 'oil' ? t('mnLitre') : 'kWh' })}<input name="kwhYear" inputmode="numeric" value="${tf.kwhYear || ''}" placeholder="${fuel === 'oil' ? 1200 : 12000}"></label></div>
    <button class="btn primary">${t('save')}</button></form>`;
  const priceTxt = ef ? `${eur3(ef.unitPrice)} EUR/${ef.unit}${ef.auto ? ' (' + t('mnStdShort', { y: ef.std.year }) + (ef.std.source === 'live' ? ', ' + t('mnLive') : '') + ')' : ''}` : '';
  return `<section class="card money">${m ? `<b class="mnc">${t('mnCost', { c: eur(m.costYear) })}</b>
      ${m.saveYear ? `<b class="mns">${t('mnSave', { s: eur(m.saveYear) })}</b>` : total != null ? `<b>${t('enTotal', { t: total })}</b>` : ''}
      ${m.cls ? `<p class="mncls"><span class="ecls c${m.cls.replace('+', 'p')}">${m.cls}</span>${t('mnCls', { c: m.cls, v: m.perM2 })}${m.vsAvg ? ' · ' + t('mnAvg', { p: Math.abs(m.vsAvg), d: m.vsAvg < 0 ? t('mnBelow') : t('mnAbove') }) : ''}</p>` : ''}
      ${m.eurM2Month ? `<p class="muted">${t('mnM2', { e: eur(m.eurM2Month) })}</p>` : ''}
      ${m.co2 ? `<p class="muted">${t('mnCo2', { t: m.co2.t.toLocaleString(lang), e: eur(m.co2.now), a: eur(m.co2.at100 - m.co2.now), b: eur(m.co2.at150 - m.co2.now) })}</p>` : ''}
      <p class="muted">${t('mnFuels')[ef.fuel]} · ${m.estimated ? t('mnEst', { k: m.kwhYear.toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE') }) + ' · ' : ''}${m.fromMeter ? t('mrFrom', { k: m.kwhYear.toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE') }) + ' · ' : ''}${priceTxt} · <button type="button" class="lnk" id="mne">${t('mnEdit')}</button></p>`
    : `<h3>${t('mnT')}</h3>${total != null ? `<p><b>${t('enTotal', { t: total })}</b></p>` : ''}`}${form}${e.meter ? '<div id="mtr"></div>' : ''}</section>${flowCard(e.flow)}`;
}
function flowCard(f) {
  if (!f) return ''; const o = f.out != null ? tmp(f.out) : '';
  const body = f.state === 'wait' ? `<p class="muted">${t('flWait', { n: f.cold })}</p>`
    : f.state === 'lower' ? `<p><b>${t('flLower')}</b></p><p>${t('flLowerP', { o, r: esc(roomTr(f.slow.name, lang)), v: tmp(f.slow.rate) })}</p><p class="muted">${t('flHow')}</p>`
    : f.state === 'keep' ? `<p><b>${t('flKeep')}</b></p><p>${t('flKeepP', { o, r: f.tight.map(x => esc(roomTr(x, lang))).join(', ') })}</p>`
    : `<p><b>${t('flOk')}</b></p><p class="muted">${t('flOkP', { o, r: esc(roomTr(f.slow.name, lang)), v: tmp(f.slow.rate) })}</p>`;
  const list = f.rooms ? `<details><summary class="muted">${t('flRooms')}</summary>${f.rooms.map(r => `<p class="muted small13">${esc(r.name)}: ${t('flRoom', { v: tmp(r.rate), d: r.duty })}</p>`).join('')}</details>` : '';
  return `<section class="card"><h3>${t('flT')}</h3>${body}${list}</section>`;
}
function bindMoney(e) {
  if ($('#mtr')) meterBox($('#mtr'), e.meter, e.money);
  const f = $('#mnf'); if (!f) return; const std = e.std || { prices: {} };
  const ed = $('#mne'); if (ed) ed.onclick = () => { f.hidden = false; ed.remove(); };
  const sync = () => {
    const fu = f.fuel.value; f.price.disabled = f.auto.checked;
    $('#mnpl').firstChild.textContent = t('mnPriceU', { u: unitOf(fu) }); $('#mnkl').firstChild.textContent = t('mnUse', { u: fu === 'oil' ? t('mnLitre') : 'kWh' });
    f.kwhYear.placeholder = fu === 'oil' ? 1200 : 12000; f.price.placeholder = eur3(std.prices[fu] || '');
    $('#mnstd').textContent = t('mnStd', { p: eur3(std.prices[fu]), u: unitOf(fu), y: std.year }) + (std.sources && std.sources[fu] ? ' · ' + t('mnSrc') + ': ' + std.sources[fu] : '');
  };
  f.fuel.onchange = () => { f.kwhYear.value = ''; sync(); }; f.auto.onchange = sync; sync();
  f.onsubmit = async ev => { ev.preventDefault(); try { await api('/api/tariff', { fuel: f.fuel.value, auto: f.auto.checked, price: f.price.value, kwhYear: f.kwhYear.value, area: f.area.value }); energyView(); } catch (x) { alert(t(x.code === 'price' ? 'mnBadPrice' : 'err') + (x.code === 'price' ? '' : ': ' + x.message)); } };
}
Object.assign(L.de, { mnFuels: { gas: 'Gas', oil: 'Heizöl', heatpump: 'Wärmepumpe (Strom)', district: 'Fernwärme', power: 'Strom direkt' }, mnAuto: 'Standardpreis verwenden (automatisch aktuell)', mnStd: 'Durchschnitt {y}: {p} EUR pro {u}', mnUpd: 'aktualisiert {d}', mnStdShort: 'Standardpreis {y}', mnLive: 'automatisch aktuell', mnPriceU: 'Mein Preis pro {u} (EUR)', mnUse: 'Verbrauch pro Jahr ({u})', mnLitre: 'Liter', mnL1: 'Liter', mnBadPrice: 'Bitte einen gültigen Preis eintragen oder den Standardpreis wählen.' });
Object.assign(L.en, { mnFuels: { gas: 'Gas', oil: 'Heating oil', heatpump: 'Heat pump (power)', district: 'District heating', power: 'Direct electric' }, mnAuto: 'Use the standard price (updated automatically)', mnStd: 'Average {y}: {p} EUR per {u}', mnUpd: 'updated {d}', mnStdShort: 'standard price {y}', mnLive: 'kept up to date', mnPriceU: 'My price per {u} (EUR)', mnUse: 'Use per year ({u})', mnLitre: 'litres', mnL1: 'litre', mnBadPrice: 'Please enter a valid price or choose the standard price.' });
Object.assign(L.ro, { mnFuels: { gas: 'Gaz', oil: 'Motorina de incalzire', heatpump: 'Pompa de caldura (curent)', district: 'Termoficare', power: 'Curent direct' }, mnAuto: 'Foloseste pretul standard (actualizat automat)', mnStd: 'Media {y}: {p} EUR pe {u}', mnUpd: 'actualizat {d}', mnStdShort: 'pret standard {y}', mnLive: 'actualizat automat', mnPriceU: 'Pretul meu pe {u} (EUR)', mnUse: 'Consum pe an ({u})', mnLitre: 'litri', mnL1: 'litru', mnBadPrice: 'Pune un pret valid sau alege pretul standard.' });

// ── meter readings: what the meter really says -> real use, and the yearly figure scaled by the weather ──
function meterBox(box, mt, money) {
  const dfmt = d => new Date(d + 'T12:00:00').toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE');
  const num = v => Number(v).toLocaleString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE');
  const u = mt.use, tk = mt.tank, unit = tk ? t('mnLitre') : mt.unit === 'm3' ? 'm³' : 'kWh', today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const last = mt.reads.slice(-6).reverse();
  box.innerHTML = `<h3>${t(tk ? 'mrTankT' : 'mrT')}</h3><p class="muted">${t(tk ? 'mrTankP' : 'mrP')}</p>
    ${u ? `<p><b>${tk ? t('mrTankUse', { l: num(u.units), k: num(u.kwh), d: u.days }) : t('mrUse', { k: num(u.kwh), d: u.days, p: num(u.perDay) })}</b>${money && money.price ? ' · ' + t('mrEur', { e: eur(u.kwh * money.price) }) : ''}</p>
      ${u.year ? `<p class="muted">${t('mrYear', { k: num(u.year) })}${money && money.fromMeter ? ' ' + t('mrUsed') : ''}</p>` : `<p class="muted">${t('mrNoYear')}</p>`}` : `<p class="muted">${t(mt.reads.length ? 'mrOne' : 'mrNone')}</p>`}
    ${tk && mt.forecast ? `<p><b>${mt.forecast.on ? t('mrTankOn', { l: num(mt.forecast.now), d: dfmt(mt.forecast.on), n: mt.forecast.days }) : t('mrTankLong', { l: num(mt.forecast.now) })}</b></p><p class="muted small13">${t('mrTankHow', { r: num(mt.forecast.reserve) })}</p>` : tk && mt.reads.length ? `<p class="muted small13">${t('mrTankWait')}</p>` : ''}
    <div class="mtl">${last.map(r => `<div class="mtrow"><span>${dfmt(r.d)}</span><b>${num(r.v)} ${unit}</b><button class="lnk small13" data-mdel="${r.d}">${t('mrDel')}</button></div>`).join('')}</div>
    <form id="mtf" class="row2"><label>${t('mrDate')}<input type="date" name="d" value="${today}" max="${today}"></label><label>${t(tk ? 'mrTankVal' : 'mrVal', { u: unit })}<input name="v" inputmode="decimal" required></label></form>
    <button class="btn" id="mtadd">${t('mrSave')}</button><p class="err" id="mterr"></p>
    ${tk ? `<details><summary class="muted">${t('mrTankSet')}</summary><label>${t('mrReserve')}<select id="mrres">${[0, 100, 200, 300, 500].map(v => `<option value="${v}" ${Number(mt.reserve ?? 200) === v ? 'selected' : ''}>${num(v)} ${unit}</option>`).join('')}</select></label>
      <label class="sw"><input type="checkbox" id="mrrem" ${mt.remind !== false ? 'checked' : ''}><span><b>${t('mrRemind')}</b></span></label></details>` : ''}
    <details ${tk ? 'hidden' : ''}><summary class="muted">${t('mrUnitT')}</summary>
      <label>${t('mrUnit')}<select id="mtunit"><option value="m3" ${mt.unit === 'm3' ? 'selected' : ''}>m³ (${t('mrGas')})</option><option value="kWh" ${mt.unit === 'kWh' ? 'selected' : ''}>kWh</option></select></label>
      <label ${mt.unit === 'm3' ? '' : 'hidden'} id="mtfl">${t('mrFactor')}<input id="mtfac" inputmode="decimal" value="${String(mt.factor).replace('.', lang === 'en' ? '.' : ',')}"></label><p class="muted">${t('mrFactorP')}</p></details>`;
  const save = async b => { try { const r = await api('/api/meter', b); meterBox(box, r.meter, money); } catch (x) { box.querySelector('#mterr').textContent = t(x.code === 'order' ? 'mrOrder' : x.code === 'reading' ? 'mrBad' : 'err'); } };
  box.querySelector('#mtadd').onclick = () => { const f = box.querySelector('#mtf'); if (!f.v.value.trim()) return f.v.focus(); save({ d: f.d.value, v: f.v.value }); };
  box.querySelectorAll('[data-mdel]').forEach(b => b.onclick = () => { if (confirm(t('mrDelQ'))) save({ del: b.dataset.mdel }); });
  const rs = box.querySelector('#mrres'); if (rs) rs.onchange = () => save({ reserve: Number(rs.value) });
  const rm = box.querySelector('#mrrem'); if (rm) rm.onchange = () => save({ remind: rm.checked });
  box.querySelector('#mtunit').onchange = ev => save({ unit: ev.target.value });
  box.querySelector('#mtfac').onchange = ev => save({ factor: ev.target.value });
}
Object.assign(L.de, { flT: 'Vorlauftemperatur der Heizung', flWait: 'Home braucht noch ein paar kalte Tage (Tagesmittel bis 5°, bisher {n} von 3), um zu sagen, ob die Heizung mit weniger heißem Wasser auskommt.', flLower: 'Die Heizung kann wahrscheinlich mit weniger heißem Wasser auskommen.', flLowerP: 'Selbst bei {o}° draußen heizen alle Räume schnell auf (am langsamsten {r} mit {v}° pro Stunde) und halten die Temperatur mit wenig Heizzeit.', flHow: 'Versuch: an der Heizung die Heizkurve oder den Vorlauf um etwa 5 Grad senken und eine Woche beobachten. Home sagt dir hier, ob noch alle Räume gut warm werden. Weniger heißes Wasser heißt weniger Verluste. Home selbst ändert an der Heizung nichts.', flKeep: 'Den Vorlauf nicht senken.', flKeepP: 'Bei {o}° draußen wird es schon knapp in: {r} (heizt langsam auf oder fast die ganze Zeit).', flOk: 'Der Vorlauf passt.', flOkP: 'Bei {o}° draußen werden alle Räume warm, mit etwas Reserve (am langsamsten {r} mit {v}° pro Stunde). Mehr senken würde knapp.', flRooms: 'Räume an kalten Tagen', flRoom: '{v}° pro Stunde aufheizen, hält die Temperatur mit {d} % Heizzeit', mrT: 'Zählerstände', mrTankOn: 'Jetzt etwa {l} Liter. Reicht bis etwa {d} (noch {n} Tage).', mrTankLong: 'Jetzt etwa {l} Liter. Reicht länger als zwei Jahre.', mrTankHow: 'Gerechnet mit deinem gemessenen Verbrauch pro Kältegrad, der Wettervorhersage für 16 Tage und danach einem normalen Jahr, bis {r} Liter Rest (den Rest saugt die Pumpe nicht mehr). Je mehr Stände, desto genauer.', mrTankWait: 'Mit zwei Ständen über mindestens eine kältere Woche sagt Home dir, wie lange das Öl noch reicht.', mrTankSet: 'Rest und Erinnerung', mrReserve: 'Rest, der im Tank bleibt', mrRemind: '4 Wochen vorher erinnern (Mitteilung)', mrTankT: 'Ölstand im Tank', mrTankP: 'Trag ab und zu ein, wie viele Liter noch im Tank sind (Anzeige am Tank oder Peilstab). Home rechnet daraus den echten Verbrauch und, mit dem gemessenen Wetter, aufs Jahr hoch. Nach einer Lieferung einfach den neuen Stand eintragen: die Zeit mit der Lieferung wird übersprungen.', mrTankUse: '{l} Liter ({k} kWh) in {d} Tagen', mrTankVal: 'Liter im Tank', mrFrom: '{k} kWh im Jahr laut Zähler', mrP: 'Trag ab und zu den Stand vom Gas- oder Wärmezähler ein (z. B. jeden Monatsanfang). Home rechnet daraus den echten Verbrauch und, mit dem gemessenen Wetter, aufs ganze Jahr hoch. Warmwasser ist mit drin.', mrUse: '{k} kWh in {d} Tagen ({p} kWh pro Tag)', mrEur: 'etwa {e} EUR', mrYear: 'Aufs Jahr hochgerechnet: {k} kWh.', mrUsed: 'Die Kosten oben rechnen damit.', mrNoYear: 'Für die Hochrechnung fehlen noch Wetterdaten aus dem Zeitraum (oder es war zu warm zum Heizen).', mrOne: 'Noch ein Stand, dann siehst du den Verbrauch.', mrNone: 'Noch keine Zählerstände.', mrDel: 'löschen', mrDelQ: 'Diesen Zählerstand löschen?', mrDate: 'Datum', mrVal: 'Stand ({u})', mrSave: 'Stand speichern', mrOrder: 'Der Stand passt nicht zu den anderen (ein Zähler läuft nur vorwärts).', mrBad: 'Bitte Datum und Zahl prüfen.', mrUnitT: 'Einheit des Zählers', mrUnit: 'Der Zähler zeigt', mrGas: 'Gaszähler', mrFactor: 'kWh pro m³', mrFactorP: 'Steht auf der Gasrechnung (Brennwert x Zustandszahl), meist zwischen 9,5 und 11,5.' });
Object.assign(L.en, { flT: 'Flow temperature of the heating', flWait: 'Home needs a few more cold days (daily mean up to 5°, so far {n} of 3) to tell whether the heating could work with cooler water.', flLower: 'The heating can probably work with cooler water.', flLowerP: 'Even at {o}° outside every room warms up fast (slowest: {r} at {v}° per hour) and holds the temperature with little heating time.', flHow: 'Try: lower the heating curve or flow temperature on the boiler by about 5 degrees and watch for a week. Home tells you here whether all rooms still get warm. Cooler water means smaller losses. Home itself changes nothing on the boiler.', flKeep: 'Do not lower the flow temperature.', flKeepP: 'At {o}° outside it is already tight in: {r} (slow warm-up or heating almost all the time).', flOk: 'The flow temperature fits.', flOkP: 'At {o}° outside every room gets warm with some reserve (slowest: {r} at {v}° per hour). Lowering more would get tight.', flRooms: 'Rooms on cold days', flRoom: 'warms {v}° per hour, holds the temperature with {d} % heating time', mrT: 'Meter readings', mrTankOn: 'Now about {l} litres. Lasts until about {d} ({n} more days).', mrTankLong: 'Now about {l} litres. Lasts more than two years.', mrTankHow: 'Worked out from your measured use per degree of cold, the 16-day weather forecast and a normal year after that, down to {r} litres left (the pump cannot take the rest). The more readings, the more exact.', mrTankWait: 'With two readings over at least a colder week Home tells you how long the oil lasts.', mrTankSet: 'Reserve and reminder', mrReserve: 'Reserve left in the tank', mrRemind: 'Remind me 4 weeks before (notification)', mrTankT: 'Oil level in the tank', mrTankP: 'Now and then, enter how many litres are left in the tank (gauge or dipstick). Home works out the real use from it and, with the measured weather, scales it to a year. After a delivery just enter the new level: the period with the delivery is skipped.', mrTankUse: '{l} litres ({k} kWh) in {d} days', mrTankVal: 'Litres in the tank', mrFrom: '{k} kWh a year from the meter', mrP: 'Now and then, enter what the gas or heat meter shows (e.g. at the start of each month). Home works out the real use from it and, with the measured weather, scales it up to a whole year. Hot water is included.', mrUse: '{k} kWh in {d} days ({p} kWh per day)', mrEur: 'about {e} EUR', mrYear: 'Scaled to a year: {k} kWh.', mrUsed: 'The costs above use this.', mrNoYear: 'For the yearly figure weather data from that period is still missing (or it was too warm to heat).', mrOne: 'One more reading and you see the use.', mrNone: 'No readings yet.', mrDel: 'delete', mrDelQ: 'Delete this reading?', mrDate: 'Date', mrVal: 'Reading ({u})', mrSave: 'Save reading', mrOrder: 'This reading does not fit the others (a meter only counts up).', mrBad: 'Please check the date and the number.', mrUnitT: 'Meter unit', mrUnit: 'The meter shows', mrGas: 'gas meter', mrFactor: 'kWh per m³', mrFactorP: 'It is on the gas bill (calorific value x correction factor), usually between 9.5 and 11.5.' });
Object.assign(L.ro, { flT: 'Temperatura turului la centrala', flWait: 'Home mai are nevoie de cateva zile reci (media zilei pana la 5°, pana acum {n} din 3) ca sa spuna daca centrala s-ar descurca si cu apa mai putin fierbinte.', flLower: 'Centrala se poate descurca, probabil, si cu apa mai putin fierbinte.', flLowerP: 'Chiar si la {o}° afara toate camerele se incalzesc repede (cea mai lenta: {r}, cu {v}° pe ora) si tin temperatura cu putin timp de incalzire.', flHow: 'Incearca: la centrala, coboara curba de incalzire sau turul cu vreo 5 grade si urmareste o saptamana. Aici iti spune Home daca toate camerele se mai incalzesc bine. Apa mai putin fierbinte inseamna pierderi mai mici. Home nu schimba nimic la centrala.', flKeep: 'Nu cobori turul.', flKeepP: 'La {o}° afara e deja la limita in: {r} (se incalzeste greu sau incalzeste aproape tot timpul).', flOk: 'Turul e potrivit.', flOkP: 'La {o}° afara toate camerele se incalzesc, cu ceva rezerva (cea mai lenta: {r}, cu {v}° pe ora). Mai jos ar fi la limita.', flRooms: 'Camerele in zilele reci', flRoom: 'se incalzeste cu {v}° pe ora, tine temperatura cu {d} % timp de incalzire', mrT: 'Citiri contor', mrTankOn: 'Acum cam {l} litri. Ajunge pana pe la {d} (inca {n} zile).', mrTankLong: 'Acum cam {l} litri. Ajunge mai mult de doi ani.', mrTankHow: 'Calculat din consumul tau masurat pe grad de frig, prognoza meteo pe 16 zile si apoi un an normal, pana la {r} litri ramasi (restul pompa nu-l mai trage). Cu cat mai multe citiri, cu atat mai exact.', mrTankWait: 'Cu doua citiri peste cel putin o saptamana mai rece, Home iti spune cat mai ajunge motorina.', mrTankSet: 'Rezerva si amintire', mrReserve: 'Rezerva care ramane in rezervor', mrRemind: 'Aminteste-mi cu 4 saptamani inainte (notificare)', mrTankT: 'Motorina din rezervor', mrTankP: 'Din cand in cand trece cati litri mai sunt in rezervor (indicatorul de pe rezervor sau tija). Home calculeaza din asta consumul real si, cu vremea masurata, il extinde pe un an. Dupa o livrare trece pur si simplu noul nivel: perioada cu livrarea e sarita.', mrTankUse: '{l} litri ({k} kWh) in {d} zile', mrTankVal: 'Litri in rezervor', mrFrom: '{k} kWh pe an dupa contor', mrP: 'Din cand in cand trece ce arata contorul de gaz sau de caldura (de ex. la inceputul fiecarei luni). Home calculeaza din asta consumul real si, cu vremea masurata, il extinde pe tot anul. Apa calda e inclusa.', mrUse: '{k} kWh in {d} zile ({p} kWh pe zi)', mrEur: 'cam {e} EUR', mrYear: 'Extins pe un an: {k} kWh.', mrUsed: 'Costurile de mai sus folosesc asta.', mrNoYear: 'Pentru calculul pe an lipsesc inca datele meteo din perioada (sau a fost prea cald de incalzit).', mrOne: 'Inca o citire si vezi consumul.', mrNone: 'Inca nicio citire.', mrDel: 'sterge', mrDelQ: 'Stergi aceasta citire?', mrDate: 'Data', mrVal: 'Index ({u})', mrSave: 'Salveaza citirea', mrOrder: 'Indexul nu se potriveste cu celelalte (un contor doar creste).', mrBad: 'Verifica data si numarul.', mrUnitT: 'Unitatea contorului', mrUnit: 'Contorul arata', mrGas: 'contor de gaz', mrFactor: 'kWh pe m³', mrFactorP: 'Scrie pe factura de gaz (putere calorica x factor de corectie), de obicei intre 9,5 si 11,5.' });

// ── updates: the app reloads itself when the server has a new version; "what's new" in the app ──
Object.assign(L.de, { newsT: 'Neuigkeiten', newsBtn: 'Version {v} · Neuigkeiten', newsNew: 'Neu in Version {v}', newsOk: 'Alles klar', updReady: 'Neue Version {v} ist da', updNow: 'Jetzt aktualisieren', updAvail: 'Version {v} ist erschienen. So aktualisieren: im Ordner der Installation "docker compose pull && docker compose up -d" ausführen. Einstellungen und Daten bleiben erhalten.', updCur: 'Aktuell', back: 'Zurück' });
Object.assign(L.en, { newsT: 'What\'s new', newsBtn: 'Version {v} · What\'s new', newsNew: 'New in version {v}', newsOk: 'Got it', updReady: 'New version {v} is ready', updNow: 'Update now', updAvail: 'Version {v} is out. To update run "docker compose pull && docker compose up -d" in the installation folder. Settings and data are kept.', updCur: 'Up to date', back: 'Back' });
Object.assign(L.ro, { newsT: 'Noutati', newsBtn: 'Versiunea {v} · Noutati', newsNew: 'Nou in versiunea {v}', newsOk: 'Am inteles', updReady: 'Versiunea noua {v} e gata', updNow: 'Actualizeaza acum', updAvail: 'A aparut versiunea {v}. Actualizare: in dosarul instalarii ruleaza "docker compose pull && docker compose up -d". Setarile si datele raman.', updCur: 'La zi', back: 'Inapoi' });
let LOADED_V = null;
const vnum = v => String(v || '0').split('.').map(Number).reduce((a, x) => a * 1000 + (x || 0), 0);
function newsList(entries, from, to) { return entries.filter(e => vnum(e.v) > vnum(from) && vnum(e.v) <= vnum(to)); }
const newsItems = e => (e[lang] || e.en || []).map(x => `<li>${esc(x)}</li>`).join('');
async function newsView() {
  document.body.className = 'bg';
  const c = await api('/api/changelog');
  shell(`<header class="top"><div><h1>${t('newsT')}</h1><p>${t('newsBtn', { v: esc(c.version) }).split(' · ')[0]}</p></div></header>
    ${c.entries.map(e => `<section class="card news"><h3>${esc(e.v)} <small>${esc(new Date(e.date).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { day: 'numeric', month: 'long', year: 'numeric' }))}</small></h3><ul>${newsItems(e)}</ul></section>`).join('')}
    <div class="card"><button class="btn" id="nb">${t('back')}</button></div>`);
  bindTabs(); $('#nb').onclick = () => { view = 'settings'; render(); };
}
async function updSection(el) {
  if (!el) return;
  if (me.publicDemo || me.hosted) return;
  let u; try { u = await api('/api/update'); } catch { return; }
  const admin = !(S && S.role && S.role !== 'admin');
  if (!u.updater) { if (u.newer) el.innerHTML = `<p class="hint">${t('updAvail', { v: esc(u.latest) })}</p><p class="muted small13">${t('updHow')}</p>`; return; }
  el.innerHTML = (u.newer ? `<p class="hint">${t('updNew', { v: esc(u.latest) })}</p>${admin ? `<button class="btn primary" id="updgo">${t('updGo')}</button>` : ''}` : `<p class="muted small13">${t('updOk')}</p>`)
    + (admin ? `<label class="sw"><input type="checkbox" id="updauto"${u.auto ? ' checked' : ''}> ${t('updAuto')}</label>` : '') + '<p id="updmsg" class="muted"></p>';
  const au = el.querySelector('#updauto'); if (au) au.onchange = () => api('/api/update/auto', { on: au.checked });
  const go = el.querySelector('#updgo'); if (go) go.onclick = async () => {
    if (!confirm(t('updSure', { v: u.latest }))) return; go.disabled = true;
    const msg = el.querySelector('#updmsg');
    try { await api('/api/update', {}); } catch { msg.className = 'err'; msg.textContent = t('err'); go.disabled = false; return; }
    msg.textContent = t('updRun');
    // the updater checks every 30 s, then pulls and restarts Home: wait for the new version, then reload
    for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 5000)); try { const h = await (await fetch('/api/hello')).json(); if (h.version && h.version !== u.version) { location.reload(); return; } } catch {} }
    msg.className = 'err'; msg.textContent = t('updSlow');
  };
}
// after an update: show what changed once
async function whatsNew() {
  const seen = localStorage.getItem('tl_seenver'); localStorage.setItem('tl_seenver', me.version);
  if (!seen || seen === me.version) return;
  try {
    const c = await api('/api/changelog'); const list = newsList(c.entries, seen, me.version); if (!list.length) return;
    openSheet(`<h2>${t('newsNew', { v: esc(me.version) })}</h2>${list.map(e => `<ul class="newsl">${newsItems(e)}</ul>`).join('')}<button class="btn primary" id="nok">${t('newsOk')}</button>`);
    const b = document.getElementById('nok'); if (b) b.onclick = closeSheet;
  } catch {}
}
function updBanner(v) {
  if (document.getElementById('updb')) return;
  const d = document.createElement('button'); d.id = 'updb'; d.className = 'updb'; d.textContent = t('updReady', { v }) + ' · ' + t('updNow');
  d.onclick = () => location.reload(); document.body.appendChild(d);
}
async function checkUpdate() {
  if (!LOADED_V) return;
  try {
    const h = await fetch('/api/hello', { cache: 'no-store' }).then(r => r.json());
    if (!h.version || h.version === LOADED_V) return;
    const busy = !$('#sheet').hidden || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
    if (!busy) location.reload();   // quietly: the new version is taken when nothing is open; what changed is only in Settings > What's new
  } catch {}
}
function afterBoot() {
  if (!LOADED_V) { LOADED_V = me.version; setInterval(checkUpdate, 3 * 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); }); }
  localStorage.setItem('tl_seenver', me.version);   // no pop-up after an update (owner's wish 2026-12-10)
  lanPrep();
}
Object.assign(L.de, { famFullAcc: 'Voller Zugang', famTempAcc: 'Nur Temperaturen', famFullP: 'Alles wie der Hauptnutzer, außer Einladungen und Thermostate koppeln. Ohne Haken: nur Temperaturen, Lüften und Benachrichtigungen.', famMakeFull: 'Voll', famMakeTemp: 'Nur Temp.', famP: 'Bis zu 10 Personen in diesem Zuhause, jede mit eigenem Login. Nur der Hauptnutzer lädt ein.' });
Object.assign(L.en, { famFullAcc: 'Full access', famTempAcc: 'Temperatures only', famFullP: 'Everything the main user can do, except inviting people and pairing thermostats. Unticked: only temperatures, airing and notifications.', famMakeFull: 'Full', famMakeTemp: 'Temp. only', famP: 'Up to 10 people in this home, each with their own login. Only the main user invites.' });
Object.assign(L.ro, { famFullAcc: 'Acces complet', famTempAcc: 'Doar temperaturi', famFullP: 'Tot ce poate contul principal, in afara de invitatii si conectarea termostatelor. Nebifat: doar temperaturi, aerisire si notificari.', famMakeFull: 'Complet', famMakeTemp: 'Doar temp.', famP: 'Pana la 10 persoane in casa asta, fiecare cu login propriu. Doar contul principal invita.' });

Object.assign(L.de, { radShort: 'Heizkörper', roAdd: 'Diese Installation ist nur zum Lesen eingerichtet: neue Heizkörper koppeln geht hier nicht. Die Schritte unten zeigen, wie es bei einer normalen Installation läuft.' });
Object.assign(L.en, { radShort: 'Radiator', roAdd: 'This installation is read-only: pairing new radiators is not possible here. The steps below show how it works on a normal installation.' });
Object.assign(L.ro, { radShort: 'Calorifer', roAdd: 'Instalarea asta e doar de citire: aici nu se pot lega calorifere noi. Pasii de mai jos arata cum merge la o instalare normala.' });
async function pushLang() { try { const r = await swReg(); const s = r && await r.pushManager.getSubscription(); if (!s) return; const st = await api('/api/push?endpoint=' + encodeURIComponent(s.endpoint)); if (st.subscribed) await api('/api/push', { sub: s.toJSON(), topics: st.mine, lang }); } catch {} }
Object.assign(L.de, { enNoPlan: 'Dieser Raum folgt noch dem Zeitplan des Herstellers (z. B. tado). Für den Spar-Vorschlag den Zeitplan hier in der App speichern.', enToPlan: 'Zum Zeitplan' });
Object.assign(L.en, { enNoPlan: 'This room still follows the maker\'s schedule (e.g. tado). Save the schedule here in the app to get a saving proposal.', enToPlan: 'Go to the schedule' });
Object.assign(L.ro, { enNoPlan: 'Camera asta urmeaza inca programul producatorului (ex. tado). Ca sa primesti propunerea de economie, salveaza programul aici in aplicatie.', enToPlan: 'Mergi la Program' });
Object.assign(L.de, { mnSrc: 'Quelle' }); Object.assign(L.en, { mnSrc: 'Source' }); Object.assign(L.ro, { mnSrc: 'Sursa' });

// ── care: boost, limits, child lock, frost, summer, valve exercise, heating failure ──
Object.assign(L.de, { boostBtn: 'Boost {t} Minuten', boostOn: 'Boost bis {t}', stop: 'Stopp', failRoom: 'Heizt nicht: seit 2 Stunden wird es nicht wärmer. Ventil, Batterie oder Heizung prüfen.', failTile: 'Heizt nicht', roNo: 'Nur-Lesen-Installation: hier wird nichts an die Thermostate gesendet.',
  limT: 'Grenzen und Kindersicherung', limP: 'Niemand kann diesen Raum unter das Minimum oder über das Maximum stellen (auch der Zeitplan nicht).', limMin: 'Minimum °C', limMax: 'Maximum °C', limLock: 'Kindersicherung (Tasten am Thermostat sperren)', limLockNo: 'Diese Thermostate haben keine Kindersicherung, die die App schalten kann (nur Zigbee-Modelle).',
  careT: 'Frostschutz und Sommer', careP: 'Gilt für Räume mit dem Zeitplan dieser App.', careFrost: 'Nie kälter als (°C)', careSummer: 'Sommerbetrieb: Heizung aus, wenn es draußen warm ist', careAbove: 'ab Tagesmittel draußen (°C)', careEx: 'Im Sommer einmal pro Woche alle Ventile kurz öffnen (gegen Festsitzen)', careNow: 'Gerade Sommerbetrieb', careNoLoc: 'Für den Sommerbetrieb in Allgemein den Ort setzen (Außentemperatur).' });
Object.assign(L.en, { boostBtn: 'Boost {t} minutes', boostOn: 'Boost until {t}', stop: 'Stop', failRoom: 'Not heating: it has not got warmer for 2 hours. Check the valve, battery or boiler.', failTile: 'Not heating', roNo: 'Read-only installation: nothing is sent to the thermostats here.',
  limT: 'Limits and child lock', limP: 'Nobody can set this room below the minimum or above the maximum (the schedule neither).', limMin: 'Minimum °C', limMax: 'Maximum °C', limLock: 'Child lock (lock the buttons on the thermostat)', limLockNo: 'These thermostats have no child lock the app can switch (Zigbee models only).',
  careT: 'Frost protection and summer', careP: 'Applies to rooms using this app\'s schedule.', careFrost: 'Never colder than (°C)', careSummer: 'Summer mode: heating off when it is warm outside', careAbove: 'from daily outdoor mean (°C)', careEx: 'In summer, open every valve briefly once a week (against sticking)', careNow: 'Summer mode right now', careNoLoc: 'For summer mode set the place under General (outdoor temperature).' });
Object.assign(L.ro, { boostBtn: 'Boost {t} de minute', boostOn: 'Boost pana la {t}', stop: 'Opreste', failRoom: 'Nu incalzeste: de 2 ore nu se face mai cald. Verifica ventilul, bateria sau centrala.', failTile: 'Nu incalzeste', roNo: 'Instalare doar de citire: de aici nu se trimite nimic la termostate.',
  limT: 'Limite si blocare pentru copii', limP: 'Nimeni nu poate pune camera sub minim sau peste maxim (nici programul).', limMin: 'Minim °C', limMax: 'Maxim °C', limLock: 'Blocare pentru copii (butoanele de pe termostat)', limLockNo: 'Termostatele de aici nu au blocare pe care aplicatia s-o poata porni (doar modelele Zigbee).',
  careT: 'Anti-inghet si vara', careP: 'Se aplica la camerele care folosesc programul acestei aplicatii.', careFrost: 'Niciodata mai rece de (°C)', careSummer: 'Mod de vara: incalzirea oprita cand e cald afara', careAbove: 'de la media zilei afara (°C)', careEx: 'Vara, o data pe saptamana toate ventilele se deschid scurt (contra blocarii)', careNow: 'Acum e mod de vara', careNoLoc: 'Pentru modul de vara seteaza localitatea la General (temperatura de afara).' });
function limitsBox(el, z) {
  if (!el) return;
  el.addEventListener('toggle', () => {
    if (!el.open || el.dataset.loaded) return; el.dataset.loaded = 1;
    const L0 = z.limits || {}, box = el.querySelector('.drb'); const canLock = z.caps && z.caps.lock;
    box.innerHTML = `<p class="muted">${t('limP')}</p><div class="row2"><label>${t('limMin')}<input name="min" type="number" inputmode="decimal" min="5" max="25" step="0.5" value="${L0.min || ''}" placeholder="--"></label><label>${t('limMax')}<input name="max" type="number" inputmode="decimal" min="5" max="30" step="0.5" value="${L0.max || ''}" placeholder="--"></label></div>
      ${canLock ? `<label class="sw"><input type="checkbox" name="lock" ${L0.lock ? 'checked' : ''}><span><b>${t('limLock')}</b></span></label>` : `<p class="muted">${t('limLockNo')}</p>`}
      ${S.awayVia ? '' : `<label class="sw"><input type="checkbox" name="quiet" ${L0.quiet ? 'checked' : ''}><span><b>${t('limQuiet')}</b><small>${t('limQuietP')}</small></span></label>`}
      <button class="btn" data-lims>${t('save')}</button><span class="ok" data-limok></span>`;
    box.querySelector('[data-lims]').onclick = async () => {
      const v = n => box.querySelector(`[name=${n}]`); try { await api('/api/limits', { room: z.roomId, min: v('min').value || null, max: v('max').value || null, lock: !!(v('lock') && v('lock').checked), quiet: !!(v('quiet') && v('quiet').checked) }); box.querySelector('[data-limok]').textContent = ' ' + t('saved'); refresh(); } catch (x) { alert(t('err') + ': ' + x.message); }
    };
  });
}
async function shadeBox(el) {
  if (!el || (me && me.publicDemo)) return; let c, th; try { [c, th] = await Promise.all([api('/api/shade'), api('/api/things')]); } catch { return; }
  const covers = [...((th && th.hk) || []), ...((th && th.ext) || [])].filter(x => x && x.kind === 'cover'); if (!covers.length && !c.on) return;
  el.innerHTML = `<h3>${t('shT')}</h3><p class="muted">${t('shP')}</p>
    <label class="sw"><input type="checkbox" name="shOn" ${c.on ? 'checked' : ''}><span><b>${t('shOn')}</b></span></label>
    ${covers.map(x => `<label class="sw"><input type="checkbox" data-shid="${esc(x.id)}" ${c.ids.includes(String(x.id)) ? 'checked' : ''}><span><b>${esc(x.name)}</b>${x.room ? `<small>${esc(roomTr(x.room, lang))}</small>` : ''}</span></label>`).join('')}
    <label>${t('shAbove')}<input name="shAbove" type="number" min="20" max="35" step="1" value="${c.above}"></label><button class="btn small" data-shs>${t('save')}</button><span class="ok" data-shok></span>`;
  el.querySelector('[data-shs]').onclick = async () => { await api('/api/shade', { on: el.querySelector('[name=shOn]').checked, above: Number(el.querySelector('[name=shAbove]').value), ids: [...el.querySelectorAll('[data-shid]')].filter(x => x.checked).map(x => x.dataset.shid) }); el.querySelector('[data-shok]').textContent = t('saved'); };
}
async function careSection(el) {
  if (!el) return;
  const c = await api('/api/care');
  el.innerHTML = `<p class="muted">${t('careP')}</p>${c.summer ? `<p class="hint">${t('careNow')}</p>` : ''}
    <label>${t('careFrost')}<input name="frost" type="number" inputmode="decimal" min="5" max="12" step="0.5" value="${c.frost}"></label>
    <label class="sw"><input type="checkbox" name="summerOn" ${c.summerOn ? 'checked' : ''}><span><b>${t('careSummer')}</b></span></label>
    <label>${t('careAbove')}<input name="summerAbove" type="number" inputmode="decimal" min="12" max="24" step="0.5" value="${c.summerAbove}"></label>
    <label class="sw"><input type="checkbox" name="summerFc" ${c.summerFc ? 'checked' : ''}><span><b>${t('careFc')}</b><small>${t('careFcP')}</small></span></label>
    <div id="shadebox"></div>
    <label class="sw"><input type="checkbox" name="exercise" ${c.exercise ? 'checked' : ''}><span><b>${t('careEx')}</b></span></label>
    ${dayHour('ex', c.exDay, c.exHour, t('exWhen'))}
    <div class="row2"><label>${t('quietFromL')}<select name="quietFrom">${[...Array(24).keys()].map(h => `<option value="${h}" ${c.quietFrom === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></label><label>${t('quietToL')}<select name="quietTo">${[...Array(24).keys()].map(h => `<option value="${h}" ${c.quietTo === h ? 'selected' : ''}>${String(h).padStart(2, '0')}:00</option>`).join('')}</select></label></div><p class="muted">${t('quietHrsP')}</p>
    ${dayHour('week', c.weekDay, c.weekHour, t('weekWhen'))}<p class="muted">${t('weekWhenP')}</p>
    <label>${t('boostMinL')}<select name="boostMin">${[15, 30, 45, 60, 90, 120].map(v => `<option value="${v}" ${c.boostMin === v ? 'selected' : ''}>${v} min</option>`).join('')}</select></label>
    <label class="sw"><input type="checkbox" name="hp" ${c.hp ? 'checked' : ''}><span><b>${t('careHp')}</b><small>${t('careHpP')}</small></span></label>
    <label class="sw"><input type="checkbox" name="dyn" ${c.dyn ? 'checked' : ''}><span><b>${t('careDyn')}</b><small>${t('careDynP')}</small></span></label>
    ${c.dynNow ? `<p class="hint">${t('careDynNow', { p: (c.dynNow.price / 10).toLocaleString(lang, { maximumFractionDigits: 1 }), l: t('dynL')[c.dynNow.level] })}</p>` : ''}
    ${!S.location ? `<p class="muted">${t('careNoLoc')}</p>` : ''}<button class="btn primary" data-cs>${t('save')}</button><span class="ok" data-cok></span>`;
  shadeBox(el.querySelector('#shadebox'));
  el.querySelector('[data-cs]').onclick = async () => { const q = n => el.querySelector(`[name=${n}]`); await api('/api/care', { frost: Number(q('frost').value), summerOn: q('summerOn').checked, summerFc: q('summerFc').checked, summerAbove: Number(q('summerAbove').value), exercise: q('exercise').checked, hp: q('hp').checked, dyn: q('dyn').checked, quietFrom: Number(q('quietFrom').value), quietTo: Number(q('quietTo').value), boostMin: Number(q('boostMin').value), exDay: Number(q('exDay').value), exHour: Number(q('exHour').value), weekDay: Number(q('weekDay').value), weekHour: Number(q('weekHour').value) }); el.querySelector('[data-cok]').textContent = ' ' + t('saved'); };
}

// ── room sensors (thermometer + window contacts) and device health ──
Object.assign(L.de, { sensT: 'Raumthermometer und Fensterkontakte', sensP: 'Der Thermostat misst direkt am heißen Heizkörper. Ein Thermometer in der Raummitte misst richtig: die App regelt dann nach ihm. Fensterkontakte schalten die Heizung sofort aus, statt am Temperatursturz zu raten.', sensNone: 'Keine Zigbee-Sensoren gefunden. Thermometer oder Fensterkontakt mit zigbee2mqtt koppeln (Einstellungen > Heizkörper hinzufügen > Zigbee).', sensTemp: 'Raumtemperatur von', sensOwn: 'Thermostat selbst', sensCt: 'Fenster-/Türkontakte', sensFrom: 'Raumtemperatur vom {n}; der Thermostat misst {t}°', stuckRoom: 'Ventil schließt nicht: der Raum ist zu warm und der Heizkörper heizt trotzdem. Ventilstift prüfen oder Thermostat neu kalibrieren.', stuckTile: 'Ventil schließt nicht',
  hlT: 'Zustand der Geräte', hlP: 'Batterie, Verbindung und Ventil aller Thermostate und Sensoren.', hlBat: 'Batterie', hlLow: 'Batterie wechseln', hlOff: 'keine Verbindung', hlOk: 'in Ordnung', hlValve: 'Ventil', hlOffset: 'Korrektur', hlOpen: 'offen', hlClosed: 'zu', hlSeen: 'zuletzt', hlEmpty: 'Noch keine Geräte.' });
Object.assign(L.en, { sensT: 'Room thermometer and window contacts', sensP: 'The thermostat measures right at the hot radiator. A thermometer in the middle of the room measures correctly: the app then controls by it. Window contacts switch the heating off at once instead of guessing from a temperature drop.', sensNone: 'No Zigbee sensors found. Pair a thermometer or window contact with zigbee2mqtt (Settings > Add radiator > Zigbee).', sensTemp: 'Room temperature from', sensOwn: 'The thermostat itself', sensCt: 'Window/door contacts', sensFrom: 'Room temperature from {n}; the thermostat measures {t}°', stuckRoom: 'Valve does not close: the room is too warm and the radiator still heats. Check the valve pin or recalibrate the thermostat.', stuckTile: 'Valve does not close',
  hlT: 'Device health', hlP: 'Battery, connection and valve of every thermostat and sensor.', hlBat: 'Battery', hlLow: 'replace battery', hlOff: 'no connection', hlOk: 'fine', hlValve: 'Valve', hlOffset: 'Correction', hlOpen: 'open', hlClosed: 'closed', hlSeen: 'last', hlEmpty: 'No devices yet.' });
Object.assign(L.ro, { sensT: 'Termometru de camera si contacte de geam', sensP: 'Termostatul masoara chiar langa caloriferul fierbinte. Un termometru in mijlocul camerei masoara corect: aplicatia regleaza apoi dupa el. Contactele de geam opresc incalzirea imediat, in loc sa ghiceasca dupa scaderea temperaturii.', sensNone: 'Nu am gasit senzori Zigbee. Imperecheaza un termometru sau un contact de geam cu zigbee2mqtt (Setari > Adauga calorifer > Zigbee).', sensTemp: 'Temperatura camerei de la', sensOwn: 'Termostatul insusi', sensCt: 'Contacte de geam/usa', sensFrom: 'Temperatura camerei de la {n}; termostatul masoara {t}°', stuckRoom: 'Ventilul nu inchide: camera e prea calda si caloriferul tot incalzeste. Verifica pinul ventilului sau recalibreaza termostatul.', stuckTile: 'Ventilul nu inchide',
  hlT: 'Starea dispozitivelor', hlP: 'Bateria, conexiunea si ventilul fiecarui termostat si senzor.', hlBat: 'Baterie', hlLow: 'schimba bateria', hlOff: 'fara conexiune', hlOk: 'in regula', hlValve: 'Ventil', hlOffset: 'Corectie', hlOpen: 'deschis', hlClosed: 'inchis', hlSeen: 'ultima data', hlEmpty: 'Inca nu sunt dispozitive.' });
function sensorBox(el, z) {
  if (!el) return;
  el.addEventListener('toggle', async () => {
    if (!el.open || el.dataset.loaded) return; el.dataset.loaded = 1;
    const box = el.querySelector('.drb'); const r = await api('/api/sensors'); const cur = (r.rooms || {})[z.roomId] || { temp: null, contacts: [] };
    const temps = r.sensors.filter(x => x.temp != null), cts = r.sensors.filter(x => x.contact != null);
    if (!r.sensors.length) { box.innerHTML = `<p class="muted">${t('sensP')}</p><p class="hint">${t('sensNone')}</p>`; return; }
    box.innerHTML = `<p class="muted">${t('sensP')}</p>
      <label>${t('sensTemp')}<select name="st"><option value="">${t('sensOwn')}</option>${temps.map(x => `<option value="${esc(x.id)}" ${cur.temp === x.id ? 'selected' : ''}>${esc(x.name)} (${tmp(x.temp)}°)</option>`).join('')}</select></label>
      ${cts.length ? `<fieldset><legend>${t('sensCt')}</legend>${cts.map(x => `<label class="sw"><input type="checkbox" name="ct" value="${esc(x.id)}" ${(cur.contacts || []).includes(x.id) ? 'checked' : ''}><span><b>${esc(x.name)}</b><small>${x.contact ? t('hlClosed') : t('hlOpen')}</small></span></label>`).join('')}</fieldset>` : ''}
      <button class="btn" data-ss>${t('save')}</button><span class="ok" data-sok></span>`;
    box.querySelector('[data-ss]').onclick = async () => {
      await api('/api/sensors', { room: z.roomId, temp: box.querySelector('[name=st]').value || null, contacts: [...box.querySelectorAll('[name=ct]:checked')].map(x => x.value) });
      box.querySelector('[data-sok]').textContent = ' ' + t('saved'); refresh();
    };
  });
}
async function healthSection(el) {
  if (!el) return;
  const det = el.closest('details'); const load = async () => {
    const h = await api('/api/health');
    if (!h.devices.length) { el.innerHTML = `<p class="muted">${t('hlEmpty')}</p>`; return; }
    const row = d => { const bad = []; if (!d.online) bad.push(t('hlOff')); if (d.batteryLow) bad.push(t('hlLow')); if (d.stuck) bad.push(t('stuckTile')); if (d.fail) bad.push(t('failTile')); (d.checks || []).forEach(k => bad.push(t('hcS_' + k)));
      const info = [d.battery != null ? `${t('hlBat')} ${Math.round(d.battery)}%` : '', d.valve != null ? `${t('hlValve')} ${Math.round(d.valve)}%` : '', d.offset ? `${t('hlOffset')} ${d.offset > 0 ? '+' : ''}${tmp(d.offset)}°` : '', d.contact != null ? (d.contact ? t('hlClosed') : t('hlOpen')) : '', d.kind === 'sensor' && d.temp != null ? tmp(d.temp) + '°' : ''].filter(Boolean).join(' · ');
      return `<li class="${bad.length ? 'bad' : ''}"><span><b>${esc(roomTr(d.name || '', lang))}</b><small>${esc([d.room ? roomTr(d.room, lang) : '', d.model].filter(Boolean).join(' · '))}</small><small>${esc(info)}</small></span><em>${esc(bad.length ? bad.join(', ') : t('hlOk'))}</em></li>`; };
    el.innerHTML = `<p class="muted">${t('hlP')}</p><ul class="hlist">${h.devices.sort((a, b) => (b.batteryLow || !b.online || b.stuck || b.fail) - (a.batteryLow || !a.online || a.stuck || a.fail)).map(row).join('')}</ul>`;
  };
  if (det) det.addEventListener('toggle', () => { if (det.open) load(); }); else load();
}

Object.assign(L.de, { careHp: 'Wärmepumpe oder Fußbodenheizung', careHpP: 'Träge Heizung: höchstens 2° absenken und früher vorheizen. Tiefe Absenkungen kosten hier mehr, als sie sparen.', balT: 'Abgleich-Check', balP: 'Wie schnell jeder Heizkörper seinen Raum erwärmt, verglichen mit seinem Wärmeverlust und dem Rest der Wohnung. Kein zertifizierter hydraulischer Abgleich, aber eine gute Grundlage für den Installateur.', balWait: 'Noch zu wenig Daten: nach einigen Heiztagen erscheint hier das Ergebnis für jeden Raum.', balLow: 'unterversorgt', balHigh: 'überversorgt', balOk: 'in Ordnung', balLearn: 'lernt noch', balReport: 'Bericht für den Installateur', balLowP: 'Voreinstellung am Ventil erhöhen oder Heizkörper entlüften.', balHighP: 'Voreinstellung am Ventil verringern: andere Räume bekommen dann mehr Wärme.',
  bal_curveDown: 'Alle Räume heizen sehr schnell auf: die Vorlauftemperatur (Heizkurve) kann wahrscheinlich 1-2 Stufen niedriger. Spart vor allem mit Wärmepumpe.', bal_curveUp: 'Alle Räume heizen langsam auf: die Vorlauftemperatur (Heizkurve) ist vermutlich zu niedrig.', bal_curveOk: 'Die Heizkurve passt zu den gemessenen Aufheizzeiten.' });
Object.assign(L.en, { careHp: 'Heat pump or floor heating', careHpP: 'Slow heating: lower by 2° at most and preheat earlier. Deep setbacks cost more than they save here.', balT: 'Balance check', balP: 'How fast each radiator warms its room, compared with its heat loss and the rest of the home. Not a certified hydraulic balancing, but a good basis for the installer.', balWait: 'Not enough data yet: after a few heating days the result for each room appears here.', balLow: 'undersupplied', balHigh: 'oversupplied', balOk: 'fine', balLearn: 'still learning', balReport: 'Report for the installer', balLowP: 'Raise the valve presetting or bleed the radiator.', balHighP: 'Lower the valve presetting: other rooms then get more heat.',
  bal_curveDown: 'Every room warms very fast: the flow temperature (heating curve) can probably go 1-2 steps lower. Saves most with a heat pump.', bal_curveUp: 'Every room warms slowly: the flow temperature (heating curve) is probably too low.', bal_curveOk: 'The heating curve fits the measured warm-up times.' });
Object.assign(L.ro, { careHp: 'Pompa de caldura sau incalzire in pardoseala', careHpP: 'Incalzire lenta: coboara cel mult 2° si preincalzeste mai devreme. Aici coborarile mari costa mai mult decat economisesc.', balT: 'Verificarea echilibrarii', balP: 'Cat de repede incalzeste fiecare calorifer camera lui, comparat cu pierderile ei si cu restul locuintei. Nu e o echilibrare hidraulica certificata, dar e o baza buna pentru instalator.', balWait: 'Inca prea putine date: dupa cateva zile de incalzire apare aici rezultatul pentru fiecare camera.', balLow: 'subalimentat', balHigh: 'supraalimentat', balOk: 'in regula', balLearn: 'inca invata', balReport: 'Raport pentru instalator', balLowP: 'Mareste presetarea ventilului sau aeriseste caloriferul.', balHighP: 'Micsoreaza presetarea ventilului: celelalte camere primesc atunci mai multa caldura.',
  bal_curveDown: 'Toate camerele se incalzesc foarte repede: temperatura pe tur (curba de incalzire) poate scadea probabil 1-2 trepte. Economisesti mai ales cu pompa de caldura.', bal_curveUp: 'Toate camerele se incalzesc greu: temperatura pe tur (curba de incalzire) e probabil prea mica.', bal_curveOk: 'Curba de incalzire se potriveste cu timpii de incalzire masurati.' });
async function balanceCard(el) {
  if (!el) return;
  let b; try { b = await api('/api/balance'); } catch { el.remove(); return; }
  const lab = { low: t('balLow'), high: t('balHigh'), ok: t('balOk') };
  el.innerHTML = `<h2>${t('balT')}</h2><p class="muted">${t('balP')}</p>
    ${!b.ready ? `<p class="hint">${t('balWait')}</p>` : `<ul class="hlist">${b.rooms.map(r => `<li class="${r.verdict && r.verdict !== 'ok' ? 'bad' : ''}"><span><b>${esc(r.name)}</b><small>${r.learned ? tmp(r.rate) + '°/h' : t('balLearn')}${r.rel != null ? ' · ' + Math.round(r.rel * 100) + '%' : ''}</small>${r.verdict === 'low' ? `<small>${t('balLowP')}</small>` : r.verdict === 'high' ? `<small>${t('balHighP')}</small>` : ''}</span><em>${r.verdict ? lab[r.verdict] : '--'}</em></li>`).join('')}</ul>
      ${b.hint ? `<p class="etip">${t('bal_' + b.hint)}</p>` : ''}
      <a class="btn" href="/api/balance?format=html&lang=${lang}" target="_blank" rel="noopener">${t('balReport')}</a>`}`;
}

// ── schedule assistant: a plan for every room from a few questions about the day ──
Object.assign(L.de, { wizBtn: 'Zeitplan-Assistent (5 Fragen)', wizT: 'Zeitplan aus 5 Fragen', wizP: 'Die App baut daraus für jeden Raum einen passenden Plan: Schlafzimmer kühler, Bad morgens wärmer, tagsüber abgesenkt, wenn niemand da ist.', wizWake: 'Aufstehen an Arbeitstagen', wizLeave: 'Aus dem Haus', wizBack: 'Wieder zu Hause', wizBed: 'Schlafen gehen', wizWe: 'Aufstehen am Wochenende', wizHO: 'Jemand ist tagsüber zu Hause (Homeoffice, Kinder, Rente)', wizComf: 'Wohlfühltemperatur (°C)', wizAll: 'Für alle Räume', wizOne: 'Nur für diesen Raum', wizDone: 'Zeitplan gespeichert und eingeschaltet.' });
Object.assign(L.en, { wizBtn: 'Schedule assistant (5 questions)', wizT: 'Schedule from 5 questions', wizP: 'The app builds a fitting plan for every room: bedroom cooler, bathroom warmer in the morning, lowered during the day when nobody is home.', wizWake: 'Getting up on workdays', wizLeave: 'Leaving home', wizBack: 'Back home', wizBed: 'Going to bed', wizWe: 'Getting up at the weekend', wizHO: 'Someone is home during the day (home office, children, retired)', wizComf: 'Comfort temperature (°C)', wizAll: 'For all rooms', wizOne: 'Only for this room', wizDone: 'Schedule saved and switched on.' });
Object.assign(L.ro, { wizBtn: 'Asistent de program (5 intrebari)', wizT: 'Program din 5 intrebari', wizP: 'Aplicatia face din raspunsuri un program potrivit pentru fiecare camera: dormitorul mai racoros, baia mai calda dimineata, mai putin ziua cand nu e nimeni acasa.', wizWake: 'Trezirea in zilele lucratoare', wizLeave: 'Plecarea de acasa', wizBack: 'Inapoi acasa', wizBed: 'Culcarea', wizWe: 'Trezirea in weekend', wizHO: 'E cineva acasa ziua (home office, copii, pensie)', wizComf: 'Temperatura de confort (°C)', wizAll: 'Pentru toate camerele', wizOne: 'Doar pentru camera asta', wizDone: 'Program salvat si pornit.' });
function roomKind(name) {
  const n = String(name || '').toLowerCase();
  return /schlaf|bed|dormitor/.test(n) ? 'bed' : /bad|bath|baie|dusch|wc/.test(n) ? 'bath' : /kind|child|copii/.test(n) ? 'kids' : /büro|buro|arbeit|office|birou/.test(n) ? 'office' : /flur|hall|hol|diele|keller|abstell/.test(n) ? 'hall' : 'living';
}
function wizPlan(kind, a) {
  const m = s => { const [h, mi] = s.split(':').map(Number); return h * 60 + mi; }, f = x => { x = Math.max(0, Math.min(1439, x)); return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); };
  const C = a.comfort, night = kind === 'bed' ? 17 : Math.max(16, C - 3), day = kind === 'bed' ? 17 : Math.max(16, C - 3);
  const warm = kind === 'bath' ? C + 1 : kind === 'bed' ? Math.min(19, C - 1) : kind === 'hall' ? C - 2 : C;
  const home = (wake, out) => {
    const r = [{ time: '00:00', temp: night }, { time: f(m(wake) - 30), temp: warm }];
    if (out) { r.push({ time: f(m(a.leave)), temp: day }); r.push({ time: f(m(a.back) - 30), temp: warm }); }
    else if (kind === 'bath' || kind === 'bed') { r.push({ time: f(m(wake) + 90), temp: kind === 'bath' ? C - 1 : 17 }); r.push({ time: f(m(a.bed) - 90), temp: warm }); }
    r.push({ time: f(m(a.bed)), temp: night });
    const seen = new Set(); return r.filter(x => !seen.has(x.time) && seen.add(x.time)).sort((x, y) => x.time.localeCompare(y.time));
  };
  return { work: home(a.wake, !a.ho), weekend: home(a.we, false) };
}
function planWizard(aid) {
  const c = openSheet(`<h2>${t('wizT')}</h2><p class="muted">${t('wizP')}</p><form id="wzf">
    <div class="row2"><label>${t('wizWake')}<input type="time" step="60" name="wake" value="06:30"></label><label>${t('wizBed')}<input type="time" step="60" name="bed" value="22:30"></label></div>
    <label class="sw"><input type="checkbox" name="ho"><span><b>${t('wizHO')}</b></span></label>
    <div class="row2" id="wzout"><label>${t('wizLeave')}<input type="time" step="60" name="leave" value="07:30"></label><label>${t('wizBack')}<input type="time" step="60" name="back" value="17:00"></label></div>
    <div class="row2"><label>${t('wizWe')}<input type="time" step="60" name="we" value="08:30"></label><label>${t('wizComf')}<input type="number" name="comfort" min="17" max="24" step="0.5" value="21" inputmode="decimal"></label></div>
    <div class="row2"><button class="btn primary" name="all">${t('wizAll')}</button><button class="btn" name="one">${t('wizOne')}</button></div><p class="ok" id="wzok"></p></form>`);
  const fm = c.querySelector('#wzf'); fm.ho.onchange = () => { c.querySelector('#wzout').style.display = fm.ho.checked ? 'none' : ''; };
  fm.onsubmit = async e => {
    e.preventDefault(); const all = e.submitter && e.submitter.name === 'all';
    const a = { wake: fm.wake.value, bed: fm.bed.value, leave: fm.leave.value, back: fm.back.value, we: fm.we.value, ho: fm.ho.checked, comfort: Math.max(17, Math.min(24, Number(fm.comfort.value) || 21)) };
    const zs = all ? S.zones : S.zones.filter(z => z.aid === aid);
    try {
      for (const z of zs) { await api('/api/plan', { aid: z.aid, ...wizPlan(roomKind(z.name), a) }); if (!z.sched) await api('/api/zone', { aid: z.aid, sched: true }); }
      c.querySelector('#wzok').textContent = t('wizDone'); await refresh(); setTimeout(() => { closeSheet(); render(); }, 900);
    } catch (x) { alert(t('err') + ': ' + x.message); }
  };
}

// ── location: "coming home" from iPhone Shortcuts / Android automation ──
Object.assign(L.de, { geoT: 'Standort (Kurzbefehle)', geoP: 'Das WLAN erkennt dich erst, wenn du schon zu Hause bist. Mit dem Standort deines Handys heizt die Wohnung schon auf dem Heimweg vor, und wenn alle weg sind, wird abgesenkt.', geoHome: 'Link „Ich komme heim“', geoAway: 'Link „Ich bin weg“', geoCopy: 'Kopieren', geoCopied: 'Kopiert', geoHow: 'iPhone: App Kurzbefehle > Automation > Neu > „Ankommen“ (Zuhause, Radius ca. 2 km) > Aktion „Inhalte von URL abrufen“ mit dem ersten Link. Dasselbe mit „Verlassen“ und dem zweiten Link. „Sofort ausführen“ einschalten. Android: Tasker oder Home Assistant Companion, gleiche Links. Jede Person hat eigene Links (eigenes Login).', geoNew: 'Neue Links erzeugen (alte gehen nicht mehr)', geoNow: 'Gerade', geoS: { home: 'zu Hause', away: 'unterwegs' }, geoRemote: 'Die Links müssen von unterwegs erreichbar sein (z. B. über Tailscale oder eine eigene Domain).' });
Object.assign(L.en, { geoT: 'Location (Shortcuts)', geoP: 'Wi-Fi only sees you once you are already home. With your phone’s location the home preheats on your way back, and when everyone is out it lowers.', geoHome: 'Link "I am coming home"', geoAway: 'Link "I am out"', geoCopy: 'Copy', geoCopied: 'Copied', geoHow: 'iPhone: Shortcuts app > Automation > New > "Arrive" (Home, radius about 2 km) > action "Get contents of URL" with the first link. Same with "Leave" and the second link. Turn on "Run immediately". Android: Tasker or the Home Assistant companion, same links. Every person has their own links (own login).', geoNew: 'Make new links (old ones stop working)', geoNow: 'Now', geoS: { home: 'home', away: 'out' }, geoRemote: 'The links must be reachable from outside (e.g. through Tailscale or your own domain).' });
Object.assign(L.ro, { geoT: 'Locatie (Scurtaturi)', geoP: 'Wi-Fi-ul te vede abia cand esti deja acasa. Cu locatia telefonului, locuinta se preincalzeste cat esti pe drum spre casa, iar cand toti sunt plecati temperatura scade.', geoHome: 'Link „Vin acasa”', geoAway: 'Link „Am plecat”', geoCopy: 'Copiaza', geoCopied: 'Copiat', geoHow: 'iPhone: aplicatia Scurtaturi > Automatizare > Noua > „Sosire” (Acasa, raza cam 2 km) > actiunea „Obtine continutul URL-ului” cu primul link. La fel cu „Plecare” si al doilea link. Porneste „Ruleaza imediat”. Android: Tasker sau Home Assistant Companion, aceleasi linkuri. Fiecare persoana are linkurile ei (login propriu).', geoNew: 'Linkuri noi (cele vechi nu mai merg)', geoNow: 'Acum', geoS: { home: 'acasa', away: 'plecat' }, geoRemote: 'Linkurile trebuie sa fie accesibile din afara casei (de ex. prin Tailscale sau un domeniu propriu).' });
async function geoSection(el) {
  if (!el) return;
  const g = await api('/api/geo');
  // through the portal the link needs the house id (no login cookie on a Shortcuts call); a local portal address is no use outside
  const portal = g.cloud ? (me && me.cloud ? location.origin : /\/\/(127\.|localhost|192\.168\.|10\.)/.test(g.cloud.url || '') ? null : g.cloud.url) : null;
  const u = s => (portal ? portal + '/hook/geo?h=' + encodeURIComponent(g.cloud.house) + '&' : location.origin + '/hook/geo?') + 'k=' + encodeURIComponent(g.key) + '&s=' + s;
  el.innerHTML = `<p class="muted">${t('geoP')}</p>
    ${(me && me.via ? ['coming', 'home', 'away', 'sleep', 'wake'] : ['home', 'away', 'sleep', 'wake']).map(s => `<label>${t(s === 'home' ? 'geoHome' : s === 'coming' ? 'geoComing' : s === 'sleep' ? 'slHook' : s === 'wake' ? 'slWake' : 'geoAway')}<div class="row2"><input readonly value="${esc(u(s))}"><button type="button" class="btn small" data-gcp="${s}">${t('geoCopy')}</button></div></label>`).join('')}
    <p class="muted">${t('geoHow')}</p><p class="muted">${t('geoRemote')}</p>
    ${g.people.some(p => p.state) ? `<p>${t('geoNow')}: ${g.people.filter(p => p.state).map(p => `${esc(p.name)} ${t('geoS')[p.state]}`).join(', ')}</p>` : ''}
    <button type="button" class="btn small" data-gnew>${t('geoNew')}</button>`;
  el.querySelectorAll('[data-gcp]').forEach(b => b.onclick = async () => { const v = u(b.dataset.gcp); try { await navigator.clipboard.writeText(v); } catch { const i = b.previousElementSibling; i.select(); document.execCommand('copy'); } b.textContent = t('geoCopied'); });
  el.querySelector('[data-gnew]').onclick = async () => { await api('/api/geo', {}); geoSection(el); };
}
Object.assign(L.de, { careDyn: 'Dynamischer Stromtarif (Tibber, aWATTar, Rabot...)', careDynP: 'Für Wärmepumpe oder Elektroheizung: in den günstigsten Stunden 1° mehr (Wärme speichern), in den teuersten 1° weniger. Börsenpreis von energy-charts.info (Bundesnetzagentur | SMARD.de), kostenlos.', careDynNow: 'Börsenpreis jetzt {p} ct/kWh: {l}', dynL: { cheap: 'günstig', mid: 'normal', dear: 'teuer' } });
Object.assign(L.en, { careDyn: 'Dynamic electricity tariff (Tibber, aWATTar, Rabot...)', careDynP: 'For a heat pump or electric heating: 1° more in the cheapest hours (storing heat), 1° less in the dearest. Exchange price from energy-charts.info (Bundesnetzagentur | SMARD.de), free.', careDynNow: 'Exchange price now {p} ct/kWh: {l}', dynL: { cheap: 'cheap', mid: 'normal', dear: 'dear' } });
Object.assign(L.ro, { careDyn: 'Tarif dinamic la curent (Tibber, aWATTar, Rabot...)', careDynP: 'Pentru pompa de caldura sau incalzire electrica: 1° in plus in orele cele mai ieftine (stocheaza caldura), 1° in minus in cele mai scumpe. Pretul de la bursa vine de la energy-charts.info (Bundesnetzagentur | SMARD.de), gratuit.', careDynNow: 'Pretul la bursa acum: {p} ct/kWh, {l}', dynL: { cheap: 'ieftin', mid: 'normal', dear: 'scump' } });

// ── Home Assistant bridge (MQTT discovery) ──
// the MQTT client reports in English: the usual two cases in the reader's language, anything else as it is
const haErr = e => { const m = /^MQTT broker not reachable \((.*)\)$/.exec(e || ''); if (m) return t('haUnreach', { h: m[1] }); if (/^MQTT refused \(\d+: user\/password\)$/.test(e || '')) return t('haAuth'); return e || '...'; };
Object.assign(L.de, { haUnreach: 'MQTT-Broker nicht erreichbar ({h}). Läuft der Mosquitto-Broker (z. B. das Add-on in Home Assistant)?', haAuth: 'Benutzer oder Passwort für MQTT falsch.' });
Object.assign(L.en, { haUnreach: 'MQTT broker not reachable ({h}). Is the Mosquitto broker running (e.g. the Home Assistant add-on)?', haAuth: 'Wrong MQTT user or password.' });
Object.assign(L.ro, { haUnreach: 'Brokerul MQTT nu raspunde ({h}). Ruleaza brokerul Mosquitto (de ex. add-on-ul din Home Assistant)?', haAuth: 'Utilizator sau parola MQTT gresite.' });
Object.assign(L.de, { haT: 'Home Assistant (MQTT)', haP: 'Jeder Raum erscheint in Home Assistant als Thermostat (Temperatur, Soll, Heizen/Aus) und lässt sich dort auch stellen. Nötig: ein MQTT-Broker (z. B. das Mosquitto-Add-on) mit aktivierter MQTT-Integration.', haOn: 'Mit Home Assistant verbinden', haUrl: 'MQTT-Adresse (mqtt://benutzer:passwort@host:1883)', haOk: 'Verbunden, {n} Räume angemeldet', haNo: 'Nicht verbunden: {e}' });
Object.assign(L.en, { haT: 'Home Assistant (MQTT)', haP: 'Every room shows up in Home Assistant as a thermostat (temperature, setpoint, heat/off) and can be set there too. Needs an MQTT broker (e.g. the Mosquitto add-on) with the MQTT integration on.', haOn: 'Connect to Home Assistant', haUrl: 'MQTT address (mqtt://user:password@host:1883)', haOk: 'Connected, {n} rooms announced', haNo: 'Not connected: {e}' });
Object.assign(L.ro, { haT: 'Home Assistant (MQTT)', haP: 'Fiecare camera apare in Home Assistant ca termostat (temperatura, valoare setata, incalzire/oprit) si se poate regla si de acolo. Ai nevoie de un broker MQTT (de ex. add-on-ul Mosquitto) si de integrarea MQTT pornita.', haOn: 'Conecteaza cu Home Assistant', haUrl: 'Adresa MQTT (mqtt://utilizator:parola@host:1883)', haOk: 'Conectat, {n} camere anuntate', haNo: 'Neconectat: {e}' });
async function haSection(el) {
  if (!el) return;
  const h = await api('/api/ha');
  el.innerHTML = `<p class="muted">${t('haP')}</p><label class="sw"><input type="checkbox" name="on" ${h.on ? 'checked' : ''}><span><b>${t('haOn')}</b></span></label>
    <label>${t('haUrl')}<input name="url" value="${esc(h.url || '')}" autocomplete="off" spellcheck="false"></label>
    ${h.on && h.info ? `<p class="${h.info.connected ? 'ok' : 'err'}">${h.info.connected ? t('haOk', { n: h.info.rooms }) : t('haNo', { e: esc(haErr(h.info.error)) })}</p>` : ''}
    <button class="btn" data-has>${t('save')}</button><span class="ok" data-hok></span>`;
  el.querySelector('[data-has]').onclick = async () => {
    try { await api('/api/ha', { on: el.querySelector('[name=on]').checked, url: el.querySelector('[name=url]').value }); el.querySelector('[data-hok]').textContent = ' ' + t('saved'); setTimeout(() => haSection(el), 2500); }
    catch (x) { alert(t('err') + ': ' + x.message); }
  };
}
Object.assign(L.de, { mnCo2: 'CO2: {t} t im Jahr, davon {e} EUR CO2-Preis (65 EUR/t, 2026). Ab 2028 (EU-Emissionshandel ETS2) bei 100 EUR/t {a} EUR mehr, bei 150 EUR/t {b} EUR mehr.' });
Object.assign(L.en, { mnCo2: 'CO2: {t} t a year, {e} EUR of it is CO2 price (65 EUR/t, 2026). From 2028 (EU emissions trading ETS2) at 100 EUR/t {a} EUR more, at 150 EUR/t {b} EUR more.' });
Object.assign(L.ro, { mnCo2: 'CO2: {t} t pe an, din care {e} EUR e pretul CO2 (65 EUR/t, 2026). Din 2028 (comertul european cu emisii ETS2), la 100 EUR/t inca {a} EUR, la 150 EUR/t inca {b} EUR.' });
Object.assign(L.de, { limQuiet: 'Nachtruhe', limQuietP: 'Der Thermostat-Motor wird nachts nicht bewegt (kein Surren im Schlafzimmer). Uhrzeiten unter Einstellungen > Frostschutz und Sommer. Ausnahme: Frostgefahr.' });
Object.assign(L.en, { limQuiet: 'Night quiet', limQuietP: 'The thermostat motor is not moved at night (no whirring in the bedroom). Hours under Settings > Frost protection and summer. Exception: frost risk.' });
Object.assign(L.ro, { limQuiet: 'Liniste noaptea', limQuietP: 'Motorul termostatului nu se misca noaptea (fara bazait in dormitor). Orele la Setari > Anti-inghet si vara. Exceptie: risc de inghet.' });

// ── home hero: greeting, average, a plain status sentence (rules, no guessing) and quick facts ──
Object.assign(L.de, { hi: ['Gute Nacht', 'Guten Morgen', 'Guten Tag', 'Guten Abend'], stOk: 'Alles läuft nach Plan.', stNext: 'Als Nächstes um {t}: {n} auf {v}°.', stAway: 'Niemand zu Hause: alle Räume abgesenkt.', stVac: 'Urlaubsmodus: alle Räume abgesenkt.', stWin: 'Fenster offen: {n}.', stCheck: 'Bitte prüfen: {n}.', stStale: 'Keine Verbindung zu den Thermostaten.', stSummer: 'Sommerbetrieb: Heizung ruht.', qHeat: '{n} heizen', qHeat1: '1 heizt', qIdle: 'alle ruhig', qOut: 'draußen {t}°', qAvg: 'Schnitt', qWall: 'Wandanzeige' });
Object.assign(L.en, { hi: ['Good night', 'Good morning', 'Good afternoon', 'Good evening'], stOk: 'Everything runs to plan.', stNext: 'Next at {t}: {n} to {v}°.', stAway: 'Nobody home: every room lowered.', stVac: 'Vacation mode: every room lowered.', stWin: 'Window open: {n}.', stCheck: 'Please check: {n}.', stStale: 'No connection to the thermostats.', stSummer: 'Summer mode: heating rests.', qHeat: '{n} heating', qHeat1: '1 heating', qIdle: 'all quiet', qOut: 'outside {t}°', qAvg: 'average', qWall: 'Wall display' });
Object.assign(L.ro, { hi: ['Noapte buna', 'Buna dimineata', 'Buna ziua', 'Buna seara'], stOk: 'Totul merge dupa program.', stNext: 'Urmeaza la {t}: {n} la {v}°.', stAway: 'Nu e nimeni acasa: toate camerele mai jos.', stVac: 'Mod vacanta: toate camerele mai jos.', stWin: 'Geam deschis: {n}.', stCheck: 'De verificat: {n}.', stStale: 'Nu e conexiune cu termostatele.', stSummer: 'Mod de vara: incalzirea sta.', qHeat: '{n} incalzesc', qHeat1: '1 incalzeste', qIdle: 'toate in repaus', qOut: 'afara {t}°', qAvg: 'media', qWall: 'Afisaj de perete' });
function statusLine(z, away) {
  if (!S.ok) return [t('stStale'), 'st-warn'];
  const win = z.filter(x => x.window); if (win.length) return [t('stWin', { n: win.map(x => x.name).join(', ') }), 'st-warn'];
  const bad = z.filter(x => x.fail || x.stuck); if (bad.length) return [t('stCheck', { n: bad.map(x => x.name + ' (' + (x.fail ? t('failTile') : t('stuckTile')) + ')').join(', ') }), 'st-warn'];
  if (S.presence && S.presence.state === 'vacation') return [t('stVac'), 'st-calm'];
  if (away || (S.presence && S.presence.state === 'away')) return [t('stAway'), 'st-calm'];
  if (z.length && z.every(x => x.plan && x.plan.why === 'summer')) return [t('stSummer'), 'st-calm'];
  const now = new Date(); const m = now.getHours() * 60 + now.getMinutes();
  const nx = z.filter(x => x.sched && x.plan && x.plan.next && x.plan.next.temp !== x.plan.temp).map(x => ({ x, d: (x.plan.next.min - m + 1440 * 2) % 1440 || 1440 })).sort((a, b) => a.d - b.d)[0];
  return [t('stOk') + (nx ? ' ' + t('stNext', { t: hhmm(nx.x.plan.next.min % 1440), n: nx.x.name, v: tmp(nx.x.plan.next.temp) }) : ''), 'st-ok'];
}
function heroCard(z, avg, heatingN, away, d) {
  const hi = t('hi')[d.getHours() < 5 ? 0 : d.getHours() < 11 ? 1 : d.getHours() < 18 ? 2 : 3];
  const date = `${t('days')[d.getDay()]}, ${d.toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { day: 'numeric', month: 'long' })} · ${S.dayType === 'weekend' ? t('dWeekend') : t('dWork')}`;
  const [st, kind] = statusLine(z, away);
  const mean = avg.length ? tmp(avg.reduce((a, x) => a + x.temp, 0) / avg.length) : '--';
  return `<header class="hero"><div class="hero-top"><div><p class="hero-hi">${hi}</p><h1>${t('home')}</h1><p class="hero-d">${date}</p></div>
      <button class="hero-wall" id="towall" aria-label="${t('qWall')}" title="${t('qWall')}">${I.wall || ''}</button></div>
    ${typeof skyCard === 'function' ? skyCard(z) : `<div class="hero-main"><div class="hero-t"><b>${mean}°</b><small>${t('qAvg')}</small></div></div>`}
    <p class="hero-st ${kind} hero-st2"><span class="dot"></span>${esc(st)}</p>
    <div class="hero-q"><span class="${heatingN ? 'hot' : ''}">${heatingN ? (heatingN === 1 ? t('qHeat1') : t('qHeat', { n: heatingN })) : t('qIdle')}</span></div></header>`;
}
// room tile ring: how close the room is to its setpoint (full = reached)
function ring(z) {
  const r = 21, C = 2 * Math.PI * r;
  const f = z.off || z.temp == null || !z.target ? 0 : Math.max(0.06, Math.min(1, 1 - Math.max(0, z.target - z.temp) / 4));
  const cls = z.off ? 'off' : z.heating ? 'hot' : 'idle';
  return `<span class="ring ${cls}"><svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="${r}" class="rb"/><circle cx="25" cy="25" r="${r}" class="rf" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 25 25)"/></svg><i>${tmp(z.temp)}°</i></span>`;
}

// ── FRITZ!Box: address, user, password; the box lists every FRITZ!DECT thermostat ──
Object.assign(L.de, { fzMy: 'Von außen über MyFRITZ!: in der FRITZ!Box unter Internet > MyFRITZ!-Konto MyFRITZ! einrichten, dann unter System > FRITZ!Box-Benutzer einen Benutzer mit den Rechten „Smart Home“ und „Zugang auch aus dem Internet erlaubt“ anlegen. Als Adresse die MyFRITZ!-Adresse mit Port eintragen (Internet > MyFRITZ!-Konto, z. B. https://abcdef123.myfritz.net:44123).', hostSetupT: 'Willkommen bei Home', hostSetupP: 'Dein Home läuft auf unserem Server. Verbinde zuerst die FRITZ!Box (Thermostate, Steckdosen, Kontakte, Lampen); Shelly-Geräte und Kameras fügst du danach unter Geräte hinzu.', fzT: 'FRITZ!Box', fzUrl: 'Adresse', fzUser: 'Benutzer (leer: zuletzt angemeldeter)', fzPass: 'Kennwort', fzSave: 'Verbinden', fzOn: 'Verbunden: {t} Thermostate, {p} Steckdosen.', fzOff: 'Trennen', fzOffQ: 'FRITZ!Box-Verbindung trennen? Die Thermostate verschwinden aus der App.', e_login: 'Benutzer oder Passwort falsch', e_rights: 'Dieser Benutzer hat kein Recht „Smart Home“ (FRITZ!Box > System > FRITZ!Box-Benutzer)', 'e_no FRITZ!Box': 'Unter dieser Adresse antwortet keine FRITZ!Box' });
Object.assign(L.en, { fzMy: 'From outside via MyFRITZ!: in the FRITZ!Box set up MyFRITZ! under Internet > MyFRITZ! Account, then under System > FRITZ!Box Users create a user with the rights "Smart Home" and "Access from the internet allowed". Enter the MyFRITZ! address with port as the address (Internet > MyFRITZ! Account, e.g. https://abcdef123.myfritz.net:44123).', hostSetupT: 'Welcome to Home', hostSetupP: 'Your Home runs on our server. First connect the FRITZ!Box (thermostats, plugs, contacts, lamps); add Shelly devices and cameras afterwards under Devices.', fzT: 'FRITZ!Box', fzUrl: 'Address', fzUser: 'User (empty: last logged in)', fzPass: 'Password', fzSave: 'Connect', fzOn: 'Connected: {t} thermostats, {p} plugs.', fzOff: 'Disconnect', fzOffQ: 'Disconnect the FRITZ!Box? The thermostats disappear from the app.', e_login: 'Wrong user or password', e_rights: 'This user lacks the "Smart Home" right (FRITZ!Box > System > FRITZ!Box Users)', 'e_no FRITZ!Box': 'No FRITZ!Box answers at this address' });
Object.assign(L.ro, { fzMy: 'Din afara prin MyFRITZ!: in FRITZ!Box activezi MyFRITZ! la Internet > MyFRITZ!-Konto, apoi la System > FRITZ!Box-Benutzer faci un utilizator cu drepturile „Smart Home” si „Zugang auch aus dem Internet erlaubt”. Ca adresa scrii adresa MyFRITZ! cu port (Internet > MyFRITZ!-Konto, de ex. https://abcdef123.myfritz.net:44123).', hostSetupT: 'Bine ai venit in Home', hostSetupP: 'Home-ul tau ruleaza pe serverul nostru. Conecteaza intai FRITZ!Box-ul (termostate, prize, contacte, becuri); aparatele Shelly si camerele le adaugi apoi la Dispozitive.', fzT: 'FRITZ!Box', fzUrl: 'Adresa', fzUser: 'Utilizator (gol: ultimul logat)', fzPass: 'Parola', fzSave: 'Conecteaza', fzOn: 'Conectat: {t} termostate, {p} prize.', fzOff: 'Deconecteaza', fzOffQ: 'Deconectezi FRITZ!Box? Termostatele dispar din aplicatie.', e_login: 'Utilizator sau parola gresita', e_rights: 'Utilizatorul nu are dreptul „Smart Home” (FRITZ!Box > System > FRITZ!Box-Benutzer)', 'e_no FRITZ!Box': 'La adresa asta nu raspunde niciun FRITZ!Box' });
async function fritzBox(el, done) {
  if (!el) return;
  let f; try { f = await api('/api/fritz'); } catch { el.hidden = true; return; }
  const er = e => { const k = 'e_' + e; return (L[lang] || L.de)[k] || L.de[k] || e; };
  el.innerHTML = `<h3>${t('fzT')}</h3>${f.on ? `<p class="ok">${t('fzOn', { t: f.thermostats ?? '?', p: f.plugs ?? '?' })}</p>` : ''}${f.error ? `<p class="err">${esc(er(f.error))}</p>` : ''}
    <form class="thf" id="fzf"><label>${t('fzUrl')}<input name="url" type="url" inputmode="url" value="${esc(f.url || (me && me.hosted ? '' : 'http://fritz.box'))}" placeholder="${me && me.hosted ? 'https://abcdef123.myfritz.net:44123' : 'http://fritz.box'}" autocomplete="off" spellcheck="false"></label>${me && me.hosted ? `<p class="hint">${t('fzMy')}</p>` : ''}
    <label>${t('fzUser')}<input name="user" value="${esc(f.user || '')}" autocomplete="off" spellcheck="false"></label>
    <label>${t('fzPass')}<input name="pass" type="password" value="${f.on ? '••••••' : ''}" autocomplete="off"></label><p class="err" id="fze"></p>
    <div class="row2"><button class="btn primary">${t('fzSave')}</button>${f.on ? `<button type="button" class="btn danger" id="fzoff">${t('fzOff')}</button>` : ''}</div></form>`;
  const fm = el.querySelector('#fzf');
  fm.onsubmit = async e => { e.preventDefault(); const b = fm.querySelector('.primary'); b.disabled = true; el.querySelector('#fze').textContent = '';
    try { await api('/api/fritz', Object.fromEntries(new FormData(fm))); if (done) await done(); else fritzBox(el); } catch (x) { el.querySelector('#fze').textContent = er(x.message); b.disabled = false; } };
  const o = el.querySelector('#fzoff'); if (o) o.onclick = async () => { if (!confirm(t('fzOffQ'))) return; await api('/api/fritz', { off: true }); fritzBox(el); };
}

Object.assign(L.de, { pushAlarm: 'Wasser-, Rauch- und CO-Alarme kommen immer.' });
Object.assign(L.en, { pushAlarm: 'Water, smoke and CO alarms always come through.' });
Object.assign(L.ro, { pushAlarm: 'Alarmele de apa, fum si CO vin intotdeauna.' });

// ── without internet: the same app on the home network (LAN address of the server), for every account ──
Object.assign(L.de, { lanT: 'Ohne Internet', lanP: 'Fällt das Internet aus, öffnet sich die App im Heim-WLAN trotzdem: dann einfach auf "Home im Heim-WLAN öffnen" tippen. Die Heizung läuft ohnehin lokal weiter. Benachrichtigungen gehen dort nicht.', lanGo: 'Home im Heim-WLAN öffnen', lanAddr: 'Adresse im Heim-WLAN', lanTip: 'Tipp: diese Adresse im Safari öffnen, einmal mit dem Passwort anmelden und "Zum Home-Bildschirm" wählen, dann hast du ein zweites Symbol, das auch ohne Internet geht (nur zu Hause).', lanHere: 'Du nutzt gerade die Adresse im Heim-WLAN (geht ohne Internet). Benachrichtigungen kommen über die normale App.', netDownT: 'Keine Verbindung übers Internet.', netGo: 'Im Heim-WLAN öffnen' });
Object.assign(L.en, { lanT: 'Without internet', lanP: 'If the internet goes down, the app still opens on the home Wi-Fi: just tap "Open Home on the home Wi-Fi". The heating keeps running locally anyway. Notifications do not work there.', lanGo: 'Open Home on the home Wi-Fi', lanAddr: 'Address on the home Wi-Fi', lanTip: 'Tip: open this address in Safari, sign in once with your password and choose "Add to Home Screen" to get a second icon that also works without internet (at home only).', lanHere: 'You are using the home Wi-Fi address (works without internet). Notifications come through the normal app.', netDownT: 'No connection over the internet.', netGo: 'Open on the home Wi-Fi' });
Object.assign(L.ro, { lanT: 'Fara internet', lanP: 'Daca pica internetul, aplicatia merge mai departe pe Wi-Fi-ul de acasa: apasa pe "Deschide Home pe Wi-Fi-ul de acasa". Incalzirea merge oricum local. Notificarile nu merg acolo.', lanGo: 'Deschide Home pe Wi-Fi-ul de acasa', lanAddr: 'Adresa pe Wi-Fi-ul de acasa', lanTip: 'Sfat: deschide adresa asta in Safari, logheaza-te o data cu parola si alege "Adauga pe ecranul principal". Ai atunci o a doua iconita care merge si fara internet (doar acasa).', lanHere: 'Folosesti acum adresa de pe Wi-Fi-ul de acasa (merge fara internet). Notificarile vin prin aplicatia normala.', netDownT: 'Nu e legatura prin internet.', netGo: 'Deschide pe Wi-Fi-ul de acasa' });
const lanSaved = () => { try { return JSON.parse(localStorage.getItem('tl_lan') || 'null'); } catch { return null; } };
// after login (online, https): service worker for the offline page + a fresh home-network ticket once a day
async function lanPrep() {
  if (!me || !me.user || me.publicDemo || !me.lanOn || me.lan || !window.isSecureContext) return;
  swReg().catch(() => {});
  const s = lanSaved(); if (s && s.url && Date.now() - s.at < 86400000) return;
  const old = s && s.url ? (new URL(s.url).searchParams.get('t') || '') : '';
  try { const j = await api('/api/lan', { old }); if (j.url) localStorage.setItem('tl_lan', JSON.stringify({ url: j.url, base: j.base, at: Date.now() })); } catch {}
}
// the app is open and the server cannot be reached: a bar with the home-network link
function netDown(on) {
  let b = document.getElementById('netb');
  if (!on || (me && me.lan)) { if (b) b.remove(); return; }
  const s = lanSaved(); if (b) return;
  b = document.createElement('div'); b.id = 'netb'; b.className = 'netb'; b.setAttribute('role', 'status');
  b.innerHTML = `<span>${t('netDownT')}</span>${s && s.url ? `<a class="btn primary small" href="${esc(s.url)}">${t('netGo')}</a>` : ''}`;
  document.body.appendChild(b);
}
function lanSection() {
  if (!me || me.publicDemo || !(me.lanOn || me.lan)) return;
  const own = document.getElementById('lanc'), anchor = document.getElementById('pushc'); if (!own && !anchor) return;
  const el = own || document.createElement('section'); if (!own) el.className = 'card';
  const s = lanSaved(), h = own ? '' : `<h3>${t('lanT')}</h3>`;
  el.innerHTML = me.lan ? `${h}<p class="muted">${t('lanHere')}</p>`
    : `${h}<p class="muted">${t('lanP')}</p>${s && s.base ? `<p class="muted">${t('lanAddr')}: <span class="lanaddr">${esc(s.base)}</span></p><p class="muted">${t('lanTip')}</p>` : ''}${s && s.url ? `<a class="btn" href="${esc(s.url)}">${t('lanGo')}</a>` : ''}`;
  if (!own) anchor.after(el);
}

// open door / slow cooling message (Settings > General > windows)
Object.assign(L.de, { coolL: 'Melden, wenn ein Raum schnell auskühlt', coolO: 'ab {t}° in 15 Minuten', coolOff: 'Aus', coolP: 'Zum Beispiel Badezimmertür nach dem Duschen offen: eine Nachricht aufs Handy, die Heizung bleibt wie sie ist. Höchstens einmal pro Stunde und Raum.' });
Object.assign(L.en, { coolL: 'Tell me when a room cools fast', coolO: 'from {t}° in 15 minutes', coolOff: 'Off', coolP: 'For example the bathroom door left open after the shower: a message on the phone, the heating stays as it is. At most once per hour and room.' });
Object.assign(L.ro, { coolL: 'Anunta cand o camera se raceste repede', coolO: 'de la {t}° in 15 minute', coolOff: 'Oprit', coolP: 'De exemplu usa de la baie deschisa dupa dus: primesti un mesaj pe telefon, caldura ramane cum e. Cel mult o data pe ora pentru fiecare camera.' });
Object.assign(L.de, { quietFromL: 'Nachtruhe von', quietToL: 'bis', quietHrsP: 'Für Räume mit "Nachtruhe" (im Raum unter Grenzen). Gleiche Zeit = aus.', boostMinL: 'Boost-Dauer' });
Object.assign(L.en, { quietFromL: 'Night quiet from', quietToL: 'to', quietHrsP: 'For rooms with "Night quiet" (in the room under limits). Same time = off.', boostMinL: 'Boost duration' });
Object.assign(L.ro, { quietFromL: 'Liniste noaptea de la', quietToL: 'pana la', quietHrsP: 'Pentru camerele cu "Liniste noaptea" (in camera, la limite). Aceeasi ora = oprit.', boostMinL: 'Durata boost' });

// ── guide: the functions added later, one topic each (before "if something does not work"); a few topics extended ──
(() => {
  const G = {
    de: { add: [
      ['Boost, Grenzen und Kindersicherung', 'Im Raum: "Boost" heizt mit voller Kraft für die eingestellte Zeit (Dauer unter Einstellungen > Frostschutz und Sommer), danach gilt wieder der Zeitplan.\nIm Raum unter "Grenzen und Kindersicherung":\n- Minimum und Maximum: niemand kann den Raum kälter oder wärmer stellen.\n- Kindersicherung: sperrt die Tasten am Thermostat (wenn das Gerät es kann).\n- Nachtruhe: der Thermostat-Motor wird nachts nicht bewegt. Uhrzeiten unter Einstellungen > Frostschutz und Sommer.'],
      ['Raumthermometer und Fensterkontakte', 'Im Raum unter "Raumthermometer und Fensterkontakte": ein Zigbee-Thermometer in der Raummitte wählen, dann regelt die App nach ihm statt nach dem Thermostat am Heizkörper. Fenster- oder Türkontakte schalten den Heizkörper nach 30 Sekunden offenem Fenster aus und sofort wieder ein, wenn es zu ist.'],
      ['Frostschutz, Sommer, Wärmepumpe, dynamischer Tarif', 'Einstellungen > Frostschutz und Sommer:\n- Nie kälter als: kein Raum fällt darunter, auch nicht bei offenem Fenster oder Abwesenheit.\n- Sommerpause: ist der Mittelwert draußen über 24 Stunden höher als die Grenze, bleibt die Heizung aus (Ort in den Einstellungen nötig).\n- Ventile bewegen: im Sommer einmal pro Woche kurz, damit sie nicht festsitzen (Tag und Uhrzeit wählbar).\n- Wärmepumpe: nachts nur wenig absenken und früher anfangen.\n- Dynamischer Strompreis (Tibber, aWATTar ...): etwas mehr heizen, wenn Strom billig ist, etwas weniger, wenn er teuer ist.\n- Nachtruhe-Zeiten, Boost-Dauer und wann der Wochenbericht kommt.'],
      ['Gerätezustand und Warnungen', 'Einstellungen > Zustand der Geräte: Batterie, Verbindung und Ventil jedes Thermostats und Sensors. Die App meldet sich bei schwacher Batterie, bei einem Thermostat ohne Verbindung, bei einem Heizkörper, der seit 2 Stunden nicht warm wird, und bei einem Ventil, das nicht schließt (Raum zu warm).'],
      ['Abgleich-Check für den Installateur', 'Seite Sparen > "Abgleich-Check": vergleicht, wie schnell jeder Heizkörper seinen Raum aufheizt (letzte 30 Tage), zeigt unter- und überversorgte Räume und einen Hinweis zur Heizkurve. "Drucken / als PDF speichern" ergibt einen Bericht für den Installateur. Das ersetzt keinen zertifizierten hydraulischen Abgleich.'],
      ['Standort mit iPhone-Kurzbefehlen', 'Einstellungen > Standort (Kurzbefehle): pro Person ein Link "Komme heim" und "Bin weg". In der App Kurzbefehle > Automation > Ankommen / Verlassen > "Inhalte von URL abrufen" mit dem Link. Optional: die Erkennung über das WLAN funktioniert auch ohne.'],
      ['Home Assistant', 'Einstellungen > Home Assistant (MQTT): Adresse des MQTT-Brokers eintragen. Jeder Raum erscheint in Home Assistant als Thermostat (Temperatur, Soll, Modus) und lässt sich dort auch stellen.'],
      ['Urlaub aus dem Kalender', 'Einstellungen > Urlaub aus dem Kalender: den iCal-Link des Kalenders eintragen (Google, iCloud, Outlook) und die Suchwörter. Gefundene Tage zählen wie Wochenende / frei.'],
      ['Ohne Internet', 'Fällt das Internet aus, läuft die Heizung zu Hause normal weiter. Die App öffnet sich im Heim-WLAN trotzdem: auf "Home im Heim-WLAN öffnen" tippen, man ist dort automatisch angemeldet (jedes Konto muss die App vorher einmal mit Internet geöffnet haben). Benachrichtigungen gehen dort nicht. Die Adresse steht unter Einstellungen > Ohne Internet.'],
      ['Selbstdiagnose', 'Einstellungen > Selbstdiagnose: Home prüft alle 5 Minuten die Verbindung zur Heizung, jedes Thermostat, jedes Gerät (Shelly, Tasmota, WLED, Hue, Kameras), den Fernzugriff, die Datenbank und den Speicherplatz. Was es selbst kann, repariert es: Verbindung neu aufbauen, ein Gerät mit neuer WLAN-Adresse wiederfinden und umstellen. Bleibt ein Problem 15 Minuten, geht ein Ticket mit Zuhause und genauer Beschreibung an den Support (nur mit Verbindung zu home.jurma.site); ist es wieder in Ordnung, wird das Ticket von selbst geschlossen. Mit Jetzt prüfen sofort testen.'],
      ['Luftfeuchte im Detail', 'Auf die Luftfeuchte oben im Zuhause-Bild oder im Raum tippen: jeder Raum mit Wert, Bewertung (zu trocken, gut, etwas feucht, zu feucht, Schimmelgefahr) und Taupunkt. Schimmelgefahr heißt: die Feuchte liegt über der Warnschwelle oder würde sich an einer etwa 4° kälteren Außenwand niederschlagen. Mit Ortsangabe sagt Home auch, ob Lüften gerade hilft (draußen weniger Wasser pro m³ als drinnen). Den empfohlenen Bereich (normal 40 bis 60 %) und die Warnschwelle (70 %) stellst du unten auf derselben Seite ein; die Schimmel-Mitteilung richtet sich danach.'],
      ['Geräte im WLAN', 'Unter Geräte > Geräte im WLAN siehst du alles, was im Heimnetz ist: Name, Art, Hersteller, Adresse, neu oder offline. Home erkennt Shelly, Tasmota, WLED und Philips Hue selbst; mit Hinzufügen kommen sie in Home und lassen sich dort schalten. HomeKit-Geräte, die noch nicht gekoppelt sind, fügst du mit ihrem 8-stelligen Code hinzu. Ist ein Gerät schon in Apple Home, entferne es dort zuerst. Auf einen Namen tippen, um ihn zu ändern. Die Liste wird alle paar Minuten aktualisiert; nichts verlässt das Haus.'],
      ['Fernzugriff über home.jurma.site', 'Home von unterwegs bedienen, ohne Portfreigabe im Router: 1. Auf home.jurma.site ein kostenloses Konto erstellen und die E-Mail bestätigen. 2. Hier unter Einstellungen > Fernzugriff mit E-Mail und Passwort anmelden. Das Zuhause wird dabei im Konto angelegt. (Alternativ: im Portal „Zuhause hinzufügen“ und den 8-stelligen Code hier eingeben.) Danach öffnest du dein Zuhause von überall über home.jurma.site. Die Daten bleiben im Haus, das Portal leitet nur weiter. Familie lädst du im Portal ein. Trennen geht hier oder im Portal; zu Hause läuft alles weiter.'],
      ['Kostenlos, Hilfe und Unterstützung', 'Home ist kostenlos, mit allen Funktionen, ohne Abo und ohne Werbung, und der Quellcode ist offen. Unter Einstellungen > Hilfe und Unterstützung: diese Anleitung, der Chat mit dem Support (kostenloses Home-Konto auf home.jurma.site, Antwort, sobald der Entwickler Zeit hat) und, wer möchte, eine freiwillige Unterstützung. Sie schaltet nichts frei. Passwort vergessen: auf der Anmeldeseite "Passwort vergessen?", der Code kommt als Mitteilung aufs Handy. Für Familienmitglieder kann der Hauptnutzer unter Einstellungen > Familie ein neues Passwort setzen.'],
    ], ext: { 'Fenster offen': ' Zusätzlich (Einstellungen > Allgemein): "Melden, wenn ein Raum schnell auskühlt", zum Beispiel Badtür nach dem Duschen offen. Nur eine Nachricht, die Heizung bleibt wie sie ist.', 'Sparen': ' Dort auch: was das Heizen im Jahr kostet, CO2 und CO2-Preis, mit dem Standardpreis je Energieart oder dem eigenen Preis.', 'Zeitplan': ' Der "Zeitplan-Assistent (5 Fragen)" auf der Seite Zeitplan schlägt einen Plan für alle Räume vor.' } },
    en: { add: [
      ['Boost, limits and child lock', 'In the room: "Boost" heats at full power for the set time (length under Settings > Frost protection and summer), then the schedule applies again.\nIn the room under "Limits and child lock":\n- Minimum and maximum: nobody can set the room colder or warmer.\n- Child lock: locks the buttons on the thermostat (if the device supports it).\n- Night quiet: the thermostat motor is not moved at night. Hours under Settings > Frost protection and summer.'],
      ['Room thermometer and window contacts', 'In the room under "Room thermometer and window contacts": choose a Zigbee thermometer in the middle of the room and the app controls by it instead of the thermostat at the radiator. Window or door contacts switch the radiator off after 30 seconds of open window and back on at once when it is closed.'],
      ['Frost protection, summer, heat pump, dynamic tariff', 'Settings > Frost protection and summer:\n- Never colder than: no room goes below it, not even with an open window or nobody home.\n- Summer pause: when the 24-hour outside average is above the limit, the heating stays off (needs the place in Settings).\n- Move the valves: briefly once a week in summer so they do not stick (day and hour to choose).\n- Heat pump: only a small night setback and an earlier start.\n- Dynamic electricity price (Tibber, aWATTar ...): heat a little more when power is cheap, a little less when it is expensive.\n- Night quiet hours, boost length and when the weekly report comes.'],
      ['Device health and warnings', 'Settings > Device health: battery, connection and valve of every thermostat and sensor. The app tells you about a low battery, a thermostat without connection, a radiator that has not warmed up for 2 hours and a valve that does not close (room too warm).'],
      ['Balance check for the installer', 'Savings page > "Balance check": compares how fast each radiator heats its room (last 30 days), shows under- and over-supplied rooms and a hint on the heating curve. "Print / save as PDF" gives a report for the installer. It does not replace a certified hydraulic balancing.'],
      ['Location with iPhone Shortcuts', 'Settings > Location (Shortcuts): one link per person for "coming home" and "leaving". In the Shortcuts app > Automation > Arrive / Leave > "Get contents of URL" with the link. Optional: detection over the Wi-Fi works without it.'],
      ['Home Assistant', 'Settings > Home Assistant (MQTT): enter the address of the MQTT broker. Every room appears in Home Assistant as a thermostat (temperature, target, mode) and can be set from there too.'],
      ['Holidays from the calendar', 'Settings > Holidays from the calendar: enter the calendar\'s iCal link (Google, iCloud, Outlook) and the words to look for. Days found count as weekend / day off.'],
      ['Without internet', 'If the internet goes down, the heating at home keeps running normally. The app still opens on the home Wi-Fi: tap "Open Home on the home Wi-Fi" and you are signed in there automatically (every account has to open the app once with internet first). Notifications do not work there. The address is under Settings > Without internet.'],
      ['Self-check', 'Settings > Self-check: every 5 minutes Home checks the connection to the heating, every thermostat, every device (Shelly, Tasmota, WLED, Hue, cameras), remote access, the database and storage. It repairs what it can: reconnect, find a device with a new Wi-Fi address and switch to it. If a problem stays for 15 minutes, a ticket with the home and an exact description goes to support (only when linked with home.jurma.site); once it is fine again, the ticket closes by itself. Check now tests at once.'],
      ['Humidity in detail', 'Tap the humidity at the top of the home screen or in a room: each room with its value, a rating (too dry, good, a bit humid, too humid, mould risk) and the dew point. Mould risk means the humidity is above the warning level or would condense on an outer wall about 4° colder. With a place set, Home also says whether airing helps right now (less water per m³ outside than inside). The recommended range (usually 40 to 60 %) and the warning level (70 %) are set at the bottom of the same page; the mould notification follows them.'],
      ['Devices on the Wi-Fi', 'Under Devices > Devices on the Wi-Fi you see everything on the home network: name, type, maker, address, new or offline. Home recognises Shelly, Tasmota, WLED and Philips Hue by itself; Add puts them into Home where you can switch them. HomeKit devices that are not paired yet are added with their 8-digit code. If a device is already in Apple Home, remove it there first. Tap a name to change it. The list refreshes every few minutes; nothing leaves the house.'],
      ['Remote access through home.jurma.site', 'Use Home on the go without opening a port in the router: 1. Create a free account at home.jurma.site and confirm the e-mail. 2. Sign in here under Settings > Remote access with e-mail and password; the home is added to the account. (Alternatively: "Add a home" in the portal and enter the 8-character code here.) From then on you open your home from anywhere through home.jurma.site. The data stays in the house, the portal only passes things on. Invite family in the portal. Unlink here or in the portal; everything keeps running at home.'],
      ['Free, help and support', 'Home is free, with every function, no subscription and no ads, and the source code is open. Under Settings > Help and support: this guide, the chat with support (free Home account at home.jurma.site, answer as soon as the developer has time) and, for those who want, a voluntary support. It unlocks nothing. Forgot your password: "Forgot password?" on the login page, the code comes as a notification on your phone. For family members the main user can set a new password under Settings > Family.'],
    ], ext: { 'Window open': ' Also (Settings > General): "Tell me when a room cools fast", for example the bathroom door open after the shower. Only a message, the heating stays as it is.', 'Saving': ' Also there: what heating costs per year, CO2 and the CO2 price, with the standard price per energy type or your own.', 'Schedule': ' The "Schedule assistant (5 questions)" on the Schedule page proposes a plan for all rooms.' } },
    ro: { add: [
      ['Boost, limite si blocare pentru copii', 'In camera: "Boost" incalzeste la maxim cat timp ai ales (durata la Setari > Anti-inghet si vara), apoi revine programul.\nIn camera, la "Limite si blocare pentru copii":\n- Minim si maxim: nimeni nu poate pune camera mai rece sau mai calda.\n- Blocare pentru copii: blocheaza butoanele de pe termostat (daca aparatul stie asta).\n- Liniste noaptea: motorul termostatului nu se misca noaptea. Orele la Setari > Anti-inghet si vara.'],
      ['Termometru de camera si contacte de geam', 'In camera, la "Termometru de camera si contacte de geam": alegi un termometru Zigbee din mijlocul camerei si aplicatia regleaza dupa el, nu dupa termostatul de pe calorifer. Contactele de geam sau usa opresc caloriferul dupa 30 de secunde cu geamul deschis si il pornesc imediat ce se inchide.'],
      ['Anti-inghet, vara, pompa de caldura, tarif dinamic', 'Setari > Anti-inghet si vara:\n- Niciodata mai rece de: nicio camera nu scade sub valoarea asta, nici cu geamul deschis, nici cand nu e nimeni acasa.\n- Pauza de vara: cand media de afara pe 24 de ore e peste prag, incalzirea ramane oprita (trebuie setata localitatea).\n- Miscarea ventilelor: vara, o data pe saptamana, scurt, ca sa nu se blocheze (ziua si ora le alegi).\n- Pompa de caldura: scadere mica noaptea si pornire mai devreme.\n- Pret dinamic la curent (Tibber, aWATTar ...): incalzeste putin mai mult cand curentul e ieftin si putin mai putin cand e scump.\n- Orele de liniste noaptea, durata boost-ului si cand vine raportul saptamanal.'],
      ['Starea dispozitivelor si avertizari', 'Setari > Starea dispozitivelor: bateria, conexiunea si ventilul fiecarui termostat si senzor. Aplicatia te anunta la baterie slaba, la un termostat fara conexiune, la un calorifer care nu se incalzeste de 2 ore si la un ventil care nu inchide (camera prea calda).'],
      ['Verificarea echilibrarii pentru instalator', 'Pagina Economie > "Verificarea echilibrarii": compara cat de repede isi incalzeste fiecare calorifer camera (ultimele 30 de zile), arata camerele subalimentate si supraalimentate si un sfat pentru curba de incalzire. "Printeaza / salveaza PDF" face un raport pentru instalator. Nu inlocuieste o echilibrare hidraulica certificata.'],
      ['Locatie cu Scurtaturi pe iPhone', 'Setari > Locatie (Scurtaturi): pentru fiecare persoana un link "Vin acasa" si unul "Am plecat". In aplicatia Scurtaturi > Automatizare > Ajungere / Plecare > "Obtine continutul URL" cu linkul. Optional: detectia prin Wi-Fi merge si fara asta.'],
      ['Home Assistant', 'Setari > Home Assistant (MQTT): scrii adresa brokerului MQTT. Fiecare camera apare in Home Assistant ca termostat (temperatura, tinta, mod) si se poate seta si de acolo.'],
      ['Concedii din calendar', 'Setari > Concedii din calendar: pui linkul iCal al calendarului (Google, iCloud, Outlook) si cuvintele cautate. Zilele gasite conteaza ca weekend / zi libera.'],
      ['Fara internet', 'Daca pica internetul, incalzirea de acasa merge normal mai departe. Aplicatia se deschide totusi pe Wi-Fi-ul de acasa: apesi "Deschide Home pe Wi-Fi-ul de acasa" si esti logat automat (fiecare cont trebuie sa fi deschis aplicatia o data cu internet). Notificarile nu merg acolo. Adresa e la Setari > Fara internet.'],
      ['Autodiagnoza', 'Setari > Autodiagnoza: la fiecare 5 minute Home verifica legatura cu incalzirea, fiecare termostat, fiecare aparat (Shelly, Tasmota, WLED, Hue, camere), accesul de la distanta, baza de date si spatiul. Repara singur ce poate: reface legatura, gaseste un aparat care a primit alta adresa in Wi-Fi si il muta pe ea. Daca o problema ramane 15 minute, pleaca la suport un tichet cu casa si descrierea exacta (doar daca e legat de home.jurma.site); cand se rezolva, tichetul se inchide singur. Verifica acum testeaza imediat.'],
      ['Umiditatea in detaliu', 'Atinge umiditatea de sus de pe ecranul principal sau dintr-o camera: fiecare camera cu valoarea, evaluarea (prea uscat, bine, putin umed, prea umed, risc de mucegai) si punctul de roua. Risc de mucegai inseamna ca umiditatea e peste pragul de avertizare sau s-ar condensa pe un perete exterior cu cam 4° mai rece. Cu locatia setata, Home spune si daca aerisirea ajuta acum (afara e mai putina apa pe m³ decat inauntru). Intervalul recomandat (de obicei 40-60 %) si pragul (70 %) le setezi jos pe aceeasi pagina; notificarea de mucegai se ia dupa ele.'],
      ['Aparate din Wi-Fi', 'La Aparate > Aparate din Wi-Fi vezi tot ce e in reteaua de acasa: nume, tip, producator, adresa, nou sau offline. Home recunoaste singur Shelly, Tasmota, WLED si Philips Hue; cu Adauga intra in Home si le poti comanda de acolo. Aparatele HomeKit inca nelegate le adaugi cu codul lor de 8 cifre. Daca un aparat e deja in Apple Home, sterge-l intai de acolo. Atinge un nume ca sa-l schimbi. Lista se actualizeaza la cateva minute; nimic nu iese din casa.'],
      ['Acces de la distanta prin home.jurma.site', 'Folosesti Home de oriunde, fara sa deschizi porturi in router: 1. Fa-ti un cont gratuit pe home.jurma.site si confirma emailul. 2. Te loghezi aici, la Setari > Acces de la distanta, cu email si parola; casa se adauga singura in cont. (Alternativ: "Adauga o casa" in portal si scrii aici codul de 8 caractere.) 3. Gata. De atunci deschizi casa de oriunde prin home.jurma.site. Datele raman in casa, portalul doar transmite. Familia o inviti din portal. Deconectarea se face aici sau in portal; acasa totul merge mai departe.'],
      ['Gratuit, ajutor si sustinere', 'Home e gratuit, cu toate functiile, fara abonament si fara reclame, iar codul sursa e deschis. La Setari > Ajutor si sustinere: ghidul acesta, chatul cu suportul (cont Home gratuit pe home.jurma.site, raspunsul vine cand dezvoltatorul are timp) si, pentru cine vrea, o sustinere voluntara. Nu deblocheaza nimic. Ai uitat parola: pe pagina de logare apasa "Ai uitat parola?", codul vine ca notificare pe telefon. Pentru membrii familiei, contul principal poate pune o parola noua la Setari > Familie.'],
    ], ext: { 'Geam deschis': ' In plus (Setari > General): "Anunta cand o camera se raceste repede", de exemplu usa de la baie deschisa dupa dus. Doar un mesaj, caldura ramane cum e.', 'Economie': ' Tot acolo: cat costa incalzirea pe an, CO2 si pretul CO2, cu pretul standard pe tip de energie sau cu pretul tau.', 'Program': ' "Asistent de program (5 intrebari)" de pe pagina Program propune un program pentru toate camerele.' } },
  };
  for (const lg of Object.keys(G)) {
    const g = L[lg].guide; if (!g) continue;
    for (const it of g) if (G[lg].ext[it[0]]) it[1] += G[lg].ext[it[0]];
    g.splice(g.length - 1, 0, ...G[lg].add);
  }
})();
// day + hour pickers (valve exercise, weekly report)
const dayHour = (p, d, h, label) => `<div class="row2"><label>${label}<select name="${p}Day">${[1, 2, 3, 4, 5, 6, 0].map(x => `<option value="${x}" ${d === x ? 'selected' : ''}>${t('dayL')[x]}</option>`).join('')}</select></label><label>${t('atHour')}<select name="${p}Hour">${[...Array(24).keys()].map(x => `<option value="${x}" ${h === x ? 'selected' : ''}>${String(x).padStart(2, '0')}:00</option>`).join('')}</select></label></div>`;
Object.assign(L.de, { exWhen: 'Ventile bewegen am', weekWhen: 'Wochenbericht am', weekWhenP: 'Die Nachricht mit den Heizstunden der Woche (an- und abschalten unter Benachrichtigungen).', atHour: 'um', dayL: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'] });
Object.assign(L.en, { exWhen: 'Move the valves on', weekWhen: 'Weekly report on', weekWhenP: 'The message with the week\'s heating hours (switch it on or off under Notifications).', atHour: 'at', dayL: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] });
Object.assign(L.ro, { exWhen: 'Miscarea ventilelor', weekWhen: 'Raportul saptamanal', weekWhenP: 'Mesajul cu orele de incalzire din saptamana (il pornesti sau opresti la Notificari).', atHour: 'la ora', dayL: ['duminica', 'luni', 'marti', 'miercuri', 'joi', 'vineri', 'sambata'] });

// ── help and support: guide, chat with the developer, optional support (links come with the daily update check) ──
Object.assign(L.de, { hsT: 'Hilfe und Unterstützung', hsP: 'Home ist kostenlos, für alle Funktionen. Fragen oder ein Fehler? Schreib im Chat, die Antwort kommt, sobald der Entwickler Zeit hat. Für den Chat brauchst du ein kostenloses Home-Konto auf home.jurma.site (Registrieren, Anmelden, Passwort vergessen).', hsChat: 'Chat mit dem Support', hsGive: 'Projekt unterstützen', hsGiveP: 'Freiwillig: eine Unterstützung schaltet nichts frei, alle bekommen dieselbe App und dieselben Updates.', aboutApp: 'Über die App' });
Object.assign(L.en, { hsT: 'Help and support', hsP: 'Home is free, with every function. Questions or a bug? Write in the chat, the answer comes as soon as the developer has time. The chat needs a free Home account at home.jurma.site (register, log in, forgot password).', hsChat: 'Chat with support', hsGive: 'Support the project', hsGiveP: 'Voluntary: support does not unlock anything, everyone gets the same app and the same updates.', aboutApp: 'About the app' });
Object.assign(L.ro, { hsT: 'Ajutor si sustinere', hsP: 'Home e gratuit, cu toate functiile. Ai o intrebare sau ai gasit o greseala? Scrie in chat, raspunsul vine cand dezvoltatorul are timp. Pentru chat ai nevoie de un cont Home gratuit pe home.jurma.site (inregistrare, logare, am uitat parola).', hsChat: 'Chat cu suportul', hsGive: 'Sustine proiectul', hsGiveP: 'Voluntar: sustinerea nu deblocheaza nimic, toti primesc aceeasi aplicatie si aceleasi actualizari.', aboutApp: 'Despre aplicatie' });
function helpSection() {
  const el = document.getElementById('helpc'); if (!el) return;
  if (me.publicDemo) { el.remove(); return; }
  const l = (S && S.links) || {};
  el.innerHTML = `<h3>${t('hsT')}</h3><p class="muted">${t('hsP')}</p><div class="row2"><button type="button" class="btn" data-hguide>${t('help')}</button>${l.support ? `<a class="btn" href="${esc(me.cloud ? '/konto#support' : l.support)}" ${me.cloud ? '' : 'target="_blank" rel="noopener"'}>${t('hsChat')}</a>` : ''}</div>${l.donate ? `<p class="muted">${t('hsGiveP')}</p><a class="btn primary" href="${esc(l.donate)}" target="_blank" rel="noopener">${t('hsGive')}</a>` : ''}`;
  el.querySelector('[data-hguide]').onclick = () => openHelp('settings');
  el.insertAdjacentHTML('beforeend', `<p class="muted small13"><a href="${me.cloud ? '' : 'https://home.jurma.site'}/impressum" target="_blank" rel="noopener">Impressum</a> · <a href="${me.cloud ? '' : 'https://home.jurma.site'}/datenschutz" target="_blank" rel="noopener">Datenschutz</a></p>`);
  if (me.cloud) el.insertAdjacentHTML('beforeend', `<p class="muted">${t('clAccP')}</p><div class="row2"><a class="btn" href="/konto">${t('clAcc')}</a>${me.padmin ? `<a class="btn" href="/konto#admin">Administration</a><a class="btn" href="/konto#support-admin">Support</a>` : ''}</div>`);
}

// forgot password + main user sets a family member's password
Object.assign(L.de, { fgLink: 'Passwort vergessen?', fgT: 'Passwort vergessen', fgP: 'Gib deinen Namen ein. Der Code kommt als Mitteilung auf deine Handys mit eingeschalteten Mitteilungen. Wer den Rechner mit Home betreibt, findet ihn auch im Protokoll (docker logs). Familie: der Hauptnutzer kann dein Passwort auch unter Einstellungen > Familie neu setzen.', fgSend: 'Code senden', fgSent: 'Wenn es den Namen gibt, ist der Code unterwegs. Er gilt 15 Minuten.', fgCode: 'Code (6 Ziffern)', fgNew: 'Neues Passwort (mind. 8 Zeichen)', fgSave: 'Passwort speichern', fgBack: 'Zurück zur Anmeldung', fgBad: 'Code falsch oder abgelaufen', famPw: 'Passwort neu setzen', famPwQ: 'Neues Passwort für {n} (mind. 8 Zeichen):', famPwOk: 'Gespeichert. {n} meldet sich mit dem neuen Passwort an.' });
Object.assign(L.en, { fgLink: 'Forgot password?', fgT: 'Forgot password', fgP: 'Enter your name. The code arrives as a notification on your phones with notifications turned on. Whoever runs the Home computer also finds it in the log (docker logs). Family: the main user can also set a new password under Settings > Family.', fgSend: 'Send code', fgSent: 'If the name exists, the code is on its way. It is valid for 15 minutes.', fgCode: 'Code (6 digits)', fgNew: 'New password (at least 8 characters)', fgSave: 'Save password', fgBack: 'Back to login', fgBad: 'Wrong or expired code', famPw: 'Set new password', famPwQ: 'New password for {n} (at least 8 characters):', famPwOk: 'Saved. {n} logs in with the new password.' });
Object.assign(L.ro, { fgLink: 'Ai uitat parola?', fgT: 'Am uitat parola', fgP: 'Scrie numele tau. Codul vine ca notificare pe telefoanele tale cu notificarile pornite. Cine are calculatorul cu Home il gaseste si in jurnal (docker logs). Familie: contul principal iti poate pune o parola noua la Setari > Familie.', fgSend: 'Trimite codul', fgSent: 'Daca numele exista, codul e pe drum. E valabil 15 minute.', fgCode: 'Cod (6 cifre)', fgNew: 'Parola noua (minim 8 caractere)', fgSave: 'Salveaza parola', fgBack: 'Inapoi la logare', fgBad: 'Cod gresit sau expirat', famPw: 'Parola noua', famPwQ: 'Parola noua pentru {n} (minim 8 caractere):', famPwOk: 'Salvat. {n} se logheaza cu parola noua.' });

// ── remote access through home.jurma.site (portal account, one-time code, nothing opened in the router) ──
Object.assign(L.de, { clT: 'Fernzugriff über home.jurma.site', clP: 'Home von überall bedienen, ohne etwas im Router zu öffnen: hier einmal mit deinem kostenlosen Konto von home.jurma.site anmelden, fertig. Die Daten bleiben hier im Haus; das Portal leitet nur die Bedienung weiter.', clMail: 'E-Mail', clPass: 'Passwort', clSignIn: 'Anmelden und verbinden', clNoAcc: 'Noch kein Konto?', clReg: 'Kostenlos erstellen', clWithCode: 'Stattdessen mit Code aus dem Portal verbinden', clWrong: 'E-Mail oder Passwort falsch', clUnver: 'Bitte zuerst die E-Mail bestätigen (Link in der Mail)', clWait: 'Zu viele Versuche, bitte später noch einmal', clMax: 'Dieses Konto hat schon 5 Häuser', clCode: 'Code aus dem Portal', clLink: 'Verbinden', clOn: 'Verbunden mit {n}', clOnline: 'Online', clOffline: 'Gerade keine Verbindung, es wird weiter versucht', clUnlink: 'Trennen', clUnlinkQ: 'Fernzugriff trennen? Zu Hause geht alles weiter.', clBad: 'Code falsch oder abgelaufen (30 Minuten)', clNet: 'home.jurma.site nicht erreichbar', clOpen: 'Portal öffnen', clAcc: 'Konto und Häuser', clAccP: 'Du nutzt Home über home.jurma.site. Konto, Passwort, Familie und Häuser verwaltest du im Portal.' });
Object.assign(L.en, { clT: 'Remote access through home.jurma.site', clP: 'Use Home from anywhere without opening anything in the router: sign in here once with your free home.jurma.site account, done. The data stays here in the house; the portal only passes on the controls.', clMail: 'E-mail', clPass: 'Password', clSignIn: 'Sign in and link', clNoAcc: 'No account yet?', clReg: 'Create one for free', clWithCode: 'Link with a code from the portal instead', clWrong: 'Wrong e-mail or password', clUnver: 'Please confirm your e-mail first (link in the mail)', clWait: 'Too many tries, please try again later', clMax: 'This account already has 5 homes', clCode: 'Code from the portal', clLink: 'Link', clOn: 'Linked with {n}', clOnline: 'Online', clOffline: 'No connection right now, retrying', clUnlink: 'Unlink', clUnlinkQ: 'Unlink remote access? Everything keeps working at home.', clBad: 'Wrong or expired code (30 minutes)', clNet: 'home.jurma.site cannot be reached', clOpen: 'Open the portal', clAcc: 'Account and homes', clAccP: 'You use Home through home.jurma.site. Manage account, password, family and homes in the portal.' });
Object.assign(L.ro, { clT: 'Acces de la distanta prin home.jurma.site', clP: 'Folosesti Home de oriunde, fara sa deschizi nimic in router: te loghezi aici o data cu contul gratuit de pe home.jurma.site, gata. Datele raman aici, in casa; portalul doar transmite comenzile.', clMail: 'Email', clPass: 'Parola', clSignIn: 'Logheaza-te si conecteaza', clNoAcc: 'Nu ai cont?', clReg: 'Fa-ti unul gratuit', clWithCode: 'Conecteaza in schimb cu un cod din portal', clWrong: 'Email sau parola gresita', clUnver: 'Confirma intai adresa de email (linkul din mail)', clWait: 'Prea multe incercari, mai incearca mai tarziu', clMax: 'Contul are deja 5 case', clCode: 'Codul din portal', clLink: 'Conecteaza', clOn: 'Conectat cu {n}', clOnline: 'Online', clOffline: 'Momentan fara conexiune, se reincearca', clUnlink: 'Deconecteaza', clUnlinkQ: 'Deconectezi accesul de la distanta? Acasa totul merge mai departe.', clBad: 'Cod gresit sau expirat (30 de minute)', clNet: 'home.jurma.site nu raspunde', clOpen: 'Deschide portalul', clAcc: 'Cont si case', clAccP: 'Folosesti Home prin home.jurma.site. Contul, parola, familia si casele le gestionezi in portal.' });
async function cloudSection() {
  const el = document.getElementById('cloudc'); if (!el) return;
  if (me.publicDemo) { el.remove(); return; }
  let c; try { c = await api('/api/cloud'); } catch { el.remove(); return; }
  el.innerHTML = `<h3>${t('clT')}</h3><p class="muted">${t('clP')}</p>` + (c.linked
    ? `<p><b>${t('clOn', { n: esc(c.name || 'home.jurma.site') })}</b> · ${c.online ? t('clOnline') : t('clOffline')}</p><div class="row2"><a class="btn" href="${esc(c.url)}/konto" target="_blank" rel="noopener">${t('clOpen')}</a><button type="button" class="btn danger" id="clun">${t('clUnlink')}</button></div>`
    : `<form id="cll"><label>${t('clMail')}<input name="email" type="email" autocomplete="username" required></label><label>${t('clPass')}<input name="pass" type="password" autocomplete="current-password" required></label><button class="btn primary">${t('clSignIn')}</button></form>
       <p class="err" id="clerr"></p><p class="muted">${t('clNoAcc')} <a href="${esc(c.url)}/konto#register" target="_blank" rel="noopener">${t('clReg')}</a></p>
       <details><summary>${t('clWithCode')}</summary><form id="clf" class="row2"><input name="code" placeholder="${t('clCode')}" maxlength="12" autocomplete="off" autocapitalize="characters" required><button class="btn">${t('clLink')}</button></form></details>`);
  const ce = x => { el.querySelector('#clerr').textContent = t({ code: 'clBad', wrong: 'clWrong', unverified: 'clUnver', wait: 'clWait', max: 'clMax' }[x.code] || 'clNet'); };
  const l = el.querySelector('#cll');
  if (l) l.onsubmit = async e => { e.preventDefault(); const fd = new FormData(l); try { await api('/api/cloud', { email: fd.get('email').trim(), pass: fd.get('pass') }); cloudSection(); } catch (x) { ce(x); } };
  const f = el.querySelector('#clf');
  if (f) f.onsubmit = async e => { e.preventDefault(); try { await api('/api/cloud', { code: new FormData(f).get('code').trim() }); cloudSection(); } catch (x) { ce(x); } };
  const u = el.querySelector('#clun');
  if (u) u.onclick = async () => { if (!confirm(t('clUnlinkQ'))) return; await api('/api/cloud', { unlink: true }); cloudSection(); };
}

// ── self-check with repairs (app/doctor.js) ──
Object.assign(L.de, { docT: 'Selbstdiagnose', docP: 'Home prüft alle 5 Minuten Heizung, Thermostate, Geräte, Fernzugriff, Datenbank und Speicher und repariert, was es selbst kann (neu verbinden, neue WLAN-Adresse eines Geräts finden). Bleibt ein Problem 15 Minuten, geht ein Ticket an den Support, mit Zuhause und genauer Beschreibung, sofern Home mit home.jurma.site verbunden ist.', docRun: 'Jetzt prüfen', docOk: 'Alles in Ordnung', docAt: 'Zuletzt geprüft {t}', docTicket: 'Ticket an den Support gesendet', docRep: 'Selbst repariert', docNever: 'Noch nicht geprüft', docNoLink: 'Ohne Verbindung zu home.jurma.site stehen Probleme nur im Verlauf.' });
Object.assign(L.en, { docT: 'Self-check', docP: 'Every 5 minutes Home checks heating, thermostats, devices, remote access, database and storage, and repairs what it can (reconnect, find a device\'s new Wi-Fi address). If a problem stays for 15 minutes, a ticket goes to support with the home and an exact description, as long as Home is linked with home.jurma.site.', docRun: 'Check now', docOk: 'Everything is fine', docAt: 'Last check {t}', docTicket: 'Ticket sent to support', docRep: 'Repaired by itself', docNever: 'Not checked yet', docNoLink: 'Without a link to home.jurma.site problems only go to the log.' });
Object.assign(L.ro, { docT: 'Autodiagnoza', docP: 'La fiecare 5 minute Home verifica incalzirea, termostatele, aparatele, accesul de la distanta, baza de date si spatiul, si repara ce poate singur (reconectare, gaseste noua adresa Wi-Fi a unui aparat). Daca o problema ramane 15 minute, pleaca un tichet la suport cu casa si descrierea exacta, daca Home e legat de home.jurma.site.', docRun: 'Verifica acum', docOk: 'Totul e in regula', docAt: 'Ultima verificare {t}', docTicket: 'Tichet trimis la suport', docRep: 'Reparat singur', docNever: 'Inca neverificat', docNoLink: 'Fara legatura cu home.jurma.site, problemele apar doar in Istoric.' });
async function doctorSection() {
  const el = document.getElementById('docc'); if (!el || me.publicDemo) { if (el) el.remove(); return; }
  const draw = d => {
    const bad = (d.checks || []).filter(c => !c.ok);
    el.innerHTML = `<h3>${t('docT')}</h3><p class="muted">${t('docP')}</p>${d.linked ? '' : `<p class="muted">${t('docNoLink')}</p>`}
      <p>${d.at ? (bad.length ? '' : `<b>${t('docOk')}</b> · `) + t('docAt', { t: new Date(d.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) }) : t('docNever')}</p>
      ${bad.map(c => `<p class="err">${esc(c.detail || c.title)}${c.ticket ? ' · ' + t('docTicket') : ''}</p>`).join('')}
      ${(d.repairs || []).slice(0, 5).map(r => `<p class="muted">${new Date(r.at).toLocaleString(lang, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })} · ${t('docRep')}: ${esc(r.text.replace(/^Selbstdiagnose: /, ''))}</p>`).join('')}
      <button type="button" class="btn" id="docrun">${t('docRun')}</button>`;
    el.querySelector('#docrun').onclick = async () => { const b = el.querySelector('#docrun'); b.disabled = true; try { draw(await api('/api/doctor', {})); } catch (x) { b.disabled = false; } };
  };
  try { draw(await api('/api/doctor')); } catch { el.remove(); }
}

// ── backup and restore (Settings): download, upload, weekly automatic copy in data/backups ──
async function bkSection(el) {
  if (!el) return; if (me.publicDemo || (S && S.role && S.role !== 'admin')) { el.closest('section').remove(); return; }
  const inf = await api('/api/backup/info');
  const fmt = ms => new Date(ms).toLocaleDateString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { day: 'numeric', month: 'short', year: 'numeric' });
  el.innerHTML = `<p class="muted">${t('bkP')}</p>
    <div class="row2"><button class="btn primary" id="bkdl">${t('bkDl')}</button>${me.hosted ? '' : `<button class="btn" id="bkup">${t('bkUp')}</button>`}</div>
    <input type="file" id="bkfile" accept=".gz,application/gzip" hidden>
    <p id="bkmsg" class="muted"></p>
    ${me.hosted ? '' : `<label class="sw"><input type="checkbox" id="bkauto"${inf.auto ? ' checked' : ''}> ${t('bkAuto')}</label>
    <p class="muted small13">${inf.last ? t('bkLast', { d: fmt(inf.last), n: inf.files.length }) : t('bkNone')} ${t('bkDir', { d: esc(inf.dir) })}</p>`}`;
  const msg = (k, err, v) => { const m = el.querySelector('#bkmsg'); m.className = err ? 'err' : 'muted'; m.textContent = t(k, v); };
  el.querySelector('#bkdl').onclick = async () => {
    msg('bkWait'); const r = await fetch('/api/backup'); const ct = r.headers.get('content-type') || '';
    if (!r.ok || !/gzip/.test(ct)) { const j = await r.json().catch(() => ({})); return msg(j.error === 'too big' ? 'bkBig' : 'err', true); }
    const blob = await r.blob(); if (blob.size < 100) return msg('err', true);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'home-backup-' + new Date().toISOString().slice(0, 10) + '.gz'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000); msg('bkDone', false, { s: Math.max(1, Math.round(blob.size / 1024)) });
  };
  const up = el.querySelector('#bkup'), fi = el.querySelector('#bkfile');
  if (up) up.onclick = () => fi.click();
  fi.onchange = async () => {
    const f = fi.files[0]; if (!f) return; if (!confirm(t('bkSure'))) { fi.value = ''; return; }
    msg('bkWait'); const r = await fetch('/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: f });
    const j = await r.json().catch(() => ({})); fi.value = '';
    if (!r.ok) return msg(j.error === 'badfile' ? 'bkBad' : j.error === 'big' || j.error === 'too big' ? 'bkBig' : 'err', true);
    msg('bkOk'); setTimeout(() => location.reload(), 9000);
  };
  const au = el.querySelector('#bkauto'); if (au) au.onchange = () => api('/api/backup/auto', { on: au.checked });
}
Object.assign(L.de, { bkT: 'Datensicherung', bkP: 'Eine Datei mit allem, was sich nicht leicht neu einrichten lässt: Räume, Zeitpläne, Geräte, Kameras, Verlauf und die HomeKit-Kopplungen. Ohne Anmeldungen. Gut aufbewahren: sie enthält Passwörter deiner Geräte.', bkDl: 'Sicherung herunterladen', bkUp: 'Sicherung einspielen', bkAuto: 'Jede Woche automatisch sichern (die letzten 4 bleiben)', bkLast: 'Letzte automatische Sicherung: {d} · {n} gespeichert.', bkNone: 'Noch keine automatische Sicherung.', bkDir: 'Ordner: {d}', bkWait: 'Einen Moment ...', bkDone: 'Sicherung gespeichert ({s} KB).', bkBig: 'Zu groß für den Weg über das Internet. Bitte zu Hause im WLAN wiederholen.', bkBad: 'Das ist keine gültige Home-Sicherung.', bkSure: 'Alles in Home wird durch die Sicherung ersetzt. Der jetzige Stand bleibt als Kopie im Datenordner. Fortfahren?', bkOk: 'Sicherung eingespielt. Home startet neu, die Seite lädt gleich neu.' });
Object.assign(L.en, { bkT: 'Backup', bkP: 'One file with everything that is hard to set up again: rooms, schedules, devices, cameras, history and the HomeKit pairings. No logins. Keep it safe: it holds your devices\' passwords.', bkDl: 'Download backup', bkUp: 'Restore a backup', bkAuto: 'Back up automatically every week (the last 4 are kept)', bkLast: 'Last automatic backup: {d} · {n} kept.', bkNone: 'No automatic backup yet.', bkDir: 'Folder: {d}', bkWait: 'One moment ...', bkDone: 'Backup saved ({s} KB).', bkBig: 'Too big for the way over the internet. Please try again at home on the Wi-Fi.', bkBad: 'This is not a valid Home backup.', bkSure: 'Everything in Home is replaced by the backup. The current state stays as a copy in the data folder. Continue?', bkOk: 'Backup restored. Home restarts, the page reloads in a moment.' });
Object.assign(L.ro, { bkT: 'Backup', bkP: 'Un fisier cu tot ce nu se reface usor: camere, programe, aparate, camere video, istoric si cuplarile HomeKit. Fara logari. Pastreaza-l bine: contine parolele aparatelor tale.', bkDl: 'Descarca backup', bkUp: 'Restaureaza un backup', bkAuto: 'Backup automat in fiecare saptamana (raman ultimele 4)', bkLast: 'Ultimul backup automat: {d} · {n} pastrate.', bkNone: 'Inca niciun backup automat.', bkDir: 'Folder: {d}', bkWait: 'O clipa ...', bkDone: 'Backup salvat ({s} KB).', bkBig: 'Prea mare pentru drumul prin internet. Incearca din nou acasa, pe Wi-Fi.', bkBad: 'Acesta nu e un backup Home valid.', bkSure: 'Tot ce e in Home va fi inlocuit cu backup-ul. Starea de acum ramane ca o copie in folderul de date. Continui?', bkOk: 'Backup restaurat. Home reporneste, pagina se reincarca imediat.' });
Object.assign(L.de, { updNew: 'Version {v} ist da.', updGo: 'Jetzt aktualisieren', updOk: 'Home ist auf dem neuesten Stand.', updAuto: 'Updates nachts von selbst installieren (3 bis 5 Uhr)', updSure: 'Version {v} jetzt installieren? Home ist dafür etwa eine Minute weg. Einstellungen und Daten bleiben.', updRun: 'Wird aktualisiert ... die Seite lädt neu, sobald Home wieder da ist (1 bis 3 Minuten).', updSlow: 'Das dauert länger als gedacht. Später neu laden; falls nichts passiert: im Installationsordner "docker compose pull && docker compose up -d".', updHow: 'Ein Knopf zum Aktualisieren erscheint hier, wenn der Updater läuft: bei der Installation mit dem Befehl von home.jurma.site ist er dabei, mit docker compose: "docker compose --profile updater up -d".' });
Object.assign(L.en, { updNew: 'Version {v} is out.', updGo: 'Update now', updOk: 'Home is up to date.', updAuto: 'Install updates by itself at night (3 to 5 am)', updSure: 'Install version {v} now? Home is away for about a minute. Settings and data are kept.', updRun: 'Updating ... the page reloads as soon as Home is back (1 to 3 minutes).', updSlow: 'This takes longer than expected. Reload later; if nothing happens run "docker compose pull && docker compose up -d" in the installation folder.', updHow: 'An update button shows here when the updater runs: it comes with the install command from home.jurma.site; with docker compose: "docker compose --profile updater up -d".' });
Object.assign(L.ro, { updNew: 'A aparut versiunea {v}.', updGo: 'Actualizeaza acum', updOk: 'Home e la zi.', updAuto: 'Instaleaza singur actualizarile noaptea (intre 3 si 5)', updSure: 'Instalezi acum versiunea {v}? Home lipseste cam un minut. Setarile si datele raman.', updRun: 'Se actualizeaza ... pagina se reincarca imediat ce Home revine (1-3 minute).', updSlow: 'Dureaza mai mult decat ne asteptam. Reincarca mai tarziu; daca nu se intampla nimic, ruleaza in dosarul instalarii "docker compose pull && docker compose up -d".', updHow: 'Butonul de actualizare apare aici cand ruleaza updater-ul: vine cu comanda de instalare de pe home.jurma.site; cu docker compose: "docker compose --profile updater up -d".' });
Object.assign(L.de, { awayViaOn: 'mindestens {t}°', awayViaP: 'Wie der Knopf "Plec" der Hauszentrale: Heizung in jedem Raum mindestens auf der eingestellten Temperatur, Kamera an, Licht aus, PC schlafen, Gäste-WLAN aus. Das schaltet sich auch von selbst ein, wenn alle Handys weg sind; "Zurück" macht alles wie bei "Am venit" wieder normal.' });
Object.assign(L.en, { awayViaOn: 'at least {t}°', awayViaP: 'Like the house engine\'s "Leave" button: heating in every room at least at the set temperature, camera on, lights off, PC asleep, guest Wi-Fi off. It also switches on by itself when all phones are gone; switching it off brings everything back like "Home again".' });
Object.assign(L.ro, { awayViaOn: 'minim {t}°', awayViaP: 'Ca butonul "Plec" al motorului casei: caldura in fiecare camera cel putin la temperatura setata, camera porneste, luminile se sting, PC-ul intra in somn, Wi-Fi-ul de oaspeti se opreste. Porneste si singur cand pleaca toate telefoanele; oprirea lui readuce totul ca la "Am venit".' });

