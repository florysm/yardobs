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
// The words for each kind are in precipWords.js.

import { SOURCE_TYPES } from './sourceTypes.js';

export const PRECIP_KINDS = ['none', 'rain', 'frozen', 'mixed', 'melt', 'unknown'];

export const isSnowKind = kind => kind === 'frozen' || kind === 'mixed';

// Gauge totals are raw inches. Model values are Open-Meteo's metric units:
// rain and precipitation in mm, snowfall in cm, snow depth in m.
const MIN_GAUGE_IN   = 0.01;
const MODEL_WET_MM   = 0.5;   // at or above → the model had precipitation
const MODEL_SNOW_CM  = 0.2;   // at or above → the model had snowfall
const SNOW_ON_GROUND = 0.005; // m of snow depth that counts as snow on the ground
const RAIN_WETBULB_F = 35;    // wet-bulb at or above → rain
const SNOW_WETBULB_F = 33;    // wet-bulb at or below (or air ≤ 32°F) → snow / ice
const MELT_DRY_AIR_F = 5;     // temp − dewpoint at or above → air too dry to be raining
// Rain on existing snow (rainedOnSnow): nearly saturated air, and a faster fill
// than meltwater drips. The rate is an estimate, not a measured cutoff.
const SATURATED_F    = 3;     // temp − dewpoint at or below → nearly saturated
const RAIN_FILL_IN   = 0.05;  // inches gained in an hour
const MELT_MAX_F     = 55;    // air at or above → too warm for snowmelt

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

// Hours into the day from "YYYY-MM-DD HH:MM:SS" (or the ISO form), or null.
function clockHours(o) {
  const m = /[T ](\d{2}):(\d{2})/.exec(obsTime(o));
  return m ? +m[1] + +m[2] / 60 : null;
}

// Did the gauge fill the way rain fills it: at least RAIN_FILL_IN in an hour, in
// clearly above-freezing, nearly saturated air? A gain across a gap in the
// history is spread over the gap. Fog over melting snow is as damp, so the rate
// is what tells the two apart: slow drizzle on snow still reads as melt.
export function rainedOnSnow(hourly) {
  if (!Array.isArray(hourly)) return false;
  const obs = [...hourly].sort((a, b) => obsTime(a).localeCompare(obsTime(b)));
  let prev = 0, prevAt = 0;
  for (const o of obs) {
    const total = o?.imperial?.precipTotal;
    if (!Number.isFinite(total)) continue;
    const at = clockHours(o) ?? prevAt + 1;
    const perHour = (total - prev) / Math.max(1, at - prevAt);
    prev = Math.max(prev, total);
    prevAt = at;
    const t  = o.imperial.tempAvg ?? o.imperial.tempHigh;
    const td = o.imperial.dewptAvg ?? o.imperial.dewptHigh;
    if (!Number.isFinite(t) || !Number.isFinite(td)) continue;
    // The tiny allowance is for float subtraction (0.30 − 0.25 < 0.05).
    if (perHour >= RAIN_FILL_IN - 1e-6 && wetBulbF(t, td) >= RAIN_WETBULB_F && t - td <= SATURATED_F) return true;
  }
  return false;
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
    // Today (soFar) the model can lag real rain by an hour or more, so the
    // station may overrule it. A finished day's model numbers stand.
    if (!modelWet && onGround && !(model.soFar && rainedOnSnow(hourly))) return 'melt';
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

const maxOf = (...vals) => { const v = vals.filter(Number.isFinite); return v.length ? Math.max(...v) : null; };
const minOf = (...vals) => { const v = vals.filter(Number.isFinite); return v.length ? Math.min(...v) : null; };

/**
 * One day's label from whatever has been fetched for it, the one way every card
 * works it out, so two of them can't disagree about the same day.
 *   daily       its daily summary's `imperial` block, if fetched
 *   hourly      its hourly observations, if fetched (preferred for the low)
 *   modelDays   precipModel.js's map
 *   gauge       a fresher total than either, for today
 * Returns { kind, snowCm }; kind is null with no gauge total at all.
 */
export function labelDay({ key, daily = null, hourly = null, modelDays = null, gauge = null }) {
  const model = modelDay(modelDays, key);
  const fromHourly = field => (hourly ?? []).map(o => o?.imperial?.[field]);
  const total = gauge ?? maxOf(daily?.precipTotal, ...fromHourly('precipTotal'));
  const low = minOf(...fromHourly('tempLow')) ?? daily?.tempLow ?? null;
  return {
    kind: total == null ? null : classifyPrecip({ gauge: total, low, hourly, model }),
    snowCm: model?.snowCm ?? null,
  };
}

// TWC iconCodes (weatherIcons.js) by what falls. Freezing rain and drizzle
// fall as rain.
const CODE_KINDS = [
  ['mixed',  [5, 6, 7]],
  ['frozen', [13, 14, 15, 16, 18, 41, 42, 43, 46]],
  ['rain',   [1, 2, 3, 4, 8, 9, 10, 11, 12, 17, 35, 37, 38, 39, 40, 45, 47]],
];
/** 'rain', 'frozen' or 'mixed' for a wet iconCode; null for a dry or missing one. */
export function precipKindOfCode(twcCode) {
  return CODE_KINDS.find(([, codes]) => codes.includes(twcCode))?.[0] ?? null;
}

/**
 * What is falling right now: 'rain', 'frozen', 'mixed', 'unknown', or 'melt'
 * when the gauge is only collecting snowmelt. Null when the gauge isn't filling.
 *
 * Today's label (current.precipKind) covers the whole day, and a snowy morning
 * can turn to rain, so this goes by the air now, with the label to settle what
 * the air can't. Forecast-model places have no gauge or label; their sky code
 * says what it is.
 */
export function fallingNow(current) {
  if (!((current?.precipRate ?? 0) > 0)) return null;
  const kind = current.precipKind ?? null;
  if (kind === 'melt') return 'melt';
  if (current.sourceType === SOURCE_TYPES.FORECAST_MODEL) {
    const byCode = precipKindOfCode(current.iconCode);
    if (byCode) return byCode;
  }
  const { temp, dewPoint } = current;
  const tw = wetBulbF(temp, dewPoint);
  if (tw == null) return isSnowKind(kind) || kind === 'unknown' ? kind : 'rain';
  if (tw >= RAIN_WETBULB_F) {
    // After snow, a gauge filling in dry, mild air is draining that snow.
    const dry = Number.isFinite(dewPoint) && temp - dewPoint >= MELT_DRY_AIR_F;
    return kind === 'frozen' && dry ? 'melt' : 'rain';
  }
  // Rain so far and cold now: freezing rain, or a change to snow.
  if (tw <= SNOW_WETBULB_F) return kind === 'rain' ? 'unknown' : 'frozen';
  return kind === 'rain' || isSnowKind(kind) ? kind : 'unknown';
}

// Near or below freezing a gauge can sit at zero while snow or ice piles up in
// it, so a dry reading proves nothing. False without a temperature.
export function gaugeMayFreeze(current) {
  const tw = wetBulbF(current?.temp, current?.dewPoint);
  return tw != null && tw < RAIN_WETBULB_F;
}

// The precipitation falling now, for the theme and activity scores: a gauge
// filling with snowmelt counts as none. Until today's label is in
// (current.precipPending), a filling gauge counts only in air too warm for melt.
export function rainRateOf(current) {
  if (current?.precipRate == null) return current?.precipRate;
  if (current.precipPending && !(current.temp >= MELT_MAX_F)) return 0;
  return fallingNow(current) === 'melt' ? 0 : current.precipRate;
}
