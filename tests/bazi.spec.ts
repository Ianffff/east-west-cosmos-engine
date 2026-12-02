import { describe, expect, it } from 'vitest';
import { computeBaZiAndQuantification } from '../src/engine/bazi';
import { computeBirthEphemeris } from '../src/engine/ephemeris';
import type { BirthInput, FivePlanetId, PhysicalAstroPayload, WuXing } from '../types/cosmos.schema';
import golden from './goldenCases.json';

const referenceUtc = '2025-07-15T12:00:00.000Z';
const elements = ['wood', 'fire', 'earth', 'metal', 'water'] as const satisfies readonly WuXing[];
const pillarKeys = ['year', 'month', 'day', 'hour'] as const;
const planetElements = {
  Jupiter: 'wood', Mars: 'fire', Saturn: 'earth', Venus: 'metal', Mercury: 'water',
} as const satisfies Record<FivePlanetId, WuXing>;

function physicalFor(input: BirthInput): PhysicalAstroPayload {
  const snapshot = computeBirthEphemeris(input);
  return {
    ...snapshot,
    transits: {
      range: { startUtc: snapshot.time.utcIso, endUtc: snapshot.time.utcIso },
      retrogrades: [],
      ingresses: [],
      aspects: [],
    },
  };
}

function caseInput(id: string): BirthInput {
  return golden.cases.find((c) => c.id === id)!.input as BirthInput;
}

function stemBranchSum(scores: Record<WuXing, number>) {
  for (const element of elements) {
    expect(scores[element], element).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(scores[element]), element).toBe(true);
  }
  expect(Object.keys(scores).sort()).toEqual([...elements].sort());
  return elements.reduce((sum, element) => sum + scores[element], 0);
}

describe('BaZi civil-date boundaries, apparent hours and four-stage quantification', () => {
  it.each(golden.cases)('$id agrees with the four reference pillars and hemisphere convention', ({ input, expectedBaZi }) => {
    const { bazi, quantification, resonanceProfiles } = computeBaZiAndQuantification(physicalFor(input as BirthInput), referenceUtc);
    expect(bazi.ziHourSect).toBe(expectedBaZi.ziHourSect);
    expect(bazi.ziHourSectLabel.length).toBeGreaterThan(0);
    expect(bazi.dayMaster.stem).toBe(expectedBaZi.dayMasterStem);
    expect(bazi.dayMaster.element).toBe(bazi.pillars.day.stemElement);
    expect(bazi.dayMaster.yinYang).toBe(bazi.pillars.day.stemYinYang);
    for (const key of pillarKeys) {
      const p = bazi.pillars[key];
      expect(p.ganZhi, key).toBe(expectedBaZi.pillars[key]);
      expect(`${p.stem}${p.branch}`).toBe(p.ganZhi);
      expect(p.hiddenStems.length).toBeGreaterThan(0);
      expect(p.hiddenStems.reduce((sum, hidden) => sum + hidden.weightRatio, 0)).toBeCloseTo(1, 5);
      for (const hidden of p.hiddenStems) {
        expect(hidden.weightRatio).toBeGreaterThan(0);
        expect(elements).toContain(hidden.element);
      }
    }
    if (expectedBaZi.hemisphereWarningActive) {
      expect(bazi.hemisphereWarning).toMatchObject({ active: true, hemisphere: 'southern' });
      expect(bazi.hemisphereWarning?.message.length).toBeGreaterThan(0);
    } else {
      expect(bazi.hemisphereWarning?.active ?? false).toBe(false);
    }

    const layers = quantification.layerBreakdown;
    expect(layers.basePositionWeights).toEqual({
      yearStem: 8, yearBranch: 10, monthStem: 12, monthBranch: 26,
      dayStem: 10, dayBranch: 14, hourStem: 10, hourBranch: 10,
    });
    expect(stemBranchSum(layers.afterHiddenStems)).toBeCloseTo(100, 2);
    expect(stemBranchSum(layers.afterSeasonalStrength)).toBeGreaterThan(0);
    expect(stemBranchSum(layers.afterRootAndBranchRelations)).toBeGreaterThan(0);
    const rawTotal = stemBranchSum(quantification.rawScores);
    expect(rawTotal).toBeGreaterThan(0);
    expect(stemBranchSum(quantification.normalizedPercentages)).toBeCloseTo(100, 6);
    for (const element of elements) {
      expect(quantification.rawScores[element]).toBeCloseTo(layers.afterRootAndBranchRelations[element], 4);
      expect(Math.abs(quantification.normalizedPercentages[element] - 100 * quantification.rawScores[element] / rawTotal))
        .toBeLessThan(0.03);
    }
    expect(layers.isSeasonalEarthMonth).toBe(expectedBaZi.isSeasonalEarthMonth);

    const planets = Object.keys(planetElements) as FivePlanetId[];
    expect(Object.keys(resonanceProfiles).sort()).toEqual(planets.sort());
    for (const planet of planets) {
      const profile = resonanceProfiles[planet];
      expect(profile).toMatchObject({
        planet, element: planetElements[planet],
        elementPercentage: quantification.normalizedPercentages[planetElements[planet]],
      });
      expect(profile.resonanceWeight).toBeGreaterThan(0);
      expect(Number.isFinite(profile.resonanceWeight)).toBe(true);
    }
  });

  it.each(golden.solarTermBoundaries)('$name switches the month ±5 minutes around its UTC longitude crossing', (term) => {
    const before = physicalFor(caseInput(term.beforeCaseId));
    const after = physicalFor(caseInput(term.afterCaseId));
    const termMs = Date.parse(term.utcIso);
    expect(Math.abs(Date.parse(before.time.utcIso) - termMs + 300_000)).toBeLessThan(1000);
    expect(Math.abs(Date.parse(after.time.utcIso) - termMs - 300_000)).toBeLessThan(1000);
    const chartBefore = computeBaZiAndQuantification(before, referenceUtc).bazi;
    const chartAfter = computeBaZiAndQuantification(after, referenceUtc).bazi;
    expect(chartBefore.pillars.month.branch).toBe(term.previousMonthBranch);
    expect(chartAfter.pillars.month.branch).toBe(term.nextMonthBranch);
    expect(chartBefore.pillars.year.ganZhi !== chartAfter.pillars.year.ganZhi).toBe(term.name === '立春');
    expect(chartBefore.solarTermContext.nextSolarTerm).toBe(term.name);
    expect(chartAfter.solarTermContext.currentSolarTerm).toBe(term.name);
    for (const at of [chartBefore.solarTermContext.nextSolarTermUtcIso, chartAfter.solarTermContext.currentSolarTermUtcIso]) {
      expect(at).toMatch(/Z$/);
      expect(Math.abs(Date.parse(at!) - termMs)).toBeLessThan(60_000);
    }
  });

  it('uses the same solar instant for both late-Zi sects and advances only the sect-1 day pillar', () => {
    const first = golden.cases.find(({ id }) => id.startsWith('GC-07-'))!.input as BirthInput;
    const second = { ...first, ziHourSect: 2 } as const;
    const a = physicalFor(first);
    const b = physicalFor(second);
    expect(a.time.utcIso).toBe(b.time.utcIso);
    expect(a.time.trueSolarTime).toEqual(b.time.trueSolarTime);
    expect(a.time.trueSolarTime.hour).toBe(23);
    const p = computeBaZiAndQuantification(a, referenceUtc).bazi.pillars;
    const q = computeBaZiAndQuantification(b, referenceUtc).bazi.pillars;
    expect(p.day.ganZhi).toBe('癸丑');
    expect(q.day.ganZhi).toBe('壬子');
    expect([p.year.ganZhi, p.month.ganZhi, p.hour.ganZhi])
      .toEqual([q.year.ganZhi, q.month.ganZhi, q.hour.ganZhi]);
    expect(p.hour.ganZhi).toBe('壬子');
  });

  it('uses the apparent 13:00 boundary in Chengdu with the civil clock in the same hour', () => {
    const before = physicalFor(caseInput('chengdu-shichen-before'));
    const after = physicalFor(caseInput('chengdu-shichen-after'));
    expect(before.input.hour).toBe(after.input.hour);
    expect(before.time.trueSolarTime.hour).toBe(12);
    expect(after.time.trueSolarTime.hour).toBe(13);
    expect(computeBaZiAndQuantification(before, referenceUtc).bazi.pillars.hour.branch).toBe('午');
    expect(computeBaZiAndQuantification(after, referenceUtc).bazi.pillars.hour.branch).toBe('未');
  });

  it.each(golden.seasonalEarthTransitions)('$monthBranch keeps earth strength bounded and smooth across $name', (term) => {
    const [before, after] = [term.beforeCaseId, term.afterCaseId]
      .map((id) => computeBaZiAndQuantification(physicalFor(caseInput(id)), referenceUtc));
    expect(before!.bazi.pillars).toEqual(after!.bazi.pillars);
    const a = before!.quantification.layerBreakdown;
    const b = after!.quantification.layerBreakdown;
    expect(a.isSeasonalEarthMonth && b.isSeasonalEarthMonth).toBe(true);
    for (const layers of [a, b]) {
      // A QA bound on seasonal amplification alone, independent of the chart's final earth percentage.
      expect(layers.afterHiddenStems.earth).toBeGreaterThan(0);
      expect(layers.afterSeasonalStrength.earth / layers.afterHiddenStems.earth).toBeLessThan(1.5);
    }
    expect(Math.abs(a.afterSeasonalStrength.earth - b.afterSeasonalStrength.earth)).toBeLessThan(0.5);
    expect(Math.abs(
      before!.quantification.normalizedPercentages.earth - after!.quantification.normalizedPercentages.earth,
    )).toBeLessThan(0.5);
  });

  it.each(golden.cases.filter((c) => c.expectedBaZi.antiNaiveDeficiencyExpected))(
    '$id refuses wood and favors water and metal for a wood-free summer fire chart',
    ({ input, expectedBaZi }) => {
      const { bazi, quantification, balanceNeed } = computeBaZiAndQuantification(physicalFor(input as BirthInput), referenceUtc);
      expect(bazi.dayMaster.element).toBe('fire');
      expect(bazi.pillars.month.branch).toBe('午');
      expect(quantification.normalizedPercentages.wood).toBe(expectedBaZi.woodPercentage);
      expect(balanceNeed.seasonalClimate).toBe(expectedBaZi.expectedClimate);
      expect(balanceNeed.antiNaiveDeficiencyTriggered).toBe(true);
      expect(balanceNeed.favorableElements).not.toContain('wood');
      expect(balanceNeed.scores.wood).toBeLessThanOrEqual(0);
      expect(balanceNeed.favorableElements).toEqual(expect.arrayContaining(expectedBaZi.expectedFavorableElements!));
    },
  );

  it('keeps balance need and elemental percentages independent of planetary motion and visibility', () => {
    const input = golden.cases.find(({ id }) => id.startsWith('GC-15-'))!.input as BirthInput;
    const physical = physicalFor(input);
    const original = computeBaZiAndQuantification(physical, referenceUtc);
    const states = physical.geocentric;
    const mercury = states.Mercury;
    const changed = computeBaZiAndQuantification({
      ...physical,
      geocentric: {
        ...states,
        Mercury: {
          ...mercury, isStationary: false, isRetrograde: !mercury.isRetrograde,
          longitudeSpeedDegPerDay: mercury.isRetrograde ? 1 : -1,
          isAboveHorizon: !mercury.isAboveHorizon, altitudeDeg: mercury.isAboveHorizon ? -30 : 30,
        },
      },
    }, referenceUtc);
    expect(changed.quantification).toEqual(original.quantification);
    expect(changed.balanceNeed).toEqual(original.balanceNeed);
    expect(changed.resonanceProfiles.Mercury.motionModifier).not.toBe(original.resonanceProfiles.Mercury.motionModifier);
    expect(changed.resonanceProfiles.Mercury.horizonModifier).not.toBe(original.resonanceProfiles.Mercury.horizonModifier);
  });
});
