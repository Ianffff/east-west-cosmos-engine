import type {
  BalanceNeedProfile,
  BaZiPeriodDynamicsV35,
  BaZiTenGod,
  ConvergenceFocusV4,
  ConvergenceOverlapClusterV4,
  ConvergenceStateV4,
  ConvergenceVoteV4,
  DisciplineChannelId,
  FocusDomainId,
  LaterHeavenBaguaId,
  MultiDisciplineConvergenceV4,
  RhythmLifeStageV47,
  RhythmMinorSubStageV52,
  VotePolarityV4,
  WesternHouseTransitV35,
  XuanKongOverlayV4,
  ZiWeiPalaceName,
  ZiWeiTransitOverlayV35,
} from '../../types/cosmos.schema';
import { resolveAgeVoice, resolveTenGodElement, resolveYiMaBranch } from './baziDynamicsEngine';

const FOCUS_DOMAINS: readonly FocusDomainId[] = [
  'career',
  'wealth',
  'relationships',
  'wellbeing',
  'space_mobility',
  'mindset_breakthrough',
] as const;

export const FOCUS_DOMAIN_META: Record<
  FocusDomainId,
  {
    cn: string;
    flowAction: string;
    tensionAction: string;
    dialecticAction: string;
    flowCommon: string;
    tensionCommon: string;
    dialecticCommon: string;
  }
> = {
  career: {
    cn: '事业格局',
    flowAction: '趁多维顺风把核心主业成果和专业判断亮上台面，主动推进关键节点。',
    tensionAction: '围绕职责边界与阶段目标做减法校准，先把最硬的一块交付打牢再谈扩权。',
    dialecticAction: '外部舞台与考核压力并存——大胆承接主线担当，同时把权责和交付标准写清留痕。',
    flowCommon:
      '共同指向「主业显露与格局跃升」——不约而同把聚光灯打在事业推进与角色升级上，适合主动亮出核心成果、推进关键节点。',
    tensionCommon:
      '共同指向「职责瘦身与交付校准」——一致提示主业与责任链存在结构压力，先理清边界、打牢最硬交付比盲目扩权更稳。',
    dialecticCommon:
      '共同聚焦「机会开窗 × 高压考核并存」——一侧递来展示舞台与新担子，另一侧同步拉高标准与风控，共识策略是只接最核心 1 件事并写清权责留痕。',
  },
  wealth: {
    cn: '财富资源',
    flowAction: '把已有积累和人脉势能转化为可量化的变现交付，务实落袋。',
    tensionAction: '放慢大额投入与新增承诺节奏，逐条核查账目、预算与隐性成本。',
    dialecticAction: '资源流动机会与风控警示同步亮灯——可以谈合作拓收入，但合同条款与现金流务必双人复核。',
    flowCommon:
      '共同指向「价值转化与务实落袋」——一致照亮资源流转与变现窗口，适合把已有成果和专业口碑转化为明确收益。',
    tensionCommon:
      '共同指向「现金流护盘与预算风控」——不约而同提醒大额支出或隐性承诺存在摩擦，慢半拍逐条复核账目与条款就是最好的守财策略。',
    dialecticCommon:
      '共同聚焦「创收机会 × 风控把关并重」——既有资源进账的动向，又有细节踩坑的警示，共识策略是务实谈合作，但资金与合同绝不冲动拍板。',
  },
  relationships: {
    cn: '关系协作',
    flowAction: '主动约见核心搭档、伴侣或关键伙伴深聊一次，把默契敲定为具体共识。',
    tensionAction: '重要沟通先降温后表态，避免情绪化硬顶，用书面纪要消解期待落差。',
    dialecticAction: '人际热度与磨合张力交织——积极敞开对话链接盟友，同时守住彼此清晰的边界与底线。',
    flowCommon:
      '共同指向「贵人链接与共识落地」——一致点亮人脉、伴侣与协作成交，适合主动深聊一次、把合作意向定成可执行方案。',
    tensionCommon:
      '共同指向「沟通降温与边界对齐」——不约而同提示人际互动容易出现期待温差，先稳住情绪、用书面纪要确认分工远胜当场争辩。',
    dialecticCommon:
      '共同聚焦「人脉升温 × 磨合张力同场」——外缘活跃、互动变密的同时边界考验同步出现，共识策略是敞开链接盟友，但权责底线提前讲透。',
  },
  wellbeing: {
    cn: '身心作息',
    flowAction: '顺应舒展节律优化日常工作流与作息秩序，为下一轮冲刺蓄满电量。',
    tensionAction: '果断削减 20% 边缘杂务与熬夜透支，用高质量睡眠与留白给系统彻底复位。',
    dialecticAction: '外务推进与内在续航同时提醒——保持主线运转，但每天固定留出一段完全脱网的恢复时间。',
    flowCommon:
      '共同指向「状态复位与节律理顺」——一致指向身心舒展与流程顺滑，很适合趁势优化作息、建立省力可持续的日常节奏。',
    tensionCommon:
      '共同指向「精力止漏与作息减负」——不约而同提示身体负荷或内心静潜蓄能，先砍掉 20% 低效内耗与熬夜硬扛，把睡眠与留白排在第一位。',
    dialecticCommon:
      '共同聚焦「外务推进 × 内在续航的拉扯」——一侧催着把事做完，另一侧明确亮起休整提示，共识策略是保主线、删枝节，每天留出固定脱网恢复段。',
  },
  space_mobility: {
    cn: '居家空间与出行',
    flowAction: '利于借出行、换场调研或优化居家办公环境打开新视野与新灵感。',
    tensionAction: '行程排期多留缓冲余量、核实票务与动线，居家保持清静整洁、暂缓大动干戈。',
    dialecticAction: '变动外拓与后方稳盘并重——外部行程可有序推进，同时先安顿好大本营与备选预案。',
    flowCommon:
      '共同指向「换场借势与环境提效」——一致激活出行视野与居家办公气场，适合借外出调研、整理工位或微调环境打开新思路。',
    tensionCommon:
      '共同指向「行程留余与居所守静」——不约而同提示移动动线或空间扰动偏多，排期提前留缓冲、居所保持整洁安静最稳妥。',
    dialecticCommon:
      '共同聚焦「外部移动 × 后方安顿并行」——外拓出行的机会与后方稳盘的需求同时浮现，共识策略是有序外拓、提前做好备选预案。',
  },
  mindset_breakthrough: {
    cn: '思维跃迁与破局',
    flowAction: '趁思路通达把沉淀已久的创意、写作或新解法做成可验证的最小作品发布出来。',
    tensionAction: '停止在脑海里反复内耗推演，把大难题拆成 1 个 15 分钟可落笔的微动作破冰。',
    dialecticAction: '灵感爆发与细节挑剔同场——先放手产出初稿打开缺口，再抽离出来冷静做二次打磨。',
    flowCommon:
      '共同指向「灵感破壳与表达输出」——一致照亮创意、学习与写作输出，适合趁思路通透把酝酿已久的想法做成可见成品发布出来。',
    tensionCommon:
      '共同指向「跳出空转与微步破冰」——不约而同提醒思虑偏密、容易在完美主义里卡顿，把大难题拆成一个 15 分钟能落笔的小动作即可解开。',
    dialecticCommon:
      '共同聚焦「创意涌现 × 自我挑剔拉锯」——灵感与审慎同时高涨，共识策略是先放手完成粗糙初稿打开缺口，隔天再冷静做二次精修。',
  },
};

const NATAL_CHANNELS = new Set<DisciplineChannelId>(['bazi', 'ziwei', 'astro']);

const CHANNEL_WEIGHT: Record<DisciplineChannelId, number> = {
  bazi: 1.0,
  ziwei: 1.0,
  astro: 1.0,
  xuankong: 0.85,
  bagua: 0.7,
};

/**
 * Exact 2-houses-per-domain mapping locked in Round 2 by Western Astrology & Architect panelists.
 */
const WESTERN_HOUSE_TO_DOMAIN: Readonly<Record<number, FocusDomainId>> = {
  1: 'career',
  10: 'career',
  2: 'wealth',
  8: 'wealth',
  7: 'relationships',
  11: 'relationships',
  6: 'wellbeing',
  12: 'wellbeing',
  4: 'space_mobility',
  9: 'space_mobility',
  3: 'mindset_breakthrough',
  5: 'mindset_breakthrough',
};

const ZIWEI_PALACE_TO_DOMAIN: Readonly<Record<ZiWeiPalaceName, FocusDomainId>> = {
  官禄: 'career',
  父母: 'career',
  财帛: 'wealth',
  兄弟: 'wealth',
  夫妻: 'relationships',
  交友: 'relationships',
  疾厄: 'wellbeing',
  福德: 'wellbeing',
  田宅: 'space_mobility',
  迁移: 'space_mobility',
  命宫: 'mindset_breakthrough',
  子女: 'mindset_breakthrough',
};

const TENGOD_TO_DOMAIN: Readonly<Record<BaZiTenGod, FocusDomainId>> = {
  正官: 'career',
  七杀: 'career',
  正财: 'wealth',
  偏财: 'wealth',
  比肩: 'relationships',
  劫财: 'relationships',
  食神: 'mindset_breakthrough',
  伤官: 'mindset_breakthrough',
  正印: 'wellbeing',
  偏印: 'mindset_breakthrough',
};

const BAGUA_TO_DOMAINS: Readonly<
  Record<LaterHeavenBaguaId, { domain: FocusDomainId; polarity: VotePolarityV4; cue: string }>
> = {
  乾: { domain: 'career', polarity: 'catalytic_flow', cue: '乾卦·独立定调' },
  离: { domain: 'career', polarity: 'catalytic_flow', cue: '离卦·公开明辨' },
  坤: { domain: 'wealth', polarity: 'catalytic_flow', cue: '坤卦·稳盘落袋' },
  兑: { domain: 'relationships', polarity: 'catalytic_flow', cue: '兑卦·对话共识' },
  巽: { domain: 'relationships', polarity: 'catalytic_flow', cue: '巽卦·顺风对齐' },
  坎: { domain: 'wellbeing', polarity: 'tension_calibration', cue: '坎卦·深潜风控' },
  艮: { domain: 'wellbeing', polarity: 'tension_calibration', cue: '艮卦·止步减法' },
  震: { domain: 'mindset_breakthrough', polarity: 'catalytic_flow', cue: '震卦·破土启动' },
};

const NURTURING_BAGUA_CUE: Readonly<Record<LaterHeavenBaguaId, string>> = {
  乾: '乾卦·规律定调',
  离: '离卦·明朗见光',
  坤: '坤卦·厚土安养',
  兑: '兑卦·温柔互动',
  巽: '巽卦·柔和顺应',
  坎: '坎卦·静谧蓄能',
  艮: '艮卦·安静留白',
  震: '震卦·生机舒展',
};

const YOUTH_BAGUA_CUE: Readonly<Record<LaterHeavenBaguaId, string>> = {
  乾: '乾卦·自律定标',
  离: '离卦·明朗展示',
  坤: '坤卦·夯实基础',
  兑: '兑卦·同伴共振',
  巽: '巽卦·循序渐进',
  坎: '坎卦·沉潜思考',
  艮: '艮卦·留白复盘',
  震: '震卦·锐气进取',
};

const SENIOR_BAGUA_CUE: Readonly<Record<LaterHeavenBaguaId, string>> = {
  乾: '乾卦·从容定心',
  离: '离卦·暖阳舒怀',
  坤: '坤卦·厚土颐养',
  兑: '兑卦·茶叙欢颜',
  巽: '巽卦·和风缓行',
  坎: '坎卦·静水安眠',
  艮: '艮卦·清静留白',
  震: '震卦·晨练舒筋',
};

export interface DisciplineVoteExtractionInput {
  baziDynamics: BaZiPeriodDynamicsV35;
  ziweiOverlay: ZiWeiTransitOverlayV35;
  westernOverlay: WesternHouseTransitV35;
  westernDynamics: 'flow' | 'friction' | 'review' | 'reset';
  xuankongOverlay: XuanKongOverlayV4;
  baguaPrimary: LaterHeavenBaguaId;
  easternStance?: 'favorable' | 'neutral' | 'strained';
  balanceNeed?: BalanceNeedProfile;
  westernTriggerPlanet?: string;
  lifeStage?: RhythmLifeStageV47;
  minorSubStage?: RhythmMinorSubStageV52;
}

function formatCompactBaZiHitBadge(label: string): string {
  // Prefer compact pillar/interaction phrase without ever splitting inside parentheses or brackets
  const parenIdx = label.indexOf('（');
  const core = (parenIdx > 0 ? label.slice(0, parenIdx) : label)
    .replace(/^(?:流月|流年|大运)[甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥]引动/, '')
    .replace(/^岁运与原局/, '')
    .replace(/^岁运合原局成/, '')
    .trim();
  const base = core || label.replace(/[（(][^）)]*[）)]/g, '').trim();
  if (base.length <= 12) return `八字·${base}`;
  // Trim cleanly without leaving unmatched opening brackets
  let clipped = base.slice(0, 12).replace(/[（(「『【]$/, '');
  const openCorner = (clipped.match(/「/g) ?? []).length;
  const closeCorner = (clipped.match(/」/g) ?? []).length;
  if (openCorner > closeCorner) {
    clipped = clipped.replace(/「[^」]*$/, '');
  }
  return `八字·${clipped || base.slice(0, 8)}`;
}

/**
 * Extracts strictly bounded, non-collinear candidate votes from the 5 independent symbolic channels.
 */
export function extractDisciplineVotesV4(
  input: DisciplineVoteExtractionInput,
): ConvergenceVoteV4[] {
  const {
    baziDynamics,
    ziweiOverlay,
    westernOverlay,
    westernDynamics,
    xuankongOverlay,
    baguaPrimary,
    easternStance = 'neutral',
    balanceNeed,
    lifeStage = 'adult',
    minorSubStage,
  } = input;
  const voice = resolveAgeVoice(lifeStage, minorSubStage);
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
  const votes: ConvergenceVoteV4[] = [];

  // Helper: bind Ten God vote polarity directly to balanceNeed 喜忌 instead of hardcoding 七杀/劫财
  const resolveTenGodPolarity = (god: BaZiTenGod, fallback: VotePolarityV4): VotePolarityV4 => {
    if (balanceNeed) {
      const godEl = resolveTenGodElement(baziDynamics.dayMasterElement, god);
      if (balanceNeed.favorableElements.includes(godEl)) return 'catalytic_flow';
      if (balanceNeed.unfavorableElements.includes(godEl)) return 'tension_calibration';
    }
    if (god === '七杀' || god === '劫财') return 'tension_calibration';
    return fallback;
  };

  // 1. BaZi Ten Gods & Branch Interactions (bazi — natal personalized channel, capped to 1–2 highest-conviction domains)
  const baziCandidates: ConvergenceVoteV4[] = [];
  const baziFlowDefault: VotePolarityV4 =
    easternStance === 'strained' ? 'tension_calibration' : 'catalytic_flow';
  const lyGod = baziDynamics.periodTenGods.liuyueStemGod;
  const lnGod = baziDynamics.periodTenGods.liunianStemGod;
  const lyDomain = TENGOD_TO_DOMAIN[lyGod];
  const hasBaziStructuralHits = baziDynamics.interactions.length > 0;

  baziCandidates.push({
    channel: 'bazi',
    channelCn: '八字十神',
    traditionAxis: 'east_destiny',
    domain: lyDomain,
    polarity: resolveTenGodPolarity(lyGod, baziFlowDefault),
    strength: hasBaziStructuralHits ? 0.72 : 0.66,
    weight: CHANNEL_WEIGHT.bazi,
    badgeText: `八字·${lyGod}当令`,
    evidenceBrief: `流月${baziDynamics.periodTenGods.liuyueLabel}（${lyGod}）主事`,
  });

  if (hasBaziStructuralHits && TENGOD_TO_DOMAIN[lnGod] !== lyDomain) {
    baziCandidates.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: TENGOD_TO_DOMAIN[lnGod],
      polarity: resolveTenGodPolarity(lnGod, baziFlowDefault),
      strength: 0.58,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·流年${lnGod}`,
      evidenceBrief: `流年${baziDynamics.periodTenGods.liunianLabel}透${lnGod}`,
    });
  }

  for (const hit of baziDynamics.interactions) {
    let hitDomain: FocusDomainId = lyDomain;
    if (hit.affectedPillar.includes('月柱') || hit.label.includes('杀') || hit.label.includes('官')) {
      hitDomain = 'career';
    } else if (hit.label.includes('财')) {
      hitDomain = 'wealth';
    } else if (hit.affectedPillar.includes('日柱')) {
      hitDomain = 'relationships';
    } else if (hit.affectedPillar.includes('年柱')) {
      hitDomain = 'space_mobility';
    } else if (hit.affectedPillar.includes('时柱') || hit.label.includes('食')) {
      hitDomain = 'mindset_breakthrough';
    } else if (hit.kind === 'branch_punish' && hit.label.includes('三刑')) {
      hitDomain = 'wellbeing';
    }
    const pol: VotePolarityV4 = hit.tone === 'tension' ? 'tension_calibration' : 'catalytic_flow';
    baziCandidates.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: hitDomain,
      polarity: pol,
      strength:
        hit.kind === 'branch_clash' ||
        hit.kind === 'ten_god_combo' ||
        (hit.kind === 'branch_punish' && hit.label.includes('三刑'))
          ? 0.86
          : 0.74,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: formatCompactBaZiHitBadge(hit.label),
      evidenceBrief: hit.plainMeaning,
    });
  }

  // Twelve Life Stage 休整位 -> Wellbeing calibration signal (only when monthly branch is in 病/死/墓/绝 AND strained/tense)
  const restStages = new Set(['病', '死', '墓', '绝']);
  if (
    restStages.has(baziDynamics.periodTenGods.liuyueLifeStage) &&
    (easternStance === 'strained' || baziDynamics.interactions.some((h) => h.tone === 'tension'))
  ) {
    baziCandidates.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: 'wellbeing',
      polarity: 'tension_calibration',
      strength: 0.74,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·长生${baziDynamics.periodTenGods.liuyueLifeStage}位`,
      evidenceBrief: '日主行至静潜蓄能位，宜留白护续航',
    });
  }

  // P0-5: Personalized YiMa (三合局驿马) derived strictly from natal Year & Day branches
  const yearBranch = baziDynamics.natalPillars[0]?.ganZhi[1] ?? '';
  const dayBranch = baziDynamics.natalPillars[2]?.ganZhi[1] ?? '';
  const personalYiMaSet = new Set(
    [resolveYiMaBranch(yearBranch), resolveYiMaBranch(dayBranch)].filter(
      (b): b is string => Boolean(b),
    ),
  );
  const lyBranch = baziDynamics.periodTenGods.liuyueLabel[1] ?? '';
  if (personalYiMaSet.has(lyBranch)) {
    baziCandidates.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: 'space_mobility',
      polarity: baziFlowDefault,
      strength: 0.66,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·${lyBranch}月驿马动`,
      evidenceBrief: isNurturing
        ? '流月引动本命驿马，适合天气晴朗时短途户外见光，外出留足吃睡缓冲'
        : isYouth
          ? '流月引动本命驿马，适合研学拓展、户外运动或课外开阔眼界'
          : isSenior
            ? '流月引动本命驿马，适合晴好天气短途漫游、公园散步或访友茶叙，出行从容不赶路'
            : '流月引动本命驿马，利于换场调研与梳理出行排期',
    });
  }

  // P1-4: Deduplicate BaZi by (domain, polarity) and cap strictly to top 1–2 dominant domains (no carpet voting)
  const baziDedup = new Map<string, ConvergenceVoteV4>();
  for (const bv of baziCandidates) {
    const key = `${bv.domain}:${bv.polarity}`;
    const prev = baziDedup.get(key);
    if (!prev || bv.strength > prev.strength) baziDedup.set(key, bv);
  }
  const baziDomainRank = new Map<FocusDomainId, number>();
  for (const bv of baziDedup.values()) {
    baziDomainRank.set(bv.domain, Math.max(baziDomainRank.get(bv.domain) ?? 0, bv.strength));
  }
  const maxBaziDomains = hasBaziStructuralHits ? 2 : 1;
  const topBaziDomains = new Set(
    [...baziDomainRank.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, maxBaziDomains)
      .map(([dom]) => dom),
  );
  for (const bv of baziDedup.values()) {
    if (topBaziDomains.has(bv.domain)) votes.push(bv);
  }

  // 2. Zi Wei Dou Shu (ziwei — focused high-conviction votes, capped to prevent blanket flooding)
  const ziweiCandidates: ConvergenceVoteV4[] = [];
  const corePalaces = new Set<ZiWeiPalaceName>(['命宫', '官禄', '财帛', '夫妻', '疾厄']);

  // 2a. Three-layer Stacked Resonances (本命 × 大限 × 流年叠宫 — highest conviction!)
  for (const sr of ziweiOverlay.stackedResonances ?? []) {
    const dom = ZIWEI_PALACE_TO_DOMAIN[sr.palace];
    if (sr.polarity === 'dialectic') {
      ziweiCandidates.push({
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: dom,
        polarity: 'catalytic_flow',
        strength: 0.88,
        weight: CHANNEL_WEIGHT.ziwei,
        badgeText: `紫微·叠宫禄动${sr.palace}`,
        evidenceBrief: sr.summary,
      });
      ziweiCandidates.push({
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: dom,
        polarity: 'tension_calibration',
        strength: 0.88,
        weight: CHANNEL_WEIGHT.ziwei,
        badgeText: `紫微·叠宫忌警${sr.palace}`,
        evidenceBrief: sr.summary,
      });
    } else {
      ziweiCandidates.push({
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: dom,
        polarity: sr.polarity === 'tension' ? 'tension_calibration' : 'catalytic_flow',
        strength: 0.88,
        weight: CHANNEL_WEIGHT.ziwei,
        badgeText: `紫微·三层叠宫${sr.palace}`,
        evidenceBrief: sr.summary,
      });
    }
  }

  const formatPalaceName = (palace: string) => (palace.endsWith('宫') ? palace : `${palace}宫`);

  // 2b. Annual SiHua: always emit 化禄 & 化忌; emit 化权 only for core palaces
  for (const h of ziweiOverlay.annualSiHua) {
    if (h.type === '化科') continue;
    if (h.type === '化权' && !corePalaces.has(h.natalPalace)) continue;
    const dom = ZIWEI_PALACE_TO_DOMAIN[h.natalPalace];
    const pol: VotePolarityV4 = h.type === '化忌' ? 'tension_calibration' : 'catalytic_flow';
    ziweiCandidates.push({
      channel: 'ziwei',
      channelCn: '紫微斗数',
      traditionAxis: 'east_destiny',
      domain: dom,
      polarity: pol,
      strength: h.type === '化禄' || h.type === '化忌' ? 0.84 : 0.74,
      weight: CHANNEL_WEIGHT.ziwei,
      badgeText: `紫微·${h.star}${h.type}入${h.natalPalace}`,
      evidenceBrief: `流年${h.star}${h.type}照入本命${formatPalaceName(h.natalPalace)}`,
    });
  }

  // 2c. Monthly SiHua: strictly 化禄 & 化忌 on core palaces only (prevents multi-domain flooding)
  for (const h of ziweiOverlay.monthlySiHua) {
    if (h.type !== '化禄' && h.type !== '化忌') continue;
    if (!corePalaces.has(h.natalPalace)) continue;
    const dom = ZIWEI_PALACE_TO_DOMAIN[h.natalPalace];
    const pol: VotePolarityV4 = h.type === '化忌' ? 'tension_calibration' : 'catalytic_flow';
    ziweiCandidates.push({
      channel: 'ziwei',
      channelCn: '紫微斗数',
      traditionAxis: 'east_destiny',
      domain: dom,
      polarity: pol,
      strength: 0.76,
      weight: CHANNEL_WEIGHT.ziwei,
      badgeText: `紫微·流月${h.star}${h.type}`,
      evidenceBrief: `流月${h.star}${h.type}照入本命${formatPalaceName(h.natalPalace)}`,
    });
  }

  // 2d. Opposite-Palace Hua-Ji Clashes: keep only highest-impact annual/daxian clash on core palaces
  for (const opp of ziweiOverlay.oppositeJiClashes ?? []) {
    if (!opp.sourceLabel.startsWith('流年') && !opp.sourceLabel.startsWith('大限')) continue;
    if (!corePalaces.has(opp.impactedPalace)) continue;
    const dom = ZIWEI_PALACE_TO_DOMAIN[opp.impactedPalace];
    ziweiCandidates.push({
      channel: 'ziwei',
      channelCn: '紫微斗数',
      traditionAxis: 'east_destiny',
      domain: dom,
      polarity: 'tension_calibration',
      strength: 0.82,
      weight: CHANNEL_WEIGHT.ziwei,
      badgeText: `紫微·${opp.star}忌冲${opp.impactedPalace}`,
      evidenceBrief: opp.plainMeaning,
    });
  }

  // Deduplicate ZiWei by (domain, polarity) and focus on top <= 2 highest-conviction domains (preserving intra-domain 禄忌交战)
  const zwDedup = new Map<string, ConvergenceVoteV4>();
  for (const z of ziweiCandidates) {
    const key = `${z.domain}:${z.polarity}`;
    const prev = zwDedup.get(key);
    if (!prev || z.strength > prev.strength) {
      zwDedup.set(key, z);
    }
  }
  const zwDomainRank = new Map<FocusDomainId, number>();
  for (const z of zwDedup.values()) {
    zwDomainRank.set(z.domain, Math.max(zwDomainRank.get(z.domain) ?? 0, z.strength));
  }
  const topZwDomains = new Set(
    [...zwDomainRank.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([dom]) => dom),
  );
  const focusedZiWei = [...zwDedup.values()]
    .filter((z) => topZwDomains.has(z.domain))
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 4);
  votes.push(...focusedZiWei);

  // 3. Western Astrology Whole-Sign 12 Houses & Transit Dynamics (astro — natal personalized channel)
  const astroDomain = WESTERN_HOUSE_TO_DOMAIN[westernOverlay.natalHouseNumber] ?? 'career';
  const astroPol: VotePolarityV4 =
    westernDynamics === 'flow' || westernDynamics === 'reset'
      ? 'catalytic_flow'
      : 'tension_calibration';
  votes.push({
    channel: 'astro',
    channelCn: '西方占星',
    traditionAxis: 'west_astro',
    domain: astroDomain,
    polarity: astroPol,
    strength: westernDynamics === 'friction' || westernDynamics === 'flow' ? 0.9 : 0.82,
    weight: CHANNEL_WEIGHT.astro,
    badgeText: `星盘·${westernOverlay.transitPlanetCn}入第${westernOverlay.natalHouseNumber}宫`,
    evidenceBrief: `${westernOverlay.transitPlanetCn}落${westernOverlay.natalHouseTitle}，${westernOverlay.aspectSummary}`,
  });

  // 4. XuanKong Flying Star Space-Time Layer (strictly bounded at w = 0.85, high-conviction cross-domain gating)
  const topPref = xuankongOverlay.preferredPalaces[0];
  const topQuiet = xuankongOverlay.quietPalaces[0];
  const isSpaceTension = Boolean(topQuiet && xuankongOverlay.quietPalaces.length >= 2);
  votes.push({
    channel: 'xuankong',
    channelCn: '玄空飞星',
    traditionAxis: 'east_spacetime',
    domain: 'space_mobility',
    polarity: isSpaceTension ? 'tension_calibration' : 'catalytic_flow',
    strength: xuankongOverlay.specialComboBadge ? 0.82 : 0.7,
    weight: CHANNEL_WEIGHT.xuankong,
    badgeText: isSpaceTension
      ? `玄空·${topQuiet!.directionCn}宜守静`
      : topPref
        ? `玄空·${topPref.directionCn}${isNurturing ? '宜休憩' : isSenior ? '宜静养' : '宜专注'}`
        : '玄空·九宫方位场',
    evidenceBrief: xuankongOverlay.quickGlanceLine,
  });

  // P1-1: Align XuanKong palace.score thresholds strictly to xuankongEngine [-2.0, +2.5] scale (favorable_active >= 0.38)
  const isHighConvictionPalace = (p: XuanKongOverlayV4['palaces'][number]) =>
    p.isPersonalKuaMatch || p.palaceNumber === 5 || (p.state === 'favorable_active' && p.score >= 0.55);

  const hasOneFour = xuankongOverlay.palaces.some(
    (p) => isHighConvictionPalace(p) && p.comboLabel?.includes('一四同宫'),
  );
  const hasDoubleNine = xuankongOverlay.palaces.some(
    (p) => isHighConvictionPalace(p) && p.comboLabel?.includes('双九叠旺'),
  );
  const hasOneNine = xuankongOverlay.palaces.some(
    (p) => isHighConvictionPalace(p) && p.comboLabel?.includes('一九合十'),
  );
  const hasSixEight = xuankongOverlay.palaces.some(
    (p) => isHighConvictionPalace(p) && p.comboLabel?.includes('六八武辅'),
  );
  const hasOneSix = xuankongOverlay.palaces.some(
    (p) => isHighConvictionPalace(p) && p.comboLabel?.includes('一六共宗'),
  );
  const hasDoubleFive = xuankongOverlay.palaces.some(
    (p) =>
      (p.isPersonalKuaMatch || p.palaceNumber === 5 || p.isTaiSui || p.isSuiPo) &&
      (p.comboLabel?.includes('双五') || p.comboLabel?.includes('二五')),
  );
  const kuaNineHit = xuankongOverlay.palaces.find(
    (p) =>
      p.isPersonalKuaMatch &&
      p.state === 'favorable_active' &&
      p.score >= 0.38 &&
      p.annualStar !== 5 &&
      p.monthlyStar !== 5 &&
      (p.annualStar === 9 || p.monthlyStar === 9),
  );
  const kuaOneHit = xuankongOverlay.palaces.find(
    (p) =>
      p.isPersonalKuaMatch &&
      p.state === 'favorable_active' &&
      p.score >= 0.38 &&
      p.annualStar !== 5 &&
      p.monthlyStar !== 5 &&
      (p.annualStar === 1 || p.monthlyStar === 1),
  );
  const kuaFiveHit = xuankongOverlay.palaces.find(
    (p) => p.isPersonalKuaMatch && (p.annualStar === 5 || p.monthlyStar === 5),
  );

  if (hasOneFour) {
    votes.push({
      channel: 'xuankong',
      channelCn: '玄空飞星',
      traditionAxis: 'east_spacetime',
      domain: 'mindset_breakthrough',
      polarity: 'catalytic_flow',
      strength: 0.78,
      weight: CHANNEL_WEIGHT.xuankong,
      badgeText: isNurturing
        ? '玄空·一四温润启蒙'
        : isYouth
          ? '玄空·一四文昌助学'
          : isSenior
            ? '玄空·一四雅兴阅历'
            : '玄空·一四文昌同宫',
      evidenceBrief: isNurturing
        ? '一白四绿同宫，利绘本共读与感官温和启蒙'
        : isYouth
          ? '一白四绿同宫，利深度阅读、整理笔记与思维突破'
          : isSenior
            ? '一白四绿同宫，利居家读书看报、笔墨园艺与怡情养性'
            : '一白四绿同宫，利写作策谋与体系沉淀',
    });
  }
  if (hasDoubleNine || kuaNineHit) {
    votes.push({
      channel: 'xuankong',
      channelCn: '玄空飞星',
      traditionAxis: 'east_spacetime',
      domain: 'career',
      polarity: 'catalytic_flow',
      strength: hasDoubleNine ? 0.8 : 0.72,
      weight: CHANNEL_WEIGHT.xuankong,
      badgeText: hasDoubleNine
        ? '玄空·双九离火叠旺'
        : `玄空·九紫照命卦(${kuaNineHit!.directionCn})`,
      evidenceBrief: isNurturing
        ? '九紫明朗气场点亮日常活力，白天适合温和见光与轻松互动'
        : isYouth
          ? '九紫明朗气场点亮思维与表达，适合课堂展示、竞赛冲刺与特长亮相'
          : isSenior
            ? '九紫暖意明朗点亮居家喜气，适合晴日散步、亲友欢聚与舒心茶叙'
            : xuankongOverlay.periodNumber === 9
              ? '九运当旺九紫点亮格局与可见度，利公开亮相与推进主线'
              : '九紫右弼喜庆明火点亮格局与可见度，利公开亮相与推进主线',
    });
  }
  if (hasOneNine || hasSixEight) {
    votes.push({
      channel: 'xuankong',
      channelCn: '玄空飞星',
      traditionAxis: 'east_spacetime',
      domain: 'wealth',
      polarity: 'catalytic_flow',
      strength: 0.74,
      weight: CHANNEL_WEIGHT.xuankong,
      badgeText: hasOneNine
        ? '玄空·一九合十既济'
        : isNurturing
          ? '玄空·六八稳妥安养'
          : isYouth
            ? '玄空·六八扎实积累'
            : isSenior
              ? '玄空·六八稳妥康泰'
              : '玄空·六八武辅稳盘',
      evidenceBrief: isNurturing
        ? hasOneNine
          ? '水火既济合十，利日常饮食起居温润顺滑'
          : '六白八白相生，利作息平稳与扎实长身体'
        : isYouth
          ? hasOneNine
            ? '水火既济合十，利知识吸收与高效复习巩固'
            : '六白八白相生，利整理错题本与稳步夯实基础'
          : isSenior
            ? hasOneNine
              ? '水火既济合十，利饮食温润、气血调和与安稳起居'
              : '六白八白相生，利规律康养与居家从容蓄余'
            : hasOneNine
              ? '水火既济合十，利价值转化落袋'
              : '六白八白相生，利务实复盘与成果收尾',
    });
  }
  if (hasOneSix || kuaOneHit) {
    votes.push({
      channel: 'xuankong',
      channelCn: '玄空飞星',
      traditionAxis: 'east_spacetime',
      domain: 'relationships',
      polarity: 'catalytic_flow',
      strength: hasOneSix ? 0.74 : 0.68,
      weight: CHANNEL_WEIGHT.xuankong,
      badgeText: hasOneSix
        ? isNurturing
          ? '玄空·一六共宗呵护'
          : isYouth
            ? '玄空·一六师友相助'
            : isSenior
              ? '玄空·一六亲友和睦'
              : '玄空·一六共宗贵人'
        : `玄空·一白照命卦(${kuaOneHit!.directionCn})`,
      evidenceBrief: isNurturing
        ? '一白生气星动，利亲友疼爱、家人默契照看与舒心互动'
        : isYouth
          ? '一白生气星动，利师长点拨、同学结伴互助与家庭轻松沟通'
          : isSenior
            ? '一白生气星动，利老友茶叙、儿孙承欢与家人温情相伴'
            : '一白生气星动，利贵人引荐、伙伴沟通与顺畅对接',
    });
  }
  if (hasDoubleFive || kuaFiveHit) {
    votes.push({
      channel: 'xuankong',
      channelCn: '玄空飞星',
      traditionAxis: 'east_spacetime',
      domain: 'wellbeing',
      polarity: 'tension_calibration',
      strength: hasDoubleFive ? 0.8 : 0.7,
      weight: CHANNEL_WEIGHT.xuankong,
      badgeText: hasDoubleFive
        ? '玄空·双五静守减噪'
        : `玄空·五黄照命卦(${kuaFiveHit!.directionCn}宜静)`,
      evidenceBrief: '流时重滞星触及静守方位，提示减噪留白与稳守作息续航',
    });
  }

  // 5. I-Ching Later-Heaven Bagua (bagua — w = 0.70 seasonal posture; only crosses 0.55 gate when backed by structural hits)
  const bg = BAGUA_TO_DOMAINS[baguaPrimary];
  const bgCue = isNurturing
    ? NURTURING_BAGUA_CUE[baguaPrimary]
    : isYouth
      ? YOUTH_BAGUA_CUE[baguaPrimary]
      : isSenior
        ? SENIOR_BAGUA_CUE[baguaPrimary]
        : bg.cue;
  const hasActiveEastTrigger =
    hasBaziStructuralHits || (ziweiOverlay.stackedResonances?.length ?? 0) > 0;
  votes.push({
    channel: 'bagua',
    channelCn: '易学八卦',
    traditionAxis: 'east_spacetime',
    domain: bg.domain,
    polarity: bg.polarity,
    strength: hasActiveEastTrigger ? 0.68 : 0.52,
    weight: CHANNEL_WEIGHT.bagua,
    badgeText: bgCue,
    evidenceBrief: `当令「${bgCue}」节律`,
  });

  return votes;
}

/**
 * Pure deterministic 6-Domain Convergence Arbitrator:
 * - Strictly 1 best vote per (channel, domain) pair (zero intra-channel stuffing)
 * - Enforces High-Convergence Gate: N >= 3, natalChannels >= 2, per-vote strength >= 0.55, score >= 60
 * - Outputs 3 honest states: catalytic_flow, tension_calibration, dialectic_turning (外象开窗 x 内在刹车)
 */
export function computeMultiDisciplineConvergence(
  rawVotes: readonly ConvergenceVoteV4[],
  dayMasterBaselineLabel: string,
): MultiDisciplineConvergenceV4 {
  const domainScores: Record<FocusDomainId, number> = {
    career: 0,
    wealth: 0,
    relationships: 0,
    wellbeing: 0,
    space_mobility: 0,
    mindset_breakthrough: 0,
  };

  const qualified: ConvergenceFocusV4[] = [];
  const rawClusters: Omit<ConvergenceOverlapClusterV4, 'rank'>[] = [];

  for (const domain of FOCUS_DOMAINS) {
    // 1. Preserve intra-channel dialectic opposition (e.g. ZiWei 化禄 + 化忌 in the same palace/domain)
    // while keeping strictly 1 counted channel per (channel, domain) pair (zero channel-count stuffing).
    const channelPolarityMap = new Map<
      DisciplineChannelId,
      { flow?: ConvergenceVoteV4; tension?: ConvergenceVoteV4 }
    >();
    for (const v of rawVotes) {
      if (
        v.domain !== domain ||
        !Number.isFinite(v.strength) ||
        !Number.isFinite(v.weight) ||
        v.strength < 0.55 ||
        v.weight <= 0
      ) {
        continue;
      }
      const slot = channelPolarityMap.get(v.channel) ?? {};
      if (v.polarity === 'catalytic_flow') {
        if (!slot.flow || v.weight * v.strength > slot.flow.weight * slot.flow.strength) {
          slot.flow = v;
        }
      } else {
        if (!slot.tension || v.weight * v.strength > slot.tension.weight * slot.tension.strength) {
          slot.tension = v;
        }
      }
      channelPolarityMap.set(v.channel, slot);
    }

    const channelCount = channelPolarityMap.size;
    if (channelCount === 0) continue;

    const domainVotes: ConvergenceVoteV4[] = [];
    let wFlow = 0;
    let wTension = 0;
    const axes = new Set<string>();
    let natalChannelCount = 0;
    let hasIntraChannelDialectic = false;
    let hasZiWeiLuJiClash = false;

    for (const [channel, slot] of channelPolarityMap.entries()) {
      const flow = slot.flow;
      const tension = slot.tension;
      const isBothStrong =
        Boolean(flow && tension) && flow!.strength >= 0.72 && tension!.strength >= 0.72;

      if (isBothStrong && flow && tension) {
        hasIntraChannelDialectic = true;
        if (channel === 'ziwei') hasZiWeiLuJiClash = true;
        // Split weight across both polarities without inflating channelCount or total mass
        wFlow += flow.weight * flow.strength * 0.55;
        wTension += tension.weight * tension.strength * 0.55;
        axes.add(flow.traditionAxis);
        if (NATAL_CHANNELS.has(channel)) natalChannelCount += 1;
        domainVotes.push({
          ...tension,
          strength: Math.max(flow.strength, tension.strength),
          badgeText:
            channel === 'ziwei'
              ? '紫微·禄忌交战'
              : `${flow.channelCn.slice(0, 2)}·顺逆交锋`,
          evidenceBrief: `${flow.evidenceBrief}；同时${tension.evidenceBrief}`,
        });
      } else {
        const winner =
          flow && tension
            ? flow.weight * flow.strength >= tension.weight * tension.strength
              ? flow
              : tension
            : (flow ?? tension)!;
        const eff = winner.weight * winner.strength;
        if (winner.polarity === 'catalytic_flow') wFlow += eff;
        else wTension += eff;
        axes.add(winner.traditionAxis);
        if (NATAL_CHANNELS.has(channel)) natalChannelCount += 1;
        domainVotes.push(winner);
      }
    }

    const wTotal = wFlow + wTension;
    const coherence = wTotal > 0 ? Math.abs(wFlow - wTension) / wTotal : 0;

    // 2. Three honest states (intra-channel 化禄+化忌 forces explicit dialectic_turning!)
    let state: ConvergenceStateV4;
    let stateLabel: string;
    if (hasIntraChannelDialectic || coherence < 0.55) {
      state = 'dialectic_turning';
      stateLabel = hasZiWeiLuJiClash
        ? '禄忌交战 · 吉凶参半'
        : '动静交锋 · 破局关键点';
    } else if (wFlow >= wTension) {
      state = 'catalytic_flow';
      stateLabel = '顺势催化同频';
    } else {
      state = 'tension_calibration';
      stateLabel = '张力校准同频';
    }

    // 3. Three-axis transparent score capped strictly at 99 (preserving 1% human agency)
    const sMass = 72 * Math.min(1, wTotal / 3.6);
    const sPol =
      hasIntraChannelDialectic && natalChannelCount >= 3
        ? 16
        : coherence >= 0.55
          ? 16 * coherence
          : channelCount >= 3
            ? 8
            : 0;
    const sOrtho = 4 * axes.size;
    const score = Math.min(99, Math.round(sMass + sPol + sOrtho));
    domainScores[domain] = score;

    const sortedVotes = [...domainVotes].sort((a, b) => b.weight * b.strength - a.weight * a.strength);
    const meta = FOCUS_DOMAIN_META[domain];
    // P1-4: Raised high-conviction core-consensus gate (N >= 3 AND natal >= 2 AND score >= 72)
    const isCoreConsensus = channelCount >= 3 && natalChannelCount >= 2 && score >= 72;

    // 4. Hard High-Convergence Gate (Anti-Collinearity: N >= 3 AND natal >= 2 AND score >= 60)
    if (isCoreConsensus) {
      const flowNames = sortedVotes
        .filter((v) => v.polarity === 'catalytic_flow')
        .map((v) => v.channelCn)
        .join('、');
      const tensionNames = sortedVotes
        .filter((v) => v.polarity === 'tension_calibration')
        .map((v) => v.channelCn)
        .join('、');

      let oneLineTakeaway: string;
      if (state === 'catalytic_flow') {
        oneLineTakeaway = `${channelCount} 门独立体系同时指向「${meta.cn}」顺势推进：${meta.flowAction}`;
      } else if (state === 'tension_calibration') {
        oneLineTakeaway = `${channelCount} 门独立体系共同对「${meta.cn}」亮起校准灯：${meta.tensionAction}`;
      } else {
        oneLineTakeaway = `${flowNames || '顺势脉'}递来推力、${tensionNames || '风控脉'}同时提醒留白：${meta.dialecticAction}`;
      }

      qualified.push({
        domain,
        domainCn: meta.cn,
        state,
        stateLabel,
        score,
        channelCount,
        natalChannelCount,
        activeChannels: sortedVotes.map((v) => v.channel),
        votes: sortedVotes,
        headline: `${channelCount}/5 脉同频聚焦 · ${meta.cn}`,
        oneLineTakeaway,
      });
    }

    // 5. V4.1 Unified Cross-Discipline Overlap Clusters:
    // Include ALL core 3+ consensuses AND 2-discipline natal-backed echoes (strictly blocking public-only xuankong+bagua pairs)
    if (isCoreConsensus || (channelCount >= 2 && natalChannelCount >= 1)) {
      const channelNames = sortedVotes.map((v) => v.channelCn).join('、');
      const commonDesc =
        state === 'catalytic_flow'
          ? meta.flowCommon
          : state === 'tension_calibration'
            ? meta.tensionCommon
            : meta.dialecticCommon;
      const sharedCoreSummary = `「${channelNames}」这 ${channelCount} 门独立体系虽历法与排盘规则完全不同，却在此时空${commonDesc}`;

      rawClusters.push({
        tier: isCoreConsensus ? 'core_consensus' : 'echo_overlap',
        tierLabel: isCoreConsensus ? `${channelCount} 脉核心同频共识` : `${channelCount} 脉跨派呼应交集`,
        domain,
        domainCn: meta.cn,
        state,
        stateLabel,
        channelCount,
        natalChannelCount,
        score,
        sharedCoreSummary,
        proofLines: sortedVotes.map((v) => ({
          channel: v.channel,
          channelCn: v.channelCn,
          polarity: v.polarity,
          badgeText: v.badgeText,
          plainTakeaway: v.evidenceBrief,
        })),
      });
    }
  }

  qualified.sort((a, b) => b.score - a.score);
  const primaryFocus = qualified[0] ?? null;
  const secondaryFocus =
    qualified[1] && primaryFocus && primaryFocus.score - qualified[1].score <= 14
      ? qualified[1]
      : null;

  // Sort overlap clusters: core_consensus first, then natalChannelCount desc (so 2-natal East-West outranks 1-natal+2-public), then channelCount desc, then score desc
  rawClusters.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier === 'core_consensus' ? -1 : 1;
    if (b.natalChannelCount !== a.natalChannelCount) {
      return b.natalChannelCount - a.natalChannelCount;
    }
    if (b.channelCount !== a.channelCount) return b.channelCount - a.channelCount;
    return b.score - a.score;
  });
  const overlapClusters: ConvergenceOverlapClusterV4[] = rawClusters
    .slice(0, 3)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  let unifiedConsensusSummary: string;
  if (overlapClusters.length === 0) {
    unifiedConsensusSummary =
      `此时空五门典籍（八字、紫微、占星、玄空、易学）各自落在不同生活议题上，没有形成强制叠加的高压交叉点；结合「${dayMasterBaselineLabel}」底盘，按你自己的节奏平稳推进即可。`;
  } else if (overlapClusters.length === 1) {
    const c1 = overlapClusters[0]!;
    unifiedConsensusSummary = `跨派汇总后，本时段最明确的重叠焦点集中在「${c1.domainCn}」（${c1.tierLabel} · ${c1.stateLabel}）——无需逐个翻盘，直接抓住这一核心共识即可定调全局。`;
  } else {
    const c1 = overlapClusters[0]!;
    const c2 = overlapClusters[1]!;
    const tail =
      overlapClusters.length >= 3
        ? `，并在「${overlapClusters[2]!.domainCn}」形成第 3 处辅助呼应`
        : '';
    unifiedConsensusSummary = `跨派汇总后，五门典籍在此时空共有 ${overlapClusters.length} 处真实重叠：最核心的一致共识落在「${c1.domainCn}」（${c1.channelCount} 脉 · ${c1.stateLabel}），其次在「${c2.domainCn}」（${c2.channelCount} 脉 · ${c2.stateLabel}）形成呼应${tail}。`;
  }

  return {
    hasHighConvergence: primaryFocus !== null,
    primaryFocus,
    secondaryFocus,
    dispersedNote:
      '多脉分散运行期 · 当前各门体系能量分布平和，无强制单一高压焦点，可按你自己的节奏从容推进主线。',
    dayMasterBaselineLabel,
    domainScores,
    overlapClusters,
    unifiedConsensusSummary,
  };
}
