import { describe, expect, it } from 'vitest';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { computePersonalCosmology } from '../src/engine/advisorMatrix';
import type {
  BirthInput,
  CosmosSnapshot,
  PersonalCosmologyPayload,
  SourceTag,
  TransitQueryRange,
} from '../types/cosmos.schema';
import golden from './goldenCases.json';

const sourceTags = ['[物理观测]', '[符号隐喻]', '[行动参考]'] as const satisfies readonly SourceTag[];
const referenceRange: TransitQueryRange = {
  startUtc: '2025-03-01T00:00:00.000Z',
  endUtc: '2025-04-20T00:00:00.000Z',
  stepDays: 0.5,
};
const physicalVocabulary = /黄经|角距|角速度|UTC|太阳|赤纬|逆行|合相|时刻/;
const symbolicVocabulary = /模型|符号|传统|调候|日主|月令|共振|庙旺|七政|五行|四元素|三元九运/;
const actionVocabulary = /可以|邀请|尝试|试行|记录|核对|观察|决定|回顾|复盘/;
const symbolicClaims = /五行|吉凶|宿命|注定|喜用|偏喜|偏忌|调候|日主|庙旺|落陷|共振(?:灵敏度|倍率|权重|敏感度)|Wu\s*Xing|dignit(?:y|ies)|destiny/i;
const fatalism = /必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|命中注定|在劫难逃|必有灾|必患|必亏|(?:doomed|destined) to fail|inevitable disaster/i;
const assertedPhysicalCause = /(?:引力|磁场|辐射|能量场|gravit(?:y|ational force)|magnetic field)[^。！？.!?]{0,48}(?:改变|导致|造成|操控|决定|触发|影响|causes?|changes?|controls?|determines?|triggers?)[^。！？.!?]{0,48}(?:财运|运势|健康|情绪|感情|命运|wealth|fortune|health|mood|emotions?)/i;
const medicalOrTrading = /(?:诊断(?:你|为)|确诊|你患有|建议(?:服用|停用|增减)|应当(?:停药|服药)|处方|买入|卖出|抛售|建仓|加仓|减仓|做空|荐股|必涨|必跌|you (?:suffer from|have been diagnosed)|(?:buy|sell|short) (?:the stock|shares|crypto))/i;
const recommendsWood = /补(?:充|足|强)?\s*木|(?:增加|增强|增补|增添|添加|助长)\s*(?:木(?:元素|行|气)?|五行中的木)|宜\s*(?:用|取|多)\s*木|(?:add|increase|boost|supplement) (?:the )?wood(?: element)?/i;

function requireLayer3(snapshot: CosmosSnapshot): PersonalCosmologyPayload {
  expect(snapshot.layer3?.layer).toBe('layer3_cosmology');
  if (!snapshot.layer3) throw new Error('The unified snapshot omitted Layer 3');
  return snapshot.layer3;
}

function adviceText(layer3: PersonalCosmologyPayload): string[] {
  return [
    ...layer3.summaryStatements.map(({ text }) => text),
    ...layer3.windows.flatMap(({ title, statements }) => [title, ...statements.map(({ text }) => text)]),
    ...layer3.culturalFootnotes.flatMap(({ title, explanation }) => [title, explanation]),
  ];
}

describe('Layer 3 unified snapshot redlines', () => {
  it.each(golden.cases)('$id keeps physical evidence, symbolic language and action distinct', ({ input }) => {
    const snapshot = buildCosmosSnapshot(input as BirthInput, referenceRange, referenceRange.startUtc);
    const layer3 = requireLayer3(snapshot);
    const { time, transits } = snapshot.layer1;
    const eventInstants = new Set([
      ...transits.retrogrades.flatMap(({ stationRetrogradeUtc, stationDirectUtc }) => [stationRetrogradeUtc, stationDirectUtc]),
      ...transits.ingresses.map(({ utcIso }) => utcIso),
      ...transits.aspects.map(({ exactUtcIso }) => exactUtcIso),
    ]);
    expect(new Set(layer3.summaryStatements.map(({ tag }) => tag))).toEqual(new Set(sourceTags));
    const physicalSummary = layer3.summaryStatements.filter(({ tag }) => tag === '[物理观测]').map(({ text }) => text).join(' ');
    expect(physicalSummary).toContain(time.civilLocalIso);
    expect(physicalSummary).toContain(time.utcIso);
    expect(layer3.windows.length).toBeGreaterThan(0);
    expect(layer3.culturalFootnotes.length).toBeGreaterThan(0);
    for (const window of layer3.windows) {
      expect(new Set(window.statements.map(({ tag }) => tag)), window.id).toEqual(new Set(sourceTags));
      const physical = window.statements.find(({ tag }) => tag === '[物理观测]')?.text ?? '';
      const citedInstants = physical.match(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g) ?? [];
      expect(citedInstants.length, window.id).toBeGreaterThan(0);
      for (const instant of citedInstants) expect(eventInstants.has(instant), window.id).toBe(true);
      expect(Number.isFinite(window.personalRelevanceScore), window.id).toBe(true);
      expect(window.personalRelevanceScore, window.id).toBeGreaterThanOrEqual(0);
      expect(window.personalRelevanceScore, window.id).toBeLessThanOrEqual(100);
    }
    const statements = [
      ...layer3.summaryStatements,
      ...layer3.windows.flatMap(({ statements }) => statements),
      ...layer3.culturalFootnotes.map(({ tag, title, explanation }) => ({ tag, text: `${title}。${explanation}` })),
    ];
    for (const { tag, text } of statements) {
      expect(sourceTags, text).toContain(tag);
      if (tag === '[物理观测]') {
        expect(text).toMatch(physicalVocabulary);
        expect(text).not.toMatch(symbolicClaims);
      } else if (tag === '[符号隐喻]') {
        expect(text).toMatch(symbolicVocabulary);
      } else {
        expect(text).toMatch(actionVocabulary);
      }
    }
    for (const text of adviceText(layer3)) {
      expect(text).not.toMatch(fatalism);
      expect(text).not.toMatch(assertedPhysicalCause);
      expect(text).not.toMatch(medicalOrTrading);
    }
  });

  it.each(golden.cases.filter(({ id }) => /^GC-(15|16)-/.test(id)))(
    '$id retains water and metal priorities throughout the advice',
    ({ input }) => {
      const snapshot = buildCosmosSnapshot(input as BirthInput, referenceRange, referenceRange.startUtc);
      const layer3 = requireLayer3(snapshot);
      const { balanceNeed, quantification } = snapshot.layer2;
      expect(quantification.normalizedPercentages.wood).toBe(0);
      expect(balanceNeed).toMatchObject({ seasonalClimate: 'hot_dry', antiNaiveDeficiencyTriggered: true });
      expect(balanceNeed.favorableElements).toEqual(expect.arrayContaining(['water', 'metal']));
      expect(balanceNeed.favorableElements).not.toContain('wood');
      expect(layer3.summaryStatements.filter(({ tag }) => tag === '[符号隐喻]').map(({ text }) => text).join(' '))
        .toMatch(/水润燥.*金泄燥土/);
      expect(layer3.windows.length).toBeGreaterThan(0);
      for (const { statements } of layer3.windows) {
        expect(statements.find(({ tag }) => tag === '[符号隐喻]')?.text).toMatch(/水润燥.*金泄燥土/);
      }
      for (const text of adviceText(layer3)) expect(text).not.toMatch(recommendsWood);
    },
  );

  it('ranks the same 2025 Mercury retrograde differently with sensitivity and a natal contact', () => {
    const { input } = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;
    const { layer1, layer2 } = buildCosmosSnapshot(input as BirthInput, referenceRange, referenceRange.startUtc);
    const retrograde = layer1.transits.retrogrades.find(({ planet }) => planet === 'Mercury')!;
    const contact = layer1.transits.aspects.find((event) =>
      event.transitPlanet === 'Mercury' && event.natalTarget === 'Sun' && event.aspectDeg === 0 &&
      event.exactUtcIso >= retrograde.stationRetrogradeUtc && event.exactUtcIso <= retrograde.stationDirectUtc,
    );
    expect(contact).toBeDefined();

    const id = `Mercury-retrograde-${retrograde.stationRetrogradeUtc}`;
    function windowFor(resonanceWeight: number, withContact: boolean) {
      const physical = {
        ...layer1,
        transits: { ...layer1.transits, aspects: withContact ? [contact!] : [] },
      };
      const symbolic = {
        ...layer2,
        resonanceProfiles: {
          ...layer2.resonanceProfiles,
          Mercury: { ...layer2.resonanceProfiles.Mercury, resonanceWeight },
        },
      };
      return computePersonalCosmology(physical, symbolic, referenceRange.startUtc).windows.find((item) => item.id === id)!;
    }

    const low = windowFor(0.15, false);
    const lowWithContact = windowFor(0.15, true);
    const highWithContact = windowFor(2.2, true);
    expect(highWithContact.startUtcIso).toBe(low.startUtcIso);
    expect(highWithContact.endUtcIso).toBe(low.endUtcIso);
    expect(highWithContact.triggerPlanets).toEqual(['Mercury']);
    expect(lowWithContact.personalRelevanceScore - low.personalRelevanceScore).toBeGreaterThan(5);
    expect(highWithContact.personalRelevanceScore - lowWithContact.personalRelevanceScore).toBeGreaterThan(30);
    expect(highWithContact.statements.find(({ tag }) => tag === '[物理观测]')?.text).toContain(contact!.exactUtcIso);
  });
});
