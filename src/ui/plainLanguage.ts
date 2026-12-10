import type {
  BalanceNeedProfile,
  CosmosSnapshot,
  FocusDomainId,
  LifeFireSignatureV3,
  NatalDimensionId,
  NatalEnergyDimensionV4,
  PersonalNatalProfileV4,
  PhysicalAstroPayload,
  RhythmWindowV3,
  WuXing,
} from '../../types/cosmos.schema';

export type ViewMode = 'simple' | 'pro';
export const VIEW_MODE_STORAGE_KEY = 'qkxq_view_mode_v1';

const YEAR_MS = 365.2425 * 86_400_000;

export function loadStoredViewMode(): ViewMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage?.getItem(VIEW_MODE_STORAGE_KEY);
    if (raw === 'simple' || raw === 'pro') return raw;
    return null;
  } catch {
    return null;
  }
}

export function saveStoredViewMode(mode: ViewMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage?.setItem(VIEW_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

/**
 * Returns true when the person's chronological age at referenceUtcIso is under 12 years
 * (newborns, infants, toddlers, children) so Simple Mode Act 2 switches to nurturing growth copy
 * rather than adult career/finance/romance advice.
 */
export function isInfantOrChildAtReference(
  birthUtcIso: string,
  referenceUtcIso?: string,
): boolean {
  const birthMs = Date.parse(birthUtcIso);
  const refMs = referenceUtcIso ? Date.parse(referenceUtcIso) : Date.now();
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs)) return false;
  const ageYears = (refMs - birthMs) / YEAR_MS;
  return ageYears < 12;
}

/**
 * Returns true when the person is an infant (< 1 year old) at referenceUtcIso so
 * nurturing cards tailor sensory & soothing cues specifically to infants (0–12 months).
 */
export function isInfantUnderOneYear(
  birthUtcIso: string,
  referenceUtcIso?: string,
): boolean {
  const birthMs = Date.parse(birthUtcIso);
  const refMs = referenceUtcIso ? Date.parse(referenceUtcIso) : Date.now();
  if (!Number.isFinite(birthMs) || !Number.isFinite(refMs)) return false;
  const ageYears = (refMs - birthMs) / YEAR_MS;
  return ageYears < 1;
}

/**
 * Final Simple-Mode taboo & archaic-phrase scrubber:
 * guarantees literally ZERO occurrences of 「死」 or archaic words like 「深睡蓄液」 anywhere in Simple Mode.
 */
export function scrubTabooWordsForSimple(text: string): string {
  return text
    .replace(/深睡蓄液/g, '深度好眠')
    .replace(/死磕面子/g, '硬撑面子')
    .replace(/死磕/g, '深耕')
    .replace(/一潭死水/g, '沉闷乏味')
    .replace(/锁死在/g, '聚焦在')
    .replace(/锁死/g, '锁定')
    .replace(/死板苛刻/g, '僵化苛刻')
    .replace(/不死板/g, '不僵化')
    .replace(/死板/g, '僵化')
    .replace(/定死/g, '固定')
    .replace(/偏财当令\s*[·・]\s*死/g, '休整蓄能期')
    .replace(/长生(?:病|死|墓|绝)位/g, '休整蓄能期')
    .replace(/十二长生[「『]?(?:病|死|墓|绝)[」』]?/g, '休整蓄能期')
    .replace(/死/g, '静');
}

const DAY_MASTER_PLAIN_TAG: Readonly<Record<string, string>> = {
  甲: '有主见敢开路',
  乙: '柔韧善变通',
  丙: '热烈自带光芒',
  丁: '细腻洞察深',
  戊: '沉稳扛得住',
  己: '细心重实干',
  庚: '果断讲原则',
  辛: '外柔内刚重质感',
  壬: '视野广点子多',
  癸: '共情强思绪活',
};

const DAY_MASTER_PLAIN_CORE: Readonly<Record<string, string>> = {
  甲: '骨子里有股向上闯的韧劲，认准方向就不轻易回头',
  乙: '看起来温和好相处，遇到难题其实极有弹性与巧劲',
  丙: '自带热忱与感染力，擅长把气氛和节奏一起带起来',
  丁: '安静里藏着锐利洞察，总能一眼看出事情真正的关键',
  戊: '稳重可靠有担当，关键时刻往往是最能托底的那个人',
  己: '心思细腻且讲求务实，擅长把零散的事慢慢理顺落地',
  庚: '行事干脆利落有原则，越是复杂局面越敢当机立断',
  辛: '外柔内刚且审美挑剔，越经过沉淀越显出后劲与质感',
  壬: '思维开阔点子密集，不喜被条框束缚、擅长破界突围',
  癸: '感知细腻且善解人意，常能在无声处化解棘手难题',
};

const DAY_MASTER_CHILD_CORE: Readonly<Record<string, string>> = {
  甲: '天性自带一股向上成长的劲头，对新事物有主见、喜欢自己动手尝试',
  乙: '性格温和灵敏、适应力很强，在温柔鼓励的氛围里最容易舒展开来',
  丙: '天生明朗热情有活力，喜欢和人互动、也很容易把周围气氛带暖',
  丁: '小小年纪就观察细致、专注力强，安静探索时往往藏着惊喜领悟',
  戊: '底气沉稳有安全感，做事不慌不忙，规律的生活节奏最养出好状态',
  己: '心思柔软又踏实，喜欢把熟悉的小日常打理得井井有条',
  庚: '天性干脆利落有分寸，表达直接、喜欢清晰明确的规则与回应',
  辛: '感官细腻且审美敏锐，对周围环境舒适度与温柔陪伴格外有感应',
  壬: '好奇心旺盛、脑瓜转得快，喜欢新鲜体验和自由宽敞的探索空间',
  癸: '感知温柔细腻、共情力很强，在安静舒心的港湾里成长最有后劲',
};

const ELEMENT_PACE_TAG: Readonly<Record<WuXing, { calm: string; dynamic: string }>> = {
  wood: { calm: '稳步生长有耐力', dynamic: '行动力强敢突破' },
  fire: { calm: '外热内明有主心骨', dynamic: '节奏鲜明爆发力强' },
  earth: { calm: '越沉淀越有后劲', dynamic: '扛压务实能稳盘' },
  metal: { calm: '分寸清晰不拖泥', dynamic: '锋芒利落效率高' },
  water: { calm: '思维灵动善应变', dynamic: '直觉敏锐懂转弯' },
};

const DIM_PLAIN_TAG: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '对价值回报敏感',
  vitality: '体能续航底气足',
  emotion: '重真心讲默契',
  logic: '思考清晰有条理',
  talent: '创意表达有亮点',
  career: '扛事稳健能担当',
  social: '自带靠谱人脉缘',
  resilience: '抗压复原能力强',
};

const DIM_CHILD_TAG: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '专注踏实爱积累',
  vitality: '活力充沛底子好',
  emotion: '感情细腻重陪伴',
  logic: '爱观察脑瓜灵活',
  talent: '好奇心与创造力足',
  career: '小小主见有条理',
  social: '亲和大方惹人爱',
  resilience: '适应力强好安抚',
};

const DIM_PLAIN_TITLE: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '财富与回报',
  vitality: '精力与体能',
  emotion: '感情与亲密',
  logic: '思考与判断',
  talent: '灵感与表达',
  career: '事业与突破',
  social: '人脉与协作',
  resilience: '抗压与回血',
};

const DIM_CHILD_TITLE: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '专注与好习惯',
  vitality: '睡眠与体能底子',
  emotion: '安全感与亲子陪伴',
  logic: '观察力与好奇心',
  talent: '天资潜能与表达',
  career: '成长节奏与小自律',
  social: '亲和力与小伙伴缘',
  resilience: '情绪安抚与适应力',
};

const DIM_PLAIN_ARENA_SHORT: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '稳健攒资源',
  vitality: '精力续航强',
  emotion: '重真心默契',
  logic: '把事想透彻',
  talent: '靠作品出圈',
  career: '扛重担拿结果',
  social: '链接靠谱伙伴',
  resilience: '逆风能稳住',
};

const DIM_CHILD_ARENA_SHORT: Readonly<Record<NatalDimensionId, string>> = {
  wealth: '踏实专注',
  vitality: '活力充沛',
  emotion: '温暖贴心',
  logic: '善于观察',
  talent: '好奇爱表达',
  career: '有小主见',
  social: '亲和大方',
  resilience: '心态舒展',
};

const FOCUS_DOMAIN_PLAIN: Readonly<Record<FocusDomainId, string>> = {
  career: '工作与事业节奏',
  wealth: '财务与资源回报',
  relationships: '感情与人际协作',
  wellbeing: '精力与身心作息',
  space_mobility: '出行与环境变动',
  mindset_breakthrough: '思考与思路破局',
};

const NURTURING_FOCUS_DOMAIN_PLAIN: Readonly<Record<FocusDomainId, string>> = {
  career: '成长启蒙与照护节奏',
  wealth: '喂养规律与生活照料',
  relationships: '亲子互动与安全感',
  wellbeing: '睡眠作息与体能养护',
  space_mobility: '居家环境与外出作息',
  mindset_breakthrough: '感官探索与认知发育',
};

const YOUTH_FOCUS_DOMAIN_PLAIN: Readonly<Record<FocusDomainId, string>> = {
  career: '学业目标与成长主线',
  wealth: '学习效率与知识积累',
  relationships: '同伴相处与亲子沟通',
  wellbeing: '作息精力与体育运动',
  space_mobility: '课外拓展与视野成长',
  mindset_breakthrough: '思维突破与兴趣特长',
};

const SENIOR_FOCUS_DOMAIN_PLAIN: Readonly<Record<FocusDomainId, string>> = {
  career: '晚年雅兴与生活重心',
  wealth: '颐养保障与从容积蓄',
  relationships: '天伦亲情与老友茶叙',
  wellbeing: '康养作息与身心舒缓',
  space_mobility: '居家安顿与短途漫游',
  mindset_breakthrough: '阅历沉淀与怡情雅趣',
};

const SOLAR_TERM_SEASON: Readonly<Record<string, string>> = {
  立春: '初春',
  雨水: '早春',
  惊蛰: '仲春',
  春分: '仲春',
  清明: '暮春',
  谷雨: '暮春',
  立夏: '初夏',
  小满: '初夏',
  芒种: '盛夏',
  夏至: '盛夏',
  小暑: '盛夏',
  大暑: '盛夏',
  立秋: '初秋',
  处暑: '初秋',
  白露: '仲秋',
  秋分: '仲秋',
  寒露: '深秋',
  霜降: '深秋',
  立冬: '初冬',
  小雪: '初冬',
  大雪: '严冬',
  冬至: '严冬',
  小寒: '严冬',
  大寒: '严冬',
};

/**
 * Full-pair replacements run BEFORE single-term replacements so archetypes like
 * 「食伤生财 · 作品变现」 or 「杀印相生 · 越压越稳」 NEVER produce duplicate halves.
 */
const PATTERN_JARGON_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/食伤生财\s*[·・]\s*作品变现/g, '创意输出 · 作品变现'],
  [/杀印相生\s*[·・]\s*越压越稳/g, '压力转化 · 越压越稳'],
  [/食神制杀\s*[·・]\s*巧破硬局/g, '巧解难题 · 破局突围'],
  [/伤官配印\s*[·・]\s*专家立身/g, '专业出圈 · 实力立身'],
  [/财官相生\s*[·・]\s*平台借势/g, '资源兑现 · 平台借势'],
  [/比劫夺财\s*[·・]\s*明账守成/g, '合作共赢 · 明账守界'],
  [/财多身弱\s*[·・]\s*借台承财/g, '轻装上阵 · 借台放大'],
  [/正财得根\s*[·・]\s*复利滚雪球/g, '稳健积累 · 复利增长'],
  [/偏财入库\s*[·・]\s*机会配置/g, '善抓机会 · 稳健配置'],
  [/偏财敏锐\s*[·・]\s*跨界创收/g, '跨界敏锐 · 多元创收'],
  [/魁钺辅弼\s*[·・]\s*贵人相携/g, '自带人缘 · 贵人相携'],
  [/杀印相生/g, '压力转化'],
  [/食神制杀/g, '巧解难题'],
  [/伤官配印/g, '专业出圈'],
  [/财官相生/g, '资源兑现'],
  [/伤官见官/g, '独立不喜受限'],
  [/官杀混杂/g, '容易多线分心'],
  [/比劫夺财/g, '守好利益边界'],
  [/财多身弱/g, '借台放大回报'],
  [/食伤生财/g, '创意变现'],
  [/正财得根/g, '稳健复利'],
  [/偏财入库/g, '善抓机会'],
  [/偏财敏锐/g, '跨界敏锐'],
  [/魁钺辅弼/g, '自带人缘'],
  [/枭神夺食/g, '防想太多内耗'],
  [/阳刃逢冲/g, '防一时冲动'],
  [/[（(]?(?:正官|七杀|正财|偏财|食神|伤官|正印|偏印|比肩|劫财)格[）)]?/g, ''],
  [/\[物理观测\]|\[符号隐喻\]|\[行动参考\]/g, ''],
];

/**
 * Replaces classical/technical terms in short tags & archetypes with clean everyday Chinese
 * and deduplicates overlapping halves separated by `·`.
 */
export function sanitizePlainArchetype(raw: string): string {
  let out = raw;
  for (const [re, rep] of PATTERN_JARGON_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  out = scrubTabooWordsForSimple(out)
    .replace(/\s*[·・]\s*流通\s*\d+%/g, '')
    .replace(/流通\s*\d+%/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[·・\s]+|[·・\s]+$/g, '')
    .trim();

  const parts = out
    .split(/\s*[·・]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 2 && (parts[0] === parts[1] || parts[0]!.includes(parts[1]!) || parts[1]!.includes(parts[0]!))) {
    return parts[0]!.length >= parts[1]!.length ? parts[0]! : parts[1]!;
  }
  return parts.join(' · ');
}

export interface PlainLifeFirePortrait {
  subtitle: string;
  traitTags: [string, string, string];
  shortPortrait: string;
}

/**
 * Generates a warm, zero-jargon everyday personality card (34–56 chars portrait + 3 plain trait tags)
 * strictly grounded in the V5.0 engine's real Day Master, WuXing flow/clash, and top natal strengths.
 */
export function buildPlainLifeFirePortrait(
  snapshot: CosmosSnapshot,
  lifeFire: LifeFireSignatureV3,
  natalProfile: PersonalNatalProfileV4,
  options?: { isNurturing?: boolean },
): PlainLifeFirePortrait {
  const isNurturing = Boolean(options?.isNurturing);
  const dmStem = snapshot.layer2.bazi.dayMaster.stem;
  const tag1 = DAY_MASTER_PLAIN_TAG[dmStem] ?? '外柔内刚重质感';
  const paceTable = ELEMENT_PACE_TAG[lifeFire.dominantElement];
  const tag2 = lifeFire.clashScore > lifeFire.flowScore + 0.08 ? paceTable.dynamic : paceTable.calm;

  const top1Id = natalProfile.topStrengthIds[0] ?? 'logic';
  const top2Id = natalProfile.topStrengthIds[1] ?? 'career';
  const tag3 = isNurturing
    ? DIM_CHILD_TAG[top1Id] ?? '爱观察脑瓜灵活'
    : DIM_PLAIN_TAG[top1Id] ?? '思考清晰有条理';

  if (isNurturing) {
    const childCore =
      DAY_MASTER_CHILD_CORE[dmStem] ?? '感官细腻且好奇心强，在温柔规律的陪伴里最容易舒展成长';
    const c1 = DIM_CHILD_ARENA_SHORT[top1Id] ?? '善于观察';
    const c2 = DIM_CHILD_ARENA_SHORT[top2Id] ?? '活力充沛';
    let shortPortrait = `${childCore}，天生自带「${c1}」与「${c2}」潜质。`;
    if (shortPortrait.length > 56) {
      shortPortrait = `${childCore}，自带${c1}与${c2}潜质。`;
    }
    return {
      subtitle: `${tag1} · ${tag2}`,
      traitTags: [tag1, tag2, tag3],
      shortPortrait: scrubTabooWordsForSimple(shortPortrait),
    };
  }

  const coreClause = DAY_MASTER_PLAIN_CORE[dmStem] ?? '外柔内刚且有主心骨，越经过沉淀越显出后劲';
  const a1 = DIM_PLAIN_ARENA_SHORT[top1Id] ?? '思考通透';
  const a2 = DIM_PLAIN_ARENA_SHORT[top2Id] ?? '稳步拿结果';

  const isBalanced = lifeFire.flowScore >= lifeFire.clashScore;
  const tailClause = isBalanced
    ? `自带「${a1}」与「${a2}」双优势，顺着自己节奏走最出彩。`
    : `擅长「${a1}」与「${a2}」，遇到变化反而能激发出潜能。`;

  let shortPortrait = `${coreClause}；${tailClause}`;
  if (shortPortrait.length > 56) {
    shortPortrait = `${coreClause}，擅长${a1}与${a2}。`;
  }
  if (shortPortrait.length < 34) {
    shortPortrait = `${coreClause}；自带${a1}与${a2}优势，找准节奏越走越顺。`;
  }

  return {
    subtitle: `${tag1} · ${tag2}`,
    traitTags: [tag1, tag2, tag3],
    shortPortrait: scrubTabooWordsForSimple(shortPortrait),
  };
}

/**
 * Nurturing parent-facing templates for newborns / infants / children (< 12 yrs) in Simple Mode Act 2.
 * Zero adult career/investment/romance vocabulary; grounded in each dimension's real score tier.
 */
function buildNurturingNatalCardCopy(
  dim: NatalEnergyDimensionV4,
  isUnderOne = false,
): {
  titleCn: string;
  archetype: string;
  summary: string;
  leverage: string;
  watch: string;
} {
  const high = dim.score >= 76;
  const map: Record<
    NatalDimensionId,
    { archetype: string; summary: string; leverage: string; watch: string }
  > = {
    wealth: {
      archetype: high ? '踏实专注 · 爱攒小成就' : '好奇灵动 · 慢慢养习惯',
      summary: isUnderOne
        ? '对熟悉的声音、光影与吃睡小规律很有感应，稳稳的日常节奏最能养出专注定力。'
        : high
          ? '对喜欢的小玩具和日常小任务很有耐心，容易在点滴积累里获得满满成就感。'
          : '注意力容易被新鲜事物吸引，用趣味小目标引导比催促更容易培养定力。',
      leverage: isUnderOne
        ? '保持规律喂养、拍嗝安抚与清醒期趴卧互动，用稳定熟悉的照护流程建立踏实感。'
        : '日常把收拾玩具、绘本阅读等小事拆成简单有趣的小步骤，完成后及时给具体表扬。',
      watch: isUnderOne
        ? '避免在宝宝清醒期同时堆叠过多声光玩具，安静留白反而更保护专注萌芽。'
        : '避免一次摆出太多玩具或安排过多早教任务，留白空间反而更护住专注力。',
    },
    vitality: {
      archetype: high ? '底盘稳健 · 活力充沛' : '灵敏细腻 · 重稳作息',
      summary: high
        ? '体能与恢复节奏底子不错，只要白天有适度活动、夜间作息平稳，全天都很有精神。'
        : '对环境温度、光线噪音与作息变化较为敏感，规律的吃睡节奏就是最好的保护伞。',
      leverage: '固定每天的午睡、晚睡前安抚流程和温和户外晒太阳时间，顺着自然困倦信号照护。',
      watch: '傍晚尽量减少强光屏幕和过度逗玩刺激，防止玩得太兴奋反而难以安稳入睡。',
    },
    emotion: {
      archetype: high ? '温暖贴心 · 重亲子回应' : '心思细腻 · 需要安全港',
      summary: '非常在意身边照护者的语气温柔与稳定回应，被及时抱抱和认真倾听时最有安全感。',
      leverage: '日常多用温和眼神、轻柔拥抱和清晰表达回应宝宝情绪，帮孩子建立稳稳的信任底色。',
      watch: '大人疲惫时避免把焦急语气带入哄睡或喂养场景，先稳住大人呼吸孩子会立刻安稳下来。',
    },
    logic: {
      archetype: high ? '脑瓜灵活 · 爱观察规律' : '直觉敏锐 · 边玩边领悟',
      summary: '喜欢盯着细节反复观察、通过动手摆弄和听声音去认识世界，好奇心非常珍贵。',
      leverage: isUnderOne
        ? '多陪宝宝做黑白卡注视、听轻柔摇铃与观察柔和光影，顺着小眼神回应每一次好奇。'
        : '多陪宝宝看绘本、玩积木或观察自然里的花草光影，顺着兴趣耐心回答每一个小好奇。',
      watch: isUnderOne
        ? '追视与互动每次几分钟即可，看到宝宝转头或打哈欠就及时停下休息。'
        : '不要急着给标准答案或替孩子包办动手环节，多留几秒自己摸索的快乐空间。',
    },
    talent: {
      archetype: high ? '表现力强 · 灵感丰富' : '慢热沉潜 · 越养越灵光',
      summary: '自带鲜明的感知与表达潜质，在轻松自由、不被催促的玩耍里最容易冒出小惊喜。',
      leverage: isUnderOne
        ? '多用黑白卡注视、听觉安抚、轻柔抚触与温和哼唱互动，顺着宝宝天性自然启蒙。'
        : '多提供涂鸦、音乐律动、角色扮演或故事互动等轻松表达出口，顺着天性自然滋养。',
      watch: '切忌过早拿同龄孩子做横向比较，尊重孩子自己的成长时间表才是最好的启蒙。',
    },
    career: {
      archetype: high ? '有小主见 · 爱自己尝试' : '温和舒展 · 循序渐进',
      summary: '慢慢长大后会展现出自己的节奏与主意，喜欢在清楚的边界里尝试自己完成小事。',
      leverage: isUnderOne
        ? '顺着宝宝当下清醒、饥饿与困倦的自然信号稳住作息节拍，就是最好的早期节奏培养。'
        : '给孩子适度的“二选一”小决定权（如选哪本绘本、穿哪件衣服），温和培养自律与自信。',
      watch: '别用过于僵化的时间表硬推节奏，在稳住大框架的同时留一点灵活弹性。',
    },
    social: {
      archetype: high ? '亲和大方 · 易获人喜爱' : '慢热精选 · 熟了更放得开',
      summary: high
        ? '眼神和互动很有感染力，熟悉环境后很愿意和家人及同龄小伙伴热情互动。'
        : '到陌生场合需要先观察一会儿才慢慢热身，这是很正常的自我保护与慢热气质。',
      leverage: isUnderOne
        ? '多和主要照护者面对面微笑对话、轻声回应咿呀发声，帮宝宝建立温暖的人际初印象。'
        : '先从熟悉亲友和 1–2 个性格温和的小玩伴开始轻松互动，让社交成为开心体验。',
      watch: '不要在人多场合勉强孩子立刻打招呼或表演，允许孩子先在怀里观察适应。',
    },
    resilience: {
      archetype: high ? '心态舒展 · 恢复很快' : '感知细腻 · 需要轻安抚',
      summary: '情绪有小起伏时，只要换个安静舒适的角落、给一点熟悉的小安抚，就能很快重新展颜。',
      leverage: '备好孩子最熟悉的安抚物或轻音乐，遇到哭闹或换环境时用固定节奏温柔过渡。',
      watch: '别在孩子又困又饿时测试新环境或临时改变行程，守住精力底线就能减少大半小情绪。',
    },
  };

  const picked = map[dim.id];
  return {
    titleCn: DIM_CHILD_TITLE[dim.id] ?? dim.titleCn,
    archetype: scrubTabooWordsForSimple(picked.archetype),
    summary: scrubTabooWordsForSimple(picked.summary),
    leverage: scrubTabooWordsForSimple(picked.leverage),
    watch: scrubTabooWordsForSimple(picked.watch),
  };
}

/**
 * Strips astrology/BaZi/ZiWei technical clauses from a natal dimension's readout & advice
 * so everyday readers see crisp, direct character & actionable guidance right on the card front.
 */
export function toPlainNatalCardCopy(
  dim: NatalEnergyDimensionV4,
  _profile: PersonalNatalProfileV4,
  options?: { isNurturing?: boolean; isUnderOne?: boolean },
): {
  titleCn: string;
  archetype: string;
  summary: string;
  leverage: string;
  watch: string;
} {
  if (options?.isNurturing) {
    return buildNurturingNatalCardCopy(dim, Boolean(options.isUnderOne));
  }

  const cleanCommon = (text: string): string => {
    let s = text;
    for (const [re, rep] of PATTERN_JARGON_REPLACEMENTS) {
      s = s.replace(re, rep);
    }
    s = s
      .replace(/（?本项仅作传统节律与精力自查参考，非医疗评估）?。?/g, '')
      .replace(/（?月柱[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]）?/g, '')
      .replace(/（?日支[子丑寅卯辰巳午未申酉戌亥][^）]*）?/g, '')
      .replace(/；?配合时柱「[^」]*」落点，/g, '；')
      .replace(/，?叠加本命最强星体共振「[^」]*」/g, '')
      .replace(/，?以「[^」]*」为事业底盘/g, '')
      .replace(/，?顺应「喜[^」]*调候」/g, '，')
      .replace(/顺应本命「[^」]*」方向调理日常节律：/g, '日常恢复精力的小窍门：')
      .replace(/你的专属回血配方：围绕「[^」]*」优先安排/g, '最适合你的充电方式：优先安排')
      .replace(/；同时顺应月亮[^\s，；。—]*——/g, '；平时记得你')
      .replace(/金星落[^\s，；。]*配月亮[^\s，；。]*：/g, '')
      .replace(/紧扣官禄宫「[^」]*」[（(]([^）)]*)[）)]，土星落第\d+宫提示/g, '聚焦「$1」方向，')
      .replace(/配合(?:紫微)?官禄(?:宫)?「[^」]*」[（(]([^）)]*)[）)]，/g, '结合「$1」方向，')
      .replace(/官禄宫「[^」]*」带化忌且土星落第\d+宫，推进「[^」]*」主线时/g, '推进重要目标时')
      .replace(/本命日土硬相位叠加「[^」]*」格局，/g, '在事业起步与攻坚期，')
      .replace(/「[^」]*」配(?:官禄「[^」]*」|土星落第\d+宫，?)/g, '你')
      .replace(/对外展示「[^」]*」成果/g, '对外展示阶段成果')
      .replace(/福德宫「[^」]*」带化忌提示/g, '你')
      .replace(/原局见「[^」]*」叠加夫妻宫「[^」]*」，/g, '在亲密关系里，')
      .replace(/原局日支逢冲、夫妻宫化忌或月亮带硬相位，/g, '')
      .replace(/夫妻宫坐「[^」]*」配月亮[^\s，；。]*，/g, '在亲密关系里，')
      .replace(/月亮[^\s，；。]*配(?:福德宫「[^」]*」|日支「[^」]*」|「[^」]*」)，?/g, '你')
      .replace(/比劫气盛配上升「[^」]*」，/g, '')
      .replace(/原局带地支相冲且上升「[^」]*」，/g, '')
      .replace(/上升「[^」]*」配迁移宫「[^」]*」，/g, '你')
      .replace(/食伤旺者/g, '创意型性格')
      .replace(/偏财型命局/g, '机会敏感型性格')
      .replace(/每笔偏财落袋后/g, '每笔额外进账落袋后')
      .replace(/紫微(?:财帛|官禄|夫妻|福德|迁移|交友|疾厄|命宫)?(?:宫)?「[^」]*」/g, '')
      .replace(/[甲乙丙丁戊己庚辛壬癸][木火土金水]日主(?:透(?:偏财|正财|七杀|正官|食神|伤官|正印|偏印))?/g, '你')
      .replace(/且见[子丑寅卯辰巳午未申酉戌亥]?(?:财旺入库|逢冲开库|有库无财)/g, '')
      .replace(/[（(][子丑寅卯辰巳午未申酉戌亥]?(?:财旺入库|逢冲开库|有库无财)[）)]/g, '')
      .replace(/原局(?:透干成|显见|见|逢|带)?「[^」]*」(?:格局|灵气|才气|张力|提示)?，?/g, '')
      .replace(/原局(?:透干成|显见|见|逢|带)?/g, '')
      .replace(/「」/g, '')
      .replace(/（[^）]{0,2}）/g, '')
      .replace(/([，；。])\1+/g, '$1')
      .replace(/^[，；。、\s]+/g, '')
      .trim();

    return scrubTabooWordsForSimple(s);
  };

  let summary = '';
  const rawR = dim.oneLineReadout;
  if (dim.id === 'talent') {
    const afterDash = rawR.split('——')[1] ?? rawR;
    summary = cleanCommon(afterDash.replace(/，叠加本命最强星体共振「[^」]*」/, ''));
  } else if (dim.id === 'vitality') {
    const firstPart = rawR.split('；生于')[0]?.split('；入「')[0] ?? rawR;
    summary = cleanCommon(
      firstPart
        .replace(/^(?:阳|阴)[木火土金水](?=对)/, '你')
        .replace(/^(?:阳|阴)[木火土金水]/, '你的'),
    );
  } else if (dim.id === 'emotion') {
    const spouseTone = rawR.match(/紫微夫妻宫坐「[^」]*」[（(]([^）)]+)[）)]/)?.[1] ?? '';
    const moonNeed = rawR.split('——')[1]?.replace(/。$/, '').trim() ?? '';
    const startsWithVerb = /^(?:需要|看重|渴望|追求|重视|通过|情绪|爱意|极其)/.test(moonNeed);
    const moonClause = moonNeed
      ? startsWithVerb
        ? `相处中${moonNeed}`
        : `相处中更看重${moonNeed}`
      : '';
    summary =
      spouseTone && moonClause
        ? cleanCommon(`在感情里${spouseTone}；${moonClause}。`)
        : cleanCommon(moonClause || rawR.split('——')[1] || rawR);
  } else if (dim.id === 'logic') {
    const baziPlain = (rawR.split('；')[0] ?? '')
      .replace(/^(?:偏印主思辨|伤官透锐气|食神重清晰流畅|正印重脉络积累)，/, '');
    const mercPlain = rawR.split('——')[1]?.replace(/。$/, '') ?? '';
    summary =
      baziPlain && mercPlain
        ? cleanCommon(`${baziPlain}，同时${mercPlain}。`)
        : cleanCommon(mercPlain || baziPlain);
  } else if (dim.id === 'career') {
    const firstPart = cleanCommon(rawR.split('；')[0] ?? '');
    const careerTone = rawR.match(/紫微官禄宫坐「[^」]*」[（(]([^）)]+)[）)]/)?.[1] ?? '';
    summary =
      firstPart && careerTone
        ? cleanCommon(`${firstPart}，${careerTone}。`)
        : firstPart || (careerTone ? cleanCommon(`${careerTone}。`) : '');
  } else if (dim.id === 'social') {
    const ascStyle = rawR.match(/展现「([^」]+)」/)?.[1] ?? '';
    const hasCross = rawR.includes('异地或跨界圈层常藏助力');
    summary = ascStyle
      ? cleanCommon(`给人的第一印象偏向「${ascStyle}」${hasCross ? '，异地或跨界圈层常藏助力' : ''}。`)
      : cleanCommon(rawR);
  } else if (dim.id === 'resilience') {
    const innerTone = rawR.split('——')[1]?.split('；')[0] ?? '';
    summary = innerTone
      ? cleanCommon(`${innerTone}，给情绪留出对路出口就能很快满血重启。`)
      : cleanCommon(rawR);
  } else {
    // wealth: strip ALL BaZi/ZiWei lead-in up through 紫微财帛「...」 (including preceding commas!)
    const afterDash = rawR.includes('——') ? rawR.split('——')[1] : null;
    if (afterDash) {
      summary = cleanCommon(afterDash);
    } else {
      const cleanedWealth = rawR
        .replace(/^.*紫微财帛(?:宫)?「[^」]*」/, '')
        .replace(/，?配(?:合)?木星落第\d+宫/g, '')
        .replace(/，?金星(?:落|在)[^\s，；。]*第\d+宫/g, '');
      const base = cleanCommon(cleanedWealth);
      summary = base && /^(?:偏|擅长|靠|先)/.test(base) ? `你在财富积累上${base}` : base;
    }
  }

  if (summary && !summary.endsWith('。')) {
    summary = `${summary}。`;
  }
  if (!summary) {
    summary = `${sanitizePlainArchetype(dim.styleArchetype)}，是你非常鲜明的内在特质。`;
  }

  const leverage = cleanCommon(dim.leverageAdvice);
  const watch = cleanCommon(dim.blindspotWatch);

  return {
    titleCn: DIM_PLAIN_TITLE[dim.id] ?? dim.titleCn,
    archetype: sanitizePlainArchetype(dim.styleArchetype) || dim.titleCn,
    summary: scrubTabooWordsForSimple(summary),
    leverage: scrubTabooWordsForSimple(leverage || dim.leverageAdvice),
    watch: scrubTabooWordsForSimple(watch || dim.blindspotWatch),
  };
}

export interface PlainWindowStance {
  key: 'opportunity' | 'breakthrough' | 'caution';
  badge: string;
  shortLabel: string;
  toneClass: 'is-opportunity' | 'is-breakthrough' | 'is-caution';
}

const WINDOW_CAUTION_THEME_RE =
  /承压|暗礁|警惕|减负|砍掉冗余|先做减法|防过载|负荷减压|节奏收束|切忌|检修|校准|复盘期|边界/;

function hasCautionWindowTheme(win: RhythmWindowV3): boolean {
  return WINDOW_CAUTION_THEME_RE.test(`${win.hookTitle} ${win.headline}`);
}

/**
 * Classifies an Act 3 window into unambiguous everyday guidance:
 * - 🟠 减速避坑期: tension_calibration / calibration_recharge / consolidation_review / evidence mentions 承压 or 略显过载
 * - 🟡 破局攻坚期: dialectic_turning, or breakthrough whose own headline/hook carries pressure/calibration signals (承压/暗礁/警惕/减负/校准)
 * - 🟢 顺风机会期: genuine expansion or positive breakthrough with catalytic_flow / 助喜顺势 / 顺势起飞 and no caution headline
 */
export function classifyPlainWindowStance(win: RhythmWindowV3): PlainWindowStance {
  const isYouth = win.minorSubStage === 'youth_study';
  const isNurturing = win.lifeStage === 'infant_child' && !isYouth;
  const isSenior = win.lifeStage === 'senior';
  const convState = win.synthesisV35?.convergence?.primaryFocus?.state ?? null;

  const isStressed =
    convState === 'tension_calibration' ||
    win.archetype === 'calibration_recharge' ||
    win.archetype === 'consolidation_review' ||
    win.evidenceSummary.includes('承压') ||
    win.evidenceSummary.includes('略显过载') ||
    win.oneLineVerdict.includes('易过载') ||
    win.oneLineVerdict.includes('略偏敏感');

  if (isStressed) {
    return {
      key: 'caution',
      badge: isYouth
        ? '🟠 减负调频期'
        : isNurturing
          ? '🟠 多休息护作息'
          : isSenior
            ? '🟠 静养缓行期'
            : '🟠 减速避坑期',
      shortLabel: isYouth
        ? '减负调频期'
        : isNurturing
          ? '多休息护作息'
          : isSenior
            ? '静养缓行期'
            : '减速避坑期',
      toneClass: 'is-caution',
    };
  }

  // Final-1 Guard: A window whose own headline/hook signals pressure, reefs, or boundary calibration
  // must NEVER display 🟢 顺风机会期 — cap it at 🟡 破局攻坚期 so badge, headline & avoid copy align.
  if (hasCautionWindowTheme(win) || convState === 'dialectic_turning') {
    return {
      key: 'breakthrough',
      badge: isYouth
        ? '🟡 成长磨合期'
        : isNurturing
          ? '🟡 成长过渡期'
          : isSenior
            ? '🟡 调频稳步期'
            : '🟡 破局攻坚期',
      shortLabel: isYouth
        ? '成长磨合期'
        : isNurturing
          ? '成长过渡期'
          : isSenior
            ? '调频稳步期'
            : '破局攻坚期',
      toneClass: 'is-breakthrough',
    };
  }

  const isOpportunity =
    win.archetype === 'expansion' ||
    (win.archetype === 'breakthrough' &&
      (convState === 'catalytic_flow' ||
        win.evidenceSummary.includes('助喜顺势') ||
        win.oneLineVerdict.includes('顺势起飞')));

  if (isOpportunity) {
    return {
      key: 'opportunity',
      badge: isYouth
        ? '🟢 学习状态在线'
        : isNurturing
          ? '🟢 舒展好状态'
          : isSenior
            ? '🟢 舒心顺畅期'
            : '🟢 顺风机会期',
      shortLabel: isYouth
        ? '学习状态在线'
        : isNurturing
          ? '舒展好状态'
          : isSenior
            ? '舒心顺畅期'
            : '顺风机会期',
      toneClass: 'is-opportunity',
    };
  }

  if (win.archetype === 'breakthrough') {
    return {
      key: 'breakthrough',
      badge: isYouth
        ? '🟡 成长磨合期'
        : isNurturing
          ? '🟡 成长过渡期'
          : isSenior
            ? '🟡 调频稳步期'
            : '🟡 破局攻坚期',
      shortLabel: isYouth
        ? '成长磨合期'
        : isNurturing
          ? '成长过渡期'
          : isSenior
            ? '调频稳步期'
            : '破局攻坚期',
      toneClass: 'is-breakthrough',
    };
  }

  return {
    key: 'caution',
    badge: isYouth
      ? '🟠 减负调频期'
      : isNurturing
        ? '🟠 多休息护作息'
        : isSenior
          ? '🟠 静养缓行期'
          : '🟠 减速避坑期',
    shortLabel: isYouth
      ? '减负调频期'
      : isNurturing
        ? '多休息护作息'
        : isSenior
          ? '静养缓行期'
          : '减速避坑期',
    toneClass: 'is-caution',
  };
}

/**
 * Strips all palace, SiHua, XuanKong flying-star, Bagua, and seasonal-climate jargon
 * from Act 3 action items so everyday users read pure, direct, actionable Chinese.
 */
export function stripOccultActionText(raw: string): string {
  let s = raw;
  for (const [re, rep] of PATTERN_JARGON_REPLACEMENTS) {
    s = s.replace(re, rep);
  }
  s = s
    .replace(/落实本命第\s*\d+\s*宫（([^）]+)）[：:]\s*/g, '重点关注「$1」：')
    .replace(/借流月紫微「[^」]*」与八字「[^」]*」当令势能，\s*/g, '')
    .replace(/留意流月「[^」]*」提示[：:]\s*在[^相]{1,8}相关事项上别凭一时执念硬顶，\s*/g, '重要事项别凭一时冲动硬顶，')
    .replace(/留意流月「[^」]*」提示[：:]\s*/g, '')
    .replace(/空间环境微调[：:]\s*近期深度工作与关键思考可优先利用居所\/办公区「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/空间与节奏留白[：:]\s*「[^」]*」保持整洁安静、暂缓大动干戈[；;]\s*/g, '')
    .replace(/居家环境微调[：:]\s*日常亲子陪伴与安稳作息可优先利用家中「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/居家与作息留白[：:]\s*家中「[^」]*」保持整洁安静、减少嘈杂刺激[；;]\s*/g, '')
    .replace(/居家与作息留白[：:]\s*家中「[^」]*」保持整洁清静、减少奔波劳顿[；;]\s*/g, '')
    .replace(/康养空间微调[：:]\s*日常品茗阅读与静心休养可优先利用家中「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/学习空间微调[：:]\s*日常自习与深度思考可优先利用家中「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/学习环境留白[：:]\s*家中「[^」]*」保持整洁清爽、减少分心干扰[；;]\s*/g, '')
    .replace(/顺应八字「[^」]*」与「[^」]*」[：:]\s*/g, '')
    .replace(/顺应「[^」]*卦[^」]*」节律(?:养护|调整|调养)[：:]\s*/g, '')
    .replace(/面对八字「[^」]*」对[^的]*的扰动，\s*/g, '')
    .replace(/当下岁运较贴合本命调候所喜（[^）]*），\s*/g, '这段时间整体推进更顺畅，')
    .replace(/当下节律较贴合本命调候所喜（[^）]*），\s*/g, '这段时间整体节奏比较舒畅，')
    .replace(/，?本命(?:盛夏炎燥|寒湿|凉燥|温润|寒暖平和)底色易过载——/g, '，精力容易透支——')
    .replace(/与本命(?:盛夏炎燥|寒湿|凉燥|温润|寒暖平和)底色略偏敏感/g, '对作息和情绪稍微敏感')
    .replace(/，?正宜「[^」]*」——/g, '——')
    .replace(/，?拿捏好「[^」]*」的火候，/g, '，')
    .replace(/，?照护者把握「[^」]*」的温和节奏，/g, '，')
    .replace(/，?适合照护者顺势[^，。]+，/g, '，')
    .replace(/寒凉格局遇承压期，/g, '近期状态偏紧时，')
    .replace(/盛夏炎燥格局重在/g, '近期照护重在')
    .replace(/（(?:巽|艮|乾|坤|坎|离|震|兑)宫[^）]*）/g, '')
    .replace(/(?:巽|艮|乾|坤|坎|离|震|兑)卦\s*[·・]?\s*/g, '')
    .replace(/五黄宜静|三煞静守|岁破静守/g, '保持安静留白')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[，；、\s]+/g, '')
    .trim();

  return scrubTabooWordsForSimple(s || raw);
}

/**
 * Guarantees Simple Mode verdict copy NEVER contradicts the stance badge polarity
 * (e.g. a 🟠 减速避坑期 card will never display 「顺势起飞」 right underneath it).
 */
export function buildPlainWindowVerdict(
  win: RhythmWindowV3,
  stance: PlainWindowStance,
): string {
  let text = stripOccultActionText(win.oneLineVerdict);
  if (stance.key === 'caution' && /顺势起飞|趁阻力最小/.test(text)) {
    text = text
      .replace(/顺势起飞/g, '有推进动力但外界阻力偏大')
      .replace(/趁阻力最小，把准备好的事直接推向结果/g, '先稳住基本盘、小步验证再加码，避开盲目冒进');
  } else if (stance.key === 'breakthrough' && /顺势起飞|趁阻力最小/.test(text)) {
    const isCautionThemed = hasCautionWindowTheme(win);
    text = isCautionThemed
      ? text
          .replace(/顺势起飞/g, '迎来关键校准与破局期')
          .replace(
            /趁阻力最小，把准备好的事直接推向结果/g,
            '推进势能与局部阻力并存，先理顺卡点、做减法再出手更稳妥',
          )
      : text
          .replace(/顺势起飞/g, '迎来关键转折点')
          .replace(/趁阻力最小，把准备好的事直接推向结果/g, '机遇与考验并存，集中精力攻克最核心的那一步');
  }
  return scrubTabooWordsForSimple(text);
}

const CLOSING_MANTRAS: Readonly<
  Record<PlainWindowStance['key'], readonly string[]>
> = {
  opportunity: [
    '趁这段顺风窗口把准备好的重点事项直接落成结果，别把好时机耗在反复犹豫上。',
    '主动亮出你的核心优势与阶段作品，这段时间更容易拿到正向回应与资源放大。',
    '聚焦最有复利价值的 1 条主线果断加速，比同时铺开好几件小事收获大得多。',
    '把关键沟通与重要推进安排在上午状态最稳的时段，效率与成事率会明显拉升。',
    '抓住起势节奏拿到可验证的阶段战果，再趁热把流程沉淀下来留给下一程。',
  ],
  breakthrough: [
    '先砍掉消耗精力的冗余支线，把注意力收束到最关键的那 1 个卡点就能打开局面。',
    '关键决定先用书面写清核心条件再拍板，小步试点比情绪化硬推稳得多。',
    '机遇和阻力同时在场时，守住底线节奏、边试边调最容易弯道超车。',
    '遇分歧先对齐事实与边界，留足缓冲余地反而能把摩擦转化成升级契机。',
    '每天只攻克 1 件真正改变局面的硬任务，傍晚花 10 分钟复盘就能稳稳过关。',
  ],
  caution: [
    '这段时间以稳字当头，把重要拍板放慢半拍、多核对一遍细节最省心。',
    '守好作息睡眠与精力水位，不跟外界噪音较劲，稳住底盘就是最大的赢面。',
    '先做减法清理低效负担，没验证清楚现实承载力前不急着加码或扛新摊子。',
    '把精力收回自己真正可控的日常主业，少折腾、多留白，等阻力散去再发力。',
    '遇到推进变慢别急着自我否定，把这几天当作校准方向、积蓄后劲的检修窗。',
  ],
};

const NURTURING_CLOSING_MANTRAS: Readonly<
  Record<PlainWindowStance['key'], readonly string[]>
> = {
  opportunity: [
    '这段时间宝宝整体状态舒展，顺着熟悉的吃睡节奏温和互动、开心陪伴就好。',
    '趁着精气神温和顺畅，白天安排轻松的感官互动与户外透气，晚上更容易睡安稳。',
    '保持稳定温柔的回应节拍，让宝宝在放松愉悦的日常里自然积累安全感。',
  ],
  breakthrough: [
    '这段时间重在稳住日常作息框架，有小情绪起伏时用熟悉安抚方式耐心过渡。',
    '留意宝宝当下的清醒与困倦信号，不急着加新安排，按温和节奏循序陪伴即可。',
    '把居家环境保持清爽安静，大人先放慢语速和动作，宝宝也会跟着安稳下来。',
  ],
  caution: [
    '这段时间把外出与陌生刺激做减法，优先守好午睡、夜间安稳睡眠和清淡规律喂养。',
    '傍晚提前降噪调暗灯光、减少逗玩兴奋，帮宝宝安稳入睡就是最好的养护。',
    '留意温差变化与日常疲劳信号，多抱抱、少折腾，平平稳稳度过这段小敏感期。',
  ],
};

const YOUTH_CLOSING_MANTRAS: Readonly<
  Record<PlainWindowStance['key'], readonly string[]>
> = {
  opportunity: [
    '这段时间思维清亮、吸收效率高，趁势夯实优势科目并展示自己的特长成果吧。',
    '把每天最专注的整块时间留给核心难点和兴趣特长，稳步推进就能看到明显进步。',
    '积极参与课堂互动、社团合作或结伴讨论，好状态配合好方法会越学越有自信。',
  ],
  breakthrough: [
    '这段时间适合一边抓牢基础知识，一边复盘错题、微调学习方法，比硬熬更见效。',
    '遇到学科卡点或同伴小分歧时先冷静拆解问题，多和师长或朋友交流就能豁然开朗。',
    '把大目标拆成每天可完成的小任务，保质完成并留出体育运动放松，成长会更扎实。',
  ],
  caution: [
    '这段时间先把多余的焦虑比较放一放，保证充足睡眠、规律运动和基础巩固最关键。',
    '少熬夜盲目刷题，先挑出 1–2 个最薄弱的知识点逐个补齐，轻装前进效率更高。',
    '情绪发闷时别憋在心里，去操场跑两圈或找信任的家人朋友聊一聊，很快就能回血。',
  ],
};

const SENIOR_CLOSING_MANTRAS: Readonly<
  Record<PlainWindowStance['key'], readonly string[]>
> = {
  opportunity: [
    '这段时间气色舒朗、心境豁达，趁晴好天气散步赏景、约老友茶叙最惬意。',
    '顺着饱满精气神享受居家品茗、读书养花与天伦欢聚，日子自在又暖心。',
    '上午温和活动筋骨、午后静心小憩，规律舒缓的步调最能让好状态常伴左右。',
  ],
  breakthrough: [
    '这段时间适合顺应节气微调起居步调，动静相宜、量力而行最养元气。',
    '遇家常琐事多一份宽容笑谈，把时间和好心情多留给自己喜爱的晚晴雅趣。',
    '外出走动以近处轻松、随时可歇为宜，兼顾舒展筋骨与安稳休息最妥帖。',
  ],
  caution: [
    '这段时间以静养缓行为先，少操身外闲心、守好午后小憩与夜间安稳深眠。',
    '天气变化时留意添衣护膝、饮食温润清淡，安心居家听曲品茶最省神。',
    '不必勉强应付繁杂应酬或劳累家务，顺着精气神慢慢来就是最好的康养之道。',
  ],
};

function normCompare(s: string): string {
  return s.replace(/[\s，。；、：「」""''（）()—·・-]/g, '');
}

/**
 * Computes deduplicated 1-line closing summaries across a chart's Simple Mode windows
 * while strictly guaranteeing ZERO verbatim or substring duplication with each card's own opening verdict.
 */
export function buildPlainWindowClosings(
  windows: readonly RhythmWindowV3[],
): Map<string, string> {
  const result = new Map<string, string>();
  const used = new Set<string>();

  for (let idx = 0; idx < windows.length; idx += 1) {
    const win = windows[idx]!;
    const stance = classifyPlainWindowStance(win);
    const isYouth = win.minorSubStage === 'youth_study';
    const isNurturing = win.lifeStage === 'infant_child' && !isYouth;
    const isSenior = win.lifeStage === 'senior';
    const opening = buildPlainWindowVerdict(win, stance);
    const openingNorm = normCompare(opening);
    const rawVerdictNorm = normCompare(stripOccultActionText(win.oneLineVerdict));

    const isRedundantWithOpening = (cand: string): boolean => {
      const n = normCompare(cand);
      if (!n) return true;
      return (
        n === openingNorm ||
        n === rawVerdictNorm ||
        openingNorm.includes(n) ||
        n.includes(openingNorm)
      );
    };

    const pool = isYouth
      ? YOUTH_CLOSING_MANTRAS[stance.key]
      : isNurturing
        ? NURTURING_CLOSING_MANTRAS[stance.key]
        : isSenior
          ? SENIOR_CLOSING_MANTRAS[stance.key]
          : CLOSING_MANTRAS[stance.key];

    // Never include energyList[0] (which duplicates oneLineVerdict); prefer energyList[1+] then curated mantras
    const rawCandidates = [
      ...win.energyList.slice(1).map((item) => stripOccultActionText(item)),
      ...pool.map((m) => scrubTabooWordsForSimple(m)),
    ].filter((c) => c.length > 0 && !isRedundantWithOpening(c));

    const uniquePick =
      rawCandidates.find((c) => !used.has(c)) ??
      scrubTabooWordsForSimple(
        `${pool[idx % pool.length]!}（${win.shortSpanLabel}）`,
      );
    used.add(uniquePick);
    result.set(win.id, uniquePick);
  }

  return result;
}

/**
 * Plain-language 1-line focus hint replacing "多脉共识度 90% · 4/5 脉同频聚焦".
 * Automatically uses youth_study (12-16), nurturing (0-11), or senior (65+) domain labels.
 */
export function buildPlainWindowFocusHint(win: RhythmWindowV3): string | null {
  const focus = win.synthesisV35?.convergence?.primaryFocus;
  if (!focus) return null;
  const domainMap =
    win.minorSubStage === 'youth_study'
      ? YOUTH_FOCUS_DOMAIN_PLAIN
      : win.lifeStage === 'infant_child'
        ? NURTURING_FOCUS_DOMAIN_PLAIN
        : win.lifeStage === 'senior'
          ? SENIOR_FOCUS_DOMAIN_PLAIN
          : FOCUS_DOMAIN_PLAIN;
  const plainDomain = domainMap[focus.domain] ?? focus.domainCn;
  return `多项指标一致指向「${plainDomain}」`;
}

/**
 * Plain-language window chip hook title (strips Bagua names & outer-planet names if clunky).
 */
export function toPlainWindowHook(hookTitle: string): string {
  return sanitizePlainArchetype(hookTitle)
    .replace(/(?:巽|艮|乾|坤|坎|离|震|兑)卦/g, '')
    .replace(/\s*·\s*$/g, '')
    .trim();
}

/**
 * Generates the single plain-language caption beneath the Light 3D Solar System Easter Egg.
 */
export function buildPlainBirthSkyCaption(snapshot: CosmosSnapshot): string {
  const sun = snapshot.layer2.wheelAlignment.sunAlignment;
  const season = SOLAR_TERM_SEASON[sun.solarTermCn] ?? '';
  const termPhrase = season ? `${season}${sun.solarTermCn}` : `${sun.solarTermCn}节气`;
  return `你出生在${termPhrase}，太阳落在${sun.zodiacCn}。`;
}

/**
 * Gentle 1-line True Solar Time explanation for Simple Mode (shown ONLY when local solar offset >= 15 min or DST applies).
 */
export function buildPlainTstHint(layer1: PhysicalAstroPayload | null): string | null {
  if (!layer1) return null;
  const { time } = layer1;
  const deltaMin = Math.round(time.trueSolarTime.deltaFromCivilMinutes);
  if (!time.isDst && Math.abs(deltaMin) < 15) return null;
  const tstClock = time.trueSolarTime.isoLocalLike.slice(11, 16);
  if (time.isDst) {
    return `小提示：你出生的年份实行过夏令时，系统已自动按当地真实太阳时间（约 ${tstClock}）微调，无需担心时间填错。`;
  }
  return `小提示：因出生地经度差异，系统已自动按当地真实太阳位置（约 ${tstClock}）微调，属于正常天文校准。`;
}

/**
 * Formats a clean, non-contradictory climate/pattern label for Special Patterns (从格/专旺格/化气格),
 * resolving the expert Round-2 feedback to hide confusing "炎燥/宜降温" on special patterns.
 */
export function formatSpecialPatternClimateLabel(balanceNeed: BalanceNeedProfile): string | null {
  const sp = balanceNeed.specialPattern;
  if (!sp || sp.type === 'regular') return null;
  return `特殊格局顺势定调（${sp.labelCn} · 不套常规寒暖调候）`;
}
