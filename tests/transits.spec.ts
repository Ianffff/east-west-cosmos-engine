import { beforeAll, describe, expect, it } from 'vitest';
import { computeBirthEphemeris, getApparentGeocentricLongitudeDeg } from '../src/engine/ephemeris';
import { computePhysicalAstroPayload, computeTransits } from '../src/engine/transits';
import type { BirthInput, FivePlanetId, TransitAspectEvent, TransitBundle } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const THREE_DAYS_MS = 3 * 86_400_000;
const ROOT_MINUTES = 1;
const ARC_MINUTE_DEG = 1 / 60;
const PROPAGATION_BUDGET_DEG = 0.008333;
const withTransits = golden.cases.filter((fixture) => fixture.transitRange && fixture.expectedTransits);
const loop = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;

function dateErrorMinutes(a: string, b: string) {
  return Math.abs(Date.parse(a) - Date.parse(b)) / 60_000;
}

function angleError(a: number, b: number) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

interface EventReference {
  swissUtcIso: string;
  astronomyEngineUtcIso: string;
  swissLongitudeDeg: number;
  swissSpeedDegPerDay: number;
}

function expectTiming(actual: string, planet: FivePlanetId, kind: 'station' | 'crossing', reference: EventReference) {
  expect(actual).toMatch(/Z$/);
  expect(dateErrorMinutes(actual, reference.astronomyEngineUtcIso), `${planet} ${actual} vs fixed-model root`)
    .toBeLessThan(ROOT_MINUTES);
  const modelLongitudeAtSwiss = getApparentGeocentricLongitudeDeg(planet, Date.parse(reference.swissUtcIso));
  expect(angleError(modelLongitudeAtSwiss, reference.swissLongitudeDeg), `${planet} angular residual at the Swiss root`)
    .toBeLessThan(ARC_MINUTE_DEG);

  const isInner = planet === 'Mercury' || planet === 'Venus';
  const limitMinutes = kind === 'station'
    ? (isInner ? 10 : 15)
    : Math.min(60, Math.max(5, PROPAGATION_BUDGET_DEG / Math.max(Math.abs(reference.swissSpeedDegPerDay), 0.05) * 1440));
  expect(dateErrorMinutes(actual, reference.swissUtcIso), `${planet} ${actual} vs Swiss Ephemeris ${reference.swissUtcIso}`)
    .toBeLessThanOrEqual(limitMinutes);
}

function expectAspect(
  aspects: TransitAspectEvent[],
  expected: {
    transitPlanet: string; natalTarget: string; aspectDeg: number; exactUtcIso: string;
    phaseAtRangeStart: string; isTransitRetrograde: boolean; natalLonDeg: number; transitLonDeg: number; swissSpeedDegPerDay: number;
    astronomyEngineCheck: { exactUtcIso: string };
  },
) {
  const matches = aspects.filter((event) =>
    event.transitPlanet === expected.transitPlanet && event.natalTarget === expected.natalTarget
    && event.aspectDeg === expected.aspectDeg && dateErrorMinutes(event.exactUtcIso, expected.exactUtcIso) <= 60,
  );
  expect(matches, `${expected.transitPlanet}–${expected.natalTarget} ${expected.aspectDeg}° at ${expected.exactUtcIso}`)
    .toHaveLength(1);
  const actual = matches[0]!;
  expectTiming(actual.exactUtcIso, actual.transitPlanet, 'crossing', {
    swissUtcIso: expected.exactUtcIso,
    astronomyEngineUtcIso: expected.astronomyEngineCheck.exactUtcIso,
    swissLongitudeDeg: expected.transitLonDeg,
    swissSpeedDegPerDay: expected.swissSpeedDegPerDay,
  });
  expect(actual.phaseAtRangeStart).toBe(expected.phaseAtRangeStart);
  expect(actual.isTransitRetrograde).toBe(expected.isTransitRetrograde);
  expect(angleError(actual.natalLonDeg, expected.natalLonDeg)).toBeLessThan(1 / 60);
  expect(angleError(actual.transitLonDeg, expected.transitLonDeg)).toBeLessThan(1 / 60);
  expect(actual.orbDegAtExact).toBeGreaterThanOrEqual(0);
  expect(actual.orbDegAtExact).toBeLessThan(0.01);
  expect(Math.abs(angleError(actual.transitLonDeg, actual.natalLonDeg) - actual.aspectDeg)).toBeLessThan(0.01);
}

describe('Transit event scan', () => {
  describe.each(withTransits)('$id', ({ input, transitRange, expectedTransits }) => {
    let bundle: TransitBundle;
    beforeAll(() => {
      bundle = computeTransits(computeBirthEphemeris(input as BirthInput), transitRange!);
    });

    it('finds independently timed retrograde/direct roots and their exact ±3-day windows', () => {
      expect(bundle.range).toMatchObject(transitRange!);
      for (const expected of expectedTransits!.retrogrades) {
        const windows = bundle.retrogrades.filter((entry) =>
          entry.planet === expected.planet && dateErrorMinutes(entry.stationRetrogradeUtc, expected.stationRetrogradeUtc) < 60,
        );
        expect(windows, `${expected.planet} beginning ${expected.stationRetrogradeUtc}`).toHaveLength(1);
        const window = windows[0]!;
        expectTiming(window.stationRetrogradeUtc, window.planet, 'station', {
          swissUtcIso: expected.stationRetrogradeUtc,
          astronomyEngineUtcIso: expected.astronomyEngineCheck.stationRetrogradeUtc,
          swissLongitudeDeg: expected.stationRetrogradeLonDeg,
          swissSpeedDegPerDay: 0,
        });
        expectTiming(window.stationDirectUtc, window.planet, 'station', {
          swissUtcIso: expected.stationDirectUtc,
          astronomyEngineUtcIso: expected.astronomyEngineCheck.stationDirectUtc,
          swissLongitudeDeg: expected.stationDirectLonDeg,
          swissSpeedDegPerDay: 0,
        });
        expect(angleError(window.stationRetrogradeLonDeg, expected.stationRetrogradeLonDeg)).toBeLessThan(1 / 60);
        expect(angleError(window.stationDirectLonDeg, expected.stationDirectLonDeg)).toBeLessThan(1 / 60);
        for (const [station, start, end] of [
          [window.stationRetrogradeUtc, window.retrogradeStationWindowStartUtc, window.retrogradeStationWindowEndUtc],
          [window.stationDirectUtc, window.directStationWindowStartUtc, window.directStationWindowEndUtc],
        ] as const) {
          expect(start).toMatch(/Z$/);
          expect(end).toMatch(/Z$/);
          expect(Date.parse(station) - Date.parse(start)).toBe(THREE_DAYS_MS);
          expect(Date.parse(end) - Date.parse(station)).toBe(THREE_DAYS_MS);
        }
      }
    });

    if (expectedTransits!.ingresses.length) {
      it('finds every selected boundary crossing once and marks repeat entries', () => {
        const expected = expectedTransits!.ingresses;
        const actual = bundle.ingresses.filter((event) => expected.some((entry) =>
          event.planet === entry.planet && event.boundaryLonDeg === entry.boundaryLonDeg,
        )).sort((a, b) => Date.parse(a.utcIso) - Date.parse(b.utcIso));
        expect(actual).toHaveLength(expected.length);
        expected.forEach((entry, index) => {
          const event = actual[index]!;
          expect(event).toMatchObject({
            planet: entry.planet, boundaryLonDeg: entry.boundaryLonDeg, direction: entry.direction,
            fromSectorIndex: entry.fromSectorIndex, toSectorIndex: entry.toSectorIndex, isReentry: entry.isReentry,
          });
          expectTiming(event.utcIso, event.planet, 'crossing', {
            swissUtcIso: entry.utcIso,
            astronomyEngineUtcIso: entry.astronomyEngineCheck.utcIso,
            swissLongitudeDeg: entry.boundaryLonDeg,
            swissSpeedDegPerDay: entry.swissSpeedDegPerDay,
          });
        });
      });
    }

    if (expectedTransits!.sunAspects.length) {
      it('retains separate direct, retrograde and return conjunctions to the natal Sun', () => {
        const actual = bundle.aspects.filter((event) =>
          event.transitPlanet === 'Mercury' && event.natalTarget === 'Sun' && event.aspectDeg === 0,
        );
        expect(actual).toHaveLength(3);
        for (const expected of expectedTransits!.sunAspects) expectAspect(actual, expected);
      });
    }
  });

  it.each(loop.aspectProbes!)(
    'finds $expected.aspectDeg° to natal $expected.natalTarget with $expected.phaseAtRangeStart phase',
    ({ range, expected }) => {
      const { aspects } = computeTransits(computeBirthEphemeris(loop.input as BirthInput), range);
      expectAspect(aspects, expected);
    },
  );

  it('passes the explicit range through the Layer 1 entry point and supplies a range by default', () => {
    const input = loop.input as BirthInput;
    const range = loop.aspectProbes![1]!.range;
    const physical = computePhysicalAstroPayload(input, range);
    const natal = computeBirthEphemeris(input);
    expect(physical.layer).toBe('layer1_physical');
    expect(physical.schemaVersion).toBe('1.0.0');
    expect(physical.geocentric).toEqual(natal.geocentric);
    expect(physical.transits).toEqual(computeTransits(natal, range));
    const defaults = computePhysicalAstroPayload(input).transits;
    expect(Date.parse(defaults.range.endUtc)).toBeGreaterThan(Date.parse(defaults.range.startUtc));
    expect(defaults.aspects.length).toBeGreaterThan(0);
  });
});

describe('G1-01 and G1-R01 under the SSOT v1.0.2 precision envelope', () => {
  const probes = [...golden.referenceModelDifferences, ...golden.regularIngressPrecisionProbes];

  it.each(probes)('$planet $event at $swissUtcIso meets the fixed-model and Swiss Ephemeris thresholds', (probe) => {
    const planet = probe.planet as FivePlanetId;
    const referenceMs = Date.parse(probe.swissUtcIso);
    const dayMs = 86_400_000;
    const { ingresses, retrogrades } = computeTransits(computeBirthEphemeris(loop.input as BirthInput), {
      startUtc: new Date(referenceMs - dayMs).toISOString(),
      endUtc: new Date(referenceMs + dayMs).toISOString(),
    });
    const durationMessage = `${probe.planet} ${probe.event} relative to ${probe.swissUtcIso}`;
    let actualUtc: string;
    if (probe.event === 'ingress') {
      const direction = probe.swissSpeedDegPerDay > 0 ? 'direct' : 'retrograde';
      const entries = ingresses.filter((event) =>
        event.planet === planet && event.boundaryLonDeg === probe.boundaryLonDeg && event.direction === direction,
      );
      expect(entries, durationMessage).toHaveLength(1);
      actualUtc = entries[0]!.utcIso;
    } else {
      const stations = retrogrades.filter((event) => event.planet === planet);
      expect(stations, durationMessage).toHaveLength(1);
      actualUtc = stations[0]!.stationRetrogradeUtc;
    }

    expectTiming(actualUtc, planet, probe.event === 'ingress' ? 'crossing' : 'station', probe);
  });

  it('applies the crossing envelope to the slow Saturn conjunction of a natal ASC at 0°', () => {
    // A synthetic ASC isolates the same independent longitude root as the real September 2025 ingress.
    const reference = golden.referenceModelDifferences.find(({ swissUtcIso }) => swissUtcIso.startsWith('2025-09-01'))!;
    const natal = computeBirthEphemeris(loop.input as BirthInput);
    const { aspects } = computeTransits({ ...natal, horizon: { ...natal.horizon, ascendantLonDeg: 0, descendantLonDeg: 180 } }, {
      startUtc: '2025-09-01T00:00:00.000Z',
      endUtc: '2025-09-02T00:00:00.000Z',
    });
    const conjunctions = aspects.filter(({ transitPlanet, natalTarget, aspectDeg }) =>
      transitPlanet === 'Saturn' && natalTarget === 'ASC' && aspectDeg === 0,
    );
    expect(conjunctions).toHaveLength(1);
    expectTiming(conjunctions[0]!.exactUtcIso, 'Saturn', 'crossing', reference);
    expect(conjunctions[0]).toMatchObject({ isTransitRetrograde: true, phaseAtRangeStart: 'applying' });
    expect(conjunctions[0]!.orbDegAtExact).toBeLessThan(0.01);
  });
});
