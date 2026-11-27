'use strict';

// US AQI breakpoints (as returned by Open-Meteo's us_aqi field).
const LEVELS = [
  { max: 50, key: 'good', label: 'Good' },
  { max: 100, key: 'moderate', label: 'Moderate' },
  { max: 150, key: 'sensitive', label: 'Unhealthy for sensitive groups' },
  { max: 200, key: 'unhealthy', label: 'Unhealthy' },
  { max: 300, key: 'very_unhealthy', label: 'Very unhealthy' },
  { max: Infinity, key: 'hazardous', label: 'Hazardous' },
];

function categorize(aqi) {
  if (!Number.isFinite(aqi) || aqi < 0) return null;
  const level = LEVELS.findIndex((l) => aqi <= l.max);
  return { level, key: LEVELS[level].key, label: LEVELS[level].label };
}

module.exports = { categorize, LEVELS };
