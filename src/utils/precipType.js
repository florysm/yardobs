// What a day's rain-gauge total actually was: rain, snow or ice, a mix, or
// snow melting into the gauge. A station's gauge can't tell. Most are unheated
// tipping buckets that count snow only once it melts, often days later (a thaw
// after a snowy week reads as a wet day). So the label comes from:
//   1. the weather model's day (Open-Meteo: snowfall, rain, snow on the ground),
//      the strongest sign of melt: no precipitation fell but snow lay on the ground;
//   2. the station's own temperature and dewpoint in the hours the total grew
//      (wet-bulb temperature splits rain from snow about 85–90% of the time);
//   3. the day's low, as a last resort: a cold day's total is "precipitation".
// One function, used by the AI briefing (server), the year-over-year line and
// the Trends cards, so every place in the app labels a day the same way. Pure.

export const PRECIP_KINDS = ['none', 'rain', 'frozen', 'mixed', 'melt', 'unknown'];

// Gauge totals are raw inches. Model values are Open-Meteo's metric units:
// rain and precipitation in mm, snowfall in cm, snow depth in m.
const MIN_GAUGE_IN   = 0.01;
const MODEL_WET_MM   = 0.5;   // at or above → the model had precipitation
const MODEL_SNOW_CM  = 0.2;   // at or above → the model had snowfall
const SNOW_ON_GROUND = 0.005; // m of snow depth that counts as snow on the ground
const RAIN_WETBULB_F = 35;    // wet-bulb at or above → rain
const SNOW_WETBULB_F = 33;    // wet-bulb at or below (or air ≤ 32°F) → snow / ice
const MELT_DRY_AIR_F = 5;     // temp − dewpoint at or above → air too dry to be raining

// Wet-bulb °F from temperature and dewpoint (°F): the one-third rule, close
// enough near freezing, where it matters.
export function wetBulbF(t, td) {
  if (!Number.isFinite(t)) return null;
  return Number.isFinite(td) ? t - (t - td) / 3 : t;
}

const obsTime = o => o?.obsTimeLocal ?? o?.obsTimeUtc ?? '';

// The station's verdict from its hourly history (TWC /history/hourly: imperial
// tempAvg, dewptAvg and precipTotal, which counts up from midnight). Only the
// hours the total grew are looked at. Null when there's nothing to go on.
export function stationVerdict(hourly, dayLow = null) {
  if (!Array.isArray(hourly) || !hourly.length) return null;
  const obs = [...hourly].sort((a, b) => obsTime(a).localeCompare(obsTime(b)));
  let prev = 0;
  let rain = 0, frozen = 0, edge = 0, dryAirAboveFreezing = 0, wet = 0;
  for (const o of obs) {
    const total = o?.imperial?.precipTotal;
    if (!Number.isFinite(total)) continue;
    const added = total - prev;
    prev = Math.max(prev, total);
    if (added < 0.005) continue;
    const t  = o.imperial.tempAvg ?? o.imperial.tempHigh;
    const td = o.imperial.dewptAvg ?? o.imperial.dewptHigh;
    const tw = wetBulbF(t, td);
    if (tw == null) continue;
    wet += 1;
    if (tw >= RAIN_WETBULB_F) rain += 1;
    else if (tw <= SNOW_WETBULB_F || t <= 32) frozen += 1;
    else edge += 1;
    if (t > 32 && Number.isFinite(td) && t - td >= MELT_DRY_AIR_F) dryAirAboveFreezing += 1;
  }
  if (!wet) return null;
  // Water only in above-freezing hours with air too dry for rain, on a day that
  // froze: the gauge is draining snow, not catching rain.
  if (dryAirAboveFreezing === wet && Number.isFinite(dayLow) && dayLow <= 32) return 'melt';
  if (rain && frozen) return 'mixed';
  if (frozen) return 'frozen';
  if (rain) return 'rain';
  return edge ? 'unknown' : null;
}

/**
 * Classify one day's gauge total.
 *   gauge   the day's total, raw inches
 *   low     the day's low, °F (from the daily summary)
 *   hourly  that day's hourly observations, if fetched
 *   model   { precipMm, rainMm, snowCm, depthM, prevDepthM } from modelDay(), if any
 * Returns one of PRECIP_KINDS.
 */
export function classifyPrecip({ gauge, low = null, hourly = null, model = null }) {
  if (!(gauge >= MIN_GAUGE_IN)) return 'none';

  const modelWet = model && (model.precipMm ?? 0) >= MODEL_WET_MM;
  if (model) {
    if ((model.snowCm ?? 0) >= MODEL_SNOW_CM) return (model.rainMm ?? 0) >= MODEL_WET_MM ? 'mixed' : 'frozen';
    const onGround = Math.max(model.depthM ?? 0, model.prevDepthM ?? 0) >= SNOW_ON_GROUND;
    if (!modelWet && onGround) return 'melt';
  }

  const station = stationVerdict(hourly, low);
  // The station saying "melt" can't overrule a model that had rain that day.
  if (station && !(station === 'melt' && modelWet)) return station;
  if (modelWet) return 'rain';
  return Number.isFinite(low) && low <= 34 ? 'unknown' : 'rain';
}

// The day before a 'YYYYMMDD' key, as a 'YYYYMMDD' key.
function dayBefore(key) {
  const d = new Date(Date.UTC(+key.slice(0, 4), +key.slice(4, 6) - 1, +key.slice(6, 8) - 1));
  return d.toISOString().slice(0, 10).replaceAll('-', '');
}

// The model's numbers for `key` ('YYYYMMDD') out of the map precipModel.js
// builds, with the day before's snow depth: snow that lay on the ground
// overnight and is gone by evening is still the day's melt.
export function modelDay(byDate, key) {
  const d = byDate?.[key];
  if (!d) return null;
  return { ...d, prevDepthM: byDate[dayBefore(key)]?.depthM ?? null };
}

// Words for an amount of each kind, for running text: `${amount} of rain`.
const AMOUNT_WORDS = {
  rain:    'of rain',
  frozen:  'of melted snow or ice',
  mixed:   'of rain and snow',
  melt:    'of likely snowmelt',
  unknown: 'of precipitation',
  none:    'of rain',
};
export function precipAmountWords(kind) {
  return AMOUNT_WORDS[kind] ?? AMOUNT_WORDS.unknown;
}

// Short tag for a card or chart: null for plain rain and dry days.
const TAGS = { frozen: 'snow/ice', mixed: 'rain & snow', melt: 'likely snowmelt', unknown: null };
export function precipTag(kind) {
  return TAGS[kind] ?? null;
}

// The weather model's snowfall (cm) as a rough display estimate: "≈3.1"" or
// "≈8 cm". Model amounts can be off by half, so it's always marked "≈" and
// "est." where shown. Null for a trace.
export const MIN_SNOW_CM = 0.25;
export function formatSnowEstimate(cm, units) {
  if (!(cm >= MIN_SNOW_CM)) return null;
  const v = units === 'metric' ? cm : cm / 2.54;
  const shown = v < 10 ? v.toFixed(1) : String(Math.round(v));
  return units === 'metric' ? `≈${shown} cm` : `≈${shown}"`;
}

// The short note under a gauge total: the snowfall estimate on a snow day
// ("≈3.1" snow (est.)", "so far" for today mid-storm), else precipTag().
export function precipNote(kind, snowCm, units, { soFar = false } = {}) {
  const snow = kind === 'frozen' || kind === 'mixed' ? formatSnowEstimate(snowCm, units) : null;
  if (snow) return `${kind === 'mixed' ? 'rain & ' : ''}${snow} snow${soFar ? ' so far' : ''} (est.)`;
  return precipTag(kind);
}

// A one-character marker for a chart bar.
export function precipMarker(kind) {
  if (kind === 'frozen' || kind === 'mixed') return '❄';
  if (kind === 'melt') return '≈';
  return null;
}

// The rain falling now, for the theme and activity scores: a gauge filling on
// a snowmelt day is meltwater dripping in, not rain, so it counts as none.
// `current.precipKind` is today's label (useTodayPrecipKind).
export function rainRateOf(current) {
  return current?.precipKind === 'melt' ? 0 : current?.precipRate;
}
