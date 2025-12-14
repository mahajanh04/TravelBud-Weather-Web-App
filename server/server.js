// Import required modules and helper files
import 'dotenv/config';                  // Loads environment variables from .env
import express from 'express';           // Express for handling HTTP routes
import fetch from 'node-fetch';          // Used to make API requests
import path from 'path';                 // For handling file paths
import { fileURLToPath } from 'url';     // Converts module URL to file path
import { setCache, getCache } from './cache.js'; // Custom in-memory cache (TTL-based)
import { tempBand, aqiMessage, pollutantAdvice, packingChecklist } from './packAdvisor.js'; // Helper functions

const app = express();
app.use(express.json()); // Parse incoming JSON requests

// Serve static files from the 'public' directory (frontend)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '..', 'public')));

// Environment variables and constants
const PORT = process.env.PORT || 5174;  // Port for server
const API_KEY = process.env.OPENWEATHER_API_KEY; // OpenWeather API key from .env
console.log("Loaded API Key:", API_KEY ? API_KEY.slice(0,6) + "..." : "NOT FOUND");

const TTL = Number(process.env.CACHE_TTL_SECONDS || 600); // Cache expiry time (default 10 min)

// Warn if API key missing
if (!API_KEY) {
  console.warn('Missing OPENWEATHER_API_KEY in .env');
}

/**
 * GET /api/trip?city=Paris
 * Fetches weather + air pollution data and generates a packing checklist.
 */
app.get('/api/trip', async (req, res) => {
  try {
    const city = (req.query.city || '').trim();
    if (!city) return res.status(400).json({ error: 'Missing city parameter' });

    // Check if the data for this city is already cached
    const cacheKey = `trip:${city.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return res.json({ fromCache: true, ...cached }); // Return cached response if found

    // Fetch 5-day / 3-hour forecast from OpenWeather API
    const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric`;
    const wResp = await fetch(url);

    // If the API request fails, send an error response
    if (!wResp.ok) {
      const text = await wResp.text();
      return res.status(wResp.status).json({ error: 'Weather fetch failed', details: text });
    }

    // Parse JSON weather data
    const wData = await wResp.json();
    const coord = wData?.city?.coord; // Latitude and Longitude
    if (!coord) return res.status(404).json({ error: 'City not found or missing coordinates' });

    // Prepare to group weather data for the next 3 days
    const now = Date.now();
    const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
    const until = now + THREE_DAYS;

    // Group readings (every 3 hours) by date (yyyy-mm-dd)
    const byDay = {};
    let anyRain3d = false; // Flag to detect rain in next 3 days

    for (const slot of wData.list) {
      const t = slot.dt * 1000;
      if (t > until) continue; // Ignore forecasts beyond 3 days
      const d = new Date(t);
      const key = d.toISOString().slice(0, 10);

      // Extract temperature, wind, and rainfall data
      const temp = slot.main?.temp ?? 0;
      const wind = slot.wind?.speed ?? 0; // in m/s
      const rain3h = slot.rain?.['3h'] ?? 0; // mm over 3 hours

      // Initialize entry for the day if not already
      if (!byDay[key]) byDay[key] = { temps: [], winds: [], rain: 0 };
      byDay[key].temps.push(temp);
      byDay[key].winds.push(wind);
      byDay[key].rain += rain3h;
      if (rain3h > 0) anyRain3d = true;
    }

    // Build summarized daily weather data (max 3 days)
    const dayKeys = Object.keys(byDay).sort().slice(0, 3);
    const days = dayKeys.map(k => {
      const temps = byDay[k].temps;
      const winds = byDay[k].winds;
      const avgTemp = temps.reduce((a,b)=>a+b,0) / temps.length;
      const maxTemp = Math.max(...temps);
      const maxWind = Math.max(...winds);
      const totalRain = byDay[k].rain;
      return {
        date: k,
        avgTempC: Number(avgTemp.toFixed(1)),
        maxTempC: Number(maxTemp.toFixed(1)),
        maxWindMs: Number(maxWind.toFixed(1)),
        totalRainMm: Number(totalRain.toFixed(1)),
        packBand: tempBand(avgTemp) // "Cold", "Mild", or "Hot"
      };
    });

    // Fetch air pollution data using city coordinates
    const aqiUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${coord.lat}&lon=${coord.lon}&appid=${API_KEY}`;
    const aqiResp = await fetch(aqiUrl);
    if (!aqiResp.ok) {
      const text = await aqiResp.text();
      console.warn('Air API error:', text); // Log warning but continue
    }

    // Parse AQI response if available
    const aqiData = aqiResp.ok ? await aqiResp.json() : null;
    const aqiEntry = aqiData?.list?.[0];
    const aqiLevel = aqiEntry?.main?.aqi ?? 1; // Default to 'Good' if missing
    const aqiLabel = aqiMessage(aqiLevel); // Convert numeric AQI to label
    const elevated = pollutantAdvice(aqiEntry?.components || {}); // Identify elevated pollutants

    // Generate a packing checklist using helper module
    const focusDay = days[Math.min(1, days.length-1)] || days[0]; // Prefer Day 2 if present
    const checklist = packingChecklist(focusDay, anyRain3d, aqiLevel, elevated);

    // Final combined response object
    const result = {
      city: wData.city?.name,
      country: wData.city?.country,
      coord,
      anyRainNext3Days: anyRain3d,
      days,                        // Weather summary table
      umbrella: anyRain3d,          // Umbrella recommendation
      tempCategory3d: [...new Set(days.map(d => d.packBand))], // e.g. ["Mild", "Cold"]
      airQuality: {
        aqiLevel,
        aqiLabel,
        elevatedPollutants: elevated
      },
      packingChecklist: checklist   // Final checklist items
    };

    // Store in cache for faster future responses
    setCache(cacheKey, result, TTL);

    // Send the full result back to the client
    res.json(result);

  } catch (err) {
    // Catch any unexpected errors and send a 500 response
    console.error(err);
    res.status(500).json({ error: 'Server error', details: err.message });
  }
});

// Simple health check endpoint
app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
