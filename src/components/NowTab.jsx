import ActivityScoreCard from './ActivityScoreCard';
import MetricCard from './MetricCard';
import { fmt, aqiCategory } from '../utils/format';
import { beaufort } from '../utils/weatherCalc';
import { formatTempParts, formatWindParts, formatPrecipRateParts } from '../utils/units';
import { fallingNow } from '../utils/precipType';
import { SOURCE_TYPES } from '../utils/sourceTypes';


export default function NowTab({ current, isLoading, error, stationId, hourlyForecast, defaultActivity, units }) {
  if (isLoading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
        {[0,1,2,3].map(i => (
          <div key={i} className="y-metric" style={{ height: 96, opacity: 0.4, animation: 'pulse 1.5s infinite' }} />
        ))}
      </div>
    );
  }

  if (!current && error) {
    return (
      <div className="y-card" style={{ textAlign: 'center', padding: '28px 16px', color: 'var(--ts)' }}>
        <div style={{ fontSize: 28, marginBottom: 8 }}>⚠️</div>
        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--tp)', marginBottom: 4 }}>Unable to load weather data</div>
        <div style={{ fontSize: 12 }}>{error}</div>
      </div>
    );
  }

  const isPreview = current?.sourceType === SOURCE_TYPES.FORECAST_MODEL;

  const dewPoint = formatTempParts(current?.dewPoint, units);
  const windGust = formatWindParts(current?.windGust, units);
  const rainRate = formatPrecipRateParts(current?.precipRate, units);

  return (
    <div>
      {/* Activity score card */}
      <ActivityScoreCard current={current} hourlyForecast={hourlyForecast} defaultActivity={defaultActivity} units={units} />

      {/* 4-metric grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
        <MetricCard icon="🌡️" label="Dew Point" value={dewPoint.value} unit={dewPoint.unit} />
        <MetricCard icon="💨" label="Wind Gust" value={windGust.value} unit={windGust.unit} trend={current?.windGust != null ? beaufort(current.windGust) : undefined} />
        <MetricCard icon="🌬️" label="Air Quality" value={fmt(current?.aqi)} unit=" AQI" trend={aqiCategory(current?.aqi)} />
        <MetricCard
          icon="🌧️"
          label="Rain Rate"
          value={isPreview ? '—' : rainRate.value}
          unit={isPreview ? '' : rainRate.unit}
          trend={isPreview ? 'Not available'
            : fallingNow(current) === 'melt' ? 'Likely snowmelt'
            : undefined}
        />
      </div>

      {/* Preview mode educational hint */}
      {isPreview && (
        <div style={{
          textAlign: 'center',
          fontSize: 11,
          color: 'var(--ts)',
          padding: '6px 0 2px',
          lineHeight: 1.5,
          letterSpacing: '0.2px',
        }}>
          Forecast data · rainfall, solar &amp; station readings require a weather station
        </div>
      )}

      <div style={{ textAlign: 'center', fontSize: 10, color: 'var(--tm)', fontFamily: 'var(--font-mono)', padding: '6px 0 4px', letterSpacing: '0.3px' }}>
        {isPreview
          ? `${current?.neighborhood ?? 'Forecast'} · Open-Meteo`
          : `${stationId} · PWS Observations API`}
      </div>
    </div>
  );
}
