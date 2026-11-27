'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const { validateInput } = require('./lib/validate');
const { categorize } = require('./lib/aqi');
const { computeCommuteImpact } = require('./lib/impact');
const { createAirService } = require('./lib/airData');
const { createPlanner } = require('./lib/gemini');
const { buildFallbackPlan } = require('./lib/fallback');

function createApp({
  airService = createAirService(),
  planner = createPlanner({ apiKey: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL || undefined }),
  planLimit = 20,
} = {}) {
  const app = express();
  app.set('trust proxy', 1); // behind Render's proxy, so rate limits use the real client IP
  app.use(helmet());
  app.use(express.json({ limit: '10kb' }));

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: planLimit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again in a few minutes.' },
  });

  app.get('/api/health', (_req, res) => res.json({ status: 'ok', ai: planner.enabled }));

  app.post('/api/plan', limiter, async (req, res) => {
    const parsed = validateInput(req.body);
    if (!parsed.ok) return res.status(400).json({ error: 'Please fix the highlighted fields.', details: parsed.errors });
    const input = parsed.value;

    let air;
    try {
      air = await airService.get(input.city);
    } catch (err) {
      if (err.code === 'CITY_NOT_FOUND') {
        return res.status(404).json({ error: 'We could not find that place. Try just the city name, e.g. "Kolkata".' });
      }
      return res.status(502).json({ error: 'Live air quality data is unavailable right now. Please try again shortly.' });
    }

    const category = categorize(air.aqi);
    const impact = computeCommuteImpact(input.commute, air.aqi);

    let plan = null;
    let source = 'fallback';
    if (planner.enabled) {
      try {
        plan = await planner.generate({
          air, category: category.label, household: input.household, home: input.home,
          commute: input.commute, impact, language: input.language, notes: input.notes,
        });
        source = 'gemini';
      } catch (err) {
        console.error('Planner failed, using fallback:', err.message);
      }
    }
    if (!plan) plan = buildFallbackPlan({ air, category, input, impact });

    res.json({ air, category, impact, plan, source });
  });

  app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid request body.' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong.' });
  });

  return app;
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  createApp().listen(port, () => console.log(`airePuro running on port ${port}`));
}

module.exports = { createApp };
