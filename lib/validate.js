'use strict';

const MODES = ['car', 'two_wheeler', 'auto', 'bus', 'metro', 'cycle', 'walk'];
const HEATING = ['none', 'electric', 'gas', 'wood_coal'];
const COOKING = ['lpg', 'induction', 'biomass'];
const HOMES = ['apartment', 'house'];
const LANGS = ['en', 'hi'];

const CITY_RE = /^[\p{L}\p{M}\s.,'-]+$/u;
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001F\u007F]/g;

const oneOf = (v, list, fallback) => (list.includes(v) ? v : fallback);

function cleanText(s, max) {
  return String(s ?? '').replace(CONTROL_RE, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function validateInput(body) {
  const errors = [];
  const b = body && typeof body === 'object' ? body : {};

  const city = cleanText(b.city, 80);
  if (city.length < 2 || !CITY_RE.test(city)) {
    errors.push('city: enter a valid city name (letters only, 2-80 characters).');
  }

  const c = b.commute && typeof b.commute === 'object' ? b.commute : {};
  const mode = oneOf(c.mode, MODES, null);
  const altMode = oneOf(c.altMode, MODES, null);
  if (!mode) errors.push('commute.mode: choose how you travel now.');
  if (!altMode) errors.push('commute.altMode: choose a cleaner option to compare.');

  const distanceKm = Number(c.distanceKm);
  if (!Number.isFinite(distanceKm) || distanceKm < 0 || distanceKm > 200) {
    errors.push('commute.distanceKm: enter a one-way distance between 0 and 200 km.');
  }
  const daysPerWeek = Number(c.daysPerWeek);
  if (!Number.isInteger(daysPerWeek) || daysPerWeek < 0 || daysPerWeek > 7) {
    errors.push('commute.daysPerWeek: enter a whole number from 0 to 7.');
  }

  const h = b.household && typeof b.household === 'object' ? b.household : {};
  const home = b.home && typeof b.home === 'object' ? b.home : {};

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      city,
      household: {
        children: h.children === true,
        elderly: h.elderly === true,
        respiratory: h.respiratory === true,
      },
      home: {
        type: oneOf(home.type, HOMES, 'apartment'),
        heating: oneOf(home.heating, HEATING, 'none'),
        cooking: oneOf(home.cooking, COOKING, 'lpg'),
      },
      commute: { mode, altMode, distanceKm, daysPerWeek },
      language: oneOf(b.language, LANGS, 'en'),
      notes: cleanText(b.notes, 300),
    },
  };
}

module.exports = { validateInput, cleanText, MODES, HEATING, COOKING, HOMES, LANGS };
