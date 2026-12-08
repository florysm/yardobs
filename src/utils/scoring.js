import { toISODate } from './dateUtils';
import { rainRateOf } from './precipType';
import { sunWindows, isNightHour } from './forecastView';
import { formatTemp, formatWind, formatPrecipRate } from './units';
import { ACTIVITIES } from './activities';
import { scoreBand } from './insightVocab';

// Activity-scoring engine — extracted from ActivityScoreCard so the pure logic
// is unit-testable. The component imports these; it keeps only its React/fetch
// code. All temperatures/speeds/rates are imperial internally (see units.js).

export function isNotableWeatherChange(stored, current) {
  const c = stored.conditions;
  if (!c) return true;
  const tempChanged  = Math.abs((current.temp      ?? 70) - (c.temp      ?? 70)) > 10;
  const windChanged  = Math.abs((current.windSpeed ?? 0)  - (c.windSpeed ?? 0))  > 5;
  const rainChanged  = (current.rainThreat >= 0.3) !== (c.rainThreat >= 0.3);
  const scoreChanged = Math.abs(current.score - c.score) > 10;
  return tempChanged || windChanged || rainChanged || scoreChanged;
}

// ── Scoring helpers ───────────────────────────────────────────────────────────

export function clamp(v) { return Math.max(0, Math.min(100, v)); }

// Piecewise-linear interpolation over sorted [x, y] control points
export function pw(x, pts) {
  if (x == null) return 60;
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 0; i < pts.length - 1; i++) {
    if (x >= pts[i][0] && x <= pts[i + 1][0]) {
      const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return pts[i][1] + t * (pts[i + 1][1] - pts[i][1]);
    }
  }
  return 60;
}

const PRECIP_STD  = [[0, 100], [0.01, 85], [0.05, 55], [0.1, 25],  [0.3,  5]];
const PRECIP_SPORT= [[0, 100], [0.01, 80], [0.05, 45], [0.1, 15],  [0.3,  5]];
const PRECIP_DOG  = [[0, 100], [0.01, 85], [0.05, 65], [0.1, 35],  [0.3, 10]];

// Control points anchored to the EPA boundaries in format.js AQI_BOUNDS. The
// previous curve held 100 all the way to AQI 50 and only fell to 80 at AQI 100,
// which scored the entire Moderate band as "excellent" — hence "air quality is
// solid" at AQI 86. Moderate now lands in the 60s–70s.
const AQI_CURVE   = [[0, 100], [50, 92], [75, 78], [100, 60], [125, 48], [150, 38], [200, 15], [300, 5]];

// Maps the worst *critical* factor score to a ceiling on the overall score, so
// a single disqualifying condition can't be averaged away by pleasant ones.
const CRITICAL_CAP = [[0, 25], [25, 45], [50, 70], [75, 90], [100, 100]];

// Factor definitions keyed by activity id.
//   fn(current)          → raw score 0–100
//   raw(current, units)  → display string
//   critical             → this factor can veto the overall score (see computeScore)
//   has(current)         → is the underlying reading actually available? Critical
//                          factors only cap when true, so missing data reads as
//                          "unknown", not "bad".
//
// Precipitation scores off measured precipRate — is it raining on you right now.
// On a snowmelt day the gauge fills with no rain falling, so that counts as dry.
// Forecast probability is a *risk*, not a current condition, and is surfaced via
// the rain window, the arc, and getBestWindow instead of docking today's score.
const precipFactor = (weight, curve) => ({
  name: 'Precipitation', weight, critical: true,
  fn:  c => pw(rainRateOf(c), curve),
  has: c => c.precipRate != null,
  raw: (c, units) => (rainRateOf(c) ?? 0) > 0
    ? formatPrecipRate(c.precipRate, units)
    : (c.forecastMaxProb ?? 0) >= 20 ? `${c.forecastMaxProb}% fcst` : formatPrecipRate(0, units),
});

const airQualityFactor = (weight = 0.10) => ({
  name: 'Air Quality', weight,
  fn:  c => pw(c.aqi ?? null, AQI_CURVE),
  raw: c => c.aqi != null ? `AQI ${Math.round(c.aqi)}` : '—',
});

const FACTOR_DEFS = {
  bbq: [
    {
      name: 'Temperature', weight: 0.28,
      fn:  c => pw(c.temp,      [[32,5],[45,30],[55,75],[65,100],[85,100],[92,75],[100,40],[110,10]]),
      raw: (c, units) => c.temp != null ? formatTemp(c.temp, units) : '—',
    },
    {
      name: 'Wind',        weight: 0.27,
      fn:  c => pw(c.windSpeed, [[0,100],[8,100],[12,80],[18,55],[25,25],[35,5]]),
      raw: (c, units) => c.windSpeed != null ? formatWind(c.windSpeed, units) : '—',
    },
    {
      name: 'Humidity',    weight: 0.18,
      fn:  c => pw(c.humidity,  [[10,55],[35,80],[45,100],[70,100],[80,65],[90,30],[100,10]]),
      raw: c => c.humidity != null ? `${Math.round(c.humidity)}%` : '—',
    },
    precipFactor(0.17, PRECIP_STD),
    airQualityFactor(),
  ],
  garden: [
    {
      name: 'Temperature', weight: 0.25,
      fn:  c => pw(c.temp,      [[35,10],[50,45],[60,85],[72,100],[80,100],[88,65],[96,30],[105,5]]),
      raw: (c, units) => c.temp != null ? formatTemp(c.temp, units) : '—',
    },
    {
      name: 'UV Index',    weight: 0.15,
      fn:  c => pw(c.uv ?? 0,   [[0,100],[3,100],[6,80],[8,55],[10,30],[13,10]]),
      raw: c => c.uv != null ? `UV ${c.uv}` : '—',
    },
    {
      name: 'Humidity',    weight: 0.20,
      fn:  c => pw(c.humidity,  [[15,40],[35,80],[45,100],[65,100],[78,65],[88,30],[100,10]]),
      raw: c => c.humidity != null ? `${Math.round(c.humidity)}%` : '—',
    },
    {
      name: 'Wind',        weight: 0.15,
      fn:  c => pw(c.windSpeed, [[0,90],[10,100],[18,80],[25,55],[35,20]]),
      raw: (c, units) => c.windSpeed != null ? formatWind(c.windSpeed, units) : '—',
    },
    precipFactor(0.15, PRECIP_STD),
    airQualityFactor(),
  ],
  sports: [
    {
      name: 'Temperature', weight: 0.30,
      fn:  c => pw(c.temp,      [[40,10],[55,45],[62,85],[68,100],[75,100],[82,70],[88,40],[95,10]]),
      raw: (c, units) => c.temp != null ? formatTemp(c.temp, units) : '—',
    },
    {
      name: 'Humidity',    weight: 0.25,
      fn:  c => pw(c.humidity,  [[10,70],[30,95],[45,100],[55,90],[65,70],[75,40],[85,15],[100,5]]),
      raw: c => c.humidity != null ? `${Math.round(c.humidity)}%` : '—',
    },
    {
      name: 'Wind',        weight: 0.15,
      fn:  c => pw(c.windSpeed, [[0,80],[8,100],[15,85],[22,55],[30,25],[40,5]]),
      raw: (c, units) => c.windSpeed != null ? formatWind(c.windSpeed, units) : '—',
    },
    precipFactor(0.20, PRECIP_SPORT),
    airQualityFactor(),
  ],
  leisure: [
    {
      name: 'Temperature', weight: 0.35,
      fn:  c => pw(c.temp,      [[45,15],[58,50],[65,85],[70,100],[82,100],[88,70],[95,30],[103,5]]),
      raw: (c, units) => c.temp != null ? formatTemp(c.temp, units) : '—',
    },
    {
      name: 'Humidity',    weight: 0.25,
      fn:  c => pw(c.humidity,  [[15,60],[35,90],[45,100],[60,100],[70,75],[80,45],[90,15]]),
      raw: c => c.humidity != null ? `${Math.round(c.humidity)}%` : '—',
    },
    {
      name: 'Wind',        weight: 0.15,
      fn:  c => pw(c.windSpeed, [[0,85],[8,100],[15,80],[22,55],[30,20]]),
      raw: (c, units) => c.windSpeed != null ? formatWind(c.windSpeed, units) : '—',
    },
    precipFactor(0.15, PRECIP_STD),
    airQualityFactor(),
  ],
  dogwalk: [
    {
      // Critical: pavement and heat stress can make a walk unsafe regardless of
      // how pleasant everything else is.
      name: 'Heat Index',     weight: 0.40, critical: true,
      fn:  c => pw(c.feelsLike ?? c.temp, [[32,5],[45,30],[55,75],[68,100],[75,80],[80,50],[85,20],[92,5]]),
      has: c => (c.feelsLike ?? c.temp) != null,
      raw: (c, units) => {
        const v = c.feelsLike ?? c.temp;
        return v != null ? formatTemp(v, units) : '—';
      },
    },
    {
      name: 'Wind (Cooling)', weight: 0.15,
      fn:  c => pw(c.windSpeed, [[0,60],[5,80],[12,100],[20,90],[28,65],[38,30]]),
      raw: (c, units) => c.windSpeed != null ? formatWind(c.windSpeed, units) : '—',
    },
    {
      name: 'Humidity',       weight: 0.20,
      fn:  c => pw(c.humidity,  [[10,60],[30,90],[45,100],[55,85],[65,55],[75,25],[85,5]]),
      raw: c => c.humidity != null ? `${Math.round(c.humidity)}%` : '—',
    },
    precipFactor(0.15, PRECIP_DOG),
    airQualityFactor(),
  ],
};

export function computeScore(actId, current, units) {
  if (!current) return { score: 0, factors: [], pavementTemp: null };
  const defs = FACTOR_DEFS[actId];
  let total = 0;
  const factors = defs.map(f => {
    const s = Math.round(clamp(f.fn(current)));
    total += s * f.weight;
    return { name: f.name, score: s, raw: f.raw(current, units) };
  });

  // A weighted average alone lets a disqualifying condition be outvoted: with
  // rain weighted 0.17, an otherwise-perfect day still scored ~81 ("Excellent")
  // in a downpour. Critical factors additionally cap the overall score. Only
  // factors whose reading is actually present participate — a missing sensor is
  // unknown, not bad.
  const criticalScores = defs
    .filter(f => f.critical && (f.has ? f.has(current) : true))
    .map(f => Math.round(clamp(f.fn(current))));
  const cap = criticalScores.length
    ? pw(Math.min(...criticalScores), CRITICAL_CAP)
    : 100;

  const score = Math.round(clamp(Math.min(total, cap)));

  let pavementTemp = null;
  if (actId === 'dogwalk' && current.temp != null) {
    // Direct-sun pavement: air temp + 40–60°F. Use UV as proxy for sun intensity.
    // Always computed/stored in imperial (°F) internally — see units.js for display conversion.
    const sunOffset = (current.uv ?? 0) >= 3 ? 50 : 20;
    pavementTemp = Math.round(current.temp + sunOffset);
  }
  return { score, factors, pavementTemp };
}

export function computeAllScores(current, units) {
  return Object.fromEntries(ACTIVITIES.map(a => [a.id, computeScore(a.id, current, units)]));
}

// ── Arc helpers ───────────────────────────────────────────────────────────────

// Probability → a pseudo rate, so forecast hours can be scored with the same
// precip curves as measured rain. Used for the arc and getBestWindow, where the
// question genuinely is "will it be raining at hour X". The old ceiling of 0.1
// stopped short of the curves' 0.3 endpoint, so even a 100% chance could never
// score below 25 — high-probability hours now reach the bottom of the curve.
export function precipProbToRate(prob) {
  if (prob < 20) return 0;
  if (prob < 40) return 0.01;
  if (prob < 60) return 0.05;
  if (prob < 80) return 0.15;
  return 0.3;
}

// Only hours still ahead count: at 7pm a morning shower that already passed
// isn't a risk to plan around.
// `today` is the place's date (placeClock) — Open-Meteo's times are its wall clock.
export function getForecastRainThreat(hf, fromHour = 0, today = toISODate()) {
  if (!hf?.hourly?.time) return { rate: 0, maxProb: 0 };
  let maxProb = 0;
  hf.hourly.time.forEach((t, i) => {
    if (!t.startsWith(today)) return;
    if (parseInt(t.split('T')[1], 10) < fromHour) return;
    const prob = hf.hourly.precipitation_probability?.[i] ?? 0;
    if (prob > maxProb) maxProb = prob;
  });
  return { rate: precipProbToRate(maxProb), maxProb };
}

// The hours the activity arc scores, inclusive (6a–9p). The ends can be dark
// (winter mornings and evenings); those bars are flagged `dark` and dimmed, but
// still scored — the score rates the weather, not the light.
export const ARC_START_HOUR = 6;
export const ARC_END_HOUR = 21;

// `today` is the place's date (placeClock), as for getForecastRainThreat.
export function getArcData(hf, actId, current, today = toISODate()) {
  if (!hf?.hourly?.time) return [];
  const sun = sunWindows(hf.daily);
  const result = [];
  hf.hourly.time.forEach((t, i) => {
    const [date, timeStr] = t.split('T');
    if (date !== today) return;
    const hour = parseInt(timeStr, 10);
    if (hour < ARC_START_HOUR || hour > ARC_END_HOUR) return;
    const cHour = {
      temp:       hf.hourly.temperature_2m?.[i]          ?? current?.temp      ?? 70,
      feelsLike:  hf.hourly.apparent_temperature?.[i]    ?? null,
      humidity:   hf.hourly.relative_humidity_2m?.[i]    ?? current?.humidity  ?? 50,
      windSpeed:  hf.hourly.wind_speed_10m?.[i]          ?? current?.windSpeed ?? 0,
      windGust:   hf.hourly.wind_gusts_10m?.[i]          ?? null,
      precipRate: precipProbToRate(hf.hourly.precipitation_probability?.[i] ?? 0),
      uv:         hf.hourly.uv_index?.[i]                ?? 0,
      aqi:        current?.aqi                           ?? null,
    };
    const { score } = computeScore(actId, cHour);
    result.push({ hour, score, dark: isNightHour(sun, t) });
  });
  return result;
}

// Only hours still ahead are eligible — a "Peak 9–12 AM" shown at 4pm is no
// help, and the Activity narrative is handed this same window, so the card and
// the advice can't point at different times.
// The arc highlights this same range, so the bars and the label always agree.
// Dark hours are never part of it: a mild 7–10 PM can outscore the afternoon,
// but it's no window for a BBQ. They sit only at the ends of the arc, so the
// daylight hours left are still consecutive.
export function getBestWindowRange(arcData, fromHour = 0) {
  arcData = arcData.filter(a => a.hour >= fromHour && !a.dark);
  if (arcData.length < 3) return null;
  let bi = 0, best = 0;
  for (let i = 0; i <= arcData.length - 3; i++) {
    const avg = (arcData[i].score + arcData[i + 1].score + arcData[i + 2].score) / 3;
    if (avg > best) { best = avg; bi = i; }
  }
  // `end` is exclusive: a 2, 3, 4 PM run is "2–5 PM".
  return { start: arcData[bi].hour, end: arcData[bi + 2].hour + 1 };
}

export function getBestWindow(arcData, fromHour = 0) {
  const range = getBestWindowRange(arcData, fromHour);
  if (!range) return null;
  const { start: s, end: e } = range;
  // Format: "Peak 2–5 PM"
  function label(h) {
    const p = h >= 12 ? 'PM' : 'AM';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${h12} ${p}`;
  }
  return `Peak ${label(s)}–${label(e)}`;
}

// ── Insight splitting ─────────────────────────────────────────────────────────

// Matches up to the first sentence-ending punctuation that is followed by
// whitespace + uppercase (new sentence) or end of string. Avoids splitting on
// abbreviations like "N.E." or decimal numbers mid-sentence.
export function firstSentence(text) {
  if (!text) return null;
  const m = text.match(/^.+?[.!?](?=\s+[A-Z]|$)/);
  return m ? m[0] : text;
}

export function restOfInsight(text) {
  if (!text) return null;
  const first = firstSentence(text);
  if (!first || first.length >= text.length) return null;
  return text.slice(first.length).trim() || null;
}

// ── Color & verdict ───────────────────────────────────────────────────────────

export function scoreColor(s) {
  if (s >= 65) return 'var(--delta-up)';
  if (s >= 50) return 'var(--score-marginal)';
  return 'var(--delta-dn)';
}

// Delegates to scoreBand so the card headline and the LLM prompt's score guide
// can't drift apart — they previously used different thresholds (80/65/50 here
// vs 80/60/40/20 in the prompt) to describe the same number.
const VERDICTS = {
  'excellent': 'Excellent conditions',
  'good':      'Good conditions today',
  'marginal':  'Marginal conditions',
  'poor':      'Poor conditions today',
  'very poor': 'Very poor conditions',
};

export function scoreVerdict(s) {
  return VERDICTS[scoreBand(s)];
}
