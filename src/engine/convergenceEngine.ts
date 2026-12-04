import type {
  BalanceNeedProfile,
  BaZiPeriodDynamicsV35,
  BaZiTenGod,
  ConvergenceFocusV4,
  ConvergenceStateV4,
  ConvergenceVoteV4,
  DisciplineChannelId,
  FocusDomainId,
  LaterHeavenBaguaId,
  MultiDisciplineConvergenceV4,
  VotePolarityV4,
  WesternHouseTransitV35,
  XuanKongOverlayV4,
  ZiWeiPalaceName,
  ZiWeiTransitOverlayV35,
} from '../../types/cosmos.schema';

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
  { cn: string; flowAction: string; tensionAction: string; dialecticAction: string }
> = {
  career: {
    cn: '事业格局',
    flowAction: '趁多维顺风把核心主业成果和专业判断亮上台面，主动推进关键节点。',
    tensionAction: '围绕职责边界与阶段目标做减法校准，先把最硬的一块交付打牢再谈扩权。',
    dialecticAction: '外部舞台与考核压力并存——大胆承接主线担当，同时把权责和交付标准写清留痕。',
  },
  wealth: {
    cn: '财富资源',
    flowAction: '把已有积累和人脉势能转化为可量化的变现交付，务实落袋。',
    tensionAction: '放慢大额投入与新增承诺节奏，逐条核查账目、预算与隐性成本。',
    dialecticAction: '资源流动机会与风控警示同步亮灯——可以谈合作拓收入，但合同条款与现金流务必双人复核。',
  },
  relationships: {
    cn: '关系协作',
    flowAction: '主动约见核心搭档、伴侣或关键伙伴深聊一次，把默契敲定为具体共识。',
    tensionAction: '重要沟通先降温后表态，避免情绪化硬顶，用书面纪要消解期待落差。',
    dialecticAction: '人际热度与磨合张力交织——积极敞开对话链接盟友，同时守住彼此清晰的边界与底线。',
  },
  wellbeing: {
    cn: '身心作息',
    flowAction: '顺应舒展节律优化日常工作流与作息秩序，为下一轮冲刺蓄满电量。',
    tensionAction: '果断削减 20% 边缘杂务与熬夜透支，用高质量睡眠与留白给系统彻底复位。',
    dialecticAction: '外务推进与内在续航同时提醒——保持主线运转，但每天固定留出一段完全脱网的恢复时间。',
  },
  space_mobility: {
    cn: '居家空间与出行',
    flowAction: '利于借出行、换场调研或优化居家办公环境打开新视野与新灵感。',
    tensionAction: '行程排期多留缓冲余量、核实票务与动线，居家保持清静整洁、暂缓大动干戈。',
    dialecticAction: '变动外拓与后方稳盘并重——外部行程可有序推进，同时先安顿好大本营与备选预案。',
  },
  mindset_breakthrough: {
    cn: '思维跃迁与破局',
    flowAction: '趁思路通达把沉淀已久的创意、写作或新解法做成可验证的最小作品发布出来。',
    tensionAction: '停止在脑海里反复内耗推演，把大难题拆成 1 个 15 分钟可落笔的微动作破冰。',
    dialecticAction: '灵感爆发与细节挑剔同场——先放手产出初稿打开缺口，再抽离出来冷静做二次打磨。',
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

const YIMA_BRANCHES = new Set<string>(['寅', '申', '巳', '亥']);

export interface DisciplineVoteExtractionInput {
  baziDynamics: BaZiPeriodDynamicsV35;
  ziweiOverlay: ZiWeiTransitOverlayV35;
  westernOverlay: WesternHouseTransitV35;
  westernDynamics: 'flow' | 'friction' | 'review' | 'reset';
  xuankongOverlay: XuanKongOverlayV4;
  baguaPrimary: LaterHeavenBaguaId;
  easternStance: 'favorable' | 'neutral' | 'strained';
  balanceNeed: BalanceNeedProfile;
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
    easternStance,
  } = input;
  const votes: ConvergenceVoteV4[] = [];

  // 1. BaZi Ten Gods & Branch Interactions (bazi — natal personalized channel)
  const baziFlowDefault: VotePolarityV4 =
    easternStance === 'strained' ? 'tension_calibration' : 'catalytic_flow';
  const lyGod = baziDynamics.periodTenGods.liuyueStemGod;
  const lnGod = baziDynamics.periodTenGods.liunianStemGod;
  const lyDomain = TENGOD_TO_DOMAIN[lyGod];
  votes.push({
    channel: 'bazi',
    channelCn: '八字十神',
    traditionAxis: 'east_destiny',
    domain: lyDomain,
    polarity:
      lyGod === '七杀' || lyGod === '劫财' || easternStance === 'strained'
        ? 'tension_calibration'
        : 'catalytic_flow',
    strength: 0.72,
    weight: CHANNEL_WEIGHT.bazi,
    badgeText: `八字·${lyGod}当令`,
    evidenceBrief: `流月${baziDynamics.periodTenGods.liuyueLabel}（${lyGod}）主事`,
  });

  if (TENGOD_TO_DOMAIN[lnGod] !== lyDomain) {
    votes.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: TENGOD_TO_DOMAIN[lnGod],
      polarity: lnGod === '七杀' || lnGod === '劫财' ? 'tension_calibration' : baziFlowDefault,
      strength: 0.62,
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
    }
    const pol: VotePolarityV4 = hit.tone === 'tension' ? 'tension_calibration' : 'catalytic_flow';
    votes.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: hitDomain,
      polarity: pol,
      strength: hit.kind === 'branch_clash' || hit.kind === 'ten_god_combo' ? 0.86 : 0.74,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·${hit.label.slice(0, 12)}`,
      evidenceBrief: hit.plainMeaning,
    });
  }

  // Twelve Life Stage 休整位 -> Wellbeing calibration signal (only when monthly branch is genuinely in 病/死/墓/绝)
  const restStages = new Set(['病', '死', '墓', '绝']);
  if (restStages.has(baziDynamics.periodTenGods.liuyueLifeStage)) {
    votes.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: 'wellbeing',
      polarity: 'tension_calibration',
      strength: 0.76,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·长生${baziDynamics.periodTenGods.liuyueLifeStage}位`,
      evidenceBrief: '日主行至静潜蓄能位，宜留白护续航',
    });
  }

  // YiMa (驿马) movement branch cue -> Space & Mobility
  const lyBranch = baziDynamics.periodTenGods.liuyueLabel[1] ?? '';
  if (YIMA_BRANCHES.has(lyBranch)) {
    votes.push({
      channel: 'bazi',
      channelCn: '八字十神',
      traditionAxis: 'east_destiny',
      domain: 'space_mobility',
      polarity: baziFlowDefault,
      strength: 0.62,
      weight: CHANNEL_WEIGHT.bazi,
      badgeText: `八字·${lyBranch}月驿马动`,
      evidenceBrief: '驿马星动，利于换场调研与梳理出行排期',
    });
  }

  // 2. Zi Wei Dou Shu (ziwei — natal personalized channel)
  const annMingDomain = ZIWEI_PALACE_TO_DOMAIN[ziweiOverlay.liunianMingNatalPalace];
  votes.push({
    channel: 'ziwei',
    channelCn: '紫微斗数',
    traditionAxis: 'east_destiny',
    domain: annMingDomain,
    polarity: 'catalytic_flow',
    strength: 0.64,
    weight: CHANNEL_WEIGHT.ziwei,
    badgeText: `紫微·流年入${ziweiOverlay.liunianMingNatalPalace}`,
    evidenceBrief: `流年命宫走入本命「${ziweiOverlay.liunianMingNatalPalace}宫」`,
  });

  const sihuaPool = [
    ...ziweiOverlay.annualSiHua.map((h) => ({ h, weightBoost: 0.84, prefix: '流年' })),
    ...ziweiOverlay.monthlySiHua.map((h) => ({ h, weightBoost: 0.8, prefix: '流月' })),
  ];
  for (const { h, weightBoost, prefix } of sihuaPool) {
    const dom = ZIWEI_PALACE_TO_DOMAIN[h.natalPalace];
    const pol: VotePolarityV4 = h.type === '化忌' ? 'tension_calibration' : 'catalytic_flow';
    votes.push({
      channel: 'ziwei',
      channelCn: '紫微斗数',
      traditionAxis: 'east_destiny',
      domain: dom,
      polarity: pol,
      strength: h.type === '化禄' || h.type === '化忌' ? weightBoost : 0.72,
      weight: CHANNEL_WEIGHT.ziwei,
      badgeText: `紫微·${h.star}${h.type}入${h.natalPalace}`,
      evidenceBrief: `${prefix}${h.star}${h.type}照入本命${h.natalPalace}宫`,
    });
  }

  for (const opp of ziweiOverlay.oppositeJiClashes ?? []) {
    const dom = ZIWEI_PALACE_TO_DOMAIN[opp.impactedPalace];
    votes.push({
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

  // 4. Period-9 XuanKong Flying Star Space-Time Layer (xuankong — public × personal Kua & balanceNeed)
  const topPref = xuankongOverlay.preferredPalaces[0];
  const topQuiet = xuankongOverlay.quietPalaces[0];
  // Primary home domain: space_mobility (weight 1.00)
  votes.push({
    channel: 'xuankong',
    channelCn: '玄空飞星',
    traditionAxis: 'east_spacetime',
    domain: 'space_mobility',
    polarity: topQuiet && xuankongOverlay.quietPalaces.length >= 2 ? 'tension_calibration' : 'catalytic_flow',
    strength: xuankongOverlay.specialComboBadge ? 0.82 : 0.7,
    weight: 1.0,
    badgeText: topPref ? `玄空·${topPref.directionCn}宜专注` : '玄空·九宫方位场',
    evidenceBrief: xuankongOverlay.quickGlanceLine,
  });

  // Cross-domain star-combo & personal-Kua signals (strictly bounded at w=0.85, never able to pass gate without >=2 natal channels!)
  const hasOneFour = xuankongOverlay.palaces.some((p) => p.comboLabel?.includes('一四同宫'));
  const hasDoubleNine = xuankongOverlay.palaces.some((p) => p.comboLabel?.includes('双九叠旺'));
  const hasOneNine = xuankongOverlay.palaces.some((p) => p.comboLabel?.includes('一九合十'));
  const hasSixEight = xuankongOverlay.palaces.some((p) => p.comboLabel?.includes('六八武辅'));
  const hasOneSix = xuankongOverlay.palaces.some((p) => p.comboLabel?.includes('一六共宗'));
  const hasDoubleFive = xuankongOverlay.palaces.some(
    (p) => p.comboLabel?.includes('双五') || p.comboLabel?.includes('二五'),
  );
  const kuaNineHit = xuankongOverlay.palaces.find(
    (p) => p.isPersonalKuaMatch && (p.annualStar === 9 || p.monthlyStar === 9),
  );
  const kuaOneHit = xuankongOverlay.palaces.find(
    (p) => p.isPersonalKuaMatch && (p.annualStar === 1 || p.monthlyStar === 1),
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
      badgeText: '玄空·一四文昌同宫',
      evidenceBrief: '一白四绿同宫，利写作策谋与体系沉淀',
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
      evidenceBrief: '九运当旺九紫点亮格局与可见度，利公开亮相与推进主线',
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
      badgeText: hasOneNine ? '玄空·一九合十既济' : '玄空·六八武辅稳盘',
      evidenceBrief: hasOneNine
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
        ? '玄空·一六共宗贵人'
        : `玄空·一白照命卦(${kuaOneHit!.directionCn})`,
      evidenceBrief: '一白生气星动，利贵人引荐、伙伴沟通与顺畅对接',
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

  // 5. I-Ching Later-Heaven Bagua (bagua — w = 0.70 seasonal posture)
  const bg = BAGUA_TO_DOMAINS[baguaPrimary];
  votes.push({
    channel: 'bagua',
    channelCn: '易学八卦',
    traditionAxis: 'east_spacetime',
    domain: bg.domain,
    polarity: bg.polarity,
    strength: 0.72,
    weight: CHANNEL_WEIGHT.bagua,
    badgeText: bg.cue,
    evidenceBrief: `当令「${bg.cue}」节律`,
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

  for (const domain of FOCUS_DOMAINS) {
    // 1. Deduplicate: keep strictly the single strongest vote per channel (s >= 0.55)
    const bestByChannel = new Map<DisciplineChannelId, ConvergenceVoteV4>();
    for (const v of rawVotes) {
      if (v.domain !== domain || v.strength < 0.55) continue;
      const existing = bestByChannel.get(v.channel);
      if (!existing || v.strength > existing.strength) {
        bestByChannel.set(v.channel, v);
      }
    }

    const domainVotes = [...bestByChannel.values()];
    const channelCount = domainVotes.length;
    if (channelCount === 0) continue;

    let wFlow = 0;
    let wTension = 0;
    const axes = new Set<string>();
    let natalChannelCount = 0;

    for (const v of domainVotes) {
      const eff = v.weight * v.strength;
      if (v.polarity === 'catalytic_flow') wFlow += eff;
      else wTension += eff;
      axes.add(v.traditionAxis);
      if (NATAL_CHANNELS.has(v.channel)) natalChannelCount += 1;
    }

    const wTotal = wFlow + wTension;
    const coherence = wTotal > 0 ? Math.abs(wFlow - wTension) / wTotal : 0;

    // 2. Three honest states
    let state: ConvergenceStateV4;
    let stateLabel: string;
    if (coherence >= 0.55 && wFlow >= wTension) {
      state = 'catalytic_flow';
      stateLabel = '顺势催化同频';
    } else if (coherence >= 0.55 && wTension > wFlow) {
      state = 'tension_calibration';
      stateLabel = '张力校准同频';
    } else {
      state = 'dialectic_turning';
      stateLabel = '动静交锋 · 破局关键点';
    }

    // 3. Three-axis transparent score capped strictly at 99 (preserving 1% human agency)
    const sMass = 72 * Math.min(1, wTotal / 3.6);
    const sPol = coherence >= 0.55 ? 16 * coherence : channelCount >= 3 ? 8 : 0;
    const sOrtho = 4 * axes.size;
    const score = Math.min(99, Math.round(sMass + sPol + sOrtho));
    domainScores[domain] = score;

    // 4. Hard High-Convergence Gate (Anti-Collinearity: N >= 3 AND natal >= 2 AND score >= 60)
    if (channelCount >= 3 && natalChannelCount >= 2 && score >= 60) {
      const meta = FOCUS_DOMAIN_META[domain];
      const flowNames = domainVotes
        .filter((v) => v.polarity === 'catalytic_flow')
        .map((v) => v.channelCn)
        .join('、');
      const tensionNames = domainVotes
        .filter((v) => v.polarity === 'tension_calibration')
        .map((v) => v.channelCn)
        .join('、');

      let oneLineTakeaway: string;
      if (state === 'catalytic_flow') {
        oneLineTakeaway = `${channelCount} 门独立体系同时指向「${meta.cn}」顺势推进：${meta.flowAction}`;
      } else if (state === 'tension_calibration') {
        oneLineTakeaway = `${channelCount} 门独立体系共同对「${meta.cn}」亮起校准灯：${meta.tensionAction}`;
      } else {
        oneLineTakeaway = `${flowNames || '顺势脉'}递来推力、${tensionNames || '风控脉'}同时提醒留白——${meta.dialecticAction}`;
      }

      qualified.push({
        domain,
        domainCn: meta.cn,
        state,
        stateLabel,
        score,
        channelCount,
        natalChannelCount,
        activeChannels: domainVotes.map((v) => v.channel),
        votes: domainVotes.sort((a, b) => b.weight * b.strength - a.weight * a.strength),
        headline: `${channelCount}/5 脉同频聚焦 · ${meta.cn}`,
        oneLineTakeaway,
      });
    }
  }

  qualified.sort((a, b) => b.score - a.score);
  const primaryFocus = qualified[0] ?? null;
  const secondaryFocus =
    qualified[1] && primaryFocus && primaryFocus.score - qualified[1].score <= 14
      ? qualified[1]
      : null;

  return {
    hasHighConvergence: primaryFocus !== null,
    primaryFocus,
    secondaryFocus,
    dispersedNote:
      '多脉分散运行期 · 当前各门体系能量分布平和，无强制单一高压焦点，可按你自己的节奏从容推进主线。',
    dayMasterBaselineLabel,
    domainScores,
  };
}
