# Changelog

All notable changes to YardObs are listed here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.17.1] - 2026-12-17

### Fixed

- Severe-weather alerts stay on screen when a refresh fails, the alerts sheet no longer reopens by itself, and switching places no longer shows the old place's readings.
- Snow due later today no longer makes this morning's rain count as snowmelt, and falling snow is called snow on the main card and in the AI briefings.
- The main card's conditions now follow your rain gauge, so they agree with the theme.
- The 30 Day view on Trends no longer loses days or shows rain totals that are too low; a dash appears until every day has loaded.
- Trends stays up to date while it's open, its Low can't sit above the current temperature, and last year's rain line no longer drops at midnight.
- Today's low on the Forecast and Dashboard now includes what your station has already recorded.
- The moon drawing now matches its phase, and is the right way round south of the equator.
- Pressing Enter in the location search no longer picks a place from your previous search.
- Radar now pauses on the last frame instead of the oldest, and the hourly forecast's day label changes at the right time in wide windows.
- Preview and Explore measure rain rates correctly and no longer mention "your station" or use your home station's high and low.
- The AI briefing no longer calls last year a dry day when the rain reading is missing, and the iPhone widget no longer shows "Sunny" when its forecast fails to load (tap "Update installed widget" in Settings to get this).
- Setup links now work when YardObs is already open, a damaged link says so, and the TV app no longer goes back to an old link (the TV part needs the new TV app).
- Alerts, AI tags and reminders are laid out properly on older iPads.
- Devices in US territories, Indianapolis, Louisville and Myanmar now start in imperial units.

## [1.17.0] - 2026-12-08

### Added

- Precipitation totals now say what they were (rain, snow or ice, rain and snow, or likely snowmelt from snow melting into an unheated rain gauge), and every screen and AI briefing labels a day the same way.
- On snow days the app shows an estimated snowfall for your location, such as "≈3.1" snow (est.)", which counts up as a storm goes on.
- The Trends tab marks snow (❄) and likely-snowmelt (≈) days on the precipitation bars and says how much of a period's total was snowmelt or snowfall.

### Fixed

- Forecast hours after dark no longer show a sun behind the rain cloud; night showers now show a plain rain cloud, on the iPhone widget too.
- The AI briefing no longer calls last year's snowmelt "rain", and the year-ago note no longer says last year was dry when a little precipitation fell.
- A rain gauge filling with snowmelt no longer switches the app to its rainy theme or lowers the activity scores.

### Changed

- Clear-night weather icons are back to a simple crescent moon, since the new-moon icon looked like a black dot; the Sun & Moon card still shows the phase.
- "Rainfall" on the Trends tab and the Dashboard's "Rain" are now "Precipitation" and "Precip".

## [1.16.1] - 2026-11-24

### Changed

- Clear-night weather icons now show the moon as it actually looks tonight (new, crescent, half, gibbous or full) instead of always showing a crescent, on the main card, the hourly forecast and today's forecast card.
- The "Today so far" chart on the Detailed dashboard is now labelled as the temperature since midnight, with times along the bottom and the day's high and low marked, and it fills in from left to right as the day goes.

## [1.16.0] - 2026-11-23

### Added

- YardObs on Google TV and Android TV: a small TV app that opens the Dashboard full screen and keeps the TV awake, installed from a computer and set up with a "Set up another device" link (see tv/README.md).
- On the TV, a setup link applies itself once and then clears itself, and the app reconnects on its own if the network or site is briefly down.

## [1.15.1] - 2026-11-20

### Fixed

- Fixed the "Now" card in the hourly forecast showing a different temperature from your station's current reading; it now shows the same live temperature as the main card, on both the Dashboard and the Forecast tab.

## [1.15.0] - 2026-11-20

### Changed

- Settings is much shorter: Station, Set up another device and the Home Screen widget are now one-line rows that open when tapped, and the theme choice is a single Match / Light / Dark control.
- The Done button now sits at the top of Settings, so you can close it without scrolling to the bottom.
- On tablets and computers, Settings opens as a panel on the right instead of a narrow sheet in the middle of the screen.
- The Layout options only appear on tablets and computers, where Dashboard mode makes sense.
- The Station row shows your station and key status at a glance, and opens on its own when the key is missing, expired or about to expire.

### Fixed

- Tapping outside Settings, Alerts or What's new now closes them reliably on iPhones and iPads, including older iPads where it didn't work at all.
- The dimmed background behind Settings now shows on older iPads.
- Buttons in Settings no longer run together on older iPads.

## [1.14.3] - 2026-11-20

### Fixed

- Fixed the Dashboard showing "The dashboard couldn't load" on every tablet and desktop screen since 1.14.1.

### Changed

- Error reports no longer include a harmless startup message from older iPads, and parse errors now say which file they came from.

## [1.14.2] - 2026-11-20

### Fixed

- When the Dashboard fails to load, its error screen now offers to switch to the phone layout, try the Normal size, or reload, instead of only "Try again" with no way back to Settings.

### Changed

- When something goes wrong, the app now sends a short error report (the error, the app version and the browser type, never your API key or setup link) so problems on devices like older iPads can be found and fixed.

## [1.14.1] - 2026-11-20

### Fixed

- Fixed the Detailed dashboard failing to load on older iPads (iOS 10) and getting stuck on "Try again".
- Fixed the Large dashboard leaving the bottom of the screen empty and cutting off the last hourly forecast card on older iPads.
- Fixed the "Aa" and settings button icons sitting off-center on older iPads.
- Fixed the Trends charts not loading on older iPhones and iPads (iOS 10).

### Changed

- The Dashboard now scales itself to fill a tablet's screen at every size, and Large shows the next 6 hours in two rows of bigger cards.
- If one of the Detailed dashboard's extra cards ever fails to load, only that card is left out instead of the whole screen.

## [1.14.0] - 2026-11-20

### Added

- The Dashboard now comes in three sizes: Large for a tablet across the room, Normal (the current layout), and Detailed for up close or a big screen. Pick one from the new "Aa" button or Settings → Layout.
- A new Auto size, the default, picks Normal or Detailed from your screen size.
- Detailed adds a "Today so far" card with the day's high, low, rain total and a temperature line since midnight, and brings back the sun and moon card.
- "Set up another device" can now open the other device straight into Dashboard mode.
- If a home-screen app opens without your station, you can paste a setup link into the first-run screen or the Station ID box to set it up.

### Fixed

- Fixed a setup link losing your station and key when you added YardObs to the Home Screen from the page it opened.
- Setup links now always point to yardobs.app, even when made on a device that opened YardObs at its yardobs.vercel.app address.

### Changed

- The API key inside a setup link is now scrambled, so it can't be read from the address bar or a screenshot. Anyone with the whole link can still use it, so only send it to your own devices.

## [1.13.1] - 2026-11-19

### Fixed

- Fixed the hourly forecast showing the wrong times on older iPads and iPhones (iOS 10), where every hour was off by your time zone's offset.
- Fixed older iPads and iPhones showing a 24-hour clock even when the device is set to 12-hour time.

### Changed

- The Dashboard no longer shows the sun and moon card, which ran off the bottom of the screen on tablets.

## [1.13.0] - 2026-11-19

### Added

- A new "Set up another device" button in Settings → Station sends a link, by AirDrop, Messages or copy, that sets up your station and API key on another device like an iPad, with nothing to type.

### Fixed

- Fixed API keys being rejected when they were pasted with stray spaces or hidden characters.

### Changed

- The API key field now has a Show button and a character count, and a rejected key tells you when it looks mistyped, such as the wrong length.

## [1.12.0] - 2026-11-19

### Added

- A new Dashboard layout for a tablet left on a stand puts current conditions, the AI backyard briefing, the next 12 hours, the 5-day forecast, air quality and sun/moon on one landscape screen; turn it on in Settings → Layout (saved on that device only).
- The Dashboard shows a clock and how long ago the weather last updated, turning amber after 15 minutes and red after 30 so a dropped connection is obvious.
- The Dashboard keeps the screen awake where the browser allows it and quietly reloads itself once a night to stay running smoothly.
- YardObs now loads on older iPads and iPhones running iOS 10 through 13, which previously showed a blank page.

### Changed

- Coming back to the app, or getting your connection back, now refreshes conditions right away instead of waiting for the next five-minute update.
- The installed app can now rotate to landscape.

## [1.11.0] - 2026-11-18

### Changed

- The Activity Score timeline now runs from 6 AM to 9 PM, dims the hours after dark, and never suggests a "best window" in the dark.
- The highlighted bars on the Activity timeline now always match the "Best window" shown under them.
- The radar now hides ground clutter and other non-rain noise, so only real precipitation shows.
- Your Backyard Today summary now compares the temperature with the same hour last year instead of last year's daily average.
- The home-screen widget now uses the same weather descriptions as the app and warns you two weeks before your weather key expires.
- Behind the scenes: steadier AI summaries and server limits, plus many new automated checks.

### Fixed

- Exploring a city in another time zone now shows its hourly forecast, "Today", sunrise and sunset, and activity timing on that city's clock instead of yours.
- Weather icons and descriptions are more accurate: light showers no longer show as "Heavy Rain", and freezing rain, drizzle and snow intensities are told apart.
- Fixed the 7 Day and 30 Day temperature charts, which had stopped drawing their high and low lines.
- The 24-hour Trends chart now lines up each hour with the same hour last year, and "last year" comparisons are no longer a day off after a leap day.
- Switching stations or locations no longer briefly shows the previous one's history, forecast or air quality, and today's history keeps updating through the day.
- AI summaries no longer get stuck loading or show a blank card, and summaries for preview and explored places now name the place.
- Your Backyard Today summary no longer hints at rain on a dry day.
- The paused radar no longer goes blank when it refreshes.
- The Moon card now shows tonight's moonrise instead of this morning's moonset.
- Today's forecast high is never lower than the temperature already reached.
- Temperatures no longer show as "-0°".
- Saving a new weather key now shows the real reason when it's rejected.

## [1.10.1] - 2026-11-05

### Changed

- The Activity Score summary now talks about what the weather means for your specific activity instead of repeating the score already on the card.
- Your Backyard Today summary now says "in your yard" rather than "out back", since not every station sits behind the house.

## [1.10.0] - 2026-11-05

### Added

- Forecasts and air quality now refresh every hour while the app stays open, so the AI summaries keep up with the latest forecast.

### Changed

- Today's Forecast summary now covers the rest of the day and updates as morning turns to afternoon and evening, while future days keep their full-day overview.
- All three AI summaries now share one voice and the same forecast details, so they no longer disagree about when rain is coming or what counts as evening.
- The Activity Score summary now tells you when to head out using the same "best window" shown on the card, and that window never points at hours already past.
- Your Backyard Today summary now sticks to what it's like right now and over the next few hours.
- AI summaries now run on a newer, faster Claude model.

### Fixed

- Fixed AI summaries calling rain "likely" when the chance was only 30–50%, and describing late-night rain or temperatures as happening in the evening.
- Fixed summaries counting rain that had already passed earlier in the day.

## [1.9.0] - 2026-11-04

### Added

- You can put the Lock Screen widget back on a frosted panel by typing "panel" in the widget's Parameter field when editing it.

### Changed

- The Lock Screen widget now blends in like Apple's own widgets, dropping the box in favor of bold text with a soft shadow for readability.

## [1.8.1] - 2026-11-04

### Changed

- The Lock Screen widget is easier to read over busy wallpapers, with a frosted backing panel and bolder, higher-contrast text.

## [1.8.0] - 2026-11-03

### Added

- The iPhone widget now works on the Lock Screen, with layouts sized for the rectangular, circular and inline spots instead of a cut-off home screen layout.
- You can save your TWC API key's expiration date in Settings, and YardObs shows a reminder two weeks before it expires, with links to renew it and update it.
- The widget warns you during the last week before your key expires, and tells you how to fix it once the key has expired.
- A new "Update installed widget" button sends a renewed key or changed settings straight to your widget, with no need to paste the script again.

### Changed

- When Weather.com rejects your API key, the message now explains that the key may have expired and where to renew it.

## [1.7.0] - 2026-11-03

### Added

- An iPhone home screen widget: copy a ready-made script from Settings into the free Scriptable app to see current conditions from your station (or your preview location), today's high and low, and the chance of rain at a glance.

## [1.6.1] - 2026-10-15

### Changed

- Behind-the-scenes improvements to how new versions are published.

## [1.6.0] - 2026-10-15

### Added

- The radar now shows a forecast: the last hour of observed radar plus a projected look ahead, with a new selector for 2, 6 or 12 hours (it remembers your choice).
- The radar map opens zoomed in closer so your area is easier to see.

### Changed

- The radar now uses NOAA radar data and covers the United States only; other locations see a short message instead of an empty map.
- Updated the app's underlying software, including React 19 and the map library, and cleared security alerts in the build tools.

### Fixed

- Fixed the radar's base map showing "API Key Required" tiles.
- Switching between weather stations or preview locations no longer risks briefly showing the previous location's weather when a slow response arrives late.

## [1.5.1] - 2026-07-17

### Fixed

- The overnight cards in the hourly forecast no longer overlap the evening ones on iPhone — the previous fix in 1.5.0 only held until you scrolled to the day boundary; this one holds regardless of scrolling.

## [1.5.0] - 2026-07-17

### Added

- Preview Mode now has its own 5-day forecast — previously the forecast card sat empty unless you had a weather station key.
- Forecast-day write-ups now account for air quality and the day's hour-by-hour temperature curve, so they can tell you when the cool part of the day actually arrives.
- Air quality now counts toward the BBQ & Smoking activity score, as it already did for the other four activities.

### Fixed

- Activity scores no longer read "Excellent" while it's pouring — a genuinely disqualifying condition (heavy rain, or dangerous heat on a dog walk) now caps the overall score instead of being averaged away by pleasant temperatures.
- Air quality in the Moderate range no longer scores as excellent; the scale now follows the EPA's own categories, and the app and its AI insights describe the same reading the same way instead of one calling it "solid" and the other "decent".
- Forecast-day write-ups no longer suggest it's a great day to be outside when the air is unhealthy.
- Rain later in today's forecast no longer drags down your current activity score as though it were already raining — the score reflects what's falling now, and the rain window still tells you what's coming.
- Preview Mode activity scores now register rain that is actually falling.
- AI insights no longer call the hours just after midnight "morning", and no longer invent a temperature for a time of day they have no data for.
- The overnight hours in the hourly forecast no longer overlap the evening cards on iPhone.
- Today's forecast icon no longer vanishes partway through the afternoon.
- Forecast-day write-ups now refresh when the forecast is revised, instead of staying frozen for an hour.
- AI insight text is no longer occasionally cut off mid-sentence, and a malformed response no longer renders a blank briefing card.

## [1.4.0] - 2026-07-14

### Added

- Severe weather alerts from the National Weather Service now appear as a colored banner at the top of the dashboard whenever there are active alerts for your location. Tap the banner to read the full alert text, timing, and any safety instructions. The banner refreshes automatically every 5 minutes.

### Fixed

- The weather-based app theme (stormy / rainy / cloudy / sunny) now uses your station's own rain gauge as the ground truth — a regional storm reported by the weather model won't flip the app to stormy when your backyard is measurably dry.
- Night themes (dark / stormy at night) now reliably activate after sunset, derived from your location's actual sun position instead of a day/night flag that the weather service sometimes omits.
- Searching for a location on iPhone no longer zooms the screen in — the keyboard dismisses at normal zoom.
- Fixed an intermittent error on the forecast card that could appear in location preview mode (where no station API key is expected).
- A fatal app crash now shows a "Reload" button instead of a blank screen.

## [1.3.0] - 2026-07-07

### Added
- Added a Units setting (°F/mph/inches or °C/km/h/mm) that's automatically detected from your device's language and region, with a manual override in Settings — used throughout current conditions, the activity score, forecasts, trends, and AI-generated insights.
- Time displays (sunrise/sunset, hourly forecast, "updated" timestamps) now automatically follow your device's 12-hour or 24-hour clock preference instead of always showing AM/PM.

### Fixed
- Fixed an issue where saving or updating your weather station connection wouldn't reliably start pulling in live data until the app was reloaded.

## [1.2.1] - 2026-06-11

### Fixed
- Weather icons in the hourly forecast now better reflect actual conditions — a rain icon won't appear when there's only a small chance of precipitation
- Tapping the location search field on iPhone no longer triggers the screen zoom
- Fixed a memory leak in the AI insights service where expired cache entries were never cleared, causing the service to slow down over time

### Changed
- Hourly forecast now uses Open-Meteo (global multi-model ensemble, includes UV index) instead of NOAA/NWS as the primary source — more reliable for non-US locations and restores UV index data in the hourly view

## [1.2.0] - 2026-06-09

### Added
- Hourly forecast now uses NOAA / National Weather Service as the primary source for US locations — NWS data is better at capturing convective events. Open-Meteo remains the fallback for non-US locations or when NWS is unavailable.
- Year-over-year rainfall comparison is now available in the 30-day Trends view (previously limited to 24h and 7d)

### Fixed
- Sun and Moon rise/set times in the Forecast tab now use on-device SunCalc calculations instead of API-provided values, eliminating a class of incorrect times
- Selecting a location in Preview Mode now dismisses the keyboard on mobile
- Backdrop blur on the settings button now renders correctly in Safari (added `-webkit-backdrop-filter`)

### Changed
- The Conditions / Insights toggle on the home card no longer remembers your last choice — it always opens on Conditions

## [1.1.2] - 2026-06-08

### Fixed
- The Trends tab now shows the "connect your weather station" screen again when no station is configured, instead of a generic error

## [1.1.1] - 2026-06-08

### Fixed
- Hourly forecast cards no longer overlap on iPhone — a Safari layout quirk caused cards to collide when scrolling through overnight hours
- Today's daily forecast card now shows the correct weather icon instead of a thermometer when the daytime forecast period has already passed
- Today's high temperature now stays accurate throughout the day: shows the projected high until the current temperature exceeds it, then tracks the live reading, and locks to the day's recorded peak once temperatures start dropping

## [1.1.0] - 2026-06-05

### Added
- Tap any day in the 7-day forecast to see an AI-generated outlook for that day — what conditions will feel like and what to plan for

### Fixed
- Preview mode now shows the correct nighttime theme when skies are clear at night (previously used the daytime sunny theme)
- The hourly forecast strip now scrolls and lays out correctly on narrow screens instead of breaking layout
- Radar tab now shows an error message if radar data fails to load, instead of staying blank

## [1.0.0] - 2026-06-04

### Added
- Year-over-year comparison in Trends now works on the 7-day view, not just 24 hours; the 30-day view shows the toggle as disabled with an explanation tooltip
- Location search shows a brief checkmark confirmation after you pick a location
- Weather stations without solar or UV sensors now get a supplemental sky-condition reading from a forecast model so the app theme reflects actual conditions

### Fixed
- The Now tab now shows a clear error card if weather data fails to load, instead of displaying the loading skeleton indefinitely
- AI daily insight now waits for forecast data before generating — previously it could produce a summary with missing rain/precipitation context on first load
- Quickly switching to the Insights view no longer fires overlapping AI requests
- The weather API now times out after 10 seconds instead of hanging when the upstream service is slow or unreachable
- Station-mode users without a station ID configured now see an explanatory message instead of a blank screen
- Preview-mode users with no location set now see an explanatory message instead of a blank screen
- The Activity card no longer shows an empty space when weather data hasn't loaded yet — it now shows a "Waiting for weather data…" label
- Error responses from the weather API now surface the actual message rather than a generic HTTP status code
- Partly-cloudy conditions now correctly switch to the Sunny theme when UV or solar radiation is high
- Caught component errors are now logged to the browser console for easier debugging

### Changed
- Settings and Changelog drawers now declare themselves as dialogs for screen readers (role="dialog", aria-modal, aria-label)
- Chart and score-ring elements now carry accessible labels for screen readers
- Keyboard focus rings are now consistently styled using the app's accent colour across all browsers
- Trends chart loading state is now a smooth pulsing skeleton instead of plain text
- Preview mode now fetches current conditions, hourly forecast, and daily forecast in a single request — reducing load time and round trips
- Air quality data now loads directly from Open-Meteo for all modes
- API error messages are now forwarded to the client instead of being replaced with a generic HTTP status string

## [0.6.0] - 2026-06-03

### Added
- Precipitation chart now shows as a bar chart in 7-day and 30-day views — easier to spot daily rainfall amounts at a glance
- Temperature chart in 7-day and 30-day views now shows a daily High/Low band instead of a single line, so you can see how much the temperature swung each day

### Fixed
- Outdoor Activity pills on the home card now lay out correctly (3+2) on iPhone instead of wrapping to an extra row (2+2+1)
- Your personal weather station now correctly shows "Sunny" on clear days — stations without a UV sensor could never reach "Sunny" before; it now uses solar radiation as the primary signal

### Changed
- README updated with step-by-step instructions for installing YardObs to your home screen as a PWA on iOS, Android, and desktop

## [0.5.0] - 2026-06-02

### Added
- New "Found a bug? Report it" button in the Changelog modal — describe the issue and click to open a pre-filled GitHub report with your app version, station, and browser info already attached

### Fixed
- AI insights on the home card were hard to read in light themes (Sunny, Cloudy, Light) — text is now correctly colored for each theme
- Today's forecast card now shows your station's actual recorded high temperature instead of a blank value
- Date lookups could show the wrong day in the evening when your local date differs from UTC — all date handling now uses your local time zone
- Hourly forecast tiles could get squished when scrolling — each tile now holds its minimum width correctly
- Isolated crashes in individual tabs so they no longer take down the whole app

### Changed
- AI insights now update up to 4 times a day (morning, afternoon, evening, night) with time-of-day context, so the insight you get at 9am reflects morning conditions and the one at 6pm reflects evening conditions
- "7-Day Forecast" section renamed to "Daily Forecast"

## [0.4.1] - 2026-06-01

### Changed
- Added contributor documentation and improved the project README

## [0.4.0] - 2026-06-01

### Fixed
- Fixed a crash on the Forecast tab that could occur before your location was fully determined
- Fixed the year-over-year comparison in Trends so leap-year dates (Feb 29) correctly map to Feb 28 in non-leap years instead of rolling to March 1

### Changed
- Connecting your weather station now tests the connection before saving — if your station ID or API key is wrong, you'll see a specific error message right away instead of silently failing
- Settings now includes a direct link to Weather Underground where you can get your free API key
- Refreshed the onboarding screen copy to more clearly explain what the app does and how to connect your own weather station
- Weather data now refreshes at slightly randomized intervals when multiple browser tabs are open, reducing simultaneous server hits
- Improved keyboard and screen-reader accessibility across the navigation tabs and activity selector
- The weather API now returns clearer, human-readable error messages when a station ID or API key is invalid, and enforces per-user rate limits to protect the service

## [0.3.0] - 2026-06-01

### Added
- "Support YardObs" in Settings is now a live link to Ko-fi — tap the coffee cup to buy me a coffee ♥

### Fixed
- Forecast section now correctly shows "7-Day Forecast" instead of "5-Day Forecast"

### Changed
- Settings simplified — removed the option to change your preview location or switch back to preview mode from within the drawer

## [0.2.0] - 2026-06-01

### Added
- In-app version badge in Settings — tap it to read the full changelog
- Preview mode lets anyone explore the app without owning a weather station
- Location search when setting up in preview or station mode
- Automated release workflow for future updates

### Fixed
- Radar overlay now renders correctly
- Neighborhood display labels on the radar view are accurate

### Changed
- Sign-in flow simplified — streamlined account setup and removed the previous complex authentication screen

## [0.1.0] - 2026-05-01

### Added
- Initial release of YardObs
- Personal Weather Station (PWS) integration via Weather Company Data API
- Live conditions dashboard with temperature, humidity, wind, UV, and solar data
- Forecast tab with hourly and daily outlooks
- Trends tab with historical charts
- Radar tab with interactive map overlay
- Activity Score Card with personalized condition ratings
- Dynamic weather-based theming (sunny, cloudy, rainy, stormy, light, dark)
- Light, dark, and auto display modes
- Preview mode for non-PWS owners to explore the app
- Multi-user support with Supabase authentication
