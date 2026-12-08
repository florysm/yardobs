import { describe, it, expect } from 'vitest';
import {
  classifyPrecip, stationVerdict, wetBulbF, modelDay, precipAmountWords, precipTag, precipMarker,
  formatSnowEstimate, precipNote,
} from './precipType';
import { parseModelDaily, precipModelUrl } from './precipModel';

const hr = (time, tempAvg, dewptAvg, precipTotal) => ({ obsTimeLocal: `2025-12-07 ${time}:00`, imperial: { tempAvg, dewptAvg, precipTotal } });

describe('wetBulbF', () => {
  it('sits a third of the way from temperature to dewpoint', () => {
    expect(wetBulbF(40, 31)).toBe(37);
    expect(wetBulbF(40, null)).toBe(40);
    expect(wetBulbF(null, 30)).toBeNull();
  });
});

describe('stationVerdict', () => {
  it('reads the hours the total grew', () => {
    expect(stationVerdict([hr('10:00', 45, 43, 0), hr('11:00', 45, 44, 0.1)])).toBe('rain');
    expect(stationVerdict([hr('10:00', 30, 28, 0.05), hr('11:00', 31, 29, 0.08)])).toBe('frozen');
    expect(stationVerdict([hr('10:00', 30, 28, 0.05), hr('14:00', 45, 44, 0.2)])).toBe('mixed');
  });
  it('calls dry-air water on a day that froze melt', () => {
    const thaw = [hr('08:00', 28, 24, 0), hr('13:00', 37, 30, 0.06), hr('15:00', 37, 31, 0.11)];
    expect(stationVerdict(thaw, 28)).toBe('melt');
    expect(stationVerdict(thaw, 36)).toBe('rain'); // never froze: no snow to melt
  });
  it('returns null with nothing to go on', () => {
    expect(stationVerdict(null)).toBeNull();
    expect(stationVerdict([hr('10:00', 45, 40, 0)])).toBeNull();
  });
});

describe('classifyPrecip', () => {
  it('is none below a hundredth', () => {
    expect(classifyPrecip({ gauge: 0 })).toBe('none');
    expect(classifyPrecip({ gauge: null })).toBe('none');
  });
  it('Dec 7, 2025: snow on the ground, nothing fell → melt', () => {
    const model = { precipMm: 0, rainMm: 0, snowCm: 0, depthM: 0.04, prevDepthM: 0.06 };
    expect(classifyPrecip({ gauge: 0.11, low: 28, model })).toBe('melt');
  });
  it("follows the model's snowfall", () => {
    expect(classifyPrecip({ gauge: 0.3, model: { precipMm: 11, rainMm: 0, snowCm: 8 } })).toBe('frozen');
    expect(classifyPrecip({ gauge: 0.3, model: { precipMm: 11, rainMm: 4, snowCm: 3 } })).toBe('mixed');
  });
  it("the station can't call melt on a day the model rained", () => {
    const thaw = [hr('13:00', 37, 30, 0.06)];
    expect(classifyPrecip({ gauge: 0.06, low: 28, hourly: thaw, model: { precipMm: 3, rainMm: 3, snowCm: 0 } })).toBe('rain');
  });
  it('falls back to the day\'s low without hourly data or a model', () => {
    expect(classifyPrecip({ gauge: 0.2, low: 50 })).toBe('rain');
    expect(classifyPrecip({ gauge: 0.2, low: 30 })).toBe('unknown');
    expect(classifyPrecip({ gauge: 0.2, low: 30, model: { precipMm: 5, rainMm: 5, snowCm: 0, depthM: 0 } })).toBe('rain');
  });
});

describe('modelDay', () => {
  it("adds the day before's snow depth, across a month end", () => {
    const byDate = { 20251130: { depthM: 0.05 }, 20251201: { depthM: 0, precipMm: 0 } };
    expect(modelDay(byDate, '20251201')).toEqual({ depthM: 0, precipMm: 0, prevDepthM: 0.05 });
    expect(modelDay(byDate, '20251202')).toBeNull();
  });
});

describe('wording', () => {
  it('names each kind', () => {
    expect(precipAmountWords('rain')).toBe('of rain');
    expect(precipAmountWords('melt')).toBe('of likely snowmelt');
    expect(precipAmountWords('whatever')).toBe('of precipitation');
    expect(precipTag('rain')).toBeNull();
    expect(precipTag('frozen')).toBe('snow/ice');
    expect(precipMarker('mixed')).toBe('❄');
    expect(precipMarker('melt')).toBe('≈');
    expect(precipMarker('rain')).toBeNull();
  });
});

describe('precipModel', () => {
  it('uses the forecast API for recent days and the archive for older ones', () => {
    const recent = precipModelUrl(39.6, -82.95, '20261108', '20261208', '20261208');
    expect(recent.final).toBe(false);
    expect(recent.url).toContain('api.open-meteo.com/v1/forecast');
    expect(recent.url).toContain('past_days=31');
    const old = precipModelUrl(39.6, -82.95, '20251207', '20251207', '20261208');
    expect(old.final).toBe(true);
    expect(old.url).toContain('archive-api.open-meteo.com');
    expect(old.url).toContain('start_date=2025-12-06&end_date=2025-12-07');
  });
  it('parses the daily block by YYYYMMDD', () => {
    const json = { daily: { time: ['2025-12-07'], precipitation_sum: [0], rain_sum: [0], snowfall_sum: [0], snow_depth_max: [0.04] } };
    expect(parseModelDaily(json)).toEqual({ 20251207: { precipMm: 0, rainMm: 0, snowCm: 0, depthM: 0.04 } });
    expect(parseModelDaily({})).toBeNull();
  });
});

describe('snowfall estimate', () => {
  it('formats the model snowfall, skipping a trace', () => {
    expect(formatSnowEstimate(7.98, 'imperial')).toBe('≈3.1"');
    expect(formatSnowEstimate(7.98, 'metric')).toBe('≈8.0 cm');
    expect(formatSnowEstimate(30, 'imperial')).toBe('≈12"');
    expect(formatSnowEstimate(0.1, 'imperial')).toBeNull();
    expect(formatSnowEstimate(null, 'imperial')).toBeNull();
  });
  it('notes it only on snow days', () => {
    expect(precipNote('frozen', 7.98, 'imperial')).toBe('≈3.1" snow (est.)');
    expect(precipNote('mixed', 2.54, 'imperial', { soFar: true })).toBe('rain & ≈1.0" snow so far (est.)');
    expect(precipNote('frozen', 0, 'imperial')).toBe('snow/ice');
    expect(precipNote('melt', 5, 'imperial')).toBe('likely snowmelt');
    expect(precipNote('rain', 5, 'imperial')).toBeNull();
  });
  it("today's model values are what has fallen so far", () => {
    const json = {
      utc_offset_seconds: -18000,
      daily: { time: ['2026-12-08'], precipitation_sum: [20], rain_sum: [0], snowfall_sum: [14], snow_depth_max: [0.1] },
      hourly: {
        time: ['2026-12-08T06:00', '2026-12-08T07:00', '2026-12-08T18:00'],
        precipitation: [1, 2, 17], rain: [0, 0, 0], snowfall: [0.7, 1.4, 11.9],
      },
    };
    // 07:30 local (12:30 UTC): the 06:00 and 07:00 hours count, tonight's doesn't.
    const day = parseModelDaily(json, Date.UTC(2026, 11, 8, 12, 30))['20261208'];
    expect(day).toMatchObject({ precipMm: 3, rainMm: 0, soFar: true });
    expect(day.snowCm).toBeCloseTo(2.1);
  });
});
