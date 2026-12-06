// @ts-expect-error lunar-javascript does not ship TypeScript declarations
import { Solar as RawSolar } from 'lunar-javascript';
import type {
  RhythmLifeStageV47,
  TimeResolution,
  ZiHourSect,
  ZiWeiChartV35,
  ZiWeiPalaceName,
  ZiWeiPalaceV35,
  ZiWeiSiHuaHit,
  ZiWeiSiHuaType,
  ZiWeiTransitOverlayV35,
} from '../../types/cosmos.schema';

interface LunarLike {
  getYear(): number;
  getMonth(): number;
  getDay(): number;
  getMonthInChinese(): string;
  getDayInChinese(): string;
  getYearGan(): string;
  getYearZhi(): string;
  getTimeZhi(): string;
}

interface SolarStaticLike {
  fromYmdHms(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
  ): {
    nextDay(days: number): { getLunar(): LunarLike };
    getLunar(): LunarLike;
  };
}

const Solar = RawSolar as SolarStaticLike;

const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

const PALACE_NAMES_CCW: readonly ZiWeiPalaceName[] = [
  '命宫',
  '兄弟',
  '夫妻',
  '子女',
  '财帛',
  '疾厄',
  '迁移',
  '交友',
  '官禄',
  '田宅',
  '福德',
  '父母',
] as const;

const PALACE_DOMAIN_CN: Record<ZiWeiPalaceName, string> = {
  命宫: '自我定位、核心气质与主导步调',
  兄弟: '同辈协作、团队默契与流动现金',
  夫妻: '亲密伴侣、核心合作关系与互动默契',
  子女: '创意孵化、副业延展与子嗣晚辈',
  财帛: '现金流运作、变现路径与资源回报',
  疾厄: '身心负荷、精力续航与内在压力阀',
  迁移: '外部舞台、跨界出行与外界机遇',
  交友: '人脉圈层、客户合作与口碑联动',
  官禄: '事业推进、专业履历与主业担当',
  田宅: '居家环境、资产沉淀与后方大本营',
  福德: '精神内观、情绪滋养与深层价值感',
  父母: '长辈师长、制度契约与文书流程',
};

const NURTURING_PALACE_DOMAIN_CN: Record<ZiWeiPalaceName, string> = {
  命宫: '身心气质、安全感与自我节拍',
  兄弟: '手足同龄玩伴、日常互动与家庭照料',
  夫妻: '亲子依恋、亲近照护与情感呼应',
  子女: '好奇玩乐、感官启蒙与天真活力',
  财帛: '饮食营养、日常照料与生活滋养',
  疾厄: '睡眠质量、体能续航与身心舒缓',
  迁移: '户外见光、自然探索与环境适应',
  交友: '亲友关怀、长辈疼爱与温和社交',
  官禄: '成长节律、生活习惯与日常秩序',
  田宅: '居家环境、睡眠氛围与家庭港湾',
  福德: '情绪安宁、内心喜悦与睡眠踏实感',
  父母: '父母长辈照护、陪伴方式与家庭规矩',
};

/**
 * Classical 60-JiaZi NaYin WuXing Bureau (《紫微斗数全书》纳音定五行局).
 * 2=水二局, 3=木三局, 4=金四局, 5=土五局, 6=火六局
 */
const NAYIN_BUREAU_BY_PAIR: Readonly<Record<string, { num: 2 | 3 | 4 | 5 | 6; name: string }>> = {
  甲子: { num: 4, name: '金四局' },
  乙丑: { num: 4, name: '金四局' },
  丙寅: { num: 6, name: '火六局' },
  丁卯: { num: 6, name: '火六局' },
  戊辰: { num: 3, name: '木三局' },
  己巳: { num: 3, name: '木三局' },
  庚午: { num: 5, name: '土五局' },
  辛未: { num: 5, name: '土五局' },
  壬申: { num: 4, name: '金四局' },
  癸酉: { num: 4, name: '金四局' },
  甲戌: { num: 6, name: '火六局' },
  乙亥: { num: 6, name: '火六局' },
  丙子: { num: 2, name: '水二局' },
  丁丑: { num: 2, name: '水二局' },
  戊寅: { num: 5, name: '土五局' },
  己卯: { num: 5, name: '土五局' },
  庚辰: { num: 4, name: '金四局' },
  辛巳: { num: 4, name: '金四局' },
  壬午: { num: 3, name: '木三局' },
  癸未: { num: 3, name: '木三局' },
  甲申: { num: 2, name: '水二局' },
  乙酉: { num: 2, name: '水二局' },
  丙戌: { num: 5, name: '土五局' },
  丁亥: { num: 5, name: '土五局' },
  戊子: { num: 6, name: '火六局' },
  己丑: { num: 6, name: '火六局' },
  庚寅: { num: 3, name: '木三局' },
  辛卯: { num: 3, name: '木三局' },
  壬辰: { num: 2, name: '水二局' },
  癸巳: { num: 2, name: '水二局' },
  甲午: { num: 4, name: '金四局' },
  乙未: { num: 4, name: '金四局' },
  丙申: { num: 6, name: '火六局' },
  丁酉: { num: 6, name: '火六局' },
  戊戌: { num: 3, name: '木三局' },
  己亥: { num: 3, name: '木三局' },
  庚子: { num: 5, name: '土五局' },
  辛丑: { num: 5, name: '土五局' },
  壬寅: { num: 4, name: '金四局' },
  癸卯: { num: 4, name: '金四局' },
  甲辰: { num: 6, name: '火六局' },
  乙巳: { num: 6, name: '火六局' },
  丙午: { num: 2, name: '水二局' },
  丁未: { num: 2, name: '水二局' },
  戊申: { num: 5, name: '土五局' },
  己酉: { num: 5, name: '土五局' },
  庚戌: { num: 4, name: '金四局' },
  辛亥: { num: 4, name: '金四局' },
  壬子: { num: 3, name: '木三局' },
  癸丑: { num: 3, name: '木三局' },
  甲寅: { num: 2, name: '水二局' },
  乙卯: { num: 2, name: '水二局' },
  丙辰: { num: 5, name: '土五局' },
  丁巳: { num: 5, name: '土五局' },
  戊午: { num: 6, name: '火六局' },
  己未: { num: 6, name: '火六局' },
  庚申: { num: 3, name: '木三局' },
  辛酉: { num: 3, name: '木三局' },
  壬戌: { num: 2, name: '水二局' },
  癸亥: { num: 2, name: '水二局' },
};

/**
 * Standard 《紫微斗数全书》 Ten-Stem SiHua Table: [化禄, 化权, 化科, 化忌]
 */
const SIHUA_TABLE: Readonly<Record<string, readonly [string, string, string, string]>> = {
  甲: ['廉贞', '破军', '武曲', '太阳'],
  乙: ['天机', '天梁', '紫微', '太阴'],
  丙: ['天同', '天机', '文昌', '廉贞'],
  丁: ['太阴', '天同', '天机', '巨门'],
  戊: ['贪狼', '太阴', '右弼', '天机'],
  己: ['武曲', '贪狼', '天梁', '文曲'],
  庚: ['太阳', '武曲', '太阴', '天同'],
  辛: ['巨门', '太阳', '文曲', '文昌'],
  壬: ['天梁', '紫微', '左辅', '武曲'],
  癸: ['破军', '巨门', '太阴', '贪狼'],
};

const SIHUA_TYPES: readonly ZiWeiSiHuaType[] = ['化禄', '化权', '化科', '化忌'] as const;

const SIHUA_TONE: Record<ZiWeiSiHuaType, { verb: string; meaning: string }> = {
  化禄: { verb: '打开顺流与机会', meaning: '资源流动性与好感度自然走高，利于积极承接机缘' },
  化权: { verb: '放大主导与执行力', meaning: '话语权与拍板掌控感增强，适合主动扛责推进关键事项' },
  化科: { verb: '带来口碑与理性梳理', meaning: '名声、条理与贵人指点加分，适合学习、表达和建立信任' },
  化忌: { verb: '提醒收束执念与查漏补缺', meaning: '该领域容易产生过度在意或细节卡点，提前核对、放慢预期最稳妥' },
};

const STAR_ARCHETYPE: Readonly<Record<string, string>> = {
  紫微: '统筹定调与格局担当',
  天机: '灵动策谋与快速应变',
  太阳: '公开照耀与热忱外放',
  武曲: '务实决断与执行兑现',
  天同: '温和协调与舒展享受',
  廉贞: '专注边界与公关分寸',
  天府: '稳健守成与资源调度',
  太阴: '细腻沉淀与内在蓄积',
  贪狼: '多元探索与人脉拓展',
  巨门: '深究辨析与沟通核实',
  天相: '平衡襄助与文书契约',
  天梁: '沉稳照拂与原则把关',
  七杀: '果敢破局与独立开疆',
  破军: '破旧立新与大刀阔斧',
  文昌: '文书契约与逻辑条理',
  文曲: '审美表达与细腻沟通',
  左辅: '团队协作与正面助力',
  右弼: '灵活配合与侧翼资源',
};

const NURTURING_SIHUA_TONE: Record<ZiWeiSiHuaType, { verb: string; meaning: string }> = {
  化禄: { verb: '带来顺滑与滋养', meaning: '整体氛围柔和顺畅，孩子更容易吃香睡稳、心情舒展' },
  化权: { verb: '增强活力与自主感', meaning: '精力与好奇探索欲更充沛，白天顺势引导互动、傍晚及时安抚收心' },
  化科: { verb: '带来清朗与温和启蒙', meaning: '感官清亮、理解力顺滑，适合绘本共读、轻音乐与温柔陪伴' },
  化忌: { verb: '提醒放慢节奏与细心照护', meaning: '该方面容易略显敏感或作息小波动，提前留意冷暖睡眠、放慢安排最安心' },
};

const NURTURING_STAR_ARCHETYPE: Readonly<Record<string, string>> = {
  紫微: '安稳定调与温和引导',
  天机: '灵动好奇与感官敏锐',
  太阳: '明朗外向与白天见光',
  武曲: '规律作息与踏实成长',
  天同: '温润舒展与放松安睡',
  廉贞: '情绪细腻与柔和安抚',
  天府: '安稳蓄养与日常滋润',
  太阴: '安静沉淀与深度好眠',
  贪狼: '多元好奇与玩乐探索',
  巨门: '声音敏锐与轻声交流',
  天相: '平和呼应与温柔陪伴',
  天梁: '长辈呵护与安心守望',
  七杀: '充沛活力与白天放电',
  破军: '阶段蜕变与作息微调',
  文昌: '语言启蒙与绘本共读',
  文曲: '音律感知与温柔互动',
  左辅: '家人互助与稳定照看',
  右弼: '灵活配合与温柔补位',
};

/**
 * Canonical 《紫微斗数全书》 ZiWei Star placement formula across all 5 bureaus (days 1..30).
 * Returns branch index 0..11 (0=子, 1=丑, 2=寅, ..., 11=亥).
 */
export function locateZiWeiStarIndex(lunarDay: number, bureauNumber: 2 | 3 | 4 | 5 | 6): number {
  const day = Math.max(1, Math.min(30, Math.round(lunarDay)));
  const rem = day % bureauNumber;
  const x = rem === 0 ? 0 : bureauNumber - rem;
  const q = (day + x) / bureauNumber;
  const base = (2 + q - 1) % 12; // 寅(2)起数商数
  if (x === 0) return base;
  return x % 2 === 1 ? (base - x + 24) % 12 : (base + x) % 12;
}

function parseTrueSolarYmdHms(time: TimeResolution): [number, number, number, number, number, number] {
  const tst = time.trueSolarTime;
  return [tst.year, tst.month, tst.day, tst.hour, tst.minute, tst.second];
}

function hourToBranchIndex(hour: number): number {
  // 23:00-00:59 子(0), 01:00-02:59 丑(1), ..., 21:00-22:59 亥(11)
  return Math.floor(((hour + 1) % 24) / 2);
}

function resolveSiHuaHits(
  stem: string,
  palaces: readonly ZiWeiPalaceV35[],
  annualMingIdx?: number,
  isNurturing = false,
): ZiWeiSiHuaHit[] {
  const stars = SIHUA_TABLE[stem];
  if (!stars) return [];
  const starMap = isNurturing ? NURTURING_STAR_ARCHETYPE : STAR_ARCHETYPE;
  const domainMap = isNurturing ? NURTURING_PALACE_DOMAIN_CN : PALACE_DOMAIN_CN;
  const toneMap = isNurturing ? NURTURING_SIHUA_TONE : SIHUA_TONE;

  return SIHUA_TYPES.map((type, idx) => {
    const star = stars[idx]!;
    const palace =
      palaces.find((p) => p.majorStars.includes(star) || p.assistantStars.includes(star)) ??
      palaces[0]!;
    const bIdx = BRANCHES.indexOf(palace.branch as (typeof BRANCHES)[number]);
    const annualPalace =
      annualMingIdx !== undefined && bIdx >= 0
        ? PALACE_NAMES_CCW[(annualMingIdx - bIdx + 12) % 12]
        : undefined;
    const starCue = starMap[star] ?? '能量聚焦';
    const domain = domainMap[palace.name];
    const annualPart =
      annualPalace && annualPalace !== palace.name
        ? `（同时映照流年${annualPalace}宫）`
        : '';
    return {
      type,
      star,
      natalPalace: palace.name,
      annualPalace,
      branch: palace.branch,
      plainMeaning: `${star}${type}入本命${palace.name}宫${annualPart}：在「${domain}」引动${starCue}，${toneMap[type].meaning}。`,
    };
  });
}

export function computeZiWeiChart(
  time: TimeResolution,
  ziHourSect: ZiHourSect = 2,
): ZiWeiChartV35 {
  const [y, m, d, hh, mm, ss] = parseTrueSolarYmdHms(time);
  const solar = Solar.fromYmdHms(y, m, d, hh, mm, ss);
  // Under sect 1, 23:00-23:59 belongs to the next lunar day
  const lunar = ziHourSect === 1 && hh >= 23 ? solar.nextDay(1).getLunar() : solar.getLunar();

  const rawMonth = lunar.getMonth();
  const isLeap = rawMonth < 0;
  const absMonth = Math.abs(rawMonth);
  const lunarDay = lunar.getDay();

  // Standard Three-Harmony leap-month rule: day 1-15 stays in base month, 16+ shifts to next month
  const effectiveMonth = isLeap ? (lunarDay <= 15 ? absMonth : (absMonth % 12) + 1) : absMonth;
  const hourBranchIdx = hourToBranchIndex(hh);
  const yearStem = lunar.getYearGan();
  const yearStemIdx = Math.max(0, STEMS.indexOf(yearStem as (typeof STEMS)[number]));

  // 1. Ming Palace & Shen Palace
  const mingIdx = (2 + (effectiveMonth - 1) - hourBranchIdx + 24) % 12;
  const shenIdx = (2 + (effectiveMonth - 1) + hourBranchIdx) % 12;

  // 2. Five-Tigers Stem Sequence (五虎遁起十二宫干)
  const yinStemIdx = ((yearStemIdx % 5) * 2 + 2) % 10;

  const palaceByBranch: ZiWeiPalaceV35[] = BRANCHES.map((branch, bIdx) => {
    const offsetFromYin = (bIdx - 2 + 12) % 12;
    const stem = STEMS[(yinStemIdx + offsetFromYin) % 10]!;
    const palaceName = PALACE_NAMES_CCW[(mingIdx - bIdx + 12) % 12]!;
    return {
      branch,
      stem,
      ganZhi: `${stem}${branch}`,
      name: palaceName,
      majorStars: [],
      assistantStars: [],
      natalSiHua: [],
      isBodyPalace: bIdx === shenIdx,
    };
  });

  // 3. NaYin WuXing Bureau from Ming Palace GanZhi
  const mingPalace = palaceByBranch[mingIdx]!;
  const bureau = NAYIN_BUREAU_BY_PAIR[mingPalace.ganZhi] ?? { num: 4 as const, name: '金四局' };

  // 4. Place 14 Major Stars (紫微星系 6 星 + 天府星系 8 星)
  const ziweiIdx = locateZiWeiStarIndex(lunarDay, bureau.num);
  const tianfuIdx = (4 - ziweiIdx + 12) % 12;

  const addMajor = (idx: number, star: string) => {
    palaceByBranch[(idx + 24) % 12]!.majorStars.push(star);
  };
  const addAssist = (idx: number, star: string) => {
    palaceByBranch[(idx + 24) % 12]!.assistantStars.push(star);
  };

  // ZiWei group (counter-clockwise)
  addMajor(ziweiIdx, '紫微');
  addMajor(ziweiIdx - 1, '天机');
  addMajor(ziweiIdx - 3, '太阳');
  addMajor(ziweiIdx - 4, '武曲');
  addMajor(ziweiIdx - 5, '天同');
  addMajor(ziweiIdx - 8, '廉贞');

  // TianFu group (clockwise)
  addMajor(tianfuIdx, '天府');
  addMajor(tianfuIdx + 1, '太阴');
  addMajor(tianfuIdx + 2, '贪狼');
  addMajor(tianfuIdx + 3, '巨门');
  addMajor(tianfuIdx + 4, '天相');
  addMajor(tianfuIdx + 5, '天梁');
  addMajor(tianfuIdx + 6, '七杀');
  addMajor(tianfuIdx + 10, '破军');

  // 4 Classical Assistants needed for complete 10-stem SiHua resolution
  addAssist(10 - hourBranchIdx, '文昌');
  addAssist(4 + hourBranchIdx, '文曲');
  addAssist(4 + (effectiveMonth - 1), '左辅');
  addAssist(10 - (effectiveMonth - 1), '右弼');

  // 5. Natal SiHua (生年四化)
  const natalSiHua = resolveSiHuaHits(yearStem, palaceByBranch);
  for (const hit of natalSiHua) {
    const p = palaceByBranch.find((item) => item.branch === hit.branch);
    if (p) p.natalSiHua.push(hit.type);
  }

  const shenPalace = palaceByBranch[shenIdx]!;
  const monthCn = lunar.getMonthInChinese();
  const monthLabel = isLeap && !monthCn.startsWith('闰') ? `闰${monthCn}` : monthCn;
  const lunarDateLabel = `农历${lunar.getYearGan()}${lunar.getYearZhi()}年${monthLabel}月${lunar.getDayInChinese()} ${BRANCHES[hourBranchIdx]}时`;

  // Order palaces logically from 命宫 CCW for readable display
  const orderedPalaces = Array.from(
    { length: 12 },
    (_, k) => palaceByBranch[(mingIdx - k + 12) % 12]!,
  );

  return {
    schoolNote: '通行《紫微斗数全书》三合派安星与十干四化（闰月前半归上月、后半归下月）',
    lunarDateLabel,
    bureauName: bureau.name,
    bureauNumber: bureau.num,
    mingBranch: mingPalace.branch,
    mingGanZhi: mingPalace.ganZhi,
    mingMajorStars:
      mingPalace.majorStars.length > 0 ? [...mingPalace.majorStars] : ['借对宫迁移主星'],
    shenBranch: shenPalace.branch,
    shenPalaceName: shenPalace.name,
    shenMajorStars:
      shenPalace.majorStars.length > 0 ? [...shenPalace.majorStars] : ['借对宫主星'],
    palaces: orderedPalaces,
    natalSiHua,
  };
}

export function computeZiWeiTransitOverlay(
  chart: ZiWeiChartV35,
  period: {
    liunian: { stem: string; branch: string; ganZhi: string };
    liuyue: { stem: string; branch: string; ganZhi: string };
  },
  lifeStage: RhythmLifeStageV47 = 'adult',
): ZiWeiTransitOverlayV35 {
  const isNurturing = lifeStage === 'infant_child';
  const domainMap = isNurturing ? NURTURING_PALACE_DOMAIN_CN : PALACE_DOMAIN_CN;
  const annualMingIdx = Math.max(
    0,
    BRANCHES.indexOf(period.liunian.branch as (typeof BRANCHES)[number]),
  );
  const annualMingPalace =
    chart.palaces.find((p) => p.branch === period.liunian.branch) ?? chart.palaces[0]!;
  const oppBranch = BRANCHES[(annualMingIdx + 6) % 12]!;
  const oppPalace = chart.palaces.find((p) => p.branch === oppBranch);

  const liunianMingStars =
    annualMingPalace.majorStars.length > 0
      ? [...annualMingPalace.majorStars]
      : oppPalace && oppPalace.majorStars.length > 0
        ? oppPalace.majorStars.map((s) => `借${s}`)
        : ['空宫守静'];

  const annualSiHua = resolveSiHuaHits(
    period.liunian.stem,
    chart.palaces,
    annualMingIdx,
    isNurturing,
  );
  const monthlySiHua = resolveSiHuaHits(
    period.liuyue.stem,
    chart.palaces,
    annualMingIdx,
    isNurturing,
  );

  const annLu = annualSiHua[0];
  const annQuan = annualSiHua[1];
  const annJi = annualSiHua[3];
  const monLu = monthlySiHua[0];
  const monJi = monthlySiHua[3];

  // V4.0 Opposite-Palace Hua-Ji Clashes (对宫化忌冲照: e.g. 迁移冲命、夫妻冲官禄、父母冲疾厄)
  const oppositeJiClashes: NonNullable<ZiWeiTransitOverlayV35['oppositeJiClashes']> = [];
  const jiCandidates = [
    annJi ? { hit: annJi, sourceLabel: `流年${period.liunian.ganZhi}` } : null,
    monJi ? { hit: monJi, sourceLabel: `流月${period.liuyue.ganZhi}` } : null,
  ];
  for (const entry of jiCandidates) {
    if (!entry) continue;
    const bIdx = BRANCHES.indexOf(entry.hit.branch as (typeof BRANCHES)[number]);
    if (bIdx < 0) continue;
    const oppBr = BRANCHES[(bIdx + 6) % 12]!;
    const oppPalaceObj = chart.palaces.find((p) => p.branch === oppBr);
    if (!oppPalaceObj) continue;
    oppositeJiClashes.push({
      sourceLabel: entry.sourceLabel,
      star: entry.hit.star,
      fromPalace: entry.hit.natalPalace,
      impactedPalace: oppPalaceObj.name,
      plainMeaning: isNurturing
        ? `${entry.sourceLabel}${entry.hit.star}化忌落「${entry.hit.natalPalace}宫」并遥冲对宫「${oppPalaceObj.name}宫」（${domainMap[oppPalaceObj.name]}），提示照护者在这方面多留意起居冷暖与作息留白。`
        : `${entry.sourceLabel}${entry.hit.star}化忌落「${entry.hit.natalPalace}宫」并遥冲对宫「${oppPalaceObj.name}宫」（${domainMap[oppPalaceObj.name]}），提示在这条对宫轴线上提前做好细节核查与节奏留白。`,
    });
  }

  const luText = annLu
    ? `流年${annLu.star}化禄照亮本命「${annLu.natalPalace}宫」（${domainMap[annLu.natalPalace]}）`
    : '';
  const quanText = annQuan
    ? `、${annQuan.star}化权赋能「${annQuan.natalPalace}宫」`
    : '';
  const jiText = annJi
    ? isNurturing
      ? `；同时${annJi.star}化忌落在「${annJi.natalPalace}宫」，提示照护者在${domainMap[annJi.natalPalace]}上多加细心照看、放慢节奏。`
      : `；同时${annJi.star}化忌落在「${annJi.natalPalace}宫」，提示你在${domainMap[annJi.natalPalace]}上多做核实、少凭执念硬扛。`
    : '。';
  const monText =
    monLu && monJi
      ? isNurturing
        ? `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄温和滋养「${monLu.natalPalace}宫」，${monJi.star}化忌则提醒「${monJi.natalPalace}宫」放缓节拍、多给安稳休养。`
        : `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄引动「${monLu.natalPalace}宫」作为近期突破口，${monJi.star}化忌则提醒「${monJi.natalPalace}宫」放缓节奏留白。`
      : '';

  const summaryNarrative = `本命${chart.bureauName}、${chart.mingMajorStars.join('·')}守命；${period.liunian.ganZhi}流年命宫走入本命「${annualMingPalace.name}宫」（主星${liunianMingStars.join('·')}），${luText}${quanText}${jiText}${monText}`;

  return {
    liunianGanZhi: period.liunian.ganZhi,
    liuyueGanZhi: period.liuyue.ganZhi,
    liunianMingBranch: period.liunian.branch,
    liunianMingNatalPalace: annualMingPalace.name,
    liunianMingStars,
    annualSiHua,
    monthlySiHua,
    oppositeJiClashes,
    summaryNarrative,
    classicalRef: chart.schoolNote,
  };
}
