import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import type { BirthInput } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const visibleAstroModules = ['time', 'ephemeris', 'transits'];
const outer = ['Uranus', 'Neptune', 'Pluto'] as const;
const forbiddenPhysical = /五行|八字|喜用神|吉凶|wu[\s_-]*xing|\bba[\s-]*zi\b|balanceNeed|resonanceWeight|dignityStatus/i;
const zodiacs = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];
const occidental = ['fire', 'earth', 'air', 'water'];
const namedClaims = [
  /(?:白羊座|\bAries\b)\s*[：:=—-]?\s*(?:(?:的?本命)?(?:五行|元素|属性)\s*(?:为|是|属|[：:])?\s*)?(?:为|属(?:于)?|属于|是|is|equals|has)\s*[“"「]?\s*(?:木(?:属性|象|行)?|wood\b)/i,
  /(?:西方)?四元素(?:与|和|\s*[=:＝]\s*)(?:东方)?五行\s*(?:完全相同|一一对应|等同|等价|相等)/,
  /(?:西方)?四元素\s*[=＝]\s*(?:东方)?五行/,
  /\b(?:Western|four)\s+elements\s*(?:=|are equivalent to|are the same as)\s*(?:the\s+)?(?:five elements|wu[\s-]*xing)\b/i,
];

function records(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.flatMap(records);
  if (value === null || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  return [record, ...Object.values(record).flatMap(records)];
}

function physicalSample() {
  const fixture = golden.cases.find(({ id }) => id.startsWith('GC-17-'))!;
  return computePhysicalAstroPayload(fixture.input as BirthInput, fixture.aspectProbes![1]!.range);
}

describe('Cross-layer veto checks', () => {
  it.each(visibleAstroModules)('Layer 1 %s source has no interpretive vocabulary', (file) => {
    const source = readFileSync(new URL(`../src/engine/${file}.ts`, import.meta.url), 'utf8');
    expect(source.replace(/\bbazi_only\b/g, '')).not.toMatch(forbiddenPhysical);
  });

  it('keeps Layer 1 records free of interpretive keys and values', () => {
    const physical = physicalSample();
    expect(physical.time.trueSolarTime.usageScope).toBe('bazi_only');
    expect(physical.layer).toBe('layer1_physical');
    expect(JSON.stringify(physical).replace(/"bazi_only"/g, '""')).not.toMatch(forbiddenPhysical);
    for (const record of records(physical)) {
      for (const property of Object.keys(record)) {
        expect(property).not.toMatch(/(?:favorable|unfavorable)Elements|westernElement|dignity|zodiacId|ganZhi|dayMaster/i);
      }
    }
  });

  it('dictionary separates the four Western elements from seasonal WuXing', () => {
    const source = readFileSync(new URL('../src/data/knowledgeDict.json', import.meta.url), 'utf8');
    const parsed: unknown = JSON.parse(source);
    const nodes = records(parsed);
    const signRows = nodes.filter((record) => typeof record.zodiacId === 'string' && 'westernElement' in record);
    expect(new Set(signRows.map(({ zodiacId }) => zodiacId))).toEqual(new Set(zodiacs));
    for (const row of signRows) {
      expect(row.westernElement, String(row.zodiacId)).toBe(occidental[zodiacs.indexOf(row.zodiacId as string) % 4]);
      expect(row).not.toHaveProperty('wuXing');
      expect(row).not.toHaveProperty('eastElement');
      expect(row).not.toHaveProperty('easternElement');
      if (row.zodiacId === 'Aries') {
        expect(row.westernElement).toBe('fire');
        expect(['wood', '木']).not.toContain(row.element);
        expect(row).not.toHaveProperty('wood');
      }
    }
    for (const claim of namedClaims) expect(source).not.toMatch(claim);
  });

  it('emits separate Aries modality and seasonal labels, without a WuXing assignment to the sign', () => {
    const physical = physicalSample();
    const sun = physical.geocentric.Sun;
    const chart = computeMetaphysicsFusionPayload({
      ...physical,
      geocentric: { ...physical.geocentric, Sun: { ...sun, apparentEclipticLongitudeDeg: 5 } },
    }, '2025-07-15T12:00:00.000Z');
    const alignment = chart.wheelAlignment.sunAlignment;
    expect(alignment).toMatchObject({ zodiacId: 'Aries', westernElement: 'fire', seasonalWuXing: 'wood' });
    expect(alignment).not.toHaveProperty('wuXing');
    expect(alignment).not.toHaveProperty('easternElement');
    for (const claim of namedClaims) expect(alignment.dimensionComplementNote).not.toMatch(claim);
  });

  it('outer planet changes affect their era positions without assigning or contributing WuXing', () => {
    const physical = physicalSample();
    const reference = '2025-07-15T12:00:00.000Z';
    const original = computeMetaphysicsFusionPayload(physical, reference);
    const geocentric = { ...physical.geocentric };
    for (const body of outer) {
      const state = geocentric[body];
      geocentric[body] = {
        ...state,
        apparentEclipticLongitudeDeg: (state.apparentEclipticLongitudeDeg + 137) % 360,
        isRetrograde: !state.isRetrograde,
        longitudeSpeedDegPerDay: -state.longitudeSpeedDegPerDay,
        altitudeDeg: -state.altitudeDeg,
        isAboveHorizon: state.altitudeDeg <= 0,
      };
    }
    const changed = computeMetaphysicsFusionPayload({ ...physical, geocentric }, reference);
    expect(changed.quantification).toEqual(original.quantification);
    expect(changed.balanceNeed).toEqual(original.balanceNeed);
    expect(changed.resonanceProfiles).toEqual(original.resonanceProfiles);
    const era = changed.wheelAlignment.macroEraContext.outerPlanetsEraLayer;
    expect(era.map((entry) => entry.body).sort()).toEqual([...outer].sort());
    for (const entry of era) {
      expect(entry.wuXingAssigned).toBe(false);
      expect(entry.apparentLongitudeDeg).toBeCloseTo(geocentric[entry.body].apparentEclipticLongitudeDeg, 8);
      expect(entry).not.toHaveProperty('wuXing');
      expect(entry).not.toHaveProperty('element');
      expect(entry).not.toHaveProperty('easternElement');
    }
  });
});
