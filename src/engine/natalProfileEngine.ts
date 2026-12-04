import type {
  BalanceNeedProfile,
  BaZiChart,
  BaZiLifeStage,
  BaZiTenGod,
  ClassicalSevenBodyId,
  DayMasterStrength,
  DignityStatus,
  FivePlanetId,
  MetaphysicsFusionPayload,
  NatalDimensionId,
  NatalEnergyDimensionV4,
  NatalIdentityCardV4,
  PersonalNatalProfileV4,
  PhysicalAstroPayload,
  PlanetResonanceProfile,
  QiZhengEntry,
  SeasonalClimate,
  WesternElement,
  WuXing,
  ZiWeiChartV35,
  ZiWeiPalaceName,
  ZiWeiPalaceV35,
} from '../../types/cosmos.schema';
import { deriveBranchMainTenGod, deriveLifeStage, deriveTenGod } from './baziDynamicsEngine';
import { computePersonalKua } from './xuankongEngine';
import { computeZiWeiChart } from './ziweiEngine';

const WUXING_CN: Record<WuXing, string> = {
  wood: '木',
  fire: '火',
  earth: '土',
  metal: '金',
  water: '水',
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

const STRENGTH_CN: Record<DayMasterStrength, string> = {
  very_weak: '身极柔（宜借力托底）',
  weak: '身偏柔（宜蓄能借势）',
  balanced: '身中和（进退有度）',
  strong: '身偏旺（耐压能担事）',
  very_strong: '身极旺（自主气场强）',
};

const CLIMATE_CN: Record<SeasonalClimate, string> = {
  cold_wet: '冬寒偏湿',
  cold_dry: '清寒偏燥',
  warm_damp: '温润偏湿',
  hot_dry: '盛夏炎燥',
  mild_balanced: '气候中和',
};

const RECOVERY_ENV_BY_WUXING: Record<WuXing, string> = {
  water: '临水散步、深度睡眠、冥想独处与降温留白',
  metal: '整理空间秩序、断舍离清清单、利落收尾与安静专注',
  earth: '规律饮食起居、户外接地步行、陶艺手作与稳定作息',
  wood: '晨间舒展拉伸、亲近林荫绿意、阅读写作与温和微运动',
  fire: '日光户外活动、热身出汗、与同频好友畅聊及创意表达',
};

const MOON_RECHARGE_BY_WEST_EL: Record<WesternElement, string> = {
  fire: '借运动出汗、坦诚表达或切换新鲜场景迅速释放压力',
  earth: '靠规律作息、整理居家秩序与可触摸的确定感稳住心神',
  air: '通过书写复盘、深度对话或抽离视角把情绪理成逻辑',
  water: '需要高质量独处、音乐、临水静养与充足睡眠完成深层复位',
};

const ZODIAC_SHORT_CN: Record<string, string> = {
  白羊座: '白羊',
  金牛座: '金牛',
  双子座: '双子',
  巨蟹座: '巨蟹',
  狮子座: '狮子',
  处女座: '处女',
  天秤座: '天秤',
  天蝎座: '天蝎',
  射手座: '射手',
  摩羯座: '摩羯',
  水瓶座: '水瓶',
  双鱼座: '双鱼',
};

const SIX_HARMONIES = new Set<string>([
  '子丑', '丑子', '寅亥', '亥寅', '卯戌', '戌卯',
  '辰酉', '酉辰', '巳申', '申巳', '午未', '未午',
]);

const SIX_CLASHES = new Set<string>([
  '子午', '午子', '丑未', '未丑', '寅申', '申寅',
  '卯酉', '酉卯', '辰戌', '戌辰', '巳亥', '亥巳',
]);

const DIGNITY_BONUS: Record<DignityStatus, number> = {
  domicile: 10,
  exaltation: 8,
  peregrine: 0,
  detriment: -4,
  fall: -5,
};

const STRONG_LIFE_STAGES = new Set<BaZiLifeStage>(['长生', '冠带', '临官', '帝旺', '养']);
const REST_LIFE_STAGES = new Set<BaZiLifeStage>(['衰', '病', '死', '墓', '绝']);

const ZIWEI_STAR_TRAIT: Record<string, { talent: string; style: string }> = {
  紫微: { talent: '统筹定调与大局掌控', style: '自带中枢气场，擅长拍板定方向与整合高阶资源' },
  天机: { talent: '策略推演与机变策划', style: '思维敏捷多维，善于在复杂变量里拆解出巧路' },
  太阳: { talent: '公开表达与点燃凝聚', style: '自带光明感召力，擅长站在台前扛旗、传播影响与带动团队' },
  武曲: { talent: '实干执行与财务精算', style: '务实果决重结果，对数字、资产沉淀与硬交付有天然准星' },
  天同: { talent: '共情审美与柔性协调', style: '亲和温润懂人心，擅长在舒服的氛围里化解摩擦、孵化创意' },
  廉贞: { talent: '精准风控与高敏破局', style: '审美与原则兼备，既能把关公关细节又敢在关键处强势破冰' },
  天府: { talent: '稳盘蓄财与系统守成', style: '沉稳包容有底气，擅长把既有成果做厚、做成长期护城河' },
  太阴: { talent: '细腻洞察与深耕积累', style: '感受力极强且耐得住静心沉淀，擅长美学、内容、研究与复利蓄水' },
  贪狼: { talent: '跨界链接与多才开拓', style: '好奇心与人脉势能旺盛，善于把不同圈层和技能跨界变现' },
  巨门: { talent: '深度剖析与专业说服', style: '擅长抽丝剥茧追问本质，靠口才、研究、咨询与专业壁垒立身' },
  天相: { talent: '辅佐协调与品牌口碑', style: '讲究分寸与体面平衡，是极佳的桥梁型管理者与核心拍档' },
  天梁: { talent: '经验护航与顾问解难', style: '自带稳重长者气与原则底线，擅长复盘排雷、教学辅导与风控顾问' },
  七杀: { talent: '单点攻坚与破旧立新', style: '独立果敢不畏硬仗，越是开荒期或转折期越能激发高燃执行力' },
  破军: { talent: '先锋重塑与打破常规', style: '不甘平庸敢于推倒重来，适合从 0 到 1 开拓新赛道与迭代旧模式' },
};

function clampScore(v: number): number {
  return Math.max(42, Math.min(96, Math.round(v)));
}

function tierOf(score: number): NatalEnergyDimensionV4['tierLabel'] {
  if (score >= 78) return '原生高能长板';
  if (score >= 62) return '稳健均衡底盘';
  return '敏锐蓄能区';
}

function shortSign(zodiacCn: string): string {
  return ZODIAC_SHORT_CN[zodiacCn] ?? zodiacCn.replace(/座$/, '');
}

function getZiWeiPalace(chart: ZiWeiChartV35, name: ZiWeiPalaceName): ZiWeiPalaceV35 | undefined {
  return chart.palaces.find((p) => p.name === name);
}

function starsLabel(palace?: ZiWeiPalaceV35): string {
  if (!palace) return '借对宫气机';
  const maj = palace.majorStars.filter((s) => s !== '空宫（借对宫）');
  return maj.length > 0 ? maj.join('·') : '空宫（灵动借势）';
}

function hasAnyStar(palace: ZiWeiPalaceV35 | undefined, stars: readonly string[]): boolean {
  if (!palace) return false;
  return [...palace.majorStars, ...palace.assistantStars].some((s) => stars.includes(s));
}

function getQiZheng(layer2: MetaphysicsFusionPayload, body: ClassicalSevenBodyId): QiZhengEntry | undefined {
  return layer2.wheelAlignment.sevenGovernorsAndFourRemainders.qizheng.find((q) => q.body === body);
}

function getResonanceWeight(
  profiles: Record<FivePlanetId, PlanetResonanceProfile>,
  planet: FivePlanetId,
): number {
  return profiles[planet]?.resonanceWeight ?? 1.0;
}

function countBodiesInHouses(layer2: MetaphysicsFusionPayload, houses: readonly number[]): number {
  let count = 0;
  for (const h of layer2.wheelAlignment.wholeSignHouses) {
    if (houses.includes(h.houseNumber)) {
      count += h.bodiesInHouse.length;
    }
  }
  return count;
}

function collectNatalTenGods(bazi: BaZiChart): Record<BaZiTenGod, number> {
  const counts: Record<BaZiTenGod, number> = {
    比肩: 0,
    劫财: 0,
    食神: 0,
    伤官: 0,
    偏财: 0,
    正财: 0,
    七杀: 0,
    正官: 0,
    偏印: 0,
    正印: 0,
  };
  const dm = bazi.dayMaster.stem;
  const pillars = [bazi.pillars.year, bazi.pillars.month, bazi.pillars.day, bazi.pillars.hour];
  for (let i = 0; i < pillars.length; i += 1) {
    const p = pillars[i]!;
    if (i !== 2) {
      // Non-day stems carry strong visible Ten God weight
      counts[deriveTenGod(dm, p.stem)] += 1.2;
    }
    const branchMain = deriveBranchMainTenGod(dm, p.branch);
    counts[branchMain] += i === 1 ? 1.5 : 1.0;
  }
  return counts;
}

function buildFavorableCue(balanceNeed: BalanceNeedProfile): string {
  const favCn = balanceNeed.favorableElements.map((e) => WUXING_CN[e]).join('、');
  return favCn ? `喜${favCn}调候` : '以平和节律为上';
}

function buildRecoveryAction(balanceNeed: BalanceNeedProfile): string {
  const topFav = balanceNeed.favorableElements[0] ?? 'water';
  return RECOVERY_ENV_BY_WUXING[topFav];
}

/**
 * Pure Layer-3 deterministic engine computing Act 2's 8-Dimension Personal Natal Basic Profile
 * (本命基本盘 · 财富 / 身体 / 情感 / 逻辑思维 / 核心天赋 / 事业格局 / 贵人社交 / 抗压回血)
 * strictly from certified Layer 1 + Layer 2 + ZiWei + Personal Kua structures.
 */
export function computePersonalNatalProfileV4(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  existingZiWei?: ZiWeiChartV35,
): PersonalNatalProfileV4 {
  const { bazi, quantification, resonanceProfiles, balanceNeed, wheelAlignment } = layer2;
  const ziwei = existingZiWei ?? computeZiWeiChart(layer1.time, layer1.input.ziHourSect ?? 2);
  const kua = computePersonalKua(layer1.input.year, layer1.input.gender);

  const dmStem = bazi.dayMaster.stem;
  const dmEl = bazi.dayMaster.element;
  const dmElCn = WUXING_CN[dmEl];
  const monthMainGod = deriveBranchMainTenGod(dmStem, bazi.pillars.month.branch);
  const dayBranchGod = deriveBranchMainTenGod(dmStem, bazi.pillars.day.branch);
  const dayLifeStage = deriveLifeStage(dmStem, bazi.pillars.day.branch);
  const monthLifeStage = deriveLifeStage(dmStem, bazi.pillars.month.branch);
  const tenGods = collectNatalTenGods(bazi);
  const pct = quantification.normalizedPercentages;

  // Element roles relative to Day Master
  const outputEl = GENERATES[dmEl]; // 食伤
  const wealthEl = CONTROLS[dmEl]; // 财星
  const careerEl = (Object.keys(CONTROLS) as WuXing[]).find((k) => CONTROLS[k] === dmEl) ?? 'metal'; // 官杀
  const resourceEl = (Object.keys(GENERATES) as WuXing[]).find((k) => GENERATES[k] === dmEl) ?? 'earth'; // 印星

  const sunQ = getQiZheng(layer2, 'Sun');
  const moonQ = getQiZheng(layer2, 'Moon');
  const mercQ = getQiZheng(layer2, 'Mercury');
  const venusQ = getQiZheng(layer2, 'Venus');
  const marsQ = getQiZheng(layer2, 'Mars');
  const jupQ = getQiZheng(layer2, 'Jupiter');
  const satQ = getQiZheng(layer2, 'Saturn');
  const ascHouse = wheelAlignment.wholeSignHouses[0];
  const moonHouseObj = wheelAlignment.wholeSignHouses.find((h) => h.houseNumber === moonQ?.houseNumber);
  const moonWestEl: WesternElement = moonHouseObj?.westernElement ?? 'water';

  // Natal branch harmonies & clashes for interpersonal / emotional calibration
  const natalBranches = [
    bazi.pillars.year.branch,
    bazi.pillars.month.branch,
    bazi.pillars.day.branch,
    bazi.pillars.hour.branch,
  ];
  let harmonyCount = 0;
  let dayClashCount = 0;
  for (let i = 0; i < natalBranches.length; i += 1) {
    for (let j = i + 1; j < natalBranches.length; j += 1) {
      const pair = `${natalBranches[i]}${natalBranches[j]}`;
      if (SIX_HARMONIES.has(pair)) harmonyCount += 1;
      if (SIX_CLASHES.has(pair) && (i === 2 || j === 2)) dayClashCount += 1;
    }
  }

  // ZiWei palaces
  const zwMing = getZiWeiPalace(ziwei, '命宫');
  const zwWealth = getZiWeiPalace(ziwei, '财帛');
  const zwHealth = getZiWeiPalace(ziwei, '疾厄');
  const zwSpouse = getZiWeiPalace(ziwei, '夫妻');
  const zwCareer = getZiWeiPalace(ziwei, '官禄');
  const zwFriends = getZiWeiPalace(ziwei, '交友');
  const zwTravel = getZiWeiPalace(ziwei, '迁移');
  const zwFortune = getZiWeiPalace(ziwei, '福德');

  const topResonance = (Object.values(resonanceProfiles) as PlanetResonanceProfile[]).sort(
    (a, b) => b.resonanceWeight - a.resonanceWeight,
  )[0]!;
  const planetCnMap: Record<PlanetResonanceProfile['planet'], string> = {
    Jupiter: '木星',
    Mars: '火星',
    Saturn: '土星',
    Venus: '金星',
    Mercury: '水星',
  };

  // ============================================================================
  // 1. 财富能量 (wealth)
  // ============================================================================
  const wealthPct = pct[wealthEl];
  const outputPct = pct[outputEl];
  const hasWealthStar = tenGods.正财 + tenGods.偏财;
  const wealthFav = balanceNeed.favorableElements.includes(wealthEl);
  const strongCarry =
    balanceNeed.dayMasterStrength === 'strong' ||
    balanceNeed.dayMasterStrength === 'very_strong' ||
    balanceNeed.dayMasterStrength === 'balanced';
  const zwWealthStrong = hasAnyStar(zwWealth, ['武曲', '天府', '太阴', '紫微', '天相', '太阳']);
  const zwWealthLuQuan = zwWealth?.natalSiHua.some((t) => t === '化禄' || t === '化权') ?? false;
  const zwWealthJi = zwWealth?.natalSiHua.includes('化忌') ?? false;
  const h28Bodies = countBodiesInHouses(layer2, [2, 8]);
  const wealthScore = clampScore(
    55 +
      Math.min(16, wealthPct * 0.45 + hasWealthStar * 2.8) +
      (strongCarry ? 6 : -2) +
      (wealthFav ? 5 : 0) +
      (zwWealthStrong ? 8 : 2) +
      (zwWealthLuQuan ? 6 : 0) -
      (zwWealthJi ? 4 : 0) +
      (getResonanceWeight(resonanceProfiles, 'Venus') - 1) * 7 +
      (getResonanceWeight(resonanceProfiles, 'Jupiter') - 1) * 6 +
      Math.min(6, h28Bodies * 2.5),
  );

  let wealthArchetype: string;
  let wealthReadout: string;
  if (tenGods.偏财 > tenGods.正财 && tenGods.偏财 >= 1) {
    wealthArchetype = '机会敏锐 · 跨界变现';
    wealthReadout = `命局偏财有气且${strongCarry ? '日主能担财' : '宜借团队与专业放大承接'}，紫微财帛宫坐「${starsLabel(zwWealth)}」，对商业风口、副业延展与资源整合的嗅觉突出。`;
  } else if (tenGods.正财 >= 1) {
    wealthArchetype = '稳健复利 · 颗粒归仓';
    wealthReadout = `正财稳立且财帛宫坐「${starsLabel(zwWealth)}」，属于越深耕专业越容易积累厚实底仓的类型，重信用、重长期现金流复利。`;
  } else if (outputPct >= 18) {
    wealthArchetype = '作品生财 · 技能变现';
    wealthReadout = `八字食伤流转生财、财帛宫见「${starsLabel(zwWealth)}」，你的财富最容易从“独特专业作品、内容IP与解决难题的能力”中长出来。`;
  } else {
    wealthArchetype = '口碑借势 · 稳中聚财';
    wealthReadout = `财帛宫坐「${starsLabel(zwWealth)}」，财富路径偏向“借平台口碑、稀缺专业度或核心搭档协同”稳步换酬，忌追逐短期投机噪音。`;
  }
  const wealthDim: NatalEnergyDimensionV4 = {
    id: 'wealth',
    titleCn: '财富能量',
    icon: '◈',
    score: wealthScore,
    tierLabel: tierOf(wealthScore),
    accentHex: '#d8b26a',
    styleArchetype: wealthArchetype,
    oneLineReadout: wealthReadout,
    classicalAnchors: [
      `八字·财星(${WUXING_CN[wealthEl]})${wealthPct.toFixed(0)}%`,
      `紫微·财帛${starsLabel(zwWealth)}`,
      `星盘·金星${venusQ?.houseNumber ?? 2}宫/木星${jupQ?.houseNumber ?? 2}宫`,
    ],
    leverageAdvice:
      tenGods.偏财 > tenGods.正财
        ? '把灵光一闪的商机先做成小规模可验证的收费闭环，同时设一个只进不出的核心蓄水池账户留住盈利。'
        : '围绕 1–2 项可复制的高溢价核心技能持续叠代报价与作品集，用复利与口碑拉高单位时间产出。',
    blindspotWatch:
      '警惕在情绪高涨或人情压力下仓促做大额承诺；大笔资金与合作分润务必以清晰合同与现金流表为准，切勿凭感觉拍板。',
  };

  // ============================================================================
  // 2. 身体能量 (vitality — strictly rhythm & stamina awareness, ZERO medical diagnosis)
  // ============================================================================
  const maxElPct = Math.max(pct.wood, pct.fire, pct.earth, pct.metal, pct.water);
  const balanceBonus = maxElPct <= 30 ? 9 : maxElPct <= 38 ? 4 : -4;
  const climateBonus = balanceNeed.seasonalClimate === 'mild_balanced' ? 8 : 0;
  const stageBonus =
    (STRONG_LIFE_STAGES.has(dayLifeStage) ? 6 : REST_LIFE_STAGES.has(dayLifeStage) ? -3 : 2) +
    (STRONG_LIFE_STAGES.has(monthLifeStage) ? 4 : 0);
  const sunDignity = sunQ ? DIGNITY_BONUS[sunQ.dignity] : 0;
  const marsDignity = marsQ ? DIGNITY_BONUS[marsQ.dignity] : 0;
  const zwHealthJi = zwHealth?.natalSiHua.includes('化忌') ?? false;
  const vitalityScore = clampScore(
    63 +
      balanceBonus +
      climateBonus +
      stageBonus +
      (balanceNeed.dayMasterStrength === 'balanced' || balanceNeed.dayMasterStrength === 'strong' ? 6 : -3) +
      (sunDignity + marsDignity) * 0.45 +
      (layer1.geocentric.Sun.isAboveHorizon ? 3 : 0) -
      (zwHealthJi ? 5 : 0),
  );
  const climateLabel = CLIMATE_CN[balanceNeed.seasonalClimate];
  const vitalityArchetype =
    vitalityScore >= 76
      ? '底盘扎实 · 续航耐打'
      : balanceNeed.seasonalClimate === 'hot_dry'
        ? '高燃快转 · 忌燥过载'
        : balanceNeed.seasonalClimate === 'cold_wet' || balanceNeed.seasonalClimate === 'cold_dry'
          ? '慢热蓄力 · 重暖循环'
          : '敏锐节律 · 贵在留白';
  const vitalityDim: NatalEnergyDimensionV4 = {
    id: 'vitality',
    titleCn: '身体能量',
    icon: '❖',
    score: vitalityScore,
    tierLabel: tierOf(vitalityScore),
    accentHex: '#64bfa8',
    styleArchetype: vitalityArchetype,
    oneLineReadout: `本命呈现「${climateLabel}」底色、日坐十二长生「${dayLifeStage}」位，紫微疾厄宫见「${starsLabel(zwHealth)}」；${vitalityScore >= 74 ? '基础恢复力与体能韧性良好，但连轴转仍会隐性透支。' : '体感对作息、睡眠与情绪波动较敏锐，规律节奏比硬扛冲刺更能释放能量。'}`,
    classicalAnchors: [
      `八字·${climateLabel}/${dayLifeStage}`,
      `紫微·疾厄${starsLabel(zwHealth)}`,
      `星盘·太阳${shortSign(sunQ?.zodiacCn ?? '白羊')}/火星${marsQ?.houseNumber ?? 1}宫`,
    ],
    leverageAdvice: `顺应「${buildFavorableCue(balanceNeed)}」调候方向，日常多用「${buildRecoveryAction(balanceNeed)}」给身体微调平衡，把高质量睡眠当作第一生产力。`,
    blindspotWatch:
      '本维度仅为传统节律与精力续航自查参考（非医疗评估）；最易失分的是“靠意志力透支熬夜”，精力见底前提前减档 20% 远胜事后补觉。',
  };

  // ============================================================================
  // 3. 情感能量 (emotion)
  // ============================================================================
  const zwSpouseWarm = hasAnyStar(zwSpouse, ['天同', '太阴', '天相', '天府', '太阳', '贪狼']);
  const zwSpouseIntensity = hasAnyStar(zwSpouse, ['七杀', '破军', '廉贞', '武曲']);
  const venusDig = venusQ ? DIGNITY_BONUS[venusQ.dignity] : 0;
  const moonDig = moonQ ? DIGNITY_BONUS[moonQ.dignity] : 0;
  const h57Bodies = countBodiesInHouses(layer2, [5, 7]);
  const emotionScore = clampScore(
    61 +
      harmonyCount * 5 -
      dayClashCount * 4 +
      (zwSpouseWarm ? 8 : zwSpouseIntensity ? 3 : 4) +
      (venusDig + moonDig) * 0.6 +
      Math.min(7, h57Bodies * 3) +
      (tenGods.食神 + tenGods.正印 >= 1.5 ? 4 : 0),
  );
  const emotionArchetype =
    moonWestEl === 'water'
      ? '深情共鸣 · 重安全感'
      : moonWestEl === 'fire'
        ? '坦诚炙热 · 重情绪同频'
        : moonWestEl === 'air'
          ? '灵魂对话 · 重空间默契'
          : '长情务实 · 重行动兑现';
  const emotionDim: NatalEnergyDimensionV4 = {
    id: 'emotion',
    titleCn: '情感能量',
    icon: '♡',
    score: emotionScore,
    tierLabel: tierOf(emotionScore),
    accentHex: '#df8aa0',
    styleArchetype: emotionArchetype,
    oneLineReadout: `月亮落「${moonQ?.zodiacCn ?? '巨蟹座'}」、日支夫妻宫藏「${dayBranchGod}」，紫微夫妻宫坐「${starsLabel(zwSpouse)}」；你在亲密关系里既看重真实陪伴，也需要被看见内心最真实的感受。`,
    classicalAnchors: [
      `八字·日支${bazi.pillars.day.branch}(${dayBranchGod})`,
      `紫微·夫妻${starsLabel(zwSpouse)}`,
      `星盘·月亮${shortSign(moonQ?.zodiacCn ?? '巨蟹')}/金星${shortSign(venusQ?.zodiacCn ?? '金牛')}`,
    ],
    leverageAdvice:
      moonWestEl === 'air' || moonWestEl === 'earth'
        ? '你擅长用稳定行动与清晰沟通建立信任，偶尔主动把心里的欣赏和在意直接说出口，会让亲密关系升温很快。'
        : '你的共情力与感染力极具温度，把“期待对方猜中”换成温和直白的表达需求，最容易收获深厚长久的默契。',
    blindspotWatch:
      dayClashCount > 0 || zwSpouseIntensity
        ? '亲密关系里容易因标准高或一时情绪上头而硬碰硬；分歧时先暂停 20 分钟降温，再就事论事复盘感受。'
        : '注意避免为了维持表面和谐而过度迁就、把委屈攒在心里；清晰的个人边界反而是好关系的保护伞。',
  };

  // ============================================================================
  // 4. 逻辑思维 (logic)
  // ============================================================================
  const resourcePct = pct[resourceEl];
  const mercDig = mercQ ? DIGNITY_BONUS[mercQ.dignity] : 0;
  const zwLogicStar = hasAnyStar(zwMing, ['天机', '巨门', '紫微', '天梁', '文昌', '文曲']) ||
    hasAnyStar(zwFortune, ['天机', '巨门', '文昌', '文曲']);
  const hasKeNatal = ziwei.natalSiHua.some((h) => h.type === '化科' && (h.natalPalace === '命宫' || h.natalPalace === '福德' || h.natalPalace === '官禄'));
  const h39Bodies = countBodiesInHouses(layer2, [3, 9]);
  const logicScore = clampScore(
    60 +
      Math.min(14, (tenGods.正印 + tenGods.偏印 + tenGods.伤官 + tenGods.食神) * 3.1) +
      (mercDig * 0.85) +
      (getResonanceWeight(resonanceProfiles, 'Mercury') - 1) * 9 +
      (zwLogicStar ? 8 : 2) +
      (hasKeNatal ? 5 : 0) +
      Math.min(6, h39Bodies * 2.5) +
      (mercQ?.isRetrograde ? 2 : 0), // Mercury Rx = deeper reflective revision
  );
  const logicArchetype =
    tenGods.偏印 >= tenGods.正印 && tenGods.偏印 >= 1
      ? '深潜洞察 · 破壁推演'
      : tenGods.伤官 + tenGods.食神 >= 2
        ? '敏锐重构 · 创意表达'
        : tenGods.正官 + tenGods.七杀 >= 2
          ? '框架决策 · 秩序拆解'
          : '条理沉淀 · 系统思考';
  const logicDim: NatalEnergyDimensionV4 = {
    id: 'logic',
    titleCn: '逻辑思维',
    icon: '⌘',
    score: logicScore,
    tierLabel: tierOf(logicScore),
    accentHex: '#7ab3e0',
    styleArchetype: logicArchetype,
    oneLineReadout: `水星落「${mercQ?.zodiacCn ?? '双子座'}」第 ${mercQ?.houseNumber ?? 3} 宫（${mercQ?.dignityCn ?? '游走'}${mercQ?.isRetrograde ? ' · 逆行深思' : ''}），配合八字「${monthMainGod}」与印食比例（印${resourcePct.toFixed(0)}%/食伤${outputPct.toFixed(0)}%），你倾向于先看透底层逻辑再下判断。`,
    classicalAnchors: [
      `八字·印${resourcePct.toFixed(0)}%/食伤${outputPct.toFixed(0)}%`,
      `紫微·命宫${starsLabel(zwMing)}`,
      `星盘·水星${shortSign(mercQ?.zodiacCn ?? '双子')}${mercQ?.houseNumber ?? 3}宫`,
    ],
    leverageAdvice:
      mercQ?.isRetrograde || tenGods.偏印 >= 1
        ? '极其适合需要深度复盘、冷门研究、模型搭建与长文写作的场景；动笔写框架能把脑海里的海量直觉瞬间变成降维优势。'
        : '善用结构化清单、思维导图与讲演输出，把你抓重点的速度优势转化为团队里的决策放大器。',
    blindspotWatch:
      '思考链路太密时容易陷入“想完所有极端情况才敢动”的分析瘫痪；复杂问题先跑一个 70 分最小试错版本，边跑边修最快。',
  };

  // ============================================================================
  // 5. 核心天赋 (talent)
  // ============================================================================
  const leadMingStar = ziwei.mingMajorStars.find((s) => ZIWEI_STAR_TRAIT[s]) ?? '紫微';
  const starTrait = ZIWEI_STAR_TRAIT[leadMingStar]!;
  const sortedElements = (Object.keys(pct) as WuXing[]).sort((a, b) => pct[b] - pct[a]);
  const peakEl = sortedElements[0]!;
  const talentScore = clampScore(
    68 +
      Math.min(12, (topResonance.resonanceWeight - 0.85) * 24) +
      (ziwei.mingMajorStars.length >= 2 ? 5 : 3) +
      (ziwei.natalSiHua.some((h) => h.natalPalace === '命宫' || h.natalPalace === ziwei.shenPalaceName) ? 6 : 2) +
      (pct[peakEl] >= 28 ? 4 : 2),
  );
  const talentDim: NatalEnergyDimensionV4 = {
    id: 'talent',
    titleCn: '核心天赋',
    icon: '✦',
    score: talentScore,
    tierLabel: tierOf(talentScore),
    accentHex: '#c8a6f0',
    styleArchetype: starTrait.talent,
    oneLineReadout: `紫微「${ziwei.mingMajorStars.join('·')}」守命（身宫落${ziwei.shenPalaceName}），叠加八字「月令${monthMainGod}格」与最强共振星体「${planetCnMap[topResonance.planet]}」：${starTrait.style}。`,
    classicalAnchors: [
      `八字·月令${monthMainGod}格`,
      `紫微·${ziwei.mingMajorStars.join('·')}守命`,
      `星盘·${planetCnMap[topResonance.planet]}共振${topResonance.resonanceWeight.toFixed(2)}×`,
    ],
    leverageAdvice: `把你的「${starTrait.talent}」长板放在高杠杆主线中反复打磨，优先做那些“别人觉得很累、你却能自然进入心流”的工作模块。`,
    blindspotWatch:
      '天赋太顺手的地方往往容易缺乏耐心带教他人或忽略基础流程；把自己的隐性直觉沉淀成可复用模板，影响半径能翻倍。',
  };

  // ============================================================================
  // 6. 事业格局 (career)
  // ============================================================================
  const careerPct = pct[careerEl];
  const zwCareerStrong = hasAnyStar(zwCareer, ['紫微', '太阳', '武曲', '天府', '七杀', '破军', '天相', '廉贞']);
  const zwCareerQuanKe = zwCareer?.natalSiHua.some((t) => t === '化权' || t === '化科' || t === '化禄') ?? false;
  const h110Bodies = countBodiesInHouses(layer2, [1, 10]);
  const satDig = satQ ? DIGNITY_BONUS[satQ.dignity] : 0;
  const careerScore = clampScore(
    59 +
      Math.min(13, (tenGods.正官 + tenGods.七杀) * 3.4 + careerPct * 0.28) +
      (zwCareerStrong ? 8 : 3) +
      (zwCareerQuanKe ? 6 : 0) +
      (satDig * 0.55) +
      (getResonanceWeight(resonanceProfiles, 'Saturn') - 1) * 6 +
      (getResonanceWeight(resonanceProfiles, 'Mars') - 1) * 5 +
      Math.min(7, h110Bodies * 2.5),
  );
  const careerArchetype =
    tenGods.七杀 > tenGods.正官 && tenGods.七杀 >= 1
      ? '开荒攻坚 · 独立操盘'
      : tenGods.正官 >= 1
        ? '秩序建构 · 稳步晋升'
        : tenGods.食神 + tenGods.伤官 >= 2
          ? '专家立身 · 品牌破圈'
          : '纵深沉淀 · 蓄势厚发';
  const careerDim: NatalEnergyDimensionV4 = {
    id: 'career',
    titleCn: '事业格局',
    icon: '▲',
    score: careerScore,
    tierLabel: tierOf(careerScore),
    accentHex: '#e39a54',
    styleArchetype: careerArchetype,
    oneLineReadout: `官禄宫坐「${starsLabel(zwCareer)}」，结合八字月柱「${bazi.pillars.month.ganZhi}（${monthMainGod}）」与土星落第 ${satQ?.houseNumber ?? 10} 宫，你的事业跃迁靠的是“拿得出的硬交付与长期口碑积累”。`,
    classicalAnchors: [
      `八字·月柱${bazi.pillars.month.ganZhi}(${monthMainGod})`,
      `紫微·官禄${starsLabel(zwCareer)}`,
      `星盘·土星${satQ?.houseNumber ?? 10}宫/火星${marsQ?.houseNumber ?? 1}宫`,
    ],
    leverageAdvice:
      tenGods.七杀 > tenGods.正官
        ? '适合承接明确结果导向的攻坚项目、独立负责业务线或专业咨询，越有自主决策权越容易打出漂亮战绩。'
        : '深耕具备长期复利和清晰晋升/专业壁垒的赛道，把阶段性战果定期可视化沉淀，让关键决策者看见你的可靠度。',
    blindspotWatch:
      '避免同时铺开超过 2 条互不协同的主线，也别把琐碎杂务当成成就感；每季度只死磕 1 项真正拉高身价的标志性交付。',
  };

  // ============================================================================
  // 7. 贵人社交 (social)
  // ============================================================================
  const hasFuBi = hasAnyStar(zwMing, ['左辅', '右弼']) || hasAnyStar(zwFriends, ['左辅', '右弼']) || hasAnyStar(zwTravel, ['左辅', '右弼']);
  const zwSocialActive = hasAnyStar(zwTravel, ['太阳', '贪狼', '天同', '天相', '太阴', '天府']);
  const h711Bodies = countBodiesInHouses(layer2, [7, 11]);
  const jupDig = jupQ ? DIGNITY_BONUS[jupQ.dignity] : 0;
  const socialScore = clampScore(
    58 +
      harmonyCount * 5 +
      (hasFuBi ? 7 : 0) +
      (zwSocialActive ? 7 : 3) +
      Math.min(10, (tenGods.正印 + tenGods.比肩 + tenGods.偏财) * 2.5) +
      (jupDig * 0.55) +
      Math.min(7, h711Bodies * 2.8),
  );
  const ascSignCn = ascHouse?.zodiacCn ?? '天蝎座';
  const socialArchetype =
    ascHouse?.westernElement === 'air' || ascHouse?.westernElement === 'fire'
      ? '破冰链接 · 广域聚能'
      : '深度筛选 · 贵人精交';
  const socialDim: NatalEnergyDimensionV4 = {
    id: 'social',
    titleCn: '贵人社交',
    icon: '◎',
    score: socialScore,
    tierLabel: tierOf(socialScore),
    accentHex: '#67c7c0',
    styleArchetype: socialArchetype,
    oneLineReadout: `上升星座「${ascSignCn}」定调对外气场，紫微迁移/交友宫见「${starsLabel(zwTravel)} / ${starsLabel(zwFriends)}」${hasFuBi ? '并得辅弼相助' : ''}；你的真实贵人往往来自同频深度协作与专业互认。`,
    classicalAnchors: [
      `八字·年柱${bazi.pillars.year.ganZhi}/${harmonyCount > 0 ? `${harmonyCount}组地支合` : '独立清气'}`,
      `紫微·迁移${starsLabel(zwTravel)}`,
      `星盘·上升${shortSign(ascSignCn)}/木星${jupQ?.houseNumber ?? 11}宫`,
    ],
    leverageAdvice:
      socialArchetype === '深度筛选 · 贵人精交'
        ? '不必强迫自己混无效大场，把精力集中在维护 5–8 位高信任度导师、核心拍档与同频挚友，一次深聊胜过百次泛交。'
        : '善用你天然的外放亲和力做信息枢纽与跨界连接者，定期把优质人脉互相引荐，口碑回流会带来意想不到的好机会。',
    blindspotWatch:
      '社交消耗往往源于“不好意思拒绝不匹配的人情”；合作前先对齐价值交换与边界，把好意留给真正互相成就的人。',
  };

  // ============================================================================
  // 8. 抗压回血 (resilience)
  // ============================================================================
  const zwFortuneCalm = hasAnyStar(zwFortune, ['天府', '天梁', '天同', '太阴', '紫微', '天相']);
  const h412Bodies = countBodiesInHouses(layer2, [4, 12]);
  const resilienceScore = clampScore(
    61 +
      balanceBonus +
      (zwFortuneCalm ? 8 : 3) +
      Math.min(11, (tenGods.正印 + tenGods.偏印) * 3.2) +
      (satDig * 0.45) +
      (dayLifeStage === '养' || dayLifeStage === '长生' || dayLifeStage === '墓' || dayLifeStage === '临官' ? 5 : 1) +
      Math.min(5, h412Bodies * 2.2),
  );
  const resilienceArchetype =
    tenGods.正印 + tenGods.偏印 >= 2
      ? '内观自愈 · 越稳越强'
      : balanceNeed.dayMasterStrength === 'strong' || balanceNeed.dayMasterStrength === 'very_strong'
        ? '硬核承压 · 事后慢卸'
        : '灵巧化压 · 借景回血';
  const resilienceDim: NatalEnergyDimensionV4 = {
    id: 'resilience',
    titleCn: '抗压回血',
    icon: '☽',
    score: resilienceScore,
    tierLabel: tierOf(resilienceScore),
    accentHex: '#8d9ce8',
    styleArchetype: resilienceArchetype,
    oneLineReadout: `紫微福德宫坐「${starsLabel(zwFortune)}」、月亮落「${moonQ?.zodiacCn ?? '巨蟹座'}」，压力来袭时你的内在稳压阀在于「${MOON_RECHARGE_BY_WEST_EL[moonWestEl]}」。`,
    classicalAnchors: [
      `八字·${buildFavorableCue(balanceNeed)}`,
      `紫微·福德${starsLabel(zwFortune)}`,
      `星盘·月亮${shortSign(moonQ?.zodiacCn ?? '巨蟹')}/土星${satQ?.houseNumber ?? 12}宫`,
    ],
    leverageAdvice: `定制你的专属回血清单：结合本命「${buildFavorableCue(balanceNeed)}」，感到疲惫时优先安排「${buildRecoveryAction(balanceNeed)}」，让神经系统真正落地重启。`,
    blindspotWatch:
      '最容易损耗心理电量的不是事件本身，而是“把未发生的事在脑内预演十遍”；焦虑升高时立刻把担忧写下并只挑 1 件可控小事去落地。',
  };

  const dimensions: NatalEnergyDimensionV4[] = [
    wealthDim,
    vitalityDim,
    emotionDim,
    logicDim,
    talentDim,
    careerDim,
    socialDim,
    resilienceDim,
  ];

  const sortedByScore = [...dimensions].sort((a, b) => b.score - a.score);
  const topStrengthIds: NatalDimensionId[] = [sortedByScore[0]!.id, sortedByScore[1]!.id];
  const growthFocusId: NatalDimensionId = sortedByScore[sortedByScore.length - 1]!.id;

  const top1 = sortedByScore[0]!;
  const top2 = sortedByScore[1]!;

  const identity: NatalIdentityCardV4 = {
    dayMasterLabel: `${dmStem}${dmElCn}日主 · 月令${monthMainGod}格`,
    strengthAndClimateLabel: `${STRENGTH_CN[balanceNeed.dayMasterStrength]} · ${climateLabel}（${buildFavorableCue(balanceNeed)}）`,
    ziweiCoreLabel: `${ziwei.mingMajorStars.join('·')}守命 · ${ziwei.bureauName} · 身宫在${ziwei.shenPalaceName}`,
    westernBigThreeLabel: `${shortSign(sunQ?.zodiacCn ?? '白羊')}日 · ${shortSign(moonQ?.zodiacCn ?? '巨蟹')}月 · ${shortSign(ascSignCn)}升`,
    personalKuaLabel: `${kua.kuaNumber} 命卦（${kua.group === 'east_four' ? '东四命' : '西四命'}）`,
    birthTrigramLabel: `${wheelAlignment.sunAlignment.solarTermCn} · ${wheelAlignment.sunAlignment.laterHeavenBagua}卦`,
    oneLineEssence: `你的本命基本盘以「${top1.titleCn}（${top1.styleArchetype}）」与「${top2.titleCn}（${top2.styleArchetype}）」为最强底牌，行事自带「${starTrait.talent}」特质；顺应「${buildFavorableCue(balanceNeed)}」调候节律最能把长板变现。`,
  };

  return {
    identity,
    dimensions,
    topStrengthIds,
    growthFocusId,
    tag: '[符号隐喻]',
    classicalRef:
      '合参《渊海子平》四柱十神与寒暖调候、《紫微斗数全书》本命十二宫、古典西洋整宫星盘与《八宅明镜》命卦（仅作自我觉察参考，非宿命论断或医疗/投资建议）',
  };
}
