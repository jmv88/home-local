'use strict';
// devices beyond the heating ("Geräte"): cameras now, more kinds follow. Uses $, esc, t, api, L, I, shell, bindTabs, openSheet, closeSheet from app.js
I.things = '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="2.2"/><rect x="13" y="3" width="8" height="8" rx="2.2"/><rect x="3" y="13" width="8" height="8" rx="2.2"/><rect x="13" y="13" width="8" height="8" rx="2.2"/></svg>';
I.cam = '<svg viewBox="0 0 24 24"><path d="M4 7h11a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM16 10.5l5-3v9l-5-3z"/></svg>';
Object.assign(L.de, { thShort: 'Geräte', nmPurifier: 'Luftreiniger', nmDish: 'Spülmaschine', nmLight: 'Licht {n}', casaT: 'Haus: Netzwerk, PCs, Szenen, Automatik', casaP: 'Router, Computer, Fernseher, Drucker, Szenen (Gehen, Gute Nacht, Angekommen), Müllkalender, Alexa, Benachrichtigungen per Telegram und WhatsApp.', viaNo: 'Diese Funktion übernimmt hier noch die bisherige Steuerung. Temperatur ändern geht.', things: 'Geräte', thT: 'Geräte', thP: 'Kameras und weitere Geräte im Haus, alles lokal über diese App.', thAdd: 'Gerät hinzufügen', thNone: 'Noch keine Geräte. Füge eine Kamera hinzu: sie wird nur über dieses Gerät abgerufen, ohne Cloud.', thKind: 'Art', thName: 'Name', thRoom: 'Raum', thNoRoom: 'Kein Raum', thTest: 'Verbindung testen', thSave: 'Speichern', thDel: 'Entfernen', thDelQ: 'Gerät entfernen?', thOk: 'Verbunden', thErr: 'Keine Verbindung: {e}', thOff: 'nicht erreichbar', thLive: 'Live', thStill: 'Bild etwa jede Sekunde', thEdit: 'Bearbeiten', thSoon: 'Lampen, Steckdosen, Kontakte, Rauchmelder, Kameras, Saugroboter: über Gerät hinzufügen, HomeKit, Matter, Zigbee oder die FRITZ!Box.', thSoonH: 'Shelly-Geräte über die Shelly Cloud und Kameras mit Internetadresse: über Gerät hinzufügen. FRITZ!Box-Geräte (Thermostate, Steckdosen, Kontakte, Lampen) über die Karte FRITZ!Box unten.', fzCard: 'Thermostate, Steckdosen, Kontakte und Lampen der FRITZ!Box, von außen über MyFRITZ!', thPH: 'Deine Geräte, von überall bedient über das Internet.', f_mode: 'Verbindung', f_url: 'Adresse (URL)', f_stream: 'Stream-Name', f_user: 'Benutzer', f_pass: 'Passwort', o_snapshot: 'Standbild-URL (JPEG)', o_go2rtc: 'go2rtc (RTSP, ONVIF, Tapo ...)', o_mjpeg: 'MJPEG-Stream', h_snapshot: 'Beispiele: Reolink http://IP/cgi-bin/api.cgi?cmd=Snap&channel=0 · Hikvision http://IP/ISAPI/Streaming/channels/101/picture · Dahua/Amcrest http://IP/cgi-bin/snapshot.cgi', h_go2rtc: 'Adresse des go2rtc-Servers, z. B. http://192.168.1.10:1984, und der Stream-Name aus go2rtc.yaml. So funktionieren auch reine RTSP-Kameras mit Live-Bild.', h_mjpeg: 'Kameras mit MJPEG, z. B. http://IP/video.cgi oder http://IP:8080/video (IP Webcam).', e_login: 'Benutzer oder Passwort falsch', e_timeout: 'Zeitüberschreitung', 'e_not a picture': 'Antwort ist kein Bild', e_ECONNREFUSED: 'Verbindung abgelehnt', e_EHOSTUNREACH: 'Gerät nicht erreichbar', e_ENOTFOUND: 'Adresse unbekannt', e_stream: 'Stream-Name nicht in go2rtc gefunden', 'e_not go2rtc': 'Unter dieser Adresse läuft kein go2rtc', 'field:url': 'Bitte eine gültige http-Adresse eingeben' });
Object.assign(L.en, { thShort: 'Devices', nmPurifier: 'Air purifier', nmDish: 'Dishwasher', nmLight: 'Light {n}', casaT: 'House: network, PCs, scenes, automation', casaP: 'Router, computers, TVs, printer, scenes (leaving, good night, home), waste calendar, Alexa, notifications by Telegram and WhatsApp.', viaNo: 'The previous controller still handles this here. Changing the temperature works.', things: 'Devices', thT: 'Devices', thP: 'Cameras and more devices in the house, all local through this app.', thAdd: 'Add device', thNone: 'No devices yet. Add a camera: it is only fetched by this device, no cloud.', thKind: 'Kind', thName: 'Name', thRoom: 'Room', thNoRoom: 'No room', thTest: 'Test connection', thSave: 'Save', thDel: 'Remove', thDelQ: 'Remove device?', thOk: 'Connected', thErr: 'No connection: {e}', thOff: 'not reachable', thLive: 'Live', thStill: 'Picture about every second', thEdit: 'Edit', thSoon: 'Lights, plugs, contacts, smoke alarms, cameras, robot vacuums: via Add device, HomeKit, Matter, Zigbee or the FRITZ!Box.', thSoonH: 'Shelly devices via Shelly Cloud and cameras with an internet address: via Add device. FRITZ!Box devices (thermostats, plugs, contacts, lamps) via the FRITZ!Box card below.', fzCard: 'Thermostats, plugs, contacts and lamps of the FRITZ!Box, from outside via MyFRITZ!', thPH: 'Your devices, controlled from anywhere over the internet.', f_mode: 'Connection', f_url: 'Address (URL)', f_stream: 'Stream name', f_user: 'User', f_pass: 'Password', o_snapshot: 'Snapshot URL (JPEG)', o_go2rtc: 'go2rtc (RTSP, ONVIF, Tapo ...)', o_mjpeg: 'MJPEG stream', h_snapshot: 'Examples: Reolink http://IP/cgi-bin/api.cgi?cmd=Snap&channel=0 · Hikvision http://IP/ISAPI/Streaming/channels/101/picture · Dahua/Amcrest http://IP/cgi-bin/snapshot.cgi', h_go2rtc: 'Address of the go2rtc server, e.g. http://192.168.1.10:1984, and the stream name from go2rtc.yaml. This gives plain RTSP cameras a live picture too.', h_mjpeg: 'Cameras with MJPEG, e.g. http://IP/video.cgi or http://IP:8080/video (IP Webcam).', e_login: 'Wrong user or password', e_timeout: 'Timed out', 'e_not a picture': 'The answer is not a picture', e_ECONNREFUSED: 'Connection refused', e_EHOSTUNREACH: 'Device not reachable', e_ENOTFOUND: 'Unknown address', e_stream: 'Stream name not found in go2rtc', 'e_not go2rtc': 'No go2rtc at this address', 'field:url': 'Please enter a valid http address' });
Object.assign(L.ro, { thShort: 'Aparate', nmPurifier: 'Purificator', nmDish: 'Masina de spalat vase', nmLight: 'Bec {n}', casaT: 'Casa: retea, PC-uri, scene, automatizari', casaP: 'Router, calculatoare, televizoare, imprimanta, scene (Plec, Noapte buna, Am venit), calendarul de gunoi, Alexa, mesaje pe Telegram si WhatsApp.', viaNo: 'Functia asta o face inca vechiul panou, in fundal. Schimbarea temperaturii merge.', things: 'Dispozitive', thT: 'Dispozitive', thP: 'Camere video si alte aparate din casa, totul local prin aplicatia asta.', thAdd: 'Adauga dispozitiv', thNone: 'Inca nu ai dispozitive. Adauga o camera: imaginea e luata doar de acest aparat, fara cloud.', thKind: 'Tip', thName: 'Nume', thRoom: 'Camera', thNoRoom: 'Fara camera', thTest: 'Testeaza conexiunea', thSave: 'Salveaza', thDel: 'Sterge', thDelQ: 'Stergi dispozitivul?', thOk: 'Conectat', thErr: 'Nu se conecteaza: {e}', thOff: 'nu raspunde', thLive: 'Live', thStill: 'Imagine cam la o secunda', thEdit: 'Editeaza', thSoon: 'Becuri, prize, contacte, detectoare de fum, camere, aspiratoare robot: prin Adauga aparat, HomeKit, Matter, Zigbee sau FRITZ!Box.', thSoonH: 'Aparate Shelly prin Shelly Cloud si camere cu adresa de internet: prin Adauga aparat. Aparatele FRITZ!Box (termostate, prize, contacte, becuri) prin cardul FRITZ!Box de mai jos.', fzCard: 'Termostatele, prizele, contactele si becurile FRITZ!Box, din afara prin MyFRITZ!', thPH: 'Aparatele tale, comandate de oriunde prin internet.', f_mode: 'Conexiune', f_url: 'Adresa (URL)', f_stream: 'Nume stream', f_user: 'Utilizator', f_pass: 'Parola', o_snapshot: 'URL imagine (JPEG)', o_go2rtc: 'go2rtc (RTSP, ONVIF, Tapo ...)', o_mjpeg: 'Stream MJPEG', h_snapshot: 'Exemple: Reolink http://IP/cgi-bin/api.cgi?cmd=Snap&channel=0 · Hikvision http://IP/ISAPI/Streaming/channels/101/picture · Dahua/Amcrest http://IP/cgi-bin/snapshot.cgi', h_go2rtc: 'Adresa serverului go2rtc, de ex. http://192.168.1.10:1984, si numele stream-ului din go2rtc.yaml. Asa merg live si camerele doar cu RTSP.', h_mjpeg: 'Camere cu MJPEG, de ex. http://IP/video.cgi sau http://IP:8080/video (IP Webcam).', e_login: 'Utilizator sau parola gresita', e_timeout: 'Nu a raspuns la timp', 'e_not a picture': 'Raspunsul nu e o imagine', e_ECONNREFUSED: 'Conexiune refuzata', e_EHOSTUNREACH: 'Aparatul nu e accesibil', e_ENOTFOUND: 'Adresa necunoscuta', e_stream: 'Numele stream-ului nu exista in go2rtc', 'e_not go2rtc': 'La adresa asta nu ruleaza go2rtc', 'field:url': 'Scrie o adresa http valida' });
const thErr = e => { const k = 'e_' + e; return (L[lang] || L.de)[k] || L.de[k] || e; };
let TH = null; let thTimer = null;
// Public demo only: the simulated house is seeded with German names; show them in the reader's language
const DEMO_NM = { Garten: ['Garden', 'Gradina'], Thermometer: ['Thermometer', 'Termometru'], Fensterkontakt: ['Window contact', 'Contact geam'], Stehlampe: ['Floor lamp', 'Lampadar'],
  Esstisch: ['Dining table', 'Masa'], Kaffeemaschine: ['Coffee machine', 'Espressor'], Luftreiniger: ['Air purifier', 'Purificator'], 'Haustür': ['Front door', 'Usa de la intrare'],
  Rollladen: ['Shutter', 'Rulou'], 'Türschloss': ['Door lock', 'Incuietoare'], Bewegung: ['motion', 'miscare'] };
function demoNames(th) {
  const i = { en: 0, ro: 1 }[lang]; if (i == null) return;
  for (const arr of Object.values(th)) if (Array.isArray(arr)) for (const x of arr) if (x && typeof x.name === 'string')
    x.name = roomTr(x.name.split(' ').map(w => DEMO_NM[w] ? DEMO_NM[w][i] : w).join(' '), lang);
}
async function thingsView() {
  shell(`<div class="top"><div><h1>${t('thT')}</h1><p>${t(me && me.hosted ? 'thPH' : 'thP')}</p></div></div><div id="thl"><p class="muted">...</p></div>`); bindTabs();
  TH = await api('/api/things');
  if (me && me.publicDemo) demoNames(TH);
  const ORD = { erstes: 1, zweites: 2, drittes: 3, viertes: 4, 'fünftes': 5, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
  for (const x of TH.ext || []) {
    if (x.id === 'c:purifier') x.name = t('nmPurifier');
    else if (x.id === 'c:dishwasher') x.name = t('nmDish');
    else { const m = /^(\S+) (licht|light)$/i.exec(x.name || ''); if (m && ORD[m[1].toLowerCase()]) x.name = t('nmLight', { n: ORD[m[1].toLowerCase()] }); }
  }
  const el = $('#thl'); if (!el) return;
  const card = x => {
    const st = x.state || {}; const off = st.ok === false;
    if (x.kind === 'camera') return `<button class="cam card" data-th="${x.id}"><div class="cam-img">${off ? `<span class="cam-off">${I.cam}<small>${t('thOff')}</small></span>` : `<img alt="" data-snap="${x.id}" src="/api/things/snap?id=${x.id}&t=${Date.now()}">`}</div><span class="cam-t"><b>${esc(x.name)}</b><small>${esc(x.room || '')}${off ? ' · ' + esc(thErr(st.error || '')) : ''}</small></span></button>`;
    return `<button class="acc" data-th="${x.id}"><span class="acc-t"><b>${esc(x.name)}</b></span></button>`;
  };
  const ext = TH.ext || []; const grp = k => ext.filter(x => x.kind === k);
  const lights = grp('light'), others = ext.filter(x => x.kind !== 'light');
  const cams = TH.things.filter(x => x.kind === 'camera'), systems = TH.things.filter(x => x.kind !== 'camera');
  const fresh = TH.admin && !(me && me.publicDemo) && !TH.setup && !TH.things.length && !(TH.hk || []).length && !(TH.ext || []).length && !(S && S.paired);
  if (fresh) { el.innerHTML = '<div id="awiz"></div>'; return appWizard(); }   // nothing set up yet: a few questions first
  el.innerHTML = `${planCard()}${TH.admin && !(me && me.publicDemo) ? `<button class="btn primary wide qrtop" id="wifitop">${I.wifi} ${t('wfTop')}</button><button class="btn wide qrtop" id="qrtop">${I.qr} ${t('qaTop')}</button>` : ''}${cams.length ? `<div class="cams">${cams.map(card).join('')}</div>` : ext.length || (TH.hk && TH.hk.length) || systems.length ? '' : `<div class="card"><p>${t('thNone')}</p></div>`}
    ${hkSections(TH.hk || [])}
    ${TH.casaPanel || others.length ? `<h2 class="h">${t('xHome')}</h2>` : ''}${TH.casaPanel ? '<section id="housebox"></section>' : ''}${others.length ? `<div class="accs">${others.map(extTile).join('')}</div>` : ''}
    ${lights.length ? `<div class="hrow"><h2 class="h">${t('xLights')}</h2><span><button class="wbtn" data-all="1">${t('xAllOn')}</button> <button class="wbtn" data-all="0">${t('xAllOff')}</button></span></div><div class="accs">${lights.map(extTile).join('')}</div>` : ''}
    ${TH.admin && systems.length ? `<h2 class="h">${t('thSys')}</h2><div class="syslist">${systems.map(x => `<button class="dev sysrow" data-sys="${x.id}"><b>${esc(x.name)}</b><small>${esc((TH.kinds.find(k => k.kind === x.kind) || { label: {} }).label[lang] || x.kind)}${x.state && x.state.ok === false ? ' · ' + esc(thErr(x.state.error || '')) : x.state && x.state.n != null ? ' · ' + t('thN', { n: x.state.n }) : ''}</small></button>`).join('')}</div>` : ''}
    ${TH.admin && !(me && me.publicDemo) ? `<div class="row2"><button class="btn primary" id="thadd">${t('thAdd')}</button>${TH.hkOn ? `<button class="btn" id="hkadd">${t('hkAdd')}</button>` : ''}${TH.matterOn ? `<button class="btn" id="mtadd">${t('mtAdd')}</button>` : ''}</div><button class="btn wide" id="qradd">${t('qaBtn')}</button>` : ''}${ext.length || (TH.hk && TH.hk.length) ? '' : `<p class="muted thsoon">${t(me && me.hosted ? 'thSoonH' : 'thSoon')}</p>`}`;
  if (TH.casaPanel && window.houseBox) houseBox(el.querySelector('#housebox'));
  if (TH.casaPanel && TH.admin && window.houseAdvLink) el.insertAdjacentHTML('beforeend', houseAdvLink());
  el.querySelectorAll('[data-th]').forEach(b => b.onclick = () => thSheet(TH.things.find(x => x.id === Number(b.dataset.th))));
  el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => xSheet(ext.find(x => x.id === b.dataset.x)));
  el.querySelectorAll('[data-all]').forEach(b => b.onclick = async () => { b.disabled = true; try { await api('/api/things/act', { id: 'c:lights', on: b.dataset.all === '1' }); } catch (e) { alert(e.message); } setTimeout(thingsView, 1500); });
  el.querySelectorAll('img[data-snap]').forEach(img => img.onerror = () => { img.replaceWith(Object.assign(document.createElement('span'), { className: 'cam-off', innerHTML: I.cam + `<small>${t('thOff')}</small>` })); });
  const a = $('#thadd'); if (a) a.onclick = () => thForm(null);
  if (TH.admin && me && me.hosted) { el.insertAdjacentHTML('beforeend', `<button class="card casa-link" id="fzopen"><b>FRITZ!Box</b><small>${t('fzCard')}</small></button>`); $('#fzopen').onclick = () => { const c = openSheet('<section id="fzs"></section>'); fritzBox(c.querySelector('#fzs'), async () => { closeSheet(); thingsView(); }); }; }
  if (TH.admin && !(me && me.publicDemo) && !(me && me.hosted)) { el.insertAdjacentHTML('beforeend', `<button class="card casa-link" id="netopen"><b>${t('netT')}</b><small>${t('netP')}</small></button>`); $('#netopen').onclick = () => netSheet(); }
  el.querySelectorAll('[data-sys]').forEach(b => b.onclick = () => thForm(TH.things.find(x => x.id === Number(b.dataset.sys))));
  const ha = $('#hkadd'); if (ha) ha.onclick = () => hkPairSheet();
  const ma = $('#mtadd'); if (ma) ma.onclick = () => mtPairSheet();
  const qa = $('#qradd'); if (qa) qa.onclick = () => codeSheet();
  bindPlan();
  const wt = $('#wifitop'); if (wt) wt.onclick = () => me && me.hosted ? wifiHelper() : netSheet(true);
  const qt = $('#qrtop'); if (qt) qt.onclick = () => scanQR(txt => codeSheet(txt), x => String(x || '').trim() || null);   // one tap: straight to the camera
  bindHk(el, TH.hk || []);
  clearInterval(thTimer); thTimer = setInterval(() => { if (view !== 'things') return clearInterval(thTimer); if (document.hidden || !$('#sheet').hidden) return; document.querySelectorAll('img[data-snap]').forEach(i => { i.src = `/api/things/snap?id=${i.dataset.snap}&t=${Date.now()}`; }); }, 10000);
}
function thSheet(x) {
  if (!x) return;
  const st = x.state || {};
  const c = openSheet(`<h2>${esc(x.name)}</h2>${x.room ? `<p class="muted">${esc(x.room)}</p>` : ''}
    <div class="cam-big"><img alt="" id="thimg" src="${st.live ? `/api/things/live?id=${x.id}` : `/api/things/snap?id=${x.id}&t=${Date.now()}`}"></div>
    <p class="muted">${st.live ? t('thLive') : t('thStill')}${st.ok === false ? ' · ' + esc(thErr(st.error || '')) : ''}</p>
    ${TH.admin && !(me && me.publicDemo) ? `<button class="btn" id="thedit">${t('thEdit')}</button>` : ''}`);
  // still pictures in a chain: the next one is loaded in the background and swapped in, no flicker, no pile-up
  let on = true;
  const next = () => { if (!on || st.live) return; const im = new Image(); im.onload = () => { const i = c.querySelector('#thimg'); if (!on || !i || $('#sheet').hidden) { on = false; return; } i.src = im.src; setTimeout(next, 700); }; im.onerror = () => setTimeout(next, 3000); im.src = `/api/things/snap?id=${x.id}&t=${Date.now()}`; };
  setTimeout(next, 700);
  const stop = () => { on = false; const i = c.querySelector('#thimg'); if (i) i.src = ''; };   // closes a live stream at once
  $('#sheet').querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', stop, { once: true }));
  const e = c.querySelector('#thedit'); if (e) e.onclick = () => { stop(); thForm(x); };
}
function thFields(K, cfg) {
  return K.fields.map(f => {
    const v = cfg[f.k] ?? f.def ?? ''; const when = f.when ? ` data-when='${esc(JSON.stringify(f.when))}'` : '';
    if (f.type === 'select') return `<label${when}>${t('f_' + f.k)}<select name="${f.k}">${f.options.map(o => `<option value="${o}" ${o === v ? 'selected' : ''}>${t('o_' + o)}</option>`).join('')}</select></label>${f.k === 'mode' ? '<p class="muted" data-modehint></p>' : ''}`;
    return `<label${when}>${t('f_' + f.k)}<input name="${f.k}" type="${f.type === 'password' ? 'password' : f.type === 'url' ? 'url' : 'text'}" value="${esc(v)}" autocomplete="off" spellcheck="false" ${f.type === 'url' ? 'inputmode="url" placeholder="http://"' : ''}></label>`;
  }).join('');
}
function thForm(x, pick, pre, preName) {
  const kind = x ? x.kind : pick || TH.kinds[0].kind; const K = TH.kinds.find(k => k.kind === kind); const cfg = x ? x.cfg || {} : (pre || {});
  const rooms = (S && S.rooms) || [];
  const c = openSheet(`<h2>${x ? esc(x.name) : t('thAdd')}</h2><form id="thf" class="thf">
    ${x ? '' : `<label>${t('thKind')}<select name="_kind">${TH.kinds.map(k => `<option value="${k.kind}" ${k.kind === kind ? 'selected' : ''}>${esc(k.label[lang] || k.label.de)}</option>`).join('')}</select></label>`}
    <label>${t('thName')}<input name="_name" value="${esc(x ? x.name : preName || '')}" maxlength="60" placeholder="${esc(K.label[lang] || K.label.de)}"></label>
    <label>${t('thRoom')}<select name="_room"><option value="">${t('thNoRoom')}</option>${rooms.map(r => `<option value="${r.id}" ${x && x.room_id === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
    ${t('k_' + kind) && t('k_' + kind) !== 'k_' + kind ? `<p class="muted">${t('k_' + kind)}</p>` : ''}
    <div id="thff">${thFields(K, cfg)}</div>
    <p id="thres" class="muted"></p>
    <div class="row2"><button class="btn primary">${t('thSave')}</button><button type="button" class="btn" id="thtest">${t('thTest')}</button>${x ? `<button type="button" class="btn danger" id="thdel">${t('thDel')}</button>` : ''}</div></form>`);
  const f = c.querySelector('#thf');
  const sync = () => {
    const vals = Object.fromEntries(new FormData(f));
    f.querySelectorAll('[data-when]').forEach(l => { const w = JSON.parse(l.dataset.when); l.hidden = !Object.entries(w).every(([a, b]) => vals[a] === b); });
    const h = f.querySelector('[data-modehint]'); if (h) h.textContent = t('h_' + vals.mode);
  };
  const ks = f.querySelector('[name=_kind]'); if (ks) ks.onchange = () => thForm(null, ks.value);
  f.addEventListener('change', sync); sync();
  const body = test => { const v = Object.fromEntries(new FormData(f)); const cf = {}; for (const fl of K.fields) cf[fl.k] = v[fl.k] ?? ''; return { id: x ? x.id : undefined, kind, name: v._name, room_id: v._room || null, cfg: cf, test }; };
  const res = c.querySelector('#thres');
  const show = st => { res.className = st.ok ? 'ok' : 'err'; res.textContent = st.ok ? t('thOk') : t('thErr', { e: thErr(st.error || '') }); };
  c.querySelector('#thtest').onclick = async () => { res.className = 'muted'; res.textContent = '...'; try { show((await api('/api/things', body(true))).state); } catch (e) { res.className = 'err'; res.textContent = thErr(e.message); } };
  f.onsubmit = async ev => { ev.preventDefault(); const b = f.querySelector('.primary'); b.disabled = true; try { const r = await api('/api/things', body(false)); show(r.state); if (!r.id) { b.disabled = false; return; } setTimeout(() => { closeSheet(); thingsView(); }, r.state.ok ? 600 : 1800); } catch (e) { res.className = 'err'; res.textContent = thErr(e.message); b.disabled = false; } };
  const d = c.querySelector('#thdel'); if (d) d.onclick = async () => { if (!confirm(t('thDelQ'))) return; await api('/api/things', { op: 'del', id: x.id }); closeSheet(); thingsView(); };
}

// ── devices run by the house engine: purifier, dishwasher, lights ──
I.bulb = '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>';
I.fan = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M12 10c0-4 1-7 4-7 2 0 3 2 1 4l-5 3zM14 12c4 0 7 1 7 4 0 2-2 3-4 1l-3-5zM12 14c0 4-1 7-4 7-2 0-3-2-1-4l5-3zM10 12c-4 0-7-1-7-4 0-2 2-3 4-1l3 5z"/></svg>';
I.dish = '<svg viewBox="0 0 24 24"><path d="M5 3h14a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm0 4h14M8 5h1M11 5h1"/><circle cx="12" cy="14" r="4" fill="none" stroke="#fff" stroke-width="1.6"/></svg>';
Object.assign(L.de, { xHome: 'Haushalt', xLights: 'Licht', xAllOn: 'Alle an', xAllOff: 'Alle aus', xOn: 'An', xOff: 'Aus', xUnreach: 'nicht erreichbar (Schalter aus?)', xLevel: 'Helligkeit', xAir: ['', 'Luft gut', 'Luft mäßig', 'Luft schlecht'], xFan: 'Stufe', xLow: 'Leise', xHigh: 'Stark', xFilter: 'Filter {p}% verbraucht', xFilterDue: 'Filter wechseln', op_Ready: 'Bereit', op_Run: 'Läuft', op_Finished: 'Fertig', op_DelayedStart: 'Startet später', op_Inactive: 'Aus', op_Pause: 'Pause', op_ActionRequired: 'Bitte prüfen', op_Error: 'Störung', xLeft: 'noch {t}', xDoorOpen: 'Tür offen', xNoConn: 'nicht verbunden', xProg: 'Programm', xDelay: 'Start', xNow: 'sofort', xIn: 'in {h} h', xStart: 'Starten', xStarted: 'Gestartet', xNeedRemote: 'Zum Starten aus der App: Gerät einschalten, Tür schließen und am Gerät „Fernstart“ aktivieren.' });
Object.assign(L.en, { xHome: 'Household', xLights: 'Lights', xAllOn: 'All on', xAllOff: 'All off', xOn: 'On', xOff: 'Off', xUnreach: 'not reachable (switch off?)', xLevel: 'Brightness', xAir: ['', 'Air good', 'Air moderate', 'Air bad'], xFan: 'Speed', xLow: 'Quiet', xHigh: 'Strong', xFilter: 'Filter {p}% used', xFilterDue: 'Replace filter', op_Ready: 'Ready', op_Run: 'Running', op_Finished: 'Finished', op_DelayedStart: 'Starts later', op_Inactive: 'Off', op_Pause: 'Paused', op_ActionRequired: 'Please check', op_Error: 'Fault', xLeft: '{t} left', xDoorOpen: 'door open', xNoConn: 'not connected', xProg: 'Program', xDelay: 'Start', xNow: 'now', xIn: 'in {h} h', xStart: 'Start', xStarted: 'Started', xNeedRemote: 'To start from the app: switch the machine on, close the door and enable "Remote start" on it.' });
Object.assign(L.ro, { xHome: 'Casa', xLights: 'Lumini', xAllOn: 'Toate aprinse', xAllOff: 'Toate stinse', xOn: 'Pornit', xOff: 'Oprit', xUnreach: 'nu raspunde (stins de la intrerupator?)', xLevel: 'Intensitate', xAir: ['', 'Aer bun', 'Aer moderat', 'Aer rau'], xFan: 'Treapta', xLow: 'Silentios', xHigh: 'Puternic', xFilter: 'Filtru {p}% folosit', xFilterDue: 'Schimba filtrul', op_Ready: 'Pregatita', op_Run: 'Merge', op_Finished: 'Gata', op_DelayedStart: 'Porneste mai tarziu', op_Inactive: 'Oprita', op_Pause: 'Pauza', op_ActionRequired: 'De verificat', op_Error: 'Defect', xLeft: 'mai sunt {t}', xDoorOpen: 'usa deschisa', xNoConn: 'neconectata', xProg: 'Program', xDelay: 'Pornire', xNow: 'acum', xIn: 'peste {h} h', xStart: 'Porneste', xStarted: 'Pornita', xNeedRemote: 'Ca s-o pornesti din aplicatie: porneste masina, inchide usa si activeaza "Pornire de la distanta" pe ea.' });
const PROG = { Eco50: 'Eco 50°', Auto1: 'Auto 35-45°', Auto2: 'Auto 45-65°', Auto3: 'Auto 65-75°', Intensiv70: 'Intensiv 70°', Quick45: 'Quick 45°', Quick65: 'Quick 65°', PreRinse: 'Vorspülen', NightWash: 'Nacht', Glas40: 'Glas 40°', MachineCare: 'Maschinenpflege' };
const progN = k => PROG[String(k).split('.').pop()] || String(k).split('.').pop();
const mins = s => { const h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60); return h ? `${h} h ${m} min` : `${m} min`; };
function xLine(x) {
  if (x.kind === 'light') return !x.reachable ? t('xUnreach') : x.on ? t('xOn') + (x.level != null ? ' · ' + x.level + '%' : '') : t('xOff');
  if (x.kind === 'purifier') return (x.auto ? 'Auto · ' : '') + (x.on ? t('xOn') + ' · ' + t(x.fan === 'low' ? 'xLow' : 'xHigh') : t('xOff')) + (x.air ? ' · ' + t('xAir')[x.air] : '') + (x.filterDue ? ' · ' + t('xFilterDue') : '');
  if (x.kind === 'dishwasher') return !x.connected ? t('xNoConn') : (t('op_' + x.operation) || x.operation) + (['Run', 'DelayedStart'].includes(x.operation) && x.remaining != null ? ' · ' + t('xLeft', { t: mins(x.remaining) }) : '') + (x.door === 'Open' && x.operation !== 'Run' ? ' · ' + t('xDoorOpen') : '') + (x.salt ? ' · ' + t('xSaltS') : '') + (x.rinse ? ' · ' + t('xRinseS') : '');
  return '';
}
function extTile(x) {
  const on = x.kind === 'dishwasher' ? x.operation === 'Run' : x.on;
  const ic = x.kind === 'light' ? I.bulb : x.kind === 'purifier' ? I.fan : I.dish;
  return `<button class="acc xt ${on ? 'on' : ''} ${x.kind === 'light' && !x.reachable ? 'dim' : ''}" data-x="${esc(x.id)}"><span class="xi ${on ? 'on' : ''}">${ic}</span><span class="acc-t"><b>${esc(x.name)}</b><small>${esc(xLine(x))}</small></span></button>`;
}
async function xAct(id, body, done) { try { await api('/api/things/act', { id, ...body }); if (done) done(); } catch (e) { alert(e.message); } }
function xSheet(x) {
  if (!x) return;
  const after = () => setTimeout(() => { closeSheet(); thingsView(); }, 1200);
  if (x.kind === 'light') {
    const c = openSheet(`<h2>${esc(x.name)}</h2><p class="muted">${esc(xLine(x))}</p><div class="row2"><button class="btn primary" data-o="1">${t('xOn')}</button><button class="btn" data-o="0">${t('xOff')}</button></div>
      ${x.dim ? `<label>${t('xLevel')} <output>${x.level ?? 100}%</output><input type="range" min="1" max="100" value="${x.level ?? 100}" id="xlv"></label>` : ''}`);
    c.querySelectorAll('[data-o]').forEach(b => b.onclick = () => xAct(x.id, { on: b.dataset.o === '1' }, after));
    const r = c.querySelector('#xlv'); if (r) { r.oninput = () => { c.querySelector('output').textContent = r.value + '%'; }; r.onchange = () => xAct(x.id, { level: Number(r.value) }, after); }
    return;
  }
  if (x.kind === 'purifier') {
    const c = openSheet(`<h2>${esc(x.name)}</h2><p class="muted">${esc(xLine(x))}${x.filterPct != null ? ' · ' + t('xFilter', { p: x.filterPct }) : ''}</p>
      <div class="seg three"><button data-o="0" class="${!x.auto && !x.on ? 'on' : ''}">${t('xOff')}</button><button data-pa="1" class="${x.auto ? 'on' : ''}">Auto</button><button data-o="1" class="${!x.auto && x.on ? 'on' : ''}">${t('xOn')}</button></div>
      <p class="muted small13">${t(x.auto ? 'xAutoOn' : 'xAutoP')}</p>
      ${x.auto && x.startAt ? `<label>${t('xStartAt')}</label><div class="seg two"><button data-sa="2" class="${x.startAt === 2 ? 'on' : ''}">${t('xAir')[2]}</button><button data-sa="3" class="${x.startAt === 3 ? 'on' : ''}">${t('xAir')[3]}</button></div>` : ''}
      <label>${t('xFan')}</label><div class="seg two"><button data-f="low" class="${x.fan === 'low' ? 'on' : ''}">${t('xLow')}</button><button data-f="high" class="${x.fan !== 'low' ? 'on' : ''}">${t('xHigh')}</button></div>`);
    c.querySelectorAll('[data-o]').forEach(b => b.onclick = () => xAct(x.id, { on: b.dataset.o === '1' }, after));
    c.querySelectorAll('[data-f]').forEach(b => b.onclick = () => xAct(x.id, { fan: b.dataset.f }, after));
    c.querySelectorAll('[data-pa]').forEach(b => b.onclick = () => xAct(x.id, { auto: true }, after));
    c.querySelectorAll('[data-sa]').forEach(b => b.onclick = () => xAct(x.id, { startAt: Number(b.dataset.sa) }, after));
    return;
  }
  if (x.kind === 'dishwasher') {
    const run = ['Run', 'DelayedStart', 'Pause'].includes(x.operation), can = x.connected && !run;
    const c = openSheet(`<h2>${esc(x.name)}</h2><p class="muted">${esc([x.brand, xLine(x)].filter(Boolean).join(' · '))}</p>
      ${run && x.progress != null ? `<div class="dwbar"><i data-w="${Math.max(0, Math.min(100, x.progress))}"></i></div><p class="muted small13">${x.progress}%${x.program ? ' · ' + esc(progN('Dishcare.Dishwasher.Program.' + x.program)) : ''}</p>` : ''}
      ${x.salt ? `<p class="warn">${t('xSalt')}</p>` : ''}${x.rinse ? `<p class="warn">${t('xRinse')}</p>` : ''}
      ${can ? `<label>${t('xProg')}<select id="xpg">${x.programs.map(k => `<option value="${esc(k)}" ${/Eco50/.test(k) ? 'selected' : ''}>${esc(progN(k))}</option>`).join('')}</select></label>
      ${(x.options || []).map(o => `<label class="sw"><input type="checkbox" data-opt="${esc(o)}"><span><b>${t('xo_' + o)}</b><small>${t('xo_' + o + 'P')}</small></span></label>`).join('')}
      <label>${t('xDelay')}<select id="xdl"><option value="0">${t('xNow')}</option><option value="cheap">${t('chOpt')}</option>${[1, 2, 3, 4, 5, 6, 8, 10, 12].map(h => `<option value="${h * 60}">${t('xIn', { h })}</option>`).join('')}</select></label>
      <p class="muted small13" id="xch" hidden></p>${!x.remoteStart ? `<p class="warn">${t('xNeedRemote')}</p>` : ''}<button class="btn primary" id="xgo">${t('xStart')}</button>` : ''}
      ${run && x.connected ? `<button class="btn danger" id="xstop">${t('xStop')}</button>` : ''}<p id="xres" class="muted"></p>`);
    const bar = c.querySelector('.dwbar i'); if (bar) bar.style.width = bar.dataset.w + '%';
    const res = (ok, m) => { const r = c.querySelector('#xres'); r.className = ok ? 'ok' : 'err'; r.textContent = m; };
    let chDelay = null; const dl = c.querySelector('#xdl'), chP = c.querySelector('#xch');
    if (dl) dl.onchange = async () => { chDelay = null; chP.hidden = dl.value !== 'cheap'; if (dl.value !== 'cheap') return; chP.textContent = '...';
      const r = await cheapInfo(3, 12); chDelay = r ? r.delayMin : 0; chP.textContent = r ? r.text : t('chNone'); };
    const g = c.querySelector('#xgo'); if (g) g.onclick = async () => { if (dl && dl.value === 'cheap' && chDelay == null) return; g.disabled = true;
      const opts = {}; c.querySelectorAll('[data-opt]').forEach(i => { if (i.checked) opts[i.dataset.opt] = true; });
      try { await api('/api/things/act', { id: x.id, program: c.querySelector('#xpg').value, delayMin: dl.value === 'cheap' ? chDelay : Number(dl.value), opts }); res(true, t('xStarted')); after(); } catch (e) { res(false, e.message); g.disabled = false; } };
    const st = c.querySelector('#xstop'); if (st) st.onclick = async () => { if (!confirm(t('xStopQ'))) return; st.disabled = true; try { await api('/api/things/act', { id: x.id, stop: true }); res(true, t('xStopped')); after(); } catch (e) { res(false, e.message); st.disabled = false; } };
  }
}

// ── HomeKit accessories of every pairing: lights, plugs, purifiers, sensors, blinds, locks ──
I.plug = '<svg viewBox="0 0 24 24"><path d="M8 3v5M16 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/></svg>';
I.sensor = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
I.blind = '<svg viewBox="0 0 24 24"><path d="M4 3h16v2H4zM5 6h14v2H5zM5 9h14v2H5zM5 12h14v2H5zM11 15h2v5h-2z"/></svg>';
I.vac = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9" r="2.5"/><path d="M7 16h10" stroke="currentColor" stroke-width="2"/></svg>';
I.lock = '<svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';
Object.assign(L.de, { hkAdd: 'HomeKit-Gerät verbinden', hkAddP: 'Lampen, Steckdosen, Luftreiniger, Sensoren, Rollläden, Schlösser und Bridges (z. B. Hue, Aqara, Meross, Nanoleaf, Sensibo), die „Funktioniert mit Apple Home“ unterstützen. Mehrere Geräte möglich.', hkSearch: 'Im Netzwerk suchen', hkNone: 'Keine freien HomeKit-Geräte gefunden. Gerät einschalten und ins WLAN bringen; ist es schon in Apple Home, dort zuerst entfernen.', hkPaired: 'Verbundene HomeKit-Geräte', hkRemove: 'Trennen', hkRemoveQ: 'Verbindung zu diesem Gerät trennen?', hkOk: 'Verbunden. Die Geräte erscheinen gleich unter Geräte.', hkTaken: 'ist schon mit einem anderen System verbunden (z. B. Apple Home): dort zuerst entfernen.',
  gLight: 'Licht', gPlug: 'Steckdosen und Schalter', gAir: 'Klima und Luft', gSens: 'Sensoren', gCover: 'Rollläden', gSec: 'Sicherheit',
  vOpen: 'offen', vClosed: 'geschlossen', vMotion: 'Bewegung', vNoMotion: 'ruhig', vLeak: 'Wasser erkannt!', vDry: 'trocken', vSmoke: 'Rauch erkannt!', vCo: 'Kohlenmonoxid erkannt!', vGas: 'Gas erkannt!', vOkS: 'in Ordnung', vLocked: 'verriegelt', vUnlocked: 'offen', vLock: 'Verriegeln', vUnlock: 'Öffnen', vUnlockQ: 'Wirklich aufschließen?', vInUse: 'in Benutzung', vPos: 'Position', vUp: 'Auf', vDown: 'Zu', vSpeed: 'Stufe', vAirQ: ['?', 'Luft sehr gut', 'Luft gut', 'Luft mäßig', 'Luft schlecht', 'Luft sehr schlecht'], vGarageOpen: 'Tor öffnen', vGarageClose: 'Tor schließen', vGarageQ: 'Tor wirklich bewegen?', vPresent: 'jemand da', vAbsent: 'niemand', gHouse: 'Haushalt', vacStart: 'Saugen', vacPause: 'Pause', vacDock: 'Zur Station', vac_idle: 'bereit', vac_docked: 'in der Station', vac_cleaning: 'saugt', vac_returning: 'fährt zur Station', vac_paused: 'pausiert', vac_error: 'Fehler', vac_manual_control: 'Handsteuerung', vac_moving: 'fährt', vBatt: 'Akku {n}%', vBattLow: 'Batterie schwach ({n}%)' });
Object.assign(L.en, { hkAdd: 'Connect a HomeKit device', hkAddP: 'Lights, plugs, air purifiers, sensors, blinds, locks and bridges (e.g. Hue, Aqara, Meross, Nanoleaf, Sensibo) that support "Works with Apple Home". Several devices possible.', hkSearch: 'Search the network', hkNone: 'No free HomeKit devices found. Switch the device on and connect it to the Wi-Fi; if it is in Apple Home already, remove it there first.', hkPaired: 'Connected HomeKit devices', hkRemove: 'Disconnect', hkRemoveQ: 'Disconnect this device?', hkOk: 'Connected. The devices show up under Devices in a moment.', hkTaken: 'is connected to another system already (e.g. Apple Home): remove it there first.',
  gLight: 'Lights', gPlug: 'Plugs and switches', gAir: 'Climate and air', gSens: 'Sensors', gCover: 'Blinds', gSec: 'Security',
  vOpen: 'open', vClosed: 'closed', vMotion: 'motion', vNoMotion: 'quiet', vLeak: 'Water detected!', vDry: 'dry', vSmoke: 'Smoke detected!', vCo: 'Carbon monoxide detected!', vGas: 'Gas detected!', vOkS: 'fine', vLocked: 'locked', vUnlocked: 'unlocked', vLock: 'Lock', vUnlock: 'Unlock', vUnlockQ: 'Really unlock?', vInUse: 'in use', vPos: 'Position', vUp: 'Up', vDown: 'Down', vSpeed: 'Speed', vAirQ: ['?', 'Air excellent', 'Air good', 'Air fair', 'Air poor', 'Air bad'], vGarageOpen: 'Open door', vGarageClose: 'Close door', vGarageQ: 'Really move the door?', vPresent: 'someone there', vAbsent: 'nobody', gHouse: 'Household', vacStart: 'Clean', vacPause: 'Pause', vacDock: 'Back to dock', vac_idle: 'ready', vac_docked: 'docked', vac_cleaning: 'cleaning', vac_returning: 'returning to dock', vac_paused: 'paused', vac_error: 'error', vac_manual_control: 'manual control', vac_moving: 'moving', vBatt: 'battery {n}%', vBattLow: 'battery low ({n}%)' });
Object.assign(L.ro, { hkAdd: 'Conecteaza un aparat HomeKit', hkAddP: 'Becuri, prize, purificatoare, senzori, jaluzele, incuietori si bridge-uri (de ex. Hue, Aqara, Meross, Nanoleaf, Sensibo) care au „Funktioniert mit Apple Home”. Se pot conecta mai multe.', hkSearch: 'Cauta in retea', hkNone: 'Nu am gasit aparate HomeKit libere. Porneste aparatul si conecteaza-l la Wi-Fi; daca e deja in Apple Home, sterge-l mai intai de acolo.', hkPaired: 'Aparate HomeKit conectate', hkRemove: 'Deconecteaza', hkRemoveQ: 'Deconectezi acest aparat?', hkOk: 'Conectat. Aparatele apar imediat la Dispozitive.', hkTaken: 'e deja conectat la alt sistem (de ex. Apple Home): sterge-l mai intai de acolo.',
  gLight: 'Lumini', gPlug: 'Prize si intrerupatoare', gAir: 'Clima si aer', gSens: 'Senzori', gCover: 'Jaluzele', gSec: 'Siguranta',
  vOpen: 'deschis', vClosed: 'inchis', vMotion: 'miscare', vNoMotion: 'liniste', vLeak: 'Apa detectata!', vDry: 'uscat', vSmoke: 'Fum detectat!', vCo: 'Monoxid de carbon detectat!', vGas: 'Gaz detectat!', vOkS: 'in regula', vLocked: 'incuiat', vUnlocked: 'descuiat', vLock: 'Incuie', vUnlock: 'Descuie', vUnlockQ: 'Sigur descui?', vInUse: 'in folosinta', vPos: 'Pozitie', vUp: 'Sus', vDown: 'Jos', vSpeed: 'Treapta', vAirQ: ['?', 'Aer excelent', 'Aer bun', 'Aer acceptabil', 'Aer slab', 'Aer rau'], vGarageOpen: 'Deschide poarta', vGarageClose: 'Inchide poarta', vGarageQ: 'Sigur misti poarta?', vPresent: 'e cineva', vAbsent: 'nimeni', gHouse: 'Casa', vacStart: 'Aspira', vacPause: 'Pauza', vacDock: 'La statie', vac_idle: 'pregatit', vac_docked: 'in statie', vac_cleaning: 'aspira', vac_returning: 'merge la statie', vac_paused: 'pe pauza', vac_error: 'eroare', vac_manual_control: 'control manual', vac_moving: 'se misca', vBatt: 'baterie {n}%', vBattLow: 'baterie slaba ({n}%)' });
const HK_GROUP = { light: 'gLight', outlet: 'gPlug', switch: 'gPlug', purifier: 'gAir', fan: 'gAir', air: 'gAir', hum: 'gAir', humidifier: 'gAir', heatercooler: 'gAir', temp: 'gSens', contact: 'gSens', motion: 'gSens', leak: 'gSens', smoke: 'gSens', co: 'gSens', gas: 'gSens', lux: 'gSens', occupancy: 'gSens', battery: 'gSens', valve: 'gPlug', cover: 'gCover', lock: 'gSec', garage: 'gSec', vacuum: 'gHouse' };
const hkOn = x => { const v = x.values || {}; return x.kind === 'purifier' || x.kind === 'fan' || x.kind === 'humidifier' || x.kind === 'heatercooler' || x.kind === 'valve' ? (v.active ?? (v.on ? 1 : 0)) === 1 || v.on === true : x.kind === 'cover' ? (v.position ?? 0) > 0 : x.kind === 'lock' ? v.lock === 0 : x.kind === 'garage' ? v.door === 0 : x.kind === 'vacuum' ? v.on === true : !!v.on; };
function hkLine(x) {
  const v = x.values || {}; const s = hkLine0(x);
  return v.battery != null && v.battery <= 20 && x.kind !== 'battery' && x.kind !== 'vacuum' ? (s ? s + ' · ' : '') + t('vBattLow', { n: Math.round(v.battery) }) : s;
}
function hkLine0(x) {
  const v = x.values || {}; const d = n => String(Math.round(n * 10) / 10).replace('.', lang === 'en' ? '.' : ',');
  switch (x.kind) {
    case 'light': if (v.reachable === false) return t('xUnreach'); return v.on ? t('xOn') + (v.brightness != null ? ' · ' + v.brightness + '%' : '') : t('xOff');
    case 'outlet': case 'switch': return (v.on ? t('xOn') : t('xOff')) + (v.power != null && v.on ? ' · ' + Math.round(v.power) + ' W' : v.on && v.inUse ? ' · ' + t('vInUse') : '');
    case 'purifier': case 'fan': return hkOn(x) ? t('xOn') + (v.speed != null ? ' · ' + Math.round(v.speed) + '%' : '') : t('xOff');
    case 'air': return (t('vAirQ')[v.airQuality] || '') + (v.pm25 != null ? ' · PM2,5 ' + Math.round(v.pm25) : '') + (v.co2 != null ? ' · CO2 ' + Math.round(v.co2) : '');
    case 'temp': return v.temp != null ? d(v.temp) + '°' : '--';
    case 'hum': return v.hum != null ? Math.round(v.hum) + '%' : '--';
    case 'contact': return v.contact == null ? '--' : v.contact === 0 ? t('vClosed') : t('vOpen');
    case 'motion': return v.motion ? t('vMotion') : t('vNoMotion');
    case 'occupancy': return v.occupancy ? t('vPresent') : t('vAbsent');
    case 'leak': return v.leak ? t('vLeak') : t('vDry');
    case 'smoke': return v.smoke ? t('vSmoke') : t('vOkS');
    case 'co': return v.coDetected ? t('vCo') : t('vOkS');
    case 'gas': return v.gas ? t('vGas') : t('vOkS') + (v.ppm != null ? ' · ' + v.ppm + ' ppm' : '');
    case 'lux': return v.lux != null ? Math.round(v.lux) + ' lx' : '--';
    case 'cover': return v.position != null ? (v.position === 0 ? t('vClosed') : v.position === 100 ? t('vOpen') : v.position + '%') : '';
    case 'lock': return v.lock === 1 ? t('vLocked') : v.lock === 0 ? t('vUnlocked') : '?';
    case 'garage': return v.door === 1 ? t('vClosed') : v.door === 0 ? t('vOpen') : '...';
    case 'battery': return v.battery != null ? v.battery + '%' : '';
    case 'vacuum': return (v.error || t('vac_' + v.status)) + (v.battery != null ? ' · ' + t('vBatt', { n: Math.round(v.battery) }) : '');
    case 'error': return x.error || '';
    default: return '';
  }
}
const hkIcon = k => ({ light: I.bulb, outlet: I.plug, switch: I.plug, valve: I.plug, purifier: I.fan, fan: I.fan, cover: I.blind, lock: I.lock, garage: I.lock, vacuum: I.vac })[k] || I.sensor;
const alarm = x => (x.kind === 'leak' && x.values.leak) || (x.kind === 'smoke' && x.values.smoke) || (x.kind === 'co' && x.values.coDetected) || (x.kind === 'gas' && x.values.gas);
function hkSections(list) {
  const order = ['gLight', 'gPlug', 'gAir', 'gHouse', 'gCover', 'gSec', 'gSens'];
  return order.map(g => { const xs = list.filter(x => HK_GROUP[x.kind] === g); if (!xs.length) return '';
    return `<h2 class="h">${t(g)}</h2><div class="accs">${xs.map(x => `<button class="acc xt ${hkOn(x) ? 'on' : ''} ${alarm(x) ? 'alarm' : ''}" data-hk="${esc(x.id)}"><span class="xi ${hkOn(x) ? 'on' : ''}">${hkIcon(x.kind)}</span><span class="acc-t"><b>${esc(x.name)}</b><small>${esc(hkLine(x))}</small></span></button>`).join('')}</div>`; }).join('')
    + list.filter(x => x.kind === 'error').map(x => `<p class="warn">${esc(x.name)}: ${esc(thErr(x.error === 'not reachable' || x.error === 'timeout' ? 'timeout' : x.error))}</p>`).join('');
}
async function hkSet(x, prop, value, after) { try { await api('/api/things/act', { id: x.id, prop, value }); x.values[prop] = value; if (after) after(); } catch (e) { alert(e.message); } }
function bindHk(el, list) {
  el.querySelectorAll('[data-hk]').forEach(b => {   // plugs: tap switches, holding opens the sheet (switch on later)
    let tm = null; const x0 = list.find(y => y.id === b.dataset.hk);
    if (x0 && (x0.kind === 'outlet' || x0.kind === 'switch')) {
      b.onpointerdown = () => { tm = setTimeout(() => { tm = 'long'; hkSheet(x0); }, 600); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = () => { if (tm && tm !== 'long') clearTimeout(tm); };
      b.oncontextmenu = e => e.preventDefault();
    }
    b.onclick = () => {
    if (tm === 'long') { tm = null; return; }
    const x = list.find(y => y.id === b.dataset.hk); if (!x) return;
    if ((x.kind === 'outlet' || x.kind === 'switch') && x.writable.includes('on')) return hkSet(x, 'on', !x.values.on, () => { b.classList.toggle('on', x.values.on); b.querySelector('.xi').classList.toggle('on', x.values.on); b.querySelector('small').textContent = hkLine(x); });
    hkSheet(x);
  }; });
}
function hkSheet(x) {
  const v = x.values, w = p => x.writable.includes(p); const re = () => setTimeout(() => { closeSheet(); thingsView(); }, 900);
  let body = '';
  if (w('on')) body += `<div class="row2"><button class="btn ${v.on ? 'primary' : ''}" data-v="on:1">${t('xOn')}</button><button class="btn ${!v.on ? 'primary' : ''}" data-v="on:0">${t('xOff')}</button></div>`;
  if (w('active')) body += `<div class="row2"><button class="btn ${v.active ? 'primary' : ''}" data-v="active:1">${t('xOn')}</button><button class="btn ${!v.active ? 'primary' : ''}" data-v="active:0">${t('xOff')}</button></div>`;
  const slider = (p, label) => `<label>${label} <output>${Math.round(v[p] ?? 0)}%</output><input type="range" min="${(x.range[p] || [0])[0] ?? 0}" max="${(x.range[p] || [0, 100])[1] ?? 100}" step="${(x.range[p] || [0, 100, 1])[2] || 1}" value="${v[p] ?? 0}" data-r="${p}"></label>`;
  if (w('brightness')) body += slider('brightness', t('xLevel'));
  if (w('speed')) body += slider('speed', t('vSpeed'));
  if (w('targetPosition')) body += `<div class="row2"><button class="btn" data-v="targetPosition:100">${t('vUp')}</button><button class="btn" data-v="targetPosition:0">${t('vDown')}</button></div>` + slider('targetPosition', t('vPos'));
  if (w('lockTarget')) body += `<div class="row2"><button class="btn ${v.lock === 1 ? 'primary' : ''}" data-v="lockTarget:1">${t('vLock')}</button><button class="btn" data-v="lockTarget:0" data-q="vUnlockQ">${t('vUnlock')}</button></div>`;
  if (w('clean')) body += `<div class="row2"><button class="btn ${v.on ? '' : 'primary'}" data-v="clean:${v.on ? 0 : 1}">${t(v.on ? 'vacPause' : 'vacStart')}</button><button class="btn" data-v="dock:1">${t('vacDock')}</button></div>`;
  if (w('doorTarget')) body += `<div class="row2"><button class="btn" data-v="doorTarget:0" data-q="vGarageQ">${t('vGarageOpen')}</button><button class="btn" data-v="doorTarget:1" data-q="vGarageQ">${t('vGarageClose')}</button></div>`;
  const plug = (x.kind === 'outlet' || x.kind === 'switch') && w('on') && !/^c:/.test(x.id);
  if (plug) body += `<h3>${t('chLater')}</h3><div id="chat"></div>
    <label>${t('chWhen')}<select id="chw"><option value="cheap">${t('chOpt')}</option>${[1, 2, 3, 4, 6, 8].map(h => `<option value="${h}">${t('xIn', { h })}</option>`).join('')}</select></label>
    <label>${t('chDur')}<select id="chd"><option value="0">${t('chStay')}</option>${[1, 2, 3, 4].map(h => `<option value="${h}">${t('chOffAfter', { h })}</option>`).join('')}</select></label>
    <p class="muted small13" id="chi"></p><button class="btn" id="chgo">${t('chPlan')}</button><p class="muted small13">${t('chP')}</p>`;
  const c = openSheet(`<h2>${esc(x.name)}</h2><p class="muted">${esc(hkLine(x))}</p>${body}`);
  if (plug) plugLater(c, x);
  c.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { if (b.dataset.q && !confirm(t(b.dataset.q))) return; const [p, val] = b.dataset.v.split(':'); hkSet(x, p, p === 'on' ? val === '1' : Number(val), re); });
  c.querySelectorAll('[data-r]').forEach(r => { r.oninput = () => { r.previousElementSibling.textContent = r.value + '%'; }; r.onchange = () => hkSet(x, r.dataset.r, Number(r.value), re); });
}
const HK_CAT = { 1: 'Gerät', 2: 'Bridge', 3: 'Ventilator', 4: 'Garagentor', 5: 'Lampe', 6: 'Schloss', 7: 'Steckdose', 8: 'Schalter', 9: 'Thermostat', 10: 'Sensor', 11: 'Alarmanlage', 12: 'Tür', 13: 'Fenster', 14: 'Rollladen', 15: 'Taster', 17: 'Kamera', 18: 'Türklingel', 19: 'Luftreiniger', 20: 'Heizung', 21: 'Klimaanlage', 22: 'Luftbefeuchter', 23: 'Luftentfeuchter', 28: 'Bewässerung', 29: 'Wasserhahn', 32: 'Fernseher' };
// ── one button for every brand: scan the QR code on the product (or type the code), Home finds out what it is ──
I.qr = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm11-2h2v2h-2zm-3 0h2v4h-2zm3 3h5v2h-3v3h-2zm3-3h2v2h-2zm-6 6h2v2h-2zm6 0h2v2h-2z"/></svg>';
// setup plan: the devices the customer said they have, each with the one button that adds it (answers from the wizard)
const PDEV = ['heat', 'light', 'plug', 'contact', 'smoke', 'vacuum', 'camera', 'apple', 'fritz', 'other'];
function planAct(d) {
  const st = TH.setup || {}, hosted = me && me.hosted, fz = (st.devices || []).includes('fritz');
  if (d === 'camera') return 'cam';
  if (d === 'fritz') return 'fritz';
  if (hosted) return ['apple', 'vacuum', 'other'].includes(d) ? 'helper' : (fz && d !== 'smoke' ? 'fritz' : 'shelly');
  if (d === 'heat') return 'heat';
  if (d === 'apple' || d === 'other') return 'qr';
  return 'wifi';
}
function planCard() {
  const st = TH.setup; if (!TH.admin || !st || st.done || !(st.devices || []).length) return '';
  return `<section class="card plan"><b>${t('plT')}</b><p class="muted">${t('plP')}</p>${(() => { const g = new Map(); st.devices.filter(d => PDEV.includes(d)).forEach(d => { const a = planAct(d); g.set(a, [...(g.get(a) || []), t('wzD_' + d)]); });   // one row per button
      return [...g].map(([a, names]) => `<div class="dev"><b>${esc(names.join(', '))}</b><small>${t('plH_' + a)}</small><button class="btn small primary" data-plan="${a}">${t('plB_' + a)}</button></div>`).join(''); })()}
    ${!(me && me.hosted) && st.remote && !(TH.cloudLinked) ? `<div class="dev"><b>${t('plRemote')}</b><small>${t('plRemoteP')}</small><button class="btn small" data-plan="remote">${t('plB_remote')}</button></div>` : ''}
    <div class="row2"><button class="btn small" id="pldone">${t('plDone')}</button><button class="btn small" id="pledit">${t('plEdit')}</button></div></section>`;
}
function bindPlan() {
  const go = { cam: () => thForm(null, 'camera'), shelly: () => thForm(null, 'shellycloud'), helper: () => wifiHelper(), qr: () => codeSheet(), wifi: () => netSheet(true),
    heat: () => { view = 'add'; render(); }, remote: () => { view = 'settings'; render(); },
    fritz: () => { const c = openSheet('<section id="fzs"></section>'); fritzBox(c.querySelector('#fzs'), async () => { closeSheet(); thingsView(); }); } };
  document.querySelectorAll('[data-plan]').forEach(b => b.onclick = () => (go[b.dataset.plan] || (() => {}))());
  const dn = $('#pldone'); if (dn) dn.onclick = async () => { await api('/api/setup', { done: true }); thingsView(); };
  const ed = $('#pledit'); if (ed) ed.onclick = () => { $('#thl').innerHTML = '<div id="awiz"></div>'; AW.step = 1; AW.devices = [...((TH.setup || {}).devices || [])]; appWizard(); };
}
// in-app wizard for a Home with nothing set up (local install without answers, or older homes): language, devices, remote
const AW = { step: 0, devices: [], remote: true };
function appWizard() {
  const el = $('#awiz'); if (!el) return;
  const steps = ['lang', 'dev', 'remote'].filter(s => !(s === 'remote' && me && me.hosted)), st = steps[AW.step];
  const opt = (k, v, on, txt, sub) => `<button type="button" class="wopt${on ? ' on' : ''}" data-${k}="${v}"><b>${txt}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  let body = '';
  if (st === 'lang') body = `<div class="wopts">${[['de', 'Deutsch'], ['en', 'English'], ['ro', 'Română']].map(([l, x]) => opt('wl', l, lang === l, x)).join('')}</div>`;
  if (st === 'dev') body = `<p class="muted">${t('wzDevP')}</p><div class="wopts two">${PDEV.map(d => opt('wd', d, AW.devices.includes(d), t('wzD_' + d))).join('')}</div>`;
  if (st === 'remote') body = `<div class="wopts">${opt('wm', 'r', AW.remote, t('wzM_r'), t('wzM_rP'))}${opt('wm', 'l', !AW.remote, t('wzM_l'), t('wzM_lP'))}</div>`;
  el.innerHTML = `<section class="card wiz"><p class="muted">${t('awHi')}</p><span class="muted">${t('wzStep', { a: AW.step + 1, b: steps.length })}</span><h2 class="wq">${t('wzQ_' + st)}</h2>${body}
    <div class="row wnav">${AW.step > 0 ? `<button type="button" class="btn" id="wback">${t('wzBack')}</button>` : ''}<button type="button" class="btn primary" id="wnext">${AW.step === steps.length - 1 ? t('awFinish') : t('wzNext')}</button></div></section>`;
  el.querySelectorAll('[data-wl]').forEach(b => b.onclick = async () => { lang = b.dataset.wl; localStorage.setItem('tl_lang', lang); sessionStorage.setItem('tl_dlang', lang); try { await api('/api/settings', { lang }); } catch { } if (me) me.lang = lang; document.documentElement.lang = lang; bindTabsRefresh(); appWizard(); });
  el.querySelectorAll('[data-wd]').forEach(b => b.onclick = () => { const d = b.dataset.wd; AW.devices = AW.devices.includes(d) ? AW.devices.filter(x => x !== d) : [...AW.devices, d]; appWizard(); });
  el.querySelectorAll('[data-wm]').forEach(b => b.onclick = () => { AW.remote = b.dataset.wm === 'r'; appWizard(); });
  const bk = $('#wback'); if (bk) bk.onclick = () => { AW.step--; appWizard(); };
  $('#wnext').onclick = async () => {
    if (AW.step < steps.length - 1) { AW.step++; return appWizard(); }
    await api('/api/setup', { devices: AW.devices, remote: AW.remote, done: false }); AW.step = 0; thingsView();
  };
}
function bindTabsRefresh() { const h = document.querySelector('.top h1'); if (h) h.textContent = t('thT'); const n = document.querySelector('nav.tabs'); if (n) { n.querySelectorAll('[data-v]').forEach(b => { const sp = b.querySelector('span'); if (sp) sp.textContent = b.dataset.v === 'settings' ? t('setShort') : t(b.dataset.v); }); } }
function wifiHelper() {
  const cmd = 'curl -fsSL https://home.jurma.site/install.sh | sh';
  const c = openSheet(`<h2>${t('wfTop')}</h2><p>${t('wfHosted')}</p><ol class="steps"><li>${t('wfS1')}</li><li>${t('wfS2')}<pre class="cmd">${esc(cmd)}</pre><button class="btn small" id="wfcopy">${t('wfCopy')}</button></li><li>${t('wfS3')}</li></ol><p class="muted">${t('wfNote')}</p>`);
  c.querySelector('#wfcopy').onclick = async e => { try { await navigator.clipboard.writeText(cmd); e.target.textContent = t('wfCopied'); } catch { } };
}
I.wifi = '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 18.5a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6zM5.6 13.3a9 9 0 0 1 12.8 0l-1.6 1.6a6.8 6.8 0 0 0-9.6 0zM2.4 10.1a13.6 13.6 0 0 1 19.2 0L20 11.7a11.3 11.3 0 0 0-16 0zm6.4 6.4a4.5 4.5 0 0 1 6.4 0l-1.6 1.6a2.3 2.3 0 0 0-3.2 0z"/></svg>';
Object.assign(L.de, { wfTop: 'Mit dem WLAN verbinden: Geräte im Haus suchen', wfHosted: 'Dein Home läuft gerade auf unserem Server, nicht bei dir zu Hause, und sieht dein WLAN deshalb nicht. Mit dem kostenlosen Home Helfer läuft Home in deinem Haus, findet alle Geräte im WLAN, und du steuerst sie weiter von überall über home.jurma.site.', wfS1: 'Ein Gerät, das immer an ist: Raspberry Pi, alter Linux-PC oder NAS mit Docker.', wfS2: 'Dort im Terminal einfügen und Enter drücken:', wfS3: 'Die angezeigte Adresse öffnen, unter Einstellungen > Fernzugriff mit diesem Konto anmelden. Fertig.', wfNote: 'Bis dahin gehen FRITZ!Box (MyFRITZ!) und Shelly Cloud schon von hier.', wfCopy: 'Kopieren', wfCopied: 'Kopiert', qaTop: 'Gerät scannen und hinzufügen', qaBtn: 'Gerät per QR-Code oder Code hinzufügen', qaT: 'Gerät hinzufügen', qaP: 'QR-Code vom Gerät, der Verpackung oder der Anleitung scannen, oder den Code darunter eintippen. Home erkennt selbst, was es ist (HomeKit, Matter ...) und startet die Kopplung.', qaScan: 'QR-Code scannen', qaCode: 'oder Code eintippen', qaGo: 'Erkennen', qaHk: 'HomeKit-Code erkannt', qaMt: 'Matter-Code erkannt', qaPick: 'Mehrere Geräte gefunden: beim richtigen auf Verbinden tippen (der Code ist schon eingetragen).', qaUrl: 'Dieser QR-Code ist ein Link:', qaUnknown: 'Diesen Code kenne ich nicht. So kommen Geräte trotzdem in Home:', qaTips: ['Logo „Funktioniert mit Apple Home“: den 8-stelligen Code (123-45-678) eingeben', 'Matter-Logo: den 11-stelligen Code eingeben oder den QR-Code mit MT: scannen', 'Shelly, Tasmota, WLED, Hue im WLAN: Geräte > Geräte im WLAN, dort mit einem Tipp hinzufügen', 'Zigbee (z. B. IKEA, Aqara, Sonoff): mit USB-Stick, beim Thermostat-Assistenten auf Zigbee, dann Knopf am Gerät drücken', 'FRITZ!DECT: an der FRITZ!Box anmelden, dann FRITZ!Box in Home verbinden', 'Nur mit Hersteller-Cloud: Support fragen, wir sagen, ob und wie es geht'], qaHosted: 'Dieses Gerät wird direkt im Heimnetz gekoppelt. Home ohne Installation läuft auf unserem Server und kann das nicht: dafür braucht es Home im Haus (Raspberry Pi, Mini-PC, NAS).', qaNoHk: 'HomeKit ist in diesem Home nicht eingerichtet.', qaNoMt: 'Matter ist in diesem Home nicht eingerichtet (Matter-Dienst fehlt).' });
Object.assign(L.en, { wfTop: 'Connect to the Wi-Fi: find devices in the house', wfHosted: 'Your Home currently runs on our server, not at your place, so it cannot see your Wi-Fi. With the free Home Helper, Home runs in your house, finds every device on the Wi-Fi, and you still control them from anywhere via home.jurma.site.', wfS1: 'A device that is always on: Raspberry Pi, old Linux PC or NAS with Docker.', wfS2: 'Paste this in its terminal and press Enter:', wfS3: 'Open the address it shows, sign in with this account under Settings > Remote access. Done.', wfNote: 'Until then the FRITZ!Box (MyFRITZ!) and Shelly Cloud already work from here.', wfCopy: 'Copy', wfCopied: 'Copied', qaTop: 'Scan and add a device', qaBtn: 'Add a device by QR code or code', qaT: 'Add a device', qaP: 'Scan the QR code on the device, the box or the manual, or type the code below it. Home works out what it is (HomeKit, Matter ...) and starts pairing.', qaScan: 'Scan QR code', qaCode: 'or type the code', qaGo: 'Recognise', qaHk: 'HomeKit code recognised', qaMt: 'Matter code recognised', qaPick: 'Several devices found: tap Connect on the right one (the code is filled in already).', qaUrl: 'This QR code is a link:', qaUnknown: 'I do not know this code. This is how devices still get into Home:', qaTips: ['"Works with Apple Home" logo: enter the 8-digit code (123-45-678)', 'Matter logo: enter the 11-digit code or scan the QR code starting with MT:', 'Shelly, Tasmota, WLED, Hue on the Wi-Fi: Devices > Devices on the Wi-Fi, add with one tap', 'Zigbee (e.g. IKEA, Aqara, Sonoff): with a USB stick, choose Zigbee in the thermostat assistant, then press the button on the device', 'FRITZ!DECT: register it at the FRITZ!Box, then connect the FRITZ!Box in Home', 'Only with a vendor cloud: ask support, we tell you whether and how it works'], qaHosted: 'This device pairs directly on the home network. Home without installation runs on our server and cannot do that: it needs Home in the house (Raspberry Pi, mini PC, NAS).', qaNoHk: 'HomeKit is not set up in this Home.', qaNoMt: 'Matter is not set up in this Home (Matter service missing).' });
Object.assign(L.ro, { wfTop: 'Conecteaza la Wi-Fi: cauta aparatele din casa', wfHosted: 'Home-ul tau ruleaza acum pe serverul nostru, nu la tine acasa, deci nu-ti vede Wi-Fi-ul. Cu Home Helfer (gratuit), Home ruleaza in casa ta, gaseste toate aparatele din Wi-Fi si le comanzi in continuare de oriunde prin home.jurma.site.', wfS1: 'Un aparat mereu pornit: Raspberry Pi, PC vechi cu Linux sau NAS cu Docker.', wfS2: 'Lipeste asta in terminalul lui si apasa Enter:', wfS3: 'Deschide adresa afisata, la Setari > Acces de la distanta intra cu acest cont. Gata.', wfNote: 'Pana atunci, FRITZ!Box (MyFRITZ!) si Shelly Cloud merg deja de aici.', wfCopy: 'Copiaza', wfCopied: 'Copiat', qaTop: 'Scaneaza si adauga un aparat', qaBtn: 'Adauga aparat prin cod QR sau cod', qaT: 'Adauga aparat', qaP: 'Scaneaza codul QR de pe aparat, de pe cutie sau din instructiuni, sau scrie codul de sub el. Home recunoaste singur ce e (HomeKit, Matter ...) si porneste asocierea.', qaScan: 'Scaneaza cod QR', qaCode: 'sau scrie codul', qaGo: 'Recunoaste', qaHk: 'Cod HomeKit recunoscut', qaMt: 'Cod Matter recunoscut', qaPick: 'Am gasit mai multe aparate: apasa Conecteaza la cel bun (codul e deja completat).', qaUrl: 'Codul QR e un link:', qaUnknown: 'Nu cunosc acest cod. Asa ajung totusi aparatele in Home:', qaTips: ['Logo „Funktioniert mit Apple Home”: scrie codul de 8 cifre (123-45-678)', 'Logo Matter: scrie codul de 11 cifre sau scaneaza codul QR care incepe cu MT:', 'Shelly, Tasmota, WLED, Hue in Wi-Fi: Dispozitive > Aparate din Wi-Fi, adaugi cu o atingere', 'Zigbee (de ex. IKEA, Aqara, Sonoff): cu stick USB, alegi Zigbee in asistentul de termostate, apoi apesi butonul de pe aparat', 'FRITZ!DECT: il inregistrezi la FRITZ!Box, apoi conectezi FRITZ!Box in Home', 'Doar cu cloud de la producator: intreaba suportul, iti spunem daca si cum merge'], qaHosted: 'Aparatul acesta se asociaza direct in reteaua de acasa. Home fara instalare ruleaza pe serverul nostru si nu poate face asta: e nevoie de Home in casa (Raspberry Pi, mini PC, NAS).', qaNoHk: 'HomeKit nu e configurat in acest Home.', qaNoMt: 'Matter nu e configurat in acest Home (lipseste serviciul Matter).' });
// what a scanned / typed code is
function codeKind(raw) {
  const s = String(raw || '').trim(); const d = s.replace(/[\s-]/g, '');
  if (/^X-HM:\/\//i.test(s)) return { kind: 'hk', code: hkCodeFromQR(s) };
  if (/^MT:[0-9A-Z.\-]{10,}$/.test(s)) return { kind: 'mt', code: s };
  if (/^\d{8}$/.test(d)) return { kind: 'hk', code: d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5) };
  if (/^\d{11}$|^\d{21}$/.test(d)) return { kind: 'mt', code: d };
  if (/^https?:\/\//i.test(s)) return { kind: 'url', code: s };
  return { kind: 'unknown', code: s };
}
function codeSheet(pre) {
  const c = openSheet(`<h2>${t('qaT')}</h2><p class="muted">${t('qaP')}</p><button class="btn primary wide" id="qas">${t('qaScan')}</button>
    <form id="qaf" class="row2"><input name="code" placeholder="${t('qaCode')}" autocomplete="off" value="${esc(pre || '')}" required><button class="btn">${t('qaGo')}</button></form><div id="qar"></div>`);
  const out = c.querySelector('#qar');
  const handle = raw => {
    const k = codeKind(raw); const hosted = me && me.hosted;
    if ((k.kind === 'hk' || k.kind === 'mt') && hosted) { out.innerHTML = `<p class="warn">${t(k.kind === 'hk' ? 'qaHk' : 'qaMt')}. ${t('qaHosted')}</p>`; return; }
    if (k.kind === 'hk') { if (!TH.hkOn) { out.innerHTML = `<p class="warn">${t('qaNoHk')}</p>`; return; } return hkPairSheet({ code: k.code }); }
    if (k.kind === 'mt') { if (!TH.matterOn) { out.innerHTML = `<p class="warn">${t('qaNoMt')}</p>`; return; } return mtPairSheet(k.code); }
    if (k.kind === 'url') { out.innerHTML = `<p>${t('qaUrl')} <a href="${esc(k.code)}" target="_blank" rel="noopener noreferrer">${esc(k.code.slice(0, 80))}</a></p><p class="muted">${t('qaUnknown')}</p><ul>${t('qaTips').map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; return; }
    out.innerHTML = `<p>${t('qaUnknown')}</p><ul>${t('qaTips').map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  };
  c.querySelector('#qas').onclick = () => scanQR(txt => codeSheet(txt), x => String(x || '').trim() || null);
  c.querySelector('#qaf').onsubmit = e => { e.preventDefault(); handle(new FormData(e.target).get('code')); };
  if (pre) handle(pre);
}

// ── Matter: any brand with the Matter logo. Code from the device / its box, or from Apple Home, Google Home, Alexa (pairing mode) ──
Object.assign(L.de, { mtAdd: 'Matter-Gerät verbinden', mtP: 'Jedes Gerät mit dem Matter-Logo, egal welche Marke (Apple, Google, Amazon, IKEA, Eve, Aqara, Hue, Nanoleaf, TP-Link, Meross, Roborock ...): Lampen, Steckdosen, Kontakte, Rauchmelder, Bewegungsmelder, Schlösser, Rollläden, Saugroboter.', mtHow: '<b>Neues Gerät:</b> den Matter-Code vom Gerät oder der Verpackung eingeben oder den QR-Code scannen.<br><b>Schon in Apple Home, Google Home oder Alexa:</b> dort beim Gerät „Kopplungsmodus aktivieren“ (Apple) bzw. „Verknüpfte Matter-Apps und -Dienste“ (Google) / „Andere Assistenten“ (Alexa) wählen; der dort gezeigte Code kommt hier hinein. Das Gerät bleibt zusätzlich in der anderen App.', mtCode: 'Matter-Code (11 Ziffern) oder QR-Code', mtPair: 'Verbinden', mtPairing: 'Verbinde... das kann bis zu 2 Minuten dauern', mtOk: 'Verbunden. Das Gerät erscheint gleich unter Geräte.', mtList: 'Verbundene Matter-Geräte', mtOff: 'Matter-Dienst nicht erreichbar', mtBle: 'Neue WLAN-Geräte, die noch nie eingerichtet waren, brauchen Bluetooth am Home-Rechner. Ohne Bluetooth: das Gerät zuerst mit Apple Home, Google Home oder Alexa einrichten und dann hier mit dem Kopplungscode hinzufügen. Thread-Geräte brauchen einen Thread-Router im Haus (z. B. HomePod mini, Apple TV, Nest Hub, Echo 4).', mtFail: 'Gerät nicht gefunden oder Code falsch. Ist das Gerät im WLAN und der Kopplungsmodus noch aktiv (in Apple Home ca. 15 Minuten)?', 'e_code': 'Der Code muss 11 Ziffern haben (oder ein QR-Code mit MT: sein)' });
Object.assign(L.en, { mtAdd: 'Connect a Matter device', mtP: 'Every device with the Matter logo, whatever the brand (Apple, Google, Amazon, IKEA, Eve, Aqara, Hue, Nanoleaf, TP-Link, Meross, Roborock ...): lights, plugs, contacts, smoke alarms, motion sensors, locks, blinds, robot vacuums.', mtHow: '<b>New device:</b> enter the Matter code from the device or its box, or scan the QR code.<br><b>Already in Apple Home, Google Home or Alexa:</b> there, on the device choose "Turn On Pairing Mode" (Apple) or "Linked Matter apps and services" (Google) / "Other assistants" (Alexa); enter the code shown there. The device stays in the other app as well.', mtCode: 'Matter code (11 digits) or QR code', mtPair: 'Connect', mtPairing: 'Connecting... this can take up to 2 minutes', mtOk: 'Connected. The device shows up under Devices in a moment.', mtList: 'Connected Matter devices', mtOff: 'Matter service not reachable', mtBle: 'New Wi-Fi devices that were never set up need Bluetooth on the Home computer. Without Bluetooth: set the device up with Apple Home, Google Home or Alexa first, then add it here with the pairing code. Thread devices need a Thread router in the house (e.g. HomePod mini, Apple TV, Nest Hub, Echo 4).', mtFail: 'Device not found or wrong code. Is the device on the Wi-Fi and pairing mode still on (about 15 minutes in Apple Home)?', 'e_code': 'The code must have 11 digits (or be a QR code starting with MT:)' });
Object.assign(L.ro, { mtAdd: 'Conecteaza un aparat Matter', mtP: 'Orice aparat cu logo Matter, indiferent de marca (Apple, Google, Amazon, IKEA, Eve, Aqara, Hue, Nanoleaf, TP-Link, Meross, Roborock ...): becuri, prize, contacte, detectoare de fum, senzori de miscare, incuietori, jaluzele, aspiratoare robot.', mtHow: '<b>Aparat nou:</b> scrie codul Matter de pe aparat sau de pe cutie, sau scaneaza codul QR.<br><b>Deja in Apple Home, Google Home sau Alexa:</b> acolo, la aparat, alege „Activeaza modul de asociere” (Apple) sau „Aplicatii si servicii Matter conectate” (Google) / „Alti asistenti” (Alexa); codul afisat acolo il scrii aici. Aparatul ramane si in cealalta aplicatie.', mtCode: 'Cod Matter (11 cifre) sau cod QR', mtPair: 'Conecteaza', mtPairing: 'Conectez... poate dura pana la 2 minute', mtOk: 'Conectat. Aparatul apare imediat la Dispozitive.', mtList: 'Aparate Matter conectate', mtOff: 'Serviciul Matter nu raspunde', mtBle: 'Aparatele Wi-Fi noi, neconfigurate niciodata, au nevoie de Bluetooth la calculatorul Home. Fara Bluetooth: configureaza aparatul intai cu Apple Home, Google Home sau Alexa, apoi adauga-l aici cu codul de asociere. Aparatele Thread au nevoie de un router Thread in casa (de ex. HomePod mini, Apple TV, Nest Hub, Echo 4).', mtFail: 'Aparatul nu a fost gasit sau codul e gresit. E aparatul in Wi-Fi si modul de asociere inca activ (in Apple Home cam 15 minute)?', 'e_code': 'Codul trebuie sa aiba 11 cifre (sau sa fie un cod QR care incepe cu MT:)' });
const mtCodeFromQR = txt => { const s = String(txt || '').trim(); return /^MT:[0-9A-Z.\-]{10,}$/.test(s) ? s : /^\d{4}-?\d{3}-?\d{4}$/.test(s) ? s.replace(/-/g, '') : null; };
async function mtPairSheet(code) {
  const c = openSheet(`<h2>${t('mtAdd')}</h2><p class="muted">${t('mtP')}</p><p>${t('mtHow')}</p><form id="mtf"><label>${t('mtCode')}<input name="code" autocomplete="off" placeholder="1234-567-8901" required value="${esc(code || '')}"></label><div class="row2"><button type="button" class="btn" id="mtqr">${t('qrBtn')}</button><button class="btn primary">${t('mtPair')}</button></div></form><p class="err" id="mte"></p><p class="muted" id="mtble"></p><div id="mtl"></div>`);
  const list = async () => { try { const r = await api('/api/matter'); if (!r.connected) { c.querySelector('#mte').textContent = t('mtOff'); return; } if (!r.bluetooth) c.querySelector('#mtble').textContent = t('mtBle');
    c.querySelector('#mtl').innerHTML = r.nodes.length ? `<h3>${t('mtList')}</h3>` + r.nodes.map(n => `<div class="dev"><b>${esc(n.name)}</b><small>${esc(n.vendor)}${n.available ? '' : ' · ' + t('netOff')}</small><button class="btn small danger" data-rm="${n.id}">${t('hkRemove')}</button></div>`).join('') : '';
    c.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm(t('hkRemoveQ'))) return; try { await api('/api/matter', { op: 'remove', id: Number(b.dataset.rm) }); list(); } catch (e) { alert(e.message); } }); } catch {} };
  list();
  c.querySelector('#mtqr').onclick = () => scanQR(cd => mtPairSheet(cd), mtCodeFromQR);
  c.querySelector('#mtf').onsubmit = async e => {
    e.preventDefault(); const b = c.querySelector('#mtf .primary'); const er = c.querySelector('#mte'); er.className = 'err'; er.textContent = '';
    b.disabled = true; b.textContent = t('mtPairing');
    const fail = m => { er.className = 'err'; er.textContent = t('err') + ': ' + (m === 'code' ? t('e_code') : m === 'pairfail' ? t('mtFail') : m); b.disabled = false; b.textContent = t('mtPair'); };
    try { await api('/api/matter', { op: 'pair', code: new FormData(e.target).get('code') }); } catch (x) { return fail(x.message); }
    for (let i = 0; i < 120; i++) {   // pairing runs on the Home computer; ask every 2 s
      await new Promise(r => setTimeout(r, 2000)); if (!document.body.contains(c)) return;
      let r; try { r = await api('/api/matter'); } catch { continue; }
      if (r.job && !r.job.running) { if (r.job.ok) { er.className = 'ok'; er.textContent = t('mtOk'); b.disabled = false; b.textContent = t('mtPair'); list(); setTimeout(() => { closeSheet(); thingsView(); }, 2500); return; } return fail(r.job.error); }
    }
    fail('timeout');
  };
  if (code) c.querySelector('#mtf').requestSubmit();
}
async function hkPairSheet(preset) {
  const c = openSheet(`<h2>${t('hkAdd')}</h2><p class="muted">${t('hkAddP')}</p><button class="btn primary" id="hks">${t('hkSearch')}</button><div id="hkf"></div><p class="err" id="hke"></p><div id="hkp"></div>`);
  const showPaired = async () => { try { const r = await api('/api/hk/pairings'); c.querySelector('#hkp').innerHTML = r.pairings.length ? `<h3>${t('hkPaired')}</h3>` + r.pairings.map(p => `<div class="dev"><b>${esc(p.id || p.alias)}</b><small>${esc(p.alias)}</small><button class="btn small danger" data-un="${esc(p.alias)}">${t('hkRemove')}</button></div>`).join('') : '';
    c.querySelectorAll('[data-un]').forEach(b => b.onclick = async () => { if (!confirm(t('hkRemoveQ'))) return; try { await api('/api/hk/unpair', { alias: b.dataset.un }); showPaired(); } catch (e) { alert(e.message); } }); } catch {} };
  showPaired();
  c.querySelector('#hks').onclick = async () => {
    const f = c.querySelector('#hkf'); f.innerHTML = `<p class="muted">${t('searching')}</p>`; c.querySelector('#hke').textContent = '';
    try {
      const { devices } = await api('/api/setup/discover');
      if (!devices.length) { f.innerHTML = `<p>${t('hkNone')}</p>`; return; }
      f.innerHTML = devices.map(d => `<form class="dev" data-id="${esc(d.id)}"><b>${esc(d.name)}</b><small>${esc(HK_CAT[d.category] || d.model || '')} · ${esc(d.model || '')}</small>
        ${d.paired ? `<p class="warn">${t('hkTaken')}</p>` : `<label>${t('code')}<input name="pin" inputmode="numeric" autocomplete="off" placeholder="123-45-678" required pattern="\\d{3}-?\\d{2}-?\\d{3}"></label><div class="row2"><button type="button" class="btn" data-qr>${t('qrBtn')}</button><button class="btn primary">${t('connect')}</button></div>`}</form>`).join('');
      f.querySelectorAll('[data-qr]').forEach(b => b.onclick = () => { const id = b.closest('form').dataset.id; scanQR(code => hkPairSheet({ id, code })); });
      f.querySelectorAll('form').forEach(fm => fm.onsubmit = async e => {
        e.preventDefault(); const b = fm.querySelector('.primary'); b.disabled = true; b.textContent = t('pairing'); c.querySelector('#hke').textContent = '';
        try { await api('/api/setup/pair', { id: fm.dataset.id, pin: new FormData(fm).get('pin') }); fm.innerHTML = `<p class="ok">${t('hkOk')}</p>`; showPaired(); setTimeout(() => { closeSheet(); thingsView(); }, 2500); }
        catch (x) { c.querySelector('#hke').textContent = t('err') + ': ' + x.message; b.disabled = false; b.textContent = t('connect'); }
      });
      if (preset) { const P = preset; preset = null;
        if (P.id) { const g = [...f.querySelectorAll('form')].find(x => x.dataset.id === P.id); if (g && g.querySelector('[name=pin]')) { g.querySelector('[name=pin]').value = P.code; g.requestSubmit(); } }
        else { const fs2 = [...f.querySelectorAll('form')].filter(x => x.querySelector('[name=pin]')); fs2.forEach(x => { x.querySelector('[name=pin]').value = P.code; }); if (fs2.length === 1) fs2[0].requestSubmit(); else if (fs2.length) c.querySelector('#hke').textContent = t('qaPick'); } }
    } catch (x) { c.querySelector('#hke').textContent = t('err') + ': ' + x.message; }
  };
  if (preset) c.querySelector('#hks').click();   // back from the QR scanner: search again, fill in the code, connect
}

Object.assign(L.de, { thSys: 'Verbundene Systeme', thN: '{n} Geräte', f_key: 'Hue-Schlüssel', e_link: 'Bitte den runden Knopf auf der Hue Bridge drücken und innerhalb von 30 Sekunden erneut auf Speichern tippen.', 'e_no answer': 'Das Gerät antwortet nicht wie erwartet (Adresse richtig?)', 'e_not writable': 'Lässt sich nicht schalten',
  k_shelly: 'Adresse des Shelly im Heimnetz, z. B. http://192.168.178.40. Alle Kanäle (Relais, Dimmer, Rollladen, Temperatur) erscheinen einzeln. Benutzer/Passwort nur, wenn im Shelly ein Passwort gesetzt ist.', k_hue: 'Adresse der Hue Bridge, z. B. http://192.168.178.30. Schlüssel leer lassen: erst den runden Knopf auf der Bridge drücken, dann Speichern. Alle Lampen und Sensoren erscheinen.', k_tasmota: 'Adresse des Geräts mit Tasmota-Firmware, z. B. http://192.168.178.50.', k_wled: 'Adresse des WLED-Controllers, z. B. http://192.168.178.60.', k_valetudo: 'Adresse des Saugroboters mit Valetudo, z. B. http://192.168.178.70. Valetudo ist eine freie Firmware für viele Roborock-, Dreame- und Xiaomi-Roboter; der Roboter arbeitet dann ohne Hersteller-Cloud. Benutzer/Passwort nur, wenn in Valetudo gesetzt.', k_shellycloud: 'Für Shelly-Geräte von überall, auch ohne Home im Haus. In der Shelly-App: Benutzereinstellungen > Autorisierungs-Cloud-Schlüssel > Schlüssel holen. Dort stehen der Schlüssel und die Server-Adresse (z. B. https://shelly-103-eu.shelly.cloud). Alle Geräte des Kontos erscheinen.', f_server: 'Server-Adresse', f_authkey: 'Cloud-Schlüssel', 'e_address': 'Diese Adresse ist hier nicht erlaubt: im Home ohne Installation nur Internet-Adressen (z. B. MyFRITZ!), keine Heimnetz-Adressen', k_camera: '' });
Object.assign(L.en, { thSys: 'Connected systems', thN: '{n} devices', f_key: 'Hue key', e_link: 'Press the round button on the Hue Bridge and tap Save again within 30 seconds.', 'e_no answer': 'The device does not answer as expected (address right?)', 'e_not writable': 'Cannot be switched',
  k_shelly: 'Address of the Shelly in the home network, e.g. http://192.168.178.40. Every channel (relay, dimmer, blind, temperature) shows up on its own. User/password only if the Shelly has a password.', k_hue: 'Address of the Hue Bridge, e.g. http://192.168.178.30. Leave the key empty: press the round button on the bridge first, then Save. All lights and sensors show up.', k_tasmota: 'Address of the device with Tasmota firmware, e.g. http://192.168.178.50.', k_wled: 'Address of the WLED controller, e.g. http://192.168.178.60.', k_valetudo: 'Address of the robot vacuum running Valetudo, e.g. http://192.168.178.70. Valetudo is free firmware for many Roborock, Dreame and Xiaomi robots; the robot then works without the vendor cloud. User/password only if set in Valetudo.', k_shellycloud: 'For Shelly devices from anywhere, even without Home in the house. In the Shelly app: User settings > Authorization cloud key > Get key. It shows the key and the server address (e.g. https://shelly-103-eu.shelly.cloud). All devices of the account show up.', f_server: 'Server address', f_authkey: 'Cloud key', 'e_address': 'This address is not allowed here: Home without installation only reaches internet addresses (e.g. MyFRITZ!), not home network addresses', k_camera: '' });
Object.assign(L.ro, { thSys: 'Sisteme conectate', thN: '{n} aparate', f_key: 'Cheie Hue', e_link: 'Apasa butonul rotund de pe Hue Bridge si apasa din nou Salveaza in 30 de secunde.', 'e_no answer': 'Aparatul nu raspunde cum trebuie (adresa e corecta?)', 'e_not writable': 'Nu se poate comanda',
  k_shelly: 'Adresa Shelly-ului in reteaua de acasa, de ex. http://192.168.178.40. Fiecare canal (releu, dimmer, jaluzea, temperatura) apare separat. Utilizator/parola doar daca Shelly-ul are parola.', k_hue: 'Adresa Hue Bridge, de ex. http://192.168.178.30. Lasa cheia goala: apasa intai butonul rotund de pe bridge, apoi Salveaza. Apar toate becurile si senzorii.', k_tasmota: 'Adresa aparatului cu firmware Tasmota, de ex. http://192.168.178.50.', k_wled: 'Adresa controllerului WLED, de ex. http://192.168.178.60.', k_valetudo: 'Adresa aspiratorului robot cu Valetudo, de ex. http://192.168.178.70. Valetudo e un firmware gratuit pentru multi roboti Roborock, Dreame si Xiaomi; robotul merge apoi fara cloud-ul producatorului. Utilizator/parola doar daca sunt setate in Valetudo.', k_shellycloud: 'Pentru aparate Shelly de oriunde, chiar fara Home in casa. In aplicatia Shelly: Setari utilizator > Cheie cloud de autorizare > Obtine cheia. Acolo vezi cheia si adresa serverului (de ex. https://shelly-103-eu.shelly.cloud). Apar toate aparatele din cont.', f_server: 'Adresa serverului', f_authkey: 'Cheie cloud', 'e_address': 'Adresa aceasta nu e permisa aici: Home fara instalare ajunge doar la adrese de internet (de ex. MyFRITZ!), nu la adrese din reteaua de acasa', k_camera: '' });

// ── every device on the home Wi-Fi: what it is, add to Home, names (main user and full family) ──
Object.assign(L.de, { ty_appliance: 'Haushaltsgerät', ty_camera: 'Kamera', netT: 'Geräte im WLAN', netP: 'Alles, was gerade im Heimnetz ist. Steuerbare Geräte (Shelly, Tasmota, WLED, Hue, HomeKit) mit einem Tipp zu Home hinzufügen.', netScan: 'Neu suchen', netScanning: 'Suche im Netzwerk läuft, das dauert bis zu einer halben Minute...', netAdd: 'Hinzufügen', netCan: 'Kann zu Home hinzugefügt werden', netIn: 'Schon in Home', netOther: 'Weitere Geräte', netHk: 'HomeKit-Geräte', netHkElse: 'mit einer anderen App gekoppelt (z. B. Apple Home): dort entfernen, dann hier hinzufügen', netNew: 'neu', netOff: 'offline', netPhone: 'zählt für Anwesenheit', netRename: 'Name für dieses Gerät:', netNone: 'Noch nichts gefunden.', netWhen: 'Stand {t}', ty_router: 'Router', ty_printer: 'Drucker', ty_tv: 'Fernseher', ty_speaker: 'Lautsprecher', ty_heating: 'Heizung', ty_computer: 'Computer', ty_smart: 'Smart Home', ty_phone: 'Handy', ty_other: 'Gerät' });
Object.assign(L.en, { ty_appliance: 'Appliance', ty_camera: 'Camera', netT: 'Devices on the Wi-Fi', netP: 'Everything on the home network right now. Add controllable devices (Shelly, Tasmota, WLED, Hue, HomeKit) to Home with one tap.', netScan: 'Search again', netScanning: 'Searching the network, this takes up to half a minute...', netAdd: 'Add', netCan: 'Can be added to Home', netIn: 'Already in Home', netOther: 'Other devices', netHk: 'HomeKit devices', netHkElse: 'paired with another app (e.g. Apple Home): remove it there, then add it here', netNew: 'new', netOff: 'offline', netPhone: 'counts for presence', netRename: 'Name for this device:', netNone: 'Nothing found yet.', netWhen: 'As of {t}', ty_router: 'Router', ty_printer: 'Printer', ty_tv: 'TV', ty_speaker: 'Speaker', ty_heating: 'Heating', ty_computer: 'Computer', ty_smart: 'Smart home', ty_phone: 'Phone', ty_other: 'Device' });
Object.assign(L.ro, { ty_appliance: 'Electrocasnic', ty_camera: 'Camera', netT: 'Aparate din Wi-Fi', netP: 'Tot ce e acum in reteaua de acasa. Aparatele care se pot comanda (Shelly, Tasmota, WLED, Hue, HomeKit) le adaugi in Home cu o atingere.', netScan: 'Cauta din nou', netScanning: 'Caut in retea, dureaza pana la jumatate de minut...', netAdd: 'Adauga', netCan: 'Se pot adauga in Home', netIn: 'Deja in Home', netOther: 'Alte aparate', netHk: 'Aparate HomeKit', netHkElse: 'legat de alta aplicatie (de ex. Apple Home): sterge-l de acolo, apoi adauga-l aici', netNew: 'nou', netOff: 'offline', netPhone: 'conteaza la prezenta', netRename: 'Numele acestui aparat:', netNone: 'Inca nu am gasit nimic.', netWhen: 'Actualizat {t}', ty_router: 'Router', ty_printer: 'Imprimanta', ty_tv: 'Televizor', ty_speaker: 'Boxa', ty_heating: 'Incalzire', ty_computer: 'Calculator', ty_smart: 'Smart home', ty_phone: 'Telefon', ty_other: 'Aparat' });
async function netSheet(scan) {
  const c = openSheet(`<h2>${t('netT')}</h2><p class="muted">${t('netP')}</p><div id="netl"><p class="muted">...</p></div><button class="btn" id="netre">${t('netScan')}</button>`);
  let timer = null; const alive = () => !$('#sheet').hidden && document.body.contains(c.querySelector('#netl'));
  const kindLabel = k => { const K = TH && TH.kinds.find(x => x.kind === k); return K ? (K.label[lang] || K.label.de) : k; };
  const row = d => `<div class="dev"><b data-ren="${esc(d.mac)}" data-n="${esc(d.name)}" class="ptr">${esc(d.name)}</b>
    <small>${esc(d.kind ? kindLabel(d.kind) : t('ty_' + d.type))} · ${esc(d.ip)}${d.vendor ? ' · ' + esc(d.vendor) : ''}${d.isNew ? ' · <b>' + t('netNew') + '</b>' : ''}${d.online ? '' : ' · ' + t('netOff')}${d.phone ? ' · ' + t('netPhone') : ''}</small>
    ${d.kind && !d.inHome ? `<button class="btn small primary" data-nadd="${esc(d.mac)}">${t('netAdd')}</button>` : ''}${!d.kind && !d.inHome && !d.phone && ['smart', 'heating', 'appliance', 'camera', 'speaker', 'tv', 'other'].includes(d.type) ? `<button class="lnk small13" data-rep="${esc(d.mac)}">${t('repBtn')}</button>` : ''}</div>`;
  const load = async q => {
    let r; try { r = await api('/api/network' + (q ? '?scan=1' : '')); } catch (x) { if (alive()) c.querySelector('#netl').innerHTML = `<p class="err">${esc(x.message)}</p>`; return; }
    if (!alive()) return;
    const can = r.devices.filter(d => d.kind && !d.inHome), inn = r.devices.filter(d => d.inHome), rest = r.devices.filter(d => !d.kind && !d.inHome);
    const hkAdd = r.homekit.filter(h => !h.inHome);
    c.querySelector('#netl').innerHTML = (r.scanning ? `<p class="muted">${t('netScanning')}</p>` : r.scannedAt ? `<p class="muted">${t('netWhen', { t: new Date(r.scannedAt).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' }) })}</p>` : '')
      + (can.length || hkAdd.length ? `<h3>${t('netCan')}</h3>${hkAdd.map(h => `<div class="dev"><b>${esc(h.name)}</b><small>HomeKit · ${esc(h.model || '')}${h.elsewhere ? ' · ' + t('netHkElse') : ''}</small>${h.elsewhere ? '' : `<button class="btn small primary" data-hk="${esc(h.id)}">${t('netAdd')}</button>`}</div>`).join('')}${can.map(row).join('')}` : '')
      + (inn.length || r.homekit.some(h => h.inHome) ? `<h3>${t('netIn')}</h3>${r.homekit.filter(h => h.inHome).map(h => `<div class="dev"><b>${esc(h.name)}</b><small>HomeKit · ${esc(h.model || '')}</small></div>`).join('')}${inn.map(row).join('')}` : '')
      + (rest.length ? `<h3>${t('netOther')} (${rest.length})</h3>${rest.map(row).join('')}` : '')
      + (!r.devices.length && !r.homekit.length && !r.scanning ? `<p class="muted">${t('netNone')}</p>` : '');
    c.querySelectorAll('[data-nadd]').forEach(b => b.onclick = () => { const d = r.devices.find(x => x.mac === b.dataset.nadd); thForm(null, d.kind, { url: 'http://' + d.ip }, d.name); });
    c.querySelectorAll('[data-hk]').forEach(b => b.onclick = () => hkPairSheet());
    c.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => reportSheet(b.dataset.rep));
    c.querySelectorAll('[data-ren]').forEach(b => b.onclick = async () => { const n = prompt(t('netRename'), b.dataset.n); if (n === null) return; await api('/api/network', { mac: b.dataset.ren, name: n }); load(); });
    clearTimeout(timer); timer = setTimeout(() => { if (alive()) load(); }, r.scanning ? 5000 : 120000);
  };
  c.querySelector('#netre').onclick = () => load(true);
  load(scan);
}
Object.assign(L.de, { plT: "Dein Einrichtungsplan", plP: "Was du angegeben hast, jeweils mit dem passenden Knopf. Schritt für Schritt, in deinem Tempo.", plH_cam: "Kamera mit Adresse und Zugang hinzufügen", plH_fritz: "FRITZ!Box verbinden: Thermostate, Steckdosen, Lampen, Kontakte kommen von selbst", plH_shelly: "Shelly-Konto verbinden: alle Shelly-Geräte kommen von selbst", plH_helper: "Nur im WLAN erreichbar: braucht den Home Helfer im Haus", plH_qr: "QR-Code vom Gerät scannen, Home erkennt Apple Home und Matter", plH_wifi: "Im WLAN suchen und mit einem Tipp hinzufügen", plH_heat: "Heizkörper-Thermostate hinzufügen (tado, HomeKit, Zigbee)", plB_cam: "Kamera hinzufügen", plB_fritz: "FRITZ!Box verbinden", plB_shelly: "Shelly Cloud", plB_helper: "Home Helfer", plB_qr: "QR scannen", plB_wifi: "Im WLAN suchen", plB_heat: "Heizung einrichten", plB_remote: "Fernzugriff", plRemote: "Steuern von unterwegs", plRemoteP: "Einmal mit deinem home.jurma.site-Konto anmelden", plDone: "Fertig, ausblenden", plEdit: "Geräte ändern", awHi: "Willkommen. Ein paar kurze Fragen, dann richtet sich Home nach dir.", awFinish: "Fertig", wzStep: "Frage {a} von {b}", wzQ_lang: "In welcher Sprache möchtest du Home?", wzQ_dev: "Was möchtest du mit Home steuern?", wzDevP: "Alles antippen, was du hast oder plant. Später jederzeit änderbar.", wzQ_remote: "Wie möchtest du steuern?", wzM_r: "Zu Hause und unterwegs", wzM_rP: "Über home.jurma.site von überall, ohne etwas im Router zu öffnen.", wzM_l: "Nur zu Hause im WLAN", wzM_lP: "Nichts verlässt dein Haus. Steuern nur, wenn du im WLAN bist.", wzBack: "Zurück", wzNext: "Weiter", wzD_heat: "Heizung / Thermostate", wzD_light: "Licht", wzD_plug: "Steckdosen", wzD_contact: "Tür- und Fensterkontakte", wzD_smoke: "Rauch- und Gasmelder", wzD_vacuum: "Saugroboter", wzD_camera: "Kameras", wzD_apple: "Apple Home / HomeKit", wzD_fritz: "FRITZ!Box mit FRITZ!DECT", wzD_other: "Andere Marken (Matter, Zigbee ...)" });
Object.assign(L.en, { plT: "Your setup plan", plP: "What you told us, each with the right button. Step by step, at your pace.", plH_cam: "Add a camera with its address and login", plH_fritz: "Connect the FRITZ!Box: thermostats, plugs, bulbs, contacts appear by themselves", plH_shelly: "Connect your Shelly account: every Shelly device appears by itself", plH_helper: "Only reachable on the Wi-Fi: needs the Home Helper in the house", plH_qr: "Scan the device QR code, Home recognises Apple Home and Matter", plH_wifi: "Search the Wi-Fi and add with one tap", plH_heat: "Add radiator thermostats (tado, HomeKit, Zigbee)", plB_cam: "Add camera", plB_fritz: "Connect FRITZ!Box", plB_shelly: "Shelly Cloud", plB_helper: "Home Helper", plB_qr: "Scan QR", plB_wifi: "Search Wi-Fi", plB_heat: "Set up heating", plB_remote: "Remote access", plRemote: "Control on the go", plRemoteP: "Sign in once with your home.jurma.site account", plDone: "Done, hide", plEdit: "Change devices", awHi: "Welcome. A few short questions, then Home adapts to you.", awFinish: "Done", wzStep: "Question {a} of {b}", wzQ_lang: "Which language do you want Home in?", wzQ_dev: "What do you want to control with Home?", wzDevP: "Tap everything you have or plan to get. You can change it any time.", wzQ_remote: "How do you want to control it?", wzM_r: "At home and on the go", wzM_rP: "Via home.jurma.site from anywhere, nothing to open in the router.", wzM_l: "Only at home on the Wi-Fi", wzM_lP: "Nothing leaves your house. Control only while on the Wi-Fi.", wzBack: "Back", wzNext: "Next", wzD_heat: "Heating / thermostats", wzD_light: "Lights", wzD_plug: "Smart plugs", wzD_contact: "Door and window contacts", wzD_smoke: "Smoke and gas detectors", wzD_vacuum: "Robot vacuum", wzD_camera: "Cameras", wzD_apple: "Apple Home / HomeKit", wzD_fritz: "FRITZ!Box with FRITZ!DECT", wzD_other: "Other brands (Matter, Zigbee ...)" });
Object.assign(L.ro, { plT: "Planul tau de configurare", plP: "Ce ai ales, fiecare cu butonul potrivit. Pas cu pas, in ritmul tau.", plH_cam: "Adauga camera cu adresa si datele de acces", plH_fritz: "Conecteaza FRITZ!Box: termostatele, prizele, becurile si contactele apar singure", plH_shelly: "Conecteaza contul Shelly: toate aparatele Shelly apar singure", plH_helper: "Merge doar in Wi-Fi: are nevoie de Home Helfer in casa", plH_qr: "Scaneaza codul QR al aparatului, Home recunoaste Apple Home si Matter", plH_wifi: "Cauta in Wi-Fi si adauga cu o atingere", plH_heat: "Adauga termostatele caloriferelor (tado, HomeKit, Zigbee)", plB_cam: "Adauga camera", plB_fritz: "Conecteaza FRITZ!Box", plB_shelly: "Shelly Cloud", plB_helper: "Home Helfer", plB_qr: "Scaneaza QR", plB_wifi: "Cauta in Wi-Fi", plB_heat: "Configureaza incalzirea", plB_remote: "Acces de la distanta", plRemote: "Comanda de afara", plRemoteP: "Intra o data cu contul tau home.jurma.site", plDone: "Gata, ascunde", plEdit: "Schimba aparatele", awHi: "Bine ai venit. Cateva intrebari scurte, apoi Home se adapteaza dupa tine.", awFinish: "Gata", wzStep: "Intrebarea {a} din {b}", wzQ_lang: "In ce limba vrei Home?", wzQ_dev: "Ce vrei sa comanzi cu Home?", wzDevP: "Atinge tot ce ai sau planuiesti. Poti schimba oricand.", wzQ_remote: "Cum vrei sa comanzi?", wzM_r: "Acasa si de afara", wzM_rP: "Prin home.jurma.site de oriunde, fara nimic deschis in router.", wzM_l: "Doar acasa, in Wi-Fi", wzM_lP: "Nimic nu iese din casa. Comanzi doar cand esti in Wi-Fi.", wzBack: "Inapoi", wzNext: "Mai departe", wzD_heat: "Incalzire / termostate", wzD_light: "Lumini", wzD_plug: "Prize inteligente", wzD_contact: "Contacte usi si geamuri", wzD_smoke: "Detectoare de fum si gaz", wzD_vacuum: "Aspirator robot", wzD_camera: "Camere", wzD_apple: "Apple Home / HomeKit", wzD_fritz: "FRITZ!Box cu FRITZ!DECT", wzD_other: "Alte marci (Matter, Zigbee ...)" });
Object.assign(L.de, { xAutoP: 'Auto: Home schaltet ihn ein, wenn die Luft schlechter wird, und wieder aus, wenn sie sauber ist; die Stufe richtet sich nach der Luft.', xAutoOn: 'Auto ist an: Home schaltet nach der Luftqualität. Ein oder Aus von Hand beendet Auto.' });
Object.assign(L.en, { xAutoP: 'Auto: Home switches it on when the air gets worse and off again when it is clean; the speed follows the air.', xAutoOn: 'Auto is on: Home switches by air quality. On or off by hand ends Auto.' });
Object.assign(L.ro, { xAutoP: 'Auto: Home il porneste cand aerul se inrautateste si il opreste cand e curat; treapta se potriveste dupa aer.', xAutoOn: 'Auto e pornit: Home comanda dupa calitatea aerului. Pornit sau oprit de mana opreste Auto.' });
Object.assign(L.de, { xo_HalfLoad: 'Halbe Beladung', xo_HalfLoadP: 'Weniger Wasser und Strom, wenn die Maschine nur halb voll ist', xo_IntensivZone: 'IntensivZone', xo_IntensivZoneP: 'Unterer Korb stärker, für Töpfe und Pfannen', xo_VarioSpeedPlus: 'VarioSpeed Plus', xo_VarioSpeedPlusP: 'Bis zu dreimal schneller, braucht etwas mehr Strom', xStop: 'Programm stoppen', xStopQ: 'Programm wirklich stoppen?', xStopped: 'Gestoppt', xSalt: 'Salz fast leer: bitte nachfüllen.', xRinse: 'Klarspüler fast leer: bitte nachfüllen.', xSaltS: 'Salz nachfüllen', xRinseS: 'Klarspüler nachfüllen' });
Object.assign(L.en, { xo_HalfLoad: 'Half load', xo_HalfLoadP: 'Less water and power when the machine is only half full', xo_IntensivZone: 'IntensiveZone', xo_IntensivZoneP: 'Stronger lower basket, for pots and pans', xo_VarioSpeedPlus: 'VarioSpeed Plus', xo_VarioSpeedPlusP: 'Up to three times faster, uses a bit more power', xStop: 'Stop programme', xStopQ: 'Really stop the programme?', xStopped: 'Stopped', xSalt: 'Salt nearly empty: please refill.', xRinse: 'Rinse aid nearly empty: please refill.', xSaltS: 'refill salt', xRinseS: 'refill rinse aid' });
Object.assign(L.ro, { xo_HalfLoad: 'Jumatate de incarcatura', xo_HalfLoadP: 'Mai putina apa si curent cand masina e doar pe jumatate plina', xo_IntensivZone: 'IntensivZone', xo_IntensivZoneP: 'Cosul de jos spala mai tare, pentru oale si tigai', xo_VarioSpeedPlus: 'VarioSpeed Plus', xo_VarioSpeedPlusP: 'Pana la de trei ori mai repede, consuma putin mai mult curent', xStop: 'Opreste programul', xStopQ: 'Sigur opresti programul?', xStopped: 'Oprit', xSalt: 'Sarea e pe terminate: pune sare.', xRinse: 'Agentul de clatire e pe terminate: completeaza.', xSaltS: 'pune sare', xRinseS: 'pune agent de clatire' });
Object.assign(L.de, { xStartAt: 'Auto schaltet ein bei' }); Object.assign(L.en, { xStartAt: 'Auto switches on at' }); Object.assign(L.ro, { xStartAt: 'Auto porneste la aer' });

// "my device is not supported": anonymous description (maker, type, open ports, web page answer) as a GitHub issue,
// shown first so the person sees exactly what goes out; nothing is sent by Home itself
async function reportSheet(mac) {
  const c = openSheet(`<h2>${t('repT')}</h2><p class="muted">${t('repP')}</p><div id="repb"><p class="muted">${t('repWait')}</p></div>`);
  let f; try { f = await api('/api/network/report?mac=' + encodeURIComponent(mac)); } catch (e) { c.querySelector('#repb').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const body = ['**Device not supported yet**', '', `- Maker (from the network card): ${f.vendor || 'unknown'}`, `- Home's guess: ${f.type || 'unknown'}`,
    `- Open ports: ${f.ports.length ? f.ports.join(', ') : 'none of the usual'}`,
    f.http ? `- Web answer: HTTP ${f.http.status}${f.http.server ? ', server "' + f.http.server + '"' : ''}${f.http.title ? ', title "' + f.http.title + '"' : ''}${f.http.redirect ? ', redirect to ' + f.http.redirect : ''}` : '- Web answer: none',
    `- Home version: ${f.version}`, '', '**Brand and model** (please fill in): ', '', '**App it normally uses** (e.g. Tuya Smart, Mi Home): ', ''].join('\n');
  const title = 'Device support: ' + (f.vendor || 'unknown maker') + (f.type && f.type !== 'other' ? ' (' + f.type + ')' : '');
  const gh = 'https://github.com/jmv88/home-local/issues/new?labels=device&title=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(body);
  c.querySelector('#repb').innerHTML = `<textarea id="rept" rows="11" readonly>${esc(body)}</textarea>
    <div class="row2"><a class="btn primary" href="${esc(gh)}" target="_blank" rel="noopener">${t('repGh')}</a><button class="btn" id="repc">${t('repCopy')}</button></div><p class="muted small13">${t('repNote')}</p>`;
  c.querySelector('#repc').onclick = async () => { try { await navigator.clipboard.writeText(body); c.querySelector('#repc').textContent = t('repCopied'); } catch { c.querySelector('#rept').select(); } };
}
Object.assign(L.de, { repBtn: 'Nicht unterstützt? Melden', repT: 'Gerät melden', repP: 'Home schaut, was das Gerät im Netz zeigt, und schreibt daraus eine Meldung für die Entwickler. Ohne Adressen, ohne Namen: du siehst den Text, bevor er rausgeht.', repWait: 'Gerät wird angeschaut (bis 10 Sekunden) ...', repGh: 'Auf GitHub melden', repCopy: 'Text kopieren', repCopied: 'Kopiert', repNote: 'GitHub braucht ein kostenloses Konto. Ohne Konto: Text kopieren und im Support-Chat unter Optionen schicken. Marke und Modell bitte ergänzen.' });
Object.assign(L.en, { repBtn: 'Not supported? Report it', repT: 'Report a device', repP: 'Home looks at what the device shows on the network and writes a report for the developers from it. No addresses, no names: you see the text before it goes out.', repWait: 'Looking at the device (up to 10 seconds) ...', repGh: 'Report on GitHub', repCopy: 'Copy text', repCopied: 'Copied', repNote: 'GitHub needs a free account. Without one: copy the text and send it in the support chat under Settings. Please add brand and model.' });
Object.assign(L.ro, { repBtn: 'Nu e suportat? Raporteaza', repT: 'Raporteaza un aparat', repP: 'Home se uita ce arata aparatul in retea si scrie din asta un raport pentru dezvoltatori. Fara adrese, fara nume: vezi textul inainte sa plece.', repWait: 'Ma uit la aparat (pana la 10 secunde) ...', repGh: 'Raporteaza pe GitHub', repCopy: 'Copiaza textul', repCopied: 'Copiat', repNote: 'GitHub cere un cont gratuit. Fara cont: copiaza textul si trimite-l in chatul de suport de la Setari. Completeaza te rog marca si modelul.' });

// cheapest hours (exchange price): text for the dishwasher and the plugs
async function cheapInfo(h, within) {
  let r; try { r = await api('/api/cheapest?h=' + h + '&within=' + within); } catch { return null; }
  const hm = new Date(r.at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  return { ...r, text: r.delayMin < 5 ? t('chNow') : t('chAt', { t: hm, p: r.pct, a: String(r.avg).replace('.', lang === 'en' ? '.' : ','), n: String(r.nowAvg).replace('.', lang === 'en' ? '.' : ',') }) };
}
async function plugLater(c, x) {
  const w = c.querySelector('#chw'), d = c.querySelector('#chd'), inf = c.querySelector('#chi'), box = c.querySelector('#chat'); let ch = null;
  const hm = ts => new Date(ts).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
  const showPending = async () => { const l = ((await api('/api/things/at').catch(() => ({ list: [] }))).list || []).find(y => y.id === x.id && !y.done);
    box.innerHTML = l ? `<p><b>${t('chPending', { t: hm(l.at) })}</b>${l.offAt ? ' · ' + t('chUntil', { t: hm(l.offAt) }) : ''} <button class="lnk" id="chx">${t('chCancel')}</button></p>` : '';
    const cx = box.querySelector('#chx'); if (cx) cx.onclick = async () => { await api('/api/things/at', { id: x.id, cancel: true }); showPending(); }; };
  const upd = async () => { ch = null; if (w.value !== 'cheap') { inf.textContent = ''; return; } inf.textContent = '...'; ch = await cheapInfo(Number(d.value) || 2, 12); inf.textContent = ch ? ch.text : t('chNone'); };
  w.onchange = upd; d.onchange = upd; upd(); showPending();
  c.querySelector('#chgo').onclick = async () => {
    const at = w.value === 'cheap' ? (ch ? ch.at : null) : Date.now() + Number(w.value) * 3600000; if (!at) return;
    const offAt = Number(d.value) ? at + Number(d.value) * 3600000 : null;
    try { await api('/api/things/at', { id: x.id, at, offAt }); inf.textContent = t('chOk', { t: hm(at) }); showPending(); } catch (e) { inf.textContent = e.message; }
  };
}
Object.assign(L.de, { chOpt: 'zur günstigsten Zeit (nächste 12 h)', chNone: 'Gerade keine Strompreise da, bitte später noch einmal.', chNow: 'Jetzt ist schon die günstigste Zeit.', chAt: 'Start um {t}: Strom an der Börse dann {p} % günstiger ({a} statt {n} ct/kWh).', chLater: 'Später einschalten', chWhen: 'Einschalten', chDur: 'Danach', chStay: 'anlassen', chOffAfter: 'nach {h} h wieder aus', chPlan: 'Planen', chP: 'Gut für Geschirrspüler und Waschmaschine: Programm wählen, Gerät läuft los, sobald Strom kommt (bei den meisten Geräten so). Günstige Stunden sind die mit viel Wind und Sonne; mit einem dynamischen Tarif sparst du auch Geld. Gedrückt halten auf der Steckdose öffnet diese Seite.', chPending: 'Geht an um {t}', chUntil: 'aus um {t}', chCancel: 'abbrechen', chOk: 'Geplant: an um {t}.' });
Object.assign(L.en, { chOpt: 'at the cheapest time (next 12 h)', chNone: 'No power prices right now, please try again later.', chNow: 'Now is already the cheapest time.', chAt: 'Start at {t}: exchange power price then {p} % lower ({a} instead of {n} ct/kWh).', chLater: 'Switch on later', chWhen: 'Switch on', chDur: 'Afterwards', chStay: 'leave on', chOffAfter: 'off again after {h} h', chPlan: 'Schedule', chP: 'Good for dishwashers and washing machines: pick the programme, the machine starts as soon as power comes (most do). Cheap hours are the ones with much wind and sun; with a dynamic tariff you also save money. Holding the plug tile opens this page.', chPending: 'Switches on at {t}', chUntil: 'off at {t}', chCancel: 'cancel', chOk: 'Scheduled: on at {t}.' });
Object.assign(L.ro, { chOpt: 'la ora cea mai ieftina (urmatoarele 12 h)', chNone: 'Acum nu sunt preturi la curent, incearca mai tarziu.', chNow: 'Acum e deja ora cea mai ieftina.', chAt: 'Pornire la {t}: curentul la bursa e atunci cu {p} % mai ieftin ({a} in loc de {n} ct/kWh).', chLater: 'Porneste mai tarziu', chWhen: 'Porneste', chDur: 'Dupa aceea', chStay: 'lasa pornit', chOffAfter: 'opreste dupa {h} h', chPlan: 'Programeaza', chP: 'Bun pentru masina de vase si de spalat: alegi programul, aparatul porneste cand vine curentul (asa fac cele mai multe). Orele ieftine sunt cele cu mult vant si soare; cu un tarif dinamic economisesti si bani. Tinand apasat pe priza se deschide pagina asta.', chPending: 'Porneste la {t}', chUntil: 'se opreste la {t}', chCancel: 'anuleaza', chOk: 'Programat: porneste la {t}.' });

