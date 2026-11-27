# airePuro

GenAI assistant for families and communities dealing with winter smog. Enter a city and household details; get live AQI, a plan for the day (routine, indoor air, cleaner alternatives) and the direct impact of each choice.

## How it works
- `lib/airData.js`: live AQI from Open-Meteo (no key needed), cached 15 min per city.
- `lib/impact.js`: CO2 savings from fixed emission factors in code, so the AI never invents numbers.
- `lib/gemini.js`: Gemini call with a JSON-only prompt; output is validated and trimmed before use.
- `lib/fallback.js`: rule-based plan if Gemini fails or no key is set.
- `public/`: accessible HTML/CSS/JS UI (English and Hindi), rendered with `textContent` only.

## Run locally
```bash
npm install
cp .env.example .env   # add GEMINI_API_KEY
node --env-file=.env server.js
```
Open https://airepuro.onrender.com/

## Test
```bash
npm test
```

## Security
helmet headers and CSP, rate limiting on `/api/plan`, 10 kb body limit, strict input validation, API key only on the server, user notes passed to the model as data with a prompt-injection rule, no user data stored.

## Deploy on Render
Build command `npm install`, start command `npm start`, env vars `GEMINI_API_KEY` and `GEMINI_MODEL`.
