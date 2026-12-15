# Known Bugs

Last updated: 2026-12-15

<!-- Run /bugtracker to populate this file. Run /bugfixer to fix one item. -->

<!-- Entry format:
**Short description**

What goes wrong, why, and under what condition.

- File: `path/to/file.jsx:lineNumber`
- Impact: [user-visible / data loss / silent failure / crash]
-->

**A failed alerts refresh hides active severe-weather alerts**

Any error other than a cancelled request sets alerts to `[]`. If an alert is showing and one refresh fails (Wi-Fi drop, 429, NWS 5xx, timeout), the alert bar and sheet disappear as if the alert ended. `[]` isn't null, so App's `alerts == null` retry doesn't run; they return at the next good poll (about 5 minutes). Only a 4xx means "outside NWS coverage", and a 429 is not that; `apiFetch` sets `err.status`, so the cases can be told apart.

- File: `src/hooks/useWeather.js:372`
- Impact: user-visible / silent failure

**Explore shows the home station's high for the explored place**

`stationId` stays set while exploring, so `historyDaily` still returns the home station's day. `todayObservedHigh` / `todayObservedLow` are passed on with no `isExploring` check, and `todayHigh()` takes the largest value. Home reached 75°, the explored place 20°: its "Today" card shows 75°. The Detailed dashboard's "Today so far" card has the same gap.

- File: `src/App.jsx:273`, `src/components/ForecastTab.jsx:68`, `src/components/DashboardView.jsx:262` and `:447`
- Impact: user-visible (wrong temperature)

**Old readings stay under the new place's name when a switch fails**

The reset effect clears the forecast, air quality and alerts but not `current`. After switching station or place, the previous readings show under the new name until the first reply. If that request fails they stay there, beside the error banner.

- File: `src/hooks/useWeather.js` (reset effect on `dataSourceKey`)
- Impact: user-visible (wrong readings)

**A late location reply overwrites a station set up from a pasted link**

The cleanup clears only the 500 ms timer, not the position request or reverse geocode already running. On first run, allow location, then paste a setup link before the lookup ends: the late callback saves a preview profile over the new station profile.

- File: `src/components/LocationSetup.jsx:16`
- Impact: data loss (saved station)

**Tonight's forecast snow labels this morning's rain "snowmelt"**

For today, `parseModelDaily` replaces rain and snow with so-far sums but keeps `depthM` as the full day's `snow_depth_max`. On bare ground, light rain the model mostly missed (< 0.5 mm) with snow due tonight is classified `melt`. Reproduced 2026-12-15. `rainRateOf` then returns 0, so the theme and activity scores read dry. Fix direction: request hourly `snow_depth` and use the maximum up to now.

- File: `src/utils/precipModel.js:47`, used at `src/utils/precipType.js:82`
- Impact: user-visible (wrong label, theme and scores)

**Rain falling on existing snow is labelled snowmelt**

With snow on the ground and the model under 0.5 mm so far, `classifyPrecip` returns `melt` before looking at the station's readings. Reproduced with 0.30" in the gauge at 45°F and dew point 44°F, air the station check would call rain. The model lags real rain, so this can last an hour or more, and the activity prompt says it isn't raining. Model-first is the documented order, so decide whether saturated, above-freezing air should override it.

- File: `src/utils/precipType.js:79`
- Impact: user-visible (wrong label, theme and scores)

**Snow falling now is described as rain**

Only `melt` is special-cased. When the rate is above 0 and the kind is `frozen` or `mixed`, the daily and activity prompts say "Raining now", and `deriveFromSensors` (no iconCode) labels the hero card Light Rain / Heavy Rain, beside a Precip tile that says snow.

- File: `api/insight.js:211`, `api/insight.js:401`, `src/utils/sky.js:79`
- Impact: user-visible

**Forecast text sent to the AI calls snow "rain"**

`rainPhrase` words `precipitation_probability` with `rainTerm` and never looks at the hourly `weathercode`, which is already fetched. A 25°F snowy evening goes into all three AI cards' prompts as "rain likely 90%".

- File: `src/utils/outlook.js:33`, `src/utils/insightVocab.js:103`
- Impact: user-visible (AI text)

**Preview and Explore show about a quarter of the real rain rate**

Open-Meteo's `current.precipitation` is the last 15 minutes' amount (`interval: 900`), not inches per hour as the code comment says. Checked live 2026-12-15: it matched the 15-minute series in six rainy places. Heavy rain misses the 0.1 in/hr stormy threshold and activity scores come out too high. Fix: scale by `3600 / interval`.

- File: `src/hooks/useWeather.js:203`
- Impact: user-visible (wrong rate, theme and scores)

**Trends "30 Day" can exceed the app's own request limit**

The proxy allows 30 requests per 5 minutes per IP. Loading the app and opening Trends uses about 14, and 30 Day adds about 23 more; last year's comparison adds about 30 again. Later days get a 429 and drop out of the chart, the 30-day rain total counts them as 0, and nothing retries them. The limit is per server instance, so it won't happen every time. Not confirmed in production logs.

- File: `src/hooks/useTrendsData.js:59`, `api/weather.js:11`
- Impact: user-visible (missing days, low totals)

**The moon icon draws the wrong phase**

The dark circle is clipped to one half of the disc, so it can never make a crescent, and the waxing side is inverted: a new moon is drawn fully lit and a nearly full moon about 60% lit. The phase name and percentage beside it are right, so the card contradicts itself. Move the shape into `moon.js` with a test.

- File: `src/components/SunMoonCard.jsx:79`
- Impact: user-visible

**The radar map stays on the old place**

`MapContainer` reads `center` only when it mounts and nothing re-centres it. Exploring a new place (or returning to the station) while on the Radar tab moves the marker off-screen and leaves the map where it was until the tab is reopened.

- File: `src/components/RadarTab.jsx:236`
- Impact: user-visible

**The hero condition ignores the rain gauge when there is an icon code**

`baseCondition` uses `iconCode` directly, while `resolveAutoTheme` lets the gauge overrule it. A dry gauge with a model code of Rain shows "Rain" on a cloudy theme; 0.2 in/hr with a Sunny code shows "Sunny" on a stormy theme.

- File: `src/utils/sky.js:96`
- Impact: user-visible

**Today's precipitation is called rain before its data loads**

`useTodayPrecipKind` says kind is null until the data is in, but `classifyPrecip` with no history or model returns `rain`. On a thaw day the theme and scores can start out rainy, and the Dashboard briefing can be requested with the wrong label; if that reply lands first it is saved for an hour.

- File: `src/hooks/useTodayPrecipKind.js:33`
- Impact: user-visible

**Trends stops updating while left open, and Low can be above Current**

The "Today vs. One Year Ago" and 24-hour data load once per visit; their effects don't depend on the observation time. Current keeps updating, so on a cooling evening it can drop below the Low shown next to it. High includes the live reading; Low doesn't.

- File: `src/hooks/useTrendsData.js:36` and `:54`, `src/components/TrendsTab.jsx:330`
- Impact: user-visible

**Last year's 24-hour rain line drops to zero at midnight**

`fixMidnightReset` carries this year's running total across midnight, but last year's values are copied from two separate days that each restart at 0.

- File: `src/utils/trends.js` (`buildHourlyRows`)
- Impact: user-visible

**Pressing Enter in search can pick a place from the previous query**

Old suggestions stay until the new search returns. Type "Portland", change it to "Paris" and press Enter at once: it selects Portland.

- File: `src/components/LocationSearchInput.jsx:90`
- Impact: user-visible

**The year-over-year note treats ties as warmer, wetter or "top"**

`>=` comparisons give "Warmer day than last year: peaked at 75° vs 75°", "would top last year's 62°" with a 62° forecast, and "wetter" on equal totals.

- File: `src/utils/yoyInsight.js:92`, `:98`, `:145`, `:154`
- Impact: user-visible

**Alert rows lose their layout on iOS 10**

Flex is set directly on a `<button>`, which iOS 10 Safari ignores. On the iPad 4 dashboard the alert bar's icon, label and arrow run together and long names are cut off; in the alerts sheet they stack. Use an inner span, as `.y-collapsible-inner` does. Not seen on a device.

- File: `src/components/AlertBar.jsx:22`, `src/components/AlertsSheet.jsx:35`
- Impact: user-visible (old iPads)

**Missing spacing and tints on iOS 10**

iOS 10 ignores flex `gap` and `color-mix()`. AI tags touch each other and their icons, the key-expiry links run together, changelog bullets touch their text, and the alert and key banner tints disappear. Not seen on a device.

- File: `src/components/HeroCard.jsx:147`, `:173`, `:189`, `:218`, `:452`; `src/components/KeyExpiryBanner.jsx:23`, `:27`, `:31`; `src/components/ChangelogModal.jsx:133`, `:168`, `:176`, `:221`, `:233`, `:266`; `src/components/LocationSearchInput.jsx:129`; `src/components/AlertBar.jsx:24`
- Impact: user-visible (old iPads)

**The TV app can ignore a new setup link, or reopen an old one**

If the page already shows the link's address minus the `#setup` part, `loadUrl` only changes the fragment: no reload, and the app reads the link only at startup, so a renewed key isn't applied. Separately, only the last link is remembered and `setIntent` is never called, so after link B, Android restarting the app from link A's intent reopens A. From reading the code; not tested on a TV.

- File: `tv/android/app/src/main/java/app/yardobs/tv/MainActivity.java:97` and `:117`
- Impact: silent failure

**The iPhone widget shows "Sunny" when its forecast call fails**

In station mode a failed Open-Meteo call leaves the code null, and `condition()` reads null as 0 (Sunny) with `isDay` defaulting to 1, so midnight or a storm shows a sun. Use the unknown condition instead, and add a null case to the parity test.

- File: `public/widget/yardobs-widget.js:104`
- Impact: user-visible

**A missing rain reading last year is reported as a dry day**

`precipTotal ?? 0` turns "no reading" into "no precipitation that day" in the daily prompt. Needs a station whose daily summary has temperatures but no rain value.

- File: `api/insight.js:387`
- Impact: user-visible (AI text)

**Radar playback pauses on the oldest frame**

The long hold is meant for the most recent frame, but it applies when `next === 0`, the first frame.

- File: `src/components/RadarTab.jsx:181`
- Impact: user-visible (minor)

**The hourly strip's day label lags in wide windows**

`offsetLeft` is measured from the page, not the scroll box, because no ancestor is positioned. In a 1440px window it is about 500px off, so "Today" stays while tomorrow's hours are centred. On a phone the error is about 16px.

- File: `src/components/ForecastTab.jsx:219`
- Impact: user-visible (desktop)

**Preview and Explore sometimes say "your station"**

The radar marker always says "Your Station", and while an insight loads the hero card says "Your backyard today" and "Analyzing your station data…" even without a station.

- File: `src/components/RadarTab.jsx:255`, `src/components/HeroCard.jsx:171`, `:187`
- Impact: user-visible (minor)

**The alerts sheet can reopen by itself**

If alerts clear while the sheet is open, `alertsOpen` stays true, so the next alert opens the sheet without a tap.

- File: `src/App.jsx:324`
- Impact: user-visible (minor)

**A damaged setup link still says "This device is set up"**

The note checks only that the address starts with `#setup`, not that the link could be read.

- File: `src/App.jsx:96`
- Impact: user-visible (minor)

**Trends can show "-0°C"**

The Avg value and `DeltaCell` use `toFixed` directly instead of `fixed()`.

- File: `src/components/TrendsTab.jsx:186`, `:189`, `:192`, `:514`
- Impact: user-visible (minor)

**Some US and Myanmar devices start in metric**

The time-zone list lacks Puerto Rico, Guam and the other US territories, the current names `America/Indiana/Indianapolis` and `America/Kentucky/Louisville`, and `Asia/Rangoon`, which V8 reports even for Yangon. First run only; Settings overrides it.

- File: `src/utils/units.js:12`
- Impact: user-visible (minor)
