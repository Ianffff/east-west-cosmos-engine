import type {
  BalanceNeedProfile,
  BaZiChart,
  BirthInput,
  RhythmAgeVoice,
  RhythmLifeStageV47,
  RhythmMinorSubStageV52,
  WuXing,
  XuanKongOverlayV4,
  XuanKongPalaceCellV4,
  XuanKongPalaceState,
  XuanKongStarNumber,
} from '../../types/cosmos.schema';
import { resolveAgeVoice } from './baziDynamicsEngine';

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

const PERIOD_META: Record<
  XuanKongStarNumber,
  { yuan: string; cn: string; trigramElement: string }
> = {
  1: { yuan: '上元', cn: '一运', trigramElement: '坎水当令' },
  2: { yuan: '上元', cn: '二运', trigramElement: '坤土当令' },
  3: { yuan: '上元', cn: '三运', trigramElement: '震木当令' },
  4: { yuan: '中元', cn: '四运', trigramElement: '巽木当令' },
  5: { yuan: '中元', cn: '五运', trigramElement: '中土当令' },
  6: { yuan: '中元', cn: '六运', trigramElement: '乾金当令' },
  7: { yuan: '下元', cn: '七运', trigramElement: '兑金当令' },
  8: { yuan: '下元', cn: '八运', trigramElement: '艮土当令' },
  9: { yuan: '下元', cn: '九运', trigramElement: '离火当令' },
};

/**
 * Resolves the exact astronomical Lichun-adjusted birth BaZi year from Gate-1's authoritative year pillar.
 * Guarantees 100% cross-Act parity for Jan 1 – Feb 4 boundary births across all timezones.
 */
export function resolveBirthBaziYear(
  civilYear: number,
  yearPillar: { stem: string; branch: string },
): number {
  for (const candidate of [civilYear - 1, civilYear, civilYear + 1]) {
    const stem = STEMS[((candidate - 4) % 10 + 10) % 10];
    const branch = BRANCHES[((candidate - 4) % 12 + 12) % 12];
    if (stem === yearPillar.stem && branch === yearPillar.branch) {
      return candidate;
    }
  }
  return civilYear;
}

function resolvePeriodFromYear(baziYear: number): {
  periodNumber: XuanKongStarNumber;
  periodLabel: string;
  yuanCn: string;
} {
  const cycleIdx = Math.floor((baziYear - 1864) / 20);
  const startYear = 1864 + cycleIdx * 20;
  const endYear = startYear + 19;
  const periodNumber = ((((cycleIdx % 9) + 9) % 9) + 1) as XuanKongStarNumber;
  const meta = PERIOD_META[periodNumber];
  return {
    periodNumber,
    periodLabel: `${meta.yuan}${meta.cn} · ${meta.trigramElement}（${startYear}–${endYear}）`,
    yuanCn: `${meta.yuan}${meta.cn}`,
  };
}

function resolvePeriodStarVitality(
  star: XuanKongStarNumber,
  activePeriod: XuanKongStarNumber,
): { score: number; phase: string } {
  if (activePeriod === 9) {
    return {
      score: STAR_META[star].period9Score,
      phase: STAR_META[star].period9Phase,
    };
  }
  const pCn = PERIOD_META[activePeriod].cn;
  const next1 = ((activePeriod % 9) + 1) as XuanKongStarNumber;
  const next2 = (((activePeriod + 1) % 9) + 1) as XuanKongStarNumber;
  if (star === activePeriod) {
    return { score: 1.0, phase: `${pCn}当旺令星` };
  }
  if (star === next1) {
    return { score: 0.82, phase: `${pCn}未来生气星` };
  }
  if (star === next2) {
    return { score: 0.25, phase: `${pCn}远未来进气星` };
  }
  if (star === 5) {
    return { score: -0.95, phase: '失令静守星（宜静不宜扰）' };
  }
  if (star === 1 || star === 6 || star === 8) {
    return { score: 0.35, phase: '三白秩序正星' };
  }
  if (star === 4) {
    return { score: 0.3, phase: '文昌助力正星' };
  }
  if (star === 9) {
    return { score: 0.3, phase: '喜庆明火正星' };
  }
  if (star === 2) {
    return { score: -0.28, phase: '退气养护星' };
  }
  return { score: -0.35, phase: '失令争动/退气星' };
}

const STAR_META: Record<
  XuanKongStarNumber,
  {
    name: string;
    short: string;
    element: WuXing;
    period9Score: number; // Period 9 (2024-2043 离火九运) classical vitality score [-1, +1]
    period9Phase: string;
    theme: string;
  }
> = {
  9: {
    name: '九紫右弼',
    short: '九紫',
    element: 'fire',
    period9Score: 1.0,
    period9Phase: '九运第一当旺令星',
    theme: '公开显达、创意传播、声誉聚焦与喜庆机缘',
  },
  1: {
    name: '一白贪狼',
    short: '一白',
    element: 'water',
    period9Score: 0.85,
    period9Phase: '九运未来生气星',
    theme: '智识流通、人缘协作与跨界灵动机会',
  },
  2: {
    name: '二黑巨门',
    short: '二黑',
    element: 'earth',
    period9Score: 0.15,
    period9Phase: '九运远未来进气（脱纯死气，宜稳守养护）',
    theme: '厚土沉淀、日常收纳养护与防倦怠过劳',
  },
  8: {
    name: '八白左辅',
    short: '八白',
    element: 'earth',
    period9Score: 0.38,
    period9Phase: '刚退余温正星',
    theme: '稳健守成、既有成果收尾与颗粒归仓',
  },
  6: {
    name: '六白武曲',
    short: '六白',
    element: 'metal',
    period9Score: 0.35,
    period9Phase: '三白秩序正星',
    theme: '规则执行、权责定调与远行外务',
  },
  4: {
    name: '四绿文曲',
    short: '四绿',
    element: 'wood',
    period9Score: 0.32,
    period9Phase: '木生九运离火（文昌助力）',
    theme: '学习写作、策谋思考与温和社交对齐',
  },
  3: {
    name: '三碧禄存',
    short: '三碧',
    element: 'wood',
    period9Score: -0.35,
    period9Phase: '失令争动星',
    theme: '破冰行动力强但易急躁，沟通前先冷静落纸面',
  },
  7: {
    name: '七赤破军',
    short: '七赤',
    element: 'metal',
    period9Score: -0.32,
    period9Phase: '退气肃杀星',
    theme: '适合精准筛选与条款把关，言语表达宜留余地',
  },
  5: {
    name: '五黄廉贞',
    short: '五黄',
    element: 'earth',
    period9Score: -0.95,
    period9Phase: '失令静守星（宜静不宜扰）',
    theme: '空间减噪、暂缓折腾与留白校准',
  },
};

const NURTURING_STAR_THEME: Record<XuanKongStarNumber, string> = {
  9: '明朗欢欣、视觉感官启蒙与温和见光',
  1: '灵动聪慧、亲子互动与柔和好奇心',
  2: '厚土安养、日常起居收纳与充足休眠',
  8: '稳妥安顿、规律吃睡与温和夯实根基',
  6: '清朗有序、作息节律稳定与轻松外出',
  4: '温柔启蒙、绘本共读与轻松语言互动',
  3: '精力充沛但易小烦躁，傍晚宜提前安静舒缓',
  7: '对声音光线较敏感，日常交流轻声柔和更安稳',
  5: '空间减噪、减少折腾与静谧安睡留白',
};

const YOUTH_STAR_THEME: Record<XuanKongStarNumber, string> = {
  9: '思维明朗、课堂表达与特长展示',
  1: '灵动思考、同伴交流与课外拓展',
  2: '踏实沉淀、书桌收纳与规律早睡',
  8: '稳步积累、夯实基础与错题复盘',
  6: '自律有序、时间规划与体育锻炼',
  4: '文昌助学、深度阅读与笔记整理',
  3: '冲劲较足但易急躁，自习时先定心再下笔',
  7: '对细节与人际较敏感，沟通温和留余地更顺畅',
  5: '书房减噪、远离刷屏与安静休整留白',
};

const SENIOR_STAR_THEME: Record<XuanKongStarNumber, string> = {
  9: '暖意明朗、天伦喜庆与舒心茶叙',
  1: '清润活络、老友畅谈与短途漫游',
  2: '厚土安养、居家整理与充足休眠',
  8: '稳妥康泰、起居有常与饮食温润',
  6: '清朗有序、规律晨练与轻松散步',
  4: '读书阅历、笔墨园艺与温润交流',
  3: '筋骨宜舒展但忌急躁，遇事缓步更养神',
  7: '环境宜安静柔和，家常言语多一份宽容温和',
  5: '居家减噪、暂缓奔波与静谧养神留白',
};

/**
 * LuoShu 9-Palace Grid in traditional compass layout (South top, North bottom, East left, West right).
 */
const LUOSHU_PALACES: ReadonlyArray<{
  num: XuanKongStarNumber;
  row: 1 | 2 | 3;
  col: 1 | 2 | 3;
  dir: string;
  trigram: string;
  element: WuXing;
  branches: readonly string[];
}> = [
  { num: 4, row: 1, col: 1, dir: '东南', trigram: '巽', element: 'wood', branches: ['辰', '巳'] },
  { num: 9, row: 1, col: 2, dir: '正南', trigram: '离', element: 'fire', branches: ['午'] },
  { num: 2, row: 1, col: 3, dir: '西南', trigram: '坤', element: 'earth', branches: ['未', '申'] },
  { num: 3, row: 2, col: 1, dir: '正东', trigram: '震', element: 'wood', branches: ['卯'] },
  { num: 5, row: 2, col: 2, dir: '中宫', trigram: '中', element: 'earth', branches: [] },
  { num: 7, row: 2, col: 3, dir: '正西', trigram: '兑', element: 'metal', branches: ['酉'] },
  { num: 8, row: 3, col: 1, dir: '东北', trigram: '艮', element: 'earth', branches: ['丑', '寅'] },
  { num: 1, row: 3, col: 2, dir: '正北', trigram: '坎', element: 'water', branches: ['子'] },
  { num: 6, row: 3, col: 3, dir: '西北', trigram: '乾', element: 'metal', branches: ['戌', '亥'] },
];

const EAST_FOUR_SET = new Set<number>([1, 3, 4, 9]);
const WEST_FOUR_SET = new Set<number>([2, 6, 7, 8]);

/**
 * Closed-form 《紫白诀》 Annual Flying Star Center (Lichun-switched BaZi year, valid across all centuries).
 * 1864->1, 1924->4, 1984->7, 2024->3, 2025->2, 2026->1, 2027->9.
 */
export function computeAnnualCenterStar(baziYear: number): XuanKongStarNumber {
  const mod9 = ((baziYear % 9) + 9) % 9;
  return (((10 - mod9 + 9) % 9) + 1) as XuanKongStarNumber;
}

/**
 * Closed-form 《紫白诀》 Monthly Flying Star Center (12-Jie-switched solar-term month).
 * 子午卯酉年起8白(寅月), 辰戌丑未年起5黄, 寅申巳亥年起2黑, 逐月逆推入中.
 */
export function computeMonthlyCenterStar(
  yearBranchIdx: number,
  monthBranchIdx: number,
): XuanKongStarNumber {
  const group = ((yearBranchIdx % 3) + 3) % 3; // 0:子卯午酉->8, 1:丑辰未戌->5, 2:寅巳申亥->2
  const janCenter = 8 - 3 * group;
  const mOffset = (monthBranchIdx - 2 + 12) % 12; // 寅(2)->0, ..., 丑(1)->11
  return ((((janCenter - 1 - mOffset) % 9) + 9) % 9 + 1) as XuanKongStarNumber;
}

/**
 * Forward flight along the LuoShu path (5->6->7->8->9->1->2->3->4).
 */
export function flyStarToPalace(
  centerStar: XuanKongStarNumber,
  palaceNum: XuanKongStarNumber,
): XuanKongStarNumber {
  const step = (palaceNum - 5 + 9) % 9;
  return ((((centerStar - 1 + step) % 9) + 9) % 9 + 1) as XuanKongStarNumber;
}

/**
 * Closed-form Three-Era Personal Kua (三元本命卦: 男五寄坤2, 女五寄艮8).
 */
export function computePersonalKua(
  birthBaziYear: number,
  gender: 'male' | 'female',
): {
  rawStar: XuanKongStarNumber;
  kuaNumber: 1 | 2 | 3 | 4 | 6 | 7 | 8 | 9;
  group: 'east_four' | 'west_four';
} {
  const mod9 = ((birthBaziYear % 9) + 9) % 9;
  const rawStar = (
    gender === 'male'
      ? ((10 - mod9 + 9) % 9) + 1
      : ((mod9 + 3) % 9) + 1
  ) as XuanKongStarNumber;
  const kuaNumber = (rawStar === 5 ? (gender === 'male' ? 2 : 8) : rawStar) as
    | 1
    | 2
    | 3
    | 4
    | 6
    | 7
    | 8
    | 9;
  const group = EAST_FOUR_SET.has(kuaNumber) ? 'east_four' : 'west_four';
  return { rawStar, kuaNumber, group };
}

function resolveSanShaPalace(yearBranch: string): XuanKongStarNumber {
  if (yearBranch === '寅' || yearBranch === '午' || yearBranch === '戌') return 1; // 正北坎
  if (yearBranch === '申' || yearBranch === '子' || yearBranch === '辰') return 9; // 正南离
  if (yearBranch === '巳' || yearBranch === '酉' || yearBranch === '丑') return 3; // 正东震
  return 7; // 亥卯未 -> 正西兑
}

function detectDualStarCombo(
  a: XuanKongStarNumber,
  m: XuanKongStarNumber,
  voice: RhythmAgeVoice = 'adult',
): { label: string; bonus: number; forceQuiet?: boolean } | null {
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
  const lo = Math.min(a, m);
  const hi = Math.max(a, m);
  if (a === 9 && m === 9) {
    return {
      label: isNurturing
        ? '双九叠旺 · 明朗欢欣'
        : isYouth
          ? '双九叠旺 · 思维明朗'
          : isSenior
            ? '双九叠旺 · 暖意舒心'
            : '双九叠旺 · 离火显达',
      bonus: 0.48,
    };
  }
  if (a === 5 && m === 5) return { label: '双五叠临 · 宜静守减噪', bonus: -0.65, forceQuiet: true };
  if (lo === 2 && hi === 5) return { label: '二五交加 · 留白静养', bonus: -0.58, forceQuiet: true };
  if (lo === 1 && hi === 4) {
    return {
      label: isNurturing
        ? '一四同宫 · 温润启蒙'
        : isYouth
          ? '一四同宫 · 文昌助学'
          : isSenior
            ? '一四同宫 · 雅兴阅历'
            : '一四同宫 · 文昌通达',
      bonus: 0.42,
    };
  }
  if (lo === 1 && hi === 9) return { label: '一九合十 · 水火既济', bonus: 0.4 };
  if (lo === 1 && hi === 6) {
    return {
      label: isNurturing
        ? '一六共宗 · 秩序安养'
        : isYouth
          ? '一六共宗 · 条理自律'
          : isSenior
            ? '一六共宗 · 清朗安养'
            : '一六共宗 · 智慧秩序',
      bonus: 0.3,
    };
  }
  if (lo === 6 && hi === 8) {
    return {
      label: isNurturing
        ? '六八武辅 · 稳妥安养'
        : isYouth
          ? '六八武辅 · 扎实积累'
          : isSenior
            ? '六八武辅 · 稳妥康泰'
            : '六八武辅 · 务实兑现',
      bonus: 0.28,
    };
  }
  if (lo === 8 && hi === 9) {
    return {
      label: isNurturing
        ? '八九相生 · 舒展向好'
        : isYouth
          ? '八九相生 · 稳步提升'
          : isSenior
            ? '八九相生 · 舒心暖意'
            : '八九相生 · 稳健显化',
      bonus: 0.3,
    };
  }
  if (lo === 3 && hi === 7) {
    return {
      label: isNurturing
        ? '三七相逢 · 轻声舒缓'
        : isYouth
          ? '三七相逢 · 平和沟通'
          : isSenior
            ? '三七相逢 · 宽心缓行'
            : '三七相逢 · 沟通降温',
      bonus: -0.25,
    };
  }
  return null;
}

export function computeXuanKongOverlay(
  eventBaZi: BaZiChart,
  balanceNeed: BalanceNeedProfile,
  birthInput: BirthInput,
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): XuanKongOverlayV4 {
  const voice = resolveAgeVoice(lifeStage, minorSubStage);
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
  const liunian = eventBaZi.currentTimeline.liunian;
  const liuyue = eventBaZi.currentTimeline.liuyue;
  const baziYear = liunian.year;
  const yearBranchIdx = Math.max(0, BRANCHES.indexOf(liunian.branch as (typeof BRANCHES)[number]));
  const monthBranchIdx = Math.max(0, BRANCHES.indexOf(liuyue.branch as (typeof BRANCHES)[number]));

  const annualCenterStar = computeAnnualCenterStar(baziYear);
  const monthlyCenterStar = computeMonthlyCenterStar(yearBranchIdx, monthBranchIdx);
  const periodInfo = resolvePeriodFromYear(baziYear);
  const activePeriod = periodInfo.periodNumber;

  // Determine exact astronomical Lichun-adjusted birth BaZi year from Gate-1 year pillar
  const birthYearBazi = resolveBirthBaziYear(birthInput.year, eventBaZi.pillars.year);
  const kua = computePersonalKua(birthYearBazi, birthInput.gender);
  const personalAffinitySet = kua.group === 'east_four' ? EAST_FOUR_SET : WEST_FOUR_SET;

  const suiPoBranch = BRANCHES[(yearBranchIdx + 6) % 12]!;
  const sanShaPalace = resolveSanShaPalace(liunian.branch);

  const isHotDryAntiWood =
    balanceNeed.seasonalClimate === 'hot_dry' && balanceNeed.antiNaiveDeficiencyTriggered;

  const palaces: XuanKongPalaceCellV4[] = LUOSHU_PALACES.map((p) => {
    const periodStar = flyStarToPalace(activePeriod, p.num);
    const annualStar = flyStarToPalace(annualCenterStar, p.num);
    const monthlyStar = flyStarToPalace(monthlyCenterStar, p.num);
    const annMeta = STAR_META[annualStar];
    const monMeta = STAR_META[monthlyStar];
    const annVitality = resolvePeriodStarVitality(annualStar, activePeriod);
    const monVitality = resolvePeriodStarVitality(monthlyStar, activePeriod);
    const combo = detectDualStarCombo(annualStar, monthlyStar, voice);

    const isTaiSui = p.branches.includes(liunian.branch);
    const isSuiPo = p.branches.includes(suiPoBranch);
    const isSanSha = p.num === sanShaPalace;
    const isPersonalKuaMatch = p.num === 5 ? false : personalAffinitySet.has(p.num);

    // Weighted personal score combining active-period star vitality + dual-star combo + BaZi balanceNeed + personal Kua
    let rawScore = annVitality.score * 0.6 + monVitality.score * 0.4;
    if (combo) rawScore += combo.bonus;

    // Personal BaZi climate / balanceNeed modulation (prevents naive deficiency!)
    const palaceClimateBias = balanceNeed.scores[p.element] ?? 0;
    const starClimateBias =
      (balanceNeed.scores[annMeta.element] ?? 0) * 0.55 +
      (balanceNeed.scores[monMeta.element] ?? 0) * 0.45;
    rawScore += palaceClimateBias * 0.35 + starClimateBias * 0.25;

    if (isHotDryAntiWood && (p.element === 'fire' || p.element === 'wood')) {
      rawScore -= 0.25;
    }
    if (isPersonalKuaMatch) rawScore += 0.16;
    if (isSuiPo) rawScore -= 0.28;
    if (isSanSha) rawScore -= 0.18;
    if (annualStar === 5 || monthlyStar === 5) rawScore -= 0.45;

    const forceQuiet =
      Boolean(combo?.forceQuiet) ||
      annualStar === 5 ||
      (monthlyStar === 5 && (isTaiSui || isSuiPo || isSanSha));

    let state: XuanKongPalaceState;
    let stateTag: string;
    if (forceQuiet || rawScore <= -0.35) {
      state = 'quiet_buffer';
      stateTag = '宜守静';
    } else if (rawScore >= 0.38) {
      state = 'favorable_active';
      stateTag = isNurturing ? '宜休憩' : isSenior ? '宜静养' : '宜专注';
    } else {
      state = 'balanced';
      stateTag = '平和';
    }

    const flagsText = [
      isTaiSui ? '流年太岁方' : '',
      isSuiPo ? '流年岁破方' : '',
      isSanSha ? '三煞静守方' : '',
      isPersonalKuaMatch ? '契合本命卦' : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const palaceTitle = p.num === 5 ? '中宫（中土）' : `${p.dir}（${p.trigram}宫）`;
    const annTheme = isNurturing
      ? NURTURING_STAR_THEME[annualStar]
      : isYouth
        ? YOUTH_STAR_THEME[annualStar]
        : isSenior
          ? SENIOR_STAR_THEME[annualStar]
          : annMeta.theme;
    const symbolicNote =
      `${palaceTitle}值流年${annMeta.name}叠加流月${monMeta.name}` +
      `${combo ? `，形成「${combo.label}」` : ''}。` +
      `${annMeta.short}在${PERIOD_META[activePeriod].cn}属${annVitality.phase}，主${annTheme}` +
      `${flagsText ? `（${flagsText}）` : ''}。`;

    let actionNote: string;
    if (state === 'quiet_buffer') {
      actionNote = isNurturing
        ? p.num === 5
          ? '保持居家中枢清爽安静、空气流通与光线柔和，减少噪音刺激与频繁折腾，让孩子睡得踏实安稳。'
          : '此方位当下气场偏重滞或逢年岁动静交汇，保持整洁安静、减少堆放与嘈杂声响，留作静谧缓冲角最安稳。'
        : isYouth
          ? p.num === 5
            ? '保持居家书房与客厅中枢清爽安静、通风明亮，减少电子屏干扰与杂乱堆放，更能稳住专注力。'
            : '此方位当下气场偏重滞或逢年岁动静交汇，保持整洁清爽、少堆杂物，留作放松缓冲角更舒心。'
          : isSenior
            ? p.num === 5
              ? '保持居家中枢清爽安静与空气流通，减少繁杂声响与大幅挪动家具，安心静养最惬意。'
              : '此方位当下气场偏重滞或逢年岁动静交汇，保持整洁安静、少堆杂物与暂缓大拆改，用作清静缓冲角最妥帖。'
            : p.num === 5
              ? '保持居所/办公中枢清爽安静与通风，暂缓高频折腾或情绪化决断，把节奏收稳。'
              : `此方位当下气场偏重滞或逢年岁动静交汇，保持整洁安静、暂缓大拆改与噪音堆放，用作留白缓冲最稳妥。`;
    } else if (state === 'favorable_active') {
      const hotDryCaution =
        isHotDryAntiWood && (p.element === 'fire' || annualStar === 9)
          ? isNurturing
            ? '（本命偏炎燥，选通风清凉、光线柔和而不闷热处更佳）'
            : '（本命偏炎燥，选明亮清凉而不闷热处更佳）'
          : '';
      actionNote = isNurturing
        ? p.num === 5
          ? '居家中枢气场舒朗温和，适合一家人轻松陪伴、绘本共读与日常从容起居。'
          : `适合作为近期亲子陪伴、绘本共读、安静玩耍或白天小憩的优选居家区域${hotDryCaution}，保持通风舒朗、整洁柔和即可滋养好状态。`
        : isYouth
          ? p.num === 5
            ? '居家中枢气场通达清朗，适合梳理阶段学习计划、整理学科笔记与安静思考。'
            : `适合作为近期日常自习、课外阅读、错题复盘或兴趣创作的优选书桌区域${hotDryCaution}，保持光线澄明、桌面整洁即可明显提效。`
          : isSenior
            ? p.num === 5
              ? '居家中枢气场舒朗温润，适合一家人围坐茶叙、读书看报与从容享天伦。'
              : `适合作为近期品茗阅读、书法养花、听曲小憩或家人闲话家常的优选居家角落${hotDryCaution}，保持通风明亮、整洁舒心最养人。`
            : p.num === 5
              ? `中枢气场通达，适合统筹全局、整理核心文档与开展深度思考。`
              : `适合作为近期核心工作、深度阅读、提案沟通或灵感构思的优选区域${hotDryCaution}，保持光线澄明、桌面有序即可借势提效。`;
    } else {
      actionNote = isNurturing
        ? '气场平稳无明显冲扰，按日常起居习惯保持整洁通风与柔和留白即可。'
        : isYouth
          ? '气场平稳无明显冲扰，保持书桌与房间整洁通风、按熟悉作息学习休息即可。'
          : isSenior
            ? '气场平稳无明显冲扰，按日常康养起居保持居室整洁通风与舒心留白即可。'
            : '气场平稳无明显冲扰，按日常习惯保持整洁与适度留白即可。';
    }

    return {
      palaceNumber: p.num,
      gridRow: p.row,
      gridCol: p.col,
      directionCn: p.dir,
      trigramCn: p.trigram,
      element: p.element,
      periodStar,
      annualStar,
      monthlyStar,
      annualStarName: annMeta.name,
      monthlyStarName: monMeta.name,
      comboLabel: combo?.label ?? null,
      state,
      stateTag,
      score: Math.round(rawScore * 100) / 100,
      symbolicNote,
      actionNote,
      isTaiSui,
      isSuiPo,
      isSanSha,
      isPersonalKuaMatch,
    };
  });

  // Identify top preferred directions (excluding center unless center is uniquely strong) and quiet-buffer directions
  const directionalPalaces = palaces.filter((p) => p.palaceNumber !== 5);
  const preferredSorted = [...directionalPalaces]
    .filter((p) => p.state === 'favorable_active')
    .sort((a, b) => b.score - a.score);
  const preferredList = (
    preferredSorted.length > 0
      ? preferredSorted.slice(0, 2)
      : [...directionalPalaces].sort((a, b) => b.score - a.score).slice(0, 1)
  ).map((p) => ({
    directionCn: p.directionCn,
    trigramCn: p.trigramCn,
    reason: p.comboLabel ?? `${STAR_META[p.annualStar].short}×${STAR_META[p.monthlyStar].short}`,
  }));

  const quietList = [...directionalPalaces]
    .filter((p) => p.state === 'quiet_buffer')
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .map((p) => ({
      directionCn: p.directionCn,
      trigramCn: p.trigramCn,
      reason:
        p.comboLabel ??
        (p.annualStar === 5 || p.monthlyStar === 5
          ? '五黄宜静'
          : p.isSuiPo
            ? '岁破静守'
            : p.isSanSha
              ? '三煞静守'
              : '失令宜静'),
    }));

  // Highlight notable dual-star patterns (check center first, then any palace with 双九/一四/一九)
  const centerCell = palaces.find((p) => p.palaceNumber === 5)!;
  const doubleNineCell = palaces.find((p) => p.annualStar === 9 && p.monthlyStar === 9);
  const specialComboBadge =
    centerCell.comboLabel ??
    (doubleNineCell ? `${doubleNineCell.directionCn}${doubleNineCell.comboLabel}` : null);

  const prefText = preferredList.map((x) => `${x.directionCn}（${x.reason}）`).join(' · ');
  const quietText =
    quietList.length > 0
      ? quietList.map((x) => `${x.directionCn}（${x.reason}）`).join(' · ')
      : '无重滞区（全局平和）';
  const quickGlanceLine = `${isNurturing ? '宜休憩' : isSenior ? '宜静养' : '宜专注'}：${prefText} ｜ 宜守静：${quietText}`;

  const isSouthernOrTropical = birthInput.latitude < 0 || Math.abs(birthInput.latitude) < 23.5;
  const hemisphereNote = isSouthernOrTropical
    ? '[符号隐喻] 洛书九宫（上南下北）沿用传统地理方位符号定式；南半球及热带地区季节与正午太阳方位随赤纬变化，不作“正午恒偏北”物理断言，请结合当地采光气候参考。'
    : isNurturing
      ? '传统洛书九宫（上南下北 · 左东右西）仅作居家休憩与日常照护空间节律参考；因未录入住宅建造元运与罗盘坐向，不涉及宅盘山向双星论断。'
      : isYouth
        ? '传统洛书九宫（上南下北 · 左东右西）仅作居家书桌、阅读自习与休憩空间节律参考；因未录入住宅建造元运与罗盘坐向，不涉及宅盘山向双星论断。'
        : isSenior
          ? '传统洛书九宫（上南下北 · 左东右西）仅作居家康养、品茗阅读与起居空间节律参考；因未录入住宅建造元运与罗盘坐向，不涉及宅盘山向双星论断。'
          : '传统洛书九宫（上南下北 · 左东右西）用于工位与日常空间节律参考；因未录入住宅建造元运与罗盘坐向，不涉及宅盘山向双星论断。';

  return {
    periodNumber: activePeriod,
    periodLabel: periodInfo.periodLabel,
    baziYear,
    liunianGanZhi: liunian.ganZhi,
    liuyueGanZhi: liuyue.ganZhi,
    annualCenterStar,
    monthlyCenterStar,
    annualCenterStarName: STAR_META[annualCenterStar].name,
    monthlyCenterStarName: STAR_META[monthlyCenterStar].name,
    personalKuaNumber: kua.kuaNumber,
    personalKuaGroup: kua.group,
    personalKuaLabel: `${kua.kuaNumber} 命卦（${kua.group === 'east_four' ? '东四命' : '西四命'}）`,
    preferredPalaces: preferredList,
    quietPalaces: quietList,
    quickGlanceLine,
    specialComboBadge,
    hemisphereNote,
    palaces,
    classicalRef: `依《沈氏玄空学》《紫白诀》《八宅明镜》${periodInfo.yuanCn}旺衰、立春/交节紫白飞星与个人命卦调候合参（零宅盘虚构）`,
  };
}
