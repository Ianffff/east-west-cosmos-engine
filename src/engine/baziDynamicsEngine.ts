import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiInteractionHit,
  BaZiLifeStage,
  BaZiPeriodDynamicsV35,
  BaZiPillarTenGodSummary,
  BaZiTenGod,
  DaYunCycle,
  RhythmAgeVoice,
  RhythmLifeStageV47,
  RhythmMinorSubStageV52,
  SovereignHexagramV4,
  WuXing,
} from '../../types/cosmos.schema';

export function resolveAgeVoice(
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): RhythmAgeVoice {
  if (lifeStage === 'senior') return 'senior';
  if (minorSubStage === 'youth_study') return 'youth_study';
  if (lifeStage === 'infant_child') return 'nurturing';
  return 'adult';
}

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

const YOUTH_STEM_COMBINE_TONE: Readonly<Record<string, string>> = {
  甲己合土: '把零散学习念头收束为扎实可执行的周计划',
  乙庚合金: '刚柔并济，适合通过清晰取舍定好科目复习优先级',
  丙辛合水: '既有热忱又不失冷静条理，适合攻克逻辑难点与整理笔记',
  丁壬合木: '思维与条理互相点亮，利于课外深度阅读与兴趣探索',
  戊癸合火: '厚积薄发、唤醒行动力，把酝酿已久的特长或练习推上正轨',
};

const YOUTH_STEM_COMBINE_UNFAV_TONE: Readonly<Record<string, string>> = {
  甲己合土: '学习节奏略偏拖沓，先拆出最小一步作业动手破冰更省力',
  乙庚合金: '心态容易较劲紧绷，遇分歧先缓半拍沟通更能护住效率',
  丙辛合水: '思绪易分散起伏，自习时远离刷屏、聚焦单一科目更清晰',
  丁壬合木: '精力分散于过多杂项，先抓牢核心学科与规律作息最稳妥',
  戊癸合火: '易显急躁偏热，运动排解压力并守住夜间睡眠最提状态',
};

const SENIOR_STEM_COMBINE_TONE: Readonly<Record<string, string>> = {
  甲己合土: '把日常起居收束得安稳有序，顺时作息更添从容底气',
  乙庚合金: '柔和中见清爽，适合梳理居家杂务、定好舒心生活节拍',
  丙辛合水: '暖意与澄明相济，适合居家品茗阅读、与老友温和畅谈',
  丁壬合木: '阅历与雅兴彼此滋养，利于书法园艺、读书怡情与修身养性',
  戊癸合火: '气色温和舒展，适合晴日晨练散步与享受天伦团聚之乐',
};

const SENIOR_STEM_COMBINE_UNFAV_TONE: Readonly<Record<string, string>> = {
  甲己合土: '起居易略显倦怠，饮食宜清淡温润、白天适度晒太阳活动筋骨',
  乙庚合金: '筋骨与情绪易略偏紧，凡事缓一拍、遇事不较真最养人',
  丙辛合水: '夜眠易浅、思虑偏多，睡前远离繁杂信息、泡脚静心最助安眠',
  丁壬合木: '事务杂念略多易耗神，精简走动应酬、把重心收回家常静养',
  戊癸合火: '心气易略偏燥热，注意清凉补水、午后小憩并避开正午奔波',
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

const YOUTH_SOVEREIGN_TURNING_NOTES: Readonly<Record<string, string>> = {
  子: '冬至寒极而一阳初生，适合静心梳理知识框架、早睡蓄能，忌熬夜透支。',
  丑: '暖意缓步上行，适合把新阶段的学习规划与错题复盘清单理顺定型。',
  寅: '立春天地交泰、生发顺畅，利于主动开启新学期目标与户外体育锻炼。',
  卯: '动能充沛外放，适合集中攻克核心学科难点、积极参与社团与同伴协作。',
  辰: '蓄势临近高点，适合果断解决积压已久的薄弱知识点，稳步拉开进步。',
  巳: '精力和思维步入活跃高点，学习冲刺的同时注意防暑补水、避免晚睡失衡。',
  午: '盛夏阳气极盛而内在渐转沉淀，适合动静结合、在复习推进中预留体能余量。',
  未: '盛夏炎燥渐转沉稳，适合精简分散的课外安排、回归核心科目与规律作息。',
  申: '秋初气机内收，适合向内夯实基本功、整理错题笔记与巩固课堂吸收。',
  酉: '仲秋气清澄明，利于冷静复盘阶段进步、与师长同学交流学习方法。',
  戌: '晚秋收敛存精，剥离刷屏等低效干扰、只留最关键的学习与特长主线。',
  亥: '冬藏归元蓄能，重在充足睡眠、均衡饮食与温和蓄力，为下一程积攒后劲。',
};

const SENIOR_SOVEREIGN_TURNING_NOTES: Readonly<Record<string, string>> = {
  子: '冬至寒极而一阳初生，宜顺时静养保暖、早睡晚起，忌迎风奔波劳神。',
  丑: '暖意缓步上行，适合规律晨间舒展、居家品茗阅读，养出安稳精气神。',
  寅: '立春天地交泰、生机舒畅，宜在晴暖上午散步晒太阳、舒活筋骨。',
  卯: '春气明朗和畅，适合短途踏青、与老友茶叙或参与舒缓的社区雅趣活动。',
  辰: '阳气渐旺舒展，宜顺着清朗气色打理花草笔墨，保持身心欢愉有序。',
  巳: '初夏暖意步入高点，外出避开正午酷热，重在清淡饮食与及时补水静歇。',
  午: '盛夏热势偏高而内在渐转收敛，午间宜安稳小憩防暑，切忌勉强操劳。',
  未: '暑气渐转沉静，适合精简走动应酬、回归清凉舒适的居家康养节律。',
  申: '秋初气机内收，重在润燥饮食与早晚添衣，向内静养体能最为妥帖。',
  酉: '仲秋气清澄明，适合居家整理阅历笔记、品茶听曲、享受天伦相伴。',
  戌: '晚秋收敛存精，化繁为简少操身外闲心，把时光留给家人与舒心爱好。',
  亥: '冬藏归元蓄能，重在温补起居、足眠静养，安享冬日暖茶与阖家安宁。',
};

export function resolveSovereignHexagram(
  branch: string,
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): SovereignHexagramV4 {
  const base = SOVEREIGN_HEXAGRAMS[branch] ?? SOVEREIGN_HEXAGRAMS['寅']!;
  const voice = resolveAgeVoice(lifeStage, minorSubStage);
  if (voice === 'nurturing') {
    return {
      ...base,
      turningNote: NURTURING_SOVEREIGN_TURNING_NOTES[base.branch] ?? base.turningNote,
    };
  }
  if (voice === 'youth_study') {
    return {
      ...base,
      turningNote: YOUTH_SOVEREIGN_TURNING_NOTES[base.branch] ?? base.turningNote,
    };
  }
  if (voice === 'senior') {
    return {
      ...base,
      turningNote: SENIOR_SOVEREIGN_TURNING_NOTES[base.branch] ?? base.turningNote,
    };
  }
  return base;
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
  youthMeaning: string;
  seniorMeaning: string;
}> = [
  {
    branches: ['寅', '巳', '申'],
    label: '寅巳申无恩三刑',
    adultMeaning: '岁运与原局凑齐寅巳申三刑，人际协作与方案推进易现反复博弈，重要决定先留书面纪要、放慢节奏更稳。',
    childMeaning: '节气交替叠加起居小变动，照护者放缓日程、多留意冷暖与睡眠安稳即可平稳度过。',
    youthMeaning: '阶段学习与人际磨合易有小反复，遇事少急躁、先理清思路并与师长同伴坦诚沟通最稳妥。',
    seniorMeaning: '节气交替易牵动起居节奏与心绪起伏，少管琐碎闲事、放慢出行并守好作息即可平稳度过。',
  },
  {
    branches: ['丑', '戌', '未'],
    label: '丑戌未恃势三刑',
    adultMeaning: '岁运与原局凑齐丑戌未三刑，内部积压的固执与旧账容易浮上台面，主动清理冗余比硬扛更省力。',
    childMeaning: '湿燥交替易牵动饮食脾胃与作息节奏，保持清淡饮食与固定安睡习惯最舒心。',
    youthMeaning: '课业积压与固执心态容易放大焦虑，主动整理错题清单、每天解决一小块比硬撑更有效。',
    seniorMeaning: '湿燥交替易牵动脾胃与关节舒适度，饮食清淡温热、多宽心少执拗最养身心。',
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

const YOUTH_TEN_GOD_ARCHETYPE: Record<BaZiTenGod, { keyword: string; actionCue: string }> = {
  比肩: { keyword: '自主学习与同伴切磋', actionCue: '按自己的节奏稳住复习主线，与同频同学互相打气' },
  劫财: { keyword: '精力充沛与好胜张力', actionCue: '把好胜心化作体育锻炼和攻克薄弱科目的动力' },
  食神: { keyword: '舒展思考与特长表达', actionCue: '用写作、社团展示和兴趣创作自然释放灵气' },
  伤官: { keyword: '思维锐利与破题巧思', actionCue: '适合提出新解法与深入探究难题，交流时兼顾分寸' },
  偏财: { keyword: '课外视野与多元探索', actionCue: '通过科普阅读、研学活动拓展眼界，保持主线专注' },
  正财: { keyword: '基础积累与稳健提效', actionCue: '踏实巩固课本基础与错题本，点滴积累最见效' },
  七杀: { keyword: '难题攻坚与意志磨砺', actionCue: '直面卡壳学科，把大目标拆成每日可完成的小步骤' },
  正官: { keyword: '自律习惯与规律作息', actionCue: '按时间表稳步落实学习、运动与早睡，底气更足' },
  偏印: { keyword: '独立钻研与深度思考', actionCue: '适合安静梳理知识脉络、攻克抽象概念与冷门兴趣' },
  正印: { keyword: '师长点拨与静心蓄能', actionCue: '善用老师指导、家庭支持与充足睡眠给自己充电' },
};

const SENIOR_TEN_GOD_ARCHETYPE: Record<BaZiTenGod, { keyword: string; actionCue: string }> = {
  比肩: { keyword: '自主安居与老友往来', actionCue: '按自己最舒服的起居步调生活，与老友轻松茶叙' },
  劫财: { keyword: '人情往来与舒缓心气', actionCue: '家事亲友往来量力而行，不勉强操心最省力' },
  食神: { keyword: '品茶怡情与清欢养心', actionCue: '顺应舒展心境享美食清茶、散步听曲，自在安养' },
  伤官: { keyword: '阅历抒怀与笔墨雅趣', actionCue: '适合书法园艺、记录回忆或与晚辈分享人生经验' },
  偏财: { keyword: '闲适雅兴与短途漫游', actionCue: '晴好天气可安排公园漫步或轻松出游，重在开心' },
  正财: { keyword: '起居有常与稳妥颐养', actionCue: '守好规律三餐、清淡饮食与舒心居家日常最养人' },
  七杀: { keyword: '体能护养与从容减负', actionCue: '精简奔波与劳神杂务，把睡眠与舒缓筋骨放首位' },
  正官: { keyword: '规律康养与家风平和', actionCue: '用温和稳定的晨练、作息与体检习惯托住好状态' },
  偏印: { keyword: '静心阅读与独处修身', actionCue: '留出安静看书、养花静坐的留白时光，涵养心神' },
  正印: { keyword: '天伦福泽与温润护养', actionCue: '多享儿孙亲情陪伴与居家暖意，身心底气最安稳' },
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

const YOUTH_PILLAR_DOMAINS: ReadonlyArray<{
  key: 'year' | 'month' | 'day' | 'hour';
  cn: string;
  domain: string;
}> = [
  { key: 'year', cn: '年柱', domain: '家庭支持与成长环境' },
  { key: 'month', cn: '月柱', domain: '学业成长与习惯根基' },
  { key: 'day', cn: '日柱', domain: '自我内核与同伴情谊' },
  { key: 'hour', cn: '时柱', domain: '兴趣特长与长远志趣' },
];

const SENIOR_PILLAR_DOMAINS: ReadonlyArray<{
  key: 'year' | 'month' | 'day' | 'hour';
  cn: string;
  domain: string;
}> = [
  { key: 'year', cn: '年柱', domain: '家族渊源与晚年福泽' },
  { key: 'month', cn: '月柱', domain: '人生阅历与居家根基' },
  { key: 'day', cn: '日柱', domain: '身心康泰与老伴老友' },
  { key: 'hour', cn: '时柱', domain: '天伦之乐与晚晴雅兴' },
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
  voice: RhythmAgeVoice = 'adult',
): BaZiInteractionHit | null {
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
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
      affectedDomain: isNurturing
        ? '情绪安抚与顺势引导'
        : isYouth
          ? '学科攻坚与解题方法'
          : isSenior
            ? '宽心减压与舒缓调养'
            : '难题攻坚与方法论破局',
      tone: outFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '孩子偶有小紧张或易敏感时，用舒缓歌声、温热饮食与耐心怀抱最能轻松化解。'
        : isYouth
          ? outFav
            ? '遇到偏难的学科或任务时善用拆解方法与笔记梳理，越是棘手越能找到巧解思路。'
            : '课业压力与消耗同步偏高，先集中攻克最核心的一道难关、留出运动与睡眠更省力。'
          : isSenior
            ? '偶遇琐事烦忧或体力偏紧时，用居家品茗、舒缓散步与宽心调息最能温和化解。'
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
      affectedDomain: isNurturing
        ? '安全感护持与适应成长'
        : isYouth
          ? '抗压成长与师长点拨'
          : isSenior
            ? '静心康养与阅历护持'
            : '抗压成长与权威建立',
      tone: resFav ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? '面对换季或环境小变化，亲人温柔稳定的陪伴能迅速把紧张感转化为踏实安全感。'
        : isYouth
          ? resFav
            ? '把阶段学习压力转化为系统复盘与请教师长的动力，稳住节奏反而更容易脱颖而出。'
            : '课业负担与思虑容易叠加，避免熬夜硬扛，先睡足觉再逐步拆解任务更清醒。'
          : isSenior
            ? '借多年人生阅历与家人温情照拂稳住心神，遇换季或琐事缓步应对便能安然无忧。'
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
      affectedDomain: isNurturing
        ? '好奇表达与温和沉淀'
        : isYouth
          ? '创意灵气与系统积累'
          : isSenior
            ? '笔墨雅兴与静心修身'
            : '创意锋芒与系统沉淀',
      tone: resFav ? 'flow' : 'catalyst',
      plainMeaning: isNurturing
        ? '孩子既充满表达好奇又能静心听故事，动静结合最易养出灵气。'
        : isYouth
          ? resFav
            ? '活跃的思维灵气配上扎实笔记底盘，适合打磨作文、科创或兴趣特长作品。'
            : '脑海想法很多但容易分散，先落笔完成一件具体小作品比光想更出彩。'
          : isSenior
            ? '既有抒怀雅兴又具沉静定力，适合读书写字、养花品茗或向晚辈讲讲家史阅历。'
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
      affectedDomain: isNurturing
        ? '活力释放与规则边界'
        : isYouth
          ? '体育体能与攻坚定力'
          : isSenior
            ? '舒展筋骨与平和守度'
            : '魄力攻坚与竞争突围',
      tone: pwrFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '白天精力旺盛且好奇爱动，安排充足户外放电并温柔守好安全边界最省心。'
        : isYouth
          ? pwrFav
            ? '劲头饱满又有韧性，适合在体育锻炼、竞赛训练或硬核学科难点上集中突破。'
            : '容易心急好胜而耗神，先通过跑步打球释放紧张感，再静心逐题推进。'
          : isSenior
            ? '精气神较足但切忌一时兴起劳累过猛，适度慢走太极、量力而行最护筋骨。'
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
      affectedDomain: isNurturing
        ? '日常起居与作息规律'
        : isYouth
          ? '学习积累与自律习惯'
          : isSenior
            ? '起居有常与居家康养'
            : '现实资源与责任兑现',
      tone: isKill ? (powerScore >= 0.15 ? 'catalyst' : 'tension') : isFavorablePair ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? label === '财滋七杀'
          ? '外界安排偏多时孩子更容易疲惫，照护者先看精气神再精简外出，比贪多更安稳。'
          : '规律的饮食滋养与温和生活仪式形成良性循环，孩子更容易吃香睡稳、稳步成长。'
        : isYouth
          ? label === '财滋七杀'
            ? '课外任务与练习叠加时易感吃力，先保住基础复习和充足睡眠，主动给安排做减法。'
            : '扎实的基础积累与良好自律习惯形成良性循环，稳步推进更容易看到成绩提升。'
          : isSenior
            ? label === '财滋七杀'
              ? '家中杂务与亲友走动偏多时容易劳神，先顾好自己精气神、适当推掉奔波最舒心。'
              : '规律的三餐起居与平和舒缓的生活习惯相得益彰，身心稳健安泰、越养越有精神。'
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
      affectedDomain: isNurturing
        ? '好奇玩乐与日常滋养'
        : isYouth
          ? '兴趣特长与知识积累'
          : isSenior
            ? '饮食怡情与舒心雅趣'
            : '创意变现与主动开拓',
      tone: favored ? 'flow' : 'tension',
      plainMeaning: isNurturing
        ? '孩子胃口、心情与好奇探索顺畅衔接，适合通过绘本共读与轻松玩耍自然滋养成长。'
        : isYouth
          ? favored
            ? '思维活跃与扎实积累顺畅衔接，适合把课外阅读与兴趣特长沉淀为看得见的进步。'
            : '想法活跃但容易分心贪玩，先把当天核心作业收尾再畅快投入兴趣爱好。'
          : isSenior
            ? '胃口心情与闲适雅趣相得益彰，适合约老友品茗散步、料理家常小菜，自在享受晚晴。'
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
      affectedDomain: isNurturing
        ? '小脾气与温和规则引导'
        : isYouth
          ? '个性表达与沟通分寸'
          : isSenior
            ? '心境平和与家人沟通'
            : '规则摩擦与表达分寸',
      tone: 'tension',
      plainMeaning: isNurturing
        ? '孩子好奇活跃、不太喜欢被生硬束缚，照护者用趣味游戏代替生硬催促更能顺畅配合。'
        : isYouth
          ? '内心有独立想法且不太喜被生硬说教，用平和有条理的方式和师长家人沟通更容易被理解。'
          : isSenior
            ? '偶与晚辈或亲友在生活习惯上有不同看法，多一份宽容笑谈、少较真争执最和睦。'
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
      affectedDomain: isNurturing
        ? '饮食睡眠与情绪舒缓'
        : isYouth
          ? '思虑调节与状态恢复'
          : isSenior
            ? '脾胃舒缓与清心安眠'
            : '思虑内耗与节拍恢复',
      tone: resFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '外界刺激偏多时容易胃口略降或入睡变慢，回归安静怀抱与熟悉轻音乐就能找回舒展感。'
        : isYouth
          ? '容易想得太多而觉得学不进去，先起身去操场走两圈或做一道简单题就能找回手感。'
          : isSenior
            ? '思虑略多时容易胃口偏淡或入睡变慢，多晒太阳听轻曲、少琢磨烦心事便能舒展开来。'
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
      affectedDomain: isNurturing
        ? '外部玩乐与安稳休养'
        : isYouth
          ? '外界分心与静心复习'
          : isSenior
            ? '繁杂走动与安稳静养'
            : '短期利益与长期根基',
      tone: resFav ? 'tension' : 'catalyst',
      plainMeaning: isNurturing
        ? '外界热闹活动增多时，留意别打乱孩子原本安稳的午睡与休息节律。'
        : isYouth
          ? '外界娱乐或杂项消息增多时，注意守好晚间静心自习与早睡节奏，别被碎片刷屏带偏。'
          : isSenior
            ? '外界人情往来或琐事增多时，留意别打乱原本舒适的午休与早睡规律，护好精力最要紧。'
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
      affectedDomain: isNurturing
        ? '照护分工与体力守护'
        : isYouth
          ? '同伴协作与时间分配'
          : isSenior
            ? '亲友往来与日常蓄余'
            : '协作分配与资源守护',
      tone: peerFav ? 'catalyst' : 'tension',
      plainMeaning: isNurturing
        ? '日常看护与家务琐事并存，家人间提前商量好轮休与照顾分工，避免照护者过度疲惫。'
        : isYouth
          ? '和同学结伴学习或社团活动时注意安排好各自时间，既享受互助又不耽误核心功课。'
          : isSenior
            ? '亲友往来与家庭日常开支宜从容有度，重在情谊舒心，大额事项与家人商量更稳妥。'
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
      affectedDomain: isNurturing
        ? '温和习惯与安心陪伴'
        : isYouth
          ? '自律积累与稳步进步'
          : isSenior
            ? '规律康养与家和安宁'
            : '口碑积累与稳步晋升',
      tone: favored ? 'flow' : 'catalyst',
      plainMeaning: isNurturing
        ? '按部就班守住固定吃睡与安睡仪式，孩子在熟悉温暖的照护中自然养出踏实好状态。'
        : isYouth
          ? '按部就班守住每日自习、运动与作息习惯，稳扎稳打便能收获师长认可与扎实进步。'
          : isSenior
            ? '顺着规律有序的晨练、清淡饮食与居家节律安养身心，阖家安宁且精气神日渐饱满。'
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
  minorSubStage?: RhythmMinorSubStageV52,
): BaZiPeriodDynamicsV35 {
  const voice = resolveAgeVoice(lifeStage, minorSubStage);
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
  const dm = bazi.dayMaster.stem;
  const dmElement = bazi.dayMaster.element;
  const pillarDomains = isNurturing
    ? NURTURING_PILLAR_DOMAINS
    : isYouth
      ? YOUTH_PILLAR_DOMAINS
      : isSenior
        ? SENIOR_PILLAR_DOMAINS
        : PILLAR_DOMAINS;
  const tenGodArchetype = isNurturing
    ? NURTURING_TEN_GOD_ARCHETYPE
    : isYouth
      ? YOUTH_TEN_GOD_ARCHETYPE
      : isSenior
        ? SENIOR_TEN_GOD_ARCHETYPE
        : TEN_GOD_ARCHETYPE;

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
    const combo = detectTenGodCombo(gA, gB, src, dmElement, balanceNeed, voice);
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

  const PILLAR_YOUTH_CLASH: Record<'year' | 'month' | 'day' | 'hour', { unfav: string; fav: string; neutral: string }> = {
    year: {
      unfav: '原本略显沉闷的学习环境出现松动，适合结识新同学或参加拓展视野的社团活动。',
      fav: '家庭安排或外界变动偏多，提前留好复习缓冲时间更能稳住节奏。',
      neutral: '周围环境与生活步调迎来小调整，顺势梳理每周作息即可。',
    },
    month: {
      unfav: '原本卡壳的学科难点出现突破口，适合换一套复习方法或整理错题本打开局面。',
      fav: '学业节奏与日常安排容易遇临时小变动，守好基础功课与夜间睡眠最稳妥。',
      neutral: '阶段学习重心迎来微调，主动聚焦核心科目比面面俱到更高效。',
    },
    day: {
      unfav: '积压的小情绪和压力容易释放，运动流汗或和好友畅聊后心情会豁然开朗。',
      fav: '与同学或家人相处容易因小事敏感，先缓口气把真实想法说清更能守住默契。',
      neutral: '个人习惯与同伴互动迎来新鲜变化，保持真诚开放的态度最舒心。',
    },
    hour: {
      unfav: '停滞的创意和兴趣灵感迎来松动，适合大胆尝试新特长或打磨作品。',
      fav: '课外兴趣安排偏多时易挤占休息时间，先把当天核心任务收尾再放松。',
      neutral: '表达方式与兴趣方向浮现新火花，趁势记录并付诸小练习很有收获。',
    },
  };

  const PILLAR_SENIOR_CLASH: Record<'year' | 'month' | 'day' | 'hour', { unfav: string; fav: string; neutral: string }> = {
    year: {
      unfav: '家族琐事的沉闷感自然松动，晴日多出门散步通风，身心更觉舒朗。',
      fav: '亲友走动或节气变动偏多，减少长途奔波、安心居家静养最为妥帖。',
      neutral: '家族往来与外部环境迎来温和变化，顺其自然从容应对即可。',
    },
    month: {
      unfav: '日常起居里的沉闷惯性松动，适合微调晨练路线或约老友茶叙换换心情。',
      fav: '生活节拍容易受外界杂事扰动，守好规律三餐与午后小憩最护底气。',
      neutral: '日常重心迎来舒缓调整，把时间多留给让自己开心的居家爱好。',
    },
    day: {
      unfav: '心头积攒的小郁结容易散开，和老伴家人温和聊聊或听听曲子心情更敞亮。',
      fav: '情绪与体能略显敏感，遇事少操心、放慢语速并早些歇息更能养神。',
      neutral: '个人起居与亲友相处添了新意，保持松弛平和的心态最自在。',
    },
    hour: {
      unfav: '闲暇雅兴迎来新火花，适合重拾书法园艺、读书笔记或陪伴儿孙玩乐。',
      fav: '晚间活动过多容易影响睡眠深度，傍晚提前静心泡脚最助安眠。',
      neutral: '晚晴生活与天伦互动有了新鲜节拍，顺势自在享受即可。',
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

  const PILLAR_YOUTH_EXTRA: Record<
    'year' | 'month' | 'day' | 'hour',
    { sixHarm: string; chuanHarm: string; punish: string }
  > = {
    year: {
      sixHarm: '师长与家人的支持温和顺畅，虚心请教容易收获点拨与拓展视野。',
      chuanHarm: '家人期待与个人节奏偶有小温差，心平气和说出自己的学习规划最省心。',
      punish: '外界小事偶有干扰，分清主次、专注当天核心任务即可放下多余紧张。',
    },
    month: {
      sixHarm: '学业推进与日常习惯顺手衔接，和同学结伴复习更容易稳步提升。',
      chuanHarm: '学科进度偶有小摩擦或理解偏差，及时对照课堂笔记核实最提效。',
      punish: '复习细节容易反复卡顿，先定清每晚完成标准再下笔比盲目刷题强。',
    },
    day: {
      sixHarm: '内心状态与同伴相处柔和默契，很适合组队学习或坦诚交流心事。',
      chuanHarm: '同学相处易生细微误会或攀比心理，少猜疑、真诚沟通能省去大半内耗。',
      punish: '容易因一次小测和自己较劲，去户外跑步打球放松一下很快就能恢复清晰。',
    },
    hour: {
      sixHarm: '兴趣特长与课外阅读顺畅呼应，适合把灵光一闪的想法沉淀为具体作品。',
      chuanHarm: '信息干扰偏多时容易专注力下滑，自习时收起手机、一次只专注一门功课更高效。',
      punish: '睡前思绪活跃或刷屏易拖慢入睡，提前收笔整理书桌能保证次日满格精力。',
    },
  };

  const PILLAR_SENIOR_EXTRA: Record<
    'year' | 'month' | 'day' | 'hour',
    { sixHarm: string; chuanHarm: string; punish: string }
  > = {
    year: {
      sixHarm: '家族亲友温情融洽，老友往来顺心如意，常有令人欣慰的暖意消息。',
      chuanHarm: '亲友家事观念偶有小温差，多一份豁达包容、不替晚辈过度操心最省神。',
      punish: '外界琐事偶有小反复，守住自己恬淡心境，少被杂音牵动情绪。',
    },
    month: {
      sixHarm: '居家作息与日常起居顺滑安稳，晨练、买菜与品茶节拍从容舒适。',
      chuanHarm: '换季温差或生活小事偶有不便，提前备好衣物并放慢节奏最安妥。',
      punish: '居家杂务不必事事亲力亲为，放慢脚步、分批打理比硬撑舒心得多。',
    },
    day: {
      sixHarm: '内心澄明安宁，与老伴、家人或老友喝茶闲聊最能滋养愉悦好心情。',
      chuanHarm: '心绪略显细腻敏感，温和表达需求、少在心里反复琢磨小事最养神。',
      punish: '偶有固执念头或睡意偏浅时，白天多晒太阳、慢走舒展最易恢复安眠。',
    },
    hour: {
      sixHarm: '天伦之乐与晚晴雅兴相得益彰，适合读书养花、练习笔墨或陪伴晚辈。',
      chuanHarm: '外界喧闹偏多时容易倦意抬头，回归清静书房品茶静听轻曲最惬意。',
      punish: '傍晚用眼或思虑过久易影响夜眠，早些放下手机、温水泡脚最助好眠。',
    },
  };

  const TRIPLE_ELEMENT_VOICE: Record<
    WuXing,
    {
      adultFav: string;
      adultUnfav: string;
      childFav: string;
      childUnfav: string;
      youthFav: string;
      youthUnfav: string;
      seniorFav: string;
      seniorUnfav: string;
    }
  > = {
    water: {
      adultFav: '水势清润流转，思路灵动透彻，适合顺势推进沟通梳理与深度方案沉淀。',
      adultUnfav: '水气骤盛易令思绪泛散或情绪起伏，先收敛支线、用清单定住当天主线。',
      childFav: '水润之气温和舒展，利于清凉补水与夜间安稳深眠。',
      childUnfav: '水湿寒凉偏重时留意早晚保暖与饮食温润，减少着凉奔波。',
      youthFav: '思维清润通透，适合梳理逻辑框架、整理错题笔记与深度课外阅读。',
      youthUnfav: '思绪易泛散起伏，自习时收起碎片消息、按清单逐科推进更稳。',
      seniorFav: '水润清宁之气滋养心神，适合居家静读、品茗安眠与温和补水。',
      seniorUnfav: '寒湿偏重时留意关节保暖与温热饮食，减少雨雪天外出奔波。',
    },
    wood: {
      adultFav: '木气生发舒畅，行动力与新意同步抬头，适合开启筹备已久的新尝试。',
      adultUnfav: '木气过旺易生急躁冒进或多线程过载，主动减噪并按优先级逐项推进。',
      childFav: '生发之气明朗舒展，上午适合温和户外见光与轻松活动。',
      childUnfav: '白天精力偏旺易兴奋难收心，傍晚提前静心降噪助眠更踏实。',
      youthFav: '生发之气明朗向上，适合开展体育锻炼、攻克新知识点与参加社团活动。',
      youthUnfav: '精力偏旺易急躁贪多，先完成核心功课再排课外活动，守住早睡底线。',
      seniorFav: '春木舒展之气利筋骨通畅，晴朗上午适合公园慢步、养花怡情。',
      seniorUnfav: '肝气略旺易生急躁，遇事放缓呼吸、听曲静坐更能涵养平和心气。',
    },
    fire: {
      adultFav: '火势明朗热忱，表达感染力与曝光度走高，适合主动亮相与推动共识。',
      adultUnfav: '火燥惯性骤增易引发急迫与情绪升温，务必主动降温留白、重要决定隔夜再定。',
      childFav: '暖意洋溢舒朗，白天亲子互动欢欣活跃，注意适时补水歇息。',
      childUnfav: '炎燥之气偏重易令孩子烦躁夜醒，保持居室通风清凉与柔和光线。',
      youthFav: '表达热忱与自信走高，适合课堂发言、作品汇报与兴趣社团展示。',
      youthUnfav: '情绪易偏急偏热，学习间隙多喝水、睡前远离强光屏幕更助安眠。',
      seniorFav: '暖意融融气色佳，适合亲友团聚茶叙、晒晒冬日暖阳享受天伦之乐。',
      seniorUnfav: '炎燥易扰心神睡眠，饮食宜清淡润燥、午后小憩避开正午酷热。',
    },
    metal: {
      adultFav: '金气清肃利落，判断力与收尾效率明显提升，适合果断定调与梳理成果。',
      adultUnfav: '金气过刚易显苛责紧绷，沟通多留余地、别在细枝末节上过度较真。',
      childFav: '清朗有序之气利于巩固固定吃睡节律与生活小习惯。',
      childUnfav: '氛围偏紧时照护者放柔语气，避免对孩子的小失误过度催促。',
      youthFav: '思路利落条理清晰，适合查漏补缺、梳理知识体系与养成自律习惯。',
      youthUnfav: '自我要求易偏紧绷，遇分歧多换位思考、给自己留出放松喘息空间。',
      seniorFav: '秋金清朗有序，适合梳理居家物件、坚持规律晨练与清爽起居。',
      seniorUnfav: '肃燥之气易令情绪偏硬，多喝温水润喉、遇家常小事笑谈化解更舒心。',
    },
    earth: {
      adultFav: '土气厚实沉稳，承接力与耐心同步增强，适合夯实底座与稳步交付。',
      adultUnfav: '土重易生迟滞与顾虑偏多，先挑最小一步动手破冰比原地观望更省力。',
      childFav: '厚土安养之气最利吃香睡稳，守好熟悉的日常起居节律即可。',
      childUnfav: '饮食起居宜清淡舒缓，减少生冷积食与过度奔波消耗。',
      youthFav: '耐心与定力同步走强，适合沉下心夯实课本基本功与长线积累。',
      youthUnfav: '节奏略显拖沓顾虑偏多，先从最简单的一小步着手就能快速找回状态。',
      seniorFav: '厚土载物之气最利颐养身心，三餐温润、起居安稳便觉浑身舒泰。',
      seniorUnfav: '湿滞偏重时饮食宜清淡易消化，饭后慢走舒展胜过久坐闷思。',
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
          : isYouth
            ? hitTone === 'tension'
              ? (YOUTH_STEM_COMBINE_UNFAV_TONE[comb.label] ?? comb.unfavTone)
              : (YOUTH_STEM_COMBINE_TONE[comb.label] ?? comb.tone)
            : isSenior
              ? hitTone === 'tension'
                ? (SENIOR_STEM_COMBINE_UNFAV_TONE[comb.label] ?? comb.unfavTone)
                : (SENIOR_STEM_COMBINE_TONE[comb.label] ?? comb.tone)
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

  const pillarClashMap = isNurturing
    ? PILLAR_NURTURING_CLASH
    : isYouth
      ? PILLAR_YOUTH_CLASH
      : isSenior
        ? PILLAR_SENIOR_CLASH
        : PILLAR_ADULT_CLASH;
  const pillarExtraMap = isNurturing
    ? PILLAR_NURTURING_EXTRA
    : isYouth
      ? PILLAR_YOUTH_EXTRA
      : isSenior
        ? PILLAR_SENIOR_EXTRA
        : PILLAR_ADULT_EXTRA;
  const pickTripleVoice = (el: WuXing, isUnfav: boolean): string => {
    const v = TRIPLE_ELEMENT_VOICE[el];
    if (isNurturing) return isUnfav ? v.childUnfav : v.childFav;
    if (isYouth) return isUnfav ? v.youthUnfav : v.youthFav;
    if (isSenior) return isUnfav ? v.seniorUnfav : v.seniorFav;
    return isUnfav ? v.adultUnfav : v.adultFav;
  };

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
        affectedDomain: isNurturing
          ? '起居安稳与节律过渡'
          : isYouth
            ? '学习节奏与心态调适'
            : isSenior
              ? '起居康养与心境舒缓'
              : '深层结构磨合与校准',
        tone: 'tension',
        plainMeaning: isNurturing
          ? sx.childMeaning
          : isYouth
            ? sx.youthMeaning
            : isSenior
              ? sx.seniorMeaning
              : sx.adultMeaning,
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
        const clashVoice = pillarClashMap[np.pillarKey];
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
        const extraVoice = pillarExtraMap[np.pillarKey];
        const sixHarmTone: BaZiInteractionHit['tone'] = isHarmUnfav
          ? 'tension'
          : isHarmFav
            ? 'flow'
            : 'catalyst';
        const sixHarmMeaning = isHarmUnfav
          ? isNurturing
            ? `牵动${np.pillarCn}合化${sixHarm.elementCn}偏重，保持饮食清淡与作息松弛即可。`
            : isYouth
              ? `牵动${np.pillarCn}合化${sixHarm.elementCn}偏重，梳理学习主次、避免杂念分散即可。`
              : isSenior
                ? `牵动${np.pillarCn}合化${sixHarm.elementCn}偏重，饮食清淡温润、日常起居放缓一步最舒心。`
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
        const extraVoice = pillarExtraMap[np.pillarKey];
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
        const extraVoice = pillarExtraMap[np.pillarKey];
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
      const plainMeaning = `三会成${grp.label}，${pickTripleVoice(grp.element, isUnfav)}`;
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

      if (combined.size === 3) {
        const plainMeaning = `三支齐聚成${grp.label}，${pickTripleVoice(grp.element, isUnfav)}`;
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
        const plainMeaning = `${pairStr}半合牵动${grp.elementCn}气，${pickTripleVoice(grp.element, isUnfav)}`;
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
      : isYouth
        ? `此时尤为关键的是「${topHits[0].label}」——触动你的${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
        : isSenior
          ? `此时尤为关键的是「${topHits[0].label}」——牵动${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
          : `此时尤为关键的是「${topHits[0].label}」——直接触动你的${topHits[0].affectedDomain}：${topHits[0].plainMeaning}`
    : isNurturing
      ? `此阶段岁运与原局各柱气机平稳衔接，顺着${lySpec.keyword}的温和节奏守护日常吃睡即可。`
      : isYouth
        ? `此阶段岁运与原局各柱气机平稳衔接，顺着${lySpec.keyword}的清晰节奏稳步推进学习与运动即可。`
        : isSenior
          ? `此阶段岁运与原局各柱气机平稳衔接，顺着${lySpec.keyword}的从容步调安享康养日常即可。`
          : `此阶段岁运与原局各柱气机平稳衔接，重点在于把${lySpec.keyword}落到实处。`;

  const secondHitClause = topHits[1]
    ? isNurturing
      ? `同时叠加「${topHits[1].label}」，提醒照护者在${topHits[1].affectedDomain}上多留一份温和留意。`
      : isYouth
        ? `同时叠加「${topHits[1].label}」，进一步提示你在${topHits[1].affectedDomain}上保持清晰节奏。`
        : isSenior
          ? `同时叠加「${topHits[1].label}」，提醒在${topHits[1].affectedDomain}上多留一份从容与照拂。`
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
