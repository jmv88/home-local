// Start page per person (owner 2026-12-13, like Home Assistant's own dashboards, but without building one):
// favourite scenes and devices as tiles on top, the blocks rooms / presence buttons / week shown, hidden or moved.
// Alerts (open window, battery, no connection) always stay at the top.
Object.assign(L.de, { hlEdit: 'Startseite anpassen', hlT: 'Startseite anpassen', hlP: 'Was auf deiner Startseite steht und in welcher Reihenfolge. Gilt nur für dich. Hinweise (Fenster offen, Batterie, keine Verbindung) stehen immer oben.',
  hlB: { favs: 'Favoriten', rooms: 'Räume', scenes: 'Anwesenheit (Alle da, Abwesend)', week: 'Diese Woche' }, hlShow: 'anzeigen', hlUp: 'nach oben', hlDown: 'nach unten',
  hlFavs: 'Favoriten', hlFavsP: 'Szenen und Geräte, die du oft schaltest, als Kacheln oben auf der Startseite.', hlNoFav: 'Keine schaltbaren Geräte oder Szenen gefunden.', hlScene: 'Szene', hlRun: 'Start' });
Object.assign(L.en, { hlEdit: 'Customise start page', hlT: 'Customise start page', hlP: 'What is on your start page and in which order. Only for you. Notices (window open, battery, no connection) always stay on top.',
  hlB: { favs: 'Favourites', rooms: 'Rooms', scenes: 'Presence (All home, Away)', week: 'This week' }, hlShow: 'show', hlUp: 'move up', hlDown: 'move down',
  hlFavs: 'Favourites', hlFavsP: 'Scenes and devices you switch often, as tiles at the top of the start page.', hlNoFav: 'No switchable devices or scenes found.', hlScene: 'Scene', hlRun: 'Start' });
Object.assign(L.ro, { hlEdit: 'Personalizeaza pagina de start', hlT: 'Personalizeaza pagina de start', hlP: 'Ce apare pe pagina ta de start si in ce ordine. Doar pentru tine. Avertizarile (geam deschis, baterie, fara legatura) raman mereu sus.',
  hlB: { favs: 'Favorite', rooms: 'Camere', scenes: 'Prezenta (Toti acasa, Plecat)', week: 'Saptamana asta' }, hlShow: 'arata', hlUp: 'mai sus', hlDown: 'mai jos',
  hlFavs: 'Favorite', hlFavsP: 'Scenele si aparatele pe care le folosesti des, ca placi sus pe pagina de start.', hlNoFav: 'Nu am gasit aparate sau scene de pornit.', hlScene: 'Scena', hlRun: 'Porneste' });
L.de.guide.push(['Startseite anpassen', 'Ganz unten auf der Startseite: „Startseite anpassen“. Blöcke ein- und ausblenden und verschieben, Szenen und Geräte als Favoriten oben anheften. Jede Person hat ihre eigene Startseite.']);
L.en.guide.push(['Customise the start page', 'At the bottom of the start page: "Customise start page". Show, hide and move blocks, pin scenes and devices as favourites on top. Every person has their own start page.']);
L.ro.guide.push(['Pagina de start', 'Jos pe pagina de start: „Personalizeaza pagina de start”. Arata, ascunde si muta blocurile, pune scene si aparate ca favorite sus. Fiecare persoana are pagina ei de start.']);

const HL_DEF = ['favs', 'rooms', 'scenes', 'week'];
const hlCfg = () => { const L0 = (S && S.layout) || {}; const order = (L0.order || []).filter(x => HL_DEF.includes(x)); for (const x of HL_DEF) if (!order.includes(x)) order.push(x); return { order, hidden: L0.hidden || [], favs: L0.favs || [] }; };
function homeBlocks(parts) { const c = hlCfg(); return c.order.filter(k => !c.hidden.includes(k) && parts[k]).map(k => parts[k]).join('\n'); }
let HL_ITEMS = null;
async function hlLoad() { try { const j = await api('/api/autos'); HL_ITEMS = j; } catch { HL_ITEMS = { items: [], scenes: [] }; } return HL_ITEMS; }
const hlName = x => (typeof auItemName === 'function' ? auItemName(x) : roomTr(x.name, lang));
async function homeAfter() {
  const b = $('#hlay'); if (b) b.onclick = () => layoutSheet();
  const el = $('#favs'); const c = hlCfg(); if (!el || !c.favs.length) return;
  const A = await hlLoad(); if (!document.body.contains(el)) return;
  const tiles = c.favs.map(f => {
    if (f.startsWith('scene:')) { const s = (A.scenes || []).find(x => x.id === f.slice(6)); return s ? `<button class="acc xt favt" data-fs="${esc(s.id)}"><span class="xi">${I.plan || ''}</span><span class="acc-t"><b>${esc(s.name)}</b><small>${t('hlScene')}</small></span></button>` : ''; }
    const x = (A.items || []).find(i => i.id === f); if (!x || typeof (x.values || {}).on !== 'boolean') return '';
    return `<button class="acc xt favt ${x.values.on ? 'on' : ''}" data-fd="${esc(x.id)}" data-on="${x.values.on ? 1 : 0}"><span class="xi ${x.values.on ? 'on' : ''}">${(x.kind === 'light' ? I.bulb : I.plug) || ''}</span><span class="acc-t"><b>${esc(hlName(x))}</b><small>${x.values.on ? t('auOn') : t('auOffSw')}</small></span></button>`;
  }).join('');
  if (!tiles) return;
  el.innerHTML = `<h2 class="h">${t('hlFavs')}</h2><div class="accs">${tiles}</div>`; el.hidden = false;
  el.querySelectorAll('[data-fs]').forEach(b2 => b2.onclick = async () => { b2.disabled = true; try { await api('/api/scenes/run', { id: b2.dataset.fs }); b2.classList.add('on'); setTimeout(() => b2.classList.remove('on'), 1500); } catch (e) { alert(e.message); } b2.disabled = false; });
  el.querySelectorAll('[data-fd]').forEach(b2 => b2.onclick = async () => { const on = b2.dataset.on !== '1'; b2.disabled = true; try { await api('/api/fav/act', { id: b2.dataset.fd, on }); b2.dataset.on = on ? '1' : '0'; b2.classList.toggle('on', on); const xi = b2.querySelector('.xi'); if (xi) xi.classList.toggle('on', on); b2.querySelector('small').textContent = on ? t('auOn') : t('auOffSw'); } catch (e) { alert(e.message); } b2.disabled = false; });
}
async function layoutSheet() {
  const c0 = openSheet(`<section id="hls"><h2>${t('hlT')}</h2><p class="muted">...</p></section>`); const box = c0.querySelector('#hls');
  const A = await hlLoad(); const c = hlCfg();
  const cand = [...(A.scenes || []).map(s => ({ id: 'scene:' + s.id, name: s.name, sub: t('hlScene') })), ...(A.items || []).filter(x => !x.id.startsWith('r:') && typeof (x.values || {}).on === 'boolean').map(x => ({ id: x.id, name: hlName(x), sub: '' }))];
  const draw = () => {
    box.innerHTML = `<h2>${t('hlT')}</h2><p class="muted">${t('hlP')}</p>
      ${c.order.map((k, i) => `<div class="aurow"><label class="sw"><input type="checkbox" data-show="${k}" ${c.hidden.includes(k) ? '' : 'checked'}><span><b>${t('hlB')[k]}</b></span></label><span class="aubtns"><button class="wbtn" data-up="${i}" ${i ? '' : 'disabled'} aria-label="${t('hlUp')}">&uarr;</button><button class="wbtn" data-dn="${i}" ${i < c.order.length - 1 ? '' : 'disabled'} aria-label="${t('hlDown')}">&darr;</button></span></div>`).join('')}
      <h3>${t('hlFavs')}</h3><p class="muted"><small>${t('hlFavsP')}</small></p>
      ${cand.length ? cand.map(x => `<label class="sw"><input type="checkbox" data-fav="${esc(x.id)}" ${c.favs.includes(x.id) ? 'checked' : ''}><span><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span></label>`).join('') : `<p class="muted">${t('hlNoFav')}</p>`}
      <p class="err" id="hlerr"></p>`;
    const save = async () => { try { S.layout = await api('/api/layout', c); if (view === 'home') home(); } catch (e) { box.querySelector('#hlerr').textContent = e.code === 'demo' ? t('demoSet') : e.message; } };
    box.querySelectorAll('[data-show]').forEach(x => x.onchange = () => { const k = x.dataset.show; c.hidden = x.checked ? c.hidden.filter(y => y !== k) : [...c.hidden, k]; save(); });
    box.querySelectorAll('[data-up]').forEach(x => x.onclick = () => { const i = Number(x.dataset.up); [c.order[i - 1], c.order[i]] = [c.order[i], c.order[i - 1]]; draw(); save(); });
    box.querySelectorAll('[data-dn]').forEach(x => x.onclick = () => { const i = Number(x.dataset.dn); [c.order[i + 1], c.order[i]] = [c.order[i], c.order[i + 1]]; draw(); save(); });
    box.querySelectorAll('[data-fav]').forEach(x => x.onchange = () => { const id = x.dataset.fav; c.favs = x.checked ? [...c.favs, id] : c.favs.filter(y => y !== id); save(); });
  };
  draw();
}
