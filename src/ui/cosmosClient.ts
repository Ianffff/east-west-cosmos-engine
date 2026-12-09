/**
 * East-West Cosmos Engine — Frontend Engine Client & Read-Only Dictionary Adapter
 *
 * STRICT GUARDRAIL:
 * - Zero astronomical formulas or BaZi calculation logic in this file.
 * - Strictly delegates all Layer 1 & Layer 2 calculations to Gate-1-certified engine modules:
 *   `computePhysicalAstroPayload`, `computeBirthEphemeris`, `computeMetaphysicsFusionPayload`,
 *   and `computeBaZiAndQuantification`.
 * - Consumes `src/data/knowledgeDict.json` strictly read-only.
 */

import { DateTime } from 'luxon';
import knowledgeDict from '../data/knowledgeDict.json';
import { computePersonalCosmology } from '../engine/advisorMatrix';
import { computeBaZiAndQuantification } from '../engine/bazi';
import { computeBirthEphemeris } from '../engine/ephemeris';
import { computeMetaphysicsFusionPayload } from '../engine/fusionRules';
import { computeLifeFireSignature } from '../engine/lifeFireEngine';
import { computeLifelongCurveV52 } from '../engine/lifelongCurveEngine';
import { computePersonalNatalProfileV4 } from '../engine/natalProfileEngine';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../engine/rhythmV3Engine';
import { buildCosmosSnapshot } from '../engine/snapshot';
import { resolveUtcInstant } from '../engine/time';
import { computePhysicalAstroPayload } from '../engine/transits';
import {
  SCHEMA_VERSION,
  type BirthEphemerisSnapshot,
  type BirthInput,
  type ClassicalSevenBodyId,
  type CosmosSnapshot,
  type DayRhythmProbeV3,
  type DignityStatus,
  type EastWestWheelAlignment,
  type FivePlanetId,
  type GeocentricBodyId,
  type LifeFireSignatureV3,
  type LifelongCurvePayloadV52,
  type PersonalCosmologyPayload,
  type PersonalNatalProfileV4,
  type PersonalRhythmV3,
  type PhysicalAstroPayload,
  type SolarSystemBodyId,
  type TimeResolution,
  type TransitQueryRange,
  type WesternElement,
  type WuXing,
  type ZodiacSignId,
} from '../../types/cosmos.schema';

// ============================================================================
// Curated Boundary & Typical Birth Presets (Aligned with Gate 1 Golden Cases)
// ============================================================================

export interface BirthPreset {
  id: string;
  label: string;
  badge: string;
  description: string;
  input: BirthInput;
}

export const BIRTH_PRESETS: readonly BirthPreset[] = [
  {
    id: 'beijing-1988-dst',
    label: '北京 · 1988夏令时',
    badge: 'DST -60m',
    description: '1988 年中国夏令时（UTC+9）自动扣除 60 分钟，同时覆盖季夏未月四季土月余气平滑。',
    input: {
      year: 1988,
      month: 7,
      day: 15,
      hour: 14,
      minute: 30,
      second: 0,
      latitude: 39.9042,
      longitude: 116.4074,
      locationName: '中国 · 北京',
      gender: 'female',
      ziHourSect: 2,
    },
  },
  {
    id: 'urumqi-1988-west',
    label: '乌鲁木齐 · 极端西偏真太阳时',
    badge: 'TST -195m',
    description: '北京时间（Asia/Shanghai）记录的乌鲁木齐出生时刻，夏令时叠加东经 87.6° 西偏，真太阳时回调超 3 小时。',
    input: {
      year: 1988,
      month: 7,
      day: 15,
      hour: 14,
      minute: 30,
      second: 0,
      latitude: 43.8256,
      longitude: 87.6168,
      locationName: '中国 · 乌鲁木齐',
      gender: 'male',
      ziHourSect: 2,
      ianaTimezoneOverride: 'Asia/Shanghai',
    },
  },
  {
    id: 'chengdu-1995-shichen',
    label: '成都 · 跨时辰边界',
    badge: '午/未临界',
    description: '成都东经 104.07° 叠加均时差，使民用 14:17 经真太阳时校正后跨回午时边界。',
    input: {
      year: 1995,
      month: 2,
      day: 11,
      hour: 14,
      minute: 17,
      second: 0,
      latitude: 30.5728,
      longitude: 104.0668,
      locationName: '中国 · 成都',
      gender: 'female',
      ziHourSect: 2,
    },
  },
  {
    id: 'sydney-2001-southern',
    label: '悉尼 · 南半球冬季',
    badge: '南半球翻转',
    description: '南纬 33.87° 温带南半球案例，触发罗盘南北符号翻转布局与南半球八字月令告警横幅。',
    input: {
      year: 2001,
      month: 7,
      day: 15,
      hour: 12,
      minute: 0,
      second: 0,
      latitude: -33.8688,
      longitude: 151.2093,
      locationName: '澳大利亚 · 悉尼',
      gender: 'female',
      ziHourSect: 2,
    },
  },
  {
    id: 'tromso-2024-polar',
    label: '特罗姆瑟 · 北极圈整宫制',
    badge: '69.6°N 极昼',
    description: '北极圈内（|lat| ≥ 66.5°）夏至午夜太阳现场，Placidus 分宫失效，整宫制 100% 稳定。',
    input: {
      year: 2024,
      month: 6,
      day: 21,
      hour: 0,
      minute: 30,
      second: 0,
      latitude: 69.6492,
      longitude: 18.9553,
      locationName: '挪威 · 特罗姆瑟',
      gender: 'male',
      ziHourSect: 2,
      ianaTimezoneOverride: 'Europe/Oslo',
    },
  },
  {
    id: 'darwin-2000-tropical',
    label: '达尔文 · 南半球热带',
    badge: '南回归线内',
    description: '南纬 12.46° 位于南北回归线之间，演示南半球热带正午太阳方位随赤纬南北切换的严谨边界。',
    input: {
      year: 2000,
      month: 1,
      day: 15,
      hour: 12,
      minute: 0,
      second: 0,
      latitude: -12.4634,
      longitude: 130.8456,
      locationName: '澳大利亚 · 达尔文',
      gender: 'female',
      ziHourSect: 2,
      ianaTimezoneOverride: 'Australia/Darwin',
    },
  },
  {
    id: 'hangzhou-1978-fire-dry',
    label: '火炎土燥 · 零木反例',
    badge: '反缺啥补啥',
    description: '盛夏午月火炎土燥、五行缺木之经典反例：按调候逻辑以水润燥、金泄燥土，绝不盲目补木。',
    input: {
      year: 1978,
      month: 6,
      day: 13,
      hour: 16,
      minute: 0,
      second: 0,
      latitude: 30.2741,
      longitude: 120.1551,
      locationName: '中国 · 杭州',
      gender: 'male',
      ziHourSect: 2,
    },
  },
  {
    id: 'hangzhou-1996-late-zi',
    label: '杭州 · 晚子时双流派',
    badge: '23:30 子时',
    description: '23:30 晚子时样本，可在高级历法校准中切换日柱是否换日。',
    input: {
      year: 1996,
      month: 5,
      day: 15,
      hour: 23,
      minute: 30,
      second: 0,
      latitude: 30.2741,
      longitude: 120.1551,
      locationName: '中国 · 杭州',
      gender: 'male',
      ziHourSect: 2,
    },
  },
  {
    id: 'beijing-1991-dst-fold',
    label: '北京 · 1991夏令时折返',
    badge: '夏令时回拨',
    description: '1991-09-15 01:30 中国最后一次夏令时回拨重复时刻，可在高级校准中切换首次或二次发生。',
    input: {
      year: 1991,
      month: 9,
      day: 15,
      hour: 1,
      minute: 30,
      second: 0,
      latitude: 39.9042,
      longitude: 116.4074,
      locationName: '中国 · 北京',
      gender: 'female',
      ziHourSect: 2,
      ambiguousTimePreference: 'earlier',
    },
  },
];

/**
 * Everyday C-end friendly demo examples (zero QA engineering tags like DST -60m / TST -195m / 极昼).
 * Technical boundary regression fixtures (`BIRTH_PRESETS`) remain intact for Advanced Calibration & tests.
 */
export const PUBLIC_DEMO_PRESETS: readonly BirthPreset[] = [
  {
    id: 'beijing-1988-dst',
    label: '盛夏午后',
    badge: '默认示例',
    description: '1988 年盛夏午后示例生辰，直观体验 3D 星穹、四维生命之火与全年节奏窗口。',
    input: BIRTH_PRESETS[0]!.input,
  },
  {
    id: 'chengdu-1995-shichen',
    label: '早春暖阳',
    badge: '立春示例',
    description: '1995 年早春暖阳示例，体验真太阳时校准与立春换岁节律。',
    input: BIRTH_PRESETS[2]!.input,
  },
  {
    id: 'hangzhou-1978-fire-dry',
    label: '仲夏晴昼',
    badge: '盛夏示例',
    description: '1978 年仲夏晴昼示例，展示明朗盛夏格局下的降温留白与节奏安排。',
    input: BIRTH_PRESETS[6]!.input,
  },
  {
    id: 'sydney-2001-southern',
    label: '南半晴冬',
    badge: '南半球示例',
    description: '2001 年南半球晴冬示例，体验跨半球时区与南北季节翻转后的时空节律。',
    input: BIRTH_PRESETS[3]!.input,
  },
];

/**
 * Translates Gate-1 English RangeError messages (e.g. DST spring-forward nonexistent wall times
 * such as 1988-04-17 02:30 Asia/Shanghai) into clear, actionable Chinese guidance.
 */
export function formatCosmosErrorMessageCn(err: unknown, input?: BirthInput): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  const pad2 = (n: number) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
  const stamp = input
    ? `${input.year}-${pad2(input.month)}-${pad2(input.day)} ${pad2(input.hour)}:${pad2(input.minute)}`
    : '';

  const nonexistentMatch = raw.match(/Invalid or nonexistent birth civil time in (.+)/i);
  if (nonexistentMatch) {
    const tz = nonexistentMatch[1]?.trim() || input?.ianaTimezoneOverride || '当地时区';
    const nextHourHint = input ? `${pad2((input.hour + 1) % 24)}:${pad2(input.minute)}` : '拨快后的钟表时刻';
    return `所选当地时刻${stamp ? `（${stamp} · ${tz}）` : `（${tz}）`}在历法中不存在——常见于历史夏令时开始拨快 1 小时的“跳时”空档，或当月无该日期。请核对出生时刻（例如确认是否为拨快后的 ${nextHourHint}）后重新生成。`;
  }

  if (/Birthplace coordinates must be within/i.test(raw)) {
    return '手动填写的地理经纬度超出有效范围（纬度须在 -90° ~ +90°，经度须在 -180° ~ +180°），请在下方「高级历法校准」中核对后重试。';
  }

  const badTzMatch = raw.match(/Invalid IANA time zone:\s*(.+)/i);
  if (badTzMatch) {
    const tz = badTzMatch[1]?.trim() || '';
    return `手动填写的时区「${tz}」不是有效的 IANA 时区标识（例如 Asia/Shanghai、Europe/London），请修正或留空按经纬度自动匹配。`;
  }

  if (/Birth civil time components must be integers/i.test(raw)) {
    return '出生年月日时分秒须为有效整数，请核对输入字段后重新生成。';
  }

  if (/Civil time out of range/i.test(raw)) {
    return '所选出生年份或时刻超出星历计算区间，请选择 1900–2100 年间的有效出生时刻。';
  }

  if (/[\u4e00-\u9fa5]/.test(raw)) {
    return raw;
  }

  return '时空坐标校验未通过，请检查出生日期、历史夏令时跳时或经纬度范围后重新生成。';
}

// ============================================================================
// Read-Only Bilingual Metadata (Derived from knowledgeDict.json)
// ============================================================================

export const WUXING_ORDER: readonly WuXing[] = ['wood', 'fire', 'earth', 'metal', 'water'] as const;

export const WUXING_META: Record<
  WuXing,
  { cn: string; en: string; color: string; softBg: string; season: string }
> = {
  wood: {
    cn: '木',
    en: 'Wood',
    color: '#68a484',
    softBg: 'rgba(104, 164, 132, 0.16)',
    season: '春 · 生发',
  },
  fire: {
    cn: '火',
    en: 'Fire',
    color: '#c57458',
    softBg: 'rgba(197, 116, 88, 0.16)',
    season: '夏 · 炎上',
  },
  earth: {
    cn: '土',
    en: 'Earth',
    color: '#c5a163',
    softBg: 'rgba(197, 161, 99, 0.16)',
    season: '四季 · 化育',
  },
  metal: {
    cn: '金',
    en: 'Metal',
    color: '#c4cbd4',
    softBg: 'rgba(196, 203, 212, 0.15)',
    season: '秋 · 肃降',
  },
  water: {
    cn: '水',
    en: 'Water',
    color: '#638fb8',
    softBg: 'rgba(99, 143, 184, 0.16)',
    season: '冬 · 润下',
  },
};

export const WESTERN_ELEMENT_META: Record<
  WesternElement,
  { cn: string; en: string; color: string }
> = {
  fire: { cn: '火象', en: 'Fire', color: '#cf8566' },
  earth: { cn: '土象', en: 'Earth', color: '#a89974' },
  air: { cn: '风象', en: 'Air', color: '#9ab2c4' },
  water: { cn: '水象', en: 'Water', color: '#6a99ad' },
};

export interface BodyDisplayMeta {
  id: SolarSystemBodyId;
  glyph: string;
  westernCn: string;
  easternName: string;
  wuXing: WuXing | 'yang_luminary' | 'yin_luminary' | null;
  wuXingBadge: string;
  color: string;
  isOuterEraOnly: boolean;
}

export const BODY_DISPLAY_META: Record<SolarSystemBodyId, BodyDisplayMeta> = {
  Sun: {
    id: 'Sun',
    glyph: '☉',
    westernCn: '太阳',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Sun.easternName,
    wuXing: 'yang_luminary',
    wuXingBadge: '阳精',
    color: '#e5be73',
    isOuterEraOnly: false,
  },
  Moon: {
    id: 'Moon',
    glyph: '☽',
    westernCn: '月亮',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Moon.easternName,
    wuXing: 'yin_luminary',
    wuXingBadge: '阴精',
    color: '#dce2ea',
    isOuterEraOnly: false,
  },
  Mercury: {
    id: 'Mercury',
    glyph: '☿',
    westernCn: '水星',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Mercury.easternName,
    wuXing: 'water',
    wuXingBadge: '水',
    color: '#73a3cc',
    isOuterEraOnly: false,
  },
  Venus: {
    id: 'Venus',
    glyph: '♀',
    westernCn: '金星',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Venus.easternName,
    wuXing: 'metal',
    wuXingBadge: '金',
    color: '#d4dce6',
    isOuterEraOnly: false,
  },
  Earth: {
    id: 'Earth',
    glyph: '⊕',
    westernCn: '地球',
    easternName: '地心原点',
    wuXing: null,
    wuXingBadge: '观测点',
    color: '#6ca69e',
    isOuterEraOnly: false,
  },
  Mars: {
    id: 'Mars',
    glyph: '♂',
    westernCn: '火星',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Mars.easternName,
    wuXing: 'fire',
    wuXingBadge: '火',
    color: '#cf7d60',
    isOuterEraOnly: false,
  },
  Jupiter: {
    id: 'Jupiter',
    glyph: '♃',
    westernCn: '木星',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Jupiter.easternName,
    wuXing: 'wood',
    wuXingBadge: '木',
    color: '#73b38e',
    isOuterEraOnly: false,
  },
  Saturn: {
    id: 'Saturn',
    glyph: '♄',
    westernCn: '土星',
    easternName: knowledgeDict.qizhengSiyu.qizheng.Saturn.easternName,
    wuXing: 'earth',
    wuXingBadge: '土',
    color: '#cfa968',
    isOuterEraOnly: false,
  },
  Uranus: {
    id: 'Uranus',
    glyph: '♅',
    westernCn: knowledgeDict.outerPlanetsBackdrop.bodies.Uranus.nameCn,
    easternName: '时代外行星',
    wuXing: null,
    wuXingBadge: '无五行',
    color: '#7fa4b0',
    isOuterEraOnly: true,
  },
  Neptune: {
    id: 'Neptune',
    glyph: '♆',
    westernCn: knowledgeDict.outerPlanetsBackdrop.bodies.Neptune.nameCn,
    easternName: '时代外行星',
    wuXing: null,
    wuXingBadge: '无五行',
    color: '#758cb8',
    isOuterEraOnly: true,
  },
  Pluto: {
    id: 'Pluto',
    glyph: '♇',
    westernCn: knowledgeDict.outerPlanetsBackdrop.bodies.Pluto.nameCn,
    easternName: '时代外行星',
    wuXing: null,
    wuXingBadge: '无五行',
    color: '#9b8d80',
    isOuterEraOnly: true,
  },
};

export const ZODIAC_GLYPHS: Record<ZodiacSignId, string> = {
  Aries: '♈',
  Taurus: '♉',
  Gemini: '♊',
  Cancer: '♋',
  Leo: '♌',
  Virgo: '♍',
  Libra: '♎',
  Scorpio: '♏',
  Sagittarius: '♐',
  Capricorn: '♑',
  Aquarius: '♒',
  Pisces: '♓',
};

export const CLASSICAL_SEVEN_ORDER: readonly ClassicalSevenBodyId[] = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
] as const;

export const FIVE_PLANETS_ORDER: readonly FivePlanetId[] = [
  'Jupiter',
  'Mars',
  'Saturn',
  'Venus',
  'Mercury',
] as const;

export const GEOCENTRIC_BODIES_ORDER: readonly GeocentricBodyId[] = [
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
] as const;

export const KNOWLEDGE_DICT = knowledgeDict;

/**
 * Pure read-only dictionary lookup for a planet's classical dignity in a zodiac sector (0..11).
 * Zero astronomical calculation; strictly reads `knowledgeDict.json`.
 */
export function lookupClassicalDignity(
  planet: ClassicalSevenBodyId,
  sectorIndex: number,
): { status: DignityStatus; labelCn: string; zodiacId: ZodiacSignId; zodiacCn: string } {
  const sector = knowledgeDict.zodiacSectors[((sectorIndex % 12) + 12) % 12]!;
  const zodiacId = sector.zodiacId as ZodiacSignId;
  const table = knowledgeDict.classicalDignities[planet];

  let status: DignityStatus = 'peregrine';
  if (table.domicile.includes(zodiacId)) {
    status = 'domicile';
  } else if (table.exaltation.includes(zodiacId)) {
    status = 'exaltation';
  } else if (table.detriment.includes(zodiacId)) {
    status = 'detriment';
  } else if (table.fall.includes(zodiacId)) {
    status = 'fall';
  }

  return {
    status,
    labelCn: knowledgeDict.dignityLabels[status],
    zodiacId,
    zodiacCn: sector.zodiacCn,
  };
}

// ============================================================================
// Engine Execution Bridge (Layer 1 + Layer 2 + Single-Line Layer 3 Hook)
// ============================================================================

export type TransitWindowMode = 'reference_year' | 'birth_year';

export interface CosmosClientOptions {
  /** Reference UTC ISO instant for Layer 2 DaYun/Liunian/Liuyue & default 1-year transits */
  referenceUtcIso?: string;
  /** Whether Layer 1 transits span 365 days from referenceUtcIso or from birth UTC */
  transitMode?: TransitWindowMode;
  /** V5.2 optional focused calendar year drilled down from the 0–85 year lifelong curve */
  focusedCalendarYear?: number | null;
  /** V5.2 optional "real today" ISO for the lifelong curve's current-age anchor */
  lifelongReferenceUtcIso?: string;
  /** V5.2 optional cached lifelong curve for the same birth chart (avoids recomputing 86y on year click) */
  existingLifelongCurve?: LifelongCurvePayloadV52 | null;
  /** Optional external Layer 3 provider (Agent 5 merge point) */
  layer3Provider?: (
    layer1: PhysicalAstroPayload,
    layer2: CosmosSnapshot['layer2'],
    referenceUtcIso: string,
  ) => PersonalCosmologyPayload;
}

export interface CosmosClientBundle {
  snapshot: CosmosSnapshot;
  /**
   * Engine-computed current temporal WuXing field at `referenceUtcIso`
   * (via computeBirthEphemeris + computeBaZiAndQuantification — zero UI formulas)
   * used for the dual-layer natal vs. current Liunian/Liuyue pentagram radar comparison.
   */
  currentFieldPercentages: Record<WuXing, number> | null;
  referenceUtcIso: string;
  transitMode: TransitWindowMode;
  /** V5.2 active calendar year drilled down from the lifelong curve (null = default window) */
  focusedCalendarYear: number | null;
  /** V3 deterministic per-person 4D LifeFire aurora signature */
  lifeFireV3: LifeFireSignatureV3;
  /** V4.2 deterministic 8-dimension personal natal basic profile (Act 2 基本盘) */
  natalProfileV4: PersonalNatalProfileV4;
  /** V3 multi-day highlight windows, 365-day waveform, and Astrology×WuXing×Bagua guidance */
  rhythmV3: PersonalRhythmV3;
  /** V5.2 0–85 year lifelong macro waveform & DaYun/DaXian/slow-planet bands */
  lifelongCurveV52: LifelongCurvePayloadV52;
}

const MILLIS_PER_HOUR = 3_600_000;
const MILLIS_PER_DAY = 86_400_000;
const ONE_YEAR_DAYS = 365;
const WALL_CLOCK_ISO_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/;

/**
 * Losslessly extracts civil local wall-clock integer fields from an engine `TimeResolution`,
 * supporting historical seconds-level LMT offsets (e.g. `+08:05:43`, `-00:44:30`) that
 * Luxon 3.7.2 cannot parse via `DateTime.fromISO` (G2-R01).
 */
function extractCivilWallClockFields(time: TimeResolution): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} | null {
  const source = time.civilWallClockIso ?? time.civilLocalIso;
  const match = WALL_CLOCK_ISO_RE.exec(source);
  if (!match) return null;
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
}

/**
 * Computes the complete CosmosSnapshot by calling Gate-1-certified Layer 1 & Layer 2 engines.
 *
 * [AGENT-5-HOOK]
 * Once Agent 5 (`src/engine/advisorMatrix.ts` & `src/engine/snapshot.ts`) merges into main,
 * either import `buildCosmosSnapshot` or pass `computePersonalCosmology` as the default
 * `layer3Provider` on the marked line below.
 */
export function computeCosmosClientBundle(
  input: BirthInput,
  options: CosmosClientOptions = {},
): CosmosClientBundle {
  const baseRefIso = options.referenceUtcIso ?? new Date().toISOString();
  const baseRefMs = Date.parse(baseRefIso);
  const validTodayRefIso = Number.isFinite(baseRefMs)
    ? new Date(baseRefMs).toISOString()
    : new Date().toISOString();
  const lifelongRefIso = options.lifelongReferenceUtcIso ?? validTodayRefIso;

  const focusedCalendarYear =
    typeof options.focusedCalendarYear === 'number' &&
    Number.isInteger(options.focusedCalendarYear) &&
    options.focusedCalendarYear >= 1900 &&
    options.focusedCalendarYear <= 2190
      ? options.focusedCalendarYear
      : null;

  let transitMode: TransitWindowMode = options.transitMode ?? 'reference_year';
  let validRefIso = validTodayRefIso;
  let transitRange: TransitQueryRange | undefined;

  if (focusedCalendarYear !== null) {
    if (focusedCalendarYear === input.year) {
      transitMode = 'birth_year';
      validRefIso = new Date(
        Date.UTC(input.year, input.month - 1, input.day, input.hour, input.minute, input.second),
      ).toISOString();
      transitRange = undefined;
    } else {
      transitMode = 'reference_year';
      const yStr = String(focusedCalendarYear).padStart(4, '0');
      validRefIso = `${yStr}-06-15T00:00:00.000Z`;
      transitRange = {
        startUtc: `${yStr}-01-01T00:00:00.000Z`,
        endUtc: `${yStr}-12-31T23:59:59.000Z`,
        stepDays: 0.5,
      };
    }
  } else if (transitMode === 'reference_year') {
    const startMs = Date.parse(validRefIso);
    transitRange = {
      startUtc: new Date(startMs).toISOString(),
      endUtc: new Date(startMs + ONE_YEAR_DAYS * MILLIS_PER_DAY).toISOString(),
      stepDays: 0.5,
    };
  }

  // Layer 1 + Layer 2 + Layer 3 unified assembly via certified snapshot pipeline
  let snapshot: CosmosSnapshot;
  if (options.layer3Provider) {
    const layer1 = computePhysicalAstroPayload(input, transitRange);
    const layer2 = computeMetaphysicsFusionPayload(layer1, validRefIso);
    const layer3: PersonalCosmologyPayload = options.layer3Provider(layer1, layer2, validRefIso);
    snapshot = {
      schemaVersion: SCHEMA_VERSION,
      generatedAtUtc: new Date().toISOString(),
      layer1,
      layer2,
      layer3,
    };
  } else {
    snapshot = buildCosmosSnapshot(input, transitRange, validRefIso);
    if (!snapshot.layer3) {
      snapshot = {
        ...snapshot,
        layer3: computePersonalCosmology(snapshot.layer1, snapshot.layer2, validRefIso),
      };
    }
  }
  const { layer1 } = snapshot;

  // Compute current temporal WuXing field strictly from exact UTC via resolveUtcInstant (G2-04 & G2-R01)
  let currentFieldPercentages: Record<WuXing, number> | null = null;
  try {
    const zone = input.ianaTimezoneOverride?.trim() || layer1.time.ianaTimezone || 'Etc/UTC';
    const refTime = resolveUtcInstant(validRefIso, input.latitude, input.longitude, zone);
    const refWall = extractCivilWallClockFields(refTime);
    if (refWall) {
      const refInput: BirthInput = {
        year: refWall.year,
        month: refWall.month,
        day: refWall.day,
        hour: refWall.hour,
        minute: refWall.minute,
        second: refWall.second,
        latitude: input.latitude,
        longitude: input.longitude,
        locationName: input.locationName,
        gender: input.gender,
        ziHourSect: input.ziHourSect ?? 2,
        ianaTimezoneOverride: refTime.ianaTimezone,
      };
      const refEphemeris = computeBirthEphemeris(refInput, refTime);
      const refPhysical: PhysicalAstroPayload = {
        ...refEphemeris,
        transits: {
          range: { startUtc: validRefIso, endUtc: validRefIso },
          retrogrades: [],
          ingresses: [],
          aspects: [],
        },
      };
      const refBaZi = computeBaZiAndQuantification(refPhysical, validRefIso);
      currentFieldPercentages = refBaZi.quantification.normalizedPercentages;
    }
  } catch {
    currentFieldPercentages = null;
  }

  const lifeFireV3 = computeLifeFireSignature(snapshot.layer1, snapshot.layer2);
  const rhythmV3 = computeRhythmTimelineV3(snapshot.layer1, snapshot.layer2, validRefIso);
  const natalProfileV4 = computePersonalNatalProfileV4(
    snapshot.layer1,
    snapshot.layer2,
    rhythmV3.ziweiChart,
  );
  const lifelongCurveV52 =
    options.existingLifelongCurve ??
    computeLifelongCurveV52(
      snapshot.layer1,
      snapshot.layer2,
      rhythmV3.ziweiChart,
      lifelongRefIso,
    );

  return {
    snapshot,
    currentFieldPercentages,
    referenceUtcIso: validRefIso,
    transitMode,
    focusedCalendarYear,
    lifeFireV3,
    natalProfileV4,
    rhythmV3,
    lifelongCurveV52,
  };
}

/**
 * Evaluates any probed date on the V3 rhythm timeline strictly via `rhythmV3Engine`.
 */
export function evaluateRhythmDayV3(
  snapshot: CosmosSnapshot,
  rhythm: PersonalRhythmV3,
  probeUtcIso: string,
): DayRhythmProbeV3 {
  return evaluateDayV3(snapshot.layer1, snapshot.layer2, rhythm, probeUtcIso);
}

/**
 * Live 60fps ephemeris evaluator for the Act 1 time slider (G2-02 & G2-R01).
 * Strictly delegates all time resolution (civilLocalIso, historical DST, JD, trueSolarTime)
 * to Gate-1-certified `resolveUtcInstant` and `computeBirthEphemeris` (zero frontend JD arithmetic).
 */
export function computeShiftedEphemeris(
  baseLayer1: PhysicalAstroPayload,
  offsetHours: number,
): BirthEphemerisSnapshot {
  if (offsetHours === 0) {
    return baseLayer1;
  }

  const baseMs = Date.parse(baseLayer1.time.utcIso);
  const shiftedMs = baseMs + offsetHours * MILLIS_PER_HOUR;
  const shiftedUtcIso = new Date(shiftedMs).toISOString();

  const shiftedTime = resolveUtcInstant(
    shiftedUtcIso,
    baseLayer1.input.latitude,
    baseLayer1.input.longitude,
    baseLayer1.input.ianaTimezoneOverride ?? baseLayer1.time.ianaTimezone,
  );
  const wall = extractCivilWallClockFields(shiftedTime);
  if (!wall) {
    throw new RangeError(
      `Unable to parse engine civil wall-clock timestamp: ${shiftedTime.civilWallClockIso ?? shiftedTime.civilLocalIso}`,
    );
  }
  const shiftedInput: BirthInput = {
    ...baseLayer1.input,
    year: wall.year,
    month: wall.month,
    day: wall.day,
    hour: wall.hour,
    minute: wall.minute,
    second: wall.second,
    ianaTimezoneOverride: shiftedTime.ianaTimezone,
  };

  return computeBirthEphemeris(shiftedInput, shiftedTime);
}

export interface ShiftedCompassState {
  ephemeris: BirthEphemerisSnapshot;
  wheelAlignment: EastWestWheelAlignment;
}

/**
 * Computes synchronized Layer 1 ephemeris + Layer 2 symbolic wheel alignment for any
 * slider offset relative to birth (G2-01), ensuring active zodiac sign, 15° Jie month,
 * solar term, Later Heaven Bagua, Whole Sign houses, and QiZheng dignities stay 100%
 * locked to the selected slider epoch.
 */
export function computeShiftedCompassState(
  baseSnapshot: CosmosSnapshot,
  offsetHours: number,
): ShiftedCompassState {
  // P2-3: Always anchor the 3D Solar System era context strictly to the instrument's own
  // displayed epoch (birth instant at T+0, shifted instant at T+Δ), never Act 3's referenceUtcIso.
  if (offsetHours === 0) {
    const birthAnchoredLayer2 = computeMetaphysicsFusionPayload(
      baseSnapshot.layer1,
      baseSnapshot.layer1.time.utcIso,
    );
    return {
      ephemeris: baseSnapshot.layer1,
      wheelAlignment: {
        ...baseSnapshot.layer2.wheelAlignment,
        macroEraContext: birthAnchoredLayer2.wheelAlignment.macroEraContext,
      },
    };
  }

  const ephemeris = computeShiftedEphemeris(baseSnapshot.layer1, offsetHours);
  const shiftedPhysical: PhysicalAstroPayload = {
    ...ephemeris,
    transits: {
      range: { startUtc: ephemeris.time.utcIso, endUtc: ephemeris.time.utcIso },
      retrogrades: [],
      ingresses: [],
      aspects: [],
    },
  };
  const shiftedLayer2 = computeMetaphysicsFusionPayload(shiftedPhysical, ephemeris.time.utcIso);

  return {
    ephemeris,
    wheelAlignment: shiftedLayer2.wheelAlignment,
  };
}

/**
 * Formats an ISO 8601 UTC string cleanly in UTC monospace observatory notation.
 */
export function formatUtcShort(iso: string, includeSeconds = false): string {
  const dt = DateTime.fromISO(iso, { zone: 'utc' });
  if (!dt.isValid) return iso;
  return includeSeconds ? dt.toFormat('yyyy-MM-dd HH:mm:ss \'UTC\'') : dt.toFormat('yyyy-MM-dd HH:mm \'UTC\'');
}

export function formatUtcDateOnly(iso: string): string {
  const dt = DateTime.fromISO(iso, { zone: 'utc' });
  if (!dt.isValid) return iso;
  return dt.toFormat('yyyy-MM-dd');
}

export function formatSignedMinutes(minutes: number): string {
  const sign = minutes >= 0 ? '+' : '';
  return `${sign}${minutes.toFixed(2)}m`;
}
