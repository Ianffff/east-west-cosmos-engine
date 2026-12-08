import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiInteractionHit,
  BaZiLifeStage,
  BaZiPeriodDynamicsV35,
  BaZiPillarTenGodSummary,
  BaZiTenGod,
  DaYunCycle,
  RhythmLifeStageV47,
  SovereignHexagramV4,
  WuXing,
} from '../../types/cosmos.schema';

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

const STEM_META: Readonly<Record<string, { element: WuXing; polarity: 'yang' | 'yin' }>> = {
  甲: { element: 'wood', polarity: 'yang' },
  乙: { element: 'wood', polarity: 'yin' },
  丙: { element: 'fire', polarity: 'yang' },
  丁: { element: 'fire', polarity: 'yin' },
  戊: { element: 'earth', polarity: 'yang' },
  己: { element: 'earth', polarity: 'yin' },
  庚: { element: 'metal', polarity: 'yang' },
  辛: { element: 'metal', polarity: 'yin' },
  壬: { element: 'water', polarity: 'yang' },
  癸: { element: 'water', polarity: 'yin' },
};

const BRANCH_MAIN_STEM: Readonly<Record<string, string>> = {
  子: '癸',
  丑: '己',
  寅: '甲',
  卯: '乙',
  辰: '戊',
  巳: '丙',
  午: '丁',
  未: '己',
  申: '庚',
  酉: '辛',
  戌: '戊',
  亥: '壬',
};

const ELEMENT_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

const GENERATES: Record<WuXing, WuXing> = {
  wood: 'fire',
  fire: 'earth',
  earth: 'metal',
  metal: 'water',
  water: 'wood',
};

const CONTROLS: Record<WuXing, WuXing> = {
  wood: 'earth',
  earth: 'water',
  water: 'fire',
  fire: 'metal',
  metal: 'wood',
};

const LIFE_STAGES: readonly BaZiLifeStage[] = [
  '长生',
  '沐浴',
  '冠带',
  '临官',
  '帝旺',
  '衰',
  '病',
  '死',
  '墓',
  '绝',
  '胎',
  '养',
] as const;

/**
 * Classical Twelve Life Stages starting branch index (长生位) per 《三命通会》.
 * Yang stems advance forward (+1); Yin stems move backward (-1).
 */
const CHANGSHENG_START_BRANCH: Readonly<Record<string, number>> = {
  甲: 11, // 亥
  乙: 6, // 午
  丙: 2, // 寅
  丁: 9, // 酉
  戊: 2, // 寅（火土同宫）
  己: 9, // 酉
  庚: 5, // 巳
  辛: 0, // 子
  壬: 8, // 申
  癸: 3, // 卯
};

const STEM_COMBINES: Readonly<
  Record<string, { label: string; element: WuXing; elementCn: string; tone: string; unfavTone: string }>
> = {
  甲己: {
    label: '甲己合土',
    element: 'earth',
    elementCn: '土',
    tone: '把原本分散的念头收束为扎实可落地的协议',
    unfavTone: '土气合重易增迟滞牵绊，推进节奏宜化繁为简、防过度观望',
  },
  己甲: {
    label: '甲己合土',
    element: 'earth',
    elementCn: '土',
    tone: '把原本分散的念头收束为扎实可落地的协议',
    unfavTone: '土气合重易增迟滞牵绊，推进节奏宜化繁为简、防过度观望',
  },
  乙庚: {
    label: '乙庚合金',
    element: 'metal',
    elementCn: '金',
    tone: '以柔化刚，适合通过果断取舍敲定边界与契约',
    unfavTone: '金气合绊易生刚硬拉扯，沟通时留出缓冲余地更省力',
  },
  庚乙: {
    label: '乙庚合金',
    element: 'metal',
    elementCn: '金',
    tone: '以柔化刚，适合通过果断取舍敲定边界与契约',
    unfavTone: '金气合绊易生刚硬拉扯，沟通时留出缓冲余地更省力',
  },
  丙辛: {
    label: '丙辛合水',
    element: 'water',
    elementCn: '水',
    tone: '既有热忱又不失冷静周全，适合借智慧斡旋破题',
    unfavTone: '水势合重易增情绪起伏与思虑牵绊，先抓主线少纠结细枝末节',
  },
  辛丙: {
    label: '丙辛合水',
    element: 'water',
    elementCn: '水',
    tone: '既有热忱又不失冷静周全，适合借智慧斡旋破题',
    unfavTone: '水势合重易增情绪起伏与思虑牵绊，先抓主线少纠结细枝末节',
  },
  丁壬: {
    label: '丁壬合木',
    element: 'wood',
    elementCn: '木',
    tone: '灵感与条理互相点亮，利于构思新方案与长期成长',
    unfavTone: '木气助燃或耗泄过旺，宜收敛多余分支以免精力分散',
  },
  壬丁: {
    label: '丁壬合木',
    element: 'wood',
    elementCn: '木',
    tone: '灵感与条理互相点亮，利于构思新方案与长期成长',
    unfavTone: '木气助燃或耗泄过旺，宜收敛多余分支以免精力分散',
  },
  戊癸: {
    label: '戊癸合火',
    element: 'fire',
    elementCn: '火',
    tone: '厚积薄发、唤醒行动力，把酝酿已久的构想推向台前',
    unfavTone: '火气合旺易显急躁偏热，关键节点先降温核对再出手更稳妥',
  },
  癸戊: {
    label: '戊癸合火',
    element: 'fire',
    elementCn: '火',
    tone: '厚积薄发、唤醒行动力，把酝酿已久的构想推向台前',
    unfavTone: '火气合旺易显急躁偏热，关键节点先降温核对再出手更稳妥',
  },
};

const NURTURING_STEM_COMBINE_TONE: Readonly<Record<string, string>> = {
  甲己合土: '把零散节拍收束为安稳规律的日常作息',
  乙庚合金: '以柔克刚，适合用温柔坚定的方式建立起居小习惯',
  丙辛合水: '既有暖意又不失从容，利于轻松安抚与亲子呼应',
  丁壬合木: '好奇心与专注力互相点亮，利于绘本共读与温和启蒙',
  戊癸合火: '厚积舒展、活力渐生，适合白天适龄户外见光与轻柔互动',
};

const NURTURING_STEM_COMBINE_UNFAV_TONE: Readonly<Record<string, string>> = {
  甲己合土: '节拍略偏沉闷，白天多做轻柔互动帮助舒展情绪',
  乙庚合金: '作息衔接偶有小别扭，耐心温和引导胜过硬性催促',
  丙辛合水: '睡前易略显敏感，减少刺激并保持熟悉安睡氛围',
  丁壬合木: '精力外放较快，傍晚提前柔和收心更助好眠',
  戊癸合火: '活力偏旺略显躁动，注意补水降温与规律午休',
};

const BRANCH_ELEMENT: Readonly<Record<string, WuXing>> = {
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

const SIX_HARMS: Readonly<Record<string, string>> = {
  子未: '子未相害',
  未子: '子未相害',
  丑午: '丑午相害',
  午丑: '丑午相害',
  寅巳: '寅巳相害',
  巳寅: '寅巳相害',
  卯辰: '卯辰相害',
  辰卯: '卯辰相害',
  申亥: '申亥相害',
  亥申: '申亥相害',
  酉戌: '酉戌相害',
  戌酉: '酉戌相害',
};

/**
 * Jing Fang Twelve Sovereign Hexagrams (《京氏易传》十二消息卦),
 * encoding the continuous waxing/waning inflection wave across the 12 solar-term months.
 */
const SOVEREIGN_HEXAGRAMS: Readonly<Record<string, SovereignHexagramV4>> = {
  子: {
    branch: '子',
    nameCn: '地雷复',
    unicode: '䷗',
    yangLines: 1,
    phaseLabel: '寒极阳萌 · 一阳初复',
    turningNote: '冬至寒极而一阳初生，适合静中酝酿新念头，忌急躁透支。',
  },
  丑: {
    branch: '丑',
    nameCn: '地泽临',
    unicode: '䷒',
    yangLines: 2,
    phaseLabel: '阳气渐临 · 二阳浸长',
    turningNote: '暖意缓步上行，适合把酝酿中的计划落出清晰框架。',
  },
  寅: {
    branch: '寅',
    nameCn: '地天泰',
    unicode: '䷊',
    yangLines: 3,
    phaseLabel: '阴阳交泰 · 三阳开泰',
    turningNote: '立春天地交泰、生发顺畅，利于主动开启新一轮主线布局。',
  },
  卯: {
    branch: '卯',
    nameCn: '雷天大壮',
    unicode: '䷡',
    yangLines: 4,
    phaseLabel: '阳气壮盛 · 四阳并进',
    turningNote: '动能充沛外放，借势推进核心攻坚，同时守住协作礼度与边界。',
  },
  辰: {
    branch: '辰',
    nameCn: '泽天夬',
    unicode: '䷪',
    yangLines: 5,
    phaseLabel: '果决突破 · 五阳决阴',
    turningNote: '蓄势临近高点，适合果断拍板、清理久拖不决的卡点。',
  },
  巳: {
    branch: '巳',
    nameCn: '乾为天',
    unicode: '䷀',
    yangLines: 6,
    phaseLabel: '纯阳极盛 · 六阳登顶',
    turningNote: '行动力与曝光度步入全年高波峰，推进同时谨防过热失衡。',
  },
  午: {
    branch: '午',
    nameCn: '天风姤',
    unicode: '䷫',
    yangLines: 5,
    phaseLabel: '阳极阴萌 · 一阴初生',
    turningNote: '表面烈火极旺而内在已现收敛拐点，借热势落地同时预留三成余力。',
  },
  未: {
    branch: '未',
    nameCn: '天山遁',
    unicode: '䷠',
    yangLines: 4,
    phaseLabel: '适度退守 · 二阴浸长',
    turningNote: '盛夏炎燥渐转沉淀，适合战略性收束次要战线、聚焦高价值主业。',
  },
  申: {
    branch: '申',
    nameCn: '天地否',
    unicode: '䷋',
    yangLines: 3,
    phaseLabel: '内外闭塞 · 宜内修蓄势',
    turningNote: '外部推力阶段放缓，正好向内盘点基本功与现金流，以守代攻。',
  },
  酉: {
    branch: '酉',
    nameCn: '风地观',
    unicode: '䷓',
    yangLines: 2,
    phaseLabel: '冷静观照 · 清秋澄明',
    turningNote: '仲秋气清利于客观复盘与看清合作全局，谋定而后动。',
  },
  戌: {
    branch: '戌',
    nameCn: '山地剥',
    unicode: '䷖',
    yangLines: 1,
    phaseLabel: '剥旧存精 · 五阴剥落',
    turningNote: '剥离冗杂枝节、只留核心硕果，最适合年度盘点与低效事项止损。',
  },
  亥: {
    branch: '亥',
    nameCn: '坤为地',
    unicode: '䷁',
    yangLines: 0,
    phaseLabel: '纯阴厚藏 · 归元蓄能',
    turningNote: '能量彻底收归底座，重休养生息与长远储备，静待下一轮阳生。',
  },
};

const NURTURING_SOVEREIGN_TURNING_NOTES: Readonly<Record<string, string>> = {
  子: '冬至寒极而一阳初生，适合温润静养、守住充足睡眠，忌折腾透支。',
  丑: '暖意缓步上行，适合温和巩固日常吃睡规律与起居小习惯。',
  寅: '立春天地交泰、生发顺畅，利于上午温和户外见光与自然舒展。',
  卯: '生机充沛外放，白天可安排轻松互动与活动，傍晚注意及时安静收尾。',
  辰: '生机步入活跃期，顺着孩子精气神温和启蒙，同时避开过度刺激。',
  巳: '外界阳气步入全年高峰，白天注意清凉补水，谨防闷热烦躁与晚睡。',
  午: '盛夏热势偏高而内在渐转收敛，午间重防暑静休，预留充足午睡余量。',
  未: '盛夏炎燥渐转沉淀，适合精简外出安排、回归清凉安静的居家照护。',
  申: '秋初气机内收，重在调理饮食温润与早晚防凉，以安稳护底为先。',
  酉: '仲秋气清澄明，利于照护者观察孩子作息信号、温和校准每日节律。',
  戌: '晚秋收敛存精，精简繁杂玩具与外出串门，守住最安心的吃睡底座。',
  亥: '冬藏归元蓄能，重在保暖安睡与静谧陪伴，为下一轮长高成长蓄力。',
};

export function resolveSovereignHexagram(
  branch: string,
  lifeStage: RhythmLifeStageV47 = 'adult',
): SovereignHexagramV4 {
  const base = SOVEREIGN_HEXAGRAMS[branch] ?? SOVEREIGN_HEXAGRAMS['寅']!;
  if (lifeStage !== 'infant_child') return base;
  return {
    ...base,
    turningNote: NURTURING_SOVEREIGN_TURNING_NOTES[base.branch] ?? base.turningNote,
  };
}

const SIX_CLASHES: Readonly<Record<string, string>> = {
  子午: '子午冲',
  午子: '子午冲',
  丑未: '丑未冲',
  未丑: '丑未冲',
  寅申: '寅申冲',
  申寅: '寅申冲',
  卯酉: '卯酉冲',
  酉卯: '卯酉冲',
  辰戌: '辰戌冲',
  戌辰: '辰戌冲',
  巳亥: '巳亥冲',
  亥巳: '巳亥冲',
};

const SIX_HARMONIES: Readonly<Record<string, { label: string; element: WuXing; elementCn: string }>> = {
  子丑: { label: '子丑合土', element: 'earth', elementCn: '土' },
  丑子: { label: '子丑合土', element: 'earth', elementCn: '土' },
  寅亥: { label: '寅亥合木', element: 'wood', elementCn: '木' },
  亥寅: { label: '寅亥合木', element: 'wood', elementCn: '木' },
  卯戌: { label: '卯戌合火', element: 'fire', elementCn: '火' },
  戌卯: { label: '卯戌合火', element: 'fire', elementCn: '火' },
  辰酉: { label: '辰酉合金', element: 'metal', elementCn: '金' },
  酉辰: { label: '辰酉合金', element: 'metal', elementCn: '金' },
  巳申: { label: '巳申合水', element: 'water', elementCn: '水' },
  申巳: { label: '巳申合水', element: 'water', elementCn: '水' },
  午未: { label: '午未合土', element: 'earth', elementCn: '土' },
  未午: { label: '午未合土', element: 'earth', elementCn: '土' },
};

const TRIPLE_HARMONIES: ReadonlyArray<{
  branches: readonly [string, string, string];
  element: WuXing;
  elementCn: string;
  label: string;
}> = [
  { branches: ['申', '子', '辰'], element: 'water', elementCn: '水', label: '申子辰水局' },
  { branches: ['亥', '卯', '未'], element: 'wood', elementCn: '木', label: '亥卯未木局' },
  { branches: ['寅', '午', '戌'], element: 'fire', elementCn: '火', label: '寅午戌火局' },
  { branches: ['巳', '酉', '丑'], element: 'metal', elementCn: '金', label: '巳酉丑金局' },
];

const SAN_HUI_MEETINGS: ReadonlyArray<{
  branches: readonly [string, string, string];
  element: WuXing;
  elementCn: string;
  label: string;
}> = [
  { branches: ['寅', '卯', '辰'], element: 'wood', elementCn: '木', label: '寅卯辰三会木方' },
  { branches: ['巳', '午', '未'], element: 'fire', elementCn: '火', label: '巳午未三会火方' },
  { branches: ['申', '酉', '戌'], element: 'metal', elementCn: '金', label: '申酉戌三会金方' },
  { branches: ['亥', '子', '丑'], element: 'water', elementCn: '水', label: '亥子丑三会水方' },
];

const FULL_SAN_XING_GROUPS: ReadonlyArray<{
  branches: readonly [string, string, string];
  label: string;
  adultMeaning: string;
  childMeaning: string;
}> = [
  {
    branches: ['寅', '巳', '申'],
    label: '寅巳申无恩三刑',
    adultMeaning: '岁运与原局凑齐寅巳申三刑，人际协作与方案推进易现反复博弈，重要决定先留书面纪要、放慢节奏更稳。',
    childMeaning: '节气交替叠加起居小变动，照护者放缓日程、多留意冷暖与睡眠安稳即可平稳度过。',
  },
  {
    branches: ['丑', '戌', '未'],
    label: '丑戌未恃势三刑',
    adultMeaning: '岁运与原局凑齐丑戌未三刑，内部积压的固执与旧账容易浮上台面，主动清理冗余比硬扛更省力。',
    childMeaning: '湿燥交替易牵动饮食脾胃与作息节奏，保持清淡饮食与固定安睡习惯最舒心。',
  },
];

// ============================================================================
// P0-5 Authoritative Classical ShenSha & Pattern Utilities (Shared SSOT)
// ============================================================================

const TAOHUA_BY_BRANCH: Readonly<Record<string, string>> = {
  申: '酉', 子: '酉', 辰: '酉',
  寅: '卯', 午: '卯', 戌: '卯',
  巳: '午', 酉: '午', 丑: '午',
  亥: '子', 卯: '子', 未: '子',
};

const YIMA_BY_BRANCH: Readonly<Record<string, string>> = {
  申: '寅', 子: '寅', 辰: '寅',
  寅: '申', 午: '申', 戌: '申',
  巳: '亥', 酉: '亥', 丑: '亥',
  亥: '巳', 卯: '巳', 未: '巳',
};

const WEALTH_TOMB_BY_ELEMENT: Readonly<Record<WuXing, string>> = {
  wood: '未',  // 金日主财木 -> 亥卯未木库在未
  fire: '戌',  // 水日主财火 -> 寅午戌火库在戌
  metal: '丑', // 火日主财金 -> 巳酉丑金库在丑
  water: '辰', // 土日主财水 -> 申子辰水库在辰
  earth: '戌', // 木日主财土 -> 火土同宫正宗土库在戌
};

const GENERATES_MAP: Record<WuXing, WuXing> = {
  wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood',
};
const CONTROLS_MAP: Record<WuXing, WuXing> = {
  wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood',
};
const GENERATED_BY_MAP: Record<WuXing, WuXing> = {
  wood: 'water', fire: 'wood', earth: 'fire', metal: 'earth', water: 'metal',
};
const CONTROLLED_BY_MAP: Record<WuXing, WuXing> = {
  wood: 'metal', fire: 'water', earth: 'wood', metal: 'fire', water: 'earth',
};

/** Standard SanHe TaoHua (三合局桃花/咸池): 申子辰见酉, 寅午戌见卯, 巳酉丑见午, 亥卯未见子 */
export function resolveTaoHuaBranch(branch: string): string | null {
  return TAOHUA_BY_BRANCH[branch] ?? null;
}

/** Standard SanHe YiMa (三合局驿马): 申子辰见寅, 寅午戌见申, 巳酉丑见亥, 亥卯未见巳 */
export function resolveYiMaBranch(branch: string): string | null {
  return YIMA_BY_BRANCH[branch] ?? null;
}

/** Maps a Ten God relative to the Day Master element back to its exact WuXing */
export function resolveTenGodElement(dmElement: WuXing, god: BaZiTenGod): WuXing {
  if (god === '比肩' || god === '劫财') return dmElement;
  if (god === '食神' || god === '伤官') return GENERATES_MAP[dmElement];
  if (god === '正财' || god === '偏财') return CONTROLS_MAP[dmElement];
  if (god === '正官' || god === '七杀') return CONTROLLED_BY_MAP[dmElement];
  return GENERATED_BY_MAP[dmElement];
}

export interface WealthTreasuryStatus {
  status: 'no_treasury' | 'empty_treasury' | 'sealed_treasury' | 'opened_treasury';
  tombBranch: string;
  labelCn: string;
}

/**
 * Exact Day-Master Wealth Tomb evaluation (P0-5):
 * distinguishes no_treasury / empty_treasury (有库无财) / sealed_treasury (财旺入库) / opened_treasury (逢冲开库).
 */
export function resolveWealthTreasuryStatus(
  bazi: BaZiChart,
  wealthPct: number,
): WealthTreasuryStatus {
  const wealthEl = CONTROLS_MAP[bazi.dayMaster.element];
  const tombBranch = WEALTH_TOMB_BY_ELEMENT[wealthEl];
  const branches = [
    bazi.pillars.year.branch,
    bazi.pillars.month.branch,
    bazi.pillars.day.branch,
    bazi.pillars.hour.branch,
  ];
  const hasTomb = branches.includes(tombBranch);
  if (!hasTomb) {
    return { status: 'no_treasury', tombBranch, labelCn: '' };
  }
  const hasRevealedWealth = [
    bazi.pillars.year.stemElement,
    bazi.pillars.month.stemElement,
    bazi.pillars.hour.stemElement,
  ].includes(wealthEl);
  if (!hasRevealedWealth && wealthPct < 10) {
    return { status: 'empty_treasury', tombBranch, labelCn: `${tombBranch}为财库但财浅（有库无财）` };
  }
  const tombClashPartner: Record<string, string> = { 辰: '戌', 戌: '辰', 丑: '未', 未: '丑' };
  const isOpenedByClash = branches.includes(tombClashPartner[tombBranch] ?? '');
  if (isOpenedByClash) {
    return { status: 'opened_treasury', tombBranch, labelCn: `${tombBranch}财库逢冲开库` };
  }
  return { status: 'sealed_treasury', tombBranch, labelCn: `${tombBranch}财旺入库` };
}

/**
 * Canonical 《子平真诠》 natal pattern naming:
 * respects special patterns (从格/专旺/化气), names 建禄格 / 阳刃格 / 月劫格 properly,
 * and checks revealed month hidden stems (透干取格).
 */
export function resolveClassicalNatalPatternName(
  bazi: BaZiChart,
  balanceNeed: BalanceNeedProfile,
): string {
  if (balanceNeed.specialPattern && balanceNeed.specialPattern.type !== 'regular') {
    return balanceNeed.specialPattern.labelCn;
  }
  const dm = bazi.dayMaster.stem;
  const monthBranch = bazi.pillars.month.branch;
  const monthMainGod = deriveBranchMainTenGod(dm, monthBranch);
  if (monthMainGod === '比肩') {
    return '建禄格';
  }
  if (monthMainGod === '劫财') {
    return bazi.dayMaster.yinYang === 'yang' ? '阳刃格' : '月劫格';
  }
  const revealedStems = new Set([
    bazi.pillars.year.stem,
    bazi.pillars.month.stem,
    bazi.pillars.hour.stem,
  ]);
  for (const hs of bazi.pillars.month.hiddenStems) {
    if (revealedStems.has(hs.stem)) {
      const god = deriveTenGod(dm, hs.stem);
      if (god !== '比肩' && god !== '劫财') {
        return `${god}格`;
      }
    }
  }
  return `月令${monthMainGod}格`;
}

const PUNISHMENTS: Readonly<Record<string, string>> = {
  子卯: '子卯相刑',
  卯子: '子卯相刑',
  寅巳: '寅巳相刑',
  巳寅: '寅巳相刑',
  巳申: '巳申相刑',
  申巳: '巳申相刑',
  丑戌: '丑戌相刑',
  戌丑: '丑戌相刑',
  戌未: '戌未相刑',
  未戌: '戌未相刑',
  辰辰: '辰辰自刑',
  午午: '午午自刑',
  酉酉: '酉酉自刑',
  亥亥: '亥亥自刑',
};

const TEN_GOD_ARCHETYPE: Record<BaZiTenGod, { keyword: string; actionCue: string }> = {
  比肩: { keyword: '自主立根与同伴协作', actionCue: '靠自身主见稳住盘面，与志同道合者分工协同' },
  劫财: { keyword: '竞争张力与外部资源博弈', actionCue: '厘清合作权责与预算边界，把竞争转化为推进动力' },
  食神: { keyword: '从容输出与温和创造力', actionCue: '用作品、专业输出和舒展节奏自然吸引机会' },
  伤官: { keyword: '破旧立新与锐意表达', actionCue: '适合提出新解法与迭代旧流程，沟通时兼顾分寸感' },
  偏财: { keyword: '外部机缘与灵活资源流转', actionCue: '留意跨界合作、商业变现与灵动机会，抓大放小' },
  正财: { keyword: '稳健积累与务实兑现', actionCue: '围绕核心主业和可量化交付稳扎稳打、颗粒归仓' },
  七杀: { keyword: '高压攻坚与破局决断', actionCue: '直面硬骨头问题，把外部压力拆成清晰可控的阶段里程碑' },
  正官: { keyword: '秩序规则与公信责任', actionCue: '按章办事、兑现承诺，借制度与专业口碑建立权威' },
  偏印: { keyword: '深度思考与独立钻研', actionCue: '适合抽离喧嚣做深度复盘、冷门研究或策略校准' },
  正印: { keyword: '贵人护持与蓄能沉淀', actionCue: '善用学习、师长经验与后勤支持为自己充电托底' },
};

const NURTURING_TEN_GOD_ARCHETYPE: Record<BaZiTenGod, { keyword: string; actionCue: string }> = {
  比肩: { keyword: '自主探索与同伴玩耍', actionCue: '尊重孩子小小自主意愿，在安全陪伴中自在探索' },
  劫财: { keyword: '精力活跃与情绪张力', actionCue: '白天适度活动放电，情绪上来时温柔接住不硬顶' },
  食神: { keyword: '舒展愉悦与温润食寝', actionCue: '顺应好胃口与轻松情绪，享受温馨的吃睡与玩耍时光' },
  伤官: { keyword: '好奇好动与灵动表达', actionCue: '耐心回应孩子的新鲜好奇心，傍晚提前柔和收心助眠' },
  偏财: { keyword: '感官灵动与自然好奇', actionCue: '多带孩子感受自然光线、微风声音等轻盈新体验' },
  正财: { keyword: '规律起居与日常滋养', actionCue: '守住固定的进食、午睡与晚安节奏，稳步长身体' },
  七杀: { keyword: '敏感易疲与作息考验', actionCue: '精简外出与陌生刺激，先护住完整睡眠与情绪安全感' },
  正官: { keyword: '温和秩序与习惯养成', actionCue: '用轻柔稳定的生活仪式帮孩子自然建立作息规律' },
  偏印: { keyword: '安静内敛与细腻感知', actionCue: '给孩子留足安静独处玩耍与轻音乐留白，少打断' },
  正印: { keyword: '亲人呵护与安稳滋养', actionCue: '多给温暖怀抱与熟悉亲人陪伴，身心底气最充盈' },
};

const PILLAR_DOMAINS: ReadonlyArray<{
  key: 'year' | 'month' | 'day' | 'hour';
  cn: string;
  domain: string;
}> = [
  { key: 'year', cn: '年柱', domain: '外部大环境与长辈根基' },
  { key: 'month', cn: '月柱', domain: '事业平台与核心格局' },
  { key: 'day', cn: '日柱', domain: '自我内核与亲密关系' },
  { key: 'hour', cn: '时柱', domain: '创意输出与长远规划' },
];

const NURTURING_PILLAR_DOMAINS: ReadonlyArray<{
  key: 'year' | 'month' | 'day' | 'hour';
  cn: string;
  domain: string;
}> = [
  { key: 'year', cn: '年柱', domain: '长辈根基与家族氛围' },
  { key: 'month', cn: '月柱', domain: '家庭氛围与成长根基' },
  { key: 'day', cn: '日柱', domain: '自我内核与身心安全感' },
  { key: 'hour', cn: '时柱', domain: '好奇萌芽与成长延展' },
];

export function deriveTenGod(dayMaster: string, targetStem: string): BaZiTenGod {
  const dm = STEM_META[dayMaster];
  const tg = STEM_META[targetStem];
  if (!dm || !tg) return '比肩';
  const samePolarity = dm.polarity === tg.polarity;

  if (dm.element === tg.element) {
    return samePolarity ? '比肩' : '劫财';
  }
  if (GENERATES[dm.element] === tg.element) {
    return samePolarity ? '食神' : '伤官';
  }
  if (CONTROLS[dm.element] === tg.element) {
    return samePolarity ? '偏财' : '正财';
  }
  if (CONTROLS[tg.element] === dm.element) {
    return samePolarity ? '七杀' : '正官';
  }
  return samePolarity ? '偏印' : '正印';
}

export function deriveLifeStage(dayMaster: string, branch: string): BaZiLifeStage {
  const dm = STEM_META[dayMaster];
  const startIdx = CHANGSHENG_START_BRANCH[dayMaster];
  const branchIdx = BRANCHES.indexOf(branch as (typeof BRANCHES)[number]);
  if (!dm || startIdx === undefined || branchIdx < 0) return '长生';
  const delta =
    dm.polarity === 'yang'
      ? (branchIdx - startIdx + 12) % 12
      : (startIdx - branchIdx + 12) % 12;
  return LIFE_STAGES[delta]!;
}

export function deriveBranchMainTenGod(dayMaster: string, branch: string): BaZiTenGod {
  const mainStem = BRANCH_MAIN_STEM[branch] ?? dayMaster;
  return deriveTenGod(dayMaster, mainStem);
}

function detectTenGodCombo(
  a: BaZiTenGod,
  b: BaZiTenGod,
  sourceLabel: string,
  dmElement: WuXing,
  balanceNeed: BalanceNeedProfile,
  isNurturing = false,
): BaZiInteractionHit | null {
  const set = new Set<BaZiTenGod>([a, b]);
  const has = (x: BaZiTenGod, y: BaZiTenGod) => set.has(x) && set.has(y);
  const scoreOf = (god: BaZiTenGod) => balanceNeed.scores[resolveTenGodElement(dmElement, god)] ?? 0;

  if (has('食神', '七杀')) {
    const outFav = scoreOf('食神') >= 0;
    return {
      kind: 'ten_god_combo',
      label: '食神制杀',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '情绪安抚与顺势引导' : '难题攻坚与方法论破局',
      tone: outFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '孩子偶有小紧张或易敏感时，用舒缓歌声、温热饮食与耐心怀抱最能轻松化解。'
        : outFav
          ? '以专业巧思化解外部高压，越是棘手的硬任务越容易拿出漂亮解法。'
          : '外部压力与输出消耗同步走高，先抓最关键一环而非全线硬顶更省力。',
    };
  }
  if (has('七杀', '正印') || has('七杀', '偏印')) {
    const resFav = scoreOf('正印') >= -0.1;
    return {
      kind: 'ten_god_combo',
      label: '杀印相生',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '安全感护持与适应成长' : '抗压成长与权威建立',
      tone: resFav ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? '面对换季或环境小变化，亲人温柔稳定的陪伴能迅速把紧张感转化为踏实安全感。'
        : resFav
          ? '把眼前的考核压力转化为系统思考与专业背书，稳住节奏反而能放大话语权。'
          : '压力与思虑容易层层叠加，避免在疲惫时仓促拍板，先减负再定方案。',
    };
  }
  if (has('伤官', '正印') || has('伤官', '偏印')) {
    const resFav = scoreOf('正印') >= 0;
    return {
      kind: 'ten_god_combo',
      label: '伤官配印',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '好奇表达与温和沉淀' : '创意锋芒与系统沉淀',
      tone: resFav ? 'flow' : 'catalyst',
      plainMeaning: isNurturing
        ? '孩子既充满表达好奇又能静心听故事，动静结合最易养出灵气。'
        : resFav
          ? '犀利灵感配上严谨底盘，适合把前卫想法打磨成有说服力的体系化作品。'
          : '创意冲动与自我约束来回拉扯，先用小样本验证想法再放大投入。',
    };
  }
  if (has('劫财', '七杀')) {
    const pwrFav = scoreOf('七杀') >= 0.1;
    return {
      kind: 'ten_god_combo',
      label: '羊刃驾杀',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '活力释放与规则边界' : '魄力攻坚与竞争突围',
      tone: pwrFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '白天精力旺盛且好奇爱动，安排充足户外放电并温柔守好安全边界最省心。'
        : pwrFav
          ? '果敢胆识与高压目标正面交锋，适合在竞争激烈的关键节点主动担当破局。'
          : '外压与争胜心同频拉高，重要取舍切忌意气用事，先核对底线成本再行动。',
    };
  }
  if (has('正财', '正官') || has('偏财', '正官') || has('偏财', '七杀') || has('正财', '七杀')) {
    const isKill = set.has('七杀');
    const label = isKill ? '财滋七杀' : '财官相生';
    const powerScore = scoreOf('七杀');
    const wealthScore = scoreOf('正财');
    const isFavorablePair = powerScore >= -0.05 && wealthScore >= -0.05;
    return {
      kind: 'ten_god_combo',
      label,
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '日常起居与作息规律' : '现实资源与责任兑现',
      tone: isKill ? (powerScore >= 0.15 ? 'catalyst' : 'tension') : isFavorablePair ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? label === '财滋七杀'
          ? '外界安排偏多时孩子更容易疲惫，照护者先看精气神再精简外出，比贪多更安稳。'
          : '规律的饮食滋养与温和生活仪式形成良性循环，孩子更容易吃香睡稳、稳步成长。'
        : label === '财滋七杀'
          ? powerScore >= 0.15
            ? '外部机会带着更高标准与担子而来，顺势精准承接能打开新局面。'
            : '外部诱因伴随明显压力负荷，先评估自身承载余量再做减法，比贪多更稳。'
          : isFavorablePair
            ? '务实投入与职责口碑形成正向循环，推进合作与成果落地更容易获得认可。'
            : '现实要求与事务负荷偏重，优先保住核心节拍，避免同时背负过多承诺。',
    };
  }
  if (has('食神', '正财') || has('食神', '偏财') || has('伤官', '正财') || has('伤官', '偏财')) {
    const favored = scoreOf('正财') >= -0.1 && scoreOf('食神') >= -0.1;
    return {
      kind: 'ten_god_combo',
      label: '食伤生财',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '好奇玩乐与日常滋养' : '创意变现与主动开拓',
      tone: favored ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? '孩子胃口、心情与好奇探索顺畅衔接，适合通过绘本共读与轻松玩耍自然滋养成长。'
        : favored
          ? '想法、技能与市场需求顺畅接轨，适合把脑海里的好点子做成可交付成果。'
          : '输出与外耗节奏偏快，先聚焦高性价比事项，避免精力透支却回报分散。',
    };
  }
  if (has('伤官', '正官')) {
    return {
      kind: 'ten_god_combo',
      label: '伤官见官',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '小脾气与温和规则引导' : '规则摩擦与表达分寸',
      tone: 'tension',
      plainMeaning: isNurturing
        ? '孩子好奇活跃、不太喜欢被生硬束缚，照护者用趣味游戏代替生硬催促更能顺畅配合。'
        : '内心想打破常规的冲动与既有规矩产生碰撞，建议用建设性提案代替正面硬顶。',
    };
  }
  if (has('偏印', '食神')) {
    const resFav = scoreOf('偏印') >= 0.25 && scoreOf('食神') <= -0.2;
    return {
      kind: 'ten_god_combo',
      label: '枭印夺食',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '饮食睡眠与情绪舒缓' : '思虑内耗与节拍恢复',
      tone: resFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '外界刺激偏多时容易胃口略降或入睡变慢，回归安静怀抱与熟悉轻音乐就能找回舒展感。'
        : '容易想得太多而压抑了原本舒展的执行手感，先做一件轻快小事就能重新找回流动感。',
    };
  }
  if (has('正财', '正印') || has('偏财', '正印')) {
    const resFav = scoreOf('正印') >= 0.15;
    return {
      kind: 'ten_god_combo',
      label: resFav ? '贪财坏印' : '财星损印',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '外部玩乐与安稳休养' : '短期利益与长期根基',
      tone: resFav ? 'tension' : 'catalyst',
      plainMeaning: isNurturing
        ? '外界热闹活动增多时，留意别打乱孩子原本安稳的午睡与休息节律。'
        : resFav
          ? '眼前现实诱惑容易牵动原本稳固的沉淀与口碑，取舍时护住长期底线更关键。'
          : '务实行动反而有助于打破过度保守与思虑停滞，适合把想法落回真实推进。',
    };
  }
  if (has('劫财', '正财') || has('劫财', '偏财') || has('比肩', '偏财')) {
    const peerFav = scoreOf('劫财') >= 0.2;
    return {
      kind: 'ten_god_combo',
      label: '比劫分财',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '照护分工与体力守护' : '协作分配与资源守护',
      tone: peerFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '日常看护与家务琐事并存，家人间提前商量好轮休与照顾分工，避免照护者过度疲惫。'
        : peerFav
          ? '借团队合力与同伴资源共同承接机会，提前明晰分工能让盘子做得更大。'
          : '团队协作与开销波动并存，重要合作先说清分成与权责，避免隐性消耗。',
    };
  }
  if (has('正官', '正印')) {
    const favored = scoreOf('正印') >= -0.1;
    return {
      kind: 'ten_god_combo',
      label: '官印相生',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: isNurturing ? '温和习惯与安心陪伴' : '口碑积累与稳步晋升',
      tone: favored ? 'flow' : 'catalyst',
      plainMeaning: isNurturing
        ? '按部就班守住固定吃睡与安睡仪式，孩子在熟悉温暖的照护中自然养出踏实好状态。'
        : favored
          ? '按部就班做好分内之事便能赢得信任与支持，适合稳固长期平台。'
          : '在规范框架内稳步履职，同时适度松绑完美主义可减少无谓消耗。',
    };
  }
  return null;
}

export interface BaZiPeriodInput {
  activeDayun: DaYunCycle | null;
  liunian: { year: number; stem: string; branch: string; ganZhi: string };
  liuyue: { stem: string; branch: string; ganZhi: string; solarTermName: string };
}

export function computeBaZiPeriodDynamics(
  bazi: BaZiChart,
  balanceNeed: BalanceNeedProfile,
  period: BaZiPeriodInput,
  lifeStage: RhythmLifeStageV47 = 'adult',
): BaZiPeriodDynamicsV35 {
  const isNurturing = lifeStage === 'infant_child';
  const dm = bazi.dayMaster.stem;
  const dmElement = bazi.dayMaster.element;
  const pillarDomains = isNurturing ? NURTURING_PILLAR_DOMAINS : PILLAR_DOMAINS;
  const tenGodArchetype = isNurturing ? NURTURING_TEN_GOD_ARCHETYPE : TEN_GOD_ARCHETYPE;

  const natalPillars: BaZiPillarTenGodSummary[] = pillarDomains.map(({ key, cn, domain }) => {
    const p = bazi.pillars[key];
    return {
      pillarKey: key,
      pillarCn: cn,
      domainLabel: domain,
      ganZhi: p.ganZhi,
      stemTenGod: key === 'day' ? '日主' : deriveTenGod(dm, p.stem),
      branchMainTenGod: deriveBranchMainTenGod(dm, p.branch),
      lifeStage: deriveLifeStage(dm, p.branch),
    };
  });

  const patternName = resolveClassicalNatalPatternName(bazi, balanceNeed);
  const strengthLabel =
    balanceNeed.specialPattern && balanceNeed.specialPattern.type !== 'regular'
      ? balanceNeed.specialPattern.isQuasiFollow
        ? '临界双轨'
        : '顺势成格'
      : balanceNeed.dayMasterStrength === 'strong' || balanceNeed.dayMasterStrength === 'very_strong'
        ? '身偏旺'
        : balanceNeed.dayMasterStrength === 'weak' || balanceNeed.dayMasterStrength === 'very_weak'
          ? '身偏弱'
          : '中和';
  const natalPatternLabel = `${dm}${ELEMENT_CN[dmElement]}日主 · ${patternName}（${strengthLabel}）`;

  const dyStem = period.activeDayun?.stem ?? null;
  const dyBranch = period.activeDayun?.branch ?? null;
  const dayunStemGod = dyStem ? deriveTenGod(dm, dyStem) : null;
  const dayunBranchGod = dyBranch ? deriveBranchMainTenGod(dm, dyBranch) : null;
  const liunianStemGod = deriveTenGod(dm, period.liunian.stem);
  const liunianBranchGod = deriveBranchMainTenGod(dm, period.liunian.branch);
  const liuyueStemGod = deriveTenGod(dm, period.liuyue.stem);
  const liuyueBranchGod = deriveBranchMainTenGod(dm, period.liuyue.branch);
  const liuyueLifeStage = deriveLifeStage(dm, period.liuyue.branch);

  const interactions: BaZiInteractionHit[] = [];
  const seenKeys = new Set<string>();
  const seenMeanings = new Set<string>();
  const pushUnique = (key: string, hit: BaZiInteractionHit) => {
    if (seenKeys.has(key) || seenMeanings.has(hit.plainMeaning)) return;
    seenKeys.add(key);
    seenMeanings.add(hit.plainMeaning);
    interactions.push(hit);
  };

  // 1. Ten-God dynamic combos spanning Period × Period AND Period × ALL 4 Natal Pillars (stems + branches)
  const comboPairs: Array<[BaZiTenGod, BaZiTenGod, string]> = [
    [liunianStemGod, liuyueStemGod, `流年${period.liunian.ganZhi} × 流月${period.liuyue.ganZhi}`],
  ];
  if (dayunStemGod && period.activeDayun) {
    comboPairs.push([dayunStemGod, liunianStemGod, `大运${period.activeDayun.ganZhi} × 流年${period.liunian.ganZhi}`]);
    comboPairs.push([dayunBranchGod!, liunianBranchGod, `大运${period.activeDayun.ganZhi}支 × 流年${period.liunian.ganZhi}支`]);
  }
  for (const np of natalPillars) {
    if (np.stemTenGod !== '日主') {
      comboPairs.push([liuyueStemGod, np.stemTenGod, `流月${period.liuyue.ganZhi} × 原局${np.pillarCn}`]);
      comboPairs.push([liunianStemGod, np.stemTenGod, `流年${period.liunian.ganZhi} × 原局${np.pillarCn}`]);
    }
    comboPairs.push([liuyueStemGod, np.branchMainTenGod, `流月${period.liuyue.ganZhi} × 原局${np.pillarCn}支`]);
    comboPairs.push([liunianStemGod, np.branchMainTenGod, `流年${period.liunian.ganZhi} × 原局${np.pillarCn}支`]);
  }

  let addedCombos = 0;
  for (const [gA, gB, src] of comboPairs) {
    if (addedCombos >= 2) break;
    const combo = detectTenGodCombo(gA, gB, src, dmElement, balanceNeed, isNurturing);
    if (combo && !seenKeys.has(`combo:${combo.label}`) && !seenMeanings.has(combo.plainMeaning)) {
      pushUnique(`combo:${combo.label}`, combo);
      addedCombos += 1;
    }
  }

  // 2. Period Stems combining with Natal Stems
  const periodStems: Array<{ stem: string; label: string }> = [
    { stem: period.liuyue.stem, label: `流月${period.liuyue.ganZhi}` },
    { stem: period.liunian.stem, label: `流年${period.liunian.ganZhi}` },
  ];
  if (dyStem && period.activeDayun) {
    periodStems.push({ stem: dyStem, label: `大运${period.activeDayun.ganZhi}` });
  }

  const PILLAR_ADULT_CLASH: Record<'year' | 'month' | 'day' | 'hour', { unfav: string; fav: string; neutral: string }> = {
    year: {
      unfav: '外部旧环境与人情包袱出现松动，适合顺势切换圈层、卸下长期拖累的陈旧承诺。',
      fav: '外部大环境与长辈事务出现阶段变数，提前备好备选方案与时间冗余更从容。',
      neutral: '外界节奏与既有习惯迎来调整信号，顺势微调外部安排比被动固守更省力。',
    },
    month: {
      unfav: '原本停滞的职责瓶颈出现破口，适合果断清理低效负担、打开新的推进空间。',
      fav: '核心舞台与既定排期容易遭遇临时变动，重要节点务必提前留出安全垫。',
      neutral: '阶段重心面临重新洗牌的契机，主动聚焦主轴比被动应付更见成效。',
    },
    day: {
      unfav: '内在积压的情绪惯性得到释放，适合趁势打破磨合僵局、把话说开轻松前行。',
      fav: '内心定力与亲近关系容易受波动牵动，遇到分歧先降温再沟通更能守住信任。',
      neutral: '个人步调与亲密互动迎来焕新窗口，主动更新相处方式比硬扛更舒适。',
    },
    hour: {
      unfav: '卡顿已久的构思与远景规划迎来破冰，适合果断舍弃枝节、轻装推进新点子。',
      fav: '后续延展计划容易被临时插单打乱，先护住眼前可落地的核心成果最稳妥。',
      neutral: '表达方式与长远构想浮现转向信号，趁势迭代旧想法能带来意外新意。',
    },
  };

  const PILLAR_NURTURING_CLASH: Record<'year' | 'month' | 'day' | 'hour', { unfav: string; fav: string; neutral: string }> = {
    year: {
      unfav: '家族与外部环境闷滞感松动，天气舒适时多透气见光，全家人状态更舒朗。',
      fav: '外界探访或季节变化偏多，减少串门与长途奔波、守住安静居家最安心。',
      neutral: '长辈互动与生活环境迎来小调整，照护步调温和衔接即可。',
    },
    month: {
      unfav: '日常照护里的闷滞感松动，微调午睡与户外散步节拍，孩子精气神更容易舒展。',
      fav: '居家作息节律略显波动，进食与入睡安排留足缓冲，以安稳护底为先。',
      neutral: '成长阶段迎来日常起居微调，顺着孩子作息信号温和过渡更从容。',
    },
    day: {
      unfav: '孩子内在小烦躁更容易疏解，用轻柔拥抱与舒缓音乐就能迅速恢复好心情。',
      fav: '情绪安全感略显敏感，多给熟悉亲人耐心陪伴与安抚更能睡得踏实。',
      neutral: '身心步调出现新成长变化，放慢节奏多观察冷暖饥饱信号即可。',
    },
    hour: {
      unfav: '好奇探索的小停滞自然打开，适合陪看新绘本或做轻松感官互动。',
      fav: '傍晚玩乐过多容易兴奋难眠，提前半小时收心降噪最利于安睡。',
      neutral: '日常兴趣与互动方式添了新鲜感，顺势轻柔引导即可。',
    },
  };

  const PILLAR_ADULT_EXTRA: Record<
    'year' | 'month' | 'day' | 'hour',
    { sixHarm: string; chuanHarm: string; punish: string }
  > = {
    year: {
      sixHarm: '外部环境与长辈脉络递来温和助力，适合顺势借力拓展视野与新缘分。',
      chuanHarm: '长辈期待或外围人情易出现隐性温差，提前亮明时间与精力边界最省心。',
      punish: '旧习惯与外在规矩容易反复拉扯，把能控与不可控分清即可放下多余焦虑。',
    },
    month: {
      sixHarm: '主轴推进获得顺手牵引与缓冲，适合通过协作整合把筹备中的事稳步落地。',
      chuanHarm: '合作预期容易出现口头理解偏差，关键分工提前落成书面共识能大幅减耗。',
      punish: '推进节奏易在细节上反复打磨或卡顿，先定清验收标准再动手效率更高。',
    },
    day: {
      sixHarm: '内在情绪与亲近互动趋于柔和默契，很适合坦诚深聊、拉近彼此心理距离。',
      chuanHarm: '亲近关系里易生细微委屈或期待落差，少靠猜测、温和说出真实需求最管用。',
      punish: '容易跟自己较劲或在心里反复回放小事，换个轻松场景散步能迅速跳出内耗。',
    },
    hour: {
      sixHarm: '创意灵感与长远规划顺畅衔接，适合把零散想法收束成清晰可执行的小蓝图。',
      chuanHarm: '构想落地过程易遇临时小变动，留出三成机动余量能避免心态失衡。',
      punish: '完美主义倾向容易拖慢动手节奏，先完成粗糙初版再迭代比原地空想强。',
    },
  };

  const PILLAR_NURTURING_EXTRA: Record<
    'year' | 'month' | 'day' | 'hour',
    { sixHarm: string; chuanHarm: string; punish: string }
  > = {
    year: {
      sixHarm: '长辈与亲友关怀温和顺畅，家人彼此搭手让照护更轻松舒心。',
      chuanHarm: '长辈与父母育儿观念偶有小温差，提前温和对齐喂养作息最安稳。',
      punish: '外界琐事偶有小反复，照护者先稳住自己心态，少被杂音牵动。',
    },
    month: {
      sixHarm: '居家作息获得柔和牵引，家人默契配合能让每日吃睡更规律踏实。',
      chuanHarm: '换季或照护交接易出现小步调落差，统一午睡与晚安流程最省心。',
      punish: '起居细节偶有小反复，放慢语速、保持稳定耐心即可自然归位。',
    },
    day: {
      sixHarm: '孩子安全感充盈舒展，温馨拥抱与轻松陪玩最能滋养好状态。',
      chuanHarm: '情绪略显细腻粘人，柔声安抚并检查冷暖饥饱就能很快平复。',
      punish: '偶发小脾气或入睡微慢时，减少催促、静静陪伴反而恢复最快。',
    },
    hour: {
      sixHarm: '好奇萌芽与感官启蒙顺畅呼应，适合共读绘本与轻柔互动。',
      chuanHarm: '新奇刺激偏多时容易略显倦意，一次只陪玩一件熟悉玩具更舒心。',
      punish: '傍晚玩兴未尽容易拖延入睡，提前拉暗灯光进入睡前故事更稳妥。',
    },
  };

  const TRIPLE_ELEMENT_VOICE: Record<WuXing, { adultFav: string; adultUnfav: string; childFav: string; childUnfav: string }> = {
    water: {
      adultFav: '水势清润流转，思路灵动透彻，适合顺势推进沟通梳理与深度方案沉淀。',
      adultUnfav: '水气骤盛易令思绪泛散或情绪起伏，先收敛支线、用清单定住当天主线。',
      childFav: '水润之气温和舒展，利于清凉补水与夜间安稳深眠。',
      childUnfav: '水湿寒凉偏重时留意早晚保暖与饮食温润，减少着凉奔波。',
    },
    wood: {
      adultFav: '木气生发舒畅，行动力与新意同步抬头，适合开启筹备已久的新尝试。',
      adultUnfav: '木气过旺易生急躁冒进或多线程过载，主动减噪并按优先级逐项推进。',
      childFav: '生发之气明朗舒展，上午适合温和户外见光与轻松活动。',
      childUnfav: '白天精力偏旺易兴奋难收心，傍晚提前静心降噪助眠更踏实。',
    },
    fire: {
      adultFav: '火势明朗热忱，表达感染力与曝光度走高，适合主动亮相与推动共识。',
      adultUnfav: '火燥惯性骤增易引发急迫与情绪升温，务必主动降温留白、重要决定隔夜再定。',
      childFav: '暖意洋溢舒朗，白天亲子互动欢欣活跃，注意适时补水歇息。',
      childUnfav: '炎燥之气偏重易令孩子烦躁夜醒，保持居室通风清凉与柔和光线。',
    },
    metal: {
      adultFav: '金气清肃利落，判断力与收尾效率明显提升，适合果断定调与梳理成果。',
      adultUnfav: '金气过刚易显苛责紧绷，沟通多留余地、别在细枝末节上过度较真。',
      childFav: '清朗有序之气利于巩固固定吃睡节律与生活小习惯。',
      childUnfav: '氛围偏紧时照护者放柔语气，避免对孩子的小失误过度催促。',
    },
    earth: {
      adultFav: '土气厚实沉稳，承接力与耐心同步增强，适合夯实底座与稳步交付。',
      adultUnfav: '土重易生迟滞与顾虑偏多，先挑最小一步动手破冰比原地观望更省力。',
      childFav: '厚土安养之气最利吃香睡稳，守好熟悉的日常起居节律即可。',
      childUnfav: '饮食起居宜清淡舒缓，减少生冷积食与过度奔波消耗。',
    },
  };

  for (const ps of periodStems) {
    for (const np of natalPillars) {
      const natalStem = np.ganZhi[0] ?? '';
      const comb = STEM_COMBINES[`${ps.stem}${natalStem}`];
      if (comb) {
        const combIsFav = balanceNeed.favorableElements.includes(comb.element);
        const combIsUnfav = balanceNeed.unfavorableElements.includes(comb.element);
        const natalStemEl = bazi.pillars[np.pillarKey].stemElement;
        const bindsFavorable =
          balanceNeed.favorableElements.includes(natalStemEl) && !combIsFav;
        const bindsUnfavorable =
          balanceNeed.unfavorableElements.includes(natalStemEl) && !combIsUnfav;

        const hitTone: BaZiInteractionHit['tone'] =
          combIsUnfav || bindsFavorable
            ? 'tension'
            : combIsFav || bindsUnfavorable
              ? 'flow'
              : 'catalyst';
        const combText = isNurturing
          ? hitTone === 'tension'
            ? (NURTURING_STEM_COMBINE_UNFAV_TONE[comb.label] ?? comb.unfavTone)
            : (NURTURING_STEM_COMBINE_TONE[comb.label] ?? comb.tone)
          : hitTone === 'tension'
            ? comb.unfavTone
            : comb.tone;
        pushUnique(`stemcomb:${comb.label}:${np.pillarKey}`, {
          kind: 'stem_combine',
          label: `${ps.label}与${np.pillarCn}${comb.label}`,
          sourceLabel: ps.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: hitTone,
          plainMeaning: `牵动${np.pillarCn}气机，${combText}。`,
        });
      }
    }
  }

  // 3. Period Branches vs Natal Branches: Six-Clash, Six-Harmony, Punishment, Triple-Harmony, SanHui & Full SanXing
  const periodBranches: Array<{ branch: string; label: string }> = [
    { branch: period.liuyue.branch, label: `流月${period.liuyue.ganZhi}` },
    { branch: period.liunian.branch, label: `流年${period.liunian.ganZhi}` },
  ];
  if (dyBranch && period.activeDayun) {
    periodBranches.push({ branch: dyBranch, label: `大运${period.activeDayun.ganZhi}` });
  }

  const natalBranchEntries = natalPillars.map((np) => ({
    branch: np.ganZhi[1] ?? '',
    np,
  }));
  const natalBranchSet = new Set(natalBranchEntries.map((e) => e.branch));
  const periodBranchSet = new Set(periodBranches.map((p) => p.branch));

  // Full 3-branch SanXing (寅巳申无恩三刑 / 丑戌未恃势三刑)
  for (const sx of FULL_SAN_XING_GROUPS) {
    const inNatal = sx.branches.filter((b) => natalBranchSet.has(b));
    const inPeriod = sx.branches.filter((b) => periodBranchSet.has(b) && !natalBranchSet.has(b));
    const allThree = new Set([...inNatal, ...inPeriod]);
    if (allThree.size === 3 && inNatal.length > 0 && inPeriod.length > 0) {
      const matchedSrc = [
        ...new Set(periodBranches.filter((pb) => inPeriod.includes(pb.branch)).map((pb) => pb.label)),
      ];
      pushUnique(`sanxing:full:${sx.label}`, {
        kind: 'branch_punish',
        label: `岁运合原局成${sx.label}`,
        sourceLabel: `${matchedSrc.join(' / ') || period.liuyue.ganZhi} × 原局`,
        affectedPillar: '三支联动',
        affectedDomain: isNurturing ? '起居安稳与节律过渡' : '深层结构磨合与校准',
        tone: 'tension',
        plainMeaning: isNurturing ? sx.childMeaning : sx.adultMeaning,
      });
    }
  }

  for (const pb of periodBranches) {
    for (const { branch: nb, np } of natalBranchEntries) {
      const pair = `${pb.branch}${nb}`;
      const clash = SIX_CLASHES[pair];
      if (clash) {
        const natalEl = BRANCH_ELEMENT[nb];
        const removesUnfavorable = Boolean(natalEl && balanceNeed.unfavorableElements.includes(natalEl));
        const shakesFavorable = Boolean(natalEl && balanceNeed.favorableElements.includes(natalEl));
        const clashTag = removesUnfavorable
          ? `${pb.label}引动${np.pillarCn}${clash}（冲忌解围）`
          : shakesFavorable
            ? `${pb.label}引动${np.pillarCn}${clash}（冲喜承压）`
            : `${pb.label}引动${np.pillarCn}${clash}`;
        const clashVoice = (isNurturing ? PILLAR_NURTURING_CLASH : PILLAR_ADULT_CLASH)[np.pillarKey];
        const clashMeaning = removesUnfavorable
          ? clashVoice.unfav
          : shakesFavorable
            ? clashVoice.fav
            : clashVoice.neutral;
        pushUnique(`clash:${clash}:${np.pillarKey}`, {
          kind: 'branch_clash',
          label: clashTag,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: removesUnfavorable ? 'catalyst' : 'tension',
          plainMeaning: clashMeaning,
        });
      }
      const sixHarm = SIX_HARMONIES[pair];
      if (sixHarm) {
        const isHarmFav = balanceNeed.favorableElements.includes(sixHarm.element);
        const isHarmUnfav = balanceNeed.unfavorableElements.includes(sixHarm.element);
        const extraVoice = (isNurturing ? PILLAR_NURTURING_EXTRA : PILLAR_ADULT_EXTRA)[np.pillarKey];
        const sixHarmTone: BaZiInteractionHit['tone'] = isHarmUnfav
          ? 'tension'
          : isHarmFav
            ? 'flow'
            : 'catalyst';
        const sixHarmMeaning = isHarmUnfav
          ? isNurturing
            ? `牵动${np.pillarCn}合化${sixHarm.elementCn}偏重，保持饮食清淡与作息松弛即可。`
            : `牵动${np.pillarCn}合化${sixHarm.elementCn}偏重，推进合作前先厘清权责边界以免被牵绊。`
          : extraVoice.sixHarm;
        pushUnique(`sixharm:${sixHarm.label}:${np.pillarKey}`, {
          kind: 'branch_combine',
          label: `${pb.label}与${np.pillarCn}${sixHarm.label}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: sixHarmTone,
          plainMeaning: sixHarmMeaning,
        });
      }
      const chuanHarm = SIX_HARMS[pair];
      if (chuanHarm) {
        const extraVoice = (isNurturing ? PILLAR_NURTURING_EXTRA : PILLAR_ADULT_EXTRA)[np.pillarKey];
        pushUnique(`chuanharm:${chuanHarm}:${np.pillarKey}`, {
          kind: 'branch_harm',
          label: `${pb.label}遇${np.pillarCn}${chuanHarm}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'tension',
          plainMeaning: extraVoice.chuanHarm,
        });
      }
      const punish = PUNISHMENTS[pair];
      if (punish) {
        const extraVoice = (isNurturing ? PILLAR_NURTURING_EXTRA : PILLAR_ADULT_EXTRA)[np.pillarKey];
        pushUnique(`punish:${punish}:${np.pillarKey}`, {
          kind: 'branch_punish',
          label: `${pb.label}遇${np.pillarCn}${punish}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'tension',
          plainMeaning: extraVoice.punish,
        });
      }
    }
  }

  // Directional Three-Meeting (三会方局) pooling Natal + Active Period branches
  const sanHuiElementsTriggered = new Set<WuXing>();
  for (const grp of SAN_HUI_MEETINGS) {
    const inNatal = grp.branches.filter((b) => natalBranchSet.has(b));
    const inPeriod = grp.branches.filter((b) => periodBranchSet.has(b) && !natalBranchSet.has(b));
    const combined = new Set([...inNatal, ...inPeriod]);
    if (combined.size === 3 && inNatal.length > 0 && inPeriod.length > 0) {
      sanHuiElementsTriggered.add(grp.element);
      const isFav = balanceNeed.favorableElements.includes(grp.element);
      const isUnfav = balanceNeed.unfavorableElements.includes(grp.element);
      const tripleTone: BaZiInteractionHit['tone'] = isFav
        ? 'flow'
        : isUnfav
          ? 'tension'
          : 'catalyst';
      const matchedSources = [
        ...new Set(periodBranches.filter((pb) => inPeriod.includes(pb.branch)).map((pb) => pb.label)),
      ];
      const elVoice = TRIPLE_ELEMENT_VOICE[grp.element];
      const plainMeaning = isNurturing
        ? isUnfav
          ? `三会成${grp.label}，${elVoice.childUnfav}`
          : `三会成${grp.label}，${elVoice.childFav}`
        : isUnfav
          ? `三会成${grp.label}，${elVoice.adultUnfav}`
          : `三会成${grp.label}，${elVoice.adultFav}`;
      pushUnique(`sanhui:${grp.label}`, {
        kind: 'branch_triple',
        label: `岁运合原局成${grp.label}`,
        sourceLabel: `${matchedSources.join(' / ') || period.liuyue.ganZhi} × 原局`,
        affectedPillar: '方局联动',
        affectedDomain: `${grp.elementCn}行方局成势`,
        tone: tripleTone,
        plainMeaning,
      });
    }
  }

  // Triple harmony (三合 / 半合) pooling Natal + Active Period branches
  for (const grp of TRIPLE_HARMONIES) {
    if (sanHuiElementsTriggered.has(grp.element)) continue;
    const inNatal = grp.branches.filter((b) => natalBranchSet.has(b));
    const inPeriod = grp.branches.filter((b) => periodBranchSet.has(b) && !natalBranchSet.has(b));
    const combined = new Set([...inNatal, ...inPeriod]);
    if (inNatal.length > 0 && inPeriod.length > 0) {
      const isFav = balanceNeed.favorableElements.includes(grp.element);
      const isUnfav = balanceNeed.unfavorableElements.includes(grp.element);
      const tripleTone: BaZiInteractionHit['tone'] = isFav
        ? 'flow'
        : isUnfav
          ? 'tension'
          : 'catalyst';
      const matchedSources = [
        ...new Set(
          periodBranches
            .filter((pb) => inPeriod.includes(pb.branch))
            .map((pb) => pb.label),
        ),
      ];
      const exactSourceLabel = `${matchedSources.join(' / ') || period.liuyue.ganZhi} × 原局`;
      const elVoice = TRIPLE_ELEMENT_VOICE[grp.element];

      if (combined.size === 3) {
        const plainMeaning = isNurturing
          ? isUnfav
            ? `三支齐聚成${grp.label}，${elVoice.childUnfav}`
            : `三支齐聚成${grp.label}，${elVoice.childFav}`
          : isUnfav
            ? `三支齐聚成${grp.label}，${elVoice.adultUnfav}`
            : `三支齐聚成${grp.label}，${elVoice.adultFav}`;
        pushUnique(`triple:full:${grp.label}`, {
          kind: 'branch_triple',
          label: `岁运合原局成${grp.label}`,
          sourceLabel: exactSourceLabel,
          affectedPillar: '多柱联动',
          affectedDomain: `${grp.elementCn}行气势汇聚`,
          tone: tripleTone,
          plainMeaning,
        });
      } else if (combined.size === 2 && combined.has(grp.branches[1])) {
        const pairStr = [...combined].join('');
        const plainMeaning = isNurturing
          ? isUnfav
            ? `${pairStr}半合牵动${grp.elementCn}气，${elVoice.childUnfav}`
            : `${pairStr}半合牵动${grp.elementCn}气，${elVoice.childFav}`
          : isUnfav
            ? `${pairStr}半合牵动${grp.elementCn}气，${elVoice.adultUnfav}`
            : `${pairStr}半合牵动${grp.elementCn}气，${elVoice.adultFav}`;
        pushUnique(`triple:half:${grp.label}`, {
          kind: 'branch_triple',
          label: `岁运与原局「${pairStr}」半合${grp.elementCn}局`,
          sourceLabel: exactSourceLabel,
          affectedPillar: '命局联结',
          affectedDomain: `${grp.elementCn}行动能抬头`,
          tone: tripleTone,
          plainMeaning,
        });
      }
    }
  }

  // Sort most impactful interactions first (clash > full SanXing > combo > triple > harm > stem_combine > branch_combine > punish)
  const priorityScore = (hit: BaZiInteractionHit): number => {
    if (hit.kind === 'branch_clash') return 1;
    if (hit.kind === 'branch_punish' && hit.label.includes('三刑')) return 1.5;
    if (hit.kind === 'ten_god_combo') return 2;
    if (hit.kind === 'branch_triple') return 3;
    if (hit.kind === 'branch_harm') return 4;
    if (hit.kind === 'stem_combine') return 5;
    if (hit.kind === 'branch_combine') return 6;
    return 7;
  };
  interactions.sort((a, b) => priorityScore(a) - priorityScore(b));
  const topHits = interactions.slice(0, 5);

  // Build organic, fluent narrative describing HOW this BaZi runs in this period
  const dyPart = period.activeDayun
    ? `当前行至「${period.activeDayun.ganZhi}大运」（天干透${dayunStemGod}、地支藏${dayunBranchGod}），`
    : '当前处于起运前后的原生蓄势阶段，';

  const lnSpec = tenGodArchetype[liunianStemGod];
  const lySpec = tenGodArchetype[liuyueStemGod];
  const favNames = balanceNeed.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
  const stagePhrase = formatLifeStageForProse(liuyueLifeStage);

  const hitLead = topHits[0]
    ? isNurturing
      ? `此时尤为关键的是「${topHits[0].label}」——触动${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
      : `此时尤为关键的是「${topHits[0].label}」——直接触动你的${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
    : isNurturing
      ? `此阶段岁运与原局各柱气机平稳衔接，顺着${lySpec.keyword}的温和节奏守护日常吃睡即可。`
      : `此阶段岁运与原局各柱气机平稳衔接，重点在于把${lySpec.keyword}落到实处。`;

  const secondHitClause = topHits[1]
    ? isNurturing
      ? `同时叠加「${topHits[1].label}」，提醒照护者在${topHits[1].affectedDomain}上多留一份温和留意。`
      : `同时叠加「${topHits[1].label}」，进一步提示你在${topHits[1].affectedDomain}上保持主动觉察。`
    : '';

  const flowNarrative = [
    `${isNurturing ? '本命原局' : '你的原局'}以${natalPatternLabel}立底，调候与平衡偏喜${favNames || '中和调润'}。`,
    `${dyPart}叠入${period.liunian.year}「${period.liunian.ganZhi}流年」（${liunianStemGod}主事，主${lnSpec.keyword}）与「${period.liuyue.ganZhi}流月」（${liuyueStemGod}当令，日主行至十二长生·${stagePhrase}，主${lySpec.keyword}）。`,
    hitLead,
    secondHitClause,
  ]
    .filter(Boolean)
    .join('');

  return {
    dayMaster: dm,
    dayMasterElement: dmElement,
    natalPatternLabel,
    natalPillars,
    periodTenGods: {
      dayunLabel: period.activeDayun ? `${period.activeDayun.ganZhi}大运` : '起运前阶段',
      dayunStemGod,
      dayunBranchGod,
      liunianLabel: `${period.liunian.ganZhi}流年`,
      liunianStemGod,
      liunianBranchGod,
      liuyueLabel: `${period.liuyue.ganZhi}流月（${period.liuyue.solarTermName}）`,
      liuyueStemGod,
      liuyueBranchGod,
      liuyueLifeStage,
    },
    interactions: topHits,
    flowNarrative,
    classicalRef: '依《渊海子平》《子平真诠》《滴天髓》《三命通会》十神、十二长生与岁运刑冲合害推演',
  };
}

const LIFE_STAGE_FRIENDLY: Readonly<Record<string, string>> = {
  死: '死·静潜蓄能位',
  病: '病·敏感休整位',
  绝: '绝·旧程清零位',
  墓: '墓·沉淀入库位',
};

export function formatLifeStageForProse(stage: string): string {
  return LIFE_STAGE_FRIENDLY[stage] ?? `${stage}位`;
}

export { STEMS, BRANCHES };
