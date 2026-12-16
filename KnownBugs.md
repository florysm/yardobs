# Known Bugs

Last updated: 2026-12-16

<!-- Run /bugtracker to populate this file. Run /bugfixer to fix one item. -->

<!-- Entry format:
**Short description**

What goes wrong, why, and under what condition.

- File: `path/to/file.jsx:lineNumber`
- Impact: [user-visible / data loss / silent failure / crash]
-->

**Trends "30 Day" can exceed the app's own request limit**

The proxy allows 30 requests per 5 minutes per IP. Loading the app and opening Trends uses about 14, and 30 Day adds about 23 more; last year's comparison adds about 30 again. Later days get a 429 and drop out of the chart, the 30-day rain total counts them as 0, and nothing retries them. The limit is per server instance, so it won't happen every time. Not confirmed in production logs.

- File: `src/hooks/useTrendsData.js:59`, `api/weather.js:11`
- Impact: user-visible (missing days, low totals)

**The moon icon draws the wrong phase**

The dark circle is clipped to one half of the disc, so it can never make a crescent, and the waxing side is inverted: a new moon is drawn fully lit and a nearly full moon about 60% lit. The phase name and percentage beside it are right, so the card contradicts itself. Move the shape into `moon.js` with a test.

- File: `src/components/SunMoonCard.jsx:79`
- Impact: user-visible

**The hero condition ignores the rain gauge when there is an icon code**

`baseCondition` uses `iconCode` directly, while `resolveAutoTheme` lets the gauge overrule it. A dry gauge with a model code of Rain shows "Rain" on a cloudy theme; 0.2 in/hr with a Sunny code shows "Sunny" on a stormy theme.

- File: `src/utils/sky.js:101`
- Impact: user-visible

**Trends stops updating while left open, and Low can be above Current**

The "Today vs. One Year Ago" and 24-hour data load once per visit; their effects don't depend on the observation time. Current keeps updating, so on a cooling evening it can drop below the Low shown next to it. High includes the live reading; Low doesn't.

- File: `src/hooks/useTrendsData.js:36` and `:54`, `src/components/TrendsTab.jsx:327`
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

- File: `src/utils/yoyInsight.js:93`, `:99`, `:146`, `:155`
- Impact: user-visible

**Alert rows lose their layout on iOS 10**

Flex is set directly on a `<button>`, which iOS 10 Safari ignores. On the iPad 4 dashboard the alert bar's icon, label and arrow run together and long names are cut off; in the alerts sheet they stack. Use an inner span, as `.y-collapsible-inner` does. Not seen on a device.

- File: `src/components/AlertBar.jsx:22`, `src/components/AlertsSheet.jsx:35`
- Impact: user-visible (old iPads)

**Missing spacing and tints on iOS 10**

iOS 10 ignores flex `gap` and `color-mix()`. AI tags touch each other and their icons, the key-expiry links run together, changelog bullets touch their text, and the alert and key banner tints disappear. Not seen on a device.

- File: `src/components/HeroCard.jsx:148`, `:174`, `:190`, `:219`, `:458`; `src/components/KeyExpiryBanner.jsx:23`, `:27`, `:31`; `src/components/ChangelogModal.jsx:133`, `:168`, `:176`, `:221`, `:233`, `:266`; `src/components/LocationSearchInput.jsx:129`; `src/components/AlertBar.jsx:24`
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

- File: `api/insight.js:360`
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

- File: `src/components/RadarTab.jsx:255`, `src/components/HeroCard.jsx:172`, `:188`
- Impact: user-visible (minor)

**The alerts sheet can reopen by itself**

If alerts clear while the sheet is open, `alertsOpen` stays true, so the next alert opens the sheet without a tap.

- File: `src/App.jsx:331`
- Impact: user-visible (minor)

**A damaged setup link still says "This device is set up"**

The note checks only that the address starts with `#setup`, not that the link could be read.

- File: `src/App.jsx:96`
- Impact: user-visible (minor)

**Trends can show "-0°C"**

The Avg value and `DeltaCell` use `toFixed` directly instead of `fixed()`.

- File: `src/components/TrendsTab.jsx:187`, `:190`, `:193`, `:511`
- Impact: user-visible (minor)

**Some US and Myanmar devices start in metric**

The time-zone list lacks Puerto Rico, Guam and the other US territories, the current names `America/Indiana/Indianapolis` and `America/Kentucky/Louisville`, and `Asia/Rangoon`, which V8 reports even for Yangon. First run only; Settings overrides it.

- File: `src/utils/units.js:12`
- Impact: user-visible (minor)
