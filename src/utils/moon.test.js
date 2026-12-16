import { describe, it, expect } from 'vitest';
import { pickMoonWindow, moonPhaseName, moonLitPath, arcProgress } from './moon';

// Fixed local times on consecutive days; getTimes returns per-day rise/set.
const at = (day, h, m = 0) => new Date(2026, 10, day, h, m);

function fakeTimes(table) {
  return d => table[d.getDate()] ?? {};
}

describe('pickMoonWindow', () => {
  // Near full moon: sets in the morning, rises in the evening.
  const nearFull = fakeTimes({
    16: { rise: at(16, 17, 10), set: at(16, 7, 20) },
    17: { rise: at(17, 18, 5),  set: at(17, 8, 15) },
    18: { rise: at(18, 19, 0),  set: at(18, 9, 10) },
    19: { rise: at(19, 19, 55), set: at(19, 10, 5) },
  });

  it('after an evening moonrise, pairs it with tomorrow morning\'s set', () => {
    const w = pickMoonWindow(at(17, 21), nearFull, true);
    expect(w.rise).toEqual(at(17, 18, 5));
    expect(w.set).toEqual(at(18, 9, 10));
  });

  it('early morning with the moon still up from yesterday, uses yesterday\'s rise', () => {
    const w = pickMoonWindow(at(17, 5), nearFull, true);
    expect(w.rise).toEqual(at(16, 17, 10));
    expect(w.set).toEqual(at(17, 8, 15));
  });

  it('after it set this morning, shows tonight\'s rise and tomorrow\'s set', () => {
    const w = pickMoonWindow(at(17, 12), nearFull, false);
    expect(w.rise).toEqual(at(17, 18, 5));
    expect(w.set).toEqual(at(18, 9, 10));
  });

  it('a day with no moonrise falls through to the next one', () => {
    const skip = fakeTimes({
      16: { rise: at(16, 23, 30), set: at(16, 11) },
      17: { set: at(17, 12) },                       // no rise today
      18: { rise: at(18, 0, 20), set: at(18, 13) },
    });
    const w = pickMoonWindow(at(17, 14), skip, false);
    expect(w.rise).toEqual(at(18, 0, 20));
    expect(w.set).toEqual(at(18, 13));
  });

  it('passes through always-up / always-down for today', () => {
    expect(pickMoonWindow(at(17, 12), fakeTimes({ 17: { alwaysUp: true } }), true))
      .toMatchObject({ rise: null, set: null, alwaysUp: true, alwaysDown: false });
    expect(pickMoonWindow(at(17, 12), fakeTimes({ 17: { alwaysDown: true } }), false))
      .toMatchObject({ rise: null, set: null, alwaysUp: false, alwaysDown: true });
  });
});

describe('arcProgress', () => {
  it('is the clamped fraction of the window elapsed', () => {
    expect(arcProgress(100, 200, 150)).toBe(0.5);
    expect(arcProgress(100, 200, 50)).toBe(0);
    expect(arcProgress(100, 200, 500)).toBe(0.9999);
  });
  it('is null without a usable window', () => {
    expect(arcProgress(null, 200, 150)).toBeNull();
    expect(arcProgress(200, 100, 150)).toBeNull();
  });
});

describe('moonPhaseName', () => {
  it('names the eight phases', () => {
    expect(moonPhaseName(0)).toBe('New Moon');
    expect(moonPhaseName(0.25)).toBe('First Quarter');
    expect(moonPhaseName(0.5)).toBe('Full Moon');
    expect(moonPhaseName(0.75)).toBe('Last Quarter');
    expect(moonPhaseName(0.97)).toBe('New Moon');
  });
});

describe('moonLitPath', () => {
  // Lit area and its horizontal centre, read back from the path: each half
  // ellipse spans the full height, so its edge at height y is ±rx·√(1−y²/r²).
  function measure(d, r) {
    const [, , , rim, rx, , back] = /A (\S+) (\S+) 0 0 (\d) \S+ \S+ A (\S+) (\S+) 0 0 (\d)/.exec(d);
    const rimSide  = rim === '1' ? 1 : -1;   // top → bottom, clockwise is the right
    const backSide = back === '1' ? -1 : 1;  // bottom → top, clockwise is the left
    const edge = rimSide * r, inner = backSide * Number(rx);
    return { fraction: Math.abs(edge - inner) / (2 * r), side: Math.sign(edge + inner) };
  }
  const illuminated = phase => (1 - Math.cos(2 * Math.PI * phase)) / 2;

  it('lights the fraction the card states, at every phase', () => {
    for (let phase = 0; phase < 1; phase += 0.05) {
      expect(measure(moonLitPath(phase, 50, 40, 9), 9).fraction, `phase ${phase}`).toBeCloseTo(illuminated(phase), 3);
    }
  });
  it('lights the right side waxing and the left waning, mirrored in the south', () => {
    expect(measure(moonLitPath(0.1, 0, 0, 9), 9).side).toBe(1);
    expect(measure(moonLitPath(0.4, 0, 0, 9), 9).side).toBe(1);
    expect(measure(moonLitPath(0.6, 0, 0, 9), 9).side).toBe(-1);
    expect(measure(moonLitPath(0.9, 0, 0, 9), 9).side).toBe(-1);
    expect(measure(moonLitPath(0.1, 0, 0, 9, true), 9).side).toBe(-1);
    expect(measure(moonLitPath(0.1, 0, 0, 9, true), 9).fraction).toBeCloseTo(illuminated(0.1), 3);
  });
  it('starts at the top of the disc', () => {
    expect(moonLitPath(0.25, 50, 40, 9)).toMatch(/^M 50 31 A 9 9 0 0 1 50 49 /);
  });
});
