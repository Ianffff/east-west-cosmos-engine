// @ts-expect-error lunar-javascript does not ship TypeScript declarations
import { Solar as RawSolar } from 'lunar-javascript';
import type {
  Gender,
  RhythmAgeVoice,
  RhythmLifeStageV47,
  RhythmMinorSubStageV52,
  TimeResolution,
  ZiHourSect,
  ZiWeiChartV35,
  ZiWeiDaXianCycle,
  ZiWeiPalaceName,
  ZiWeiPalaceV35,
  ZiWeiSiHuaHit,
  ZiWeiSiHuaType,
  ZiWeiStackedResonance,
  ZiWeiStarBrightness,
  ZiWeiTransitOverlayV35,
} from '../../types/cosmos.schema';
import { resolveAgeVoice } from './baziDynamicsEngine';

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

const YOUTH_PALACE_DOMAIN_CN: Record<ZiWeiPalaceName, string> = {
  命宫: '自信心、自律节拍与个人精气神',
  兄弟: '同学互助、同龄挚友与日常协作',
  夫妻: '同伴默契、小组配合与情绪共鸣',
  子女: '兴趣特长、创意表达与社团活力',
  财帛: '知识积累、学习效率与时间管理',
  疾厄: '睡眠作息、体能锻炼与精力续航',
  迁移: '课外拓展、研学视野与环境适应',
  交友: '班集体圈层、社团伙伴与人缘口碑',
  官禄: '学业目标、核心科目与阶段担当',
  田宅: '居家自习空间、书桌秩序与家庭港湾',
  福德: '内心松弛感、阅读兴趣与情绪滋养',
  父母: '师长点拨、亲子沟通与学习规范',
};

const SENIOR_PALACE_DOMAIN_CN: Record<ZiWeiPalaceName, string> = {
  命宫: '身心康泰、精神气色与从容步调',
  兄弟: '手足亲友、老友往来与日常问候',
  夫妻: '老伴相守、家庭默契与温情陪伴',
  子女: '儿孙天伦、晚辈欢聚与家风传承',
  财帛: '日常颐养、稳健蓄余与舒心生活质感',
  疾厄: '体能续航、睡眠康养与筋骨舒缓',
  迁移: '短途漫游、公园散步与晴日出行',
  交友: '老友茶叙、社区雅集与舒心人缘',
  官禄: '晚年雅兴、人生阅历与生活重心',
  田宅: '安居老宅、居家清雅与后方安宁',
  福德: '怡情养性、静心阅历与内在喜乐',
  父母: '家族渊源、长辈记忆与家常规矩',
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
 * Modern Zhongzhou / mainstream Three-Harmony Ten-Stem SiHua Table (中州派 / 现代通行十干四化表): [化禄, 化权, 化科, 化忌]
 * Notably uses 庚：太阳、武曲、太阴、天同 & 壬：天梁、紫微、左辅、武曲.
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

const YOUTH_SIHUA_TONE: Record<ZiWeiSiHuaType, { verb: string; meaning: string }> = {
  化禄: { verb: '打开顺畅吸收与好状态', meaning: '整体学习氛围顺滑明朗，容易收获正反馈与自信提升' },
  化权: { verb: '放大自律与攻坚动力', meaning: '主动掌控学习节奏的劲头增强，适合攻克核心科目或特长难点' },
  化科: { verb: '带来清晰思路与师长好评', meaning: '理解条理与表达清晰度加分，适合梳理笔记、写作表达与请教师长' },
  化忌: { verb: '提醒放慢急躁与查漏补缺', meaning: '该方面容易出现细节疏漏或心态紧绷，提前复盘错题、守好睡眠最稳妥' },
};

const YOUTH_STAR_ARCHETYPE: Readonly<Record<string, string>> = {
  紫微: '自主规划与稳健定调',
  天机: '灵动思维与巧解难题',
  太阳: '明朗表达与积极展示',
  武曲: '务实自律与坚持积累',
  天同: '松弛心态与劳逸结合',
  廉贞: '专注投入与情绪分寸',
  天府: '扎实基础与从容沉淀',
  太阴: '静心阅读与细腻思考',
  贪狼: '多元兴趣与社团探索',
  巨门: '深入辨析与坦诚交流',
  天相: '温和协作与有条不紊',
  天梁: '师长点拨与沉稳自律',
  七杀: '果敢攻坚与体育体能',
  破军: '刷新方法与突破惯性',
  文昌: '逻辑条理与写作表达',
  文曲: '审美灵气与细腻表达',
  左辅: '同伴互助与小组协作',
  右弼: '灵活互补与善借良友',
};

const SENIOR_SIHUA_TONE: Record<ZiWeiSiHuaType, { verb: string; meaning: string }> = {
  化禄: { verb: '带来温润顺心与怡然好境', meaning: '日常氛围舒展和顺，适合居家品茗、散步怡情与享受天伦' },
  化权: { verb: '增添精神底气与生活主心骨', meaning: '气色与精神头较为饱满，适合坚持规律锻炼、从容安排居家日常' },
  化科: { verb: '带来清雅涵养与亲友佳话', meaning: '思路澄明、言谈舒和，适合读书看报、笔墨园艺或与老友茶叙' },
  化忌: { verb: '提醒放缓奔波与细心颐养', meaning: '该方面容易略显劳神或起居波动，少操闲心、多留意冷暖作息最安心' },
};

const SENIOR_STAR_ARCHETYPE: Readonly<Record<string, string>> = {
  紫微: '从容定调与家风和稳',
  天机: '思路清活与适度动脑',
  太阳: '晴日见光与暖意舒心',
  武曲: '规律锻炼与起居有度',
  天同: '清欢怡情与安稳好眠',
  廉贞: '心境平和与待人从容',
  天府: '厚实安居与日常蓄余',
  太阴: '静心阅历与夜间深眠',
  贪狼: '晚晴雅兴与老友相聚',
  巨门: '温和话家常与舒缓情绪',
  天相: '平和相伴与从容处世',
  天梁: '康养护持与长寿福泽',
  七杀: '舒展筋骨与量力而行',
  破军: '吐故纳新与调顺起居',
  文昌: '读书阅历与笔墨雅兴',
  文曲: '戏曲音律与温润情致',
  左辅: '家人照拂与邻里和睦',
  右弼: '老友相携与灵活互助',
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

/**
 * Canonical 《紫微斗数全书》 14 Major Stars × 12 Branches Brightness Table (子=0 .. 亥=11).
 */
const STAR_BRIGHTNESS_TABLE: Readonly<Record<string, readonly ZiWeiStarBrightness[]>> = {
  紫微: ['平', '庙', '庙', '旺', '得', '旺', '庙', '庙', '旺', '平', '得', '旺'],
  天机: ['庙', '陷', '得', '旺', '利', '平', '庙', '陷', '得', '旺', '利', '平'],
  太阳: ['陷', '不', '旺', '庙', '旺', '旺', '庙', '得', '得', '平', '不', '陷'],
  武曲: ['旺', '庙', '得', '利', '庙', '平', '旺', '庙', '得', '利', '庙', '平'],
  天同: ['旺', '不', '利', '平', '平', '庙', '陷', '不', '旺', '平', '平', '庙'],
  廉贞: ['平', '利', '庙', '平', '利', '陷', '平', '利', '庙', '平', '利', '陷'],
  天府: ['庙', '庙', '庙', '得', '庙', '得', '旺', '庙', '得', '旺', '庙', '得'],
  太阴: ['庙', '庙', '旺', '陷', '陷', '陷', '不', '不', '利', '旺', '旺', '庙'],
  贪狼: ['旺', '庙', '平', '利', '庙', '陷', '旺', '庙', '平', '利', '庙', '陷'],
  巨门: ['旺', '不', '庙', '庙', '陷', '旺', '旺', '不', '庙', '庙', '陷', '旺'],
  天相: ['庙', '庙', '庙', '陷', '得', '得', '得', '得', '庙', '陷', '得', '得'],
  天梁: ['庙', '旺', '庙', '庙', '旺', '陷', '庙', '旺', '陷', '得', '旺', '陷'],
  七杀: ['旺', '庙', '庙', '旺', '得', '平', '旺', '庙', '庙', '旺', '得', '平'],
  破军: ['庙', '旺', '得', '陷', '旺', '平', '庙', '旺', '得', '陷', '旺', '平'],
};

/** 《紫微斗数全书》天魁/天钺按年干安星表（甲戊庚牛羊、乙己鼠猴乡、丙丁猪鸡位、壬癸兔蛇藏、六辛逢马虎） */
const KUI_YUE_BY_STEM: Readonly<Record<string, readonly [number, number]>> = {
  甲: [1, 7],
  戊: [1, 7],
  庚: [1, 7],
  乙: [0, 8],
  己: [0, 8],
  丙: [11, 9],
  丁: [11, 9],
  壬: [3, 5],
  癸: [3, 5],
  辛: [6, 2],
};

/** 禄存按年干安星表（擎羊=+1顺一位，陀罗=-1逆一位） */
const LUCUN_BY_STEM: Readonly<Record<string, number>> = {
  甲: 2,
  乙: 3,
  丙: 5,
  丁: 6,
  戊: 5,
  己: 6,
  庚: 8,
  辛: 9,
  壬: 11,
  癸: 0,
};

/** 天马按年支三合局安星表 */
const TIANMA_BY_BRANCH: Readonly<Record<string, number>> = {
  寅: 8, 午: 8, 戌: 8,
  申: 2, 子: 2, 辰: 2,
  巳: 11, 酉: 11, 丑: 11,
  亥: 5, 卯: 5, 未: 5,
};

/** 火星/铃星起宫基址（再顺数至生时） */
const HUOXING_BASE_BY_BRANCH: Readonly<Record<string, number>> = {
  寅: 1, 午: 1, 戌: 1,
  申: 2, 子: 2, 辰: 2,
  巳: 3, 酉: 3, 丑: 3,
  亥: 9, 卯: 9, 未: 9,
};

const LINGXING_BASE_BY_BRANCH: Readonly<Record<string, number>> = {
  寅: 3, 午: 3, 戌: 3,
  申: 10, 子: 10, 辰: 10,
  巳: 10, 酉: 10, 丑: 10,
  亥: 10, 卯: 10, 未: 10,
};

function utcIsoToUtcPlus8Parts(utcIso: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
} {
  const ms = Date.parse(utcIso);
  const dt = new Date((Number.isFinite(ms) ? ms : 0) + 8 * 3_600_000);
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
    hour: dt.getUTCHours(),
    minute: dt.getUTCMinutes(),
    second: dt.getUTCSeconds(),
  };
}

/**
 * Resolves exact Chinese Lunar New Year (正月初一) stem-branch for ZiWei annual transit,
 * anchored on UTC+8 astronomical conjunction (strictly separate from BaZi Lichun boundary).
 */
export function resolveZiWeiLunarYear(probeUtcIso: string): {
  lunarYear: number;
  stem: string;
  branch: string;
  ganZhi: string;
} {
  const p = utcIsoToUtcPlus8Parts(probeUtcIso);
  const lunar = Solar.fromYmdHms(p.year, p.month, p.day, p.hour, p.minute, p.second).getLunar();
  const stem = lunar.getYearGan();
  const branch = lunar.getYearZhi();
  return {
    lunarYear: lunar.getYear(),
    stem,
    branch,
    ganZhi: `${stem}${branch}`,
  };
}

function hourToBranchIndex(hour: number): number {
  // 23:00-00:59 子(0), 01:00-02:59 丑(1), ..., 21:00-22:59 亥(11)
  return Math.floor(((hour + 1) % 24) / 2);
}

function formatPalaceName(name: string): string {
  return name.endsWith('宫') ? name : `${name}宫`;
}

function resolveSiHuaHits(
  stem: string,
  palaces: readonly ZiWeiPalaceV35[],
  annualMingIdx?: number,
  voice: RhythmAgeVoice = 'adult',
): ZiWeiSiHuaHit[] {
  const stars = SIHUA_TABLE[stem];
  if (!stars) return [];
  const starMap =
    voice === 'nurturing'
      ? NURTURING_STAR_ARCHETYPE
      : voice === 'youth_study'
        ? YOUTH_STAR_ARCHETYPE
        : voice === 'senior'
          ? SENIOR_STAR_ARCHETYPE
          : STAR_ARCHETYPE;
  const domainMap =
    voice === 'nurturing'
      ? NURTURING_PALACE_DOMAIN_CN
      : voice === 'youth_study'
        ? YOUTH_PALACE_DOMAIN_CN
        : voice === 'senior'
          ? SENIOR_PALACE_DOMAIN_CN
          : PALACE_DOMAIN_CN;
  const toneMap =
    voice === 'nurturing'
      ? NURTURING_SIHUA_TONE
      : voice === 'youth_study'
        ? YOUTH_SIHUA_TONE
        : voice === 'senior'
          ? SENIOR_SIHUA_TONE
          : SIHUA_TONE;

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
        ? `（同时映照流年${formatPalaceName(annualPalace)}）`
        : '';
    return {
      type,
      star,
      natalPalace: palace.name,
      annualPalace,
      branch: palace.branch,
      plainMeaning: `${star}${type}入本命${formatPalaceName(palace.name)}${annualPart}：在「${domain}」引动${starCue}，${toneMap[type].meaning}。`,
    };
  });
}

export function computeZiWeiChart(
  time: TimeResolution,
  _ziHourSect: ZiHourSect = 2,
  gender: Gender = 'female',
): ZiWeiChartV35 {
  // P0-3: Anchor lunar date, leap month, and lunar year stem strictly on UTC+8 astronomical conjunction (定朔)
  // while deriving Shichen hour branch from local birthplace True Solar Time.
  const utc8 = utcIsoToUtcPlus8Parts(time.utcIso);
  const tst = time.trueSolarTime;
  const hourBranchIdx = hourToBranchIndex(tst.hour);

  // P0-3: Classical ZiWei late-Zi (23:00-23:59 local TST) advances to the next lunar day independently
  // of BaZi ziHourSect=2, guarded against double-advancing western overseas timezones where UTC+8
  // has already crossed midnight (e.g. London 2024-02-09 23:30 UTC -> UTC+8 2024-02-10 07:30).
  const utc8DateKey = utc8.year * 10000 + utc8.month * 100 + utc8.day;
  const tstDateKey = tst.year * 10000 + tst.month * 100 + tst.day;
  const lateZiAdvanced = tst.hour >= 23 && utc8DateKey <= tstDateKey;

  const baseSolar = Solar.fromYmdHms(
    utc8.year,
    utc8.month,
    utc8.day,
    utc8.hour,
    utc8.minute,
    utc8.second,
  );
  const lunar = lateZiAdvanced ? baseSolar.nextDay(1).getLunar() : baseSolar.getLunar();

  const rawMonth = lunar.getMonth();
  const isLeap = rawMonth < 0;
  const absMonth = Math.abs(rawMonth);
  const lunarDay = lunar.getDay();
  const lunarBirthYear = lunar.getYear();

  // Standard Three-Harmony leap-month rule: day 1-15 stays in base month, 16+ shifts to next month
  const effectiveMonth = isLeap ? (lunarDay <= 15 ? absMonth : (absMonth % 12) + 1) : absMonth;
  const yearStem = lunar.getYearGan();
  const yearBranch = lunar.getYearZhi();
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
      auspiciousStars: [],
      maleficStars: [],
      majorStarBrightness: {},
      natalSiHua: [],
      isBodyPalace: bIdx === shenIdx,
    };
  });

  // 3. NaYin WuXing Bureau from Ming Palace GanZhi
  const mingPalace = palaceByBranch[mingIdx]!;
  const bureau = NAYIN_BUREAU_BY_PAIR[mingPalace.ganZhi] ?? { num: 4 as const, name: '金四局' };

  // 4. Place 14 Major Stars (紫微星系 6 星 + 天府星系 8 星) + Canonical Brightness (庙旺得利平不陷)
  const ziweiIdx = locateZiWeiStarIndex(lunarDay, bureau.num);
  const tianfuIdx = (4 - ziweiIdx + 12) % 12;

  const addMajor = (idx: number, star: string) => {
    const normIdx = ((idx % 12) + 12) % 12;
    const palace = palaceByBranch[normIdx]!;
    palace.majorStars.push(star);
    const bright = STAR_BRIGHTNESS_TABLE[star]?.[normIdx] ?? '平';
    if (palace.majorStarBrightness) {
      palace.majorStarBrightness[star] = bright;
    }
  };
  const addAuspicious = (idx: number, star: string) => {
    const normIdx = ((idx % 12) + 12) % 12;
    const palace = palaceByBranch[normIdx]!;
    palace.assistantStars.push(star);
    palace.auspiciousStars?.push(star);
  };
  const addMalefic = (idx: number, star: string) => {
    const normIdx = ((idx % 12) + 12) % 12;
    const palace = palaceByBranch[normIdx]!;
    palace.maleficStars?.push(star);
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

  // 8 Classical Auspicious Stars (文昌/文曲/左辅/右弼/天魁/天钺/禄存/天马)
  addAuspicious(10 - hourBranchIdx, '文昌');
  addAuspicious(4 + hourBranchIdx, '文曲');
  addAuspicious(4 + (effectiveMonth - 1), '左辅');
  addAuspicious(10 - (effectiveMonth - 1), '右弼');
  const [kuiIdx, yueIdx] = KUI_YUE_BY_STEM[yearStem] ?? [1, 7];
  addAuspicious(kuiIdx, '天魁');
  addAuspicious(yueIdx, '天钺');
  const lucunIdx = LUCUN_BY_STEM[yearStem] ?? 2;
  addAuspicious(lucunIdx, '禄存');
  addAuspicious(TIANMA_BY_BRANCH[yearBranch] ?? 2, '天马');

  // 6 Classical Malefic Stars (擎羊/陀罗/火星/铃星/地空/地劫)
  addMalefic(lucunIdx + 1, '擎羊');
  addMalefic(lucunIdx + 11, '陀罗');
  addMalefic((HUOXING_BASE_BY_BRANCH[yearBranch] ?? 1) + hourBranchIdx, '火星');
  addMalefic((LINGXING_BASE_BY_BRANCH[yearBranch] ?? 10) + hourBranchIdx, '铃星');
  addMalefic(11 + hourBranchIdx, '地劫');
  addMalefic(11 - hourBranchIdx, '地空');

  // 5. Empty Palace Real Borrowing (借对宫真实主星，70% 有效权重)
  for (let bIdx = 0; bIdx < 12; bIdx += 1) {
    const p = palaceByBranch[bIdx]!;
    if (p.majorStars.length === 0) {
      const opp = palaceByBranch[(bIdx + 6) % 12]!;
      p.isBorrowedEmptyPalace = true;
      p.borrowedMajorStars = [...opp.majorStars];
    } else {
      p.isBorrowedEmptyPalace = false;
      p.borrowedMajorStars = [];
    }
  }

  // 6. Natal SiHua (生年四化)
  const natalSiHua = resolveSiHuaHits(yearStem, palaceByBranch);
  for (const hit of natalSiHua) {
    const p = palaceByBranch.find((item) => item.branch === hit.branch);
    if (p) p.natalSiHua.push(hit.type);
  }

  // 7. 10-Year DaXian Cycles (阳男阴女顺行、阴男阳女逆行，起限岁数 = 五行局数)
  const isYangYear = yearStemIdx % 2 === 0;
  const isClockwiseDaXian =
    (isYangYear && gender === 'male') || (!isYangYear && gender === 'female');
  const daxianCycles: ZiWeiDaXianCycle[] = Array.from({ length: 12 }, (_, idx) => {
    const step = isClockwiseDaXian ? idx : -idx;
    const bIdx = ((mingIdx + step) % 12 + 12) % 12;
    const pal = palaceByBranch[bIdx]!;
    const startAge = bureau.num + idx * 10;
    const endAge = startAge + 9;
    const isBorrowed = pal.majorStars.length === 0;
    const majorStars = isBorrowed
      ? (pal.borrowedMajorStars ?? []).map((s) => `借${s}`)
      : [...pal.majorStars];
    return {
      index: idx,
      startAge,
      endAge,
      branch: pal.branch,
      stem: pal.stem,
      ganZhi: pal.ganZhi,
      natalPalaceName: pal.name,
      majorStars,
      isBorrowed,
      siHua: resolveSiHuaHits(pal.stem, palaceByBranch),
    };
  });

  const shenPalace = palaceByBranch[shenIdx]!;
  const monthCn = lunar.getMonthInChinese();
  const monthLabel = isLeap && !monthCn.startsWith('闰') ? `闰${monthCn}` : monthCn;
  const lunarDateLabel = `农历${yearStem}${yearBranch}年${monthLabel}月${lunar.getDayInChinese()} ${BRANCHES[hourBranchIdx]}时`;

  // Order palaces logically from 命宫 CCW for readable display
  const orderedPalaces = Array.from(
    { length: 12 },
    (_, k) => palaceByBranch[(mingIdx - k + 12) % 12]!,
  );

  const mingMajorStars =
    mingPalace.majorStars.length > 0
      ? [...mingPalace.majorStars]
      : (mingPalace.borrowedMajorStars ?? []).length > 0
        ? (mingPalace.borrowedMajorStars ?? []).map((s) => `借对宫${s}`)
        : ['空宫守静'];
  const shenMajorStars =
    shenPalace.majorStars.length > 0
      ? [...shenPalace.majorStars]
      : (shenPalace.borrowedMajorStars ?? []).length > 0
        ? (shenPalace.borrowedMajorStars ?? []).map((s) => `借对宫${s}`)
        : ['空宫守静'];

  return {
    schoolNote:
      '采用现代中州派通行十干四化表（庚：阳武阴同、壬：梁紫左武）与三合安星体系（东八区定朔、晚子时独立进次日、流年按正月初一换岁）',
    lunarDateLabel,
    bureauName: bureau.name,
    bureauNumber: bureau.num,
    mingBranch: mingPalace.branch,
    mingGanZhi: mingPalace.ganZhi,
    mingMajorStars,
    shenBranch: shenPalace.branch,
    shenPalaceName: shenPalace.name,
    shenMajorStars,
    palaces: orderedPalaces,
    natalSiHua,
    sihuaSchool: 'zhongzhou',
    lunarYearGanZhi: `${yearStem}${yearBranch}`,
    lunarBirthYear,
    lateZiAdvanced,
    isClockwiseDaXian,
    daxianCycles,
  };
}

export function computeZiWeiTransitOverlay(
  chart: ZiWeiChartV35,
  period: {
    liunian: { year?: number; stem: string; branch: string; ganZhi: string };
    liuyue: { stem: string; branch: string; ganZhi: string };
  },
  lifeStage: RhythmLifeStageV47 = 'adult',
  options?: {
    probeUtcIso?: string;
    useLunarYearBoundary?: boolean;
    minorSubStage?: RhythmMinorSubStageV52;
  },
): ZiWeiTransitOverlayV35 {
  const voice = resolveAgeVoice(lifeStage, options?.minorSubStage);
  const isNurturing = voice === 'nurturing';
  const isYouth = voice === 'youth_study';
  const isSenior = voice === 'senior';
  const domainMap = isNurturing
    ? NURTURING_PALACE_DOMAIN_CN
    : isYouth
      ? YOUTH_PALACE_DOMAIN_CN
      : isSenior
        ? SENIOR_PALACE_DOMAIN_CN
        : PALACE_DOMAIN_CN;

  // Distinguish ZiWei Lunar-New-Year (正月初一) annual cycle from BaZi Lichun year when probeUtcIso is provided
  const lunarYearInfo = options?.probeUtcIso ? resolveZiWeiLunarYear(options.probeUtcIso) : null;
  const effectiveLiunian =
    lunarYearInfo && options?.useLunarYearBoundary !== false
      ? { stem: lunarYearInfo.stem, branch: lunarYearInfo.branch, ganZhi: lunarYearInfo.ganZhi }
      : period.liunian;

  const annualMingIdx = Math.max(
    0,
    BRANCHES.indexOf(effectiveLiunian.branch as (typeof BRANCHES)[number]),
  );
  const annualMingPalace =
    chart.palaces.find((p) => p.branch === effectiveLiunian.branch) ?? chart.palaces[0]!;
  const oppBranch = BRANCHES[(annualMingIdx + 6) % 12]!;
  const oppPalace = chart.palaces.find((p) => p.branch === oppBranch);

  const liunianMingStars =
    annualMingPalace.majorStars.length > 0
      ? [...annualMingPalace.majorStars]
      : oppPalace && oppPalace.majorStars.length > 0
        ? oppPalace.majorStars.map((s) => `借${s}`)
        : ['空宫守静'];

  // Resolve active 10-year DaXian by virtual age (虚岁)
  let activeDaXian: ZiWeiDaXianCycle | null = null;
  if (chart.daxianCycles && chart.daxianCycles.length > 0) {
    const refLunarYear =
      lunarYearInfo?.lunarYear ??
      period.liunian.year ??
      (chart.lunarBirthYear ? chart.lunarBirthYear + 30 : null);
    if (refLunarYear !== null && chart.lunarBirthYear !== undefined) {
      const virtualAge = Math.max(1, refLunarYear - chart.lunarBirthYear + 1);
      activeDaXian =
        chart.daxianCycles.find((c) => virtualAge >= c.startAge && virtualAge <= c.endAge) ??
        (virtualAge < chart.daxianCycles[0]!.startAge
          ? chart.daxianCycles[0]!
          : chart.daxianCycles[chart.daxianCycles.length - 1]!);
    } else {
      activeDaXian = chart.daxianCycles[0]!;
    }
  }

  const daxianSiHua = activeDaXian
    ? resolveSiHuaHits(activeDaXian.stem, chart.palaces, annualMingIdx, voice)
    : [];

  const annualSiHua = resolveSiHuaHits(
    effectiveLiunian.stem,
    chart.palaces,
    annualMingIdx,
    voice,
  );
  const monthlySiHua = resolveSiHuaHits(
    period.liuyue.stem,
    chart.palaces,
    annualMingIdx,
    voice,
  );

  const annLu = annualSiHua[0];
  const annQuan = annualSiHua[1];
  const annJi = annualSiHua[3];
  const monLu = monthlySiHua[0];
  const monJi = monthlySiHua[3];
  const dxJi = daxianSiHua[3];

  // Opposite-Palace Hua-Ji Clashes (对宫化忌冲照: 大限/流年/流月)
  const oppositeJiClashes: NonNullable<ZiWeiTransitOverlayV35['oppositeJiClashes']> = [];
  const seenClashKey = new Set<string>();
  const jiCandidates = [
    annJi ? { hit: annJi, sourceLabel: `流年${effectiveLiunian.ganZhi}` } : null,
    dxJi && activeDaXian ? { hit: dxJi, sourceLabel: `大限${activeDaXian.ganZhi}` } : null,
    monJi ? { hit: monJi, sourceLabel: `流月${period.liuyue.ganZhi}` } : null,
  ];
  for (const entry of jiCandidates) {
    if (!entry) continue;
    const bIdx = BRANCHES.indexOf(entry.hit.branch as (typeof BRANCHES)[number]);
    if (bIdx < 0) continue;
    const oppBr = BRANCHES[(bIdx + 6) % 12]!;
    const oppPalaceObj = chart.palaces.find((p) => p.branch === oppBr);
    if (!oppPalaceObj) continue;
    const key = `${entry.sourceLabel}:${entry.hit.natalPalace}`;
    if (seenClashKey.has(key)) continue;
    seenClashKey.add(key);
    oppositeJiClashes.push({
      sourceLabel: entry.sourceLabel,
      star: entry.hit.star,
      fromPalace: entry.hit.natalPalace,
      impactedPalace: oppPalaceObj.name,
      plainMeaning: isNurturing
        ? `${entry.sourceLabel}${entry.hit.star}化忌落「${formatPalaceName(entry.hit.natalPalace)}」并遥冲对宫「${formatPalaceName(oppPalaceObj.name)}」的${domainMap[oppPalaceObj.name]}，提示照护者多留意起居冷暖与作息留白。`
        : isYouth
          ? `${entry.sourceLabel}${entry.hit.star}化忌落「${formatPalaceName(entry.hit.natalPalace)}」并遥冲对宫「${formatPalaceName(oppPalaceObj.name)}」的${domainMap[oppPalaceObj.name]}，提示在学习与成长节奏上提前查漏补缺、守住规律作息。`
          : isSenior
            ? `${entry.sourceLabel}${entry.hit.star}化忌落「${formatPalaceName(entry.hit.natalPalace)}」并遥冲对宫「${formatPalaceName(oppPalaceObj.name)}」的${domainMap[oppPalaceObj.name]}，提示放缓生活节奏、多留意起居冷暖与宽心静养。`
            : `${entry.sourceLabel}${entry.hit.star}化忌落「${formatPalaceName(entry.hit.natalPalace)}」并遥冲对宫「${formatPalaceName(oppPalaceObj.name)}」的${domainMap[oppPalaceObj.name]}，提示在这条对宫轴线上提前做好细节核查与节奏留白。`,
    });
  }

  // Three-Layer Stacked Resonance (本命 × 大限 × 流年叠宫引动)
  const stackedResonances: ZiWeiStackedResonance[] = [];
  const palaceHits = new Map<
    ZiWeiPalaceName,
    { branch: string; layers: string[]; hasFlow: boolean; hasTension: boolean }
  >();
  const addLayerHit = (palace: ZiWeiPalaceName, branch: string, label: string, isTension: boolean) => {
    const entry = palaceHits.get(palace) ?? { branch, layers: [], hasFlow: false, hasTension: false };
    entry.layers.push(label);
    if (isTension) entry.hasTension = true;
    else entry.hasFlow = true;
    palaceHits.set(palace, entry);
  };
  for (const h of chart.natalSiHua) {
    if (h.type === '化禄' || h.type === '化忌') {
      addLayerHit(h.natalPalace, h.branch, `生年${h.star}${h.type}`, h.type === '化忌');
    }
  }
  for (const h of daxianSiHua) {
    if (h.type === '化禄' || h.type === '化权' || h.type === '化忌') {
      addLayerHit(h.natalPalace, h.branch, `大限${h.star}${h.type}`, h.type === '化忌');
    }
  }
  for (const h of annualSiHua) {
    if (h.type === '化禄' || h.type === '化权' || h.type === '化忌') {
      addLayerHit(h.natalPalace, h.branch, `流年${h.star}${h.type}`, h.type === '化忌');
    }
  }
  for (const [palace, info] of palaceHits.entries()) {
    if (info.layers.length < 2) continue;
    const polarity: 'flow' | 'tension' | 'dialectic' =
      info.hasFlow && info.hasTension ? 'dialectic' : info.hasTension ? 'tension' : 'flow';
    const moodText =
      polarity === 'dialectic'
        ? '形成禄忌交战与吉凶参半的张力焦点'
        : polarity === 'tension'
          ? '形成多层次叠忌校准压力'
          : '形成跨层次叠禄顺势共振';
    stackedResonances.push({
      palace,
      branch: info.branch,
      layers: info.layers,
      polarity,
      summary: `本命「${formatPalaceName(palace)}」同见${info.layers.join('、')}，${moodText}。`,
    });
  }

  const dxPrefix = activeDaXian
    ? `当前行${activeDaXian.startAge}–${activeDaXian.endAge}岁「${activeDaXian.ganZhi}大限」落本命${formatPalaceName(activeDaXian.natalPalaceName)}；`
    : '';
  const luText = annLu
    ? `流年${annLu.star}化禄照亮本命「${formatPalaceName(annLu.natalPalace)}」的${domainMap[annLu.natalPalace]}`
    : '';
  const quanText = annQuan ? `、${annQuan.star}化权赋能「${formatPalaceName(annQuan.natalPalace)}」` : '';
  const jiText = annJi
    ? isNurturing
      ? `；同时${annJi.star}化忌落在「${formatPalaceName(annJi.natalPalace)}」，提示照护者在${domainMap[annJi.natalPalace]}上多加细心照看、放慢节奏。`
      : isYouth
        ? `；同时${annJi.star}化忌落在「${formatPalaceName(annJi.natalPalace)}」，提示你在${domainMap[annJi.natalPalace]}上多做复盘巩固、避免急躁硬拼。`
        : isSenior
          ? `；同时${annJi.star}化忌落在「${formatPalaceName(annJi.natalPalace)}」，提示在${domainMap[annJi.natalPalace]}上放缓步调、少操闲心最安稳。`
          : `；同时${annJi.star}化忌落在「${formatPalaceName(annJi.natalPalace)}」，提示你在${domainMap[annJi.natalPalace]}上多做核实、少凭执念硬扛。`
    : '。';
  const monText =
    monLu && monJi
      ? isNurturing
        ? `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄温和滋养「${formatPalaceName(monLu.natalPalace)}」，${monJi.star}化忌则提醒「${formatPalaceName(monJi.natalPalace)}」放缓节拍、多给安稳休养。`
        : isYouth
          ? `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄助力「${formatPalaceName(monLu.natalPalace)}」顺畅吸收，${monJi.star}化忌则提醒「${formatPalaceName(monJi.natalPalace)}」细心复核、守好作息。`
          : isSenior
            ? `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄温润滋养「${formatPalaceName(monLu.natalPalace)}」，${monJi.star}化忌则提醒「${formatPalaceName(monJi.natalPalace)}」从容留白、舒心静养。`
            : `细看「${period.liuyue.ganZhi}流月」，${monLu.star}化禄引动「${formatPalaceName(monLu.natalPalace)}」作为近期突破口，${monJi.star}化忌则提醒「${formatPalaceName(monJi.natalPalace)}」放缓节奏留白。`
      : '';
  const stackText =
    stackedResonances.length > 0 ? `三层叠宫提示：${stackedResonances[0]!.summary}` : '';

  const summaryNarrative = `本命${chart.bureauName}、${chart.mingMajorStars.join('·')}守命；${dxPrefix}${effectiveLiunian.ganZhi}流年命宫走入本命「${formatPalaceName(annualMingPalace.name)}」（主星${liunianMingStars.join('·')}），${luText}${quanText}${jiText}${monText}${stackText}`;

  return {
    liunianGanZhi: effectiveLiunian.ganZhi,
    liuyueGanZhi: period.liuyue.ganZhi,
    liunianMingBranch: effectiveLiunian.branch,
    liunianMingNatalPalace: annualMingPalace.name,
    liunianMingStars,
    annualSiHua,
    monthlySiHua,
    oppositeJiClashes,
    activeDaXian,
    daxianSiHua,
    stackedResonances,
    ziweiLunarYearGanZhi: lunarYearInfo?.ganZhi ?? effectiveLiunian.ganZhi,
    summaryNarrative,
    classicalRef: chart.schoolNote,
  };
}
