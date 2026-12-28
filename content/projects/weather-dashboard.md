---
title: "Project 4: Live Weather Dashboard (Zero API Key)"
description: "Build a responsive city weather app using Open-Meteo's free public API with search, unit toggle (°C/°F), loading states, and graceful error handling."
order: 4
stage: "Learn Next"
level: "Beginner"
stack: "HTML, CSS, Vanilla JavaScript & Open-Meteo API"
duration: "3–4 hours"
difficulty: "Beginner"
diagramId: "http-cycle"
keywords:
  - weather
  - fetch
  - open-meteo
  - public api
  - no api key
  - json
  - beginner project
---

## Prerequisites & What This Teaches

- **Prerequisites:** [5. Web Fundamentals](/start-here/web-fundamentals) (`fetch()`, JSON, responsive CSS).
- **What you learn:** Chaining two HTTP requests (Geocoding → Forecast), handling loading/error/empty states cleanly, caching recent cities in `localStorage`, and building without exposing secrets.

## Starter Structure

```text
weather-app/
├── index.html       # Semantic search form, current card, 5-day grid
├── styles.css       # Responsive CSS Grid + accessible contrast
├── weather-api.mjs  # Pure fetch + response parsing helpers
└── app.js           # UI events, loading states, °C/°F toggle
```

## Milestones

1. **Milestone 1 — Geocode a City:** Call `https://geocoding-api.open-meteo.com/v1/search?name=Manila&count=1` and read `latitude`, `longitude`, and `name`.
2. **Milestone 2 — Fetch Forecast:** Pass coordinates to `https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min`.
3. **Milestone 3 — UI States & Unit Toggle:** Add a loading indicator, a clear `"City not found"` banner, a `°C / °F` toggle button (`aria-pressed`), and save the last searched city in `localStorage`.

## Core Code Pattern

```javascript
export async function fetchCityWeather(city) {
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
  );
  if (!geoRes.ok) throw new Error(`Geocoding failed (HTTP ${geoRes.status})`);
  const geo = await geoRes.json();
  if (!geo.results?.length) throw new Error(`No matching city found for "${city}".`);

  const { latitude, longitude, name, country } = geo.results[0];
  const wxRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,wind_speed_10m`
  );
  if (!wxRes.ok) throw new Error(`Forecast failed (HTTP ${wxRes.status})`);
  const wx = await wxRes.json();
  return { location: `${name}, ${country}`, tempC: wx.current.temperature_2m, windKmh: wx.current.wind_speed_10m };
}
```

## Common Problems & Testing Checklist

- **Common problems:** Opening via `file://` (use `python -m http.server 8000`); forgetting `encodeURIComponent(city)` for multi-word cities like `"Quezon City"`; crashing when `geo.results` is `undefined`.
- **Testing checklist:**
  - [ ] Searching `"Manila"` renders live temperature and wind speed.
  - [ ] Searching `"zzzznotacity"` displays a friendly error without console crashes.
  - [ ] Works cleanly at `375px` mobile width and via keyboard `Tab`/`Enter`.

## Deployment & README Template

Deploy the static folder to **Vercel Hobby** or **Cloudflare Pages** (zero build step, zero secrets). Include in `README.md`: live URL, screenshot, note that Open-Meteo is non-commercial free tier (10k/day), and local run command (`python -m http.server 8000`).

## Stretch Goals

Pair with the **PSA PSGC API** (`psgc.cloud/api/v2/regions`) to add a Philippine city quick-picker, or render an hourly temperature sparkline in SVG.
