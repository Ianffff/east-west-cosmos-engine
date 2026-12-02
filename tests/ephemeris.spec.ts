import { describe, expect, it } from 'vitest';
import {
  computeBirthEphemeris,
  computeSignedLongitudeDeltaDeg,
  normalizeAngleDeg,
} from '../src/engine/ephemeris';
import { resolveBirthTime } from '../src/engine/time';
import type { BirthInput, GeocentricBodyId, SolarSystemBodyId } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const geocentricBodies = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
] as const satisfies readonly GeocentricBodyId[];
const heliocentricBodies = [...geocentricBodies, 'Earth'] as const satisfies readonly SolarSystemBodyId[];
const { horizonAnglesMaxErrorDeg, lunarAuxMaxErrorDeg } = golden.precisionStandards;
const arcminute = 1 / 60;
const radToDeg = 180 / Math.PI;

function angleError(a: number, b: number): number {
  return Math.abs(Math.atan2(Math.sin((a - b) / radToDeg), Math.cos((a - b) / radToDeg)) * radToDeg);
}

function bearing(angle: number) {
  expect(Number.isFinite(angle)).toBe(true);
  expect(angle).toBeGreaterThanOrEqual(0);
  expect(angle).toBeLessThan(360);
}

describe('Apparent tropical ephemerides', () => {
  it.each([
    [0, 0], [360, 0], [-360, 0], [-10, 350], [725.25, 5.25], [-0.001, 359.999],
  ])('normalizes %d° to %d°', (input, expected) => {
    expect(normalizeAngleDeg(input)).toBeCloseTo(expected, 10);
  });

  it.each([
    [359, 1, 2], [1, 359, -2], [359.95, 0.05, 0.1], [0.05, 359.95, -0.1],
    [120.5, 121.75, 1.25], [0, 179.5, 179.5], [0, 180, -180], [0, 180.5, -179.5],
  ])('returns the signed shortest delta from %d° to %d°', (from, to, expected) => {
    expect(computeSignedLongitudeDeltaDeg(from, to)).toBeCloseTo(expected, 10);
  });

  it.each(golden.cases)('$id agrees with independent geocentric and topocentric coordinates', ({ input, expectedEphemeris: ref }) => {
    const snap = computeBirthEphemeris(input as BirthInput);
    expect(snap.layer).toBe('layer1_physical');
    expect(snap.schemaVersion).toBe('1.0.0');
    expect(Object.keys(snap.geocentric).sort()).toEqual([...geocentricBodies].sort());
    for (const body of geocentricBodies) {
      const s = snap.geocentric[body];
      const position = ref.geocentricLongitudesDeg[body];
      const horizon = ref.topocentric[body];
      expect(s.body).toBe(body);
      bearing(s.apparentEclipticLongitudeDeg);
      expect(angleError(s.apparentEclipticLongitudeDeg, position), `${body}: ${s.apparentEclipticLongitudeDeg}° vs ${position}°`)
        .toBeLessThan(arcminute);
      expect(Math.abs(s.apparentEclipticLatitudeDeg - ref.geocentricLatitudesDeg[body])).toBeLessThan(0.02);
      expect(Math.abs(s.distanceAu / ref.geocentricDistancesAu[body] - 1)).toBeLessThan(0.002);
      expect(Math.abs(s.longitudeSpeedDegPerDay - ref.geocentricSpeedsDegPerDay[body])).toBeLessThan(0.02);
      expect(s.isRetrograde).toBe(body !== 'Sun' && body !== 'Moon' && s.longitudeSpeedDegPerDay < 0);
      if (Math.abs(ref.geocentricSpeedsDegPerDay[body]) > 0.02) {
        expect(s.isRetrograde).toBe(ref.geocentricRetrograde[body]);
      }

      bearing(s.azimuthDeg);
      expect(Math.abs(s.altitudeDeg - horizon.altitudeDeg)).toBeLessThan(horizonAnglesMaxErrorDeg);
      expect(angleError(s.azimuthDeg, horizon.azimuthDeg)).toBeLessThan(horizonAnglesMaxErrorDeg);
      expect(s.isAboveHorizon).toBe(s.altitudeDeg >= 0);
      if (Math.abs(horizon.altitudeDeg) > horizonAnglesMaxErrorDeg) {
        expect(s.isAboveHorizon).toBe(horizon.isAboveHorizon);
      }
    }
  });

  it.each(golden.cases)('$id preserves one heliocentric frame and coherent Cartesian vectors', ({ input, expectedEphemeris: ref }) => {
    const snap = computeBirthEphemeris(input as BirthInput);
    expect(Object.keys(snap.heliocentric).sort()).toEqual([...heliocentricBodies].sort());
    const frames = { j2000: true, ofDate: true };
    for (const body of heliocentricBodies) {
      const s = snap.heliocentric[body];
      expect(s.body).toBe(body);
      bearing(s.longitudeDeg);
      const radius = Math.hypot(s.xAu, s.yAu, s.zAu);
      expect(radius).toBeCloseTo(s.distanceAu, 7);
      if (body === 'Sun') {
        expect(radius).toBe(0);
        continue;
      }
      const r = ref.heliocentric[body];
      expect(Math.abs(radius / r.distanceAu - 1)).toBeLessThan(0.002);
      expect(angleError(s.longitudeDeg, Math.atan2(s.yAu, s.xAu) * radToDeg)).toBeLessThan(1e-4);
      expect(s.latitudeDeg).toBeCloseTo(Math.atan2(s.zAu, Math.hypot(s.xAu, s.yAu)) * radToDeg, 5);
      for (const frame of ['j2000', 'ofDate'] as const) {
        frames[frame] &&= angleError(s.longitudeDeg, r[`${frame}LongitudeDeg`]) < 0.03
          && Math.abs(s.latitudeDeg - r[`${frame}LatitudeDeg`]) < 0.03;
      }
    }
    // The frozen heliocentric interface does not specify J2000 versus ecliptic of date.
    expect(frames.j2000 || frames.ofDate).toBe(true);
  });

  it.each(golden.cases)('$id matches the local horizon and lunar auxiliary points', ({ input, expectedEphemeris: ref }) => {
    const { horizon, lunarAux } = computeBirthEphemeris(input as BirthInput);
    expect(horizon.hemisphere).toBe(ref.horizon.hemisphere);
    expect(horizon.isPolarCircle).toBe(ref.horizon.isPolarCircle);
    for (const key of ['lstDeg', 'ascendantLonDeg', 'midheavenLonDeg', 'descendantLonDeg', 'imumCoeliLonDeg'] as const) {
      bearing(horizon[key]);
      expect(angleError(horizon[key], ref.horizon[key]), key).toBeLessThan(horizonAnglesMaxErrorDeg);
    }
    expect(angleError(horizon.descendantLonDeg, horizon.ascendantLonDeg + 180)).toBeLessThan(1e-6);
    expect(angleError(horizon.imumCoeliLonDeg, horizon.midheavenLonDeg + 180)).toBeLessThan(1e-6);

    for (const key of [
      'meanNorthNodeLonDeg', 'meanSouthNodeLonDeg', 'trueNorthNodeLonDeg', 'trueSouthNodeLonDeg', 'lunarApogeeLonDeg',
    ] as const) {
      bearing(lunarAux[key]);
      expect(angleError(lunarAux[key], ref.lunarAux[key]), key).toBeLessThan(lunarAuxMaxErrorDeg);
    }
    expect(angleError(lunarAux.meanSouthNodeLonDeg, lunarAux.meanNorthNodeLonDeg + 180)).toBeLessThan(1e-6);
    expect(angleError(lunarAux.trueSouthNodeLonDeg, lunarAux.trueNorthNodeLonDeg + 180)).toBeLessThan(1e-6);
    expect(Math.abs(lunarAux.precessionFromJ2000Deg - ref.lunarAux.precessionFromJ2000Deg)).toBeLessThan(0.01);
    expect(lunarAux.precessionSinceHanRefDeg).toBeGreaterThan(25);
    expect(lunarAux.precessionSinceHanRefDeg).toBeLessThan(32);
  });

  it('uses the UTC instant even when the supplied apparent clock is shifted by a day', () => {
    const input = golden.cases.find(({ id }) => id.startsWith('GC-04-'))!.input as BirthInput;
    const time = resolveBirthTime(input);
    const usual = computeBirthEphemeris(input, time);
    const shifted = computeBirthEphemeris(input, {
      ...time, trueSolarTime: { ...time.trueSolarTime, day: 20, isoLocalLike: '2000-03-20T23:12:51' },
    });
    expect(shifted.geocentric).toEqual(usual.geocentric);
    expect(shifted.horizon).toEqual(usual.horizon);
  });

  it('advances the Han-reference precession dynamically at approximately 50.29 arcseconds per year', () => {
    const samples = ['GC-15-', 'GC-20-'].map((prefix) => {
      const input = golden.cases.find(({ id }) => id.startsWith(prefix))!.input as BirthInput;
      return computeBirthEphemeris(input);
    });
    const [early, late] = [samples[0]!, samples[1]!];
    const expected = (late.time.julianDate - early.time.julianDate) / 365.25 * 50.29 / 3600;
    expect(late.lunarAux.precessionSinceHanRefDeg - early.lunarAux.precessionSinceHanRefDeg).toBeCloseTo(expected, 2);
  });
});
