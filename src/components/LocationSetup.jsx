import { useState, useEffect } from 'react';
import { reverseGeocode } from '../utils/geocode';
import LocationSearchInput from './LocationSearchInput';
import { readPastedLink } from '../utils/deviceSetup';

export default function LocationSetup({ onResolved, onSetupLink }) {
  const [stage, setStage] = useState('locating'); // locating | denied
  const [pasted, setPasted] = useState('');
  const pastedLink = readPastedLink(pasted);

  useEffect(() => {
    if (!navigator.geolocation) {
      setStage('denied');
      return;
    }
    // Leaving this screen (a pasted setup link, say) while the lookup is still
    // running must drop its answer, or it would replace the station just saved.
    let cancelled = false;
    const timer = setTimeout(() => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude: lat, longitude: lon } = pos.coords;
          const label = await reverseGeocode(lat, lon);
          if (!cancelled) onResolved(lat, lon, label);
        },
        () => { if (!cancelled) setStage('denied'); },
        { timeout: 10000 }
      );
    }, 500);
    return () => { cancelled = true; clearTimeout(timer); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const containerStyle = {
    maxWidth: 420,
    margin: '0 auto',
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '0 28px',
  };

  const logoStyle = {
    fontFamily: 'var(--font-display)',
    fontSize: 32,
    fontWeight: 600,
    letterSpacing: '-0.5px',
    color: 'var(--tp)',
    marginBottom: 8,
    lineHeight: 1,
  };

  const taglineStyle = {
    fontSize: 13,
    color: 'var(--ts)',
    marginBottom: 48,
    textAlign: 'center',
    lineHeight: 1.5,
  };

  const cardStyle = {
    width: '100%',
    background: 'var(--card)',
    border: '1px solid var(--border)',
    borderRadius: 20,
    padding: '28px 24px',
    textAlign: 'center',
  };


  return (
    <div style={containerStyle}>
      <div style={logoStyle}>
        Yard<span style={{ color: 'var(--accent)', fontStyle: 'italic' }}>Obs</span>
      </div>
      <div style={taglineStyle}>
        Your personal weather station dashboard
      </div>

      <div style={cardStyle}>
        {stage === 'locating' && (
          <>
            <div style={{ fontSize: 32, marginBottom: 14 }}>📍</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--tp)', marginBottom: 6 }}>
              Finding your location…
            </div>
            <div style={{ fontSize: 12, color: 'var(--ts)', lineHeight: 1.5 }}>
              Allow location access to load a forecast for your area. You can connect your own Weather Underground station in Settings.
            </div>
          </>
        )}

        {stage === 'denied' && (
          <div>
            <div style={{ fontSize: 32, marginBottom: 14 }}>🔍</div>
            <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--tp)', marginBottom: 6 }}>
              Where are you?
            </div>
            <div style={{ fontSize: 12, color: 'var(--ts)', marginBottom: 20, lineHeight: 1.5 }}>
              Enter a city or ZIP to start with a forecast preview. Connect your own weather station in Settings for real-time backyard readings.
            </div>
            <LocationSearchInput
              autoFocus
              placeholder="e.g. Columbus, OH or 43215"
              onSelect={(lat, lon, label) => onResolved(lat, lon, label)}
              variant="default"
            />
          </div>
        )}
      </div>

      {onSetupLink && (
        <div style={{ ...cardStyle, marginTop: 14, padding: '16px 18px', textAlign: 'left' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--tp)', marginBottom: 4 }}>
            Have a setup link from another device?
          </div>
          <div style={{ fontSize: 11, color: 'var(--ts)', marginBottom: 10, lineHeight: 1.5 }}>
            Paste it here to use your station and key on this device.
          </div>
          <div style={{ display: 'flex' }}>
            <input
              value={pasted}
              onChange={e => setPasted(e.target.value)}
              placeholder="https://yardobs.app/#setup=…"
              autoCapitalize="off" autoCorrect="off" spellCheck={false}
              style={{
                flex: 1, minWidth: 0, padding: '9px 12px', marginRight: 8,
                background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 10,
                fontSize: 12, color: 'var(--tp)', fontFamily: 'var(--font-mono)', outline: 'none',
              }}
            />
            <button
              type="button"
              disabled={!pastedLink}
              onClick={() => pastedLink && onSetupLink(pastedLink)}
              style={{
                padding: '9px 14px', borderRadius: 10, border: 'none',
                background: 'var(--accent)', color: '#fff', fontSize: 13, fontWeight: 600,
                fontFamily: 'var(--font-body)', cursor: pastedLink ? 'pointer' : 'not-allowed',
                opacity: pastedLink ? 1 : 0.5,
              }}
            >
              Use link
            </button>
          </div>
          {pasted.trim() && !pastedLink && (
            <div style={{ fontSize: 11, color: 'var(--delta-dn)', marginTop: 6 }}>
              That isn't a YardObs setup link.
            </div>
          )}
        </div>
      )}

      <div style={{ fontSize: 11, color: 'var(--ts)', marginTop: 28, textAlign: 'center', lineHeight: 1.6, opacity: 0.7 }}>
        Preview uses Open-Meteo forecast data.
        Connect a Weather Underground PWS in Settings for live hyperlocal data,
        historical trends, and AI-powered insights.
      </div>
    </div>
  );
}
