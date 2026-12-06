import type {
  ClassicalSevenBodyId,
  SeasonalClimate,
  WuXing,
} from '../../types/cosmos.schema';

export type LifeFirePostureId =
  | 'surging_dual'
  | 'prism_edge'
  | 'serene_stream'
  | 'deep_ember'
  | 'velvet_edge'
  | 'tempered_balance';

export type HeavenlyStemCn = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';

export type WuXingPairRelation =
  | 'dominant_solo'
  | 'dom_generates_sec'
  | 'sec_generates_dom'
  | 'dom_controls_sec'
  | 'sec_controls_dom';

export interface LifeFirePostureMeta {
  suffix: string;
  formatTag: (flowPct: number, clashPct: number) => string;
}

export interface LifeFireNarrativeInput {
  dayMasterStem: string;
  dominant: WuXing;
  secondary: WuXing;
  weights: Record<WuXing, number>;
  flowScore: number;
  clashScore: number;
  harmonyCount: number;
  tensionCount: number;
  dominantPlanet: ClassicalSevenBodyId;
  isDayChart: boolean;
  seasonalClimate: SeasonalClimate;
  isHotDryAntiWood: boolean;
}

const WUXING_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
};

const WUXING_POETIC_PREFIX: Record<WuXing, string> = {
  wood: '青岚',
  fire: '炽曜',
  earth: '琥珀',
  metal: '素星',
  water: '沧溟',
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

/**
 * 6 energy postures calibrated against 120 real birth charts' empirical quartiles
 * (flow median ~0.634, clash median ~0.529) so users spread evenly across all 6 types.
 * Every tag stays <= 18 chars to fit cleanly inside the 9:16 Share Poster capsule.
 */
export const LIFEFIRE_POSTURE_META: Readonly<Record<LifeFirePostureId, LifeFirePostureMeta>> = {
  surging_dual: {
    suffix: '激荡双潮',
    formatTag: (flowPct, clashPct) => `流通 ${flowPct}% · 张力 ${clashPct}%`,
  },
  prism_edge: {
    suffix: '破壁星棱',
    formatTag: (_flowPct, clashPct) => `张力 ${clashPct}% · 破壁锋芒型`,
  },
  serene_stream: {
    suffix: '舒卷清流',
    formatTag: (flowPct) => `流通 ${flowPct}% · 舒展通达型`,
  },
  deep_ember: {
    suffix: '静水深潜',
    formatTag: (flowPct) => `流通 ${flowPct}% · 静潜蓄势型`,
  },
  velvet_edge: {
    suffix: '柔中带锋',
    formatTag: (flowPct) => `流通 ${flowPct}% · 柔中带锋型`,
  },
  tempered_balance: {
    suffix: '锋中藏润',
    formatTag: (flowPct, clashPct) => `流通 ${flowPct}% · 张力 ${clashPct}%`,
  },
};

export function classifyLifeFirePosture(flowScore: number, clashScore: number): LifeFirePostureId {
  if (flowScore >= 0.66 && clashScore >= 0.58) return 'surging_dual';
  if (clashScore >= 0.58 && clashScore >= flowScore - 0.04) return 'prism_edge';
  if (flowScore >= 0.66 && clashScore < 0.48) return 'serene_stream';
  if (flowScore < 0.6 && clashScore < 0.48) return 'deep_ember';
  if (flowScore >= clashScore + 0.14) return 'velvet_edge';
  return 'tempered_balance';
}

export function classifyWuXingPairRelation(
  dominant: WuXing,
  secondary: WuXing,
  weights: Record<WuXing, number>,
): WuXingPairRelation {
  const domPct = weights[dominant] ?? 0;
  const secPct = weights[secondary] ?? 0;
  if (domPct >= 48 && domPct - secPct >= 24) {
    return 'dominant_solo';
  }
  if (GENERATES[dominant] === secondary) return 'dom_generates_sec';
  if (GENERATES[secondary] === dominant) return 'sec_generates_dom';
  if (CONTROLS[dominant] === secondary) return 'dom_controls_sec';
  return 'sec_controls_dom';
}

/**
 * 60 handcrafted "Half Eastern Poetic Imagery + Half Candid Personality Punchline" openings.
 * Every line is strictly 36–54 Chinese chars with ZERO internal periods, so it works verbatim
 * as the 2-line quote on the 9:16 Share Poster without truncation, age bias, or privacy leaks.
 */
export const DAY_MASTER_POSTURE_OPENINGS: Readonly<
  Record<HeavenlyStemCn, Readonly<Record<LifeFirePostureId, string>>>
> = {
  甲: {
    surging_dual:
      '甲木如雷雨劲松，骨子里爱闯大局又扛得住风浪，越是高能博弈的场面越能逼出你的决断力',
    prism_edge:
      '甲木似破岩苍松，最不吃被条条框框按头安排那一套，越遇质疑设限越敢正面破壁开新路',
    serene_stream:
      '甲木若春山乔木，自带坦荡主见却不爱虚张声势，顺着认准的方向稳步扎根自然枝繁叶茂',
    deep_ember:
      '甲木像深林古柏，平时话不多也不爱凑热闹，但主意拿定后极能沉气死磕，越久越见分量',
    velvet_edge:
      '甲木如含露青枝，待人温厚讲情义，可一旦触到原则底线立刻挺直脊梁，绝不委屈自己迎合',
    tempered_balance:
      '甲木似风中修竹，懂得审时度势也守得住独立判断，该蓄力时沉稳不躁，该出手时干脆利落',
  },
  乙: {
    surging_dual:
      '乙木如穿云藤萝，看似身段柔软好说话，实则应变极快、在复杂变化里最擅长四两拨千斤',
    prism_edge:
      '乙木似绝壁兰蕙，外表清秀克制却藏着极强的韧劲与主见，逼到拐点往往比谁都敢果断翻篇',
    serene_stream:
      '乙木若沐风青蔓，天生懂体察人心与借势生长，不靠硬碰硬也能把零散资源悄然织成气候',
    deep_ember:
      '乙木像幽谷静兰，慢热且极其重视精神舒适区，习惯在安静观察里默默蓄能，从不盲目跟风',
    velvet_edge:
      '乙木如柔丝藏韧，表面随和体贴、极少与人正面呛声，内心却早就排好轻重缓急与边界底线',
    tempered_balance:
      '乙木似临水垂柳，既能顺着当下局势灵巧转弯，又始终牵着自己的主线，柔韧之中自有定盘星',
  },
  丙: {
    surging_dual:
      '丙火如长空烈曜，热忱与锋芒同时拉满，既能迅速点燃全场气氛，也能在高压节点带头冲锋',
    prism_edge:
      '丙火似破云炽阳，性子直爽藏不住敷衍与拐弯抹角，宁愿把话说透痛快破局，也不爱闷头内耗',
    serene_stream:
      '丙火若晴昼暖阳，自带朗润感染力与大局乐观，习惯用敞亮格局化解琐碎纠结，越大方越顺遂',
    deep_ember:
      '丙火像冬日炉火，不像表面看起来那么外放张扬，反而把最真挚的热度留给少数认准的人与事',
    velvet_edge:
      '丙火如温阳映霞，待人热诚爱照拂身边人，但心里其实亮堂得很，绝不会长久纵容无底线消耗',
    tempered_balance:
      '丙火似朝暮晴光，懂得何时发力亮剑、何时收锋留白，热情里有分寸，明朗中带着清醒克制',
  },
  丁: {
    surging_dual:
      '丁火如星炉淬焰，外表安静细腻、内心能量极密，越在需要精准洞察的变局里越能一针见血',
    prism_edge:
      '丁火似暗夜琉璃灯，直觉锋利得像自带探照灯，一眼看穿表象漏洞，容不得半点糊弄与敷衍',
    serene_stream:
      '丁火若长明烛火，专注力细水长流、善于打磨真正有质感的事物，低调沉稳却总能默默出彩',
    deep_ember:
      '丁火像深巷微灯，外表克制疏离、不爱轻易交底，但认准一件事便会静心燃到底，韧性惊人',
    velvet_edge:
      '丁火如暖灯映雪，言谈温和有礼、很懂顾及他人体面，可心里那把标尺极清，绝不随便迁就',
    tempered_balance:
      '丁火似炉中慢火，对外不争一时喧哗，对内持续校准火候，既守得住情绪清静，也抓得住关键战机',
  },
  戊: {
    surging_dual:
      '戊土如岳峙雷峰，承压底盘厚得惊人，别人慌乱摇摆的激流时刻，反而最显你稳住全局的魄力',
    prism_edge:
      '戊土似玄岩峭壁，平时不爱计较细枝末节，一旦被越界施压就硬气到底，认定的事十头牛也拉不回',
    serene_stream:
      '戊土若晴峦厚土，天生自带令人安心的笃定气场，不急功近利，靠踏实信用与长期积累稳稳托底',
    deep_ember:
      '戊土像沉岳静山，慢热稳重、讨厌虚浮催促，习惯把万事在心里盘透再落子，出手便少有回头路',
    velvet_edge:
      '戊土如温玉覆岩，看着厚道包容、很能体谅他人难处，实则内心自有不可动摇的边界与主心骨',
    tempered_balance:
      '戊土似高原沃石，既有容得下变数的宽厚气量，也有必要时果断止损的硬朗手腕，稳重而不死板',
  },
  己: {
    surging_dual:
      '己土如细雨润田，看起来温和周全，实则思虑极密、统筹手腕极强，再繁杂的摊子都能被你理顺',
    prism_edge:
      '己土似瓷胚入窑，平时忍耐度极高、习惯先消化情绪，可一旦攒够失望就会冷静抽离，干脆得让人意外',
    serene_stream:
      '己土若春野沃土，天生擅长照料细节与温和滋养，不争一时锋芒，却总能把寻常日子经营出丰厚底气',
    deep_ember:
      '己土像暮色良田，不爱抢风头也不急着表态，所有分寸与脉络都在心里默默记账，关键时刻最靠得住',
    velvet_edge:
      '己土如素锦藏针，表面随和好商量、极少让人下不来台，实则心里门清，对真正看重的事绝不退让',
    tempered_balance:
      '己土似平畴细壤，进能细腻落地、退能安静自守，习惯把大目标拆成稳妥步伐，慢一拍反而最省弯路',
  },
  庚: {
    surging_dual:
      '庚金如疾风淬刃，思路干脆利落、自带强悍执行欲，越是复杂硬仗越能磨出你快刀斩乱麻的锋芒',
    prism_edge:
      '庚金似寒霜玄铁，天生看重黑白分明与真实效率，最厌烦拖泥带水，遇阻宁可正面劈开也不愿将就',
    serene_stream:
      '庚金若清秋朗月，既有果决魄力又重情义担当，行事磊落不绕弯，越是清爽坦荡的关系越让你舒展',
    deep_ember:
      '庚金像匣中青锋，平时收敛锋芒、不喜无谓争辩，习惯在沉静观察里蓄力，非到关键节点不轻出鞘',
    velvet_edge:
      '庚金如玉鞘藏锋，外在分寸礼貌、待人重诺讲义气，骨子里却极有主见与骨气，谁也别想轻易拿捏',
    tempered_balance:
      '庚金似百炼精钢，既有打破僵局的硬朗手腕，也懂得收锋护盘的长期主义，刚中带韧、越磨越亮',
  },
  辛: {
    surging_dual:
      '辛金如星辉琢玉，审美敏锐且自尊心极强，在高频历练中越打磨越透亮，从不满足于粗糙凑合的答案',
    prism_edge:
      '辛金似冰棱清刃，看起来精致克制、实则洞若观火，对低质敷衍零容忍，关键时刻辞锋犀利直击要害',
    serene_stream:
      '辛金若澄溪白玉，自带清雅分寸与细腻品位，不爱粗暴竞争，靠精准判断与独特质感自然赢得认可',
    deep_ember:
      '辛金像暗匣明珠，极重内在秩序与精神留白，不爱迎合喧嚣潮流，总在安静沉淀里把标准越磨越高',
    velvet_edge:
      '辛金如霜下藏玉，表面清雅温和、待人留有体面，实则眼光挑剔、骨子里认准的标准绝不轻易让步',
    tempered_balance:
      '辛金似清露映银，既有追求极致的细腻挑剔，也懂得顺势松弛的自我保护，清冷之中藏着真挚温度',
  },
  壬: {
    surging_dual:
      '壬水如奔川入海，脑子转得比谁都快、既看重宏阔视野又耐不住一潭死水，风云起伏里最显游刃有余',
    prism_edge:
      '壬水似惊涛拍岸，思辨犀利且极度反感狭隘束缚，一旦看清旧格局见顶，往往敢第一个纵身跃向新航道',
    serene_stream:
      '壬水若秋江浩渺，心胸开阔、极善贯通不同圈层与观点，顺着大势借风行船，越不自我设限越自在',
    deep_ember:
      '壬水像深海潜流，表面波澜不惊、话不多说，脑海里却早已推演完好几步后手，沉静之下藏着大格局',
    velvet_edge:
      '壬水如清江绕岸，随和洒脱、跟谁都能聊得投机，可心里极清醒独立，绝不会为迎合他人丢掉自由',
    tempered_balance:
      '壬水似潮汐知时，既能放开手脚做大跨度探索，也能在浪头过高时及时收帆回撤，灵动之中自有章法',
  },
  癸: {
    surging_dual:
      '癸水如星雨穿林，感知力极敏锐、脑洞与共情同步在线，看似轻声细语，实则很擅长在变局里悄然破题',
    prism_edge:
      '癸水似寒泉击石，平时温和退让像没有脾气，实则直觉极准、心里有把冷眼标尺，看透后转身比谁都决绝',
    serene_stream:
      '癸水若晨露润叶，自带安静治愈的柔和气场，善于从细微处洞察机会与人心，润物无声却后劲绵长',
    deep_ember:
      '癸水像深井清泉，极其珍视独处与精神纯粹感，不爱耗在无意义社交里，越安静越能涌出清澈灵感',
    velvet_edge:
      '癸水如烟雨含清，待人细腻体贴、总能顾全周围感受，但内核极有主意，温柔表象下守着清醒边界',
    tempered_balance:
      '癸水似溪涧穿石，懂得借柔克刚也守得住内在定力，遇到阻力不盲目硬撞，绕开暗礁照样抵达彼岸',
  },
};

function formatWuXingRelationLead(
  relation: WuXingPairRelation,
  dominant: WuXing,
  secondary: WuXing,
  weights: Record<WuXing, number>,
): string {
  const domCn = WUXING_CN[dominant];
  const secCn = WUXING_CN[secondary];
  const domPct = (weights[dominant] ?? 0).toFixed(1);
  const secRaw = weights[secondary] ?? 0;
  const secPct = secRaw.toFixed(1);
  const hasVisibleSecondary = secRaw >= 0.1;

  if (relation === 'dominant_solo') {
    return hasVisibleSecondary
      ? `盘中${domCn}气独厚（${domPct}%），辅以${secCn}气（${secPct}%）疏通脉络`
      : `盘中${domCn}气纯粹集中（${domPct}%），能量主轴高度凝聚`;
  }
  if (!hasVisibleSecondary) {
    return `盘中以${domCn}气（${domPct}%）为核心主导，线条纯粹干脆`;
  }
  switch (relation) {
    case 'dom_generates_sec':
      return `以${domCn}（${domPct}%）生${secCn}（${secPct}%）的外发顺流为骨`;
    case 'sec_generates_dom':
      return `得${secCn}（${secPct}%）润${domCn}（${domPct}%）的暗中蓄养作底`;
    case 'dom_controls_sec':
      return `以${domCn}（${domPct}%）裁${secCn}（${secPct}%）的雕琢张力定调`;
    case 'sec_controls_dom':
      return `在${domCn}（${domPct}%）与${secCn}（${secPct}%）制衡交锋之间`;
  }
}

const PLANET_RHYTHM_CLAUSES: Readonly<
  Record<ClassicalSevenBodyId, { day: string; night: string }>
> = {
  Sun: {
    day: '昼生太阳领衔星阵，做事自带主见与鲜明存在感，认准方向就敢正面扛旗',
    night: '夜生太阳藏光于内，对外低调不爱炫耀，但内心骄傲且极其看重自我实现',
  },
  Moon: {
    day: '昼生月亮映照星阵，对人的情绪温度与场域变化极敏锐，既会共情也懂照顾周全',
    night: '夜生月亮领衔星阵，直觉雷达准得惊人，很多关键判断往往第一感觉就八九不离十',
  },
  Mercury: {
    day: '昼生水星领衔星阵，拆解问题快、表达直击重点，最擅长把混乱信息理成清亮逻辑',
    night: '夜生水星沉思见微，习惯先在心里把所有细节与漏洞推演一遍，不打无准备之仗',
  },
  Venus: {
    day: '昼生金星领衔星阵，自带审美洁癖与待人分寸，再务实的事也讲究体面与质感',
    night: '夜生金星内敛含韵，对默契与情绪价值极为敏感，宁缺毋滥、只深交真正同频的人',
  },
  Mars: {
    day: '昼生火星领衔星阵，行动果决不拖泥带水，遇到卡点宁愿快刀试错也不愿原地空转',
    night: '夜生火星暗蓄爆发力，平时不动声色、耐力极长，一旦锁定目标便能瞬间提速攻坚',
  },
  Jupiter: {
    day: '昼生木星领衔星阵，天然偏爱更宽的视野与长期可能，不愿被眼前蝇头琐事困住脚步',
    night: '夜生木星重内在丰盈，在反复阅读、思考与跨界沉淀里越走越笃定，后劲十足',
  },
  Saturn: {
    day: '昼生土星领衔星阵，极看重承诺兑现与长期复利，做决定前习惯反复核对而不轻易跟风',
    night: '夜生土星自带冷静自律与抗压骨气，越是慢工出细活的长期赛道越能跑出护城河',
  },
};

function buildAspectCadenceSuffix(
  postureId: LifeFirePostureId,
  harmonyCount: number,
  tensionCount: number,
): string {
  if (postureId === 'prism_edge' || postureId === 'surging_dual') {
    return tensionCount > 0 ? `（${tensionCount} 组张力相位激发破局锐度）` : '';
  }
  if (postureId === 'serene_stream' || postureId === 'velvet_edge') {
    return harmonyCount > 0 ? `（${harmonyCount} 组柔和相位托稳舒展节拍）` : '';
  }
  return harmonyCount > 0 || tensionCount > 0
    ? `（星阵 ${harmonyCount} 柔和 · ${tensionCount} 张力交织平衡）`
    : '';
}

const CLIMATE_CLOSING_COPY: Readonly<Record<SeasonalClimate | 'hot_dry_anti_wood', string>> = {
  hot_dry_anti_wood:
    '盛夏火土偏炽，你的最佳状态不靠硬逼提速，而在懂得留白降温、以清润松弛稳住分寸。',
  hot_dry:
    '火土偏暖偏燥，遇事给自己留半拍冷静缓冲，沉住气做减法时判断力反而最准。',
  cold_wet:
    '格局底色清寒微润，靠近明朗的人与热气腾腾的行动，最容易把内在潜力真正点亮。',
  cold_dry:
    '清冽冷峻之中自带清醒定力，适度松开紧绷感、允许感性自然流动，整体气场会更舒展。',
  warm_damp:
    '温润舒朗的底盘让你很会照顾氛围，守好清晰边界与核心节拍，就能把好感化作长久底气。',
  mild_balanced:
    '寒暖中和、收放自如，不靠极端情绪驱动，按自己的长期节拍稳步推进就是最强优势。',
};

function normalizeStem(rawStem: string): HeavenlyStemCn {
  if (rawStem in DAY_MASTER_POSTURE_OPENINGS) {
    return rawStem as HeavenlyStemCn;
  }
  return '甲';
}

export function composeLifeFireNarrative(params: LifeFireNarrativeInput): {
  title: string;
  temperamentTag: string;
  poeticDescription: string;
  postureId: LifeFirePostureId;
} {
  const {
    dayMasterStem,
    dominant,
    secondary,
    weights,
    flowScore,
    clashScore,
    harmonyCount,
    tensionCount,
    dominantPlanet,
    isDayChart,
    seasonalClimate,
    isHotDryAntiWood,
  } = params;

  const postureId = classifyLifeFirePosture(flowScore, clashScore);
  const postureMeta = LIFEFIRE_POSTURE_META[postureId];
  const flowPct = Math.round(flowScore * 100);
  const clashPct = Math.round(clashScore * 100);

  const title = `${WUXING_POETIC_PREFIX[dominant]}${WUXING_POETIC_PREFIX[secondary]} · ${postureMeta.suffix}`;
  const temperamentTag = postureMeta.formatTag(flowPct, clashPct);

  // Sentence 1 (Handcrafted DayMaster × Posture, 36-54 chars, exact 9:16 Share Poster quote)
  const stemKey = normalizeStem(dayMasterStem);
  const sentence1 = `${DAY_MASTER_POSTURE_OPENINGS[stemKey][postureId]}。`;

  // Sentence 2 (WuXing pair relation + Dominant classical planet × Day/Night sect + Aspect cadence)
  const relation = classifyWuXingPairRelation(dominant, secondary, weights);
  const wxLead = formatWuXingRelationLead(relation, dominant, secondary, weights);
  const planetClause = isDayChart
    ? PLANET_RHYTHM_CLAUSES[dominantPlanet].day
    : PLANET_RHYTHM_CLAUSES[dominantPlanet].night;
  const aspectNote = buildAspectCadenceSuffix(postureId, harmonyCount, tensionCount);
  const sentence2 = `${wxLead}，${planetClause}${aspectNote}。`;

  // Sentence 3 (Seasonal climate balance aesthetic closing)
  const climateKey: SeasonalClimate | 'hot_dry_anti_wood' = isHotDryAntiWood
    ? 'hot_dry_anti_wood'
    : seasonalClimate;
  const sentence3 = CLIMATE_CLOSING_COPY[climateKey];

  return {
    title,
    temperamentTag,
    poeticDescription: `${sentence1}${sentence2}${sentence3}`,
    postureId,
  };
}
