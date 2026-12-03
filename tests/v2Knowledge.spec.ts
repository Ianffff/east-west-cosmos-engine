import { DateTime } from 'luxon';
import { describe, expect, it } from 'vitest';
import {
  CITY_CATALOG,
  resolveCityByName,
  searchCities,
} from '../src/data/cities';
import { buildHistoricalThreeCultureComparison } from '../src/engine/historicalContext';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { evaluateTimelineProbe } from '../src/engine/timelineProbe';
import type {
  BirthInput,
  SourceTag,
  TransitQueryRange,
} from '../types/cosmos.schema';
import golden from './goldenCases.json';

const VALID_SOURCE_TAGS: readonly SourceTag[] = [
  '[物理观测]',
  '[符号隐喻]',
  '[行动参考]',
];

const RAW_CODE_JARGON =
  /wuXingAssigned|setSect|PhysicalAstroPayload|MetaphysicsFusionPayload|PersonalCosmologyPayload|SSOT\s*V\d|SCHEMA\s*V\d|\b(?:SR|SD)\b/i;

const FATALISM_PATTERN =
  /必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|命中注定|在劫难逃|必有灾|必患|必亏/i;

const PSEUDO_PHYSICS_PATTERN =
  /(?:引力|磁场|辐射|能量场)[^。！？]{0,40}(?:改变|导致|造成|操控|决定|触发|影响)[^。！？]{0,40}(?:财运|运势|健康|情绪|感情|命运)/i;

const MEDICAL_OR_TRADING_PATTERN =
  /诊断(?:你|为)|确诊|你患有|建议(?:服用|停用|增减)|应当(?:停药|服药)|处方|买入|卖出|抛售|建仓|加仓|减仓|做空|荐股|必涨|必跌/i;

const RECOMMENDS_WOOD_PATTERN =
  /补(?:充|足|强)?\s*木|(?:增加|增强|增补|增添|添加|助长)\s*(?:木(?:元素|行|气)?|五行中的木)|宜\s*(?:用|取|多)\s*木/i;

const SYMBOLIC_CLAIMS_IN_PHYSICAL =
  /五行|吉凶|宿命|注定|喜用|偏喜|偏忌|调候|日主|庙旺|落陷|共振(?:灵敏度|倍率|权重|敏感度)/i;

const VALID_DIGNITY_LABELS = new Set(['入庙', '入旺', '失势', '落陷', '游走']);

const BEIJING_1988_FEMALE: BirthInput = {
  year: 1988,
  month: 7,
  day: 15,
  hour: 14,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
};

describe('V2 Offline City Catalog (src/data/cities.ts)', () => {
  it('contains at least 150 Chinese cities across all 34 provincial regions and at least 50 global cities', () => {
    const chinaCities = CITY_CATALOG.filter((c) => c.countryCn === '中国');
    const globalCities = CITY_CATALOG.filter((c) => c.countryCn !== '中国');
    const chinaProvinces = new Set(
      chinaCities.map((c) => c.provinceCn).filter(Boolean),
    );

    expect(chinaCities.length).toBeGreaterThanOrEqual(150);
    expect(chinaProvinces.size).toBeGreaterThanOrEqual(34);
    expect(globalCities.length).toBeGreaterThanOrEqual(50);

    const seenIds = new Set<string>();
    for (const city of CITY_CATALOG) {
      expect(seenIds.has(city.id), `duplicate city id: ${city.id}`).toBe(false);
      seenIds.add(city.id);
      expect(city.latitude).toBeGreaterThanOrEqual(-90);
      expect(city.latitude).toBeLessThanOrEqual(90);
      expect(city.longitude).toBeGreaterThanOrEqual(-180);
      expect(city.longitude).toBeLessThanOrEqual(180);
      expect(city.aliases.length).toBeGreaterThan(0);
      expect(
        DateTime.now().setZone(city.ianaTimezone).isValid,
        `invalid IANA timezone ${city.ianaTimezone} for ${city.nameCn}`,
      ).toBe(true);
    }
  });

  it('includes all required Chinese and global cities', () => {
    const requiredChina = [
      '沈阳', '大连', '长春', '哈尔滨', '北京', '天津', '上海', '重庆',
      '广州', '深圳', '杭州', '南京', '苏州', '成都', '武汉', '西安',
      '郑州', '长沙', '厦门', '福州', '青岛', '济南', '昆明', '拉萨',
      '乌鲁木齐', '克拉玛依', '喀什', '抚远', '香港', '澳门', '台北', '高雄',
    ];
    const requiredGlobal = [
      '悉尼', '达尔文', '墨尔本', '奥克兰', '特罗姆瑟', '奥斯陆', '伦敦',
      '都柏林', '巴黎', '柏林', '纽约', '旧金山', '洛杉矶', '温哥华',
      '多伦多', '华雷斯城', '东京', '大阪', '首尔', '新加坡', '曼谷',
      '迪拜', '卡萨布兰卡', '蒙罗维亚', '豪勋爵岛',
    ];

    for (const name of [...requiredChina, ...requiredGlobal]) {
      const resolved = resolveCityByName(name);
      expect(resolved, `missing required city: ${name}`).not.toBeNull();
      expect(resolved?.nameCn).toBe(name);
    }
  });

  it('accurately resolves Chinese full administrative names, prefixed names, districts, and English/Pinyin queries', () => {
    const shenyangVariants = [
      '辽宁省沈阳市',
      '沈阳',
      '沈阳市',
      '中国 · 沈阳',
      '中国·辽宁省·沈阳市',
      'Shenyang',
      'shenyang, liaoning, china',
      '辽宁省沈阳市和平区',
    ];
    for (const query of shenyangVariants) {
      const city = resolveCityByName(query);
      expect(city, `failed to resolve ${query}`).not.toBeNull();
      expect(city?.nameCn).toBe('沈阳');
      expect(city?.latitude).toBeCloseTo(41.8057, 2);
      expect(city?.longitude).toBeCloseTo(123.4315, 2);
      expect(city?.ianaTimezone).toBe('Asia/Shanghai');
    }

    expect(resolveCityByName('吉林省长春市')?.nameCn).toBe('长春');
    expect(resolveCityByName('吉林省吉林市')?.nameCn).toBe('吉林');
    expect(resolveCityByName('辽宁省长春市')).toBeNull();
    expect(resolveCityByName('广东省沈阳市')).toBeNull();
    expect(resolveCityByName('辽宁 长春')).toBeNull();
    expect(resolveCityByName('上海市浦东新区')?.nameCn).toBe('上海');
    expect(resolveCityByName('新疆维吾尔自治区乌鲁木齐市')?.nameCn).toBe('乌鲁木齐');
    expect(resolveCityByName('北京市朝阳区')?.nameCn).toBe('北京');
    expect(resolveCityByName('香港特别行政区')?.nameCn).toBe('香港');
    expect(resolveCityByName('Beijing')?.nameCn).toBe('北京');
    expect(resolveCityByName('Sydney')?.ianaTimezone).toBe('Australia/Sydney');
    expect(resolveCityByName('Tromso')?.nameCn).toBe('特罗姆瑟');
    expect(resolveCityByName('Tromsø')?.ianaTimezone).toBe('Europe/Oslo');
    expect(resolveCityByName('Ciudad Juarez')?.ianaTimezone).toBe('America/Ciudad_Juarez');
    expect(resolveCityByName('豪勋爵岛')?.ianaTimezone).toBe('Australia/Lord_Howe');
    expect(resolveCityByName('')).toBeNull();
    expect(resolveCityByName('   ')).toBeNull();
    expect(resolveCityByName('不存在的火星空间站XYZ')).toBeNull();
  });

  it('supports ranked fuzzy search and respects limit', () => {
    const shenResults = searchCities('沈阳', 5);
    expect(shenResults.length).toBeGreaterThan(0);
    expect(shenResults[0]?.nameCn).toBe('沈阳');

    const pinyinPrefix = searchCities('Shen', 10);
    const names = pinyinPrefix.map((c) => c.nameCn);
    expect(names).toContain('沈阳');
    expect(names).toContain('深圳');

    const liaoningResults = searchCities('辽宁', 8);
    expect(liaoningResults.length).toBeGreaterThanOrEqual(3);
    expect(liaoningResults.length).toBeLessThanOrEqual(8);
    expect(liaoningResults.every((c) => c.provinceCn === '辽宁省')).toBe(true);

    const japanResults = searchCities('日本', 5);
    expect(japanResults.length).toBeGreaterThanOrEqual(2);
    expect(japanResults.every((c) => c.countryCn === '日本')).toBe(true);
    expect(resolveCityByName('日本')).toBeNull();

    expect(searchCities('zzzz-nonexistent-city-xyz', 5)).toEqual([]);
    expect(searchCities('北京', 0)).toEqual([]);
  });
});

describe('V2 Historical Three-Culture Comparison (src/engine/historicalContext.ts)', () => {
  it('produces Period 9 Li-Fire, Air Era, and Outer Planet historical benchmarks for 2026', () => {
    const range: TransitQueryRange = {
      startUtc: '2026-11-01T00:00:00.000Z',
      endUtc: '2027-01-15T00:00:00.000Z',
      stepDays: 1,
    };
    const snapshot = buildCosmosSnapshot(
      BEIJING_1988_FEMALE,
      range,
      '2026-12-03T12:00:00.000Z',
    );
    const comparison = buildHistoricalThreeCultureComparison(
      snapshot.layer1,
      snapshot.layer2,
    );

    expect(VALID_SOURCE_TAGS).toContain(comparison.tag);

    // Eastern Sanyuan Jiuyun: Period 9 (2024-2043)
    expect(comparison.easternSanyuan.rangeYears).toEqual([2024, 2043]);
    expect(comparison.easternSanyuan.periodLabel).toContain('九运');
    expect(comparison.easternSanyuan.classicalCitation).toMatch(/周易.*离/);
    const easternYears = comparison.easternSanyuan.historicalBenchmarks
      .map((b) => b.rangeYears)
      .join(' ');
    expect(easternYears).toContain('1484');
    expect(easternYears).toContain('1664');
    expect(easternYears).toContain('1844');
    expect(comparison.easternSanyuan.historicalBenchmarks.length).toBeGreaterThanOrEqual(3);

    // Western Jupiter-Saturn Air Era (2020-2199)
    expect(comparison.westernJupiterSaturn.rangeYears).toEqual([2020, 2199]);
    expect(comparison.westernJupiterSaturn.periodLabel).toContain('风象');
    expect(comparison.westernJupiterSaturn.classicalCitation).toMatch(/阿布·马谢尔|开普勒/);
    const westernYears = comparison.westernJupiterSaturn.historicalBenchmarks
      .map((b) => b.rangeYears)
      .join(' ');
    expect(westernYears).toMatch(/1186|1226/);
    expect(comparison.westernJupiterSaturn.historicalBenchmarks.length).toBeGreaterThanOrEqual(2);

    // Modern Outer Planets: Uranus, Neptune, Pluto
    expect(comparison.modernOuterPlanets.placements).toHaveLength(3);
    expect(comparison.modernOuterPlanets.placements.map((p) => p.body)).toEqual([
      'Uranus',
      'Neptune',
      'Pluto',
    ]);
    for (const placement of comparison.modernOuterPlanets.placements) {
      expect(placement.apparentLongitudeDeg).toBeCloseTo(
        snapshot.layer1.geocentric[placement.body].apparentEclipticLongitudeDeg,
        6,
      );
      expect(placement.historicalParallel.length).toBeGreaterThan(15);
      expect(placement.nonWuXingNote).toMatch(/不入.*五行|无.*五行/);
    }

    // Cross-culture synthesis & strict zero-jargon / anti-fatalism redlines
    expect(comparison.crossCultureSynthesis.length).toBeGreaterThan(30);
    const allText = JSON.stringify(comparison);
    expect(allText).not.toMatch(RAW_CODE_JARGON);
    expect(allText).not.toMatch(FATALISM_PATTERN);
    expect(allText).not.toMatch(PSEUDO_PHYSICS_PATTERN);
    expect(allText).not.toMatch(MEDICAL_OR_TRADING_PATTERN);

    // V2-07 factual consistency: 2020-12-21 separation 0° vs Aquarius 0°29' (~300.49°), no prophetic phrasing, discovery years
    expect(comparison.westernJupiterSaturn.classicalCitation).toMatch(/黄经差\s*0°/);
    expect(comparison.westernJupiterSaturn.classicalCitation).toMatch(/0°29/);
    expect(comparison.westernJupiterSaturn.classicalCitation).toContain('300.49°');
    expect(allText).not.toContain('提前预告');
    const outerText = JSON.stringify(comparison.modernOuterPlanets);
    expect(outerText).toContain('1781');
    expect(outerText).toContain('1846');
    expect(outerText).toContain('1930');
  });

  it('adapts Eastern Sanyuan and Western Jupiter-Saturn epochs for earlier historical reference dates', () => {
    const range2015: TransitQueryRange = {
      startUtc: '2015-06-01T00:00:00.000Z',
      endUtc: '2015-07-01T00:00:00.000Z',
      stepDays: 1,
    };
    const snap2015 = buildCosmosSnapshot(
      BEIJING_1988_FEMALE,
      range2015,
      '2015-06-15T12:00:00.000Z',
    );
    const comp2015 = buildHistoricalThreeCultureComparison(
      snap2015.layer1,
      snap2015.layer2,
    );
    expect(comp2015.easternSanyuan.rangeYears).toEqual([2004, 2023]);
    expect(comp2015.easternSanyuan.periodLabel).toContain('八运');
    expect(comp2015.westernJupiterSaturn.rangeYears).toEqual([1802, 2020]);
    expect(comp2015.westernJupiterSaturn.periodLabel).toContain('土象');
    // V2-07: Earth era citation must not contradict 1980-1981 Libra conjunctions
    expect(comp2015.westernJupiterSaturn.classicalCitation).not.toMatch(/连续落于土象/);
    expect(comp2015.westernJupiterSaturn.classicalCitation).toMatch(/1980–1981.*天秤座/);

    const range1995: TransitQueryRange = {
      startUtc: '1995-06-01T00:00:00.000Z',
      endUtc: '1995-07-01T00:00:00.000Z',
      stepDays: 1,
    };
    const snap1995 = buildCosmosSnapshot(
      BEIJING_1988_FEMALE,
      range1995,
      '1995-06-15T12:00:00.000Z',
    );
    const comp1995 = buildHistoricalThreeCultureComparison(
      snap1995.layer1,
      snap1995.layer2,
    );
    expect(comp1995.easternSanyuan.rangeYears).toEqual([1984, 2003]);
    expect(comp1995.easternSanyuan.periodLabel).toContain('七运');
  });
});

describe('V2 Single-Axis Timeline Probe (src/engine/timelineProbe.ts)', () => {
  it('resolves exact DaYun by cycle.index (fixing off-by-one bug) and LiChun/12-Jie LiuNian & LiuYue', () => {
    const range: TransitQueryRange = {
      startUtc: '2026-01-01T00:00:00.000Z',
      endUtc: '2026-12-31T23:59:59.000Z',
      stepDays: 0.5,
    };
    const snapshot = buildCosmosSnapshot(
      BEIJING_1988_FEMALE,
      range,
      '2026-12-03T12:00:00.000Z',
    );

    const probe = evaluateTimelineProbe(snapshot, '2026-12-03T12:00:00.000Z');
    // Regression: 1988-07-15 female at 2026-12-03 has currentDayunIndex === 4 -> 乙卯 (2021-2030),
    // NEVER shifted off-by-one to cycles[4] = 甲寅 (2031-2040).
    expect(probe.eastern.activeDayun).not.toBeNull();
    expect(probe.eastern.activeDayun?.index).toBe(4);
    expect(probe.eastern.activeDayun?.ganZhi).toBe('乙卯');
    expect(probe.eastern.activeDayun?.startYear).toBe(2021);
    expect(probe.eastern.activeDayun?.endYear).toBe(2030);
    expect(probe.eastern.activeDayun?.startYear).toBeLessThanOrEqual(2026);
    expect(probe.eastern.activeDayun?.endYear).toBeGreaterThanOrEqual(2026);
    expect(probe.eastern.activeDayunProgress).toBeGreaterThan(0);
    expect(probe.eastern.activeDayunProgress).toBeLessThan(1);

    // Cross-check male forward DaYun as well: 1988-07-15 male at 2026-12-03 -> index 4 = 癸亥 (2026-2035), NOT 甲子 (2036-2045)
    const maleSnapshot = buildCosmosSnapshot(
      { ...BEIJING_1988_FEMALE, gender: 'male' },
      range,
      '2026-12-03T12:00:00.000Z',
    );
    const maleProbe = evaluateTimelineProbe(maleSnapshot, '2026-12-03T12:00:00.000Z');
    expect(maleProbe.eastern.activeDayun?.index).toBe(4);
    expect(maleProbe.eastern.activeDayun?.ganZhi).toBe('癸亥');
    expect(maleProbe.eastern.activeDayun?.startYear).toBe(2026);
    expect(maleProbe.eastern.activeDayun?.endYear).toBe(2035);

    expect(probe.eastern.liunian).toMatchObject({
      year: 2026,
      stem: '丙',
      branch: '午',
      ganZhi: '丙午',
    });
    expect(probe.eastern.liuyue).toMatchObject({
      stem: '己',
      branch: '亥',
      ganZhi: '己亥',
      solarTermName: '立冬',
    });

    // LiChun boundary check: 2026-02-03 (before LiChun) vs 2026-02-05 (after LiChun)
    const beforeLiChun = evaluateTimelineProbe(snapshot, '2026-02-03T12:00:00.000Z');
    const afterLiChun = evaluateTimelineProbe(snapshot, '2026-02-05T12:00:00.000Z');
    expect(beforeLiChun.eastern.liunian.ganZhi).toBe('乙巳');
    expect(afterLiChun.eastern.liunian.ganZhi).toBe('丙午');
    expect(afterLiChun.eastern.liuyue.solarTermName).toBe('立春');

    // Pre-DaYun age check (before first DaYun starts)
    const beforeDayun = evaluateTimelineProbe(snapshot, '1990-01-01T00:00:00.000Z');
    expect(beforeDayun.eastern.activeDayun).toBeNull();
  });

  it('detects active retrogrades with ±3d station band, nearby ±7d ingresses with dignityCn, and nearby ±7d aspects', () => {
    const gc17 = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;
    const range: TransitQueryRange = {
      startUtc: '2025-02-20T00:00:00.000Z',
      endUtc: '2025-04-20T00:00:00.000Z',
      stepDays: 0.5,
    };
    const snapshot = buildCosmosSnapshot(
      gc17.input as BirthInput,
      range,
      '2025-03-15T12:00:00.000Z',
    );

    // Probe right at Mercury station retrograde in mid-March 2025
    const mercuryRetro = snapshot.layer1.transits.retrogrades.find(
      (r) => r.planet === 'Mercury',
    )!;
    expect(mercuryRetro).toBeDefined();

    const probe = evaluateTimelineProbe(snapshot, mercuryRetro.stationRetrogradeUtc);
    const activeMercury = probe.western.activeRetrogrades.find(
      (r) => r.planet === 'Mercury',
    );
    expect(activeMercury).toBeDefined();
    expect(activeMercury?.planetCn).toBe('水星');
    expect(activeMercury?.easternName).toBe('辰星');
    expect(activeMercury?.isInStationBand).toBe(true);
    expect(activeMercury?.phaseLabel).not.toMatch(/\b(?:SR|SD)\b/);

    // Probe around an ingress event and verify ±7d filter + dignityCn
    const sampleIngress = snapshot.layer1.transits.ingresses[0]!;
    expect(sampleIngress).toBeDefined();
    const ingressProbe = evaluateTimelineProbe(snapshot, sampleIngress.utcIso);
    expect(ingressProbe.western.nearbyIngresses.length).toBeGreaterThan(0);
    for (const ing of ingressProbe.western.nearbyIngresses) {
      expect(Math.abs(ing.deltaDays)).toBeLessThanOrEqual(7);
      expect(VALID_DIGNITY_LABELS.has(ing.dignityCn)).toBe(true);
    }

    // Probe around an exact natal aspect event and verify ±7d filter + deltaDays
    const sampleAspect = snapshot.layer1.transits.aspects[0]!;
    expect(sampleAspect).toBeDefined();
    const aspectProbe = evaluateTimelineProbe(snapshot, sampleAspect.exactUtcIso);
    expect(aspectProbe.western.nearbyAspects.length).toBeGreaterThan(0);
    for (const asp of aspectProbe.western.nearbyAspects) {
      expect(Math.abs(asp.deltaDays)).toBeLessThanOrEqual(7);
      expect(asp.targetLabel.length).toBeGreaterThan(0);
      expect(asp.aspectNameCn.length).toBeGreaterThan(0);
    }

    // Quiet-day fallback: probing a date far outside the transit bundle still returns valid East-West synthesis
    const quietProbe = evaluateTimelineProbe(snapshot, '2026-08-15T12:00:00.000Z');
    expect(quietProbe.western.activeRetrogrades).toEqual([]);
    expect(quietProbe.western.nearbyIngresses).toEqual([]);
    expect(quietProbe.western.nearbyAspects).toEqual([]);
    expect(new Set(quietProbe.overlaySummary.map((s) => s.tag))).toEqual(
      new Set(VALID_SOURCE_TAGS),
    );
    expect(quietProbe.impactOnLife.reflectionQuestions).toHaveLength(2);

    // Mid-retrograde (outside ±3d station bands) vs direct station band
    const midRetroMs =
      (Date.parse(mercuryRetro.stationRetrogradeUtc) + Date.parse(mercuryRetro.stationDirectUtc)) / 2;
    const midProbe = evaluateTimelineProbe(snapshot, new Date(midRetroMs).toISOString());
    const midMercury = midProbe.western.activeRetrogrades.find((r) => r.planet === 'Mercury');
    expect(midMercury?.isInStationBand).toBe(false);

    const sdProbe = evaluateTimelineProbe(snapshot, mercuryRetro.stationDirectUtc);
    const sdMercury = sdProbe.western.activeRetrogrades.find((r) => r.planet === 'Mercury');
    expect(sdMercury?.isInStationBand).toBe(true);

    // V2-04: strict raw-millisecond ±7-day boundary before display rounding
    const oneWeekMs = 7 * 86_400_000;
    const ingMs = Date.parse(sampleIngress.utcIso);
    expect(
      evaluateTimelineProbe(snapshot, new Date(ingMs + oneWeekMs).toISOString()).western.nearbyIngresses.some(
        (i) => i.event.utcIso === sampleIngress.utcIso,
      ),
    ).toBe(true);
    expect(
      evaluateTimelineProbe(snapshot, new Date(ingMs + oneWeekMs + 1).toISOString()).western.nearbyIngresses.some(
        (i) => i.event.utcIso === sampleIngress.utcIso,
      ),
    ).toBe(false);
    expect(
      evaluateTimelineProbe(snapshot, new Date(ingMs - oneWeekMs - 1).toISOString()).western.nearbyIngresses.some(
        (i) => i.event.utcIso === sampleIngress.utcIso,
      ),
    ).toBe(false);

    // V2-09: [物理观测] excludes subjective "高波动" phrasing and cites exact UTC window; [行动参考] avoids causal claims
    const physicalObs = probe.overlaySummary.find((s) => s.tag === '[物理观测]')?.text ?? '';
    expect(physicalObs).not.toContain('高波动');
    expect(physicalObs).toContain(mercuryRetro.retrogradeStationWindowStartUtc);
    expect(physicalObs).toContain(mercuryRetro.retrogradeStationWindowEndUtc);
    expect(activeMercury?.phaseLabel).not.toContain('高波动');
    expect(probe.impactOnLife.people.text).not.toContain('沟通与理解容易出现时间差');
  });

  it('maintains clean redlines across Southern Hemisphere and Polar Circle boundary charts', () => {
    const boundaryCases = golden.cases.filter(({ id }) => /^GC-(19|20)-/.test(id));
    const range: TransitQueryRange = {
      startUtc: '2026-11-01T00:00:00.000Z',
      endUtc: '2026-12-31T00:00:00.000Z',
      stepDays: 1,
    };

    for (const item of boundaryCases) {
      const snapshot = buildCosmosSnapshot(
        item.input as BirthInput,
        range,
        '2026-12-03T12:00:00.000Z',
      );
      const history = buildHistoricalThreeCultureComparison(snapshot.layer1, snapshot.layer2);
      const probe = evaluateTimelineProbe(snapshot, '2026-12-03T12:00:00.000Z');

      const combined = JSON.stringify({ history, probe });
      expect(combined).not.toMatch(RAW_CODE_JARGON);
      expect(combined).not.toMatch(FATALISM_PATTERN);
      expect(combined).not.toMatch(PSEUDO_PHYSICS_PATTERN);
      expect(combined).not.toMatch(MEDICAL_OR_TRADING_PATTERN);
      expect(probe.impactOnLife.reflectionQuestions).toHaveLength(2);
    }
  });

  it('produces tagged overlaySummary, people/work/resources matrix, 2 reflectionQuestions, and respects GC-15/GC-16 anti-naive wood redline', () => {
    const hotDryCases = golden.cases.filter(({ id }) => /^GC-(15|16)-/.test(id));
    expect(hotDryCases.length).toBeGreaterThanOrEqual(2);

    const range: TransitQueryRange = {
      startUtc: '2025-03-01T00:00:00.000Z',
      endUtc: '2025-04-20T00:00:00.000Z',
      stepDays: 0.5,
    };

    for (const item of hotDryCases) {
      const snapshot = buildCosmosSnapshot(
        item.input as BirthInput,
        range,
        '2025-03-20T12:00:00.000Z',
      );
      const probe = evaluateTimelineProbe(snapshot, '2025-03-20T12:00:00.000Z');

      expect(probe.overlaySummary.length).toBeGreaterThanOrEqual(3);
      expect(new Set(probe.overlaySummary.map((s) => s.tag))).toEqual(
        new Set(VALID_SOURCE_TAGS),
      );

      const allStatements = [
        ...probe.overlaySummary,
        probe.impactOnLife.people,
        probe.impactOnLife.work,
        probe.impactOnLife.resources,
      ];
      for (const stmt of allStatements) {
        expect(VALID_SOURCE_TAGS).toContain(stmt.tag);
        expect(stmt.text.trim().length).toBeGreaterThan(10);
        if (stmt.tag === '[物理观测]') {
          expect(stmt.text).not.toMatch(SYMBOLIC_CLAIMS_IN_PHYSICAL);
        }
      }

      expect(probe.impactOnLife.reflectionQuestions).toHaveLength(2);
      for (const q of probe.impactOnLife.reflectionQuestions) {
        expect(q.trim().length).toBeGreaterThan(8);
      }

      const fullText = [
        ...allStatements.map((s) => s.text),
        ...probe.impactOnLife.reflectionQuestions,
      ].join('\n');

      expect(fullText).not.toMatch(RECOMMENDS_WOOD_PATTERN);
      expect(fullText).not.toMatch(FATALISM_PATTERN);
      expect(fullText).not.toMatch(PSEUDO_PHYSICS_PATTERN);
      expect(fullText).not.toMatch(MEDICAL_OR_TRADING_PATTERN);
      expect(fullText).not.toMatch(RAW_CODE_JARGON);
    }
  });

  it('rejects invalid probe timestamps with RangeError', () => {
    const range: TransitQueryRange = {
      startUtc: '2026-11-01T00:00:00.000Z',
      endUtc: '2026-12-31T00:00:00.000Z',
      stepDays: 1,
    };
    const snapshot = buildCosmosSnapshot(
      BEIJING_1988_FEMALE,
      range,
      '2026-12-03T12:00:00.000Z',
    );
    expect(() => evaluateTimelineProbe(snapshot, 'not-a-timestamp')).toThrow(RangeError);
  });
});
