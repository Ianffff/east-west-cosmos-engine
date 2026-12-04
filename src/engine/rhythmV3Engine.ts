import { DateTime } from 'luxon';
import knowledgeDict from '../data/knowledgeDict.json';
import { computeBaZiAndQuantification } from './bazi';
import {
  computeBaZiPeriodDynamics,
  formatLifeStageForProse,
  resolveSovereignHexagram,
} from './baziDynamicsEngine';
import {
  computeMultiDisciplineConvergence,
  extractDisciplineVotesV4,
} from './convergenceEngine';
import { getApparentGeocentricLongitudeDeg, normalizeAngleDeg } from './ephemeris';
import { computeXuanKongOverlay } from './xuankongEngine';
import { computeZiWeiChart, computeZiWeiTransitOverlay } from './ziweiEngine';
import type {
  BalanceNeedProfile,
  BaZiChart,
  DayRhythmProbeV3,
  DignityStatus,
  ExactAspectDeg,
  FivePlanetId,
  LaterHeavenBaguaId,
  MetaphysicsFusionPayload,
  MultiDisciplineSynthesisV35,
  NatalAspectTarget,
  PersonalRhythmV3,
  PhysicalAstroPayload,
  RhythmDayCurvePointV3,
  RhythmWindowV3,
  SeasonalClimate,
  WesternHouseTransitV35,
  WindowArchetype,
  WuXing,
  ZiWeiChartV35,
} from '../../types/cosmos.schema';

const DAY_MS = 86_400_000;
const MIN_GAP_MS = 4 * DAY_MS;

const PLANET_ORB_DAYS: Record<FivePlanetId, number> = {
  Mercury: 3,
  Venus: 3,
  Mars: 5,
  Jupiter: 10,
  Saturn: 10,
};

const PLANET_CN: Record<FivePlanetId, string> = {
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
};

const TARGET_CN: Record<NatalAspectTarget, string> = {
  Sun: '太阳',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  ASC: '上升点',
};

const ELEMENT_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

const CLIMATE_CN: Record<SeasonalClimate, string> = {
  cold_wet: '寒湿',
  cold_dry: '凉燥',
  warm_damp: '温润',
  hot_dry: '盛夏炎燥',
  mild_balanced: '寒暖平和',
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

const BRANCH_TO_BAGUA: Readonly<Record<string, LaterHeavenBaguaId>> = {
  卯: '震',
  辰: '巽',
  巳: '巽',
  午: '离',
  未: '坤',
  申: '坤',
  酉: '兑',
  戌: '乾',
  亥: '乾',
  子: '坎',
  丑: '艮',
  寅: '艮',
};

interface BaguaPostureSpec {
  label: string;
  shortCue: string;
  doAction: string;
  avoidAction: string;
}

const BAGUA_POSTURES: Record<LaterHeavenBaguaId, BaguaPostureSpec> = {
  震: {
    label: '震卦 · 破土启动',
    shortCue: '主动开第一枪',
    doAction: '把拖延已久的关键一步直接启动，用最小可验证动作打开局面，不等完美条件。',
    avoidAction: '切忌只在脑海里反复推演却迟迟不落第一笔，错过起势窗口。',
  },
  巽: {
    label: '巽卦 · 顺风渗透',
    shortCue: '温和对齐扩散',
    doAction: '借一对一沟通或轻量分享把方案往前推，用清晰文档替你降低跨方摩擦。',
    avoidAction: '避免生硬施压或一刀切催促，顺势引导比硬推省力得多。',
  },
  离: {
    label: '离卦 · 公开明辨',
    shortCue: '亮出结论与边界',
    doAction: '把核心成果和关键条件摆上桌面呈现出来，让合作方一眼看懂你的价值与底线。',
    avoidAction: '避免在情绪发热时逞一时口快，公开表态前先用冷静清单过一遍事实。',
  },
  坤: {
    label: '坤卦 · 稳盘承载',
    shortCue: '夯实主线与协同',
    doAction: '把注意力收回正在运转的核心事务，先把交付质量、协同衔接和收尾做扎实。',
    avoidAction: '不要在基础盘尚未稳固时盲目同时铺开多条陌生战线。',
  },
  兑: {
    label: '兑卦 · 洽谈悦纳',
    shortCue: '借对话促成共识',
    doAction: '主动约见关键伙伴或客户深聊一次，带着明确互利条件把口头意向落到纸面。',
    avoidAction: '切忌只停留在轻松寒暄，每次重要对话结束前必须敲定下一步时间节点。',
  },
  乾: {
    label: '乾卦 · 独立定调',
    shortCue: '拿主意定主轴',
    doAction: '为近期最核心的一件事亲自拍板定优先级，明确主责人和不可退让的底线标准。',
    avoidAction: '避免把主导权完全交给他人摇摆，或因过度完美主义拖延最终决定。',
  },
  坎: {
    label: '坎卦 · 深潜风控',
    shortCue: '守住底线先核实',
    doAction: '把复杂承诺拆开逐条核对风险、期限与备选方案，关键决策先留出安全垫。',
    avoidAction: '切忌在信息不透明时凭直觉仓促签约或承担隐性兜底责任。',
  },
  艮: {
    label: '艮卦 · 止步聚焦',
    shortCue: '先做减法再推进',
    doAction: '主动停掉一两项低回报的消耗事务，把整块时间收束回眼下最重要的一件事。',
    avoidAction: '不要拿“行程排满”掩盖方向焦虑，这几天做减法比盲目加班更有产出。',
  },
};

const DIGNITY_ORDER = ['domicile', 'exaltation', 'detriment', 'fall'] as const;
const DIGNITY_AFFINITY: Record<DignityStatus, number> = {
  domicile: 1,
  exaltation: 0.8,
  detriment: -0.8,
  fall: -1,
  peregrine: 0,
};

type V3TriggerKind = 'station-retrograde' | 'station-direct' | 'ingress' | 'aspect';
type DynamicsMode = 'flow' | 'friction' | 'review' | 'reset';
type ClimateStance = 'favorable' | 'neutral' | 'strained';

interface CandidateTrigger {
  id: string;
  kind: V3TriggerKind;
  planet: FivePlanetId;
  peakMs: number;
  startMs: number;
  endMs: number;
  lonDeg: number;
  targetSectorIndex?: number;
  dignity: DignityStatus;
  aspectDeg?: ExactAspectDeg;
  natalTarget?: NatalAspectTarget;
  toZodiacCn?: string;
  isReentry?: boolean;
  score: number;
  dynamics: DynamicsMode;
  archetype: WindowArchetype;
  physicalText: string;
  westernBrief: string;
  westernDetail: string;
}

const KIND_LABELS: Record<WindowArchetype, string> = {
  expansion: '顺势拓展',
  breakthrough: '破局转折',
  calibration_recharge: '校准慢行',
  consolidation_review: '沉淀复盘',
};

const PLANET_COPY: Record<
  FivePlanetId,
  {
    domain: string;
    hooks: Record<DynamicsMode, string>;
    headlines: Record<DynamicsMode, string>;
    doCore: Record<DynamicsMode, string>;
    avoidCore: Record<DynamicsMode, string>;
  }
> = {
  Mercury: {
    domain: '沟通、方案与信息秩序',
    hooks: {
      flow: '表达通畅 · 敲定方案窗',
      friction: '沟通暗礁 · 先写清再拍板',
      review: '文书复核 · 补齐旧细节',
      reset: '思路回清 · 重启对话期',
    },
    headlines: {
      flow: '表达与提案顺畅期：把零散想法变成明确结论',
      friction: '沟通与认知校准周：慢半拍书面确认反而不返工',
      review: '信息与方案复盘期：把容易返工的细节一次理顺',
      reset: '沟通重启校准期：理清前段卡点后重新推进',
    },
    doCore: {
      flow: '把筹备好的方案压缩成一页核心结论发给关键合作方，趁思路清晰直接推进确认。',
      friction: '把容易产生歧义的口头约定全部转成书面要点，先让对方复述预期再执行。',
      review: '集中核对重要文档、排期依赖与数据备份，把积压未收尾的沟通项一次清零。',
      reset: '回看前几周搁置的对话或提案，补上此前缺失的关键数据后重新递出更新版本。',
    },
    avoidCore: {
      friction: '不要在信息不全或情绪上头时立刻回复长消息，重要承诺一律隔夜再定。',
      flow: '别因沟通顺畅就跳过权责边界确认，越是谈得开心越要把交付标准写清楚。',
      review: '避免在同一时间连开多场发散会议或临时大幅修改已经锁定好的规则。',
      reset: '不要急着推翻前段全部准备，只修正真正出现偏差的那一处前提条件。',
    },
  },
  Venus: {
    domain: '合作关系、资源协作与价值呈现',
    hooks: {
      flow: '人脉与合作顺风口',
      friction: '关系边界 · 谈清互利底线',
      review: '价值复盘 · 筛选核心伙伴',
      reset: '合作回暖 · 刷新呈现方式',
    },
    headlines: {
      flow: '合作与人脉高光窗：把好感与势能变成落地成果',
      friction: '合作与价值校准窗：说清期待比勉强迎合更长久',
      review: '关系与投入沉淀期：把精力收拢到真正同频的人和事',
      reset: '审美与协作焕新期：用更契合现阶段的方式对外连接',
    },
    doCore: {
      flow: '主动约见 1–2 位关键伙伴或客户深聊合作方向，把原本停在口头的意向落成具体节点。',
      friction: '坦诚列出你能提供的价值与不可妥协的底线，把模糊的“人情协作”改成清晰互利条款。',
      review: '盘点近期投入时间最多的合作与社交圈，优先维护带来正向复利的核心关系。',
      reset: '刷新对外展示的作品、简介或合作方案，用更贴近当下受众的方式重新亮相。',
    },
    avoidCore: {
      flow: '别因为氛围融洽就来者不拒，顺风期最容易签下超出精力上限的“人情单”。',
      friction: '避免为了维持表面客气而委屈接受明显失衡的分工或报价条件。',
      review: '不要把情绪消耗在长期单向付出的低质量拉扯上，适度抽离更能看清本质。',
      reset: '切忌在尚未摸清对方真实需求前就盲目投入高额时间或预算做包装。',
    },
  },
  Mars: {
    domain: '执行推进、破冰与行动边界',
    hooks: {
      flow: '动能充沛 · 攻坚推进窗',
      friction: '瓶颈松动 · 换打法破局',
      review: '蓄势校准 · 别盲目硬碰硬',
      reset: '重启发力 · 定向提速期',
    },
    headlines: {
      flow: '高动能执行推进期：集中火力拿下硬骨头任务',
      friction: '破局转折窗口：换掉旧变量撕开卡顿缺口',
      review: '节奏回撤检修期：把冲劲收回来做精准拆解',
      reset: '行动重启提速期：带着清晰目标重新投入主线',
    },
    doCore: {
      flow: '锁定一件最硬、最能撬动结果的攻坚任务，安排整块免打扰时间一口气冲出阶段性交付。',
      friction: '针对卡了最久的业务或习惯瓶颈，只更换最核心的一个打法做 5–7 天快速验证。',
      review: '暂停无效内耗的反复返工，把复杂目标拆成可独立验收的第一小步重新排兵布阵。',
      reset: '重拾前段暂停的重点计划，先完成一个 48 小时内可见结果的启动动作找回手感。',
    },
    avoidCore: {
      flow: '推进速度很快时注意对事不对人，别把干劲变成对协作伙伴的急躁催促。',
      friction: '切忌把所有正在运转的基本盘一次性推倒重来，也避免在冲突现场硬顶情绪。',
      review: '不要用“拼命加班”对抗卡顿，强行加速反而容易引发失误或身体透支。',
      reset: '避免刚恢复干劲就同时开启三四项高强度任务，集中打穿一条线最稳妥。',
    },
  },
  Jupiter: {
    domain: '视野拓展、学习升级与长期机会',
    hooks: {
      flow: '格局打开 · 借势扩容窗',
      friction: '野心校准 · 警惕摊子太大',
      review: '认知沉淀 · 把经验变方法',
      reset: '视野重开 · 布局新方向',
    },
    headlines: {
      flow: '拓展与升级顺风期：用一次关键亮相放大长期杠杆',
      friction: '扩张边界校准期：先算清承载力再决定放大多少',
      review: '经验复盘提炼期：把过往尝试沉淀为可复用体系',
      reset: '探索重启窗口：在扎实验证的基础上打开新赛道',
    },
    doCore: {
      flow: '主动接触跨领域资源、公开分享成果或报名进阶学习，为下半年打开更高的视野天花板。',
      friction: '挑出一个最有明确反馈的小范围试点先验证，用真实结果决定是否扩大投入。',
      review: '系统复盘近半年的关键得失，把有效经验写进固定流程或个人方法论手册。',
      reset: '重新评估此前看好的长期机会，结合当下实际条件挑出最值得押注的一条主线。',
    },
    avoidCore: {
      flow: '别只停留在宏大构想与信息囤积，每次好灵感必须配上一个本周能落地的动作。',
      friction: '警惕过度乐观导致战线拉太长，没验证清现实承载力前不急着全盘加码。',
      review: '避免盲目追逐外部热点，把已有的长板磨亮比不断换赛道更见复利。',
      reset: '不要被过时的旧假设束缚，也别在缺少试水数据前直接重资产投入。',
    },
  },
  Saturn: {
    domain: '长期结构、责任承诺与根基打磨',
    hooks: {
      flow: '根基加固 · 长期成果期',
      friction: '结构承压 · 砍掉冗余负担',
      review: '半年检修 · 梳理长期承诺',
      reset: '规则重塑 · 稳步定型期',
    },
    headlines: {
      flow: '长期结构定型期：把阶段成果沉淀为稳固护城河',
      friction: '结构减负校准期：果断清理消耗精力的低效承诺',
      review: '长期承诺复盘期：给未来一年的节奏重新夯实底座',
      reset: '秩序重建窗口：以更可持续的规则稳步推进主线',
    },
    doCore: {
      flow: '为一项持续数月的重点规划定下清晰的里程碑、责任分工和复盘日历，稳步锁定长期复利。',
      friction: '拉出所有在跑事务清单，果断划掉或延后 1–2 项“只占时间不长复利”的冗余承诺。',
      review: '逐条核对关键排期、预算余量与长期协议，把潜在瓶颈提前暴露并补好防线。',
      reset: '结合近期的现实反馈更新你的工作与生活制度，让日常节奏更容易长期坚持下去。',
    },
    avoidCore: {
      flow: '别因追求稳妥而陷入繁琐细节拖延启动，先交付 80 分版本再持续迭代。',
      friction: '不要把外界推进变慢误判为自我失败，更切忌在压力下继续揽入额外责任。',
      review: '避免逃避早已察觉的结构漏洞，越早直面清理，后续成本越低。',
      reset: '切忌定出过于严苛、无法持续执行的计划，留出合理缓冲才走得远。',
    },
  },
};

function resolveDignity(planet: FivePlanetId, sectorIndex: number): DignityStatus {
  const sector = knowledgeDict.zodiacSectors[((sectorIndex % 12) + 12) % 12]!;
  const table = knowledgeDict.classicalDignities[planet];
  return DIGNITY_ORDER.find((st) => table[st].includes(sector.zodiacId)) ?? 'peregrine';
}

function resolveBaguaFromBranch(branch: string): LaterHeavenBaguaId {
  return BRANCH_TO_BAGUA[branch] ?? '坤';
}

function resolveBaguaFromLongitude(lonDeg: number): LaterHeavenBaguaId {
  const norm = normalizeAngleDeg(lonDeg);
  const idx = Math.floor(norm / 30) % 12;
  const sector = knowledgeDict.zodiacSectors[idx];
  const raw =
    norm % 30 < 15
      ? (sector?.firstHalfJieMonth?.laterHeavenBagua ?? sector?.laterHeavenBagua)
      : (sector?.secondHalfJieMonth?.laterHeavenBagua ?? sector?.laterHeavenBagua);
  if (raw && raw in BAGUA_POSTURES) {
    return raw as LaterHeavenBaguaId;
  }
  return '震';
}

function formatCnDate(ms: number): string {
  const dt = DateTime.fromMillis(ms, { zone: 'utc' });
  return `${dt.year}年${dt.month}月${dt.day}日`;
}

function formatShortMMDD(ms: number): string {
  return DateTime.fromMillis(ms, { zone: 'utc' }).toFormat('MM.dd');
}

function formatIsoDayKey(ms: number): string {
  return DateTime.fromMillis(ms, { zone: 'utc' }).toFormat('yyyy.MM.dd');
}

function formatShortSpan(startMs: number, endMs: number): string {
  return `${formatShortMMDD(startMs)} – ${formatShortMMDD(endMs)}`;
}

function formatFullSpan(startMs: number, endMs: number, durationDays: number): string {
  const s = DateTime.fromMillis(startMs, { zone: 'utc' });
  const e = DateTime.fromMillis(endMs, { zone: 'utc' });
  const endPart = s.year === e.year ? `${e.month}月${e.day}日` : `${e.year}年${e.month}月${e.day}日`;
  return `${s.year}年${s.month}月${s.day}日 — ${endPart}（共 ${durationDays} 天）`;
}

function climateAffinity(balance: BalanceNeedProfile, element: WuXing): number {
  const pref =
    Number(balance.favorableElements.includes(element)) -
    Number(balance.unfavorableElements.includes(element));
  return 0.8 * balance.scores[element] + 0.2 * pref;
}

function evaluateEasternAlignment(
  bazi: BaZiChart,
  balance: BalanceNeedProfile,
): { score: number; stance: ClimateStance; pillarLabel: string; activeDayunGanZhi: string | null } {
  const { currentDayunIndex, liunian, liuyue } = bazi.currentTimeline;
  const activeCycle =
    currentDayunIndex === null
      ? null
      : (bazi.dayun.cycles.find((c) => c.index === currentDayunIndex) ?? null);

  const pillars = [
    ...(activeCycle ? [{ stem: activeCycle.stem, branch: activeCycle.branch, weight: 0.44 }] : []),
    { stem: liunian.stem, branch: liunian.branch, weight: 0.3 },
    { stem: liuyue.stem, branch: liuyue.branch, weight: 0.26 },
  ];

  let weighted = 0;
  let totalW = 0;
  for (const p of pillars) {
    const sEl = STEM_ELEMENT[p.stem];
    const bEl = BRANCH_ELEMENT[p.branch];
    if (sEl) {
      const w = p.weight * 0.4;
      weighted += w * climateAffinity(balance, sEl);
      totalW += w;
    }
    if (bEl) {
      const w = p.weight * 0.6;
      weighted += w * climateAffinity(balance, bEl);
      totalW += w;
    }
  }
  const score = totalW > 0 ? weighted / totalW : 0;
  const stance: ClimateStance =
    score > 0.12 ? 'favorable' : score < -0.12 ? 'strained' : 'neutral';

  const dayunLabel = activeCycle ? `${activeCycle.ganZhi}大运` : '起运前阶段';
  const pillarLabel = `${dayunLabel} · ${liunian.ganZhi}流年 · ${liuyue.ganZhi}流月`;

  return {
    score,
    stance,
    pillarLabel,
    activeDayunGanZhi: activeCycle?.ganZhi ?? null,
  };
}

function clipWindowSpan(
  rawStartMs: number,
  rawEndMs: number,
  rangeStartMs: number,
  rangeEndMs: number,
): { startMs: number; endMs: number; durationDays: number } {
  let startMs = Math.max(rangeStartMs, rawStartMs);
  let endMs = Math.min(rangeEndMs, rawEndMs);

  // Prevent edge clipping from collapsing a multi-day window into a fake 1-day span
  if (rangeEndMs - rangeStartMs >= 2 * DAY_MS && endMs - startMs < DAY_MS) {
    if (endMs + DAY_MS <= rangeEndMs) {
      endMs += DAY_MS;
    } else if (startMs - DAY_MS >= rangeStartMs) {
      startMs -= DAY_MS;
    }
  }

  const startDay = Math.floor(startMs / DAY_MS);
  const endDay = Math.floor(endMs / DAY_MS);
  const durationDays = Math.max(1, endDay - startDay + 1);
  return { startMs, endMs, durationDays };
}

function collectCandidateTriggers(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
): CandidateTrigger[] {
  const { retrogrades, ingresses, aspects, range } = layer1.transits;
  const rangeStartMs = Date.parse(range.startUtc);
  const rangeEndMs = Date.parse(range.endUtc);
  const { balanceNeed, resonanceProfiles } = layer2;

  const candidates: CandidateTrigger[] = [];

  const scoreCandidate = (
    planet: FivePlanetId,
    basePoints: number,
    dignity: DignityStatus,
    aspectBonus: number,
    reentryBonus: number,
  ): number => {
    const profile = resonanceProfiles[planet];
    const sq = profile.resonanceWeight ** 2;
    const sensitivity = sq / (1 + sq);
    const affinity = climateAffinity(balanceNeed, profile.element);
    const digAff = DIGNITY_AFFINITY[dignity];
    const raw =
      basePoints * (0.7 + 0.3 * sensitivity) +
      52 * sensitivity +
      aspectBonus +
      8 * affinity +
      3 * Math.abs(digAff) +
      reentryBonus;
    return Math.round(Math.max(42, Math.min(98, raw)));
  };

  // 1. Retrogrades enter highlight pool ONLY via ±3d station volatility bands (never 120-138d blocks!)
  for (const rx of retrogrades) {
    const pCn = PLANET_CN[rx.planet];
    const stations: Array<{
      kind: 'station-retrograde' | 'station-direct';
      motionCn: string;
      peakIso: string;
      startIso: string;
      endIso: string;
      lonDeg: number;
    }> = [
      {
        kind: 'station-retrograde',
        motionCn: '转逆停滞',
        peakIso: rx.stationRetrogradeUtc,
        startIso: rx.retrogradeStationWindowStartUtc,
        endIso: rx.retrogradeStationWindowEndUtc,
        lonDeg: rx.stationRetrogradeLonDeg,
      },
      {
        kind: 'station-direct',
        motionCn: '转顺停滞',
        peakIso: rx.stationDirectUtc,
        startIso: rx.directStationWindowStartUtc,
        endIso: rx.directStationWindowEndUtc,
        lonDeg: rx.stationDirectLonDeg,
      },
    ];

    for (const st of stations) {
      const peakMs = Date.parse(st.peakIso);
      const rawStart = Date.parse(st.startIso);
      const rawEnd = Date.parse(st.endIso);
      if (rawEnd < rangeStartMs || rawStart > rangeEndMs) continue;
      const { startMs, endMs } = clipWindowSpan(rawStart, rawEnd, rangeStartMs, rangeEndMs);
      const dignity = resolveDignity(rx.planet, Math.floor(st.lonDeg / 30));
      const dynamics: DynamicsMode = st.kind === 'station-retrograde' ? 'review' : 'reset';
      const archetype: WindowArchetype =
        st.kind === 'station-retrograde' ? 'consolidation_review' : 'calibration_recharge';

      candidates.push({
        id: `${rx.planet}-${st.kind}-${formatIsoDayKey(peakMs)}`,
        kind: st.kind,
        planet: rx.planet,
        peakMs: Math.max(startMs, Math.min(endMs, peakMs)),
        startMs,
        endMs,
        lonDeg: st.lonDeg,
        dignity,
        score: scoreCandidate(rx.planet, 25, dignity, 6, 0),
        dynamics,
        archetype,
        physicalText: `于 ${formatCnDate(peakMs)}，${pCn}在地心视黄经 ${st.lonDeg.toFixed(2)}° 处角速度趋近 0°/日并进入${st.motionCn}，有效转向观察区间为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}。`,
        westernBrief: `${pCn}${st.motionCn}`,
        westernDetail: `行运${pCn}处于${st.motionCn}（本命共振 ${resonanceProfiles[rx.planet].resonanceWeight.toFixed(2)} 倍），传统上常作为回溯复核与调整节拍的时间锚点。`,
      });
    }
  }

  // 2. Exact Natal Aspects expanded by planet-speed effective orb (±3d / ±5d / ±10d)
  for (const asp of aspects) {
    const peakMs = Date.parse(asp.exactUtcIso);
    if (peakMs < rangeStartMs || peakMs > rangeEndMs) continue;
    const orbDays = PLANET_ORB_DAYS[asp.transitPlanet];
    const { startMs, endMs } = clipWindowSpan(
      peakMs - orbDays * DAY_MS,
      peakMs + orbDays * DAY_MS,
      rangeStartMs,
      rangeEndMs,
    );
    const pCn = PLANET_CN[asp.transitPlanet];
    const tCn = TARGET_CN[asp.natalTarget];
    const dignity = resolveDignity(asp.transitPlanet, Math.floor(asp.transitLonDeg / 30));
    const isAnchor =
      asp.natalTarget === 'Sun' || asp.natalTarget === 'Moon' || asp.natalTarget === 'ASC';
    const aspectBonus = (isAnchor ? 24 : 13) * (asp.isTransitRetrograde ? 0.92 : 1.05);
    const isHard = asp.aspectDeg === 90 || asp.aspectDeg === 180;
    const dynamics: DynamicsMode = asp.isTransitRetrograde
      ? 'review'
      : isHard
        ? 'friction'
        : 'flow';
    const archetype: WindowArchetype =
      dynamics === 'review'
        ? 'consolidation_review'
        : dynamics === 'friction'
          ? isAnchor
            ? 'breakthrough'
            : 'calibration_recharge'
          : 'expansion';
    const aspectCn =
      asp.aspectDeg === 0
        ? '合相（0°）'
        : asp.aspectDeg === 90
          ? '刑相（90°）'
          : asp.aspectDeg === 120
            ? '拱相（120°）'
            : '冲相（180°）';

    candidates.push({
      id: `${asp.transitPlanet}-aspect-${asp.natalTarget}-${asp.aspectDeg}-${formatIsoDayKey(peakMs)}`,
      kind: 'aspect',
      planet: asp.transitPlanet,
      peakMs,
      startMs,
      endMs,
      lonDeg: asp.transitLonDeg,
      dignity,
      aspectDeg: asp.aspectDeg,
      natalTarget: asp.natalTarget,
      score: scoreCandidate(asp.transitPlanet, 27, dignity, aspectBonus, 0),
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(peakMs)}，${pCn}地心视黄经抵达 ${asp.transitLonDeg.toFixed(2)}°，与出生时刻${tCn}黄经 ${asp.natalLonDeg.toFixed(2)}° 精确形成 ${asp.aspectDeg}° 夹角（有效入相至出相跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}）。`,
      westernBrief: `${pCn}与本命${tCn} ${asp.aspectDeg}°`,
      westernDetail: `行运${pCn}（本命共振 ${resonanceProfiles[asp.transitPlanet].resonanceWeight.toFixed(2)} 倍）与本命${tCn}形成${aspectCn}，古典状态为${knowledgeDict.dignityLabels[dignity]}。`,
    });
  }

  // 3. Zodiac Ingresses expanded by planet-speed orb
  for (const ing of ingresses) {
    const peakMs = Date.parse(ing.utcIso);
    if (peakMs < rangeStartMs || peakMs > rangeEndMs) continue;
    const orbDays = PLANET_ORB_DAYS[ing.planet];
    const { startMs, endMs } = clipWindowSpan(
      peakMs - orbDays * DAY_MS,
      peakMs + orbDays * DAY_MS,
      rangeStartMs,
      rangeEndMs,
    );
    const pCn = PLANET_CN[ing.planet];
    const toSector = knowledgeDict.zodiacSectors[ing.toSectorIndex];
    const toZodiacCn = toSector?.zodiacCn ?? '新扇区';
    const dignity = resolveDignity(ing.planet, ing.toSectorIndex);
    const dynamics: DynamicsMode = ing.direction === 'retrograde' ? 'review' : 'reset';
    const archetype: WindowArchetype =
      ing.direction === 'retrograde'
        ? 'consolidation_review'
        : DIGNITY_AFFINITY[dignity] > 0
          ? 'expansion'
          : 'calibration_recharge';

    candidates.push({
      id: `${ing.planet}-ingress-${ing.toSectorIndex}-${formatIsoDayKey(peakMs)}`,
      kind: 'ingress',
      planet: ing.planet,
      peakMs,
      startMs,
      endMs,
      lonDeg: ing.boundaryLonDeg,
      targetSectorIndex: ing.toSectorIndex,
      dignity,
      toZodiacCn,
      isReentry: ing.isReentry,
      score: scoreCandidate(ing.planet, 20, dignity, 4, ing.isReentry ? 6 : 0),
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(peakMs)}，${pCn}${ing.direction === 'direct' ? '顺行' : '逆行'}跨越黄经 ${ing.boundaryLonDeg}° 边界，有效换区影响跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}。`,
      westernBrief: `${pCn}${ing.isReentry ? '重入' : '进入'}${toZodiacCn}`,
      westernDetail: `行运${pCn}（本命共振 ${resonanceProfiles[ing.planet].resonanceWeight.toFixed(2)} 倍）${ing.isReentry ? '再次进入' : '换入'}${toZodiacCn}，古典状态为${knowledgeDict.dignityLabels[dignity]}。`,
    });
  }

  return candidates.sort(
    (a, b) => b.score - a.score || a.peakMs - b.peakMs || a.id.localeCompare(b.id),
  );
}

function selectGlobalNonOverlapping(candidates: CandidateTrigger[]): CandidateTrigger[] {
  const picked: CandidateTrigger[] = [];
  const planetCounts = new Map<FivePlanetId, number>();

  const fits = (cand: CandidateTrigger, gapMs: number): boolean =>
    picked.every(
      (existing) => cand.endMs + gapMs < existing.startMs || cand.startMs > existing.endMs + gapMs,
    );

  // Pass 1: clean global spacing (>= 4 day gap) with planetary diversity (max 2 windows per planet)
  for (const cand of candidates) {
    const count = planetCounts.get(cand.planet) ?? 0;
    if (count >= 2) continue;
    if (fits(cand, MIN_GAP_MS)) {
      picked.push(cand);
      planetCounts.set(cand.planet, count + 1);
      if (picked.length === 5) break;
    }
  }

  // Pass 2: if diverse pool yielded < 5 spaced windows, allow remaining spaced candidates
  if (picked.length < 5) {
    for (const cand of candidates) {
      if (picked.some((p) => p.id === cand.id)) continue;
      if (fits(cand, MIN_GAP_MS)) {
        picked.push(cand);
        if (picked.length === 5) break;
      }
    }
  }

  // Pass 3: for tight/short ranges with fewer than 3 peaks, allow non-overlapping with 1-day gap
  if (picked.length < 3) {
    for (const cand of candidates) {
      if (picked.some((p) => p.id === cand.id)) continue;
      if (fits(cand, DAY_MS)) {
        picked.push(cand);
        if (picked.length === 3) break;
      }
    }
  }

  return picked.sort((a, b) => a.startMs - b.startMs);
}

function buildEnergyTip(
  balance: BalanceNeedProfile,
  stance: ClimateStance,
  bagua: LaterHeavenBaguaId,
): string {
  const isHotDryAntiWood =
    balance.seasonalClimate === 'hot_dry' && balance.antiNaiveDeficiencyTriggered;

  if (isHotDryAntiWood) {
    return '盛夏炎燥格局重在“降温与留白”：每天固定 30 分钟彻底离开屏幕与消息流，通过规律补水、清淡饮食和早睡给精力降噪。';
  }
  if (balance.seasonalClimate === 'cold_wet' || balance.seasonalClimate === 'cold_dry') {
    return stance === 'strained'
      ? '寒凉调候底色遇到承压节律时，优先保证白天户外见光与温热规律饮食，把重要谈判排在精力最暖的上午或午后。'
      : '用适度体能活动与面对面交流激活状态，把整块高专注时间留给最核心的 1 项产出。';
  }
  if (stance === 'strained') {
    return '主动为日程预留 20% 空白缓冲，先删掉一项临时加塞的低价值消耗，晚上 11 点前停屏让大脑彻底复位。';
  }
  if (bagua === '艮' || bagua === '坎') {
    return '把注意力收束到单一主线，用“固定起止时间 + 单任务番茄钟”代替多线程切换，精力恢复最快。';
  }
  return '把 70% 精力投向这几天杠杆最高的那一件事，白天推进连接，傍晚留 15 分钟写下复盘要点。';
}

function buildWindowVerdict(
  cand: CandidateTrigger,
  durationDays: number,
  stance: ClimateStance,
  bagua: LaterHeavenBaguaId,
  balance: BalanceNeedProfile,
): string {
  const domain = PLANET_COPY[cand.planet].domain;
  const posture = BAGUA_POSTURES[bagua];
  const climateWord = CLIMATE_CN[balance.seasonalClimate];

  if (stance === 'favorable') {
    return `这 ${durationDays} 天你的${domain}与当下岁运顺势共振，又逢「${posture.label}」，特别适合${posture.shortCue}——趁阻力最小把准备好的事直接推向落地。`;
  }
  if (stance === 'strained') {
    return `这 ${durationDays} 天围绕${domain}的外部拉扯感偏强，且当下岁运对本命${climateWord}底色略显过载；顺应「${posture.label}」先稳节奏、先做减法，比硬顶加速更省力。`;
  }
  return `这 ${durationDays} 天焦点落在${domain}，当下节律取「${posture.label}」之势——把握好「${posture.shortCue}」的寸劲，把精力集中到最关键的一步即可见效。`;
}

function buildClimateAction(balance: BalanceNeedProfile, stance: ClimateStance): string {
  const isHotDryAntiWood =
    balance.seasonalClimate === 'hot_dry' && balance.antiNaiveDeficiencyTriggered;
  if (isHotDryAntiWood) {
    return '遇到急促催促时先用冷静清单降噪，以客观数据和书面步骤替代情绪化推进。';
  }
  const favNames = balance.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
  if (stance === 'favorable') {
    return favNames
      ? `当下岁运较贴合本命调候所喜（${favNames}），适合把已有积累主动亮出来，争取外部正向回应。`
      : '当下整体承接力顺畅，适合把准备充分的方案拿出来做一次小范围落地。';
  }
  if (stance === 'strained') {
    return '当下并行事务容易互相挤占精力，优先砍掉一项边缘杂务，为关键决策留出二次核对空间。';
  }
  return '先锁定当下最能改变局面的那 1 个现实条件，验证清楚后再决定投入多大精力。';
}

const NATAL_HOUSE_META: Readonly<
  Record<number, { title: string; arena: string; actionAngle: string }>
> = {
  1: { title: '第一宫（命宫 · 自我起点）', arena: '个人形象、主动破冰与主线定调', actionAngle: '站到台前主动定下自己的节奏与边界' },
  2: { title: '第二宫（财帛宫 · 价值沉淀）', arena: '财务现金流、核心技能与真实价值感', actionAngle: '盘点可复利的核心技能与预算结构，务实兑现回报' },
  3: { title: '第三宫（兄弟宫 · 沟通学习）', arena: '表达写作、日常沟通与短程协作', actionAngle: '用清晰书面纪要与高频轻量对齐推动信息流转' },
  4: { title: '第四宫（田宅宫 · 内在根基）', arena: '家庭归属、居住空间与心理安全感', actionAngle: '先安顿好后方生活秩序与情绪底座，再向外发力' },
  5: { title: '第五宫（子女宫 · 创意热爱）', arena: '创作表达、个人热爱与亮点展示', actionAngle: '把打磨中的创意作品推到阳光下试水，享受创造心流' },
  6: { title: '第六宫（奴仆宫 · 日常秩序）', arena: '工作流优化、细节交付与身心作息', actionAngle: '砍掉流程里的隐性耗损，把作息和待办梳理到丝滑运转' },
  7: { title: '第七宫（夫妻宫 · 伴侣契约）', arena: '亲密关系、重要合伙与公开协议', actionAngle: '与关键搭档或伴侣坦诚核对彼此预期，白纸黑字定好共识' },
  8: { title: '第八宫（疾厄宫 · 深度转化）', arena: '深层资源整合、共享财务与旧模式重塑', actionAngle: '正视复杂承诺里的隐性条款，果断清理消耗精力的旧包袱' },
  9: { title: '第九宫（迁移宫 · 视野远行）', arena: '格局升级、跨界进修与长远航向', actionAngle: '跳出眼下琐碎拉高视角，通过深度阅读或跨界对话打开新思路' },
  10: { title: '第十宫（官禄宫 · 事业高峰）', arena: '职业履历、公众口碑与长期主业担当', actionAngle: '围绕最能代表你专业高度的主线项目交出关键里程碑' },
  11: { title: '第十一宫（福德宫 · 社群愿景）', arena: '圈层人脉、团队共创与长期理想', actionAngle: '主动链接同频伙伴与外部资源网络，借助群体势能放大声量' },
  12: { title: '第十二宫（玄秘宫 · 幕后蓄能）', arena: '潜意识整理、独处复盘与能量修复', actionAngle: '减少无效社交曝光，在安静留白中完成内部清零与下一阶段备料' },
};

const BAGUA_CLASSICAL_IMAGE: Record<LaterHeavenBaguaId, string> = {
  震: '《说卦传》「帝出乎震」——雷动春生，万象始发，贵在抢占起势第一拍',
  巽: '《说卦传》「齐乎巽」——风行无隙，柔顺渐入，贵在润物无声地打通共识',
  离: '《说卦传》「相见乎离」——火明中天，昭然若揭，贵在清晰呈现与守住冷静边界',
  坤: '《说卦传》「致役乎坤」——地厚载物，务实承托，贵在夯实底座与稳盘交付',
  兑: '《说卦传》「说言乎兑」——泽润相悦，敞开对话，贵在借沟通促成互利落地',
  乾: '《说卦传》「战乎乾」——天行健毅，定鼎收官，贵在果断拍板与扛起主轴',
  坎: '《说卦传》「劳乎坎」——水行险阻，潜流蓄深，贵在核查底线与留足安全垫',
  艮: '《说卦传》「成言乎艮」——山止知节，终始之枢，贵在主动做减法与收束聚焦',
};

const DIGNITY_CN_MAP: Record<DignityStatus, string> = {
  domicile: '入庙（本位有力）',
  exaltation: '曜升（气势高扬）',
  peregrine: '游走（随势而动）',
  detriment: '失势（需借巧劲）',
  fall: '落陷（宜收锋蓄力）',
};

function resolveWesternHouseOverlay(
  lonDeg: number,
  planet: FivePlanetId,
  dignity: DignityStatus,
  aspectSummary: string,
  layer2: MetaphysicsFusionPayload,
  sectorIndexOverride?: number,
): WesternHouseTransitV35 {
  const norm = normalizeAngleDeg(lonDeg);
  const signIdx =
    sectorIndexOverride !== undefined
      ? ((sectorIndexOverride % 12) + 12) % 12
      : Math.floor(norm / 30) % 12;
  const sector = knowledgeDict.zodiacSectors[signIdx]!;
  const matchedHouse =
    layer2.wheelAlignment.wholeSignHouses.find(
      (h) => h.zodiacId === sector.zodiacId,
    ) ?? layer2.wheelAlignment.wholeSignHouses[0]!;
  const houseNum = matchedHouse.houseNumber;
  const houseMeta = NATAL_HOUSE_META[houseNum] ?? NATAL_HOUSE_META[1]!;
  const planetCn = PLANET_CN[planet];
  const dignityCn = DIGNITY_CN_MAP[dignity];

  const narrative = `流运${planetCn}行经${sector.zodiacCn}（尊贵度：${dignityCn}），正落入你本命星盘的${houseMeta.title}——把天象能量直接投射到「${houseMeta.arena}」。${aspectSummary}，适合${houseMeta.actionAngle}。`;

  return {
    transitPlanetCn: planetCn,
    transitZodiacCn: sector.zodiacCn,
    natalHouseNumber: houseNum,
    natalHouseTitle: houseMeta.title,
    natalHouseArena: houseMeta.arena,
    aspectSummary,
    dignityCn,
    narrative,
    classicalRef: '依托勒密《四书》《基督教占星》古典庙旺尊贵度与整宫制 12 宫行运推演',
  };
}

function buildMultiDisciplineSynthesisV35(params: {
  eventBaZi: BaZiChart;
  balanceNeed: BalanceNeedProfile;
  ziweiChart: ZiWeiChartV35;
  baguaPrimary: LaterHeavenBaguaId;
  westernOverlay: WesternHouseTransitV35;
  westernDynamics: DynamicsMode;
  durationDays: number | null;
  stance: ClimateStance;
  layer1: PhysicalAstroPayload;
}): MultiDisciplineSynthesisV35 {
  const {
    eventBaZi,
    balanceNeed,
    ziweiChart,
    baguaPrimary,
    westernOverlay,
    westernDynamics,
    durationDays,
    stance,
    layer1,
  } = params;
  const ct = eventBaZi.currentTimeline;
  const activeDayun =
    ct.currentDayunIndex === null
      ? null
      : (eventBaZi.dayun.cycles.find((c) => c.index === ct.currentDayunIndex) ?? null);

  const baziDynamics = computeBaZiPeriodDynamics(eventBaZi, balanceNeed, {
    activeDayun,
    liunian: {
      year: ct.liunian.year,
      stem: ct.liunian.stem,
      branch: ct.liunian.branch,
      ganZhi: ct.liunian.ganZhi,
    },
    liuyue: {
      stem: ct.liuyue.stem,
      branch: ct.liuyue.branch,
      ganZhi: ct.liuyue.ganZhi,
      solarTermName: ct.liuyue.solarTermName,
    },
  });

  const ziweiOverlay = computeZiWeiTransitOverlay(ziweiChart, {
    liunian: { stem: ct.liunian.stem, branch: ct.liunian.branch, ganZhi: ct.liunian.ganZhi },
    liuyue: { stem: ct.liuyue.stem, branch: ct.liuyue.branch, ganZhi: ct.liuyue.ganZhi },
  });

  const sovereignHexagram = resolveSovereignHexagram(ct.liuyue.branch);
  const xuankongOverlay = computeXuanKongOverlay(eventBaZi, balanceNeed, layer1.input);
  const stagePhrase = formatLifeStageForProse(baziDynamics.periodTenGods.liuyueLifeStage);
  const dayMasterBaselineLabel = `${baziDynamics.natalPatternLabel} · 流月十二长生「${stagePhrase}」`;

  const rawVotes = extractDisciplineVotesV4({
    baziDynamics,
    ziweiOverlay,
    westernOverlay,
    westernDynamics,
    xuankongOverlay,
    baguaPrimary,
    easternStance: stance,
    balanceNeed,
  });
  const convergence = computeMultiDisciplineConvergence(rawVotes, dayMasterBaselineLabel);

  const baguaSpec = BAGUA_POSTURES[baguaPrimary];
  const topHit = baziDynamics.interactions[0];
  const annLu = ziweiOverlay.annualSiHua[0];
  const monLu = ziweiOverlay.monthlySiHua[0];
  const monJi = ziweiOverlay.monthlySiHua[3];

  const timeLead = durationDays
    ? `在这 ${durationDays} 天里，你的${baziDynamics.dayMaster}${ELEMENT_CN[baziDynamics.dayMasterElement]}日主行经「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel}（${baziDynamics.periodTenGods.liunianStemGod}） · ${baziDynamics.periodTenGods.liuyueLabel}（${baziDynamics.periodTenGods.liuyueStemGod}／十二长生·${stagePhrase}）」，时令消息卦值「${sovereignHexagram.nameCn}·${sovereignHexagram.phaseLabel}」。`
    : `这一天你的${baziDynamics.dayMaster}${ELEMENT_CN[baziDynamics.dayMasterElement]}日主行于「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel}（${baziDynamics.periodTenGods.liunianStemGod}） · ${baziDynamics.periodTenGods.liuyueLabel}（${baziDynamics.periodTenGods.liuyueStemGod}／十二长生·${stagePhrase}）」，消息卦值「${sovereignHexagram.nameCn}」。`;

  const baziHitClause = topHit
    ? `八字触发「${topHit.label}」，直接作用于你的${topHit.affectedDomain}——${topHit.plainMeaning}`
    : `八字岁运与原局气机温和衔接，顺应${CLIMATE_CN[balanceNeed.seasonalClimate]}调候底色稳步推进。`;

  const ziweiClause =
    annLu && monLu && monJi
      ? `紫微「${ziweiChart.bureauName}」流年命宫走入本命「${ziweiOverlay.liunianMingNatalPalace}宫」，流年${annLu.star}化禄点亮「${annLu.natalPalace}宫」，流月${monLu.star}化禄在「${monLu.natalPalace}宫」递来突破口、${monJi.star}化忌提示「${monJi.natalPalace}宫」放缓核实。`
      : ziweiOverlay.summaryNarrative;

  const focusTieIn = convergence.primaryFocus
    ? `西方行运${westernOverlay.transitPlanetCn}同步落入本命第 ${westernOverlay.natalHouseNumber} 宫（${westernOverlay.natalHouseArena}），与东方多脉交汇锁定「${convergence.primaryFocus.domainCn}（${convergence.primaryFocus.stateLabel}）」，合参「${baguaSpec.label}」精准发力即可事半功倍。`
    : `西方行运${westernOverlay.transitPlanetCn}落入本命第 ${westernOverlay.natalHouseNumber} 宫（${westernOverlay.natalHouseArena}），${westernOverlay.aspectSummary}；合参「${baguaSpec.label}」，沿着「${baguaSpec.shortCue}」稳中推进最省力。`;

  const runningPanorama = `${timeLead}${baziHitClause}${ziweiClause}${focusTieIn}`;
  const fourDisciplineTagline = convergence.primaryFocus
    ? `★ ${convergence.primaryFocus.headline}（${convergence.primaryFocus.stateLabel}） · 第${westernOverlay.natalHouseNumber}宫 × ${baguaPrimary}卦`
    : `八字·${baziDynamics.periodTenGods.liuyueStemGod} × 紫微·${annLu ? `${annLu.star}禄入${annLu.natalPalace}` : ziweiChart.bureauName} × 星盘·第${westernOverlay.natalHouseNumber}宫 × ${baguaPrimary}卦·${sovereignHexagram.nameCn}`;

  return {
    runningPanorama,
    fourDisciplineTagline,
    baziDynamics,
    ziweiOverlay,
    westernOverlay,
    baguaSummary: {
      trigram: baguaPrimary,
      postureLabel: baguaSpec.label,
      seasonalNote: `${ct.liuyue.solarTermName}当令 · ${sovereignHexagram.unicode} ${sovereignHexagram.nameCn}（${sovereignHexagram.phaseLabel}） · 本命${CLIMATE_CN[balanceNeed.seasonalClimate]}调候`,
      classicalImage: `${BAGUA_CLASSICAL_IMAGE[baguaPrimary]}；消息卦提示：${sovereignHexagram.turningNote}`,
      sovereignHexagram,
    },
    xuankongOverlay,
    convergence,
  };
}

function synthesizeWindow(
  cand: CandidateTrigger,
  isAnnualPeak: boolean,
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  ziweiChart: ZiWeiChartV35,
): RhythmWindowV3 {
  const peakUtcIso = new Date(cand.peakMs).toISOString();
  const startUtcIso = new Date(cand.startMs).toISOString();
  const endUtcIso = new Date(cand.endMs).toISOString();
  const startDay = Math.floor(cand.startMs / DAY_MS);
  const endDay = Math.floor(cand.endMs / DAY_MS);
  const durationDays = Math.max(1, endDay - startDay + 1);

  const eventBaZi = computeBaZiAndQuantification(layer1, peakUtcIso).bazi;
  const eastern = evaluateEasternAlignment(eventBaZi, layer2.balanceNeed);
  const baguaPrimary = resolveBaguaFromBranch(eventBaZi.currentTimeline.liuyue.branch);
  const baguaSpec = BAGUA_POSTURES[baguaPrimary];
  const triggerBagua = resolveBaguaFromLongitude(
    cand.targetSectorIndex !== undefined ? cand.targetSectorIndex * 30 + 15 : cand.lonDeg,
  );
  const secondaryBaguaClause =
    triggerBagua !== baguaPrimary
      ? `触发星体所落扇区另带${triggerBagua}卦意象作为辅助层次。`
      : '';

  const pCopy = PLANET_COPY[cand.planet];
  const stanceLabel =
    eastern.stance === 'favorable'
      ? '助喜顺势'
      : eastern.stance === 'strained'
        ? '略显过载宜留白'
        : '平和可调';

  const hotDryNote =
    layer2.balanceNeed.seasonalClimate === 'hot_dry' &&
    layer2.balanceNeed.antiNaiveDeficiencyTriggered
      ? '此局属盛夏炎燥，调候原则取水润燥、金泄燥土，重冷静减噪而非盲目增木。'
      : '';

  const westernOverlay = resolveWesternHouseOverlay(
    cand.lonDeg,
    cand.planet,
    cand.dignity,
    cand.westernBrief,
    layer2,
    cand.targetSectorIndex,
  );

  const synthesisV35 = buildMultiDisciplineSynthesisV35({
    eventBaZi,
    balanceNeed: layer2.balanceNeed,
    ziweiChart,
    baguaPrimary,
    westernOverlay,
    westernDynamics: cand.dynamics,
    durationDays,
    stance: eastern.stance,
    layer1,
  });

  // Personalize 适宜 / 注意 / 总结 organically from Multi-Discipline Convergence Focus + XuanKong space cue!
  const topHit = synthesisV35.baziDynamics.interactions[0];
  const monLu = synthesisV35.ziweiOverlay.monthlySiHua[0];
  const monJi = synthesisV35.ziweiOverlay.monthlySiHua[3];
  const houseMeta = NATAL_HOUSE_META[westernOverlay.natalHouseNumber] ?? NATAL_HOUSE_META[1]!;
  const primaryFocus = synthesisV35.convergence?.primaryFocus ?? null;
  const xkPref = synthesisV35.xuankongOverlay?.preferredPalaces[0];
  const xkQuiet = synthesisV35.xuankongOverlay?.quietPalaces[0];

  const personalizedDo1 = primaryFocus
    ? `聚焦多脉重点「${primaryFocus.domainCn}」：${primaryFocus.oneLineTakeaway}`
    : `聚焦本命第 ${westernOverlay.natalHouseNumber} 宫（${houseMeta.arena}）：${houseMeta.actionAngle}。`;
  const personalizedDo2 = monLu
    ? `借流月紫微「${monLu.star}化禄入${monLu.natalPalace}宫」与八字「${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}」当令势能，${pCopy.doCore[cand.dynamics]}`
    : pCopy.doCore[cand.dynamics];
  const personalizedDo3 = xkPref
    ? `空间环境微调：近期深度工作与关键思考可优先利用居所/办公区「${xkPref.directionCn}（${xkPref.trigramCn}宫 · ${xkPref.reason}）」明亮清朗区域；${buildClimateAction(layer2.balanceNeed, eastern.stance)}`
    : topHit
      ? `顺应八字「${topHit.label}」与「${baguaSpec.label}」：${buildClimateAction(layer2.balanceNeed, eastern.stance)}`
      : buildClimateAction(layer2.balanceNeed, eastern.stance);

  const personalizedAvoid1 = monJi
    ? `留意流月「${monJi.star}化忌入${monJi.natalPalace}宫」提示：在${monJi.natalPalace}相关事项上别凭一时执念硬顶，${pCopy.avoidCore[cand.dynamics]}`
    : pCopy.avoidCore[cand.dynamics];
  const personalizedAvoid2 = xkQuiet
    ? `空间与节奏留白：「${xkQuiet.directionCn}（${xkQuiet.trigramCn}宫 · ${xkQuiet.reason}）」保持整洁安静、暂缓大动干戈；${baguaSpec.avoidAction}`
    : topHit && topHit.tone === 'tension'
      ? `面对八字「${topHit.label}」对${topHit.affectedDomain}的扰动，${baguaSpec.avoidAction}`
      : baguaSpec.avoidAction;

  const doList = [personalizedDo1, personalizedDo2, personalizedDo3];
  const avoidList = [personalizedAvoid1, personalizedAvoid2];
  const summaryVerdict = buildWindowVerdict(
    cand,
    durationDays,
    eastern.stance,
    baguaPrimary,
    layer2.balanceNeed,
  );
  const energyList = [
    summaryVerdict,
    buildEnergyTip(layer2.balanceNeed, eastern.stance, baguaPrimary),
  ];

  const evidenceSummary = `${eastern.pillarLabel}（${stanceLabel}） × ${baguaSpec.label} × ${cand.westernBrief}`;
  const symbolicText =
    `东方岁运落于${eastern.pillarLabel}（${eventBaZi.currentTimeline.liuyue.solarTermName}当令，${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），相对本命${layer2.bazi.dayMaster.stem}日主与${CLIMATE_CN[layer2.balanceNeed.seasonalClimate]}调候整体${stanceLabel}。${hotDryNote}` +
    `紫微${ziweiChart.bureauName}流年命宫走入「${synthesisV35.ziweiOverlay.liunianMingNatalPalace}宫」，当令后天八卦为「${baguaSpec.label}」；${secondaryBaguaClause}` +
    `${cand.westernDetail}`;

  return {
    id: cand.id,
    startUtcIso,
    peakUtcIso,
    endUtcIso,
    durationDays,
    shortSpanLabel: formatShortSpan(cand.startMs, cand.endMs),
    fullSpanLabel: formatFullSpan(cand.startMs, cand.endMs, durationDays),
    hookTitle: pCopy.hooks[cand.dynamics],
    headline: pCopy.headlines[cand.dynamics],
    kindLabel: KIND_LABELS[cand.archetype],
    archetype: cand.archetype,
    personalRelevanceScore: cand.score,
    isAnnualPeak,
    triggerPlanet: cand.planet,
    baguaPrimary,
    baguaPostureLabel: baguaSpec.label,
    oneLineVerdict: summaryVerdict,
    doList,
    avoidList,
    energyList,
    evidenceSummary,
    physicalEvidence: { tag: '[物理观测]', text: cand.physicalText },
    symbolicEvidence: { tag: '[符号隐喻]', text: symbolicText },
    synthesisV35,
  };
}

function buildDailyIntensityCurve(
  rangeStartMs: number,
  totalDays: number,
  windows: RhythmWindowV3[],
  allCandidates: CandidateTrigger[],
): RhythmDayCurvePointV3[] {
  const windowRanges = windows.map((w) => ({
    id: w.id,
    startMs: Date.parse(w.startUtcIso),
    peakMs: Date.parse(w.peakUtcIso),
    endMs: Date.parse(w.endUtcIso),
    score: w.personalRelevanceScore,
  }));

  const selectedIds = new Set(windows.map((w) => w.id));
  const secondaryPeaks = allCandidates
    .filter((c) => !selectedIds.has(c.id))
    .slice(0, 12)
    .map((c) => ({ peakMs: c.peakMs, score: Math.min(54, c.score * 0.56) }));

  const points: RhythmDayCurvePointV3[] = [];
  for (let d = 0; d <= totalDays; d += 1) {
    const ms = rangeStartMs + d * DAY_MS;
    const utcIso = new Date(ms).toISOString();
    let intensity = 17 + Math.sin(d * 0.06) * 3.5 + Math.cos(d * 0.13) * 2;
    let matchedId: string | null = null;

    for (const wr of windowRanges) {
      if (ms >= wr.startMs && ms <= wr.endMs) {
        matchedId = wr.id;
      }
      const halfSpanDays = Math.max(3, (wr.endMs - wr.startMs) / DAY_MS / 1.7);
      const distDays = (ms - wr.peakMs) / DAY_MS / halfSpanDays;
      const bump = 17 + (wr.score - 17) * Math.exp(-0.5 * distDays * distDays);
      if (bump > intensity) intensity = bump;
    }

    for (const sp of secondaryPeaks) {
      const distDays = (ms - sp.peakMs) / DAY_MS / 3.5;
      const bump = 17 + (sp.score - 17) * Math.exp(-0.5 * distDays * distDays);
      if (bump > intensity) intensity = bump;
    }

    points.push({
      dayIndex: d,
      utcIso,
      dateLabel: DateTime.fromMillis(ms, { zone: 'utc' }).toFormat('yyyy-MM-dd'),
      intensity: Math.round(Math.max(12, Math.min(98, intensity)) * 10) / 10,
      windowId: matchedId,
    });
  }

  return points;
}

/**
 * Computes the complete V3 annual rhythm timeline:
 * - True multi-day effective windows (7–21d, slow retrogrades strictly ±3d station turns)
 * - Global cross-planet non-overlapping 3–5 highlight windows
 * - 365-day glowing waveform intensity curve
 * - Astrology × WuXing × Later-Heaven Bagua Style A concrete guidance
 */
export function computeRhythmTimelineV3(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  referenceUtcIso: string,
): PersonalRhythmV3 {
  const { startUtc, endUtc } = layer1.transits.range;
  const rangeStartMs = Date.parse(startUtc);
  const rangeEndMs = Date.parse(endUtc);
  const totalDays = Math.max(1, Math.round((rangeEndMs - rangeStartMs) / DAY_MS));

  const allCandidates = collectCandidateTriggers(layer1, layer2);
  const selectedCandidates = selectGlobalNonOverlapping(allCandidates);

  let annualPeakId: string | null = null;
  let bestScore = -1;
  for (const c of selectedCandidates) {
    if (c.score > bestScore) {
      bestScore = c.score;
      annualPeakId = c.id;
    }
  }

  const ziweiChart = computeZiWeiChart(layer1.time, layer1.input.ziHourSect ?? 2);

  const windows = selectedCandidates.map((cand) =>
    synthesizeWindow(cand, cand.id === annualPeakId, layer1, layer2, ziweiChart),
  );

  // Guarantee unique curiosity hook titles across all selected highlight cards
  const seenHooks = new Set<string>();
  for (const win of windows) {
    if (seenHooks.has(win.hookTitle)) {
      const prefix = win.hookTitle.split(' · ')[0] ?? win.hookTitle;
      win.hookTitle = `${prefix} · ${win.baguaPrimary}卦${BAGUA_POSTURES[win.baguaPrimary].shortCue}`;
    }
    seenHooks.add(win.hookTitle);
  }
  const dailyIntensityCurve = buildDailyIntensityCurve(
    rangeStartMs,
    totalDays,
    windows,
    allCandidates,
  );

  // Default focus lands directly on the #1 annual peak window; falls back to reference date if empty
  let defaultFocusDayIndex = 0;
  const peakWin = windows.find((w) => w.isAnnualPeak);
  if (peakWin) {
    const rawIdx = Math.round((Date.parse(peakWin.peakUtcIso) - rangeStartMs) / DAY_MS);
    defaultFocusDayIndex = Math.max(0, Math.min(totalDays, rawIdx));
  } else {
    const refMs = Date.parse(referenceUtcIso);
    if (Number.isFinite(refMs) && refMs >= rangeStartMs && refMs <= rangeEndMs) {
      defaultFocusDayIndex = Math.max(0, Math.min(totalDays, Math.round((refMs - rangeStartMs) / DAY_MS)));
    }
  }

  return {
    rangeStartUtc: startUtc,
    rangeEndUtc: endUtc,
    referenceUtcIso,
    totalDays,
    defaultFocusDayIndex,
    windows,
    dailyIntensityCurve,
    ziweiChart,
  };
}

/**
 * Evaluates any arbitrary probed day along the V3 rhythm axis:
 * - Resolves exact Gate-1 Eastern DaYun/LiuNian/LiuYue via `cycles.find(c => c.index === currentDayunIndex)`
 * - Resolves single-authority Later-Heaven Bagua from active `liuyue.branch`
 * - Matches either a highlight window (1:1) or builds a concrete quiet-day card with countdown to the next peak
 */
export function evaluateDayV3(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  rhythm: PersonalRhythmV3,
  probeUtcIso: string,
): DayRhythmProbeV3 {
  const parsed = DateTime.fromISO(probeUtcIso, { zone: 'utc', setZone: true });
  if (!parsed.isValid) {
    throw new RangeError(`Invalid probe UTC ISO timestamp: ${probeUtcIso}`);
  }
  const utcDt = parsed.toUTC();
  const probeMs = utcDt.toMillis();
  const normalizedIso = new Date(probeMs).toISOString();
  const probeDateLabel = `${utcDt.year}年${utcDt.month}月${utcDt.day}日`;

  const probedBaZi = computeBaZiAndQuantification(layer1, normalizedIso).bazi;
  const { currentTimeline, dayun } = probedBaZi;
  const activeDayun =
    currentTimeline.currentDayunIndex === null
      ? null
      : (dayun.cycles.find((c) => c.index === currentTimeline.currentDayunIndex) ?? null);

  const eastern: DayRhythmProbeV3['eastern'] = {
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

  const baguaPrimary = resolveBaguaFromBranch(eastern.liuyue.branch);
  const baguaSpec = BAGUA_POSTURES[baguaPrimary];
  const easternEval = evaluateEasternAlignment(probedBaZi, layer2.balanceNeed);

  const matchedWindow =
    rhythm.windows.find(
      (w) => probeMs >= Date.parse(w.startUtcIso) && probeMs <= Date.parse(w.endUtcIso),
    ) ?? null;

  const rangeStartMs = Date.parse(rhythm.rangeStartUtc);
  const dayIdx = Math.max(
    0,
    Math.min(
      rhythm.dailyIntensityCurve.length - 1,
      Math.round((probeMs - rangeStartMs) / DAY_MS),
    ),
  );
  const intensity = rhythm.dailyIntensityCurve[dayIdx]?.intensity ?? 20;

  let nextWindow: DayRhythmProbeV3['nextWindow'] = null;
  if (!matchedWindow && rhythm.windows.length > 0) {
    const upcoming = rhythm.windows.find((w) => Date.parse(w.startUtcIso) > probeMs);
    if (upcoming) {
      const daysUntil = Math.max(1, Math.ceil((Date.parse(upcoming.startUtcIso) - probeMs) / DAY_MS));
      const targetDayIndex = Math.max(
        0,
        Math.min(rhythm.totalDays, Math.round((Date.parse(upcoming.peakUtcIso) - rangeStartMs) / DAY_MS)),
      );
      nextWindow = {
        id: upcoming.id,
        hookTitle: upcoming.hookTitle,
        daysUntil,
        targetDayIndex,
      };
    }
  }

  const activeSlowRetrogrades = layer1.transits.retrogrades.filter(
    (rx) =>
      probeMs >= Date.parse(rx.stationRetrogradeUtc) && probeMs <= Date.parse(rx.stationDirectUtc),
  );
  const sameDayAspects = layer1.transits.aspects.filter(
    (asp) => Math.abs(Date.parse(asp.exactUtcIso) - probeMs) <= DAY_MS,
  );
  const sameDayIngresses = layer1.transits.ingresses.filter(
    (ing) => Math.abs(Date.parse(ing.utcIso) - probeMs) <= DAY_MS,
  );

  const physicalBits: string[] = [];
  if (activeSlowRetrogrades.length > 0) {
    physicalBits.push(
      `处于${activeSlowRetrogrades.map((r) => PLANET_CN[r.planet]).join('、')}视逆行运行区间`,
    );
  }
  if (sameDayIngresses.length > 0) {
    physicalBits.push(
      `临近${sameDayIngresses.map((i) => `${PLANET_CN[i.planet]}跨越 ${i.boundaryLonDeg}° 边界`).slice(0, 2).join('、')}`,
    );
  }
  if (sameDayAspects.length > 0) {
    physicalBits.push(
      `临近${sameDayAspects.map((a) => `${PLANET_CN[a.transitPlanet]}与出生${TARGET_CN[a.natalTarget]} ${a.aspectDeg}° 角距`).slice(0, 2).join('、')}`,
    );
  }
  const retroPhysicalNote =
    physicalBits.length > 0
      ? `当日未落入年度精选核心高光区间，天象背景${physicalBits.join('，')}。`
      : '当日五大行星运行平稳，未落入年度精选高光区间，且前后 24 小时内无转向停滞、换界或精确黄经角距事件。';

  const ziweiChart = rhythm.ziweiChart ?? computeZiWeiChart(layer1.time, layer1.input.ziHourSect ?? 2);
  let synthesisV35: MultiDisciplineSynthesisV35;
  const probedCt = probedBaZi.currentTimeline;
  const probedDayunGanZhi =
    probedCt.currentDayunIndex === null
      ? null
      : (probedBaZi.dayun.cycles.find((c) => c.index === probedCt.currentDayunIndex)?.ganZhi ?? null);
  const windowSyn = matchedWindow?.synthesisV35;
  const canReuseWindowSynthesis = Boolean(
    windowSyn &&
      windowSyn.baziDynamics.periodTenGods.liunianLabel.startsWith(probedCt.liunian.ganZhi) &&
      windowSyn.baziDynamics.periodTenGods.liuyueLabel.startsWith(probedCt.liuyue.ganZhi) &&
      (probedDayunGanZhi === null
        ? windowSyn.baziDynamics.periodTenGods.dayunLabel === '起运前阶段'
        : windowSyn.baziDynamics.periodTenGods.dayunLabel.startsWith(probedDayunGanZhi)),
  );

  if (matchedWindow && windowSyn && canReuseWindowSynthesis) {
    synthesisV35 = windowSyn;
  } else if (matchedWindow && windowSyn) {
    // Window crosses a Jie solar-term / Lichun / DaYun boundary: preserve the window's Western overlay
    // while resyncing BaZi, ZiWei, XuanKong, and Convergence 1:1 to the probed date's exact pillars!
    const inferredDynamics: DynamicsMode =
      matchedWindow.archetype === 'expansion'
        ? 'flow'
        : matchedWindow.archetype === 'breakthrough'
          ? 'friction'
          : matchedWindow.archetype === 'consolidation_review'
            ? 'review'
            : 'reset';
    synthesisV35 = buildMultiDisciplineSynthesisV35({
      eventBaZi: probedBaZi,
      balanceNeed: layer2.balanceNeed,
      ziweiChart,
      baguaPrimary,
      westernOverlay: windowSyn.westernOverlay,
      westernDynamics: inferredDynamics,
      durationDays: matchedWindow.durationDays,
      stance: easternEval.stance,
      layer1,
    });
  } else {
    const fallbackAspect = sameDayAspects[0];
    const fallbackIngress = sameDayIngresses[0];
    const fallbackPlanet: FivePlanetId =
      fallbackAspect?.transitPlanet ??
      fallbackIngress?.planet ??
      activeSlowRetrogrades[0]?.planet ??
      'Jupiter';
    // Bugfix: ALWAYS compute real probe-date transit longitude via Gate-1 ephemeris helper (never birth longitude!),
    // and for retrograde/direct zodiac ingresses resolve the true target sign (toSectorIndex) rather than boundary floor.
    const fallbackLon =
      fallbackAspect?.transitLonDeg ??
      getApparentGeocentricLongitudeDeg(fallbackPlanet, probeMs);
    const fallbackSectorOverride =
      !fallbackAspect && fallbackIngress ? fallbackIngress.toSectorIndex : undefined;
    const fallbackSectorIdx =
      fallbackSectorOverride ?? Math.floor(normalizeAngleDeg(fallbackLon) / 30);
    const fallbackDignity = resolveDignity(fallbackPlanet, fallbackSectorIdx);
    const fallbackDynamics: DynamicsMode =
      fallbackAspect && (fallbackAspect.aspectDeg === 90 || fallbackAspect.aspectDeg === 180)
        ? 'friction'
        : activeSlowRetrogrades.length > 0
          ? 'review'
          : 'flow';
    const fallbackBrief = fallbackAspect
      ? `${PLANET_CN[fallbackAspect.transitPlanet]}与本命${TARGET_CN[fallbackAspect.natalTarget]}成 ${fallbackAspect.aspectDeg}° 相位`
      : fallbackIngress
        ? `${PLANET_CN[fallbackIngress.planet]}${fallbackIngress.isReentry ? '重入' : '进入'}${knowledgeDict.zodiacSectors[fallbackIngress.toSectorIndex]?.zodiacCn ?? '新扇区'}`
        : activeSlowRetrogrades[0]
          ? `${PLANET_CN[activeSlowRetrogrades[0].planet]}处于平缓逆行反思期`
          : '当日无剧烈外象相位，节奏完全由内在主导';
    const quietWestern = resolveWesternHouseOverlay(
      fallbackLon,
      fallbackPlanet,
      fallbackDignity,
      fallbackBrief,
      layer2,
      fallbackSectorOverride,
    );
    synthesisV35 = buildMultiDisciplineSynthesisV35({
      eventBaZi: probedBaZi,
      balanceNeed: layer2.balanceNeed,
      ziweiChart,
      baguaPrimary,
      westernOverlay: quietWestern,
      westernDynamics: fallbackDynamics,
      durationDays: null,
      stance: easternEval.stance,
      layer1,
    });
  }

  return {
    probeUtcIso: normalizedIso,
    probeDateLabel,
    matchedWindow,
    nextWindow,
    intensity,
    eastern,
    baguaPrimary,
    baguaPostureLabel: baguaSpec.label,
    quietHeadline: `平稳蓄能日 · 顺应「${baguaSpec.label}」稳步推进`,
    quietVerdict: `这一天没有高强度的外部行星波动，节奏完全由你主导。借当令「${baguaSpec.label}」把精力收在主线上打磨基本功，正好为下一个关键窗口提前备料。`,
    quietDoList: [
      `顺应本命第 ${synthesisV35.westernOverlay.natalHouseNumber} 宫（${synthesisV35.westernOverlay.natalHouseArena}）与流月「${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}」当令，${baguaSpec.doAction}`,
      '按原定排期推进最需要连续专注的核心事项，把当天最重要的 1 件事在傍晚前画勾收尾。',
    ],
    quietAvoidList: [
      baguaSpec.avoidAction,
      '平稳日最容易被零散消息切碎时间，避免频繁刷新无关动态。',
    ],
    quietEnergyList: [buildEnergyTip(layer2.balanceNeed, easternEval.stance, baguaPrimary)],
    quietPhysicalEvidence: {
      tag: '[物理观测]',
      text: `观测日期 ${probeDateLabel}，当令节气为「${eastern.liuyue.solarTermName}」。${retroPhysicalNote}`,
    },
    quietSymbolicEvidence: {
      tag: '[符号隐喻]',
      text: `当日东方岁运为${easternEval.pillarLabel}（${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），当令后天八卦为「${baguaSpec.label}」，无剧烈外象冲合，宜借平稳节拍沉淀主线积累。`,
    },
    synthesisV35,
  };
}
