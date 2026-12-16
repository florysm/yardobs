# Tech Debt

Last updated: 2026-12-15

<!-- Run /codecleaner to populate this file. Run /debtpayer to address one item. -->
<!-- Item numbers are stable: resolved items are removed, not renumbered. -->

## High Priority

_None open. Items 1–3 (insight flow, insight handlers, error banner) were fixed 2026-11-17._

## Medium Priority

**8. Rain-threshold and score-band vocabulary defined in more than one place**

`insightVocab.js` `DAY_PARTS` is the day-part vocabulary (TrendsTab's separate `dayPhase` was folded into it 2026-11-17 — `yoyInsight.js` maps day parts onto its modes). The time windows are done (2026-11-17): the AQI window is `AQI_DAY_START/END` + `AQI_WINDOW_LABEL` in `insightVocab.js`, used by `aqiForDay` and the Forecast prompt, and the activity arc's hours are `ARC_START_HOUR/END_HOUR` in `scoring.js`. Still open: rain-probability thresholds live in 4 places (`insightVocab.js` `RAIN_TERMS`, `scoring.js` `precipProbToRate`, the `>= 20` "% fcst" check at `scoring.js:72`, and the hourly strip's `HOURLY_MIN_POP_WET/STORM` in `weatherIcons.js`), and `scoreColor` hard-codes the 65/50 bands instead of calling `scoreBand`.

**18. Precipitation kinds are worded and tested in many places**

Five tables keyed by kind in 2 files: `AMOUNT_WORDS` and `TAGS` (`precipType.js:109`, `:122`), `LAST_YEAR_PRECIP`, `TAG_WORDS` and `TODAY_PRECIP` (`api/insight.js:333`, `:349`, `:355`). The "is it snow" test (`frozen` or `mixed`) is written 4 times (`precipType.js:141`, `:148`, `yoyInsight.js:44`, `api/insight.js:215`), and raw `'melt'` checks sit in `NowTab`, `TrendsTab`, `yoyInsight` and `api/insight.js`. Each place handles its own subset, which is how snow ended up described as rain (KnownBugs). Prompt wording can differ, but the tables belong side by side with shared `isSnowKind` / `isMeltKind` helpers.

**19. Day labels for precipitation are worked out more than once**

Last year's: `HeroCard.jsx:291` uses the daily summary's total and low, `TrendsTab.jsx:286` the hourly history's, so the AI card and Trends can disagree about the same day. Today's: `useTodayPrecipKind` is meant to be the only one, but `TrendsTab.jsx:233` (`kindOf` / `dayKind`) classifies today again from its own model copy. One shared helper would cover both.

**20. Today's high and low have no single rule**

`todayHigh()` (`weatherCalc.js:45`) is used by ForecastTab and TrendsTab, but `DashboardView.jsx:275` repeats it inline with its own low rule, Trends has no low rule, and `App.jsx:278` repeats the extraction `summarize()` already does. Add `todayLow()` and use both everywhere.

**21. The dashboard and phone layouts repeat each other**

Air Quality / Dew Point / Wind Gust cards (`DashboardView.jsx:411`, `NowTab.jsx:43`), the "Unable to load weather data" card (`DashboardView.jsx:383`, `NowTab.jsx:22`), `GearIcon` (`DashboardView.jsx:93`, `TopBar.jsx:13`), "N min ago" (`DashboardView.jsx:47`, `TopBar.jsx:5`), and the wordmark ×3 (`DashboardView.jsx:352`, `TopBar.jsx:108`, `LocationSetup.jsx:75`).

**22. Expired AI insights are never removed from localStorage**

Insight keys include the date and expire after an hour, but `readInsightCache` only ignores old entries and nothing deletes them. They build up daily; if storage ever fills, `writeStored` fails silently for settings and the key too. Sweep expired entries on startup.

## Lower Priority

**10. Repeated inline style objects instead of `.y-*` classes**

Recounted 2026-12-15:

- Mono value (14px/500) ×5: `ForecastTab.jsx:40`, `TrendsTab.jsx:185`, `:513`, `ActivityScoreCard.jsx:39`, `SunMoonCard.jsx:10`. Two 15px variants: `ForecastTab.jsx:67`, `HeroCard.jsx:465`.
- Uppercase labels ×18 with 5 letter-spacings, in `ChangelogModal`, `TrendsTab`, `SunMoonCard`, `HeroCard`, `SettingsDrawer`, `ForecastTab`, `StationForm` and `TrendsLockedPlaceholder`.
- Section headers ×3: `ForecastTab.jsx:227`, `:277`, `TrendsTab.jsx:345`.
- "API source" footer ×3: `NowTab.jsx:71`, `ForecastTab.jsx:300`, `TrendsTab.jsx:535`. ForecastTab's says "TWC" even in preview, where the forecast comes from Open-Meteo.
- Skeletons ×3: `NowTab.jsx:14`, `ForecastTab.jsx:87`, `:102`.
- AI badge and "Updated … · refreshes hourly" ×2: `HeroCard.jsx:173`, `:228`, `ForecastTab.jsx:113`, `:126`.
- Text inputs ×5: `StationForm.jsx:77`, `:216`, `LocationSearchInput.jsx:116`, `LocationSetup.jsx:127`, `ChangelogModal.jsx:149`.

Candidates: `.y-value`, `.y-eyebrow`, `.y-section-title`, `.y-source`, `.y-skeleton`, `.y-input`.

**12. Hour formatters multiplying**

Partly done 2026-11-17: `fmtClockTime(date, timeZone)` in `format.js` replaced the identical `fmtSunTime`/`fmtMoonTime` and the `updatedAt` line copied in `HeroCard.jsx`/`ForecastTab.jsx`. Still open: `RadarTab.jsx:132` frame times ignore `getLocaleHour12` (could use `fmtClockTime`); `AlertsSheet.jsx` `fmtAlertTime` (weekday + time) stays separate. Hour formatters still overlap: `shortHour` '9p', `fmtHourShort` '9P', `fmtHourIso`/`fmtTimeTick` '9pm' with identical bodies, `getBestWindow`'s '2 PM' — and the last one's "Peak " prefix is stripped again in 2 places (`api/insight.js:222`, `ActivityScoreCard.jsx:129`). `getBestWindow` and the dashboard's hard-coded `DAY_TICKS` (`DashboardView.jsx:199`, added since) show AM/PM to 24-hour users.

**23. Bottom sheet built 3 times**

Backdrop, panel and drag handle are repeated in `AlertsSheet.jsx:97`, `ChangelogModal.jsx:51` and `SettingsDrawer.jsx:124`. They already differ: ChangelogModal doesn't handle Escape.

**24. Most of `THEMES` in `themes.js` is unused**

Of 30 fields per theme only 7 are read (`accent`, `yoy`, `tempHigh`, `tempLow`, `bg`, `ts`, `hero`). The other 23 repeat the `body.theme-*` blocks in `index.css` by hand. `--deco-ring` is defined in all 6 themes and used nowhere.

**25. Date-key parsing is written 4 times**

`YYYYMMDD` is sliced by hand in `trends.js:15`, `precipType.js:94`, `precipModel.js:19` and `:20`. These belong in `dateUtils.js`.

**26. Small leftovers**

`HourSkeleton` (`ForecastTab.jsx:80`) is unused, and the 3 skeletons animate with a `pulse` keyframe that doesn't exist. `api/importResolution.test.js:18` doesn't cover `api/client-error.js`. `formatSnowEstimate` (`precipType.js:131`) bypasses `units.js` and `fixed()`. `client-error.js` says both ends scrub reports, but only the server does. The precipitation model's cache check (`precipModel.js:72`) lacks the `age >= 0` guard.
