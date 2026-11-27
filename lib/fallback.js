'use strict';

const { MODE_LABELS } = require('./impact');

// Rule-based plan used when Gemini is unavailable (no key, timeout, bad output).
// It keeps the app useful offline and makes behaviour deterministic for tests.
function buildFallbackPlan({ air, category, input, impact }) {
  const { household, home, commute } = input;
  const level = category.level;
  const sensitive = household.children || household.elderly || household.respiratory;

  const routine = [];
  if (level <= 1) {
    routine.push({
      action: 'Enjoy outdoor activity and air out your home for a few minutes.',
      why: `AQI is ${air.aqi} (${category.label}), so outdoor air is not a major risk today.`,
      impact: 'Fresh air dilutes indoor pollutants that build up from cooking and cleaning.',
    });
  } else {
    routine.push({
      action: 'Keep outdoor time short and move exercise or play indoors.',
      why: 'Breathing harder while active pulls more fine particles (PM2.5) deep into the lungs.',
      impact: 'Cuts the amount of polluted air you breathe in during the hours smog is worst.',
    });
    routine.push({
      action: 'Check the hourly AQI and plan errands for the cleanest part of the day.',
      why: 'In winter, smog often settles in the early morning and late evening.',
      impact: 'Avoiding peak hours lowers your exposure without giving up your routine.',
    });
  }
  if (level >= 2 && sensitive) {
    routine.push({
      action: 'For children, older adults or anyone with breathing problems, limit time outside and use a well-fitted N95/FFP2 mask when going out.',
      why: 'These groups feel the effects of smog sooner and more strongly.',
      impact: 'A snug N95 filters most fine particles; cloth or loose masks filter far less.',
    });
  }

  const indoor = [];
  if (level >= 2) {
    indoor.push({
      action: 'Keep windows and doors closed during high-AQI hours and seal visible gaps.',
      why: 'Outdoor smog leaks indoors through open windows and gaps.',
      impact: 'Keeps indoor PM2.5 noticeably lower than outside.',
    });
  }
  indoor.push({
    action: 'Run a HEPA purifier in the bedroom or main room if you have one; keep doors closed so it cleans one room well.',
    why: 'HEPA filters trap fine particles that ordinary fans only stir around.',
    impact: 'Gives the people who spend the most time in that room cleaner air to breathe.',
  });
  indoor.push({
    action: 'Damp-mop and wipe surfaces instead of dry sweeping; skip incense and mosquito coils on smoggy days.',
    why: 'Dry sweeping lifts settled dust and smoke adds particles indoors.',
    impact: 'Removes sources of indoor particles you control directly.',
  });
  if (home.cooking === 'biomass') {
    indoor.push({
      action: 'Move cooking from wood/biomass to LPG or induction if you can, and ventilate while cooking.',
      why: 'Burning biomass indoors releases high levels of fine smoke.',
      impact: 'Removes one of the largest indoor PM2.5 sources in the home.',
    });
  }
  if (home.heating === 'wood_coal') {
    indoor.push({
      action: 'Replace wood or coal heating with an electric heater or extra layers; never burn fuel in a closed room.',
      why: 'Burning wood or coal adds smoke and carbon monoxide to indoor air.',
      impact: 'Lowers both indoor smoke and carbon monoxide risk.',
    });
  }

  const alternatives = [];
  const from = MODE_LABELS[commute.mode];
  const to = MODE_LABELS[commute.altMode];
  if (impact.exposureWarning) {
    alternatives.push({
      action: `Avoid ${to} on days like today (AQI ${air.aqi}); take the metro or bus instead.`,
      why: 'Walking or cycling makes you breathe harder in polluted air.',
      impact: 'Protects your lungs while still keeping a low-emission trip.',
    });
  } else if (impact.savedKgPerWeek > 0) {
    alternatives.push({
      action: `Switch your ${commute.distanceKm} km trip from ${from} to ${to} on ${commute.daysPerWeek} day(s) a week.`,
      why: 'Shared or human-powered travel emits less per person than a private vehicle.',
      impact: `About ${impact.savedKgPerWeek} kg less CO2 per week (about ${impact.savedKgPerMonth} kg a month). This is an estimate.`,
    });
  } else {
    alternatives.push({
      action: 'Combine errands into fewer trips, carpool, and switch the engine off at red lights.',
      why: 'Fewer cold starts and less idling means less exhaust where people live.',
      impact: 'Reduces the exhaust added to your street.',
    });
  }
  alternatives.push({
    action: 'Never burn leaves, plastic or garbage, and report open burning in your area.',
    why: 'Open burning is a big local source of winter smog.',
    impact: 'Stops a source that raises PM2.5 for the whole neighbourhood.',
  });

  return {
    summary: `AQI in ${air.city} is ${air.aqi} (${category.label}). ${
      level >= 2
        ? 'Plan to reduce exposure today.'
        : 'Conditions are fine; these habits keep your footprint low.'
    }`,
    sections: [
      { title: 'Your day', actions: routine },
      { title: 'Cleaner air at home', actions: indoor },
      { title: 'Lower-emission choices', actions: alternatives },
    ],
    safetyNote:
      'This is general guidance, not medical advice. If anyone has trouble breathing, chest pain or severe coughing, seek medical care.',
  };
}

module.exports = { buildFallbackPlan };
