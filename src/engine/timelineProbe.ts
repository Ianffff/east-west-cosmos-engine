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
const NEARBY_WINDOW_MS = NEARBY_WINDOW_DAYS * DAY_MS;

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
  MC: '中天(MC)',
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

    let phaseLabel = '视逆行运行中';
    if (inSrBand && probeMs < srMs) {
      phaseLabel = '转逆停滞窗口（转逆前 ±3 日）';
    } else if (inSrBand) {
      phaseLabel = '转逆停滞窗口（转逆后 ±3 日）';
    } else if (inSdBand && probeMs <= sdMs) {
      phaseLabel = '转顺停滞窗口（转顺前 ±3 日）';
    } else if (inSdBand) {
      phaseLabel = '转顺停滞窗口（转顺后 ±3 日）';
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
    // V2-04: filter strictly by raw UTC millisecond distance before display rounding
    const deltaMs = Date.parse(event.utcIso) - probeMs;
    if (Math.abs(deltaMs) > NEARBY_WINDOW_MS) {
      continue;
    }
    const deltaDays = roundTo(deltaMs / DAY_MS, 2);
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
    (a, b) =>
      Math.abs(Date.parse(a.event.utcIso) - probeMs) -
        Math.abs(Date.parse(b.event.utcIso) - probeMs) ||
      a.event.utcIso.localeCompare(b.event.utcIso),
  );

  const nearbyAspects: TimelineProbeResult['western']['nearbyAspects'] = [];
  for (const event of aspects) {
    // V2-04: filter strictly by raw UTC millisecond distance before display rounding
    const deltaMs = Date.parse(event.exactUtcIso) - probeMs;
    if (Math.abs(deltaMs) > NEARBY_WINDOW_MS) {
      continue;
    }
    const deltaDays = roundTo(deltaMs / DAY_MS, 2);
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
      Math.abs(Date.parse(a.event.exactUtcIso) - probeMs) -
        Math.abs(Date.parse(b.event.exactUtcIso) - probeMs) ||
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

  // V2-09: Physical observation statement (strictly observable UTC facts, zero subjective or symbolic claims)
  const physicalDetails: string[] = [];
  if (activeRetrogrades.length > 0) {
    physicalDetails.push(
      `视逆行与停滞窗口：${activeRetrogrades
        .map((r) => {
          const inSr =
            probeMs >= Date.parse(r.window.retrogradeStationWindowStartUtc) &&
            probeMs <= Date.parse(r.window.retrogradeStationWindowEndUtc);
          const inSd =
            probeMs >= Date.parse(r.window.directStationWindowStartUtc) &&
            probeMs <= Date.parse(r.window.directStationWindowEndUtc);
          if (inSr) {
            return `${r.planetCn}处于${r.phaseLabel}（±3 日 UTC 边界：${r.window.retrogradeStationWindowStartUtc} 至 ${r.window.retrogradeStationWindowEndUtc}）`;
          }
          if (inSd) {
            return `${r.planetCn}处于${r.phaseLabel}（±3 日 UTC 边界：${r.window.directStationWindowStartUtc} 至 ${r.window.directStationWindowEndUtc}）`;
          }
          return `${r.planetCn}处于${r.phaseLabel}（逆行 UTC 区间：${r.window.stationRetrogradeUtc} 至 ${r.window.stationDirectUtc}）`;
        })
        .join('、')}`,
    );
  }
  if (nearbyIngresses.length > 0) {
    physicalDetails.push(
      `前后 7 日黄道换座：${nearbyIngresses
        .slice(0, 3)
        .map((i) => `${i.planetCn}于 ${i.event.utcIso} 进入${i.toZodiacCn}（${formatDeltaLabel(i.deltaDays)}）`)
        .join('、')}`,
    );
  }
  if (nearbyAspects.length > 0) {
    physicalDetails.push(
      `前后 7 日精确角距：${nearbyAspects
        .slice(0, 3)
        .map((a) => `${a.planetCn}于 ${a.event.exactUtcIso} 与本命${a.targetLabel}形成${a.aspectNameCn}（${formatDeltaLabel(a.deltaDays)}）`)
        .join('、')}`,
    );
  }
  const physicalSummaryText =
    physicalDetails.length > 0
      ? `探测时刻 ${probeDateLabel}（UTC ${normalizedProbeUtcIso}），当前处于「${eastern.liuyue.solarTermName}」节气段。天体观测记录：${physicalDetails.join('；')}。`
      : `探测时刻 ${probeDateLabel}（UTC ${normalizedProbeUtcIso}），当前处于「${eastern.liuyue.solarTermName}」节气段。前后 7 日内五大行星无视逆行、±3 日停滞窗口、30° 扇区边界跨越或精确本命角距事件。`;

  // Symbolic metaphor statement (Eastern DaYun/LiuNian/LiuYue + balanceNeed + Western resonanceWeight)
  const dayunDesc = activeDayun
    ? `${activeDayun.ganZhi}大运（${activeDayun.startYear}–${activeDayun.endYear}，进度 ${Math.round(eastern.activeDayunProgress * 100)}%）`
    : '起运前阶段';
  const dominantElCn = easternAlignment.dominantElements.map((el) => ELEMENT_CN[el]).join('、') || '平和';
  const easternToneText =
    easternAlignment.score > 0.12
      ? '在东方符号框架下与本命调候方向较为契合'
      : easternAlignment.score < -0.12
        ? '在东方符号框架下与本命调候存在张力，常用来提示留白缓冲与主动校准'
        : '在东方符号框架下整体趋于中和，重在把握自身节奏';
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
      : `当前无密集行运触发，可结合本命高敏感行星${leadPlanetCn}（${leadProfile.easternName}，共振 ${leadProfile.resonanceWeight.toFixed(2)} 倍）作为温和参照。`;
  const retrogradeSymbolCue = hasMercuryRetro
    ? `在东西方符号隐喻框架下，水星（辰星，本命共振 ${resonanceProfiles.Mercury.resonanceWeight.toFixed(2)} 倍）逆行或停滞窗口叠加${eastern.liuyue.ganZhi}流月节律，常用来提示放慢沟通与信息核对节奏。`
    : hasStationBand
      ? `在占星符号传统中，${activeRetrogrades.map((r) => r.planetCn).join('、')}转向停滞窗口常被视作放缓步伐、回看细节的节律提醒。`
      : '';

  const symbolicSummaryText =
    `东方时空落于${dayunDesc}、${eastern.liunian.year} ${eastern.liunian.ganZhi}流年与${eastern.liuyue.ganZhi}流月（${eastern.liuyue.solarTermName}当令），岁运主导之气偏重${dominantElCn}，相对本命${natalBaZi.dayMaster.stem}日主${easternToneText}。${hotDryClause}${westernResonanceDesc}${retrogradeSymbolCue}${ingressDignityDesc}`;

  // Action reference summary (optional, verifiable everyday choices)
  const actionSummaryText = hasStationBand
    ? `借${activeRetrogrades.map((r) => r.planetCn).join('、')}停滞窗口作为自我提醒，可以选择把重心放在核对已有信息、放慢节奏与保留可回退选项，再依据实际反馈推进下一步。`
    : hasHardAspect
      ? `借前后一周的精确角距节点作为校准时钟，可以先梳理当下待办的优先级，选定最核心的一件事做小步验证。`
      : hasFlowAspect || easternAlignment.score > 0.12
        ? `可以梳理手头已有积累，选定一件边界清晰、可检验反馈的小步实践稳步推进。`
        : `可以按既有计划稳步推进日常安排，同时为自己留出安静复盘与休整的时间。`;

  const overlaySummary: TaggedStatement[] = [
    { tag: '[物理观测]', text: physicalSummaryText },
    { tag: '[符号隐喻]', text: symbolicSummaryText },
    { tag: '[行动参考]', text: actionSummaryText },
  ];

  // 4. Life Impact Matrix (People / Work / Resources + 2 Reflection Questions)
  // Strictly optional, verifiable everyday choices without causal assertions.
  const peopleText = hasMercuryRetro
    ? `在重要对话、邮件或跨团队协作中，不妨主动多做一次要点复述与书面确认，把隐含前提和时间节点说清楚，并留出倾听与核对的余量。`
    : hasHardAspect
      ? `与他人讨论分歧较大的议题时，可以先书面写下双方共同目标，再逐条核对各自边界，用具体事实代替仓促表态。`
      : `可以主动联系一位值得信赖的伙伴或同事交换近况，记录对方带来的一个不同视角，作为近期沟通与协作的参考。`;

  const workText = hasStationBand
    ? `可以选择先复核关键文档、排期依赖与数据备份，把重要事项拆成可独立验证、可回退的小阶段，确认无误后再继续放大投入。`
    : hasHardAspect
      ? `可以从近期反复卡顿的工作流程中选定一个具体环节做定向调整，每次只改一个变量，并预先约定复盘检查的时间点。`
      : easternAlignment.score > 0.12 || hasFlowAspect
        ? `可以挑选一项准备较充分的重点任务展开小范围试行，整理阶段性成果并设定可量化的下一步里程碑。`
        : `可以把精力放在整理积压细节、完善日常工作清单与复盘近期得失，保持稳定可持续的产出节拍。`;

  const resourcesText = isHotDryAntiWood
    ? `在日程与精力管理上可以选择“精简与留白”策略：减少不必要的多线程切换，把生活与工作空间整理得清爽有序，通过规律作息与充足休眠保持专注力。`
    : easternAlignment.score < -0.12 || hasStationBand
      ? `可以为本周日程预留 15%–20% 的弹性缓冲，主动清理一项低价值的精力消耗，确保核心事务有稳定的时间与注意力供给。`
      : `可以复盘近期时间、专注力与工具的投入产出，把有限精力优先配置到最能长期积累的习惯与能力建设上。`;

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
