# YardObs

![version](https://img.shields.io/badge/version-1.4.0-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![node](https://img.shields.io/badge/node-18%2B-brightgreen) [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fflorysm%2Fyardobs)

A mobile-first personal weather station dashboard with AI-powered activity scoring and hyperlocal insights.

## What is this?

YardObs is a personal weather dashboard built around your own backyard weather station. Instead of checking a generic city forecast, it shows exactly what's happening at your location right now — temperature, wind, rain, air quality — and uses that data to score whether conditions are good for grilling, gardening, letting the dog out, or any other outdoor activity. It also remembers what the weather was doing a year ago today so you can see how this season compares.

The Anthropic key stays on the server. Your TWC station key is stored only in your own browser and sent straight through to The Weather Company — it is never committed, never bundled, and never shared with other users. If you set up the iPhone widget, a copy also lives in that script on your phone, and if you send yourself a "Set up another device" link, the key travels inside that link. If the app hits an error, it sends a short report (the error, app version and browser type) to the server's log; it never includes your key.

> **No weather station? No problem.** Use [Preview Mode](#option-a--preview-mode-no-weather-station-required) to explore the full app with any location — no API keys or hardware required.

## Live Demo

**[yardobs.app](https://yardobs.app)** — open in Preview Mode to try it without a personal weather station.

## Installing YardObs

YardObs is a **Progressive Web App (PWA)** — you can install it directly to your phone's home screen and use it like a native app, with no app store required.

**iOS (Safari)**
1. Open [yardobs.app](https://yardobs.app) in Safari
2. Tap the Share button (the box with an arrow pointing up) at the bottom of the screen
3. Scroll down and tap **Add to Home Screen**
4. Tap **Add**

**Android (Chrome)**
1. Open [yardobs.app](https://yardobs.app) in Chrome
2. Tap the three-dot menu in the top-right corner
3. Tap **Add to Home Screen** or **Install App**
4. Tap **Add**

**Desktop (Chrome or Edge)**
1. Open [yardobs.app](https://yardobs.app)
2. Click the install icon (⊕) in the address bar on the right
3. Click **Install**

> YardObs is designed mobile-first and feels native on a phone home screen. Desktop works well too, but the experience is optimized for a narrow viewport.

### iPhone Home Screen Widget

iOS only allows home screen widgets from native apps, so YardObs provides one through the free [Scriptable](https://apps.apple.com/app/scriptable/id1405459188) app:

1. Install Scriptable from the App Store
2. In YardObs, open **Settings → Home Screen widget** and tap **Copy widget script**
3. In Scriptable, tap **+**, paste, and name the script "YardObs"
4. Long-press your home screen, add a small or medium Scriptable widget, then edit it and choose **YardObs**

The widget shows current conditions from your station (or your preview location) plus today's high/low and rain chance, and taps through to the app. The script calls Weather.com and Open-Meteo directly from your phone. In station mode it contains your TWC API key, so don't share it. After renewing your key or changing your station, location, or units, tap **Update installed widget** in the same Settings section: it opens Scriptable and updates the widget in place, no re-pasting needed. Lock Screen widgets (rectangular, circular, and inline) are supported too. For a frosted backing panel behind the rectangular Lock Screen widget, edit the widget and type `panel` in its **Parameter** field.

## Features

- **Live Conditions** — temperature, feels-like, humidity, wind, pressure, dew point, UV index, solar radiation, and precipitation; auto-refreshes every 5 minutes
- **Severe Weather Alerts** — active NWS alerts appear as a colored banner at the top of the dashboard; tap to read the full alert text, timing, and safety instructions; refreshes every 5 minutes
- **Activity Score** — 0–100 suitability score for 5 activities (BBQ & Smoking, Gardening, Sports & Recreation, Outdoor Leisure, Dog Walking), with a weighted factor breakdown and best time-of-day window
- **AI Insights** — Claude-generated daily backyard briefing and per-activity narrative, cached to minimize API calls
- **Trends** — hourly and daily charts for temperature, humidity, pressure, and precipitation across 24h / 7d / 30d ranges, with optional year-over-year overlay; precipitation days are labelled rain, snow or likely snowmelt, with a snowfall estimate on snow days
- **5-day Forecast** — daily highs/lows and precipitation chance, plus an hourly scroll view grouped by day
- **Live Radar** — animated US radar (last hour observed + 2-hour HRRR forecast) on an interactive Leaflet map with play/pause controls
- **Air Quality** — current AQI with plain-language label (Good, Moderate, etc.)
- **Units & Locale** — imperial (°F / mph / in) or metric (°C / km/h / mm) auto-detected from your device's region, with a manual override in Settings; time displays follow your device's 12h or 24h clock preference
- **Adaptive Theming** — 6 themes (sunny, cloudy, rainy, stormy, light, dark) auto-selected from current conditions using your station's rain gauge as ground truth; manual override persisted in `localStorage`
- **Preview Mode** — explore with any location without owning a personal weather station
- **Dashboard Mode** — a one-screen landscape layout for a tablet on a stand, with a clock, a stale-data warning, and screen keep-awake; three sizes (Large, Normal, Detailed) plus Auto, which picks from the screen size; turn it on per device in Settings → Layout
- **Google TV / Android TV app** — a small wrapper app (`tv/`) that opens the Dashboard full screen on a TV and keeps it awake; built as an APK by GitHub Actions and installed with `adb` (see [tv/README.md](tv/README.md))
- **In-app Changelog** — version history accessible from the settings drawer
- **iPhone Widget** — small and medium home screen widgets plus Lock Screen widgets via the free Scriptable app, set up from Settings with one copy-and-paste
- **API Key Expiry Reminders** — record your TWC key's expiration date and YardObs (and the widget) warns you two weeks before it stops working
- **Set Up Another Device** — send yourself a link from Settings that sets up your station and key on a second device, such as a tablet; the details ride in the part of the link browsers never send to a server; the key is scrambled in the link, and the link can open the other device straight into Dashboard mode. Add it to the Home Screen from the page the link opens
- **Location Search** — geocoding via Open-Meteo to find any location for preview or comparison

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| UI framework | React 19 + Vite 6 | Mobile-first, 420px max-width; full-width Dashboard layout for tablets; legacy bundle for iOS 10+ |
| Styling | Tailwind CSS v3 + CSS variable themes | 6 condition-aware themes |
| Charts | Recharts 2 | Line charts with optional YoY overlay |
| Maps | Leaflet 1.9 + React-Leaflet 5 | Iowa Environmental Mesonet radar tiles, Stadia Maps basemap |
| AI insights | Anthropic Claude API (`claude-haiku-5-5`) | Activity, daily briefing, forecast-day; server-side only |
| Backend | Vercel Serverless Functions (Node.js) | `api/weather.js`, `api/insight.js`, `api/client-error.js` |
| Weather data | The Weather Company (TWC) PWS API | Current obs, history, 5-day forecast |
| Hourly forecast | Open-Meteo (free, no key required) | Global hourly forecast (5 days) plus a daily block, works for any location worldwide |
| Air quality | Open-Meteo (free, no key required) | Current AQI, PM2.5, PM10, ozone, plus 5 days of hourly AQI |
| Precipitation type | Open-Meteo forecast + historical archive (free, no key required) | Daily rain, snowfall and snow depth, to tell rain from snow and snowmelt |
| Weather alerts | NOAA / NWS (free, no key required) | US severe-weather alerts |
| Sun position | SunCalc | Derives day/night from coordinates for reliable night theming |
| Deployment | Vercel | |

The frontend is a React SPA. Two Vercel serverless functions act as API proxies: `api/weather.js` forwards the caller's own TWC key upstream, and `api/insight.js` calls Claude without exposing the Anthropic key to the browser. Open-Meteo requests also go through the same proxy for consistency (and are also called directly from the browser in a couple of places); it doesn't require a key.

## Project Structure

```
yardobs/
├── api/
│   ├── weather.js        # TWC + Open-Meteo + NWS proxy (forwards the caller's own TWC key)
│   ├── insight.js        # Claude AI insight engine (activity, daily and forecast-day; failures return 502/503, never cached)
│   ├── client-error.js   # Writes error reports from the app to the function log (scrubs key-shaped text)
│   └── lib/
│       ├── cors.js       # Origin allowlist + OPTIONS preflight
│       ├── insightPersona.js  # Shared AI persona and prompt rules
│       ├── rateLimit.js  # Per-IP sliding-window rate limiter + client IP (clock-jump safe)
│       ├── sanitize.js   # Request body size clamping (prevents token inflation)
│       └── validate.js   # Pure validators for coords, station IDs, dates
├── src/
│   ├── App.jsx           # Root: theme resolution, phone/dashboard layout, tab routing, settings drawer
│   ├── themes.js         # Single source of truth for all theme color values
│   ├── polyfills.js      # Stand-ins for browser APIs old Safari lacks (AbortController, ResizeObserver)
│   ├── components/
│   │   ├── TopBar.jsx              # Station ID + live last-updated timestamp
│   │   ├── HeroCard.jsx            # Current temp hero; toggles to AI daily briefing
│   │   ├── DashboardView.jsx       # One-screen tablet layout: Large/Normal/Detailed sizes, clock, stale-data warning, keep-awake, nightly reload
│   │   ├── NavTabs.jsx             # Now / Trends / Forecast / Radar tab bar
│   │   ├── NowTab.jsx              # Conditions detail grid + Activity Score Card
│   │   ├── ActivityScoreCard.jsx   # Scored activity picker with factor breakdown
│   │   ├── AlertBar.jsx            # Active severe-weather alert banner
│   │   ├── KeyExpiryBanner.jsx     # TWC key expiration reminder strip
│   │   ├── AlertsSheet.jsx         # Full alert detail sheet (tap-to-expand)
│   │   ├── TrendsTab.jsx           # History charts with YoY overlay (lazy-loaded)
│   │   ├── ForecastTab.jsx         # 5-day + hourly forecast view
│   │   ├── RadarTab.jsx            # Animated radar map (lazy-loaded)
│   │   ├── SunMoonCard.jsx         # Sunrise/sunset and moon phase, rise and set
│   │   ├── SettingsDrawer.jsx      # Settings: bottom sheet on phones, side panel on tablets; theme, units, layout, station, widget, changelog
│   │   ├── Collapsible.jsx         # One-line Settings row that opens in place
│   │   ├── LocationSetup.jsx       # Onboarding: station ID entry or preview mode
│   │   ├── LocationSearchInput.jsx # Geocoding search for preview mode
│   │   ├── ChangelogModal.jsx      # In-app changelog viewer
│   │   ├── MetricCard.jsx          # Reusable single-metric display card
│   │   ├── TrendsLockedPlaceholder.jsx  # "Connect a station to unlock trends"
│   │   └── ErrorBoundary.jsx       # React error boundary (supports reload)
│   ├── hooks/
│   │   ├── useInsight.js           # Shared AI-insight fetch + localStorage cache for the three cards
│   │   ├── useWindowSize.js        # Window size, kept current through rotation
│   │   ├── useTodayPrecipKind.js   # Today's gauge total labelled rain / snow / snowmelt, for the whole app
│   │   ├── useTrendsData.js        # What the Trends tab fetches, and its loading state
│   │   └── useWeather.js           # Data fetching, polling, caching, alert fetch
│   ├── utils/
│   │   ├── activities.js           # Activity definitions and scoring weights
│   │   ├── alerts.js               # NWS alert normalization + severity helpers
│   │   ├── apiFetch.js             # HTTP client: attaches the saved TWC key, throws errors with status
│   │   ├── dashboardSize.js        # Dashboard sizes, the Auto rule, and fit-to-screen scaling
│   │   ├── dateUtils.js            # Date helpers (toISODate, toDateStr, addDays, lastYearKey)
│   │   ├── deviceSetup.js          # TWC key clean-up + "set up another device" link (build/read)
│   │   ├── forecastNormalize.js    # TWC/Open-Meteo forecast shapes → one internal format
│   │   ├── forecastView.js         # Forecast tab hourly strip + daily cards (on the place's clock)
│   │   ├── format.js               # Display formatting helpers
│   │   ├── geocode.js              # Location search via Open-Meteo Geocoding API
│   │   ├── historyDays.js          # Loads many days of daily history as one range request
│   │   ├── keyExpiry.js            # TWC key expiration date helpers
│   │   ├── moon.js                 # Moon phase and rise/set pass selection
│   │   ├── insightVocab.js         # Shared score/AQI/time-of-day wording for prompts and UI
│   │   ├── outlook.js              # Hourly forecast grouped by part of day, for the AI prompts
│   │   ├── parseChangelog.js       # Changelog parser for the in-app modal
│   │   ├── profile.js              # Profile modes (station/preview) + isExploring
│   │   ├── placeTime.js            # The shown place's clock (Explore across time zones)
│   │   ├── precipModel.js          # Open-Meteo daily rain, snowfall and snow depth (forecast past days + archive)
│   │   ├── precipType.js           # Labels a gauge total rain / snow / mixed / snowmelt, and what is falling now
│   │   ├── precipWords.js          # Words for each kind of precipitation, on screen and in the AI prompts
│   │   ├── radarFrames.js          # Radar frame URLs and times (observed + HRRR forecast), US coverage check, clutter filter
│   │   ├── reportError.js          # Sends uncaught and boundary-caught errors to /api/client-error (5 per page load at most)
│   │   ├── scoring.js              # Activity scoring engine (unit-testable)
│   │   ├── insightCache.js         # Versioned insight cache entries + per-place insight scope
│   │   ├── sparkline.js            # Points for the Detailed dashboard's since-midnight temperature line
│   │   ├── settingsSummary.js      # Station status line for Settings, and the side-panel width breakpoint
│   │   ├── sky.js                  # Theme + hero condition rules (code groups, sensor thresholds)
│   │   ├── sourceTypes.js          # Station vs. forecast-model source type constants
│   │   ├── storageKeys.js          # localStorage key constants + readStored/writeStored
│   │   ├── tint.js                 # Hex color → translucent rgba (iOS 10 has no color-mix)
│   │   ├── trends.js               # Trends chart rows, date keys, rain totals
│   │   ├── units.js                # Imperial/metric conversion + locale detection
│   │   ├── weatherCalc.js          # Feels-like, dew point, and related calculations
│   │   ├── yoyInsight.js           # Trends "Today vs. One Year Ago" note
│   │   ├── widgetScript.js         # Fills your settings into the Scriptable widget script
│   │   └── weatherIcons.js         # TWC icons/labels + the one WMO → TWC code table
│   └── index.css                   # CSS variable theme definitions + component classes
├── public/
│   └── widget/
│       └── yardobs-widget.js       # Scriptable home screen widget template
├── .env.example
├── vercel.json
└── vite.config.js
```

## Getting Started

### Option A — Preview Mode (no weather station required)

Visit [yardobs.app](https://yardobs.app) and choose **Preview Mode** at the prompt — type any city name and explore the full UI with forecast, radar, and activity scoring. No API keys or hardware needed.

To run Preview Mode locally, you only need `ANTHROPIC_API_KEY` (for AI insights) — `VITE_PWS_STATION_ID` is optional. Preview Mode is served entirely by [Open-Meteo](https://open-meteo.com), which needs no API key.

### Option B — Your Own Weather Station

To connect your own [Weather Underground PWS](https://www.wunderground.com/pws/overview) station you'll also need:

- A TWC API key (see below)
- Your PWS station ID (e.g. `KWASEATT123`)

### Getting a TWC API Key

YardObs uses The Weather Company (TWC) PWS API to access your station's live readings and historical data. Access is tied to a free Weather Underground account.

1. Create or log in to your account at [wunderground.com](https://www.wunderground.com)
2. Navigate to [wunderground.com/member/api-keys](https://www.wunderground.com/member/api-keys)
3. Generate a new API key
4. Enter it in **Settings → Station** in the app, along with the key's expiration date (optional) so YardObs can remind you before it expires

> Your key is stored in your own browser and sent to `api/weather.js` as the `x-twc-key` header, which forwards it to The Weather Company. It is never committed, never bundled, and never shared with other users. There is deliberately no server-side fallback key: Preview Mode uses Open-Meteo instead, so anonymous traffic can't spend someone else's TWC quota.

### Fork and Run Locally

```bash
# 1. Fork on GitHub, then clone your fork
git clone https://github.com/florysm/yardobs.git
cd yardobs
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — see the Environment Variables table below

# 3. Start dev server (runs frontend + serverless functions together)
npx vercel dev
```

> Plain `npm run dev` works for UI iteration but API calls will 404 — the serverless functions in `api/` require `vercel dev` to run alongside the frontend.

### Environment Variables

| Variable | Where | Description |
|---|---|---|
| `VITE_PWS_STATION_ID` | `.env` / Vercel dashboard | Your PWS station ID (e.g. `KWASEATT123`). Safe to expose to the browser. Optional — leave blank to use Preview Mode. |
| `VITE_STADIA_API_KEY` | `.env` / Vercel dashboard | [Stadia Maps](https://stadiamaps.com) key for the radar basemap. Bundled into the browser, so restrict it by domain in the Stadia dashboard. Optional on `localhost`. |
| `ANTHROPIC_API_KEY` | Vercel dashboard only | Anthropic Claude key for AI insight generation. Server-side only. |

> There is no `TWC_API_KEY` environment variable. Station owners supply their own key in **Settings → Station**; Preview Mode needs no key at all.

### Deploy Your Own Instance to Vercel

1. Fork the repo on GitHub
2. Click the **Deploy to Vercel** button at the top of this README, or import your fork in the Vercel dashboard
3. Set `ANTHROPIC_API_KEY` as an Environment Variable (Production) in the Vercel project settings — never commit it to the repo
4. Set `VITE_STADIA_API_KEY` (Production) with a [Stadia Maps](https://stadiamaps.com) key, restricted to your domain — without it the radar basemap won't load on a deployed site
5. Optionally set `VITE_PWS_STATION_ID` if you want to pre-seed your station ID
6. Deploy — done

## API Reference

### `GET /api/weather`

Proxies weather data requests. TWC routes require the caller's own key via the `x-twc-key` header; Open-Meteo and NWS routes need no key, which is what lets Preview Mode run unauthenticated.

| `type` | Required params | Source | Key | Returns |
|---|---|---|---|---|
| `current` | `stationId` | TWC | ✅ | Live PWS observation |
| `history` | `stationId`, `date` (YYYYMMDD) | TWC | ✅ | Hourly observations for a specific date |
| `history-recent` | `stationId` | TWC | ✅ | Rolling 7-day hourly data |
| `history-daily` | `stationId`, and `date` or `startDate` + `endDate` (YYYYMMDD, up to 31 days) | TWC | ✅ | Daily summaries (high/low/precip), one per day |
| `forecast` | `lat`, `lon` | TWC | ✅ | 5-day daily forecast. Station owners only — Preview Mode reads its daily forecast from the `daily` block of `hourly-forecast` instead. |
| `hourly-forecast` | `lat`, `lon` | Open-Meteo | — | Global hourly forecast (5 days) **plus** a `daily` block (max/min, weather code, precip probability). Works for any location worldwide. |
| `alerts` | `lat`, `lon` | NWS | — | Active severe-weather alerts (US only; returns empty array outside NWS coverage) |

Air quality and the rain/snow data aren't proxied: the browser calls Open-Meteo's air-quality, forecast and archive APIs directly (see `fetchAirQuality` in `src/hooks/useWeather.js` and `src/utils/precipModel.js`). When TWC has no data (HTTP 204), the history routes return `{ "observations": [] }` and `current` returns a 404.

### `POST /api/insight`

Calls Claude to generate hyperlocal weather insights. Three modes via the `type` field:

**`type: 'activity'`** (the default when no `type` is given) — evaluates current conditions for a specific outdoor activity and returns a short narrative with the key limiting factors, plus when to go, using the rest of today's forecast and the card's best window.

**`type: 'daily'`** — generates a daily backyard briefing with a narrative summary and 3–4 tagged insight cards. Uses year-over-year data if available, and what changes over the next 3 hours.

**`type: 'forecast-day'`** — describes a single day from the 5-day forecast, using that day's hourly forecast grouped by part of day (for today, only the hours still ahead) and air quality.

Caching: 15-minute in-memory TTL on the server (keyed by bucketed weather values to maximize reuse); 1-hour `localStorage` TTL on the client.

### `POST /api/client-error`

Receives error reports from the app (`src/utils/reportError.js`) and writes each one to the function log as a single `[client-error]` line, so crashes on devices without a debugger show up in Vercel's runtime logs. Nothing is stored.

Accepts JSON with `message` (required), `stack`, `componentStack`, `where`, `version`, `ua`, `path` and `size`; each is trimmed to a fixed length, and key-shaped strings and setup links are removed. Returns 204. Rate limited to 20 reports per IP per 10 minutes.

## Theming

Six themes are defined as CSS variable blocks on `body.theme-<name>` in [src/index.css](src/index.css). The active theme is resolved automatically using a sensor-aware cascade: your station's rain gauge is treated as ground truth (a dry reading vetoes a model storm), day/night is derived from your coordinates via SunCalc, and measured solar/UV data determines sunny vs. cloudy. Manual override is stored in `localStorage` under `yardobs-mode`.

All theme color values (CSS hex values, chart palette, PWA meta theme-color, settings preview chips) live in [src/themes.js](src/themes.js) as the single source of truth. [src/index.css](src/index.css) mirrors them as CSS custom properties. Because SVG chart attributes cannot consume CSS variables, resolved hex values for chart colors are exported as `CHART_COLORS` from `themes.js` and passed as props to Recharts components.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines, and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) for community standards.

## Sponsor

If YardObs is useful to you, you can support the project on [Ko-fi](https://ko-fi.com/yardobs). No pressure — it's a free hobby project and always will be.

## Acknowledgments

- [The Weather Company PWS API](https://docs.google.com/document/d/1eKCnKXI9xnoMGRRzOL1xPCBihNV2rOet08qpE_gArAY) — real-time personal weather station data
- [Open-Meteo](https://open-meteo.com) — free, open-source weather forecast, historical weather and air quality API
- [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/ogc/) — NOAA NEXRAD and HRRR radar tiles
- [Stadia Maps](https://stadiamaps.com) — basemap tiles, © OpenMapTiles © OpenStreetMap contributors
- [Anthropic Claude](https://www.anthropic.com) — AI-powered weather insights

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
