/**
 * East-West Cosmos Engine — Single Source of Truth (SSOT) Schema v1.0.0
 *
 * Maintained exclusively by Agent 1 (Lead Orchestrator).
 * Enforces strict 3-layer separation:
 *   - Layer 1 (PhysicalAstroPayload): 100% modern astronomy & time physics (zero metaphysics)
 *   - Layer 2 (MetaphysicsFusionPayload): East-West bilingual symbolic systems (zero fatalism)
 *   - Layer 3 (PersonalCosmologyPayload): Heuristic rhythm guidance with mandatory source tags
 *
 * Coordinate & Unit Conventions:
 *   - All timestamps (except explicit civilLocalIso / trueSolarTime) are ISO 8601 UTC strings.
 *   - All ecliptic longitudes, azimuths, and sidereal angles are normalized to [0, 360) degrees.
 *   - Azimuth convention: 0° = North, 90° = East, 180° = South, 270° = West.
 *   - Signed angular velocity / delta across 360°/0° MUST use: ((lon2 - lon1 + 540) % 360) - 180.
 */

export const SCHEMA_VERSION = '1.0.0' as const;
export type SchemaVersion = typeof SCHEMA_VERSION;

// ============================================================================
// Common Inputs & Identifiers
// ============================================================================

export type Gender = 'male' | 'female';

/**
 * Zi Hour (23:00–00:00 true solar time) BaZi sect convention:
 *   - 1: Late Zi (23:00–23:59) advances Day Pillar to next day (lunar-javascript setSect(1))
 *   - 2: Late Zi (23:00–23:59) keeps current Day Pillar, Hour Pillar uses next day's Zi stem (setSect(2))
 */
export type ZiHourSect = 1 | 2;

export interface BirthInput {
  /** Gregorian civil year (e.g. 1988) */
  year: number;
  /** Gregorian civil month 1..12 */
  month: number;
  /** Gregorian civil day 1..31 */
  day: number;
  /** Civil local clock hour 0..23 (as recorded on birth certificate / local wall clock) */
  hour: number;
  /** Civil local clock minute 0..59 */
  minute: number;
  /** Optional civil local clock second 0..59 (defaults to 0) */
  second?: number;
  /** Birthplace latitude in decimal degrees [-90, 90], positive = North, negative = South */
  latitude: number;
  /** Birthplace longitude in decimal degrees [-180, 180], positive = East, negative = West */
  longitude: number;
  /** Optional human-readable location label */
  locationName?: string;
  /** Required for BaZi DaYun forward/backward direction */
  gender: Gender;
  /** Optional Zi hour sect selection; defaults to 2 */
  ziHourSect?: ZiHourSect;
  /**
   * Optional explicit IANA timezone identifier (e.g. 'Asia/Shanghai').
   * When omitted, Agent 2 resolves IANA timezone from (latitude, longitude) via geo-tz.
   */
  ianaTimezoneOverride?: string;
  /**
   * Disambiguation preference for repeated civil local wall times during DST fall-back folds
   * (e.g. 1991-09-15 01:30 Asia/Shanghai). Defaults to 'earlier'.
   */
  ambiguousTimePreference?: 'earlier' | 'later';
  /**
   * Optional experimental Southern Hemisphere seasonal climate mirror (for latitude < -23.4367°).
   * Defaults to false so standard Northern-origin classical pillars & climate tables remain default.
   */
  southernHemisphereClimateMirror?: boolean;
}

export interface TransitQueryRange {
  /** Inclusive range start in ISO 8601 UTC */
  startUtc: string;
  /** Inclusive range end in ISO 8601 UTC */
  endUtc: string;
  /** Optional coarse scan step in days (default 0.25–1.0 days before bisection root-finding) */
  stepDays?: number;
}

export type FivePlanetId = 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn';
export type ClassicalSevenBodyId = 'Sun' | 'Moon' | FivePlanetId;
export type OuterPlanetId = 'Uranus' | 'Neptune' | 'Pluto';
export type GeocentricBodyId = ClassicalSevenBodyId | OuterPlanetId;
export type SolarSystemBodyId = GeocentricBodyId | 'Earth';

export type Hemisphere = 'northern' | 'southern';

// ============================================================================
// LAYER 1: Physical Evidence Layer (100% Pure Astronomy & Time Physics)
// STRICT PROHIBITION: Zero WuXing, zero BaZi, zero astrology dignities or advice.
// ============================================================================

export interface TrueSolarTime {
  /** Apparent solar year at birthplace */
  year: number;
  /** Apparent solar month 1..12 */
  month: number;
  /** Apparent solar day 1..31 */
  day: number;
  /** Apparent solar hour 0..23 */
  hour: number;
  /** Apparent solar minute 0..59 */
  minute: number;
  /** Apparent solar second 0..59 */
  second: number;
  /** Wall-clock representation 'YYYY-MM-DDTHH:mm:ss' (no Z; strictly for BaZi hour/day pillar) */
  isoLocalLike: string;
  /** Local mean solar offset from UTC in minutes (= longitudeDeg * 4) */
  meanSolarOffsetFromUtcMinutes: number;
  /** Astronomical Equation of Time in minutes (positive = apparent sun ahead of mean sun) */
  equationOfTimeMinutes: number;
  /** Total delta (True Solar Time - Civil Local Time) in minutes */
  deltaFromCivilMinutes: number;
  /** Explicit guardrail marker indicating exclusive use for BaZi pillar calculation */
  usageScope: 'bazi_only';
}

export interface TimeResolution {
  /** Resolved IANA timezone ID (e.g. 'Asia/Shanghai', 'Australia/Sydney') */
  ianaTimezone: string;
  /**
   * Input civil local timestamp with exact resolved historical UTC offset:
   *   - 'YYYY-MM-DDTHH:mm:ss±HH:mm' when offset is whole minutes (RFC 3339)
   *   - 'YYYY-MM-DDTHH:mm:ss±HH:mm:ss' when historical LMT offset includes non-zero seconds (lossless)
   */
  civilLocalIso: string;
  /** Lossless civil local wall-clock string 'YYYY-MM-DDTHH:mm:ss' without offset */
  civilWallClockIso?: string;
  /** Exact UTC timestamp in ISO 8601 format (used for ALL ephemeris & solar term calculations) */
  utcIso: string;
  /** Julian Date (UTC) */
  julianDate: number;
  /** Standard (non-DST) UTC offset in minutes for this timezone at this historical epoch */
  standardOffsetMinutes: number;
  /** Actual civil UTC offset in minutes (includes historical DST if active) */
  actualOffsetMinutes: number;
  /** Exact signed integer standard UTC offset in seconds (lossless for historical LMT) */
  standardOffsetSeconds?: number;
  /** Exact signed integer actual civil UTC offset in seconds (lossless for historical LMT) */
  actualOffsetSeconds?: number;
  /** Exact signed integer DST offset in seconds (actualOffsetSeconds - standardOffsetSeconds) */
  dstOffsetSeconds?: number;
  /** Whether historical Daylight Saving Time was in effect (e.g. China 1986–1991 summer DST, negative DST) */
  isDst: boolean;
  /** DST adjustment in minutes (actualOffsetMinutes - standardOffsetMinutes) */
  dstOffsetMinutes: number;
  /** Apparent True Solar Time at birthplace (strictly isolated for Layer 2 BaZi) */
  trueSolarTime: TrueSolarTime;
}

export interface HeliocentricPosition {
  body: SolarSystemBodyId;
  /** Heliocentric True Ecliptic of Date longitude in [0, 360) degrees (Sun origin = 0) */
  longitudeDeg: number;
  /** Heliocentric True Ecliptic of Date latitude in [-90, 90] degrees */
  latitudeDeg: number;
  /** Heliocentric distance in Astronomical Units (AU) */
  distanceAu: number;
  /** Heliocentric True Ecliptic of Date Cartesian X (AU; Sun = 0) */
  xAu: number;
  /** Heliocentric True Ecliptic of Date Cartesian Y (AU; Sun = 0) */
  yAu: number;
  /** Heliocentric True Ecliptic of Date Cartesian Z (AU; Sun = 0) */
  zAu: number;
}

export interface GeocentricBodyState {
  body: GeocentricBodyId;
  /**
   * Geocentric apparent tropical ecliptic longitude in [0, 360) degrees
   * (GeoVector with aberration=true -> Ecliptic of date).
   */
  apparentEclipticLongitudeDeg: number;
  /** Geocentric apparent ecliptic latitude in [-90, 90] degrees */
  apparentEclipticLatitudeDeg: number;
  /** Geocentric distance in AU */
  distanceAu: number;
  /**
   * Apparent ecliptic longitude angular speed in deg/day, computed using wrap-safe modulo:
   * ((lon2 - lon1 + 540) % 360) - 180.
   * Negative indicates apparent retrograde motion.
   */
  longitudeSpeedDegPerDay: number;
  /** True when longitudeSpeedDegPerDay < 0 (always false for Sun and Moon) */
  isRetrograde: boolean;
  /** True when |speed| is near zero station threshold */
  isStationary: boolean;
  /** Local sea-level geometric (no atmospheric refraction) altitude in [-90, 90] degrees */
  altitudeDeg: number;
  /** Local horizontal azimuth in [0, 360) degrees (0=N, 90=E, 180=S, 270=W) for Local Space */
  azimuthDeg: number;
  /** True when geometric center altitudeDeg >= 0 (not refracted apparent rise/set) */
  isAboveHorizon: boolean;
}

export interface LunarAuxPoints {
  /** Mean Lunar North Node ecliptic longitude [0, 360) */
  meanNorthNodeLonDeg: number;
  /** True (osculating) Lunar North Node ecliptic longitude [0, 360) */
  trueNorthNodeLonDeg: number;
  /** Mean Lunar South Node ecliptic longitude [0, 360) */
  meanSouthNodeLonDeg: number;
  /** True Lunar South Node ecliptic longitude [0, 360) */
  trueSouthNodeLonDeg: number;
  /** Mean Lunar Apogee ecliptic longitude [0, 360) (astronomical basis for YueBei) */
  lunarApogeeLonDeg: number;
  /**
   * Accumulated axial precession offset in degrees relative to J2000.0
   * (~50.29 arcsec/year = 1° per ~71.58 years) for dynamic sidereal mansion rotation.
   */
  precessionFromJ2000Deg: number;
  /**
   * Approximate total precession drift since Han-era reference (~2000 years ago, ~28° at J2000),
   * dynamically adjusted by birth year so 28-mansion overlays never hardcode static alignment.
   */
  precessionSinceHanRefDeg: number;
}

export interface LocalHorizonAngles {
  /** Local Apparent Sidereal Time in [0, 360) degrees */
  lstDeg: number;
  /** Eastern horizon intersection with ecliptic (ASC) in [0, 360) degrees */
  ascendantLonDeg: number;
  /** Upper meridian intersection with ecliptic (MC) in [0, 360) degrees */
  midheavenLonDeg: number;
  /** Western horizon intersection (DSC = (ASC + 180) % 360) */
  descendantLonDeg: number;
  /** Lower meridian intersection (IC = (MC + 180) % 360) */
  imumCoeliLonDeg: number;
  /** Birth hemisphere derived from latitude */
  hemisphere: Hemisphere;
  /** True when |latitude| >= 66.5° (Arctic/Antarctic circle, where Placidus fails) */
  isPolarCircle: boolean;
}

export interface RetrogradeWindow {
  planet: FivePlanetId;
  /** Exact ISO 8601 UTC when apparent speed crosses 0 into negative (< 1 min root precision) */
  stationRetrogradeUtc: string;
  /** Apparent geocentric ecliptic longitude at station retrograde [0, 360) */
  stationRetrogradeLonDeg: number;
  /** Exact ISO 8601 UTC when apparent speed crosses 0 back into positive (< 1 min root precision) */
  stationDirectUtc: string;
  /** Apparent geocentric ecliptic longitude at station direct [0, 360) */
  stationDirectLonDeg: number;
  /** Station high-volatility window around retrograde turn: stationRetrogradeUtc - 3 days */
  retrogradeStationWindowStartUtc: string;
  /** Station high-volatility window around retrograde turn: stationRetrogradeUtc + 3 days */
  retrogradeStationWindowEndUtc: string;
  /** Station high-volatility window around direct turn: stationDirectUtc - 3 days */
  directStationWindowStartUtc: string;
  /** Station high-volatility window around direct turn: stationDirectUtc + 3 days */
  directStationWindowEndUtc: string;
}

export interface ZodiacIngressEvent {
  planet: FivePlanetId;
  /** Exact ISO 8601 UTC of crossing a 30° tropical ecliptic boundary (< 1 min precision) */
  utcIso: string;
  /** Boundary ecliptic longitude: 0, 30, 60, ..., 330 */
  boundaryLonDeg: number;
  /** Sector index 0..11 prior to crossing (sector k covers [k*30°, (k+1)*30°)) */
  fromSectorIndex: number;
  /** Sector index 0..11 after crossing */
  toSectorIndex: number;
  /** Crossing motion direction */
  direction: 'direct' | 'retrograde';
  /** True when planet enters toSectorIndex more than once within the query window (retrograde reentry) */
  isReentry: boolean;
}

export type ExactAspectDeg = 0 | 90 | 120 | 180;
export type NatalAspectTarget = ClassicalSevenBodyId | 'ASC' | 'MC';
export type OuterNatalAspectTarget = ClassicalSevenBodyId | 'ASC' | 'MC' | 'DSC' | 'IC';
export type AspectPhase = 'applying' | 'exact' | 'separating';

export interface TransitAspectEvent {
  transitPlanet: FivePlanetId;
  natalTarget: NatalAspectTarget;
  aspectDeg: ExactAspectDeg;
  /** Exact ISO 8601 UTC when angular separation equals aspectDeg (< 1 min precision) */
  exactUtcIso: string;
  /** Transit planet apparent ecliptic longitude at exact moment [0, 360) */
  transitLonDeg: number;
  /** Natal target ecliptic longitude [0, 360) */
  natalLonDeg: number;
  /** Residual orb in degrees at exactUtcIso (expected < 0.01°) */
  orbDegAtExact: number;
  /** Applying vs separating relative to query range start (or evaluation instant) */
  phaseAtRangeStart: AspectPhase;
  /** True if transit planet is retrograde at exactUtcIso */
  isTransitRetrograde: boolean;
}

export interface OuterTransitAspectEvent {
  transitPlanet: OuterPlanetId;
  natalTarget: OuterNatalAspectTarget;
  aspectDeg: ExactAspectDeg;
  /** Exact ISO 8601 UTC when angular separation equals aspectDeg (< 1 min precision) */
  exactUtcIso: string;
  /** Outer transit planet apparent ecliptic longitude at exact moment [0, 360) */
  transitLonDeg: number;
  /** Natal target ecliptic longitude [0, 360) */
  natalLonDeg: number;
  /** Residual orb in degrees at exactUtcIso (expected < 0.01°) */
  orbDegAtExact: number;
  /** Applying vs separating relative to query range start (or evaluation instant) */
  phaseAtRangeStart: AspectPhase;
  /** True if transit planet is retrograde at exactUtcIso */
  isTransitRetrograde: boolean;
}

export interface TransitBundle {
  range: TransitQueryRange;
  retrogrades: RetrogradeWindow[];
  ingresses: ZodiacIngressEvent[];
  aspects: TransitAspectEvent[];
  /** V5.0 exact outer-planet (Uranus/Neptune/Pluto) transits to natal 4 angles & classical bodies */
  outerAspects?: OuterTransitAspectEvent[];
}

export interface BirthEphemerisSnapshot {
  layer: 'layer1_physical';
  schemaVersion: SchemaVersion;
  input: BirthInput;
  time: TimeResolution;
  horizon: LocalHorizonAngles;
  heliocentric: Record<SolarSystemBodyId, HeliocentricPosition>;
  geocentric: Record<GeocentricBodyId, GeocentricBodyState>;
  lunarAux: LunarAuxPoints;
}

export interface PhysicalAstroPayload extends BirthEphemerisSnapshot {
  transits: TransitBundle;
}

// ============================================================================
// LAYER 2: East-West Bilingual Symbolic Layer
// STRICT PROHIBITION:
//   - Never equate WuXing with WesternElement.
//   - Never assign WuXing to OuterPlanetId (Uranus/Neptune/Pluto).
//   - Never use naive "lowest percentage => supplement" logic for balanceNeed.
// ============================================================================

export type WuXing = 'wood' | 'fire' | 'earth' | 'metal' | 'water';
export type WesternElement = 'fire' | 'earth' | 'air' | 'water';
export type WesternModality = 'cardinal' | 'fixed' | 'mutable';

export type ZodiacSignId =
  | 'Aries'
  | 'Taurus'
  | 'Gemini'
  | 'Cancer'
  | 'Leo'
  | 'Virgo'
  | 'Libra'
  | 'Scorpio'
  | 'Sagittarius'
  | 'Capricorn'
  | 'Aquarius'
  | 'Pisces';

export type DignityStatus = 'domicile' | 'exaltation' | 'detriment' | 'fall' | 'peregrine';

export interface HiddenStemEntry {
  stem: string;
  element: WuXing;
  role: 'main' | 'middle' | 'residual';
  /** Ratio within the Earthly Branch (sum of ratios for a branch = 1.0) */
  weightRatio: number;
}

export interface BaZiPillar {
  /** Heavenly Stem (天干: 甲乙丙丁戊己庚辛壬癸) */
  stem: string;
  /** Earthly Branch (地支: 子丑寅卯辰巳午未申酉戌亥) */
  branch: string;
  /** Combined GanZhi string (e.g. '戊辰') */
  ganZhi: string;
  stemElement: WuXing;
  branchElement: WuXing;
  stemYinYang: 'yang' | 'yin';
  hiddenStems: HiddenStemEntry[];
}

export interface HemisphereWarning {
  active: boolean;
  hemisphere: Hemisphere;
  message: string;
}

export interface DaYunCycle {
  index: number;
  stem: string;
  branch: string;
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
}

export interface BaZiChart {
  ziHourSect: ZiHourSect;
  ziHourSectLabel: string;
  hemisphereWarning: HemisphereWarning | null;
  pillars: {
    year: BaZiPillar;
    month: BaZiPillar;
    day: BaZiPillar;
    hour: BaZiPillar;
  };
  dayMaster: {
    stem: string;
    element: WuXing;
    yinYang: 'yang' | 'yin';
  };
  solarTermContext: {
    currentSolarTerm: string;
    currentSolarTermUtcIso: string | null;
    nextSolarTerm: string;
    nextSolarTermUtcIso: string | null;
    monthBranchSourceNote: string;
  };
  dayun: {
    isForward: boolean;
    startAgeYears: number;
    startAgeMonths: number;
    startAgeDays: number;
    /** Exact hour component from lunar-javascript getYun(genderCode, 2) */
    startAgeHours?: number;
    startDateIso: string;
    cycles: DaYunCycle[];
  };
  currentTimeline: {
    referenceUtcIso: string;
    currentDayunIndex: number | null;
    /** 0..1 progress within active 10-year DaYun cycle */
    currentDayunProgress: number;
    liunian: {
      year: number;
      stem: string;
      branch: string;
      ganZhi: string;
      note: string;
    };
    liuyue: {
      stem: string;
      branch: string;
      ganZhi: string;
      solarTermName: string;
    };
    sanyuanJiuyun: {
      birthYuan: string;
      birthYun: number;
      currentYuan: string;
      currentYun: number;
    };
  };
}

export interface FiveElementQuantification {
  /** Final 4-layer weighted scores prior to normalization */
  rawScores: Record<WuXing, number>;
  /** Normalized percentages summing to 100.0 */
  normalizedPercentages: Record<WuXing, number>;
  /** Transparent intermediate stages of the 4-layer model */
  layerBreakdown: {
    /** Layer 1: Position base weights (Total 100: YG8 YZ10 MG12 MZ26 DG10 DZ14 HG10 HZ10) */
    basePositionWeights: {
      yearStem: 8;
      yearBranch: 10;
      monthStem: 12;
      monthBranch: 26;
      dayStem: 10;
      dayBranch: 14;
      hourStem: 10;
      hourBranch: 10;
    };
    afterHiddenStems: Record<WuXing, number>;
    afterSeasonalStrength: Record<WuXing, number>;
    afterRootAndBranchRelations: Record<WuXing, number>;
    isSeasonalEarthMonth: boolean;
    appliedModifiers: string[];
  };
}

/**
 * Dimension 1 (Resonance Sensitivity): How sensitive the native chart is to each of the 5 visible planets.
 * Strictly separated from BalanceNeedProfile!
 */
export interface PlanetResonanceProfile {
  planet: FivePlanetId;
  easternName: '岁星' | '荧惑' | '镇星' | '太白' | '辰星';
  element: WuXing;
  /** Normalized WuXing percentage from 4-layer model (0..100) */
  elementPercentage: number;
  /** Baseline multiplier centered at 20% = 1.0x */
  baseMultiplier: number;
  /** Fine adjustment from natal planetary motion (direct / retrograde / stationary) */
  motionModifier: number;
  /** Fine adjustment from natal horizon visibility (above vs below horizon) */
  horizonModifier: number;
  /** Final planetary resonance sensitivity multiplier */
  resonanceWeight: number;
}

export type DayMasterStrength = 'very_weak' | 'weak' | 'balanced' | 'strong' | 'very_strong';
export type SeasonalClimate = 'cold_wet' | 'cold_dry' | 'warm_damp' | 'hot_dry' | 'mild_balanced';
export type BaZiSpecialPatternType =
  | 'regular'
  | 'follow_wealth'
  | 'follow_power'
  | 'follow_output'
  | 'follow_momentum'
  | 'dominant_one'
  | 'transform_qi';

export interface BaZiSpecialPatternInfo {
  type: BaZiSpecialPatternType;
  labelCn: string;
  /** True for borderline quasi-follow charts (假从) where dual-track confidence guidance applies */
  isQuasiFollow: boolean;
  confidenceNote: string;
  dominantElements: WuXing[];
}

export interface BaZiTiaoHouReference {
  dayMasterStem: string;
  monthBranch: string;
  primaryGods: WuXing[];
  noteCn: string;
}

/**
 * Dimension 2 (Climate & Balance Need): What elemental energy actually harmonizes the chart.
 * Computed from Day Master strength + seasonal climate (寒暖燥湿), NEVER from naive "lowest % => supplement".
 */
export interface BalanceNeedProfile {
  dayMasterStrength: DayMasterStrength;
  /** Support ratio (Resource + Peer, excluding Day Stem itself) in [0, 1] */
  dayMasterSupportRatio: number;
  seasonalClimate: SeasonalClimate;
  climateNote: string;
  favorableElements: WuXing[];
  unfavorableElements: WuXing[];
  neutralElements: WuXing[];
  /** Signed balance preference per WuXing in [-1, 1]; positive = helpful, negative = aggravating */
  scores: Record<WuXing, number>;
  /**
   * Diagnostic guardrail: true when any scarce element is genuinely rejected (score <= 0 and not in favorableElements).
   */
  antiNaiveDeficiencyTriggered: boolean;
  /** V5.0 explicit list of scarce elements rejected by climate/pattern logic (guaranteed disjoint from favorableElements) */
  rejectedScarceElements?: WuXing[];
  /** V5.0 pre-routed special pattern (从格/假从格/专旺格/化气格 vs 扶抑正格) */
  specialPattern?: BaZiSpecialPatternInfo;
  /** V5.0 《穷通宝鉴》 10-stem × 12-month climate tuning reference */
  tiaoHouReference?: BaZiTiaoHouReference;
  /** V5.0 earth humidity diagnostic separating wet earth (辰/丑) vs dry earth (未/戌) */
  earthHumidity?: 'wet' | 'dry' | 'mixed';
  /** V5.0 excessive-resource burying Day Master diagnostic (印重埋身, e.g. 厚土埋金) */
  isExcessiveResource?: boolean;
}

export interface WholeSignHouseEntry {
  houseNumber: number;
  zodiacId: ZodiacSignId;
  zodiacCn: string;
  westernElement: WesternElement;
  easternPalaceName: string;
  earthlyBranch: string;
  startLonDeg: number;
  endLonDeg: number;
  bodiesInHouse: GeocentricBodyId[];
}

export interface QiZhengEntry {
  body: ClassicalSevenBodyId;
  easternName: string;
  wuXing: WuXing | 'yang_luminary' | 'yin_luminary';
  zodiacId: ZodiacSignId;
  zodiacCn: string;
  dignity: DignityStatus;
  dignityCn: string;
  houseNumber: number;
  apparentLongitudeDeg: number;
  isRetrograde: boolean;
}

export interface EastWestWheelAlignment {
  sunAlignment: {
    sectorIndex: number;
    zodiacId: ZodiacSignId;
    zodiacCn: string;
    westernElement: WesternElement;
    westernModality: WesternModality;
    /** Active 24-solar-term name for the exact solar ecliptic longitude */
    solarTermCn: string;
    /** Active Jie-based Earthly Branch month (switched at 15° Jie boundaries, NOT 30° zodiac signs) */
    earthlyBranch: string;
    laterHeavenBagua: string;
    /** Active Jie-based seasonal WuXing matching earthlyBranch (e.g. Chen month at 22.4° = earth) */
    seasonalWuXing: WuXing;
    /** Explicit explanation of seasonal climate (WuXing) vs psychological modality (Western 4 elements) */
    dimensionComplementNote: string;
  };
  /** Compass cardinal orientation instruction respecting Northern vs Southern hemisphere */
  compassOrientation: {
    topLabel: string;
    bottomLabel: string;
    leftLabel: string;
    rightLabel: string;
    isSouthernFlip: boolean;
  };
  wholeSignHouses: WholeSignHouseEntry[];
  sevenGovernorsAndFourRemainders: {
    qizheng: QiZhengEntry[];
    siyu: {
      luohou: { name: '罗睺'; astronomicalBasis: 'Lunar North Node'; longitudeDeg: number; zodiacId: ZodiacSignId };
      jidu: { name: '计都'; astronomicalBasis: 'Lunar South Node'; longitudeDeg: number; zodiacId: ZodiacSignId };
      yuebei: { name: '月孛'; astronomicalBasis: 'Mean Lunar Apogee'; longitudeDeg: number; zodiacId: ZodiacSignId };
      ziqi: { name: '紫炁'; astronomicalBasis: 'Classical virtual 28-year cycle (non-physical marker)'; note: string };
    };
  };
  /** Macro era backdrop: strictly separates Sanyuan Jiuyun, Jupiter-Saturn Era, and Outer Planets from WuXing */
  macroEraContext: {
    sanyuanJiuyun: {
      birthPeriodNumber: number;
      birthLabel: string;
      currentPeriodNumber: number;
      currentLabel: string;
      currentRangeYears: [number, number];
    };
    jupiterSaturnEra: {
      element: WesternElement;
      label: string;
      rangeYears: [number, number];
    };
    outerPlanetsEraLayer: Array<{
      body: OuterPlanetId;
      zodiacId: ZodiacSignId;
      zodiacCn: string;
      apparentLongitudeDeg: number;
      /** Explicitly confirms no WuXing assignment */
      wuXingAssigned: false;
      eraNote: string;
    }>;
  };
}

export interface BaZiQuantificationResult {
  bazi: BaZiChart;
  quantification: FiveElementQuantification;
  resonanceProfiles: Record<FivePlanetId, PlanetResonanceProfile>;
  balanceNeed: BalanceNeedProfile;
}

export interface MetaphysicsFusionPayload extends BaZiQuantificationResult {
  layer: 'layer2_symbolic';
  schemaVersion: SchemaVersion;
  wheelAlignment: EastWestWheelAlignment;
}

// ============================================================================
// LAYER 3: Personal Cosmology Layer (Phase 2 — Agent 4 & Agent 5)
// ============================================================================

export type SourceTag = '[物理观测]' | '[符号隐喻]' | '[行动参考]';

export type WindowArchetype =
  | 'expansion'
  | 'consolidation_review'
  | 'breakthrough'
  | 'calibration_recharge';

export interface TaggedStatement {
  tag: SourceTag;
  text: string;
}

export interface CosmologyAdviceWindow {
  id: string;
  startUtcIso: string;
  endUtcIso: string;
  title: string;
  archetype: WindowArchetype;
  personalRelevanceScore: number;
  triggerPlanets: FivePlanetId[];
  statements: TaggedStatement[];
}

// ============================================================================
// V2.0 Additive Contracts (100% V1-Backward-Compatible)
// ============================================================================

export interface CityCatalogEntry {
  id: string;
  nameCn: string;
  provinceCn?: string;
  countryCn: string;
  aliases: string[];
  latitude: number;
  longitude: number;
  ianaTimezone: string;
}

export interface HistoricalBenchmarkItem {
  rangeYears: string;
  civilizationEvent: string;
  structuralTheme: string;
}

export interface HistoricalEpochReference {
  eraTitle: string;
  periodLabel: string;
  rangeYears: [number, number];
  classicalCitation: string;
  historicalBenchmarks: HistoricalBenchmarkItem[];
  contemporaryObservation: string;
}

export interface HistoricalThreeCultureComparison {
  easternSanyuan: HistoricalEpochReference;
  westernJupiterSaturn: HistoricalEpochReference;
  modernOuterPlanets: {
    title: string;
    summary: string;
    placements: Array<{
      body: OuterPlanetId;
      bodyCn: string;
      zodiacCn: string;
      apparentLongitudeDeg: number;
      historicalParallel: string;
      nonWuXingNote: string;
    }>;
  };
  crossCultureSynthesis: string;
  tag: SourceTag;
}

export interface LifeImpactMatrix {
  people: TaggedStatement;
  work: TaggedStatement;
  resources: TaggedStatement;
  reflectionQuestions: string[];
}

export interface TimelineProbeResult {
  probeUtcIso: string;
  probeDateLabel: string;
  eastern: {
    activeDayun: DaYunCycle | null;
    activeDayunProgress: number;
    liunian: {
      year: number;
      stem: string;
      branch: string;
      ganZhi: string;
    };
    liuyue: {
      stem: string;
      branch: string;
      ganZhi: string;
      solarTermName: string;
    };
  };
  western: {
    activeRetrogrades: Array<{
      planet: FivePlanetId;
      planetCn: string;
      easternName: string;
      isInStationBand: boolean;
      phaseLabel: string;
      window: RetrogradeWindow;
    }>;
    nearbyIngresses: Array<{
      event: ZodiacIngressEvent;
      planetCn: string;
      easternName: string;
      toZodiacCn: string;
      dignityCn: string;
      deltaDays: number;
    }>;
    nearbyAspects: Array<{
      event: TransitAspectEvent;
      planetCn: string;
      easternName: string;
      targetLabel: string;
      aspectNameCn: string;
      deltaDays: number;
    }>;
  };
  overlaySummary: TaggedStatement[];
  impactOnLife: LifeImpactMatrix;
}

export interface FeaturedSynthesisWindow {
  id: string;
  startUtcIso: string;
  endUtcIso: string;
  title: string;
  archetype: WindowArchetype;
  personalRelevanceScore: number;
  triggerPlanets: FivePlanetId[];
  /** Explicit Eastern DaYun / LiuNian / LiuYue + BaZi balanceNeed interaction */
  easternContext: string;
  /** Explicit Western planetary transit + natal resonance interaction */
  westernContext: string;
  /** Unified East-West synergy explanation */
  eastWestSynergy: TaggedStatement;
  /** Pure astronomical timing anchor */
  physicalAnchor: TaggedStatement;
  /** Empathetic, non-fatalistic action rhythm */
  actionGuidance: TaggedStatement;
  /** Concrete reflection lens on People / Work / Resources */
  impactOnPeople: string;
  impactOnWork: string;
  impactOnResources: string;
}

export interface PersonalCosmologySynthesisV2 {
  /** One-glance East-West natal essence fusing BaZi climate/balance + 5-planet resonance */
  natalEastWestEssence: {
    headline: string;
    baziCore: string;
    planetaryResonanceCore: string;
    harmonyPrinciple: string;
    statements: TaggedStatement[];
  };
  /** Curated 3–5 highest-resonance East-West combined windows over the next 12 months */
  featuredWindows: FeaturedSynthesisWindow[];
  /** Project-closing philosophical reflection: human rhythm within cosmic space-time */
  closingReflection: {
    headline: string;
    cosmicPerspective: string;
    reflectionPrompts: string[];
    actionPrinciples: TaggedStatement[];
  };
}

export interface PersonalCosmologyPayload {
  layer: 'layer3_cosmology';
  schemaVersion: SchemaVersion;
  summaryStatements: TaggedStatement[];
  windows: CosmologyAdviceWindow[];
  culturalFootnotes: Array<{
    key: string;
    title: string;
    explanation: string;
    tag: SourceTag;
  }>;
  /** V2.0 curated East-West synthesis & closing philosophical reflection */
  synthesisV2?: PersonalCosmologySynthesisV2;
}

// ============================================================================
// Root Snapshot & Engine Module Contracts
// ============================================================================

export interface CosmosSnapshot {
  schemaVersion: SchemaVersion;
  generatedAtUtc: string;
  layer1: PhysicalAstroPayload;
  layer2: MetaphysicsFusionPayload;
  layer3?: PersonalCosmologyPayload;
}

// ============================================================================
// V3.0 Additive Contracts (100% V1/V2-Backward-Compatible)
// ============================================================================

export type LaterHeavenBaguaId = '震' | '巽' | '离' | '坤' | '兑' | '乾' | '坎' | '艮';

export interface LifeFireAspectLinkV3 {
  fromIndex: number;
  toIndex: number;
  fromBody: ClassicalSevenBodyId;
  toBody: ClassicalSevenBodyId;
  kind: 'harmony' | 'tension';
  aspectDeg: 0 | 60 | 90 | 120 | 180;
  exactSepDeg: number;
}

export interface LifeFireRibbonV3 {
  id: number;
  element: WuXing;
  basePhi: number;
  shell: number;
  cliffordBeta: number;
  isCounter: boolean;
  lonAnchorRad: number;
  phase: number;
  weightNorm: number;
}

export interface LifeFirePlanetNodeV3 {
  body: ClassicalSevenBodyId;
  cn: string;
  glyph: string;
  element: WuXing;
  lonDeg: number;
  v4: [number, number, number, number];
}

export interface LifeFireSignatureV3 {
  fingerprintCode: string;
  title: string;
  baziPillarsLabel: string;
  temperamentTag: string;
  poeticDescription: string;
  tag: '[符号隐喻]';
  flowScore: number;
  clashScore: number;
  dominantElement: WuXing;
  secondaryElement: WuXing;
  weights: Record<WuXing, number>;
  knotP: number;
  knotQ: number;
  lobeHarmonic: number;
  pinchAmp: number;
  eccentricity: number;
  xwSpeed: number;
  ywSpeed: number;
  zwSpeed: number;
  ribbons: LifeFireRibbonV3[];
  planets4D: LifeFirePlanetNodeV3[];
  links: LifeFireAspectLinkV3[];
  aspectHarmonyCount: number;
  aspectTensionCount: number;
}

export type RhythmLifeStageV47 = 'pre_birth' | 'infant_child' | 'adult' | 'senior';
/** V5.2 fine-grained minor sub-stage: infant (<1y), child (1-11y), youth_study (12-16y) */
export type RhythmMinorSubStageV52 = 'infant' | 'child' | 'youth_study';
/** Unified 4-tier narrative voice across all 5 classical disciplines */
export type RhythmAgeVoice = 'nurturing' | 'youth_study' | 'adult' | 'senior';

export interface RhythmObservationGuardV47 {
  lifeStage: RhythmLifeStageV47;
  /** V5.2 sub-stage separating 0-11 infant/child care from 12-16 youth study & growth */
  minorSubStage?: RhythmMinorSubStageV52;
  ageYearsAtAnchor: number;
  birthDateLabel: string;
  noticeTitle?: string;
  noticeText?: string;
}

export interface RhythmWindowV3 {
  id: string;
  startUtcIso: string;
  peakUtcIso: string;
  endUtcIso: string;
  durationDays: number;
  shortSpanLabel: string;
  fullSpanLabel: string;
  hookTitle: string;
  headline: string;
  kindLabel: string;
  archetype: WindowArchetype;
  personalRelevanceScore: number;
  isAnnualPeak: boolean;
  triggerPlanet: FivePlanetId;
  baguaPrimary: LaterHeavenBaguaId;
  baguaPostureLabel: string;
  oneLineVerdict: string;
  doList: string[];
  avoidList: string[];
  energyList: string[];
  evidenceSummary: string;
  physicalEvidence: TaggedStatement;
  symbolicEvidence: TaggedStatement;
  /** V3.5 full multi-discipline classical synthesis (BaZi Ten Gods × ZiWei SiHua × Astro House × Bagua) */
  synthesisV35?: MultiDisciplineSynthesisV35;
  /** V4.7 age-stage context for window guidance */
  lifeStage?: RhythmLifeStageV47;
  /** V5.2 fine-grained minor sub-stage (0-11 infant/child vs 12-16 youth study) */
  minorSubStage?: RhythmMinorSubStageV52;
  /** V5.0 outer planet trigger if an outer-planet exact transit anchors or amplifies this window */
  outerTriggerPlanet?: OuterPlanetId;
  /** V5.0 explicit Eastern DaYun/LiuNian/ZiWei driver summary contributing to window selection & polarity */
  easternDriverSummary?: string;
  /** V5.0 indicates window archetype & headline were reconciled after 5-discipline arbitration */
  polarityReconciled?: boolean;
}

export interface RhythmDayCurvePointV3 {
  dayIndex: number;
  utcIso: string;
  dateLabel: string;
  intensity: number;
  windowId: string | null;
}

export interface DayRhythmProbeV3 {
  probeUtcIso: string;
  probeDateLabel: string;
  matchedWindow: RhythmWindowV3 | null;
  nextWindow: {
    id: string;
    hookTitle: string;
    daysUntil: number;
    targetDayIndex: number;
  } | null;
  intensity: number;
  eastern: TimelineProbeResult['eastern'];
  baguaPrimary: LaterHeavenBaguaId;
  baguaPostureLabel: string;
  quietHeadline: string;
  quietVerdict: string;
  quietDoList: string[];
  quietAvoidList: string[];
  quietEnergyList: string[];
  quietPhysicalEvidence: TaggedStatement;
  quietSymbolicEvidence: TaggedStatement;
  /** V3.5 full multi-discipline synthesis for any probed day (window or quiet day) */
  synthesisV35?: MultiDisciplineSynthesisV35;
  /** V4.7 age-stage & pre-birth guard metadata */
  lifeStage?: RhythmLifeStageV47;
  /** V5.2 fine-grained minor sub-stage (0-11 infant/child vs 12-16 youth study) */
  minorSubStage?: RhythmMinorSubStageV52;
  preBirthNotice?: string;
}

export interface PersonalRhythmV3 {
  rangeStartUtc: string;
  rangeEndUtc: string;
  referenceUtcIso: string;
  totalDays: number;
  defaultFocusDayIndex: number;
  windows: RhythmWindowV3[];
  dailyIntensityCurve: RhythmDayCurvePointV3[];
  /** V3.5 natal Zi Wei Dou Shu chart computed once per birth snapshot */
  ziweiChart?: ZiWeiChartV35;
  /** V4.7 birth-date & age-stage guard metadata for the observation window */
  observationGuard?: RhythmObservationGuardV47;
}

// ============================================================================
// V3.5 Additive Classical Multi-Discipline Contracts (BaZi Ten Gods + Zi Wei Dou Shu)
// ============================================================================

export type BaZiTenGod =
  | '比肩'
  | '劫财'
  | '食神'
  | '伤官'
  | '偏财'
  | '正财'
  | '七杀'
  | '正官'
  | '偏印'
  | '正印';

export type BaZiLifeStage =
  | '长生'
  | '沐浴'
  | '冠带'
  | '临官'
  | '帝旺'
  | '衰'
  | '病'
  | '死'
  | '墓'
  | '绝'
  | '胎'
  | '养';

export interface BaZiPillarTenGodSummary {
  pillarKey: 'year' | 'month' | 'day' | 'hour';
  pillarCn: string;
  domainLabel: string;
  ganZhi: string;
  stemTenGod: BaZiTenGod | '日主';
  branchMainTenGod: BaZiTenGod;
  lifeStage: BaZiLifeStage;
}

export interface BaZiInteractionHit {
  kind:
    | 'stem_combine'
    | 'ten_god_combo'
    | 'branch_clash'
    | 'branch_combine'
    | 'branch_triple'
    | 'branch_punish'
    | 'branch_harm';
  label: string;
  sourceLabel: string;
  affectedPillar: string;
  affectedDomain: string;
  tone: 'flow' | 'tension' | 'catalyst';
  plainMeaning: string;
}

export interface BaZiPeriodDynamicsV35 {
  dayMaster: string;
  dayMasterElement: WuXing;
  natalPatternLabel: string;
  natalPillars: BaZiPillarTenGodSummary[];
  periodTenGods: {
    dayunLabel: string;
    dayunStemGod: BaZiTenGod | null;
    dayunBranchGod: BaZiTenGod | null;
    liunianLabel: string;
    liunianStemGod: BaZiTenGod;
    liunianBranchGod: BaZiTenGod;
    liuyueLabel: string;
    liuyueStemGod: BaZiTenGod;
    liuyueBranchGod: BaZiTenGod;
    liuyueLifeStage: BaZiLifeStage;
  };
  interactions: BaZiInteractionHit[];
  flowNarrative: string;
  classicalRef: string;
}

export type ZiWeiPalaceName =
  | '命宫'
  | '兄弟'
  | '夫妻'
  | '子女'
  | '财帛'
  | '疾厄'
  | '迁移'
  | '交友'
  | '官禄'
  | '田宅'
  | '福德'
  | '父母';

export type ZiWeiSiHuaType = '化禄' | '化权' | '化科' | '化忌';

export interface ZiWeiSiHuaHit {
  type: ZiWeiSiHuaType;
  star: string;
  natalPalace: ZiWeiPalaceName;
  annualPalace?: ZiWeiPalaceName;
  branch: string;
  plainMeaning: string;
}

export type ZiWeiStarBrightness = '庙' | '旺' | '得' | '利' | '平' | '不' | '陷';

export interface ZiWeiDaXianCycle {
  index: number;
  startAge: number;
  endAge: number;
  branch: string;
  stem: string;
  ganZhi: string;
  natalPalaceName: ZiWeiPalaceName;
  majorStars: string[];
  isBorrowed: boolean;
  siHua: ZiWeiSiHuaHit[];
}

export interface ZiWeiStackedResonance {
  palace: ZiWeiPalaceName;
  branch: string;
  layers: string[];
  polarity: 'flow' | 'tension' | 'dialectic';
  summary: string;
}

export interface ZiWeiPalaceV35 {
  branch: string;
  stem: string;
  ganZhi: string;
  name: ZiWeiPalaceName;
  majorStars: string[];
  assistantStars: string[];
  natalSiHua: ZiWeiSiHuaType[];
  isBodyPalace: boolean;
  /** V5.0 borrowed opposite-palace real major stars (70% effective weight when palace has 0 natal major stars) */
  borrowedMajorStars?: string[];
  isBorrowedEmptyPalace?: boolean;
  /** V5.0 14 major stars × 12 branches brightness table (庙/旺/得/利/平/不/陷) */
  majorStarBrightness?: Record<string, ZiWeiStarBrightness>;
  /** V5.0 auspicious assistants (文昌/文曲/左辅/右弼/天魁/天钺/禄存/天马) */
  auspiciousStars?: string[];
  /** V5.0 classical six malefics (擎羊/陀罗/火星/铃星/地空/地劫) */
  maleficStars?: string[];
}

export interface ZiWeiChartV35 {
  schoolNote: string;
  lunarDateLabel: string;
  bureauName: string;
  bureauNumber: 2 | 3 | 4 | 5 | 6;
  mingBranch: string;
  mingGanZhi: string;
  mingMajorStars: string[];
  shenBranch: string;
  shenPalaceName: ZiWeiPalaceName;
  shenMajorStars: string[];
  palaces: ZiWeiPalaceV35[];
  natalSiHua: ZiWeiSiHuaHit[];
  /** V5.0 SiHua convention marker & Lunar-New-Year stem-branch */
  sihuaSchool?: 'quanshu' | 'zhongzhou';
  lunarYearGanZhi?: string;
  lunarBirthYear?: number;
  lateZiAdvanced?: boolean;
  isClockwiseDaXian?: boolean;
  /** V5.0 10-year DaXian cycles with DaXian stem SiHua */
  daxianCycles?: ZiWeiDaXianCycle[];
}

export interface ZiWeiTransitOverlayV35 {
  liunianGanZhi: string;
  liuyueGanZhi: string;
  liunianMingBranch: string;
  liunianMingNatalPalace: ZiWeiPalaceName;
  liunianMingStars: string[];
  annualSiHua: ZiWeiSiHuaHit[];
  monthlySiHua: ZiWeiSiHuaHit[];
  /** V4.0 opposite-palace Hua-Ji clashes (对宫化忌冲照, e.g. 迁移化忌冲命宫 / 夫妻化忌冲官禄) */
  oppositeJiClashes?: Array<{
    sourceLabel: string;
    star: string;
    fromPalace: ZiWeiPalaceName;
    impactedPalace: ZiWeiPalaceName;
    plainMeaning: string;
  }>;
  /** V5.0 active 10-year DaXian cycle & DaXian SiHua */
  activeDaXian?: ZiWeiDaXianCycle | null;
  daxianSiHua?: ZiWeiSiHuaHit[];
  /** V5.0 Natal × DaXian × Annual 3-layer palace resonance hits */
  stackedResonances?: ZiWeiStackedResonance[];
  /** V5.0 Lunar-New-Year (正月初一) annual GanZhi used by ZiWei (distinct from BaZi Lichun year) */
  ziweiLunarYearGanZhi?: string;
  summaryNarrative: string;
  classicalRef: string;
}

export interface WesternHouseTransitV35 {
  transitPlanetCn: string;
  transitZodiacCn: string;
  natalHouseNumber: number;
  natalHouseTitle: string;
  natalHouseArena: string;
  aspectSummary: string;
  dignityCn: string;
  narrative: string;
  classicalRef: string;
}

export interface SovereignHexagramV4 {
  branch: string;
  nameCn: string;
  unicode: string;
  yangLines: number;
  phaseLabel: string;
  turningNote: string;
}

export type XuanKongStarNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type XuanKongPalaceState = 'favorable_active' | 'balanced' | 'quiet_buffer';

export interface XuanKongPalaceCellV4 {
  palaceNumber: XuanKongStarNumber;
  /** CSS Grid 3x3 coordinates under traditional LuoShu orientation (South top, North bottom) */
  gridRow: 1 | 2 | 3;
  gridCol: 1 | 2 | 3;
  directionCn: string;
  trigramCn: string;
  element: WuXing;
  periodStar: XuanKongStarNumber;
  annualStar: XuanKongStarNumber;
  monthlyStar: XuanKongStarNumber;
  annualStarName: string;
  monthlyStarName: string;
  comboLabel: string | null;
  state: XuanKongPalaceState;
  stateTag: string;
  score: number;
  symbolicNote: string;
  actionNote: string;
  isTaiSui: boolean;
  isSuiPo: boolean;
  isSanSha: boolean;
  isPersonalKuaMatch: boolean;
}

export interface XuanKongOverlayV4 {
  periodNumber: XuanKongStarNumber;
  periodLabel: string;
  baziYear: number;
  liunianGanZhi: string;
  liuyueGanZhi: string;
  annualCenterStar: XuanKongStarNumber;
  monthlyCenterStar: XuanKongStarNumber;
  annualCenterStarName: string;
  monthlyCenterStarName: string;
  personalKuaNumber: 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
  personalKuaGroup: 'east_four' | 'west_four';
  personalKuaLabel: string;
  preferredPalaces: Array<{ directionCn: string; trigramCn: string; reason: string }>;
  quietPalaces: Array<{ directionCn: string; trigramCn: string; reason: string }>;
  quickGlanceLine: string;
  specialComboBadge: string | null;
  hemisphereNote: string;
  palaces: XuanKongPalaceCellV4[];
  classicalRef: string;
}

export type FocusDomainId =
  | 'career'
  | 'wealth'
  | 'relationships'
  | 'wellbeing'
  | 'space_mobility'
  | 'mindset_breakthrough';

export type DisciplineChannelId = 'bazi' | 'ziwei' | 'astro' | 'xuankong' | 'bagua';
export type TraditionAxisId = 'east_destiny' | 'east_spacetime' | 'west_astro';
export type VotePolarityV4 = 'catalytic_flow' | 'tension_calibration';
export type ConvergenceStateV4 = 'catalytic_flow' | 'tension_calibration' | 'dialectic_turning';

export interface ConvergenceVoteV4 {
  channel: DisciplineChannelId;
  channelCn: string;
  traditionAxis: TraditionAxisId;
  domain: FocusDomainId;
  polarity: VotePolarityV4;
  strength: number;
  weight: number;
  badgeText: string;
  evidenceBrief: string;
}

export interface ConvergenceFocusV4 {
  domain: FocusDomainId;
  domainCn: string;
  state: ConvergenceStateV4;
  stateLabel: string;
  score: number;
  channelCount: number;
  natalChannelCount: number;
  activeChannels: DisciplineChannelId[];
  votes: ConvergenceVoteV4[];
  headline: string;
  oneLineTakeaway: string;
}

export interface ConvergenceProofLineV4 {
  channel: DisciplineChannelId;
  channelCn: string;
  polarity: VotePolarityV4;
  badgeText: string;
  plainTakeaway: string;
}

export interface ConvergenceOverlapClusterV4 {
  rank: number;
  tier: 'core_consensus' | 'echo_overlap';
  tierLabel: string;
  domain: FocusDomainId;
  domainCn: string;
  state: ConvergenceStateV4;
  stateLabel: string;
  channelCount: number;
  natalChannelCount: number;
  score: number;
  /** Plain-language synthesis of the core common point shared by all participating disciplines */
  sharedCoreSummary: string;
  /** Compact 1-line side-by-side proof per discipline */
  proofLines: ConvergenceProofLineV4[];
}

export interface MultiDisciplineConvergenceV4 {
  hasHighConvergence: boolean;
  primaryFocus: ConvergenceFocusV4 | null;
  secondaryFocus: ConvergenceFocusV4 | null;
  dispersedNote: string;
  dayMasterBaselineLabel: string;
  domainScores: Record<FocusDomainId, number>;
  /** V4.1: All cross-discipline overlap clusters (core 3+ consensus & 2-discipline natal-backed echoes), ranked */
  overlapClusters?: ConvergenceOverlapClusterV4[];
  /** V4.1: Single-paragraph executive consensus synthesizing all overlapping core points across the 5 disciplines */
  unifiedConsensusSummary?: string;
}

export interface MultiDisciplineSynthesisV35 {
  /** Cohesive, non-templated expert narrative explaining how the chart runs in this spacetime */
  runningPanorama: string;
  /** Short 1-line classical resonance badge summarizing all disciplines */
  fourDisciplineTagline: string;
  baziDynamics: BaZiPeriodDynamicsV35;
  ziweiOverlay: ZiWeiTransitOverlayV35;
  westernOverlay: WesternHouseTransitV35;
  baguaSummary: {
    trigram: LaterHeavenBaguaId;
    postureLabel: string;
    seasonalNote: string;
    classicalImage: string;
    /** V4.0 Jing Fang Twelve Sovereign Hexagrams (十二消息卦进退气) */
    sovereignHexagram?: SovereignHexagramV4;
  };
  /** V4.0 Period-9 XuanKong Flying Star Space-Time Layer */
  xuankongOverlay?: XuanKongOverlayV4;
  /** V4.0 Multi-Discipline Convergence Focus (High-Convergence Spotlight) */
  convergence?: MultiDisciplineConvergenceV4;
}

/* ============================================================================
 * V4.2 ACT 2 NATAL BASIC PROFILE (8-DIMENSION PERSONAL ENERGY PORTRAIT)
 * ============================================================================ */

export type NatalDimensionId =
  | 'wealth'
  | 'vitality'
  | 'emotion'
  | 'logic'
  | 'talent'
  | 'career'
  | 'social'
  | 'resilience';

export interface NatalIdentityCardV4 {
  dayMasterLabel: string;
  strengthAndClimateLabel: string;
  ziweiCoreLabel: string;
  westernBigThreeLabel: string;
  personalKuaLabel: string;
  birthTrigramLabel: string;
  oneLineEssence: string;
}

export interface NatalEnergyDimensionV4 {
  id: NatalDimensionId;
  titleCn: string;
  icon: string;
  /** Deterministic calibrated score [30, 95] reflecting native emphasis & balanceNeed alignment */
  score: number;
  tierLabel: '原生高能长板' | '稳健均衡底盘' | '敏锐蓄能区';
  accentHex: string;
  /** Short vivid personality/capability archetype (e.g. 专业深耕 · 稳健聚财) */
  styleArchetype: string;
  /** Immediate 1-2 sentence core readout shown directly on the card */
  oneLineReadout: string;
  /** Compact East-West classical proof tags */
  classicalAnchors: string[];
  /** Actionable leverage guidance shown on card expand ([行动参考]) */
  leverageAdvice: string;
  /** Non-fatalistic blindspot / calibration reminder shown on card expand ([行动参考]) */
  blindspotWatch: string;
}

export interface PersonalNatalProfileV4 {
  identity: NatalIdentityCardV4;
  dimensions: NatalEnergyDimensionV4[];
  topStrengthIds: NatalDimensionId[];
  growthFocusId: NatalDimensionId;
  /** V5.0 diagnosed real natal structural tensions (e.g. 伤官见官 / 枭神夺食 / 官杀混杂 / 阳刃逢冲 / 比劫夺财) */
  natalConflicts?: string[];
  tag: '[符号隐喻]';
  classicalRef: string;
}

/* ============================================================================
 * V5.2 LIFELONG CURVE (0–85 YEARS MACRO WAVEFORM & YEAR DRILL-DOWN)
 * ============================================================================ */

export type LifelongStance = 'opportunity' | 'breakthrough' | 'caution';
export type LifelongAgeStage = 'child_nurturing' | 'youth_study' | 'adult';

export type LifelongMilestoneKind =
  | 'suiyun_binglin'
  | 'tianke_dichong'
  | 'tianhe_dihe'
  | 'sanxing'
  | 'sanhe_sanhui'
  | 'branch_clash'
  | 'dayun_shift'
  | 'pattern_breaker'
  | 'ziwei_double_lu'
  | 'ziwei_double_ji'
  | 'ziwei_lu_ji_clash'
  | 'saturn_return'
  | 'saturn_hard'
  | 'jupiter_return'
  | 'uranus_opposition'
  | 'outer_transit';

export interface LifelongMilestoneTag {
  kind: LifelongMilestoneKind;
  source: 'bazi' | 'ziwei' | 'astro';
  polarity: 'positive' | 'tension' | 'turning';
  proLabel: string;
  plainLabel: string;
  detailCn: string;
}

export interface LifelongYearNode {
  /** Completed age in [0..85] */
  age: number;
  /** Nominal Chinese age (虚岁 = age + 1, in [1..86]) */
  nominalAge: number;
  /** BaZi / calendar year (birthBaziYear + age) */
  calendarYear: number;
  /** Age-appropriate communication tier */
  ageStage: LifelongAgeStage;
  /** Annual Liunian GanZhi (O(1) sexagenary lookup) */
  liunianGanZhi: string;
  liunianStem: string;
  liunianBranch: string;
  /** Active 10-year BaZi DaYun GanZhi (null before first DaYun starts) */
  dayunGanZhi: string | null;
  dayunIndex: number | null;
  isDaYunTransitionYear: boolean;
  /** Active 10-year ZiWei DaXian GanZhi */
  daxianGanZhi: string | null;
  daxianPalaceName: ZiWeiPalaceName | null;
  /** Final S-curve calibrated macroscopic score in [28, 92] */
  score: number;
  /** Macro 3-tier stance */
  stance: LifelongStance;
  /** Transparent 3-pillar raw contributions */
  baziRaw: number;
  ziweiRaw: number;
  astroRaw: number;
  /** Dialectical tension accumulated across clashes, Lu-Ji conflicts, and hard transits */
  dialecticTension: number;
  /** True when a severe pattern-breaking DaYun or TianKeDiChong hits */
  hasSevereBreakerHit: boolean;
  /** True on borderline quasi-follow counter-DaYun (假从格双轨转折) */
  isDualTrackTurning: boolean;
  /** Key eastern & western milestones for this year */
  milestones: LifelongMilestoneTag[];
  /** Everyday zero-jargon 1-sentence annual readout (age-appropriate & taboo-scrubbed) */
  plainOneLine: string;
  /** Concise pro-mode summary citing DaYun × Liunian × DaXian × slow planets */
  proOneLine: string;
}

export interface LifelongDaYunBand {
  index: number;
  ganZhi: string;
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  affinityScore: number;
  stance: LifelongStance;
  isPatternBreaker: boolean;
}

export interface LifelongDaXianBand {
  index: number;
  ganZhi: string;
  natalPalaceName: ZiWeiPalaceName;
  startAge: number;
  endAge: number;
  qualityScore: number;
}

export interface LifelongBandHighlight {
  id: string;
  kind: 'golden' | 'turning';
  startAge: number;
  endAge: number;
  startYear: number;
  endYear: number;
  peakAge: number;
  peakYear: number;
  peakScore: number;
  plainTitle: string;
  plainSummary: string;
  proLabel: string;
}

export interface LifelongReconciliationResult {
  calendarYear: number;
  macroStance: LifelongStance;
  reconciledStance: LifelongStance;
  wasAdjusted: boolean;
  microOpportunityCount: number;
  microBreakthroughCount: number;
  microCautionCount: number;
  reconciliationNotePlain: string | null;
  reconciliationNotePro: string | null;
}

export interface LifelongCurvePayloadV52 {
  birthBaziYear: number;
  birthCivilYear: number;
  /** Fixed 86 annual nodes covering age 0..85 (nominal age 1..86) */
  nodes: LifelongYearNode[];
  /** 10-year BaZi DaYun ribbon bands clipped to [0..85] */
  dayunBands: LifelongDaYunBand[];
  /** 10-year ZiWei DaXian ribbon bands clipped to [0..85] */
  daxianBands: LifelongDaXianBand[];
  /** 2–3 golden rising spans for Simple Mode quick pills & shading */
  goldenBands: LifelongBandHighlight[];
  /** 1–2 turning/calibration spans for Simple Mode quick pills & shading */
  turningBands: LifelongBandHighlight[];
  /** Age index [0..85] matching currentYear, or null if out of [0..85] */
  currentAgeIndex: number | null;
  /** Default focused age index when no explicit year has been clicked */
  defaultFocusAgeIndex: number;
  /** Real wall-clock computation duration in milliseconds */
  computeDurationMs: number;
}
