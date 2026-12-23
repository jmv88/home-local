// iPhone app (0.109.0): the app shows this page and adds home-screen widgets and Siri. Inside the app the page gives it
// a link with a key of its own (no password; the widgets and Siri use only that link). Options > Voice commands shows it.
Object.assign(L.de, { ioT: 'iPhone-App', ioP: 'Die Home-App fürs iPhone zeigt diese Seite und bringt Widgets für den Home-Bildschirm und Siri („Hey Siri, Home-Befehl“). Sie verbindet sich selbst, sobald du dich in der App anmeldest.',
  ioGet: 'Laden: Home.ipa unter github.com/jmv88/home-local/releases, installieren mit SideStore (kostenlos).', ioOn: 'Verbunden seit {d}.', ioLast: 'Zuletzt: „{t}“ – {r}', ioNone: 'Noch keine App verbunden.', ioDrop: 'App trennen' });
Object.assign(L.en, { ioT: 'iPhone app', ioP: 'The Home app for iPhone shows this page and adds home-screen widgets and Siri ("Hey Siri, Home command"). It connects itself once you log in inside the app.',
  ioGet: 'Get it: Home.ipa at github.com/jmv88/home-local/releases, install with SideStore (free).', ioOn: 'Connected since {d}.', ioLast: 'Last: "{t}" – {r}', ioNone: 'No app connected yet.', ioDrop: 'Disconnect the app' });
Object.assign(L.ro, { ioT: 'Aplicatia pentru iPhone', ioP: 'Aplicatia Home pentru iPhone arata aceasta pagina si adauga widgeturi pe ecranul principal si Siri („Hey Siri, comanda Home”). Se leaga singura cand te autentifici in ea.',
  ioGet: 'Descarcare: Home.ipa la github.com/jmv88/home-local/releases, instalare cu SideStore (gratuit).', ioOn: 'Legata din {d}.', ioLast: 'Ultima: „{t}” – {r}', ioNone: 'Nicio aplicatie legata inca.', ioDrop: 'Dezleaga aplicatia' });

async function iosSection(el) {
  if (!el) return;
  let a; try { a = await api('/api/app-link'); } catch { el.innerHTML = ''; return; }
  el.innerHTML = `<h4>${t('ioT')}</h4><p class="muted small13">${t('ioP')}</p><p class="muted small13">${t('ioGet')}</p>
    <p class="muted small13">${a.key ? esc(t('ioOn', { d: new Date(a.made || Date.now()).toLocaleDateString() })) + (a.last ? ' ' + esc(t('ioLast', { t: a.last.text, r: a.last.reply })) : '') : t('ioNone')}</p>
    ${a.key ? `<button class="btn small" id="iodr">${t('ioDrop')}</button>` : ''}`;
  const d = el.querySelector('#iodr'); if (d) d.onclick = () => api('/api/app-link', { drop: true }).then(() => iosSection(el)).catch(() => alert(t('err')));
}
window.iosSection = iosSection;

// inside the app: hand it the link (made on first use). The app tries the portal form first, then the direct one.
(function () {
  const h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.homeApp;
  if (!h) return;
  let tries = 0;
  async function give() {
    try {
      const r = await fetch('/api/app-link', { credentials: 'same-origin' });
      if (r.status === 401) { if (++tries < 120) setTimeout(give, 5000); return; }   // not logged in yet
      let a = await r.json();
      if (!a.key) a = await (await fetch('/api/app-link', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{"make":true}' })).json();
      if (!a.key) return;
      const o = location.origin, urls = [];
      if (a.cloud && a.cloud.house) urls.push(o + '/hook/app/' + encodeURIComponent(a.cloud.house) + '/' + a.key);
      urls.push(o + '/hook/app/' + a.key);
      h.postMessage({ type: 'link', urls });
    } catch { if (++tries < 120) setTimeout(give, 5000); }
  }
  give();
})();
