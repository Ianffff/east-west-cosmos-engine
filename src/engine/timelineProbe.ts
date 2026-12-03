import { DateTime } from 'luxon';
import knowledgeDict from '../data/knowledgeDict.json';
import { computeBaZiAndQuantification } from './bazi';
import type {
  BalanceNeedProfile,
  CosmosSnapshot,
  DignityStatus,
  ExactAspectDeg,
  FivePlanetId,
  LifeImpactMatrix,
  NatalAspectTarget,
  PlanetResonanceProfile,
  TaggedStatement,
  TimelineProbeResult,
  WuXing,
  ZodiacSignId,
} from '../../types/cosmos.schema';

const DAY_MS = 86_400_000;
const NEARBY_WINDOW_DAYS = 7;

const PLANET_CN: Record<FivePlanetId, string> = {
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
};

const TARGET_LABEL: Record<NatalAspectTarget, string> = {
  Sun: '太阳',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  ASC: '上升点',
};

const ASPECT_NAME_CN: Record<ExactAspectDeg, string> = {
  0: '合相（0°）',
  90: '刑相（90°）',
  120: '拱相（120°）',
  180: '冲相（180°）',
};

const ELEMENT_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

const STEM_ELEMENT: Readonly<Record<string, WuXing>> = {
  甲: 'wood',
  乙: 'wood',
  丙: 'fire',
  丁: 'fire',
  戊: 'earth',
  己: 'earth',
  庚: 'metal',
  辛: 'metal',
  壬: 'water',
  癸: 'water',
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

const DIGNITY_PRECEDENCE: readonly Exclude<DignityStatus, 'peregrine'>[] = [
  'domicile',
  'exaltation',
  'detriment',
  'fall',
] as const;

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function resolveClassicalDignity(planet: FivePlanetId, zodiacId: ZodiacSignId): DignityStatus {
  const table = knowledgeDict.classicalDignities[planet];
  for (const status of DIGNITY_PRECEDENCE) {
    if (table[status].includes(zodiacId)) {
      return status;
    }
  }
  return 'peregrine';
}

function formatDeltaLabel(deltaDays: number): string {
  const abs = Math.abs(deltaDays);
  if (abs < 0.25) return '当日精确触发';
  if (deltaDays > 0) return `${abs.toFixed(1)} 天后`;
  return `${abs.toFixed(1)} 天前`;
}

function computeEasternBalanceAlignment(
  balanceNeed: BalanceNeedProfile,
  pillars: Array<{ stem: string; branch: string; weight: number }>,
): { score: number; dominantElements: WuXing[] } {
  const elementTotals: Record<WuXing, number> = {
    wood: 0,
    fire: 0,
    earth: 0,
    metal: 0,
    water: 0,
  };
  let weightedScore = 0;
  let totalWeight = 0;

  for (const p of pillars) {
    const stemEl = STEM_ELEMENT[p.stem];
    const branchEl = BRANCH_ELEMENT[p.branch];
    if (stemEl) {
      const w = p.weight * 0.4;
      elementTotals[stemEl] += w;
      weightedScore += w * balanceNeed.scores[stemEl];
      totalWeight += w;
    }
    if (branchEl) {
      const w = p.weight * 0.6;
      elementTotals[branchEl] += w;
      weightedScore += w * balanceNeed.scores[branchEl];
      totalWeight += w;
    }
  }

  const dominantElements = (Object.entries(elementTotals) as Array<[WuXing, number]>)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([el]) => el);

  return {
    score: totalWeight > 0 ? weightedScore / totalWeight : 0,
    dominantElements,
  };
}

/**
 * Evaluates a single-axis space-time probe at any chosen UTC instant against a CosmosSnapshot.
 *
 * - Strictly delegates Eastern DaYun / LiuNian / LiuYue to Gate-1 `computeBaZiAndQuantification`.
 * - Resolves `activeDayun` strictly via `cycles.find((c) => c.index === currentDayunIndex)`
 *   to guarantee zero 0-based/1-based off-by-one drift.
 * - Filters active retrogrades (including ±3d station volatility bands), ±7d ingresses with
 *   classical dignity lookup from `knowledgeDict.json`, and ±7d exact natal aspects.
 * - Produces tagged East-West overlay summary and People / Work / Resources life impact matrix
 *   with 2 open-ended reflection questions.
 */
export function evaluateTimelineProbe(
  snapshot: CosmosSnapshot,
  probeUtcIso: string,
): TimelineProbeResult {
  const parsed = DateTime.fromISO(probeUtcIso, { zone: 'utc', setZone: true });
  if (!parsed.isValid) {
    throw new RangeError(`Invalid probe UTC ISO timestamp: ${probeUtcIso}`);
  }
  const probeMs = parsed.toMillis();
  const normalizedProbeUtcIso = new Date(probeMs).toISOString();
  const probeDateLabel = parsed.toFormat('yyyy年MM月dd日');

  // 1. Eastern timeline via Gate-1-certified BaZi engine
  const probedBaZi = computeBaZiAndQuantification(snapshot.layer1, normalizedProbeUtcIso).bazi;
  const { currentTimeline, dayun } = probedBaZi;
  const activeDayun =
    currentTimeline.currentDayunIndex === null
      ? null
      : (dayun.cycles.find((cycle) => cycle.index === currentTimeline.currentDayunIndex) ?? null);

  const eastern: TimelineProbeResult['eastern'] = {
    activeDayun,
    activeDayunProgress: currentTimeline.currentDayunProgress,
    liunian: {
      year: currentTimeline.liunian.year,
      stem: currentTimeline.liunian.stem,
      branch: currentTimeline.liunian.branch,
      ganZhi: currentTimeline.liunian.ganZhi,
    },
    liuyue: {
      stem: currentTimeline.liuyue.stem,
      branch: currentTimeline.liuyue.branch,
      ganZhi: currentTimeline.liuyue.ganZhi,
      solarTermName: currentTimeline.liuyue.solarTermName,
    },
  };

  // 2. Western transits active or within ±7 days around probeMs
  const { retrogrades, ingresses, aspects } = snapshot.layer1.transits;

  const activeRetrogrades: TimelineProbeResult['western']['activeRetrogrades'] = [];
  for (const window of retrogrades) {
    const srMs = Date.parse(window.stationRetrogradeUtc);
    const sdMs = Date.parse(window.stationDirectUtc);
    const srBandStart = Date.parse(window.retrogradeStationWindowStartUtc);
    const srBandEnd = Date.parse(window.retrogradeStationWindowEndUtc);
    const sdBandStart = Date.parse(window.directStationWindowStartUtc);
    const sdBandEnd = Date.parse(window.directStationWindowEndUtc);

    const inRetro = probeMs >= srMs && probeMs <= sdMs;
    const inSrBand = probeMs >= srBandStart && probeMs <= srBandEnd;
    const inSdBand = probeMs >= sdBandStart && probeMs <= sdBandEnd;

    if (!inRetro && !inSrBand && !inSdBand) {
      continue;
    }

    let phaseLabel = '逆行运行中';
    if (inSrBand && probeMs < srMs) {
      phaseLabel = '转逆停滞前夕（±3天高波动带）';
    } else if (inSrBand) {
      phaseLabel = '转逆停滞高波动带（逆行初期）';
    } else if (inSdBand && probeMs <= sdMs) {
      phaseLabel = '转顺停滞高波动带（逆行尾声）';
    } else if (inSdBand) {
      phaseLabel = '顺行恢复停滞带（±3天余波）';
    }

    activeRetrogrades.push({
      planet: window.planet,
      planetCn: PLANET_CN[window.planet],
      easternName: knowledgeDict.qizhengSiyu.qizheng[window.planet].easternName,
      isInStationBand: inSrBand || inSdBand,
      phaseLabel,
      window,
    });
  }

  const nearbyIngresses: TimelineProbeResult['western']['nearbyIngresses'] = [];
  for (const event of ingresses) {
    const deltaDays = roundTo((Date.parse(event.utcIso) - probeMs) / DAY_MS, 2);
    if (Math.abs(deltaDays) > NEARBY_WINDOW_DAYS) {
      continue;
    }
    const toSector = knowledgeDict.zodiacSectors[event.toSectorIndex];
    if (!toSector) continue;
    const dignity = resolveClassicalDignity(event.planet, toSector.zodiacId as ZodiacSignId);
    nearbyIngresses.push({
      event,
      planetCn: PLANET_CN[event.planet],
      easternName: knowledgeDict.qizhengSiyu.qizheng[event.planet].easternName,
      toZodiacCn: toSector.zodiacCn,
      dignityCn: knowledgeDict.dignityLabels[dignity],
      deltaDays,
    });
  }
  nearbyIngresses.sort(
    (a, b) => Math.abs(a.deltaDays) - Math.abs(b.deltaDays) || a.event.utcIso.localeCompare(b.event.utcIso),
  );

  const nearbyAspects: TimelineProbeResult['western']['nearbyAspects'] = [];
  for (const event of aspects) {
    const deltaDays = roundTo((Date.parse(event.exactUtcIso) - probeMs) / DAY_MS, 2);
    if (Math.abs(deltaDays) > NEARBY_WINDOW_DAYS) {
      continue;
    }
    nearbyAspects.push({
      event,
      planetCn: PLANET_CN[event.transitPlanet],
      easternName: knowledgeDict.qizhengSiyu.qizheng[event.transitPlanet].easternName,
      targetLabel: TARGET_LABEL[event.natalTarget],
      aspectNameCn: ASPECT_NAME_CN[event.aspectDeg],
      deltaDays,
    });
  }
  nearbyAspects.sort(
    (a, b) =>
      Math.abs(a.deltaDays) - Math.abs(b.deltaDays) ||
      a.event.exactUtcIso.localeCompare(b.event.exactUtcIso),
  );

  const western: TimelineProbeResult['western'] = {
    activeRetrogrades,
    nearbyIngresses,
    nearbyAspects,
  };

  // 3. East-West Overlay Fusion (BaZi balanceNeed + 5-planet resonanceWeight)
  const { bazi: natalBaZi, balanceNeed, resonanceProfiles } = snapshot.layer2;
  const easternPillars: Array<{ stem: string; branch: string; weight: number }> = [
    ...(activeDayun ? [{ stem: activeDayun.stem, branch: activeDayun.branch, weight: 0.45 }] : []),
    { stem: eastern.liunian.stem, branch: eastern.liunian.branch, weight: 0.3 },
    { stem: eastern.liuyue.stem, branch: eastern.liuyue.branch, weight: 0.25 },
  ];
  const easternAlignment = computeEasternBalanceAlignment(balanceNeed, easternPillars);

  const activePlanetSet = new Set<FivePlanetId>([
    ...activeRetrogrades.map((r) => r.planet),
    ...nearbyIngresses.map((i) => i.event.planet),
    ...nearbyAspects.map((a) => a.event.transitPlanet),
  ]);
  const rankedActiveProfiles: PlanetResonanceProfile[] = Array.from(activePlanetSet)
    .map((planet) => resonanceProfiles[planet])
    .sort((a, b) => b.resonanceWeight - a.resonanceWeight);

  const fallbackTopProfile = Object.values(resonanceProfiles).sort(
    (a, b) => b.resonanceWeight - a.resonanceWeight,
  )[0]!;
  const leadProfile = rankedActiveProfiles[0] ?? fallbackTopProfile;
  const leadPlanetCn = PLANET_CN[leadProfile.planet];

  const hasStationBand = activeRetrogrades.some((r) => r.isInStationBand);
  const hasMercuryRetro = activeRetrogrades.some((r) => r.planet === 'Mercury');
  const hasHardAspect = nearbyAspects.some(
    (a) => a.event.aspectDeg === 90 || a.event.aspectDeg === 180,
  );
  const hasFlowAspect = nearbyAspects.some(
    (a) => a.event.aspectDeg === 120 || a.event.aspectDeg === 0,
  );

  const isHotDryAntiWood =
    balanceNeed.seasonalClimate === 'hot_dry' &&
    balanceNeed.favorableElements.includes('water') &&
    balanceNeed.favorableElements.includes('metal') &&
    !balanceNeed.favorableElements.includes('wood');

  const hotDryClause = isHotDryAntiWood
    ? '本局属盛夏炎燥格局，调候以水润燥、金泄燥土为主，宜避燥火叠加，而非简单追求补齐占比偏低的元素。'
    : '';

  // Physical observation statement (strictly zero metaphysical words)
  const physicalDetails: string[] = [];
  if (activeRetrogrades.length > 0) {
    physicalDetails.push(
      `视逆行与停滞带：${activeRetrogrades
        .map((r) => `${r.planetCn}（${r.phaseLabel}）`)
        .join('、')}`,
    );
  }
  if (nearbyIngresses.length > 0) {
    physicalDetails.push(
      `前后 7 日黄道换座：${nearbyIngresses
        .slice(0, 3)
        .map((i) => `${i.planetCn}进入${i.toZodiacCn}（${formatDeltaLabel(i.deltaDays)}）`)
        .join('、')}`,
    );
  }
  if (nearbyAspects.length > 0) {
    physicalDetails.push(
      `前后 7 日精确角距：${nearbyAspects
        .slice(0, 3)
        .map((a) => `${a.planetCn}与本命${a.targetLabel}${a.aspectNameCn}（${formatDeltaLabel(a.deltaDays)}）`)
        .join('、')}`,
    );
  }
  const physicalSummaryText =
    physicalDetails.length > 0
      ? `探测时刻 ${probeDateLabel}（UTC ${normalizedProbeUtcIso}），当前处于「${eastern.liuyue.solarTermName}」节气段。天体观测记录：${physicalDetails.join('；')}。`
      : `探测时刻 ${probeDateLabel}（UTC ${normalizedProbeUtcIso}），当前处于「${eastern.liuyue.solarTermName}」节气段。前后 7 日内五大行星无视逆行停滞、30° 扇区边界跨越或精确本命角距事件，天象运行处于相对平稳区间。`;

  // Symbolic metaphor statement (Eastern DaYun/LiuNian/LiuYue + balanceNeed + Western resonanceWeight)
  const dayunDesc = activeDayun
    ? `${activeDayun.ganZhi}大运（${activeDayun.startYear}–${activeDayun.endYear}，进度 ${Math.round(eastern.activeDayunProgress * 100)}%）`
    : '起运前阶段';
  const dominantElCn = easternAlignment.dominantElements.map((el) => ELEMENT_CN[el]).join('、') || '平和';
  const easternToneText =
    easternAlignment.score > 0.12
      ? '与本命调候方向较为契合，利于顺势展开'
      : easternAlignment.score < -0.12
        ? '对本命调候形成一定张力，更宜留白缓冲与主动校准'
        : '整体趋于中和，重在把握自身节奏';
  const ingressDignityDesc =
    nearbyIngresses.length > 0
      ? `近期换座庙旺参考：${nearbyIngresses
          .slice(0, 2)
          .map((i) => `${i.planetCn}入${i.toZodiacCn}为${i.dignityCn}`)
          .join('、')}。`
      : '';
  const westernResonanceDesc =
    rankedActiveProfiles.length > 0
      ? `西方活跃行运以${rankedActiveProfiles
          .slice(0, 2)
          .map((p) => `${PLANET_CN[p.planet]}（${p.easternName}，本命共振 ${p.resonanceWeight.toFixed(2)} 倍）`)
          .join('、')}为主导。`
      : `当前无密集行运触发，日常节奏以本命高敏感行星${leadPlanetCn}（${leadProfile.easternName}，共振 ${leadProfile.resonanceWeight.toFixed(2)} 倍）为温和底色。`;

  const symbolicSummaryText =
    `东方时空落于${dayunDesc}、${eastern.liunian.year} ${eastern.liunian.ganZhi}流年与${eastern.liuyue.ganZhi}流月（${eastern.liuyue.solarTermName}当令），岁运主导之气偏重${dominantElCn}，相对本命${natalBaZi.dayMaster.stem}日主${easternToneText}。${hotDryClause}${westernResonanceDesc}${ingressDignityDesc}`;

  // Action reference summary
  const actionSummaryText = hasStationBand
    ? `当前正值${activeRetrogrades.map((r) => r.planetCn).join('、')}转向停滞高波动带，建议把重心放在核对信息、放慢节奏与保留可回退选项，待节点过后再做长期定案。`
    : hasHardAspect
      ? `前后一周存在精准张力相位叠加岁运流转，适合把外在摩擦视为校准优先级的信号，先聚焦最核心的一件事稳步推进。`
      : hasFlowAspect || easternAlignment.score > 0.12
        ? `当下岁运与行运整体呈现顺畅通道，适合梳理手头积累并启动一项边界清晰、可验证反馈的小步实践。`
        : `当前时空节奏相对舒缓，适合按既有计划稳步推进，同时留出安静复盘与身心休整的空间。`;

  const overlaySummary: TaggedStatement[] = [
    { tag: '[物理观测]', text: physicalSummaryText },
    { tag: '[符号隐喻]', text: symbolicSummaryText },
    { tag: '[行动参考]', text: actionSummaryText },
  ];

  // 4. Life Impact Matrix (People / Work / Resources + 2 Reflection Questions)
  const favorableText =
    balanceNeed.favorableElements.map((el) => ELEMENT_CN[el]).join('、') || '平和均衡';

  const peopleText = hasMercuryRetro
    ? `水星（辰星，本命共振 ${resonanceProfiles.Mercury.resonanceWeight.toFixed(2)} 倍）处于逆行或停滞带，叠加${eastern.liuyue.ganZhi}流月节律，沟通与理解容易出现时间差；重要对话建议多复述确认一次，倾听对方未说出口的前提，避免因急于表态产生情绪摩擦。`
    : hasHardAspect
      ? `前后一周的精确张力相位容易放大观点差异与关系边界议题，叠加${eastern.liunian.ganZhi}年${eastern.liuyue.ganZhi}月气息，与人协作时宜先对齐共同目标再谈分歧，把直觉反应转化为温和具体的沟通。`
      : `围绕${leadPlanetCn}（共振 ${leadProfile.resonanceWeight.toFixed(2)} 倍）与${activeDayun ? activeDayun.ganZhi : eastern.liunian.ganZhi}周期底色，人际互动整体偏于平稳清晰；可以主动联系一位值得信赖的伙伴交换近况，在真诚倾听中获得新的视角。`;

  const workText = hasStationBand
    ? `行星转向停滞带提醒事务推进宜“慢一步、稳三分”：优先复核关键文档、排期依赖与备份方案，把重要决策拆成可检验的小阶段，比盲目赶进度更能守住质量。`
    : hasHardAspect
      ? `工作与项目上可能遇到旧流程与新需求并行拉扯的时刻；可先选定一个反复卡顿的具体环节做定向微调，明确“当下只改一个变量”，以实证结果指导下一步取舍。`
      : easternAlignment.score > 0.12 || hasFlowAspect
        ? `当前岁运与本命调候（偏宜${favorableText}之清润秩序）及行运节奏较为呼应，适合推进酝酿已久的重点任务、整理阶段性成果，并为下一阶段设定清晰可衡量的里程碑。`
        : `在${eastern.liunian.ganZhi}年与${eastern.liuyue.ganZhi}月的平稳过渡期，工作重心宜放在夯实基本功、清理积压细节与复盘近期得失，以稳健节拍维持长期产出。`;

  const resourcesText = isHotDryAntiWood
    ? `针对本局盛夏炎燥底色（调候偏宜水润与金清），日常精力与环境安排重在“降温留白、精简聚焦”：减少多线程消耗与过度社交，把时间、注意力与生活空间整理得清爽有序，通过充足休眠与规律作息维持内在清明。`
    : easternAlignment.score < -0.12 || hasStationBand
      ? `当下内外环境变化节奏偏密，对个人精力与资源的考验在于“防过载”：建议主动为日程保留弹性缓冲，先清理非必要的精力支出与冗余物品，确保核心事务拥有稳定供给。`
      : `当前环境与个人精力配置相对顺手，适合梳理时间、专注力与生活工具的投入产出，把有限资源集中到最能带来长期复利的习惯与能力建设上。`;

  const reflectionQuestions: string[] = [
    hasStationBand || hasHardAspect
      ? `在「${eastern.liunian.ganZhi}年 · ${eastern.liuyue.ganZhi}月」与${leadPlanetCn}节律交汇的这几天，哪一件看似卡住的事其实在提醒你放慢脚步、重新确认边界？`
      : `站在「${activeDayun ? activeDayun.ganZhi + '大运' : eastern.liunian.ganZhi + '流年'} · ${eastern.liuyue.ganZhi}月」的当下坐标，哪一项正在顺势生长的微小改变最值得你在未来两周持续投入？`,
    `如果把今天的天时地利当作一面镜子，你在“与人沟通、手头事务、自身精力分配”三者之中，最想先做出哪一个温和而具体的微调？`,
  ];

  const impactOnLife: LifeImpactMatrix = {
    people: { tag: '[行动参考]', text: peopleText },
    work: { tag: '[行动参考]', text: workText },
    resources: { tag: '[行动参考]', text: resourcesText },
    reflectionQuestions,
  };

  return {
    probeUtcIso: normalizedProbeUtcIso,
    probeDateLabel,
    eastern,
    western,
    overlaySummary,
    impactOnLife,
  };
}
