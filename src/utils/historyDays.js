// Loads many days of daily history in as few requests as possible. Asking for
// each day separately ran into the proxy's per-IP request limit on 30 Day.
import { addDays, historyCacheUsable, toDateStr } from './dateUtils';
import { parseDateKey } from './trends';

// TWC's limit for one startDate–endDate request, counting both ends
// (api/lib/validate.js enforces the same number).
export const MAX_RANGE_DAYS = 31;

// Groups YYYYMMDD keys into the fewest { start, end, keys } ranges of at most
// `maxDays` calendar days. Days between two keys are fetched along with them.
export function groupRanges(dayKeys, maxDays = MAX_RANGE_DAYS) {
  const ranges = [];
  for (const key of [...new Set(dayKeys)].sort()) {
    const open = ranges[ranges.length - 1];
    if (open && key <= open.limit) {
      open.end = key;
      open.keys.push(key);
    } else {
      ranges.push({ start: key, end: key, keys: [key], limit: toDateStr(addDays(parseDateKey(key), maxDays - 1)) });
    }
  }
  return ranges.map(({ start, end, keys }) => ({ start, end, keys }));
}

// A range response → { [key]: observations } for every key asked for. TWC
// leaves out days with no readings; they come back as [], an answer like any other.
export function splitByDay(observations, keys) {
  const byDay = Object.fromEntries(keys.map(k => [k, []]));
  for (const o of observations ?? []) {
    const key = o.obsTimeLocal?.slice(0, 10).replace(/-/g, '');
    if (byDay[key]) byDay[key].push(o);
  }
  return byDay;
}

// Loads every day in `dayKeys` that isn't cached or already on its way.
//   cache        { [`${stationId}|${key}`]: { obs, fetchedAt } }
//   inFlight     { [`history-daily|${stationId}|${key}`]: Promise }, shared with
//                the single-day fetcher so neither repeats the other's request
//   fetchDay     (key) → Promise; used for today, which TWC's range history isn't
//                meant for, and for a range of one day
//   fetchRange   (start, end) → Promise of observations, or null if it failed
//   onDays       ({ [key]: obs }) called once per range that loads
// Failed days stay uncached, so the next call asks for them again.
export function loadDailyHistory({ stationId, dayKeys, cache, inFlight, fetchDay, fetchRange, onDays, now = Date.now }) {
  const todayKey = toDateStr(new Date(now()));
  const waits = [];
  const missing = [];
  for (const key of new Set(dayKeys)) {
    const hit = cache[`${stationId}|${key}`];
    if (hit && historyCacheUsable(key, hit.fetchedAt, now())) continue;
    const pending = inFlight[`history-daily|${stationId}|${key}`];
    if (pending) waits.push(pending);
    else if (key >= todayKey) waits.push(fetchDay(key));
    else missing.push(key);
  }

  for (const { start, end, keys } of groupRanges(missing)) {
    if (keys.length === 1) { waits.push(fetchDay(start)); continue; }
    const loaded = fetchRange(start, end).then(observations => {
      if (!observations) return null;
      const byDay = splitByDay(observations, keys);
      const fetchedAt = now();
      for (const k of keys) cache[`${stationId}|${k}`] = { obs: byDay[k], fetchedAt };
      onDays(byDay);
      return byDay;
    }).finally(() => {
      for (const k of keys) delete inFlight[`history-daily|${stationId}|${k}`];
    });
    for (const k of keys) {
      inFlight[`history-daily|${stationId}|${k}`] = loaded.then(byDay => byDay?.[k] ?? null);
    }
    waits.push(loaded);
  }
  return Promise.all(waits);
}
