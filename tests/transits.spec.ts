import { beforeAll, describe, expect, it } from 'vitest';
import { computeBirthEphemeris, getApparentGeocentricLongitudeDeg } from '../src/engine/ephemeris';
import { computePhysicalAstroPayload, computeTransits } from '../src/engine/transits';
import type { BirthInput, FivePlanetId, TransitAspectEvent, TransitBundle } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const THREE_DAYS_MS = 3 * 86_400_000;
const GATE_MINUTES = 5;
const ROOT_MINUTES = 1;
const ARC_MINUTE_DEG = 1 / 60;
const withTransits = golden.cases.filter((fixture) => fixture.transitRange && fixture.expectedTransits);
const loop = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;

function dateErrorMinutes(a: string, b: string) {
  return Math.abs(Date.parse(a) - Date.parse(b)) / 60_000;
}

function angleError(a: number, b: number) {
  return Math.abs(((a - b + 540) % 360) - 180);
}

function expectTiming(actual: string, swiss: string, astronomyEngine: string) {
  expect(actual).toMatch(/Z$/);
  expect(dateErrorMinutes(actual, swiss), `${actual} vs Swiss Ephemeris ${swiss}`).toBeLessThan(GATE_MINUTES);
  expect(dateErrorMinutes(actual, astronomyEngine), `${actual} vs contract-model root ${astronomyEngine}`)
    .toBeLessThan(ROOT_MINUTES);
}

function expectAspect(
  aspects: TransitAspectEvent[],
  expected: {
    transitPlanet: string; natalTarget: string; aspectDeg: number; exactUtcIso: string;
    phaseAtRangeStart: string; isTransitRetrograde: boolean; natalLonDeg: number; transitLonDeg: number;
    astronomyEngineCheck: { exactUtcIso: string };
  },
) {
  const matches = aspects.filter((event) =>
    event.transitPlanet === expected.transitPlanet && event.natalTarget === expected.natalTarget
    && event.aspectDeg === expected.aspectDeg && dateErrorMinutes(event.exactUtcIso, expected.exactUtcIso) < 60,
  );
  expect(matches, `${expected.transitPlanet}–${expected.natalTarget} ${expected.aspectDeg}° at ${expected.exactUtcIso}`)
    .toHaveLength(1);
  const actual = matches[0]!;
  expectTiming(actual.exactUtcIso, expected.exactUtcIso, expected.astronomyEngineCheck.exactUtcIso);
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
        expectTiming(window.stationRetrogradeUtc, expected.stationRetrogradeUtc, expected.astronomyEngineCheck.stationRetrogradeUtc);
        expectTiming(window.stationDirectUtc, expected.stationDirectUtc, expected.astronomyEngineCheck.stationDirectUtc);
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
          expectTiming(event.utcIso, entry.utcIso, entry.astronomyEngineCheck.utcIso);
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

describe('G1-01 dual event precision thresholds', () => {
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

    const fixedRootError = dateErrorMinutes(actualUtc, probe.astronomyEngineUtcIso);
    expect(fixedRootError, `fixed-model root for ${durationMessage}`).toBeLessThan(ROOT_MINUTES);
    const longitudeAtSwiss = getApparentGeocentricLongitudeDeg(planet, referenceMs);
    expect(angleError(longitudeAtSwiss, probe.swissLongitudeDeg), `angular residual for ${durationMessage}`).toBeLessThan(ARC_MINUTE_DEG);

    const crossModelError = dateErrorMinutes(actualUtc, probe.swissUtcIso);
    if (probe.event === 'station_retrograde') {
      const isInner = planet === 'Mercury' || planet === 'Venus';
      expect(crossModelError, durationMessage).toBeLessThanOrEqual(isInner ? 10 : 15);
    } else if (Math.abs(probe.swissSpeedDegPerDay) < 0.25) {
      expect(crossModelError, durationMessage).toBeLessThanOrEqual(60);
    } else {
      expect(crossModelError, durationMessage).toBeLessThan(GATE_MINUTES);
    }
  });
});
