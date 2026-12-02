import { DateTime } from 'luxon';
import { SCHEMA_VERSION } from '../../types/cosmos.schema';
import type {
  AspectPhase,
  BalanceNeedProfile,
  CosmologyAdviceWindow,
  DayMasterStrength,
  DignityStatus,
  ExactAspectDeg,
  FivePlanetId,
  MetaphysicsFusionPayload,
  NatalAspectTarget,
  PersonalCosmologyPayload,
  PhysicalAstroPayload,
  SeasonalClimate,
  TransitAspectEvent,
  WindowArchetype,
  WuXing,
} from '../../types/cosmos.schema';
import knowledgeDict from '../data/knowledgeDict.json';
import { normalizeAngleDeg } from './ephemeris';

const PLANET_NAME: Record<FivePlanetId, string> = {
  Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星',
};
const TARGET_NAME: Record<NatalAspectTarget, string> = {
  ...PLANET_NAME, Sun: '太阳', Moon: '月亮', ASC: '上升点（ASC）',
};
const PLANET_THEME: Record<FivePlanetId, string> = {
  Mercury: '沟通与资料整理', Venus: '合作与审美取舍', Mars: '行动与边界',
  Jupiter: '学习与探索', Saturn: '承诺与长期安排',
};
const ELEMENT_NAME: Record<WuXing, string> = {
  wood: '木', fire: '火', earth: '土', metal: '金', water: '水',
};
const DAY_MASTER_NAME: Record<DayMasterStrength, string> = {
  very_weak: '很弱', weak: '偏弱', balanced: '相对均衡', strong: '偏强', very_strong: '很强',
};
const CLIMATE_NAME: Record<SeasonalClimate, string> = {
  cold_wet: '寒湿', cold_dry: '凉燥', warm_damp: '湿润', hot_dry: '炎燥', mild_balanced: '寒暖燥湿相对平和',
};
const STEM_ELEMENT: Partial<Record<string, WuXing>> = {
  甲: 'wood', 乙: 'wood', 丙: 'fire', 丁: 'fire', 戊: 'earth', 己: 'earth',
  庚: 'metal', 辛: 'metal', 壬: 'water', 癸: 'water',
};
const BRANCH_ELEMENT = new Map(knowledgeDict.zodiacSectors.map(({ firstHalfJieMonth }) => [
  firstHalfJieMonth.earthlyBranch, firstHalfJieMonth.seasonalWuXing as WuXing,
]));
const TRIGRAM_ELEMENT: Partial<Record<string, WuXing>> = {
  坎: 'water', 坤: 'earth', 震: 'wood', 巽: 'wood', 中宫: 'earth',
  乾: 'metal', 兑: 'metal', 艮: 'earth', 离: 'fire',
};
const DIGNITY_AFFINITY: Record<DignityStatus, number> = {
  domicile: 1, exaltation: 0.8, detriment: -0.8, fall: -1, peregrine: 0,
};
const DIGNITY_ORDER = ['domicile', 'exaltation', 'detriment', 'fall'] as const;
const PHASE_WEIGHT: Record<AspectPhase, number> = { applying: 1.15, exact: 1.2, separating: 0.75 };
const PHASE_NAME: Record<AspectPhase, string> = {
  applying: '查询起点角距正接近该角度（入相）',
  exact: '查询起点已达该角度',
  separating: '查询起点角距正远离该角度（出相）',
};
const ASPECT_MEANING: Record<ExactAspectDeg, string> = {
  0: '合相可用来聚焦同一个主题。',
  90: '刑相可用来检查两项安排之间的摩擦。',
  120: '拱相可用来梳理已有的支持与可沿用的做法。',
  180: '冲相可用来辨认两种需求之间的取舍。',
};
const WINDOW_GUIDANCE: Record<WindowArchetype, { title: string; action: string }> = {
  expansion: { title: '扩张推进期', action: '可以选一件准备充分的事做小范围试行，并预先约好检查反馈的时间。' },
  consolidation_review: { title: '收敛复盘期', action: '可以回看一项已有安排，核对关键细节、保留备份，并把仍待确认的事项写下来。' },
  breakthrough: { title: '破局窗口期', action: '可以找出一个反复卡住的环节，只调整一个变量，再根据观察决定是否继续。' },
  calibration_recharge: { title: '校准蓄力期', action: '可以给日程留些余量，整理仍待确认的信息，选一个可回退的小步骤。' },
};
const DAY_MS = 86_400_000;

function resolveDignity(planet: FivePlanetId, sectorIndex: number): DignityStatus {
  const sector = knowledgeDict.zodiacSectors[sectorIndex]!;
  const table = knowledgeDict.classicalDignities[planet];
  // Use the same precedence as Layer 2 when the dictionary lists overlapping dignities.
  return DIGNITY_ORDER.find((status) => table[status].includes(sector.zodiacId)) ?? 'peregrine';
}

function formatAngle(degrees: number): string {
  return normalizeAngleDeg(Math.round(degrees * 10_000) / 10_000).toFixed(4);
}

function climateAffinity(balance: BalanceNeedProfile, element: WuXing): number {
  const preference = Number(balance.favorableElements.includes(element)) -
    Number(balance.unfavorableElements.includes(element));
  return 0.8 * balance.scores[element] + 0.2 * preference;
}

function buildTimelineContext(layer2: MetaphysicsFusionPayload) {
  const { currentTimeline, dayun } = layer2.bazi;
  const { currentDayunIndex, liunian, liuyue, sanyuanJiuyun, referenceUtcIso } = currentTimeline;
  const activeCycle = dayun.cycles.find((cycle) => cycle.index === currentDayunIndex);
  const period = knowledgeDict.sanyuanJiuyun.periods.find(({ periodNumber }) => periodNumber === sanyuanJiuyun.currentYun);
  const influences: Array<{ element: WuXing | undefined; weight: number }> = [];
  const pillars = [
    { pillar: activeCycle, weight: 0.44 },
    { pillar: liunian, weight: 0.28 },
    { pillar: liuyue, weight: 0.20 },
  ];
  for (const { pillar, weight } of pillars) {
    if (!pillar) continue;
    influences.push({ element: STEM_ELEMENT[pillar.stem], weight: weight * 0.4 });
    influences.push({ element: BRANCH_ELEMENT.get(pillar.branch), weight: weight * 0.6 });
  }
  if (period) influences.push({ element: TRIGRAM_ELEMENT[period.bagua], weight: 0.08 });

  const affinity = (planetElement: WuXing): number => {
    let weightedAffinity = 0;
    let totalWeight = 0;
    for (const { element, weight } of influences) {
      if (!element) continue;
      const alignment = 0.7 * climateAffinity(layer2.balanceNeed, element) + 0.3 * Number(element === planetElement);
      weightedAffinity += weight * alignment;
      totalWeight += weight;
    }
    return totalWeight === 0 ? 0 : weightedAffinity / totalWeight;
  };

  const cycleLabel = activeCycle ? `${activeCycle.ganZhi}大运` : '暂无生效大运';
  const label = `${cycleLabel}、${liunian.ganZhi}流年、${liuyue.ganZhi}流月、${period?.label ?? `${sanyuanJiuyun.currentYuan}第${sanyuanJiuyun.currentYun}运`}`;
  return { affinity, label, referenceUtcIso };
}

function getAspectWeight(event: TransitAspectEvent): number {
  const { natalTarget, phaseAtRangeStart } = event;
  const isAnchor = natalTarget === 'Sun' || natalTarget === 'Moon' || natalTarget === 'ASC';
  return (isAnchor ? 26 : 15) * PHASE_WEIGHT[phaseAtRangeStart];
}

type EventKind = 'retrograde' | 'station-retrograde' | 'station-direct' | 'ingress' | 'aspect';

interface WindowTrigger {
  id: string;
  kind: EventKind;
  planet: FivePlanetId;
  startUtc: string;
  endUtc: string;
  label: string;
  physical: string;
  dignity: DignityStatus;
  previousDignity?: DignityStatus;
  retrograde?: boolean;
  reentry?: boolean;
  aspect?: TransitAspectEvent;
}

const EVENT_POINTS: Record<EventKind, number> = {
  retrograde: 17, 'station-retrograde': 23, 'station-direct': 23, ingress: 21, aspect: 25,
};

function classifyWindow(trigger: WindowTrigger, support: number, aspectWeight: number): WindowArchetype {
  if (trigger.kind === 'station-direct') return 'calibration_recharge';
  if (trigger.kind === 'station-retrograde' || trigger.kind === 'retrograde') return 'consolidation_review';
  if (trigger.retrograde) {
    return support < -0.15 ? 'calibration_recharge' : 'consolidation_review';
  }
  const angle = trigger.aspect?.aspectDeg;
  if (angle === 90 || angle === 180) {
    return support >= -0.08 && aspectWeight >= 15 ? 'breakthrough' : 'calibration_recharge';
  }
  return support >= 0.14 ? 'expansion' : 'calibration_recharge';
}

function collectTriggers({ retrogrades, ingresses, aspects }: PhysicalAstroPayload['transits']): WindowTrigger[] {
  const triggers: WindowTrigger[] = [];
  for (const event of retrogrades) {
    const name = PLANET_NAME[event.planet];
    const startLon = event.stationRetrogradeLonDeg;
    const endLon = event.stationDirectLonDeg;
    const startDignity = resolveDignity(event.planet, Math.floor(startLon / 30));
    const endDignity = resolveDignity(event.planet, Math.floor(endLon / 30));
    triggers.push({
      id: `${event.planet}-retrograde-${event.stationRetrogradeUtc}`, kind: 'retrograde', planet: event.planet,
      startUtc: event.stationRetrogradeUtc, endUtc: event.stationDirectUtc, label: `${name}逆行`,
      physical: `${name}于 ${event.stationRetrogradeUtc} 在视黄经 ${formatAngle(startLon)}° 转为逆行，于 ${event.stationDirectUtc} 在 ${formatAngle(endLon)}° 恢复顺行。两次转向之间，地心视黄经总体减小。`,
      previousDignity: startDignity, dignity: endDignity,
    });

    const stations = [
      {
        kind: 'station-retrograde', motion: '转逆', utc: event.stationRetrogradeUtc, lon: startLon,
        startUtc: event.retrogradeStationWindowStartUtc, endUtc: event.retrogradeStationWindowEndUtc, dignity: startDignity,
      },
      {
        kind: 'station-direct', motion: '转顺', utc: event.stationDirectUtc, lon: endLon,
        startUtc: event.directStationWindowStartUtc, endUtc: event.directStationWindowEndUtc, dignity: endDignity,
      },
    ] as const;
    for (const station of stations) {
      const { kind, motion, utc, lon, startUtc, endUtc, dignity } = station;
      triggers.push({
        id: `${event.planet}-${kind}-${utc}`, kind, planet: event.planet,
        startUtc, endUtc, label: `${name}${motion}停滞`, dignity,
        physical: `${name}于 ${utc} 在视黄经 ${formatAngle(lon)}° ${motion}，黄经角速度在转向时接近 0°/日。以此时刻前后各三天划定参考区间。`,
      });
    }
  }

  for (const event of ingresses) {
    const { planet, utcIso, fromSectorIndex, toSectorIndex, direction, boundaryLonDeg, isReentry } = event;
    const name = PLANET_NAME[planet];
    const from = knowledgeDict.zodiacSectors[fromSectorIndex]!.zodiacCn;
    const to = knowledgeDict.zodiacSectors[toSectorIndex]!.zodiacCn;
    const motion = direction === 'direct' ? '顺行' : '逆行';
    triggers.push({
      id: `${planet}-ingress-${utcIso}`, kind: 'ingress', planet,
      startUtc: utcIso, endUtc: utcIso, label: `${name}${isReentry ? '重入' : '进入'}${to}`,
      physical: `${name}于 ${utcIso} ${motion}越过地心视黄经 ${boundaryLonDeg}°，由${from}扇区进入${to}扇区。${isReentry ? '它在本次查询区间内曾进入这一扇区。' : ''}`,
      previousDignity: resolveDignity(planet, fromSectorIndex), dignity: resolveDignity(planet, toSectorIndex),
      retrograde: direction === 'retrograde', reentry: isReentry,
    });
  }

  for (const event of aspects) {
    const { transitPlanet, natalTarget, aspectDeg, exactUtcIso, transitLonDeg, natalLonDeg, isTransitRetrograde } = event;
    const name = PLANET_NAME[transitPlanet];
    const target = TARGET_NAME[natalTarget];
    triggers.push({
      id: `${transitPlanet}-aspect-${natalTarget}-${aspectDeg}-${exactUtcIso}`, kind: 'aspect', planet: transitPlanet,
      startUtc: exactUtcIso, endUtc: exactUtcIso, label: `${name}与本命${target} ${aspectDeg}°`,
      physical: `于 ${exactUtcIso}，${name}地心视黄经为 ${formatAngle(transitLonDeg)}°，与本命${target}黄经 ${formatAngle(natalLonDeg)}° 的角距达到 ${aspectDeg}°。${isTransitRetrograde ? '此刻该行星处于视逆行。' : ''}`,
      dignity: resolveDignity(transitPlanet, Math.floor(transitLonDeg / 30)),
      retrograde: isTransitRetrograde, aspect: event,
    });
  }
  return triggers;
}

// Angular definitions and apparent solar time: https://aa.usno.navy.mil/faq/asa_glossary
// Historical seven and four: https://www.shidianguji.com/zh/mid-page/7430936901244420122
// Jupiter–Saturn cadence: https://www.nasa.gov/blogs/watch-the-skies/2020/12/17/jupiter-saturn-great-conjunction-watch-best-view-since-middle-ages/
const CULTURAL_FOOTNOTES = [
  {
    key: 'equinox-and-symbols', title: '春分与两套季节符号', tag: '[符号隐喻]',
    explanation: '回归黄道 0° 对应春分，也是白羊座起点，传统方位图用卯正、震卦标记这个锚点。白羊 30° 扇区跨越卯、辰两个月令。四元素描述象性，五行在这里描述时令。 The March equinox anchors 0° Aries and the Zhen correspondence. Western elements describe symbolic qualities, while Wu Xing describes seasonal phases here.',
  },
  {
    key: 'utc-and-apparent-solar-time', title: 'UTC 与真太阳时', tag: '[物理观测]',
    explanation: '星历、相位和交节时刻以 UTC 定位。真太阳时以当地经度与均时差定标，在此仅用于八字日柱、时柱。 UTC anchors ephemerides, aspects and solar-term instants. Local apparent solar time is used here only for the BaZi day and hour pillars.',
  },
  {
    key: 'resonance-and-climate', title: '共振倍率与调候喜忌', tag: '[符号隐喻]',
    explanation: '五星共振倍率表示本模型对该星主题的敏感度。调候喜忌由日主强弱与月令寒暖燥湿决定，五行占比低本身不足以判断喜用。 Resonance ranks symbolic sensitivity, while day-master strength and seasonal conditions determine balance preferences. A low proportion alone does not imply a need.',
  },
  {
    key: 'seven-governors-and-four-remainders', title: '七政四余的观测桥梁', tag: '[符号隐喻]',
    explanation: '七政是日、月与肉眼可见的五颗行星。按本模型口径，四余的罗睺、计都对应月球升降交点，月孛取平均远地点，紫炁沿用传统虚拟标记。 The Seven are the Sun, Moon and five naked-eye planets. Here the Four include the lunar nodes, mean lunar apogee and a conventional Ziqi marker.',
  },
  {
    key: 'era-cycles', title: '三元九运、木土大合与三王星', tag: '[符号隐喻]',
    explanation: '木土大合是约二十年一逢的可观测现象，三元九运可用相近尺度对照，每运固定二十年，按传统历法换运。望远镜时代发现的天王星、海王星与冥王星在此仅作世代背景，不归入五行。 The roughly 20-year Jupiter–Saturn conjunction cycle offers a comparison with the fixed 20-year traditional periods. The modern trio belongs solely to the generational backdrop, outside Wu Xing.',
  },
  {
    key: 'rhythms-and-choice', title: '宇宙时钟与个人选择', tag: '[行动参考]',
    explanation: '可以把可计算的天象当作提醒自己停下来观察的宇宙时钟。同步节律是一种文化隐喻，个人选择仍可依据现实信息与价值。 Use the sky as a clock for reflection. Symbolic timing leaves personal decisions grounded in evidence and values.',
  },
] satisfies PersonalCosmologyPayload['culturalFootnotes'];

export function computePersonalCosmology(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  referenceUtcIso?: string,
): PersonalCosmologyPayload {
  const { transits, time, geocentric, horizon } = layer1;
  const { balanceNeed: balance, resonanceProfiles, bazi } = layer2;
  const timeline = buildTimelineContext(layer2);
  const reference = DateTime.fromISO(referenceUtcIso ?? timeline.referenceUtcIso, { zone: 'utc', setZone: true });
  if (!reference.isValid || reference.offset !== 0) throw new RangeError('Cosmology reference requires an ISO 8601 UTC instant');
  const visibleStartMs = Math.max(reference.toMillis(), Date.parse(transits.range.startUtc));
  const visibleEndMs = Date.parse(transits.range.endUtc);
  const aspectsByPlanet = new Map<FivePlanetId, Array<{ event: TransitAspectEvent; ms: number; weight: number }>>();
  for (const event of transits.aspects) {
    const ms = Date.parse(event.exactUtcIso);
    if (ms < visibleStartMs || ms > visibleEndMs) continue;
    const matches = aspectsByPlanet.get(event.transitPlanet) ?? [];
    matches.push({ event, ms, weight: getAspectWeight(event) });
    aspectsByPlanet.set(event.transitPlanet, matches);
  }

  const hotDryPriority = balance.seasonalClimate === 'hot_dry' &&
    balance.favorableElements.includes('water') && balance.favorableElements.includes('metal') &&
    balance.unfavorableElements.includes('fire')
    ? '此局调候取水润燥、金泄燥土，并慎助燥火。'
    : '';
  const windows: CosmologyAdviceWindow[] = [];
  for (const trigger of collectTriggers(transits)) {
    const startMs = Math.max(visibleStartMs, Date.parse(trigger.startUtc));
    const endMs = Math.min(visibleEndMs, Date.parse(trigger.endUtc));
    if (startMs > endMs) continue;

    const { planet, dignity, previousDignity, kind, aspect } = trigger;
    const profile = resonanceProfiles[planet];
    const affinity = climateAffinity(balance, profile.element);
    const timelineAffinity = timeline.affinity(profile.element);
    const dignityAffinity = DIGNITY_AFFINITY[dignity];
    const priorAffinity = previousDignity ? DIGNITY_AFFINITY[previousDignity] : dignityAffinity;
    const dignityChange = dignityAffinity - priorAffinity;
    const nearbyMs = kind === 'ingress' ? DAY_MS : 0;
    let linkedAspect: TransitAspectEvent | undefined;
    let aspectWeight = aspect ? getAspectWeight(aspect) : 0;
    if (!aspect) {
      for (const match of aspectsByPlanet.get(planet) ?? []) {
        if (match.ms < startMs - nearbyMs || match.ms > endMs + nearbyMs || match.weight <= aspectWeight) continue;
        linkedAspect = match.event;
        aspectWeight = match.weight;
      }
    }

    // Sensitivity has the largest continuous influence. A single strong natal hit
    // can lift a low-sensitivity event without rewarding an accumulation of weak hits.
    const squaredWeight = profile.resonanceWeight ** 2;
    const sensitivity = squaredWeight / (1 + squaredWeight);
    const score = EVENT_POINTS[kind] * (0.7 + 0.3 * sensitivity) + 55 * sensitivity +
      aspectWeight + 7 * affinity + 7 * timelineAffinity +
      3 * Math.abs(dignityAffinity) + 2 * Math.abs(dignityChange) + (trigger.reentry ? 7 : 0);
    const support = 0.55 * affinity + 0.30 * timelineAffinity + 0.15 * dignityAffinity + 0.09 * dignityChange;
    const archetype = classifyWindow(trigger, support, aspectWeight);
    const guidance = WINDOW_GUIDANCE[archetype];

    const featuredAspect = aspect ?? linkedAspect;
    const linkedObservation = linkedAspect
      ? `同一行星于 ${linkedAspect.exactUtcIso} 与本命${TARGET_NAME[linkedAspect.natalTarget]}的黄经角距达到 ${linkedAspect.aspectDeg}°。`
      : '';
    const aspectContext = featuredAspect ? `${PHASE_NAME[featuredAspect.phaseAtRangeStart]}。` : '';
    const dignityLabel = knowledgeDict.dignityLabels[dignity];
    const dignityContext = previousDignity && previousDignity !== dignity
      ? `古典庙旺状态由${knowledgeDict.dignityLabels[previousDignity]}转为${dignityLabel}。`
      : `古典庙旺状态为${dignityLabel}。`;
    const aspectMeaning = featuredAspect ? ASPECT_MEANING[featuredAspect.aspectDeg] : '';
    const element = profile.element;
    const preference = balance.favorableElements.includes(element) ? '偏喜'
      : balance.unfavorableElements.includes(element) ? '偏忌' : '居中';
    const timelineSupport = timelineAffinity > 0.12 ? '与本局调候较相宜'
      : timelineAffinity < -0.12 ? '在调候上宜留余量' : '整体调候倾向温和';

    windows.push({
      id: trigger.id,
      startUtcIso: new Date(startMs).toISOString(), endUtcIso: new Date(endMs).toISOString(),
      title: `${trigger.label} · ${guidance.title}`, archetype,
      personalRelevanceScore: Math.round(Math.max(0, Math.min(100, score)) * 10) / 10,
      triggerPlanets: [planet],
      statements: [
        { tag: '[物理观测]', text: trigger.physical + linkedObservation + aspectContext },
        {
          tag: '[符号隐喻]',
          text: `${PLANET_NAME[planet]}本命共振为 ${profile.resonanceWeight.toFixed(2)} 倍，其传统${ELEMENT_NAME[element]}象在本局调候中${preference}。${dignityContext}${aspectMeaning}${hotDryPriority}以 ${timeline.referenceUtcIso} 为参照，${timeline.label}作为东方背景，${timelineSupport}。`,
        },
        { tag: '[行动参考]', text: `围绕${PLANET_THEME[planet]}，${guidance.action}` },
      ],
    });
  }
  windows.sort((a, b) => b.personalRelevanceScore - a.personalRelevanceScore ||
    Date.parse(a.startUtcIso) - Date.parse(b.startUtcIso) || a.id.localeCompare(b.id));

  const profiles = Object.values(resonanceProfiles).sort((a, b) => b.resonanceWeight - a.resonanceWeight);
  const sensitivitySummary = profiles.map((profile) => `${PLANET_NAME[profile.planet]} ${profile.resonanceWeight.toFixed(2)} 倍`).join('、');
  const favorable = balance.favorableElements.map((element) => ELEMENT_NAME[element]).join('、') || '暂无明确偏好';
  const unfavorable = balance.unfavorableElements.map((element) => ELEMENT_NAME[element]).join('、') || '暂无明确偏忌';
  const lowShareNote = balance.antiNaiveDeficiencyTriggered ? '占比偏低的元素仍按调候与扶抑结果解释。' : '';
  const dstContext = time.isDst ? `当地当时适用历史夏令时，偏移调整为 ${time.dstOffsetMinutes} 分钟。` : '';
  const culturalFootnotes: PersonalCosmologyPayload['culturalFootnotes'] = CULTURAL_FOOTNOTES.map((note) => ({ ...note }));
  if (bazi.hemisphereWarning?.active) {
    culturalFootnotes.push({
      key: 'southern-hemisphere', title: '南半球季节与正午太阳', tag: '[物理观测]',
      explanation: '南半球温带的季节与北半球温带相反，南回归线以南的非极点位置在太阳上中天时朝北。南半球热带的正午太阳可随赤纬位于正北、正南或天顶。 Southern temperate seasons run opposite to northern ones. The Sun culminates to the north south of the tropics away from the pole. In the southern tropics, it can be north, south or overhead.',
    });
  }

  return {
    layer: 'layer3_cosmology', schemaVersion: SCHEMA_VERSION,
    summaryStatements: [
      {
        tag: '[物理观测]',
        text: `出生地民用时刻为 ${time.civilLocalIso}（${time.ianaTimezone}），对应 ${time.utcIso}。${dstContext}当时太阳地心视黄经为 ${formatAngle(geocentric.Sun.apparentEclipticLongitudeDeg)}°，上升点黄经为 ${formatAngle(horizon.ascendantLonDeg)}°。`,
      },
      { tag: '[符号隐喻]', text: `五星本命共振灵敏度为${sensitivitySummary}。倍率供比较主题的敏感度，调候喜忌另按日主和月令判断。` },
      {
        tag: '[符号隐喻]',
        text: `四柱模型中，${bazi.dayMaster.stem}日主${DAY_MASTER_NAME[balance.dayMasterStrength]}，${bazi.pillars.month.branch}月的调候背景为${CLIMATE_NAME[balance.seasonalClimate]}。偏喜为${favorable}，偏忌为${unfavorable}。${hotDryPriority}${lowShareNote}`,
      },
      { tag: '[行动参考]', text: '可以从与手头事务最相关的窗口选一个观察点，记录当时可核实的情况，再决定是否调整安排。' },
    ],
    windows, culturalFootnotes,
  };
}
