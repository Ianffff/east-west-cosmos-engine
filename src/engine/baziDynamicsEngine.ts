import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiInteractionHit,
  BaZiLifeStage,
  BaZiPeriodDynamicsV35,
  BaZiPillarTenGodSummary,
  BaZiTenGod,
  DaYunCycle,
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

const STEM_COMBINES: Readonly<Record<string, { label: string; elementCn: string; tone: string }>> = {
  甲己: { label: '甲己合土', elementCn: '土', tone: '把原本分散的念头收束为扎实可落地的协议' },
  己甲: { label: '甲己合土', elementCn: '土', tone: '把原本分散的念头收束为扎实可落地的协议' },
  乙庚: { label: '乙庚合金', elementCn: '金', tone: '以柔化刚，适合通过果断取舍敲定边界与契约' },
  庚乙: { label: '乙庚合金', elementCn: '金', tone: '以柔化刚，适合通过果断取舍敲定边界与契约' },
  丙辛: { label: '丙辛合水', elementCn: '水', tone: '既有热忱又不失冷静周全，适合借智慧斡旋破题' },
  辛丙: { label: '丙辛合水', elementCn: '水', tone: '既有热忱又不失冷静周全，适合借智慧斡旋破题' },
  丁壬: { label: '丁壬合木', elementCn: '木', tone: '灵感与条理互相点亮，利于构思新方案与长期成长' },
  壬丁: { label: '丁壬合木', elementCn: '木', tone: '灵感与条理互相点亮，利于构思新方案与长期成长' },
  戊癸: { label: '戊癸合火', elementCn: '火', tone: '厚积薄发、唤醒行动力，把酝酿已久的构想推向台前' },
  癸戊: { label: '戊癸合火', elementCn: '火', tone: '厚积薄发、唤醒行动力，把酝酿已久的构想推向台前' },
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
    phaseLabel: '寒极阳萌（一阳初复）',
    turningNote: '冬至寒极而一阳初生，适合静中酝酿新念头，忌急躁透支。',
  },
  丑: {
    branch: '丑',
    nameCn: '地泽临',
    unicode: '䷒',
    yangLines: 2,
    phaseLabel: '阳气渐临（二阳浸长）',
    turningNote: '暖意缓步上行，适合把酝酿中的计划落出清晰框架。',
  },
  寅: {
    branch: '寅',
    nameCn: '地天泰',
    unicode: '䷊',
    yangLines: 3,
    phaseLabel: '阴阳交泰（三阳开泰）',
    turningNote: '立春天地交泰、生发顺畅，利于主动开启新一轮主线布局。',
  },
  卯: {
    branch: '卯',
    nameCn: '雷天大壮',
    unicode: '䷡',
    yangLines: 4,
    phaseLabel: '阳气壮盛（四阳并进）',
    turningNote: '动能充沛外放，借势推进核心攻坚，同时守住协作礼度与边界。',
  },
  辰: {
    branch: '辰',
    nameCn: '泽天夬',
    unicode: '䷪',
    yangLines: 5,
    phaseLabel: '果决突破（五阳决阴）',
    turningNote: '蓄势临近高点，适合果断拍板、清理久拖不决的卡点。',
  },
  巳: {
    branch: '巳',
    nameCn: '乾为天',
    unicode: '䷀',
    yangLines: 6,
    phaseLabel: '纯阳极盛（六阳登顶）',
    turningNote: '行动力与曝光度步入全年高波峰，推进同时谨防过热失衡。',
  },
  午: {
    branch: '午',
    nameCn: '天风姤',
    unicode: '䷫',
    yangLines: 5,
    phaseLabel: '阳极阴萌（一阴初生）',
    turningNote: '表面烈火极旺而内在已现收敛拐点，借热势落地同时预留三成余力。',
  },
  未: {
    branch: '未',
    nameCn: '天山遁',
    unicode: '䷠',
    yangLines: 4,
    phaseLabel: '适度退守（二阴浸长）',
    turningNote: '盛夏炎燥渐转沉淀，适合战略性收束次要战线、聚焦高价值主业。',
  },
  申: {
    branch: '申',
    nameCn: '天地否',
    unicode: '䷋',
    yangLines: 3,
    phaseLabel: '内外闭塞（宜内修蓄势）',
    turningNote: '外部推力阶段放缓，正好向内盘点基本功与现金流，以守代攻。',
  },
  酉: {
    branch: '酉',
    nameCn: '风地观',
    unicode: '䷓',
    yangLines: 2,
    phaseLabel: '冷静观照（清秋澄明）',
    turningNote: '仲秋气清利于客观复盘与看清合作全局，谋定而后动。',
  },
  戌: {
    branch: '戌',
    nameCn: '山地剥',
    unicode: '䷖',
    yangLines: 1,
    phaseLabel: '剥旧存精（五阴剥落）',
    turningNote: '剥离冗杂枝节、只留核心硕果，最适合年度盘点与低效事项止损。',
  },
  亥: {
    branch: '亥',
    nameCn: '坤为地',
    unicode: '䷁',
    yangLines: 0,
    phaseLabel: '纯阴厚藏（归元蓄能）',
    turningNote: '能量彻底收归底座，重休养生息与长远储备，静待下一轮阳生。',
  },
};

export function resolveSovereignHexagram(branch: string): SovereignHexagramV4 {
  return SOVEREIGN_HEXAGRAMS[branch] ?? SOVEREIGN_HEXAGRAMS['寅']!;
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

const SIX_HARMONIES: Readonly<Record<string, { label: string; elementCn: string }>> = {
  子丑: { label: '子丑合土', elementCn: '土' },
  丑子: { label: '子丑合土', elementCn: '土' },
  寅亥: { label: '寅亥合木', elementCn: '木' },
  亥寅: { label: '寅亥合木', elementCn: '木' },
  卯戌: { label: '卯戌合火', elementCn: '火' },
  戌卯: { label: '卯戌合火', elementCn: '火' },
  辰酉: { label: '辰酉合金', elementCn: '金' },
  酉辰: { label: '辰酉合金', elementCn: '金' },
  巳申: { label: '巳申合水', elementCn: '水' },
  申巳: { label: '巳申合水', elementCn: '水' },
  午未: { label: '午未合土', elementCn: '土' },
  未午: { label: '午未合土', elementCn: '土' },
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
): BaZiInteractionHit | null {
  const set = new Set<BaZiTenGod>([a, b]);
  const has = (x: BaZiTenGod, y: BaZiTenGod) => set.has(x) && set.has(y);

  if (has('食神', '七杀')) {
    return {
      kind: 'ten_god_combo',
      label: '食神制杀',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '难题攻坚与方法论破局',
      tone: 'catalyst',
      plainMeaning: '以专业巧思化解外部高压，越是棘手的硬任务越容易拿出漂亮解法。',
    };
  }
  if (has('七杀', '正印') || has('七杀', '偏印')) {
    return {
      kind: 'ten_god_combo',
      label: '杀印相生',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '抗压成长与权威建立',
      tone: 'flow',
      plainMeaning: '把眼前的考核压力转化为系统思考与专业背书，稳住节奏反而能放大话语权。',
    };
  }
  if (has('正财', '正官') || has('偏财', '正官') || has('偏财', '七杀') || has('正财', '七杀')) {
    const label = set.has('七杀') ? '财滋七杀' : '财官相生';
    return {
      kind: 'ten_god_combo',
      label,
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '现实资源与责任兑现',
      tone: set.has('七杀') ? 'catalyst' : 'flow',
      plainMeaning:
        label === '财滋七杀'
          ? '外部机会带着更高标准与担子而来，先评估自身承载余量再精准接单，比贪多更稳。'
          : '务实投入与职责口碑形成正向循环，推进合作与成果落地更容易获得认可。',
    };
  }
  if (has('食神', '正财') || has('食神', '偏财') || has('伤官', '正财') || has('伤官', '偏财')) {
    return {
      kind: 'ten_god_combo',
      label: '食伤生财',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '创意变现与主动开拓',
      tone: 'flow',
      plainMeaning: '想法、技能与市场需求顺畅接轨，适合把脑海里的好点子做成可交付成果。',
    };
  }
  if (has('伤官', '正官')) {
    return {
      kind: 'ten_god_combo',
      label: '伤官见官',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '规则摩擦与表达分寸',
      tone: 'tension',
      plainMeaning: '内心想打破常规的冲动与既有规矩产生碰撞，建议用建设性提案代替正面硬顶。',
    };
  }
  if (has('偏印', '食神')) {
    return {
      kind: 'ten_god_combo',
      label: '枭印夺食',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '思虑内耗与节拍恢复',
      tone: 'tension',
      plainMeaning: '容易想得太多而压抑了原本舒展的执行手感，先做一件轻快小事就能重新找回流动感。',
    };
  }
  if (has('劫财', '正财') || has('劫财', '偏财') || has('比肩', '偏财')) {
    return {
      kind: 'ten_god_combo',
      label: '比劫分财',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '协作分配与资源守护',
      tone: 'tension',
      plainMeaning: '团队协作与开销波动并存，重要合作先说清分成与权责，避免隐性消耗。',
    };
  }
  if (has('正官', '正印')) {
    return {
      kind: 'ten_god_combo',
      label: '官印相生',
      sourceLabel,
      affectedPillar: '全局气机',
      affectedDomain: '口碑积累与稳步晋升',
      tone: 'flow',
      plainMeaning: '按部就班做好分内之事便能赢得信任与支持，适合稳固长期平台。',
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
): BaZiPeriodDynamicsV35 {
  const dm = bazi.dayMaster.stem;
  const dmElement = bazi.dayMaster.element;

  const natalPillars: BaZiPillarTenGodSummary[] = PILLAR_DOMAINS.map(({ key, cn, domain }) => {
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

  const monthGod = natalPillars[1]!.branchMainTenGod;
  const strengthLabel =
    balanceNeed.dayMasterStrength === 'strong' || balanceNeed.dayMasterStrength === 'very_strong'
      ? '身偏旺'
      : balanceNeed.dayMasterStrength === 'weak' || balanceNeed.dayMasterStrength === 'very_weak'
        ? '身偏弱'
        : '中和';
  const natalPatternLabel = `${dm}${ELEMENT_CN[dmElement]}日主 · 月令${monthGod}格（${strengthLabel}）`;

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
  const pushUnique = (key: string, hit: BaZiInteractionHit) => {
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    interactions.push(hit);
  };

  // 1. Ten-God dynamic combos between LiuNian, LiuYue, DaYun, and Month Pillar
  const comboPairs: Array<[BaZiTenGod, BaZiTenGod, string]> = [
    [liunianStemGod, liuyueStemGod, `流年${period.liunian.ganZhi} × 流月${period.liuyue.ganZhi}`],
  ];
  if (dayunStemGod) {
    comboPairs.push([dayunStemGod, liunianStemGod, `大运${period.activeDayun!.ganZhi} × 流年${period.liunian.ganZhi}`]);
  }
  comboPairs.push([liuyueStemGod, monthGod, `流月${period.liuyue.ganZhi} × 原局月令`]);

  for (const [gA, gB, src] of comboPairs) {
    const combo = detectTenGodCombo(gA, gB, src);
    if (combo) {
      pushUnique(`combo:${combo.label}`, combo);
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

  for (const ps of periodStems) {
    for (const np of natalPillars) {
      const natalStem = np.ganZhi[0] ?? '';
      const comb = STEM_COMBINES[`${ps.stem}${natalStem}`];
      if (comb) {
        pushUnique(`stemcomb:${comb.label}:${np.pillarKey}`, {
          kind: 'stem_combine',
          label: `${ps.label}与${np.pillarCn}${comb.label}`,
          sourceLabel: ps.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'flow',
          plainMeaning: `引动${np.domainLabel}，${comb.tone}。`,
        });
      }
    }
  }

  // 3. Period Branches vs Natal Branches: Six-Clash, Six-Harmony, Punishment, Triple-Harmony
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
        const clashMeaning = removesUnfavorable
          ? `${np.domainLabel}原有滞重阻力出现松动，适合主动打破僵局、果断清理低效负担，反而是顺势解套的破局窗。`
          : shakesFavorable
            ? `${np.domainLabel}的核心支撑出现阶段波动，重要承诺与节奏安排宜提前留足安全垫，以稳盘护底为先。`
            : `${np.domainLabel}迎来变化与重新洗牌的契机，主动调整布局比被动硬扛更从容。`;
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
        pushUnique(`sixharm:${sixHarm.label}`, {
          kind: 'branch_combine',
          label: `${pb.label}与${np.pillarCn}${sixHarm.label}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'flow',
          plainMeaning: `${np.domainLabel}获得温和牵引与缓冲，适合通过协作和资源整合落地推进。`,
        });
      }
      const chuanHarm = SIX_HARMS[pair];
      if (chuanHarm) {
        pushUnique(`chuanharm:${chuanHarm}`, {
          kind: 'branch_harm',
          label: `${pb.label}遇${np.pillarCn}${chuanHarm}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'tension',
          plainMeaning: `${np.domainLabel}易出现隐性摩擦或期待落差，提前把口头默契落成书面共识能大幅减少内耗。`,
        });
      }
      const punish = PUNISHMENTS[pair];
      if (punish) {
        pushUnique(`punish:${punish}`, {
          kind: 'branch_punish',
          label: `${pb.label}遇${np.pillarCn}${punish}`,
          sourceLabel: pb.label,
          affectedPillar: `${np.pillarCn}（${np.ganZhi}）`,
          affectedDomain: np.domainLabel,
          tone: 'tension',
          plainMeaning: `${np.domainLabel}容易出现细节反复或自我较劲，把标准写清楚能省去大量内耗。`,
        });
      }
    }
  }

  // Triple harmony (三合 / 半合) pooling Natal + Active Period branches
  const natalBranchSet = new Set(natalBranchEntries.map((e) => e.branch));
  const periodBranchSet = new Set(periodBranches.map((p) => p.branch));
  for (const grp of TRIPLE_HARMONIES) {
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

      if (combined.size === 3) {
        const plainMeaning = isUnfav
          ? `岁运与原局三支齐聚合成${grp.label}，偏忌的${grp.elementCn}行势能骤增，切忌顺情绪冲动加码，先把节奏降速并留足冷却缓冲。`
          : `岁运与原局三支齐聚合成${grp.label}，${grp.elementCn}行势能明显放大，适合顺势整合关键主线。`;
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
        const plainMeaning = isUnfav
          ? `${pairStr}半合引动偏忌的${grp.elementCn}行之气，容易放大焦躁与过载惯性，宜主动降温减噪、收住战线。`
          : `${pairStr}半合引动${grp.elementCn}行之气，把原本分散的念头向同一方向收拢。`;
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

  // Sort most impactful interactions first (clash > combo > triple > stem_combine > branch_combine > punish)
  const priorityOrder: Record<BaZiInteractionHit['kind'], number> = {
    branch_clash: 1,
    ten_god_combo: 2,
    branch_triple: 3,
    branch_harm: 4,
    stem_combine: 5,
    branch_combine: 6,
    branch_punish: 7,
  };
  interactions.sort((a, b) => priorityOrder[a.kind] - priorityOrder[b.kind]);
  const topHits = interactions.slice(0, 5);

  // Build organic, fluent narrative describing HOW this BaZi runs in this period
  const dyPart = period.activeDayun
    ? `当前行至「${period.activeDayun.ganZhi}大运」（天干透${dayunStemGod}、地支藏${dayunBranchGod}），`
    : '当前处于起运前后的原生蓄势阶段，';

  const lnSpec = TEN_GOD_ARCHETYPE[liunianStemGod];
  const lySpec = TEN_GOD_ARCHETYPE[liuyueStemGod];
  const favNames = balanceNeed.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
  const stagePhrase = formatLifeStageForProse(liuyueLifeStage);

  const hitLead = topHits[0]
    ? `此时尤为关键的是「${topHits[0].label}」——直接触动你的${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
    : `此阶段岁运与原局各柱气机平稳衔接，重点在于把${lySpec.keyword}落到实处。`;

  const secondHitClause = topHits[1]
    ? `同时叠加「${topHits[1].label}」，进一步提示你在${topHits[1].affectedDomain}上保持主动觉察。`
    : '';

  const flowNarrative = [
    `你的原局以${natalPatternLabel}立底，调候与平衡偏喜${favNames || '中和调润'}。`,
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
  死: '死（静潜蓄能位）',
  病: '病（敏感休整位）',
  绝: '绝（旧程清零位）',
  墓: '墓（沉淀入库位）',
};

export function formatLifeStageForProse(stage: string): string {
  return LIFE_STAGE_FRIENDLY[stage] ?? `${stage}位`;
}

export { STEMS, BRANCHES };
