import { useState, useRef } from 'react';
import { fmt, fmtClockTime } from '../utils/format';
import { STORAGE_KEYS } from '../utils/storageKeys';
import { SOURCE_TYPES } from '../utils/sourceTypes';
import { insightScope } from '../utils/insightCache';
import { useInsight } from '../hooks/useInsight';
import { FALLBACK_ICON } from '../utils/weatherIcons';
import { heroCondition } from '../utils/sky';
import { lastYearKey, toDateStr } from '../utils/dateUtils';
import { tempAtHour } from '../utils/trends';
import { labelDay } from '../utils/precipType';
import { precipNote } from '../utils/precipWords';
import { fetchPrecipModel } from '../utils/precipModel';
import { currentDayPart } from '../utils/insightVocab';
import { buildLookahead } from '../utils/outlook';
import { placeClock, placeTimeZone } from '../utils/placeTime';
import { formatTemp, formatTempParts, formatWindWithCompass, formatPrecipTotal, formatPressure } from '../utils/units';

// ── Tabler-style SVG icon primitives for signal tags ─────────────────────────

function TIcon({ children }) {
  return (
    <svg
      width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0 }}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const TAG_ICONS = {
  thermometer: (
    <TIcon>
      <path d="M10 13.5a4 4 0 1 0 4 0v-8.5a2 2 0 0 0 -4 0v8.5"/>
    </TIcon>
  ),
  wind: (
    <TIcon>
      <path d="M5 8h8.5a2.5 2.5 0 1 0 -2.34 -3.24"/>
      <path d="M3 12h15.5a2.5 2.5 0 1 1 -2.34 3.24"/>
      <path d="M4 16h5.5a2.5 2.5 0 1 0 -2.34 3.24"/>
    </TIcon>
  ),
  droplet: (
    <TIcon>
      <path d="M6.8 11a6 6 0 1 0 10.396 0l-5.197 -8l-5.2 8z"/>
    </TIcon>
  ),
  umbrella: (
    <TIcon>
      <path d="M4 12a8 8 0 0 1 16 0z"/>
      <path d="M12 12v6a2 2 0 0 0 4 0"/>
    </TIcon>
  ),
  snowflake: (
    <TIcon>
      <line x1="12" y1="3" x2="12" y2="21"/>
      <line x1="3" y1="12" x2="21" y2="12"/>
      <path d="M5.636 5.636l12.728 12.728"/>
      <path d="M5.636 18.364l12.728 -12.728"/>
      <path d="M8 3l4 3l4 -3"/>
      <path d="M8 21l4 -3l4 3"/>
      <path d="M3 8l3 4l-3 4"/>
      <path d="M21 8l-3 4l3 4"/>
    </TIcon>
  ),
  flame: (
    <TIcon>
      <path d="M12 12c2 -2.96 0 -7 -1 -8c0 3.038 -1.773 4.741 -3 6c-1.226 1.26 -2 3.24 -2 5a6 6 0 1 0 12 0c0 -1.532 -.47 -3.11 -1.5 -4.5c-1.63 2.5 -2.5 2 -3.5 0"/>
    </TIcon>
  ),
  sun: (
    <TIcon>
      <circle cx="12" cy="12" r="4"/>
      <line x1="12" y1="3" x2="12" y2="5"/>
      <line x1="12" y1="19" x2="12" y2="21"/>
      <line x1="3" y1="12" x2="5" y2="12"/>
      <line x1="19" y1="12" x2="21" y2="12"/>
      <line x1="5.64" y1="5.64" x2="7.05" y2="7.05"/>
      <line x1="16.95" y1="16.95" x2="18.36" y2="18.36"/>
      <line x1="5.64" y1="18.36" x2="7.05" y2="16.95"/>
      <line x1="16.95" y1="7.05" x2="18.36" y2="5.64"/>
    </TIcon>
  ),
  'alert-triangle': (
    <TIcon>
      <path d="M10.24 3.957l-8.422 14.06a1.989 1.989 0 0 0 1.7 2.983h16.845a1.989 1.989 0 0 0 1.7 -2.983l-8.423 -14.06a1.989 1.989 0 0 0 -3.4 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </TIcon>
  ),
  'trending-up': (
    <TIcon>
      <polyline points="3 17 9 11 13 15 21 7"/>
      <polyline points="14 7 21 7 21 14"/>
    </TIcon>
  ),
  'trending-down': (
    <TIcon>
      <polyline points="3 7 9 13 13 9 21 17"/>
      <polyline points="14 17 21 17 21 10"/>
    </TIcon>
  ),
  'circle-check': (
    <TIcon>
      <circle cx="12" cy="12" r="9"/>
      <path d="M9 12l2 2l4 -4"/>
    </TIcon>
  ),
  cloud: (
    <TIcon>
      <path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 .99c1.488 1.182 2.162 3.049 1.77 4.867c1.596 .417 2.853 1.747 3.154 3.466s-.433 3.462 -1.872 4.315"/>
    </TIcon>
  ),
  leaf: (
    <TIcon>
      <path d="M5 21c.5 -4.5 2.5 -8.5 7 -10c0 0 4 -3 7 -1c0 6 -3.5 9 -7 10c0 0 1.5 1 4 0"/>
      <path d="M3 21l2 -2"/>
    </TIcon>
  ),
  gauge: (
    <TIcon>
      <circle cx="12" cy="12" r="9"/>
      <line x1="12" y1="3" x2="12" y2="5"/>
      <line x1="3" y1="12" x2="5" y2="12"/>
      <line x1="19" y1="12" x2="21" y2="12"/>
      <line x1="12" y1="12" x2="16" y2="8.5"/>
    </TIcon>
  ),
};

// ── Signal tag component ──────────────────────────────────────────────────────

const TAG_STYLES = {
  positive: { bg: 'rgba(22,163,74,0.18)',    text: '#16a34a', border: 'rgba(22,163,74,0.35)'    },
  caution:  { bg: 'rgba(217,119,6,0.18)',    text: '#d97706', border: 'rgba(217,119,6,0.35)'    },
  neutral:  { bg: 'var(--hero-tag-neutral-bg)', text: 'var(--hero-ts)', border: 'var(--hero-tag-neutral-border)' },
};

function SignalTag({ label, type, icon }) {
  const s = TAG_STYLES[type] ?? TAG_STYLES.neutral;
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', margin: '0 6px 6px 0',
      padding: '4px 10px', borderRadius: 50,
      background: s.bg, border: `1px solid ${s.border}`, color: s.text,
      fontSize: 11, fontWeight: 500, whiteSpace: 'nowrap',
      backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
    }}>
      <span style={{ display: 'inline-flex', marginRight: 5 }}>{TAG_ICONS[icon] ?? TAG_ICONS['circle-check']}</span>
      {label}
    </div>
  );
}

// ── Insight view ──────────────────────────────────────────────────────────────


// Spacing here is margins, not flex gap, which iOS 10 ignores.
function InsightView({ insight, isLoading, toggle, forecastOnly }) {
  const eyebrow = (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
      <div>
        <div style={{
          fontSize: 10, letterSpacing: 2, textTransform: 'uppercase',
          color: 'var(--hero-ts)', fontWeight: 500,
          textShadow: 'var(--hero-text-shadow)',
        }}>
          {forecastOnly ? 'Forecast for your area' : 'Your backyard today'}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 3, fontSize: 9, letterSpacing: '1.5px', textTransform: 'uppercase', fontWeight: 600, color: 'var(--hero-dim)' }}>
          <div className="live-dot" style={{ background: 'var(--hero-dim)', marginRight: 4 }} />
          AI
        </div>
      </div>
      {toggle}
    </div>
  );

  if (isLoading) {
    return (
      <>
        {eyebrow}
        <div style={{ fontSize: 14, color: 'var(--hero-dim)', fontStyle: 'italic', lineHeight: 1.65, marginBottom: 16, textShadow: 'var(--hero-text-shadow)' }}>
          {forecastOnly ? 'Analyzing the forecast…' : 'Analyzing your station data…'}
        </div>
        <div style={{ display: 'flex', marginBottom: 16 }}>
          {[88, 106, 96].map((w, i) => (
            <div key={i} style={{
              height: 24, width: w, borderRadius: 50, marginRight: 6,
              background: 'var(--hero-skel)',
              border: '1px solid var(--hero-skel)',
            }} />
          ))}
        </div>
        <div style={{ height: 11, background: 'var(--hero-skel)', borderRadius: 4, width: 190 }} />
      </>
    );
  }

  const hasContent = insight?.narrative || insight?.tags?.length;

  return (
    <>
      {eyebrow}
      {hasContent ? (
        <>
          <p style={{
            fontSize: 14, color: 'var(--hero-tp)', lineHeight: 1.65,
            margin: '0 0 14px', fontWeight: 300, fontFamily: 'var(--font-body)',
            textShadow: 'var(--hero-text-shadow)',
          }}>
            {insight.narrative}
          </p>
          {insight.tags?.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', margin: '0 -6px 8px 0' }}>
              {insight.tags.map((tag, i) => <SignalTag key={i} {...tag} />)}
            </div>
          )}
        </>
      ) : (
        <p style={{ fontSize: 13, color: 'var(--hero-dim)', fontStyle: 'italic', margin: '0 0 14px', textShadow: 'var(--hero-text-shadow)' }}>
          Insight unavailable right now.
        </p>
      )}
      <div style={{ fontSize: 10, color: 'var(--hero-dim)', letterSpacing: '0.3px', textShadow: 'var(--hero-text-shadow)' }}>
        {insight?.updatedAt ? `Updated ${insight.updatedAt} · refreshes hourly` : 'Refreshes hourly'}
      </div>
    </>
  );
}

// ── HeroCard ──────────────────────────────────────────────────────────────────

// `dashboard` shows conditions and the AI briefing together, with no toggle,
// for a tablet left on a stand (DashboardView).
export default function HeroCard({ current, isLoading, onLongPress, stationId, fetchHistory, fetchHistoryDaily, hourlyForecast, units, dashboard = false, briefing = true, forecastOnly = false }) {
  const [showHint,      setShowHint]      = useState(false);
  const [view,          setView]          = useState('conditions');
  const [contentFade,   setContentFade]   = useState(true);
  const timers = useRef([]);

  const clearTimers = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const handlePointerDown = () => {
    const t1 = setTimeout(() => setShowHint(true), 200);
    const t2 = setTimeout(() => { setShowHint(false); onLongPress?.(); }, 700);
    timers.current = [t1, t2];
  };
  const handlePointerUp = () => {
    clearTimers();
    setTimeout(() => setShowHint(false), 300);
  };

  const switchView = (newView) => {
    if (newView === view) return;
    if (insightLoading) return;
    setContentFade(false);
    setTimeout(() => {
      setView(newView);
      setContentFade(true);
    }, 200);
  };

  // AI daily insight, fetched only while the insights view is open.
  const isModelData = current?.sourceType === SOURCE_TYPES.FORECAST_MODEL;
  const insightId = insightScope(current);
  // The place's clock: exploring another time zone, "evening" and "the next
  // few hours" are that place's (see placeTime.js).
  const clock = placeClock(placeTimeZone(hourlyForecast));
  const period = currentDayPart(clock.wall);
  const { data: savedInsight, loading: insightLoading } = useInsight({
    storageKey: STORAGE_KEYS.insightKey(insightId, clock.date, period, units),
    // Not before today's gauge total is labelled, or a thaw is briefed as rain.
    enabled: ((dashboard && briefing) || view === 'insights') && !!current && !current.precipPending && !!hourlyForecast,
    deps: [current, stationId, fetchHistory, fetchHistoryDaily, hourlyForecast],
    buildBody: async () => {
      // Forecast-model data (preview, Explore) has no station history to compare.
      // The comparison is with this hour last year (now vs. last year's whole-day
      // average read warmer every afternoon); the day's summary supplies its rain.
      // Each gauge total also gets labelled rain / snow / snowmelt
      // (precipType.js), the same way the Trends tab labels it.
      let yoyReadings = [];
      let yoyHourTemp = null;
      let yoyPrecipKind = null;
      let yoySnowCm = null;
      // Today's label is worked out once for the whole app (useTodayPrecipKind).
      const todayPrecipKind = current?.precipKind ?? null;
      if (!isModelData && stationId) {
        const lyKey = lastYearKey();
        const { lat, lon } = current ?? {};
        const [daily, hourly, lyModel] = await Promise.all([
          fetchHistoryDaily?.(lyKey), fetchHistory?.(lyKey),
          fetchPrecipModel(lat, lon, lyKey, lyKey, toDateStr(new Date())),
        ]);
        yoyReadings = daily ?? [];
        yoyHourTemp = tempAtHour(hourly, clock.hour);
        const lyDay = yoyReadings[0]?.imperial;
        if (lyDay) {
          ({ kind: yoyPrecipKind, snowCm: yoySnowCm } = labelDay({ key: lyKey, daily: lyDay, hourly, modelDays: lyModel }));
        }
      }
      return {
        type: 'daily', stationId: insightId, placeName: current?.neighborhood ?? null,
        date: clock.date, period, current, yoyReadings, yoyHourTemp, yoyPrecipKind, yoySnowCm, todayPrecipKind,
        // "What's it doing right now?" — only the next few hours, never the
        // whole day (that's the Forecast card's question).
        lookahead: buildLookahead(hourlyForecast, units, clock.wall),
        sourceType: current?.sourceType,
        units,
      };
    },
    accept: json => (json?.narrative ? {
      ...json,
      updatedAt: fmtClockTime(new Date()),
    } : null),
  });

  // Between places there are no readings; useInsight still holds the last place's.
  const insight = current ? savedInsight : null;

  const briefingLoading = insightLoading || isLoading || !!current?.precipPending;

  const derived = heroCondition(current);

  const icon      = derived?.icon  ?? FALLBACK_ICON;
  const condition = derived?.label ?? (isLoading ? 'Loading…' : 'Unavailable');

  const windLabel = current
    ? formatWindWithCompass(current.windSpeed, current.windDir, units)
    : '—';

  const togglePill = (
    <div
      onPointerDown={e => e.stopPropagation()}
      style={{
        display: 'flex',
        background: 'rgba(0,0,0,0.22)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        borderRadius: 50,
        padding: 2,
        flexShrink: 0,
      }}
    >
      {['conditions', 'insights'].map(v => (
        <button
          key={v}
          onClick={() => switchView(v)}
          aria-pressed={view === v}
          style={{
            padding: '4px 10px',
            borderRadius: 50,
            border: 'none',
            background: view === v ? 'rgba(255,255,255,0.22)' : 'transparent',
            color: view === v ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)',
            fontSize: 11,
            fontWeight: view === v ? 500 : 400,
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            transition: 'background var(--tr-fast), color var(--tr-fast)',
            letterSpacing: '0.2px',
          }}
        >
          {v.charAt(0).toUpperCase() + v.slice(1)}
        </button>
      ))}
    </div>
  );

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{
        margin: dashboard ? 0 : '0 16px',
        borderRadius: 24,
        background: 'var(--hero)',
        padding: '26px 24px 22px',
        position: 'relative',
        overflow: 'hidden',
        cursor: 'default',
        userSelect: 'none',
        transition: 'background var(--tr)',
      }}
    >
      {/* Overlay for insights view — dark on dark themes, transparent on light themes */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'var(--hero-overlay)',
        opacity: view === 'insights' ? 1 : 0,
        transition: 'opacity 0.3s',
        pointerEvents: 'none',
        zIndex: 0,
      }} />

      {/* Long-press hint */}
      <div style={{
        position: 'absolute', bottom: 74, left: '50%', transform: 'translateX(-50%)',
        background: 'var(--overlay-bg)', color: 'var(--overlay-text)',
        fontSize: 10, padding: '4px 10px', borderRadius: 50, whiteSpace: 'nowrap',
        opacity: showHint ? 1 : 0, transition: 'opacity 0.4s', letterSpacing: '0.3px',
        pointerEvents: 'none', zIndex: 5,
      }}>
        Hold to preview themes
      </div>

      {/* Main content — crossfades between views */}
      <div style={{
        position: 'relative', zIndex: 1,
        opacity: contentFade ? 1 : 0,
        transition: 'opacity var(--tr-fast)',
      }}>
        {(dashboard || view === 'conditions') && (
          <>
            {/* Top row: label + toggle */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--ts)', fontWeight: 500 }}>
                  Current Conditions
                </div>
                <div style={{ fontSize: 12, color: 'var(--ts)', marginTop: 3, fontWeight: 300 }}>
                  {condition}
                </div>
              </div>
              {dashboard ? null : togglePill}
            </div>

            {/* Temperature row — icon sits to the right, aligned with the numerals */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <div style={{
                fontFamily: 'var(--font-display)',
                fontSize: 84,
                fontWeight: 600,
                letterSpacing: '-5px',
                color: 'var(--tp)',
                lineHeight: 1,
              }}>
                {isLoading ? '—' : formatTempParts(current?.temp, units).value}
                <span style={{ fontSize: 26, fontWeight: 400, opacity: 0.55, letterSpacing: 0, verticalAlign: 'super' }}>{formatTempParts(current?.temp, units).unit}</span>
              </div>
              <span style={{ fontSize: 58, lineHeight: 1, opacity: 0.92 }} aria-hidden="true">
                {isLoading ? '…' : icon}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--ts)', marginBottom: 18, fontWeight: 300 }}>
              Feels like {formatTemp(current?.feelsLike, units)} · Humidity {fmt(current?.humidity)}%
            </div>

            {/* 3-stat footer strip */}
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
              gridGap: 1, // not `gap`: iOS 10 only knows the old name
              borderRadius: 14, overflow: 'hidden',
            }}>
              {[
                { label: 'Wind',     val: windLabel },
                { label: 'Pressure', val: current ? formatPressure(current.pressure, units) : '—' },
                { label: 'Precip',   val: current ? formatPrecipTotal(current.precipTotal, units) : '—', note: precipNote(current?.precipKind, current?.snowCm, units, { soFar: true }) },
              ].map(({ label, val, note }) => (
                <div key={label} style={{ background: 'var(--glass)', padding: '10px 8px', textAlign: 'center', backdropFilter: 'blur(8px)' }}>
                  <div style={{ fontSize: 9, letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--tm)' }}>{label}</div>
                  <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--tp)', marginTop: 2, fontFamily: 'var(--font-mono)' }}>{val}</div>
                  {note && <div style={{ fontSize: 9, color: 'var(--tm)', marginTop: 2 }}>{note}</div>}
                </div>
              ))}
            </div>
          </>
        )}
        {dashboard ? briefing && (
          <div style={{ marginTop: 22, paddingTop: 20, borderTop: '1px solid var(--hero-skel)' }}>
            <InsightView insight={insight} isLoading={briefingLoading} forecastOnly={forecastOnly} toggle={null} />
          </div>
        ) : view === 'insights' && (
          <InsightView insight={insight} isLoading={briefingLoading} forecastOnly={forecastOnly} toggle={togglePill} />
        )}
      </div>
    </div>
  );
}
