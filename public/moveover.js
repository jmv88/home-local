'use strict';
// Switching over from another app (0.103.0): the Netatmo schedule (pasted token) and a guide for tado X and other
// Matter thermostats. The tado V3 copy is in app.js (tadoImportSheet); the room picker importPick is shared.
Object.assign(L.de, { moNaBtn: 'Zeitplan aus der Netatmo App übernehmen', moNaP: 'Einmalig: die Zeiten und Temperaturen aus der Netatmo Energy App in Home kopieren.',
  moNaHow: 'Netatmo hat keine Anmeldung für andere Apps. Deshalb holst du einmal einen Zugangsschlüssel, das dauert etwa 5 Minuten:',
  moNa1: 'Am Computer dev.netatmo.com öffnen und mit dem Netatmo-Konto anmelden.', moNa2: 'Oben „My apps“ > „Create“: Name (z. B. Home) und Beschreibung eintragen, speichern. Die übrigen Felder können leer bleiben.',
  moNa3: 'In der neuen App unten „Token generator“: nur „read_thermostat“ ankreuzen, „Generate Token“, zustimmen.', moNa4: 'Den „Access Token“ kopieren und hier einfügen. Er gilt 3 Stunden; Home liest den Zeitplan einmal und behält ihn nicht.',
  moNaTok: 'Access Token', moNaRead: 'Zeitplan lesen', moNaBad: 'Netatmo nimmt diesen Schlüssel nicht an. Bitte einen neuen erzeugen (mit read_thermostat) und vollständig einfügen.',
  moNaEmpty: 'In diesem Netatmo-Konto gibt es keinen Heizplan.', moNaErr: 'Netatmo ist gerade nicht erreichbar. Bitte später noch einmal.',
  moTxBtn: 'tado X oder anderes Matter-Thermostat verbinden', moTxT: 'tado X und andere Matter-Thermostate', moTxP: 'tado X, Eve Thermo, Aqara und andere Thermostate mit Matter-Logo werden in Home zu Räumen. Die Verbindung läuft im Haus über Thread, ohne tado-Cloud.',
  moTx1: 'Im Haus muss ein Thread-Router sein, z. B. HomePod mini, Apple TV 4K, Google Nest Hub (2. Generation) oder ein Echo 4.',
  moTx2: 'Thermostat zuerst wie gewohnt in der tado App einrichten.', moTx3: 'In der tado App beim Thermostat die Matter-Kopplung („Geräteverknüpfung“) öffnen und einen Code erzeugen. Ist das Thermostat schon in Apple Home, Google Home oder Alexa: dort den Kopplungsmodus einschalten; der Code von dort geht auch.',
  moTx4: 'In Home: Geräte > „Matter-Gerät verbinden“, den 11-stelligen Code eingeben. Das Thermostat erscheint danach als Raum.',
  moTx5: 'Damit nicht zwei Pläne gleichzeitig regeln: in der tado App den Zeitplan des Raums auf einen Block für den ganzen Tag stellen; die Zeiten kommen dann von Home.',
  moTxNote: 'Klappt die Kopplung nicht („Failed to generate device credentials“): das Thermostat zuerst mit Apple Home oder Google Home verbinden und den Code von dort nehmen. Bei einigen Thermostaten fehlt die Matter-Option in der tado App noch; dann hilft nur ein Firmware-Update von tado.',
  moTxGo: 'Matter-Gerät verbinden', moTxOff: 'Matter ist auf diesem Home noch nicht eingeschaltet. Bei einer Installation mit Docker: einmal „docker compose --profile matter up -d“ ausführen.' });
Object.assign(L.en, { moNaBtn: 'Take the schedule over from the Netatmo app', moNaP: 'Once: copy the times and temperatures from the Netatmo Energy app into Home.',
  moNaHow: 'Netatmo has no sign-in for other apps. So you fetch an access key once; it takes about 5 minutes:',
  moNa1: 'On a computer, open dev.netatmo.com and sign in with your Netatmo account.', moNa2: 'At the top "My apps" > "Create": enter a name (e.g. Home) and a description, save. The other fields can stay empty.',
  moNa3: 'In the new app, at the bottom "Token generator": tick only "read_thermostat", "Generate Token", agree.', moNa4: 'Copy the "Access Token" and paste it here. It is valid for 3 hours; Home reads the schedule once and does not keep it.',
  moNaTok: 'Access Token', moNaRead: 'Read the schedule', moNaBad: 'Netatmo does not accept this key. Please make a new one (with read_thermostat) and paste all of it.',
  moNaEmpty: 'There is no heating schedule in this Netatmo account.', moNaErr: 'Netatmo cannot be reached right now. Please try again later.',
  moTxBtn: 'Connect tado X or another Matter thermostat', moTxT: 'tado X and other Matter thermostats', moTxP: 'tado X, Eve Thermo, Aqara and other thermostats with the Matter logo become rooms in Home. The connection runs inside the house over Thread, without the tado cloud.',
  moTx1: 'There has to be a Thread router in the house, e.g. HomePod mini, Apple TV 4K, Google Nest Hub (2nd generation) or an Echo 4.',
  moTx2: 'First set the thermostat up in the tado app as usual.', moTx3: 'In the tado app, open the thermostat\'s Matter pairing ("device linking") and create a code. If the thermostat is already in Apple Home, Google Home or Alexa: turn on pairing mode there; that code works too.',
  moTx4: 'In Home: Devices > "Connect a Matter device", enter the 11-digit code. The thermostat then shows up as a room.',
  moTx5: 'So that two plans do not control at the same time: in the tado app set the room\'s schedule to one block for the whole day; the times then come from Home.',
  moTxNote: 'If pairing fails ("Failed to generate device credentials"): connect the thermostat to Apple Home or Google Home first and take the code from there. Some thermostats do not show the Matter option in the tado app yet; only a firmware update from tado helps then.',
  moTxGo: 'Connect a Matter device', moTxOff: 'Matter is not switched on in this Home yet. With a Docker installation: run "docker compose --profile matter up -d" once.' });
Object.assign(L.ro, { moNaBtn: 'Preia programul din aplicatia Netatmo', moNaP: 'O singura data: copiaza orele si temperaturile din aplicatia Netatmo Energy in Home.',
  moNaHow: 'Netatmo nu are logare pentru alte aplicatii. De aceea iei o data o cheie de acces; dureaza cam 5 minute:',
  moNa1: 'Pe calculator deschide dev.netatmo.com si intra cu contul Netatmo.', moNa2: 'Sus „My apps” > „Create”: scrie un nume (de ex. Home) si o descriere, salveaza. Celelalte campuri pot ramane goale.',
  moNa3: 'In aplicatia noua, jos la „Token generator”: bifeaza doar „read_thermostat”, „Generate Token”, accepta.', moNa4: 'Copiaza „Access Token” si lipeste-l aici. E valabil 3 ore; Home citeste programul o data si nu-l pastreaza.',
  moNaTok: 'Access Token', moNaRead: 'Citeste programul', moNaBad: 'Netatmo nu accepta aceasta cheie. Te rog fa una noua (cu read_thermostat) si lipeste-o complet.',
  moNaEmpty: 'In acest cont Netatmo nu exista un program de incalzire.', moNaErr: 'Netatmo nu raspunde acum. Te rog incearca mai tarziu.',
  moTxBtn: 'Conecteaza tado X sau alt termostat Matter', moTxT: 'tado X si alte termostate Matter', moTxP: 'tado X, Eve Thermo, Aqara si alte termostate cu logo Matter devin camere in Home. Legatura merge in casa prin Thread, fara cloud-ul tado.',
  moTx1: 'In casa trebuie sa existe un router Thread, de ex. HomePod mini, Apple TV 4K, Google Nest Hub (generatia 2) sau un Echo 4.',
  moTx2: 'Intai configurezi termostatul ca de obicei in aplicatia tado.', moTx3: 'In aplicatia tado deschizi la termostat asocierea Matter („device linking”) si generezi un cod. Daca termostatul e deja in Apple Home, Google Home sau Alexa: porneste acolo modul de asociere; merge si codul de acolo.',
  moTx4: 'In Home: Aparate > „Conecteaza un aparat Matter”, scrii codul de 11 cifre. Termostatul apare apoi ca o camera.',
  moTx5: 'Ca sa nu comande doua programe deodata: in aplicatia tado pune programul camerei pe un singur bloc pentru toata ziua; orele vin apoi din Home.',
  moTxNote: 'Daca asocierea nu merge („Failed to generate device credentials”): conecteaza intai termostatul la Apple Home sau Google Home si ia codul de acolo. La unele termostate optiunea Matter lipseste inca din aplicatia tado; atunci ajuta doar o actualizare de firmware de la tado.',
  moTxGo: 'Conecteaza un aparat Matter', moTxOff: 'Matter nu e pornit inca in acest Home. La o instalare cu Docker: ruleaza o data „docker compose --profile matter up -d”.' });

function moveoverButtons() {
  return `<button class="btn" id="nai">${t('moNaBtn')}</button><p class="muted">${t('moNaP')}</p><button class="btn" id="txg">${t('moTxBtn')}</button>`;
}
function moveoverBind() {
  const a = $('#nai'); if (a) a.onclick = netatmoImportSheet;
  const b = $('#txg'); if (b) b.onclick = tadoXSheet;
}
function netatmoImportSheet() {
  const c = openSheet(`<h2>${t('moNaBtn')}</h2><p class="muted" id="nahow">${t('moNaHow')}</p><ol class="mosteps"><li>${t('moNa1')}</li><li>${t('moNa2')}</li><li>${t('moNa3')}</li><li>${t('moNa4')}</li></ol>
    <p class="err" id="naerr"></p><div id="nabox"><form id="naf"><label>${t('moNaTok')}<input name="tok" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><button class="btn primary">${t('moNaRead')}</button></form></div>`);
  const err = m => { c.querySelector('#naerr').textContent = m; }, box = c.querySelector('#nabox');
  c.querySelector('#naf').onsubmit = async e => {
    e.preventDefault(); err(''); const btn = e.target.querySelector('button'); btn.disabled = true;
    let q; try { q = await api('/api/netatmo-import', { step: 'read', token: e.target.tok.value }); }
    catch (x) { btn.disabled = false; return err(t(x.code === 'token' ? 'moNaBad' : x.code === 'empty' ? 'moNaEmpty' : x.code === 'demo' ? 'tdiDemo' : 'moNaErr')); }
    c.querySelector('.mosteps').remove(); c.querySelector('#nahow').remove(); importPick(box, q, '/api/netatmo-import', err, 'Netatmo');
  };
}
async function tadoXSheet() {
  let on = false; try { on = !!(await api('/api/matter')).connected; } catch {}
  const c = openSheet(`<h2>${t('moTxT')}</h2><p class="muted">${t('moTxP')}</p><ol class="mosteps"><li>${t('moTx1')}</li><li>${t('moTx2')}</li><li>${t('moTx3')}</li><li>${t('moTx4')}</li><li>${t('moTx5')}</li></ol>
    <p class="muted small13">${t('moTxNote')}</p>${on ? `<button class="btn primary" id="txgo">${t('moTxGo')}</button>` : `<p class="hint">${t('moTxOff')}</p>`}`);
  const g = c.querySelector('#txgo'); if (g) g.onclick = () => { if (window.mtPairSheet) mtPairSheet(); };
}
