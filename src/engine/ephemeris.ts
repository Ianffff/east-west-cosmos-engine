import {
  Body,
  Ecliptic,
  Equator,
  e_tilt,
  GeoMoonState,
  GeoVector,
  HelioVector,
  Horizon,
  MakeTime,
  Observer,
  RotateState,
  RotateVector,
  Rotation_EQJ_ECT,
  SiderealTime,
  SphereFromVector,
  type AstroTime,
  type RotationMatrix,
} from 'astronomy-engine';
import {
  SCHEMA_VERSION,
  type BirthEphemerisSnapshot,
  type BirthInput,
  type GeocentricBodyId,
  type GeocentricBodyState,
  type HeliocentricPosition,
  type LocalHorizonAngles,
  type LunarAuxPoints,
  type SolarSystemBodyId,
  type TimeResolution,
} from '../../types/cosmos.schema';
import { resolveBirthTime } from './time';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const MILLIS_PER_DAY = 86_400_000;
const SPEED_HALF_STEP_DAYS = 0.001;
const HAN_REF_PRECESSION_AT_J2000_DEG = 28.0;

const SOLAR_SYSTEM_BODIES: readonly SolarSystemBodyId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Earth',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];

const GEOCENTRIC_BODIES: readonly GeocentricBodyId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];

const ASTRO_BODY_MAP: Record<SolarSystemBodyId, Body> = {
  Sun: Body.Sun,
  Moon: Body.Moon,
  Mercury: Body.Mercury,
  Venus: Body.Venus,
  Earth: Body.Earth,
  Mars: Body.Mars,
  Jupiter: Body.Jupiter,
  Saturn: Body.Saturn,
  Uranus: Body.Uranus,
  Neptune: Body.Neptune,
  Pluto: Body.Pluto,
};

/**
 * Physical per-body threshold (deg/day) below which apparent geocentric ecliptic
 * longitudinal speed is considered stationary (roughly ±1–2 days around station).
 */
const STATIONARY_SPEED_THRESHOLD_DEG_PER_DAY: Record<GeocentricBodyId, number> = {
  Sun: 0,
  Moon: 0,
  Mercury: 0.05,
  Venus: 0.03,
  Mars: 0.02,
  Jupiter: 0.008,
  Saturn: 0.005,
  Uranus: 0.002,
  Neptune: 0.0015,
  Pluto: 0.001,
};

/**
 * Normalizes any finite angle in degrees strictly into [0, 360), avoiding -0 and 360.
 */
export function normalizeAngleDeg(deg: number): number {
  if (!Number.isFinite(deg)) {
    throw new RangeError(`Angle must be a finite number, received: ${deg}`);
  }
  const remainder = deg % 360;
  const normalized = remainder < 0 ? remainder + 360 : remainder;
  return normalized === 0 || normalized === 360 ? 0 : normalized;
}

/**
 * Computes the wrap-safe signed angular delta (lon2Deg - lon1Deg) in [-180, 180) degrees
 * across the 360°/0° discontinuity using ((lon2 - lon1 + 540) % 360) - 180.
 */
export function computeSignedLongitudeDeltaDeg(lon1Deg: number, lon2Deg: number): number {
  const lon1 = normalizeAngleDeg(lon1Deg);
  const lon2 = normalizeAngleDeg(lon2Deg);
  return ((lon2 - lon1 + 540) % 360) - 180;
}

function geocentricEclipticOfDate(body: Body, time: AstroTime, eqjToEct: RotationMatrix) {
  // GeoVector supplies EQJ. The rotation applies precession and nutation once,
  // at the observation epoch, before projecting into ecliptic longitude/latitude.
  return SphereFromVector(RotateVector(eqjToEct, GeoVector(body, time, true)));
}

export function getApparentGeocentricLongitudeDeg(body: GeocentricBodyId, utcMs: number): number {
  const astroTime = MakeTime(new Date(utcMs));
  const ecliptic = geocentricEclipticOfDate(ASTRO_BODY_MAP[body], astroTime, Rotation_EQJ_ECT(astroTime));
  return normalizeAngleDeg(ecliptic.lon);
}

/**
 * Computes instantaneous apparent geocentric ecliptic longitudinal speed (deg/day)
 * via wrap-safe central finite difference. Negative indicates apparent retrograde motion.
 */
export function computeGeocentricLongitudeSpeedDegPerDay(body: GeocentricBodyId, utcMs: number): number {
  const halfStepMs = SPEED_HALF_STEP_DAYS * MILLIS_PER_DAY;
  const lonBefore = getApparentGeocentricLongitudeDeg(body, utcMs - halfStepMs);
  const lonAfter = getApparentGeocentricLongitudeDeg(body, utcMs + halfStepMs);
  return computeSignedLongitudeDeltaDeg(lonBefore, lonAfter) / (2 * SPEED_HALF_STEP_DAYS);
}

function computeLocalHorizonAngles(
  astroTime: AstroTime,
  latitudeDeg: number,
  longitudeDeg: number,
): LocalHorizonAngles {
  const gastHours = SiderealTime(astroTime);
  const lstDeg = normalizeAngleDeg(gastHours * 15 + longitudeDeg);
  const theta = lstDeg * DEG_TO_RAD;
  const phi = latitudeDeg * DEG_TO_RAD;
  const eps = e_tilt(astroTime).tobl * DEG_TO_RAD;

  // Upper meridian intersection with the true ecliptic of date (MC).
  const mcRad = Math.atan2(Math.sin(theta), Math.cos(theta) * Math.cos(eps));
  const midheavenLonDeg = normalizeAngleDeg(mcRad * RAD_TO_DEG);
  const imumCoeliLonDeg = normalizeAngleDeg(midheavenLonDeg + 180);

  // Horizon-ecliptic intersection solved directly in 3D without tan(phi),
  // remaining numerically stable at all latitudes including polar circles.
  const a = Math.cos(phi) * Math.cos(theta);
  const b = Math.cos(eps) * Math.cos(phi) * Math.sin(theta) + Math.sin(eps) * Math.sin(phi);

  let ascRad: number;
  if (Math.hypot(a, b) < 1e-12) {
    // Degenerate instant where the ecliptic plane coincides with the local horizon.
    ascRad = normalizeAngleDeg(midheavenLonDeg + 90) * DEG_TO_RAD;
  } else {
    ascRad = Math.atan2(a, -b);
    // Select the eastern-horizon intersection (positive projection onto local East vector).
    const eastProjection =
      -Math.sin(theta) * Math.cos(ascRad) + Math.cos(theta) * Math.cos(eps) * Math.sin(ascRad);
    if (eastProjection < 0) {
      ascRad += Math.PI;
    }
  }

  const ascendantLonDeg = normalizeAngleDeg(ascRad * RAD_TO_DEG);
  const descendantLonDeg = normalizeAngleDeg(ascendantLonDeg + 180);

  return {
    lstDeg,
    ascendantLonDeg,
    midheavenLonDeg,
    descendantLonDeg,
    imumCoeliLonDeg,
    hemisphere: latitudeDeg >= 0 ? 'northern' : 'southern',
    isPolarCircle: Math.abs(latitudeDeg) >= 66.5,
  };
}

function computeHeliocentricPositions(astroTime: AstroTime): Record<SolarSystemBodyId, HeliocentricPosition> {
  const result = {} as Record<SolarSystemBodyId, HeliocentricPosition>;

  for (const bodyId of SOLAR_SYSTEM_BODIES) {
    if (bodyId === 'Sun') {
      result.Sun = {
        body: 'Sun',
        longitudeDeg: 0,
        latitudeDeg: 0,
        distanceAu: 0,
        xAu: 0,
        yAu: 0,
        zAu: 0,
      };
      continue;
    }

    const helioEqj = HelioVector(ASTRO_BODY_MAP[bodyId], astroTime);
    // Ecliptic takes an EQJ vector and projects it into the same ECT axes.
    const ecl = Ecliptic(helioEqj);
    const { x, y, z } = ecl.vec;
    result[bodyId] = {
      body: bodyId,
      longitudeDeg: normalizeAngleDeg(ecl.elon),
      latitudeDeg: ecl.elat,
      distanceAu: Math.hypot(x, y, z),
      xAu: x,
      yAu: y,
      zAu: z,
    };
  }

  return result;
}

function computeGeocentricStates(
  astroTime: AstroTime,
  utcMs: number,
  observer: Observer,
): Record<GeocentricBodyId, GeocentricBodyState> {
  const result = {} as Record<GeocentricBodyId, GeocentricBodyState>;
  const eqjToEct = Rotation_EQJ_ECT(astroTime);

  for (const bodyId of GEOCENTRIC_BODIES) {
    const astroBody = ASTRO_BODY_MAP[bodyId];
    const ecliptic = geocentricEclipticOfDate(astroBody, astroTime, eqjToEct);

    const longitudeSpeedDegPerDay = computeGeocentricLongitudeSpeedDegPerDay(bodyId, utcMs);
    const isLuminary = bodyId === 'Sun' || bodyId === 'Moon';
    const isRetrograde = !isLuminary && longitudeSpeedDegPerDay < 0;
    const isStationary =
      !isLuminary && Math.abs(longitudeSpeedDegPerDay) <= STATIONARY_SPEED_THRESHOLD_DEG_PER_DAY[bodyId];

    const equ = Equator(astroBody, astroTime, observer, true, true);
    const hor = Horizon(astroTime, observer, equ.ra, equ.dec);

    result[bodyId] = {
      body: bodyId,
      apparentEclipticLongitudeDeg: normalizeAngleDeg(ecliptic.lon),
      apparentEclipticLatitudeDeg: ecliptic.lat,
      distanceAu: ecliptic.dist,
      longitudeSpeedDegPerDay,
      isRetrograde,
      isStationary,
      altitudeDeg: hor.altitude,
      azimuthDeg: normalizeAngleDeg(hor.azimuth),
      isAboveHorizon: hor.altitude >= 0,
    };
  }

  return result;
}

function computeLunarAuxPoints(astroTime: AstroTime): LunarAuxPoints {
  // Julian centuries of Terrestrial Time from J2000.0
  const T = astroTime.tt / 36525.0;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  // Mean Lunar North Node (Meeus Astronomical Algorithms, 2nd ed., Ch. 47 / ELP-2000)
  const meanNorthNodeLonDeg = normalizeAngleDeg(
    125.0445479 - 1934.1362891 * T + 0.0020754 * T2 + T3 / 467441 - T4 / 60616000,
  );

  // True (osculating) Lunar North Node from instantaneous orbital angular momentum h = r x v in ECT:
  // ascending node vector n = K x h = (-h_y, h_x, 0).
  const moonStateEct = RotateState(Rotation_EQJ_ECT(astroTime), GeoMoonState(astroTime));
  const hx = moonStateEct.y * moonStateEct.vz - moonStateEct.z * moonStateEct.vy;
  const hy = moonStateEct.z * moonStateEct.vx - moonStateEct.x * moonStateEct.vz;
  const trueNorthNodeLonDeg = normalizeAngleDeg(Math.atan2(hx, -hy) * RAD_TO_DEG);

  const meanSouthNodeLonDeg = normalizeAngleDeg(meanNorthNodeLonDeg + 180);
  const trueSouthNodeLonDeg = normalizeAngleDeg(trueNorthNodeLonDeg + 180);

  // Mean Lunar Apogee = Mean Lunar Perigee + 180° (Meeus Ch. 47 / ELP-2000)
  const meanLunarPerigeeDeg =
    83.3532465 + 4069.0137287 * T - 0.01032 * T2 - T3 / 80053 + T4 / 18999000;
  const lunarApogeeLonDeg = normalizeAngleDeg(meanLunarPerigeeDeg + 180);

  // IAU 2003 / Capitaine accumulated general precession in longitude from J2000.0 (degrees)
  const precessionFromJ2000Deg =
    (5028.796195 * T + 1.1054348 * T2 + 0.00007964 * T3 - 0.000023857 * T4 - 3.83e-8 * T4 * T) / 3600;
  const precessionSinceHanRefDeg = HAN_REF_PRECESSION_AT_J2000_DEG + precessionFromJ2000Deg;

  return {
    meanNorthNodeLonDeg,
    trueNorthNodeLonDeg,
    meanSouthNodeLonDeg,
    trueSouthNodeLonDeg,
    lunarApogeeLonDeg,
    precessionFromJ2000Deg,
    precessionSinceHanRefDeg,
  };
}

/**
 * Computes the complete Layer 1 physical birth ephemeris snapshot strictly from UTC.
 */
export function computeBirthEphemeris(
  input: BirthInput,
  time?: TimeResolution,
): BirthEphemerisSnapshot {
  const resolvedTime = time ?? resolveBirthTime(input);
  const utcDate = new Date(resolvedTime.utcIso);
  const utcMs = utcDate.getTime();
  if (Number.isNaN(utcMs)) {
    throw new RangeError(`Invalid UTC ISO timestamp in TimeResolution: ${resolvedTime.utcIso}`);
  }

  const astroTime = MakeTime(utcDate);
  const observer = new Observer(input.latitude, input.longitude, 0);

  return {
    layer: 'layer1_physical',
    schemaVersion: SCHEMA_VERSION,
    input,
    time: resolvedTime,
    horizon: computeLocalHorizonAngles(astroTime, input.latitude, input.longitude),
    heliocentric: computeHeliocentricPositions(astroTime),
    geocentric: computeGeocentricStates(astroTime, utcMs, observer),
    lunarAux: computeLunarAuxPoints(astroTime),
  };
}
