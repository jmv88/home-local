// Standard energy prices for Germany (households, incl. VAT), used when the customer does not know their own price.
// Built-in values per year; a newer list is fetched once a day from PRICES_URL (our own server, plain JSON, nothing is sent).
// Units: oil in EUR per litre (1 litre heating oil ~ 10 kWh), everything else EUR per kWh.
'use strict';
const BUILTIN = {
  2025: { gas: 0.12, oil: 0.98, heatpump: 0.28, district: 0.16, power: 0.37 },
  2026: { gas: 0.14, oil: 1.56, heatpump: 0.22, district: 0.16, power: 0.35 },   // checked 2026-12-10, see site/prices.json
};
const RANGE = { gas: [0.03, 0.6], oil: [0.3, 3], heatpump: [0.08, 0.8], district: [0.05, 0.6], power: [0.1, 1] };
const KWH_PER_L = 10;
const BUILTIN_SRC = { gas: 'Verivox Neukunden 10.12.2026: rund 14 ct/kWh', oil: 'HeizOel24 Bundesdurchschnitt 10.12.2026: 156,25 EUR/100 l', heatpump: 'Verivox Wärmepumpenstrom 2026: unter 22 ct/kWh', district: 'AGFW/BDEW/VKU 01/2026: 15,7 ct/kWh', power: 'Verivox Neukunden 12/2026: rund 35 ct/kWh' };
function builtin(year = new Date().getFullYear()) {
  const ys = Object.keys(BUILTIN).map(Number).sort((a, b) => a - b);
  const y = ys.filter(x => x <= year).pop() || ys[0];
  return { year: y, prices: BUILTIN[y], source: 'builtin', updated: '2026-12-10', sources: BUILTIN_SRC };
}
// accept only sane numbers, so a broken or tampered file can not produce nonsense
function clean(j) {
  if (!j || typeof j !== 'object' || !j.prices) return null;
  const out = {};
  for (const [k, [lo, hi]] of Object.entries(RANGE)) { const v = Number(j.prices[k]); if (v >= lo && v <= hi) out[k] = v; }
  if (!Object.keys(out).length) return null;
  const src = {}; if (j.sources && typeof j.sources === 'object') for (const k of Object.keys(RANGE)) if (typeof j.sources[k] === 'string') src[k] = j.sources[k].slice(0, 300);
  return { year: Number(j.year) || new Date().getFullYear(), updated: String(j.updated || '').slice(0, 10), prices: out, sources: src };
}
// effective standard price: fetched list (if any) over the built-in one
function standard(feed) {
  const b = builtin();
  if (feed && feed.prices && (feed.year || 0) >= b.year) return { ...b, ...feed, prices: { ...b.prices, ...feed.prices }, sources: { ...b.sources, ...(feed.sources || {}) }, source: 'live' };
  return b;
}
async function fetchFeed(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = clean(await r.json()); if (!j) throw new Error('bad price list'); return j;
}
// stored tariff (customer units) -> { fuel, price EUR/kWh, kwhYear, area } for the calculation
function effective(t, feed) {
  if (!t) return null;
  const fuel = RANGE[t.fuel] ? t.fuel : 'gas', std = standard(feed);
  const auto = t.auto || !(t.price > 0);
  const unitPrice = auto ? std.prices[fuel] : t.price;
  const perKwh = fuel === 'oil' ? unitPrice / KWH_PER_L : unitPrice;
  const kwhYear = t.kwhYear > 0 ? (fuel === 'oil' ? t.kwhYear * KWH_PER_L : t.kwhYear) : null;
  return { fuel, price: perKwh, unitPrice, unit: fuel === 'oil' ? 'l' : 'kWh', kwhYear, area: t.area || null, auto, std: { year: std.year, updated: std.updated || null, source: std.source } };
}
module.exports = { BUILTIN, RANGE, KWH_PER_L, builtin, clean, standard, fetchFeed, effective };
