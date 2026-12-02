// @ts-expect-error lunar-javascript does not ship TypeScript declarations
import { Solar as RawSolar } from 'lunar-javascript';
import knowledgeDict from '../data/knowledgeDict.json';
import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiPillar,
  BaZiQuantificationResult,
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
  const TROPIC_LATITUDE_DEG = 23.4367;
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

  // 5. DaYun (10-year major luck cycles) anchored on exact UTC+8 instant
  const genderCode = physical.input.gender === 'male' ? 1 : 0;
  const yun = ecUtc8.getYun(genderCode);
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

  const stemSlots: Array<{ label: string; stem: string; element: WuXing; weight: number }> = [
    { label: '年干', stem: bazi.pillars.year.stem, element: bazi.pillars.year.stemElement, weight: basePositionWeights.yearStem },
    { label: '月干', stem: bazi.pillars.month.stem, element: bazi.pillars.month.stemElement, weight: basePositionWeights.monthStem },
    { label: '日干', stem: bazi.pillars.day.stem, element: bazi.pillars.day.stemElement, weight: basePositionWeights.dayStem },
    { label: '时干', stem: bazi.pillars.hour.stem, element: bazi.pillars.hour.stemElement, weight: basePositionWeights.hourStem },
  ];

  const branchSlots: Array<{ label: string; pillar: BaZiPillar; weight: number }> = [
    { label: '年支', pillar: bazi.pillars.year, weight: basePositionWeights.yearBranch },
    { label: '月支', pillar: bazi.pillars.month, weight: basePositionWeights.monthBranch },
    { label: '日支', pillar: bazi.pillars.day, weight: basePositionWeights.dayBranch },
    { label: '时支', pillar: bazi.pillars.hour, weight: basePositionWeights.hourBranch },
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

  // Layer 4a: Stem Root Resonance (通根 ×1.15 vs 虚浮 ×0.85)
  const afterRootAndBranchRelations: Record<WuXing, number> = { ...afterSeasonalStrength };
  const branchHiddenElements = new Set<WuXing>();
  for (const b of branchSlots) {
    for (const hs of b.pillar.hiddenStems) {
      branchHiddenElements.add(hs.element);
    }
  }

  for (const s of stemSlots) {
    const seasonalStemWeight = s.weight * seasonalMultipliers[s.element];
    if (branchHiddenElements.has(s.element)) {
      afterRootAndBranchRelations[s.element] += seasonalStemWeight * 0.15;
      appliedModifiers.push(`通根共振：${s.label}「${s.stem}」地支有根，该干得分 ×1.15`);
    } else {
      afterRootAndBranchRelations[s.element] -= seasonalStemWeight * 0.15;
      appliedModifiers.push(`虚浮无根：${s.label}「${s.stem}」地支无根，该干得分 ×0.85`);
    }
  }

  // Layer 4b: Earthly Branch Relations Matrix (三合局 / 半三合 / 六合 / 六冲)
  const branches = [
    bazi.pillars.year.branch,
    bazi.pillars.month.branch,
    bazi.pillars.day.branch,
    bazi.pillars.hour.branch,
  ];
  const branchSet = new Set(branches);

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
    const present = group.members.filter((m) => branchSet.has(m));
    if (present.length === 3) {
      afterRootAndBranchRelations[group.element] *= 1.2;
      appliedModifiers.push(`地支三合：${group.label}成局，${group.element} ×1.20`);
    } else if (present.length === 2 && branchSet.has(group.cardinal)) {
      afterRootAndBranchRelations[group.element] *= 1.1;
      appliedModifiers.push(`地支半三合：${present.join('')}半合${group.element}局，${group.element} ×1.10`);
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
      for (const eff of pair.effects) {
        afterRootAndBranchRelations[eff.element] *= eff.factor;
      }
      appliedModifiers.push(`地支六合：${pair.label}`);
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
    if (branchSet.has(clash.a) && branchSet.has(clash.b)) {
      for (const eff of clash.effects) {
        afterRootAndBranchRelations[eff.element] *= eff.factor;
      }
      appliedModifiers.push(`地支六冲：${clash.label}`);
    }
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
  quantification: FiveElementQuantification
): BalanceNeedProfile {
  const pct = quantification.normalizedPercentages;
  const raw = quantification.rawScores;
  const totalRaw = WUXING_LIST.reduce((acc, el) => acc + raw[el], 0);

  const dm = bazi.dayMaster.element;
  const peer = dm;
  const resource = GENERATED_BY[dm];
  const output = GENERATES[dm];
  const wealth = CONTROLS[dm];
  const power = CONTROLLED_BY[dm];

  const dayMasterSupportRatio =
    totalRaw > 0 ? roundTo(clamp((raw[resource] + raw[peer]) / totalRaw, 0, 1), 4) : 0.5;
  const dayMasterStrength = classifyDayMasterStrength(dayMasterSupportRatio);

  // 1. Seasonal Climate Evaluation (月令寒暖燥湿)
  const monthBranch = bazi.pillars.month.branch;
  const climateScores = createZeroWuXingMap();
  let seasonalClimate: SeasonalClimate = 'mild_balanced';
  let climateNote = '';

  const isScorchingSummer =
    (monthBranch === '巳' || monthBranch === '午' || monthBranch === '未') &&
    !(pct.water >= 35 && pct.fire < 20);
  const isDryAutumnFire = monthBranch === '戌' && pct.fire >= 25 && pct.water <= 12;
  const isFreezingWinter =
    (monthBranch === '亥' || monthBranch === '子' || monthBranch === '丑') &&
    !(pct.fire >= 35 && pct.water < 20);
  const isColdDryAutumn =
    (monthBranch === '戌' && !isDryAutumnFire && pct.water < 20) ||
    ((monthBranch === '申' || monthBranch === '酉') && pct.water < 12 && pct.fire < 15);
  const isWarmDampSpring =
    (monthBranch === '辰' && (pct.water >= 15 || pct.fire < 20)) ||
    ((monthBranch === '寅' || monthBranch === '卯') && pct.water >= 25 && pct.fire < 15);

  if (isScorchingSummer || isDryAutumnFire) {
    seasonalClimate = 'hot_dry';
    climateScores.water = 0.75;
    climateScores.metal = 0.45;
    climateScores.fire = -0.7;
    climateScores.wood = -0.45;
    climateScores.earth = -0.25;
    climateNote = `${monthBranch}月火旺土燥，局势偏炎热干燥，调候首重水润降温、金泄燥土以生水源；木虽可能占比偏低，但在炎燥之局中易助火增焰，严禁盲目“缺木补木”。`;
  } else if (isFreezingWinter) {
    seasonalClimate = 'cold_wet';
    climateScores.fire = 0.75;
    climateScores.wood = 0.35;
    climateScores.earth = 0.15;
    climateScores.water = -0.6;
    climateScores.metal = -0.35;
    climateNote = `${monthBranch}月寒水当令，局势偏阴寒湿冷，调候首重火暖照耀、木生火通气，慎防寒金再生冻水加剧寒滞。`;
  } else if (isColdDryAutumn) {
    seasonalClimate = 'cold_dry';
    climateScores.water = 0.4;
    climateScores.fire = 0.35;
    climateScores.wood = 0.05;
    climateScores.metal = -0.2;
    climateScores.earth = -0.2;
    climateNote = `${monthBranch}月秋金肃降偏凉燥，宜以火温金、以水润燥，维持局势温润流通。`;
  } else if (isWarmDampSpring) {
    seasonalClimate = 'warm_damp';
    climateScores.fire = 0.45;
    climateScores.metal = 0.2;
    climateScores.wood = 0.05;
    climateScores.earth = -0.1;
    climateScores.water = -0.35;
    climateNote = `${monthBranch}月春气湿润偏寒湿，宜以火暖局除湿、适度以金疏剪，忌水势过泛。`;
  } else {
    seasonalClimate = 'mild_balanced';
    if (monthBranch === '寅' || monthBranch === '卯') {
      climateScores.fire = 0.2;
      climateScores.metal = 0.15;
      climateScores.wood = -0.1;
      climateScores.water = -0.05;
      climateNote = `${monthBranch}月春木生发，寒暖相对中和，以扶抑平衡与食伤吐秀为主。`;
    } else if (monthBranch === '申' || monthBranch === '酉') {
      climateScores.fire = 0.2;
      climateScores.water = 0.2;
      climateScores.metal = -0.15;
      climateScores.wood = 0.05;
      climateScores.earth = -0.05;
      climateNote = `${monthBranch}月秋金清肃，气候大致中和，宜火水轻调兼顾日主扶抑。`;
    } else {
      climateNote = `${monthBranch}月命局寒暖燥湿已自然制衡，调候压力温和，以日主扶抑与五行流通为主。`;
    }
  }

  // 2. Day Master Support/Restraint (扶抑)
  const fuyiScores = createZeroWuXingMap();
  if (dayMasterStrength === 'very_strong' || dayMasterStrength === 'strong') {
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
    // Balanced chart: mild preference for smooth circulation (output & wealth/resource)
    fuyiScores[output] = 0.15;
    fuyiScores[resource] = 0.1;
  }

  // 3. Combine Climate (调候为急) + Fuyi (扶抑)
  const isExtremeClimate = seasonalClimate === 'hot_dry' || seasonalClimate === 'cold_wet';
  const climateWeight = isExtremeClimate ? 0.75 : 0.45;
  const fuyiWeight = isExtremeClimate ? 0.55 : 0.75;

  const scores = createZeroWuXingMap();
  for (const el of WUXING_LIST) {
    scores[el] = roundTo(
      clamp(climateWeight * climateScores[el] + fuyiWeight * fuyiScores[el], -1, 1),
      4
    );
  }

  // 4. Classical Safeguard: Scorching Fire-Dry Blaze (火炎土燥 · 燥木焚火)
  // In scorching summer (巳/午/未 or dry 戌) with intense Fire and scarce Water,
  // dry Wood fuels the fire rather than harmonizing the chart—never mark Wood favorable.
  const isFireEarthBlaze =
    seasonalClimate === 'hot_dry' && (pct.fire >= 28 || pct.fire + pct.earth >= 60) && pct.water <= 15;
  if (isFireEarthBlaze) {
    scores.wood = roundTo(Math.min(scores.wood, -0.35), 4);
    scores.fire = roundTo(Math.min(scores.fire, -0.55), 4);
    scores.water = roundTo(Math.max(scores.water, 0.55), 4);
    scores.metal = roundTo(Math.max(scores.metal, 0.35), 4);
  }

  // 5. Classical Safeguard: Freezing Winter Ice-Lock (水冷金寒 · 寒金生水)
  const isFreezingWaterSurge =
    seasonalClimate === 'cold_wet' && (pct.water >= 30 || pct.water + pct.metal >= 60) && pct.fire <= 15;
  if (isFreezingWaterSurge) {
    scores.metal = roundTo(Math.min(scores.metal, -0.3), 4);
    scores.water = roundTo(Math.min(scores.water, -0.5), 4);
    scores.fire = roundTo(Math.max(scores.fire, 0.55), 4);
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

  // Guarantee at least one favorable element in ultra-neutral mild charts
  if (favorableElements.length === 0) {
    const bestNeutral = neutralElements.shift();
    if (bestNeutral) {
      favorableElements.push(bestNeutral);
    }
  }

  // 7. Diagnostic Guardrail: antiNaiveDeficiencyTriggered
  // True when the lowest-percentage element (or any scarce <10% element) is NOT in favorableElements.
  const sortedByPct = [...WUXING_LIST].sort((a, b) => pct[a] - pct[b]);
  const lowestElement = sortedByPct[0]!;
  const hasScarceElementRejected = WUXING_LIST.some(
    (el) => pct[el] < 10 && !favorableElements.includes(el)
  );
  const antiNaiveDeficiencyTriggered =
    !favorableElements.includes(lowestElement) || hasScarceElementRejected;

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
  const balanceNeed = computeBalanceNeed(bazi, quantification);

  return {
    bazi,
    quantification,
    resonanceProfiles,
    balanceNeed,
  };
}
