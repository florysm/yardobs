// Every phrase the app and the AI prompts use for a kind of precipitation
// (precipType.js decides the kind). The tables sit side by side so a kind can't
// be handled in one and forgotten in another, which is how falling snow came to
// be described as rain. Amounts arrive already formatted for display.
//
// Explicit .js extensions: api/insight.js imports this module (see insightVocab.js).
import { isSnowKind, precipKindOfCode } from './precipType.js';

// ── On screen ─────────────────────────────────────────────────────────────────

// An amount of each kind, for running text: `${amount} of rain`.
const AMOUNT_WORDS = {
  none:    'of rain',
  rain:    'of rain',
  frozen:  'of melted snow or ice',
  mixed:   'of rain and snow',
  melt:    'of likely snowmelt',
  unknown: 'of precipitation',
};
export function precipAmountWords(kind) {
  return AMOUNT_WORDS[kind] ?? AMOUNT_WORDS.unknown;
}

// Short tag for a card or chart: null for plain rain and dry days.
const TAGS = { frozen: 'snow/ice', mixed: 'rain & snow', melt: 'likely snowmelt', unknown: null };
export function precipTag(kind) {
  return TAGS[kind] ?? null;
}

// A one-character marker for a chart bar.
export function precipMarker(kind) {
  if (isSnowKind(kind)) return '❄';
  return kind === 'melt' ? '≈' : null;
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
  const snow = isSnowKind(kind) ? formatSnowEstimate(snowCm, units) : null;
  if (snow) return `${kind === 'mixed' ? 'rain & ' : ''}${snow} snow${soFar ? ' so far' : ''} (est.)`;
  return precipTag(kind);
}

// ── In the AI prompts ─────────────────────────────────────────────────────────

// ", about 3.1" of snow by the weather model's estimate", or nothing.
function snowEstimate(kind, cm, units) {
  const s = isSnowKind(kind) ? formatSnowEstimate(cm, units) : null;
  return s ? `, about ${s.slice(1)} of snow by the weather model's estimate` : '';
}

// Last year's gauge total for the whole day.
const LAST_YEAR = {
  none:    () => '; no precipitation that day',
  rain:    amt => `; ${amt} of rain fell that day`,
  frozen:  (amt, snow) => `; snow or ice fell that day${snow} (the rain gauge recorded ${amt} of it as water, and under-reads snow): call it snow, not rain`,
  mixed:   (amt, snow) => `; a mix of rain and snow fell that day${snow} (the rain gauge recorded ${amt})`,
  melt:    amt => `; no precipitation fell that day, but the rain gauge recorded ${amt} from snow melting into it: if you mention it, call it snowmelt, not rain`,
  unknown: amt => `; the rain gauge recorded ${amt} over the whole day, on a day cold enough for snow: call it precipitation, not rain or snow`,
};
export function lastYearWords(kind, amt, snowCm, units) {
  return (LAST_YEAR[kind] ?? LAST_YEAR.unknown)(amt, snowEstimate(kind, snowCm, units));
}

// What fell earlier today, when nothing is falling now.
const EARLIER_TODAY = {
  frozen:  (amt, snow) => `snow or ice fell earlier today${snow} (the rain gauge has ${amt} of it as water)`,
  mixed:   (amt, snow) => `rain and snow fell earlier today${snow} (${amt} in the gauge)`,
  melt:    amt => `the rain gauge has ${amt} today, but it's likely snowmelt, not precipitation: don't call it rain`,
  unknown: amt => `${amt} of precipitation fell earlier today (cold enough that it may have been snow)`,
};
export function earlierTodayWords(kind, amt, snowCm, units) {
  return EARLIER_TODAY[kind]?.(amt, snowEstimate(kind, snowCm, units)) ?? `${amt} fell earlier today`;
}

// Today's gauge total, beside what is falling now.
const TOTAL_SOURCE = {
  frozen:  'from snow or ice',
  mixed:   'from rain and snow',
  melt:    'likely snowmelt, not precipitation',
  unknown: 'possibly snow',
};
export function todayTotalWords(kind, amt, snowCm, units) {
  const source = TOTAL_SOURCE[kind];
  return source ? `${amt} in the rain gauge today, ${source}${snowEstimate(kind, snowCm, units)}` : `${amt} total today`;
}

// What is falling now (fallingNow() in precipType.js), with the gauge's rate.
// The gauge measures snow as water, so a snow rate says so.
const FALLING = {
  rain:    rate => `Raining now: ${rate}`,
  frozen:  rate => `Snowing now (call it snow, not rain): ${rate}, measured as water`,
  mixed:   rate => `Rain and snow falling now: ${rate}`,
  unknown: rate => `Precipitation falling now (near freezing, so don't call it rain or snow): ${rate}`,
  melt:    () => 'Raining now: no (the rain gauge is collecting snowmelt, not rain)',
};
export function fallingWords(falling, rate) {
  return (FALLING[falling] ?? FALLING.rain)(rate);
}

// ── Forecast hours ────────────────────────────────────────────────────────────

const RAIN_ABOVE_F = 38; // no precipitation code: at or above → rain
const SNOW_BELOW_F = 32; // at or below → snow

// What an hour's chance of precipitation is a chance of: 'rain', 'frozen' or
// 'mixed'. The model's sky code says when it has one; an hour it calls merely
// cloudy goes by temperature.
export function forecastHourKind(twcCode, tempF) {
  const byCode = precipKindOfCode(twcCode);
  if (byCode) return byCode;
  if (!Number.isFinite(tempF) || tempF >= RAIN_ABOVE_F) return 'rain';
  return tempF <= SNOW_BELOW_F ? 'frozen' : 'mixed';
}

const FORECAST_NOUN = { rain: 'rain', frozen: 'snow', mixed: 'rain or snow' };

// The noun for a run of hours: "rain or snow" as soon as they differ.
export function forecastNoun(kinds) {
  const distinct = [...new Set(kinds)];
  return distinct.length === 1 ? FORECAST_NOUN[distinct[0]] ?? 'rain' : distinct.length ? FORECAST_NOUN.mixed : 'rain';
}
