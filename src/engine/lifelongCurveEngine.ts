/**
 * V5.2 Lifelong Curve Engine (0–85 Years Macro Waveform & Macro/Micro Reconciliation)
 *
 * Strictly homologous with `rhythmV3Engine.ts` via `easternPeriodCore.ts`:
 * - Reuses precomputed `layer2.bazi`, `layer2.balanceNeed`, `ziweiChart`, `layer1.geocentric/horizon`
 *   with ZERO repeated `computeBaZiAndQuantification` calls inside the 86-year loop.
 * - Real astronomy slow-planet scan (`Jupiter/Saturn/Uranus/Neptune/Pluto`) at 4 quarterly samples/yr
 *   (1,725 ephemeris calls) + zero-crossing detection + 8-step bisection for exact orb milestones.
 * - 3-pillar classical weighting: BaZi DaYun×Liunian (60%, [-30,+30]), ZiWei DaXian×SiHua (25%, [-12.5,+12.5]),
 *   Western slow-planet milestones (15%, [-7.5,+7.5]), compressed via tanh S-curve into [28, 92].
 */

import type {
  DaYunCycle,
  GeocentricBodyId,
  LifelongAgeStage,
  LifelongBandHighlight,
  LifelongCurvePayloadV52,
  LifelongDaXianBand,
  LifelongDaYunBand,
  LifelongMilestoneTag,
  LifelongReconciliationResult,
  LifelongStance,
  LifelongYearNode,
  MetaphysicsFusionPayload,
  PhysicalAstroPayload,
  RhythmWindowV3,
  ZiWeiChartV35,
  ZiWeiDaXianCycle,
  ZiWeiPalaceName,
} from '../../types/cosmos.schema';
import {
  BRANCH_CLASH_MAP,
  BRANCH_ELEMENT,
  FULL_SANXING_GROUPS,
  SANHE_GROUPS,
  SANHUI_GROUPS,
  ZIWEI_SIHUA_TABLE,
  climateAffinity,
  computeDaXianPalaceQuality,
  computePillarAffinity,
  getAnnualGanZhiForBaziYear,
  isTianHeDiHe,
  isTianKeDiChong,
} from './easternPeriodCore';
import {
  computeSignedLongitudeDeltaDeg,
  getApparentGeocentricLongitudeDeg,
  normalizeAngleDeg,
} from './ephemeris';
import { resolveBirthBaziYear } from './xuankongEngine';

const LIFELONG_SPAN_YEARS = 86; // age 0..85 (nominal age 1..86)
const SLOW_PLANETS: readonly GeocentricBodyId[] = [
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
];
const CORE_ZIWEI_PALACES = new Set<ZiWeiPalaceName>([
  '命宫',
  '官禄',
  '财帛',
  '夫妻',
  '疾厄',
]);

const TABOO_SCRUB_RULES: ReadonlyArray<[RegExp, string]> = [
  [/寿元|生死|绝命|必死|断崖归零/g, '节奏起伏'],
  [/大凶|灾劫/g, '较大考验'],
  [/死磕/g, '专注打磨'],
  [/一潭死水/g, '停滞不前'],
  [/死/g, '沉寂'],
];

const WINDOW_CAUTION_THEME_RE =
  /承压|暗礁|警惕|减负|砍掉冗余|先做减法|防过载|负荷减压|节奏收束|切忌|检修|校准|复盘期|边界/;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function scrubLifelongPlainText(text: string): string {
  let out = text;
  for (const [re, rep] of TABOO_SCRUB_RULES) {
    out = out.replace(re, rep);
  }
  return out;
}

function nowMs(): number {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : Date.now();
}

function parseUtcPlus8Year(iso: string): number {
  const ms = Date.parse(iso);
  const safeMs = Number.isFinite(ms) ? ms : Date.now();
  return new Date(safeMs + 8 * 3_600_000).getUTCFullYear();
}

function parseIsoMonth(iso: string | undefined): number | null {
  if (!iso) return null;
  const m = /^\d{4}-(\d{2})-/.exec(iso);
  if (!m) return null;
  const month = Number(m[1]);
  return month >= 1 && month <= 12 ? month : null;
}

function resolveAgeStage(age: number): LifelongAgeStage {
  if (age <= 11) return 'child_nurturing';
  if (age <= 16) return 'youth_study';
  return 'adult';
}

/* ============================================================================
 * SLOW-PLANET 86-YEAR REAL EPHEMERIS SCANNER (QUARTERLY + 8-STEP BISECTION)
 * ============================================================================ */

interface SlowPlanetGrid {
  /** Sample timestamps: length = LIFELONG_SPAN_YEARS * 4 + 1 */
  timestamps: number[];
  /** Apparent geocentric longitudes per planet matching `timestamps` */
  longitudes: Record<string, Float64Array>;
}

function buildSlowPlanetQuarterlyGrid(birthBaziYear: number): SlowPlanetGrid {
  const totalSamples = LIFELONG_SPAN_YEARS * 4 + 1;
  const timestamps = new Array<number>(totalSamples);
  const quarterMonths = [0, 3, 6, 9]; // Jan 1, Apr 1, Jul 1, Oct 1 -> strictly Jan 1..next Jan 1 (zero cross-year bleed)

  for (let y = 0; y < LIFELONG_SPAN_YEARS; y += 1) {
    const calYear = birthBaziYear + y;
    for (let q = 0; q < 4; q += 1) {
      timestamps[y * 4 + q] = Date.UTC(calYear, quarterMonths[q]!, 1, 0, 0, 0);
    }
  }
  timestamps[totalSamples - 1] = Date.UTC(birthBaziYear + LIFELONG_SPAN_YEARS, 0, 1, 0, 0, 0);

  const longitudes: Record<string, Float64Array> = {};
  for (const body of SLOW_PLANETS) {
    const arr = new Float64Array(totalSamples);
    for (let i = 0; i < totalSamples; i += 1) {
      arr[i] = getApparentGeocentricLongitudeDeg(body, timestamps[i]!);
    }
    longitudes[body] = arr;
  }

  return { timestamps, longitudes };
}

function getAspectTargets(natalDeg: number, aspectDeg: 0 | 90 | 120 | 180): number[] {
  if (aspectDeg === 0) return [normalizeAngleDeg(natalDeg)];
  if (aspectDeg === 180) return [normalizeAngleDeg(natalDeg + 180)];
  if (aspectDeg === 90) {
    return [normalizeAngleDeg(natalDeg + 90), normalizeAngleDeg(natalDeg + 270)];
  }
  return [normalizeAngleDeg(natalDeg + 120), normalizeAngleDeg(natalDeg + 240)];
}

/**
 * Computes minimum angular orb in degrees between a slow planet and a natal aspect point
 * during year index `yearIdx` (`0..85`), using zero-crossing detection + 8-step bisection.
 */
function minAspectOrbInYear(
  grid: SlowPlanetGrid,
  body: GeocentricBodyId,
  yearIdx: number,
  natalDeg: number,
  aspectDeg: 0 | 90 | 120 | 180,
): number {
  const lons = grid.longitudes[body]!;
  const goals = getAspectTargets(natalDeg, aspectDeg);
  const baseQ = yearIdx * 4;
  let bestOrb = 180;

  for (const goalDeg of goals) {
    for (let k = 0; k < 4; k += 1) {
      const idxA = baseQ + k;
      const idxB = idxA + 1;
      const dA = computeSignedLongitudeDeltaDeg(goalDeg, lons[idxA]!);
      const dB = computeSignedLongitudeDeltaDeg(goalDeg, lons[idxB]!);
      const absA = Math.abs(dA);
      const absB = Math.abs(dB);
      if (absA < bestOrb) bestOrb = absA;
      if (absB < bestOrb) bestOrb = absB;

      // Sign change across the short arc -> exact transit crossing -> 8-step bisection
      const crossesZero =
        ((dA <= 0 && dB >= 0) || (dA >= 0 && dB <= 0)) && Math.abs(dB - dA) < 120;
      if (crossesZero) {
        let loT = grid.timestamps[idxA]!;
        let hiT = grid.timestamps[idxB]!;
        let loD = dA;
        for (let step = 0; step < 8; step += 1) {
          const midT = Math.round((loT + hiT) * 0.5);
          const midLon = getApparentGeocentricLongitudeDeg(body, midT);
          const midD = computeSignedLongitudeDeltaDeg(goalDeg, midLon);
          const absMid = Math.abs(midD);
          if (absMid < bestOrb) bestOrb = absMid;
          if ((loD <= 0 && midD >= 0) || (loD >= 0 && midD <= 0)) {
            hiT = midT;
          } else {
            loT = midT;
            loD = midD;
          }
        }
      } else if (Math.min(absA, absB) < 7.5 && Math.min(absA, absB) > 0.25) {
        // Near-stationary close approach: check midpoint to catch retrograde turnaround inside quarter
        const midT = Math.round((grid.timestamps[idxA]! + grid.timestamps[idxB]!) * 0.5);
        const midLon = getApparentGeocentricLongitudeDeg(body, midT);
        const absMid = Math.abs(computeSignedLongitudeDeltaDeg(goalDeg, midLon));
        if (absMid < bestOrb) bestOrb = absMid;
      }
    }
  }

  return bestOrb;
}

/* ============================================================================
 * PLAIN & PRO COPY BUILDERS (AGE-STAGE AWARE & 100% TABOO-FREE)
 * ============================================================================ */

function buildPlainAnnualOneLine(
  age: number,
  ageStage: LifelongAgeStage,
  stance: LifelongStance,
  milestones: LifelongMilestoneTag[],
  isDaYunTransition: boolean,
  isDualTrackTurning: boolean,
): string {
  const hasSaturn = milestones.some((m) => m.kind === 'saturn_return');
  const hasUranus = milestones.some((m) => m.kind === 'uranus_opposition');
  const hasJupiter = milestones.some((m) => m.kind === 'jupiter_return');
  const hasDoubleLu = milestones.some((m) => m.kind === 'ziwei_double_lu');
  const hasBreaker = milestones.some((m) => m.kind === 'pattern_breaker');
  const hasTianKe = milestones.some((m) => m.kind === 'tianke_dichong');
  const variant = age % 3;

  if (ageStage === 'child_nurturing') {
    if (stance === 'opportunity') {
      return scrubLifelongPlainText(
        variant === 0
          ? '这一年身心舒展、好奇心饱满，日常作息顺畅，很适合多接触自然与温和启蒙。'
          : variant === 1
            ? '成长节奏明亮轻快，情绪稳定好带，顺着孩子的兴趣多陪伴互动就很有收获。'
            : '活力与吸收力都很不错，规律吃睡配合轻松玩耍，能让安全感与小习惯稳稳扎根。',
      );
    }
    if (stance === 'caution') {
      return scrubLifelongPlainText(
        variant === 0
          ? '这一年对外界环境变化更敏感，大人多留耐心、守好规律作息与温和安抚最稳妥。'
          : variant === 1
            ? '成长小波动偏多，减少密集安排与额外刺激，把重点放在吃睡安稳和情绪托底上。'
            : '蓄力沉淀的一年，不必拿同龄进度去催促，给足安静空间与温柔陪伴就能平稳过渡。',
      );
    }
    return scrubLifelongPlainText(
      variant === 0
        ? '这一年是习惯养成与好奇萌芽并行的小台阶，一边温和引导边界，一边护好探索欲。'
        : variant === 1
          ? '成长节奏在磨合中悄然拔节，遇到小脾气先安抚再沟通，容易迎来懂事的小跨越。'
          : '状态起伏中藏着明显进步，稳住日常家庭节拍，孩子的表达与自理会慢慢显露亮点。',
    );
  }

  if (ageStage === 'youth_study') {
    if (stance === 'opportunity') {
      return scrubLifelongPlainText(
        variant === 0
          ? '思维清晰、学习吸收快，很适合夯实优势科目、参加社团展示或尝试新兴趣方向。'
          : variant === 1
            ? '这一年状态向上、自信见长，把日常积累转化为稳定输出，容易收获亮眼成绩。'
            : '成长顺风明显，遇到良师益友的几率较高，保持规律节奏就能稳步拉开优势。',
      );
    }
    if (stance === 'caution') {
      return scrubLifelongPlainText(
        variant === 0
          ? '课业或心境容易略显紧绷，适合放慢盲目刷题的步子，把基础补牢、把睡眠护稳。'
          : variant === 1
            ? '这一年更像打底校准期，少和旁人焦虑攀比，专注攻克 1–2 个薄弱环节更见效。'
            : '情绪和专注力偶有分散，多留运动与放空时间，稳住节奏比一时冲刺更重要。',
      );
    }
    return scrubLifelongPlainText(
      variant === 0
        ? '这一年既想证明自己又会遇到新课题，敢于试错并及时复盘，会迎来明显的思维升级。'
        : variant === 1
          ? '学习与自我认知进入换挡期，调整方法、找准擅长路径，后劲会比硬扛更足。'
          : '挑战与机会并存的一年，把大目标拆成每周小步落实，就能稳稳跨过成长门槛。',
    );
  }

  // Silver-hair stage (>= 65): calm wellness, routines, family warmth & graceful pacing
  if (age >= 65) {
    if (stance === 'opportunity') {
      return scrubLifelongPlainText(
        variant === 0
          ? '这一年身心舒展、气色安和，适合按从容作息享天伦之乐、发展雅趣爱好与轻松出游。'
          : variant === 1
            ? '精神头清爽明亮，人际温暖顺心，保持规律散步与轻度锻炼能让晚年节律格外安稳。'
            : '稳健安享的好光景，多与亲友茶叙相聚、把生活过得舒心清雅，越从容越有福气。',
      );
    }
    if (stance === 'caution') {
      return scrubLifelongPlainText(
        hasBreaker || hasTianKe
          ? '这一年气候与日常节奏起伏略大，重点守好规律作息、定期体检与清淡饮食，少操心闲事最安稳。'
          : variant === 0
            ? '更适合静养蓄力的一年，减少奔波劳累与繁杂应酬，把好睡眠和日常康养放在第一位。'
            : variant === 1
              ? '对外界琐事多留几分宽容与留白，按自己的舒服节奏起居散步、稳健安享最为妥帖。'
              : '以柔和保养为主的沉淀年，留意换季温差与关节护养，心里松弛、步子放缓就顺遂。',
      );
    }
    return scrubLifelongPlainText(
      hasSaturn
        ? '步入生活节律微调期，适当精简繁杂事务，把重心留给身心康养与真正舒心的陪伴。'
        : variant === 0
          ? '状态总体稳健而略有换季起伏，保持规律作息与温和运动，动静相宜最养神。'
          : variant === 1
            ? '这一年适合把日常起居和兴趣生活理顺得更轻巧，量力而行、不急不躁最自在。'
            : '从容调频的过渡年，少为旁人琐事分神，守住清净好眠与舒展心态就能稳步安享。',
    );
  }

  // Adult stage (17..64)
  if (hasSaturn) {
    return scrubLifelongPlainText(
      stance === 'opportunity'
        ? '步入重要的人生架构升级年，把过去几年的积累沉淀为长期代表作与稳定底盘。'
        : '进入人生阶段重塑期，重新校准事业方向、生活重心与责任边界，轻装再出发更长远。',
    );
  }
  if (hasUranus) {
    return scrubLifelongPlainText(
      '中段自我觉醒与破局之年，不甘于旧有惯性，主动更新赛道或生活方式能打开新局面。',
    );
  }
  if (isDualTrackTurning) {
    return scrubLifelongPlainText(
      '这一年来到人生主线换挡路口，旧习惯与新趋势拉扯明显，留足弹性并小步试水最明智。',
    );
  }
  if (stance === 'opportunity') {
    if (hasDoubleLu || hasJupiter) {
      return scrubLifelongPlainText(
        '大势明显顺风且助力齐聚，适合主动推进关键计划、放大个人影响力与长期回报。',
      );
    }
    if (isDaYunTransition) {
      return scrubLifelongPlainText(
        '新阶段顺利起势的一年，外部窗口逐渐打开，趁早把核心目标落地推进更容易出结果。',
      );
    }
    return scrubLifelongPlainText(
      variant === 0
        ? '整体顺风舒展，投入产出比高，适合把准备已久的想法推进落地、稳步扩大成果。'
        : variant === 1
          ? '状态在线且外界阻力较小，抓住重点深耕发力，容易迎来阶段性跃升与正向反馈。'
          : '资源与节奏配合默契的一年，大方展示专业实力，顺势承接更好的平台与合作机会。',
    );
  }
  if (stance === 'caution') {
    if (hasBreaker || hasTianKe) {
      return scrubLifelongPlainText(
        '这一年环境变化与压力考验较集中，果断收缩冗余战线、守住现金流与身心状态最关键。',
      );
    }
    if (isDaYunTransition) {
      return scrubLifelongPlainText(
        '正值大阶段换挡磨合期，放慢冒进节奏、先完成内部整理与蓄力，反而为下一波起势留后劲。',
      );
    }
    return scrubLifelongPlainText(
      variant === 0
        ? '更适合蓄力校准与做减法的一年，减少无效消耗与高风险押注，把基本功磨扎实。'
        : variant === 1
          ? '外部推进偏慢、牵扯略多，稳住日常节拍、护好健康与核心边界就是最好的布局。'
          : '以守代攻的整理沉淀期，把时间花在复盘优化与能力储备上，静待更顺手的风口。',
    );
  }

  // breakthrough
  if (isDaYunTransition) {
    return scrubLifelongPlainText(
      '步入新十年阶段的转折过渡期，旧节奏逐步退场，边试探边迭代能更快踩准新节拍。',
    );
  }
  return scrubLifelongPlainText(
    variant === 0
      ? '机会与压力并存的攻坚年，聚焦 1–2 件高价值主线主动破局，避免多头分散精力。'
      : variant === 1
        ? '节奏紧凑但充满变化空间，敢于取舍旧包袱、灵活调整打法，能在磨砺里冲出亮点。'
        : '处于承上启下的调频破局期，把挑战拆成可执行小步，稳扎稳打更容易迎来转机。',
  );
}

function buildProAnnualOneLine(
  calYear: number,
  age: number,
  liunianGanZhi: string,
  dayunGanZhi: string | null,
  daxianPalaceName: ZiWeiPalaceName | null,
  daxianGanZhi: string | null,
  stance: LifelongStance,
  milestones: LifelongMilestoneTag[],
): string {
  const dyText = dayunGanZhi ? `${dayunGanZhi}运` : '童限';
  const dxText = daxianPalaceName
    ? `紫微${daxianPalaceName.endsWith('宫') ? daxianPalaceName : `${daxianPalaceName}宫`}${daxianGanZhi ? `(${daxianGanZhi})` : ''}`
    : '紫微首限';
  const tagText =
    milestones.length > 0
      ? ` · 触发${milestones
          .slice(0, 3)
          .map((m) => m.proLabel)
          .join('、')}`
      : '';
  const stanceCn =
    stance === 'opportunity' ? '顺势上扬' : stance === 'caution' ? '承压校准' : '辩证攻坚';
  return `${calYear}年（${age}岁）${dyText}×${liunianGanZhi}年 · ${dxText}${tagText}，宏观定性「${stanceCn}」。`;
}

/* ============================================================================
 * GOLDEN & TURNING BAND EXTRACTION (GUARANTEED 2–3 GOLDEN, 1–2 TURNING)
 * ============================================================================ */

function extractBandHighlights(
  nodes: LifelongYearNode[],
  dayunBands: LifelongDaYunBand[],
): {
  goldenBands: LifelongBandHighlight[];
  turningBands: LifelongBandHighlight[];
} {
  const findBandGanZhi = (startAge: number, endAge: number): string => {
    const mid = Math.round((startAge + endAge) / 2);
    const dy = dayunBands.find((b) => mid >= b.startAge && mid <= b.endAge);
    return dy ? `${dy.ganZhi}大运段` : `${startAge}–${endAge}岁`;
  };

  // Helper: collect contiguous spans matching predicate (bridging 1-year dip ONLY if not forbidden)
  const buildSpans = (
    mask: boolean[],
    forbiddenAges?: ReadonlySet<number>,
  ): Array<{ start: number; end: number }> => {
    const bridged = [...mask];
    for (let i = 1; i < bridged.length - 1; i += 1) {
      if (!bridged[i] && bridged[i - 1] && bridged[i + 1] && !forbiddenAges?.has(i)) {
        bridged[i] = true;
      }
    }
    const spans: Array<{ start: number; end: number }> = [];
    let s = -1;
    for (let i = 0; i < bridged.length; i += 1) {
      if (bridged[i] && s === -1) {
        s = i;
      } else if (!bridged[i] && s !== -1) {
        spans.push({ start: s, end: i - 1 });
        s = -1;
      }
    }
    if (s !== -1) spans.push({ start: s, end: bridged.length - 1 });
    return spans;
  };

  // Cap overly long spans (> 14 years) to their sharpest 10–14 year core peak or core trough
  const MAX_BAND_SPAN = 14;
  const trimSpanToCore = (
    sp: { start: number; end: number },
    mode: 'golden' | 'turning',
  ): { start: number; end: number } => {
    const len = sp.end - sp.start + 1;
    if (len <= MAX_BAND_SPAN) return sp;
    const targetLen = 12;
    let bestStart = sp.start;
    let bestScore = -Infinity;
    for (let s = sp.start; s + targetLen - 1 <= sp.end; s += 1) {
      const e = s + targetLen - 1;
      const slice = nodes.slice(s, e + 1);
      const midAdultBonus = e >= 20 && s <= 70 ? 2.5 : 0;
      let val: number;
      if (mode === 'golden') {
        const avg = slice.reduce((acc, n) => acc + n.score, 0) / slice.length;
        val = avg + midAdultBonus;
      } else {
        const avgLow = slice.reduce((acc, n) => acc + (70 - n.score), 0) / slice.length;
        const breakerRatio =
          slice.filter((n) => n.hasSevereBreakerHit || n.isDualTrackTurning).length / slice.length;
        val = avgLow + breakerRatio * 14 + midAdultBonus;
      }
      if (val > bestScore) {
        bestScore = val;
        bestStart = s;
      }
    }
    return { start: bestStart, end: bestStart + targetLen - 1 };
  };

  // --- 1. Golden Rising Bands (target 2–3, strictly <= 14 yrs each) ---
  const sortedScores = [...nodes].map((n) => n.score).sort((a, b) => a - b);
  const p72 = sortedScores[Math.floor(sortedScores.length * 0.72)] ?? 65;
  const goldenThreshold = Math.max(63, Math.min(68, p72));
  const goldenMask = nodes.map(
    (n) => n.stance === 'opportunity' || (n.score >= goldenThreshold && !n.hasSevereBreakerHit),
  );
  const goldenSpans = buildSpans(goldenMask)
    .filter((sp) => sp.end - sp.start >= 1)
    .map((rawSp) => {
      const sp = trimSpanToCore(rawSp, 'golden');
      const slice = nodes.slice(sp.start, sp.end + 1);
      const avg = slice.reduce((a, b) => a + b.score, 0) / slice.length;
      const peak = slice.reduce((best, cur) => (cur.score > best.score ? cur : best), slice[0]!);
      const adultBonus = sp.end >= 18 && sp.start <= 72 ? 3 : 0;
      return { ...sp, avg, peak, rankScore: avg + Math.min(6, slice.length * 0.5) + adultBonus };
    })
    .sort((a, b) => b.rankScore - a.rankScore);

  // Deduplicate / cap to 3 well-separated spans; fallback to rolling 5-year best windows if < 2
  const chosenGolden: typeof goldenSpans = [];
  for (const sp of goldenSpans) {
    if (chosenGolden.length >= 3) break;
    if (chosenGolden.every((c) => sp.end < c.start - 2 || sp.start > c.end + 2)) {
      chosenGolden.push(sp);
    }
  }
  if (chosenGolden.length < 2) {
    // Rolling 5-year window relative-percentile fallback (flat chart safety)
    const windows5: typeof goldenSpans = [];
    for (let i = 15; i <= 76; i += 3) {
      const slice = nodes.slice(i, i + 5);
      const avg = slice.reduce((a, b) => a + b.score, 0) / slice.length;
      const peak = slice.reduce((best, cur) => (cur.score > best.score ? cur : best), slice[0]!);
      windows5.push({ start: i, end: i + 4, avg, peak, rankScore: avg });
    }
    windows5.sort((a, b) => b.rankScore - a.rankScore);
    for (const w of windows5) {
      if (chosenGolden.length >= 2) break;
      if (chosenGolden.every((c) => w.end < c.start - 4 || w.start > c.end + 4)) {
        chosenGolden.push(w);
      }
    }
  }
  chosenGolden.sort((a, b) => a.start - b.start);

  // Lock 100% of golden ages so turningBands can NEVER overlap goldenBands by even 1 year
  const goldenAgeSet = new Set<number>();
  for (const g of chosenGolden) {
    for (let a = g.start; a <= g.end; a += 1) {
      goldenAgeSet.add(a);
    }
  }

  const goldenBands: LifelongBandHighlight[] = chosenGolden.map((g, idx) => {
    const startNode = nodes[g.start]!;
    const endNode = nodes[g.end]!;
    const stagePrefix =
      g.end <= 16 ? '成长顺风段' : idx === 0 ? '黄金起势段' : idx === 1 ? '高能收获段' : '舒展丰盈段';
    return {
      id: `golden-${g.start}-${g.end}`,
      kind: 'golden',
      startAge: g.start,
      endAge: g.end,
      startYear: startNode.calendarYear,
      endYear: endNode.calendarYear,
      peakAge: g.peak.age,
      peakYear: g.peak.calendarYear,
      peakScore: g.peak.score,
      plainTitle: `${g.start}–${g.end}岁 · ${stagePrefix}`,
      plainSummary: scrubLifelongPlainText(
        `${startNode.calendarYear}–${endNode.calendarYear}年整体顺风明显，${g.peak.calendarYear}年（${g.peak.age}岁）前后状态尤为亮眼。`,
      ),
      proLabel: `${findBandGanZhi(g.start, g.end)}（${startNode.calendarYear}–${endNode.calendarYear}）`,
    };
  });

  // --- 2. Turning / Calibration Bands (target 1–2, 100% disjoint from goldenAgeSet & <= 14 yrs) ---
  const p22 = sortedScores[Math.floor(sortedScores.length * 0.22)] ?? 54;
  const turningThreshold = Math.min(54, Math.max(46, p22));
  const turningMask = nodes.map(
    (n) =>
      !goldenAgeSet.has(n.age) &&
      (n.stance === 'caution' ||
        n.hasSevereBreakerHit ||
        n.isDualTrackTurning ||
        n.score <= turningThreshold),
  );
  const turningSpans = buildSpans(turningMask, goldenAgeSet)
    .map((rawSp) => {
      const sp = trimSpanToCore(rawSp, 'turning');
      const slice = nodes.slice(sp.start, sp.end + 1);
      const minNode = slice.reduce((low, cur) => (cur.score < low.score ? cur : low), slice[0]!);
      const maxTension = Math.max(...slice.map((n) => n.dialecticTension));
      const hasBreaker = slice.some((n) => n.hasSevereBreakerHit || n.isDualTrackTurning);
      const adultBonus = sp.end >= 18 && sp.start <= 75 ? 4 : 0;
      const severity =
        (65 - minNode.score) + maxTension * 0.5 + (hasBreaker ? 8 : 0) + adultBonus;
      return { ...sp, minNode, severity };
    })
    .sort((a, b) => b.severity - a.severity);

  const chosenTurning: typeof turningSpans = [];
  for (const sp of turningSpans) {
    if (chosenTurning.length >= 2) break;
    let touchesGolden = false;
    for (let a = sp.start; a <= sp.end; a += 1) {
      if (goldenAgeSet.has(a)) {
        touchesGolden = true;
        break;
      }
    }
    if (touchesGolden) continue;
    if (chosenTurning.every((c) => sp.end < c.start - 3 || sp.start > c.end + 3)) {
      chosenTurning.push(sp);
    }
  }
  if (chosenTurning.length < 1) {
    // Guaranteed disjoint fallback: lowest-score non-golden age with clipped <=3-year span
    const candidateNodes = nodes
      .slice(18, 76)
      .filter((n) => !goldenAgeSet.has(n.age));
    const fallbackPool = candidateNodes.length > 0 ? candidateNodes : nodes.filter((n) => !goldenAgeSet.has(n.age));
    if (fallbackPool.length > 0) {
      const trough = fallbackPool.reduce((low, cur) => (cur.score < low.score ? cur : low), fallbackPool[0]!);
      let s = trough.age;
      let e = trough.age;
      if (s > 0 && !goldenAgeSet.has(s - 1)) s -= 1;
      if (e < 85 && !goldenAgeSet.has(e + 1)) e += 1;
      chosenTurning.push({ start: s, end: e, minNode: trough, severity: 10 });
    }
  }
  chosenTurning.sort((a, b) => a.start - b.start);

  const turningBands: LifelongBandHighlight[] = chosenTurning.map((t, idx) => {
    const startNode = nodes[t.start]!;
    const endNode = nodes[t.end]!;
    const titleTag = idx === 0 ? '重要校准转折期' : '蓄力换挡期';
    return {
      id: `turning-${t.start}-${t.end}`,
      kind: 'turning',
      startAge: t.start,
      endAge: t.end,
      startYear: startNode.calendarYear,
      endYear: endNode.calendarYear,
      peakAge: t.minNode.age,
      peakYear: t.minNode.calendarYear,
      peakScore: t.minNode.score,
      plainTitle:
        t.start === t.end
          ? `${t.start}岁 · ${titleTag}`
          : `${t.start}–${t.end}岁 · ${titleTag}`,
      plainSummary: scrubLifelongPlainText(
        `${startNode.calendarYear}–${endNode.calendarYear}年更适合放慢节奏、聚焦核心并做减法，${t.minNode.calendarYear}年（${t.minNode.age}岁）前后尤需留白稳进。`,
      ),
      proLabel: `${findBandGanZhi(t.start, t.end)}（${startNode.calendarYear}–${endNode.calendarYear}）`,
    };
  });

  return { goldenBands, turningBands };
}

/* ============================================================================
 * MAIN ENGINE: COMPUTE LIFELONG CURVE V5.2 (0–85 YEARS, TARGET 15–30MS)
 * ============================================================================ */

export function computeLifelongCurveV52(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  ziweiChart: ZiWeiChartV35 | null | undefined,
  todayReferenceUtcIso: string = new Date().toISOString(),
): LifelongCurvePayloadV52 {
  const tStart = nowMs();

  const bazi = layer2.bazi;
  const balance = layer2.balanceNeed;
  const birthBaziYear = resolveBirthBaziYear(layer1.input.year, bazi.pillars.year);
  const birthCivilYear = layer1.input.year;

  const natalYear = bazi.pillars.year;
  const natalMonth = bazi.pillars.month;
  const natalDay = bazi.pillars.day;
  const natalHour = bazi.pillars.hour;
  const monthAff = computePillarAffinity(balance, natalMonth.stem, natalMonth.branch);
  const natalDayAff = computePillarAffinity(balance, natalDay.stem, natalDay.branch);
  const natalMonthAff = monthAff;

  const specialPattern = balance.specialPattern;
  const isSpecialChart = Boolean(specialPattern && specialPattern.type !== 'regular');
  const isQuasiFollow = Boolean(specialPattern?.isQuasiFollow);
  const isWeakChart =
    balance.dayMasterStrength === 'weak' || balance.dayMasterStrength === 'very_weak';

  const cycles: DaYunCycle[] = bazi.dayun.cycles;
  const dayunStartMonth = parseIsoMonth(bazi.dayun.startDateIso);

  // Pre-build O(1) ZiWei star -> natal palace index map
  const starToPalaceIdx = new Map<string, number>();
  const palaceNameToIdx = new Map<ZiWeiPalaceName, number>();
  const zwPalaces = ziweiChart?.palaces ?? [];
  const zwDaXianCycles = ziweiChart?.daxianCycles ?? [];
  const zwBureauNumber = ziweiChart?.bureauNumber ?? 2;
  zwPalaces.forEach((p, idx) => {
    palaceNameToIdx.set(p.name, idx);
    for (const s of [
      ...p.majorStars,
      ...p.assistantStars,
      ...(p.auspiciousStars ?? []),
      ...(p.maleficStars ?? []),
    ]) {
      if (!starToPalaceIdx.has(s)) {
        starToPalaceIdx.set(s, idx);
      }
    }
  });

  // Pre-build 86-year quarterly slow-planet ephemeris grid (1,725 calls, ~10-20ms)
  const slowGrid = buildSlowPlanetQuarterlyGrid(birthBaziYear);

  // Natal astro reference longitudes
  const natalSunDeg = layer1.geocentric.Sun.apparentEclipticLongitudeDeg;
  const natalMoonDeg = layer1.geocentric.Moon.apparentEclipticLongitudeDeg;
  const natalJupiterDeg = layer1.geocentric.Jupiter.apparentEclipticLongitudeDeg;
  const natalSaturnDeg = layer1.geocentric.Saturn.apparentEclipticLongitudeDeg;
  const natalUranusDeg = layer1.geocentric.Uranus.apparentEclipticLongitudeDeg;
  const natalAscDeg = layer1.horizon.ascendantLonDeg;
  const natalMcDeg = layer1.horizon.midheavenLonDeg;
  const natalDscDeg = layer1.horizon.descendantLonDeg;
  const natalIcDeg = layer1.horizon.imumCoeliLonDeg;

  const outerTargets: ReadonlyArray<{ label: string; deg: number }> = [
    { label: '太阳', deg: natalSunDeg },
    { label: '月亮', deg: natalMoonDeg },
    { label: '上升点(ASC)', deg: natalAscDeg },
    { label: '中天(MC)', deg: natalMcDeg },
    { label: '下降点(DSC)', deg: natalDscDeg },
    { label: '天底(IC)', deg: natalIcDeg },
  ];

  // Track DaYun / DaXian ribbon coverage clipped to [0..85]
  const dayunBandMap = new Map<number, LifelongDaYunBand>();
  const daxianBandMap = new Map<number, LifelongDaXianBand>();

  const nodes: LifelongYearNode[] = [];

  for (let age = 0; age < LIFELONG_SPAN_YEARS; age += 1) {
    const nominalAge = age + 1;
    const calYear = birthBaziYear + age;
    const ageStage = resolveAgeStage(age);
    const ln = getAnnualGanZhiForBaziYear(calYear);
    const milestones: LifelongMilestoneTag[] = [];
    let dialecticTension = 0;
    let hasSevereBreakerHit = false;
    let isDualTrackTurning = false;

    /* ---------------- 1. Main Pillar: BaZi DaYun × Liunian (60%, [-30, +30]) ---------------- */
    let activeCycleIdx = -1;
    for (let ci = 0; ci < cycles.length; ci += 1) {
      const c = cycles[ci]!;
      if (calYear >= c.startYear && calYear <= c.endYear) {
        activeCycleIdx = ci;
        break;
      }
    }
    if (activeCycleIdx === -1 && cycles.length > 0 && calYear > cycles[cycles.length - 1]!.endYear) {
      activeCycleIdx = cycles.length - 1;
    }

    const activeCycle = activeCycleIdx >= 0 ? cycles[activeCycleIdx]! : null;
    const prevCycle = activeCycleIdx > 0 ? cycles[activeCycleIdx - 1]! : null;
    const isDaYunTransitionYear = Boolean(
      activeCycle && prevCycle && calYear === activeCycle.startYear,
    );

    let dyAffRaw = monthAff * 0.45;
    let transitionEventDelta = 0;
    let breakerExtra = 0;

    if (activeCycle) {
      const currAff = computePillarAffinity(balance, activeCycle.stem, activeCycle.branch);
      if (isDaYunTransitionYear && prevCycle) {
        const prevAff = computePillarAffinity(balance, prevCycle.stem, prevCycle.branch);
        const prevWeight =
          dayunStartMonth !== null
            ? clamp((dayunStartMonth - 0.5) / 12, 0.2, 0.8)
            : 0.35;
        dyAffRaw = prevWeight * prevAff + (1 - prevWeight) * currAff;
        const shiftDiff = currAff - prevAff;
        if (shiftDiff <= -0.45) {
          transitionEventDelta = -2.5;
          milestones.push({
            kind: 'dayun_shift',
            source: 'bazi',
            polarity: 'turning',
            proLabel: `交脱运校准(${prevCycle.ganZhi}→${activeCycle.ganZhi})`,
            plainLabel: '十年阶段换挡',
            detailCn: `由${prevCycle.ganZhi}转入${activeCycle.ganZhi}大运，气机由顺转紧，宜先守后攻。`,
          });
        } else if (shiftDiff >= 0.45) {
          transitionEventDelta = 1.5;
          milestones.push({
            kind: 'dayun_shift',
            source: 'bazi',
            polarity: 'positive',
            proLabel: `交脱运起势(${prevCycle.ganZhi}→${activeCycle.ganZhi})`,
            plainLabel: '新阶段起势',
            detailCn: `由${prevCycle.ganZhi}转入${activeCycle.ganZhi}大运，助力逐步打开。`,
          });
        }
      } else {
        dyAffRaw = currAff;
      }

      // Special-pattern counter-DaYun amplification (从格/专旺格破格逆运)
      const dyBranchEl = BRANCH_ELEMENT[activeCycle.branch];
      const dyBranchAff = dyBranchEl ? climateAffinity(balance, dyBranchEl) : 0;
      const dyClashesNatalCore =
        BRANCH_CLASH_MAP[activeCycle.branch] === natalMonth.branch ||
        BRANCH_CLASH_MAP[activeCycle.branch] === natalDay.branch;
      const isPatternBreakerDaYun =
        isSpecialChart &&
        (currAff <= -0.35 || (dyBranchAff <= -0.65 && dyClashesNatalCore));

      if (isPatternBreakerDaYun) {
        if (!isQuasiFollow) {
          dyAffRaw = Math.min(dyAffRaw, currAff) * 1.45;
          if (dyClashesNatalCore) {
            breakerExtra -= 4.5;
          }
          hasSevereBreakerHit = true;
          dialecticTension += 4.5;
          milestones.push({
            kind: 'pattern_breaker',
            source: 'bazi',
            polarity: 'tension',
            proLabel: `特殊格局逆运(${activeCycle.ganZhi})`,
            plainLabel: '主线承压考验',
            detailCn: `${activeCycle.ganZhi}逆冲特殊格局旺势，宜严守边界、减少激进扩张。`,
          });
        } else {
          dyAffRaw = Math.min(dyAffRaw, currAff) * 1.25;
          isDualTrackTurning = true;
          dialecticTension += 4.0;
          milestones.push({
            kind: 'pattern_breaker',
            source: 'bazi',
            polarity: 'turning',
            proLabel: `假从双轨转折(${activeCycle.ganZhi})`,
            plainLabel: '双轨换挡转折',
            detailCn: `假从格遇${activeCycle.ganZhi}逆气大运，呈双轨拉扯转折，宜留足缓冲余地。`,
          });
        }
      }

      // Record DaYun ribbon metadata
      const existingBand = dayunBandMap.get(activeCycle.index);
      if (!existingBand) {
        const bandStance: LifelongStance = isPatternBreakerDaYun
          ? 'caution'
          : currAff >= 0.25
            ? 'opportunity'
            : currAff <= -0.25
              ? 'caution'
              : 'breakthrough';
        dayunBandMap.set(activeCycle.index, {
          index: activeCycle.index,
          ganZhi: activeCycle.ganZhi,
          startAge: age,
          endAge: age,
          startYear: calYear,
          endYear: calYear,
          affinityScore: Number(currAff.toFixed(3)),
          stance: bandStance,
          isPatternBreaker: isPatternBreakerDaYun,
        });
      } else {
        existingBand.endAge = age;
        existingBand.endYear = calYear;
      }
    }

    // Annual Liunian affinity + DaYun/Liunian synergy or dialectic tension
    const lnAff = computePillarAffinity(balance, ln.stem, ln.branch);
    let lnEffective = lnAff;
    if (dyAffRaw * lnAff > 0.08) {
      lnEffective = lnAff * 1.15;
    } else if (dyAffRaw * lnAff < -0.04) {
      dialecticTension += Math.min(5, Math.abs(dyAffRaw - lnAff) * 3.2);
    }

    // Annual BaZi inflection events (clamped to [-11, +9])
    let baziEventRaw = 0;

    // (a) 岁运并临
    if (activeCycle && ln.ganZhi === activeCycle.ganZhi) {
      if (lnAff >= 0.15) {
        baziEventRaw += 5.5;
        milestones.push({
          kind: 'suiyun_binglin',
          source: 'bazi',
          polarity: 'positive',
          proLabel: `岁运并临·助喜(${ln.ganZhi})`,
          plainLabel: '能量放大顺风年',
          detailCn: `流年与大运同值${ln.ganZhi}且助喜用，能量显著放大。`,
        });
      } else if (lnAff <= -0.15) {
        baziEventRaw -= 7.5;
        hasSevereBreakerHit = true;
        dialecticTension += 5.0;
        milestones.push({
          kind: 'suiyun_binglin',
          source: 'bazi',
          polarity: 'tension',
          proLabel: `岁运并临·承压(${ln.ganZhi})`,
          plainLabel: '关键谨慎沉淀年',
          detailCn: `流年与大运同值${ln.ganZhi}且触忌神，宜稳守底盘、减少冒险决策。`,
        });
      } else {
        baziEventRaw -= 2.5;
        dialecticTension += 5.0;
        milestones.push({
          kind: 'suiyun_binglin',
          source: 'bazi',
          polarity: 'turning',
          proLabel: `岁运并临(${ln.ganZhi})`,
          plainLabel: '重要节点聚焦年',
          detailCn: `流年与大运同值${ln.ganZhi}，变动与聚焦感同步增强。`,
        });
      }
    }

    // (b) 天克地冲 (against active DaYun / Natal Day / Natal Month)
    const tkTargets: Array<{
      name: string;
      pillar: { stem: string; branch: string };
      aff: number;
      isDay: boolean;
      isDaYun: boolean;
    }> = [
      { name: '日柱', pillar: natalDay, aff: natalDayAff, isDay: true, isDaYun: false },
      { name: '月柱', pillar: natalMonth, aff: natalMonthAff, isDay: false, isDaYun: false },
    ];
    if (activeCycle) {
      tkTargets.unshift({
        name: '大运',
        pillar: activeCycle,
        aff: computePillarAffinity(balance, activeCycle.stem, activeCycle.branch),
        isDay: false,
        isDaYun: true,
      });
    }
    const tkHitSet = new Set<string>();
    for (const target of tkTargets) {
      if (isTianKeDiChong(ln, target.pillar)) {
        tkHitSet.add(target.name);
        if ((target.isDay && isWeakChart) || (isSpecialChart && lnAff <= -0.25)) {
          baziEventRaw -= 8.0;
          hasSevereBreakerHit = true;
          dialecticTension += 5.5;
        } else if (target.aff >= 0.15 || target.isDaYun) {
          baziEventRaw -= 6.5;
          dialecticTension += 4.5;
        } else if (target.aff <= -0.15) {
          baziEventRaw -= 1.5;
          dialecticTension += 6.5;
        } else {
          baziEventRaw -= 4.0;
          dialecticTension += 4.0;
        }
        milestones.push({
          kind: 'tianke_dichong',
          source: 'bazi',
          polarity: 'tension',
          proLabel: `天克地冲${target.name}(${ln.ganZhi})`,
          plainLabel: '大步调频破旧年',
          detailCn: `流年${ln.ganZhi}与${target.name}${target.pillar.stem}${target.pillar.branch}天克地冲，变动幅度较大。`,
        });
        break; // count strongest TianKeDiChong once per year
      }
    }

    // (c) 天合地合
    for (const target of tkTargets) {
      if (isTianHeDiHe(ln, target.pillar)) {
        if (lnAff >= 0) {
          baziEventRaw += 4.5;
          milestones.push({
            kind: 'tianhe_dihe',
            source: 'bazi',
            polarity: 'positive',
            proLabel: `天合地合${target.name}(${ln.ganZhi})`,
            plainLabel: '合作顺合契机年',
            detailCn: `流年${ln.ganZhi}与${target.name}天合地合且助喜，协作与助力易聚。`,
          });
        } else {
          baziEventRaw -= 2.5;
          dialecticTension += 2.5;
          milestones.push({
            kind: 'tianhe_dihe',
            source: 'bazi',
            polarity: 'turning',
            proLabel: `天合地合牵绊(${ln.ganZhi})`,
            plainLabel: '人情牵绊整理年',
            detailCn: `流年${ln.ganZhi}与${target.name}天合地合但偏忌，需防人情与承诺过载。`,
          });
        }
        break;
      }
    }

    // Collect natal + activeCycle + annual branches for SanXing / SanHe / SanHui
    const baseBranches = new Set<string>([
      natalYear.branch,
      natalMonth.branch,
      natalDay.branch,
      natalHour.branch,
      ...(activeCycle ? [activeCycle.branch] : []),
    ]);
    const allBranches = new Set<string>([...baseBranches, ln.branch]);

    // (d) 完整三刑
    for (const sx of FULL_SANXING_GROUPS) {
      if (
        sx.branches.includes(ln.branch) &&
        sx.branches.every((b) => allBranches.has(b))
      ) {
        baziEventRaw -= 5.0;
        dialecticTension += 4.5;
        milestones.push({
          kind: 'sanxing',
          source: 'bazi',
          polarity: 'tension',
          proLabel: sx.label,
          plainLabel: '细节摩擦校准年',
          detailCn: `岁运引动${sx.label}，处理合约、健康与人际细节宜多留余地。`,
        });
        break;
      }
    }

    // (e) 三合 / 三会成局 (newly completed by Liunian branch)
    const bureauGroups = [...SANHE_GROUPS, ...SANHUI_GROUPS];
    for (const grp of bureauGroups) {
      if (
        grp.branches.includes(ln.branch) &&
        !grp.branches.every((b) => baseBranches.has(b)) &&
        grp.branches.every((b) => allBranches.has(b))
      ) {
        const grpAff = climateAffinity(balance, grp.element);
        if (grpAff >= 0) {
          baziEventRaw += 4.2;
          milestones.push({
            kind: 'sanhe_sanhui',
            source: 'bazi',
            polarity: 'positive',
            proLabel: `${grp.label}·成势`,
            plainLabel: '聚势加速年',
            detailCn: `流年${ln.branch}补齐${grp.label}且顺喜用，势能汇聚。`,
          });
        } else {
          baziEventRaw -= 4.5;
          dialecticTension += 3.5;
          milestones.push({
            kind: 'sanhe_sanhui',
            source: 'bazi',
            polarity: 'tension',
            proLabel: `${grp.label}·偏忌承压`,
            plainLabel: '精力透支提醒年',
            detailCn: `流年${ln.branch}补齐${grp.label}但偏忌神，宜防精力透支。`,
          });
        }
        break;
      }
    }

    // (f) 单向六冲 (when not already TianKeDiChong against that target)
    for (const target of tkTargets) {
      if (tkHitSet.has(target.name)) continue;
      if (BRANCH_CLASH_MAP[ln.branch] === target.pillar.branch) {
        const targetBranchEl = BRANCH_ELEMENT[target.pillar.branch];
        const targetBranchAff = targetBranchEl ? climateAffinity(balance, targetBranchEl) : 0;
        if (targetBranchAff >= 0.15) {
          baziEventRaw -= 3.2;
          dialecticTension += 2.5;
        } else if (targetBranchAff <= -0.15) {
          baziEventRaw += 1.2;
          dialecticTension += 3.5;
        } else {
          baziEventRaw -= 1.0;
          dialecticTension += 2.0;
        }
        milestones.push({
          kind: 'branch_clash',
          source: 'bazi',
          polarity: targetBranchAff <= -0.15 ? 'turning' : 'tension',
          proLabel: `流年六冲${target.name}(${ln.branch}${target.pillar.branch}冲)`,
          plainLabel: '变动调频年',
          detailCn: `流年${ln.branch}与${target.name}${target.pillar.branch}相冲，节奏易有位移变动。`,
        });
        break;
      }
    }

    const baziEventScore = clamp(baziEventRaw + transitionEventDelta, -11, 9);
    const baziRaw = clamp(dyAffRaw * 15.0 + lnEffective * 10.0 + baziEventScore + breakerExtra, -30, 30);

    /* ---------------- 2. Secondary Pillar: ZiWei DaXian × Annual SiHua (25%, [-12.5, +12.5]) ---------------- */
    let activeDaXian: ZiWeiDaXianCycle | null = null;
    let preBureauFactor = 1.0;
    for (const dx of zwDaXianCycles) {
      if (nominalAge >= dx.startAge && nominalAge <= dx.endAge) {
        activeDaXian = dx;
        break;
      }
    }
    if (!activeDaXian && zwDaXianCycles.length > 0) {
      if (nominalAge < zwBureauNumber) {
        activeDaXian = zwDaXianCycles[0]!;
        preBureauFactor = 0.5;
      } else {
        activeDaXian = zwDaXianCycles[zwDaXianCycles.length - 1]!;
      }
    }

    const dxQuality =
      ziweiChart && activeDaXian ? computeDaXianPalaceQuality(ziweiChart, activeDaXian) : 0;
    const dxBase = dxQuality * 1.35 * preBureauFactor;

    if (activeDaXian) {
      const existingDxBand = daxianBandMap.get(activeDaXian.index);
      if (!existingDxBand) {
        daxianBandMap.set(activeDaXian.index, {
          index: activeDaXian.index,
          ganZhi: activeDaXian.ganZhi,
          natalPalaceName: activeDaXian.natalPalaceName,
          startAge: age,
          endAge: age,
          qualityScore: Number(dxQuality.toFixed(2)),
        });
      } else {
        existingDxBand.endAge = age;
      }
    }

    let sihuaDelta = 0;
    const annSiHuaStars = ZIWEI_SIHUA_TABLE[ln.stem];
    if (annSiHuaStars && zwPalaces.length > 0) {
      const [luStar, quanStar, keStar, jiStar] = annSiHuaStars;
      const annLuIdx = starToPalaceIdx.get(luStar) ?? null;
      const annQuanIdx = starToPalaceIdx.get(quanStar) ?? null;
      const annKeIdx = starToPalaceIdx.get(keStar) ?? null;
      const annJiIdx = starToPalaceIdx.get(jiStar) ?? null;

      const dxLuHit = activeDaXian?.siHua.find((h) => h.type === '化禄');
      const dxJiHit = activeDaXian?.siHua.find((h) => h.type === '化忌');
      const dxLuIdx = dxLuHit ? (palaceNameToIdx.get(dxLuHit.natalPalace) ?? null) : null;
      const dxJiIdx = dxJiHit ? (palaceNameToIdx.get(dxJiHit.natalPalace) ?? null) : null;

      const touchesCore = (idx: number | null): boolean => {
        if (idx === null) return false;
        const p = zwPalaces[idx];
        const opp = zwPalaces[(idx + 6) % 12];
        return Boolean(
          (p && CORE_ZIWEI_PALACES.has(p.name)) || (opp && CORE_ZIWEI_PALACES.has(opp.name)),
        );
      };
      const isSameOrOpposite = (a: number | null, b: number | null): boolean =>
        a !== null && b !== null && (a === b || (a + 6) % 12 === b);
      const maleficDiscount = (idx: number | null): number => {
        if (idx === null) return 1;
        const p = zwPalaces[idx];
        return (p?.maleficStars?.length ?? 0) >= 2 ? 0.5 : 1;
      };

      // 双禄交流 vs 单禄
      if (isSameOrOpposite(dxLuIdx, annLuIdx) && touchesCore(annLuIdx)) {
        sihuaDelta += 4.2;
        milestones.push({
          kind: 'ziwei_double_lu',
          source: 'ziwei',
          polarity: 'positive',
          proLabel: `双禄交流(${luStar}化禄)`,
          plainLabel: '贵人回报顺流年',
          detailCn: `大限化禄与流年${luStar}化禄叠合核心宫位，资源与机会顺畅。`,
        });
      } else if (annLuIdx !== null && CORE_ZIWEI_PALACES.has(zwPalaces[annLuIdx]!.name)) {
        sihuaDelta += 1.8 * maleficDiscount(annLuIdx);
      }

      if (annQuanIdx !== null && CORE_ZIWEI_PALACES.has(zwPalaces[annQuanIdx]!.name)) {
        sihuaDelta += 1.2 * maleficDiscount(annQuanIdx);
      }
      if (annKeIdx !== null && CORE_ZIWEI_PALACES.has(zwPalaces[annKeIdx]!.name)) {
        sihuaDelta += 0.8 * maleficDiscount(annKeIdx);
      }

      // 双忌叠冲 vs 单忌
      if (isSameOrOpposite(dxJiIdx, annJiIdx) && touchesCore(annJiIdx)) {
        sihuaDelta -= 5.2;
        dialecticTension += 4.0;
        milestones.push({
          kind: 'ziwei_double_ji',
          source: 'ziwei',
          polarity: 'tension',
          proLabel: `双忌叠冲(${jiStar}化忌)`,
          plainLabel: '精力防过载年',
          detailCn: `大限化忌与流年${jiStar}化忌叠冲核心宫位，宜防过度执念与透支。`,
        });
      } else if (touchesCore(annJiIdx)) {
        sihuaDelta -= 2.2;
      }

      // 同宫/对宫禄忌交战
      const hasLuJiClash =
        (isSameOrOpposite(dxLuIdx, annJiIdx) && touchesCore(annJiIdx)) ||
        (isSameOrOpposite(dxJiIdx, annLuIdx) && touchesCore(annLuIdx));
      if (hasLuJiClash) {
        sihuaDelta -= 1.0;
        dialecticTension += 6.0;
        milestones.push({
          kind: 'ziwei_lu_ji_clash',
          source: 'ziwei',
          polarity: 'turning',
          proLabel: '禄忌交战(得失并见)',
          plainLabel: '取舍权衡关键年',
          detailCn: '大限与流年禄忌同宫或对冲，机会与代价并存，重在精准取舍。',
        });
      }
    }

    const ziweiRaw = clamp(dxBase + sihuaDelta, -12.5, 12.5);

    /* ---------------- 3. Astro Slow-Planet Milestones (15%, [-7.5, +7.5]) ---------------- */
    let astroDelta = 0;

    // Saturn Return (~28-30, ~57-60, ~85)
    let saturnReturnFired = false;
    if (age >= 25) {
      const satRetOrb = minAspectOrbInYear(slowGrid, 'Saturn', age, natalSaturnDeg, 0);
      if (satRetOrb <= 3.5) {
        saturnReturnFired = true;
        astroDelta -= 2.2;
        dialecticTension += 5.5;
        milestones.push({
          kind: 'saturn_return',
          source: 'astro',
          polarity: 'turning',
          proLabel: `土星回归(${satRetOrb.toFixed(1)}°)`,
          plainLabel: '人生阶段重塑期',
          detailCn: `行运土星精合本命土星（容许度 ${satRetOrb.toFixed(1)}°），建立新阶段长期架构。`,
        });
      }
    }

    // Saturn hard aspect (90°/180° to natal Saturn/Sun/Moon)
    if (!saturnReturnFired && age >= 5) {
      const satHardTargets: Array<{ name: string; deg: number }> = [
        { name: '土星', deg: natalSaturnDeg },
        { name: '太阳', deg: natalSunDeg },
        { name: '月亮', deg: natalMoonDeg },
      ];
      let bestSatHard: { name: string; asp: 90 | 180; orb: number } | null = null;
      for (const t of satHardTargets) {
        for (const asp of [90, 180] as const) {
          const orb = minAspectOrbInYear(slowGrid, 'Saturn', age, t.deg, asp);
          if (orb <= 2.5 && (!bestSatHard || orb < bestSatHard.orb)) {
            bestSatHard = { name: t.name, asp, orb };
          }
        }
      }
      if (bestSatHard) {
        astroDelta -= 2.2;
        dialecticTension += 3.0;
        milestones.push({
          kind: 'saturn_hard',
          source: 'astro',
          polarity: 'tension',
          proLabel: `土星${bestSatHard.asp === 180 ? '冲' : '刑'}本命${bestSatHard.name}`,
          plainLabel: '耐力夯实期',
          detailCn: `行运土星与本命${bestSatHard.name}成 ${bestSatHard.asp}° 考验相位，宜稳步打基础。`,
        });
      }
    }

    // Jupiter Return (0° natal Jupiter, <= 5.0°) OR Jupiter 0°/120° Sun/MC (<= 3.0°)
    let jupFired = false;
    if (age >= 10) {
      const jupRetOrb = minAspectOrbInYear(slowGrid, 'Jupiter', age, natalJupiterDeg, 0);
      if (jupRetOrb <= 5.0) {
        jupFired = true;
        astroDelta += 3.2;
        milestones.push({
          kind: 'jupiter_return',
          source: 'astro',
          polarity: 'positive',
          proLabel: `木星回归(${jupRetOrb.toFixed(1)}°)`,
          plainLabel: '视野拓展顺风期',
          detailCn: `行运木星回归本命木星（容许度 ${jupRetOrb.toFixed(1)}°），视野与机会扩容。`,
        });
      }
    }
    if (!jupFired) {
      const jupSun0 = minAspectOrbInYear(slowGrid, 'Jupiter', age, natalSunDeg, 0);
      const jupSun120 = minAspectOrbInYear(slowGrid, 'Jupiter', age, natalSunDeg, 120);
      const jupMc0 = minAspectOrbInYear(slowGrid, 'Jupiter', age, natalMcDeg, 0);
      const jupMc120 = minAspectOrbInYear(slowGrid, 'Jupiter', age, natalMcDeg, 120);
      const minJupBoost = Math.min(jupSun0, jupSun120, jupMc0, jupMc120);
      if (minJupBoost <= 3.0) {
        astroDelta += 3.2;
        milestones.push({
          kind: 'jupiter_return',
          source: 'astro',
          polarity: 'positive',
          proLabel: '木星拱合太阳/中天',
          plainLabel: '扩容提速窗口',
          detailCn: '行运木星与本命太阳或中天成吉相位，外扩阻力显著降低。',
        });
      }
    }

    // Uranus Opposition (~41-44)
    let uranusOppFired = false;
    if (age >= 35) {
      const urOppOrb = minAspectOrbInYear(slowGrid, 'Uranus', age, natalUranusDeg, 180);
      if (urOppOrb <= 2.5) {
        uranusOppFired = true;
        astroDelta -= 1.2;
        dialecticTension += 5.5;
        milestones.push({
          kind: 'uranus_opposition',
          source: 'astro',
          polarity: 'turning',
          proLabel: `天王对分(${urOppOrb.toFixed(1)}°)`,
          plainLabel: '中段自我突破期',
          detailCn: `行运天王星对分本命天王星（容许度 ${urOppOrb.toFixed(1)}°），开启中段革新突破。`,
        });
      }
    }

    // Outer planets (Uranus/Neptune/Pluto) exact aspects (<= 2.2°) to 4 angles & Sun/Moon
    const outerBodies: ReadonlyArray<{ body: GeocentricBodyId; cn: string }> = [
      { body: 'Uranus', cn: '天王星' },
      { body: 'Neptune', cn: '海王星' },
      { body: 'Pluto', cn: '冥王星' },
    ];
    let outerCount = 0;
    for (const ob of outerBodies) {
      if (outerCount >= 2) break;
      if (ob.body === 'Uranus' && uranusOppFired) continue;
      let bestHit: { target: string; asp: 0 | 90 | 120 | 180; orb: number } | null = null;
      for (const t of outerTargets) {
        for (const asp of [0, 90, 120, 180] as const) {
          const orb = minAspectOrbInYear(slowGrid, ob.body, age, t.deg, asp);
          if (orb <= 2.2 && (!bestHit || orb < bestHit.orb)) {
            bestHit = { target: t.label, asp, orb };
          }
        }
      }
      if (bestHit) {
        outerCount += 1;
        if (bestHit.asp === 120) {
          astroDelta += 2.0;
          milestones.push({
            kind: 'outer_transit',
            source: 'astro',
            polarity: 'positive',
            proLabel: `${ob.cn}拱${bestHit.target}`,
            plainLabel: '深层灵感顺势期',
            detailCn: `行运${ob.cn}精准三合本命${bestHit.target}（${bestHit.orb.toFixed(1)}°）。`,
          });
        } else {
          astroDelta -= 2.4;
          dialecticTension += 4.5;
          milestones.push({
            kind: 'outer_transit',
            source: 'astro',
            polarity: 'turning',
            proLabel: `${ob.cn}${bestHit.asp === 0 ? '合' : bestHit.asp === 180 ? '冲' : '刑'}${bestHit.target}`,
            plainLabel: '深层转轨节点',
            detailCn: `行运${ob.cn}与本命${bestHit.target}成 ${bestHit.asp}° 深度重塑相位（${bestHit.orb.toFixed(1)}°）。`,
          });
        }
      }
    }

    const astroRaw = clamp(astroDelta, -7.5, 7.5);

    /* ---------------- 4. S-Curve Synthesis & 3-Tier Stance ---------------- */
    const totalRaw = baziRaw + ziweiRaw + astroRaw;
    const score = Math.round(clamp(60 + 32 * Math.tanh(totalRaw / 24), 28, 92));

    let stance: LifelongStance;
    if (score >= 66 && dialecticTension < 8 && !hasSevereBreakerHit) {
      stance = 'opportunity';
    } else if (score <= 52 || (hasSevereBreakerHit && score < 58)) {
      stance = 'caution';
    } else {
      stance = 'breakthrough';
    }

    const plainOneLine = buildPlainAnnualOneLine(
      age,
      ageStage,
      stance,
      milestones,
      isDaYunTransitionYear,
      isDualTrackTurning,
    );
    const proOneLine = buildProAnnualOneLine(
      calYear,
      age,
      ln.ganZhi,
      activeCycle?.ganZhi ?? null,
      activeDaXian?.natalPalaceName ?? null,
      activeDaXian?.ganZhi ?? null,
      stance,
      milestones,
    );

    nodes.push({
      age,
      nominalAge,
      calendarYear: calYear,
      ageStage,
      liunianGanZhi: ln.ganZhi,
      liunianStem: ln.stem,
      liunianBranch: ln.branch,
      dayunGanZhi: activeCycle?.ganZhi ?? null,
      dayunIndex: activeCycle?.index ?? null,
      isDaYunTransitionYear,
      daxianGanZhi: activeDaXian?.ganZhi ?? null,
      daxianPalaceName: activeDaXian?.natalPalaceName ?? null,
      score,
      stance,
      baziRaw: Number(baziRaw.toFixed(2)),
      ziweiRaw: Number(ziweiRaw.toFixed(2)),
      astroRaw: Number(astroRaw.toFixed(2)),
      dialecticTension: Number(dialecticTension.toFixed(2)),
      hasSevereBreakerHit,
      isDualTrackTurning,
      milestones,
      plainOneLine,
      proOneLine,
    });
  }

  const dayunBands = [...dayunBandMap.values()].sort((a, b) => a.startAge - b.startAge);
  const daxianBands = [...daxianBandMap.values()].sort((a, b) => a.startAge - b.startAge);
  const { goldenBands, turningBands } = extractBandHighlights(nodes, dayunBands);

  const todayYear = parseUtcPlus8Year(todayReferenceUtcIso);
  const ageNow = todayYear - birthBaziYear;
  const currentAgeIndex = ageNow >= 0 && ageNow < LIFELONG_SPAN_YEARS ? ageNow : null;
  const defaultFocusAgeIndex = currentAgeIndex !== null ? currentAgeIndex : 35;

  const computeDurationMs = Number((nowMs() - tStart).toFixed(2));

  return {
    birthBaziYear,
    birthCivilYear,
    nodes,
    dayunBands,
    daxianBands,
    goldenBands,
    turningBands,
    currentAgeIndex,
    defaultFocusAgeIndex,
    computeDurationMs,
  };
}

/* ============================================================================
 * MACRO / MICRO ANTI-CONTRADICTION RECONCILIATION (SECTION 2.3)
 * ============================================================================ */

function classifyMicroWindowStanceKey(win: RhythmWindowV3): LifelongStance {
  const convState = win.synthesisV35?.convergence?.primaryFocus?.state ?? null;

  const isStressed =
    convState === 'tension_calibration' ||
    win.archetype === 'calibration_recharge' ||
    win.archetype === 'consolidation_review' ||
    win.evidenceSummary.includes('承压') ||
    win.evidenceSummary.includes('略显过载') ||
    win.oneLineVerdict.includes('易过载') ||
    win.oneLineVerdict.includes('略偏敏感');

  if (isStressed) return 'caution';

  if (
    WINDOW_CAUTION_THEME_RE.test(`${win.hookTitle} ${win.headline}`) ||
    convState === 'dialectic_turning'
  ) {
    return 'breakthrough';
  }

  const isOpportunity =
    win.archetype === 'expansion' ||
    (win.archetype === 'breakthrough' &&
      (convState === 'catalytic_flow' ||
        win.evidenceSummary.includes('助喜顺势') ||
        win.oneLineVerdict.includes('顺势起飞')));

  if (isOpportunity) return 'opportunity';
  if (win.archetype === 'breakthrough') return 'breakthrough';
  return 'caution';
}

/**
 * Reconciles a focused year's macro stance against its 5 micro rhythm windows so
 * top-level macro labels and bottom-level micro action cards never contradict each other.
 */
export function reconcileMacroYearWithMicroWindows(
  node: LifelongYearNode,
  windows: readonly RhythmWindowV3[],
): LifelongReconciliationResult {
  let microOpportunityCount = 0;
  let microBreakthroughCount = 0;
  let microCautionCount = 0;

  for (const w of windows) {
    const key = classifyMicroWindowStanceKey(w);
    if (key === 'opportunity') microOpportunityCount += 1;
    else if (key === 'breakthrough') microBreakthroughCount += 1;
    else microCautionCount += 1;
  }

  let reconciledStance: LifelongStance = node.stance;
  let wasAdjusted = false;
  let reconciliationNotePlain: string | null = null;
  let reconciliationNotePro: string | null = null;

  if (
    node.stance === 'opportunity' &&
    (microCautionCount >= 4 || (microOpportunityCount === 0 && microCautionCount >= 3))
  ) {
    reconciledStance = node.score >= 60 ? 'breakthrough' : 'caution';
    wasAdjusted = true;
    reconciliationNotePlain =
      '这一年整体底色偏稳，但落到具体月份仍有几段紧凑考验，建议稳住节奏、分段推进。';
    reconciliationNotePro = `宏观底色偏顺（${node.score}），但该年微观 5 窗口偏紧（顺风机会 ${microOpportunityCount} / 破局攻坚 ${microBreakthroughCount} / 蓄力校准 ${microCautionCount}），综合校准为「${reconciledStance === 'breakthrough' ? '破局攻坚期' : '蓄力校准期'}」。`;
  } else if (
    node.stance === 'caution' &&
    microOpportunityCount >= 3 &&
    microCautionCount === 0
  ) {
    reconciledStance = 'breakthrough';
    wasAdjusted = true;
    reconciliationNotePlain =
      '这一年大背景以蓄力调整为主，但年内藏着多段顺手的小窗口，踩准节奏也能稳稳出彩。';
    reconciliationNotePro = `宏观底色偏守（${node.score}），但流月微观多段顺风窗打开（顺风机会 ${microOpportunityCount} / 破局攻坚 ${microBreakthroughCount} / 蓄力校准 0），综合校准为「破局攻坚期」。`;
  }

  return {
    calendarYear: node.calendarYear,
    macroStance: node.stance,
    reconciledStance,
    wasAdjusted,
    microOpportunityCount,
    microBreakthroughCount,
    microCautionCount,
    reconciliationNotePlain,
    reconciliationNotePro,
  };
}
