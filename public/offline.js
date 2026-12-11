// Shown by the service worker when the app cannot be reached over the internet.
(() => {
  const L = {
    de: { h: 'Keine Verbindung übers Internet', p: 'Bist du zu Hause im WLAN? Dann geht die App auch ohne Internet:', go: 'Home im Heim-WLAN öffnen', no: 'Öffne die App einmal, wenn das Internet geht. Danach funktioniert sie im Heim-WLAN auch ohne Internet.', away: 'Nicht zu Hause? Prüfe die Internetverbindung und versuche es erneut. Die Heizung läuft zu Hause normal weiter.', retry: 'Erneut versuchen' },
    en: { h: 'No connection over the internet', p: 'Are you at home on the Wi-Fi? Then the app works without internet too:', go: 'Open Home on the home Wi-Fi', no: 'Open the app once while the internet works. After that it also works on the home Wi-Fi without internet.', away: 'Not at home? Check the internet connection and try again. The heating keeps running normally at home.', retry: 'Try again' },
    ro: { h: 'Nu e legatura prin internet', p: 'Esti acasa pe Wi-Fi? Atunci aplicatia merge si fara internet:', go: 'Deschide Home pe Wi-Fi-ul de acasa', no: 'Deschide aplicatia o data cand merge internetul. Dupa aceea merge pe Wi-Fi-ul de acasa si fara internet.', away: 'Nu esti acasa? Verifica internetul si incearca din nou. Acasa incalzirea merge normal mai departe.', retry: 'Incearca din nou' },
  };
  let lang = (localStorage.getItem('tl_lang') || navigator.language || 'de').slice(0, 2); if (!L[lang]) lang = 'en';
  const t = L[lang], $ = id => document.getElementById(id);
  document.documentElement.lang = lang;
  let s = null; try { s = JSON.parse(localStorage.getItem('tl_lan') || 'null'); } catch {}
  $('oh').textContent = t.h; $('oaway').textContent = t.away; $('oretry').textContent = t.retry;
  if (s && s.url) { $('op').textContent = t.p; $('ogo').textContent = t.go; $('ogo').href = s.url; $('ogo').hidden = false; }
  else { $('ono').textContent = t.no; $('ono').hidden = false; }
  $('oretry').onclick = () => location.reload();
})();
