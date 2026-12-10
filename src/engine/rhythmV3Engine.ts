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
import {
  BRANCH_CLASH_MAP,
  BRANCH_ELEMENT,
  BRANCH_HARMONY_MAP,
  STEM_ELEMENT,
  climateAffinity,
  computeDaXianPalaceQuality as computeSharedDaXianPalaceQuality,
} from './easternPeriodCore';
import { computeXuanKongOverlay } from './xuankongEngine';
import { computeZiWeiChart, computeZiWeiTransitOverlay } from './ziweiEngine';
import type {
  BalanceNeedProfile,
  BaZiChart,
  DayRhythmProbeV3,
  DignityStatus,
  ExactAspectDeg,
  FivePlanetId,
  FocusDomainId,
  LaterHeavenBaguaId,
  MetaphysicsFusionPayload,
  MultiDisciplineConvergenceV4,
  MultiDisciplineSynthesisV35,
  NatalAspectTarget,
  OuterNatalAspectTarget,
  OuterPlanetId,
  PersonalRhythmV3,
  PhysicalAstroPayload,
  RhythmDayCurvePointV3,
  RhythmLifeStageV47,
  RhythmMinorSubStageV52,
  RhythmObservationGuardV47,
  RhythmWindowV3,
  SeasonalClimate,
  WesternHouseTransitV35,
  WindowArchetype,
  WuXing,
  ZiWeiChartV35,
  ZiWeiStarBrightness,
  ZiWeiTransitOverlayV35,
} from '../../types/cosmos.schema';

const DAY_MS = 86_400_000;
const AGE_YEAR_MS = 365.2425 * DAY_MS;
const PRE_BIRTH_TOLERANCE_MS = 60_000;
const MINOR_AGE_THRESHOLD_YEARS = 17;
const MIN_GAP_MS = 4 * DAY_MS;

function resolveLifeStage(
  birthMs: number,
  targetMs: number,
  birthCivilYear?: number,
): { lifeStage: RhythmLifeStageV47; ageYears: number; minorSubStage?: RhythmMinorSubStageV52 } {
  if (targetMs < birthMs - PRE_BIRTH_TOLERANCE_MS) {
    return { lifeStage: 'pre_birth', ageYears: (targetMs - birthMs) / AGE_YEAR_MS };
  }
  const ageYears = Math.max(0, (targetMs - birthMs) / AGE_YEAR_MS);
  const bYear = birthCivilYear ?? new Date(birthMs).getUTCFullYear();
  const calAge = new Date(targetMs).getUTCFullYear() - bYear;

  if (ageYears < 1) {
    return { lifeStage: 'infant_child', ageYears, minorSubStage: 'infant' };
  }
  if (ageYears < 12 && calAge < 12) {
    return { lifeStage: 'infant_child', ageYears, minorSubStage: 'child' };
  }
  if (ageYears < MINOR_AGE_THRESHOLD_YEARS && calAge <= 16) {
    return { lifeStage: 'infant_child', ageYears, minorSubStage: 'youth_study' };
  }
  if (ageYears >= 65 || calAge >= 65) {
    return { lifeStage: 'senior', ageYears };
  }
  return { lifeStage: 'adult', ageYears };
}

function formatBirthDateCn(layer1: PhysicalAstroPayload): string {
  return `${layer1.input.year}年${layer1.input.month}月${layer1.input.day}日`;
}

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
  MC: '中天',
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

type V3TriggerKind =
  | 'station-retrograde'
  | 'station-direct'
  | 'ingress'
  | 'aspect'
  | 'outer-aspect'
  | 'eastern-peak';
type DynamicsMode = 'flow' | 'friction' | 'review' | 'reset';
type ClimateStance = 'favorable' | 'neutral' | 'strained';

const OUTER_PLANET_CN: Record<OuterPlanetId, string> = {
  Uranus: '天王星',
  Neptune: '海王星',
  Pluto: '冥王星',
};

const OUTER_PROXY_PLANET: Record<OuterPlanetId, FivePlanetId> = {
  Uranus: 'Mars',
  Neptune: 'Jupiter',
  Pluto: 'Saturn',
};

const OUTER_TARGET_CN: Record<OuterNatalAspectTarget, string> = {
  Sun: '太阳',
  Moon: '月亮',
  Mercury: '水星',
  Venus: '金星',
  Mars: '火星',
  Jupiter: '木星',
  Saturn: '土星',
  ASC: '上升点',
  MC: '中天',
  DSC: '下降点',
  IC: '天底',
};

interface EasternPeriodProfile {
  key: string;
  dayunGanZhi: string | null;
  liunianGanZhi: string;
  liuyueGanZhi: string;
  alignmentScore: number;
  dayunElScore: number;
  dominantElement: WuXing;
  stance: ClimateStance;
  dailyBaseline: number;
  candidateBoost: number;
  easternImpact: number;
  driverSummary: string;
  netPolarity: 'flow' | 'tension' | 'dialectic' | 'neutral';
}

const ELEMENT_TO_PLANET: Record<WuXing, FivePlanetId> = {
  wood: 'Jupiter',
  fire: 'Mars',
  earth: 'Saturn',
  metal: 'Venus',
  water: 'Mercury',
};

function formatPalaceName(palace: string): string {
  return palace.endsWith('宫') ? palace : `${palace}宫`;
}

/**
 * Classically grounded ZiWei DaXian palace quality score in [-4.5, +4.5],
 * delegated to shared homologous `easternPeriodCore.ts` (zero drift with V5.2 macro curve).
 */
function computeDaXianPalaceQuality(
  ziweiChart: ZiWeiChartV35,
  zwOverlay: ZiWeiTransitOverlayV35,
): number {
  return computeSharedDaXianPalaceQuality(
    ziweiChart,
    zwOverlay.activeDaXian,
    zwOverlay.daxianSiHua,
  );
}

interface CandidateTrigger {
  id: string;
  kind: V3TriggerKind;
  planet: FivePlanetId;
  outerTriggerPlanet?: OuterPlanetId;
  easternDriverSummary?: string;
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

const OUTER_PLANET_COPY: Record<
  OuterPlanetId,
  {
    domain: string;
    hooks: Record<DynamicsMode, string>;
    headlines: Record<DynamicsMode, string>;
    doCore: Record<DynamicsMode, string>;
    avoidCore: Record<DynamicsMode, string>;
  }
> = {
  Uranus: {
    domain: '破界革新、赛道变轨与突围实验',
    hooks: {
      flow: '天王破界 · 赛道突围窗',
      friction: '天王变轨 · 打破旧路径期',
      review: '天王复核 · 校准革新边界',
      reset: '天王焕新 · 重启独立路线',
    },
    headlines: {
      flow: '天王星革新顺风期：用非对称新打法撕开成长空间',
      friction: '天王星变轨校准期：外部突发变动倒逼旧模式升级',
      review: '天王星实验复盘期：把灵感跃迁沉淀为稳定方法论',
      reset: '天王星破局重启期：甩开惯性包袱切换更独立的新轨道',
    },
    doCore: {
      flow: '把酝酿已久的新工具、新产品思路或跨界方案拿出来做一次小规模快测，抢占先发身位。',
      friction: '面对突如其来的规则或排期变化，先挑出最僵化的旧流程直接替换为轻量替代方案。',
      review: '复盘近阶段所有前沿尝试，保留验证跑通的创新点，果断淘汰华而不实的伪创新。',
      reset: '为工作流或长期方向引入一项真正提升效率的结构性工具，重新拉开差异化优势。',
    },
    avoidCore: {
      flow: '切忌为了求新求变而同时推翻原本运行良好的主线业务，创新必须有隔离试错边界。',
      friction: '不要因突发意外情绪急躁而赌气辞职或草率解约，先稳住退路再做路线切换。',
      review: '避免被碎片热点牵着鼻子走，别把“换工具”当成“推进结果”。',
      reset: '切忌在尚未跑通最小闭环前就向外界过度承诺不切实际的交付时间。',
    },
  },
  Neptune: {
    domain: '灵感共振、愿景去雾与深层直觉',
    hooks: {
      flow: '海王灵感 · 愿景共鸣窗',
      friction: '海王去雾 · 核实隐性边界',
      review: '海王沉淀 · 过滤失真预期',
      reset: '海王澄明 · 重校长期愿景',
    },
    headlines: {
      flow: '海王星灵感共鸣期：创意、审美与深度共情放大影响力',
      friction: '海王星去雾校准期：先核对现实账本再评估介入深度',
      review: '海王星静心沉淀期：剥离滤镜看清真正值得长期奔赴的目标',
      reset: '海王星澄明重启期：把抽象愿景拆解成清晰可落地的行动节点',
    },
    doCore: {
      flow: '把时间向内容创作、品牌叙事、审美打磨或深度一对一连接倾斜，让好作品自然吸引同频者。',
      friction: '凡涉及合作分成、口头愿景或情绪共鸣极高的机会，全部补齐书面条款与客观数据核验。',
      review: '安排一段低噪音独处时间，逐一排查哪些承诺只停留在理想化想象里，及时止损抽离。',
      reset: '将脑海里模糊的长期蓝图压缩成 3 条可量化季度指标，让理想与现实重新对齐。',
    },
    avoidCore: {
      flow: '别只沉浸在灵感发散与情怀共鸣中忽略收尾交付，每次创作必须锁定明确发布节点。',
      friction: '切忌因同情心、人情滤镜或对方宏大画饼而放松底线核查，更不替他人模糊债务兜底。',
      review: '避免用逃避拖延或过度消耗来对抗迷茫，先睡饱再看清最核心的现实事实。',
      reset: '不要在信息仍有盲区时仓促重仓押注，先小步核实再决定是否放大投入。',
    },
  },
  Pluto: {
    domain: '深层重塑、结构蜕变与权力边界',
    hooks: {
      flow: '冥王重塑 · 深度破局窗',
      friction: '冥王蜕变 · 彻底清旧立新',
      review: '冥王深潜 · 重盘核心筹码',
      reset: '冥王重生 · 升级底层格局',
    },
    headlines: {
      flow: '冥王星深度重塑期：集中核心筹码完成关键层级跃迁',
      friction: '冥王星蜕变校准期：直面底层卡点，果断割舍高耗旧结构',
      review: '冥王星深潜复盘期：盘点真正不可替代的核心权力与资源底座',
      reset: '冥王星重生重启期：清零旧包袱后以更高格局重建主导权',
    },
    doCore: {
      flow: '把精力收束到决定未来 3–5 年竞争壁垒的 1 项核心项目上，做深做透拿回定价权。',
      friction: '直面拖延已久的底层结构瓶颈或失衡合作，一次性谈清权责边界或果断止损切割。',
      review: '深入复盘资源配置、现金安全垫与关键联盟，把暗藏的脆弱环节彻底加固。',
      reset: '以全新标准重塑核心业务流程与个人边界，不再沿用已经失效的旧时代打法。',
    },
    avoidCore: {
      flow: '推进深度变革时注意留出合作方转身空间，避免控制欲过强引发隐性反弹。',
      friction: '切忌在权力博弈或情绪执念中死磕面子，把精力留给真正决定长期胜负的筹码。',
      review: '不要压抑或回避已经显露的深层隐患，越早动手术清理，后续代价越小。',
      reset: '避免在旧格局尚未彻底收尾时盲目背负过重杠杆或不可逆的长期绑定协议。',
    },
  },
};

const NURTURING_BAGUA_POSTURES: Record<LaterHeavenBaguaId, BaguaPostureSpec> = {
  震: {
    label: '震卦 · 萌芽舒展',
    shortCue: '温和启蒙见光',
    doAction: '顺着孩子清晨精力最清朗的时段安排户外见光、轻柔互动或感官启蒙，保持节奏自然舒展。',
    avoidAction: '避免环境突然喧闹或一次性塞入过多新刺激，给孩子留出慢慢适应的缓冲。',
  },
  巽: {
    label: '巽卦 · 柔风滋养',
    shortCue: '轻柔陪伴安抚',
    doAction: '照护者多用温和语调、规律抚触与绘本/音乐陪伴，顺着孩子当下的状态循序引导。',
    avoidAction: '避免催促作息或频繁更换照护节奏，温和一致的日常安排最能让孩子安心。',
  },
  离: {
    label: '离卦 · 明朗舒心',
    shortCue: '清爽降温护眠',
    doAction: '白天保持居家明亮通风，午后和傍晚逐步调暗光线与音量，帮孩子平稳过渡到睡眠状态。',
    avoidAction: '避免傍晚过度逗玩或强光电子屏幕刺激，以免情绪亢奋影响夜间安睡。',
  },
  坤: {
    label: '坤卦 · 稳盘养护',
    shortCue: '规律喂养起居',
    doAction: '守住固定的进食、午睡与晚间入睡时间点，在安稳可预期的家庭起居里夯实底子。',
    avoidAction: '暂缓在状态偏累时频繁串门或打乱原有睡眠规律，先让身心吃睡安稳。',
  },
  兑: {
    label: '兑卦 · 亲子欢洽',
    shortCue: '温暖回应交流',
    doAction: '多给孩子眼神交流、微笑回应与轻松亲子游戏，让日常互动成为情绪安全感的来源。',
    avoidAction: '避免大人因疲惫把焦躁带入陪伴现场，照护者轮换歇息能让家庭氛围更松弛。',
  },
  乾: {
    label: '乾卦 · 节律定心',
    shortCue: '建立清晰日常',
    doAction: '照护者提前对齐每日作息表与看护分工，用稳定有序的家庭节律托住孩子的成长状态。',
    avoidAction: '避免不同家人照护习惯反复摇摆，减少让孩子无所适从的频繁变动。',
  },
  坎: {
    label: '坎卦 · 静水蓄能',
    shortCue: '细心看护保暖',
    doAction: '细心留意孩子体温、饮水、穿衣冷暖与睡眠深浅，外出提前做好防风与备用品准备。',
    avoidAction: '切忌在天气骤变或孩子略显倦意时勉强安排奔波行程，优先确保安稳休养。',
  },
  艮: {
    label: '艮卦 · 静养收心',
    shortCue: '精简安排留白',
    doAction: '主动减少不必要的喧闹聚会与多余安排，把每天的精力留给充足睡眠与安静陪伴。',
    avoidAction: '不要把每天的早教或外出排得过满，安静留白本身就是孩子最好的成长养分。',
  },
};

const NURTURING_PLANET_COPY: Record<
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
    domain: '感官启蒙、语言互动与认知舒展',
    hooks: {
      flow: '感官灵敏 · 亲子互动窗',
      friction: '信息降噪 · 轻柔慢引导',
      review: '习惯巩固 · 温故安稳期',
      reset: '好奇回温 · 启蒙舒展期',
    },
    headlines: {
      flow: '感官与表达活跃期：顺势多做温和亲子交流',
      friction: '感官减负校准周：减少嘈杂刺激让节奏慢下来',
      review: '日常习惯沉淀期：用熟悉节奏帮孩子建立安全感',
      reset: '好奇与互动回暖期：重启轻松愉快的日常启蒙',
    },
    doCore: {
      flow: '多在白天清朗时段和孩子说话、共读图画书或轻柔唱歌，温柔回应每一次好奇目光。',
      friction: '把居家环境音量与信息密度调低，一次只给孩子一样熟悉的玩具或绘本，不急着切换。',
      review: '重复孩子已经熟悉的睡前故事、儿歌与固定起居顺序，在熟悉感里稳固成长节奏。',
      reset: '挑选轻松有趣的感官小游戏或户外观察自然，让孩子在舒展氛围中自然探索。',
    },
    avoidCore: {
      flow: '不要因孩子反应活跃就无限延长玩耍时间，看到揉眼或打哈欠及时转入休息。',
      friction: '避免同时开着电视、手机等背景噪音，也不要在孩子困倦时强行互动逗乐。',
      review: '避免频繁更换玩具、寝具或作息顺序，减少不必要的陌生感消耗。',
      reset: '不要急于拿同龄发育进度横向攀比，按孩子自己的节拍温和陪伴最安心。',
    },
  },
  Venus: {
    domain: '亲子依恋、情绪安抚与家庭氛围',
    hooks: {
      flow: '亲子融洽 · 温润陪伴窗',
      friction: '情绪敏感 · 柔声多安抚',
      review: '居家温养 · 安心熟稔期',
      reset: '氛围舒展 · 轻柔亲近期',
    },
    headlines: {
      flow: '亲子依恋温润期：高质量陪伴最能滋养安全感',
      friction: '情绪敏感安抚周：多些拥抱与耐心胜过催促',
      review: '家庭温养沉淀期：把节奏收回归属安稳的日常',
      reset: '氛围回暖舒展期：在轻松柔和的居家环境里成长',
    },
    doCore: {
      flow: '照护者多留出专心不看手机的陪伴时段，用拥抱、微笑与舒缓音乐滋养孩子情绪底座。',
      friction: '孩子若出现粘人或小情绪波动，先温和抱起安抚、检查冷暖饥饱，再慢慢引导平复。',
      review: '把居家睡眠与活动角落整理得柔和舒适，优先保持最熟悉亲人的稳定陪伴。',
      reset: '趁天气舒适安排轻松的家庭散步或晒太阳，让全家人的心情和作息同步舒展。',
    },
    avoidCore: {
      flow: '避免因为状态好就频繁带去人多喧闹的聚会，守住孩子平时的午睡与入睡节点。',
      friction: '避免在孩子情绪敏感时大声催促或多人轮番逗弄，给足安静缓和的空间。',
      review: '不要让大人之间的琐碎焦躁影响居家氛围，照护者记得轮流休息补觉。',
      reset: '切忌在孩子还没适应陌生环境前强行让陌生人抱或拍照，尊重孩子的慢热节奏。',
    },
  },
  Mars: {
    domain: '体能活力、大运动发展与日常放电',
    hooks: {
      flow: '活力舒展 · 探索活跃窗',
      friction: '精力偏旺 · 柔和稳情绪',
      review: '体能回蓄 · 慢养补睡眠',
      reset: '状态回升 · 轻快动起来',
    },
    headlines: {
      flow: '成长活力充沛期：白天温和活动、晚上睡得更香',
      friction: '精力校准期：白天适度舒展、傍晚提前静心收尾',
      review: '体能休养回蓄期：减少奔波消耗、把睡眠放第一位',
      reset: '活力重启期：在安全舒适的空间里自由探索成长',
    },
    doCore: {
      flow: '在上午阳光温和时安排适龄的户外见光、爬行翻身或温和活动，自然释放充沛精力。',
      friction: '白天留出安全宽敞的活动垫让孩子舒展肢体，傍晚提前 1 小时转入安静绘本与沐浴流程。',
      review: '若孩子略显疲惫或作息微乱，主动减少外出折腾，多安排安稳小睡与清淡温润饮食。',
      reset: '结合孩子当天的精神状态循序恢复户外散步与日常活动，玩得舒心也睡得安稳。',
    },
    avoidCore: {
      flow: '避免玩得过于兴奋忘记补水和歇息，注意及时擦汗与调整衣物厚薄。',
      friction: '切忌在孩子烦躁哭闹时硬碰硬或过度摇晃安抚，放慢动作和呼吸更能稳住状态。',
      review: '不要在孩子明显犯困或刚恢复体力时安排长途奔波，充足睡眠比赶行程更重要。',
      reset: '避免短时间内连续安排多项陌生外出，每天保留一段安静居家时光更利于消化吸收。',
    },
  },
  Jupiter: {
    domain: '视野启蒙、自然探索与成长舒展',
    hooks: {
      flow: '视野舒展 · 自然启蒙窗',
      friction: '节奏收束 · 切忌排太满',
      review: '成长沉淀 · 稳固好作息',
      reset: '新鲜探索 · 温和拓视野',
    },
    headlines: {
      flow: '自然探索顺畅期：带孩子感受微风阳光与新鲜世界',
      friction: '安排瘦身校准期：少即是多，守住清静舒心日常',
      review: '成长节律沉淀期：在规律起居里悄悄积蓄成长力',
      reset: '温和探索窗口：在熟悉安全感基础上接触新体验',
    },
    doCore: {
      flow: '挑天气晴朗的上午带孩子到公园绿地感受自然光线、风声和树影，滋养开阔舒展的身心。',
      friction: '精简近期外出探亲与早教安排，每天只保留 1 个轻松小活动，其余时间留给规律吃睡。',
      review: '照护者一起复盘孩子最近的睡眠时长与进食规律，把最顺手的起居时间表稳定下来。',
      reset: '在孩子状态饱满时尝试一件适龄的小小新体验（新绘本、轻音乐或短途散步）。',
    },
    avoidCore: {
      flow: '避免一出门就玩到错过平时午睡点，外出记得带齐水杯、备用衣物与遮阳防风用品。',
      friction: '警惕因为大人兴致高把行程拉得太长，孩子疲惫后容易夜醒或情绪敏感。',
      review: '避免盲目跟风堆叠过多启蒙课程或玩具，安静陪伴与规律睡眠才是最好的早教。',
      reset: '不要在孩子尚未完全休息好时安排长距离出行，短途、轻松、可随时回家最稳妥。',
    },
  },
  Saturn: {
    domain: '规律作息、根基养护与照护秩序',
    hooks: {
      flow: '作息稳固 · 成长夯基期',
      friction: '负荷减压 · 守好睡眠线',
      review: '起居微调 · 顺应新阶段',
      reset: '秩序焕新 · 温和建规律',
    },
    headlines: {
      flow: '作息定型养护期：规律吃睡让成长底座更扎实',
      friction: '作息减负守护周：减少外界打扰、把安睡排第一',
      review: '成长起居微调期：顺着月龄与季节变化轻柔校准',
      reset: '日常秩序校准窗：用温和稳定的节奏陪伴每一天',
    },
    doCore: {
      flow: '延续固定的起床、喂养、午睡与晚安仪式，稳定可预期的节律最能滋养身心发育。',
      friction: '照护者主动精简家中待客与额外杂事，优先保障自己和孩子的完整睡眠与松弛精力。',
      review: '随着季节温差与成长阶段微调穿衣盖被、室内湿度与小睡间隔，让起居更贴合当下。',
      reset: '和家人沟通好日常看护与夜间轮休节奏，让照护体系长期轻松可持续。',
    },
    avoidCore: {
      flow: '不必因某一天作息小幅波动而过度焦虑，顺着状态温和微调一两天就能自然归位。',
      friction: '不要把孩子的偶发夜醒或挑食过度放大，照护者先稳住自己的情绪和休息最关键。',
      review: '避免忽略换季温差与睡眠环境光线噪音等小细节，提前调好能让夜间安稳很多。',
      reset: '切忌照搬过于死板苛刻的作息时间表，结合孩子真实饥饱困倦信号灵活微调。',
    },
  },
};

const NURTURING_HOUSE_META: Readonly<
  Record<number, { title: string; arena: string; actionAngle: string }>
> = {
  1: { title: '第一宫（命宫 · 身心初生）', arena: '身心状态、精气神与自我安全感', actionAngle: '顺着孩子当下的精气神温和安排起居与互动' },
  2: { title: '第二宫（财帛宫 · 日常滋养）', arena: '饮食营养、日常照料与安稳生活底座', actionAngle: '守住规律喂养与清淡温润的日常滋养' },
  3: { title: '第三宫（兄弟宫 · 感官启蒙）', arena: '感官感知、语言声音与轻柔互动', actionAngle: '多用温柔对话、绘本与轻音乐回应孩子好奇心' },
  4: { title: '第四宫（田宅宫 · 居家根基）', arena: '家庭归属、居家环境与情绪安全感', actionAngle: '保持居家安静柔和、温湿度适宜与亲人稳定陪伴' },
  5: { title: '第五宫（子女宫 · 玩乐探索）', arena: '日常玩耍、好奇探索与愉悦情绪', actionAngle: '留出轻松愉快的适龄游戏与感官探索时光' },
  6: { title: '第六宫（奴仆宫 · 每日作息）', arena: '吃睡规律、起居细节与身心养护', actionAngle: '把每日进食、午睡与晚安节奏理顺得柔和规律' },
  7: { title: '第七宫（夫妻宫 · 亲子依恋）', arena: '亲密依恋、照护互动与家人默契', actionAngle: '多给温暖回应与眼神交流，家人之间温和配合看护' },
  8: { title: '第八宫（疾厄宫 · 深度休整）', arena: '深度睡眠、情绪安抚与能量修复', actionAngle: '减少外界嘈杂消耗，用安静怀抱与充足睡眠充分修复' },
  9: { title: '第九宫（迁移宫 · 自然见光）', arena: '户外见光、自然视野与温和外出', actionAngle: '选天气舒适的上午轻松散步晒太阳、亲近自然' },
  10: { title: '第十宫（官禄宫 · 成长节律）', arena: '阶段成长、习惯养成与日常秩序', actionAngle: '循序建立清晰温和的生活小习惯，不急不躁陪伴成长' },
  11: { title: '第十一宫（福德宫 · 家庭支持）', arena: '家庭互助、长辈亲友与轻松社交', actionAngle: '善用家人轮换支持，让照护者与孩子都保持轻松好心情' },
  12: { title: '第十二宫（玄秘宫 · 静谧安睡）', arena: '安静留白、深层好眠与内在安宁', actionAngle: '减少夜间光线与噪音干扰，营造静谧安心的睡眠氛围' },
};

const NURTURING_FOCUS_DOMAIN_COPY: Readonly<
  Record<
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
  >
> = {
  career: {
    cn: '成长主线与状态发展',
    flowAction: '顺着孩子状态舒展的节律，循序巩固作息小习惯与日常轻柔启蒙。',
    tensionAction: '近期成长节奏宜放慢一拍，减少多余安排，先让吃睡和情绪安稳打底。',
    dialecticAction: '成长活跃与容易疲惫并存——白天适度见光探索，傍晚及时收心静养。',
    flowCommon: '共同指向「成长舒展与状态向好」——适合顺着孩子充沛的精气神温和引导日常习惯与探索。',
    tensionCommon: '共同指向「节奏放缓与安稳打底」——提示近期不宜排得太满，先守住规律睡眠与情绪舒缓最稳妥。',
    dialecticCommon: '共同聚焦「好奇活跃 × 需防透支并存」——白天可温和互动探索，但午睡与晚间入睡节点务必守稳。',
  },
  wealth: {
    cn: '日常滋养与家庭保障',
    flowAction: '保持规律温润的饮食营养与舒适起居，把日常照料细节打理得从容舒心。',
    tensionAction: '照护安排宜从简从稳，提前备好日常看护与换季用品，减少临时手忙脚乱。',
    dialecticAction: '滋养需求与照护体力并重——做好家人分工轮休，让每日饮食与看护都轻松可持续。',
    flowCommon: '共同指向「日常滋养与起居顺畅」——适合稳定饮食作息，在从容温和的照料里稳步长身体。',
    tensionCommon: '共同指向「照护减负与细节预留」——提示留意换季冷暖、喂养细节与照护者休息，少折腾最省心。',
    dialecticCommon: '共同聚焦「成长需求 × 照护续航并重」——一边细心照顾饮食起居，一边安排家人轮换休整。',
  },
  relationships: {
    cn: '亲子依恋与家庭互动',
    flowAction: '多给孩子专心的拥抱、微笑回应与轻柔交流，用高质量陪伴滋养满满安全感。',
    tensionAction: '若孩子情绪略显敏感粘人，照护者放慢语速多些安抚，家人间保持一致柔和的看护步调。',
    dialecticAction: '亲密依恋与小情绪波动交织——先接住孩子情绪、保持熟悉亲人陪伴，减少陌生环境打扰。',
    flowCommon: '共同指向「亲子融洽与安心陪伴」——一致点亮家庭温情与互动回应，适合轻松共读与亲子游戏。',
    tensionCommon: '共同指向「情绪安抚与步调一致」——提示孩子对氛围较敏感，家人柔声沟通、统一作息最安稳。',
    dialecticCommon: '共同聚焦「依恋升温 × 情绪敏感同场」——多给熟悉照护者的耐心抱抱，暂缓陌生喧闹聚会。',
  },
  wellbeing: {
    cn: '作息睡眠与身心养护',
    flowAction: '顺应舒展节律稳定每日起床、进食、午睡与晚安仪式，把好睡眠养得更扎实。',
    tensionAction: '把高质量睡眠与安静留白排在第一位，减少傍晚强刺激与外出奔波，让身心充分复位。',
    dialecticAction: '白天活力与夜晚安睡需平衡——上午温和晒太阳舒展，傍晚提前降噪调暗光线助眠。',
    flowCommon: '共同指向「作息顺滑与身心舒展」——适合巩固规律吃睡与温和户外见光，帮孩子养出好底子。',
    tensionCommon: '共同指向「静养护眠与减少消耗」——不约而同提示精力易倦，先减掉冗余外出、守住完整睡眠最重要。',
    dialecticCommon: '共同聚焦「白天探索 × 夜晚安睡平衡」——白天适度活动，傍晚提前转入安静沐浴与睡前故事。',
  },
  space_mobility: {
    cn: '居家环境与外出适应',
    flowAction: '适合在天气晴朗时短途户外散步亲近自然，同时保持居家睡眠与活动区明亮清朗。',
    tensionAction: '外出排期留足吃睡缓冲、避免长途奔波，居家保持安静整洁、温湿度舒适最安心。',
    dialecticAction: '户外见光与居家安顿并重——短途轻松出行可随时回家歇息，优先守住安静舒适的睡眠空间。',
    flowCommon: '共同指向「自然见光与居家舒朗」——适合上午温和外出晒太阳，并微调居家通风与整洁氛围。',
    tensionCommon: '共同指向「减少奔波与居所守静」——提示暂缓长途折腾与嘈杂串门，让孩子在熟悉安静的家里休养。',
    dialecticCommon: '共同聚焦「短途见光 × 居家安稳并行」——外出以短途轻松为主，随时顾及孩子作息与冷暖。',
  },
  mindset_breakthrough: {
    cn: '感官启蒙与好奇探索',
    flowAction: '顺着孩子清亮的好奇心多做绘本共读、轻音乐与自然观察，在玩乐中温和启蒙。',
    tensionAction: '给感官适度降噪，一次只陪玩一件熟悉的玩具或故事，避免信息过载引起烦躁。',
    dialecticAction: '好奇心旺与易受刺激并存——白天轻松探索新鲜事物，累了就及时收心回归安静陪伴。',
    flowCommon: '共同指向「感官灵敏与好奇萌芽」——适合借温和声音、图画与自然触感陪伴孩子认识世界。',
    tensionCommon: '共同指向「感官减负与轻柔慢陪」——提示刺激略偏多，放慢节奏、减少背景电子音最让孩子舒心。',
    dialecticCommon: '共同聚焦「探索欲强 × 需防过载拉锯」——白天顺势启蒙互动，看到倦意立刻切回安静休整。',
  },
};

function adaptConvergenceForNurturing(
  conv: MultiDisciplineConvergenceV4,
): MultiDisciplineConvergenceV4 {
  const adaptFocus = (
    focus: MultiDisciplineConvergenceV4['primaryFocus'],
  ): MultiDisciplineConvergenceV4['primaryFocus'] => {
    if (!focus) return null;
    const meta = NURTURING_FOCUS_DOMAIN_COPY[focus.domain];
    const takeaway =
      focus.state === 'catalytic_flow'
        ? meta.flowAction
        : focus.state === 'tension_calibration'
          ? meta.tensionAction
          : meta.dialecticAction;
    return {
      ...focus,
      domainCn: meta.cn,
      headline: `${focus.channelCount}/5 脉同频聚焦 · ${meta.cn}`,
      oneLineTakeaway: takeaway,
    };
  };

  const primaryFocus = adaptFocus(conv.primaryFocus);
  const secondaryFocus = adaptFocus(conv.secondaryFocus);

  const overlapClusters = conv.overlapClusters?.map((cluster) => {
    const meta = NURTURING_FOCUS_DOMAIN_COPY[cluster.domain];
    const sharedCoreSummary =
      cluster.state === 'catalytic_flow'
        ? meta.flowCommon
        : cluster.state === 'tension_calibration'
          ? meta.tensionCommon
          : meta.dialecticCommon;
    return {
      ...cluster,
      domainCn: meta.cn,
      sharedCoreSummary,
    };
  });

  let unifiedConsensusSummary = conv.unifiedConsensusSummary;
  if (primaryFocus) {
    const topCluster = overlapClusters?.[0];
    unifiedConsensusSummary = topCluster
      ? `多脉合参在照护与成长维度聚焦「${primaryFocus.domainCn}」：${topCluster.sharedCoreSummary}`
      : `多脉合参聚焦「${primaryFocus.domainCn}」：${primaryFocus.oneLineTakeaway}`;
  } else {
    unifiedConsensusSummary =
      '当前阶段各脉节律分布较均匀，照护者顺着孩子日常吃睡规律温和陪伴、守住安静舒适的居家作息即可。';
  }

  return {
    ...conv,
    primaryFocus,
    secondaryFocus,
    overlapClusters,
    unifiedConsensusSummary,
    dispersedNote:
      '此时空各脉信号温和分散，无需刻意折腾安排，顺着孩子熟悉的作息规律安稳陪伴与休养即可。',
  };
}

/* ============================================================================
 * V5.2 P1-2: YOUTH STUDY & GROWTH COPY TABLES (12–16 YEARS OLD)
 * Zero infant care words (喂养/绘本/玩具/午睡/早教) & zero adult workplace words.
 * ============================================================================ */

const YOUTH_BAGUA_POSTURES: Record<LaterHeavenBaguaId, BaguaPostureSpec> = {
  震: {
    label: '震卦 · 锐气进取',
    shortCue: '主动攻坚提效',
    doAction: '趁头脑最清亮的高效时段攻克优势科目难点、参加社团展示或尝试一项新兴趣技能。',
    avoidAction: '避免心急贪多一次铺开太多学习计划，先保质完成当天核心任务更有成就感。',
  },
  巽: {
    label: '巽卦 · 循序渐进',
    shortCue: '拆解错题复盘',
    doAction: '用思维导图梳理知识脉络，按周整理错题本并与老师或同学讨论解题思路。',
    avoidAction: '避免被杂乱刷屏打断思路，连续专注 30 分钟后起身活动比磨洋工高效得多。',
  },
  离: {
    label: '离卦 · 表达闪光',
    shortCue: '展示特长成果',
    doAction: '积极把握课堂发言、作品汇报、竞赛展示或兴趣社团舞台，大胆亮出自己的想法。',
    avoidAction: '避免睡前长时间看电子屏幕或过度亢奋熬夜，守住夜间睡眠才能保证次日专注力。',
  },
  坤: {
    label: '坤卦 · 夯实根基',
    shortCue: '打牢基础积累',
    doAction: '稳扎稳打复习课本核心概念与日常作业，坚持规律作息与均衡三餐把体能底盘养稳。',
    avoidAction: '不要因一时名次波动自我否定或盲目跟风加量刷题，把基本功夯牢最稳妥。',
  },
  兑: {
    label: '兑卦 · 同伴共振',
    shortCue: '结伴互助沟通',
    doAction: '多与志趣相投的同学结伴学习、交流笔记，有心事也可以坦诚和信任的师长家人聊聊。',
    avoidAction: '避免在同伴小误会里赌气憋闷或盲目攀比，真诚沟通能省下大半内耗。',
  },
  乾: {
    label: '乾卦 · 自律领航',
    shortCue: '定好阶段目标',
    doAction: '为本阶段设 1–2 个清晰可执行的学习或特长小目标，按时间表自主掌控学习节奏。',
    avoidAction: '避免给自己定过于苛刻的时间表导致半途疲惫，留出每周运动与放松弹性空间。',
  },
  坎: {
    label: '坎卦 · 沉潜思考',
    shortCue: '深挖薄弱环节',
    doAction: '安静沉下来专攻 1 个长期卡壳的薄弱知识点，辅以规律慢跑或球类运动释放压力。',
    avoidAction: '切忌熬夜硬扛难题或把焦虑压在心里，及时请教老师和调整睡眠状态更聪明。',
  },
  艮: {
    label: '艮卦 · 留白复盘',
    shortCue: '减负休整充电',
    doAction: '主动精简低效重复练习，把时间留给阶段复盘、完整睡眠和户外体育锻炼。',
    avoidAction: '不要把课余时间塞得密不透风，适度放空与运动反而能让下一轮学习更敏锐。',
  },
};

const YOUTH_PLANET_COPY: Record<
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
    domain: '思维吸收、课堂表达与解题思路',
    hooks: {
      flow: '思路通透 · 学业提效窗',
      friction: '减噪定心 · 理清思路期',
      review: '错题复盘 · 温故知新期',
      reset: '灵感回温 · 表达舒展期',
    },
    headlines: {
      flow: '思维清晰高吸收期：顺势夯实优势科目与笔记梳理',
      friction: '学习节奏校准周：减少分心切屏、先理顺知识框架',
      review: '错题归档沉淀窗：把旧漏洞补齐比盲目刷题更提分',
      reset: '思维重启窗口：换个学习方法更容易打通卡点',
    },
    doCore: {
      flow: '集中整理核心学科笔记、攻克难点题型，或在课堂讨论与社团活动里积极表达观点。',
      friction: '把书桌和手机通知清理干净，一次只攻克 1 科核心作业或 1 类薄弱题型。',
      review: '系统回看近一个月错题本与课堂笔记，把高频失误点总结成 3 条解题清单。',
      reset: '试着用费曼讲题法给同学复述一遍难懂概念，往往讲完自己就彻底想通了。',
    },
    avoidCore: {
      flow: '避免因为状态顺手就轻视审题细节，落笔前多复核一遍关键步骤。',
      friction: '避免同时开着聊天消息边刷屏边写作业，频繁切换最消耗专注力。',
      review: '不要只抄错题不总结原因，找准卡壳思路才是复盘的核心。',
      reset: '切忌因为一次小测起伏就怀疑自己，微调学习节奏就能很快拉回状态。',
    },
  },
  Venus: {
    domain: '同伴相处、审美兴趣与情绪舒展',
    hooks: {
      flow: '人缘舒展 · 兴趣闪光窗',
      friction: '情绪沟通 · 守好边界期',
      review: '整理圈子 · 回归本心期',
      reset: '热爱回温 · 特长充电期',
    },
    headlines: {
      flow: '同伴融洽与兴趣活跃期：适合社团协作与特长展示',
      friction: '人际情绪敏锐周：多一份坦诚沟通、少一点自我内耗',
      review: '兴趣与精力校准期：把时间留给真正热爱的特长与好友',
      reset: '自信舒展恢复期：用运动、音乐或创作点亮好心情',
    },
    doCore: {
      flow: '多参与合拍的兴趣社团、小组合作或文艺体育活动，在轻松协作里放大个人特长。',
      friction: '和同学或家人意见不同时先平心静气表达真实想法，减少猜疑和冷战。',
      review: '挑出最能带来成就感的 1–2 项兴趣爱好持续投入，不必迎合所有人的期待。',
      reset: '安排一场痛快的运动、听喜欢的音乐或完成一件小作品，让情绪重新亮起来。',
    },
    avoidCore: {
      flow: '避免因贪玩或社交聊得太晚压缩睡眠，玩得开心也要守住作息底线。',
      friction: '不要拿他人的单一长处去苛责自己的短板，每个人都有自己的成长节奏。',
      review: '避免为了合群勉强参与让自己疲惫的无效消耗，真诚相处更长久。',
      reset: '切忌把小委屈一直憋在心里，及时倾诉和运动发泄会轻松很多。',
    },
  },
  Mars: {
    domain: '行动力、体育体能与攻坚冲劲',
    hooks: {
      flow: '劲头饱满 · 攻坚突破窗',
      friction: '稳住火气 · 运动减压期',
      review: '体能续航 · 节奏调频期',
      reset: '状态重燃 · 聚焦发力期',
    },
    headlines: {
      flow: '精力充沛冲劲足：适合集中拿下积压难点与体能锻炼',
      friction: '易急躁防透支周：用体育运动释放张力、作业稳步推进',
      review: '体力恢复校准期：补足睡眠和营养，为下一阶段蓄满电',
      reset: '行动重启发力窗：锁定 1 个核心目标拆成每日小步落实',
    },
    doCore: {
      flow: '挑出最需要意志力攻克的学科难题或兴趣挑战集中突破，并配合规律体育锻炼。',
      friction: '学累或心烦时先去户外慢跑、打球或拉伸 20 分钟，排解紧绷后再回书桌效率更高。',
      review: '检视近期熬夜和久坐习惯，把晚间入睡时间往前调半小时找回满格精力。',
      reset: '把阶段目标写成清晰的每日 3 项清单，完成一项打一个勾，快速重建掌控感。',
    },
    avoidCore: {
      flow: '避免一时兴起运动过猛或通宵冲刺，科学分配体力才能保持长跑优势。',
      friction: '不要在情绪上头时与家人、同学顶撞说重话，先深呼吸暂停 3 分钟。',
      review: '避免靠高糖零食或熬夜硬撑赶进度，规律睡眠才是最强的提效器。',
      reset: '切忌三分钟热度频繁换计划，坚持完成 1 周小打卡就能看见明显变化。',
    },
  },
  Jupiter: {
    domain: '视野拓展、学科跃升与兴趣探索',
    hooks: {
      flow: '视野打开 · 成长跃升窗',
      friction: '聚焦主线 · 警惕贪多期',
      review: '沉淀框架 · 梳理规划期',
      reset: '机会回暖 · 拓展新知期',
    },
    headlines: {
      flow: '成长视野扩容期：适合跨学科阅读、竞赛尝试与特长精进',
      friction: '目标校准防过载周：给课外安排做减法，把核心先抓牢',
      review: '阶段收获复盘期：梳理优势学科与兴趣方向，清晰定位',
      reset: '新知启发窗口：接触好书、好课或良师益友能激发新动力',
    },
    doCore: {
      flow: '大胆拓展课外深度阅读、参加学科兴趣活动或向优秀的老师学长请教方法。',
      friction: '把手里过于分散的兴趣班或课外任务排个优先级，先保住最核心的 2 项。',
      review: '花半小时总结近几个月的进步与擅长点，明确下一学期最想提升的方向。',
      reset: '挑一本拓展眼界的好书、纪录片或优质讲座，在轻松探索中唤醒学习热情。',
    },
    avoidCore: {
      flow: '避免因为状态好就盲目立下超出精力上限的庞大计划，留点余地更从容。',
      friction: '不要看到别人学什么就焦虑跟风，顺着自己的优势方向深耕更有效。',
      review: '避免光想不做计划停留在纸面，先落实本周能完成的最小一步。',
      reset: '切忌因一次尝试没立刻拿奖就泄气，每次探索本身都在拓宽你的底盘。',
    },
  },
  Saturn: {
    domain: '自律定力、长期耐力与基础打底',
    hooks: {
      flow: '沉稳扎实 · 长期蓄力窗',
      friction: '减压松绑 · 守住作息期',
      review: '系统查漏 · 基础加固期',
      reset: '步调理顺 · 稳步爬坡期',
    },
    headlines: {
      flow: '自律与专注稳步走强：适合夯实硬核基础与长线积累',
      friction: '课业承压减负周：放慢焦虑节奏、优先护好睡眠与心态',
      review: '基础查漏补缺窗：把薄弱知识点系统梳理，厚积薄发',
      reset: '节拍重组爬坡期：稳住每日固定作息，循序拉开后劲',
    },
    doCore: {
      flow: '把最需要长期积累的学科（如数学逻辑、语言阅读或特长基本功）固定成每日微习惯。',
      friction: '遇到课业压力偏重时先拆解任务轻重缓急，保住每晚完整睡眠与适度运动。',
      review: '系统盘点薄弱环节，逐周攻克 1 个难点，把地基打牢比临时突击更踏实。',
      reset: '和家长或老师平和沟通近期的真实负担，调出张弛有度的每周学习作息表。',
    },
    avoidCore: {
      flow: '避免过度苛求满分而陷入紧绷，允许自己在稳步前进中保留开心松弛感。',
      friction: '不要把阶段性瓶颈误判为能力不行，慢一点稳扎稳打反而走得最远。',
      review: '避免逃避一直没弄懂的基础漏洞，越早温和补齐后面越省力。',
      reset: '切忌熬夜透支硬撑，身体精力稳住，学习效率自然跟着回来。',
    },
  },
};

const YOUTH_HOUSE_META: Readonly<
  Record<number, { title: string; arena: string; actionAngle: string }>
> = {
  1: { title: '第一宫（命宫 · 自我成长）', arena: '自信心、自律节奏与个人精气神', actionAngle: '按自己最舒服的高效节拍主动安排学习与运动' },
  2: { title: '第二宫（财帛宫 · 知识积累）', arena: '日常积累、基础功底与时间管理', actionAngle: '踏实巩固课本基础与日常笔记，点滴积累最见效' },
  3: { title: '第三宫（兄弟宫 · 学习表达）', arena: '课堂吸收、写作表达与同学交流', actionAngle: '多用思维导图梳理重点、积极和同学探讨解题思路' },
  4: { title: '第四宫（田宅宫 · 家庭港湾）', arena: '居家学习环境、亲子沟通与心理安全感', actionAngle: '保持书桌整洁安静，和家人保持轻松坦诚的日常对话' },
  5: { title: '第五宫（子女宫 · 兴趣特长）', arena: '兴趣爱好、创意表达与特长发挥', actionAngle: '留出专注时间打磨真正喜欢的特长或社团创作' },
  6: { title: '第六宫（奴仆宫 · 作息习惯）', arena: '学习习惯、规律作息与体育锻炼', actionAngle: '把自习、运动和早睡理顺成稳定节拍，学习更有续航力' },
  7: { title: '第七宫（夫妻宫 · 同伴协作）', arena: '挚友默契、小组合作与换位思考', actionAngle: '在小组协作与朋友相处里多倾听沟通、彼此互相打气' },
  8: { title: '第八宫（疾厄宫 · 深度复盘）', arena: '错题深挖、情绪转化与专注沉淀', actionAngle: '安静复盘近期卡壳难点，及时释放压力、轻装前行' },
  9: { title: '第九宫（迁移宫 · 视野拓展）', arena: '课外阅读、跨界思考与长远志趣', actionAngle: '多看拓展眼界的好书与科普内容，拉开看问题的格局' },
  10: { title: '第十宫（官禄宫 · 阶段目标）', arena: '学业目标、社团担当与成果展示', actionAngle: '围绕近期最看重的学习或特长小目标交出扎实答卷' },
  11: { title: '第十一宫（福德宫 · 集体社团）', arena: '同频伙伴、社团团队与共同理想', actionAngle: '多向优秀的师长与伙伴学习交流，在集体里收获正向力量' },
  12: { title: '第十二宫（玄秘宫 · 独处充电）', arena: '安静留白、深度睡眠与内在恢复', actionAngle: '远离无效刷屏干扰，用充足睡眠和独处放空把精力补满' },
};

const YOUTH_FOCUS_DOMAIN_COPY: Readonly<
  Record<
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
  >
> = {
  career: {
    cn: '学业目标与成长主线',
    flowAction: '趁状态清亮夯实优势科目、梳理阶段目标，积极展示自己的学习与特长成果。',
    tensionAction: '近期学业节奏宜先做减法，保住基础知识点和规律作息，避免焦虑硬拼。',
    dialecticAction: '进取心与课业压力并存——每天聚焦 1–2 个核心难点稳步攻克，留出运动放松时间。',
    flowCommon: '共同指向「学业顺畅与状态在线」——适合稳步巩固优势科目并推进阶段成长目标。',
    tensionCommon: '共同指向「学业减负与节奏校准」——提示近期不宜过度熬夜加码，守住基础与睡眠更高效。',
    dialecticCommon: '共同聚焦「想要突破 × 需防紧绷并存」——把大目标拆成每日小步，动静结合最出彩。',
  },
  wealth: {
    cn: '学习效率与知识积累',
    flowAction: '把错题本和核心笔记整理成清晰框架，扎实积累能让你在后续阶段明显提速。',
    tensionAction: '减少盲目海量刷题，先把重复丢分的基础知识点挑出来逐个弄懂最省力。',
    dialecticAction: '积累欲与分心干扰并行——自习时把手机放远，用整块专注换取更轻松的课余时间。',
    flowCommon: '共同指向「积累扎实与效率提升」——适合整理知识脉络、稳步夯实基本功。',
    tensionCommon: '共同指向「方法校准与去繁就简」——提示换更顺手的学习方法，比堆时间更有效果。',
    dialecticCommon: '共同聚焦「高效吸收 × 需防分心」——用番茄钟专注推进，完成后痛快放松。',
  },
  relationships: {
    cn: '同伴相处与亲子沟通',
    flowAction: '多和合拍的同学结伴学习、参与社团互动，家里沟通也保持轻松真诚。',
    tensionAction: '若与同学或家人偶有小摩擦，先缓一拍表达真实感受，不必憋闷内耗。',
    dialecticAction: '人际热络与情绪敏感交织——珍惜真诚好友，同时留出属于自己的独处恢复空间。',
    flowCommon: '共同指向「同伴融洽与沟通顺畅」——适合小组合作、社团协作与轻松家庭交流。',
    tensionCommon: '共同指向「情绪减压与边界沟通」——提示少攀比、多坦诚对话，减少无谓误解。',
    dialecticCommon: '共同聚焦「渴望认同 × 需要空间并存」——保持真诚友善，也不必勉强迎合他人。',
  },
  wellbeing: {
    cn: '作息精力与体育运动',
    flowAction: '保持规律作息与每周 3 次以上体育运动，充沛体能会让课堂专注度明显拉升。',
    tensionAction: '把充足睡眠和户外运动排在第一位，避免熬夜刷屏导致白天精力透支。',
    dialecticAction: '脑力消耗与体能恢复需平衡——白天专注学习，傍晚用运动拉伸帮大脑彻底重启。',
    flowCommon: '共同指向「精力在线与身心舒展」——适合巩固运动习惯与清爽规律作息。',
    tensionCommon: '共同指向「作息护航与情绪回血」——提示近期容易疲惫，早睡与户外活动最有效。',
    dialecticCommon: '共同聚焦「学业紧凑 × 体能续航平衡」——劳逸结合才能跑赢长线。',
  },
  space_mobility: {
    cn: '课外拓展与视野成长',
    flowAction: '适合参加研学、展览、社团外出或拓展跨学科阅读，新鲜体验会激发不少灵感。',
    tensionAction: '课外行程别排得太满，把书桌与卧室整理清朗，在安静环境里稳住日常节拍。',
    dialecticAction: '对外探索与静心沉淀并重——选真正感兴趣的课外活动参与，留足周末休整时间。',
    flowCommon: '共同指向「视野打开与体验丰富」——适合走出书本看世界、拓展兴趣边界。',
    tensionCommon: '共同指向「行程精简与环境清爽」——提示减少无效奔波，回归清净有序的自习空间。',
    dialecticCommon: '共同聚焦「拓展见识 × 守住节律并行」——精选高质量活动，其余时间留给充电。',
  },
  mindset_breakthrough: {
    cn: '思维突破与兴趣特长',
    flowAction: '思维敏锐活跃，适合攻克抽象难点、发展个人兴趣特长或尝试创意作品表达。',
    tensionAction: '遇到卡壳难题先暂停换个角度，和老师同学讨论一下往往比独自死磕快得多。',
    dialecticAction: '灵感充沛与思绪发散并存——先把最亮眼的 1 个想法落地成具体作品或笔记。',
    flowCommon: '共同指向「思维升级与兴趣绽放」——适合打磨特长作品、突破学科理解瓶颈。',
    tensionCommon: '共同指向「思维降噪与化繁为简」——提示别一次塞进太多信息，逐个理清最透亮。',
    dialecticCommon: '共同聚焦「创意活跃 × 需要收束」——先落笔梳理重点，再放开想象力延伸。',
  },
};

function scrubInfantWordsForYouth(text: string): string {
  return text
    .replace(/规律喂养与清淡温润的日常滋养/g, '规律作息与均衡三餐的日常节奏')
    .replace(/喂养细节与照护者休息/g, '作息细节与劳逸结合')
    .replace(/规律喂养、午睡与晚间安睡节奏/g, '规律作息、体育运动与充足夜间睡眠')
    .replace(/绘本共读与感官温和启蒙/g, '深度阅读与思维思路拓展')
    .replace(/绘本共读/g, '深度阅读')
    .replace(/绘本/g, '课外好书')
    .replace(/玩具/g, '课外兴趣')
    .replace(/早教/g, '课外拓展')
    .replace(/喂养/g, '日常饮食')
    .replace(/午睡/g, '课间小憩')
    .replace(/抱抱/g, '交流鼓励')
    .replace(/照护者/g, '家人与师长');
}

function adaptConvergenceForYouth(
  conv: MultiDisciplineConvergenceV4,
): MultiDisciplineConvergenceV4 {
  const adaptFocus = (
    focus: MultiDisciplineConvergenceV4['primaryFocus'],
  ): MultiDisciplineConvergenceV4['primaryFocus'] => {
    if (!focus) return null;
    const meta = YOUTH_FOCUS_DOMAIN_COPY[focus.domain];
    const takeaway =
      focus.state === 'catalytic_flow'
        ? meta.flowAction
        : focus.state === 'tension_calibration'
          ? meta.tensionAction
          : meta.dialecticAction;
    return {
      ...focus,
      domainCn: meta.cn,
      headline: `${focus.channelCount}/5 脉同频聚焦 · ${meta.cn}`,
      oneLineTakeaway: takeaway,
      votes: focus.votes.map((v) => ({
        ...v,
        badgeText: scrubInfantWordsForYouth(v.badgeText),
        evidenceBrief: scrubInfantWordsForYouth(v.evidenceBrief),
      })),
    };
  };

  const primaryFocus = adaptFocus(conv.primaryFocus);
  const secondaryFocus = adaptFocus(conv.secondaryFocus);

  const overlapClusters = conv.overlapClusters?.map((cluster) => {
    const meta = YOUTH_FOCUS_DOMAIN_COPY[cluster.domain];
    const sharedCoreSummary =
      cluster.state === 'catalytic_flow'
        ? meta.flowCommon
        : cluster.state === 'tension_calibration'
          ? meta.tensionCommon
          : meta.dialecticCommon;
    return {
      ...cluster,
      domainCn: meta.cn,
      sharedCoreSummary,
      proofLines: cluster.proofLines.map((pl) => ({
        ...pl,
        badgeText: scrubInfantWordsForYouth(pl.badgeText),
        plainTakeaway: scrubInfantWordsForYouth(pl.plainTakeaway),
      })),
    };
  });

  let unifiedConsensusSummary = conv.unifiedConsensusSummary;
  if (primaryFocus) {
    const topCluster = overlapClusters?.[0];
    unifiedConsensusSummary = topCluster
      ? `多脉合参在青少年学业与成长维度聚焦「${primaryFocus.domainCn}」：${topCluster.sharedCoreSummary}`
      : `多脉合参聚焦「${primaryFocus.domainCn}」：${primaryFocus.oneLineTakeaway}`;
  } else {
    unifiedConsensusSummary =
      '当前阶段各脉节律分布较均匀，按稳定节奏推进日常学习、保持体育运动与充足睡眠即可。';
  }

  return {
    ...conv,
    primaryFocus,
    secondaryFocus,
    overlapClusters,
    unifiedConsensusSummary,
    dispersedNote:
      '此时空各脉信号温和分散，适合按部就班夯实基础、发展个人兴趣并保持规律作息。',
  };
}

/* ============================================================================
 * V5.2 P2-5a: SENIOR WELLNESS & GRACEFUL LIVING COPY TABLES (65+ YEARS OLD)
 * Zero workplace/career/overtime/office jargon; warm wellness, leisure & family voice.
 * ============================================================================ */

const SENIOR_BAGUA_POSTURES: Record<LaterHeavenBaguaId, BaguaPostureSpec> = {
  震: {
    label: '震卦 · 晨练舒筋',
    shortCue: '晴日舒展筋骨',
    doAction: '趁清晨阳光温和时出门慢走、打套舒缓拳或舒展肩颈，把一天的好气色唤醒。',
    avoidAction: '切忌一时兴起运动过猛或迎着冷风久走，量力而行、微微出汗最养人。',
  },
  巽: {
    label: '巽卦 · 和风缓行',
    shortCue: '从容茶叙慢聊',
    doAction: '约老友品茗散步或给晚辈打个暖心电话，在轻松柔和的交流中愉悦心境。',
    avoidAction: '避免为家中琐碎小事着急上火，放缓语速、顺其自然反倒处处顺心。',
  },
  离: {
    label: '离卦 · 暖阳舒怀',
    shortCue: '见光怡情静心',
    doAction: '白天保持客厅明亮通风、晒晒温和太阳，傍晚调柔灯光听听戏曲轻音乐助眠。',
    avoidAction: '避免正午烈日下久晒或晚间看屏过久，守好午休与夜间安睡最护精气神。',
  },
  坤: {
    label: '坤卦 · 厚土颐养',
    shortCue: '规律起居温补',
    doAction: '守住固定的三餐时间、清淡温热饮食与午后小憩，在踏实居家节拍里养足底气。',
    avoidAction: '不要在身体略显乏力时勉强长途走动或劳累家务，先让身心吃香睡稳。',
  },
  兑: {
    label: '兑卦 · 茶叙欢颜',
    shortCue: '天伦欢聚怡情',
    doAction: '多享儿孙承欢、老友茶叙或社区雅集，在笑语闲谈中涵养愉悦开朗的好心态。',
    avoidAction: '避免在闲谈中为旧事较真动气，宽怀大度、开心自得便是晚年最好的福气。',
  },
  乾: {
    label: '乾卦 · 从容定心',
    shortCue: '安稳规律作息',
    doAction: '按自己最舒服的晨起、散步、阅读与入睡节奏安排每日起居，从容自主不慌忙。',
    avoidAction: '避免被外界繁杂安排打乱原本的舒适步调，凡事不必勉强事事亲力亲为。',
  },
  坎: {
    label: '坎卦 · 静水安眠',
    shortCue: '防寒静养护眠',
    doAction: '细心留意换季添衣、温水泡脚与夜间睡眠深度，雨雪大风天安心居家品茶看书。',
    avoidAction: '切忌在天气骤变或倦意抬头时勉强外出奔波，留出充足休养余量最安妥。',
  },
  艮: {
    label: '艮卦 · 清静留白',
    shortCue: '少操闲心静养',
    doAction: '主动精简不必要的应酬走动，把整块清闲时光留给养花读书、品茶静坐与好睡眠。',
    avoidAction: '不要把日常排得过于劳累紧凑，从容留白、少操身外闲心才是最好的康养之道。',
  },
};

const SENIOR_PLANET_COPY: Record<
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
    domain: '阅读阅历、家常交流与清朗心智',
    hooks: {
      flow: '心智清朗 · 茶叙阅读窗',
      friction: '减噪静心 · 缓步沟通期',
      review: '整理阅历 · 温故安闲期',
      reset: '思路舒展 · 轻快畅谈期',
    },
    headlines: {
      flow: '思路清朗顺心期：适合阅读看报、笔墨记事与老友茶叙',
      friction: '信息降噪静心周：少看繁杂杂音、家常话慢慢说更和顺',
      review: '阅历沉淀梳理期：整理相册书信与居家物件，舒心惬意',
      reset: '兴致回暖舒展期：联系牵挂的老友亲人，轻松聊聊近况',
    },
    doCore: {
      flow: '趁清晨头脑清爽读几页好书、练练书法或记录生活随笔，也可以约老友喝茶闲谈。',
      friction: '把手机里繁杂的推送消息关掉一些，家常大事不急着一时定夺，慢聊细看最稳妥。',
      review: '趁清闲整理家中常用证件、备药清单与心爱藏书，把居家生活打理得井井有条。',
      reset: '给久未联系的老朋友或晚辈打个暖心电话，分享彼此近况会让心情格外舒朗。',
    },
    avoidCore: {
      flow: '避免因聊得兴起或看书太久忘记起身活动与喝水，隔半小时舒展一下肩颈更舒服。',
      friction: '不要轻信未经家人核实的陌生消息或推销信息，重要开销与家人商量最安心。',
      review: '避免睡前长时间刷手机或反复琢磨陈年小事，放下思虑早点安睡最养神。',
      reset: '切忌因为一点口头小误会闷在心里，敞亮温和地表达出来全家都轻松。',
    },
  },
  Venus: {
    domain: '天伦温情、老友茶叙与居家雅趣',
    hooks: {
      flow: '天伦和美 · 舒心茶叙窗',
      friction: '温和体谅 · 顺心调适期',
      review: '居家怡情 · 细品清欢期',
      reset: '暖意回温 · 雅兴舒展期',
    },
    headlines: {
      flow: '天伦与人情温润期：适合家庭小聚、老友品茗与怡情养性',
      friction: '情绪细腻调适周：多一份宽容体谅、少操晚辈闲心更自在',
      review: '居家清欢沉淀期：把日子收回到最让自己舒心的人和雅趣上',
      reset: '生活暖意焕新期：养花听曲、添置居家小物点亮好心情',
    },
    doCore: {
      flow: '安排一次轻松的家常聚餐或午后茶叙，与老伴、儿孙或老友共享温暖欢愉时光。',
      friction: '与家人生活习惯偶有不同时多一份豁达笑谈，把时间和精力多留给自己开心。',
      review: '细细打理心爱的花草茶具、听听经典戏曲或轻音乐，在熟悉惬意里滋养好心态。',
      reset: '挑个晴朗午后去公园散散步、看看花木，换个清朗风景让精气神自然舒展。',
    },
    avoidCore: {
      flow: '避免聚会饮食过于油腻甜腻，浅尝辄止、清淡温润最护肠胃。',
      friction: '不要因为顾及面子勉强参加让自己劳累的喧闹应酬，量力推辞最懂照顾自己。',
      review: '避免为亲友间的是非闲话耗费心神，远离消耗情绪的场合心情更亮堂。',
      reset: '切忌冲动购置华而不实的保健品或高价摆件，日常舒心实用最重要。',
    },
  },
  Mars: {
    domain: '筋骨舒展、体能养护与从容节奏',
    hooks: {
      flow: '气色饱满 · 晨练舒筋窗',
      friction: '缓步静气 · 防劳保平安',
      review: '体能回蓄 · 慢养补安眠',
      reset: '精神回升 · 轻快散步期',
    },
    headlines: {
      flow: '精气神饱满期：适合规律晨练、公园慢走与打理家常雅趣',
      friction: '防燥减劳校准周：凡事慢半拍、忌急忌累，护好血压与睡眠',
      review: '体能静养回蓄期：减少家务奔波、把午后小憩与早睡排首位',
      reset: '活力温和回升期：顺着舒适天气循序恢复散步与舒缓锻炼',
    },
    doCore: {
      flow: '在阳光柔和的上午出门慢走 20–30 分钟或打套舒缓太极，活动筋骨后气色更佳。',
      friction: '遇事感觉心浮气躁时先坐下喝杯温茶、做几次深呼吸，居家杂务分批慢慢做。',
      review: '主动给自己放个轻省假，减少登高搬重与长途奔波，用午后小憩补足精力。',
      reset: '结合早晚温差循序恢复日常散步和拉伸，动作轻柔舒展、贵在天天坚持。',
    },
    avoidCore: {
      flow: '避免兴致高时一口气走太远或提重物闪腰，中途记得歇脚补水。',
      friction: '切忌情绪激动争执或清晨过早迎着冷风剧烈活动，平心静气最护身心。',
      review: '不要在身体略感疲乏时硬撑着把所有家务做完，请家人搭把手更省心。',
      reset: '避免短时间内连续安排多场外出走动，留出安静居家休整日最养人。',
    },
  },
  Jupiter: {
    domain: '短途漫游、阅历滋养与豁达心境',
    hooks: {
      flow: '心境豁达 · 晴日漫游窗',
      friction: '安排从简 · 切忌太劳神',
      review: '岁月沉淀 · 细品从容期',
      reset: '雅兴重开 · 悠然寻趣期',
    },
    headlines: {
      flow: '心境开阔顺畅期：适合晴日短途踏青、访友茶叙与阅历分享',
      friction: '生活瘦身校准期：少即是多，精简繁杂奔波守住清闲自在',
      review: '岁月阅历沉淀期：回味人生佳事、与家人晚辈温情交流',
      reset: '雅兴舒展窗口：在轻松安稳的日常里添一抹新鲜生活情趣',
    },
    doCore: {
      flow: '趁天气晴好安排轻松的公园漫步、短途周边游或参观展览，在开阔景致里畅怀怡情。',
      friction: '把近期亲友聚会与外出安排做个减法，每天只留 1 件轻松舒心的事，其余静养。',
      review: '闲暇时翻翻老照片、写写回忆随笔或整理家传好习惯，把珍贵阅历从容留存。',
      reset: '尝试一项温和有趣的新雅好（品新茶、听新戏、养新花），让晚年生活常有小惊喜。',
    },
    avoidCore: {
      flow: '外出漫游别把行程赶得太紧，穿好防滑软底鞋、带齐温水与常备衣物最稳妥。',
      friction: '警惕因为兴致高答应过多走动邀约，行程太满容易夜间倦乏难眠。',
      review: '避免拿自家情况与旁人盲目攀比，平安顺遂、自得其乐就是最好的光景。',
      reset: '不要在天气多变时仓促远行，近处清幽、随时可归家歇息最惬意。',
    },
  },
  Saturn: {
    domain: '规律作息、康养根基与安稳起居',
    hooks: {
      flow: '起居稳健 · 康养夯基期',
      friction: '舒缓减负 · 守好睡眠线',
      review: '换季调养 · 细察冷暖期',
      reset: '节律理顺 · 稳步安享期',
    },
    headlines: {
      flow: '康养作息稳健期：规律饮食与从容起居让身心底盘更扎实',
      friction: '精力减负守护周：少操闲心、减少奔波，把安稳好眠放第一',
      review: '顺时起居微调期：随季节温差细心添衣护膝、调润三餐',
      reset: '生活秩序焕新窗：用更轻省舒心的日常节拍安享每一天',
    },
    doCore: {
      flow: '延续规律的早起、温热三餐、午后小憩与晚间泡脚仪式，安稳节律最养元气。',
      friction: '主动放下不必要的琐碎操心，多让晚辈分担跑腿杂务，自己安心品茶静养。',
      review: '结合季节冷暖检查衣被厚薄、室内湿度与常规体检安排，把日常康养细节顾周全。',
      reset: '调顺每日散步、看书与歇息的时间比例，让居家生活既充实又毫无紧绷感。',
    },
    avoidCore: {
      flow: '不必因为偶尔一天睡得略浅而焦虑不安，放平心态次日自然恢复香甜。',
      friction: '不要把外界琐事或晚辈生活全揽在自己心头，学会适度放手全家更轻松。',
      review: '避免忽略早晚温差与关节保暖，出门随手多带一件轻便外套最妥帖。',
      reset: '切忌给自己定过于刻板的清规戒律，顺着当下胃口与精神灵活调养最舒心。',
    },
  },
};

const SENIOR_HOUSE_META: Readonly<
  Record<number, { title: string; arena: string; actionAngle: string }>
> = {
  1: { title: '第一宫（命宫 · 身心气色）', arena: '精气神、身心状态与从容生活步调', actionAngle: '顺着自己最舒服的体能节拍安排晨练、散步与静养' },
  2: { title: '第二宫（财帛宫 · 颐养蓄余）', arena: '日常起居保障、稳健养老蓄余与生活质感', actionAngle: '把每日饮食温润与生活起居打理得从容安心，不必为琐事操劳' },
  3: { title: '第三宫（兄弟宫 · 读报茶叙）', arena: '读书看报、手足问候与轻松日常闲谈', actionAngle: '常与老友手足喝茶聊天、读几页清雅好书，保持心智鲜活' },
  4: { title: '第四宫（田宅宫 · 安居港湾）', arena: '安居老宅、居家清雅与阖家安宁', actionAngle: '把居室打理得通风明亮、温暖舒适，尽享居家静谧福泽' },
  5: { title: '第五宫（子女宫 · 天伦雅趣）', arena: '儿孙天伦、书法园艺与晚晴雅兴', actionAngle: '多享儿孙承欢之乐，投入养花品茶、戏曲笔墨等舒心爱好' },
  6: { title: '第六宫（奴仆宫 · 康养作息）', arena: '规律起居、饮食调养与筋骨舒展', actionAngle: '守好三餐温热、适度散步与规律午休，把日常康养做到细水长流' },
  7: { title: '第七宫（夫妻宫 · 伴侣老友）', arena: '老伴相守、亲友默契与温情陪伴', actionAngle: '与老伴或知心老友多一份温和体谅、相伴散步品茗最惬意' },
  8: { title: '第八宫（疾厄宫 · 静心修养）', arena: '深度睡眠、情绪释怀与内在元气修复', actionAngle: '放下繁杂牵挂，用足眠、温水泡脚与清静独处充分养足精气神' },
  9: { title: '第九宫（迁移宫 · 晴日漫游）', arena: '公园漫步、短途出游与人生阅历沉淀', actionAngle: '挑天气晴朗时近处漫游赏景、晒晒暖阳，心境自然开阔舒畅' },
  10: { title: '第十宫（官禄宫 · 晚年雅望）', arena: '家风传承、人生阅历与清闲生活重心', actionAngle: '以豁达从容的心境分享人生智慧，享受清闲自得的生活重心' },
  11: { title: '第十一宫（福德宫 · 老友雅集）', arena: '老友圈子、邻里和睦与社区雅集', actionAngle: '常与合拍老友相聚品茶、互致问候，在温暖人情里常保好心情' },
  12: { title: '第十二宫（玄秘宫 · 静谧安神）', arena: '安静留白、深度安眠与清心涵养', actionAngle: '减少喧闹打扰与过度思虑，在清茶静坐与深度好眠里涵养身心' },
};

const SENIOR_FOCUS_DOMAIN_COPY: Readonly<
  Record<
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
  >
> = {
  career: {
    cn: '晚年雅兴与生活重心',
    flowAction: '趁气色舒朗把喜欢的居家雅趣、晨练习惯或回忆整理安排得有滋有味。',
    tensionAction: '近期生活步调宜放慢半拍，精简繁杂琐事，先让起居舒心与安眠打底。',
    dialecticAction: '兴致饱满与体力需顾并存——挑 1 件最舒心的雅事慢慢享，不急不累最惬意。',
    flowCommon: '共同指向「气色舒朗与雅兴在线」——适合按从容节奏享受居家爱好与日常清欢。',
    tensionCommon: '共同指向「减负缓行与安稳打底」——提示近期少操身外闲心，守住轻松作息最养人。',
    dialecticCommon: '共同聚焦「兴致盎然 × 需防劳顿并存」——顺心安排轻松活动，同时留足歇息余量。',
  },
  wealth: {
    cn: '颐养保障与从容积蓄',
    flowAction: '把每日温润三餐与居家起居打理得从容安心，享受细水长流的踏实生活质感。',
    tensionAction: '大额消费或陌生推销一律放缓、多与家人商量，日常开支从容稳妥最省心。',
    dialecticAction: '生活添彩与稳妥守护并重——适度添置舒心居家好物，同时避开冲动开销。',
    flowCommon: '共同指向「起居安稳与日常丰润」——适合稳步享受温润饮食与踏实舒心生活。',
    tensionCommon: '共同指向「稳妥守护与谨防杂扰」——提示遇陌生推销或繁杂琐事多缓一步，稳妥最安心。',
    dialecticCommon: '共同聚焦「舒心享乐 × 稳健守成并行」——该享用的清欢从容享受，大额事项慢定。',
  },
  relationships: {
    cn: '天伦亲情与老友茶叙',
    flowAction: '多与老伴、儿孙或知心老友喝茶闲聊、家常小聚，温暖亲情最滋养好心情。',
    tensionAction: '与家人亲友遇小分歧时先缓口气、宽怀笑谈，少替晚辈过度操心反倒更和睦。',
    dialecticAction: '人情热络与静养需求交织——开心赴约合拍老友，也给自己留足清静歇息时间。',
    flowCommon: '共同指向「天伦融洽与茶叙欢颜」——一致点亮家庭温情与老友往来，相处格外舒心。',
    tensionCommon: '共同指向「宽心体谅与减少操劳」——提示人情往来量力而行，温和沟通最省神。',
    dialecticCommon: '共同聚焦「欢聚暖意 × 需要静歇同场」——享受温馨相聚，疲惫前及时回家歇息。',
  },
  wellbeing: {
    cn: '康养作息与身心舒缓',
    flowAction: '顺应舒展节律坚持清晨散步、清淡三餐与早睡安眠，精气神会越养越饱满。',
    tensionAction: '把高质量睡眠、午后小憩与防寒保暖排在第一位，主动推掉劳累奔波。',
    dialecticAction: '适度活动与静心休养需平衡——上午晴暖慢走舒筋，午后安心小憩养神。',
    flowCommon: '共同指向「作息顺滑与身心康泰」——适合巩固规律晨练与温润起居，越养越精神。',
    tensionCommon: '共同指向「静养护眠与减少劳顿」——不约而同提示宜缓行静养，早睡安神最要紧。',
    dialecticCommon: '共同聚焦「晴日舒展 × 午后静歇平衡」——动静相宜、量力而行最护体能。',
  },
  space_mobility: {
    cn: '居家安顿与短途漫游',
    flowAction: '晴好天气适合公园慢走或近郊轻松赏景，居家保持开窗通风、明亮清朗最惬意。',
    tensionAction: '天气多变时减少长途奔波，居家保持地面清爽干燥、安静整洁最稳妥。',
    dialecticAction: '晴日漫游与居家安顿并重——出门以近处轻松、随时可歇为宜，守好舒适老宅。',
    flowCommon: '共同指向「晴日见光与居所舒朗」——适合上午公园散步，并享受明亮通透的居家氛围。',
    tensionCommon: '共同指向「减少奔波与居所守静」——提示暂缓劳累远行，安心居家品茶静养更妥帖。',
    dialecticCommon: '共同聚焦「近处赏景 × 居家静养并行」——短途轻松出游不赶路，早归安歇最舒心。',
  },
  mindset_breakthrough: {
    cn: '阅历沉淀与怡情雅趣',
    flowAction: '心境澄明通达，适合读书看报、练习书法园艺、听曲品茶或记录珍贵人生回忆。',
    tensionAction: '少琢磨烦心琐事，换首轻快老歌或出门晒晒太阳就能让心头立刻敞亮起来。',
    dialecticAction: '思绪活络与需防劳神并存——白天轻快动脑享雅趣，傍晚早些收心准备安眠。',
    flowCommon: '共同指向「心境澄明与雅趣滋养」——适合阅读笔墨、养花品茗，在从容中自得其乐。',
    tensionCommon: '共同指向「宽心减噪与清静养神」——提示少看杂乱信息、放下闲愁最护睡眠。',
    dialecticCommon: '共同聚焦「怡情动脑 × 静心歇息兼顾」——白天悦享雅兴，入夜清静安眠。',
  },
};

function adaptConvergenceForSenior(
  conv: MultiDisciplineConvergenceV4,
): MultiDisciplineConvergenceV4 {
  const adaptFocus = (
    focus: MultiDisciplineConvergenceV4['primaryFocus'],
  ): MultiDisciplineConvergenceV4['primaryFocus'] => {
    if (!focus) return null;
    const meta = SENIOR_FOCUS_DOMAIN_COPY[focus.domain];
    const takeaway =
      focus.state === 'catalytic_flow'
        ? meta.flowAction
        : focus.state === 'tension_calibration'
          ? meta.tensionAction
          : meta.dialecticAction;
    return {
      ...focus,
      domainCn: meta.cn,
      headline: `${focus.channelCount}/5 脉同频聚焦 · ${meta.cn}`,
      oneLineTakeaway: takeaway,
    };
  };

  const primaryFocus = adaptFocus(conv.primaryFocus);
  const secondaryFocus = adaptFocus(conv.secondaryFocus);

  const overlapClusters = conv.overlapClusters?.map((cluster) => {
    const meta = SENIOR_FOCUS_DOMAIN_COPY[cluster.domain];
    const sharedCoreSummary =
      cluster.state === 'catalytic_flow'
        ? meta.flowCommon
        : cluster.state === 'tension_calibration'
          ? meta.tensionCommon
          : meta.dialecticCommon;
    return {
      ...cluster,
      domainCn: meta.cn,
      sharedCoreSummary,
    };
  });

  let unifiedConsensusSummary = conv.unifiedConsensusSummary;
  if (primaryFocus) {
    const topCluster = overlapClusters?.[0];
    unifiedConsensusSummary = topCluster
      ? `多脉合参在康养与晚晴生活维度聚焦「${primaryFocus.domainCn}」：${topCluster.sharedCoreSummary}`
      : `多脉合参聚焦「${primaryFocus.domainCn}」：${primaryFocus.oneLineTakeaway}`;
  } else {
    unifiedConsensusSummary =
      '当前阶段各脉节律平和舒缓，按自己最舒适的作息步调散步品茶、享受天伦与安稳好眠即可。';
  }

  return {
    ...conv,
    primaryFocus,
    secondaryFocus,
    overlapClusters,
    unifiedConsensusSummary,
    dispersedNote:
      '此时空各脉信号温和舒缓，无需刻意操劳奔波，顺着熟悉的康养起居从容静享日常即可。',
  };
}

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

function evaluateEasternPeriodProfileAt(
  ms: number,
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  ziweiChart: ZiWeiChartV35,
  cache: Map<string, EasternPeriodProfile>,
): EasternPeriodProfile {
  const iso = new Date(ms).toISOString();
  const eventBaZi = computeBaZiAndQuantification(layer1, iso).bazi;
  const ct = eventBaZi.currentTimeline;
  const activeDayun =
    ct.currentDayunIndex === null
      ? null
      : (eventBaZi.dayun.cycles.find((c) => c.index === ct.currentDayunIndex) ?? null);
  const zwCacheKey = `${activeDayun?.ganZhi ?? 'pre'}|${ct.liunian.ganZhi}|${ct.liuyue.ganZhi}|${iso.slice(0, 7)}`;
  const cached = cache.get(zwCacheKey);
  if (cached) return cached;

  const alignment = evaluateEasternAlignment(eventBaZi, layer2.balanceNeed);
  const baziDyn = computeBaZiPeriodDynamics(eventBaZi, layer2.balanceNeed, {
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
  const zwOverlay = computeZiWeiTransitOverlay(
    ziweiChart,
    {
      liunian: { stem: ct.liunian.stem, branch: ct.liunian.branch, ganZhi: ct.liunian.ganZhi },
      liuyue: { stem: ct.liuyue.stem, branch: ct.liuyue.branch, ganZhi: ct.liuyue.ganZhi },
    },
    'adult',
    { probeUtcIso: iso },
  );

  // Quantify genuine BaZi + ZiWei structural activation (differentiates Male vs Female DaYun & DaXian!)
  let flowMass = Math.max(0, alignment.score) * 14;
  let tensionMass = Math.max(0, -alignment.score) * 14;
  let eventImpact = 0;

  for (const hit of baziDyn.interactions) {
    const w =
      hit.kind === 'branch_clash'
        ? 8.5
        : hit.kind === 'branch_punish' && hit.label.includes('三刑')
          ? 9
          : hit.kind === 'ten_god_combo'
            ? 5.5
            : hit.kind === 'branch_triple'
              ? 6
              : 3.5;
    eventImpact += w;
    if (hit.tone === 'tension') tensionMass += w;
    else flowMass += w;
  }

  for (const sr of zwOverlay.stackedResonances ?? []) {
    const w = 7.5;
    eventImpact += w;
    if (sr.polarity === 'tension') tensionMass += w;
    else if (sr.polarity === 'flow') flowMass += w;
    else {
      flowMass += w * 0.6;
      tensionMass += w * 0.6;
    }
  }
  eventImpact += Math.min(8, (zwOverlay.oppositeJiClashes?.length ?? 0) * 3.5);
  tensionMass += Math.min(8, (zwOverlay.oppositeJiClashes?.length ?? 0) * 3.5);

  // P1-2: Authentic DaYun × LiuYue & ZiWei DaXian × LiuYue structural activation
  // (primary reason same-birth Male vs Female diverge in peak months & scores!)
  let dayunPeriodBonus = 0;
  let dayunHitTag = '';
  if (activeDayun) {
    const lyBr = ct.liuyue.branch;
    if (BRANCH_CLASH_MAP[activeDayun.branch] === lyBr) {
      dayunPeriodBonus += 12;
      tensionMass += 8;
      dayunHitTag = `流月${ct.liuyue.ganZhi}冲${activeDayun.ganZhi}大运`;
    } else if (activeDayun.branch === lyBr) {
      dayunPeriodBonus += 7.5;
      if (alignment.score >= 0) flowMass += 6;
      else tensionMass += 6;
      dayunHitTag = `流月伏吟${activeDayun.ganZhi}大运`;
    } else if (BRANCH_HARMONY_MAP[activeDayun.branch] === lyBr) {
      dayunPeriodBonus += 6.5;
      flowMass += 5;
      dayunHitTag = `流月合${activeDayun.ganZhi}大运`;
    }
  }
  let daxianPeriodBonus = 0;
  if (zwOverlay.activeDaXian) {
    const dxBr = zwOverlay.activeDaXian.branch;
    const lyBr = ct.liuyue.branch;
    if (dxBr === lyBr || BRANCH_CLASH_MAP[dxBr] === lyBr) {
      daxianPeriodBonus = 6.5;
    }
  }
  eventImpact += dayunPeriodBonus + daxianPeriodBonus;

  // P1-2: Authentic DaYun + ZiWei DaXian palace quality (replaces arbitrary modulo hash & removes 18-cap flattening)
  const dayunElScore = activeDayun
    ? ((STEM_ELEMENT[activeDayun.stem] ? climateAffinity(layer2.balanceNeed, STEM_ELEMENT[activeDayun.stem]!) : 0) * 0.4 +
        (BRANCH_ELEMENT[activeDayun.branch] ? climateAffinity(layer2.balanceNeed, BRANCH_ELEMENT[activeDayun.branch]!) : 0) * 0.6)
    : 0;
  const daxianQuality = computeDaXianPalaceQuality(ziweiChart, zwOverlay);
  const stackedCount = zwOverlay.stackedResonances?.length ?? 0;
  const oppJiCount = zwOverlay.oppositeJiClashes?.length ?? 0;

  const dailyBaseline = Math.round(
    Math.max(
      14,
      Math.min(
        48,
        22 +
          dayunElScore * 11.5 +
          alignment.score * 8.5 +
          Math.min(15, eventImpact * 0.44) +
          daxianQuality * 1.2,
      ),
    ) * 10,
  ) / 10;

  // Dynamic un-flattened East-West boost in [-16, +28]: preserves signed Male vs Female DaYun/DaXian divergence
  const rawCandidateBoost =
    dayunElScore * 13 +
    alignment.score * 6.5 +
    Math.min(14, eventImpact * 0.36) +
    dayunPeriodBonus * 0.65 +
    daxianQuality * 1.6 +
    Math.min(6, stackedCount * 2.4 + oppJiCount * 1.2);
  const candidateBoost = Math.round(Math.max(-16, Math.min(28, rawCandidateBoost)));

  const dominantElement: WuXing =
    (activeDayun && BRANCH_ELEMENT[activeDayun.branch]) ||
    BRANCH_ELEMENT[ct.liuyue.branch] ||
    layer2.bazi.dayMaster.element;

  const netPolarity: EasternPeriodProfile['netPolarity'] =
    flowMass >= 10 && tensionMass >= 10 && Math.abs(flowMass - tensionMass) / (flowMass + tensionMass) < 0.35
      ? 'dialectic'
      : tensionMass > flowMass + 4
        ? 'tension'
        : flowMass > tensionMass + 4
          ? 'flow'
          : 'neutral';

  const topBaziLabel = dayunHitTag || baziDyn.interactions[0]?.label;
  const topZwStack = zwOverlay.stackedResonances?.[0]?.palace;
  const dxTag = zwOverlay.activeDaXian ? `紫微${zwOverlay.activeDaXian.ganZhi}大限` : '';
  const driverParts = [
    activeDayun ? `${activeDayun.ganZhi}大运` : '起运前',
    `${ct.liunian.ganZhi}年${ct.liuyue.ganZhi}月`,
    dxTag,
    topBaziLabel ? topBaziLabel.replace(/[（(][^）)]*[）)]/g, '') : '',
    topZwStack ? `叠宫${topZwStack}` : '',
  ].filter(Boolean);

  const profile: EasternPeriodProfile = {
    key: zwCacheKey,
    dayunGanZhi: activeDayun?.ganZhi ?? null,
    liunianGanZhi: ct.liunian.ganZhi,
    liuyueGanZhi: ct.liuyue.ganZhi,
    alignmentScore: alignment.score,
    dayunElScore,
    dominantElement,
    stance: alignment.stance,
    dailyBaseline,
    candidateBoost,
    easternImpact: eventImpact,
    driverSummary: driverParts.join(' · '),
    netPolarity,
  };
  cache.set(zwCacheKey, profile);
  return profile;
}

function collectCandidateTriggers(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  ziweiChart: ZiWeiChartV35,
  easternCache: Map<string, EasternPeriodProfile>,
): CandidateTrigger[] {
  const { retrogrades, ingresses, aspects, outerAspects = [], range } = layer1.transits;
  const rangeStartMs = Date.parse(range.startUtc);
  const rangeEndMs = Date.parse(range.endUtc);
  const { balanceNeed, resonanceProfiles } = layer2;

  // Preserve empty-transits guard (in real scans the 5 classical planets always emit events; empty 3 lists = synthetic empty-transit test)
  if (retrogrades.length === 0 && ingresses.length === 0 && aspects.length === 0) {
    return [];
  }

  const candidates: CandidateTrigger[] = [];

  const scoreCandidate = (
    planet: FivePlanetId,
    basePoints: number,
    dignity: DignityStatus,
    aspectBonus: number,
    reentryBonus: number,
    peakMs: number,
    isHardOrVolatile: boolean,
  ): { score: number; easternProfile: EasternPeriodProfile } => {
    const profile = resonanceProfiles[planet];
    const sq = profile.resonanceWeight ** 2;
    const sensitivity = sq / (1 + sq);
    const affinity = climateAffinity(balanceNeed, profile.element);
    const digAff = DIGNITY_AFFINITY[dignity];
    const easternProfile = evaluateEasternPeriodProfileAt(
      peakMs,
      layer1,
      layer2,
      ziweiChart,
      easternCache,
    );
    // Hard/malefic hits should gain salience when volatile rather than being buried by negative affinity
    const affinityTerm = isHardOrVolatile ? 4.5 * Math.abs(affinity) : 4.5 * affinity;
    // P1-2: Smooth non-saturating East-West score mapping in [44, 96] so strong Eastern DaYun/DaXian differences
    // never slam both genders flat against the 98 ceiling.
    const linearSignal =
      basePoints * (0.58 + 0.28 * sensitivity) +
      24 * sensitivity +
      aspectBonus * 0.68 +
      affinityTerm +
      2.0 * Math.max(0, digAff) +
      reentryBonus +
      easternProfile.candidateBoost;
    const compressed = 42 + 56 * (1 - Math.exp(-Math.max(0, linearSignal - 24) / 48));
    return {
      score: Math.round(Math.max(42, Math.min(97, compressed))),
      easternProfile,
    };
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
      const clampedPeak = Math.max(startMs, Math.min(endMs, peakMs));
      const dignity = resolveDignity(rx.planet, Math.floor(st.lonDeg / 30));
      const dynamics: DynamicsMode = st.kind === 'station-retrograde' ? 'review' : 'reset';
      const archetype: WindowArchetype =
        st.kind === 'station-retrograde' ? 'consolidation_review' : 'calibration_recharge';
      const scored = scoreCandidate(rx.planet, 24, dignity, 6, 0, clampedPeak, true);

      candidates.push({
        id: `${rx.planet}-${st.kind}-${formatIsoDayKey(peakMs)}`,
        kind: st.kind,
        planet: rx.planet,
        easternDriverSummary: scored.easternProfile.driverSummary,
        peakMs: clampedPeak,
        startMs,
        endMs,
        lonDeg: st.lonDeg,
        dignity,
        score: scored.score,
        dynamics,
        archetype,
        physicalText: `于 ${formatCnDate(peakMs)}，${pCn}在地心视黄经 ${st.lonDeg.toFixed(2)}° 处角速度趋近 0°/日并进入${st.motionCn}，有效转向观察区间为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}。`,
        westernBrief: `${pCn}${st.motionCn}`,
        westernDetail: `行运${pCn}处于${st.motionCn}（本命共振 ${resonanceProfiles[rx.planet].resonanceWeight.toFixed(2)} 倍），传统上常作为回溯复核与调整节拍的时间锚点。`,
      });
    }
  }

  // 2. Exact Natal Aspects (including MC!) expanded by planet-speed effective orb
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
      asp.natalTarget === 'Sun' ||
      asp.natalTarget === 'Moon' ||
      asp.natalTarget === 'ASC' ||
      asp.natalTarget === 'MC';
    const isSlowPlanet = asp.transitPlanet === 'Saturn' || asp.transitPlanet === 'Jupiter';
    const aspectBonus =
      (isAnchor ? 22 : 12) * (asp.isTransitRetrograde ? 0.94 : 1.04) + (isSlowPlanet ? 6 : 0);
    const isMaleficConj =
      asp.aspectDeg === 0 && (asp.transitPlanet === 'Saturn' || asp.transitPlanet === 'Mars');
    const isHard = asp.aspectDeg === 90 || asp.aspectDeg === 180 || isMaleficConj;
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
    const scored = scoreCandidate(asp.transitPlanet, 26, dignity, aspectBonus, 0, peakMs, isHard);

    candidates.push({
      id: `${asp.transitPlanet}-aspect-${asp.natalTarget}-${asp.aspectDeg}-${formatIsoDayKey(peakMs)}`,
      kind: 'aspect',
      planet: asp.transitPlanet,
      easternDriverSummary: scored.easternProfile.driverSummary,
      peakMs,
      startMs,
      endMs,
      lonDeg: asp.transitLonDeg,
      dignity,
      aspectDeg: asp.aspectDeg,
      natalTarget: asp.natalTarget,
      score: scored.score,
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(peakMs)}，${pCn}地心视黄经抵达 ${asp.transitLonDeg.toFixed(2)}°，与出生时刻${tCn}黄经 ${asp.natalLonDeg.toFixed(2)}° 精确形成 ${asp.aspectDeg}° 夹角（有效入相至出相跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}）。`,
      westernBrief: `${pCn}与本命${tCn} ${asp.aspectDeg}°`,
      westernDetail: `行运${pCn}（本命共振 ${resonanceProfiles[asp.transitPlanet].resonanceWeight.toFixed(2)} 倍）与本命${tCn}形成${aspectCn}，古典状态为${knowledgeDict.dignityLabels[dignity]}。`,
    });
  }

  // 3. Outer Planet Exact Transits (Uranus / Neptune / Pluto against natal 4 angles & classical bodies)
  for (const oa of outerAspects) {
    const peakMs = Date.parse(oa.exactUtcIso);
    if (peakMs < rangeStartMs || peakMs > rangeEndMs) continue;
    const orbDays = 9;
    const { startMs, endMs } = clipWindowSpan(
      peakMs - orbDays * DAY_MS,
      peakMs + orbDays * DAY_MS,
      rangeStartMs,
      rangeEndMs,
    );
    const proxyPlanet = OUTER_PROXY_PLANET[oa.transitPlanet];
    const outerCn = OUTER_PLANET_CN[oa.transitPlanet];
    const tCn = OUTER_TARGET_CN[oa.natalTarget];
    const dignity = resolveDignity(proxyPlanet, Math.floor(oa.transitLonDeg / 30));
    const isAngleOrLum =
      oa.natalTarget === 'Sun' ||
      oa.natalTarget === 'Moon' ||
      oa.natalTarget === 'ASC' ||
      oa.natalTarget === 'MC';
    const isHard = oa.aspectDeg === 90 || oa.aspectDeg === 180 || oa.transitPlanet === 'Pluto';
    const dynamics: DynamicsMode = oa.isTransitRetrograde
      ? 'review'
      : isHard
        ? 'friction'
        : 'flow';
    const archetype: WindowArchetype =
      dynamics === 'review'
        ? 'consolidation_review'
        : dynamics === 'friction'
          ? 'breakthrough'
          : 'expansion';
    const aspectCn =
      oa.aspectDeg === 0
        ? '合相（0°）'
        : oa.aspectDeg === 90
          ? '刑相（90°）'
          : oa.aspectDeg === 120
            ? '拱相（120°）'
            : '冲相（180°）';
    const scored = scoreCandidate(
      proxyPlanet,
      27,
      dignity,
      isAngleOrLum ? 24 : 15,
      0,
      peakMs,
      isHard,
    );

    candidates.push({
      id: `${oa.transitPlanet}-outer-${oa.natalTarget}-${oa.aspectDeg}-${formatIsoDayKey(peakMs)}`,
      kind: 'outer-aspect',
      planet: proxyPlanet,
      outerTriggerPlanet: oa.transitPlanet,
      easternDriverSummary: scored.easternProfile.driverSummary,
      peakMs,
      startMs,
      endMs,
      lonDeg: oa.transitLonDeg,
      dignity,
      aspectDeg: oa.aspectDeg,
      score: scored.score,
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(peakMs)}，外行星${outerCn}地心视黄经抵达 ${oa.transitLonDeg.toFixed(2)}°，与出生时刻${tCn}黄经 ${oa.natalLonDeg.toFixed(2)}° 精确形成 ${oa.aspectDeg}° 夹角（有效观察跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}）。`,
      westernBrief: `${outerCn}与本命${tCn} ${oa.aspectDeg}°`,
      westernDetail: `宏观世代外行星${outerCn}精准触动本命${tCn}形成${aspectCn}（不归东方五行），常对应年度深层生活转折与内在格局更新节点。`,
    });
  }

  // 4. Zodiac Ingresses expanded by planet-speed orb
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
    const scored = scoreCandidate(
      ing.planet,
      20,
      dignity,
      4,
      ing.isReentry ? 6 : 0,
      peakMs,
      ing.direction === 'retrograde',
    );

    candidates.push({
      id: `${ing.planet}-ingress-${ing.toSectorIndex}-${formatIsoDayKey(peakMs)}`,
      kind: 'ingress',
      planet: ing.planet,
      easternDriverSummary: scored.easternProfile.driverSummary,
      peakMs,
      startMs,
      endMs,
      lonDeg: ing.boundaryLonDeg,
      targetSectorIndex: ing.toSectorIndex,
      dignity,
      toZodiacCn,
      isReentry: ing.isReentry,
      score: scored.score,
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(peakMs)}，${pCn}${ing.direction === 'direct' ? '顺行' : '逆行'}跨越黄经 ${ing.boundaryLonDeg}° 边界，有效换区影响跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}。`,
      westernBrief: `${pCn}${ing.isReentry ? '重入' : '进入'}${toZodiacCn}`,
      westernDetail: `行运${pCn}（本命共振 ${resonanceProfiles[ing.planet].resonanceWeight.toFixed(2)} 倍）${ing.isReentry ? '再次进入' : '换入'}${toZodiacCn}，古典状态为${knowledgeDict.dignityLabels[dignity]}。`,
    });
  }

  // 5. High-Impact Eastern Turning-Point Candidates (八字大运×流年×流月冲合/三刑 + 紫微大限×流年叠宫)
  // Sample mid-month slices across the observation range so strong Eastern turning points compete fairly with Western transits
  const dominantFivePlanet = (Object.values(resonanceProfiles) as Array<{ planet: FivePlanetId; resonanceWeight: number }>)
    .sort((a, b) => b.resonanceWeight - a.resonanceWeight)[0]?.planet ?? 'Jupiter';
  const seenEastKeys = new Set<string>();
  const spanDays = Math.max(1, Math.round((rangeEndMs - rangeStartMs) / DAY_MS));
  for (let offset = 12; offset < spanDays - 8; offset += 24) {
    const sampleMs = rangeStartMs + offset * DAY_MS;
    const ep = evaluateEasternPeriodProfileAt(sampleMs, layer1, layer2, ziweiChart, easternCache);
    if (seenEastKeys.has(ep.key)) continue;
    seenEastKeys.add(ep.key);
    if (ep.easternImpact < 14 && Math.abs(ep.alignmentScore) < 0.45) continue;

    const { startMs, endMs } = clipWindowSpan(
      sampleMs - 5 * DAY_MS,
      sampleMs + 5 * DAY_MS,
      rangeStartMs,
      rangeEndMs,
    );
    const eastPlanet = ELEMENT_TO_PLANET[ep.dominantElement] ?? dominantFivePlanet;
    const lonDeg = getApparentGeocentricLongitudeDeg(eastPlanet, sampleMs);
    const dignity = resolveDignity(eastPlanet, Math.floor(lonDeg / 30));
    const pCn = PLANET_CN[eastPlanet];
    const dynamics: DynamicsMode =
      ep.netPolarity === 'tension'
        ? 'friction'
        : ep.netPolarity === 'dialectic'
          ? 'friction'
          : 'flow';
    const archetype: WindowArchetype =
      ep.netPolarity === 'tension'
        ? 'calibration_recharge'
        : ep.netPolarity === 'dialectic'
          ? 'breakthrough'
          : 'expansion';
    const eastRaw = ep.easternImpact * 0.95 + ep.candidateBoost * 1.1 + Math.abs(ep.dayunElScore) * 8;
    const eastScore = Math.round(
      Math.max(54, Math.min(96, 48 + 48 * (1 - Math.exp(-Math.max(0, eastRaw) / 36)))),
    );

    candidates.push({
      id: `east-${ep.liunianGanZhi}-${ep.liuyueGanZhi}-${formatIsoDayKey(sampleMs)}`,
      kind: 'eastern-peak',
      planet: eastPlanet,
      easternDriverSummary: ep.driverSummary,
      peakMs: sampleMs,
      startMs,
      endMs,
      lonDeg,
      dignity,
      score: eastScore,
      dynamics,
      archetype,
      physicalText: `于 ${formatCnDate(sampleMs)}，太阳系${pCn}地心视黄经位于 ${lonDeg.toFixed(2)}°，本观察窗跨度为 ${formatCnDate(startMs)} 至 ${formatCnDate(endMs)}。`,
      westernBrief: `${pCn}过境校准（东方岁运强共振节点）`,
      westernDetail: `当期以东方岁运「${ep.driverSummary}」为主要驱动，配合行运${pCn}过境本命星盘（状态：${knowledgeDict.dignityLabels[dignity]}）共同放大节奏转折。`,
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
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): string {
  const isHotDryAntiWood =
    balance.seasonalClimate === 'hot_dry' && balance.antiNaiveDeficiencyTriggered;

  if (minorSubStage === 'youth_study') {
    if (isHotDryAntiWood) {
      return '自习时保持书桌清凉通风与适度补水，睡前 40 分钟远离强光屏幕，充足睡眠最提专注力。';
    }
    if (balance.seasonalClimate === 'cold_wet' || balance.seasonalClimate === 'cold_dry') {
      return stance === 'strained'
        ? '状态偏紧时多去户外见光跑步、吃好温热早餐，把最需要动脑的功课放在精力最暖的上午。'
        : '结合轻度体育锻炼和同学结伴讨论，把整块高专注时段留给核心学科与兴趣特长。';
    }
    if (stance === 'strained') {
      return '先把睡眠和情绪恢复放在刷题前面：晚上按时停笔休息，睡足觉再做错题复盘效率翻倍。';
    }
    if (bagua === '艮' || bagua === '坎') {
      return '单科聚焦最省力：定好 30 分钟专注只啃 1 个知识点，完成就起身活动放松一下。';
    }
    return '把重心放在最值得突破的 1–2 个学科或兴趣主线上，白天高效吸收，傍晚留出运动与复盘时间。';
  }

  if (lifeStage === 'infant_child') {
    if (isHotDryAntiWood) {
      return '盛夏炎燥格局重在“清凉舒缓与充足补水”：保持室内柔和通风、衣着轻软透气，傍晚远离强光与嘈杂刺激，帮孩子安稳入睡。';
    }
    if (balance.seasonalClimate === 'cold_wet' || balance.seasonalClimate === 'cold_dry') {
      return stance === 'strained'
        ? '寒凉底色遇承压节律时，优先注意温热饮食、腹部与脚部保暖以及白天温和晒太阳，减少寒风奔波。'
        : '白天安排温和的户外见光与舒展活动，衣食温润规律，晚上更容易睡得踏实香甜。';
    }
    if (stance === 'strained') {
      return '照护者主动精简日常外出与待客安排，给孩子和自己都留出完整的午睡与早睡缓冲时间。';
    }
    if (bagua === '艮' || bagua === '坎') {
      return '守住安静柔和的睡眠与喂养环境，减少背景噪音与频繁打断，孩子精气神恢复最快。';
    }
    return '顺应孩子自然清醒与困倦的信号，白天温和陪伴见光，傍晚提前放慢节拍转入安睡仪式。';
  }

  if (lifeStage === 'senior') {
    if (isHotDryAntiWood) {
      return '盛夏炎燥格局重在清凉润燥：室内通风避暑、规律喝温水，午后小憩且晚间早些停屏安眠。';
    }
    if (balance.seasonalClimate === 'cold_wet' || balance.seasonalClimate === 'cold_dry') {
      return stance === 'strained'
        ? '寒凉底色遇节奏偏紧时，注意关节与脚部保暖、吃好温热三餐，上午晒晒暖阳最养元气。'
        : '趁晴暖上午出门慢走舒展筋骨、约老友茶叙，温润起居最能涵养饱满精气神。';
    }
    if (stance === 'strained') {
      return '把充足睡眠与午后小憩排在首位：少操身外闲心，睡前温水泡脚、早些入眠恢复最快。';
    }
    if (bagua === '艮' || bagua === '坎') {
      return '从容静养最养人：每天留出清静品茗、看书听曲的整块时光，不必为琐事赶行程。';
    }
    return '顺应晴好天气上午舒缓散步、午后品茶静歇，傍晚与家人闲话家常便是最滋养的晚晴节奏。';
  }

  if (isHotDryAntiWood) {
    return '降温降噪优先：每天固定 30 分钟彻底远离屏幕与消息流，清淡补水、早点入睡最提神。';
  }
  if (balance.seasonalClimate === 'cold_wet' || balance.seasonalClimate === 'cold_dry') {
    return stance === 'strained'
      ? '寒凉格局遇承压期，白天多晒太阳与温热饮食，把关键沟通排在精力最暖的上午或午后。'
      : '用轻度体能活动与面对面交流激活状态，把整块高专注时段留给最核心的 1 项产出。';
  }
  if (stance === 'strained') {
    return '把睡眠和恢复放在效率前面：晚上 11 点前停屏收尾，睡足觉再做下一轮关键判断。';
  }
  if (bagua === '艮' || bagua === '坎') {
    return '单线程推进最省心：用固定起止时间专注 1 件事，比来回切换更能快速恢复掌控感。';
  }
  return '把七成心力押在杠杆最高的那 1 件事上，白天推进连接，傍晚花 10 分钟写下关键复盘。';
}

function buildWindowVerdict(
  cand: CandidateTrigger,
  durationDays: number,
  stance: ClimateStance,
  bagua: LaterHeavenBaguaId,
  balance: BalanceNeedProfile,
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): string {
  const climateWord = CLIMATE_CN[balance.seasonalClimate];
  if (minorSubStage === 'youth_study') {
    const domain = YOUTH_PLANET_COPY[cand.planet].domain;
    const posture = YOUTH_BAGUA_POSTURES[bagua];
    if (stance === 'favorable') {
      return `这 ${durationDays} 天你的${domain}状态在线，正适合「${posture.shortCue}」——趁思维通透把优势科目和兴趣特长往前推一截。`;
    }
    if (stance === 'strained') {
      return `这 ${durationDays} 天围绕${domain}的节奏略显紧凑，先做减法守好基础与睡眠，比熬夜硬拼更见效。`;
    }
    return `这 ${durationDays} 天重心落在${domain}，把握「${posture.shortCue}」的节拍，稳扎稳打就能迎来成长进步。`;
  }

  if (lifeStage === 'infant_child') {
    const domain = NURTURING_PLANET_COPY[cand.planet].domain;
    const posture = NURTURING_BAGUA_POSTURES[bagua];
    if (stance === 'favorable') {
      return `这 ${durationDays} 天围绕${domain}的成长节律较为舒展，适合照护者顺势${posture.shortCue}，在安稳愉悦的陪伴中自然滋养。`;
    }
    if (stance === 'strained') {
      return `这 ${durationDays} 天外界节律对${domain}与本命${climateWord}底色略偏敏感，放慢节奏、多给安静留白与充足睡眠，孩子更踏实舒心。`;
    }
    return `这 ${durationDays} 天重点落在${domain}，照护者把握「${posture.shortCue}」的温和节奏，守好日常起居即可。`;
  }

  if (lifeStage === 'senior') {
    const domain = SENIOR_PLANET_COPY[cand.planet].domain;
    const posture = SENIOR_BAGUA_POSTURES[bagua];
    if (stance === 'favorable') {
      return `这 ${durationDays} 天围绕${domain}的节律温润舒畅，正宜「${posture.shortCue}」——顺着饱满气色慢享居家雅趣与亲友相伴。`;
    }
    if (stance === 'strained') {
      return `这 ${durationDays} 天外界节律对${domain}与本命${climateWord}底色略偏敏感，放慢步调、少操闲心并守好睡眠最养身心。`;
    }
    return `这 ${durationDays} 天重心落在${domain}，把握「${posture.shortCue}」的从容步调，安稳起居、自得其乐最舒心。`;
  }

  const domain = cand.outerTriggerPlanet
    ? OUTER_PLANET_COPY[cand.outerTriggerPlanet].domain
    : PLANET_COPY[cand.planet].domain;
  const posture = BAGUA_POSTURES[bagua];

  if (stance === 'favorable') {
    return `这 ${durationDays} 天你的${domain}顺势起飞，正宜「${posture.shortCue}」——趁阻力最小，把准备好的事直接推向结果。`;
  }
  if (stance === 'strained') {
    return `这 ${durationDays} 天${domain}外部牵扯略多，本命${climateWord}底色易过载——先做减法稳住节奏，比硬顶加速更省力。`;
  }
  return `这 ${durationDays} 天重心落在${domain}，拿捏好「${posture.shortCue}」的火候，把精力集中在最关键的一步就能出效果。`;
}

function buildClimateAction(
  balance: BalanceNeedProfile,
  stance: ClimateStance,
  lifeStage: RhythmLifeStageV47 = 'adult',
  minorSubStage?: RhythmMinorSubStageV52,
): string {
  const isHotDryAntiWood =
    balance.seasonalClimate === 'hot_dry' && balance.antiNaiveDeficiencyTriggered;

  if (minorSubStage === 'youth_study') {
    if (isHotDryAntiWood) {
      return '保持学习环境清爽透气、规律喝水，做题心浮气躁时先停下深呼吸或书面拆步骤。';
    }
    const favNames = balance.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
    if (stance === 'favorable') {
      return favNames
        ? `当下节律较贴合本命调候所喜（${favNames}），适合趁状态顺手巩固优势科目并大胆展示特长成果。`
        : '当下整体学习与吸收节律顺畅，适合把准备好的阶段计划稳步落实。';
    }
    if (stance === 'strained') {
      return '近期不宜盲目加量刷题或熬夜透支，优先守好基础复习、规律运动与充足夜间睡眠。';
    }
    return '先锁定本周最需要攻克的 1 个薄弱知识点，拆成每天 20 分钟稳步解决最省心。';
  }

  if (lifeStage === 'infant_child') {
    if (isHotDryAntiWood) {
      return '保持居室清爽通风与温和补水，衣被轻软透气，傍晚提前静心降噪助眠。';
    }
    const favNames = balance.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
    if (stance === 'favorable') {
      return favNames
        ? `当下节律较贴合本命调候所喜（${favNames}），顺着孩子自然舒展的状态温和陪伴、巩固规律作息即可。`
        : '当下整体节律温和舒畅，照护者按熟悉起居规律从容陪伴即可。';
    }
    if (stance === 'strained') {
      return '近期不宜安排过多外出或陌生刺激，优先保证安稳进食、充足午睡与早睡休养。';
    }
    return '留意季节温差与孩子日常睡眠信号，顺势微调穿衣盖被与陪伴节奏即可。';
  }

  if (lifeStage === 'senior') {
    if (isHotDryAntiWood) {
      return '保持居室清凉通风与温和补水，饮食清淡润燥，避开正午酷热并留出午后安稳小憩。';
    }
    const favNames = balance.favorableElements.map((e) => ELEMENT_CN[e]).join('、');
    if (stance === 'favorable') {
      return favNames
        ? `当下岁运较贴合本命调候所喜（${favNames}），适合趁气色舒朗安排公园散步、品茗阅读或家人小聚。`
        : '当下整体康养节律顺畅温润，按熟悉从容的起居步调慢享日常即可。';
    }
    if (stance === 'strained') {
      return '近期不宜奔波劳神或操心琐事，优先守好规律三餐、早晚保暖与充足夜间好眠。';
    }
    return '顺应换季温差与当下精神状态温和微调散步时长，不急不累、舒心最要紧。';
  }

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
    return '重要判断前先安排 15 分钟安静独处或书面二次核对，让节奏重新回到自己掌控。';
  }
  return '先锁定当下最能改变局面的那 1 个现实条件，验证清楚后再决定倾注多大精力。';
}

const NATAL_HOUSE_META: Readonly<
  Record<number, { title: string; arena: string; actionAngle: string }>
> = {
  1: { title: '第一宫（命宫 · 自我起点）', arena: '个人形象、主动破冰与主线定调', actionAngle: '站到台前主动定下自己的节奏与边界' },
  2: { title: '第二宫（财帛宫 · 价值沉淀）', arena: '财务现金流、核心技能与真实价值感', actionAngle: '盘点可复利的核心技能与预算结构，务实兑现回报' },
  3: { title: '第三宫（兄弟宫 · 沟通学习）', arena: '表达写作、日常沟通与短程协作', actionAngle: '用清晰书面纪要与高频轻量对齐推动信息流转' },
  4: { title: '第四宫（田宅宫 · 内在根基）', arena: '家庭归属、居住空间与心理安全感', actionAngle: '先安顿好后方生活秩序与情绪底座，再向外发力' },
  5: { title: '第五宫（子女宫 · 创意热爱）', arena: '创作表达、个人热爱与亮点展示', actionAngle: '把打磨中的创意作品推到阳光下试水，享受创造心流' },
  6: { title: '第六宫（奴仆宫 · 日常秩序）', arena: '工作流优化、细节交付与身心作息', actionAngle: '把每日作息、饮水与待办流程梳理成固定节拍，减少临时切换带来的精力分散' },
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

const NURTURING_BAGUA_CLASSICAL_IMAGE: Record<LaterHeavenBaguaId, string> = {
  震: '《说卦传》「帝出乎震」——雷动春生，万象始发，适合白天温和见光与生机舒展',
  巽: '《说卦传》「齐乎巽」——风行无隙，柔顺渐入，贵在顺应孩子状态轻柔引导',
  离: '《说卦传》「相见乎离」——火明中天，温煦清朗，贵在明朗互动同时注意防暑降噪',
  坤: '《说卦传》「致役乎坤」——地厚载物，温润承托，贵在夯实吃睡规律与安稳照料',
  兑: '《说卦传》「说言乎兑」——泽润相悦，和乐融融，贵在亲子笑语与温和陪伴',
  乾: '《说卦传》「战乎乾」——天行健毅，清朗有序，贵在建立温和稳定的日常作息',
  坎: '《说卦传》「劳乎坎」——水行潜藏，静深蓄养，贵在守护安睡与减少外界惊扰',
  艮: '《说卦传》「成言乎艮」——山止知节，终始之枢，贵在主动留白与守住安静休整',
};

const YOUTH_BAGUA_CLASSICAL_IMAGE: Record<LaterHeavenBaguaId, string> = {
  震: '《说卦传》「帝出乎震」——雷动春生，万象始发，贵在主动攻克难点与充满朝气',
  巽: '《说卦传》「齐乎巽」——风行无隙，柔顺渐入，贵在循序整理笔记与融会贯通',
  离: '《说卦传》「相见乎离」——火明中天，清朗耀目，贵在课堂展示与守住规律睡眠',
  坤: '《说卦传》「致役乎坤」——地厚载物，踏实承托，贵在夯实课本基本功与体能底盘',
  兑: '《说卦传》「说言乎兑」——泽润相悦，敞开交流，贵在同伴互助与坦诚沟通',
  乾: '《说卦传》「战乎乾」——天行健毅，自律向上，贵在定清学习目标与自主掌控节律',
  坎: '《说卦传》「劳乎坎」——水行潜藏，静深思辨，贵在沉心攻克薄弱环节并运动减压',
  艮: '《说卦传》「成言乎艮」——山止知节，终始之枢，贵在减负复盘与劳逸结合',
};

const SENIOR_BAGUA_CLASSICAL_IMAGE: Record<LaterHeavenBaguaId, string> = {
  震: '《说卦传》「帝出乎震」——雷动春生，生机舒畅，贵在晴日晨练舒筋与心情明朗',
  巽: '《说卦传》「齐乎巽」——风行无隙，柔顺和畅，贵在从容缓行与老友茶叙慢聊',
  离: '《说卦传》「相见乎离」——火明中天，暖意融融，贵在见光怡情同时防暑静心',
  坤: '《说卦传》「致役乎坤」——地厚载物，温润颐养，贵在规律三餐与安稳居家起居',
  兑: '《说卦传》「说言乎兑」——泽润相悦，和乐安康，贵在天伦欢聚与豁达笑谈',
  乾: '《说卦传》「战乎乾」——天行健毅，清朗从容，贵在按舒适步调定好每日康养作息',
  坎: '《说卦传》「劳乎坎」——水行潜藏，静深养神，贵在防寒保暖与夜间安稳深眠',
  艮: '《说卦传》「成言乎艮」——山止知节，终始之枢，贵在清静留白与少操身外闲心',
};

const DIGNITY_CN_MAP: Record<DignityStatus, string> = {
  domicile: '入庙 · 本位有力',
  exaltation: '曜升 · 气势高扬',
  peregrine: '游走 · 随势而动',
  detriment: '失势 · 需借巧劲',
  fall: '落陷 · 宜收锋蓄力',
};

function resolveWesternHouseOverlay(
  lonDeg: number,
  planet: FivePlanetId,
  dignity: DignityStatus,
  aspectSummary: string,
  layer2: MetaphysicsFusionPayload,
  sectorIndexOverride?: number,
  lifeStage: RhythmLifeStageV47 = 'adult',
  outerPlanet?: OuterPlanetId,
  minorSubStage?: RhythmMinorSubStageV52,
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
  const isYouth = minorSubStage === 'youth_study';
  const isSenior = lifeStage === 'senior';
  const houseTable = isYouth
    ? YOUTH_HOUSE_META
    : lifeStage === 'infant_child'
      ? NURTURING_HOUSE_META
      : isSenior
        ? SENIOR_HOUSE_META
        : NATAL_HOUSE_META;
  const houseMeta = houseTable[houseNum] ?? houseTable[1]!;
  const planetCn = outerPlanet ? OUTER_PLANET_CN[outerPlanet] : PLANET_CN[planet];
  const dignityCn = outerPlanet ? '世代外行星 · 宏观深层触发' : DIGNITY_CN_MAP[dignity];

  const narrative = isYouth
    ? `流运${planetCn}行经${sector.zodiacCn}（尊贵度：${dignityCn}），映照本命星盘第 ${houseNum} 宫（${houseMeta.arena}）。${aspectSummary}，学习与成长节奏宜${houseMeta.actionAngle}。`
    : lifeStage === 'infant_child'
      ? `流运${planetCn}行经${sector.zodiacCn}（尊贵度：${dignityCn}），映照本命星盘第 ${houseNum} 宫（${houseMeta.arena}）。${aspectSummary}，照护节奏宜${houseMeta.actionAngle}。`
      : isSenior
        ? `流运${planetCn}行经${sector.zodiacCn}（尊贵度：${dignityCn}），映照本命星盘第 ${houseNum} 宫（${houseMeta.arena}）。${aspectSummary}，晚晴康养节奏宜${houseMeta.actionAngle}。`
        : `流运${planetCn}行经${sector.zodiacCn}（尊贵度：${dignityCn}），正落入你本命星盘的${houseMeta.title}——把天象能量直接投射到「${houseMeta.arena}」。${aspectSummary}，适合${houseMeta.actionAngle}。`;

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
  lifeStage?: RhythmLifeStageV47;
  minorSubStage?: RhythmMinorSubStageV52;
  probeUtcIso?: string;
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
    lifeStage = 'adult',
    minorSubStage,
    probeUtcIso,
  } = params;
  const isYouth = minorSubStage === 'youth_study';
  const isSenior = lifeStage === 'senior';
  const ct = eventBaZi.currentTimeline;
  const activeDayun =
    ct.currentDayunIndex === null
      ? null
      : (eventBaZi.dayun.cycles.find((c) => c.index === ct.currentDayunIndex) ?? null);

  const baziDynamics = computeBaZiPeriodDynamics(
    eventBaZi,
    balanceNeed,
    {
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
    },
    lifeStage,
    minorSubStage,
  );

  const ziweiOverlay = computeZiWeiTransitOverlay(
    ziweiChart,
    {
      liunian: { stem: ct.liunian.stem, branch: ct.liunian.branch, ganZhi: ct.liunian.ganZhi },
      liuyue: { stem: ct.liuyue.stem, branch: ct.liuyue.branch, ganZhi: ct.liuyue.ganZhi },
    },
    lifeStage,
    { probeUtcIso: probeUtcIso ?? ct.referenceUtcIso, minorSubStage },
  );

  const sovereignHexagram = resolveSovereignHexagram(ct.liuyue.branch, lifeStage, minorSubStage);
  const xuankongOverlay = computeXuanKongOverlay(
    eventBaZi,
    balanceNeed,
    layer1.input,
    lifeStage,
    minorSubStage,
  );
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
    lifeStage,
    minorSubStage,
  });
  const baseConvergence = computeMultiDisciplineConvergence(rawVotes, dayMasterBaselineLabel);
  const convergence = isYouth
    ? adaptConvergenceForYouth(baseConvergence)
    : lifeStage === 'infant_child'
      ? adaptConvergenceForNurturing(baseConvergence)
      : isSenior
        ? adaptConvergenceForSenior(baseConvergence)
        : baseConvergence;

  const baguaSpec = isYouth
    ? YOUTH_BAGUA_POSTURES[baguaPrimary]
    : lifeStage === 'infant_child'
      ? NURTURING_BAGUA_POSTURES[baguaPrimary]
      : isSenior
        ? SENIOR_BAGUA_POSTURES[baguaPrimary]
        : BAGUA_POSTURES[baguaPrimary];
  const topHit = baziDynamics.interactions[0];
  const annLu = ziweiOverlay.annualSiHua[0];
  const monLu = ziweiOverlay.monthlySiHua[0];
  const monJi = ziweiOverlay.monthlySiHua[3];

  let runningPanorama: string;
  if (isYouth) {
    const timePrefix = durationDays
      ? `在这 ${durationDays} 天里，当前处于青少年学业与成长阶段，日主行经「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}（十二长生·${stagePhrase}）」，时令消息卦值「${sovereignHexagram.nameCn}·${sovereignHexagram.phaseLabel}」。`
      : `这一天处于青少年学业与成长阶段，日主行于「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}」，时令消息卦值「${sovereignHexagram.nameCn}」。`;
    const climatePhrase = `结合本命${CLIMATE_CN[balanceNeed.seasonalClimate]}调候底色与西方行运${westernOverlay.transitPlanetCn}映照的「${westernOverlay.natalHouseArena}」，`;
    const youthFocusClause = convergence.primaryFocus
      ? `多脉节律共同提示成长重点落在「${convergence.primaryFocus.domainCn}（${convergence.primaryFocus.stateLabel}）」，顺应「${baguaSpec.label}」把学习与身心节奏理顺最见效。`
      : `合参「${baguaSpec.label}」，围绕「${baguaSpec.shortCue}」稳步推进学业与特长积累即可。`;
    runningPanorama = `${timePrefix}${climatePhrase}${youthFocusClause}`;
  } else if (lifeStage === 'infant_child') {
    const timePrefix = durationDays
      ? `在这 ${durationDays} 天里，当前处于低龄成长与照护阶段，日主行经「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}（十二长生·${stagePhrase}）」，时令消息卦值「${sovereignHexagram.nameCn}·${sovereignHexagram.phaseLabel}」。`
      : `这一天处于低龄成长与照护阶段，日主行于「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}」，时令消息卦值「${sovereignHexagram.nameCn}」。`;
    const climatePhrase = `结合本命${CLIMATE_CN[balanceNeed.seasonalClimate]}调候底色与西方行运${westernOverlay.transitPlanetCn}映照的「${westernOverlay.natalHouseArena}」，`;
    const careFocusClause = convergence.primaryFocus
      ? `多脉节律共同提示照护重点落在「${convergence.primaryFocus.domainCn}（${convergence.primaryFocus.stateLabel}）」，顺应「${baguaSpec.label}」守稳作息与温和陪伴最安心。`
      : `合参「${baguaSpec.label}」，照护者围绕「${baguaSpec.shortCue}」稳步守护吃睡节律即可。`;
    runningPanorama = `${timePrefix}${climatePhrase}${careFocusClause}`;
  } else if (isSenior) {
    const timePrefix = durationDays
      ? `在这 ${durationDays} 天里，当前处于银发康养与慢享岁月阶段，日主行经「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}（十二长生·${stagePhrase}）」，时令消息卦值「${sovereignHexagram.nameCn}·${sovereignHexagram.phaseLabel}」。`
      : `这一天处于银发康养与慢享岁月阶段，日主行于「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel} · ${baziDynamics.periodTenGods.liuyueLabel}」，时令消息卦值「${sovereignHexagram.nameCn}」。`;
    const climatePhrase = `结合本命${CLIMATE_CN[balanceNeed.seasonalClimate]}调候底色与西方行运${westernOverlay.transitPlanetCn}映照的「${westernOverlay.natalHouseArena}」，`;
    const seniorFocusClause = convergence.primaryFocus
      ? `多脉节律共同提示康养重点落在「${convergence.primaryFocus.domainCn}（${convergence.primaryFocus.stateLabel}）」，顺应「${baguaSpec.label}」从容调养、舒心享天伦最妥帖。`
      : `合参「${baguaSpec.label}」，围绕「${baguaSpec.shortCue}」安稳起居、悠然品茶即可。`;
    runningPanorama = `${timePrefix}${climatePhrase}${seniorFocusClause}`;
  } else {
    const timeLead = durationDays
      ? `在这 ${durationDays} 天里，你的${baziDynamics.dayMaster}${ELEMENT_CN[baziDynamics.dayMasterElement]}日主行经「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel}（${baziDynamics.periodTenGods.liunianStemGod}） · ${baziDynamics.periodTenGods.liuyueLabel}（${baziDynamics.periodTenGods.liuyueStemGod}／十二长生·${stagePhrase}）」，时令消息卦值「${sovereignHexagram.nameCn}·${sovereignHexagram.phaseLabel}」。`
      : `这一天你的${baziDynamics.dayMaster}${ELEMENT_CN[baziDynamics.dayMasterElement]}日主行于「${baziDynamics.periodTenGods.dayunLabel} · ${baziDynamics.periodTenGods.liunianLabel}（${baziDynamics.periodTenGods.liunianStemGod}） · ${baziDynamics.periodTenGods.liuyueLabel}（${baziDynamics.periodTenGods.liuyueStemGod}／十二长生·${stagePhrase}）」，消息卦值「${sovereignHexagram.nameCn}」。`;

    const baziHitClause = topHit
      ? `八字触发「${topHit.label}」，直接作用于你的${topHit.affectedDomain}——${topHit.plainMeaning}`
      : `八字岁运与原局气机温和衔接，顺应${CLIMATE_CN[balanceNeed.seasonalClimate]}调候底色稳步推进。`;

    const ziweiClause =
      annLu && monLu && monJi
        ? `紫微「${ziweiChart.bureauName}」流年命宫走入本命「${formatPalaceName(ziweiOverlay.liunianMingNatalPalace)}」，流年${annLu.star}化禄点亮「${formatPalaceName(annLu.natalPalace)}」，流月${monLu.star}化禄在「${formatPalaceName(monLu.natalPalace)}」递来突破口、${monJi.star}化忌提示「${formatPalaceName(monJi.natalPalace)}」放缓核实。`
        : ziweiOverlay.summaryNarrative;

    const focusTieIn = convergence.primaryFocus
      ? `西方行运${westernOverlay.transitPlanetCn}同步落入本命第 ${westernOverlay.natalHouseNumber} 宫（${westernOverlay.natalHouseArena}），与东方多脉交汇锁定「${convergence.primaryFocus.domainCn}（${convergence.primaryFocus.stateLabel}）」，合参「${baguaSpec.label}」精准发力即可事半功倍。`
      : `西方行运${westernOverlay.transitPlanetCn}落入本命第 ${westernOverlay.natalHouseNumber} 宫（${westernOverlay.natalHouseArena}），${westernOverlay.aspectSummary}；合参「${baguaSpec.label}」，沿着「${baguaSpec.shortCue}」稳中推进最省力。`;

    runningPanorama = `${timeLead}${baziHitClause}${ziweiClause}${focusTieIn}`;
  }

  const fourDisciplineTagline = convergence.primaryFocus
    ? `★ ${convergence.primaryFocus.headline}（${convergence.primaryFocus.stateLabel}） · 第${westernOverlay.natalHouseNumber}宫 × ${baguaPrimary}卦`
    : `八字·${baziDynamics.periodTenGods.liuyueStemGod} × 紫微·${annLu ? `${annLu.star}禄入${annLu.natalPalace}` : ziweiChart.bureauName} × 星盘·第${westernOverlay.natalHouseNumber}宫 × ${baguaPrimary}卦·${sovereignHexagram.nameCn}`;

  const baguaImageTable = isYouth
    ? YOUTH_BAGUA_CLASSICAL_IMAGE
    : lifeStage === 'infant_child'
      ? NURTURING_BAGUA_CLASSICAL_IMAGE
      : isSenior
        ? SENIOR_BAGUA_CLASSICAL_IMAGE
        : BAGUA_CLASSICAL_IMAGE;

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
      classicalImage: `${baguaImageTable[baguaPrimary]}；消息卦提示：${sovereignHexagram.turningNote}`,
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
  const birthMs = Date.parse(layer1.time.utcIso);
  const { lifeStage, minorSubStage } = resolveLifeStage(birthMs, cand.peakMs, layer1.input.year);
  const isYouth = minorSubStage === 'youth_study';
  const isNurturing = lifeStage === 'infant_child' && !isYouth;
  const isSenior = lifeStage === 'senior';

  const eventBaZi = computeBaZiAndQuantification(layer1, peakUtcIso).bazi;
  const eastern = evaluateEasternAlignment(eventBaZi, layer2.balanceNeed);
  const baguaPrimary = resolveBaguaFromBranch(eventBaZi.currentTimeline.liuyue.branch);
  const baguaSpec = isYouth
    ? YOUTH_BAGUA_POSTURES[baguaPrimary]
    : isNurturing
      ? NURTURING_BAGUA_POSTURES[baguaPrimary]
      : isSenior
        ? SENIOR_BAGUA_POSTURES[baguaPrimary]
        : BAGUA_POSTURES[baguaPrimary];
  const triggerBagua = resolveBaguaFromLongitude(
    cand.targetSectorIndex !== undefined ? cand.targetSectorIndex * 30 + 15 : cand.lonDeg,
  );
  const secondaryBaguaClause =
    triggerBagua !== baguaPrimary
      ? `触发星体所落扇区另带${triggerBagua}卦意象作为辅助层次。`
      : '';

  const pCopy = isYouth
    ? YOUTH_PLANET_COPY[cand.planet]
    : isNurturing
      ? NURTURING_PLANET_COPY[cand.planet]
      : isSenior
        ? SENIOR_PLANET_COPY[cand.planet]
        : cand.outerTriggerPlanet
          ? OUTER_PLANET_COPY[cand.outerTriggerPlanet]
          : PLANET_COPY[cand.planet];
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
    lifeStage,
    cand.outerTriggerPlanet,
    minorSubStage,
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
    lifeStage,
    minorSubStage,
    probeUtcIso: peakUtcIso,
  });

  // P0-4 Post-Arbitration Polarity Reconciliation:
  // Final window archetype & dynamics MUST follow 5-discipline convergence + Eastern DaYun/BaZi/ZiWei polarity,
  // never locked early by a single Western planet trigger!
  const primaryFocus = synthesisV35.convergence?.primaryFocus ?? null;
  const convState = primaryFocus?.state ?? null;
  const baziTensionCnt = synthesisV35.baziDynamics.interactions.filter((h) => h.tone === 'tension').length;
  const baziFlowCnt = synthesisV35.baziDynamics.interactions.filter((h) => h.tone === 'flow').length;
  const zwStackTensionCnt = (synthesisV35.ziweiOverlay.stackedResonances ?? []).filter(
    (s) => s.polarity === 'tension',
  ).length;
  const zwStackDialecticCnt = (synthesisV35.ziweiOverlay.stackedResonances ?? []).filter(
    (s) => s.polarity === 'dialectic',
  ).length;

  let finalArchetype: WindowArchetype = cand.archetype;
  let finalDynamics: DynamicsMode = cand.dynamics;

  if (convState === 'tension_calibration') {
    finalArchetype = cand.dynamics === 'review' ? 'consolidation_review' : 'calibration_recharge';
    finalDynamics = cand.dynamics === 'review' ? 'review' : 'friction';
  } else if (convState === 'dialectic_turning' || zwStackDialecticCnt > 0) {
    finalArchetype = 'breakthrough';
    finalDynamics = cand.dynamics === 'review' ? 'review' : 'friction';
  } else if (eastern.stance === 'strained' && (baziTensionCnt >= baziFlowCnt || zwStackTensionCnt > 0)) {
    if (finalArchetype === 'expansion') {
      finalArchetype = 'calibration_recharge';
      finalDynamics = 'friction';
    }
  } else if (
    convState === 'catalytic_flow' &&
    eastern.stance === 'favorable' &&
    cand.dynamics !== 'review'
  ) {
    finalArchetype = 'expansion';
    finalDynamics = 'flow';
  }

  const reconciledCand: CandidateTrigger = {
    ...cand,
    archetype: finalArchetype,
    dynamics: finalDynamics,
  };

  // Personalize 适宜 / 注意 / 总结 organically from Multi-Discipline Convergence Focus + XuanKong space cue!
  const topHit = synthesisV35.baziDynamics.interactions[0];
  const monLu = synthesisV35.ziweiOverlay.monthlySiHua[0];
  const monJi = synthesisV35.ziweiOverlay.monthlySiHua[3];
  const houseTable = isYouth
    ? YOUTH_HOUSE_META
    : isNurturing
      ? NURTURING_HOUSE_META
      : isSenior
        ? SENIOR_HOUSE_META
        : NATAL_HOUSE_META;
  const houseMeta = houseTable[westernOverlay.natalHouseNumber] ?? houseTable[1]!;
  const xkPref = synthesisV35.xuankongOverlay?.preferredPalaces[0];
  const xkQuiet = synthesisV35.xuankongOverlay?.quietPalaces[0];

  const personalizedDo1 = isYouth
    ? primaryFocus
      ? `学业与成长聚焦「${primaryFocus.domainCn}」：围绕${houseMeta.arena}，${houseMeta.actionAngle}。`
      : `成长重点（${houseMeta.arena}）：${houseMeta.actionAngle}。`
    : isNurturing
      ? primaryFocus
        ? `照护聚焦「${primaryFocus.domainCn}」：围绕${houseMeta.arena}，${houseMeta.actionAngle}。`
        : `照护重点（${houseMeta.arena}）：${houseMeta.actionAngle}。`
      : isSenior
        ? primaryFocus
          ? `康养聚焦「${primaryFocus.domainCn}」：围绕${houseMeta.arena}，${houseMeta.actionAngle}。`
          : `康养重点（${houseMeta.arena}）：${houseMeta.actionAngle}。`
        : `落实本命第 ${westernOverlay.natalHouseNumber} 宫（${houseMeta.arena}）：${houseMeta.actionAngle}。`;
  const personalizedDo2 = isYouth
    ? `学习与兴趣推进：${pCopy.doCore[finalDynamics]}`
    : isNurturing
      ? `成长节律陪伴：${pCopy.doCore[finalDynamics]}`
      : isSenior
        ? `起居与雅趣安排：${pCopy.doCore[finalDynamics]}`
        : monLu
          ? `借流月紫微「${monLu.star}化禄入${formatPalaceName(monLu.natalPalace)}」与八字「${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}」当令势能，${pCopy.doCore[finalDynamics]}`
          : pCopy.doCore[finalDynamics];
  const personalizedDo3 = isYouth
    ? xkPref
      ? `学习空间微调：日常自习与深度思考可优先利用家中「${xkPref.directionCn}（${xkPref.trigramCn}宫 · ${scrubInfantWordsForYouth(xkPref.reason)}）」明亮清朗区域；${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
      : `顺应「${baguaSpec.label}」节律调整：${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
    : isNurturing
      ? xkPref
        ? `居家环境微调：日常亲子陪伴与安稳作息可优先利用家中「${xkPref.directionCn}（${xkPref.trigramCn}宫 · ${xkPref.reason}）」明亮清朗区域；${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
        : `顺应「${baguaSpec.label}」节律养护：${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
      : isSenior
        ? xkPref
          ? `康养空间微调：日常品茗阅读与静心休养可优先利用家中「${xkPref.directionCn}（${xkPref.trigramCn}宫 · ${xkPref.reason}）」明亮清朗区域；${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
          : `顺应「${baguaSpec.label}」节律调养：${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
        : xkPref
          ? `空间环境微调：近期深度工作与关键思考可优先利用居所/办公区「${xkPref.directionCn}（${xkPref.trigramCn}宫 · ${xkPref.reason}）」明亮清朗区域；${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
          : topHit
            ? `顺应八字「${topHit.label}」与「${baguaSpec.label}」：${buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage)}`
            : buildClimateAction(layer2.balanceNeed, eastern.stance, lifeStage, minorSubStage);

  const personalizedAvoid1 = isYouth
    ? `学习与情绪提醒：${pCopy.avoidCore[finalDynamics]}`
    : isNurturing
      ? `作息与情绪守护：${pCopy.avoidCore[finalDynamics]}`
      : isSenior
        ? `起居与身心提醒：${pCopy.avoidCore[finalDynamics]}`
        : monJi
          ? `留意流月「${monJi.star}化忌入${formatPalaceName(monJi.natalPalace)}」提示：在${monJi.natalPalace}相关事项上别凭一时执念硬顶，${pCopy.avoidCore[finalDynamics]}`
          : pCopy.avoidCore[finalDynamics];
  const personalizedAvoid2 = isYouth
    ? xkQuiet
      ? `学习环境留白：家中「${xkQuiet.directionCn}（${xkQuiet.trigramCn}宫 · ${scrubInfantWordsForYouth(xkQuiet.reason)}）」保持整洁清爽、减少分心干扰；${baguaSpec.avoidAction}`
      : baguaSpec.avoidAction
    : isNurturing
      ? xkQuiet
        ? `居家与作息留白：家中「${xkQuiet.directionCn}（${xkQuiet.trigramCn}宫 · ${xkQuiet.reason}）」保持整洁安静、减少嘈杂刺激；${baguaSpec.avoidAction}`
        : baguaSpec.avoidAction
      : isSenior
        ? xkQuiet
          ? `居家与作息留白：家中「${xkQuiet.directionCn}（${xkQuiet.trigramCn}宫 · ${xkQuiet.reason}）」保持整洁清静、减少奔波劳顿；${baguaSpec.avoidAction}`
          : baguaSpec.avoidAction
        : xkQuiet
          ? `空间与节奏留白：「${xkQuiet.directionCn}（${xkQuiet.trigramCn}宫 · ${xkQuiet.reason}）」保持整洁安静、暂缓大动干戈；${baguaSpec.avoidAction}`
          : topHit && topHit.tone === 'tension'
            ? `面对八字「${topHit.label}」对${topHit.affectedDomain}的扰动，${baguaSpec.avoidAction}`
            : baguaSpec.avoidAction;

  const doList = [personalizedDo1, personalizedDo2, personalizedDo3];
  const avoidList = [personalizedAvoid1, personalizedAvoid2];
  const summaryVerdict = buildWindowVerdict(
    reconciledCand,
    durationDays,
    eastern.stance,
    baguaPrimary,
    layer2.balanceNeed,
    lifeStage,
    minorSubStage,
  );
  const energyList = [
    summaryVerdict,
    buildEnergyTip(layer2.balanceNeed, eastern.stance, baguaPrimary, lifeStage, minorSubStage),
  ];

  const evidenceSummary = `${eastern.pillarLabel}（${stanceLabel}） × ${baguaSpec.label} × ${cand.westernBrief}`;
  const symbolicText =
    `东方岁运落于${eastern.pillarLabel}（${eventBaZi.currentTimeline.liuyue.solarTermName}当令，${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），相对本命${layer2.bazi.dayMaster.stem}日主与${CLIMATE_CN[layer2.balanceNeed.seasonalClimate]}调候整体${stanceLabel}。${hotDryNote}` +
    `紫微${ziweiChart.bureauName}流年命宫走入「${formatPalaceName(synthesisV35.ziweiOverlay.liunianMingNatalPalace)}」，当令后天八卦为「${baguaSpec.label}」；${secondaryBaguaClause}` +
    `${cand.westernDetail}`;

  return {
    id: cand.id,
    startUtcIso,
    peakUtcIso,
    endUtcIso,
    durationDays,
    shortSpanLabel: formatShortSpan(cand.startMs, cand.endMs),
    fullSpanLabel: formatFullSpan(cand.startMs, cand.endMs, durationDays),
    hookTitle: pCopy.hooks[finalDynamics],
    headline: pCopy.headlines[finalDynamics],
    kindLabel: KIND_LABELS[finalArchetype],
    archetype: finalArchetype,
    personalRelevanceScore: cand.score,
    isAnnualPeak,
    triggerPlanet: cand.planet,
    outerTriggerPlanet: cand.outerTriggerPlanet,
    easternDriverSummary: cand.easternDriverSummary ?? eastern.pillarLabel,
    polarityReconciled: true,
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
    lifeStage,
    minorSubStage,
  };
}

function buildDailyIntensityCurve(
  rangeStartMs: number,
  totalDays: number,
  windows: RhythmWindowV3[],
  allCandidates: CandidateTrigger[],
  dailyBaselines?: readonly number[],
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
    .map((c) => ({ peakMs: c.peakMs, score: Math.min(56, c.score * 0.58) }));

  const points: RhythmDayCurvePointV3[] = [];
  for (let d = 0; d <= totalDays; d += 1) {
    const ms = rangeStartMs + d * DAY_MS;
    const utcIso = new Date(ms).toISOString();
    // P0-4: Genuine East-West deterministic baseline (ZERO pseudo-sine trigonometric noise!)
    const baseVal = dailyBaselines?.[d] ?? 18;
    let intensity = baseVal;
    let matchedId: string | null = null;

    for (const wr of windowRanges) {
      if (ms >= wr.startMs && ms <= wr.endMs) {
        matchedId = wr.id;
      }
      const halfSpanDays = Math.max(3, (wr.endMs - wr.startMs) / DAY_MS / 1.7);
      const distDays = (ms - wr.peakMs) / DAY_MS / halfSpanDays;
      const bump = baseVal + Math.max(0, wr.score - baseVal) * Math.exp(-0.5 * distDays * distDays);
      if (bump > intensity) intensity = bump;
    }

    for (const sp of secondaryPeaks) {
      const distDays = (ms - sp.peakMs) / DAY_MS / 3.5;
      const bump = baseVal + Math.max(0, sp.score - baseVal) * Math.exp(-0.5 * distDays * distDays);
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
 * Computes the complete V3/V5 annual rhythm timeline:
 * - Genuine East-West dual-driven daily baseline & 3–5 highlight windows (zero pseudo-sine noise)
 * - Incorporates BaZi DaYun × LiuNian × LiuYue, ZiWei DaXian × LiuNian × LiuYue, and Western 5 + Outer planets & MC
 * - Reconciles window polarity strictly AFTER 5-discipline convergence arbitration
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
  const birthMs = Date.parse(layer1.time.utcIso);
  const birthDateLabel = formatBirthDateCn(layer1);
  const ziweiChart = computeZiWeiChart(
    layer1.time,
    layer1.input.ziHourSect ?? 2,
    layer1.input.gender,
  );

  // V4.7 P1-2 Guard 1: Entire observation window precedes birth date -> pure astronomical mode, zero personal action windows!
  if (birthMs > rangeEndMs + PRE_BIRTH_TOLERANCE_MS) {
    const flatPreBirth = Array.from({ length: totalDays + 1 }, () => 15);
    const dailyIntensityCurve = buildDailyIntensityCurve(
      rangeStartMs,
      totalDays,
      [],
      [],
      flatPreBirth,
    );
    const observationGuard: RhythmObservationGuardV47 = {
      lifeStage: 'pre_birth',
      ageYearsAtAnchor: (rangeStartMs - birthMs) / AGE_YEAR_MS,
      birthDateLabel,
      noticeTitle: '所选观测区间早于出生日期（尚未出生）',
      noticeText: `当前观测区间（${startUtc.slice(0, 10)} 至 ${endUtc.slice(0, 10)}）早于出生日期（${birthDateLabel}），个人生命节律与八字行运尚未开启，因此不生成个人行动建议，仅保留纯粹天象背景参考。请将「观测起点」调至出生日期之后，或切换至「出生首年」查看。`,
    };
    return {
      rangeStartUtc: startUtc,
      rangeEndUtc: endUtc,
      referenceUtcIso,
      totalDays,
      defaultFocusDayIndex: 0,
      windows: [],
      dailyIntensityCurve,
      ziweiChart,
      observationGuard,
    };
  }

  // Precompute deterministic Eastern baseline across the observation year (cached by Jie month + DaYun + ZiWei)
  const easternCache = new Map<string, EasternPeriodProfile>();
  const rawDailyBaselines: number[] = new Array<number>(totalDays + 1);
  const sampleStep = 6;
  const samplePoints: Array<{ d: number; val: number; key: string }> = [];
  for (let d = 0; d <= totalDays; d += sampleStep) {
    const ms = rangeStartMs + d * DAY_MS;
    if (ms < birthMs - PRE_BIRTH_TOLERANCE_MS) {
      samplePoints.push({ d, val: 15, key: 'pre' });
    } else {
      const ep = evaluateEasternPeriodProfileAt(ms, layer1, layer2, ziweiChart, easternCache);
      samplePoints.push({ d, val: ep.dailyBaseline, key: ep.key });
    }
  }
  if (samplePoints[samplePoints.length - 1]?.d !== totalDays) {
    const ms = rangeStartMs + totalDays * DAY_MS;
    const ep = evaluateEasternPeriodProfileAt(ms, layer1, layer2, ziweiChart, easternCache);
    samplePoints.push({ d: totalDays, val: ep.dailyBaseline, key: ep.key });
  }
  // Fill daily baseline smoothly ONLY across Jie-month transitions (flat steady value inside each Jie month!)
  for (let i = 0; i < samplePoints.length - 1; i += 1) {
    const p1 = samplePoints[i]!;
    const p2 = samplePoints[i + 1]!;
    const span = Math.max(1, p2.d - p1.d);
    for (let d = p1.d; d <= p2.d; d += 1) {
      if (p1.key === p2.key) {
        rawDailyBaselines[d] = p1.val;
      } else {
        const t = (d - p1.d) / span;
        rawDailyBaselines[d] = Math.round((p1.val + (p2.val - p1.val) * t) * 10) / 10;
      }
    }
  }

  // Filter out pre-birth triggers and clamp any window starting before birth instant
  const rawCandidates = collectCandidateTriggers(layer1, layer2, ziweiChart, easternCache);
  const postBirthCandidates: CandidateTrigger[] = [];
  for (const cand of rawCandidates) {
    if (cand.peakMs < birthMs - PRE_BIRTH_TOLERANCE_MS) continue;
    if (cand.endMs < birthMs + DAY_MS) continue;
    const clampedStart = Math.max(cand.startMs, birthMs);
    if (cand.endMs - clampedStart < DAY_MS) continue;
    postBirthCandidates.push({ ...cand, startMs: clampedStart });
  }

  const selectedCandidates = selectGlobalNonOverlapping(postBirthCandidates);

  let annualPeakId: string | null = null;
  let bestScore = -1;
  for (const c of selectedCandidates) {
    if (c.score > bestScore) {
      bestScore = c.score;
      annualPeakId = c.id;
    }
  }

  const windows = selectedCandidates.map((cand) =>
    synthesizeWindow(cand, cand.id === annualPeakId, layer1, layer2, ziweiChart),
  );

  // P1-4 Annual High-Convergence Scarcity Calibration:
  // Preserve "多脉强同频" badge strictly on at most the Top 2 strongest consensus windows per year,
  // keeping remaining windows honest as gentle cross-discipline echoes (overlapClusters) instead of blanket-lighting 5/5!
  const convRanked = windows
    .filter((w) => Boolean(w.synthesisV35?.convergence?.primaryFocus))
    .sort(
      (a, b) =>
        (b.synthesisV35!.convergence!.primaryFocus!.score -
          a.synthesisV35!.convergence!.primaryFocus!.score) ||
        (b.personalRelevanceScore - a.personalRelevanceScore),
    );
  if (convRanked.length > 2) {
    const keepIds = new Set(convRanked.slice(0, 2).map((w) => w.id));
    for (const win of windows) {
      if (!keepIds.has(win.id) && win.synthesisV35?.convergence?.primaryFocus) {
        const syn = win.synthesisV35;
        const conv = syn.convergence!;
        const demotedClusters = (conv.overlapClusters ?? []).map((c) =>
          c.tier === 'core_consensus'
            ? { ...c, tier: 'echo_overlap' as const, tierLabel: `${c.channelCount} 脉跨派温和呼应` }
            : c,
        );
        syn.convergence = {
          ...conv,
          hasHighConvergence: false,
          primaryFocus: null,
          secondaryFocus: null,
          overlapClusters: demotedClusters,
        };
        const annLu = syn.ziweiOverlay.annualSiHua[0];
        const hex = syn.baguaSummary.sovereignHexagram;
        syn.fourDisciplineTagline = `八字·${syn.baziDynamics.periodTenGods.liuyueStemGod} × 紫微·${annLu ? `${annLu.star}禄入${annLu.natalPalace}` : ziweiChart.bureauName} × 星盘·第${syn.westernOverlay.natalHouseNumber}宫 × ${win.baguaPrimary}卦${hex ? `·${hex.nameCn}` : ''}`;
      }
    }
  }

  // Guarantee unique curiosity hook titles across all selected highlight cards
  const seenHooks = new Set<string>();
  for (const win of windows) {
    if (seenHooks.has(win.hookTitle)) {
      const prefix = win.hookTitle.split(' · ')[0] ?? win.hookTitle;
      const postures =
        win.minorSubStage === 'youth_study'
          ? YOUTH_BAGUA_POSTURES
          : win.lifeStage === 'infant_child'
            ? NURTURING_BAGUA_POSTURES
            : win.lifeStage === 'senior'
              ? SENIOR_BAGUA_POSTURES
              : BAGUA_POSTURES;
      let candidateHook = `${prefix} · ${win.baguaPrimary}卦${postures[win.baguaPrimary].shortCue}`;
      if (seenHooks.has(candidateHook)) {
        candidateHook = `${prefix} · ${win.shortSpanLabel}`;
      }
      win.hookTitle = candidateHook;
    }
    seenHooks.add(win.hookTitle);
  }
  const dailyIntensityCurve = buildDailyIntensityCurve(
    rangeStartMs,
    totalDays,
    windows,
    postBirthCandidates,
    rawDailyBaselines,
  );
  // Guarantee no pre-birth curve point links to any personal resonance window
  for (const pt of dailyIntensityCurve) {
    if (Date.parse(pt.utcIso) < birthMs - PRE_BIRTH_TOLERANCE_MS) {
      pt.windowId = null;
    }
  }

  // Default focus lands directly on the #1 annual peak window; falls back to birth/reference date if empty
  let defaultFocusDayIndex = 0;
  const peakWin = windows.find((w) => w.isAnnualPeak);
  if (peakWin) {
    const rawIdx = Math.round((Date.parse(peakWin.peakUtcIso) - rangeStartMs) / DAY_MS);
    defaultFocusDayIndex = Math.max(0, Math.min(totalDays, rawIdx));
  } else {
    const refMs = Date.parse(referenceUtcIso);
    const fallbackMs =
      Number.isFinite(refMs) && refMs >= rangeStartMs && refMs <= rangeEndMs
        ? Math.max(refMs, birthMs)
        : rangeStartMs;
    defaultFocusDayIndex = Math.max(
      0,
      Math.min(totalDays, Math.round((fallbackMs - rangeStartMs) / DAY_MS)),
    );
  }

  const anchorMs = peakWin
    ? Date.parse(peakWin.peakUtcIso)
    : Math.max(rangeStartMs, Math.min(rangeEndMs, birthMs));
  const {
    lifeStage: anchorStage,
    ageYears: ageYearsAtAnchor,
    minorSubStage: anchorSubStage,
  } = resolveLifeStage(birthMs, anchorMs, layer1.input.year);
  const observationGuard: RhythmObservationGuardV47 =
    anchorStage === 'infant_child'
      ? {
          lifeStage: 'infant_child',
          minorSubStage: anchorSubStage,
          ageYearsAtAnchor,
          birthDateLabel,
          noticeTitle:
            anchorSubStage === 'youth_study'
              ? '青少年学业与成长节律模式'
              : ageYearsAtAnchor < 3
                ? '婴幼儿照护与作息节律模式'
                : '儿童成长与作息养护模式',
          noticeText:
            anchorSubStage === 'youth_study'
              ? '当前观测窗口处于 12–16 岁青少年成长阶段，已自动切换为学业规划、错题复盘、同伴沟通与运动作息参考，不展示职场或幼童喂养建议。'
              : ageYearsAtAnchor < 3
                ? '当前观测窗口处于出生首年 / 婴幼儿阶段，已自动切换为照护者视角与睡眠作息养护参考，不展示职场或商业建议。'
                : '当前观测窗口处于 0–11 岁儿童成长阶段，已自动切换为家长陪伴、作息与启蒙节律参考，不展示职场或商业建议。',
        }
      : anchorStage === 'senior'
        ? {
            lifeStage: 'senior',
            ageYearsAtAnchor,
            birthDateLabel,
            noticeTitle: '银发康养与慢节奏节律模式',
            noticeText:
              '当前观测窗口处于 65 岁及以上银发康养阶段，已自动切换为作息养护、居家茶叙、短途漫游与天伦陪伴参考，不展示职场或高强度工作建议。',
          }
        : {
            lifeStage: anchorStage,
            ageYearsAtAnchor,
            birthDateLabel,
          };

  return {
    rangeStartUtc: startUtc,
    rangeEndUtc: endUtc,
    referenceUtcIso,
    totalDays,
    defaultFocusDayIndex,
    windows,
    dailyIntensityCurve,
    ziweiChart,
    observationGuard,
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

  const birthMs = Date.parse(layer1.time.utcIso);
  const birthDateLabel = formatBirthDateCn(layer1);
  const { lifeStage, minorSubStage } = resolveLifeStage(birthMs, probeMs, layer1.input.year);
  const isYouth = minorSubStage === 'youth_study';
  const isNurturing = lifeStage === 'infant_child' && !isYouth;
  const isSenior = lifeStage === 'senior';

  const baguaPrimary = resolveBaguaFromBranch(eastern.liuyue.branch);
  const baguaSpec = isYouth
    ? YOUTH_BAGUA_POSTURES[baguaPrimary]
    : isNurturing
      ? NURTURING_BAGUA_POSTURES[baguaPrimary]
      : isSenior
        ? SENIOR_BAGUA_POSTURES[baguaPrimary]
        : BAGUA_POSTURES[baguaPrimary];
  const easternEval = evaluateEasternAlignment(probedBaZi, layer2.balanceNeed);

  const matchedWindow =
    lifeStage === 'pre_birth'
      ? null
      : (rhythm.windows.find(
          (w) => probeMs >= Date.parse(w.startUtcIso) && probeMs <= Date.parse(w.endUtcIso),
        ) ?? null);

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
  if (sameDayAspects.length > 0 && lifeStage !== 'pre_birth') {
    physicalBits.push(
      `临近${sameDayAspects.map((a) => `${PLANET_CN[a.transitPlanet]}与出生${TARGET_CN[a.natalTarget]} ${a.aspectDeg}° 角距`).slice(0, 2).join('、')}`,
    );
  }
  const retroPhysicalNote =
    lifeStage === 'pre_birth'
      ? physicalBits.length > 0
        ? `当日纯粹天象背景：${physicalBits.join('，')}。`
        : '当日太阳系五大可见行星运行平稳，无转向停滞或黄道换界事件。'
      : physicalBits.length > 0
        ? `当日未落入年度精选核心高光区间，天象背景${physicalBits.join('，')}。`
        : '当日五大行星运行平稳，未落入年度精选高光区间，且前后 24 小时内无转向停滞、换界或精确黄经角距事件。';

  // V4.7 P1-2 Guard: Probed date is strictly before birth -> forbid personal action advice!
  if (lifeStage === 'pre_birth') {
    const preBirthNotice = `当前观测日期（${probeDateLabel}）早于出生日期（${birthDateLabel}），个人生命节律与八字行运尚未起算，因此不生成个人行动建议，仅保留纯粹天象背景参考。请将日期滑块或「观测起点」调至出生日期之后，或切换至「出生首年」查看。`;
    return {
      probeUtcIso: normalizedIso,
      probeDateLabel,
      matchedWindow: null,
      nextWindow,
      intensity,
      eastern,
      baguaPrimary,
      baguaPostureLabel: baguaSpec.label,
      quietHeadline: '观测日期早于出生日期 · 仅展示纯粹天象参考',
      quietVerdict: preBirthNotice,
      quietDoList: [],
      quietAvoidList: [],
      quietEnergyList: [],
      quietPhysicalEvidence: {
        tag: '[物理观测]',
        text: `观测日期 ${probeDateLabel}，当令节气为「${eastern.liuyue.solarTermName}」。${retroPhysicalNote}`,
      },
      quietSymbolicEvidence: {
        tag: '[符号隐喻]',
        text: `所选观测日期（${probeDateLabel}）早于出生日期（${birthDateLabel}），个人命盘流年流月尚未开启，此处不展开个人运势与行动推演。`,
      },
      synthesisV35: undefined,
      lifeStage: 'pre_birth',
      preBirthNotice,
    };
  }

  const ziweiChart =
    rhythm.ziweiChart ??
    computeZiWeiChart(layer1.time, layer1.input.ziHourSect ?? 2, layer1.input.gender);
  let synthesisV35: MultiDisciplineSynthesisV35;
  const probedCt = probedBaZi.currentTimeline;
  const probedDayunGanZhi =
    probedCt.currentDayunIndex === null
      ? null
      : (probedBaZi.dayun.cycles.find((c) => c.index === probedCt.currentDayunIndex)?.ganZhi ?? null);
  const windowSyn = matchedWindow?.synthesisV35;
  const canReuseWindowSynthesis = Boolean(
    windowSyn &&
      matchedWindow?.lifeStage === lifeStage &&
      matchedWindow?.minorSubStage === minorSubStage &&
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
    const isStationOrIngress = /停滞|进入|重入/.test(windowSyn.westernOverlay.aspectSummary);
    const inferredDynamics: DynamicsMode =
      matchedWindow.archetype === 'expansion'
        ? 'flow'
        : matchedWindow.archetype === 'breakthrough'
          ? 'friction'
          : matchedWindow.archetype === 'consolidation_review'
            ? 'review'
            : isStationOrIngress
              ? 'reset'
              : 'friction';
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
      lifeStage,
      minorSubStage,
      probeUtcIso: normalizedIso,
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
      lifeStage,
      undefined,
      minorSubStage,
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
      lifeStage,
      minorSubStage,
      probeUtcIso: normalizedIso,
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
    quietHeadline: isYouth
      ? `学业蓄力日 · 顺应「${baguaSpec.label}」稳步积累`
      : isNurturing
        ? `安稳养护日 · 顺应「${baguaSpec.label}」温和陪伴`
        : isSenior
          ? `康养舒心日 · 顺应「${baguaSpec.label}」从容静享`
          : `平稳蓄能日 · 顺应「${baguaSpec.label}」稳步推进`,
    quietVerdict: isYouth
      ? `这一天外象节律平稳，适合按自己的步调夯实课堂基础、整理错题笔记并坚持规律运动。借当令「${baguaSpec.label}」打磨基本功最踏实。`
      : isNurturing
        ? `这一天外象节律温和舒缓，适合照护者顺着孩子熟悉的作息规律安稳陪伴。借当令「${baguaSpec.label}」把吃睡与日常起居照顾得从容柔和即可。`
        : isSenior
          ? `这一天外象节律平和温润，适合按自己最舒适的步调散步晒太阳、居家茶叙或陪伴家人。借当令「${baguaSpec.label}」慢享日常最养身心。`
          : `这一天没有高强度的外部行星波动，节奏完全由你主导。借当令「${baguaSpec.label}」把精力收在主线上打磨基本功，正好为下一个关键窗口提前备料。`,
    quietDoList: isYouth
      ? [
          `学习与成长（${synthesisV35.westernOverlay.natalHouseArena}）：${baguaSpec.doAction}`,
          '按时完成核心科目的复习与错题整理，留出 30 分钟体育锻炼和充足夜间睡眠。',
        ]
      : isNurturing
        ? [
            `日常养护（${synthesisV35.westernOverlay.natalHouseArena}）：${baguaSpec.doAction}`,
            '守住规律喂养、午睡与晚间安睡节奏，白天结合状态安排轻松的亲子陪伴或户外见光。',
          ]
        : isSenior
          ? [
              `康养起居（${synthesisV35.westernOverlay.natalHouseArena}）：${baguaSpec.doAction}`,
              '保持温热清淡三餐与舒缓散步，留出居家品茗阅读或与家人闲话家常的从容时光。',
            ]
          : [
              `顺应本命第 ${synthesisV35.westernOverlay.natalHouseNumber} 宫（${synthesisV35.westernOverlay.natalHouseArena}）与流月「${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}」当令，${baguaSpec.doAction}`,
              '按原定排期推进最需要连续专注的核心事项，把当天最重要的 1 件事在傍晚前画勾收尾。',
            ],
    quietAvoidList: isYouth
      ? [
          baguaSpec.avoidAction,
          '平稳日尽量远离碎片刷屏与熬夜，保持清晰专注反而能早早收工放松。',
        ]
      : isNurturing
        ? [
            baguaSpec.avoidAction,
            '平稳日宜保持居家柔和安静，避免傍晚过度逗玩或强光电子音刺激打乱睡眠。',
          ]
        : isSenior
          ? [
              baguaSpec.avoidAction,
              '平稳日无需勉强奔波操劳，顺着自身精气神缓缓安排最养人。',
            ]
          : [
              baguaSpec.avoidAction,
              '平稳日最容易被零散消息切碎时间，避免频繁刷新无关动态。',
            ],
    quietEnergyList: [
      buildEnergyTip(layer2.balanceNeed, easternEval.stance, baguaPrimary, lifeStage, minorSubStage),
    ],
    quietPhysicalEvidence: {
      tag: '[物理观测]',
      text: `观测日期 ${probeDateLabel}，当令节气为「${eastern.liuyue.solarTermName}」。${retroPhysicalNote}`,
    },
    quietSymbolicEvidence: {
      tag: '[符号隐喻]',
      text: isYouth
        ? `当日东方岁运为${easternEval.pillarLabel}（${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），当令后天八卦为「${baguaSpec.label}」，无剧烈外象冲合，宜借平稳节拍夯实学业与特长积累。`
        : isNurturing
          ? `当日东方岁运为${easternEval.pillarLabel}（${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），当令后天八卦为「${baguaSpec.label}」，无剧烈外象冲合，宜借平稳节拍安稳照护与规律休养。`
          : isSenior
            ? `当日东方岁运为${easternEval.pillarLabel}（${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），当令后天八卦为「${baguaSpec.label}」，无剧烈外象冲合，宜借平稳节拍康养起居与悠然品茗。`
            : `当日东方岁运为${easternEval.pillarLabel}（${synthesisV35.baziDynamics.periodTenGods.liuyueStemGod}主事），当令后天八卦为「${baguaSpec.label}」，无剧烈外象冲合，宜借平稳节拍沉淀主线积累。`,
    },
    synthesisV35,
    lifeStage,
    minorSubStage,
  };
}
