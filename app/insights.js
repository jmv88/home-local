// Statistics and ventilation advice. Plain rules from building physics, no AI.
'use strict';

// absolute humidity g/m3 and dew point °C (Magnus formula)
function absHum(t, rh) { if (t == null || rh == null) return null; const es = 6.112 * Math.exp(17.67 * t / (t + 243.5)); return es * rh * 2.1674 / (273.15 + t); }
function dewPoint(t, rh) { if (t == null || !rh) return null; const a = 17.62, b = 243.12, g = Math.log(rh / 100) + a * t / (b + t); return b * g / (a - g); }
// how long to air with the window wide open (German "Stosslueften" rule of thumb): colder outside = shorter
function ventMinutes(out) {
  if (out == null) return 10;
  if (out < 0) return 5; if (out < 5) return 5; if (out < 10) return 10; if (out < 15) return 15; if (out < 20) return 20; return 25;
}

const RANGES = {
  day: { span: 86400000, bucket: 'hour', n: 24 },
  week: { span: 7 * 86400000, bucket: 'day', n: 7 },
  month: { span: 30 * 86400000, bucket: 'day', n: 30 },
  year: { span: 365 * 86400000, bucket: 'month', n: 12 },
};
function bucketStart(at, kind) {
  const d = new Date(at);
  if (kind === 'hour') { d.setMinutes(0, 0, 0); return d.getTime(); }
  if (kind === 'day') { d.setHours(0, 0, 0, 0); return d.getTime(); }
  d.setDate(1); d.setHours(0, 0, 0, 0); return d.getTime();
}
function nextBucket(at, kind) {
  const d = new Date(at);
  if (kind === 'hour') return at + 3600000;
  if (kind === 'day') { d.setDate(d.getDate() + 1); return d.getTime(); }
  d.setMonth(d.getMonth() + 1); return d.getTime();
}
// rows: [{at, temp, hum, target, heating}] sorted by at. Each sample counts for the time until the next one (max 35 min).
function summarize(rows, from, to) {
  let heatMs = 0, n = 0, sumT = 0, minT = null, maxT = null, nh = 0, sumH = 0, humidMs = 0, dryMs = 0, coveredMs = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]; if (r.at < from || r.at >= to) continue;
    const dt = Math.min(35 * 60000, (i + 1 < rows.length ? rows[i + 1].at : Math.min(to, r.at + 5 * 60000)) - r.at);
    coveredMs += dt;
    if (r.heating) heatMs += dt;
    if (r.temp != null) { n++; sumT += r.temp; minT = minT == null ? r.temp : Math.min(minT, r.temp); maxT = maxT == null ? r.temp : Math.max(maxT, r.temp); }
    if (r.hum != null) { nh++; sumH += r.hum; if (r.hum >= 60) humidMs += dt; if (r.hum < 35) dryMs += dt; }
  }
  const r1 = v => v == null ? null : Math.round(v * 10) / 10;
  return { heatH: r1(heatMs / 3600000), avgT: n ? r1(sumT / n) : null, minT: r1(minT), maxT: r1(maxT), avgH: nh ? Math.round(sumH / nh) : null, humidH: r1(humidMs / 3600000), dryH: r1(dryMs / 3600000), coveredH: r1(coveredMs / 3600000) };
}
function stats(rows, range, now = Date.now()) {
  const R = RANGES[range] || RANGES.day;
  let from = now - R.span;
  if (range === 'day') from = bucketStart(now - 23 * 3600000, 'hour');
  else if (range === 'year') { const d = new Date(now); d.setMonth(d.getMonth() - 11, 1); d.setHours(0, 0, 0, 0); from = d.getTime(); }
  else from = bucketStart(now - (R.n - 1) * 86400000, 'day');
  const buckets = [];
  for (let b = bucketStart(from, R.bucket); b <= now; b = nextBucket(b, R.bucket)) {
    const s = summarize(rows, b, nextBucket(b, R.bucket));
    buckets.push({ at: b, heatH: s.heatH, avgT: s.avgT, avgH: s.avgH, minT: s.minT, maxT: s.maxT, has: s.coveredH > 0 });
  }
  const cur = summarize(rows, from, now + 1);
  const prev = summarize(rows, from - (now - from), from);
  return { range, from, to: now, bucket: R.bucket, buckets, sum: cur, prev: prev.coveredH > (now - from) / 3600000 * 0.5 ? prev : null };
}

// advice for one room now. recent: samples of the last 3 h; out: {temp, hum} or null.
// Returns [{code, level: 'high'|'mid'|'info'|'ok', minutes?, rh?, outAH?, inAH?}]
function advise(zone, recent, out) {
  const tips = [];
  const rh = zone.humidity, t = zone.temp;
  if (rh == null || t == null) return tips;
  const mins = ventMinutes(out && out.temp);
  const inAH = absHum(t, rh), outAH = out && out.temp != null && out.hum != null ? absHum(out.temp, out.hum) : null;
  const outsideWetter = outAH != null && inAH != null && outAH >= inAH * 0.95;   // airing would not take water out
  const avg3h = recent.filter(r => r.hum != null); const avgRh = avg3h.length ? avg3h.reduce((a, r) => a + r.hum, 0) / avg3h.length : rh;
  const last45 = recent.filter(r => r.at > Date.now() - 45 * 60000 && r.hum != null);
  const rise = last45.length ? rh - Math.min(...last45.map(r => r.hum)) : 0;
  const base = { rh: Math.round(rh), minutes: mins, inAH: inAH && Math.round(inAH * 10) / 10, outAH: outAH && Math.round(outAH * 10) / 10 };
  if (rh >= 60 && outsideWetter) tips.push({ code: 'noVent', level: 'mid', ...base });
  else if (rise >= 10 && rh >= 60) tips.push({ code: 'shower', level: 'high', ...base, minutes: Math.max(mins, 10) });
  else if (rh >= 70 || avgRh >= 65) tips.push({ code: 'mould', level: 'high', ...base });
  else if (rh >= 60) tips.push({ code: 'humid', level: 'mid', ...base });
  else if (rh < 35) tips.push({ code: 'dry', level: 'mid', ...base });
  if (t < 16) tips.push({ code: 'cold', level: 'mid', ...base, dew: Math.round(dewPoint(t, rh) * 10) / 10 });
  if (!tips.length) tips.push({ code: 'ok', level: 'ok', ...base });
  return tips;
}

module.exports = { absHum, dewPoint, ventMinutes, stats, summarize, advise, RANGES };
