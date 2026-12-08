import { useEffect, useState } from 'react';
import { toDateStr } from '../utils/dateUtils';
import { summarize } from '../utils/trends';
import { classifyPrecip, modelDay } from '../utils/precipType';
import { fetchPrecipModel } from '../utils/precipModel';

// What today's rain-gauge total is (rain, snow, likely snowmelt…; see
// precipType.js), worked out once for the whole app: the main card, Now tab,
// Dashboard, Trends and the AI prompts all read it off `current.precipKind`.
// Returns { kind, snowCm }: kind is null without a station (preview / Explore
// has no gauge) or before the data is in; snowCm is the model's snowfall so
// far today. Today's hourly history comes from useWeather's cache (refreshed
// every 15 minutes); the model's day from precipModel.js (every 20 minutes).
export function useTodayPrecipKind({ current, stationId, history, fetchHistory }) {
  const [model, setModel] = useState(null);
  const todayKey = toDateStr(new Date());
  const lat = current?.lat ?? null;
  const lon = current?.lon ?? null;
  const obsTime = current?.obsTimeLocal;

  useEffect(() => {
    if (!stationId) return;
    fetchHistory?.(todayKey);
  }, [stationId, fetchHistory, todayKey, obsTime]);

  useEffect(() => {
    if (!stationId || !Number.isFinite(lat) || !Number.isFinite(lon)) { setModel(null); return; }
    let live = true;
    fetchPrecipModel(lat, lon, todayKey, todayKey, todayKey).then(m => { if (live) setModel(m); });
    return () => { live = false; };
  }, [stationId, lat, lon, todayKey, obsTime]);

  if (!stationId || current?.precipTotal == null) return NONE;
  const hourly = history?.[todayKey] ?? null;
  const day = modelDay(model, todayKey);
  return {
    kind: classifyPrecip({ gauge: current.precipTotal, low: summarize(hourly)?.tempLow ?? null, hourly, model: day }),
    // The model's snowfall so far today (cm), for the "≈2" snow (est.)" note.
    snowCm: day?.snowCm ?? null,
  };
}

const NONE = { kind: null, snowCm: null };
