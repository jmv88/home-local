// Outdoor temperature and humidity from Open-Meteo (free, no key). Only the place the user picked is sent.
'use strict';
async function current(lat, lon) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&hourly=temperature_2m,shortwave_radiation&forecast_days=2&timezone=auto`;
  const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json();
  if (!j.current) throw new Error('weather: no data');
  const c = j.current, d = j.daily || {}; const d0 = k => (d[k] || [])[0] ?? null;
  // sunrise/sunset come as local time of the place; with utc_offset_seconds they become real instants
  const inst = s => s ? Date.parse(s + 'Z') - (j.utc_offset_seconds || 0) * 1000 : null;
  return { temp: c.temperature_2m, hum: c.relative_humidity_2m, feels: c.apparent_temperature ?? null, code: c.weather_code ?? null, day: c.is_day === 1, wind: c.wind_speed_10m ?? null,
    hours: (j.hourly && j.hourly.time || []).map((tm, i) => [inst(tm), j.hourly.temperature_2m[i], (j.hourly.shortwave_radiation || [])[i] ?? null]).filter(x => x[1] != null), max: d0('temperature_2m_max'), min: d0('temperature_2m_min'), rain: d0('precipitation_probability_max'), sunrise: inst(d0('sunrise')), sunset: inst(d0('sunset')), at: Date.now() };
}
async function geocode(name, lang = 'de') {
  const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=${lang}&format=json`;
  const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json();
  return (j.results || []).map(r => ({ name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}
// daily mean outside temperature for past days (meter readings), dates as YYYY-MM-DD of the place:
// the archive for older days (it lags ~5 days), the forecast API's past_days for the recent ones
async function dailyMeans(lat, lon, from) {
  const q = `latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=temperature_2m_mean&timezone=auto`; const out = {};
  const add = j => { const d = j && j.daily; if (d && d.time) d.time.forEach((k, i) => { if (d.temperature_2m_mean[i] != null) out[k] = d.temperature_2m_mean[i]; }); };
  const today = new Date().toISOString().slice(0, 10), archEnd = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  if (from < archEnd) add(await (await fetch(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${from}&end_date=${archEnd}`, { signal: AbortSignal.timeout(20000) })).json());
  add(await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}&past_days=10&forecast_days=1`, { signal: AbortSignal.timeout(15000) })).json());
  delete out[today]; return out;
}
// outlook for the oil tank: the next 16 days (forecast) and a normal year (the last 365 days, as MM-DD -> mean)
async function outlook(lat, lon) {
  const q = `latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&daily=temperature_2m_mean&timezone=auto`;
  const fc = {}, norm = {};
  const f = await (await fetch(`https://api.open-meteo.com/v1/forecast?${q}&forecast_days=16`, { signal: AbortSignal.timeout(15000) })).json();
  if (f.daily && f.daily.time) f.daily.time.forEach((k, i) => { if (f.daily.temperature_2m_mean[i] != null) fc[k] = f.daily.temperature_2m_mean[i]; });
  const d = x => new Date(Date.now() - x * 86400000).toISOString().slice(0, 10);
  const a = await (await fetch(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${d(372)}&end_date=${d(7)}`, { signal: AbortSignal.timeout(20000) })).json();
  if (a.daily && a.daily.time) a.daily.time.forEach((k, i) => { if (a.daily.temperature_2m_mean[i] != null) norm[k.slice(5)] = a.daily.temperature_2m_mean[i]; });
  return { fc, norm };
}
module.exports = { current, geocode, dailyMeans, outlook };
