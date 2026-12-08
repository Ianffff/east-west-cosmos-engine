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

const FOCUS_DOMAIN_PLAIN: Readonly<Record<FocusDomainId, string>> = {
  career: '工作与事业节奏',
  wealth: '财务与资源回报',
  relationships: '感情与人际协作',
  wellbeing: '精力与身心作息',
  space_mobility: '出行与环境变动',
  mindset_breakthrough: '思考与思路破局',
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

const PATTERN_JARGON_REPLACEMENTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/杀印相生/g, '越压越稳'],
  [/食神制杀/g, '巧解难题'],
  [/伤官配印/g, '专业出圈'],
  [/财官相生/g, '资源兑现'],
  [/伤官见官/g, '独立不喜受限'],
  [/官杀混杂/g, '容易多线分心'],
  [/比劫夺财/g, '守好利益边界'],
  [/财多身弱/g, '借台放大回报'],
  [/食伤生财/g, '靠作品变现'],
  [/正财得根/g, '稳健复利'],
  [/偏财入库/g, '善抓机会'],
  [/偏财敏锐/g, '跨界敏锐'],
  [/魁钺辅弼/g, '自带贵人缘'],
  [/枭神夺食/g, '防想太多内耗'],
  [/阳刃逢冲/g, '防一时冲动'],
  [/偏财当令\s*[·・]\s*死/g, '休整蓄能期'],
  [/长生(?:病|死|墓|绝)位/g, '休整蓄能期'],
  [/十二长生[「『]?(?:病|死|墓|绝)[」』]?/g, '休整蓄能期'],
  [/[（(]?(?:正官|七杀|正财|偏财|食神|伤官|正印|偏印|比肩|劫财)格[）)]?/g, ''],
  [/\[物理观测\]|\[符号隐喻\]|\[行动参考\]/g, ''],
];

/**
 * Replaces classical/technical terms in short tags & archetypes with clean everyday Chinese.
 */
export function sanitizePlainArchetype(raw: string): string {
  let out = raw;
  for (const [re, rep] of PATTERN_JARGON_REPLACEMENTS) {
    out = out.replace(re, rep);
  }
  return out
    .replace(/\s*[·・]\s*流通\s*\d+%/g, '')
    .replace(/流通\s*\d+%/g, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[·・\s]+|[·・\s]+$/g, '')
    .trim();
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
): PlainLifeFirePortrait {
  const dmStem = snapshot.layer2.bazi.dayMaster.stem;
  const tag1 = DAY_MASTER_PLAIN_TAG[dmStem] ?? '外柔内刚重质感';
  const paceTable = ELEMENT_PACE_TAG[lifeFire.dominantElement];
  const tag2 = lifeFire.clashScore > lifeFire.flowScore + 0.08 ? paceTable.dynamic : paceTable.calm;

  const top1Id = natalProfile.topStrengthIds[0] ?? 'logic';
  const top2Id = natalProfile.topStrengthIds[1] ?? 'career';
  const tag3 = DIM_PLAIN_TAG[top1Id] ?? '思考清晰有条理';

  const coreClause = DAY_MASTER_PLAIN_CORE[dmStem] ?? '外柔内刚且有主心骨，越经过沉淀越显出后劲';
  const a1 = DIM_PLAIN_ARENA_SHORT[top1Id] ?? '思考通透';
  const a2 = DIM_PLAIN_ARENA_SHORT[top2Id] ?? '稳步拿结果';

  const isBalanced = lifeFire.flowScore >= lifeFire.clashScore;
  const tailClause = isBalanced
    ? `自带「${a1}」与「${a2}」双优势，顺着自己节奏走最出彩。`
    : `擅长「${a1}」与「${a2}」，遇到变化反而能激发出潜能。`;

  let shortPortrait = `${coreClause}；${tailClause}`;
  // Keep concise (36–56 chars) so it stays punchy on mobile & 9:16 poster
  if (shortPortrait.length > 56) {
    shortPortrait = `${coreClause}，擅长${a1}与${a2}。`;
  }
  if (shortPortrait.length < 34) {
    shortPortrait = `${coreClause}；自带${a1}与${a2}优势，找准节奏越走越顺。`;
  }

  return {
    subtitle: `${tag1} · ${tag2}`,
    traitTags: [tag1, tag2, tag3],
    shortPortrait,
  };
}

/**
 * Strips astrology/BaZi/ZiWei technical clauses from a natal dimension's readout & advice
 * so everyday readers see crisp, direct character & actionable guidance right on the card front.
 */
export function toPlainNatalCardCopy(
  dim: NatalEnergyDimensionV4,
  _profile: PersonalNatalProfileV4,
): {
  titleCn: string;
  archetype: string;
  summary: string;
  leverage: string;
  watch: string;
} {
  const cleanCommon = (text: string): string => {
    let s = text;
    for (const [re, rep] of PATTERN_JARGON_REPLACEMENTS) {
      s = s.replace(re, rep);
    }
    return s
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
      .replace(/原局(?:透干成|显见|见|逢|带)?「[^」]*」(?:格局|灵气|才气|张力|提示)?，?/g, '')
      .replace(/原局(?:透干成|显见|见|逢|带)?/g, '')
      .replace(/「」/g, '')
      .replace(/（[^）]{0,2}）/g, '')
      .replace(/([，；。])\1+/g, '$1')
      .replace(/^[，；。、\s]+/g, '')
      .trim();
  };

  let summary = '';
  const rawR = dim.oneLineReadout;
  if (dim.id === 'talent') {
    const afterDash = rawR.split('——')[1] ?? rawR;
    summary = cleanCommon(afterDash.replace(/，叠加本命最强星体共振「[^」]*」/, ''));
  } else if (dim.id === 'vitality') {
    const firstPart = rawR.split('；生于')[0] ?? rawR;
    summary = cleanCommon(
      firstPart.replace(/^(?:阳木|阴木|阳火|阴火|阳土|阴土|阳金|阴金|阳水|阴水)/, '你的'),
    );
  } else if (dim.id === 'emotion') {
    const spouseTone = rawR.match(/紫微夫妻宫坐「[^」]*」[（(]([^）)]+)[）)]/)?.[1] ?? '';
    const moonNeed = rawR.split('——')[1]?.replace(/。$/, '') ?? '';
    summary =
      spouseTone && moonNeed
        ? `在感情里${spouseTone}；相处中更看重${moonNeed}。`
        : cleanCommon(rawR.split('——')[1] ?? rawR);
  } else if (dim.id === 'logic') {
    const baziPlain = (rawR.split('；')[0] ?? '')
      .replace(/^(?:偏印主思辨|伤官透锐气|食神重清晰流畅|正印重脉络积累)，/, '');
    const mercPlain = rawR.split('——')[1]?.replace(/。$/, '') ?? '';
    summary =
      baziPlain && mercPlain
        ? `${baziPlain}，同时${mercPlain}。`
        : cleanCommon(mercPlain || baziPlain);
  } else if (dim.id === 'career') {
    const firstPart = cleanCommon(rawR.split('；')[0] ?? '');
    const careerTone = rawR.match(/紫微官禄宫坐「[^」]*」[（(]([^）)]+)[）)]/)?.[1] ?? '';
    summary =
      firstPart && careerTone
        ? `${firstPart}，${careerTone}。`
        : firstPart || (careerTone ? `${careerTone}。` : '');
  } else if (dim.id === 'social') {
    const ascStyle = rawR.match(/展现「([^」]+)」/)?.[1] ?? '';
    const hasCross = rawR.includes('异地或跨界圈层常藏助力');
    summary = ascStyle
      ? `给人的第一印象偏向「${ascStyle}」${hasCross ? '，异地或跨界圈层常藏助力' : ''}。`
      : cleanCommon(rawR);
  } else if (dim.id === 'resilience') {
    const innerTone = rawR.split('——')[1]?.split('；')[0] ?? '';
    summary = innerTone
      ? `${innerTone}，给情绪留出对路出口就能很快满血重启。`
      : cleanCommon(rawR);
  } else {
    // wealth
    const afterDash = rawR.includes('——') ? rawR.split('——')[1] : null;
    if (afterDash) {
      summary = cleanCommon(afterDash);
    } else {
      const cleanedWealth = rawR
        .replace(/^[^，]*紫微财帛「[^」]*」/, '')
        .replace(/，?配(?:合)?木星落第\d+宫/g, '')
        .replace(/，?金星(?:落|在)[^\s，；。]*第\d+宫/g, '');
      summary = cleanCommon(cleanedWealth);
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
    summary,
    leverage: leverage || dim.leverageAdvice,
    watch: watch || dim.blindspotWatch,
  };
}

export interface PlainWindowStance {
  key: 'opportunity' | 'caution';
  badge: string;
  shortLabel: string;
  toneClass: 'is-opportunity' | 'is-caution';
}

/**
 * Classifies an Act 3 window into unambiguous everyday guidance:
 * 🟢 顺风机会期 (clear expansion / catalytic flow) vs 🟠 减速避坑期 (pressure / review / friction)
 * so high-stress windows NEVER confuse everyday friends with a "98/100" score!
 */
export function classifyPlainWindowStance(win: RhythmWindowV3): PlainWindowStance {
  const isNurturing = win.lifeStage === 'infant_child';
  const convState = win.synthesisV35?.convergence?.primaryFocus?.state ?? null;

  const isOpportunity =
    win.archetype === 'expansion' ||
    (win.archetype === 'breakthrough' && convState === 'catalytic_flow');

  if (isOpportunity) {
    return {
      key: 'opportunity',
      badge: isNurturing ? '🟢 舒展好状态' : '🟢 顺风机会期',
      shortLabel: isNurturing ? '舒展好状态' : '顺风机会期',
      toneClass: 'is-opportunity',
    };
  }
  return {
    key: 'caution',
    badge: isNurturing ? '🟠 多休息护作息' : '🟠 减速避坑期',
    shortLabel: isNurturing ? '多休息护作息' : '减速避坑期',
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
    // Remove house / palace wrapper prefixes
    .replace(/落实本命第\s*\d+\s*宫（([^）]+)）[：:]\s*/g, '重点关注「$1」：')
    .replace(/借流月紫微「[^」]*」与八字「[^」]*」当令势能，\s*/g, '')
    .replace(/留意流月「[^」]*」提示[：:]\s*在[^相]{1,8}相关事项上别凭一时执念硬顶，\s*/g, '重要事项别凭一时冲动硬顶，')
    .replace(/留意流月「[^」]*」提示[：:]\s*/g, '')
    .replace(/空间环境微调[：:]\s*近期深度工作与关键思考可优先利用居所\/办公区「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/空间与节奏留白[：:]\s*「[^」]*」保持整洁安静、暂缓大动干戈[；;]\s*/g, '')
    .replace(/居家环境微调[：:]\s*日常亲子陪伴与安稳作息可优先利用家中「[^」]*」明亮清朗区域[；;]\s*/g, '')
    .replace(/居家与作息留白[：:]\s*家中「[^」]*」保持整洁安静、减少嘈杂刺激[；;]\s*/g, '')
    .replace(/顺应八字「[^」]*」与「[^」]*」[：:]\s*/g, '')
    .replace(/顺应「[^」]*卦[^」]*」节律养护[：:]\s*/g, '')
    .replace(/面对八字「[^」]*」对[^的]*的扰动，\s*/g, '')
    .replace(/当下岁运较贴合本命调候所喜（[^）]*），\s*/g, '这段时间整体推进更顺畅，')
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

  return s || raw;
}

/**
 * Plain-language 1-line focus hint replacing "多脉共识度 90% · 4/5 脉同频聚焦".
 */
export function buildPlainWindowFocusHint(win: RhythmWindowV3): string | null {
  const focus = win.synthesisV35?.convergence?.primaryFocus;
  if (!focus) return null;
  const plainDomain = FOCUS_DOMAIN_PLAIN[focus.domain] ?? focus.domainCn;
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
