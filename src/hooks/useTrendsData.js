import { useEffect, useMemo, useRef, useState } from 'react';
import { toDateStr, lastYearKey, HISTORY_REFRESH_MS } from '../utils/dateUtils';
import {
  RANGE_DAYS, trailingDayKeys, lastYearKeys, parseDateKey, hourlyLastYearKeys, summarize,
} from '../utils/trends';
import { fetchPrecipModel } from '../utils/precipModel';

const EMPTY_YOY = { key: null, today: null, lastYear: null, lyRaw: [] };
const EMPTY_MODEL = { key: null, days: {} };

// Everything the Trends tab fetches, and the date keys it reads back by.
// History itself lives in useWeather's caches (passed in as fetchers); this
// hook decides what to request and when the chart is loading. `obsTime` is the
// latest reading's time: it moves every few minutes, which keeps today's figures
// fresh while the tab stays open.
export function useTrendsData({ stationId, lat = null, lon = null, obsTime = null, range, metric, showYoY, fetchHistory, fetchHistoryRecent, fetchHistoryDays }) {
  const [loading, setLoading] = useState(false);
  const [yoy, setYoy] = useState(EMPTY_YOY);
  const [precipModel, setPrecipModel] = useState(EMPTY_MODEL);

  // Keyed on the date so the lists roll over at midnight, not every render.
  const todayKey = toDateStr(new Date());
  const keys = useMemo(() => {
    const today = parseDateKey(todayKey);
    const rangeKeys = range === '24h' ? [todayKey] : trailingDayKeys(RANGE_DAYS[range], today);
    const lyRangeKeys = lastYearKeys(rangeKeys);
    return {
      today,
      rangeKeys,
      lyRangeKeys,
      last7: trailingDayKeys(7, today),
      hourlyLy: hourlyLastYearKeys(today),
      // Last year's rain for the rainfall card: today's date for 24h, else each range day.
      lyRainKeys: range === '24h' ? [lastYearKey(today)] : lyRangeKeys,
    };
  }, [todayKey, range]);

  // "Today vs. One Year Ago": today's and last year's hourly history. Re-read on
  // each observation; useWeather's cache refetches today every 15 minutes. A
  // failed refresh keeps the last figures for the same station and day.
  useEffect(() => {
    if (!stationId) { setYoy(EMPTY_YOY); return; }
    let cancelled = false;
    Promise.all([fetchHistory(todayKey), fetchHistory(lastYearKey(parseDateKey(todayKey)))])
      .then(([t, l]) => {
        if (cancelled) return;
        const key = `${stationId}|${todayKey}`;
        setYoy(prev => {
          const kept = prev.key === key ? prev : EMPTY_YOY;
          return { key, today: summarize(t) ?? kept.today, lastYear: summarize(l) ?? kept.lastYear, lyRaw: l ?? kept.lyRaw };
        });
      });
    return () => { cancelled = true; };
  }, [stationId, fetchHistory, todayKey, obsTime]);

  // The chart's data for the selected range. Only the latest run clears
  // `loading`: an earlier range finishing must not reveal a half-loaded chart.
  const recentAtRef = useRef(0); // when the rolling 24 hours were last requested
  useEffect(() => {
    if (!stationId) { setLoading(false); return; }
    let cancelled = false;
    if (range === '24h') recentAtRef.current = Date.now();
    const tasks = range === '24h'
      ? [fetchHistoryRecent(), ...(showYoY ? [fetchHistory(keys.hourlyLy.today), fetchHistory(keys.hourlyLy.yesterday)] : [])]
      : [fetchHistoryDays([...keys.rangeKeys, ...(showYoY ? keys.lyRangeKeys : [])])];
    setLoading(true);
    Promise.all(tasks).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [stationId, range, showYoY, keys, fetchHistory, fetchHistoryRecent, fetchHistoryDays]);

  // Keep the rolling 24 hours moving while the tab is open, behind the chart that
  // is already drawn. (The 7- and 30-day ranges read today's summary, which App
  // keeps fresh.)
  useEffect(() => {
    if (!stationId || range !== '24h' || !obsTime) return;
    const age = Date.now() - recentAtRef.current;
    if (age >= 0 && age < HISTORY_REFRESH_MS) return;
    recentAtRef.current = Date.now();
    fetchHistoryRecent();
  }, [stationId, range, obsTime, fetchHistoryRecent]);

  // Every day summary on screen: the last week, the selected range, and last
  // year's when it's compared or Precipitation is selected. Cached days cost
  // nothing, so re-running on each observation only asks again for days that
  // failed to load. Runs after the chart's effect and joins its requests.
  useEffect(() => {
    if (!stationId) return;
    const daily = range !== '24h';
    fetchHistoryDays([
      ...keys.last7,
      ...(daily ? keys.rangeKeys : []),
      ...(daily && showYoY ? keys.lyRangeKeys : []),
      ...(metric === 'precip' ? keys.lyRainKeys : []),
    ]);
  }, [stationId, range, metric, showYoY, keys, obsTime, fetchHistoryDays]);

  // The weather model's days, for labelling each gauge total rain / snow /
  // snowmelt (precipType.js): this year's window and last year's, one call each.
  useEffect(() => {
    if (!stationId || !Number.isFinite(lat) || !Number.isFinite(lon)) { setPrecipModel(EMPTY_MODEL); return; }
    let cancelled = false;
    const thisYear = [...keys.rangeKeys, ...keys.last7].sort();
    const lastYear = [...keys.lyRainKeys, lastYearKey(keys.today)].sort();
    Promise.all([
      fetchPrecipModel(lat, lon, thisYear[0], todayKey, todayKey),
      fetchPrecipModel(lat, lon, lastYear[0], lastYear[lastYear.length - 1], todayKey),
    ]).then(([a, b]) => {
      if (cancelled) return;
      const key = `${lat}|${lon}`;
      // A failed refresh keeps the days already loaded for the same place.
      setPrecipModel(prev => ({ key, days: { ...(prev.key === key ? prev.days : {}), ...b, ...a } }));
    });
    return () => { cancelled = true; };
  }, [stationId, lat, lon, keys, todayKey, obsTime]);

  return { loading, yoy, keys, precipModel: precipModel.days };
}
