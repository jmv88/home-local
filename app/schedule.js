// Plan helpers. A plan for one day = [{min (0..1439), temp}] sorted; the first block should start at 0.
'use strict';
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function tempAt(plan, m) {
  let t = plan.length ? plan[plan.length - 1].temp : null;   // before the first block: last block of the day carries over
  for (const b of plan) if (b.min <= m) t = b.temp;
  return t;
}
// next change of temperature after minute m: {min, temp}; min >= 1440 means tomorrow
function nextChange(today, tomorrow, m) {
  const cur = tempAt(today, m);
  for (const b of today) if (b.min > m && b.temp !== cur) return { min: b.min, temp: b.temp };
  const plan = tomorrow && tomorrow.length ? tomorrow : today;
  let prev = cur;
  for (const b of plan) { if (b.temp !== prev) return { min: 1440 + b.min, temp: b.temp }; prev = b.temp; }
  return null;
}
// validate [{time:"HH:MM"|min, temp}] -> sorted unique rows, or {error}
function clean(rows) {
  const out = new Map();
  for (const r of rows) {
    let min = r.min;
    if (typeof r.time === 'string') { const mm = /^(\d{1,2}):(\d{2})$/.exec(r.time); if (!mm) return { error: 'time' }; min = Number(mm[1]) * 60 + Number(mm[2]); }
    min = Number(min); const temp = Math.round(Number(r.temp) * 2) / 2;
    if (!Number.isInteger(min) || min < 0 || min > 1439) return { error: 'time' };
    if (!Number.isFinite(temp) || temp < 5 || temp > 25) return { error: 'temp' };
    out.set(min, temp);
  }
  if (out.size > 12) return { error: 'too many' };
  const list = [...out].map(([min, temp]) => ({ min, temp })).sort((a, b) => a.min - b.min);
  if (list.length && list[0].min !== 0) list.unshift({ min: 0, temp: list[list.length - 1].temp });
  return list;
}
module.exports = { ymd, tempAt, nextChange, clean };
