// Voice commands (owner 2026-12-21): type or dictate (the phone keyboard's microphone) a command in German or Romanian.
// Home says back what it understood and does it; unknown words are asked about and learned. Off until switched on.
Object.assign(L.de, { vcT: 'Befehl', vcP: 'Sag oder schreib, was die Heizung tun soll.', vcPh: 'z. B. Bad auf 23 Grad bis 20 Uhr', vcGo: 'Los', vcMic: 'Tipp auf das Mikrofon der Tastatur, um zu sprechen.',
  vcEx: 'Beispiele: „Heizung aus, wir lüften“ · „Schlafzimmer 19 Grad bis 6 Uhr“ · „ein Grad wärmer im Büro“ · „Wie warm ist es im Bad?“ · „Wir sind um 18 Uhr zu Hause“',
  vcSet: 'Sprachbefehle', vcOn: 'Befehle in Deutsch und Rumänisch verstehen', vcOnP: 'Ohne KI und ohne Cloud: Home kennt die Sätze selbst. Was es nicht versteht, fragt es nach und lernt es.',
  vcAsk: 'Bei einem unbekannten Wort nachfragen in', vcAskO: 'der anderen Sprache', vcAskS: 'derselben Sprache', vcAir: 'Lüften ohne Zeitangabe: Heizung höchstens aus für',
  vcAirP: 'Sie geht früher wieder an, sobald der Raum wärmer wird (Fenster zu).', vcMin: '{m} Minuten', vcWords: 'Gelernte Wörter', vcNoWords: 'Noch keine.', vcForget: 'Vergessen',
  vcMiss: 'Nicht verstanden (zum Lernen)', vcNoMiss: 'Nichts.', vcClear: 'Liste leeren', vcOff: 'Sprachbefehle sind aus. Einschalten unter Optionen.' });
Object.assign(L.en, { vcT: 'Command', vcP: 'Say or type what the heating should do.', vcPh: 'e.g. Bad auf 23 Grad bis 20 Uhr', vcGo: 'Go', vcMic: 'Tap the keyboard microphone to speak.',
  vcEx: 'Examples (German or Romanian): „Heizung aus, wir lüften“ · „Schlafzimmer 19 Grad bis 6 Uhr“ · „un grad mai cald in birou“ · „cat e de cald in baie?“',
  vcSet: 'Voice commands', vcOn: 'Understand commands in German and Romanian', vcOnP: 'No AI and no cloud: Home knows the sentences itself. What it does not understand it asks about and learns.',
  vcAsk: 'Ask about an unknown word in', vcAskO: 'the other language', vcAskS: 'the same language', vcAir: 'Airing without a time: heating off for at most',
  vcAirP: 'It comes back earlier as soon as the room warms again (window shut).', vcMin: '{m} minutes', vcWords: 'Learned words', vcNoWords: 'None yet.', vcForget: 'Forget',
  vcMiss: 'Not understood (to learn)', vcNoMiss: 'Nothing.', vcClear: 'Clear the list', vcOff: 'Voice commands are off. Switch them on in Options.' });
Object.assign(L.ro, { vcT: 'Comanda', vcP: 'Spune sau scrie ce sa faca incalzirea.', vcPh: 'de ex. baia pe 23 de grade pana la 8 seara', vcGo: 'Trimite', vcMic: 'Apasa microfonul de pe tastatura ca sa vorbesti.',
  vcEx: 'Exemple: „aerisire in toata casa“ · „dormitorul pe 19 pana la 6 dimineata“ · „un grad mai cald in birou“ · „cat e de cald in baie?“ · „venim acasa la 6 seara“',
  vcSet: 'Comenzi vocale', vcOn: 'Intelege comenzi in germana si romana', vcOnP: 'Fara AI si fara cloud: Home cunoaste singur frazele. Ce nu intelege intreaba si invata.',
  vcAsk: 'La un cuvant necunoscut intreaba in', vcAskO: 'cealalta limba', vcAskS: 'aceeasi limba', vcAir: 'Aerisire fara timp spus: caldura oprita cel mult',
  vcAirP: 'Porneste mai devreme, imediat ce camera se incalzeste din nou (geamuri inchise).', vcMin: '{m} minute', vcWords: 'Cuvinte invatate', vcNoWords: 'Inca niciunul.', vcForget: 'Uita',
  vcMiss: 'Neintelese (de invatat)', vcNoMiss: 'Nimic.', vcClear: 'Goleste lista', vcOff: 'Comenzile vocale sunt oprite. Le pornesti din Optiuni.' });
// the button on the home page
function voiceScene() {
  return `<button class="scene wide" data-vcscene="1"><span class="acc-ic">${I.mic || I.chat || ''}</span><b>${t('vcT')}</b><small>${t('vcP')}</small></button>`;
}
function voiceBind(root, after) {
  root.querySelectorAll('[data-vcscene]').forEach(b => b.onclick = () => voiceSheet(after || (() => refresh())));
}
function voiceSheet(done) {
  const c = openSheet(`<h2>${t('vcT')}</h2><div id="vclog" class="vclog"></div>
    <form id="vcf" class="vcrow"><input id="vcin" autocomplete="off" enterkeyhint="send" placeholder="${esc(t('vcPh'))}"><button class="btn primary" id="vcgo">${t('vcGo')}</button></form>
    <p class="muted small13">${t('vcMic')}</p><p class="muted small13">${esc(t('vcEx'))}</p>`);
  const log = c.querySelector('#vclog'), inp = c.querySelector('#vcin');
  const add = (who, text) => { const d = document.createElement('div'); d.className = 'vcmsg ' + who; d.textContent = text; log.appendChild(d); log.scrollTop = log.scrollHeight; };
  c.querySelector('#vcf').onsubmit = async e => {
    e.preventDefault(); const text = inp.value.trim(); if (!text) return;
    add('me', text); inp.value = ''; const go = c.querySelector('#vcgo'); go.disabled = true;
    try { const r = await api('/api/voice', { text }); add('home', r.off ? t('vcOff') : r.reply); if (r.done) setTimeout(done, 1500); }
    catch (x) { add('home', t('err')); }
    go.disabled = false; inp.focus();
  };
  setTimeout(() => inp.focus(), 200);
}
// Options: on/off, the language of the questions, airing time, learned words and what was not understood
async function voiceSection(el) {
  if (!el) return;
  let v; try { v = await api('/api/voice'); } catch { el.innerHTML = ''; return; }
  const c = v.cfg;
  el.innerHTML = `<label class="sw"><input type="checkbox" id="vcon"${c.on ? ' checked' : ''}><span>${t('vcOn')}</span></label><p class="muted small13">${t('vcOnP')}</p>
    <label>${t('vcAsk')}<select id="vcask"><option value="other"${c.askIn !== 'same' ? ' selected' : ''}>${t('vcAskO')}</option><option value="same"${c.askIn === 'same' ? ' selected' : ''}>${t('vcAskS')}</option></select></label>
    <label>${t('vcAir')}<select id="vcair">${[10, 15, 20, 30, 45, 60].map(m => `<option value="${m}"${m === c.airMax ? ' selected' : ''}>${t('vcMin', { m })}</option>`).join('')}</select></label>
    <p class="muted small13">${t('vcAirP')}</p>
    <h4>${t('vcWords')}</h4>${Object.keys(v.words).length ? Object.entries(v.words).map(([w, k]) => `<div class="vcw"><span>${esc(w)} = ${esc(k)}</span><button class="btn small" data-vcf="${esc(w)}">${t('vcForget')}</button></div>`).join('') : `<p class="muted">${t('vcNoWords')}</p>`}
    <h4>${t('vcMiss')}</h4>${v.misses.length ? v.misses.map(x => `<div class="vcw"><span>„${esc(x.text)}“${x.who ? ' · ' + esc(x.who) : ''}</span></div>`).join('') + `<button class="btn small" id="vcclr">${t('vcClear')}</button>` : `<p class="muted">${t('vcNoMiss')}</p>`}`;
  const save = b => api('/api/voice/cfg', b).then(() => voiceSection(el));
  el.querySelector('#vcon').onchange = e => save({ on: e.target.checked });
  el.querySelector('#vcask').onchange = e => save({ askIn: e.target.value });
  el.querySelector('#vcair').onchange = e => save({ airMax: Number(e.target.value) });
  el.querySelectorAll('[data-vcf]').forEach(b => b.onclick = () => save({ forget: b.dataset.vcf }));
  const clr = el.querySelector('#vcclr'); if (clr) clr.onclick = () => save({ clearMisses: true });
}
