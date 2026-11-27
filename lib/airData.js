'use strict';

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const TTL_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 200;

function fail(code, message) {
  const err = new Error(message);
  err.code = code;
  return err;
}

async function getJson(fetchImpl, url) {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw fail('AIR_UNAVAILABLE', `Upstream error ${res.status}`);
  return res.json();
}

// Looks up live air quality for a city. Results are cached per city for 15 minutes
// so repeat requests do not hit the free upstream APIs.
function createAirService({ fetchImpl = fetch, now = Date.now } = {}) {
  const cache = new Map();

  async function get(city) {
    const key = city.toLowerCase();
    const hit = cache.get(key);
    if (hit && now() - hit.at < TTL_MS) return hit.value;

    try {
      const geo = await getJson(
        fetchImpl,
        `${GEO_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
      );
      const place = geo && geo.results && geo.results[0];
      if (!place) throw fail('CITY_NOT_FOUND', 'City not found');
      const air = await getJson(
        fetchImpl,
        `${AIR_URL}?latitude=${place.latitude}&longitude=${place.longitude}` +
          '&current=us_aqi,pm2_5,pm10&timezone=auto'
      );
      const cur = air && air.current;
      if (!cur || !Number.isFinite(cur.us_aqi)) throw fail('AIR_UNAVAILABLE', 'No AQI data');
      const value = {
        city: place.name,
        region: [place.admin1, place.country].filter(Boolean).join(', '),
        aqi: Math.round(cur.us_aqi),
        pm25: Number.isFinite(cur.pm2_5) ? Math.round(cur.pm2_5) : null,
        pm10: Number.isFinite(cur.pm10) ? Math.round(cur.pm10) : null,
        updated: cur.time || null,
      };
      if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
      cache.set(key, { at: now(), value });
      return value;
    } catch (err) {
      if (err.code) throw err;
      throw fail('AIR_UNAVAILABLE', 'Air quality service unreachable');
    }
  }

  return { get };
}

module.exports = { createAirService, TTL_MS };
