'use strict';

// Approximate tailpipe/grid CO2 in grams per passenger-km. These are rounded
// planning figures, not measurements; the UI labels results as estimates.
const G_CO2_PER_PASSENGER_KM = {
  car: 170,
  two_wheeler: 70,
  auto: 90,
  bus: 40,
  metro: 30,
  cycle: 0,
  walk: 0,
};

const MODE_LABELS = {
  car: 'car',
  two_wheeler: 'two-wheeler',
  auto: 'auto-rickshaw',
  bus: 'bus',
  metro: 'metro/train',
  cycle: 'cycling',
  walk: 'walking',
};

const round1 = (n) => Math.round(n * 10) / 10;

function computeCommuteImpact({ mode, altMode, distanceKm, daysPerWeek }, aqi) {
  const weeklyKm = distanceKm * 2 * daysPerWeek;
  const diff = G_CO2_PER_PASSENGER_KM[mode] - G_CO2_PER_PASSENGER_KM[altMode];
  const savedKgPerWeek = round1(Math.max(0, diff * weeklyKm) / 1000);
  const savedKgPerMonth = round1(savedKgPerWeek * 4.33);
  const outdoorAlt = altMode === 'cycle' || altMode === 'walk';
  return {
    mode,
    altMode,
    weeklyKm: round1(weeklyKm),
    savedKgPerWeek,
    savedKgPerMonth,
    exposureWarning: outdoorAlt && Number.isFinite(aqi) && aqi > 150,
    isEstimate: true,
  };
}

module.exports = { computeCommuteImpact, G_CO2_PER_PASSENGER_KM, MODE_LABELS };
