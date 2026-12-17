import { describe, it, expect, vi } from 'vitest';
import { groupRanges, splitByDay, loadDailyHistory, MAX_RANGE_DAYS } from './historyDays';
import { MAX_RANGE_DAYS as PROXY_MAX } from '../../api/lib/validate.js';
import { trailingDayKeys, lastYearKeys } from './trends';

// TZ=UTC (npm script): local dates equal the UTC dates below.
const NOW = Date.UTC(2026, 11, 17, 12);
const month = trailingDayKeys(30, new Date(NOW)); // 20261118 … 20261217
const TODAY = '20261217';
const summary = key => ({ obsTimeLocal: `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6)} 23:59:59`, imperial: { precipTotal: 0.1 } });

function setup({ fetchRange, cache = {} } = {}) {
  const store = {};
  const env = {
    stationId: 'S1', cache, inFlight: {}, now: () => NOW,
    fetchDay: vi.fn(async () => []),
    fetchRange: vi.fn(fetchRange ?? (async (start, end) => month.filter(k => k >= start && k <= end).map(summary))),
    onDays: vi.fn(days => Object.assign(store, days)),
  };
  return { env, store, load: dayKeys => loadDailyHistory({ ...env, dayKeys }) };
}

describe('groupRanges', () => {
  it('agrees with the proxy on the longest range', () => {
    expect(MAX_RANGE_DAYS).toBe(PROXY_MAX);
  });
  it('sorts, drops repeats and spans gaps', () => {
    expect(groupRanges(['20261203', '20261201', '20261203']))
      .toEqual([{ start: '20261201', end: '20261203', keys: ['20261201', '20261203'] }]);
  });
  it('splits after 31 days, counting both ends', () => {
    expect(groupRanges(['20261001', '20261031'])).toHaveLength(1);
    expect(groupRanges(['20261001', '20261101'])).toHaveLength(2);
  });
  it('keeps this year and last year apart', () => {
    expect(groupRanges([...month, ...lastYearKeys(month)]).map(r => [r.start, r.end]))
      .toEqual([['20251118', '20251217'], ['20261118', '20261217']]);
  });
  it('has nothing to ask for without days', () => {
    expect(groupRanges([])).toEqual([]);
  });
});

describe('splitByDay', () => {
  it('files each summary under its date and answers missing days with []', () => {
    const o = summary('20261201');
    expect(splitByDay([o, summary('20261203'), {}], ['20261201', '20261202']))
      .toEqual({ 20261201: [o], 20261202: [] });
  });
});

describe('loadDailyHistory', () => {
  it('loads 30 days with one range request, plus today on its own', async () => {
    const { env, store, load } = setup();
    await load(month);
    expect(env.fetchRange.mock.calls).toEqual([['20261118', '20261216']]);
    expect(env.fetchDay.mock.calls).toEqual([[TODAY]]);
    expect(Object.keys(store)).toHaveLength(29);
  });

  it('asks only for days not already cached', async () => {
    const { env, load } = setup();
    await load(month.slice(-7));
    await load(month);
    await load(month);
    expect(env.fetchRange.mock.calls).toEqual([['20261211', '20261216'], ['20261118', '20261210']]);
  });

  it('joins requests already on their way, and waits for them', async () => {
    let answer;
    const { env, store, load } = setup({ fetchRange: () => new Promise(r => { answer = r; }) });
    const past = month.slice(0, 29);
    const first = load(past), second = load(past);
    expect(env.fetchRange).toHaveBeenCalledTimes(1);
    const single = env.inFlight['history-daily|S1|20261201'];
    answer(past.map(summary));
    await Promise.all([first, second]);
    expect(await single).toEqual([summary('20261201')]);
    expect(Object.keys(store)).toHaveLength(29);
    expect(env.inFlight).toEqual({});
  });

  it('asks again for a range that failed', async () => {
    let fail = true;
    const { env, store, load } = setup({ fetchRange: async () => (fail ? null : [summary('20261201')]) });
    await load(['20261201', '20261202']);
    expect(store).toEqual({});
    expect(env.cache).toEqual({});
    fail = false;
    await load(['20261201', '20261202']);
    expect(store).toEqual({ 20261201: [summary('20261201')], 20261202: [] });
  });

  it('does not ask again for a day the station has no data for', async () => {
    const { env, load } = setup({ fetchRange: async () => [] });
    await load(['20261201', '20261202']);
    await load(['20261201', '20261202']);
    expect(env.fetchRange).toHaveBeenCalledTimes(1);
  });

  it('rereads yesterday when it was last read before midnight', async () => {
    const { env, load } = setup({ cache: { 'S1|20261216': { obs: [], fetchedAt: Date.UTC(2026, 11, 16, 23) } } });
    await load(['20261216']);
    expect(env.fetchDay.mock.calls).toEqual([['20261216']]);
  });
});
