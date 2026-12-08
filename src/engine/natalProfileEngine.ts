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
import {
  deriveBranchMainTenGod,
  deriveLifeStage,
  deriveTenGod,
  formatLifeStageForProse,
  resolveClassicalNatalPatternName,
  resolveTaoHuaBranch,
  resolveWealthTreasuryStatus,
  resolveYiMaBranch,
} from './baziDynamicsEngine';
import { computePersonalKua, resolveBirthBaziYear } from './xuankongEngine';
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
  water: '临水散步、深睡蓄液、安静独处与降温留白',
  metal: '整理空间秩序、断舍离清清单、利落收尾与低噪专注',
  earth: '规律饮食作息、户外接地步行、温和拉伸与稳定日常',
  wood: '晨间舒展透风、亲近林荫绿意、阅读写作与轻有氧',
  fire: '日光户外活动、适度出汗、与同频挚友畅聊及热情表达',
};

/** 10 Heavenly Stems (十天干) innate temperament, stamina & blindspot profile */
const DAY_MASTER_PROFILE: Record<
  string,
  {
    imagery: string;
    vitalityNote: string;
    vitalityWatch: string;
    careerDrive: string;
  }
> = {
  甲: {
    imagery: '参天栋梁木，自带向上破土与扛旗担当',
    vitalityNote: '阳木气脉偏直上生发，白天活力强但硬撑过久易肩颈紧绷',
    vitalityWatch: '忌长期憋闷硬顶、缺乏舒展拉伸；给筋骨和视线定期留出户外放空时间',
    careerDrive: '偏爱主导方向、搭建从无到有的主干项目',
  },
  乙: {
    imagery: '柔韧藤蔓木，善借风势、以柔克刚且适应力极强',
    vitalityNote: '阴木体质偏灵敏细腻，对环境温度与情绪氛围反应很快',
    vitalityWatch: '忌思虑反复牵挂或同时照顾太多人情绪；学会及时抽离消耗型社交',
    careerDrive: '擅长顺势整合、柔性谈判与跨界协同借力',
  },
  丙: {
    imagery: '烈日骄阳火，热忱爽朗、自带聚光灯与感染力',
    vitalityNote: '阳火精力爆发度高、上手极快，但燃烧过猛容易午后或深夜断电',
    vitalityWatch: '忌连夜高亢刷屏和情绪大起大落；午间闭目小憩 15 分钟最能稳住心神',
    careerDrive: '擅长台前宣讲、团队点燃与扩大公共可见度',
  },
  丁: {
    imagery: '静夜烛光火，专注温润、穿透细节且极有后劲',
    vitalityNote: '阴火耐力靠“心静则明”，夜间灵感虽旺但长期熬夜最损精气',
    vitalityWatch: '忌用咖啡和熬夜透支深夜脑力；固定 23 点前收网入睡能守住持久专注力',
    careerDrive: '擅长深度打磨作品、精细洞察与暗线策谋',
  },
  戊: {
    imagery: '厚重山岳土，沉稳可托、重承诺且天生能压阵',
    vitalityNote: '阳土底盘厚实耐熬，往往不显疲态却容易把疲劳悄悄攒成滞重感',
    vitalityWatch: '忌久坐不动与饮食过晚过重；每周固定两次出汗步行让气血循环松动',
    careerDrive: '擅长长线筑基、资源托管与大型项目稳盘',
  },
  己: {
    imagery: '沃野田园土，包容细致、善孵化培育且落地极稳',
    vitalityNote: '阴土体能偏温和绵长，消化与作息节律直接决定全天状态',
    vitalityWatch: '忌琐事缠身导致饮食不定时、脑中念头打结；三餐规律与精简清单最养人',
    careerDrive: '擅长精细运营、内容孵化与团队后勤稳控',
  },
  庚: {
    imagery: '刚毅斧钺金，果断利落、讲效率且敢切硬骨头',
    vitalityNote: '阳金抗压爆发力强、讲求干脆利落，但长期紧绷易呼吸偏浅、心火偏燥',
    vitalityWatch: '忌全程高强度紧绷不松弦；用规律力量训练与深呼吸引导把压力彻底泄出',
    careerDrive: '擅长破局攻坚、制度改革与关键节点拍板',
  },
  辛: {
    imagery: '温润珠玉金，重质感分寸、审美敏锐且自带精算力',
    vitalityNote: '阴金对作息秩序、空气清润与感官舒适度极为敏感',
    vitalityWatch: '忌在嘈杂混乱与熬夜透支里强行输出；保持环境清朗整洁与规律睡眠最提神',
    careerDrive: '擅长精品打磨、高溢价专业服务与精准风控',
  },
  壬: {
    imagery: '奔腾江河水，格局开阔、思维流动且敢闯大局',
    vitalityNote: '阳水精力随兴趣和流动感起伏，停滞无聊反而比忙碌更容易疲惫',
    vitalityWatch: '忌作息昼夜颠倒与精力四处分散；给流动的灵感设一条清晰每日作息锚点',
    careerDrive: '擅长跨界拓局、信息套利与高弹性商业模式',
  },
  癸: {
    imagery: '清润雨露水，直觉幽微、润物无声且洞察人心',
    vitalityNote: '阴水精力如蓄水池，安静独处时回血极快，高噪社交则会迅速耗电',
    vitalityWatch: '忌情绪内耗叠加熬夜刷信息流；晚间泡脚静听音乐与足量睡眠是你的核心续航阀',
    careerDrive: '擅长深度顾问、幕后军师与细腻感知型创作',
  },
};

/** 14 ZiWei Major Stars + Empty Palace rich multi-arena profiles */
const ZIWEI_STAR_PROFILES: Record<
  string,
  {
    talent: string;
    talentStyle: string;
    talentLever: string;
    talentWatch: string;
    wealthTone: string;
    careerTone: string;
    loveTone: string;
    innerTone: string;
  }
> = {
  紫微: {
    talent: '统筹定调与大局掌控',
    talentStyle: '自带中枢气场，能迅速看清全局结构并统筹高阶资源',
    talentLever: '主动承担跨模块总负责或核心决策位，借大局判断力放大个人杠杆',
    talentWatch: '忌因耳根偏硬或凡事求完美而迟迟不放权，学会抓大放小、信任核心副手',
    wealthTone: '偏重体面大盘、品牌溢价与高层资源配置',
    careerTone: '适合掌舵管理、核心架构或独立品牌主理',
    loveTone: '在感情中看重相互尊重与旗鼓相当的格局感',
    innerTone: '内里自尊心强，需要“掌控节奏与被认真倾听”才能彻底放松',
  },
  天机: {
    talent: '策略推演与机变策划',
    talentStyle: '大脑多线程运转极快，擅长在复杂变化里找出四两拨千斤的巧路',
    talentLever: '聚焦方案策划、产品设计、咨询顾问或系统拆解，把点子沉淀为方法论',
    talentWatch: '忌想法切换太快导致半途换道，用“90 天单主线锁定”把聪明变成复利',
    wealthTone: '靠智识策划、信息差与灵活多渠道流动生财',
    careerTone: '适合军师策谋、产品研发、技术架构或咨询',
    loveTone: '情感偏重思想同频与聊天有火花，讨厌沉闷僵化',
    innerTone: '脑内思绪极密，睡前把待办写清落纸最能止住空转焦虑',
  },
  太阳: {
    talent: '公开表达与点燃凝聚',
    talentStyle: '自带光明号召力，越站在台前分享、授课或带队越能激发状态',
    talentLever: '善用公开演讲、内容传播、商务拓客或团队引领，把个人影响力做成资产',
    talentWatch: '忌过度照顾别人面子而大包大揽，留出只属于自己的安静充电时间',
    wealthTone: '先立名声与可见度、再借公开口碑自然转化为收入',
    careerTone: '适合公关传播、业务领军、教育培训或大众品牌',
    loveTone: '付出大方直率、喜欢明朗坦诚的互动氛围',
    innerTone: '平时爱扛事撑场，越疲惫越需要放下“强撑人设”去晒太阳或找挚友倾诉',
  },
  武曲: {
    talent: '实干执行与财务精算',
    talentStyle: '务实果决重结果，对数字、成本回报与硬核交付有天然准星',
    talentLever: '直奔可量化成果的高回报赛道（金融、运营、实业、硬核交付），靠真本事拿溢价',
    talentWatch: '忌沟通太直白硬邦邦忽略人情温度，关键协作前多给 2 句铺垫事半功倍',
    wealthTone: '天生重现金流实效、擅长精算增厚资产底仓',
    careerTone: '适合财务金融、项目交付、实体运营与硬核工程',
    loveTone: '爱意藏在实际担当与长久兑现里，不善花哨甜言',
    innerTone: '压力大时习惯埋头做事，适当放慢效率和做点纯粹无功利的小爱好最解压',
  },
  天同: {
    talent: '共情审美与柔性协调',
    talentStyle: '亲和温润懂人心，擅长在轻松舒展的氛围里化解摩擦、孵化好体验',
    talentLever: '切入体验设计、文创美学、社群服务、心理与用户洞察领域，以柔润赢得高黏性',
    talentWatch: '忌因追求舒服而拖延棘手决断，用“外部温和截止期”帮自己准时启动',
    wealthTone: '偏细水长流、靠舒适口碑与生活美学服务聚财',
    careerTone: '适合体验设计、内容文创、服务品牌或柔性协调岗',
    loveTone: '温柔重陪伴与情绪舒适度，最怕冷暴力与剑拔弩张',
    innerTone: '天生懂享受生活细节，一顿好饭、好音乐与松弛散步即可迅速满血',
  },
  廉贞: {
    talent: '精准风控与高敏破局',
    talentStyle: '审美锐度与原则底线兼备，既能处理复杂公关又能守住关键红线',
    talentLever: '深耕公关商务、法务合规、设计美学或精密操盘，用敏锐度拿捏复杂局势',
    talentWatch: '忌在在意的事上钻牛角尖、自我拉扯，学会区分“核心底线”与“无关细节”',
    wealthTone: '擅长借审美溢价、商务斡旋与资源撮合变现',
    careerTone: '适合商务公关、创意总监、合规风控或高敏操盘',
    loveTone: '情感浓度高、爱憎分明且很看重精神忠诚与质感',
    innerTone: '内心波澜往往比外表深，定期用艺术、书写或运动疏导情绪积压极关键',
  },
  天府: {
    talent: '稳盘蓄财与系统守成',
    talentStyle: '沉稳包容有底气，极擅长把零散战果沉淀成长期护城河与稳定体系',
    talentLever: '担当资源总管、资产配置、运营稳盘或成熟业务放大，稳中求厚最能出彩',
    talentWatch: '忌过于求稳保守而错过早期新机会，拿出 15% 预算试水新趋势即可兼顾攻守',
    wealthTone: '天生守财蓄库力强，重资产安全垫与长期复利积累',
    careerTone: '适合运营管理、资产配置、大型组织稳盘与品牌沉淀',
    loveTone: '偏重安稳踏实、生活品质与长期可靠的伴侣感',
    innerTone: '自带心理安全垫，规律有序的居家环境与品质生活能让你迅速回稳',
  },
  太阴: {
    talent: '细腻洞察与深耕积累',
    talentStyle: '感受力与细节捕捉力出众，耐得住静心沉淀、靠时间酿出深厚复利',
    talentLever: '深耕内容创作、数据分析、美学品牌、心理研究或长期投资，静水流深最值钱',
    talentWatch: '忌把别人无心的话反复往心里去，区分客观事实与脑补情绪能省下大半心力',
    wealthTone: '偏计划型蓄水、不动产/长线复利与细腻专业服务',
    careerTone: '适合内容研究、美学设计、财务规划与幕后深耕',
    loveTone: '细腻体贴重灵魂默契，需要温柔笃定的情绪回应',
    innerTone: '夜静独处、文字阅读与温柔水景是你最深层的精神栖息地',
  },
  贪狼: {
    talent: '跨界链接与多才开拓',
    talentStyle: '好奇心与人脉磁力旺盛，天生擅长把不同技能、兴趣和圈层跨界变现',
    talentLever: '大胆走“多技能组合 + 社交破圈”路线，做新消费、市场拓展或超级连接者',
    talentWatch: '忌同时开太多兴趣副本导致精力摊薄，每年只选 1 个主变现出口深挖到底',
    wealthTone: '偏人脉商机、跨界合作与高弹性爆发型创收',
    careerTone: '适合市场开拓、文娱消费、跨界创业与商务链接',
    loveTone: '魅力鲜活重互动新鲜感，彼此保持共同成长最保鲜',
    innerTone: '渴望新鲜体验与自我探索，定期学一项新技能或短途换场最能重启热情',
  },
  巨门: {
    talent: '深度剖析与专业说服',
    talentStyle: '擅长抽丝剥茧追问本质，靠口才、研究、咨询与硬核专业壁垒立身',
    talentLever: '围绕咨询、法律、科研、深度自媒体或高客单专业顾问打造个人话语权',
    talentWatch: '忌在日常闲聊中下意识挑错反驳，把犀利留给专业破题、把温和留给亲近的人',
    wealthTone: '靠专业嘴皮子、深度调研与解决疑难杂症拿高酬',
    careerTone: '适合咨询顾问、法务审计、学术研究与深度内容',
    loveTone: '看重坦诚深聊与说理通透，切忌猜忌闷在心里不说',
    innerTone: '思辨欲强且警惕度高，找一位能接住深度对话的知己或写复盘日记最释压',
  },
  天相: {
    talent: '辅佐协调与品牌口碑',
    talentStyle: '讲究分寸秩序与体面平衡，是极佳的桥梁型管理者与核心合伙搭档',
    talentLever: '发挥你的协调公信力与细节把关优势，做高价值合伙人、项目经理或品牌操盘',
    talentWatch: '忌因为太顾全大局而委屈自己或不敢亮明主见，关键利益处要坚定表态',
    wealthTone: '靠稳定信誉、优质客户续约与专业背书稳健进账',
    careerTone: '适合核心合伙人、项目管理、人事行政与高端服务',
    loveTone: '重视礼节体面、彼此照顾与稳定的生活默契',
    innerTone: '需要秩序感与融洽氛围，远离是非纷争、置身审美整洁的空间最养心',
  },
  天梁: {
    talent: '经验护航与顾问解难',
    talentStyle: '自带稳重长者气与原则底线，擅长复盘排雷、教学辅导与风控顾问',
    talentLever: '立足顾问、风控、医疗健康管理、教育导师或行业标准制定，越沉淀越吃香',
    talentWatch: '忌习惯性替他人操心说教，把好建议留给主动向你求助的人更省力受敬',
    wealthTone: '偏专业顾问费、资质壁垒与先稳风控后求收益',
    careerTone: '适合行业顾问、审计风控、教学传承与公共服务',
    loveTone: '带着照顾与责任感去爱人，记得给彼此留出轻松玩闹的空间',
    innerTone: '内心追求清静正直，阅读经典、山林徒步与规律简朴生活能迅速安神',
  },
  七杀: {
    talent: '单点攻坚与破旧立新',
    talentStyle: '独立果敢不畏硬仗，越是开荒期、转折期或高压任务越能激发高燃战力',
    talentLever: '主动接手从 0 到 1 开荒、高难度业务突破或独立负责一条线，用战果说话',
    talentWatch: '忌独自扛下所有压力不求助，学会搭配一位稳健型搭档做节奏缓冲',
    wealthTone: '偏阶段性高爆发、独立操盘与敢于决断的战果红利',
    careerTone: '适合独立创业、业务开荒、一线攻坚与危机重塑',
    loveTone: '爱得干脆利落不拖泥带水，需要独立且能并肩作战的伴侣',
    innerTone: '压力大时骨子里不服输，痛快运动流汗或彻底独处清空思绪最能卸压',
  },
  破军: {
    talent: '先锋重塑与打破常规',
    talentStyle: '不甘平庸敢于推倒重来，天生拥有重塑旧模式、开辟新赛道的先锋魄力',
    talentLever: '瞄准行业转型期、产品重构或创新赛道，把你的“敢变敢破”变成稀缺生产力',
    talentWatch: '忌在旧成果尚未收尾变现前就急于全部推翻，先落袋再迭代更稳赢',
    wealthTone: '先投入破局、后借模式升级实现跨越式回报，务必守住应急底仓',
    careerTone: '适合创新孵化、转型操盘、先锋设计与跨界破冰',
    loveTone: '追求刻骨铭心与真实鲜活，忌一潭死水式的敷衍应付',
    innerTone: '内心总有想突破现状的火苗，通过旅行换境、创意手作或体能释放把躁动化为灵感',
  },
  '空宫（借对宫）': {
    talent: '灵动借势与多面适配',
    talentStyle: '命宫空灵如镜，可塑性极强，遇到高能平台与优秀搭档时成长速度惊人',
    talentLever: '精选高势能环境、好老师与强互补拍档，你极擅长吸收各家所长融会贯通',
    talentWatch: '忌随大流摇摆不定，每隔半年复盘一次“我真正想要的主线”稳住内核',
    wealthTone: '弹性极高，紧跟高景气平台或优质合伙项目最易起势',
    careerTone: '适合跨界整合、灵活协作与借大平台快速跃升',
    loveTone: '对伴侣气场敏感度高，选对情绪稳定、正向滋养的人尤为关键',
    innerTone: '心境易受环境气氛感染，主动布置明亮舒心的日常空间能立刻拉升状态',
  },
};

/** 12 Zodiac sign nuanced profiles for Mercury (logic), Moon (emotion), ASC (social) */
const ZODIAC_PROFILE: Record<
  string,
  {
    short: string;
    mercuryStyle: string;
    mercuryWatch: string;
    moonNeed: string;
    ascStyle: string;
    ascStrategy: string;
  }
> = {
  白羊座: {
    short: '白羊',
    mercuryStyle: '直击重点、反应极快且敢于先说先试',
    mercuryWatch: '防结论下得太快漏掉边界条件，关键方案多留 10 分钟复核细节',
    moonNeed: '情绪来去爽快，需要被直白回应和痛快释放空间',
    ascStyle: '率真干脆、自带破冰先锋感',
    ascStrategy: '用你的爽朗主动率先破冰，再借后续靠谱交付把初次好感变成长期信任',
  },
  金牛座: {
    short: '金牛',
    mercuryStyle: '沉稳务实、重可行性与性价比推演',
    mercuryWatch: '防思路定型后抗拒新工具，偶尔听取反方意见能打破路径依赖',
    moonNeed: '看重稳定踏实、物质安全感与温柔长情的日常陪伴',
    ascStyle: '从容可靠、自带让人安心的稳重气场',
    ascStrategy: '靠“言出必行、细水长流”的可靠口碑沉淀核心圈子，时间越久人脉越值钱',
  },
  双子座: {
    short: '双子',
    mercuryStyle: '思维敏捷多线并行、擅长类比串联与精准表达',
    mercuryWatch: '防信息摄入过载导致注意力分散，每天只聚焦 1 个深度命题做透',
    moonNeed: '渴望高频交流、被理解脑洞并保有轻盈呼吸感',
    ascStyle: '机灵健谈、极易与不同圈层快速搭话',
    ascStrategy: '做朋友圈里的信息枢纽与跨界连接者，定期帮好资源互相牵线自然迎来贵人回流',
  },
  巨蟹座: {
    short: '巨蟹',
    mercuryStyle: '记忆力与语境感知敏锐、善从人情与历史脉络找解法',
    mercuryWatch: '防把客观讨论带入情绪防卫，做决策时先写下冷数据再结合直觉',
    moonNeed: '需要深度归属感、情绪被温柔接住与安心的后方港湾',
    ascStyle: '温和亲切、让人不自觉卸下防备',
    ascStrategy: '经营高信任度的“核心熟人圈与深度盟友”，真诚照顾细节会换来极强长期支持',
  },
  狮子座: {
    short: '狮子',
    mercuryStyle: '抓大放小、叙事有画面感且擅长提炼主张',
    mercuryWatch: '防过度坚持己见忽略微小反馈，善用团队里的细节高手帮你把关落地',
    moonNeed: '需要被真诚欣赏、被偏爱认可与大方热烈的回应',
    ascStyle: '大方明朗、自带舞台感与信赖号召力',
    ascStrategy: '敢于在关键场合主动站出来牵头组织或分享见解，亮眼表达会直接吸引同频贵人',
  },
  处女座: {
    short: '处女',
    mercuryStyle: '条理严密、细节纠错与流程拆解力一流',
    mercuryWatch: '防陷入细节完美主义拖慢整体上线，先跑通 80 分主流程再逐轮打磨',
    moonNeed: '通过把生活理顺、彼此靠谱互助来确认安心与爱意',
    ascStyle: '清爽克制、专业细致让人一眼觉得靠谱',
    ascStrategy: '用“帮人把混乱理清晰”的专业度赢取核心信任，高标准圈层最容易赏识你',
  },
  天秤座: {
    short: '天秤',
    mercuryStyle: '擅长多角度权衡利弊、找寻各方共赢的平衡解',
    mercuryWatch: '防反复权衡错失最佳窗口，给重要选择设一个明确的拍板倒计时',
    moonNeed: '需要审美愉悦、和平对等与高质量的双向陪伴',
    ascStyle: '优雅得体、天生自带润滑剂般的社交亲和力',
    ascStrategy: '发挥你的撮合协调天赋，在商务谈判、合作对接与圈层共建中极易结识大贵人',
  },
  天蝎座: {
    short: '天蝎',
    mercuryStyle: '穿透表象直击底层动机、擅长深度研究与秘密复盘',
    mercuryWatch: '防过度预设风险而迟迟不信任，用小步试合作验证对方比单靠猜测更准',
    moonNeed: '追求深度交心与绝对忠诚，拒绝敷衍和肤浅寒暄',
    ascStyle: '沉静有锋芒、自带神秘辨识度与精准识人眼力',
    ascStrategy: '不必勉强应酬无效大场，精挑 5–8 位深度互信的核心盟友，一次深聊胜过百场泛交',
  },
  射手座: {
    short: '射手',
    mercuryStyle: '视野宏大、擅长提炼规律趋势与跨领域迁移',
    mercuryWatch: '防只谈愿景忽略执行排期，把宏大灵感拆成每周可验收的小里程碑',
    moonNeed: '需要共同探索世界的自由感、坦荡幽默与成长空间',
    ascStyle: '豁达开朗、自带乐观感染力与远方机缘',
    ascStrategy: '多走向外地交流、行业峰会或跨界社群，远方与异域圈层往往藏着你的大机会',
  },
  摩羯座: {
    short: '摩羯',
    mercuryStyle: '结构严谨、目标导向极强且善做长周期推演',
    mercuryWatch: '防思维过于保守压抑新解法，定期接触跨行业案例给系统注入新鲜灵感',
    moonNeed: '爱意沉稳克制，靠长久靠谱的行动和共同担当建立安全感',
    ascStyle: '干练沉稳、自带专业权威与值得托付的分量',
    ascStrategy: '多与行业前辈、实干派掌舵者深度交流，你的稳重踏实最容易赢得资深贵人提携',
  },
  水瓶座: {
    short: '水瓶',
    mercuryStyle: '跳脱常规、擅长独立抽象建模与前瞻性破壁思考',
    mercuryWatch: '防观点太超前让旁人一时听不懂，用通俗案例做桥梁能让好想法顺利落地',
    moonNeed: '重视精神独立、被尊重独特怪癖与志同道合的友谊感',
    ascStyle: '清爽独立、不随波逐流且自带独特辨识度',
    ascStrategy: '活跃在前沿兴趣社群、创意/科技圈层，志同道合的异类同盟就是你的最佳助力',
  },
  双鱼座: {
    short: '双鱼',
    mercuryStyle: '直觉联想与画面共情力极强、善抓隐性情绪与创意灵感',
    mercuryWatch: '防思路发散边界模糊，重要讨论随手记 3 条核心结论锚定落地',
    moonNeed: '极其细腻浪漫，需要温柔包容的共振与心灵滋养空间',
    ascStyle: '柔和灵动、共情力强且极易拉近心理距离',
    ascStrategy: '用真诚共情与美学感染力吸引同频伙伴，同时守住合作界限远离消耗型关系',
  },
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
  domicile: 12,
  exaltation: 9,
  peregrine: 0,
  detriment: -6,
  fall: -7,
};

const BRIGHTNESS_SCORE: Readonly<Record<string, number>> = {
  庙: 5,
  旺: 3,
  得: 1,
  利: 0,
  平: 0,
  不: -3,
  陷: -5,
};

const STRONG_LIFE_STAGES = new Set<BaZiLifeStage>(['长生', '冠带', '临官', '帝旺', '养']);
const REST_LIFE_STAGES = new Set<BaZiLifeStage>(['衰', '病', '死', '墓', '绝']);

function clampScore(v: number): number {
  if (!Number.isFinite(v)) return 64;
  return Math.max(30, Math.min(95, Math.round(v)));
}

function tierOf(score: number): NatalEnergyDimensionV4['tierLabel'] {
  if (score >= 78) return '原生高能长板';
  if (score >= 62) return '稳健均衡底盘';
  return '敏锐蓄能区';
}

function getZiWeiPalace(chart: ZiWeiChartV35, name: ZiWeiPalaceName): ZiWeiPalaceV35 | undefined {
  return chart.palaces.find((p) => p.name === name);
}

function getEffectiveMajorStars(palace?: ZiWeiPalaceV35): { stars: string[]; weight: number } {
  if (!palace) return { stars: [], weight: 0.7 };
  if (palace.majorStars.length > 0) {
    return { stars: palace.majorStars, weight: 1.0 };
  }
  return { stars: palace.borrowedMajorStars ?? [], weight: 0.7 };
}

function getLeadStar(palace?: ZiWeiPalaceV35): string {
  const { stars } = getEffectiveMajorStars(palace);
  const real = stars.find((s) => ZIWEI_STAR_PROFILES[s] && s !== '空宫（借对宫）');
  return real ?? '空宫（借对宫）';
}

function starsLabel(palace?: ZiWeiPalaceV35): string {
  if (!palace) return '空宫借势';
  if (palace.majorStars.length > 0) {
    return palace.majorStars.join('·');
  }
  const borrowed = palace.borrowedMajorStars ?? [];
  return borrowed.length > 0 ? `借对宫${borrowed.join('·')}` : '空宫守静';
}

function hasAnyStar(palace: ZiWeiPalaceV35 | undefined, stars: readonly string[]): boolean {
  if (!palace) return false;
  const eff = getEffectiveMajorStars(palace).stars;
  return [...eff, ...palace.assistantStars].some((s) => stars.includes(s));
}

function palaceQualityDelta(palace?: ZiWeiPalaceV35): number {
  if (!palace) return 0;
  const { stars, weight } = getEffectiveMajorStars(palace);
  let brightDelta = 0;
  if (palace.majorStars.length > 0 && palace.majorStarBrightness) {
    for (const s of stars) {
      brightDelta += BRIGHTNESS_SCORE[palace.majorStarBrightness[s] ?? '平'] ?? 0;
    }
  }
  const maleficPenalty = Math.min(6, (palace.maleficStars?.length ?? 0) * 2.2);
  const auspBonus = Math.min(5, (palace.auspiciousStars?.length ?? 0) * 1.4);
  return (brightDelta * 0.75 + auspBonus - maleficPenalty) * weight;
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

const BENEFIC_BODIES = new Set<string>(['Sun', 'Moon', 'Venus', 'Jupiter', 'Mercury']);
const MALEFIC_BODIES = new Set<string>(['Saturn', 'Mars', 'Pluto']);

function scoreHouseOccupancy(layer2: MetaphysicsFusionPayload, houses: readonly number[]): number {
  let score = 0;
  for (const h of layer2.wheelAlignment.wholeSignHouses) {
    if (!houses.includes(h.houseNumber)) continue;
    for (const body of h.bodiesInHouse) {
      if (BENEFIC_BODIES.has(body)) score += 2.6;
      else if (MALEFIC_BODIES.has(body)) score -= 1.4;
      else score += 0.5;
    }
  }
  return Math.max(-5, Math.min(8, score));
}

interface NatalWesternAspectSummary {
  sunSaturnHard: boolean;
  moonHard: boolean;
  venusHard: boolean;
  mercuryHard: boolean;
  hardTags: string[];
}

function computeNatalWesternAspects(layer1: PhysicalAstroPayload): NatalWesternAspectSummary {
  const geo = layer1.geocentric;
  const sep = (a: keyof typeof geo, b: keyof typeof geo): number => {
    const d = Math.abs(geo[a].apparentEclipticLongitudeDeg - geo[b].apparentEclipticLongitudeDeg) % 360;
    return d > 180 ? 360 - d : d;
  };
  const isHard = (a: keyof typeof geo, b: keyof typeof geo, orb = 7.5): { hit: boolean; deg: string } => {
    const d = sep(a, b);
    if (d <= orb) return { hit: true, deg: '合' }; // Malefic conjunction explicitly counted as tension!
    if (Math.abs(d - 90) <= orb) return { hit: true, deg: '刑' };
    if (Math.abs(d - 180) <= orb) return { hit: true, deg: '冲' };
    return { hit: false, deg: '' };
  };

  const hardTags: string[] = [];
  const ss = isHard('Sun', 'Saturn');
  if (ss.hit) hardTags.push(`日土${ss.deg}`);
  const mp = isHard('Moon', 'Pluto');
  const ms = isHard('Moon', 'Saturn');
  const mm = isHard('Moon', 'Mars');
  if (mp.hit) hardTags.push(`月冥${mp.deg}`);
  if (ms.hit) hardTags.push(`月土${ms.deg}`);
  if (mm.hit) hardTags.push(`月火${mm.deg}`);
  const vm = isHard('Venus', 'Mars');
  const vs = isHard('Venus', 'Saturn');
  const vp = isHard('Venus', 'Pluto');
  if (vm.hit) hardTags.push(`金火${vm.deg}`);
  if (vs.hit) hardTags.push(`金土${vs.deg}`);
  if (vp.hit) hardTags.push(`金冥${vp.deg}`);
  const mercS = isHard('Mercury', 'Saturn', 6.5);
  const mercN = isHard('Mercury', 'Neptune', 6.5);
  const mercU = isHard('Mercury', 'Uranus', 6.5);
  if (mercS.hit) hardTags.push(`水土${mercS.deg}`);
  if (mercN.hit) hardTags.push(`水海${mercN.deg}`);
  if (mercU.hit) hardTags.push(`水天${mercU.deg}`);

  return {
    sunSaturnHard: ss.hit,
    moonHard: mp.hit || ms.hit || mm.hit,
    venusHard: vm.hit || vs.hit || vp.hit,
    mercuryHard: mercS.hit || mercN.hit || mercU.hit,
    hardTags,
  };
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
      counts[deriveTenGod(dm, p.stem)] += 1.2;
    }
    const branchMain = deriveBranchMainTenGod(dm, p.branch);
    counts[branchMain] += i === 1 ? 1.6 : 1.0;
    for (const h of p.hiddenStems) {
      if (h.role !== 'main') {
        counts[deriveTenGod(dm, h.stem)] += 0.35;
      }
    }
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

function zodiacInfo(zodiacCn?: string) {
  return ZODIAC_PROFILE[zodiacCn ?? '巨蟹座'] ?? ZODIAC_PROFILE['巨蟹座']!;
}

/**
 * Pure Layer-3 deterministic engine computing Act 2's deeply personalized
 * 8-Dimension Personal Natal Basic Profile (本命基本盘 · 财富 / 身体 / 情感 / 逻辑思维 / 核心天赋 / 事业格局 / 贵人社交 / 抗压回血)
 * synthesizing 10 Day Masters × BaZi Structures × 14 ZiWei Major Stars × 12 Zodiac Signs × Whole-Sign Houses × Personal Kua.
 */
export function computePersonalNatalProfileV4(
  layer1: PhysicalAstroPayload,
  layer2: MetaphysicsFusionPayload,
  existingZiWei?: ZiWeiChartV35,
): PersonalNatalProfileV4 {
  const { bazi, quantification, resonanceProfiles, balanceNeed, wheelAlignment } = layer2;
  const isMale = layer1.input.gender === 'male';
  const ziwei =
    existingZiWei ??
    computeZiWeiChart(layer1.time, layer1.input.ziHourSect ?? 2, layer1.input.gender);
  const birthYearBazi = resolveBirthBaziYear(layer1.input.year, bazi.pillars.year);
  const kua = computePersonalKua(birthYearBazi, layer1.input.gender);

  const dmStem = bazi.dayMaster.stem;
  const dmEl = bazi.dayMaster.element;
  const dmElCn = WUXING_CN[dmEl];
  const dmInfo = DAY_MASTER_PROFILE[dmStem] ?? DAY_MASTER_PROFILE['辛']!;

  const monthMainGod = deriveBranchMainTenGod(dmStem, bazi.pillars.month.branch);
  const classicalPatternName = resolveClassicalNatalPatternName(bazi, balanceNeed);
  const dayBranchGod = deriveBranchMainTenGod(dmStem, bazi.pillars.day.branch);
  const hourStemGod = deriveTenGod(dmStem, bazi.pillars.hour.stem);
  const dayLifeStage = deriveLifeStage(dmStem, bazi.pillars.day.branch);
  const monthLifeStage = deriveLifeStage(dmStem, bazi.pillars.month.branch);
  const tenGods = collectNatalTenGods(bazi);
  const pct = quantification.normalizedPercentages;

  // Track revealed heavenly stems & month/day main branches for genuine pattern & conflict checks (no hidden residual faking!)
  const revealedTenGods = new Set<BaZiTenGod>([
    deriveTenGod(dmStem, bazi.pillars.year.stem),
    deriveTenGod(dmStem, bazi.pillars.month.stem),
    deriveTenGod(dmStem, bazi.pillars.hour.stem),
  ]);
  const prominentTenGods = new Set<BaZiTenGod>([
    ...revealedTenGods,
    monthMainGod,
    dayBranchGod,
  ]);
  const isRevealedOrMonth = (g: BaZiTenGod) => revealedTenGods.has(g) || monthMainGod === g;

  const outputEl = GENERATES[dmEl]; // 食伤
  const wealthEl = CONTROLS[dmEl]; // 财星
  const careerEl = (Object.keys(CONTROLS) as WuXing[]).find((k) => CONTROLS[k] === dmEl) ?? 'metal'; // 官杀
  const resourceEl = (Object.keys(GENERATES) as WuXing[]).find((k) => GENERATES[k] === dmEl) ?? 'earth'; // 印星

  const wealthPct = Number.isFinite(pct[wealthEl]) ? pct[wealthEl] : 20;
  const outputPct = Number.isFinite(pct[outputEl]) ? pct[outputEl] : 20;
  const resourcePct = Number.isFinite(pct[resourceEl]) ? pct[resourceEl] : 20;
  const careerPct = Number.isFinite(pct[careerEl]) ? pct[careerEl] : 20;
  const wealthSum = tenGods.正财 + tenGods.偏财;
  const outputSum = tenGods.食神 + tenGods.伤官;
  const peerSum = tenGods.比肩 + tenGods.劫财;
  const resourceSum = tenGods.正印 + tenGods.偏印;
  const isRegularChart = !balanceNeed.specialPattern || balanceNeed.specialPattern.type === 'regular';

  const sunQ = getQiZheng(layer2, 'Sun');
  const moonQ = getQiZheng(layer2, 'Moon');
  const mercQ = getQiZheng(layer2, 'Mercury');
  const venusQ = getQiZheng(layer2, 'Venus');
  const marsQ = getQiZheng(layer2, 'Mars');
  const jupQ = getQiZheng(layer2, 'Jupiter');
  const satQ = getQiZheng(layer2, 'Saturn');
  const westernAspects = computeNatalWesternAspects(layer1);

  const ascHouse = wheelAlignment.wholeSignHouses[0];
  const ascSignCn = ascHouse?.zodiacCn ?? '天蝎座';
  const ascInfo = zodiacInfo(ascSignCn);
  const sunInfo = zodiacInfo(sunQ?.zodiacCn);
  const moonInfo = zodiacInfo(moonQ?.zodiacCn);
  const mercInfo = zodiacInfo(mercQ?.zodiacCn);
  const venusInfo = zodiacInfo(venusQ?.zodiacCn);
  const moonHouseObj = wheelAlignment.wholeSignHouses.find((h) => h.houseNumber === moonQ?.houseNumber);
  const moonWestEl: WesternElement = moonHouseObj?.westernElement ?? 'water';

  // Natal branch relations & P0-5 exact ShenSha lookup (财库 / 三合局驿马 / 三合局桃花)
  const natalBranches = [
    bazi.pillars.year.branch,
    bazi.pillars.month.branch,
    bazi.pillars.day.branch,
    bazi.pillars.hour.branch,
  ];
  let harmonyCount = 0;
  let totalClashCount = 0;
  let dayClashCount = 0;
  let monthClashCount = 0;
  const seenBranchPair = new Set<string>();
  for (let i = 0; i < natalBranches.length; i += 1) {
    for (let j = i + 1; j < natalBranches.length; j += 1) {
      const pair = `${natalBranches[i]}${natalBranches[j]}`;
      const normKey = [natalBranches[i]!, natalBranches[j]!].sort().join('');
      if (SIX_HARMONIES.has(pair) && !seenBranchPair.has(`h:${normKey}`)) {
        seenBranchPair.add(`h:${normKey}`);
        harmonyCount += 1;
      }
      if (SIX_CLASHES.has(pair)) {
        totalClashCount += 1;
        if (i === 2 || j === 2) dayClashCount += 1;
        if (i === 1 || j === 1) monthClashCount += 1;
      }
    }
  }

  // P0-5 exact ShenSha lookups
  const wealthTreasury = resolveWealthTreasuryStatus(bazi, wealthPct);
  const hasEffectiveTreasury =
    wealthTreasury.status === 'sealed_treasury' || wealthTreasury.status === 'opened_treasury';
  const yearBranch = natalBranches[0]!;
  const dayBranch = natalBranches[2]!;
  const yimaFromYear = resolveYiMaBranch(yearBranch);
  const yimaFromDay = resolveYiMaBranch(dayBranch);
  const hasYiMa = natalBranches.some(
    (b, idx) => (idx !== 0 && b === yimaFromYear) || (idx !== 2 && b === yimaFromDay),
  );
  const taohuaFromYear = resolveTaoHuaBranch(yearBranch);
  const taohuaFromDay = resolveTaoHuaBranch(dayBranch);
  const hasTaoHua = natalBranches.some(
    (b, idx) => (idx !== 0 && b === taohuaFromYear) || (idx !== 2 && b === taohuaFromDay),
  );

  // Lever 2: Real Natal Structural Conflict Diagnosis (伤官见官 / 枭神夺食 / 官杀混杂 / 阳刃逢冲 / 比劫夺财 / 财多身弱)
  const natalConflicts: string[] = [];
  const hasShangGuanJianGuan =
    isRevealedOrMonth('伤官') &&
    isRevealedOrMonth('正官') &&
    !(revealedTenGods.has('正财') || revealedTenGods.has('偏财'));
  if (hasShangGuanJianGuan) natalConflicts.push('伤官见官');

  const hasXiaoShenDuoShi =
    isRevealedOrMonth('偏印') &&
    isRevealedOrMonth('食神') &&
    !(revealedTenGods.has('偏财') || revealedTenGods.has('正财')) &&
    balanceNeed.scores[resourceEl] < 0.25;
  if (hasXiaoShenDuoShi) natalConflicts.push('枭神夺食');

  const hasGuanShaHunZa =
    prominentTenGods.has('正官') &&
    prominentTenGods.has('七杀') &&
    (revealedTenGods.has('正官') || revealedTenGods.has('七杀'));
  if (hasGuanShaHunZa) natalConflicts.push('官杀混杂');

  const hasYangRenClash =
    bazi.dayMaster.yinYang === 'yang' &&
    ((monthMainGod === '劫财' && monthClashCount > 0) ||
      (dayBranchGod === '劫财' && dayClashCount > 0));
  if (hasYangRenClash) natalConflicts.push('阳刃逢冲');

  const hasBiJieDuoCai =
    isRegularChart &&
    peerSum >= 2.6 &&
    wealthSum >= 0.8 &&
    balanceNeed.scores[dmEl] <= -0.1;
  if (hasBiJieDuoCai) natalConflicts.push('比劫夺财');

  const hasCaiDuoShenRuo =
    isRegularChart &&
    (balanceNeed.dayMasterStrength === 'weak' || balanceNeed.dayMasterStrength === 'very_weak') &&
    wealthPct >= 26 &&
    balanceNeed.scores[wealthEl] <= -0.1;
  if (hasCaiDuoShenRuo) natalConflicts.push('财多身弱');

  const balanceBias = (el: WuXing) => (balanceNeed.scores[el] ?? 0) * 8;

  // ZiWei palaces & lead star profiles
  const zwMing = getZiWeiPalace(ziwei, '命宫');
  const zwWealth = getZiWeiPalace(ziwei, '财帛');
  const zwHealth = getZiWeiPalace(ziwei, '疾厄');
  const zwSpouse = getZiWeiPalace(ziwei, '夫妻');
  const zwCareer = getZiWeiPalace(ziwei, '官禄');
  const zwFriends = getZiWeiPalace(ziwei, '交友');
  const zwTravel = getZiWeiPalace(ziwei, '迁移');
  const zwFortune = getZiWeiPalace(ziwei, '福德');

  const mingLead = ZIWEI_STAR_PROFILES[getLeadStar(zwMing)]!;
  const wealthLead = ZIWEI_STAR_PROFILES[getLeadStar(zwWealth)]!;
  const spouseLead = ZIWEI_STAR_PROFILES[getLeadStar(zwSpouse)]!;
  const careerLead = ZIWEI_STAR_PROFILES[getLeadStar(zwCareer)]!;
  const fortuneLead = ZIWEI_STAR_PROFILES[getLeadStar(zwFortune)]!;

  const resonanceList = Object.values(resonanceProfiles) as PlanetResonanceProfile[];
  const topResonance: PlanetResonanceProfile =
    [...resonanceList].sort((a, b) => b.resonanceWeight - a.resonanceWeight)[0] ?? {
      planet: 'Jupiter',
      easternName: '岁星',
      element: 'wood',
      elementPercentage: 20,
      baseMultiplier: 1,
      motionModifier: 1,
      horizonModifier: 1,
      resonanceWeight: 1,
    };
  const planetCnMap: Record<FivePlanetId, string> = {
    Jupiter: '木星',
    Mars: '火星',
    Saturn: '土星',
    Venus: '金星',
    Mercury: '水星',
  };

  const favCue = buildFavorableCue(balanceNeed);
  const recoveryAct = buildRecoveryAction(balanceNeed);
  const climateLabel = CLIMATE_CN[balanceNeed.seasonalClimate];

  // ============================================================================
  // 1. 财富能量 (wealth — bound to balanceNeed, exact treasury, BiJie/CaiDuoShenRuo)
  // ============================================================================
  const wealthFav = balanceNeed.favorableElements.includes(wealthEl);
  const wealthUnfav = balanceNeed.unfavorableElements.includes(wealthEl);
  const strongCarry =
    !isRegularChart ||
    balanceNeed.dayMasterStrength === 'strong' ||
    balanceNeed.dayMasterStrength === 'very_strong' ||
    balanceNeed.dayMasterStrength === 'balanced';
  const zwWealthStrong = hasAnyStar(zwWealth, ['武曲', '天府', '太阴', '紫微', '天相', '太阳']);
  const zwWealthLuQuan = zwWealth?.natalSiHua.some((t) => t === '化禄' || t === '化权') ?? false;
  const zwWealthJi = zwWealth?.natalSiHua.includes('化忌') ?? false;
  const h28Score = scoreHouseOccupancy(layer2, [2, 8]);
  const venusDig = venusQ ? DIGNITY_BONUS[venusQ.dignity] : 0;
  const jupDig = jupQ ? DIGNITY_BONUS[jupQ.dignity] : 0;

  const wealthRawMass = Math.min(15, wealthPct * 0.42 + wealthSum * 2.6);
  const wealthEffectiveMass = wealthUnfav && !strongCarry ? wealthRawMass * 0.15 : wealthRawMass;

  const wealthScore = clampScore(
    55 +
      wealthEffectiveMass +
      balanceBias(wealthEl) +
      (strongCarry ? 5 : -4) +
      (wealthTreasury.status === 'opened_treasury'
        ? 6
        : wealthTreasury.status === 'sealed_treasury'
          ? 4
          : wealthTreasury.status === 'empty_treasury'
            ? -2
            : 0) -
      (hasBiJieDuoCai ? 6 : 0) -
      (hasCaiDuoShenRuo ? 6 : 0) -
      (hasXiaoShenDuoShi ? 3 : 0) +
      (zwWealthStrong ? 7 * getEffectiveMajorStars(zwWealth).weight : 0) +
      palaceQualityDelta(zwWealth) * 0.55 +
      (zwWealthLuQuan ? 7 : 0) -
      (zwWealthJi ? 6 : 0) +
      (venusDig + jupDig) * 0.38 +
      (getResonanceWeight(resonanceProfiles, 'Venus') - 1) * 6 +
      h28Score,
  );

  let wealthArchetype: string;
  let wealthReadout: string;
  let wealthLever: string;
  let wealthWatch: string;

  if (hasCaiDuoShenRuo || (!strongCarry && wealthSum >= 2.2)) {
    wealthArchetype = '财多身弱 · 借台承财';
    wealthReadout = `原局财气丰沛（${WUXING_CN[wealthEl]}${wealthPct.toFixed(0)}%）但日主偏柔形成承压，紫微财帛宫「${starsLabel(zwWealth)}」${wealthLead.wealthTone}——最适合借成熟平台、专业分工或强搭档放大变现，不宜单打独斗硬扛重资产。`;
    wealthLever = `采用「借船出海」策略：把你擅长的核心环节做成标准化交付，依托大平台流量或资源型合伙人收稳定分成，顺应「${favCue}」稳步做厚底仓。`;
    wealthWatch = `忌看到机会就独自重仓扛风险或垫资揽盘；任何需要前期重投入的合作，必须先设止损上限并有靠谱拍档共担。`;
  } else if (hasBiJieDuoCai) {
    wealthArchetype = '比劫夺财 · 明账守成';
    wealthReadout = `原局比劫气盛且财星易受分流，紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，靠同行协作与人脉开路，但钱财流转快，制度守财比盲目开源更关键。`;
    wealthLever = `将亲密合作转为“明账清晰分润制”，优先做轻资产高周转业务，同时设置独立储备账户减少人情外流。`;
    wealthWatch = `重中之重是防“为哥们义气借贷担保”或合伙前期口头约定不清；越是熟人一起赚钱，账目和退出机制越要白纸黑字写透。`;
  } else if (outputSum >= 1.8 && wealthSum >= 0.8 && (wealthFav || balanceNeed.scores[outputEl] >= -0.05)) {
    wealthArchetype = '食伤生财 · 作品变现';
    wealthReadout = `命局构成「食伤生财」循环，紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，金星落${venusQ?.zodiacCn ?? '金牛座'}第${venusQ?.houseNumber ?? 2}宫——你的收入高度与独特专业作品、内容输出及解题巧思正相关。`;
    wealthLever = `把你的隐性经验打包成可复用的课程、咨询产品、设计方案或技术作品集，持续拉高个人单位时间溢价，让作品替你 24 小时变现。`;
    wealthWatch = `食伤旺者易凭兴致接单或半途嫌麻烦弃坑；把爆款灵感跑完「收款→复盘→复购」闭环，比不断追下一个新点子多赚一倍。`;
  } else if (tenGods.偏财 > tenGods.正财 && tenGods.偏财 >= 1.2) {
    wealthArchetype = hasEffectiveTreasury ? '偏财入库 · 机会配置' : '偏财敏锐 · 跨界创收';
    wealthReadout = `${dmStem}${dmElCn}日主透偏财${wealthTreasury.labelCn ? `且见${wealthTreasury.labelCn}` : ''}，紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，配木星落第${jupQ?.houseNumber ?? 2}宫，对商业风口、副业延展与跨界资源撮合极敏锐。`;
    wealthLever = `主业保稳的同时留 20% 精力切入高弹性副线或项目分红；每笔偏财落袋后立刻划出固定比例转入稳健蓄水池，防止财来财去。`;
    wealthWatch = `忌在行情火热或熟人热情鼓动下盲目加杠杆；偏财型命局最忌“赢三把后一把重仓回吐”，大额决策至少冷静隔夜再定。`;
  } else if (tenGods.正财 >= 1.2) {
    wealthArchetype = '正财得根 · 复利滚雪球';
    wealthReadout = `正财稳立原局${wealthTreasury.labelCn ? `（${wealthTreasury.labelCn}）` : ''}、紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，金星在${venusQ?.zodiacCn ?? '金牛座'}第${venusQ?.houseNumber ?? 2}宫——属于越专注核心主业与长期信誉、资产曲线越陡峭的复利型基本盘。`;
    wealthLever = `建立年度可量化涨薪/提价路径与强制储蓄和现金流分层纪律，围绕核心主业深挖 3 年以上专业护城河，收益会呈现稳健台阶式跃升。`;
    wealthWatch = `防因过于保守错过合理调价与优质跳槽/升级窗口，也忌因不好意思谈钱而长期低估自己专业交付的市场价值。`;
  } else if (peerSum >= 3.0) {
    wealthArchetype = '合作生财 · 分润定界';
    wealthReadout = `原局比劫气盛、紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，靠同行协作、人脉撮合与亲力亲为开路，但钱财流转快，制度守财比拼命开源更关键。`;
    wealthLever = `将亲密合作转为“明账清晰分润制”，优先做轻资产高周转或靠团队规模放大的业务，同时设置独立储备账户减少人情外流。`;
    wealthWatch = `重中之重是防“为哥们义气借贷担保”或合伙前期口头约定不清；越是熟人一起赚钱，账目和退出机制越要白纸黑字写透。`;
  } else {
    wealthArchetype = '以名带利 · 专业换酬';
    wealthReadout = `八字财星含蓄清纯${wealthTreasury.labelCn ? `（${wealthTreasury.labelCn}）` : ''}、紫微财帛「${starsLabel(zwWealth)}」${wealthLead.wealthTone}，配合木星落第${jupQ?.houseNumber ?? 9}宫，你的高收入不靠追风口投机，而是靠建立稀缺权威、信任口碑与专业资格自然变现。`;
    wealthLever = `先投资自身稀缺履历、专业认证与行业代表作，把“让人非找你不可”的信任度立起来，高客单报价与长期顾问机会会水到渠成。`;
    wealthWatch = `忌被旁人短期暴富故事扰乱节奏而盲目跨界投机，也别陷入只顾埋头精进却从不对外展示成果的“酒香巷太深”误区。`;
  }

  const treasuryAnchorTag =
    wealthTreasury.status === 'opened_treasury'
      ? `/${wealthTreasury.tombBranch}财库逢冲`
      : wealthTreasury.status === 'sealed_treasury'
        ? `/${wealthTreasury.tombBranch}财库`
        : wealthTreasury.status === 'empty_treasury'
          ? `/有库无财`
          : '';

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
      `八字·财(${WUXING_CN[wealthEl]})${wealthPct.toFixed(0)}%${treasuryAnchorTag}${hasBiJieDuoCai ? '/比劫夺财' : hasCaiDuoShenRuo ? '/财多身弱' : ''}`,
      `紫微·财帛${starsLabel(zwWealth)}${zwWealthLuQuan ? '(禄权)' : zwWealthJi ? '(忌)' : ''}`,
      `星盘·金星${venusInfo.short}${venusQ?.houseNumber ?? 2}宫/木星${jupQ?.houseNumber ?? 2}宫`,
    ],
    leverageAdvice: wealthLever,
    blindspotWatch: wealthWatch,
  };

  // ============================================================================
  // 2. 身体能量 (vitality — fixed very_strong bug, bound to conflicts & Sun-Saturn)
  // ============================================================================
  const maxElPct = Math.max(pct.wood, pct.fire, pct.earth, pct.metal, pct.water);
  const minElPct = Math.min(pct.wood, pct.fire, pct.earth, pct.metal, pct.water);
  const spreadPenalty = maxElPct - minElPct >= 34 ? -6 : maxElPct - minElPct >= 24 ? -2 : 7;
  const climateBonus =
    balanceNeed.seasonalClimate === 'mild_balanced'
      ? 10
      : balanceNeed.seasonalClimate === 'warm_damp'
        ? 2
        : -3;
  const stageBonus =
    (STRONG_LIFE_STAGES.has(dayLifeStage) ? 8 : REST_LIFE_STAGES.has(dayLifeStage) ? -5 : 2) +
    (STRONG_LIFE_STAGES.has(monthLifeStage) ? 5 : -2);
  const sunDig = sunQ ? DIGNITY_BONUS[sunQ.dignity] : 0;
  const marsDig = marsQ ? DIGNITY_BONUS[marsQ.dignity] : 0;
  const zwHealthJi = zwHealth?.natalSiHua.includes('化忌') ?? false;
  const zwHealthKeLu = zwHealth?.natalSiHua.some((t) => t === '化科' || t === '化禄') ?? false;
  const strengthVitalityBonus =
    balanceNeed.dayMasterStrength === 'balanced'
      ? 8
      : balanceNeed.dayMasterStrength === 'strong'
        ? 5
        : balanceNeed.dayMasterStrength === 'very_strong'
          ? 2
          : -5;

  const vitalityScore = clampScore(
    61 +
      spreadPenalty +
      climateBonus +
      stageBonus +
      strengthVitalityBonus -
      totalClashCount * 3 -
      (hasXiaoShenDuoShi ? 6 : 0) -
      (hasYangRenClash ? 7 : 0) -
      (westernAspects.sunSaturnHard ? 5 : 0) +
      palaceQualityDelta(zwHealth) * 0.65 +
      (sunDig + marsDig) * 0.42 +
      (layer1.geocentric.Sun.isAboveHorizon ? 4 : -2) +
      (zwHealthKeLu ? 5 : 0) -
      (zwHealthJi ? 8 : 0),
  );

  const vitalityArchetype =
    balanceNeed.seasonalClimate === 'hot_dry'
      ? '高燃快转 · 忌燥过载'
      : balanceNeed.seasonalClimate === 'cold_wet'
        ? '深沉慢热 · 贵在暖动'
        : balanceNeed.seasonalClimate === 'cold_dry'
          ? '清冽收敛 · 重润重暖'
          : balanceNeed.seasonalClimate === 'warm_damp'
            ? '温润绵长 · 忌滞重疏'
            : vitalityScore >= 76
              ? '底盘稳健 · 续航充沛'
              : '灵敏节律 · 重稳作息';

  const dayLifeStageFriendly = formatLifeStageForProse(dayLifeStage);
  const vitalityDim: NatalEnergyDimensionV4 = {
    id: 'vitality',
    titleCn: '身体能量',
    icon: '❖',
    score: vitalityScore,
    tierLabel: tierOf(vitalityScore),
    accentHex: '#64bfa8',
    styleArchetype: vitalityArchetype,
    oneLineReadout: `${dmInfo.vitalityNote}；生于「${climateLabel}」之令、日坐十二长生·${dayLifeStageFriendly}，紫微疾厄宫见「${starsLabel(zwHealth)}」，太阳落${sunQ?.zodiacCn ?? '巨蟹座'}（${layer1.geocentric.Sun.isAboveHorizon ? '日生盘·精力偏外放' : '夜生盘·精力重内在蓄养'}）。`,
    classicalAnchors: [
      `八字·${dmStem}${dmElCn}/${climateLabel}/${dayLifeStageFriendly}`,
      `紫微·疾厄${starsLabel(zwHealth)}`,
      `星盘·太阳${sunInfo.short}/火星${marsQ?.houseNumber ?? 1}宫`,
    ],
    leverageAdvice: `顺应本命「${favCue}」方向调理日常节律：优先用「${recoveryAct}」给体能校准，配合${layer1.geocentric.Sun.isAboveHorizon ? '上午高光时段集中处理重活、傍晚主动降温收心' : '稳住夜间深度睡眠质量、用温和渐进运动拉升日常体能'}。`,
    blindspotWatch: `${dmInfo.vitalityWatch}（本项仅作传统节律与精力自查参考，非医疗评估）。`,
  };

  // ============================================================================
  // 3. 情感能量 (emotion — male 财星 vs female 官杀 + balanceNeed + Western aspects)
  // ============================================================================
  const zwSpouseWarm = hasAnyStar(zwSpouse, ['天同', '太阴', '天相', '天府', '太阳', '贪狼']);
  const zwSpouseIntense = hasAnyStar(zwSpouse, ['七杀', '破军', '廉贞', '武曲']);
  const moonDig = moonQ ? DIGNITY_BONUS[moonQ.dignity] : 0;
  const h57Score = scoreHouseOccupancy(layer2, [5, 7]);
  const zwSpouseLu = zwSpouse?.natalSiHua.some((t) => t === '化禄' || t === '化科') ?? false;
  const zwSpouseJi = zwSpouse?.natalSiHua.includes('化忌') ?? false;
  const spouseStarEl = isMale ? wealthEl : careerEl;
  const spouseStarFav = balanceNeed.favorableElements.includes(spouseStarEl);
  const genderEmotionPenalty = isMale
    ? (hasBiJieDuoCai ? 6 : 0)
    : (hasShangGuanJianGuan ? 8 : 0) + (hasGuanShaHunZa ? 5 : 0);

  const emotionScore = clampScore(
    60 +
      harmonyCount * 5 -
      dayClashCount * 6 +
      balanceBias(spouseStarEl) * 0.65 +
      (hasTaoHua ? 4 : 0) +
      (zwSpouseWarm ? 8 * getEffectiveMajorStars(zwSpouse).weight : zwSpouseIntense ? 0 : 3) +
      palaceQualityDelta(zwSpouse) * 0.6 +
      (zwSpouseLu ? 6 : 0) -
      (zwSpouseJi ? 6 : 0) -
      genderEmotionPenalty -
      (westernAspects.moonHard ? 5 : 0) -
      (westernAspects.venusHard ? 4 : 0) +
      (venusDig + moonDig) * 0.48 +
      h57Score,
  );

  const dayBranchLoveMap: Record<BaZiTenGod, string> = {
    正财: '日支夫妻宫坐正财，偏重踏实持家与长久生活默契',
    偏财: '日支坐偏财，欣赏大方活络、能一起拓宽眼界的伴侣',
    正官: '日支坐正官，看重伴侣的责任担当、人品秩序与长期承诺',
    七杀: '日支坐七杀，容易被有魄力、气场鲜明的人吸引，磨合期重在收锋互让',
    正印: '日支坐正印，渴望被温暖照料与精神庇护，重视安心稳定的家氛围',
    偏印: '日支坐偏印，精神世界独立深邃，需要彼此保留一定独处与思考空间',
    食神: '日支坐食神，偏爱温和松弛、一起享受美食与生活情调的相处方式',
    伤官: '日支坐伤官，情感真挚且标准不低，欣赏有才华有锋芒的灵魂搭档',
    比肩: '日支坐比肩，关系更像平等并肩的挚友战友，忌一方居高临下管控',
    劫财: '日支坐劫财，互动热烈直率，财务与分工边界讲清会让感情更顺滑',
  };

  const emotionArchetype =
    !isMale && (hasShangGuanJianGuan || hasGuanShaHunZa)
      ? '标准严苛 · 独立磨合'
      : isMale && hasBiJieDuoCai
        ? '重义直率 · 须防分心'
        : zwSpouseIntense
          ? '炙热鲜明 · 重灵魂共振'
          : moonWestEl === 'water'
            ? '深情细腻 · 重情感归属'
            : moonWestEl === 'fire'
              ? '明朗坦荡 · 重双向热情'
              : moonWestEl === 'air'
                ? '精神契合 · 重对话空间'
                : '长情笃定 · 重日常兑现';

  const genderSpouseClause = isMale
    ? `男命以财星（${WUXING_CN[wealthEl]}）观伴侣缘，${hasBiJieDuoCai ? '原局比劫较旺须留意界限感与情绪分担' : spouseStarFav ? '财星合局喜用，关系易互为助力' : '财星偏衡平，细水长流重在共同目标'}`
    : `女命以官杀（${WUXING_CN[careerEl]}）观伴侣缘，${hasShangGuanJianGuan ? '原局见伤官见官，对伴侣原则与细节要求偏高' : hasGuanShaHunZa ? '原局官杀并见，择偶宜厘清核心标准防摇摆' : spouseStarFav ? '官杀合局喜用，易遇稳重互补之伴' : '重精神平等胜过单向迁就'}`;

  const aspectEmotionCue =
    westernAspects.moonHard || westernAspects.venusHard
      ? `（本命见${westernAspects.hardTags.filter((t) => t.startsWith('月') || t.startsWith('金')).slice(0, 2).join('/')}张力相位）`
      : '';

  const emotionDim: NatalEnergyDimensionV4 = {
    id: 'emotion',
    titleCn: '情感能量',
    icon: '♡',
    score: emotionScore,
    tierLabel: tierOf(emotionScore),
    accentHex: '#df8aa0',
    styleArchetype: emotionArchetype,
    oneLineReadout: `${dayBranchLoveMap[dayBranchGod]}；${genderSpouseClause}；紫微夫妻宫坐「${starsLabel(zwSpouse)}」（${spouseLead.loveTone}），月亮在${moonQ?.zodiacCn ?? '巨蟹座'}${aspectEmotionCue}——${moonInfo.moonNeed}。`,
    classicalAnchors: [
      `八字·${isMale ? '男命财星' : '女命官杀'}(${WUXING_CN[spouseStarEl]})/日支${bazi.pillars.day.branch}(${dayBranchGod})${hasTaoHua ? '/带桃花' : ''}${dayClashCount > 0 ? '/日支逢冲' : ''}`,
      `紫微·夫妻${starsLabel(zwSpouse)}${zwSpouseJi ? '(忌)' : ''}`,
      `星盘·月${moonInfo.short}/金${venusInfo.short}${westernAspects.moonHard ? '/月硬相位' : ''}`,
    ],
    leverageAdvice: `金星落${venusQ?.zodiacCn ?? '金牛座'}配月亮${moonInfo.short}：你表达爱意最自然的方式是把「${moonInfo.moonNeed}」主动讲给伴侣听，同时发挥「${spouseLead.loveTone}」特质，用具体约定而非猜测建立深度安全感。`,
    blindspotWatch:
      !isMale && hasShangGuanJianGuan
        ? `原局见「伤官见官」叠加夫妻宫「${starsLabel(zwSpouse)}」，容易一眼看穿伴侣短板并忍不住直言挑刺；把挑剔转为建设性表达，留给彼此三分体面与缓冲最能护住感情温度。`
        : dayClashCount > 0 || zwSpouseJi || westernAspects.moonHard
          ? `原局日支逢冲、夫妻宫化忌或月亮带硬相位，压力大时易把对外界的疲惫转成对最亲近人的防御或挑剔；遇分歧先冷静 30 分钟再谈感受，能避开八成无谓内耗。`
          : zwSpouseIntense
            ? `夫妻宫坐「${starsLabel(zwSpouse)}」配月亮${moonInfo.short}，感情里气场偏强、标准偏高，切忌在争执中比谁语气更硬；把锋芒留给外界打拼，在亲密关系里先示弱一句话往往能瞬间破冰。`
            : moonWestEl === 'water'
              ? `月亮${moonInfo.short}配日支「${dayBranchGod}」内心极细腻，最怕把没说出口的期待攒成暗自委屈；温和直白地说出“我现在需要你怎样回应”，比等对方猜中轻松十倍。`
              : moonWestEl === 'air'
                ? `月亮${moonInfo.short}配「${starsLabel(zwSpouse)}」习惯先讲道理再谈情绪，容易在伴侣需要安慰时不小心切换到分析模式；先接住情绪、再聊解决办法更添默契。`
                : moonWestEl === 'fire'
                  ? `月亮${moonInfo.short}配日支「${dayBranchGod}」直率热烈，情绪上来时容易脱口而出重话；说气话前先停 3 秒，守住尊重底线就能让热情成为关系的加分项。`
                  : `月亮${moonInfo.short}配「${starsLabel(zwSpouse)}」重实际付出却不爱挂在嘴边，久而久之容易让对方觉得偏冷淡；偶尔用一句肯定或小仪式表达在乎，情感浓度会立刻升温。`,
  };

  // ============================================================================
  // 4. 逻辑思维 (logic — bound to resource/output balanceNeed, 枭神夺食 & Mercury aspects)
  // ============================================================================
  const mercDig = mercQ ? DIGNITY_BONUS[mercQ.dignity] : 0;
  const zwLogicStar =
    hasAnyStar(zwMing, ['天机', '巨门', '紫微', '天梁', '文昌', '文曲']) ||
    hasAnyStar(zwFortune, ['天机', '巨门', '文昌', '文曲']);
  const hasKeNatal = ziwei.natalSiHua.some(
    (h) => h.type === '化科' && (h.natalPalace === '命宫' || h.natalPalace === '福德' || h.natalPalace === '官禄'),
  );
  const h39Score = scoreHouseOccupancy(layer2, [3, 9]);
  const logicBalanceBonus = (balanceBias(resourceEl) + balanceBias(outputEl)) * 0.45;

  const logicScore = clampScore(
    54 +
      Math.min(16, (resourceSum + outputSum) * 2.9) +
      logicBalanceBonus -
      (hasXiaoShenDuoShi ? 8 : 0) -
      (westernAspects.mercuryHard ? 4 : 0) +
      mercDig * 0.85 +
      (getResonanceWeight(resonanceProfiles, 'Mercury') - 1) * 9 +
      (zwLogicStar ? 9 : 1) +
      (hasKeNatal ? 7 : 0) +
      h39Score +
      (mercQ?.isRetrograde ? 2 : 0),
  );

  let logicArchetype: string;
  let logicBaziPhrase: string;
  if (tenGods.偏印 >= tenGods.正印 && tenGods.偏印 >= 1.2) {
    logicArchetype = '深潜洞察 · 逆向破壁';
    logicBaziPhrase = '偏印主思辨，习惯怀疑表面定论、从非常规切口看透问题本质';
  } else if (tenGods.伤官 >= 1.2) {
    logicArchetype = '锐意重构 · 逻辑破旧';
    logicBaziPhrase = '伤官透锐气，极擅长挑出旧体系漏洞并重构更高效的新方案';
  } else if (tenGods.食神 >= 1.2) {
    logicArchetype = '娓娓拆解 · 化繁为简';
    logicBaziPhrase = '食神重清晰流畅，擅长把晦涩难懂的道理转译成他人一听就懂的框架';
  } else if (tenGods.正印 >= 1.2) {
    logicArchetype = '体系沉淀 · 博学归宗';
    logicBaziPhrase = '正印重脉络积累，善于吸收经典范式并搭出严谨扎实的知识体系';
  } else {
    logicArchetype = '实战推演 · 目标导向';
    logicBaziPhrase = '思维贴近现实结果，不爱空谈玄虚、更看重方案是否跑得通拿得到结果';
  }

  const logicDim: NatalEnergyDimensionV4 = {
    id: 'logic',
    titleCn: '逻辑思维',
    icon: '⌘',
    score: logicScore,
    tierLabel: tierOf(logicScore),
    accentHex: '#7ab3e0',
    styleArchetype: logicArchetype,
    oneLineReadout: `${logicBaziPhrase}；水星落${mercQ?.zodiacCn ?? '双子座'}第${mercQ?.houseNumber ?? 3}宫（${mercQ?.dignityCn ?? '游走'}${mercQ?.isRetrograde ? '·逆行深思' : ''}）——${mercInfo.mercuryStyle}。`,
    classicalAnchors: [
      `八字·印${resourcePct.toFixed(0)}%/食伤${outputPct.toFixed(0)}%${hasXiaoShenDuoShi ? '/枭神夺食' : ''}`,
      `紫微·命${starsLabel(zwMing)}${hasKeNatal ? '/带化科' : ''}`,
      `星盘·水星${mercInfo.short}${mercQ?.houseNumber ?? 3}宫`,
    ],
    leverageAdvice: `把「${mercInfo.mercuryStyle}」与「${logicArchetype}」结合进核心产出：${mercQ?.isRetrograde ? '先用纸笔独自整理第一版框架再上会表达，深度复盘与书面提案是你的降维武器。' : '多承担方案拆解、评审把关或专题讲演，把脑中的清晰模型转化为团队共享决策工具。'}`,
    blindspotWatch: mercInfo.mercuryWatch,
  };

  // ============================================================================
  // 5. 核心天赋 (talent — fixes 化忌 falsely adding +8, respects borrowed stars 0.7x)
  // ============================================================================
  const sortedElements = (Object.keys(pct) as WuXing[]).sort((a, b) => pct[b] - pct[a]);
  const peakEl = sortedElements[0]!;
  const mingPosSiHua = ziwei.natalSiHua.some(
    (h) =>
      (h.natalPalace === '命宫' || h.natalPalace === ziwei.shenPalaceName) &&
      (h.type === '化禄' || h.type === '化权' || h.type === '化科'),
  );
  const mingHasJi = ziwei.natalSiHua.some(
    (h) =>
      (h.natalPalace === '命宫' || h.natalPalace === ziwei.shenPalaceName) && h.type === '化忌',
  );
  const mingEff = getEffectiveMajorStars(zwMing);
  const talentScore = clampScore(
    60 +
      Math.min(15, (topResonance.resonanceWeight - 0.8) * 24) +
      (mingEff.stars.length >= 2 ? 6 * mingEff.weight : 2 * mingEff.weight) +
      palaceQualityDelta(zwMing) * 0.7 +
      (mingPosSiHua ? 7 : 0) -
      (mingHasJi ? 6 : 0) +
      (balanceNeed.favorableElements.includes(peakEl) ? 5 : -2) +
      (pct[peakEl] >= 30 ? 4 : 1),
  );

  const talentDim: NatalEnergyDimensionV4 = {
    id: 'talent',
    titleCn: '核心天赋',
    icon: '✦',
    score: talentScore,
    tierLabel: tierOf(talentScore),
    accentHex: '#c8a6f0',
    styleArchetype: mingLead.talent,
    oneLineReadout: `${dmStem}${dmElCn}日主（${dmInfo.imagery}）配「${classicalPatternName}」，紫微「${starsLabel(zwMing)}」守命、身宫落${ziwei.shenPalaceName}——${mingLead.talentStyle}，叠加本命最强星体共振「${planetCnMap[topResonance.planet]}」。`,
    classicalAnchors: [
      `八字·${dmStem}${dmElCn}/${classicalPatternName}`,
      `紫微·${starsLabel(zwMing)}守命`,
      `星盘·${planetCnMap[topResonance.planet]}共振${topResonance.resonanceWeight.toFixed(2)}×`,
    ],
    leverageAdvice: `${mingLead.talentLever}；配合时柱「${hourStemGod}」落点，把这项不费力的天赋当作你的长期个人招牌持续打磨。`,
    blindspotWatch: mingLead.talentWatch,
  };

  // ============================================================================
  // 6. 事业格局 (career — strict revealed-stem pattern check, balanceNeed & conflicts!)
  // ============================================================================
  const zwCareerStrong = hasAnyStar(zwCareer, ['紫微', '太阳', '武曲', '天府', '七杀', '破军', '天相', '廉贞']);
  const zwCareerQuanKe = zwCareer?.natalSiHua.some((t) => t === '化权' || t === '化科' || t === '化禄') ?? false;
  const zwCareerJi = zwCareer?.natalSiHua.includes('化忌') ?? false;
  const h110Score = scoreHouseOccupancy(layer2, [1, 10]);
  const satDig = satQ ? DIGNITY_BONUS[satQ.dignity] : 0;

  // Strict classical pattern formation: requires revealed stems or month-main qi (no hidden residual faking!)
  const hasShaYin =
    isRevealedOrMonth('七杀') &&
    (isRevealedOrMonth('正印') || isRevealedOrMonth('偏印')) &&
    balanceNeed.scores[resourceEl] >= -0.05 &&
    !hasGuanShaHunZa;
  const hasShiZhiSha =
    isRevealedOrMonth('食神') &&
    isRevealedOrMonth('七杀') &&
    balanceNeed.scores[outputEl] >= -0.05;
  const hasShangPeiYin =
    isRevealedOrMonth('伤官') &&
    isRevealedOrMonth('正印') &&
    balanceNeed.scores[resourceEl] >= -0.05 &&
    !hasShangGuanJianGuan;
  const hasCaiGuan =
    (isRevealedOrMonth('正财') || isRevealedOrMonth('偏财')) &&
    isRevealedOrMonth('正官') &&
    (strongCarry || balanceNeed.scores[careerEl] >= 0) &&
    !hasShangGuanJianGuan;

  const careerPowerUnfav =
    isRegularChart &&
    (balanceNeed.dayMasterStrength === 'weak' || balanceNeed.dayMasterStrength === 'very_weak') &&
    balanceNeed.unfavorableElements.includes(careerEl);
  const rawPowerMass = Math.min(13, (tenGods.正官 + tenGods.七杀) * 3.1 + careerPct * 0.22);
  const careerEffectiveMass = careerPowerUnfav ? rawPowerMass * 0.15 : rawPowerMass;

  const careerScore = clampScore(
    57 +
      careerEffectiveMass +
      balanceBias(careerEl) * 0.65 +
      (hasShaYin || hasShiZhiSha || hasShangPeiYin || hasCaiGuan ? 8 : 0) -
      (hasShangGuanJianGuan ? 9 : 0) -
      (hasGuanShaHunZa ? 6 : 0) -
      (westernAspects.sunSaturnHard ? 5 : 0) +
      (zwCareerStrong ? 8 * getEffectiveMajorStars(zwCareer).weight : 1) +
      palaceQualityDelta(zwCareer) * 0.6 +
      (zwCareerQuanKe ? 7 : 0) -
      (zwCareerJi ? 7 : 0) +
      satDig * 0.48 +
      (getResonanceWeight(resonanceProfiles, 'Saturn') - 1) * 5 +
      h110Score,
  );

  let careerArchetype: string;
  let careerPatternNote: string;
  let careerLever: string;
  let careerWatch: string;

  if (hasShangGuanJianGuan) {
    careerArchetype = isMale ? '破格革新 · 专业自立' : '独立破局 · 忌硬碰规则';
    careerPatternNote = `原局显见「伤官见官」张力，天生不甘被僵化流程束缚，${isMale ? '更宜凭过硬技术壁垒与独立作品掌握话语权' : '女命见此尤重自我专业主权，走独立专家或弹性创新赛道更舒展'}`;
    careerLever = `把你的尖锐洞察聚焦到产品革新、专业顾问或独立内容产出（${careerLead.careerTone}），用无可替代的结果说话，减少消耗在办公室政治上的精力。`;
    careerWatch = `职场中极忌情绪上头直接否定权威或当众拆台；先拿出可落地的替代方案再沟通分歧，能保住口碑并化解大半阻力。`;
  } else if (hasGuanShaHunZa) {
    careerArchetype = '双线承压 · 取清定轨';
    careerPatternNote = `原局「官杀混杂」提示外部要求与多头目标并至，${isMale ? '核心课题在于删繁就简、锁定一条高壁垒主线' : '女命见此尤须分清责任边界，避免同时扛下过多外部期待'}`;
    careerLever = `配合官禄宫「${starsLabel(zwCareer)}」（${careerLead.careerTone}），每半年只锚定 1 条核心主线与 1 项代表作，用聚焦清格放大职业加速度。`;
    careerWatch = `忌在多份机会或不同上级期待之间左右摇摆；明确自己的主战场与拒绝清单，才能把压力转为资历。`;
  } else if (hasShaYin) {
    careerArchetype = '杀印相生 · 越压越稳';
    careerPatternNote = '原局透干成「杀印相生」格局，越是棘手复杂的高压考题越能激发你的统御与专业权威';
    careerLever = `大胆竞聘或承接带管理职责、行业壁垒高的关键岗位，配合紫微官禄「${starsLabel(zwCareer)}」（${careerLead.careerTone}），把经验与资历做成难以替代的护城河。`;
    careerWatch = `忌在压力之下事必躬亲替下属背锅；定期向上对齐目标权重，把 80% 精力锁死在决定晋升与话语权的硬成果上。`;
  } else if (hasShiZhiSha) {
    careerArchetype = '食神制杀 · 巧破硬局';
    careerPatternNote = '原局透干成「食神制杀」灵气，擅长用方法论与专业巧劲化解高压难题，危机处常现个人高光';
    careerLever = `切入高难度问题诊断、产品破局或一线攻坚赛道（${careerLead.careerTone}），用漂亮解法一战立威比按部就班熬资历快得多。`;
    careerWatch = `防解决了核心难题后对日常枯燥收尾失去耐心；把成功经验固化为标准SOP交由团队承接，才能腾出手攻下一城。`;
  } else if (hasShangPeiYin) {
    careerArchetype = '伤官配印 · 专家立身';
    careerPatternNote = '原局透干成「伤官配印」才气，既有颠覆旧套路的锐度又有体系学识托底，天生适合做意见领袖或顶级专家';
    careerLever = `坚持走“稀缺专业IP + 权威作品输出”路线（${careerLead.careerTone}），凭不可替代的专业判断力直接赢得高议价权。`;
    careerWatch = `职场中忌因一眼看穿低效流程而公开呛声；学会用“建设性替代方案”代替单纯挑刺，阻力会瞬间小一半。`;
  } else if (hasCaiGuan) {
    careerArchetype = '财官相生 · 平台借势';
    careerPatternNote = '原局透干成「财官相生」，商业敏感度与组织规则感平衡良好，在成熟机构或合作平台中上升通道顺畅';
    careerLever = `善用组织资源、业绩数据与向上管理（${careerLead.careerTone}），把个人专业交付精准对齐到老板/客户的营收指标上。`;
    careerWatch = `防因顾忌规则过多而错过独立拓盘的窗口；每半年为自己打造 1 项可带走的个人核心资产（人脉、案例或方法论）。`;
  } else {
    // P2-4: Only treat 七杀 as prominent career archetype when revealed in heavenly stems or Month-branch main Qi (not hidden residual Qi)
    const hasProminentQiSha = isRevealedOrMonth('七杀');
    careerArchetype = hasProminentQiSha ? '独立攻坚 · 自主开局' : '纵深沉淀 · 厚积薄发';
    careerPatternNote = `${dmInfo.careerDrive}，以「${classicalPatternName}（月柱${bazi.pillars.month.ganZhi}）」为事业底盘`;
    careerLever = `紧扣官禄宫「${starsLabel(zwCareer)}」（${careerLead.careerTone}），土星落第${satQ?.houseNumber ?? 10}宫提示“前期慢热、后期稳赢”，死磕 1 条高复利赛道最能拉开身位。`;
    careerWatch = zwCareerJi
      ? `官禄宫「${starsLabel(zwCareer)}」带化忌且土星落第${satQ?.houseNumber ?? 10}宫，推进「${classicalPatternName}」主线时易因过度完美主义拖慢节奏，关键节点先交付 80 分可用版再迭代。`
      : westernAspects.sunSaturnHard
        ? `本命日土硬相位叠加「${classicalPatternName}」格局，职场前期易背负过重自我苛求；定期复盘阶段成果，别把外部反馈延迟误判为能力不足。`
        : hasProminentQiSha
          ? `「${classicalPatternName}」配官禄「${starsLabel(zwCareer)}」行动力锐利，但忌同时铺开多条高耗能战线；每季度锁死 1 个真正抬高身价的硬结果最划算。`
          : `「${classicalPatternName}」配土星落第${satQ?.houseNumber ?? 10}宫，偏重稳扎稳打却易在窗口期犹豫观望；主动对外展示「${starsLabel(zwCareer)}」成果，能更快拿到关键资源。`;
  }

  const careerDim: NatalEnergyDimensionV4 = {
    id: 'career',
    titleCn: '事业格局',
    icon: '▲',
    score: careerScore,
    tierLabel: tierOf(careerScore),
    accentHex: '#e39a54',
    styleArchetype: careerArchetype,
    oneLineReadout: `${careerPatternNote}；紫微官禄宫坐「${starsLabel(zwCareer)}」（${careerLead.careerTone}），土星镇守第${satQ?.houseNumber ?? 10}宫${westernAspects.sunSaturnHard ? '（日土硬相位磨砺定力）' : ''}。`,
    classicalAnchors: [
      `八字·${classicalPatternName}/月柱${bazi.pillars.month.ganZhi}${hasShangGuanJianGuan ? '/伤官见官' : hasGuanShaHunZa ? '/官杀混杂' : ''}`,
      `紫微·官禄${starsLabel(zwCareer)}${zwCareerJi ? '(忌)' : ''}`,
      `星盘·土星${satQ?.houseNumber ?? 10}宫/火星${marsQ?.houseNumber ?? 1}宫`,
    ],
    leverageAdvice: careerLever,
    blindspotWatch: careerWatch,
  };

  // ============================================================================
  // 7. 贵人社交 (social — exact YiMa, 天魁/天钺/左辅/右弼, balanceNeed)
  // ============================================================================
  const hasFuBi =
    hasAnyStar(zwMing, ['左辅', '右弼', '天魁', '天钺']) ||
    hasAnyStar(zwFriends, ['左辅', '右弼', '天魁', '天钺']) ||
    hasAnyStar(zwTravel, ['左辅', '右弼', '天魁', '天钺']);
  const zwSocialActive = hasAnyStar(zwTravel, ['太阳', '贪狼', '天同', '天相', '太阴', '天府']);
  const h711Score = scoreHouseOccupancy(layer2, [7, 11]);
  const socialBalanceBonus = (balanceBias(resourceEl) + balanceBias(dmEl)) * 0.35;

  const socialScore = clampScore(
    55 +
      harmonyCount * 5 -
      totalClashCount * 3 +
      socialBalanceBonus +
      (hasFuBi ? 8 : 0) +
      (hasYiMa ? 4 : 0) +
      (zwSocialActive ? 7 * getEffectiveMajorStars(zwTravel).weight : 1) +
      palaceQualityDelta(zwTravel) * 0.6 +
      Math.min(9, (tenGods.正印 + tenGods.比肩 + tenGods.偏财) * 2.2) -
      (westernAspects.venusHard ? 4 : 0) +
      jupDig * 0.55 +
      h711Score,
  );

  const socialArchetype =
    hasFuBi
      ? '魁钺辅弼 · 贵人相携'
      : ascHouse?.westernElement === 'air' || ascHouse?.westernElement === 'fire'
        ? '破冰链接 · 广域磁场'
        : hasYiMa
          ? '远方逢贵 · 跨界同频'
          : '深度精交 · 信任护航';

  const socialDim: NatalEnergyDimensionV4 = {
    id: 'social',
    titleCn: '贵人社交',
    icon: '◎',
    score: socialScore,
    tierLabel: tierOf(socialScore),
    accentHex: '#67c7c0',
    styleArchetype: socialArchetype,
    oneLineReadout: `上升「${ascSignCn}」展现「${ascInfo.ascStyle}」，紫微迁移/交友宫见「${starsLabel(zwTravel)} / ${starsLabel(zwFriends)}」${hasFuBi ? '并获魁钺/辅弼加持' : ''}${hasYiMa ? '，且八字带三合驿马星动，异地或跨界圈层常藏助力' : ''}。`,
    classicalAnchors: [
      `八字·年柱${bazi.pillars.year.ganZhi}/${harmonyCount > 0 ? `${harmonyCount}组地支合` : hasYiMa ? '驿马外拓' : '独立清气'}`,
      `紫微·迁移${starsLabel(zwTravel)}${hasFuBi ? '(贵人星)' : ''}`,
      `星盘·上升${ascInfo.short}/木星${jupQ?.houseNumber ?? 11}宫`,
    ],
    leverageAdvice: ascInfo.ascStrategy,
    blindspotWatch:
      peerSum >= 2.5
        ? `比劫气盛配上升「${ascInfo.short}」，人脉热络时最怕陷入无效社交与人情攀比；合作前先明确分工与回报，远离只索取情绪和资源的消耗型圈子。`
        : totalClashCount > 0
          ? `原局带地支相冲且上升「${ascInfo.short}」，初识时气场较直接容易产生第一印象误解；遇到真正看重的贵人或合作伙伴，先用一份扎实成果递名片最能破冰。`
          : `上升「${ascInfo.short}」配迁移宫「${starsLabel(zwTravel)}」，有时习惯低调独行、不爱主动开口求助；适度把你的近况与需求同步给信任的前辈挚友，往往一句话就能为你省去半年弯路。`,
  };

  // ============================================================================
  // 8. 抗压回血 (resilience — bound to resource balanceNeed, conflicts & Moon/Saturn)
  // ============================================================================
  const zwFortuneCalm = hasAnyStar(zwFortune, ['天府', '天梁', '天同', '太阴', '紫微', '天相']);
  const zwFortuneJi = zwFortune?.natalSiHua.includes('化忌') ?? false;
  const h412Score = scoreHouseOccupancy(layer2, [4, 12]);
  const resEffectiveMass =
    balanceNeed.unfavorableElements.includes(resourceEl)
      ? Math.min(5, resourceSum * 1.2)
      : Math.min(12, resourceSum * 3.1);

  const resilienceScore = clampScore(
    57 +
      spreadPenalty * 0.75 +
      (zwFortuneCalm ? 9 * getEffectiveMajorStars(zwFortune).weight : 1) +
      palaceQualityDelta(zwFortune) * 0.7 -
      (zwFortuneJi ? 8 : 0) -
      (hasYangRenClash ? 6 : 0) -
      (hasGuanShaHunZa ? 5 : 0) -
      (westernAspects.moonHard ? 6 : 0) +
      resEffectiveMass +
      satDig * 0.5 +
      (dayLifeStage === '养' || dayLifeStage === '长生' || dayLifeStage === '墓' || dayLifeStage === '临官'
        ? 5
        : 0) +
      h412Score,
  );

  const resilienceArchetype =
    zwFortuneJi || westernAspects.moonHard
      ? '高敏深省 · 须设减压阀'
      : resourceSum >= 2.2
        ? '内观自愈 · 越稳越强'
        : balanceNeed.dayMasterStrength === 'strong' || balanceNeed.dayMasterStrength === 'very_strong'
          ? '硬核承压 · 事后慢卸'
          : '灵巧化压 · 借景复位';

  const resilienceDim: NatalEnergyDimensionV4 = {
    id: 'resilience',
    titleCn: '抗压回血',
    icon: '☽',
    score: resilienceScore,
    tierLabel: tierOf(resilienceScore),
    accentHex: '#8d9ce8',
    styleArchetype: resilienceArchetype,
    oneLineReadout: `紫微福德宫坐「${starsLabel(zwFortune)}」——${fortuneLead.innerTone}；月亮落${moonQ?.zodiacCn ?? '巨蟹座'}且命局「${favCue}」，给情绪留出对路出口就能很快满血重启。`,
    classicalAnchors: [
      `八字·${favCue}`,
      `紫微·福德${starsLabel(zwFortune)}${zwFortuneJi ? '(忌)' : ''}`,
      `星盘·月${moonInfo.short}/土星${satQ?.houseNumber ?? 12}宫`,
    ],
    leverageAdvice: `你的专属回血配方：围绕「${favCue}」优先安排「${recoveryAct}」；同时顺应月亮${moonInfo.short}特质——${moonInfo.moonNeed}，每周固定留半天完全不看工作消息。`,
    blindspotWatch:
      zwFortuneJi
        ? `福德宫「${starsLabel(zwFortune)}」带化忌提示内心自我要求极高、容易反复咀嚼已经过去的小失误；焦虑抬头时立刻起身离开屏幕走动 15 分钟，打断脑内反刍循环。`
        : moonWestEl === 'water' || moonWestEl === 'earth'
          ? `月亮${moonInfo.short}配福德宫「${starsLabel(zwFortune)}」，习惯把压力默默吞进肚子里硬扛，等情绪满溢才突然断电；在电量还剩 30% 时就提前推掉一项非必要事务，比彻底透支后再大修划算得多。`
          : `月亮${moonInfo.short}配福德宫「${starsLabel(zwFortune)}」，遇压时容易靠刷信息、找人倾诉或临时开启新计划来转移注意，反而越忙越耗；先停下来把当下最棘手 1 件事拆出 15 分钟微步骤，心立刻就定下来。`,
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

  const strengthHeaderLabel = balanceNeed.isExcessiveResource
    ? '印重埋身（宜泄耗疏通）'
    : STRENGTH_CN[balanceNeed.dayMasterStrength];

  const identity: NatalIdentityCardV4 = {
    dayMasterLabel: `${dmStem}${dmElCn}日主 · ${classicalPatternName}`,
    strengthAndClimateLabel: `${strengthHeaderLabel} · ${climateLabel}（${favCue}）`,
    ziweiCoreLabel: `${starsLabel(zwMing)}守命 · ${ziwei.bureauName} · 身宫在${ziwei.shenPalaceName}`,
    westernBigThreeLabel: `${sunInfo.short}日 · ${moonInfo.short}月 · ${ascInfo.short}升`,
    personalKuaLabel: `${kua.kuaNumber} 命卦（${kua.group === 'east_four' ? '东四命' : '西四命'}）`,
    birthTrigramLabel: `${wheelAlignment.sunAlignment.solarTermCn} · ${wheelAlignment.sunAlignment.laterHeavenBagua}卦`,
    oneLineEssence: `${dmStem}${dmElCn}日主自带「${dmInfo.imagery.split('，')[0]}」底色，本命以「${top1.titleCn}（${top1.styleArchetype}）」与「${top2.titleCn}（${top2.styleArchetype}）」为最强王牌；顺应「${favCue}」节律最能把原生天赋转化为现实硕果。`,
  };

  return {
    identity,
    dimensions,
    topStrengthIds,
    growthFocusId,
    natalConflicts,
    tag: '[符号隐喻]',
    classicalRef:
      '合参《子平真诠》《穷通宝鉴》十天干格局与寒暖调候、《紫微斗数全书》十四主星庙旺与辅煞十二宫、古典西洋整宫星盘真实相位与《八宅明镜》命卦（仅作自我觉察参考，非宿命论断或医疗/投资建议）',
  };
}
