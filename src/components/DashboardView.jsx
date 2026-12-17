import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import HeroCard from './HeroCard';
import SunMoonCard from './SunMoonCard';
import ErrorBoundary from './ErrorBoundary';
import { useWindowSize } from '../hooks/useWindowSize';
import MetricCard from './MetricCard';
import AlertBar from './AlertBar';
import { HourlyCard, DailyCard } from './ForecastTab';
import { buildHours, buildDays } from '../utils/forecastView';
import { placeClock, placeTimeZone } from '../utils/placeTime';
import { fmt, fmtClockTime, aqiCategory } from '../utils/format';
import { beaufort, todayHigh, todayLow } from '../utils/weatherCalc';
import { formatTempParts, formatWindParts, formatPrecipTotal, convertTemp } from '../utils/units';
import { precipNote } from '../utils/precipWords';
import { freshness, nextLocalHour, toDateStr } from '../utils/dateUtils';
import {
  DASHBOARD_SIZES, SIZE_LABELS, resolveDashboardSize, FIT, FIT_MIN_WIDTH, FIT_MAX_STEPS, MAX_FIT_SCALE, nextFit,
} from '../utils/dashboardSize';
import { dayCurvePoints, minuteOfDay } from '../utils/sparkline';

import { isPreviewProfile, isExploring } from '../utils/profile';

// One-screen layout for a tablet left on a stand: no tabs, nothing hidden
// behind a tap. Same data as the phone layout; App.jsx picks which to render.
// Layout lives in the .dash-* classes in index.css.
//
// Three sizes (utils/dashboardSize.js), for how far away the tablet sits:
//   large    — scaled up, with less on screen: no AI briefing or metric
//              cards, 6 hours, 3 days
//   normal   — the original layout
//   detailed — adds a "Today so far" card and the sun/moon card

const LAYOUT = {
  large:    { hours: 6,  days: 3, metrics: false, briefing: false, today: false, sunMoon: false },
  normal:   { hours: 12, days: 5, metrics: true,  briefing: true,  today: false, sunMoon: false },
  detailed: { hours: 12, days: 5, metrics: true,  briefing: true,  today: true,  sunMoon: true  },
};
const RELOAD_HOUR = 3;           // local time; see useKeepAlive
const RELOAD_CHECK_MS = 60_000;

const FRESHNESS_COLOR = {
  fresh: 'var(--tm)',
  stale: 'var(--score-marginal)',
  old:   'var(--delta-dn)',
};

function minutesAgo(date, nowMs) {
  if (!date) return 'Not updated yet';
  const mins = Math.round((nowMs - date.getTime()) / 60_000);
  if (mins < 1) return 'Updated just now';
  return `Updated ${mins} min ago`;
}

// Keeps a page that stays open for days healthy:
//  - holds a screen wake lock where the browser has one (Safari 16.4+), taking
//    it again whenever the page comes back to the front, since iOS drops it;
//  - reloads the page once a day at RELOAD_HOUR, but only after a quick check
//    that the server answers, so a Wi-Fi outage at 3am can't leave a
//    "cannot open page" screen up until someone touches it. The check runs
//    every minute instead of one long timer, because timers don't fire on time
//    after the device sleeps.
function useKeepAlive() {
  useEffect(() => {
    let lock = null;
    const acquire = async () => {
      if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* not allowed now; retry on next visible */ }
    };
    acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      document.removeEventListener('visibilitychange', acquire);
      lock?.release().catch(() => {});
    };
  }, []);

  useEffect(() => {
    const reloadAt = nextLocalHour(RELOAD_HOUR);
    let checking = false;
    const id = setInterval(async () => {
      if (Date.now() < reloadAt || checking || !navigator.onLine) return;
      checking = true;
      try {
        const res = await fetch('/', { method: 'HEAD', cache: 'no-store' });
        if (res.ok) window.location.reload();
      } catch { /* offline: try again next minute */ }
      checking = false;
    }, RELOAD_CHECK_MS);
    return () => clearInterval(id);
  }, []);
}

function GearIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

// Lays the dashboard out at a set width, measures how tall that makes it, and
// scales it to fill the window (see nextFit in utils/dashboardSize.js). Runs
// after every render, so content that arrives later (forecast, AI briefing)
// is refitted; it settles in a few renders and then stops changing anything.
// Scaling uses transform, which every Safari since long before iOS 10 handles
// (CSS zoom doesn't lay grids out correctly on iOS 10).
function useFitToScreen(size, win) {
  const fit = win.w >= FIT_MIN_WIDTH;
  const key = `${size}|${win.w}x${win.h}`;
  const base = (FIT[size] ?? FIT.normal).base;
  const ref = useRef(null);
  const fresh = { key, width: base, scale: null, contentH: 0, steps: 0 };
  const [state, setState] = useState(fresh);
  const cur = state.key === key ? state : fresh; // new window or size: start over

  useLayoutEffect(() => {
    if (!fit || !ref.current) return;
    const contentH = ref.current.offsetHeight; // layout height; transform doesn't change it
    const r = nextFit({ winW: win.w, winH: win.h, width: cur.width, contentH, size });
    const next = (r.scale == null && cur.steps < FIT_MAX_STEPS)
      ? { ...cur, width: r.width, contentH, steps: cur.steps + 1 }
      : { ...cur, contentH, scale: r.scale ?? Math.min(win.w / cur.width, win.h / contentH, MAX_FIT_SCALE) };
    const same = next.key === state.key && next.width === state.width && next.steps === state.steps
      && next.contentH === state.contentH && Math.abs((next.scale ?? 0) - (state.scale ?? 0)) < 0.002;
    if (!same) setState(next);
  });

  // Webfonts finishing late change text heights without a re-render.
  const [, bump] = useState(0);
  useEffect(() => {
    let live = true;
    document.fonts?.ready?.then(() => { if (live) bump(n => n + 1); });
    return () => { live = false; };
  }, []);

  if (!fit) return { fit, ref, style: undefined };
  const scale = cur.scale ?? win.w / cur.width;
  const left = Math.max(0, (win.w - cur.width * scale) / 2);
  const top = Math.max(0, (win.h - cur.contentH * scale) / 2);
  const transform = `scale(${scale})`;
  return {
    fit, ref, height: win.h,
    style: {
      position: 'absolute', left, top, width: cur.width,
      transform, WebkitTransform: transform, transformOrigin: '0 0', WebkitTransformOrigin: '0 0',
    },
  };
}

// "Aa" button in the header: pick a size without opening Settings.
function SizeMenu({ sizePref, resolved, onSetSize }) {
  const [open, setOpen] = useState(false);
  if (!onSetSize) return null;
  return (
    <div style={{ position: 'relative', marginRight: 8 }}>
      <button onClick={() => setOpen(o => !o)} aria-label="Dashboard size" aria-expanded={open}
        className="topbar-settings-btn" style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600 }}>
        <span className="btn-center">Aa</span>
      </button>
      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 40, cursor: 'pointer' }} />
          <div className="y-card" role="menu" style={{
            position: 'absolute', top: '100%', right: 0, marginTop: 6, zIndex: 41,
            padding: 6, minWidth: 170, boxShadow: '0 8px 28px rgba(0,0,0,0.18)',
          }}>
            {DASHBOARD_SIZES.map(sz => {
              const active = sizePref === sz;
              return (
                <button key={sz} role="menuitemradio" aria-checked={active}
                  onClick={() => { onSetSize(sz); setOpen(false); }}
                  style={{
                    display: 'block', width: '100%', textAlign: 'left', padding: '9px 12px', marginBottom: 2,
                    borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'var(--font-body)', fontSize: 14,
                    background: active ? 'var(--accent)' : 'transparent', color: active ? '#fff' : 'var(--tp)',
                    fontWeight: active ? 600 : 400,
                  }}>
                  {SIZE_LABELS[sz]}{sz === 'auto' ? ` (${SIZE_LABELS[resolved]})` : ''}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// Today's temperature by time of day, midnight to midnight. Hand-drawn SVG
// rather than Recharts: Recharts sizes itself with ResizeObserver, which iOS 10
// lacks. The line stops at the latest reading, so it fills in as the day goes;
// the high and low are marked with their values, and the axis gives the hours.
// Dots and labels are HTML laid over the stretched SVG so they stay round.
const SPARK_W = 300;
const SPARK_H = 72;
const SPARK_PAD = 16;   // room above the high and below the low for their labels
const DAY_TICKS = [['12 AM', 0], ['6 AM', 0.25], ['Noon', 0.5], ['6 PM', 0.75], ['12 AM', 1]];

function edgeShift(frac) {
  return frac < 0.08 ? '0' : frac > 0.92 ? '-100%' : '-50%';
}

function DayTempChart({ samples, color }) {
  const pts = dayCurvePoints(samples, SPARK_W, SPARK_H, SPARK_PAD);
  if (!pts.length) return null;
  let hiPt = pts[0], loPt = pts[0];
  for (const p of pts) {
    if (p.v > hiPt.v) hiPt = p;
    if (p.v <= loPt.v) loPt = p;   // latest low, so "now" wins a tie on a falling day
  }
  const marks = hiPt.v === loPt.v ? [] : [[hiPt, 'above'], [loPt, 'below']];
  const pct = x => (x / SPARK_W) * 100;
  return (
    <div>
      <div className="y-label" style={{ marginBottom: 4 }}>Temperature since midnight</div>
      <div style={{ position: 'relative', height: SPARK_H }}>
        <svg viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} preserveAspectRatio="none" width="100%" height={SPARK_H}
          style={{ display: 'block' }} aria-hidden="true">
          {DAY_TICKS.slice(1, -1).map(([, f]) => (
            <line key={f} x1={f * SPARK_W} x2={f * SPARK_W} y1="0" y2={SPARK_H}
              stroke="var(--tm)" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="2 4"
              vectorEffect="non-scaling-stroke" />
          ))}
          <polyline points={pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="none"
            stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
            vectorEffect="non-scaling-stroke" />
        </svg>
        {marks.map(([p, side]) => (
          <div key={side} aria-hidden="true">
            <div style={{
              position: 'absolute', left: `${pct(p.x)}%`, top: p.y, width: 7, height: 7, borderRadius: '50%',
              background: color, transform: 'translate(-50%, -50%)',
            }} />
            <div style={{
              position: 'absolute', left: `${pct(p.x)}%`, top: side === 'above' ? p.y - 15 : p.y + 4,
              transform: `translateX(${edgeShift(p.x / SPARK_W)})`, whiteSpace: 'nowrap',
              fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--tp)',
            }}>{Math.round(p.v)}°</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'relative', height: 14, marginTop: 4 }} aria-hidden="true">
        {DAY_TICKS.map(([label, f]) => (
          <div key={f} style={{
            position: 'absolute', left: `${f * 100}%`, transform: `translateX(${edgeShift(f)})`,
            fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--tm)', whiteSpace: 'nowrap',
          }}>{label}</div>
        ))}
      </div>
    </div>
  );
}

// Each extra card in its own boundary: if one fails on some browser, only that
// card goes missing and the rest of the dashboard keeps running.
function Optional({ children }) {
  return <ErrorBoundary where="dashboard card" fallback={null}>{children}</ErrorBoundary>;
}

// Detailed only: what the station has recorded since midnight.
function TodaySoFar({ stationId, fetchHistory, lastUpdated, current, high, low, units, color }) {
  const [obs, setObs] = useState(null);
  const updatedMs = lastUpdated?.getTime?.() ?? 0;
  useEffect(() => {
    if (!stationId || !fetchHistory) return;
    let live = true;
    // useWeather caches today's history and refetches it every 15 minutes.
    Promise.resolve(fetchHistory(toDateStr(new Date()))).then(o => { if (live && o) setObs(o); });
    return () => { live = false; };
  }, [stationId, fetchHistory, updatedMs]);

  if (!stationId) return null;
  const now = current?.temp ?? null;
  const hiParts = formatTempParts(todayHigh(null, high, now), units);
  const loParts = formatTempParts(todayLow(null, low, now), units);
  const samples = (obs ?? [])
    .map(o => ({ minute: minuteOfDay(o.obsTimeLocal), value: convertTemp(o.imperial?.tempAvg ?? null, units) }))
    .filter(p => p.minute != null && p.value != null && !isNaN(p.value));
  const stat = (label, value, note = null) => (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div className="y-label" style={{ marginBottom: 2 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, color: 'var(--tp)' }}>{value}</div>
      {note && <div style={{ fontSize: 11, color: 'var(--tm)', marginTop: 2 }}>{note}</div>}
    </div>
  );
  return (
    <div className="y-card" style={{ padding: '12px 14px' }}>
      <div style={{ display: 'flex' }}>
        {stat('High', `${hiParts.value}${hiParts.unit}`)}
        {stat('Low', `${loParts.value}${loParts.unit}`)}
        {stat('Precip', formatPrecipTotal(current?.precipTotal ?? null, units), precipNote(current?.precipKind, current?.snowCm, units, { soFar: true }))}
      </div>
      {samples.length > 1 && (
        <div style={{ marginTop: 10 }}>
          <DayTempChart samples={samples} color={color} />
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 600, color: 'var(--tp)', marginBottom: 8 }}>
      {children}
    </div>
  );
}

export default function DashboardView({
  banner, profile, current, isLoading, error, stationId, hourlyForecast, forecast, todayObservedHigh,
  todayObservedLow, alerts, lastUpdated, units, fetchHistory, fetchHistoryDaily, onOpenAlerts, onOpenSettings,
  sizePref = 'auto', onSetSize, chartColors,
}) {
  useKeepAlive();
  const win = useWindowSize();
  const size = resolveDashboardSize(sizePref, win.w, win.h);
  const layout = LAYOUT[size];
  const fitted = useFitToScreen(size, win);

  // One tick drives the clock and the "updated N min ago" line.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const tz = placeTimeZone(hourlyForecast);
  const clock = placeClock(tz);
  const hours = buildHours(hourlyForecast, clock, current?.temp ?? null).slice(0, layout.hours);
  const days = buildDays(forecast, clock.date).slice(0, layout.days);

  const place = isExploring(profile)
    ? profile.exploring.label
    : isPreviewProfile(profile)
      ? (profile.label ?? 'Your location')
      : (current?.neighborhood ?? stationId ?? '');

  const fresh = freshness(lastUpdated, now);
  const dewPoint = formatTempParts(current?.dewPoint, units);
  const windGust = formatWindParts(current?.windGust, units);

  const page = (
    <div ref={fitted.ref} className={`dash dash--${size}${fitted.fit ? ' dash--fit' : ''}`} style={fitted.style}>
      <div className="dash-header">
        <div style={{ minWidth: 0 }}>
          <div className="dash-wordmark" style={{ fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.5px', color: 'var(--tp)', lineHeight: 1 }}>
            Yard<span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>Obs</span>
          </div>
          <div className="dash-place" style={{ color: 'var(--tm)', fontFamily: 'var(--font-mono)', marginTop: 4, letterSpacing: '0.3px' }}>
            {place}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ textAlign: 'right', marginRight: 14 }}>
            <div className="dash-clock" style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--tp)', lineHeight: 1 }}>
              {fmtClockTime(new Date(now), tz ?? undefined)}
            </div>
            <div className="dash-updated" style={{ fontFamily: 'var(--font-mono)', marginTop: 4, color: FRESHNESS_COLOR[fresh], fontWeight: fresh === 'fresh' ? 400 : 600 }}>
              {minutesAgo(lastUpdated, now)}
            </div>
          </div>
          <SizeMenu sizePref={sizePref} resolved={resolveDashboardSize('auto', win.w, win.h)} onSetSize={onSetSize} />
          <button onClick={onOpenSettings} aria-label="Open settings" className="topbar-settings-btn">
            <span className="btn-center"><GearIcon /></span>
          </button>
        </div>
      </div>

      {banner}

      {alerts?.length > 0 && (
        <div style={{ marginBottom: 14, borderRadius: 12, overflow: 'hidden' }}>
          <AlertBar alerts={alerts} onOpen={onOpenAlerts} />
        </div>
      )}

      {!current && error && !isLoading ? (
        <div className="y-card" style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--ts)' }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--tp)', marginBottom: 4 }}>Unable to load weather data</div>
          <div style={{ fontSize: 12 }}>{error}</div>
        </div>
      ) : (
        <div className="dash-cols">
          <div className="dash-left">
            <HeroCard
              dashboard
              briefing={layout.briefing}
              current={current}
              isLoading={isLoading}
              onLongPress={onOpenSettings}
              stationId={stationId}
              fetchHistory={fetchHistory}
              fetchHistoryDaily={fetchHistoryDaily}
              hourlyForecast={hourlyForecast}
              units={units}
              forecastOnly={isPreviewProfile(profile) || isExploring(profile)}
            />
            {layout.sunMoon && (
              <div style={{ marginTop: 16 }}>
                <Optional><SunMoonCard lat={current?.lat} lon={current?.lon} tz={tz} /></Optional>
              </div>
            )}
          </div>

          <div className="dash-right">
            {layout.metrics && <div className="dash-metrics dash-section">
              <MetricCard icon="🌬️" label="Air Quality" value={fmt(current?.aqi)} unit=" AQI" trend={aqiCategory(current?.aqi)} />
              <MetricCard icon="🌡️" label="Dew Point" value={dewPoint.value} unit={dewPoint.unit} />
              <MetricCard icon="💨" label="Wind Gust" value={windGust.value} unit={windGust.unit} trend={current?.windGust != null ? beaufort(current.windGust) : undefined} />
            </div>}

            <div className="dash-section">
              <SectionTitle>Next {layout.hours} hours</SectionTitle>
              {hours.length ? (
                <div className={`dash-hours dash-hours--${layout.hours}`}>
                  {hours.map(hr => <HourlyCard key={hr.time} hr={hr} units={units} />)}
                </div>
              ) : (
                <div className="y-card" style={{ fontSize: 13, color: 'var(--tm)', textAlign: 'center' }}>Hourly forecast loading…</div>
              )}
            </div>

            <div className="dash-section">
              <SectionTitle>{layout.days}-day forecast</SectionTitle>
              {days.length ? (
                <div className={`dash-days dash-days--${layout.days}`}>
                  {days.map(day => (
                    <DailyCard
                      key={day.date}
                      day={day}
                      isSelected={false}
                      currentTemp={current?.temp ?? null}
                      todayObservedHigh={todayObservedHigh}
                      todayObservedLow={todayObservedLow}
                      units={units}
                    />
                  ))}
                </div>
              ) : (
                <div className="y-card" style={{ fontSize: 13, color: 'var(--tm)', textAlign: 'center' }}>Forecast loading…</div>
              )}
            </div>

            {layout.today && stationId && !isExploring(profile) && (
              <div className="dash-section">
                <SectionTitle>Today so far</SectionTitle>
                <Optional><TodaySoFar
                  stationId={stationId}
                  fetchHistory={fetchHistory}
                  lastUpdated={lastUpdated}
                  current={current}
                  high={todayObservedHigh}
                  low={todayObservedLow}
                  units={units}
                  color={chartColors?.accent ?? '#888'}
                /></Optional>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (!fitted.fit) return page;
  return (
    <div style={{ position: 'relative', width: '100%', height: fitted.height, overflow: 'hidden' }}>
      {page}
    </div>
  );
}
