import { useEffect, useState } from 'react';
import { toDateStr } from '../utils/dateUtils';
import { labelDay } from '../utils/precipType';
import { fetchPrecipModel } from '../utils/precipModel';

// What today's rain-gauge total is (rain, snow, likely snowmelt…; see
// precipType.js), worked out once for the whole app: the main card, Now tab,
// Dashboard, Trends and the AI prompts all read it off `current.precipKind`.
// Returns { kind, snowCm, pending }: kind is null without a station (preview /
// Explore has no gauge) or before the data is in; snowCm is the model's snowfall
// so far today. `pending` is true while there is water to label and its data is
// still on the way: labelled too early, a thaw reads as rain. Today's hourly
// history comes from useWeather's cache (refreshed every 15 minutes); the
// model's day from precipModel.js (every 20 minutes).
export function useTodayPrecipKind({ current, stationId, history, fetchHistory }) {
  const todayKey = toDateStr(new Date());
  const lat = current?.lat ?? null;
  const lon = current?.lon ?? null;
  const obsTime = current?.obsTimeLocal;
  const located = Number.isFinite(lat) && Number.isFinite(lon);

  // Each result remembers what it was fetched for, so another place's or
  // yesterday's is never used, and a refresh doesn't go back to pending.
  const historyKey = `${stationId}|${todayKey}`;
  const modelKey = `${historyKey}|${lat}|${lon}`;
  const [historyDone, setHistoryDone] = useState(null);
  const [model, setModel] = useState(NO_MODEL);
  const [gaveUp, setGaveUp] = useState(null);

  useEffect(() => {
    if (!stationId) return;
    let live = true;
    Promise.resolve(fetchHistory?.(todayKey)).then(() => { if (live) setHistoryDone(historyKey); });
    return () => { live = false; };
  }, [stationId, fetchHistory, todayKey, historyKey, obsTime]);

  useEffect(() => {
    if (!stationId || !located) return;
    let live = true;
    fetchPrecipModel(lat, lon, todayKey, todayKey, todayKey).then(days => {
      // A failed refresh keeps the last good answer for the same place and day.
      if (live) setModel(prev => ({ key: modelKey, days: days ?? (prev.key === modelKey ? prev.days : null) }));
    });
    return () => { live = false; };
  }, [stationId, located, lat, lon, todayKey, modelKey, obsTime]);

  const hourly = history?.[todayKey] ?? null;
  const modelReady = !located || model.key === modelKey;
  const ready = (historyDone === historyKey || hourly != null) && modelReady;
  const hasGauge = !!stationId && current?.precipTotal != null;

  // A request that never answers must not hold the cards back for good.
  useEffect(() => {
    if (!hasGauge || ready) return;
    const timer = setTimeout(() => setGaveUp(modelKey), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [hasGauge, ready, modelKey]);

  if (!hasGauge) return NONE;
  const { kind, snowCm } = labelDay({
    key: todayKey, hourly, modelDays: model.key === modelKey ? model.days : null, gauge: current.precipTotal,
  });
  // An empty gauge needs no data to label.
  if (kind !== 'none' && !ready && gaveUp !== modelKey) return PENDING;
  return { kind, snowCm, pending: false };
}

const GIVE_UP_MS = 10_000;
const NO_MODEL = { key: null, days: null };
const NONE = { kind: null, snowCm: null, pending: false };
const PENDING = { kind: null, snowCm: null, pending: true };
