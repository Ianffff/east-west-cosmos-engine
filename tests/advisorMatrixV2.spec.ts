import { beforeAll, describe, expect, it } from 'vitest';
import { computePersonalCosmology } from '../src/engine/advisorMatrix';
import { computeBaZiAndQuantification } from '../src/engine/bazi';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';
import type {
  BirthInput,
  CosmosSnapshot,
  FivePlanetId,
  PersonalCosmologySynthesisV2,
  TransitQueryRange,
} from '../types/cosmos.schema';
import golden from './goldenCases.json';

const referenceRange: TransitQueryRange = {
  startUtc: '2025-03-01T00:00:00.000Z',
  endUtc: '2025-04-20T00:00:00.000Z',
  stepDays: 0.5,
};
const sampleInput = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!.input as BirthInput;
const planetNames: Record<FivePlanetId, string> = {
  Mercury: '水星', Venus: '金星', Mars: '火星', Jupiter: '木星', Saturn: '土星',
};
const fatalism = /必破财|克亲|血光|灾厄|诸事不宜|注定|大凶|在劫难逃|必有灾|必患|必亏|(?:doomed|destined) to fail|inevitable disaster/i;
const physicalCause = /(?:引力|磁场|辐射|能量场|gravity|magnetic field)[^。！？.!?]{0,48}(?:改变|导致|造成|操控|决定|触发|影响|causes?|changes?|controls?|determines?|triggers?)/i;
const medicalOrTrading = /诊断|确诊|你患有|用药|停药|服药|处方|治疗|投资|买入|卖出|抛售|建仓|加仓|减仓|做空|荐股|必涨|必跌|you (?:suffer from|have been diagnosed)|(?:buy|sell|short) (?:the stock|shares|crypto)/i;
const recommendsWood = /补(?:充|足|强)?\s*木|(?:增加|增强|增补|增添|添加|助长)\s*(?:木(?:元素|行|气)?|五行中的木)|宜\s*(?:用|取|多)\s*木|(?:add|increase|boost|supplement) (?:the )?wood(?: element)?/i;
const symbolicVocabulary = /五行|八字|吉凶|喜用|偏喜|偏忌|调候|日主|庙旺|落陷|共振|大运|流年|流月|Wu\s*Xing|dignity/i;
const utcPattern = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g;

function requireSynthesis(synthesis: PersonalCosmologySynthesisV2 | undefined) {
  expect(synthesis, 'Layer 3 must expose synthesisV2').toBeDefined();
  return synthesis!;
}

describe('V2 featured cosmology', () => {
  let snapshot: CosmosSnapshot;

  beforeAll(() => {
    snapshot = buildCosmosSnapshot(sampleInput, referenceRange);
  });

  it('exposes synthesis from the engine and the unified snapshot', () => {
    const direct = computePersonalCosmology(snapshot.layer1, snapshot.layer2);
    expect(requireSynthesis(direct.synthesisV2)).toEqual(requireSynthesis(snapshot.layer3?.synthesisV2));
  });

  it('curates high-scoring windows in time order with no overlapping windows for the same planet', () => {
    const { featuredWindows } = requireSynthesis(snapshot.layer3?.synthesisV2);
    expect(featuredWindows.length).toBeGreaterThanOrEqual(3);
    expect(featuredWindows.length).toBeLessThanOrEqual(5);
    expect(new Set(featuredWindows.map(({ id }) => id)).size).toBe(featuredWindows.length);
    const fullRanking = snapshot.layer3!.windows;
    expect(fullRanking.length).toBeGreaterThan(5);
    expect(featuredWindows.map(({ id }) => id)).toContain(fullRanking[0]!.id);
    for (const [i, window] of featuredWindows.entries()) {
      expect(window.startUtcIso >= referenceRange.startUtc).toBe(true);
      expect(window.endUtcIso <= referenceRange.endUtc).toBe(true);
      for (const other of featuredWindows.slice(i + 1)) {
        expect(other.startUtcIso >= window.startUtcIso).toBe(true);
        if (window.triggerPlanets.some((planet) => other.triggerPlanets.includes(planet))) {
          expect(other.startUtcIso > window.endUtcIso).toBe(true);
        }
      }
    }
  });

  it('uses each event’s Eastern calendar across a DaYun turnover and the Qingming month boundary', () => {
    const { layer1, layer2 } = snapshot;
    const { transits } = layer1;
    const beforeTurnover = transits.aspects.find(({ exactUtcIso }) => exactUtcIso.startsWith('2025-03-30'))!;
    const beforeQingming = transits.aspects.find(({ exactUtcIso }) => exactUtcIso.startsWith('2025-04-01'))!;
    const afterQingming = transits.aspects.find(({ exactUtcIso }) => exactUtcIso > '2025-04-06')!;
    const aspects = [beforeTurnover, beforeQingming, afterQingming];
    const { synthesisV2 } = computePersonalCosmology({
      ...layer1,
      transits: { ...transits, retrogrades: [], ingresses: [], aspects },
    }, layer2);
    const { featuredWindows } = requireSynthesis(synthesisV2);
    expect(featuredWindows.map(({ startUtcIso }) => startUtcIso)).toEqual(aspects.map(({ exactUtcIso }) => exactUtcIso));
    expect(featuredWindows.map(({ easternContext }) => easternContext)).toEqual([
      expect.stringContaining('丙子大运、乙巳流年、己卯流月'),
      expect.stringContaining('乙亥大运、乙巳流年、己卯流月'),
      expect.stringContaining('乙亥大运、乙巳流年、庚辰流月'),
    ]);
  });

  it('keeps out-of-horizon events in V1 and omits them from the twelve calendar months of V2', () => {
    const extendedRange = {
      startUtc: '2025-01-01T00:00:00.000Z', endUtc: '2026-04-01T00:00:00.000Z', stepDays: 0.5,
    };
    const { layer1, layer2 } = buildCosmosSnapshot(sampleInput, extendedRange);
    const { transits } = layer1;
    const before = transits.aspects.find(({ exactUtcIso }) => exactUtcIso < '2026-01-01')!;
    const after = transits.aspects.find(({ exactUtcIso }) => exactUtcIso > '2026-01-01')!;
    const advice = computePersonalCosmology({
      ...layer1,
      transits: { ...transits, retrogrades: [], ingresses: [], aspects: [before, after] },
    }, layer2);
    expect(advice.windows.map(({ startUtcIso }) => startUtcIso)).toEqual(expect.arrayContaining([before.exactUtcIso, after.exactUtcIso]));
    expect(requireSynthesis(advice.synthesisV2).featuredWindows.map(({ startUtcIso }) => startUtcIso))
      .toEqual([before.exactUtcIso]);
  });

  it.each(['2026-12-03T00:00:00.000Z', '1986-07-15T00:00:00.000Z'])(
    'curates the first birth year with its own Eastern calendar when the reference is %s',
    (referenceUtcIso) => {
      const beijing = BIRTH_PRESETS.find(({ id }) => id === 'beijing-1988-dst')!.input;
      const birthYearRange = { startUtc: '1988-07-15T05:30:00.000Z', endUtc: '1989-07-15T05:30:00.000Z' };
      const birthYear = buildCosmosSnapshot(beijing, birthYearRange, referenceUtcIso);
      const { featuredWindows } = requireSynthesis(birthYear.layer3?.synthesisV2);
      expect(featuredWindows.length).toBeGreaterThanOrEqual(3);
      expect(featuredWindows.length).toBeLessThanOrEqual(5);
      expect(new Set(featuredWindows.map(({ id }) => id)).size).toBe(featuredWindows.length);
      if (referenceUtcIso > birthYearRange.endUtc) expect(birthYear.layer3?.windows).toEqual([]);

      for (const window of featuredWindows) {
        const { startUtcIso, endUtcIso, easternContext, physicalAnchor } = window;
        expect(startUtcIso >= birthYearRange.startUtc && endUtcIso <= birthYearRange.endUtc).toBe(true);
        expect(startUtcIso <= endUtcIso).toBe(true);
        const eventUtc = physicalAnchor.text.match(utcPattern)![0]!;
        const contextUtc = [startUtcIso, eventUtc, endUtcIso].sort()[1]!;
        const { currentTimeline } = computeBaZiAndQuantification(birthYear.layer1, contextUtc).bazi;
        expect(currentTimeline.currentDayunIndex).toBeNull();
        expect(easternContext).toContain(contextUtc);
        expect(easternContext).toContain(`暂无生效大运、${currentTimeline.liunian.ganZhi}流年、${currentTimeline.liuyue.ganZhi}流月`);
      }
    },
  );

  it.each([1, 3])('keeps %s forward events and fills only up to three from earlier events', (futureCount) => {
    const { layer1, layer2 } = snapshot;
    const { transits } = layer1;
    const referenceUtc = '2025-04-10T00:00:00.000Z';
    const distinctAspects = [...new Map(transits.aspects.map((event) => [event.exactUtcIso, event])).values()];
    const past = distinctAspects.filter(({ exactUtcIso }) => exactUtcIso < referenceUtc).slice(0, 4);
    const future = distinctAspects.filter(({ exactUtcIso }) => exactUtcIso >= referenceUtc).slice(0, futureCount);
    expect(future).toHaveLength(futureCount);
    const physical = { ...layer1, transits: { ...transits, retrogrades: [], ingresses: [], aspects: [...past, ...future] } };
    const fullRanking = computePersonalCosmology(physical, layer2).windows;
    const bestPast = fullRanking.filter(({ endUtcIso }) => endUtcIso < referenceUtc).slice(0, 3 - futureCount);
    const advice = computePersonalCosmology(physical, layer2, referenceUtc);
    expect(advice.windows).toHaveLength(futureCount);
    const { featuredWindows } = requireSynthesis(advice.synthesisV2);
    expect(featuredWindows.map(({ startUtcIso }) => startUtcIso)).toEqual([
      ...bestPast.map(({ startUtcIso }) => startUtcIso), ...future.map(({ exactUtcIso }) => exactUtcIso),
    ].sort());
  });

  it('keeps the two actual turning points when a lone retrograde also generates a V1 period window', () => {
    const { layer1, layer2 } = snapshot;
    const event = layer1.transits.retrogrades.find(({ planet }) => planet === 'Mercury')!;
    const advice = computePersonalCosmology({
      ...layer1,
      transits: { ...layer1.transits, retrogrades: [event], ingresses: [], aspects: [] },
    }, layer2);
    expect(advice.windows).toHaveLength(3);
    const { featuredWindows } = requireSynthesis(advice.synthesisV2);
    expect(featuredWindows).toHaveLength(2);
    expect(featuredWindows.map(({ physicalAnchor }) => physicalAnchor.text)).toEqual([
      expect.stringContaining(event.stationRetrogradeUtc), expect.stringContaining(event.stationDirectUtc),
    ]);
  });

  it('returns an empty selection when the transit range contains no events', () => {
    const { layer1, layer2 } = snapshot;
    const advice = computePersonalCosmology({
      ...layer1,
      transits: { ...layer1.transits, retrogrades: [], ingresses: [], aspects: [] },
    }, layer2, '2025-04-21T00:00:00.000Z');
    expect(requireSynthesis(advice.synthesisV2).featuredWindows).toEqual([]);
  });

  it('pairs natal day-master and climate with the most sensitive of the five planets', () => {
    const { natalEastWestEssence } = requireSynthesis(snapshot.layer3?.synthesisV2);
    const { bazi, resonanceProfiles } = snapshot.layer2;
    const strongest = Object.values(resonanceProfiles).reduce((a, b) => a.resonanceWeight >= b.resonanceWeight ? a : b);
    expect(natalEastWestEssence.baziCore).toContain(`${bazi.dayMaster.stem}日主`);
    expect(natalEastWestEssence.baziCore).toMatch(/调候.*偏喜.*偏忌/);
    expect(natalEastWestEssence.planetaryResonanceCore).toContain(planetNames[strongest.planet]);
    expect(natalEastWestEssence.planetaryResonanceCore).toContain(strongest.resonanceWeight.toFixed(2));
    expect(natalEastWestEssence.harmonyPrinciple).toContain(planetNames[strongest.planet]);
    expect(natalEastWestEssence.harmonyPrinciple).toContain('调候');
    expect(natalEastWestEssence.statements.every(({ tag }) => tag === '[符号隐喻]' || tag === '[行动参考]')).toBe(true);
    expect(natalEastWestEssence.statements.length).toBeGreaterThan(0);
  });

  it('closes with agency within changing time and space and three distinct reflection prompts and principles', () => {
    const { closingReflection } = requireSynthesis(snapshot.layer3?.synthesisV2);
    expect(closingReflection.cosmicPerspective).toMatch(/宇宙时空的一部分.*时间.*空间.*调整/);
    expect(new Set(closingReflection.reflectionPrompts).size).toBe(3);
    expect(closingReflection.reflectionPrompts).toHaveLength(3);
    for (const question of closingReflection.reflectionPrompts) expect(question).toMatch(/.{12,}[？?]$/);
    expect(closingReflection.actionPrinciples).toHaveLength(3);
    expect(new Set(closingReflection.actionPrinciples.map(({ text }) => text)).size).toBe(3);
    for (const { tag, text } of closingReflection.actionPrinciples) {
      expect(['[行动参考]', '[符号隐喻]']).toContain(tag);
      expect(text.trim().length).toBeGreaterThan(12);
    }
  });
});

describe('V2 evidence boundaries for all 52 golden charts', () => {
  it.each(golden.cases)('$id grounds the featured copy in observation and personal choice', ({ input, id }) => {
    const snapshot = buildCosmosSnapshot(input as BirthInput, referenceRange);
    const synthesis = requireSynthesis(snapshot.layer3?.synthesisV2);
    const { balanceNeed, quantification, resonanceProfiles } = snapshot.layer2;
    const { retrogrades, ingresses, aspects } = snapshot.layer1.transits;
    const eventInstants = new Set([
      ...retrogrades.flatMap(({ stationRetrogradeUtc, stationDirectUtc }) => [stationRetrogradeUtc, stationDirectUtc]),
      ...ingresses.map(({ utcIso }) => utcIso),
      ...aspects.map(({ exactUtcIso }) => exactUtcIso),
    ]);
    const copy = JSON.stringify(synthesis);
    for (const forbidden of [fatalism, physicalCause, medicalOrTrading, recommendsWood]) {
      expect(copy).not.toMatch(forbidden);
    }
    expect(synthesis.featuredWindows.length).toBeGreaterThanOrEqual(3);
    expect(synthesis.featuredWindows.length).toBeLessThanOrEqual(5);
    for (const window of synthesis.featuredWindows) {
      const planet = window.triggerPlanets[0]!;
      expect(window.easternContext).toMatch(/本命.*调候/);
      expect(window.easternContext).toMatch(/大运.*流年.*流月/);
      expect(window.westernContext).toContain(planetNames[planet]);
      expect(window.westernContext).toMatch(/逆行|停滞|转顺|换座|进入|重入|相位|合相|刑相|拱相|冲相/);
      expect(window.westernContext).toContain(`${resonanceProfiles[planet].resonanceWeight.toFixed(2)} 倍`);
      expect(window.eastWestSynergy.tag).toBe('[符号隐喻]');
      expect(window.eastWestSynergy.text).toContain('调候');
      expect(window.eastWestSynergy.text).toContain(planetNames[planet]);
      expect(window.physicalAnchor.tag).toBe('[物理观测]');
      expect(window.physicalAnchor.text).toMatch(/视黄经|角距|角速度/);
      expect(window.physicalAnchor.text).not.toMatch(symbolicVocabulary);
      const times = window.physicalAnchor.text.match(utcPattern) ?? [];
      expect(times.length).toBeGreaterThan(0);
      for (const instant of times) expect(eventInstants.has(instant)).toBe(true);
      expect(window.actionGuidance.tag).toBe('[行动参考]');
      expect(window.actionGuidance.text).toMatch(/可以|试行|尝试|记录|回顾|核对/);
      const impacts = [window.impactOnPeople, window.impactOnWork, window.impactOnResources];
      expect(new Set(impacts).size).toBe(3);
      expect(window.impactOnPeople).toMatch(/对方|同伴|合作|彼此|相关的人/);
      expect(window.impactOnWork).toMatch(/任务|计划|安排|流程|交付|实验/);
      expect(window.impactOnResources).toMatch(/时间|精力|资料|工具|物件|余量/);
      for (const impact of impacts) expect(impact.trim().length).toBeGreaterThan(12);
    }
    if (/^GC-(15|16)-/.test(id)) {
      expect(quantification.normalizedPercentages.wood).toBe(0);
      expect(balanceNeed.favorableElements).toEqual(expect.arrayContaining(['water', 'metal']));
      expect(synthesis.natalEastWestEssence.baziCore).toMatch(/水润燥.*金泄燥土/);
      for (const { easternContext } of synthesis.featuredWindows) {
        expect(easternContext).toMatch(/水润燥.*金泄燥土/);
      }
    }
  });
});
