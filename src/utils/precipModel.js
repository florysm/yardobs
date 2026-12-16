// The weather model's view of past days, for telling rain from snow and
// snowmelt (see precipType.js): Open-Meteo's daily rain, snowfall and snow
// depth for the station's spot. Free, no key; the browser calls it directly,
// as it already does for forecasts.
//
// Recent days come from the forecast API's past_days (its archive lags a few
// days and fills the newest ones from a different model); anything older comes
// from the archive, which never changes, so it's cached for the session.

const ARCHIVE  = 'https://archive-api.open-meteo.com/v1/archive';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const DAILY    = 'precipitation_sum,rain_sum,snowfall_sum,snow_depth_max';
const RECENT_DAYS = 85;           // the forecast API keeps 92 past days
const RECENT_TTL_MS = 20 * 60_000; // recent days (and today so far) are re-read every 20 min

const cache = new Map(); // url → { at, promise }

const DAY_MS = 86_400_000;
const keyToDate = k => new Date(Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)));
const isoOf = k => `${k.slice(0, 4)}-${k.slice(4, 6)}-${k.slice(6, 8)}`;

// Open-Meteo's daily block → { YYYYMMDD: { precipMm, rainMm, snowCm, depthM } }.
// With an hourly block (recent requests), today's rain, snow and snow depth are
// what there has been so far, up to the place's current hour, not the whole day's forecast:
// a storm due tonight mustn't label this morning's total, and the snowfall
// shown mid-storm is "so far". Those days are marked `soFar: true`.
export function parseModelDaily(json, nowMs = Date.now()) {
  const d = json?.daily;
  if (!d?.time?.length) return null;
  const out = {};
  d.time.forEach((iso, i) => {
    out[iso.replaceAll('-', '')] = {
      precipMm: d.precipitation_sum?.[i] ?? null,
      rainMm:   d.rain_sum?.[i] ?? null,
      snowCm:   d.snowfall_sum?.[i] ?? null,
      depthM:   d.snow_depth_max?.[i] ?? null,
    };
  });
  const h = json.hourly;
  if (h?.time?.length && Number.isFinite(json.utc_offset_seconds)) {
    const nowHour = new Date(nowMs + json.utc_offset_seconds * 1000).toISOString().slice(0, 13);
    const todayIso = nowHour.slice(0, 10);
    const day = out[todayIso.replaceAll('-', '')];
    if (day) {
      const soFar = t => t.slice(0, 10) === todayIso && t.slice(0, 13) <= nowHour;
      const sum = field => h.time.reduce((acc, t, i) =>
        (soFar(t) ? acc + (h[field]?.[i] ?? 0) : acc), 0);
      const depths = h.time.map((t, i) => (soFar(t) ? h.snow_depth?.[i] : null)).filter(Number.isFinite);
      const depthM = depths.length ? Math.max(...depths) : null;
      Object.assign(day, { precipMm: sum('precipitation'), rainMm: sum('rain'), snowCm: sum('snowfall'), depthM, soFar: true });
    }
  }
  return out;
}

// The request for days `startKey`..`endKey` ('YYYYMMDD', inclusive), seen from
// `todayKey`. A day of lookback is added before the start, for modelDay().
export function precipModelUrl(lat, lon, startKey, endKey, todayKey) {
  const loc = `latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&daily=${DAILY}&timezone=auto`;
  const today = keyToDate(todayKey);
  const start = new Date(keyToDate(startKey).getTime() - DAY_MS);
  const pastDays = Math.round((today - start) / DAY_MS);
  if (pastDays <= RECENT_DAYS) {
    return { url: `${FORECAST}?${loc}&hourly=precipitation,rain,snowfall,snow_depth&past_days=${pastDays}&forecast_days=1`, final: false };
  }
  const startIso = start.toISOString().slice(0, 10);
  return { url: `${ARCHIVE}?${loc}&start_date=${startIso}&end_date=${isoOf(endKey)}`, final: true };
}

/** The model's days `startKey`..`endKey`, or null if it can't be had. */
export function fetchPrecipModel(lat, lon, startKey, endKey, todayKey) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !startKey || !endKey) return Promise.resolve(null);
  const { url, final } = precipModelUrl(lat, lon, startKey, endKey, todayKey);
  const hit = cache.get(url);
  if (hit && (final || Date.now() - hit.at < RECENT_TTL_MS)) return hit.promise;
  const promise = fetch(url)
    .then(r => (r.ok ? r.json() : null))
    .then(json => parseModelDaily(json))
    .catch(() => null)
    .then(v => { if (v == null) cache.delete(url); return v; });
  cache.set(url, { at: Date.now(), promise });
  return promise;
}
