# Feature Developer — YardObs

You are implementing a data-driven feature for the YardObs weather PWA. Follow the workflow below exactly — the sequence matters because API constraints shape every design decision.

---

## Workflow

### 1. API Audit First (always)

Before touching any component, read the relevant docs in `docs/TWCAPIDocs/`. Understand:
- What fields are available (and what's missing — e.g., no `pressureAvg`, only `pressureMax`/`pressureMin`)
- Response envelope key: hourly history returns `{ observations: [...] }`, daily summary returns `{ observations: [...] }` (not `summaries`)
- Date range constraints: `history/daily` and `history/hourly` accept `startDate`/`endDate` up to 31 days
- Which endpoints support historical date targeting vs. only rolling windows

### 2. Trace the Existing Data Flow

Map the full path before proposing new code:

```
TWC / Open-Meteo / NWS → api/weather.js (serverless route) → useWeather.js (hook) → App.jsx (props) → phone tabs or DashboardView
Open-Meteo (current in preview, air quality, precipitation model) → browser directly, no proxy
```

**API route** (`api/weather.js`): `type` param is one of `ROUTE_TYPES`: `current`, `history`, `history-recent`, `history-daily`, `forecast`, `hourly-forecast`, `alerts`. Keep that list in step with the `switch`.

**Hook** (`src/hooks/useWeather.js`) — existing fetch functions:
| Function | Endpoint | Caches? | Response key |
|---|---|---|---|
| `fetchCurrent()` | `/v2/pws/observations/current`, or Open-Meteo in preview/Explore | no (5-min poll) | normalized `current` |
| `fetchHistory(dateStr)` | `/v2/pws/history/hourly?date=` | by station + YYYYMMDD; today reused for 15 min | `observations` |
| `fetchHistoryRecent()` | `/v2/pws/observations/hourly/7day` | no (always fresh) | `observations` |
| `fetchHistoryDaily(dateStr)` | `/v2/pws/history/daily?date=` | same cache rules (stable callback) | `observations` |
| `fetchHistoryDays(keys)` | `/v2/pws/history/daily?startDate=&endDate=` | same cache as `fetchHistoryDaily`; only missing days are requested, as one range (`utils/historyDays.js`). Use it for more than one day: the proxy allows 30 requests per 5 minutes per IP | fills `historyDaily` |
| `fetchForecast()` | `/v3/wx/forecast/daily/5day` (station owners; preview uses the hourly response) | state, hourly refresh | normalized by `forecastNormalize.js` |
| `fetchHourlyForecast()` | Open-Meteo via `type=hourly-forecast` | state, hourly refresh | raw `hourly` + `daily` |
| `fetchAirQuality()` | Open-Meteo, direct | state, hourly refresh | raw |
| `fetchAlerts()` | NWS via `type=alerts` (US only) | no (each poll) | normalized by `alerts.js` |

Every fetcher takes `abortRef.current?.signal` once at the start and checks `signal.aborted` before writing state. History fetchers no-op in preview and Explore, but `stationId` stays set while exploring.

**Field locations** — same across all history endpoints:
- Temperature: `imperial.tempAvg` / `tempHigh` / `tempLow`
- Humidity: `humidityAvg` (top-level, NOT in `imperial`)
- Pressure: `imperial.pressureMax` / `pressureMin`
- Rainfall: `imperial.precipTotal` (cumulative from midnight); `imperial.precipRate` (instantaneous)

### 3. Check for Reusable Patterns

Look for these before writing new code:

| Pattern | Where | Use for |
|---|---|---|
| `DeltaCell` component | `TrendsTab.jsx` | Any "this value vs. last year" comparison |
| `mergeHourly(obs, units)` | `src/utils/trends.js` | Normalize hourly API obs → `{time, temp, humidity, pressure, precip}` |
| `mergeDay(o, units)` | `src/utils/trends.js` | Same for daily summary obs |
| `toDateStr(date)` | `src/utils/dateUtils.js` | Date → `YYYYMMDD` key |
| `addDays(date, n)` | `src/utils/dateUtils.js` | Date arithmetic |
| `lastYearKey(date)` | `src/utils/dateUtils.js` | The one "this day last year" rule (never subtract 365 days) |
| `fetchHistoryDay` | `useWeather.js` | Caches and de-duplicates history requests; callbacks safe in `useEffect` deps |
| `stats(arr)` | `src/utils/trends.js` | `{high, low, avg}` from a value array |
| `placeClock(tz)` | `src/utils/placeTime.js` | "Now" and "today" for forecast data, in the shown place's time zone |
| `useInsight` / `runCachedInsight` | `src/hooks/useInsight.js` / `api/insight.js` | Any AI text, client and server side |
| `labelDay`, `fallingNow`, `rainRateOf` | `src/utils/precipType.js` | Rain / snow / snowmelt: a day's total, and what is falling now |
| `precipNote`, `fallingWords`, … | `src/utils/precipWords.js` | Every phrase for a kind of precipitation, on screen and in prompts |
| `readStored` / `writeStored` | `src/utils/storageKeys.js` | All localStorage access |
| `formatTempParts` and friends | `src/utils/units.js` | Unit-aware display values |

### 4. Enter Plan Mode

Use Plan Mode for any change touching data fetching, new state, or new components. Launch parallel Explore agents for codebase research. Ask the user clarifying questions about UX before writing the plan — don't assume choices about what to show, when to show it, or how to handle loading states.

### 5. Implement

- Minimize file count — prefer adding to existing components over creating new ones
- Lazy-fetch new data (trigger on user action or metric selection, not on mount)
- Add `// eslint-disable-next-line react-hooks/exhaustive-deps` with an explanation when intentionally omitting array deps that are stable by value
- Follow all UI dev rules (CSS variables, no hardcoded colors, `var(--delta-up)` / `var(--delta-dn)` for deltas)

---

## Key Files

| File | Role |
|---|---|
| `docs/TWCAPIDocs/` | TWC API reference — read this first |
| `api/weather.js` | Serverless proxy — add new `type` cases here if needed |
| `src/hooks/useWeather.js` | All data fetching and state |
| `src/App.jsx` | Hook wiring; passes props to tab components |
| `src/components/NowTab.jsx` | Current conditions |
| `src/components/TrendsTab.jsx` | Historical charts; data in `useTrendsData`, builders in `utils/trends.js` |
| `src/components/DashboardView.jsx` | Tablet / TV layout — decide whether the feature belongs here too |
| `src/components/ForecastTab.jsx` | 5-day forecast display |

---

## UI Constraints (inherit from ui-dev)

- All colors via `var(--*)` — never hardcoded hex
- Recharts/SVG only: use `chartColors.accent` / `chartColors.yoy` props (SVG can't use `var()`)
- No Tailwind color utilities — app uses CSS variables exclusively
- If you need a new color, add it to all 6 themes in `src/themes.js` + all 6 `body.theme-*` blocks in `src/index.css` (keep theme blocks **unlayered** — outside any `@layer`)
- iOS 10 Safari is supported on the Dashboard: no flex `gap` as the only spacing, no `inset`, no flex directly on `<button>`
- Component classes: `.y-card`, `.y-label`, `.y-stat`, `.y-pill`, `.y-metric`, `.y-msel`

---

## Task

$ARGUMENTS
