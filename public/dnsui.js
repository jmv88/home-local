// DNS filter page in Settings (0.94.0, owner 2026-12-15): on/off, pause, what was blocked, exceptions, lists, encrypted upstream
Object.assign(L.de, { dnsT: 'Werbe- und Tracking-Filter (DNS)',
  dnsP: 'Home beantwortet die Namensfragen aller Geräte im Haus. Adressen von Werbung, Tracking, Telemetrie und Schadsoftware gibt es dann nicht mehr; alles andere geht verschlüsselt (DNS über HTTPS) ins Internet, der Internetanbieter sieht nicht mehr, welche Seiten ihr öffnet. Werbung, die vom selben Server kommt wie der Inhalt (YouTube, Facebook), kann ein DNS-Filter nicht trennen.',
  dnsOn: 'Filter eingeschaltet', dnsRun: 'Läuft auf {a}', dnsOff: 'Aus', dnsToday: 'Heute: {q} Anfragen, {b} blockiert ({p} %), {c} % aus dem Zwischenspeicher, im Schnitt {ms} ms nach draußen.',
  dnsPause: '5 Minuten pausieren', dnsPaused: 'Pausiert bis {t}', dnsResume: 'Weiter filtern', dnsUp: 'Verschlüsselt fragen bei', dnsLists: 'Sperrlisten (täglich aktualisiert)', dnsEntries: '{n} Einträge',
  dnsL_pro: 'Werbung, Tracking, Telemetrie (HaGeZi Pro, empfohlen)', dnsL_tif: 'Schadsoftware, Phishing, Betrug (HaGeZi Threat)', dnsL_light: 'Nur das Nötigste (HaGeZi Light)', dnsL_proplus: 'Strenger (HaGeZi Pro++)',
  dnsBypass: 'Umgehungen abschalten (iCloud Privat-Relay, eigenes DNS im Firefox)', dnsTop: 'Heute am häufigsten blockiert', dnsLast: 'Zuletzt blockiert', dnsAllowBtn: 'Erlauben', dnsNone: 'Noch nichts.',
  dnsAllow: 'Immer erlauben', dnsBlock: 'Immer sperren', dnsAdd: 'Hinzufügen', dnsName: 'z. B. beispiel.de', dnsBad: 'Das ist kein gültiger Name.',
  dnsHow: 'Für das ganze Haus: im Router als DNS-Server die Adresse dieses Rechners eintragen (FRITZ!Box: Internet > Zugangsdaten > DNS-Server; bevorzugt dieser Rechner, alternativ 9.9.9.9). Fällt Home aus, nimmt der Router den alternativen Server und das Internet geht weiter.' });
Object.assign(L.en, { dnsT: 'Ad and tracking filter (DNS)',
  dnsP: 'Home answers the name questions of every device in the house. Addresses of ads, tracking, telemetry and malware then do not exist; everything else goes out to the internet encrypted (DNS over HTTPS), so your internet provider no longer sees which sites you open. Ads that come from the same server as the content (YouTube, Facebook) cannot be separated by a DNS filter.',
  dnsOn: 'Filter on', dnsRun: 'Running on {a}', dnsOff: 'Off', dnsToday: 'Today: {q} questions, {b} blocked ({p} %), {c} % from the cache, {ms} ms on average to the outside.',
  dnsPause: 'Pause for 5 minutes', dnsPaused: 'Paused until {t}', dnsResume: 'Filter again', dnsUp: 'Ask encrypted at', dnsLists: 'Block lists (updated daily)', dnsEntries: '{n} entries',
  dnsL_pro: 'Ads, tracking, telemetry (HaGeZi Pro, recommended)', dnsL_tif: 'Malware, phishing, scams (HaGeZi Threat)', dnsL_light: 'Only the essentials (HaGeZi Light)', dnsL_proplus: 'Stricter (HaGeZi Pro++)',
  dnsBypass: 'Turn off workarounds (iCloud Private Relay, Firefox\'s own DNS)', dnsTop: 'Blocked most often today', dnsLast: 'Blocked last', dnsAllowBtn: 'Allow', dnsNone: 'Nothing yet.',
  dnsAllow: 'Always allow', dnsBlock: 'Always block', dnsAdd: 'Add', dnsName: 'e.g. example.com', dnsBad: 'That is not a valid name.',
  dnsHow: 'For the whole house: enter this computer\'s address as DNS server in the router (FRITZ!Box: Internet > Account Information > DNS Server; preferred this computer, alternative 9.9.9.9). If Home is down, the router takes the alternative server and the internet keeps working.' });
Object.assign(L.ro, { dnsT: 'Filtru de reclame si urmarire (DNS)',
  dnsP: 'Home raspunde la intrebarile de nume ale tuturor aparatelor din casa. Adresele de reclame, urmarire, telemetrie si malware nu mai exista; restul pleaca criptat in internet (DNS over HTTPS), iar furnizorul de internet nu mai vede ce site-uri deschideti. Reclamele care vin de pe acelasi server ca si continutul (YouTube, Facebook) nu pot fi separate de un filtru DNS.',
  dnsOn: 'Filtru pornit', dnsRun: 'Ruleaza pe {a}', dnsOff: 'Oprit', dnsToday: 'Azi: {q} intrebari, {b} blocate ({p} %), {c} % din memorie, in medie {ms} ms spre internet.',
  dnsPause: 'Pauza 5 minute', dnsPaused: 'In pauza pana la {t}', dnsResume: 'Filtreaza din nou', dnsUp: 'Intreaba criptat la', dnsLists: 'Liste de blocare (actualizate zilnic)', dnsEntries: '{n} intrari',
  dnsL_pro: 'Reclame, urmarire, telemetrie (HaGeZi Pro, recomandat)', dnsL_tif: 'Malware, phishing, inselatorii (HaGeZi Threat)', dnsL_light: 'Doar strictul necesar (HaGeZi Light)', dnsL_proplus: 'Mai strict (HaGeZi Pro++)',
  dnsBypass: 'Opreste ocolirile (iCloud Private Relay, DNS-ul propriu din Firefox)', dnsTop: 'Cele mai blocate azi', dnsLast: 'Blocate ultima data', dnsAllowBtn: 'Permite', dnsNone: 'Nimic inca.',
  dnsAllow: 'Permite mereu', dnsBlock: 'Blocheaza mereu', dnsAdd: 'Adauga', dnsName: 'ex. exemplu.ro', dnsBad: 'Acesta nu e un nume valid.',
  dnsHow: 'Pentru toata casa: in router treci ca server DNS adresa acestui calculator (FRITZ!Box: Internet > Date de acces > Server DNS; preferat acest calculator, alternativ 9.9.9.9). Daca Home cade, routerul ia serverul alternativ si internetul merge mai departe.' });

async function dnsSection(el) {
  if (!el) return;
  let v; try { v = await api('/api/dns'); } catch { const s = el.closest('section'); if (s) s.remove(); return; }
  const tm = ms => new Date(ms).toLocaleTimeString(lang === 'en' ? 'en-GB' : lang === 'ro' ? 'ro-RO' : 'de-DE', { hour: '2-digit', minute: '2-digit' });
  const T = v.today, pct = x => T.q ? Math.round(x * 100 / T.q) : 0;
  const names = (arr, btn) => arr.length ? `<ul class="dnsl">${arr.map(x => `<li><span>${esc(x.name || x)}${x.n ? ` <b>${x.n}</b>` : ''}</span>${btn ? `<button class="btn small" data-dk="${btn}" data-dn="${esc(x.name || x)}">${btn === 'allowAdd' ? t('dnsAllowBtn') : '×'}</button>` : ''}</li>`).join('')}</ul>` : `<p class="muted small13">${t('dnsNone')}</p>`;
  el.innerHTML = `<p class="muted">${t('dnsP')}</p>
    <label class="sw"><input type="checkbox" id="dnson"${v.on ? ' checked' : ''}> ${t('dnsOn')}</label>
    <p class="${v.error && v.on && !v.listening ? 'err' : 'muted'} small13">${v.on ? (v.listening ? t('dnsRun', { a: esc(v.listening) }) : esc(v.error || '...')) : t('dnsOff')}</p>
    ${v.on ? `<p>${t('dnsToday', { q: T.q, b: T.blocked, p: pct(T.blocked), c: pct(T.cached), ms: T.ms })}</p>
    <div class="row2">${v.pauseUntil ? `<span class="muted">${t('dnsPaused', { t: tm(v.pauseUntil) })}</span><button class="btn" id="dnsres">${t('dnsResume')}</button>` : `<button class="btn" id="dnspause">${t('dnsPause')}</button>`}</div>
    <h4>${t('dnsTop')}</h4>${names(v.top.slice(0, 10), 'allowAdd')}
    <h4>${t('dnsLast')}</h4>${names(v.last.slice(0, 8).map(x => ({ name: x.name })), 'allowAdd')}` : ''}
    <h4>${t('dnsAllow')}</h4>${names(v.allow, 'allowDel')}
    <form class="row2" id="dnsaf"><input name="d" placeholder="${t('dnsName')}" autocapitalize="off" autocomplete="off"><button class="btn">${t('dnsAdd')}</button></form>
    <h4>${t('dnsBlock')}</h4>${names(v.block, 'blockDel')}
    <form class="row2" id="dnsbf"><input name="d" placeholder="${t('dnsName')}" autocapitalize="off" autocomplete="off"><button class="btn">${t('dnsAdd')}</button></form>
    <p id="dnsmsg" class="muted"></p>
    <h4>${t('dnsLists')}</h4>
    ${v.lists.map(l => `<label class="sw"><input type="checkbox" data-dl="${l.id}"${l.on ? ' checked' : ''}> ${t('dnsL_' + l.id)}${l.on && l.n ? ` <span class="muted small13">${t('dnsEntries', { n: l.n.toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE') })}</span>` : ''}</label>`).join('')}
    <label class="sw"><input type="checkbox" id="dnsbyp"${v.bypass ? ' checked' : ''}> ${t('dnsBypass')}</label>
    <label>${t('dnsUp')}<select id="dnsup">${Object.entries(v.upstreams).map(([k, n]) => `<option value="${k}"${k === v.upstream ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <p class="muted small13">${t('dnsHow')}</p>`;
  const go = async b => { try { await api('/api/dns', b); } catch (e) { const m = el.querySelector('#dnsmsg'); m.className = 'err'; m.textContent = t('dnsBad'); return; } dnsSection(el); };
  el.querySelector('#dnson').onchange = e => go({ on: e.target.checked });
  const p = el.querySelector('#dnspause'); if (p) p.onclick = () => go({ pause: 5 });
  const r = el.querySelector('#dnsres'); if (r) r.onclick = () => go({ pause: 0 });
  el.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => go({ [b.dataset.dk]: b.dataset.dn }));
  for (const [id, k] of [['#dnsaf', 'allowAdd'], ['#dnsbf', 'blockAdd']]) el.querySelector(id).onsubmit = e => { e.preventDefault(); const d = new FormData(e.target).get('d'); if (String(d || '').trim()) go({ [k]: d }); };
  el.querySelectorAll('[data-dl]').forEach(c => c.onchange = () => go({ lists: [...el.querySelectorAll('[data-dl]')].filter(x => x.checked).map(x => x.dataset.dl) }));
  el.querySelector('#dnsbyp').onchange = e => go({ bypass: e.target.checked });
  el.querySelector('#dnsup').onchange = e => go({ upstream: e.target.value });
}
