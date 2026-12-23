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
    <h4>${t('vcMiss')}</h4>${v.misses.length ? v.misses.map(x => `<div class="vcw"><span>„${esc(x.text)}“${x.who ? ' · ' + esc(x.who) : ''}</span></div>`).join('') + `<button class="btn small" id="vcclr">${t('vcClear')}</button>` : `<p class="muted">${t('vcNoMiss')}</p>`}
    <div id="vcax"></div><div id="vcios"></div>`;
  alexaSection(el.querySelector('#vcax'));
  if (window.iosSection) iosSection(el.querySelector('#vcios'));
  const save = b => api('/api/voice/cfg', b).then(() => voiceSection(el));
  el.querySelector('#vcon').onchange = e => save({ on: e.target.checked });
  el.querySelector('#vcask').onchange = e => save({ askIn: e.target.value });
  el.querySelector('#vcair').onchange = e => save({ airMax: Number(e.target.value) });
  el.querySelectorAll('[data-vcf]').forEach(b => b.onclick = () => save({ forget: b.dataset.vcf }));
  const clr = el.querySelector('#vcclr'); if (clr) clr.onclick = () => save({ clearMisses: true });
}
// Alexa (0.108.0): a skill of one's own in the free Amazon developer account sends what was said to Home. German only.
Object.assign(L.de, { axT: 'Alexa', axP: 'Mit einem eigenen Alexa-Skill (kostenlos, nur für dein Amazon-Konto) versteht dein Echo dieselben Befehle. Nur Deutsch: Alexa kann kein Rumänisch.',
  axMake: 'Alexa verbinden', axNew: 'Neuen Link erzeugen (der alte geht nicht mehr)', axDrop: 'Trennen', axLink: 'Endpunkt (HTTPS)', axCopy: 'Kopieren', axCopied: 'Kopiert', axName: 'Aufrufname (zwei Wörter)',
  axModel: 'Modell herunterladen (JSON)', axNoPortal: 'Alexa braucht eine öffentliche HTTPS-Adresse: verbinde Home zuerst mit dem Portal (Optionen > Fernzugriff).',
  axSteps: ['Auf developer.amazon.com/alexa/console/ask mit demselben Amazon-Konto anmelden, das auf dem Echo ist (kostenlos).', '„Skill erstellen“: Name z. B. Meine Heizung, Sprache Deutsch (DE), Typ „Benutzerdefiniert“ (Custom), Hosting „Eigene bereitstellen“, Vorlage „Von Grund auf neu“.',
    'Links „Interaktionsmodell“ > „JSON-Editor“: die Datei von hier hineinziehen, „Modell speichern“, dann „Modell erstellen“.', '„Endpunkt“: HTTPS wählen, Standardregion = der Link oben, Zertifikat: „vertrauenswürdige Zertifizierungsstelle“. Speichern.',
    'Reiter „Testen“: auf „Entwicklung“ stellen. Fertig: „Alexa, sag {n}, Schlafzimmer auf 23 Grad.“', 'Ohne „sag {n}“: Alexa-App > Routinen > Wenn du sagst „Lüften im ganzen Haus“ > Aktion „Benutzerdefiniert“: „sag {n} lüften im ganzen Haus“.'],
  axLast: 'Zuletzt gehört: „{t}“, Antwort: „{r}“', axNever: 'Noch kein Aufruf von Alexa.', axPinned: 'Nur dieser Skill darf: {a}', axUnpin: 'Anderen Skill erlauben', axVcOff: 'Zuerst oben die Sprachbefehle einschalten.' });
Object.assign(L.en, { axT: 'Alexa', axP: 'With an Alexa skill of your own (free, only for your Amazon account) your Echo understands the same commands. German only: Alexa has no Romanian.',
  axMake: 'Connect Alexa', axNew: 'Make a new link (the old one stops working)', axDrop: 'Disconnect', axLink: 'Endpoint (HTTPS)', axCopy: 'Copy', axCopied: 'Copied', axName: 'Invocation name (two words)',
  axModel: 'Download the model (JSON)', axNoPortal: 'Alexa needs a public HTTPS address: link Home to the portal first (Options > Remote access).',
  axSteps: ['Sign in at developer.amazon.com/alexa/console/ask with the same Amazon account that is on the Echo (free).', '"Create skill": name e.g. Meine Heizung, language German (DE), type Custom, hosting "Provision your own", template "Start from scratch".',
    'Left "Interaction model" > "JSON Editor": drop the file from here, "Save model", then "Build model".', '"Endpoint": choose HTTPS, default region = the link above, certificate: "trusted certificate authority". Save.',
    'Tab "Test": set to "Development". Done: "Alexa, sag {n}, Schlafzimmer auf 23 Grad."', 'Without "sag {n}": Alexa app > Routines > When you say "Lüften im ganzen Haus" > action "Custom": "sag {n} lüften im ganzen Haus".'],
  axLast: 'Last heard: "{t}", answer: "{r}"', axNever: 'No call from Alexa yet.', axPinned: 'Only this skill may call: {a}', axUnpin: 'Allow another skill', axVcOff: 'First switch the voice commands on above.' });
Object.assign(L.ro, { axT: 'Alexa', axP: 'Cu un skill Alexa propriu (gratuit, doar pentru contul tau Amazon) Echo intelege aceleasi comenzi. Doar in germana: Alexa nu stie romana.',
  axMake: 'Leaga Alexa', axNew: 'Link nou (cel vechi nu mai merge)', axDrop: 'Deconecteaza', axLink: 'Endpoint (HTTPS)', axCopy: 'Copiaza', axCopied: 'Copiat', axName: 'Numele de apel (doua cuvinte)',
  axModel: 'Descarca modelul (JSON)', axNoPortal: 'Alexa are nevoie de o adresa HTTPS publica: leaga intai Home de portal (Optiuni > Acces de oriunde).',
  axSteps: ['Intra pe developer.amazon.com/alexa/console/ask cu acelasi cont Amazon care e pe Echo (gratuit).', '„Skill erstellen“ (Create skill): nume de ex. Meine Heizung, limba Deutsch (DE), tip „Benutzerdefiniert“ (Custom), hosting „Eigene bereitstellen“ (Provision your own), sablon „Von Grund auf neu“.',
    'In stanga „Interaktionsmodell“ > „JSON-Editor“: trage fisierul de aici, „Modell speichern“, apoi „Modell erstellen“.', '„Endpunkt“: alege HTTPS, regiunea standard = linkul de sus, certificat: „vertrauenswürdige Zertifizierungsstelle“. Salveaza.',
    'Fila „Testen“: pune pe „Entwicklung“. Gata: „Alexa, sag {n}, Schlafzimmer auf 23 Grad.“', 'Fara „sag {n}“: aplicatia Alexa > Routinen > Wenn du sagst „Lüften im ganzen Haus“ > actiunea „Benutzerdefiniert“: „sag {n} lüften im ganzen Haus“.'],
  axLast: 'Ultima data a auzit: „{t}”, raspuns: „{r}”', axNever: 'Alexa nu a apelat inca.', axPinned: 'Doar acest skill are voie: {a}', axUnpin: 'Permite alt skill', axVcOff: 'Porneste intai comenzile vocale de mai sus.' });
async function alexaSection(el) {
  if (!el) return;
  let a; try { a = await api('/api/voice/alexa'); } catch { el.innerHTML = ''; return; }
  const portal = a.cloud ? (me && me.cloud ? location.origin : /\/\/(127\.|localhost|192\.168\.|10\.)/.test(a.cloud.url || '') ? null : a.cloud.url) : null;
  const link = a.key && (portal ? portal + '/hook/alexa/' + encodeURIComponent(a.cloud.house) + '/' + a.key : /^https:/.test(location.origin) ? location.origin + '/hook/alexa/' + a.key : null);
  const n = a.invocation;
  el.innerHTML = `<h4>${t('axT')}</h4><p class="muted small13">${t('axP')}</p>${a.on ? '' : `<p class="muted">${t('axVcOff')}</p>`}
    ${!a.key ? `<button class="btn small" id="axmk">${t('axMake')}</button>` : !link ? `<p>${t('axNoPortal')}</p>` : `
    <label>${t('axLink')}<div class="row2"><input readonly id="axlk" value="${esc(link)}"><button type="button" class="btn small" id="axcp">${t('axCopy')}</button></div></label>
    <label>${t('axName')}<div class="row2"><input id="axnm" value="${esc(n)}" maxlength="50"><button type="button" class="btn small" id="axns">OK</button></div></label>
    <p><a class="btn small" href="/api/voice/alexa-model" download="alexa-modell.json">${t('axModel')}</a></p>
    <ol class="muted small13">${t('axSteps').map(s => `<li>${esc(s.replaceAll('{n}', n))}</li>`).join('')}</ol>
    <p class="muted small13">${a.last ? esc(t('axLast', { t: a.last.text, r: a.last.reply })) : t('axNever')}</p>
    ${a.app ? `<p class="muted small13">${esc(t('axPinned', { a: a.app.slice(-12) }))} <button class="btn small" id="axun">${t('axUnpin')}</button></p>` : ''}
    <button class="btn small" id="axnew">${t('axNew')}</button> <button class="btn small" id="axdr">${t('axDrop')}</button>`}`;
  const post = b => api('/api/voice/alexa', b).then(() => alexaSection(el)).catch(() => alert(t('err')));
  const on = (id, f) => { const x = el.querySelector(id); if (x) x.onclick = f; };
  on('#axmk', () => post({ make: true })); on('#axnew', () => post({ make: true })); on('#axdr', () => post({ drop: true })); on('#axun', () => post({ unpin: true }));
  on('#axns', () => post({ invocation: el.querySelector('#axnm').value }));
  on('#axcp', async e => { const v = el.querySelector('#axlk').value; try { await navigator.clipboard.writeText(v); } catch { el.querySelector('#axlk').select(); document.execCommand('copy'); } e.target.textContent = t('axCopied'); });
}
