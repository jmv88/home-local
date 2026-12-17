// Sign-in security (0.101.0, owner 2026-12-17): passkeys (Face ID, fingerprint, Windows Hello) and one-time codes
// from an authenticator app as a second step after the password. Both optional, off by default.
Object.assign(L.de, { secT: 'Anmeldung und Sicherheit', secP: 'Schneller und sicherer anmelden: mit Face ID, Fingerabdruck oder Windows Hello statt Passwort, und auf Wunsch ein Code aus einer Authenticator-App nach dem Passwort.',
  pkT: 'Passkeys (Face ID, Fingerabdruck)', pkNone: 'Noch kein Passkey.', pkAdd: 'Dieses Gerät hinzufügen', pkName: 'Name für dieses Gerät (z. B. iPhone)', pkDel: 'Entfernen',
  pkAt: 'angelegt {d}', pkLast: 'zuletzt benutzt {d}', pkOther: 'für {h}', pkNo: 'Dieser Browser kann keine Passkeys, oder die Seite ist nicht über HTTPS geöffnet.', pkErr: 'Das hat nicht geklappt. Bitte noch einmal versuchen.',
  pkLogin: 'Mit Face ID oder Fingerabdruck anmelden', pkLoginErr: 'Anmeldung mit Passkey nicht möglich. Bitte mit Passwort anmelden.', pkRelay: 'Über das Home-Portal geöffnet: Passkeys und Codes stellst du im Portal ein, oder hier, wenn Home direkt geöffnet ist.',
  totpT: 'Code aus einer Authenticator-App', totpOffP: 'Nach dem Passwort fragt Home zusätzlich nach einem 6-stelligen Code (z. B. Google Authenticator, Microsoft Authenticator, 2FAS). Gestohlene Passwörter reichen dann nicht mehr.',
  totpOn: 'Eingeschaltet. Home fragt nach dem Passwort nach dem Code.', totpStart: 'Einschalten', totpScan: 'Diesen QR-Code mit der Authenticator-App scannen oder den Schlüssel eintippen:', totpCode: 'Code aus der App',
  totpConfirm: 'Bestätigen', totpBad: 'Der Code stimmt nicht. Uhrzeit am Handy prüfen und den neuen Code eingeben.', totpOffBtn: 'Ausschalten', totpPass: 'Passwort zum Ausschalten', totpLost: 'Handy verloren? Unter „Passwort vergessen“ ein neues Passwort setzen; dabei geht der Code-Schutz aus.',
  codeAsk: 'Code aus der Authenticator-App', codeWrong: 'Der Code stimmt nicht.', totpPwBad: 'Das Passwort stimmt nicht.' });
Object.assign(L.en, { secT: 'Sign-in and security', secP: 'Sign in faster and safer: with Face ID, fingerprint or Windows Hello instead of a password, and if you like a code from an authenticator app after the password.',
  pkT: 'Passkeys (Face ID, fingerprint)', pkNone: 'No passkey yet.', pkAdd: 'Add this device', pkName: 'Name for this device (e.g. iPhone)', pkDel: 'Remove',
  pkAt: 'added {d}', pkLast: 'last used {d}', pkOther: 'for {h}', pkNo: 'This browser cannot use passkeys, or the page is not opened over HTTPS.', pkErr: 'That did not work. Please try again.',
  pkLogin: 'Sign in with Face ID or fingerprint', pkLoginErr: 'Sign-in with a passkey is not possible. Please sign in with your password.', pkRelay: 'Opened through the Home portal: set passkeys and codes in the portal, or here when Home is opened directly.',
  totpT: 'Code from an authenticator app', totpOffP: 'After the password, Home also asks for a 6-digit code (e.g. Google Authenticator, Microsoft Authenticator, 2FAS). A stolen password is then not enough.',
  totpOn: 'Switched on. Home asks for the code after the password.', totpStart: 'Switch on', totpScan: 'Scan this QR code with the authenticator app or type in the key:', totpCode: 'Code from the app',
  totpConfirm: 'Confirm', totpBad: 'The code is not right. Check the time on the phone and enter the new code.', totpOffBtn: 'Switch off', totpPass: 'Password to switch off', totpLost: 'Lost your phone? Set a new password under "Forgot password"; this switches the code off.',
  codeAsk: 'Code from the authenticator app', codeWrong: 'The code is not right.', totpPwBad: 'The password is not right.' });
Object.assign(L.ro, { secT: 'Autentificare si siguranta', secP: 'Intri mai repede si mai sigur: cu Face ID, amprenta sau Windows Hello in loc de parola, si la alegere un cod dintr-o aplicatie de autentificare dupa parola.',
  pkT: 'Passkeys (Face ID, amprenta)', pkNone: 'Inca niciun passkey.', pkAdd: 'Adauga acest aparat', pkName: 'Nume pentru acest aparat (de ex. iPhone)', pkDel: 'Sterge',
  pkAt: 'adaugat {d}', pkLast: 'folosit ultima data {d}', pkOther: 'pentru {h}', pkNo: 'Acest browser nu poate folosi passkeys, sau pagina nu e deschisa prin HTTPS.', pkErr: 'Nu a mers. Te rog incearca din nou.',
  pkLogin: 'Intra cu Face ID sau amprenta', pkLoginErr: 'Intrarea cu passkey nu e posibila. Te rog intra cu parola.', pkRelay: 'Deschis prin portalul Home: passkeys si codurile le setezi in portal, sau aici cand Home e deschis direct.',
  totpT: 'Cod dintr-o aplicatie de autentificare', totpOffP: 'Dupa parola, Home cere si un cod de 6 cifre (de ex. Google Authenticator, Microsoft Authenticator, 2FAS). O parola furata nu mai ajunge.',
  totpOn: 'Pornit. Home cere codul dupa parola.', totpStart: 'Porneste', totpScan: 'Scaneaza acest cod QR cu aplicatia de autentificare sau scrie cheia:', totpCode: 'Codul din aplicatie',
  totpConfirm: 'Confirma', totpBad: 'Codul nu e corect. Verifica ora pe telefon si scrie codul nou.', totpOffBtn: 'Opreste', totpPass: 'Parola pentru oprire', totpLost: 'Ai pierdut telefonul? Pune o parola noua la „Ai uitat parola”; atunci codul se opreste.',
  codeAsk: 'Codul din aplicatia de autentificare', codeWrong: 'Codul nu e corect.', totpPwBad: 'Parola nu e corecta.' });

const pkOk = () => !!(window.PublicKeyCredential && window.isSecureContext && navigator.credentials);
const u8 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((String(s).length + 3) % 4)), c => c.charCodeAt(0));
const b64u8 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// login page: the passkey button (only where the browser can and this Home has passkeys for this address)
async function pkLoginButton(box, done) {
  if (!box || !pkOk()) return;
  let o; try { o = await api('/api/passkey-login', { op: 'options' }); } catch { return; }
  if (!o.has) return;
  box.innerHTML = `<button type="button" class="btn wide" id="pkgo">${t('pkLogin')}</button>`;
  box.querySelector('#pkgo').onclick = async () => {
    const err = document.getElementById('aerr');
    try {
      const fresh = await api('/api/passkey-login', { op: 'options' });
      const c = await navigator.credentials.get({ publicKey: { challenge: u8(fresh.challenge), rpId: fresh.rpId, userVerification: 'preferred', timeout: 60000 } });
      const r = c.response;
      await api('/api/passkey-login', { op: 'verify', cred: { id: c.id, clientDataJSON: b64u8(r.clientDataJSON), authenticatorData: b64u8(r.authenticatorData), signature: b64u8(r.signature) } });
      done();
    } catch (x) { if (err) err.textContent = t(x && x.code === 'wait' ? 'wait' : 'pkLoginErr'); }
  };
}

async function secSection(el) {
  if (!el) return;
  let v; try { v = await api('/api/security'); } catch { el.closest('section').remove(); return; }
  const loc = lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE';
  const d = ms => new Date(ms).toLocaleDateString(loc, { day: 'numeric', month: 'short', year: 'numeric' });
  if (v.relay) { el.innerHTML = `<p class="muted">${t('pkRelay')}</p>`; return; }
  el.innerHTML = `<p class="muted">${t('secP')}</p>
    <h4>${t('pkT')}</h4>
    ${v.passkeys.length ? `<ul class="fsl">${v.passkeys.map(k => `<li class="pkrow"><span><b>${esc(k.name || 'Passkey')}</b><br><span class="muted small13">${t('pkAt', { d: d(k.created) })}${k.last ? ' · ' + t('pkLast', { d: d(k.last) }) : ''}${k.rp !== v.host ? ' · ' + t('pkOther', { h: esc(k.rp) }) : ''}</span></span><button type="button" class="btn small" data-pkdel="${esc(k.id)}">${t('pkDel')}</button></li>`).join('')}</ul>` : `<p class="muted">${t('pkNone')}</p>`}
    ${pkOk() ? `<label>${t('pkName')}<input id="pkname" maxlength="40" autocomplete="off"></label><button type="button" class="btn" id="pkadd">${t('pkAdd')}</button>` : `<p class="muted small13">${t('pkNo')}</p>`}
    <p class="err" id="pkerr"></p>
    <h4>${t('totpT')}</h4><div id="totpb"></div>`;
  const perr = m => { el.querySelector('#pkerr').textContent = m; };
  el.querySelectorAll('[data-pkdel]').forEach(b => b.onclick = async () => { try { await api('/api/security', { op: 'pkDel', id: b.dataset.pkdel }); secSection(el); } catch { perr(t('pkErr')); } });
  const add = el.querySelector('#pkadd'); if (add) add.onclick = async () => {
    add.disabled = true; perr('');
    try {
      const o = await api('/api/security', { op: 'pkOptions' });
      const c = await navigator.credentials.create({ publicKey: { challenge: u8(o.challenge), rp: o.rp, user: { id: u8(o.user.id), name: o.user.name, displayName: o.user.displayName },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -8 }, { type: 'public-key', alg: -257 }], timeout: 60000, attestation: 'none',
        authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'preferred' }, excludeCredentials: o.exclude.map(id => ({ type: 'public-key', id: u8(id) })) } });
      await api('/api/security', { op: 'pkAdd', name: el.querySelector('#pkname').value, cred: { id: c.id, clientDataJSON: b64u8(c.response.clientDataJSON), attestationObject: b64u8(c.response.attestationObject) } });
      secSection(el);
    } catch { add.disabled = false; perr(t('pkErr')); }
  };
  const tb = el.querySelector('#totpb');
  const off = () => {
    tb.innerHTML = `<p class="muted">${t('totpOffP')}</p><button type="button" class="btn" id="totpgo">${t('totpStart')}</button>`;
    tb.querySelector('#totpgo').onclick = async () => {
      let n; try { n = await api('/api/security', { op: 'totpNew' }); } catch { return; }
      tb.innerHTML = `<p>${t('totpScan')}</p><div class="totpqr">${n.svg}</div><p class="totpkey"><b>${esc(n.secret)}</b></p>
        <form id="totpf" class="row2"><input name="c" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456" aria-label="${t('totpCode')}"><button class="btn primary">${t('totpConfirm')}</button></form><p class="err" id="totperr"></p>`;
      tb.querySelector('#totpf').onsubmit = async e => { e.preventDefault(); try { await api('/api/security', { op: 'totpOn', code: e.target.c.value }); secSection(el); } catch { tb.querySelector('#totperr').textContent = t('totpBad'); } };
    };
  };
  const on = () => {
    tb.innerHTML = `<p><b>${t('totpOn')}</b></p><p class="muted small13">${t('totpLost')}</p>
      <form id="totpx"><label>${t('totpPass')}<input name="p" type="password" autocomplete="current-password" required></label><button class="btn">${t('totpOffBtn')}</button></form><p class="err" id="totperr"></p>`;
    tb.querySelector('#totpx').onsubmit = async e => { e.preventDefault(); try { await api('/api/security', { op: 'totpOff', pass: e.target.p.value }); secSection(el); } catch { tb.querySelector('#totperr').textContent = t('totpPwBad'); } };
  };
  (v.totp ? on : off)();
}
