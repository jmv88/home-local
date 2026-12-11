// The house engine (owner's house, casa/) inside Home: scenes, Echo, computers, TVs, printer, router and server,
// natively on the Devices page. Shown only when the engine is connected (TH.casaPanel). Engine API via /casa/api/*.
'use strict';
Object.assign(L.de, { hsFail: 'Hat nicht geklappt. Gerät aus oder nicht erreichbar?', hsHead: 'Haus', hsScenes: 'Szenen', hsHome: 'Angekommen', hsLeave: 'Ich gehe', hsNight: 'Gute Nacht', hsLeaveQ: 'Gehen: Heizung mindestens auf dem Abwesend-Minimum, PCs schlafen, Fernseher aus, Gäste-WLAN aus. Weiter?', hsNightQ: 'Gute Nacht: Schlafzimmer und übrige Räume auf die Nachttemperaturen, PCs schlafen, Luftreiniger leise, Gäste-WLAN aus. Weiter?', hsDone: 'Erledigt', hsSay: 'Was soll Echo zu Hause sagen?', hsSayB: 'Sagen', hsSaid: 'Echo sagt es', hsOn: 'an', hsOff: 'aus', hsAgent: 'Agent verbunden', hsNoAgent: 'ohne Agent', hsWake: 'Einschalten (Wake-on-LAN)', hsWifiPc: 'Über WLAN verbunden: lässt sich aus der Ferne nicht einschalten.', hsMonOff: 'Monitore aus', hsMonOn: 'Monitore an', hsLock: 'Sperren', hsSleep: 'Schlafen', hsRestart: 'Neu starten', hsShut: 'Ausschalten', hsSure: 'Sicher? Nicht Gespeichertes geht verloren.', hsSent: 'Gesendet', hsTvOn: 'Einschalten', hsTvOff: 'Ausschalten', hsInk: 'Tinte', hsInkLow: 'Tinte fast leer', hsNet: 'Internet', hsGuest: 'Gäste-WLAN', hsGuestOn: 'Einschalten', hsGuestOff: 'Ausschalten', hsUp: 'läuft seit {d} Tagen', hsUp1: 'läuft seit 1 Tag', hsUpH: 'läuft seit {h} h', hsCpu: 'Prozessor', hsMem: 'Speicher', hsDisk: 'Festplatte', hsTemp: 'Temperatur', hsAdv: 'Erweiterte Haus-Einstellungen', hsAdvP: 'Automatik, Telegram/WhatsApp, Alexa-Anmeldung, Geräte umbenennen und Räumen zuordnen, Regeln pro Gerät, Stromzähler, Festnetz.', nightT: 'Nachts', nightP: 'Gilt für den Nachtplan und die Szene Gute Nacht: das Schlafzimmer auf seine Temperatur, alle anderen Räume auf die zweite.', nightRest: 'Übrige Räume', houseP: 'Das ist der Plan des Hauses: Home fährt ihn jede Minute lokal über HomeKit; tado bekommt ihn nachts als Reserve.', nf_tv: 'Gute Nacht schaltet die Fernseher aus', nf_windows: 'Gute Nacht sagt, wenn noch ein Fenster offen ist', nf_leaveWindows: 'Beim Gehen sagen, wenn ein Fenster offen ist', hrT: 'Automatisch', hrSleep: 'Jede Nacht schlafen legen um', hrWake: 'An Arbeitstagen einschalten um', hrHome: 'Nur wenn jemand zu Hause ist', hrTvOff: 'Jede Nacht ausschalten um', hrTimer: 'Ausschalt-Timer:', hrTimerOn: 'Geht um {t} aus.', hrGuest: 'Gäste-WLAN nach so vielen Stunden selbst ausschalten (0 = nie)', houseOff: 'Gerade nicht lokal (HomeKit weg): tado folgt seinem eigenen Plan, bis HomeKit zurück ist.' });
Object.assign(L.en, { hsFail: 'Did not work. Device off or out of reach?', hsHead: 'House', hsScenes: 'Scenes', hsHome: 'Arrived', hsLeave: 'Leaving', hsNight: 'Good night', hsLeaveQ: 'Leaving: heating at least at the away minimum, PCs asleep, TVs off, guest Wi-Fi off. Continue?', hsNightQ: 'Good night: bedroom and the other rooms to the night temperatures, PCs asleep, purifier quiet, guest Wi-Fi off. Continue?', hsDone: 'Done', hsSay: 'What should Echo say at home?', hsSayB: 'Say', hsSaid: 'Echo says it', hsOn: 'on', hsOff: 'off', hsAgent: 'agent connected', hsNoAgent: 'no agent', hsWake: 'Switch on (Wake-on-LAN)', hsWifiPc: 'Connected over Wi-Fi: cannot be switched on remotely.', hsMonOff: 'Monitors off', hsMonOn: 'Monitors on', hsLock: 'Lock', hsSleep: 'Sleep', hsRestart: 'Restart', hsShut: 'Shut down', hsSure: 'Sure? Anything unsaved is lost.', hsSent: 'Sent', hsTvOn: 'Switch on', hsTvOff: 'Switch off', hsInk: 'Ink', hsInkLow: 'ink almost empty', hsNet: 'Internet', hsGuest: 'Guest Wi-Fi', hsGuestOn: 'Switch on', hsGuestOff: 'Switch off', hsUp: 'up for {d} days', hsUp1: 'up for 1 day', hsUpH: 'up for {h} h', hsCpu: 'Processor', hsMem: 'Memory', hsDisk: 'Disk', hsTemp: 'Temperature', hsAdv: 'Advanced house settings', hsAdvP: 'Automations, Telegram/WhatsApp, Alexa sign-in, rename devices and put them in rooms, rules per device, power meter, landline.', nightT: 'At night', nightP: 'Used by the night plan and the Good night scene: the bedroom at its temperature, every other room at the second one.', nightRest: 'Other rooms', houseP: 'This is the house plan: Home runs it every minute locally over HomeKit; tado gets it at night as a fallback.', nf_tv: 'Good night switches the TVs off', nf_windows: 'Good night tells if a window is still open', nf_leaveWindows: 'When leaving, tell if a window is open', hrT: 'Automatic', hrSleep: 'Put to sleep every night at', hrWake: 'Switch on on workdays at', hrHome: 'Only when someone is home', hrTvOff: 'Switch off every night at', hrTimer: 'Sleep timer:', hrTimerOn: 'Goes off at {t}.', hrGuest: 'Switch the guest Wi-Fi off by itself after this many hours (0 = never)', houseOff: 'Not local right now (HomeKit gone): tado follows its own plan until HomeKit is back.' });
Object.assign(L.ro, { hsFail: 'Nu a mers.', hsHead: 'Casa', hsScenes: 'Scene', hsHome: 'Am venit', hsLeave: 'Plec', hsNight: 'Noapte buna', hsLeaveQ: 'Plec: caldura cel putin la minimul de plecat, PC-urile in somn, televizoarele oprite, Wi-Fi oaspeti oprit. Continui?', hsNightQ: 'Noapte buna: dormitorul si celelalte camere la temperaturile de noapte, PC-urile in somn, purificatorul pe treapta mica, Wi-Fi oaspeti oprit. Continui?', hsDone: 'Gata', hsSay: 'Ce sa spuna Echo acasa? (scrie in germana)', hsSayB: 'Spune', hsSaid: 'Echo spune mesajul', hsOn: 'pornit', hsOff: 'oprit', hsAgent: 'agent conectat', hsNoAgent: 'fara agent', hsWake: 'Porneste (Wake-on-LAN)', hsWifiPc: 'E legat prin Wi-Fi: nu poate fi pornit de la distanta.', hsMonOff: 'Monitoare oprite', hsMonOn: 'Monitoare pornite', hsLock: 'Blocheaza', hsSleep: 'Somn', hsRestart: 'Reporneste', hsShut: 'Opreste', hsSure: 'Sigur? Ce nu e salvat se pierde.', hsSent: 'Trimis', hsTvOn: 'Porneste', hsTvOff: 'Opreste', hsInk: 'Cerneala', hsInkLow: 'cerneala pe terminate', hsNet: 'Internet', hsGuest: 'Wi-Fi oaspeti', hsGuestOn: 'Porneste', hsGuestOff: 'Opreste', hsUp: 'pornit de {d} zile', hsUp1: 'pornit de o zi', hsUpH: 'pornit de {h} h', hsCpu: 'Procesor', hsMem: 'Memorie', hsDisk: 'Disc', hsTemp: 'Temperatura', hsAdv: 'Setari avansate ale casei', hsAdvP: 'Automatizari, Telegram/WhatsApp, logare Alexa, redenumire aparate si camere, reguli pe aparat, contor de curent, telefon fix.', nightT: 'Noaptea', nightP: 'Pentru programul de noapte si scena Noapte buna: dormitorul la temperatura lui, toate celelalte camere la a doua.', nightRest: 'Celelalte camere', houseP: 'Acesta e programul casei: Home il urmeaza in fiecare minut local prin HomeKit; tado il primeste noaptea ca rezerva.', nf_tv: 'Noapte buna opreste televizoarele', nf_windows: 'Noapte buna spune daca e inca geam deschis', nf_leaveWindows: 'La plecare spune daca e geam deschis', hrT: 'Automat', hrSleep: 'Pune in somn in fiecare noapte la', hrWake: 'Porneste in zilele de lucru la', hrHome: 'Doar cand e cineva acasa', hrTvOff: 'Opreste in fiecare noapte la', hrTimer: 'Temporizator de oprire:', hrTimerOn: 'Se opreste la {t}.', hrGuest: 'Opreste singur Wi-Fi oaspeti dupa atatea ore (0 = niciodata)', houseOff: 'Acum nu merge local (HomeKit lipseste): tado urmeaza programul lui pana revine HomeKit.' });
for (const l of ['de', 'en', 'ro']) L[l].why = { ...L[l].why, homeday: { de: 'Zuhause am Arbeitstag', en: 'Home on a workday', ro: 'Acasa in zi de lucru' }[l] };

const HS_KINDS = ['router', 'server', 'computer', 'tv', 'printer'];
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const HS_IC = { computer: svg('M3 4h18v12H3zm2 2v8h14V6zM9 18h6v2h3v1H6v-1h3z'), laptop: svg('M5 5h14v10H5zm2 2v6h10V7zM2 17h20l-1 2H3z'), tv: svg('M3 5h18v12H3zM8 19h8v2H8z'), printer: svg('M7 3h10v4H7zM4 8h16v8h-3v5H7v-5H4zm5 6v5h6v-5z'), router: svg('M4 14h16v6H4zM7 16v2h2v-2zM11 4l1-1 1 1v9h-2z'), server: svg('M4 4h16v6H4zm0 8h16v8H4zm3-6v2h2V6zm0 9v2h2v-2z') };
let HS = null;
const hsDays = s => (s || 0) >= 86400 ? Math.floor(s / 86400) : null;
const hsGb = b => (b / 1073741824).toFixed(b > 107374182400 ? 0 : 1).replace('.', lang === 'en' ? '.' : ',') + ' GB';
const hsN = n => window.casaName ? casaName(n, lang) : n;
const hsErr = e => lang === 'ro' ? e.message : t('hsFail');
const hsUpT = s => hsDays(s) != null ? t(hsDays(s) === 1 ? 'hsUp1' : 'hsUp', { d: hsDays(s) }) : t('hsUpH', { h: Math.max(1, Math.round((s || 0) / 3600)) });
// link to the old engine pages, now only for setup (owner only), at the end of Devices
function houseAdvLink() { return `<a class="card casa-link" href="/casa/"><b>${t('hsAdv')}</b><small>${t('hsAdvP')}</small></a>`; }
async function hsApi(p, body, method = 'POST') {   // engine API: errors as { error } like the rest of Home
  const r = await fetch('/casa/api' + p, body ? { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' } : { credentials: 'same-origin' });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j;
}
function hsLine(d) {
  const L2 = d.live || {};
  if (d.type === 'computer') return d.online ? t('hsOn') + (d.agent ? ' · ' + (d.agent.connected ? t('hsAgent') : t('hsNoAgent')) : '') : t('hsOff');
  if (d.type === 'tv') return L2.alexa ? (L2.power === 'on' ? t('hsOn') : t('hsOff')) + ' · Fire TV' : d.online ? t('hsOn') : t('hsOff');
  if (d.type === 'printer') return L2.inks ? L2.inks.map(i => `${window.casaInk ? casaInk(i.name, lang) : i.name} ${i.level < 0 ? '?' : i.level + '%'}`).join(' · ') : d.online ? t('hsOn') : t('hsOff');
  if (d.type === 'router') return L2.status === 'Connected' ? `${t('hsNet')} ok · ${(L2.line || '').split('· ')[1] || ''}` : (L2.status || (d.online ? t('hsOn') : t('hsOff')));
  if (d.type === 'server') return L2.cpus ? `${Math.round(100 * L2.load / L2.cpus)}% · ${L2.temp ? L2.temp + ' °C · ' : ''}${hsUpT(L2.uptime)}` : d.online ? t('hsOn') : t('hsOff');
  return '';
}
function hsTile(d) {
  const on = d.type === 'tv' && d.live && d.live.alexa ? d.live.power === 'on' : d.online;
  const warn = d.type === 'printer' && d.live && (d.live.reasons || []).some(x => /low/.test(x));
  return `<button class="acc xt ${on ? 'on' : ''}" data-hs="${esc(d.mac)}"><span class="xi ${on ? 'on' : ''}">${HS_IC[d.type === 'computer' && /laptop|notebook|thinkpad|macbook|book/i.test(d.name || '') ? 'laptop' : d.type] || ''}</span><span class="acc-t"><b>${esc(hsN(d.name))}</b><small>${esc(hsLine(d))}</small>${warn ? `<small class="line">${t('hsInkLow')}</small>` : ''}</span></button>`;
}
async function houseBox(el) {
  if (!el) return;
  try { HS = await hsApi('/overview'); } catch { el.remove(); return; }
  const all = [...HS.rooms.flatMap(r => r.devices.map(d => ({ ...d, room: r.name }))), ...HS.unassigned];
  const devs = all.filter(d => HS_KINDS.includes(d.type) && !d.alias_of);
  const echo = all.some(d => d.type === 'speaker');
  el.innerHTML = `<div class="scenes hs-scenes"><button class="btn" data-scene="home">${t('hsHome')}</button><button class="btn" data-scene="leave">${t('hsLeave')}</button><button class="btn" data-scene="night">${t('hsNight')}</button></div>
    ${echo ? `<form class="hs-say" id="hssay"><input name="t" maxlength="250" placeholder="${t('hsSay')}" autocomplete="off"><button class="btn">${t('hsSayB')}</button></form>` : ''}
    <div class="accs hs-devs">${devs.map(hsTile).join('')}</div>`;
  el.querySelectorAll('[data-scene]').forEach(b => b.onclick = async () => {
    const s = b.dataset.scene; if (s !== 'home' && !confirm(t(s === 'leave' ? 'hsLeaveQ' : 'hsNightQ'))) return;
    b.disabled = true; try { await hsApi('/scene/' + s, {}); b.textContent = '✓ ' + b.textContent; } catch (e) { alert(hsErr(e)); } setTimeout(() => { b.disabled = false; houseBox(el); }, 3500);
  });
  const say = el.querySelector('#hssay'); if (say) say.onsubmit = async e => { e.preventDefault(); const v = say.t.value.trim(); if (!v) return; try { await hsApi('/alexa/speak', { text: v, announce: true }); say.t.value = ''; say.t.placeholder = t('hsSaid'); } catch (x) { alert(hsErr(x)); } };
  el.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => hsSheet(devs.find(d => d.mac === b.dataset.hs), el));
}
function hsSheet(d, box) {
  const L2 = d.live || {}, fam = S && S.role === 'family';
  const btn = (act, label, extra = '', cls = '') => `<button class="btn ${cls}" data-act="${act}" ${extra}>${label}</button>`;
  let body = '';
  if (d.type === 'computer') {
    const A = d.agent;
    body = `<p class="muted">${esc(hsLine(d))}</p>${A && A.connected && !fam ? `<div class="pc-grid">${btn('monoff', t('hsMonOff'))}${btn('monon', t('hsMonOn'))}${btn('lock', t('hsLock'))}${btn('sleep', t('hsSleep'), 'data-q="1"')}${btn('restart', t('hsRestart'), 'data-q="1"')}${btn('shutdown', t('hsShut'), 'data-q="1"', 'danger')}</div>` : ''}
      ${!d.online ? (d.wifi ? `<p class="muted">${t('hsWifiPc')}</p>` : btn('wake', t('hsWake'), '', 'primary')) : ''}`;
  } else if (d.type === 'tv') {
    body = L2.alexa ? `<div class="row2">${btn('axon', t('hsTvOn'), '', L2.power === 'on' ? '' : 'primary')}${btn('axoff', t('hsTvOff'), '', L2.power === 'on' ? 'primary' : '')}</div>`
      : d.online ? `<div class="remote">${[['KEY_POWER', '⏻'], ['KEY_VOLDOWN', 'Vol –'], ['KEY_VOLUP', 'Vol +'], ['KEY_MUTE', 'Mute'], ['KEY_CHDOWN', 'CH –'], ['KEY_CHUP', 'CH +'], ['KEY_HOME', 'Home'], ['KEY_SOURCE', 'Source'], ['KEY_RETURN', '↩'], ['KEY_UP', '▲'], ['KEY_ENTER', 'OK'], ['KEY_DOWN', '▼'], ['KEY_LEFT', '◀'], ['KEY_PLAY', '▶︎ Play'], ['KEY_RIGHT', '▶']].map(([k, l]) => btn('key', l, `data-key="${k}"`)).join('')}</div>`
      : `<p class="muted">${t('hsOff')}</p>${d.wifi ? '' : btn('wake', t('hsWake'))}`;
  } else if (d.type === 'printer') {
    body = `<p class="muted">${esc(L2.model || '')}${L2.state ? ' · ' + esc(L2.state) : ''}</p>${(L2.inks || []).map(i => `<div class="ink"><span>${esc(window.casaInk ? casaInk(i.name, lang) : i.name)}</span><div class="bar"><i data-w="${Math.max(0, Math.min(100, i.level))}" data-c="${/^#[0-9a-f]{6}$/i.test(i.color || '') ? i.color : '#868e96'}"></i></div><b>${i.level < 0 ? '?' : i.level + '%'}</b></div>`).join('')}`;
  } else if (d.type === 'router') {
    const g = d.extra && d.extra.guest;
    body = `<dl class="kv"><dt>${t('hsNet')}</dt><dd>${L2.status === 'Connected' ? 'ok' : esc(L2.status || '?')} (${esc(L2.type || '')}${L2.down ? ', ' + Math.round(L2.down / 1e6) + '/' + Math.round(L2.up / 1e6) + ' Mbit/s' : ''})</dd><dt>IP</dt><dd>${esc(L2.extIp || '–')}</dd><dt>Model</dt><dd>${esc(L2.model || '–')}</dd><dt></dt><dd>${hsUpT(L2.uptime)}</dd></dl>
      ${g && !fam ? `<h3>${t('hsGuest')}</h3><p class="muted">${g.on ? t('hsOn') + (g.clients ? ' · ' + g.clients : '') : t('hsOff')}${g.ssid ? ' · ' + esc(g.ssid) : ''}${g.on && g.password ? ' · <b>' + esc(g.password) + '</b>' : ''}</p>${g.on && g.password ? `<img class="hs-qr" src="/casa/api/guest/qr.svg?t=${Date.now()}" alt="QR">` : ''}<div class="row2">${g.on ? btn('guest', t('hsGuestOff'), 'data-on="0"') : btn('guest', t('hsGuestOn'), 'data-on="1"', 'primary')}</div>` : ''}`;
  } else if (d.type === 'server') {
    body = L2.cpus ? `<dl class="kv"><dt>${t('hsCpu')}</dt><dd>${Math.round(100 * L2.load / L2.cpus)}% (${L2.cpus})</dd><dt>${t('hsMem')}</dt><dd>${hsGb(L2.mem.used)} / ${hsGb(L2.mem.total)}</dd><dt>${t('hsDisk')}</dt><dd>${hsGb(L2.disk.used)} / ${hsGb(L2.disk.total)}</dd>${L2.temp ? `<dt>${t('hsTemp')}</dt><dd>${L2.temp} °C</dd>` : ''}<dt></dt><dd>${hsUpT(L2.uptime)}</dd></dl><div class="chips">${(L2.sites || []).map(x => `<span class="chip ${x.ok ? 'ok' : 'bad'}">${esc(x.host)}${x.ok ? '' : ' · ' + (x.code || '–')}</span>`).join('')}</div>` : `<p class="muted">${esc(hsLine(d))}</p>`;
  }
  const c = openSheet(`<section><h2>${esc(hsN(d.name))}</h2>${d.room ? `<p class="muted">${esc(hsN(d.room))}</p>` : ''}${body}<p class="err" id="hserr"></p><button class="btn wide" data-close>OK</button></section>`);
  c.querySelectorAll('.bar i[data-w]').forEach(i => { i.style.width = i.dataset.w + '%'; i.style.background = i.dataset.c; });   // CSSOM, allowed by the CSP
  c.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
    if (b.dataset.q && !confirm(t('hsSure'))) return;
    const body2 = { action: b.dataset.act }; if (b.dataset.key) body2.key = b.dataset.key; if (b.dataset.on) body2.on = b.dataset.on === '1';
    b.disabled = true; try { await hsApi('/devices/' + encodeURIComponent(d.mac) + '/action', body2); c.querySelector('#hserr').textContent = t('hsSent'); } catch (e) { c.querySelector('#hserr').textContent = hsErr(e); }
    b.disabled = false; if (['guest', 'axon', 'axoff'].includes(body2.action)) setTimeout(() => houseBox(box), 2500);
  });
  c.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
  if (!fam && ['computer', 'tv', 'router'].includes(d.type)) hsRules(d, c.querySelector('#hserr'));
}
// smart rules per device (engine: deviceRules), each one a setting the owner switches on
async function hsRules(d, before) {
  let r; try { r = await hsApi('/devices/' + encodeURIComponent(d.mac) + '/rules'); } catch { return; }
  const tm = (k, v) => `<input type="time" step="60" data-rk="${k}" value="${esc(v || '')}">`;
  const sw = (k, label, extra = '') => `<label class="sw"><input type="checkbox" data-rk="${k}" ${r[k] ? 'checked' : ''}><span><b>${label}</b></span></label>${extra}`;
  let h = '';
  if (d.type === 'computer') h = sw('sleepOn', t('hrSleep'), tm('sleepTime', r.sleepTime)) + (d.wifi ? '' : sw('wakeOn', t('hrWake'), tm('wakeTime', r.wakeTime)) + sw('wakeHomeOnly', t('hrHome')));
  if (d.type === 'tv') h = sw('offOn', t('hrTvOff'), tm('offTime', r.offTime)) + `<p class="muted">${r.timerUntil && r.timerUntil > Date.now() ? t('hrTimerOn', { t: new Date(r.timerUntil).toTimeString().slice(0, 5) }) : t('hrTimer')}</p><div class="row3">${[30, 60, 90].map(m => `<button type="button" class="btn" data-timer="${m}">${m} min</button>`).join('')}</div>`;
  if (d.type === 'router') h = `<label>${t('hrGuest')}<input type="number" min="0" max="48" step="1" inputmode="numeric" data-rk="guestHours" value="${r.guestHours || 0}"></label>`;
  before.insertAdjacentHTML('beforebegin', `<div class="hs-rules"><h3>${t('hrT')}</h3>${h}<p class="muted" id="hrmsg"></p></div>`);
  const box = before.previousElementSibling, msg = box.querySelector('#hrmsg');
  const save = async body => { try { await hsApi('/devices/' + encodeURIComponent(d.mac) + '/rules', body, 'PUT'); msg.textContent = t('saved'); } catch (e) { msg.textContent = hsErr(e); } };
  box.querySelectorAll('[data-rk]').forEach(i => i.onchange = () => save({ [i.dataset.rk]: i.type === 'checkbox' ? i.checked : i.type === 'number' ? Number(i.value) : i.value }));
  box.querySelectorAll('[data-timer]').forEach(b => b.onclick = async () => { await save({ timerUntil: Number(b.dataset.timer) }); msg.textContent = t('hrTimerOn', { t: new Date(Date.now() + b.dataset.timer * 60000).toTimeString().slice(0, 5) }); });
}

// ── the five house automations (engine settings): Echo morning briefing, warm on the way home, TV forgotten on,
//    camera motion while away, DWD weather warnings ──
Object.assign(L.de, { geoComing: 'Auf dem Heimweg (z. B. beim Verlassen der Arbeit)', hzT: 'Automatisch im Haus', hzBrief: 'Echo: Guten-Morgen-Ansage', hzBriefP: 'Wetter, Müllabfuhr, Temperatur im Haus, Spülmaschine. Auf Deutsch, nur wenn jemand zu Hause ist.', hzWork: 'Arbeitstage', hzWe: 'Wochenende', hzNow: 'Heute würde Echo sagen:', hzComing: 'Auf dem Heimweg vorheizen', hzComingP: 'Ein iPhone-Kurzbefehl (Einstellungen > Standort) meldet "auf dem Heimweg": alle Räume auf diese Temperatur, für so viele Stunden (das Schlafzimmer nachts nicht).', hzHours: 'Stunden', hzTv: 'Fernseher vergessen: aus, wenn niemand zu Hause ist, nach', hzCam: 'Kamera: Bewegung im Hof nur melden, wenn niemand zu Hause ist (Push, mit Link zur Aufnahme)', hzWx: 'Amtliche Wetterwarnungen (DWD)', hzWxEcho: 'auch auf dem Echo ansagen', hzLevelL: 'Welche Warnungen', hzLevel: { minor: 'ab gering', moderate: 'ab mittel', severe: 'nur schwer' } });
Object.assign(L.en, { geoComing: 'On the way home (e.g. leaving work)', hzT: 'Automatic in the house', hzBrief: 'Echo: good-morning briefing', hzBriefP: 'Weather, waste collection, house temperature, dishwasher. In German, only when someone is home.', hzWork: 'Workdays', hzWe: 'Weekend', hzNow: 'Today Echo would say:', hzComing: 'Preheat on the way home', hzComingP: 'An iPhone Shortcut (Settings > Location) reports "on the way home": every room to this temperature, for this many hours (not the bedroom at night).', hzHours: 'hours', hzTv: 'TV forgotten on: off when nobody is home, after', hzCam: 'Camera: report motion in the yard only when nobody is home (push, with a link to the recording)', hzWx: 'Official weather warnings (DWD)', hzWxEcho: 'also announce on the Echo', hzLevelL: 'Which warnings', hzLevel: { minor: 'from minor', moderate: 'from moderate', severe: 'severe only' } });
Object.assign(L.ro, { geoComing: 'Plec spre casa (de ex. cand ies de la munca)', hzT: 'Automat in casa', hzBrief: 'Echo: briefing de dimineata', hzBriefP: 'Vremea, gunoiul, temperatura din casa, masina de vase. In germana (Echo stie doar germana), doar cand e cineva acasa.', hzWork: 'Zile lucratoare', hzWe: 'Weekend', hzNow: 'Azi Echo ar spune:', hzComing: 'Incalzeste cand vin spre casa', hzComingP: 'O scurtatura pe iPhone (Setari > Locatie) anunta "plec spre casa": toate camerele la temperatura asta, atatea ore (dormitorul nu, noaptea).', hzHours: 'ore', hzTv: 'Televizor uitat pornit: oprit cand nu e nimeni acasa, dupa', hzCam: 'Camera: miscare in curte anuntata doar cand nu e nimeni acasa (push, cu link la inregistrare)', hzWx: 'Avertizari meteo oficiale (DWD)', hzWxEcho: 'spuse si pe Echo (in germana)', hzLevelL: 'Ce avertizari', hzLevel: { minor: 'de la mica', moderate: 'de la moderata', severe: 'doar mare' } });
// ── who runs the heating (owner's house, plan B): Home decides, the house engine writes and stays the backup ──
Object.assign(L.de, { enT: 'Wer steuert die Heizung', enHome: 'Home (diese App)', enCasa: 'Hausautomatik (bisher)', enP: 'Mit „Home“ bestimmt diese App die Temperatur jedes Raums: Zeitplan, Vorheizen nach Außentemperatur, Feiertage, freie Tage, Kalender. Die Hausautomatik schreibt die Werte weiter über HomeKit und bleibt Reserve: Meldet sich Home 10 Minuten nicht, heizt sie wieder nach ihrem eigenen Plan und schickt eine Nachricht. Nie unter dem Mindestwert; Handänderungen, offene Fenster, PC an, „Auf dem Heimweg“ gelten weiter.', enOk: 'Home sendet die Temperaturen (zuletzt vor {m} Min.).', enBad: 'Home sendet gerade keine Temperaturen: die Hausautomatik heizt nach ihrem Plan.', enSh: 'Probelauf seit {d}: {p} % der Zeit gleiche Temperatur; Abweichungen: {n}.', enNo: 'Home sendet gerade keine Temperaturen. Bitte in einer Minute noch einmal.', enDone: 'Umgestellt.' });
Object.assign(L.en, { enT: 'Who runs the heating', enHome: 'Home (this app)', enCasa: 'House automation (so far)', enP: 'With "Home" this app decides the temperature of every room: schedule, preheating by the outside temperature, holidays, days off, calendar. The house automation keeps writing the values through HomeKit and stays the backup: if Home is silent for 10 minutes it heats by its own plan again and sends a message. Never below the minimum; hand changes, open windows, PC on and "On the way home" still count.', enOk: 'Home is sending the temperatures (last {m} min ago).', enBad: 'Home is not sending temperatures right now: the house automation heats by its own plan.', enSh: 'Trial run since {d}: same temperature {p} % of the time; differences: {n}.', enNo: 'Home is not sending temperatures right now. Please try again in a minute.', enDone: 'Switched.' });
Object.assign(L.ro, { enT: 'Cine conduce incalzirea', enHome: 'Home (aplicatia aceasta)', enCasa: 'Automatizarea casei (pana acum)', enP: 'Cu „Home” aplicatia aceasta hotaraste temperatura fiecarei camere: program, pornire din timp dupa temperatura de afara, sarbatori, zile libere, calendar. Automatizarea casei scrie mai departe valorile prin HomeKit si ramane rezerva: daca Home nu raspunde 10 minute, incalzeste iar dupa programul ei si trimite un mesaj. Niciodata sub minim; schimbarile de mana, geamurile deschise, PC pornit si „Plec spre casa” raman valabile.', enOk: 'Home trimite temperaturile (ultima data acum {m} min).', enBad: 'Home nu trimite acum temperaturi: automatizarea casei incalzeste dupa programul ei.', enSh: 'Proba din {d}: aceeasi temperatura {p} % din timp; diferente: {n}.', enNo: 'Home nu trimite acum temperaturi. Incearca din nou peste un minut.', enDone: 'Schimbat.' });
async function houseEngine(el) {
  let e; try { e = await api('/api/engine'); } catch { return; }
  const box = document.createElement('form'); box.className = 'card'; box.id = 'enf'; el.before(box);
  const draw = () => {
    const sh = e.shadow, tot = sh ? sh.same + sh.diff : 0, ago = e.wantsAt ? Math.max(0, Math.round((Date.now() - e.wantsAt) / 60000)) : null;
    const rb = (v, label) => `<label class="sw"><input type="radio" name="src" value="${v}" ${e.source === v ? 'checked' : ''}><span><b>${label}</b></span></label>`;
    box.innerHTML = `<h3>${t('enT')}</h3>${rb('home', t('enHome'))}${rb('casa', t('enCasa'))}<p class="muted">${t('enP')}</p>
      ${e.source === 'home' ? `<p class="${e.homeOk ? 'muted' : 'warn'}">${e.homeOk ? t('enOk', { m: ago ?? 0 }) : t('enBad')}</p>` : ''}
      ${sh && tot ? `<p class="muted"><small>${t('enSh', { d: new Date(sh.since).toLocaleString(lang, { weekday: 'short', hour: '2-digit', minute: '2-digit' }), p: Math.round(sh.same / tot * 100), n: sh.eps })}</small></p>` : ''}<p class="err" id="enerr"></p>`;
    box.querySelectorAll('input[name=src]').forEach(r => r.onchange = async () => {
      try { e = await api('/api/engine', { source: r.value }); draw(); box.querySelector('#enerr').textContent = t('enDone'); }
      catch (x) { draw(); box.querySelector('#enerr').textContent = /nohome|409/.test(String(x && (x.message || x))) ? t('enNo') : hsErr(x); } });
  };
  draw();
}
async function houseAuto(el) {
  if (!el) return;
  houseEngine(el);
  let a; try { a = await api('/api/house/auto'); } catch { el.remove(); return; }
  const ck = (n, v, label) => `<label class="sw"><input type="checkbox" name="${n}" ${v ? 'checked' : ''}><span><b>${label}</b></span></label>`;
  el.innerHTML = `<form class="card" id="haf"><h3>${t('hzT')}</h3>
    ${ck('b_on', a.briefing.on, t('hzBrief'))}<p class="muted">${t('hzBriefP')}</p>
    <div class="row2"><label>${t('hzWork')}<input type="time" name="b_time" value="${esc(a.briefing.time)}"></label><label>${t('hzWe')}<input type="time" name="b_we" value="${esc(a.briefing.weekendTime)}"></label></div>
    <p class="muted"><small>${t('hzNow')} „${esc(a.briefingText || '')}“</small></p>
    ${ck('c_on', a.coming.on, t('hzComing'))}<p class="muted">${t('hzComingP')}</p>
    <div class="row2"><label>°C<input type="number" name="c_temp" min="18" max="24" step="0.5" inputmode="decimal" value="${a.coming.temp}"></label><label>${t('hzHours')}<input type="number" name="c_hours" min="1" max="6" step="1" inputmode="numeric" value="${a.coming.hours}"></label></div>
    ${ck('t_on', a.tvAway.on, t('hzTv'))}<label>min<input type="number" name="t_min" min="5" max="120" step="5" inputmode="numeric" value="${a.tvAway.minutes}"></label>
    ${ck('k_on', a.camAway.on, t('hzCam'))}
    ${ck('w_on', a.weather.on, t('hzWx'))}${ck('w_echo', a.weather.echo, t('hzWxEcho'))}
    <label>${t('hzLevelL')}<select name="w_level">${['minor', 'moderate', 'severe'].map(l => `<option value="${l}" ${a.weather.level === l ? 'selected' : ''}>${t('hzLevel')[l]}</option>`).join('')}</select></label>
    <p class="err" id="haerr"></p><button class="btn">${t('save')}</button></form>`;
  const f = el.querySelector('#haf');
  f.onsubmit = async e => { e.preventDefault(); try {
    await api('/api/house/auto', { briefing: { on: f.b_on.checked, time: f.b_time.value, weekendTime: f.b_we.value }, coming: { on: f.c_on.checked, temp: Number(f.c_temp.value), hours: Number(f.c_hours.value) }, tvAway: { on: f.t_on.checked, minutes: Number(f.t_min.value) }, camAway: { on: f.k_on.checked }, weather: { on: f.w_on.checked, echo: f.w_echo.checked, level: f.w_level.value } });
    f.querySelector('#haerr').textContent = t('saved'); } catch (x) { f.querySelector('#haerr').textContent = hsErr(x); } };
}
