// Energy saving plan per room, worked out from the room's own measurements (no AI):
//  - heat loss: how fast the room cools while the radiator is off, per degree of difference to outside
//    (k in 1/h; Newton's law of cooling). Small k = well insulated.
//  - a gentler "eco" version of the room's plan (a little lower comfort, night setback by insulation)
//  - savings estimate: heat demand ~ k * sum over time of (set temperature - outside temperature),
//    evaluated for the current and the eco plan on the last 14 days of real outdoor temperatures.
'use strict';
const sched = require('./schedule');

function median(a) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }

// samples: [{at, temp, heating}] of the room; out: [{at, temp}] outside, both sorted by time
function lossK(samples, out) {
  if (!out.length) return null;
  const ks = []; let j = 0;
  const outAt = at => { while (j + 1 < out.length && out[j + 1].at <= at) j++; return Math.abs(out[j].at - at) < 3 * 3600000 ? out[j].temp : null; };
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i]; if (a.heating || a.temp == null) continue;
    for (let n = i + 1; n < samples.length; n++) {
      const b = samples[n], dt = (b.at - a.at) / 3600000;
      if (b.heating || dt > 1.6) break;
      if (dt >= 0.9) {
        const o = outAt(a.at); if (o == null || a.temp - o < 4 || b.temp == null) break;
        const k = (a.temp - b.temp) / dt / (a.temp - o);
        if (k > 0.002 && k < 0.4) ks.push(k);   // >0.4/h is an open window, not the walls
        break;
      }
    }
  }
  return ks.length >= 6 ? Math.round(median(ks) * 1000) / 1000 : null;
}
function insulation(k) { if (k == null) return null; return k < 0.035 ? 'good' : k < 0.07 ? 'mid' : 'poor'; }

const isBath = name => /bad|bath|baie|dusch|wc/i.test(name || '');
const isNight = min => min >= 22 * 60 || min < 6 * 60;

// eco version of one day plan [{min,temp}]
function ecoDay(plan, cls, name, floor) {   // floor: { min, night } - the household's lowest temperatures (owner's house rule)
  if (!plan.length) return plan;
  const comfort = Math.max(...plan.map(b => b.temp));
  const setback = cls === 'poor' ? 3 : cls === 'good' ? 1 : 2;
  const bath = isBath(name);
  return plan.map(b => {
    let t = b.temp;
    if (!bath && t >= 21.5) t -= 0.5;                                  // a little less at comfort level (1° ~ 6% less heating)
    if (isNight(b.min) || t <= comfort - 2) t = Math.min(t, Math.max(16, comfort - setback - (bath ? 0 : 0.5)));   // nights and low phases: setback by insulation
    if (floor) t = Math.min(b.temp, Math.max(t, floor.min || 0, isNight(b.min) ? floor.night || 0 : 0));   // up to the floor, never above the current plan
    return { min: b.min, temp: Math.round(t * 2) / 2 };
  });
}

// heat demand index of a weekly plan over real outdoor history: sum of max(0, Tset - Tout) per hour
function demand(planFor, out, from, to) {
  let sum = 0;
  for (let at = from; at < to; at += 3600000) {
    const d = new Date(at); const plan = planFor(d); if (!plan || !plan.length) continue;
    const tset = sched.tempAt(plan, d.getHours() * 60 + d.getMinutes());
    const o = nearest(out, at); if (o == null) continue;
    sum += Math.max(0, tset - o);
  }
  return sum;
}
function nearest(out, at) {
  let lo = 0, hi = out.length - 1; if (hi < 0) return null;
  while (lo < hi) { const m = (lo + hi) >> 1; if (out[m].at < at) lo = m + 1; else hi = m; }
  const c = out[lo]; return Math.abs(c.at - at) < 3 * 3600000 ? c.temp : null;
}

// room report: { k, insulation, heatPerDegreeDay, plan: {work, weekend}, eco: {work, weekend}, savingPct, tips: [codes] }
function roomPlan({ name, samples, out, work, weekend, dayType, now = Date.now(), floor = null }) {
  const k = lossK(samples, out); const cls = insulation(k);
  const eco = { work: ecoDay(work, cls || 'mid', name, floor), weekend: ecoDay(weekend, cls || 'mid', name, floor) };
  const from = now - 14 * 86400000;
  const cur = demand(d => dayType(d) === 'weekend' ? weekend : work, out, from, now);
  const neu = demand(d => dayType(d) === 'weekend' ? eco.weekend : eco.work, out, from, now);
  const savingPct = cur > 0 ? Math.max(0, Math.round((1 - neu / cur) * 100)) : null;
  // heating hours per degree-day (base 20) over the last 30 days: comparable between rooms and months
  let heatH = 0, dd = 0;
  for (let i = 0; i + 1 < samples.length; i++) if (samples[i].heating && samples[i].at > now - 30 * 86400000) heatH += Math.min(35 * 60000, samples[i + 1].at - samples[i].at) / 3600000;
  for (const o of out) if (o.at > now - 30 * 86400000) dd += Math.max(0, 20 - o.temp) / 24;   // hourly outdoor samples
  const tips = [];
  const comfort = Math.max(...work.map(b => b.temp), 0);
  if (comfort >= 22 && !isBath(name)) tips.push({ code: 'tooWarm', temp: comfort });
  const nightT = work.length ? sched.tempAt(work, 3 * 60) : null;
  if (!floor && nightT != null && comfort - nightT < 1) tips.push({ code: 'noSetback', setback: cls === 'poor' ? 3 : cls === 'good' ? 1 : 2 });
  if (cls === 'poor') tips.push({ code: 'poor' });
  if (cls === 'good') tips.push({ code: 'good' });
  if (k == null) tips.push({ code: 'learning' });
  return { heatH, dd, k, insulation: cls, heatPerDD: dd > 1 ? Math.round(heatH / dd * 100) / 100 : null, eco, savingPct, tips };
}

// money: annual heating energy (kWh, from the bill, or estimated from the floor area) and the price per kWh.
// The energy is shared out over the rooms by their heating hours; 1 heating hour of one room is worth
// annual kWh / annual room-heating hours (last 30 days scaled up by degree-days; a German year has ~3600 Kd base 20).
const YEAR_DD = 3600;
// heat demand per m² and year by the insulation the rooms measured themselves (typical German values)
const PER_M2 = { good: 70, mid: 120, poor: 170 };
// energy class of the German energy certificate (GEG), kWh of heat per m² and year
const CLASSES = [[30, 'A+'], [50, 'A'], [75, 'B'], [100, 'C'], [130, 'D'], [160, 'E'], [200, 'F'], [250, 'G'], [Infinity, 'H']];
const energyClass = v => CLASSES.find(([lim]) => v < lim)[1];
function houseInsulation(rooms) {
  const c = {}; for (const r of rooms) if (r.insulation) c[r.insulation] = (c[r.insulation] || 0) + 1;
  const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; return best ? best[0] : null;
}
function money(tariff, rooms) {
  if (!tariff || !(tariff.price > 0)) return null;
  const cop = tariff.fuel === 'heatpump' ? 3 : 1;   // heat pump: the bill counts electricity, ~3 kWh heat per kWh power
  const ins = houseInsulation(rooms);
  const area = tariff.area > 0 ? tariff.area : null;
  const kwhYear = tariff.kwhYear > 0 ? tariff.kwhYear : area ? area * (PER_M2[ins] || 130) / cop : null; if (!kwhYear) return null;
  const H = rooms.reduce((a, r) => a + (r.heatH || 0), 0), dd = Math.max(0, ...rooms.map(r => r.dd || 0));
  const yearH = H > 1 && dd > 20 ? H * YEAR_DD / dd : Math.max(1, rooms.length) * 1600;
  const kwhPerHour = kwhYear / yearH;
  const per = rooms.map(r => { const share = H > 1 ? (r.heatH || 0) / H : 1 / Math.max(1, rooms.length); const cost = kwhYear * share * tariff.price; return { aid: r.aid, costYear: Math.round(cost), saveYear: r.savingPct ? Math.round(cost * r.savingPct / 100) : 0 }; });
  const costYear = per.reduce((a, r) => a + r.costYear, 0);
  const out = { price: tariff.price, kwhYear: Math.round(kwhYear), estimated: !(tariff.kwhYear > 0), fromMeter: !!tariff.fromMeter, insulation: ins, kwhPerHour, costYear, saveYear: per.reduce((a, r) => a + r.saveYear, 0), rooms: per };
  // CO2 price inside the bill (BEHG 2026: 65 EUR/t; ETS2 from 2028 expected higher): kg CO2 per kWh fuel, incl. 19 % VAT
  const EF = { gas: 0.201, oil: 0.266 }[tariff.fuel];
  if (EF) { const tco2 = kwhYear * EF / 1000; out.co2 = { t: Math.round(tco2 * 10) / 10, now: Math.round(tco2 * 65 * 1.19), at100: Math.round(tco2 * 100 * 1.19), at150: Math.round(tco2 * 150 * 1.19) }; }
  if (area) {
    out.area = area; out.eurM2Month = Math.round(costYear / area / 12 * 100) / 100;
    if (tariff.kwhYear > 0) { out.perM2 = Math.round(kwhYear * cop / area); out.cls = energyClass(out.perM2); out.vsAvg = Math.round((out.perM2 / 130 - 1) * 100); }
  }
  return out;
}

// "Abgleich-Check": is every radiator sized/fed right for its room? (software check, not a certified hydraulic balancing)
// supply ~ warm-up rate + losses at a design gap of 20 K, need ~ losses at 20 K. Rooms are compared with the house median.
function balance(rooms) {
  const rows = rooms.map(r => {
    const learned = r.rate != null && r.learned;
    const need = r.k != null ? r.k * 20 : null;
    const ratio = learned ? (need != null ? (r.rate + need) / need : r.rate) : null;
    return { ...r, ratio };
  });
  const vals = rows.filter(r => r.ratio != null).map(r => r.ratio);
  if (vals.length < 2) return { ready: false, rooms: rows.map(r => ({ ...r, verdict: null })), hint: null };
  const med = median(vals);
  const out = rows.map(r => { if (r.ratio == null) return { ...r, verdict: null, rel: null }; const rel = Math.round(r.ratio / med * 100) / 100; return { ...r, rel, verdict: rel < 0.7 ? 'low' : rel > 1.4 ? 'high' : 'ok' }; });
  const rates = rows.filter(r => r.learned).map(r => r.rate); const mr = rates.length ? median(rates) : null;
  // heating curve: everything warms very fast -> flow temperature can go down; slow everywhere -> too low
  const hint = mr == null ? null : mr > 2.5 && !out.some(r => r.verdict === 'low') ? 'curveDown' : mr < 0.6 ? 'curveUp' : 'curveOk';
  return { ready: true, median: Math.round(med * 100) / 100, rateMedian: mr, hint, rooms: out };
}
// real meter readings: use between readings, and a yearly figure scaled by heating degree-days (Gt20/15: days with a
// mean below 15 count 20 - mean). reads: [{d:'YYYY-MM-DD', v}] sorted; factor: units -> kWh; tank: oil level in litres,
// which goes down with use and up with a delivery (a period with a delivery in it is left out, its use is unknown).
// dayOut: { 'YYYY-MM-DD': mean outside }. Days without outside data get the average of the covered days (needs 70 %).
function meterYear(reads, factor, dayOut, tank = false) {
  if (!reads || reads.length < 2) return null;
  let units = 0, days = 0, kd = 0, have = 0;
  for (let i = 1; i < reads.length; i++) {
    const a = reads[i - 1], b = reads[i], du = tank ? a.v - b.v : b.v - a.v; if (du < 0) continue;
    const t0 = Date.parse(a.d), t1 = Date.parse(b.d); units += du; days += Math.round((t1 - t0) / 86400000);
    for (let t = t0; t < t1; t += 86400000) { const m = dayOut[new Date(t).toISOString().slice(0, 10)]; if (m != null) { have++; if (m < 15) kd += 20 - m; } }
  }
  if (days < 7 || !(units > 0)) return null;
  const kwh = units * factor; const out = { days, units: Math.round(units * 10) / 10, kwh: Math.round(kwh), perDay: Math.round(kwh / days * 10) / 10, from: reads[0].d, to: reads[reads.length - 1].d, year: null };
  if (have >= days * 0.7 && have > 0) { kd = kd * days / have; out.kd = Math.round(kd); if (kd >= 30) out.year = Math.round(kwh * YEAR_DD / kd); }
  return out;
}
module.exports = { meterYear, balance, money, energyClass, lossK, insulation, ecoDay, roomPlan, demand };
