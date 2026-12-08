import { DateTime } from 'luxon';
import type {
  AspectPhase,
  BirthEphemerisSnapshot,
  BirthInput,
  ExactAspectDeg,
  FivePlanetId,
  GeocentricBodyId,
  NatalAspectTarget,
  OuterNatalAspectTarget,
  OuterPlanetId,
  OuterTransitAspectEvent,
  PhysicalAstroPayload,
  RetrogradeWindow,
  TransitAspectEvent,
  TransitBundle,
  TransitQueryRange,
  ZodiacIngressEvent,
} from '../../types/cosmos.schema';
import {
  computeBirthEphemeris,
  computeGeocentricLongitudeSpeedDegPerDay,
  computeSignedLongitudeDeltaDeg,
  getApparentGeocentricLongitudeDeg,
  normalizeAngleDeg,
} from './ephemeris';

const MILLIS_PER_DAY = 86_400_000;
const THREE_DAYS_MS = 3 * MILLIS_PER_DAY;
const DEFAULT_TRANSIT_WINDOW_DAYS = 365;
const DEFAULT_STEP_DAYS = 0.5;
const MERCURY_MAX_STEP_DAYS = 0.25;
const MAX_STEP_DAYS = 1.0;
const BISECTION_ITERATIONS = 27;
const MAX_RETROGRADE_EXTENSION_DAYS = 200;
const EXACT_TOLERANCE_DEG = 1e-7;

const FIVE_PLANETS: readonly FivePlanetId[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const OUTER_PLANETS: readonly OuterPlanetId[] = ['Uranus', 'Neptune', 'Pluto'];
const OUTER_STEP_DAYS = 5.0;

const PLANET_ORDER: Record<FivePlanetId, number> = {
  Mercury: 0,
  Venus: 1,
  Mars: 2,
  Jupiter: 3,
  Saturn: 4,
};

const OUTER_PLANET_ORDER: Record<OuterPlanetId, number> = {
  Uranus: 0,
  Neptune: 1,
  Pluto: 2,
};

const NATAL_TARGETS: readonly NatalAspectTarget[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'ASC',
  'MC',
];

const OUTER_NATAL_TARGETS: readonly OuterNatalAspectTarget[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'ASC',
  'MC',
  'DSC',
  'IC',
];

interface AspectSpec {
  aspectDeg: ExactAspectDeg;
  offsetDeg: number;
}

const ASPECT_SPECS: readonly AspectSpec[] = [
  { aspectDeg: 0, offsetDeg: 0 },
  { aspectDeg: 90, offsetDeg: 90 },
  { aspectDeg: 90, offsetDeg: 270 },
  { aspectDeg: 120, offsetDeg: 120 },
  { aspectDeg: 120, offsetDeg: 240 },
  { aspectDeg: 180, offsetDeg: 180 },
];

interface GridSample {
  ms: number;
  lonDeg: number;
}

interface StationPoint {
  type: 'retrograde' | 'direct';
  ms: number;
}

function bisectZero(
  fn: (tMs: number) => number,
  tLowMs: number,
  tHighMs: number,
): number {
  let low = tLowMs;
  let high = tHighMs;
  const lowSign = Math.sign(fn(low));
  if (lowSign === 0) return low;
  if (fn(high) === 0) return high;

  for (let i = 0; i < BISECTION_ITERATIONS; i += 1) {
    const mid = Math.round(low + (high - low) / 2);
    if (mid === high) break;
    const midSign = Math.sign(fn(mid));
    if (midSign === 0) return mid;
    if (midSign === lowSign) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return Math.abs(fn(low)) <= Math.abs(fn(high)) ? low : high;
}

function resolvePlanetStepDays(planet: FivePlanetId, requestedStepDays?: number): number {
  const base = requestedStepDays ?? DEFAULT_STEP_DAYS;
  if (!Number.isFinite(base) || base <= 0) {
    throw new RangeError(`TransitQueryRange.stepDays must be a positive finite number, received: ${base}`);
  }
  const capped = Math.min(base, MAX_STEP_DAYS);
  return planet === 'Mercury' ? Math.min(capped, MERCURY_MAX_STEP_DAYS) : capped;
}

function buildUniformGrid(startMs: number, endMs: number, stepMs: number): number[] {
  const times: number[] = [startMs];
  for (let t = startMs + stepMs; t < endMs; t += stepMs) {
    times.push(t);
  }
  if (endMs > startMs) {
    times.push(endMs);
  }
  return times;
}

function searchBoundaryStation(
  planet: FivePlanetId,
  fromMs: number,
  direction: -1 | 1,
): number | null {
  const stepMs = resolvePlanetStepDays(planet) * MILLIS_PER_DAY;
  const speedFn = (tMs: number) => computeGeocentricLongitudeSpeedDegPerDay(planet, tMs);
  const maxSpanMs = MAX_RETROGRADE_EXTENSION_DAYS * MILLIS_PER_DAY;
  let prevMs = fromMs;
  let prevSpeed = speedFn(prevMs);

  for (let offset = stepMs; offset <= maxSpanMs; offset += stepMs) {
    const currMs = fromMs + direction * offset;
    const currSpeed = speedFn(currMs);
    if ((prevSpeed <= 0 && currSpeed > 0) || (prevSpeed < 0 && currSpeed >= 0)) {
      const low = Math.min(prevMs, currMs);
      const high = Math.max(prevMs, currMs);
      return bisectZero(speedFn, low, high);
    }
    prevMs = currMs;
    prevSpeed = currSpeed;
  }

  return null;
}

function findRetrogradesForPlanet(
  planet: FivePlanetId,
  grid: readonly number[],
): { windows: RetrogradeWindow[]; inRangeStationsMs: number[] } {
  const startMs = grid[0]!;
  const endMs = grid[grid.length - 1]!;
  const speedFn = (tMs: number) => computeGeocentricLongitudeSpeedDegPerDay(planet, tMs);
  const speeds = grid.map(speedFn);

  const stations: StationPoint[] = [];
  if (speeds[0] === 0) {
    const before = speedFn(startMs - 1000);
    const after = speedFn(startMs + 1000);
    if (before * after < 0) {
      stations.push({ type: after < 0 ? 'retrograde' : 'direct', ms: startMs });
    }
  }
  for (let i = 0; i < grid.length - 1; i += 1) {
    const t1 = grid[i]!;
    const t2 = grid[i + 1]!;
    const s1 = speeds[i]!;
    const s2 = speeds[i + 1]!;

    if (s1 !== 0 && s1 * s2 <= 0) {
      stations.push({ type: s1 > 0 ? 'retrograde' : 'direct', ms: bisectZero(speedFn, t1, t2) });
    }
  }

  const inRangeStationsMs = stations.map((station) => station.ms);

  const startSpeed = speeds[0]!;
  const endSpeed = speeds[speeds.length - 1]!;

  // Pair every retrograde period overlapping [startMs, endMs], resolving boundary stations
  // outside the window when a retrograde starts before startMs or ends after endMs.
  const orderedStations: StationPoint[] = [...stations];
  if (
    (orderedStations.length > 0 && orderedStations[0]!.type === 'direct') ||
    (orderedStations.length === 0 && startSpeed < 0)
  ) {
    const openingSrMs = searchBoundaryStation(planet, startMs, -1);
    if (openingSrMs !== null) {
      orderedStations.unshift({ type: 'retrograde', ms: openingSrMs });
    }
  }

  if (
    (orderedStations.length > 0 && orderedStations[orderedStations.length - 1]!.type === 'retrograde') ||
    (orderedStations.length === 0 && endSpeed < 0)
  ) {
    const closingSdMs = searchBoundaryStation(planet, endMs, 1);
    if (closingSdMs !== null) {
      orderedStations.push({ type: 'direct', ms: closingSdMs });
    }
  }

  const windows: RetrogradeWindow[] = [];
  let pendingSrMs: number | null = null;
  for (const st of orderedStations) {
    if (st.type === 'retrograde') {
      pendingSrMs = st.ms;
    } else if (st.type === 'direct' && pendingSrMs !== null) {
      const srMs = pendingSrMs;
      const sdMs = st.ms;
      pendingSrMs = null;
      if (sdMs >= startMs && srMs <= endMs) {
        windows.push({
          planet,
          stationRetrogradeUtc: new Date(srMs).toISOString(),
          stationRetrogradeLonDeg: getApparentGeocentricLongitudeDeg(planet, srMs),
          stationDirectUtc: new Date(sdMs).toISOString(),
          stationDirectLonDeg: getApparentGeocentricLongitudeDeg(planet, sdMs),
          retrogradeStationWindowStartUtc: new Date(srMs - THREE_DAYS_MS).toISOString(),
          retrogradeStationWindowEndUtc: new Date(srMs + THREE_DAYS_MS).toISOString(),
          directStationWindowStartUtc: new Date(sdMs - THREE_DAYS_MS).toISOString(),
          directStationWindowEndUtc: new Date(sdMs + THREE_DAYS_MS).toISOString(),
        });
      }
    }
  }

  return { windows, inRangeStationsMs };
}

function buildMonotonicSamples(
  planet: GeocentricBodyId,
  grid: readonly number[],
  inRangeStationsMs: readonly number[],
): GridSample[] {
  // Add the longitude extrema so a fast turnaround can yield two crossings within one grid interval.
  const times = [...new Set([...grid, ...inRangeStationsMs])].sort((a, b) => a - b);
  return times.map((ms) => ({
    ms,
    lonDeg: getApparentGeocentricLongitudeDeg(planet, ms),
  }));
}

function findLongitudeCrossings(
  planet: GeocentricBodyId,
  samples: readonly GridSample[],
  targetLonDeg: number,
): number[] {
  const residualAt = (ms: number) =>
    computeSignedLongitudeDeltaDeg(targetLonDeg, getApparentGeocentricLongitudeDeg(planet, ms));
  const roots: number[] = [];
  let previous: GridSample | undefined;
  let previousResidual = 0;

  for (const [index, sample] of samples.entries()) {
    const residual = computeSignedLongitudeDeltaDeg(targetLonDeg, sample.lonDeg);
    const rangeEndpoint = index === 0 || index === samples.length - 1;
    if (residual === 0 || (rangeEndpoint && Math.abs(residual) <= EXACT_TOLERANCE_DEG)) {
      roots.push(sample.ms);
    } else if (
      previous &&
      (index !== 1 || Math.abs(previousResidual) > EXACT_TOLERANCE_DEG) &&
      Math.abs(previousResidual) < 90 && Math.abs(residual) < 90 &&
      previousResidual * residual < 0
    ) {
      // Two values near the target bracket the crossing, away from the opposite longitude's wrap.
      roots.push(bisectZero(residualAt, previous.ms, sample.ms));
    }
    previous = sample;
    previousResidual = residual;
  }

  return roots;
}

function findIngressesForPlanet(
  planet: FivePlanetId,
  samples: readonly GridSample[],
  inRangeStationsMs: readonly number[],
): ZodiacIngressEvent[] {
  const events: ZodiacIngressEvent[] = [];
  const stations = new Set(inRangeStationsMs);

  for (let sector = 0; sector < 12; sector += 1) {
    const boundaryLonDeg = sector * 30;
    const previousSector = (sector + 11) % 12;
    for (const crossingMs of findLongitudeCrossings(planet, samples, boundaryLonDeg)) {
      if (stations.has(crossingMs)) continue; // Touching a boundary at an extremum leaves the sector unchanged.
      const retrograde = computeGeocentricLongitudeSpeedDegPerDay(planet, crossingMs) < 0;
      events.push({
        planet,
        utcIso: new Date(crossingMs).toISOString(),
        boundaryLonDeg,
        fromSectorIndex: retrograde ? sector : previousSector,
        toSectorIndex: retrograde ? previousSector : sector,
        direction: retrograde ? 'retrograde' : 'direct',
        isReentry: false,
      });
    }
  }

  events.sort((a, b) => a.utcIso.localeCompare(b.utcIso));
  const visited = new Set<number>();
  for (const event of events) {
    event.isReentry = visited.has(event.toSectorIndex);
    visited.add(event.toSectorIndex);
  }
  return events;
}

function resolveNatalTargetLongitude(
  natal: BirthEphemerisSnapshot,
  target: OuterNatalAspectTarget,
): number {
  if (target === 'ASC') return natal.horizon.ascendantLonDeg;
  if (target === 'MC') return natal.horizon.midheavenLonDeg;
  if (target === 'DSC') return natal.horizon.descendantLonDeg;
  if (target === 'IC') return natal.horizon.imumCoeliLonDeg;
  return natal.geocentric[target].apparentEclipticLongitudeDeg;
}

function resolvePhaseAtRangeStart(
  natalLonDeg: number,
  aspectDeg: ExactAspectDeg,
  lonAtStartDeg: number,
  lonShortlyAfterStartDeg: number,
): AspectPhase {
  const orbAtStart = aspectOrbDeg(natalLonDeg, lonAtStartDeg, aspectDeg);
  if (orbAtStart <= EXACT_TOLERANCE_DEG) return 'exact';
  const orbAfterStart = aspectOrbDeg(natalLonDeg, lonShortlyAfterStartDeg, aspectDeg);
  return orbAfterStart < orbAtStart ? 'applying' : 'separating';
}

function aspectOrbDeg(natalLonDeg: number, transitLonDeg: number, aspectDeg: ExactAspectDeg): number {
  const angularSeparation = Math.abs(computeSignedLongitudeDeltaDeg(natalLonDeg, transitLonDeg));
  return Math.abs(angularSeparation - aspectDeg);
}

function findAspectsForPlanet(
  planet: FivePlanetId,
  samples: readonly GridSample[],
  natal: BirthEphemerisSnapshot,
  inRangeStationsMs: readonly number[],
): TransitAspectEvent[] {
  const events: TransitAspectEvent[] = [];
  const { ms: startMs, lonDeg: lonAtStartDeg } = samples[0]!;
  const lonShortlyAfterStartDeg = getApparentGeocentricLongitudeDeg(planet, startMs + 1000);
  const stations = new Set(inRangeStationsMs);

  for (const natalTarget of NATAL_TARGETS) {
    const natalLonDeg = resolveNatalTargetLongitude(natal, natalTarget);

    for (const spec of ASPECT_SPECS) {
      const targetLonDeg = normalizeAngleDeg(natalLonDeg + spec.offsetDeg);
      for (const exactMs of findLongitudeCrossings(planet, samples, targetLonDeg)) {
        const transitLonDeg = getApparentGeocentricLongitudeDeg(planet, exactMs);
        events.push({
          transitPlanet: planet,
          natalTarget,
          aspectDeg: spec.aspectDeg,
          exactUtcIso: new Date(exactMs).toISOString(),
          transitLonDeg,
          natalLonDeg,
          orbDegAtExact: aspectOrbDeg(natalLonDeg, transitLonDeg, spec.aspectDeg),
          phaseAtRangeStart: resolvePhaseAtRangeStart(natalLonDeg, spec.aspectDeg, lonAtStartDeg, lonShortlyAfterStartDeg),
          isTransitRetrograde: !stations.has(exactMs) && computeGeocentricLongitudeSpeedDegPerDay(planet, exactMs) < 0,
        });
      }
    }
  }

  return events;
}

function findInRangeStationsForBody(
  body: GeocentricBodyId,
  grid: readonly number[],
): number[] {
  if (grid.length < 2) return [];
  const speeds = grid.map((ms) => computeGeocentricLongitudeSpeedDegPerDay(body, ms));
  const stations: number[] = [];
  for (let i = 0; i < grid.length - 1; i += 1) {
    const s1 = speeds[i]!;
    const s2 = speeds[i + 1]!;
    if (s1 === 0) {
      stations.push(grid[i]!);
    } else if ((s1 > 0 && s2 < 0) || (s1 < 0 && s2 > 0)) {
      stations.push(
        bisectZero((tMs) => computeGeocentricLongitudeSpeedDegPerDay(body, tMs), grid[i]!, grid[i + 1]!),
      );
    }
  }
  return stations;
}

function findOuterAspectsForPlanet(
  planet: OuterPlanetId,
  samples: readonly GridSample[],
  natal: BirthEphemerisSnapshot,
  inRangeStationsMs: readonly number[],
): OuterTransitAspectEvent[] {
  const events: OuterTransitAspectEvent[] = [];
  const { ms: startMs, lonDeg: lonAtStartDeg } = samples[0]!;
  const lonShortlyAfterStartDeg = getApparentGeocentricLongitudeDeg(planet, startMs + 1000);
  const stations = new Set(inRangeStationsMs);

  for (const natalTarget of OUTER_NATAL_TARGETS) {
    const natalLonDeg = resolveNatalTargetLongitude(natal, natalTarget);
    for (const spec of ASPECT_SPECS) {
      const targetLonDeg = normalizeAngleDeg(natalLonDeg + spec.offsetDeg);
      for (const exactMs of findLongitudeCrossings(planet, samples, targetLonDeg)) {
        const transitLonDeg = getApparentGeocentricLongitudeDeg(planet, exactMs);
        events.push({
          transitPlanet: planet,
          natalTarget,
          aspectDeg: spec.aspectDeg,
          exactUtcIso: new Date(exactMs).toISOString(),
          transitLonDeg,
          natalLonDeg,
          orbDegAtExact: aspectOrbDeg(natalLonDeg, transitLonDeg, spec.aspectDeg),
          phaseAtRangeStart: resolvePhaseAtRangeStart(
            natalLonDeg,
            spec.aspectDeg,
            lonAtStartDeg,
            lonShortlyAfterStartDeg,
          ),
          isTransitRetrograde:
            !stations.has(exactMs) && computeGeocentricLongitudeSpeedDegPerDay(planet, exactMs) < 0,
        });
      }
    }
  }
  return events;
}

function parseRangeUtc(iso: string): number {
  const date = DateTime.fromISO(iso, { zone: 'utc', setZone: true });
  if (!date.isValid || date.offset !== 0) {
    throw new RangeError(`Transit query requires ISO 8601 UTC: ${iso}`);
  }
  return date.toMillis();
}

/**
 * Computes planetary retrograde windows (with ±3 day station intervals), 30° tropical
 * ecliptic ingresses (capturing retrograde reentries), and exact 0°/90°/120°/180°
 * transit aspects against natal targets within the specified UTC query range.
 */
export function computeTransits(
  natal: BirthEphemerisSnapshot,
  range: TransitQueryRange,
): TransitBundle {
  const startMs = parseRangeUtc(range.startUtc);
  const endMs = parseRangeUtc(range.endUtc);
  if (endMs < startMs) {
    throw new RangeError('TransitQueryRange endUtc must not precede startUtc');
  }

  const retrogrades: RetrogradeWindow[] = [];
  const ingresses: ZodiacIngressEvent[] = [];
  const aspects: TransitAspectEvent[] = [];
  const outerAspects: OuterTransitAspectEvent[] = [];

  for (const planet of FIVE_PLANETS) {
    const stepDays = resolvePlanetStepDays(planet, range.stepDays);
    const stepMs = Math.round(stepDays * MILLIS_PER_DAY);
    if (stepMs === 0) throw new RangeError('Transit scan step must be at least one millisecond');
    const grid = buildUniformGrid(startMs, endMs, stepMs);

    const { windows, inRangeStationsMs } = findRetrogradesForPlanet(planet, grid);
    retrogrades.push(...windows);

    const samples = buildMonotonicSamples(planet, grid, inRangeStationsMs);
    ingresses.push(...findIngressesForPlanet(planet, samples, inRangeStationsMs));
    aspects.push(...findAspectsForPlanet(planet, samples, natal, inRangeStationsMs));
  }

  // Exact outer-planet (Uranus / Neptune / Pluto) transits against natal 4 angles & classical bodies
  const outerStepMs = Math.round(OUTER_STEP_DAYS * MILLIS_PER_DAY);
  const outerGrid = buildUniformGrid(startMs, endMs, outerStepMs);
  for (const outerPlanet of OUTER_PLANETS) {
    const outerStations = findInRangeStationsForBody(outerPlanet, outerGrid);
    const outerSamples = buildMonotonicSamples(outerPlanet, outerGrid, outerStations);
    outerAspects.push(...findOuterAspectsForPlanet(outerPlanet, outerSamples, natal, outerStations));
  }

  retrogrades.sort(
    (a, b) =>
      a.stationRetrogradeUtc.localeCompare(b.stationRetrogradeUtc) ||
      PLANET_ORDER[a.planet] - PLANET_ORDER[b.planet],
  );
  ingresses.sort(
    (a, b) => a.utcIso.localeCompare(b.utcIso) || PLANET_ORDER[a.planet] - PLANET_ORDER[b.planet],
  );
  aspects.sort(
    (a, b) =>
      a.exactUtcIso.localeCompare(b.exactUtcIso) ||
      PLANET_ORDER[a.transitPlanet] - PLANET_ORDER[b.transitPlanet] ||
      a.natalTarget.localeCompare(b.natalTarget) ||
      a.aspectDeg - b.aspectDeg,
  );
  outerAspects.sort(
    (a, b) =>
      a.exactUtcIso.localeCompare(b.exactUtcIso) ||
      OUTER_PLANET_ORDER[a.transitPlanet] - OUTER_PLANET_ORDER[b.transitPlanet] ||
      a.natalTarget.localeCompare(b.natalTarget) ||
      a.aspectDeg - b.aspectDeg,
  );

  return {
    range: {
      startUtc: new Date(startMs).toISOString(),
      endUtc: new Date(endMs).toISOString(),
      stepDays: range.stepDays ?? DEFAULT_STEP_DAYS,
    },
    retrogrades,
    ingresses,
    aspects,
    outerAspects,
  };
}

/**
 * Computes the complete Layer 1 PhysicalAstroPayload (birth ephemeris snapshot + dynamic transits).
 * When range is omitted, defaults to [time.utcIso, time.utcIso + 365 days].
 */
export function computePhysicalAstroPayload(
  input: BirthInput,
  range?: TransitQueryRange,
): PhysicalAstroPayload {
  const natal = computeBirthEphemeris(input);
  const effectiveRange: TransitQueryRange = range ?? {
    startUtc: natal.time.utcIso,
    endUtc: new Date(Date.parse(natal.time.utcIso) + DEFAULT_TRANSIT_WINDOW_DAYS * MILLIS_PER_DAY).toISOString(),
    stepDays: DEFAULT_STEP_DAYS,
  };

  return {
    ...natal,
    transits: computeTransits(natal, effectiveRange),
  };
}
