'use strict';
// weather card on the home page: drawn icons (sun, clouds, rain, snow, fog, thunder; at night the moon in its real phase)
Object.assign(L.de, { skyOut: 'Draußen', skyFeels: 'gefühlt {t}°', skyRise: 'Aufgang {t}', skySet: 'Untergang {t}', skyRain: 'Regen {p}%', skyHouse: 'Ganzes Haus', skyHum: '{p}% Luftfeuchte', skyFrost: 'Frost', skyHot: 'heiß', skyWind: 'windig', skyNoLoc: 'Ort in den Einstellungen wählen, dann erscheint hier das Wetter.',
  moon: ['Neumond', 'zunehmende Sichel', 'Halbmond (zunehmend)', 'zunehmender Mond', 'Vollmond', 'abnehmender Mond', 'Halbmond (abnehmend)', 'abnehmende Sichel'],
  wx: { 0: 'Klar', 1: 'Überwiegend klar', 2: 'Teils bewölkt', 3: 'Bedeckt', 45: 'Nebel', 48: 'Reifnebel', 51: 'Leichter Nieselregen', 53: 'Nieselregen', 55: 'Starker Nieselregen', 56: 'Gefrierender Niesel', 57: 'Gefrierender Niesel', 61: 'Leichter Regen', 63: 'Regen', 65: 'Starker Regen', 66: 'Gefrierender Regen', 67: 'Gefrierender Regen', 71: 'Leichter Schnee', 73: 'Schnee', 75: 'Starker Schnee', 77: 'Schneegriesel', 80: 'Regenschauer', 81: 'Regenschauer', 82: 'Heftige Schauer', 85: 'Schneeschauer', 86: 'Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Gewitter mit Hagel' } });
Object.assign(L.en, { skyOut: 'Outside', skyFeels: 'feels {t}°', skyRise: 'sunrise {t}', skySet: 'sunset {t}', skyRain: 'rain {p}%', skyHouse: 'Whole home', skyHum: '{p}% humidity', skyFrost: 'frost', skyHot: 'hot', skyWind: 'windy', skyNoLoc: 'Pick your place in the settings and the weather shows here.',
  moon: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
  wx: { 0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Rime fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 56: 'Freezing drizzle', 57: 'Freezing drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 66: 'Freezing rain', 67: 'Freezing rain', 71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 77: 'Snow grains', 80: 'Rain showers', 81: 'Rain showers', 82: 'Violent showers', 85: 'Snow showers', 86: 'Snow showers', 95: 'Thunderstorm', 96: 'Thunderstorm, hail', 99: 'Thunderstorm, hail' } });
Object.assign(L.ro, { skyOut: 'Afara', skyFeels: 'se simte {t}°', skyRise: 'rasarit {t}', skySet: 'apus {t}', skyRain: 'ploaie {p}%', skyHouse: 'Toata casa', skyHum: 'umiditate {p}%', skyFrost: 'inghet', skyHot: 'canicula', skyWind: 'vant', skyNoLoc: 'Alege localitatea in setari si aici apare vremea.',
  moon: ['Luna noua', 'Semiluna in crestere', 'Primul patrar', 'Luna in crestere', 'Luna plina', 'Luna in descrestere', 'Ultimul patrar', 'Semiluna in descrestere'],
  wx: { 0: 'Senin', 1: 'Mai mult senin', 2: 'Partial noros', 3: 'Innorat', 45: 'Ceata', 48: 'Ceata cu chiciura', 51: 'Burnita usoara', 53: 'Burnita', 55: 'Burnita deasa', 56: 'Burnita care ingheata', 57: 'Burnita care ingheata', 61: 'Ploaie usoara', 63: 'Ploaie', 65: 'Ploaie puternica', 66: 'Ploaie care ingheata', 67: 'Ploaie care ingheata', 71: 'Ninsoare usoara', 73: 'Ninsoare', 75: 'Ninsoare puternica', 77: 'Graunte de zapada', 80: 'Averse', 81: 'Averse', 82: 'Averse puternice', 85: 'Averse de ninsoare', 86: 'Averse de ninsoare', 95: 'Furtuna', 96: 'Furtuna cu grindina', 99: 'Furtuna cu grindina' } });

// moon: age in the 29.53-day cycle from a known new moon (6 Jan 2000 18:14 UTC)
function moonPhase(at = Date.now()) {
  const syn = 29.530588853, age = (((at - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % syn + syn) % syn;
  return { p: age / syn, idx: Math.floor((age / syn) * 8 + 0.5) % 8 };
}
function moonSvg(p, cx, cy, r) {
  const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r, wax = p < 0.5;
  const t = `${cx} ${cy - r}`, b = `${cx} ${cy + r}`;
  let lit = '';
  if (p > 0.03 && p < 0.97) lit = wax ? `M${t}A${r} ${r} 0 0 1 ${b}A${rx} ${r} 0 0 ${k > 0 ? 0 : 1} ${t}z` : `M${t}A${r} ${r} 0 0 0 ${b}A${rx} ${r} 0 0 ${k > 0 ? 1 : 0} ${t}z`;
  return `<circle cx="${cx}" cy="${cy}" r="${r}" class="mo-dark"/>${lit ? `<path d="${lit}" class="mo-lit"/>` : ''}`;
}
const CLOUD = (x, y, s, c) => `<path class="${c}" transform="translate(${x} ${y}) scale(${s})" d="M6 18h13a5 5 0 0 0 .6-9.96A7 7 0 0 0 6.3 9.6 4.3 4.3 0 0 0 6 18z"/>`;
function skyIcon(w, night) {
  const c = w.code ?? 0; const moon = moonPhase();
  const body = night ? moonSvg(moon.p, 22, 20, 12) : `<g class="sun"><circle cx="22" cy="20" r="9"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<line x1="22" y1="5" x2="22" y2="8.5" transform="rotate(${a} 22 20)"/>`).join('')}</g>`;
  const rain = n => Array.from({ length: n }, (_, i) => `<line class="drop" x1="${16 + i * 8}" y1="40" x2="${13 + i * 8}" y2="47"/>`).join('');
  const snow = n => Array.from({ length: n }, (_, i) => `<circle class="flake" cx="${16 + i * 8}" cy="${42 + (i % 2) * 4}" r="1.9"/>`).join('');
  let g;
  if (c <= 1) g = body + (c === 1 ? CLOUD(20, 18, 1.05, 'cl1') : '');
  else if (c === 2) g = body + CLOUD(12, 12, 1.5, 'cl1');
  else if (c === 3) g = CLOUD(4, 4, 1.6, 'cl2') + CLOUD(16, 12, 1.4, 'cl1');
  else if (c === 45 || c === 48) g = CLOUD(8, 2, 1.5, 'cl2') + [36, 42, 48].map((y, i) => `<line class="fog" x1="${8 + i * 3}" y1="${y}" x2="${48 - i * 3}" y2="${y}"/>`).join('');
  else if ((c >= 71 && c <= 77) || c === 85 || c === 86) g = CLOUD(6, 2, 1.6, 'cl2') + snow(c === 71 || c === 85 ? 3 : 4);
  else if (c >= 95) g = CLOUD(6, 2, 1.6, 'cl3') + '<path class="bolt" d="M29 34l-6 10h5l-3 9 9-12h-5l3-7z"/>';
  else g = CLOUD(6, 2, 1.6, c >= 63 ? 'cl3' : 'cl2') + rain(c === 51 || c === 61 || c === 80 ? 3 : 4);
  return `<svg class="sky-ic" viewBox="0 0 56 56" aria-hidden="true">${g}</svg>`;
}
function skyCard(z) {
  const w = S.outdoor; const avg = z.filter(x => x.temp != null), hums = z.filter(x => x.humidity != null);
  const mean = avg.length ? tmp(avg.reduce((a, x) => a + x.temp, 0) / avg.length) : '--';
  const hum = hums.length ? Math.round(hums.reduce((a, x) => a + x.humidity, 0) / hums.length) : null;
  const house = `<div class="sky-house"><small>${t('skyHouse')}</small><b>${mean}°</b>${hum != null ? `<span>${t('skyHum', { p: hum })}</span>` : ''}</div>`;
  if (!w) return `<section class="sky">${house}<div class="sky-w"><p class="muted">${t('skyNoLoc')}</p></div></section>`;
  const now = Date.now(); const night = w.sunrise && w.sunset ? (now < w.sunrise || now >= w.sunset) : w.day === false;
  const hm = ms => new Date(ms).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'de-DE', { hour: '2-digit', minute: '2-digit' });
  const desc = (t('wx') || {})[w.code] || ''; const mp = moonPhase();
  const tags = [w.temp <= 0 ? t('skyFrost') : '', w.temp >= 30 ? t('skyHot') : '', w.wind >= 40 ? t('skyWind') : ''].filter(Boolean);
  const sub = [desc, w.min != null && w.max != null ? `${tmp(w.min)}° / ${tmp(w.max)}°` : '', w.rain >= 30 ? t('skyRain', { p: Math.round(w.rain) }) : ''].filter(Boolean).join(' · ');
  const sun = w.sunrise ? (now < w.sunset && now >= w.sunrise ? t('skySet', { t: hm(w.sunset) }) : t('skyRise', { t: hm(now < w.sunrise ? w.sunrise : w.sunrise + 86400000) })) : '';
  return `<section class="sky ${night ? 'night' : 'dayt'}">${house}<div class="sky-w">${skyIcon(w, night)}<div class="sky-t">
      <div class="sky-big"><b>${tmp(w.temp)}°</b><small>${t('skyOut')}${w.feels != null ? ' · ' + t('skyFeels', { t: tmp(w.feels) }) : ''}</small></div>
      <p>${esc(sub)}${tags.map(x => ` <em class="sky-tag">${esc(x)}</em>`).join('')}</p>
      <p class="sky-s">${sun ? esc(sun) + ' · ' : ''}<span class="mini-moon"><svg viewBox="0 0 20 20" aria-hidden="true">${moonSvg(mp.p, 10, 10, 7)}</svg>${esc(t('moon')[mp.idx])}</span></p></div></div></section>`;
}
