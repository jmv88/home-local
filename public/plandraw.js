'use strict';
// drawn schedule (owner 2026-12-11): each day as a picture of the day, edited with the finger. Drag a border to move a
// time, tap a part to change its temperature, split it or remove it. The rows below ("exact times") stay the source:
// the picture reads them and writes back into them, so saving works as before.
Object.assign(L.de, { pExact: 'Genaue Zeiten', pdHint: 'Grenze ziehen, um eine Zeit zu verschieben. Abschnitt antippen, um die Temperatur zu ändern.', pdSplit: 'Teilen', pdDel: 'Entfernen', pdMinus: 'kälter', pdPlus: 'wärmer' });
Object.assign(L.en, { pExact: 'Exact times', pdHint: 'Drag a border to move a time. Tap a part to change its temperature.', pdSplit: 'Split', pdDel: 'Remove', pdMinus: 'cooler', pdPlus: 'warmer' });
Object.assign(L.ro, { pExact: 'Ore exacte', pdHint: 'Trage de o margine ca sa muti o ora. Atinge o portiune ca sa schimbi temperatura.', pdSplit: 'Imparte', pdDel: 'Sterge', pdMinus: 'mai rece', pdPlus: 'mai cald' });

function planDraw(day) {
  const box = day.querySelector('.pdraw'); if (!box) return;
  const W = 340, H = 126, TOP = 24, BOT = 96, lo = 14, hi = 25;
  const m2h = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const h2m = v => { const [h, m] = String(v || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const X = m => m * W / 1440, Y = tp => BOT - (Math.max(lo, Math.min(hi, tp)) - lo) / (hi - lo) * (BOT - TOP);
  const col = tp => { const f = Math.max(0, Math.min(1, (tp - 15) / 8)); return `hsl(${Math.round(210 - 190 * f)} 80% ${Math.round(80 - 22 * f)}%)`; };
  let sel = null, drag = null;
  const read = () => [...day.querySelectorAll('.prow')].map(el => ({ el, min: h2m(el.querySelector('[type=time]').value), temp: Number(el.querySelector('[type=number]').value) })).filter(r => Number.isFinite(r.temp)).sort((a, b) => a.min - b.min);
  // the parts of the day: [from, to, row]; before the first row the last row's temperature carries over from the night
  const parts = rs => { const p = []; if (!rs.length) return p; if (rs[0].min > 0) p.push([0, rs[0].min, rs[rs.length - 1]]); rs.forEach((r, i) => p.push([r.min, i + 1 < rs.length ? rs[i + 1].min : 1440, r])); return p; };
  function draw() {
    const rs = read(), ps = parts(rs); if (sel && !rs.includes(sel) && !rs.some(r => r.el === sel.el)) sel = null; if (sel) sel = rs.find(r => r.el === sel.el) || null;
    const svg = ps.map(([a, b, r]) => { const x = X(a), w = X(b) - x, y = Y(r.temp), on = sel && sel.el === r.el;
      return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0.5, w).toFixed(1)}" height="${(BOT - y).toFixed(1)}" fill="${col(r.temp)}" class="pd-seg${on ? ' on' : ''}" data-a="${a}"/>
        <path d="M${x.toFixed(1)} ${y.toFixed(1)}h${w.toFixed(1)}" class="pd-top"/>${w >= 34 ? `<text x="${(x + w / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" class="pd-t" text-anchor="middle">${tmp(r.temp)}°</text>` : ''}`; }).join('');
    const hs = rs.filter(r => r.min > 0).map(r => `<g class="pd-h" data-h="${r.min}"><text x="${Math.max(14, Math.min(W - 14, X(r.min))).toFixed(1)}" y="9" class="pd-ax pd-ht" text-anchor="middle">${m2h(r.min)}</text><path d="M${X(r.min).toFixed(1)} 12V${BOT}"/><circle cx="${X(r.min).toFixed(1)}" cy="${BOT + 8}" r="6.5"/></g>`).join('');
    const ax = [0, 6, 12, 18, 24].map(h => `<text x="${X(h * 60) + (h === 0 ? 2 : h === 24 ? -2 : 0)}" y="${H - 1}" class="pd-ax" text-anchor="${h === 0 ? 'start' : h === 24 ? 'end' : 'middle'}">${String(h).padStart(2, '0')}</text>`).join('');
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="pd-svg" aria-label="${t(day.dataset.day)}"><path d="M0 ${BOT}H${W}" class="pd-base"/>${svg}<path d="M${X(nm).toFixed(1)} ${TOP}V${BOT}" class="pd-now"/>${hs}${ax}</svg>` +
      (sel ? `<div class="pd-ctl"><span class="pd-r">${(() => { const p = ps.filter(q => q[2].el === sel.el); return p.map(q => m2h(q[0]) + '–' + m2h(q[1])).join(', '); })()}</span>
        <button type="button" class="btn small" data-pd="-" aria-label="${t('pdMinus')}">−</button><b class="pd-v">${tmp(sel.temp)}°</b><button type="button" class="btn small" data-pd="+" aria-label="${t('pdPlus')}">+</button>
        <button type="button" class="btn small" data-pd="split">${t('pdSplit')}</button>${rs.length > 1 ? `<button type="button" class="btn small" data-pd="del">${t('pdDel')}</button>` : ''}</div>` : `<p class="muted pd-hint">${t('pdHint')}</p>`);
    box.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => act(b.dataset.pd));
  }
  function setRow(r, min, temp) { if (min != null) r.el.querySelector('[type=time]').value = m2h(min); if (temp != null) r.el.querySelector('[type=number]').value = temp; }
  function act(k) {
    const rs = read(); const r = rs.find(x => x.el === sel.el); if (!r) return;
    if (k === '+' || k === '-') setRow(r, null, Math.max(Number(day.dataset.min) || 5, Math.min(25, r.temp + (k === '+' ? 0.5 : -0.5))));
    else if (k === 'del') { r.el.remove(); sel = null; }
    else if (k === 'split') {
      const ps = parts(rs).filter(q => q[2].el === r.el).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0]; if (!ps || ps[1] - ps[0] < 30) return;
      const mid = Math.round((ps[0] + ps[1]) / 2 / 15) * 15; const add = day.querySelector('[data-add]');
      add.insertAdjacentHTML('beforebegin', row({ min: mid, temp: r.temp })); bindDel();
      const nr = read().find(x => x.min === mid && x.el !== r.el); if (nr) sel = nr;
    }
    draw();
  }
  const minAt = e => { const b = box.querySelector('svg').getBoundingClientRect(); return Math.max(0, Math.min(1440, (e.clientX - b.left) / b.width * 1440)); };
  box.addEventListener('pointerdown', e => {
    const svg = box.querySelector('svg'); if (!svg || !svg.contains(e.target)) return;
    const b = svg.getBoundingClientRect(), px = 1440 / b.width, m = minAt(e), rs = read();
    const h = rs.filter(r => r.min > 0).map(r => ({ r, d: Math.abs(r.min - m) })).sort((a, c) => a.d - c.d)[0];
    if (h && h.d <= 16 * px) { drag = h.r; sel = h.r; try { box.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); draw(); return; }
    const p = parts(rs).find(q => m >= q[0] && m < q[1]); sel = p ? p[2] : null; draw();
  });
  box.addEventListener('pointermove', e => {
    if (!drag) return; e.preventDefault();
    const rs = read(), i = rs.findIndex(r => r.el === drag.el); if (i < 0) return;
    const prev = i > 0 ? rs[i - 1].min + 15 : 15, next = i + 1 < rs.length ? rs[i + 1].min - 15 : 1425;
    const m = Math.max(prev, Math.min(next, Math.round(minAt(e) / 15) * 15)); if (m !== rs[i].min) { setRow(rs[i], m); draw(); }
  });
  const end = () => { drag = null; }; box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  new MutationObserver(() => { if (!drag) draw(); }).observe(day.querySelector('.pexact'), { childList: true, subtree: true });
  day.querySelector('.pexact').addEventListener('input', () => draw());
  draw();
}
