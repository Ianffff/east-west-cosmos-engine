// @ts-expect-error lunar-javascript does not ship TypeScript declarations
import { Solar as RawSolar } from 'lunar-javascript';
import knowledgeDict from '../data/knowledgeDict.json';
import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiPillar,
  BaZiQuantificationResult,
  BaZiSpecialPatternInfo,
  BaZiTiaoHouReference,
  DaYunCycle,
  DayMasterStrength,
  FiveElementQuantification,
  FivePlanetId,
  HemisphereWarning,
  HiddenStemEntry,
  PhysicalAstroPayload,
  PlanetResonanceProfile,
  SeasonalClimate,
  WuXing,
  ZiHourSect,
} from '../../types/cosmos.schema';

// ============================================================================
// Minimal Typed Facade for lunar-javascript (zero `any` leaks)
// ============================================================================

interface LunarSolar {
  getYear(): number;
  getMonth(): number;
  getDay(): number;
  getHour(): number;
  getMinute(): number;
  getSecond(): number;
  toYmdHms(): string;
  nextYear(years: number): LunarSolar;
  getLunar(): LunarInstance;
}

interface LunarJieQi {
  getName(): string;
  getSolar(): LunarSolar;
}

interface LunarDaYun {
  getIndex(): number;
  getGanZhi(): string;
  getStartAge(): number;
  getEndAge(): number;
  getStartYear(): number;
  getEndYear(): number;
}

interface LunarYun {
  isForward(): boolean;
  getStartYear(): number;
  getStartMonth(): number;
  getStartDay(): number;
  getStartHour(): number;
  getStartSolar(): LunarSolar;
  getDaYun(n?: number): LunarDaYun[];
}

interface LunarEightChar {
  setSect(sect: number): void;
  getSect(): number;
  getYear(): string;
  getYearGan(): string;
  getYearZhi(): string;
  getMonth(): string;
  getMonthGan(): string;
  getMonthZhi(): string;
  getDay(): string;
  getDayGan(): string;
  getDayZhi(): string;
  getTime(): string;
  getTimeGan(): string;
  getTimeZhi(): string;
  getYun(gender: number, sect?: number): LunarYun;
}

interface LunarInstance {
  getEightChar(): LunarEightChar;
  getPrevJie(wholeDay?: boolean): LunarJieQi;
  getNextJie(wholeDay?: boolean): LunarJieQi;
}

interface SolarStatic {
  fromYmdHms(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number
  ): LunarSolar;
}

const Solar = RawSolar as SolarStatic;

// ============================================================================
// Classical ZiPing Reference Tables
// ============================================================================

const WUXING_LIST: readonly WuXing[] = ['wood', 'fire', 'earth', 'metal', 'water'] as const;
const TROPIC_LATITUDE_DEG = 23.4367;

const STEM_ELEMENT: Record<string, WuXing> = {
  甲: 'wood',
  乙: 'wood',
  丙: 'fire',
  丁: 'fire',
  戊: 'earth',
  己: 'earth',
  庚: 'metal',
  辛: 'metal',
  壬: 'water',
  癸: 'water',
};

const STEM_YINYANG: Record<string, 'yang' | 'yin'> = {
  甲: 'yang',
  乙: 'yin',
  丙: 'yang',
  丁: 'yin',
  戊: 'yang',
  己: 'yin',
  庚: 'yang',
  辛: 'yin',
  壬: 'yang',
  癸: 'yin',
};

const BRANCH_ELEMENT: Record<string, WuXing> = {
  子: 'water',
  丑: 'earth',
  寅: 'wood',
  卯: 'wood',
  辰: 'earth',
  巳: 'fire',
  午: 'fire',
  未: 'earth',
  申: 'metal',
  酉: 'metal',
  戌: 'earth',
  亥: 'water',
};

/**
 * Standard Hidden Stems (十二地支藏干) with main / middle / residual ratios summing to 1.0.
 */
const HIDDEN_STEMS_TABLE: Record<string, readonly HiddenStemEntry[]> = {
  子: [{ stem: '癸', element: 'water', role: 'main', weightRatio: 1.0 }],
  丑: [
    { stem: '己', element: 'earth', role: 'main', weightRatio: 0.6 },
    { stem: '癸', element: 'water', role: 'middle', weightRatio: 0.3 },
    { stem: '辛', element: 'metal', role: 'residual', weightRatio: 0.1 },
  ],
  寅: [
    { stem: '甲', element: 'wood', role: 'main', weightRatio: 0.6 },
    { stem: '丙', element: 'fire', role: 'middle', weightRatio: 0.3 },
    { stem: '戊', element: 'earth', role: 'residual', weightRatio: 0.1 },
  ],
  卯: [{ stem: '乙', element: 'wood', role: 'main', weightRatio: 1.0 }],
  辰: [
    { stem: '戊', element: 'earth', role: 'main', weightRatio: 0.6 },
    { stem: '乙', element: 'wood', role: 'middle', weightRatio: 0.3 },
    { stem: '癸', element: 'water', role: 'residual', weightRatio: 0.1 },
  ],
  巳: [
    { stem: '丙', element: 'fire', role: 'main', weightRatio: 0.6 },
    { stem: '庚', element: 'metal', role: 'middle', weightRatio: 0.3 },
    { stem: '戊', element: 'earth', role: 'residual', weightRatio: 0.1 },
  ],
  午: [
    { stem: '丁', element: 'fire', role: 'main', weightRatio: 0.7 },
    { stem: '己', element: 'earth', role: 'middle', weightRatio: 0.3 },
  ],
  未: [
    { stem: '己', element: 'earth', role: 'main', weightRatio: 0.6 },
    { stem: '丁', element: 'fire', role: 'middle', weightRatio: 0.3 },
    { stem: '乙', element: 'wood', role: 'residual', weightRatio: 0.1 },
  ],
  申: [
    { stem: '庚', element: 'metal', role: 'main', weightRatio: 0.6 },
    { stem: '壬', element: 'water', role: 'middle', weightRatio: 0.3 },
    { stem: '戊', element: 'earth', role: 'residual', weightRatio: 0.1 },
  ],
  酉: [{ stem: '辛', element: 'metal', role: 'main', weightRatio: 1.0 }],
  戌: [
    { stem: '戊', element: 'earth', role: 'main', weightRatio: 0.6 },
    { stem: '辛', element: 'metal', role: 'middle', weightRatio: 0.3 },
    { stem: '丁', element: 'fire', role: 'residual', weightRatio: 0.1 },
  ],
  亥: [
    { stem: '壬', element: 'water', role: 'main', weightRatio: 0.7 },
    { stem: '甲', element: 'wood', role: 'middle', weightRatio: 0.3 },
  ],
};

const SEASONAL_EARTH_BRANCHES = new Set<string>(['辰', '未', '戌', '丑']);

/**
 * Layer 3 Seasonal Multipliers:
 * - Non-earth months (四正/四生): 旺 1.50 / 相 1.25 / 休 0.90 / 囚 0.70 / 死 0.50
 * - Seasonal Earth months (辰未戌丑): smooth seasonal transition preventing Earth inflation
 */
const SEASONAL_STRENGTH_TABLE: Record<string, Record<WuXing, number>> = {
  寅: { wood: 1.5, fire: 1.25, water: 0.9, metal: 0.7, earth: 0.5 },
  卯: { wood: 1.5, fire: 1.25, water: 0.9, metal: 0.7, earth: 0.5 },
  巳: { fire: 1.5, earth: 1.25, wood: 0.9, water: 0.7, metal: 0.5 },
  午: { fire: 1.5, earth: 1.25, wood: 0.9, water: 0.7, metal: 0.5 },
  申: { metal: 1.5, water: 1.25, earth: 0.9, fire: 0.7, wood: 0.5 },
  酉: { metal: 1.5, water: 1.25, earth: 0.9, fire: 0.7, wood: 0.5 },
  亥: { water: 1.5, wood: 1.25, metal: 0.9, earth: 0.7, fire: 0.5 },
  子: { water: 1.5, wood: 1.25, metal: 0.9, earth: 0.7, fire: 0.5 },
  // Four Seasonal Earth Transition Months (季春/季夏/季秋/季冬平滑过渡系数)
  辰: { earth: 1.25, wood: 1.15, water: 1.0, fire: 0.95, metal: 0.85 },
  未: { earth: 1.25, fire: 1.2, wood: 0.95, metal: 0.8, water: 0.7 },
  戌: { earth: 1.25, metal: 1.15, fire: 0.95, water: 0.85, wood: 0.75 },
  丑: { earth: 1.25, water: 1.15, metal: 1.1, wood: 0.85, fire: 0.7 },
};

const PLANET_WUXING_MAP: ReadonlyArray<{
  planet: FivePlanetId;
  easternName: '岁星' | '荧惑' | '镇星' | '太白' | '辰星';
  element: WuXing;
}> = [
  { planet: 'Mercury', easternName: '辰星', element: 'water' },
  { planet: 'Venus', easternName: '太白', element: 'metal' },
  { planet: 'Mars', easternName: '荧惑', element: 'fire' },
  { planet: 'Jupiter', easternName: '岁星', element: 'wood' },
  { planet: 'Saturn', easternName: '镇星', element: 'earth' },
];

const GENERATES: Record<WuXing, WuXing> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const GENERATED_BY: Record<WuXing, WuXing> = {
  wood: 'water',
  fire: 'wood',
  earth: 'fire',
  metal: 'earth',
  water: 'metal',
};

const CONTROLS: Record<WuXing, WuXing> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const CONTROLLED_BY: Record<WuXing, WuXing> = {
  wood: 'metal',
  earth: 'wood',
  water: 'earth',
  fire: 'water',
  metal: 'fire',
};

// ============================================================================
// Pure Helper Functions
// ============================================================================

const UTC_PLUS_8_MS = 8 * 60 * 60 * 1000;

interface DateComponents {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Formats an azimuth/angle in [0, 360) to 2 decimal places so values like 359.997° wrap to "0.00".
 */
function formatAngleDeg2(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const rounded = Math.round(normalized * 100) / 100;
  const wrapped = rounded >= 360 || Object.is(rounded, -0) ? 0 : rounded;
  return wrapped.toFixed(2);
}

function createZeroWuXingMap(): Record<WuXing, number> {
  return { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
}

function roundWuXingMap(map: Record<WuXing, number>, decimals: number): Record<WuXing, number> {
  return {
    wood: roundTo(map.wood, decimals),
    fire: roundTo(map.fire, decimals),
    earth: roundTo(map.earth, decimals),
    metal: roundTo(map.metal, decimals),
    water: roundTo(map.water, decimals),
  };
}

/**
 * Converts an ISO 8601 UTC timestamp to Beijing Standard Time (UTC+8) calendar components.
 * Used exclusively to align astronomical solar term instants with lunar-javascript's UTC+8 table.
 */
function utcIsoToUtcPlus8(utcIso: string): DateComponents {
  const ms = Date.parse(utcIso);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid UTC ISO timestamp: ${utcIso}`);
  }
  const bj = new Date(ms + UTC_PLUS_8_MS);
  return {
    year: bj.getUTCFullYear(),
    month: bj.getUTCMonth() + 1,
    day: bj.getUTCDate(),
    hour: bj.getUTCHours(),
    minute: bj.getUTCMinutes(),
    second: bj.getUTCSeconds(),
  };
}

/**
 * Converts lunar-javascript's UTC+8 'YYYY-MM-DD HH:mm:ss' string back to an ISO 8601 UTC string.
 */
function utcPlus8YmdHmsToUtcIso(ymdHms: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/.exec(ymdHms.trim());
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second) - UTC_PLUS_8_MS;
  return new Date(utcMs).toISOString();
}

function buildPillar(stem: string, branch: string): BaZiPillar {
  const stemElement = STEM_ELEMENT[stem];
  const branchElement = BRANCH_ELEMENT[branch];
  const stemYinYang = STEM_YINYANG[stem];
  const hiddenStems = HIDDEN_STEMS_TABLE[branch];

  if (!stemElement || !branchElement || !stemYinYang || !hiddenStems) {
    throw new Error(`Unknown GanZhi pillar components: stem="${stem}", branch="${branch}"`);
  }

  return {
    stem,
    branch,
    ganZhi: `${stem}${branch}`,
    stemElement,
    branchElement,
    stemYinYang,
    hiddenStems: hiddenStems.map((entry) => ({ ...entry })),
  };
}

/**
 * Resolves the LiChun-switched BaZi integer year for a given UTC+8 instant.
 */
function resolveLiChunBaziYear(bj: DateComponents, exactYearGanZhi: string): number {
  const midYearGanZhi = Solar.fromYmdHms(bj.year, 6, 15, 12, 0, 0)
    .getLunar()
    .getEightChar()
    .getYear();
  return exactYearGanZhi === midYearGanZhi ? bj.year : bj.year - 1;
}

/**
 * Computes Sanyuan Jiuyun (三元九运) metadata for any BaZi year using the 1864-anchored 180-year cycle.
 */
export function resolveSanyuanJiuyunForYear(year: number): {
  yuan: string;
  periodNumber: number;
  label: string;
  rangeYears: [number, number];
} {
  const { cycleAnchorYear, cycleLengthYears, periodLengthYears, periods } =
    knowledgeDict.sanyuanJiuyun;
  const offsetInCycle =
    (((year - cycleAnchorYear) % cycleLengthYears) + cycleLengthYears) % cycleLengthYears;
  const periodIdx = Math.floor(offsetInCycle / periodLengthYears);
  const periodMeta = periods[periodIdx] ?? periods[0]!;
  const cycleIndex = Math.floor((year - cycleAnchorYear) / cycleLengthYears);
  const startYear = cycleAnchorYear + cycleIndex * cycleLengthYears + periodIdx * periodLengthYears;
  const endYear = startYear + periodLengthYears - 1;

  return {
    yuan: periodMeta.yuan,
    periodNumber: periodMeta.periodNumber,
    label: periodMeta.label,
    rangeYears: [startYear, endYear],
  };
}

// ============================================================================
// Step 1: BaZi Four Pillars, DaYun, LiuNian, LiuYue & Boundaries
// ============================================================================

function computeBaZiChart(physical: PhysicalAstroPayload, referenceUtcIso: string): BaZiChart {
  const sect: ZiHourSect = physical.input.ziHourSect ?? 2;
  const ziHourSectLabel =
    sect === 1
      ? '流派一（23:00 晚子时日柱换日 / lunar-javascript setSect(1)）'
      : '流派二（23:00 晚子时日柱不换日、时干取次日子时 / lunar-javascript setSect(2)）';

  // 1. Year Pillar, Month Pillar, Solar Terms & DaYun use exact astronomical UTC instant -> UTC+8
  //    so extreme longitudes (e.g. Urumqi) never misclassify LiChun or the 12 Jie boundaries.
  const birthBj = utcIsoToUtcPlus8(physical.time.utcIso);
  const solarUtc8 = Solar.fromYmdHms(
    birthBj.year,
    birthBj.month,
    birthBj.day,
    birthBj.hour,
    birthBj.minute,
    birthBj.second
  );
  const lunarUtc8 = solarUtc8.getLunar();
  const ecUtc8 = lunarUtc8.getEightChar();

  const yearPillar = buildPillar(ecUtc8.getYearGan(), ecUtc8.getYearZhi());
  const monthPillar = buildPillar(ecUtc8.getMonthGan(), ecUtc8.getMonthZhi());

  // 2. Day Pillar & Hour Pillar strictly consume Birthplace True Solar Time + ZiHourSect
  const tst = physical.time.trueSolarTime;
  const solarTst = Solar.fromYmdHms(
    tst.year,
    tst.month,
    tst.day,
    tst.hour,
    tst.minute,
    tst.second
  );
  const ecTst = solarTst.getLunar().getEightChar();
  ecTst.setSect(sect);

  const dayPillar = buildPillar(ecTst.getDayGan(), ecTst.getDayZhi());
  const hourPillar = buildPillar(ecTst.getTimeGan(), ecTst.getTimeZhi());

  // 3. Solar Term Context (12 Jie exact moments in UTC)
  const prevJie = lunarUtc8.getPrevJie(false);
  const nextJie = lunarUtc8.getNextJie(false);

  const solarTermContext = {
    currentSolarTerm: prevJie.getName(),
    currentSolarTermUtcIso: utcPlus8YmdHmsToUtcIso(prevJie.getSolar().toYmdHms()),
    nextSolarTerm: nextJie.getName(),
    nextSolarTermUtcIso: utcPlus8YmdHmsToUtcIso(nextJie.getSolar().toYmdHms()),
    monthBranchSourceNote: `年柱（${yearPillar.ganZhi}）与月柱（${monthPillar.ganZhi}）按地球公转精确交节瞬间（UTC ${physical.time.utcIso} 折算 UTC+8 对齐「${prevJie.getName()}」至「${nextJie.getName()}」区间）判定；日柱（${dayPillar.ganZhi}）与时柱（${hourPillar.ganZhi}）严格采用出生地真太阳时（${tst.isoLocalLike}）并应用早晚子时流派 ${sect}。`,
  };

  // 4. Southern Hemisphere Warning (accurately distinguishes Southern Tropics vs Temperate/Polar per G1-04)
  const latitude = physical.input.latitude;
  const sunAzimuthText = formatAngleDeg2(physical.geocentric.Sun.azimuthDeg);
  const hemisphereWarning: HemisphereWarning | null =
    physical.horizon.hemisphere === 'southern'
      ? {
          active: true,
          hemisphere: 'southern',
          message:
            latitude >= -TROPIC_LATITUDE_DEG
              ? `南半球热带坐标提示（纬度 ${latitude.toFixed(2)}°，位于赤道与南回归线 -23.44° 之间）：此处正午太阳方位随太阳赤纬在正北、天顶与正南之间变化（非恒偏北；当前出生时刻计算太阳地平方位角为 ${sunAzimuthText}°），热带干湿季节律亦异于北半球中纬度。当前排盘与调候沿用传统北半球节气月令干支体系，解读寒暖燥湿时请注意低纬热带与南北半球气候边界。`
              : `南半球温寒带坐标提示（纬度 ${latitude.toFixed(2)}°，位于南回归线 -23.44° 以南）：此处正午太阳恒偏正北（当前出生时刻计算太阳地平方位角为 ${sunAzimuthText}°），四季气候节律与北半球倒置（6–8 月为冬季、12–2 月为夏季）。当前排盘与调候沿用传统北半球节气月令干支体系，解读寒暖燥湿与时令气候时请注意南半球季节镜像边界。`,
        }
      : null;

  // 5. DaYun (10-year major luck cycles) anchored on exact UTC+8 instant via sect=2 (precise to hour/minute)
  const genderCode = physical.input.gender === 'male' ? 1 : 0;
  const yun = ecUtc8.getYun(genderCode, 2);
  const startSolar = yun.getStartSolar();
  const startDateIso = utcPlus8YmdHmsToUtcIso(startSolar.toYmdHms()) ?? physical.time.utcIso;

  const rawDaYuns = yun.getDaYun(11);
  const cycles: DaYunCycle[] = [];
  for (const dy of rawDaYuns) {
    const gz = dy.getGanZhi();
    if (gz.length < 2) {
      continue;
    }
    const stem = gz.slice(0, 1);
    const branch = gz.slice(1, 2);
    cycles.push({
      index: dy.getIndex(),
      stem,
      branch,
      ganZhi: gz,
      startAge: dy.getStartAge(),
      endAge: dy.getEndAge(),
      startYear: dy.getStartYear(),
      endYear: dy.getEndYear(),
    });
  }

  // 6. Current Timeline (DaYun progress, LiChun LiuNian, 12-Jie LiuYue, Sanyuan Jiuyun)
  const refBj = utcIsoToUtcPlus8(referenceUtcIso);
  const solarRef = Solar.fromYmdHms(
    refBj.year,
    refBj.month,
    refBj.day,
    refBj.hour,
    refBj.minute,
    refBj.second
  );
  const lunarRef = solarRef.getLunar();
  const ecRef = lunarRef.getEightChar();

  const refMs = Date.parse(referenceUtcIso);
  let currentDayunIndex: number | null = null;
  let currentDayunProgress = 0;

  if (cycles.length > 0) {
    const firstStartMs = Date.parse(startDateIso);
    if (refMs >= firstStartMs) {
      for (let i = 0; i < cycles.length; i++) {
        const cycle = cycles[i]!;
        const cStartIso = utcPlus8YmdHmsToUtcIso(startSolar.nextYear(i * 10).toYmdHms());
        const cEndIso = utcPlus8YmdHmsToUtcIso(startSolar.nextYear((i + 1) * 10).toYmdHms());
        const cStartMs = cStartIso ? Date.parse(cStartIso) : firstStartMs + i * 10 * 365.2425 * 86400_000;
        const cEndMs = cEndIso ? Date.parse(cEndIso) : firstStartMs + (i + 1) * 10 * 365.2425 * 86400_000;

        if (refMs >= cStartMs && refMs < cEndMs) {
          currentDayunIndex = cycle.index;
          currentDayunProgress = roundTo(clamp((refMs - cStartMs) / (cEndMs - cStartMs), 0, 1), 4);
          break;
        }
        if (i === cycles.length - 1 && refMs >= cEndMs) {
          currentDayunIndex = cycle.index;
          currentDayunProgress = 1;
        }
      }
    }
  }

  const refYearGan = ecRef.getYearGan();
  const refYearZhi = ecRef.getYearZhi();
  const refYearGanZhi = ecRef.getYear();
  const refBaziYear = resolveLiChunBaziYear(refBj, refYearGanZhi);
  const birthBaziYear = resolveLiChunBaziYear(birthBj, yearPillar.ganZhi);

  const refMonthGan = ecRef.getMonthGan();
  const refMonthZhi = ecRef.getMonthZhi();
  const refMonthGanZhi = ecRef.getMonth();
  const refPrevJie = lunarRef.getPrevJie(false);

  const birthSanyuan = resolveSanyuanJiuyunForYear(birthBaziYear);
  const currentSanyuan = resolveSanyuanJiuyunForYear(refBaziYear);

  return {
    ziHourSect: sect,
    ziHourSectLabel,
    hemisphereWarning,
    pillars: {
      year: yearPillar,
      month: monthPillar,
      day: dayPillar,
      hour: hourPillar,
    },
    dayMaster: {
      stem: dayPillar.stem,
      element: dayPillar.stemElement,
      yinYang: dayPillar.stemYinYang,
    },
    solarTermContext,
    dayun: {
      isForward: yun.isForward(),
      startAgeYears: yun.getStartYear(),
      startAgeMonths: yun.getStartMonth(),
      startAgeDays: yun.getStartDay(),
      startAgeHours: yun.getStartHour(),
      startDateIso,
      cycles,
    },
    currentTimeline: {
      referenceUtcIso,
      currentDayunIndex,
      currentDayunProgress,
      liunian: {
        year: refBaziYear,
        stem: refYearGan,
        branch: refYearZhi,
        ganZhi: refYearGanZhi,
        note: `按立春精确交节时刻换年（参照 UTC ${referenceUtcIso} 对应干支纪年 ${refBaziYear} ${refYearGanZhi}年）`,
      },
      liuyue: {
        stem: refMonthGan,
        branch: refMonthZhi,
        ganZhi: refMonthGanZhi,
        solarTermName: refPrevJie.getName(),
      },
      sanyuanJiuyun: {
        birthYuan: birthSanyuan.yuan,
        birthYun: birthSanyuan.periodNumber,
        currentYuan: currentSanyuan.yuan,
        currentYun: currentSanyuan.periodNumber,
      },
    },
  };
}

// ============================================================================
// Step 2: Four-Layer Progressive WuXing Quantification Model
// ============================================================================

const CLASH_PARTNER_MAP: Readonly<Record<string, string>> = {
  子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅',
  卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳',
};

const OPPOSITE_BRANCH_MAP: Readonly<Record<string, string>> = CLASH_PARTNER_MAP;

const WET_EARTH_BRANCHES = new Set<string>(['辰', '丑']);
const DRY_EARTH_BRANCHES = new Set<string>(['未', '戌']);

const STEM_FIVE_COMBINES: ReadonlyArray<{
  a: string;
  b: string;
  element: WuXing;
  elementCn: string;
  supportMonths: readonly string[];
  label: string;
}> = [
  { a: '甲', b: '己', element: 'earth', elementCn: '土', supportMonths: ['辰', '戌', '丑', '未', '巳', '午'], label: '甲己合土' },
  { a: '乙', b: '庚', element: 'metal', elementCn: '金', supportMonths: ['申', '酉', '戌', '丑'], label: '乙庚合金' },
  { a: '丙', b: '辛', element: 'water', elementCn: '水', supportMonths: ['亥', '子', '申', '辰'], label: '丙辛合水' },
  { a: '丁', b: '壬', element: 'wood', elementCn: '木', supportMonths: ['寅', '卯', '亥', '辰'], label: '丁壬合木' },
  { a: '戊', b: '癸', element: 'fire', elementCn: '火', supportMonths: ['巳', '午', '未', '寅', '戌'], label: '戊癸合火' },
];

const SAN_HUI_GROUPS: ReadonlyArray<{
  members: [string, string, string];
  element: WuXing;
  elementCn: string;
  label: string;
}> = [
  { members: ['寅', '卯', '辰'], element: 'wood', elementCn: '木', label: '寅卯辰三会东方木局' },
  { members: ['巳', '午', '未'], element: 'fire', elementCn: '火', label: '巳午未三会南方火局' },
  { members: ['申', '酉', '戌'], element: 'metal', elementCn: '金', label: '申酉戌三会西方金局' },
  { members: ['亥', '子', '丑'], element: 'water', elementCn: '水', label: '亥子丑三会北方水局' },
];

const SELF_PUNISH_BRANCHES: Readonly<Record<string, { element: WuXing; label: string }>> = {
  辰: { element: 'earth', label: '辰辰自刑' },
  午: { element: 'fire', label: '午午自刑' },
  酉: { element: 'metal', label: '酉酉自刑' },
  亥: { element: 'water', label: '亥亥自刑' },
};

const WUXING_CN_LABEL: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

/**
 * Concise 《穷通宝鉴》 10 Heavenly Stems × 12 Month Branches climate-tuning table.
 * Captures primary seasonal调候 elements and brief rationale for every stem-month pair.
 */
const QIONGTONG_TABLE: Readonly<Record<string, Readonly<Record<string, { gods: WuXing[]; note: string }>>>> = {
  甲: {
    寅: { gods: ['fire', 'water'], note: '初春余寒犹存，甲木首重丙火暖局、癸水润根' },
    卯: { gods: ['fire', 'metal'], note: '仲春阳刃木盛，喜庚金劈甲引丁、丙火吐秀' },
    辰: { gods: ['metal', 'fire', 'water'], note: '季春土厚木实，宜庚金修剪、丁壬兼济' },
    巳: { gods: ['water', 'metal'], note: '孟夏木泄火旺，急取癸水滋根、庚金生水' },
    午: { gods: ['water', 'metal'], note: '仲夏火炎木燥，必以癸水润泽、庚金发源' },
    未: { gods: ['water', 'metal'], note: '季夏燥土炙木，首重癸水润燥、庚金辅水' },
    申: { gods: ['metal', 'fire', 'water'], note: '孟秋金旺克木，宜丁火制金、壬水化杀' },
    酉: { gods: ['fire', 'water'], note: '仲秋金肃木凋，喜丁火炼金护木、壬水润局' },
    戌: { gods: ['metal', 'water', 'fire'], note: '季秋土燥木衰，宜水润土、火金视旺衰配合' },
    亥: { gods: ['metal', 'fire', 'earth'], note: '孟冬水冷木冻，喜丙丁暖照、戊土培根' },
    子: { gods: ['fire', 'earth'], note: '仲冬寒水冰封，急取丁丙暖局、戊土止水' },
    丑: { gods: ['fire', 'metal'], note: '季冬冻土凝寒，必赖丙丁解冻方见生机' },
  },
  乙: {
    寅: { gods: ['fire', 'water'], note: '初春寒气未退，乙木喜丙火向阳、癸水滋润' },
    卯: { gods: ['fire', 'water'], note: '仲春花木繁茂，最宜丙照癸润、阳和敷荣' },
    辰: { gods: ['water', 'fire'], note: '季春湿土培根，宜癸水润泽、丙火照暖' },
    巳: { gods: ['water'], note: '孟夏火泄阴木，急需癸水救枯、忌燥火焚枝' },
    午: { gods: ['water'], note: '仲夏烈日灼草，专取癸水甘霖降温润木' },
    未: { gods: ['water'], note: '季夏燥土炙根，首用癸水润泽、金水辅济' },
    申: { gods: ['fire', 'water'], note: '孟秋肃杀临身，宜丙火制金、癸水通气' },
    酉: { gods: ['water', 'fire'], note: '仲秋金锐木怯，喜丙丁制杀或癸水化官' },
    戌: { gods: ['water', 'fire'], note: '季秋燥土寒露，首取癸水润土、辅以丙火' },
    亥: { gods: ['fire'], note: '孟冬水泛寒凝，急需丙火照暖解寒湿' },
    子: { gods: ['fire'], note: '仲冬寒冰冻卉，专赖丙火回阳生发' },
    丑: { gods: ['fire'], note: '季冬湿冻深寒，必取丙火除寒温土' },
  },
  丙: {
    寅: { gods: ['water', 'metal'], note: '初春木生丙火，喜壬水既济、庚金发水源' },
    卯: { gods: ['water', 'wood'], note: '仲春印旺生阳，宜壬水调候成水火既济' },
    辰: { gods: ['water', 'wood'], note: '季春晦火湿土，宜甲木疏土、壬水映辉' },
    巳: { gods: ['water', 'metal'], note: '孟夏建禄炎炽，急取壬水降温、庚金生水' },
    午: { gods: ['water', 'metal'], note: '仲夏阳刃烈炎，必以壬癸水配庚金解炎燥' },
    未: { gods: ['water', 'metal'], note: '季夏火土兼燥，首重壬水润泽、庚金通源' },
    申: { gods: ['water', 'wood'], note: '孟秋日落西山，宜壬水映照、甲木助燃' },
    酉: { gods: ['water', 'wood'], note: '仲秋光渐收敛，喜壬水辅辉、甲木生扶' },
    戌: { gods: ['wood', 'water'], note: '季秋火入燥库，首重甲木疏土引火、壬水润局' },
    亥: { gods: ['wood', 'earth'], note: '孟冬水克寒微，急需甲木印星化杀生火' },
    子: { gods: ['wood', 'earth'], note: '仲冬雪冻微阳，喜甲木生火、戊土制水' },
    丑: { gods: ['wood', 'fire'], note: '季冬湿土晦光，必取甲木疏土生火回暖' },
  },
  丁: {
    寅: { gods: ['wood', 'metal'], note: '初春湿木难燃，丁火喜庚金劈甲引丁' },
    卯: { gods: ['metal', 'wood'], note: '仲春木旺印重，宜庚金劈木使丁火通明' },
    辰: { gods: ['wood', 'metal'], note: '季春湿土晦灯，取甲木疏土、庚金劈引' },
    巳: { gods: ['wood', 'water'], note: '孟夏火旺势盛，宜壬水既济、甲木存根' },
    午: { gods: ['water', 'metal'], note: '仲夏火炎气燥，喜壬癸水降温、庚金生水' },
    未: { gods: ['water', 'metal'], note: '季夏燥土泄火，宜壬癸润燥、庚金发源' },
    申: { gods: ['wood', 'metal'], note: '孟秋金旺财重，喜甲木助身、庚金劈甲' },
    酉: { gods: ['wood', 'fire'], note: '仲秋财旺身轻，宜甲木引燃、丙火助势' },
    戌: { gods: ['wood', 'metal'], note: '季秋土燥晦火，取甲木疏土、庚金辅之' },
    亥: { gods: ['wood', 'metal'], note: '孟冬水冷灯微，急用甲木生火、庚金劈甲' },
    子: { gods: ['wood', 'metal'], note: '仲冬寒水凌火，专赖甲木护丁、戊土制水' },
    丑: { gods: ['wood', 'metal'], note: '季冬寒湿暗晦，必取甲木暖灯、庚金引燃' },
  },
  戊: {
    寅: { gods: ['fire', 'wood', 'water'], note: '初春寒土受克，首重丙火暖土、甲木疏土' },
    卯: { gods: ['fire', 'water'], note: '仲春官旺克身，急用丙火化杀暖局、癸水润土' },
    辰: { gods: ['wood', 'fire', 'water'], note: '季春土厚气实，宜甲木疏通、丙火温照' },
    巳: { gods: ['water', 'wood'], note: '孟夏土燥生火，喜癸水润泽、甲木疏土' },
    午: { gods: ['water', 'metal'], note: '仲夏火炎土焦，必以壬癸水降温、金生水源' },
    未: { gods: ['water', 'metal'], note: '季夏燥土结块，急取癸水润土、金水通流' },
    申: { gods: ['fire', 'water'], note: '孟秋土泄气寒，喜丙火暖土、癸水润泽' },
    酉: { gods: ['fire', 'water'], note: '仲秋伤官泄气，宜丙火生扶、癸水滋润' },
    戌: { gods: ['wood', 'water', 'fire'], note: '季秋燥土厚实，取甲木疏土、水火平衡' },
    亥: { gods: ['fire', 'wood'], note: '孟冬水旺土寒，首重丙火暖局、甲木助火' },
    子: { gods: ['fire', 'wood'], note: '仲冬冻土冰结，急赖丙火照暖解冻' },
    丑: { gods: ['fire', 'wood'], note: '季冬寒湿泥泞，必取丙火除寒、甲木疏土' },
  },
  己: {
    寅: { gods: ['fire', 'water'], note: '初春田园冻土，急取丙火暖照、癸水润泽' },
    卯: { gods: ['fire', 'water'], note: '仲春七杀当令，首用丙火化杀暖身、癸水辅润' },
    辰: { gods: ['fire', 'water', 'wood'], note: '季春湿润田土，宜丙火温煦、甲木疏通' },
    巳: { gods: ['water', 'metal'], note: '孟夏燥热焦土，急取癸水润泽、金生水源' },
    午: { gods: ['water', 'metal'], note: '仲夏火炎土裂，必以癸水救旱、辛金生水' },
    未: { gods: ['water', 'metal'], note: '季夏燥烈伏暑，首重癸水降温润田' },
    申: { gods: ['fire', 'water'], note: '孟秋金泄凉土，宜丙火温土、癸水润燥' },
    酉: { gods: ['fire', 'water'], note: '仲秋寒露气肃，喜丙火照暖、癸水润泽' },
    戌: { gods: ['wood', 'water', 'fire'], note: '季秋土燥渐寒，取甲木疏土、水火兼调' },
    亥: { gods: ['fire', 'wood'], note: '孟冬水冷泥寒，专取丙火暖局、甲木助阳' },
    子: { gods: ['fire', 'earth'], note: '仲冬严寒冻土，急用丙火解冻、戊土帮扶' },
    丑: { gods: ['fire'], note: '季冬冰封寒湿，唯一丙火照暖可生万物' },
  },
  庚: {
    寅: { gods: ['earth', 'fire', 'water'], note: '初春木旺金弱，宜戊土培金、丁火炼器' },
    卯: { gods: ['fire', 'wood', 'metal'], note: '仲春财旺身绝，喜丁火炼金、比印帮身' },
    辰: { gods: ['wood', 'fire', 'water'], note: '季春湿土埋金，宜甲木疏土、丁火锻造' },
    巳: { gods: ['water', 'metal'], note: '孟夏杀旺熔金，急取壬水制火降温护金' },
    午: { gods: ['water', 'metal'], note: '仲夏烈火镕金，必以壬癸水降温、土金扶身' },
    未: { gods: ['water', 'wood'], note: '季夏燥土脆金，首取壬水润土降温、甲木疏土' },
    申: { gods: ['fire', 'wood'], note: '孟秋建禄刚金，喜丁火煅炼、甲木引丁' },
    酉: { gods: ['fire', 'wood'], note: '仲秋阳刃顽金，必以丁火淬炼成器、甲木助火' },
    戌: { gods: ['wood', 'water'], note: '季秋燥土埋金，首重甲木疏土、壬水淘洗' },
    亥: { gods: ['fire', 'wood'], note: '孟冬水冷金沉，急用丁丙暖金、甲木引火' },
    子: { gods: ['fire', 'wood'], note: '仲冬寒水冻金，必取丁火温炼、丙火回暖' },
    丑: { gods: ['fire', 'wood'], note: '季冬冻土埋金，急需丙丁解冻、甲木疏土' },
  },
  辛: {
    寅: { gods: ['water', 'earth'], note: '初春寒木耗金，喜己土生金、壬水淘洗' },
    卯: { gods: ['water', 'wood'], note: '仲春木盛金弱，宜壬水洗珠、土金辅身' },
    辰: { gods: ['water', 'wood'], note: '季春湿土重埋，首用壬水淘洗、甲木疏土' },
    巳: { gods: ['water'], note: '孟夏火旺克珠，急取壬水降温淘洗护辛' },
    午: { gods: ['water', 'earth'], note: '仲夏炎火灼金，必用壬癸水降温、湿土泄火' },
    未: { gods: ['water', 'wood'], note: '季夏燥土埋金，首重壬水淘洗降温、甲木疏土破郁' },
    申: { gods: ['water', 'wood'], note: '孟秋金旺水相，喜壬水清澄淘洗成珠玉之光' },
    酉: { gods: ['water'], note: '仲秋建禄珠玉，最喜壬水泄秀淘洗、忌厚土掩光' },
    戌: { gods: ['water', 'wood'], note: '季秋燥土掩珠，必以壬水洗净、甲木疏土' },
    亥: { gods: ['fire', 'water'], note: '孟冬水冷珠寒，首取丙火暖照、壬水清流' },
    子: { gods: ['fire', 'earth'], note: '仲冬寒水冰珠，急用丙火回暖解寒' },
    丑: { gods: ['fire', 'water'], note: '季冬冻土寒凝，必取丙火温照、壬水淘洗' },
  },
  壬: {
    寅: { gods: ['metal', 'fire', 'earth'], note: '初春木泄寒水，宜庚金发源、丙火暖局' },
    卯: { gods: ['earth', 'metal'], note: '仲春伤官泄水，喜戊土筑堤、庚辛生源' },
    辰: { gods: ['wood', 'metal'], note: '季春土重蓄水，宜甲木疏土、庚金生水' },
    巳: { gods: ['metal', 'water'], note: '孟夏火旺耗水，急取壬癸比助、庚辛发源' },
    午: { gods: ['metal', 'water'], note: '仲夏烈火蒸干，必赖庚辛发源、壬癸助流' },
    未: { gods: ['metal', 'water'], note: '季夏燥土塞流，首重辛庚生水、壬癸通源' },
    申: { gods: ['earth', 'fire'], note: '孟秋金旺水涌，喜戊土制水、丁火炼金' },
    酉: { gods: ['wood', 'fire'], note: '仲秋印旺水清，宜甲木泄秀、丙丁暖局' },
    戌: { gods: ['wood', 'fire', 'metal'], note: '季秋燥土阻流，取甲木疏土、金水视强弱调节' },
    亥: { gods: ['earth', 'fire'], note: '孟冬建禄寒涛，首重戊土筑堤、丙火暖水' },
    子: { gods: ['earth', 'fire'], note: '仲冬阳刃寒泛，急需戊土止水、丙火照暖' },
    丑: { gods: ['fire', 'wood'], note: '季冬冰冻寒滞，必取丙火解冻、甲木疏湿土' },
  },
  癸: {
    寅: { gods: ['metal', 'fire'], note: '初春余寒木泄，喜辛金生源、丙火暖水' },
    卯: { gods: ['metal', 'water'], note: '仲春木盛耗露，宜庚辛发源滋水' },
    辰: { gods: ['fire', 'metal'], note: '季春土厚蓄露，取丙火暖局、辛金生水' },
    巳: { gods: ['metal', 'water'], note: '孟夏火旺蒸干，急取辛庚发源、壬癸润助' },
    午: { gods: ['metal', 'water'], note: '仲夏至弱露水，扶抑喜庚辛壬癸；极弱无根则审从势' },
    未: { gods: ['metal', 'water'], note: '季夏燥土克水，扶抑喜辛金发源、壬癸助流' },
    申: { gods: ['fire', 'wood'], note: '孟秋金旺生水，喜丁火炼金暖水、甲木引丁' },
    酉: { gods: ['metal', 'fire'], note: '仲秋金白水清，宜丙火温照防寒滞' },
    戌: { gods: ['metal', 'wood'], note: '季秋燥土克露，取辛金泄土生水、甲木疏土' },
    亥: { gods: ['fire', 'earth'], note: '孟冬寒水旺极，急用丙火照暖、戊土制水' },
    子: { gods: ['fire', 'metal'], note: '仲冬冰凝寒露，专取丙火解冻、辛金辅润' },
    丑: { gods: ['fire', 'wood'], note: '季冬冻土冰封，必赖丙火回阳暖局' },
  },
};

function computeStemRootStrength(
  stemIdx: number,
  stemEl: WuXing,
  branchSlots: ReadonlyArray<{ pillar: BaZiPillar }>,
  clashedBranchIndices: ReadonlySet<number>,
): number {
  let rootScore = 0;
  for (let bIdx = 0; bIdx < branchSlots.length; bIdx++) {
    const dist = Math.abs(stemIdx - bIdx);
    const proximity = dist === 0 ? 1.0 : dist === 1 ? 0.75 : dist === 2 ? 0.45 : 0.25;
    const clashDamp = clashedBranchIndices.has(bIdx) ? 0.55 : 1.0;
    for (const hs of branchSlots[bIdx]!.pillar.hiddenStems) {
      if (hs.element === stemEl) {
        const roleWeight = hs.role === 'main' ? 1.0 : hs.role === 'middle' ? 0.5 : 0.25;
        rootScore += roleWeight * proximity * clashDamp;
      }
    }
  }
  return rootScore;
}

function computeFiveElementQuantification(bazi: BaZiChart): FiveElementQuantification {
  const basePositionWeights = {
    yearStem: 8 as const,
    yearBranch: 10 as const,
    monthStem: 12 as const,
    monthBranch: 26 as const,
    dayStem: 10 as const,
    dayBranch: 14 as const,
    hourStem: 10 as const,
    hourBranch: 10 as const,
  };

  const appliedModifiers: string[] = [];

  // Layer 1 + Layer 2: Base position scores + Hidden Stem decomposition
  const afterHiddenStems = createZeroWuXingMap();

  const stemSlots: Array<{ idx: number; label: string; stem: string; element: WuXing; weight: number }> = [
    { idx: 0, label: '年干', stem: bazi.pillars.year.stem, element: bazi.pillars.year.stemElement, weight: basePositionWeights.yearStem },
    { idx: 1, label: '月干', stem: bazi.pillars.month.stem, element: bazi.pillars.month.stemElement, weight: basePositionWeights.monthStem },
    { idx: 2, label: '日干', stem: bazi.pillars.day.stem, element: bazi.pillars.day.stemElement, weight: basePositionWeights.dayStem },
    { idx: 3, label: '时干', stem: bazi.pillars.hour.stem, element: bazi.pillars.hour.stemElement, weight: basePositionWeights.hourStem },
  ];

  const branchSlots: Array<{ idx: number; label: string; pillar: BaZiPillar; weight: number }> = [
    { idx: 0, label: '年支', pillar: bazi.pillars.year, weight: basePositionWeights.yearBranch },
    { idx: 1, label: '月支', pillar: bazi.pillars.month, weight: basePositionWeights.monthBranch },
    { idx: 2, label: '日支', pillar: bazi.pillars.day, weight: basePositionWeights.dayBranch },
    { idx: 3, label: '时支', pillar: bazi.pillars.hour, weight: basePositionWeights.hourBranch },
  ];

  for (const s of stemSlots) {
    afterHiddenStems[s.element] += s.weight;
  }
  for (const b of branchSlots) {
    for (const hs of b.pillar.hiddenStems) {
      afterHiddenStems[hs.element] += b.weight * hs.weightRatio;
    }
  }

  // Layer 3: Monthly Seasonal Strength (with smooth transition for 辰/未/戌/丑)
  const monthBranch = bazi.pillars.month.branch;
  const isSeasonalEarthMonth = SEASONAL_EARTH_BRANCHES.has(monthBranch);
  const seasonalMultipliers = SEASONAL_STRENGTH_TABLE[monthBranch];
  if (!seasonalMultipliers) {
    throw new Error(`Missing seasonal multipliers for month branch: ${monthBranch}`);
  }

  const afterSeasonalStrength = createZeroWuXingMap();
  for (const el of WUXING_LIST) {
    afterSeasonalStrength[el] = afterHiddenStems[el] * seasonalMultipliers[el];
  }

  if (isSeasonalEarthMonth) {
    appliedModifiers.push(
      `月令四季土月平滑过渡（${monthBranch}月）：土×${seasonalMultipliers.earth.toFixed(2)}，木×${seasonalMultipliers.wood.toFixed(2)}，火×${seasonalMultipliers.fire.toFixed(2)}，金×${seasonalMultipliers.metal.toFixed(2)}，水×${seasonalMultipliers.water.toFixed(2)}（抑制土占比虚高并保留换季余气）`
    );
  } else {
    appliedModifiers.push(
      `月令旺相休囚死（${monthBranch}月）：木×${seasonalMultipliers.wood.toFixed(2)}，火×${seasonalMultipliers.fire.toFixed(2)}，土×${seasonalMultipliers.earth.toFixed(2)}，金×${seasonalMultipliers.metal.toFixed(2)}，水×${seasonalMultipliers.water.toFixed(2)}`
    );
  }

  // Pre-detect clashed branch indices for root damping & multi-clash stacking
  const branches = branchSlots.map((b) => b.pillar.branch);
  const branchSet = new Set(branches);
  const branchCounts: Record<string, number> = {};
  for (const br of branches) {
    branchCounts[br] = (branchCounts[br] ?? 0) + 1;
  }
  const clashedBranchIndices = new Set<number>();
  for (let i = 0; i < branches.length; i++) {
    const partner = CLASH_PARTNER_MAP[branches[i]!];
    if (partner && branchSet.has(partner)) {
      clashedBranchIndices.add(i);
    }
  }

  // Layer 4a: Stem Root Resonance with depth, proximity & clash attenuation
  const afterRootAndBranchRelations: Record<WuXing, number> = { ...afterSeasonalStrength };
  for (const s of stemSlots) {
    const seasonalStemWeight = s.weight * seasonalMultipliers[s.element];
    const rootStrength = computeStemRootStrength(s.idx, s.element, branchSlots, clashedBranchIndices);
    if (rootStrength > 0) {
      const bonus = roundTo(Math.min(0.22, 0.06 + rootStrength * 0.14), 4);
      afterRootAndBranchRelations[s.element] += seasonalStemWeight * bonus;
      appliedModifiers.push(
        `通根共振：${s.label}「${s.stem}」通根系数 ${rootStrength.toFixed(2)}，该干得分 ×${(1 + bonus).toFixed(2)}`
      );
    } else {
      afterRootAndBranchRelations[s.element] -= seasonalStemWeight * 0.16;
      appliedModifiers.push(`虚浮无根：${s.label}「${s.stem}」地支无根，该干得分 ×0.84`);
    }
  }

  // Layer 4b: Heavenly Stem Five Combines (天干五合，邻柱优先)
  const stemAdjPairs: ReadonlyArray<[number, number]> = [
    [0, 1],
    [1, 2],
    [2, 3],
  ];
  const recordedCombines = new Set<string>();
  for (const [i, j] of stemAdjPairs) {
    const sa = stemSlots[i]!;
    const sb = stemSlots[j]!;
    const comb = STEM_FIVE_COMBINES.find(
      (c) => (c.a === sa.stem && c.b === sb.stem) || (c.a === sb.stem && c.b === sa.stem)
    );
    if (!comb) continue;
    const key = `${comb.label}:${i}-${j}`;
    if (recordedCombines.has(key)) continue;
    recordedCombines.add(key);

    const monthSupportsTransform = comb.supportMonths.includes(monthBranch);
    if (monthSupportsTransform && afterRootAndBranchRelations[comb.element] > 0) {
      afterRootAndBranchRelations[comb.element] *= 1.07;
      if (sa.element !== comb.element && afterRootAndBranchRelations[sa.element] > 0) {
        afterRootAndBranchRelations[sa.element] *= 0.94;
      }
      if (sb.element !== comb.element && afterRootAndBranchRelations[sb.element] > 0) {
        afterRootAndBranchRelations[sb.element] *= 0.94;
      }
      appliedModifiers.push(
        `天干五合：${sa.label}${sa.stem}与${sb.label}${sb.stem}邻柱${comb.label}得令助化，${comb.elementCn} ×1.07`
      );
    } else {
      if (afterRootAndBranchRelations[sa.element] > 0) {
        afterRootAndBranchRelations[sa.element] *= 0.96;
      }
      if (afterRootAndBranchRelations[sb.element] > 0) {
        afterRootAndBranchRelations[sb.element] *= 0.96;
      }
      appliedModifiers.push(
        `天干五合：${sa.label}${sa.stem}与${sb.label}${sb.stem}邻柱${comb.label}合而不化，双干气势小幅羁绊`
      );
    }
  }

  // Layer 4c: Earthly Branch Directional Three-Meetings (地支三会方局)
  const sanHuiElements = new Set<WuXing>();
  for (const group of SAN_HUI_GROUPS) {
    if (group.members.every((m) => branchSet.has(m))) {
      sanHuiElements.add(group.element);
      afterRootAndBranchRelations[group.element] *= 1.24;
      appliedModifiers.push(`地支三会：${group.label}成方，${group.elementCn} ×1.24`);
    }
  }

  // Layer 4d: Earthly Branch Relations Matrix (三合局 / 半三合 / 六合 / 多冲叠加 / 自刑)
  const sanHeGroups: ReadonlyArray<{
    members: [string, string, string];
    cardinal: string;
    element: WuXing;
    label: string;
  }> = [
    { members: ['申', '子', '辰'], cardinal: '子', element: 'water', label: '申子辰三合水局' },
    { members: ['亥', '卯', '未'], cardinal: '卯', element: 'wood', label: '亥卯未三合木局' },
    { members: ['寅', '午', '戌'], cardinal: '午', element: 'fire', label: '寅午戌三合火局' },
    { members: ['巳', '酉', '丑'], cardinal: '酉', element: 'metal', label: '巳酉丑三合金局' },
  ];

  for (const group of sanHeGroups) {
    if (sanHuiElements.has(group.element)) continue;
    const present = group.members.filter((m) => branchSet.has(m));
    if (present.length === 3) {
      afterRootAndBranchRelations[group.element] *= 1.2;
      appliedModifiers.push(`地支三合：${group.label}成局，${WUXING_CN_LABEL[group.element]} ×1.20`);
    } else if (present.length === 2 && branchSet.has(group.cardinal)) {
      // Check adjacency for half-sanhe strength
      const hasAdj = branches.some((b, idx) => {
        const next = branches[idx + 1];
        return next && present.includes(b) && present.includes(next) && b !== next;
      });
      const factor = hasAdj ? 1.11 : 1.07;
      afterRootAndBranchRelations[group.element] *= factor;
      appliedModifiers.push(
        `地支半三合：${present.join('')}半合${WUXING_CN_LABEL[group.element]}局，${WUXING_CN_LABEL[group.element]} ×${factor.toFixed(2)}`
      );
    }
  }

  const liuHePairs: ReadonlyArray<{
    a: string;
    b: string;
    effects: Array<{ element: WuXing; factor: number }>;
    label: string;
  }> = [
    { a: '子', b: '丑', effects: [{ element: 'earth', factor: 1.06 }], label: '子丑六合土' },
    { a: '寅', b: '亥', effects: [{ element: 'wood', factor: 1.08 }], label: '寅亥六合木' },
    { a: '卯', b: '戌', effects: [{ element: 'fire', factor: 1.06 }], label: '卯戌六合火' },
    { a: '辰', b: '酉', effects: [{ element: 'metal', factor: 1.08 }], label: '辰酉六合金' },
    { a: '巳', b: '申', effects: [{ element: 'water', factor: 1.06 }], label: '巳申六合水' },
    {
      a: '午',
      b: '未',
      effects: [
        { element: 'fire', factor: 1.06 },
        { element: 'earth', factor: 1.04 },
      ],
      label: '午未六合火土',
    },
  ];

  for (const pair of liuHePairs) {
    if (branchSet.has(pair.a) && branchSet.has(pair.b)) {
      const hasAdj = branches.some((b, idx) => {
        const next = branches[idx + 1];
        return next && ((b === pair.a && next === pair.b) || (b === pair.b && next === pair.a));
      });
      const adjScale = hasAdj ? 1.0 : 0.65;
      for (const eff of pair.effects) {
        const scaledFactor = 1 + (eff.factor - 1) * adjScale;
        afterRootAndBranchRelations[eff.element] *= scaledFactor;
      }
      appliedModifiers.push(`地支六合：${pair.label}${hasAdj ? '（紧贴增力）' : '（遥隔减力）'}`);
    }
  }

  const liuChongPairs: ReadonlyArray<{
    a: string;
    b: string;
    effects: Array<{ element: WuXing; factor: number }>;
    label: string;
  }> = [
    {
      a: '子',
      b: '午',
      effects: [
        { element: 'fire', factor: 0.9 },
        { element: 'water', factor: 0.95 },
      ],
      label: '子午相冲（水火激荡）',
    },
    {
      a: '丑',
      b: '未',
      effects: [
        { element: 'earth', factor: 1.05 },
        { element: 'water', factor: 0.92 },
        { element: 'fire', factor: 0.92 },
      ],
      label: '丑未相冲（土旺库开）',
    },
    {
      a: '寅',
      b: '申',
      effects: [
        { element: 'wood', factor: 0.9 },
        { element: 'metal', factor: 0.95 },
      ],
      label: '寅申相冲（金木交战）',
    },
    {
      a: '卯',
      b: '酉',
      effects: [
        { element: 'wood', factor: 0.9 },
        { element: 'metal', factor: 0.95 },
      ],
      label: '卯酉相冲（金木相克）',
    },
    {
      a: '辰',
      b: '戌',
      effects: [
        { element: 'earth', factor: 1.05 },
        { element: 'wood', factor: 0.92 },
        { element: 'metal', factor: 0.92 },
      ],
      label: '辰戌相冲（土动库开）',
    },
    {
      a: '巳',
      b: '亥',
      effects: [
        { element: 'fire', factor: 0.9 },
        { element: 'water', factor: 0.95 },
      ],
      label: '巳亥相冲（水火相激）',
    },
  ];

  for (const clash of liuChongPairs) {
    const countA = branchCounts[clash.a] ?? 0;
    const countB = branchCounts[clash.b] ?? 0;
    if (countA > 0 && countB > 0) {
      const clashPairs = countA * countB;
      const hasAdj = branches.some((b, idx) => {
        const next = branches[idx + 1];
        return next && ((b === clash.a && next === clash.b) || (b === clash.b && next === clash.a));
      });
      const intensity = Math.min(2.1, (hasAdj ? 1.0 : 0.72) * (1 + 0.42 * (clashPairs - 1)));
      for (const eff of clash.effects) {
        const adjustedFactor = clamp(1 + (eff.factor - 1) * intensity, 0.72, 1.12);
        afterRootAndBranchRelations[eff.element] *= adjustedFactor;
      }
      const multiTag =
        clashPairs > 1 ? `（多冲叠加 ${countA}:${countB}）` : hasAdj ? '（邻柱紧冲）' : '（隔柱遥冲）';
      appliedModifiers.push(`地支六冲：${clash.label}${multiTag}`);
    }
  }

  // Self-punishment & repeated branch stacking (自刑 / 伏吟重复地支)
  for (const [br, info] of Object.entries(SELF_PUNISH_BRANCHES)) {
    const cnt = branchCounts[br] ?? 0;
    if (cnt >= 2) {
      const factor = cnt >= 3 ? 0.96 : 0.98;
      afterRootAndBranchRelations[info.element] *= factor;
      appliedModifiers.push(`地支自刑：${info.label}（原局 ${cnt} 支同现，气机内耗微调）`);
    }
  }

  // Wet Earth (辰丑) vs Dry Earth (未戌) subtle moisture physics
  const wetEarthCnt = branches.filter((b) => WET_EARTH_BRANCHES.has(b)).length;
  const dryEarthCnt = branches.filter((b) => DRY_EARTH_BRANCHES.has(b)).length;
  if (dryEarthCnt >= 2 && dryEarthCnt > wetEarthCnt) {
    if (afterRootAndBranchRelations.fire > 0) afterRootAndBranchRelations.fire *= 1.03;
    if (afterRootAndBranchRelations.water > 0) afterRootAndBranchRelations.water *= 0.96;
    appliedModifiers.push(`燥土效应：未戌燥土多见（${dryEarthCnt} 支），助火脆金耗润`);
  } else if (wetEarthCnt >= 2 && wetEarthCnt > dryEarthCnt) {
    if (afterRootAndBranchRelations.fire > 0) afterRootAndBranchRelations.fire *= 0.96;
    if (afterRootAndBranchRelations.water > 0) afterRootAndBranchRelations.water *= 1.03;
    appliedModifiers.push(`湿土效应：辰丑湿土多见（${wetEarthCnt} 支），晦火蓄水护金`);
  }

  // Clamp non-negative and normalize to sum = 100.00
  const rawScores = createZeroWuXingMap();
  let totalRaw = 0;
  for (const el of WUXING_LIST) {
    rawScores[el] = roundTo(Math.max(0, afterRootAndBranchRelations[el]), 4);
    totalRaw += rawScores[el];
  }

  const normalizedPercentages = createZeroWuXingMap();
  if (totalRaw > 0) {
    let runningSum = 0;
    let maxEl: WuXing = 'wood';
    let maxVal = -1;
    for (const el of WUXING_LIST) {
      const pct = roundTo((rawScores[el] / totalRaw) * 100, 2);
      normalizedPercentages[el] = pct;
      runningSum += pct;
      if (rawScores[el] > maxVal) {
        maxVal = rawScores[el];
        maxEl = el;
      }
    }
    const residual = roundTo(100 - runningSum, 2);
    if (residual !== 0) {
      normalizedPercentages[maxEl] = roundTo(normalizedPercentages[maxEl] + residual, 2);
    }
  }

  return {
    rawScores,
    normalizedPercentages,
    layerBreakdown: {
      basePositionWeights,
      afterHiddenStems: roundWuXingMap(afterHiddenStems, 4),
      afterSeasonalStrength: roundWuXingMap(afterSeasonalStrength, 4),
      afterRootAndBranchRelations: roundWuXingMap(afterRootAndBranchRelations, 4),
      isSeasonalEarthMonth,
      appliedModifiers,
    },
  };
}

// ============================================================================
// Step 3: Dimension 1 — Planetary Resonance Sensitivity (Strictly Separate)
// ============================================================================

function computeResonanceProfiles(
  physical: PhysicalAstroPayload,
  quantification: FiveElementQuantification
): Record<FivePlanetId, PlanetResonanceProfile> {
  const result = {} as Record<FivePlanetId, PlanetResonanceProfile>;

  for (const { planet, easternName, element } of PLANET_WUXING_MAP) {
    const state = physical.geocentric[planet];
    const elementPercentage = quantification.normalizedPercentages[element];
    const baseMultiplier = roundTo(elementPercentage / 20, 4);

    // Restrained natal physical modifiers (±0.05 ~ ±0.10)
    const motionModifier = state.isStationary ? 0.1 : state.isRetrograde ? 0.06 : 0;
    const horizonModifier = state.isAboveHorizon ? 0.05 : -0.05;
    const resonanceWeight = roundTo(
      Math.max(0.05, baseMultiplier + motionModifier + horizonModifier),
      4
    );

    result[planet] = {
      planet,
      easternName,
      element,
      elementPercentage,
      baseMultiplier,
      motionModifier,
      horizonModifier,
      resonanceWeight,
    };
  }

  return result;
}

// ============================================================================
// Step 4: Dimension 2 — Climate & Balance Need (Anti-Naive-Deficiency Engine)
// ============================================================================

function classifyDayMasterStrength(supportRatio: number): DayMasterStrength {
  if (supportRatio < 0.25) return 'very_weak';
  if (supportRatio < 0.42) return 'weak';
  if (supportRatio <= 0.58) return 'balanced';
  if (supportRatio <= 0.72) return 'strong';
  return 'very_strong';
}

function computeBalanceNeed(
  bazi: BaZiChart,
  quantification: FiveElementQuantification,
  physical?: PhysicalAstroPayload
): BalanceNeedProfile {
  const pct = quantification.normalizedPercentages;
  const raw = quantification.rawScores;
  const totalRaw = WUXING_LIST.reduce((acc, el) => acc + raw[el], 0);

  const dmStem = bazi.dayMaster.stem;
  const dm = bazi.dayMaster.element;
  const peer = dm;
  const resource = GENERATED_BY[dm];
  const output = GENERATES[dm];
  const wealth = CONTROLS[dm];
  const power = CONTROLLED_BY[dm];

  const pillars = [bazi.pillars.year, bazi.pillars.month, bazi.pillars.day, bazi.pillars.hour];
  const branches = pillars.map((p) => p.branch);
  const branchSet = new Set(branches);
  const otherStems = [bazi.pillars.year, bazi.pillars.month, bazi.pillars.hour];
  const monthBranch = bazi.pillars.month.branch;

  // Optional experimental Southern Hemisphere seasonal climate mirror (for latitude < -23.4367°)
  const isSouthernMirror = Boolean(
    physical?.input.southernHemisphereClimateMirror && physical.input.latitude < -TROPIC_LATITUDE_DEG
  );
  const climateBranch = isSouthernMirror ? (OPPOSITE_BRANCH_MAP[monthBranch] ?? monthBranch) : monthBranch;

  // Compute Day Stem self contribution and exclude it from dayMasterSupportRatio (Lever 1)
  const seasonalMult = SEASONAL_STRENGTH_TABLE[monthBranch]!;
  const clashedIndices = new Set<number>();
  for (let i = 0; i < branches.length; i++) {
    const partner = CLASH_PARTNER_MAP[branches[i]!];
    if (partner && branchSet.has(partner)) clashedIndices.add(i);
  }
  const branchSlots = pillars.map((pillar) => ({ pillar }));
  const dmRootScore = computeStemRootStrength(2, dm, branchSlots, clashedIndices);
  const dmRootFactor = dmRootScore > 0 ? Math.min(0.22, 0.06 + dmRootScore * 0.14) : -0.16;
  const dayStemSelfRaw = 10 * seasonalMult[dm] * (1 + dmRootFactor);
  const effectivePeerRaw = Math.max(0, raw[peer] - dayStemSelfRaw);
  const effectiveTotalRaw = Math.max(1, totalRaw - dayStemSelfRaw);

  // Detect main root & strong adjacent resource for special-pattern gating (P0-1)
  const hasMainRoot = pillars.some((p) =>
    p.hiddenStems.some((hs) => hs.role === 'main' && hs.element === dm)
  );
  const hasAdjacentResourceStem =
    (bazi.pillars.month.stemElement === resource || bazi.pillars.hour.stemElement === resource) &&
    pct[resource] >= 12;
  const hasStrongBranchResource =
    bazi.pillars.day.hiddenStems.some((hs) => hs.role === 'main' && hs.element === resource) ||
    bazi.pillars.month.hiddenStems.some((hs) => hs.role === 'main' && hs.element === resource);
  const hasStrongAdjacentResource = hasAdjacentResourceStem || hasStrongBranchResource;

  // Excessive-resource burying Day Master diagnostic (印多为病，如厚土埋金)
  const isExcessiveResource =
    pct[resource] >= 46 && pct[peer] <= 18 && raw[resource] >= 2.5 * Math.max(1, effectivePeerRaw);

  // Branch-root counts used for both strength-floor protection (P1-3) and Dominant-One gating
  const monthMainIsDm = bazi.pillars.month.hiddenStems.some(
    (hs) => hs.role === 'main' && hs.element === dm
  );
  const dmMainBranchCount = pillars.filter((p) =>
    p.hiddenStems.some((hs) => hs.role === 'main' && hs.element === dm)
  ).length;
  const supportMainBranchCount = pillars.filter((p) =>
    p.hiddenStems.some((hs) => hs.role === 'main' && (hs.element === dm || hs.element === resource))
  ).length;
  const hasOpposingMainBranch = pillars.some((p) =>
    p.hiddenStems.some((hs) => hs.role === 'main' && (hs.element === power || hs.element === wealth))
  );
  const opposingPct = pct[power] + pct[wealth];

  const rawSupportRatio = clamp((raw[resource] + effectivePeerRaw) / effectiveTotalRaw, 0, 1);
  // Subtle root calibration: strong main roots slightly bolster true standing, floating stems slightly trim
  const rootAdj = hasMainRoot ? 0.02 : dmRootScore === 0 ? -0.015 : 0;
  const dayMasterSupportRatio =
    totalRaw > 0 ? roundTo(clamp(rawSupportRatio + rootAdj, 0, 1), 4) : 0.5;
  let dayMasterStrength = classifyDayMasterStrength(dayMasterSupportRatio);
  // P1-3: When Day Master holds Month Lu/Ren + >=3 same-element branches and opposing Wealth/Power is tiny (<5%),
  // NEVER classify as 'balanced' (e.g. 1978-06-13 11:30 戊午 戊午 丙午 甲午)!
  if (monthMainIsDm && dmMainBranchCount >= 3 && opposingPct < 5) {
    dayMasterStrength = !hasOpposingMainBranch ? 'very_strong' : 'strong';
  } else if (monthMainIsDm && supportMainBranchCount >= 3 && opposingPct < 10 && dayMasterStrength === 'balanced') {
    dayMasterStrength = 'strong';
  }

  // Earth humidity diagnostic (湿土 辰/丑 vs 燥土 未/戌)
  let wetWeight = 0;
  let dryWeight = 0;
  for (let i = 0; i < branches.length; i++) {
    const w = i === 1 ? 2 : 1;
    if (WET_EARTH_BRANCHES.has(branches[i]!)) wetWeight += w;
    if (DRY_EARTH_BRANCHES.has(branches[i]!)) dryWeight += w;
  }
  const earthHumidity: 'wet' | 'dry' | 'mixed' =
    dryWeight > wetWeight ? 'dry' : wetWeight > dryWeight ? 'wet' : 'mixed';

  // 《穷通宝鉴》 10×12 climate-tuning reference
  const qtEntry = QIONGTONG_TABLE[dmStem]?.[climateBranch] ?? {
    gods: [output, resource],
    note: `${climateBranch}月${dmStem}日主宜兼顾寒暖调候与五行流通`,
  };
  const tiaoHouReference: BaZiTiaoHouReference = {
    dayMasterStem: dmStem,
    monthBranch: climateBranch,
    primaryGods: [...qtEntry.gods],
    noteCn: `${qtEntry.note}（《穷通宝鉴》${dmStem}生${climateBranch}月参考）`,
  };

  // 1. Seasonal Climate Evaluation (月令寒暖燥湿 + 湿土/燥土细分)
  const climateScores = createZeroWuXingMap();
  let seasonalClimate: SeasonalClimate = 'mild_balanced';
  let climateNote = '';
  const mirrorPrefix = isSouthernMirror
    ? `【南半球季节气候镜像（实验性）：月令${monthBranch}按对冲${climateBranch}季评估】`
    : '';

  // P2-2: Double-Hai clashing Si (双亥冲巳灭火) with Metal+Water >= 50% extinguishes summer heat into cool/balanced climate
  const haiCount = branches.filter((b) => b === '亥').length;
  const isHaiExtinguishSi =
    climateBranch === '巳' && haiCount >= 2 && pct.water + pct.metal >= 50;

  const isScorchingSummer =
    (climateBranch === '巳' || climateBranch === '午' || climateBranch === '未') &&
    !(pct.water >= 35 && pct.fire < 20) &&
    !isHaiExtinguishSi;
  const isDryAutumnFire = climateBranch === '戌' && pct.fire >= 25 && pct.water <= 12;
  const isFreezingWinter =
    (climateBranch === '亥' || climateBranch === '子' || climateBranch === '丑') &&
    !(pct.fire >= 35 && pct.water < 20);
  const isColdDryAutumn =
    (climateBranch === '戌' && !isDryAutumnFire && pct.water < 20) ||
    ((climateBranch === '申' || climateBranch === '酉') && pct.water < 12 && pct.fire < 15);
  const isWarmDampSpring =
    (climateBranch === '辰' && (pct.water >= 15 || pct.fire < 20)) ||
    ((climateBranch === '寅' || climateBranch === '卯') && pct.water >= 25 && pct.fire < 15);

  if (isHaiExtinguishSi) {
    seasonalClimate = pct.water >= 35 && pct.fire < 20 ? 'cold_wet' : 'mild_balanced';
    climateScores.fire = 0.25;
    climateScores.wood = 0.2;
    climateScores.earth = 0.12;
    climateScores.water = -0.18;
    climateScores.metal = -0.1;
    climateNote = `${mirrorPrefix}巳月虽临夏令，但原局双亥冲巳灭火且金水过半（${(pct.water + pct.metal).toFixed(1)}%），炎燥之气已显著折减并转偏凉中和，调候宜温润流通、慎防寒水再过泛。`;
  } else if (isScorchingSummer || isDryAutumnFire) {
    seasonalClimate = 'hot_dry';
    climateScores.water = 0.75;
    climateScores.metal = 0.45;
    climateScores.fire = -0.7;
    climateScores.wood = -0.45;
    climateScores.earth = earthHumidity === 'dry' ? -0.35 : -0.15;
    climateNote = `${mirrorPrefix}${climateBranch}月火旺${earthHumidity === 'dry' ? '且见未戌燥土' : '土偏燥'}，局势炎热干燥，调候首重水润降温、金泄燥土以生水源；木虽可能占比偏低，但在炎燥之局中易助火增焰，严禁盲目“缺木补木”。`;
  } else if (isFreezingWinter) {
    seasonalClimate = 'cold_wet';
    climateScores.fire = 0.75;
    climateScores.wood = 0.35;
    climateScores.earth = earthHumidity === 'dry' ? 0.25 : earthHumidity === 'wet' ? -0.1 : 0.12;
    climateScores.water = -0.6;
    climateScores.metal = -0.35;
    climateNote = `${mirrorPrefix}${climateBranch}月寒水当令${earthHumidity === 'wet' ? '兼辰丑湿土偏寒' : ''}，局势偏阴寒湿冷，调候首重火暖照耀、木生火通气，慎防寒金再生冻水加剧寒滞。`;
  } else if (isColdDryAutumn) {
    seasonalClimate = 'cold_dry';
    climateScores.water = 0.4;
    climateScores.fire = 0.35;
    climateScores.wood = 0.05;
    climateScores.metal = -0.2;
    climateScores.earth = earthHumidity === 'dry' ? -0.25 : -0.12;
    climateNote = `${mirrorPrefix}${climateBranch}月秋金肃降偏凉燥，宜以火温金、以水润燥，维持局势温润流通。`;
  } else if (isWarmDampSpring) {
    seasonalClimate = 'warm_damp';
    climateScores.fire = 0.45;
    climateScores.metal = 0.2;
    climateScores.wood = 0.05;
    climateScores.earth = -0.1;
    climateScores.water = -0.35;
    climateNote = `${mirrorPrefix}${climateBranch}月春气湿润（辰丑湿土蓄水），宜以火暖局除湿、适度以金疏剪，忌水势过泛。`;
  } else {
    seasonalClimate = 'mild_balanced';
    if (climateBranch === '寅' || climateBranch === '卯') {
      climateScores.fire = 0.2;
      climateScores.metal = 0.15;
      climateScores.wood = -0.1;
      climateScores.water = -0.05;
      climateNote = `${mirrorPrefix}${climateBranch}月春木生发，寒暖相对中和，以扶抑平衡与食伤吐秀为主。`;
    } else if (climateBranch === '申' || climateBranch === '酉') {
      climateScores.fire = 0.2;
      climateScores.water = 0.2;
      climateScores.metal = -0.15;
      climateScores.wood = 0.05;
      climateScores.earth = -0.05;
      climateNote = `${mirrorPrefix}${climateBranch}月秋金清肃，气候大致中和，宜火水轻调兼顾日主扶抑。`;
    } else {
      climateNote = `${mirrorPrefix}${climateBranch}月命局寒暖燥湿已自然制衡，调候压力温和，以日主扶抑与五行流通为主。`;
    }
  }

  // 2. P0-1 Special Pattern Pre-Router (从格 / 假从格 / 专旺格 / 化气格)
  let specialPattern: BaZiSpecialPatternInfo = {
    type: 'regular',
    labelCn: '扶抑调候正格',
    isQuasiFollow: false,
    confidenceNote: '原局日主有根或生扶适度，按经典扶抑配合《穷通宝鉴》寒暖调候综合取喜忌。',
    dominantElements: [],
  };

  const scores = createZeroWuXingMap();

  const nonSupportEls: WuXing[] = [output, wealth, power];
  const nonSupportTotal = nonSupportEls.reduce((acc, el) => acc + raw[el], 0);
  const revealedSupportStems = otherStems.filter((p) => p.stemElement === peer || p.stemElement === resource).length;

  // Check A: Follow Chart (从格 / 假从格)
  const isFollowCandidate = dayMasterSupportRatio < 0.16 && !hasMainRoot && !hasStrongAdjacentResource;

  // Check B: Transform-Qi Chart (化气格: 日干与月/时干五合 + 月令得化 + 无强克破化 + 日主无强本气根)
  const adjacentCombine = [bazi.pillars.month, bazi.pillars.hour]
    .map((p) =>
      STEM_FIVE_COMBINES.find(
        (c) => (c.a === dmStem && c.b === p.stem) || (c.a === p.stem && c.b === dmStem)
      )
    )
    .find((c): c is (typeof STEM_FIVE_COMBINES)[number] => Boolean(c));
  const isTransformCandidate =
    !isFollowCandidate &&
    Boolean(adjacentCombine) &&
    adjacentCombine!.supportMonths.includes(monthBranch) &&
    !hasMainRoot &&
    dayMasterSupportRatio < 0.24 &&
    !otherStems.some((p) => p.stemElement === CONTROLLED_BY[adjacentCombine!.element]);

  // Check C: Dominant-One Chart (专旺格 & P1-3 专旺兼食伤泄秀)
  // Pure Dominant-One: supportRatio > 78% + 成方成局/多支同气 + 无透干强官杀逆克
  // Output-Shining Dominant-One (专旺兼食伤泄秀，如 戊午 戊午 丙午 甲午):
  //   dm+resource+output >= 92% && supportRatio >= 52% && monthMainIsDm && >=3 support main branches
  //   && !hasRevealedPowerStem && !hasOpposingMainBranch && pct[power] < 3 && pct[wealth] < 3
  const hasSupportSanHuiOrSanHe =
    SAN_HUI_GROUPS.some(
      (g) => (g.element === dm || g.element === resource) && g.members.every((m) => branchSet.has(m))
    ) ||
    [
      { members: ['申', '子', '辰'], el: 'water' as WuXing },
      { members: ['亥', '卯', '未'], el: 'wood' as WuXing },
      { members: ['寅', '午', '戌'], el: 'fire' as WuXing },
      { members: ['巳', '酉', '丑'], el: 'metal' as WuXing },
    ].some((g) => (g.el === dm || g.el === resource) && g.members.every((m) => branchSet.has(m)));
  const hasRevealedPowerStem = otherStems.some((p) => p.stemElement === power);
  const supportPlusOutputPct = pct[dm] + pct[resource] + pct[output];
  const isPureDominantOne =
    dayMasterSupportRatio > 0.78 &&
    (hasSupportSanHuiOrSanHe || supportMainBranchCount >= 3) &&
    !hasRevealedPowerStem &&
    !isExcessiveResource;
  const isOutputShiningDominantOne =
    supportPlusOutputPct >= 92 &&
    dayMasterSupportRatio >= 0.52 &&
    monthMainIsDm &&
    supportMainBranchCount >= 3 &&
    !hasRevealedPowerStem &&
    !hasOpposingMainBranch &&
    pct[power] < 3 &&
    pct[wealth] < 3 &&
    !isExcessiveResource;
  const isDominantOneCandidate = isPureDominantOne || isOutputShiningDominantOne;

  if (isFollowCandidate && nonSupportTotal > 0) {
    const sortedNonSupport = [...nonSupportEls].sort((a, b) => raw[b] - raw[a]);
    const top1 = sortedNonSupport[0]!;
    const top2 = sortedNonSupport[1]!;
    const top1Share = raw[top1] / nonSupportTotal;
    const isSingleDominant = top1Share >= 0.58 && raw[top1] >= 1.5 * Math.max(1, raw[top2]);
    const isQuasiFollow = dayMasterSupportRatio >= 0.08 || revealedSupportStems > 0 || dmRootScore > 0;
    const prefix = isQuasiFollow ? '假' : '';

    if (isSingleDominant && top1 === wealth) {
      specialPattern = {
        type: 'follow_wealth',
        labelCn: `${prefix}从财格`,
        isQuasiFollow,
        dominantElements: [wealth, output],
        confidenceNote: isQuasiFollow
          ? `本局生扶极微（${(dayMasterSupportRatio * 100).toFixed(1)}%）且地支无本气根，主轨按「假从财格」顺旺财食伤取喜（喜${WUXING_CN_LABEL[wealth]}、${WUXING_CN_LABEL[output]}，忌${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[resource]}破格）；因原局尚有微根/透比，行强比印运时存在破格转扶抑的双轨可能。`
          : `日主绝根无依、财星独旺成势，按「从财格」弃命从财，顺势喜${WUXING_CN_LABEL[wealth]}与${WUXING_CN_LABEL[output]}，大忌${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[resource]}逆势犯旺。`,
      };
      scores[wealth] = 0.85;
      scores[output] = 0.62;
      scores[power] = 0.12;
      scores[peer] = -0.82;
      scores[resource] = -0.75;
    } else if (isSingleDominant && top1 === power) {
      specialPattern = {
        type: 'follow_power',
        labelCn: `${prefix}从杀格`,
        isQuasiFollow,
        dominantElements: [power, wealth],
        confidenceNote: isQuasiFollow
          ? `本局生扶极微（${(dayMasterSupportRatio * 100).toFixed(1)}%）且无本气根，主轨按「假从杀格」顺官杀财星之势取喜；因存在微弱印比牵连，岁运见强印比时须留意双轨破格波动。`
          : `日主极弱无根、官杀独盛成势，按「从杀格」顺势喜${WUXING_CN_LABEL[power]}与${WUXING_CN_LABEL[wealth]}，大忌${WUXING_CN_LABEL[output]}、${WUXING_CN_LABEL[peer]}逆克犯旺。`,
      };
      scores[power] = 0.85;
      scores[wealth] = 0.65;
      scores[resource] = -0.35;
      scores[peer] = -0.75;
      scores[output] = -0.82;
    } else if (isSingleDominant && top1 === output) {
      specialPattern = {
        type: 'follow_output',
        labelCn: `${prefix}从儿格`,
        isQuasiFollow,
        dominantElements: [output, wealth],
        confidenceNote: isQuasiFollow
          ? `本局生扶极微且食伤吐秀成势，主轨按「假从儿格」顺食伤生财取喜；临强印运时存在双轨转扶抑可能。`
          : `日主从旺食伤泄秀，按「从儿格」喜${WUXING_CN_LABEL[output]}、${WUXING_CN_LABEL[wealth]}及${WUXING_CN_LABEL[peer]}，最忌${WUXING_CN_LABEL[resource]}枭印夺食与${WUXING_CN_LABEL[power]}官杀破局。`,
      };
      scores[output] = 0.85;
      scores[wealth] = 0.65;
      scores[peer] = 0.22;
      scores[resource] = -0.85;
      scores[power] = -0.72;
    } else {
      // Multi-force Follow Momentum (从势格 / 从财官格，如 1998-06-15 戊寅 戊午 癸巳 戊午)
      const top3 = sortedNonSupport[2]!;
      const top3Bridges = GENERATES[top3] === top1 || GENERATES[top3] === top2;
      const combineNote = adjacentCombine ? `（兼见${adjacentCombine.label}助势）` : '';
      specialPattern = {
        type: 'follow_momentum',
        labelCn: `${prefix}从势格`,
        isQuasiFollow,
        dominantElements: [top1, top2],
        confidenceNote: isQuasiFollow
          ? `本局生扶极微（${(dayMasterSupportRatio * 100).toFixed(1)}%）且地支无本气根，财官食伤多势并旺${combineNote}，主轨按「假从势格」顺旺势取${WUXING_CN_LABEL[top1]}、${WUXING_CN_LABEL[top2]}为喜，忌${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[resource]}逆势犯旺（双轨提示：逢强比印岁运须防破格震荡）。`
          : `日主无根无强印贴身，${WUXING_CN_LABEL[top1]}与${WUXING_CN_LABEL[top2]}聚势成象${combineNote}，按「从势格」弃命顺势取喜（喜${WUXING_CN_LABEL[top1]}、${WUXING_CN_LABEL[top2]}，忌${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[resource]}逆势冲克）。`,
      };
      scores[top1] = 0.84;
      scores[top2] = 0.72;
      scores[top3] = top3Bridges ? 0.24 : -0.05;
      scores[peer] = -0.85;
      scores[resource] = -0.78;
    }
    climateNote = `${specialPattern.labelCn}优先顺旺势取喜：${specialPattern.confidenceNote}`;
  } else if (isTransformCandidate && adjacentCombine) {
    const transEl = adjacentCombine.element;
    const genTrans = GENERATED_BY[transEl];
    const ctrlTrans = CONTROLLED_BY[transEl];
    const outTrans = GENERATES[transEl];
    specialPattern = {
      type: 'transform_qi',
      labelCn: `${adjacentCombine.label}化气格`,
      isQuasiFollow: true,
      dominantElements: [transEl, genTrans],
      confidenceNote: `日干邻柱${adjacentCombine.label}且得${monthBranch}月令助化、无强克破化，主轨按化气顺${WUXING_CN_LABEL[transEl]}气取喜，大忌${WUXING_CN_LABEL[ctrlTrans]}克破化神（双轨提示：行破化岁运时回归扶抑）。`,
    };
    scores[transEl] = 0.82;
    scores[genTrans] = 0.62;
    scores[outTrans] = 0.28;
    scores[ctrlTrans] = -0.85;
    for (const el of WUXING_LIST) {
      if (scores[el] === 0) scores[el] = -0.25;
    }
    climateNote = `${specialPattern.labelCn}：${specialPattern.confidenceNote}`;
  } else if (isDominantOneCandidate) {
    dayMasterStrength = 'very_strong';
    const dominantNames: Record<WuXing, string> = {
      wood: '曲直专旺格',
      fire: '炎上专旺格',
      earth: '稼穑专旺格',
      metal: '从革专旺格',
      water: '润下专旺格',
    };
    const labelSuffix = isOutputShiningDominantOne && !isPureDominantOne ? '（兼食伤泄秀）' : '';
    specialPattern = {
      type: 'dominant_one',
      labelCn: `${dominantNames[dm]}${labelSuffix}`,
      isQuasiFollow: false,
      dominantElements: [peer, output, resource],
      confidenceNote:
        isOutputShiningDominantOne && !isPureDominantOne
          ? `本局月令得禄刃且多支同气，印比与食伤合计占比达 ${supportPlusOutputPct.toFixed(1)}%（财官极微且无实根），按「${dominantNames[dm]}兼食伤泄秀」顺其专旺泄秀之势，喜${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[output]}与${WUXING_CN_LABEL[resource]}，大忌${WUXING_CN_LABEL[power]}官杀逆克犯旺。`
          : `本局生扶占比达 ${(dayMasterSupportRatio * 100).toFixed(1)}% 且地支成方成势、无透干强官杀逆克，按「${dominantNames[dm]}」顺其专旺之气，喜${WUXING_CN_LABEL[peer]}、${WUXING_CN_LABEL[resource]}及${WUXING_CN_LABEL[output]}泄秀，大忌${WUXING_CN_LABEL[power]}官杀犯旺。`,
    };
    scores[peer] = 0.76;
    scores[output] = 0.72;
    scores[resource] = 0.56;
    scores[wealth] = -0.45;
    scores[power] = -0.9;
    climateNote = `${specialPattern.labelCn}：${specialPattern.confidenceNote}`;
  } else {
    // Regular Fuyi (扶抑) + Seasonal Climate + 《穷通宝鉴》 10×12 tuning
    const fuyiScores = createZeroWuXingMap();
    if (isExcessiveResource) {
      // 印多为病（如厚土埋金）：忌重印再埋，喜财星疏印、食伤泄秀淘洗
      fuyiScores[wealth] = 0.68;
      fuyiScores[output] = 0.62;
      fuyiScores[peer] = 0.15;
      fuyiScores[power] = -0.25;
      fuyiScores[resource] = -0.82;
      climateNote = `${climateNote} 原局${WUXING_CN_LABEL[resource]}印偏厚形成「印重埋身」，忌再助${WUXING_CN_LABEL[resource]}，喜以${WUXING_CN_LABEL[wealth]}疏通、${WUXING_CN_LABEL[output]}泄秀淘洗。`;
    } else if (dayMasterStrength === 'very_strong' || dayMasterStrength === 'strong') {
      const k = dayMasterStrength === 'very_strong' ? 0.65 : 0.45;
      fuyiScores[output] = k * 0.9;
      fuyiScores[wealth] = k * 0.85;
      fuyiScores[power] = k * 0.75;
      fuyiScores[peer] = -k * 0.95;
      fuyiScores[resource] = -k * 0.85;
    } else if (dayMasterStrength === 'very_weak' || dayMasterStrength === 'weak') {
      const k = dayMasterStrength === 'very_weak' ? 0.6 : 0.45;
      fuyiScores[resource] = k * 0.95;
      fuyiScores[peer] = k * 0.85;
      fuyiScores[power] = -k * 0.85;
      fuyiScores[wealth] = -k * 0.7;
      fuyiScores[output] = -k * 0.65;
    } else {
      fuyiScores[output] = 0.15;
      fuyiScores[resource] = 0.1;
    }

    const qiongTongScores = createZeroWuXingMap();
    qtEntry.gods.forEach((g, idx) => {
      qiongTongScores[g] = idx === 0 ? 0.55 : idx === 1 ? 0.32 : 0.16;
    });

    const isExtremeClimate = seasonalClimate === 'hot_dry' || seasonalClimate === 'cold_wet';
    const climateWeight = isExtremeClimate ? 0.68 : 0.38;
    const fuyiWeight = isExtremeClimate ? 0.52 : 0.72;
    const qtWeight = 0.22;

    for (const el of WUXING_LIST) {
      scores[el] = roundTo(
        clamp(
          climateWeight * climateScores[el] +
            fuyiWeight * fuyiScores[el] +
            qtWeight * qiongTongScores[el],
          -1,
          1
        ),
        4
      );
    }

    // Classical Safeguard 1: Scorching Fire-Dry Blaze (火炎土燥 · 燥木焚火) for regular charts
    // Note: only penalize wood when earth isn't burying a metal DM needing wood to dredge earth,
    // OR when wood is genuinely 0 / scorching fire-dominant chart (GC-15, GC-16).
    const isFireEarthBlaze =
      seasonalClimate === 'hot_dry' && (pct.fire >= 28 || pct.fire + pct.earth >= 60) && pct.water <= 15;
    if (isFireEarthBlaze) {
      if (!(isExcessiveResource && wealth === 'wood' && pct.wood > 5)) {
        scores.wood = roundTo(Math.min(scores.wood, -0.35), 4);
      }
      scores.fire = roundTo(Math.min(scores.fire, -0.55), 4);
      scores.water = roundTo(Math.max(scores.water, 0.55), 4);
      scores.metal = roundTo(Math.max(scores.metal, 0.35), 4);
      if (isExcessiveResource) {
        scores[resource] = roundTo(Math.min(scores[resource], -0.45), 4);
      }
    }

    // Classical Safeguard 2: Freezing Winter Ice-Lock (水冷金寒 · 寒金生水) for regular charts
    const isFreezingWaterSurge =
      seasonalClimate === 'cold_wet' && (pct.water >= 30 || pct.water + pct.metal >= 60) && pct.fire <= 15;
    if (isFreezingWaterSurge) {
      scores.metal = roundTo(Math.min(scores.metal, -0.3), 4);
      scores.water = roundTo(Math.min(scores.water, -0.5), 4);
      scores.fire = roundTo(Math.max(scores.fire, 0.55), 4);
    }
  }

  // 6. Partition into favorable / unfavorable / neutral
  const favorableElements: WuXing[] = [];
  const unfavorableElements: WuXing[] = [];
  const neutralElements: WuXing[] = [];

  for (const el of WUXING_LIST) {
    if (scores[el] >= 0.2) {
      favorableElements.push(el);
    } else if (scores[el] <= -0.2) {
      unfavorableElements.push(el);
    } else {
      neutralElements.push(el);
    }
  }

  favorableElements.sort((a, b) => scores[b] - scores[a]);
  unfavorableElements.sort((a, b) => scores[a] - scores[b]);
  neutralElements.sort((a, b) => scores[b] - scores[a]);

  if (favorableElements.length === 0) {
    const bestNeutral = neutralElements.shift();
    if (bestNeutral) {
      favorableElements.push(bestNeutral);
    }
  }

  // 7. P0-2 Diagnostic Guardrail: explicit rejectedScarceElements guaranteed disjoint from favorableElements
  const sortedByPct = [...WUXING_LIST].sort((a, b) => pct[a] - pct[b]);
  const lowestElement = sortedByPct[0]!;
  const rejectedScarceElements = sortedByPct.filter(
    (el) => !favorableElements.includes(el) && scores[el] <= 0 && (pct[el] < 12 || el === lowestElement)
  );
  const antiNaiveDeficiencyTriggered = rejectedScarceElements.length > 0;

  return {
    dayMasterStrength,
    dayMasterSupportRatio,
    seasonalClimate,
    climateNote,
    favorableElements,
    unfavorableElements,
    neutralElements,
    scores,
    antiNaiveDeficiencyTriggered,
    rejectedScarceElements,
    specialPattern,
    tiaoHouReference,
    earthHumidity,
    isExcessiveResource,
  };
}

// ============================================================================
// Public Export Contract
// ============================================================================

export function computeBaZiAndQuantification(
  physical: PhysicalAstroPayload,
  referenceUtcIso?: string
): BaZiQuantificationResult {
  const effectiveReferenceUtc =
    referenceUtcIso ?? physical.transits.range.startUtc ?? physical.time.utcIso;

  const bazi = computeBaZiChart(physical, effectiveReferenceUtc);
  const quantification = computeFiveElementQuantification(bazi);
  const resonanceProfiles = computeResonanceProfiles(physical, quantification);
  const balanceNeed = computeBalanceNeed(bazi, quantification, physical);

  return {
    bazi,
    quantification,
    resonanceProfiles,
    balanceNeed,
  };
}
