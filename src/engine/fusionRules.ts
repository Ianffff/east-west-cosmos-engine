import knowledgeDict from '../data/knowledgeDict.json';
import { computeBaZiAndQuantification, resolveSanyuanJiuyunForYear } from './bazi';
import {
  SCHEMA_VERSION,
  type BaZiChart,
  type ClassicalSevenBodyId,
  type DignityStatus,
  type EastWestWheelAlignment,
  type GeocentricBodyId,
  type MetaphysicsFusionPayload,
  type OuterPlanetId,
  type PhysicalAstroPayload,
  type QiZhengEntry,
  type WesternElement,
  type WesternModality,
  type WholeSignHouseEntry,
  type WuXing,
  type ZodiacSignId,
} from '../../types/cosmos.schema';

// ============================================================================
// Constants & Lookup Helpers (Zero Astronomical Recalculation)
// ============================================================================

const CLASSICAL_SEVEN_BODIES: readonly ClassicalSevenBodyId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
] as const;

const OUTER_PLANETS: readonly OuterPlanetId[] = ['Uranus', 'Neptune', 'Pluto'] as const;

const ALL_GEOCENTRIC_BODIES: readonly GeocentricBodyId[] = [
  ...CLASSICAL_SEVEN_BODIES,
  ...OUTER_PLANETS,
] as const;

interface ZodiacSectorDictEntry {
  sectorIndex: number;
  zodiacId: ZodiacSignId;
  zodiacCn: string;
  startLonDeg: number;
  endLonDeg: number;
  westernElement: WesternElement;
  westernElementCn: string;
  westernModality: WesternModality;
  westernModalityCn: string;
  principalSolarTermCn: string;
  earthlyBranch: string;
  laterHeavenBagua: string;
  seasonalWuXing: WuXing;
  dimensionComplementNote: string;
}

interface SolarTerm24Entry {
  index: number;
  longitudeDeg: number;
  nameCn: string;
  nameEn: string;
  kind: 'qi' | 'jie';
  zodiacId: ZodiacSignId;
  earthlyBranch: string;
  seasonalWuXing: WuXing;
  seasonalWuXingCn: string;
  laterHeavenBagua: string;
  seasonQuarter: string;
}

const TROPIC_LATITUDE_DEG = 23.4367;
/**
 * Circular angular tolerance (~±30 min of solar motion) around exact 15° Jie boundaries
 * (15°, 45°, ..., 345°) where BaZi's month branch is the sole Layer 2 authority per SSOT v1.0.2 (G1-R03).
 */
const JIE_BOUNDARY_WINDOW_DEG = 0.02;
const ZODIAC_SECTORS = knowledgeDict.zodiacSectors as readonly ZodiacSectorDictEntry[];
const SOLAR_TERMS_24 = knowledgeDict.solarTerms24 as readonly SolarTerm24Entry[];

function normalizeLonDeg(deg: number): number {
  if (!Number.isFinite(deg)) {
    throw new Error(`Expected finite ecliptic longitude in degrees, received: ${String(deg)}`);
  }
  const mod = ((deg % 360) + 360) % 360;
  return mod === 360 || Object.is(mod, -0) ? 0 : mod;
}

function angularDistanceDeg(lon1Deg: number, lon2Deg: number): number {
  const signed = ((lon1Deg - lon2Deg + 540) % 360) - 180;
  return Math.abs(signed);
}

/**
 * Formats an angle in [0, 360) to `decimals` places without emitting "360.00..." near North/0°.
 */
function formatAngleDeg(deg: number, decimals = 2): string {
  const normalized = normalizeLonDeg(deg);
  const factor = 10 ** decimals;
  const rounded = Math.round(normalized * factor) / factor;
  const wrapped = rounded >= 360 || Object.is(rounded, -0) ? 0 : rounded;
  return wrapped.toFixed(decimals);
}

/**
 * Resolves the active 24-solar-term entry for sunLon, enforcing SSOT v1.0.2 single-authority
 * reconciliation with `baziMonthBranch` inside the ±0.02° critical Jie boundary band (G1-R03).
 */
function resolveAuthoritativeSolarTerm(
  sunLon: number,
  baziMonthBranch: string
): {
  termEntry: SolarTerm24Entry;
  alignedFromCriticalJie: boolean;
  criticalJieName: string | null;
  criticalJieLonDeg: number | null;
} {
  const geoIndex = Math.floor(sunLon / 15) % 24;
  const geoTermEntry = SOLAR_TERMS_24[geoIndex];
  if (!geoTermEntry) {
    throw new Error(`Missing solarTerms24 entry for index ${geoIndex}`);
  }

  // Find the nearest odd-indexed (15°, 45°, ..., 345°) Jie boundary
  let nearestJieIdx = 1;
  let minJieDistDeg = Infinity;
  for (let idx = 1; idx < 24; idx += 2) {
    const entry = SOLAR_TERMS_24[idx];
    if (!entry) continue;
    const dist = angularDistanceDeg(sunLon, entry.longitudeDeg);
    if (dist < minJieDistDeg) {
      minJieDistDeg = dist;
      nearestJieIdx = idx;
    }
  }

  if (minJieDistDeg <= JIE_BOUNDARY_WINDOW_DEG && geoTermEntry.earthlyBranch !== baziMonthBranch) {
    const jieTerm = SOLAR_TERMS_24[nearestJieIdx]!;
    const prevTerm = SOLAR_TERMS_24[(nearestJieIdx + 23) % 24]!;
    if (baziMonthBranch === prevTerm.earthlyBranch) {
      return {
        termEntry: prevTerm,
        alignedFromCriticalJie: true,
        criticalJieName: jieTerm.nameCn,
        criticalJieLonDeg: jieTerm.longitudeDeg,
      };
    }
    if (baziMonthBranch === jieTerm.earthlyBranch) {
      return {
        termEntry: jieTerm,
        alignedFromCriticalJie: true,
        criticalJieName: jieTerm.nameCn,
        criticalJieLonDeg: jieTerm.longitudeDeg,
      };
    }
  }

  return {
    termEntry: geoTermEntry,
    alignedFromCriticalJie: false,
    criticalJieName: null,
    criticalJieLonDeg: null,
  };
}

function getSectorIndex(lonDeg: number): number {
  const normalized = normalizeLonDeg(lonDeg);
  return Math.floor(normalized / 30) % 12;
}

function getSectorByIndex(index: number): ZodiacSectorDictEntry {
  const safeIndex = ((index % 12) + 12) % 12;
  const entry = ZODIAC_SECTORS[safeIndex];
  if (!entry) {
    throw new Error(`Missing zodiac sector entry for index ${safeIndex}`);
  }
  return entry;
}

function getSectorByLon(lonDeg: number): ZodiacSectorDictEntry {
  return getSectorByIndex(getSectorIndex(lonDeg));
}

function resolveDignity(body: ClassicalSevenBodyId, zodiacId: ZodiacSignId): DignityStatus {
  const table = knowledgeDict.classicalDignities[body];
  if (table.domicile.includes(zodiacId)) return 'domicile';
  if (table.exaltation.includes(zodiacId)) return 'exaltation';
  if (table.detriment.includes(zodiacId)) return 'detriment';
  if (table.fall.includes(zodiacId)) return 'fall';
  return 'peregrine';
}

function resolveJupiterSaturnEra(referenceUtcIso: string): {
  element: WesternElement;
  label: string;
  rangeYears: [number, number];
} {
  const refMs = Date.parse(referenceUtcIso);
  for (const era of knowledgeDict.jupiterSaturnEras) {
    const startMs = Date.parse(era.startUtcIso);
    const endMs = Date.parse(era.endUtcIso);
    if (!Number.isNaN(refMs) && refMs >= startMs && refMs < endMs) {
      return {
        element: era.element as WesternElement,
        label: era.label,
        rangeYears: [era.rangeYears[0]!, era.rangeYears[1]!],
      };
    }
  }

  // Fallback by year for historical or far-future dates
  const year = !Number.isNaN(refMs) ? new Date(refMs).getUTCFullYear() : 2024;
  if (year >= 2020 && year <= 2199) {
    return {
      element: 'air',
      label: '风象时代（木土大合风象周期）',
      rangeYears: [2020, 2199],
    };
  }
  if (year >= 1802 && year < 2020) {
    return {
      element: 'earth',
      label: '土象时代（木土大合土象周期）',
      rangeYears: [1802, 2020],
    };
  }
  const cycleIndex = (((Math.floor((year - 1603) / 200) % 4) + 4) % 4);
  const elements: readonly WesternElement[] = ['fire', 'earth', 'air', 'water'] as const;
  const labels = [
    '火象时代（木土大合火象周期）',
    '土象时代（木土大合土象周期）',
    '风象时代（木土大合风象周期）',
    '水象时代（木土大合水象周期）',
  ] as const;
  const startYear = 1603 + Math.floor((year - 1603) / 200) * 200;
  return {
    element: elements[cycleIndex]!,
    label: labels[cycleIndex]!,
    rangeYears: [startYear, startYear + 199],
  };
}

// ============================================================================
// Public Export 1: East-West Wheel Alignment (Whole Sign + QiZheng SiYu + Era)
// ============================================================================

export function computeEastWestWheelAlignment(
  physical: PhysicalAstroPayload,
  bazi: BaZiChart
): EastWestWheelAlignment {
  // 1. Sun Alignment: separates 30° tropical zodiac sector anchor from 15° Jie-switched active month (G1-03 / G1-R03)
  const sunLon = normalizeLonDeg(physical.geocentric.Sun.apparentEclipticLongitudeDeg);
  const sunLonText = formatAngleDeg(sunLon, 2);
  const sunLonPreciseText = formatAngleDeg(sunLon, 4);
  const sunSectorIndex = getSectorIndex(sunLon);
  const sunSector = getSectorByIndex(sunSectorIndex);
  const {
    termEntry: solarTermEntry,
    alignedFromCriticalJie,
    criticalJieName,
    criticalJieLonDeg,
  } = resolveAuthoritativeSolarTerm(sunLon, bazi.pillars.month.branch);

  const activeBranch = solarTermEntry.earthlyBranch;
  const activeSeasonalWuXing = solarTermEntry.seasonalWuXing;
  const activeBagua = solarTermEntry.laterHeavenBagua;
  const isCrossedJieWithinSign = solarTermEntry.kind === 'jie';
  const sectorAnchorDesc = `起点 ${sunSector.startLonDeg}° 锚定中气「${sunSector.principalSolarTermCn}」`;
  const dimensionComplementNote = alignedFromCriticalJie
    ? `太阳黄经 ${sunLonPreciseText}° 处于 ${criticalJieLonDeg}°「${criticalJieName}」精确交节秒级临界带（星座仍属${sunSector.zodiacCn}，西方${sunSector.westernElementCn}${sunSector.westernModalityCn}星座，${sectorAnchorDesc}）。因星历视黄经与历法交节表存在数秒跨源差异，按 Layer 2 唯一权威口径已同步对齐至八字月令：活跃月令为${activeBranch}月（当前节气段「${solarTermEntry.nameCn}」，${solarTermEntry.seasonalWuXingCn}，后天八卦${activeBagua}）。西方星座与东方交节五行维度互补、绝不画等号。`
    : isCrossedJieWithinSign
      ? `太阳黄经 ${sunLonText}° 仍属${sunSector.zodiacCn}（西方${sunSector.westernElementCn}${sunSector.westernModalityCn}星座，${sectorAnchorDesc}），但已越过 ${solarTermEntry.longitudeDeg}°「${solarTermEntry.nameCn}」交节边界，东方活跃月令已切换为${activeBranch}月（${solarTermEntry.seasonalWuXingCn}，后天八卦${activeBagua}）。西方星座按中气起算、东方月令按十二节切换，起算边界相错 15° 且心理象性与气候五行维度互补、绝不画等号。`
      : `太阳黄经 ${sunLonText}° 位于${sunSector.zodiacCn}前半段（西方${sunSector.westernElementCn}${sunSector.westernModalityCn}星座，${sectorAnchorDesc}），当前处于「${solarTermEntry.nameCn}」节气段，东方活跃交节月令为${activeBranch}月（${solarTermEntry.seasonalWuXingCn}，后天八卦${activeBagua}）。${sunSector.dimensionComplementNote}`;

  const sunAlignment: EastWestWheelAlignment['sunAlignment'] = {
    sectorIndex: sunSector.sectorIndex,
    zodiacId: sunSector.zodiacId,
    zodiacCn: sunSector.zodiacCn,
    westernElement: sunSector.westernElement,
    westernModality: sunSector.westernModality,
    solarTermCn: solarTermEntry.nameCn,
    earthlyBranch: activeBranch,
    laterHeavenBagua: activeBagua,
    seasonalWuXing: activeSeasonalWuXing,
    dimensionComplementNote,
  };

  // 2. Hemisphere-Aware Compass Cardinal Orientation (symbolic flip convention; tropical-safe per G1-04)
  const isSouthernFlip = physical.horizon.hemisphere === 'southern';
  const isSouthernTropic = isSouthernFlip && physical.input.latitude >= -TROPIC_LATITUDE_DEG;
  const compassOrientation: EastWestWheelAlignment['compassOrientation'] = isSouthernFlip
    ? {
        topLabel: isSouthernTropic
          ? '正北 · 坎卦 · 天顶 (MC · 南半球符号翻转布局；热带正午太阳方位随赤纬在南北间切换)'
          : '正北 · 坎卦 · 天顶 (MC · 南半球符号翻转布局)',
        bottomLabel: '正南 · 离卦 · 天底 (IC · 南半球符号翻转布局)',
        leftLabel: '正东 · 震卦 · 上升 (ASC)',
        rightLabel: '正西 · 兑卦 · 下降 (DSC)',
        isSouthernFlip: true,
      }
    : {
        topLabel: '正南 · 离卦 · 天顶 (MC · 北半球符号布局)',
        bottomLabel: '正北 · 坎卦 · 天底 (IC)',
        leftLabel: '正东 · 震卦 · 上升 (ASC)',
        rightLabel: '正西 · 兑卦 · 下降 (DSC)',
        isSouthernFlip: false,
      };

  // 3. Whole Sign 12 Houses (100% mathematically stable even inside polar circles)
  const ascLon = normalizeLonDeg(physical.horizon.ascendantLonDeg);
  const ascSectorIndex = getSectorIndex(ascLon);

  const bodiesBySector: GeocentricBodyId[][] = Array.from({ length: 12 }, () => []);
  for (const body of ALL_GEOCENTRIC_BODIES) {
    const lon = normalizeLonDeg(physical.geocentric[body].apparentEclipticLongitudeDeg);
    const secIdx = getSectorIndex(lon);
    bodiesBySector[secIdx]!.push(body);
  }

  const wholeSignHouses: WholeSignHouseEntry[] = [];
  for (let i = 0; i < 12; i++) {
    const sectorIdx = (ascSectorIndex + i) % 12;
    const sector = getSectorByIndex(sectorIdx);
    const palace = knowledgeDict.easternPalaces[i];
    if (!palace) {
      throw new Error(`Missing eastern palace entry for house index ${i}`);
    }

    wholeSignHouses.push({
      houseNumber: i + 1,
      zodiacId: sector.zodiacId,
      zodiacCn: sector.zodiacCn,
      westernElement: sector.westernElement,
      easternPalaceName: palace.nameCn,
      earthlyBranch: sector.earthlyBranch,
      startLonDeg: sector.startLonDeg,
      endLonDeg: sector.endLonDeg,
      bodiesInHouse: [...bodiesBySector[sectorIdx]!],
    });
  }

  // 4. Seven Governors (七政) & Four Remainders (四余) + Classical Dignities
  const qizheng: QiZhengEntry[] = CLASSICAL_SEVEN_BODIES.map((body) => {
    const state = physical.geocentric[body];
    const lon = normalizeLonDeg(state.apparentEclipticLongitudeDeg);
    const sectorIdx = getSectorIndex(lon);
    const sector = getSectorByIndex(sectorIdx);
    const houseNumber = ((sectorIdx - ascSectorIndex + 12) % 12) + 1;
    const dignity = resolveDignity(body, sector.zodiacId);
    const dignityCn = knowledgeDict.dignityLabels[dignity];
    const dictMeta = knowledgeDict.qizhengSiyu.qizheng[body];

    return {
      body,
      easternName: dictMeta.easternName,
      wuXing: dictMeta.wuXing as WuXing | 'yang_luminary' | 'yin_luminary',
      zodiacId: sector.zodiacId,
      zodiacCn: sector.zodiacCn,
      dignity,
      dignityCn,
      houseNumber,
      apparentLongitudeDeg: lon,
      isRetrograde: state.isRetrograde,
    };
  });

  const luohouLon = normalizeLonDeg(physical.lunarAux.meanNorthNodeLonDeg);
  const jiduLon = normalizeLonDeg(physical.lunarAux.meanSouthNodeLonDeg);
  const yuebeiLon = normalizeLonDeg(physical.lunarAux.lunarApogeeLonDeg);

  const sevenGovernorsAndFourRemainders: EastWestWheelAlignment['sevenGovernorsAndFourRemainders'] = {
    qizheng,
    siyu: {
      luohou: {
        name: '罗睺',
        astronomicalBasis: 'Lunar North Node',
        longitudeDeg: luohouLon,
        zodiacId: getSectorByLon(luohouLon).zodiacId,
      },
      jidu: {
        name: '计都',
        astronomicalBasis: 'Lunar South Node',
        longitudeDeg: jiduLon,
        zodiacId: getSectorByLon(jiduLon).zodiacId,
      },
      yuebei: {
        name: '月孛',
        astronomicalBasis: 'Mean Lunar Apogee',
        longitudeDeg: yuebeiLon,
        zodiacId: getSectorByLon(yuebeiLon).zodiacId,
      },
      ziqi: {
        name: '紫炁',
        astronomicalBasis: 'Classical virtual 28-year cycle (non-physical marker)',
        note: knowledgeDict.qizhengSiyu.siyu.ziqi.note,
      },
    },
  };

  // 5. Macro Era Context (Sanyuan Jiuyun, Jupiter-Saturn Era, Outer Planets non-WuXing layer)
  const birthPeriodNumber = bazi.currentTimeline.sanyuanJiuyun.birthYun;
  const birthPeriodEntry =
    knowledgeDict.sanyuanJiuyun.periods[birthPeriodNumber - 1] ??
    knowledgeDict.sanyuanJiuyun.periods[0]!;
  const currentSanyuan = resolveSanyuanJiuyunForYear(bazi.currentTimeline.liunian.year);

  const jupiterSaturnEra = resolveJupiterSaturnEra(bazi.currentTimeline.referenceUtcIso);

  const outerPlanetsEraLayer: EastWestWheelAlignment['macroEraContext']['outerPlanetsEraLayer'] =
    OUTER_PLANETS.map((body) => {
      const state = physical.geocentric[body];
      const lon = normalizeLonDeg(state.apparentEclipticLongitudeDeg);
      const sector = getSectorByLon(lon);
      const meta = knowledgeDict.outerPlanetsBackdrop.bodies[body];

      return {
        body,
        zodiacId: sector.zodiacId,
        zodiacCn: sector.zodiacCn,
        apparentLongitudeDeg: lon,
        wuXingAssigned: false as const,
        eraNote: `${meta.nameCn}落于${sector.zodiacCn}（${formatAngleDeg(lon, 2)}°）：${meta.eraNote}`,
      };
    });

  return {
    sunAlignment,
    compassOrientation,
    wholeSignHouses,
    sevenGovernorsAndFourRemainders,
    macroEraContext: {
      sanyuanJiuyun: {
        birthPeriodNumber,
        birthLabel: birthPeriodEntry.label,
        currentPeriodNumber: currentSanyuan.periodNumber,
        currentLabel: currentSanyuan.label,
        currentRangeYears: currentSanyuan.rangeYears,
      },
      jupiterSaturnEra,
      outerPlanetsEraLayer,
    },
  };
}

// ============================================================================
// Public Export 2: Complete Layer 2 Metaphysics Fusion Payload
// ============================================================================

export function computeMetaphysicsFusionPayload(
  physical: PhysicalAstroPayload,
  referenceUtcIso?: string
): MetaphysicsFusionPayload {
  const baziResult = computeBaZiAndQuantification(physical, referenceUtcIso);
  const wheelAlignment = computeEastWestWheelAlignment(physical, baziResult.bazi);

  return {
    layer: 'layer2_symbolic',
    schemaVersion: SCHEMA_VERSION,
    ...baziResult,
    wheelAlignment,
  };
}
