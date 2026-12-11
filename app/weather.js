// Outdoor temperature and humidity from Open-Meteo (free, no key). Only the place the user picked is sent.
'use strict';
async function current(lat, lon) {
  const u = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,is_day,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max&forecast_days=1&timezone=auto`;
  const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json();
  if (!j.current) throw new Error('weather: no data');
  const c = j.current, d = j.daily || {}; const d0 = k => (d[k] || [])[0] ?? null;
  // sunrise/sunset come as local time of the place; with utc_offset_seconds they become real instants
  const inst = s => s ? Date.parse(s + 'Z') - (j.utc_offset_seconds || 0) * 1000 : null;
  return { temp: c.temperature_2m, hum: c.relative_humidity_2m, feels: c.apparent_temperature ?? null, code: c.weather_code ?? null, day: c.is_day === 1, wind: c.wind_speed_10m ?? null,
    max: d0('temperature_2m_max'), min: d0('temperature_2m_min'), rain: d0('precipitation_probability_max'), sunrise: inst(d0('sunrise')), sunset: inst(d0('sunset')), at: Date.now() };
}
async function geocode(name, lang = 'de') {
  const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=${lang}&format=json`;
  const j = await (await fetch(u, { signal: AbortSignal.timeout(15000) })).json();
  return (j.results || []).map(r => ({ name: r.name, region: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
}
module.exports = { current, geocode };
