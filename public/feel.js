// Button feel (0.93.0, owner 2026-12-14 "better feeling si real cand apasa butoanele"):
// - every tap shows at once (iOS Safari only shows :active when the page listens to touches, so we add .pressing ourselves)
// - while the house answers, the pressed button pulses and cannot be pressed twice
// - when it worked a short green ring, when it failed a short shake
// - optional: the phone vibrates a little on every tap (setting per device, tl_haptic, off until the user turns it on)
Object.assign(L.de, { feelT: 'Bedienung', feelVib: 'Vibration beim Tippen', feelVibP: 'Das Handy vibriert kurz bei jedem Knopf. Gilt nur für dieses Gerät (iPhone ab iOS 18, Android).' });
Object.assign(L.en, { feelT: 'Controls', feelVib: 'Vibrate on tap', feelVibP: 'The phone vibrates briefly on every button. Only for this device (iPhone with iOS 18 or later, Android).' });
Object.assign(L.ro, { feelT: 'Butoane', feelVib: 'Vibratie la apasare', feelVibP: 'Telefonul vibreaza scurt la fiecare buton. Doar pe acest aparat (iPhone cu iOS 18 sau mai nou, Android).' });
(function () {
  const SEL = 'button, .btn, .acc, .scene, [role=button], label.sw, label.dchip, summary';
  const BIG = '.acc, label.sw, summary, .card';
  const hapOn = () => { try { return localStorage.getItem('tl_haptic') === '1'; } catch { return false; } };
  let hl = null, lastTick = 0, pressed = null, pressedAt = 0;
  // iPhone (Safari 18): tapping a switch checkbox gives the system tick; Android: navigator.vibrate
  function tick(n) {
    if (!hapOn()) return;
    const t = Date.now(); if (t - lastTick < 60) return; lastTick = t;
    if (navigator.vibrate) { try { navigator.vibrate(n > 1 ? [14, 70, 14] : 9); } catch {} return; }
    if (!hl) {
      hl = document.createElement('label'); hl.setAttribute('aria-hidden', 'true');
      hl.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; hl.appendChild(i); document.body.appendChild(hl);
    }
    hl.click(); if (n > 1) setTimeout(() => hl && hl.click(), 110);
  }
  const target = e => { const x = e.target && e.target.closest ? e.target.closest(SEL) : null; return x && !x.disabled && !(hl && hl.contains(x)) ? x : null; };
  document.addEventListener('touchstart', () => {}, { passive: true });
  document.addEventListener('pointerdown', e => { if (e.button > 0) return; const x = target(e); if (!x) return; x.classList.add('pressing'); if (x.matches(BIG)) x.classList.add('fbig'); }, true);
  const up = () => document.querySelectorAll('.pressing').forEach(x => x.classList.remove('pressing', 'fbig'));
  for (const k of ['pointerup', 'pointercancel', 'dragstart', 'scroll']) document.addEventListener(k, up, true);
  document.addEventListener('click', e => { if (hl && hl.contains(e.target)) return; const x = target(e); if (!x) return; pressed = x; pressedAt = Date.now(); tick(1); }, true);
  // the same button after the page drew itself again (same id or same data-* attributes)
  function again(x) {
    if (x.isConnected) return x;
    if (x.id) return document.getElementById(x.id);
    const d = Object.entries(x.dataset || {}); if (!d.length) return null;
    try { return document.querySelector(x.tagName.toLowerCase() + d.map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join('')); } catch { return null; }
  }
  const of = window.fetch.bind(window);
  window.fetch = function (u, o) {
    const p = of(u, o);
    const m = String((o && o.method) || (u && u.method) || 'GET').toUpperCase();
    const x = m !== 'GET' && pressed && Date.now() - pressedAt < 1500 ? pressed : null;
    if (!x) return p;
    pressed = null;
    const tm = setTimeout(() => x.isConnected && x.classList.add('busy'), 160);
    const end = ok => {
      clearTimeout(tm); x.classList.remove('busy');
      const y = again(x); if (!y) return;
      y.classList.remove('fok', 'fbad'); void y.offsetWidth; y.classList.add(ok ? 'fok' : 'fbad');
      if (!ok) tick(2);
      setTimeout(() => y.classList.remove('fok', 'fbad'), ok ? 800 : 650);
    };
    // the page usually draws itself again right after the answer: wait one frame so the ring lands on the new button
    p.then(r => requestAnimationFrame(() => setTimeout(() => end(r.ok), 30)), () => end(false));
    return p;
  };
  window.feelSection = function (el) {
    if (!el) return;
    el.innerHTML = `<label class="sw"><input type="checkbox" id="fhap" ${hapOn() ? 'checked' : ''}><span><b>${t('feelVib')}</b><small>${t('feelVibP')}</small></span></label>`;
    el.querySelector('#fhap').onchange = e => { try { localStorage.setItem('tl_haptic', e.target.checked ? '1' : '0'); } catch {} if (e.target.checked) { lastTick = 0; tick(1); } };
  };
})();
