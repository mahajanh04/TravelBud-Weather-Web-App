# Reactive Travel Pack Advisor

- Vue 3 client (no CLI) using v-model, v-if, v-for, event directives and moustache.
- Express server exposing `/api/trip?city=...`, consuming OpenWeather Forecast and Air Pollution APIs.
- 3-day summary table + umbrella and Cold/Mild/Hot categories.
- Innovation: server-side TTL caching, Air Quality health explanations, dynamic packing checklist, saved cities on client.

## Setup
1. `npm install`
2. Copy `server/.env.example` to `server/.env` and set `OPENWEATHER_API_KEY`.
3. `npm run start` then open `http://localhost:5174`.

## Notes
- No Vue scaffolding used.
- Client uses only CDN Vue and static files.
- Caching TTL defaults to 600s. Change via `CACHE_TTL_SECONDS` in `.env`.
