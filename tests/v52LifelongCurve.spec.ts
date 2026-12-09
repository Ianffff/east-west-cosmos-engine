import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import {
  computeLifelongCurveV52,
  reconcileMacroYearWithMicroWindows,
} from '../src/engine/lifelongCurveEngine';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import type {
  BirthInput,
  LifelongYearNode,
  RhythmWindowV3,
} from '../types/cosmos.schema';

const ROOT = path.resolve(__dirname, '..');
const REF_2026 = '2026-12-09T00:00:00.000Z';

const BEIJING_1988_F: BirthInput = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
const BEIJING_1988_M: BirthInput = { ...BEIJING_1988_F, gender: 'male' };

const CASE_1998_FOLLOW: BirthInput = {
  year: 1998,
  month: 6,
  day: 15,
  hour: 11,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1978_FOUR_WU: BirthInput = {
  year: 1978,
  month: 6,
  day: 13,
  hour: 11,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1991_QUASI_FOLLOW: BirthInput = {
  year: 1991,
  month: 9,
  day: 24,
  hour: 17,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_2026_NEWBORN: BirthInput = {
  year: 2026,
  month: 12,
  day: 7,
  hour: 16,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1900_EARLY: BirthInput = {
  year: 1900,
  month: 6,
  day: 15,
  hour: 12,
  minute: 0,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_2090_FUTURE: BirthInput = {
  year: 2090,
  month: 6,
  day: 15,
  hour: 10,
  minute: 0,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

function pearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = xs[i]! - meanX;
    const dy = ys[i]! - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  return denom === 0 ? 0 : num / denom;
}

const FORBIDDEN_LIFELONG_RE = /寿元|生死|大凶|灾劫|死|绝命|必死|断崖归零/;

describe('V5.2 Lifelong Curve (0–85 Years Macro Waveform & Year Drill-Down): T1–T6 Golden Regressions', () => {
  it('T1: differentiates 1988-07-15 Female vs Male mirror DaYun curves (Pearson < 0.35) and hits exact Saturn Return & Uranus Opposition', () => {
    const fBundle = computeCosmosClientBundle(BEIJING_1988_F, { referenceUtcIso: REF_2026 });
    const mBundle = computeCosmosClientBundle(BEIJING_1988_M, { referenceUtcIso: REF_2026 });

    const fCurve = computeLifelongCurveV52(
      fBundle.snapshot.layer1,
      fBundle.snapshot.layer2,
      fBundle.rhythmV3.ziweiChart,
      REF_2026,
    );
    const mCurve = computeLifelongCurveV52(
      mBundle.snapshot.layer1,
      mBundle.snapshot.layer2,
      mBundle.rhythmV3.ziweiChart,
      REF_2026,
    );

    expect(fCurve.nodes).toHaveLength(86);
    expect(mCurve.nodes).toHaveLength(86);
    expect(fCurve.nodes[0]!.age).toBe(0);
    expect(fCurve.nodes[0]!.nominalAge).toBe(1);
    expect(fCurve.nodes[85]!.age).toBe(85);
    expect(fCurve.nodes[85]!.nominalAge).toBe(86);

    for (const n of [...fCurve.nodes, ...mCurve.nodes]) {
      expect(n.score).toBeGreaterThanOrEqual(28);
      expect(n.score).toBeLessThanOrEqual(92);
    }

    const r = pearsonCorrelation(
      fCurve.nodes.map((n) => n.score),
      mCurve.nodes.map((n) => n.score),
    );
    expect(r).toBeLessThan(0.35);

    // Real astronomy slow-planet milestones: Saturn Return #1 (~28-30), #2 (~57-60), Uranus Opposition (~41-44)
    const saturnReturnAges = fCurve.nodes
      .filter((n) => n.milestones.some((m) => m.kind === 'saturn_return'))
      .map((n) => n.age);
    expect(saturnReturnAges.some((a) => a >= 27 && a <= 31)).toBe(true);
    expect(saturnReturnAges.some((a) => a >= 56 && a <= 61)).toBe(true);

    const uranusOppAges = fCurve.nodes
      .filter((n) => n.milestones.some((m) => m.kind === 'uranus_opposition'))
      .map((n) => n.age);
    expect(uranusOppAges.some((a) => a >= 40 && a <= 45)).toBe(true);

    // Current age marker for 1988 born in 2026 -> age 38
    expect(fCurve.currentAgeIndex).toBe(38);
    expect(fCurve.goldenBands.length).toBeGreaterThanOrEqual(2);
    expect(fCurve.goldenBands.length).toBeLessThanOrEqual(3);
    expect(fCurve.turningBands.length).toBeGreaterThanOrEqual(1);
    expect(fCurve.turningBands.length).toBeLessThanOrEqual(2);
  });

  it('T2: drops >= 18 points on pattern-breaking Water/Metal DaYun for 1998-06-15 Follow-Momentum (从势格) chart', () => {
    const b = computeCosmosClientBundle(CASE_1998_FOLLOW, { referenceUtcIso: REF_2026 });
    const curve = b.lifelongCurveV52;
    expect(curve).toBeDefined();

    const breakerBands = curve.dayunBands.filter((d) => d.isPatternBreaker);
    expect(breakerBands.length).toBeGreaterThan(0);

    const breakerNodes = curve.nodes.filter((n) =>
      breakerBands.some((band) => n.age >= band.startAge && n.age <= band.endAge),
    );
    const favorableNodes = curve.nodes.filter((n) => {
      const band = curve.dayunBands.find((d) => n.age >= d.startAge && n.age <= d.endAge);
      return band && !band.isPatternBreaker && band.affinityScore >= 0.25;
    });

    const peakFavScore = Math.max(...favorableNodes.map((n) => n.score));
    const minBreakerScore = Math.min(...breakerNodes.map((n) => n.score));
    expect(peakFavScore - minBreakerScore).toBeGreaterThanOrEqual(18);
    expect(breakerNodes.some((n) => n.hasSevereBreakerHit || n.stance === 'caution')).toBe(true);
  });

  it('T3: forms deep trough on Water Officer/Killer DaYun for 1978-06-13 Dominant-One (炎上专旺格) chart', () => {
    const b = computeCosmosClientBundle(CASE_1978_FOUR_WU, { referenceUtcIso: REF_2026 });
    const curve = b.lifelongCurveV52;
    expect(curve).toBeDefined();

    // Water DaYun bands (壬/癸/子/亥) vs Fire/Wood/Earth favorable DaYun bands
    const waterBands = curve.dayunBands.filter((d) => /[壬癸子亥]/.test(d.ganZhi));
    expect(waterBands.length).toBeGreaterThan(0);

    const waterNodes = curve.nodes.filter((n) =>
      waterBands.some((band) => n.age >= band.startAge && n.age <= band.endAge),
    );
    const favNodes = curve.nodes.filter((n) => {
      const band = curve.dayunBands.find((d) => n.age >= d.startAge && n.age <= d.endAge);
      return band && band.affinityScore >= 0.25;
    });

    const avgWater = waterNodes.reduce((s, n) => s + n.score, 0) / Math.max(1, waterNodes.length);
    const avgFav = favNodes.reduce((s, n) => s + n.score, 0) / Math.max(1, favNodes.length);
    expect(avgFav - avgWater).toBeGreaterThanOrEqual(12);
    expect(Math.min(...waterNodes.map((n) => n.score))).toBeLessThanOrEqual(52);
  });

  it('T4: highlights 辛丑 Metal/Earth golden rising band and dual-track turning pullback for 1991-09-24 Quasi-Follow Wealth (假从财格)', () => {
    const b = computeCosmosClientBundle(CASE_1991_QUASI_FOLLOW, { referenceUtcIso: REF_2026 });
    const curve = b.lifelongCurveV52;
    expect(curve).toBeDefined();

    const xinChouBand = curve.dayunBands.find((d) => d.ganZhi === '辛丑');
    expect(xinChouBand).toBeDefined();
    const xinChouNodes = curve.nodes.filter(
      (n) => n.age >= xinChouBand!.startAge && n.age <= xinChouBand!.endAge,
    );
    const avgXinChou = xinChouNodes.reduce((s, n) => s + n.score, 0) / xinChouNodes.length;
    expect(avgXinChou).toBeGreaterThanOrEqual(66);

    const dualTrackNodes = curve.nodes.filter((n) => n.isDualTrackTurning);
    expect(dualTrackNodes.length).toBeGreaterThan(0);
    const minDualScore = Math.min(...dualTrackNodes.map((n) => n.score));
    expect(avgXinChou - minDualScore).toBeGreaterThanOrEqual(12);
  });

  it('T5: supports past/future/birth-year drill-down anchoring and prevents macro/micro contradiction via reconcileMacroYearWithMicroWindows', () => {
    // Past year 2017 drill-down
    const b2017 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2017,
    });
    expect(b2017.rhythmV3.rangeStartUtc.startsWith('2017-01-01')).toBe(true);
    expect(b2017.rhythmV3.rangeEndUtc.startsWith('2017-12-31')).toBe(true);
    expect(b2017.referenceUtcIso.startsWith('2017-06-15')).toBe(true);

    // Future year 2032 drill-down
    const b2032 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2032,
    });
    expect(b2032.rhythmV3.rangeStartUtc.startsWith('2032-01-01')).toBe(true);
    expect(b2032.rhythmV3.rangeEndUtc.startsWith('2032-12-31')).toBe(true);

    // Birth year 1988 drill-down auto-routes to birth_year (never pre_birth)
    const b1988 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 1988,
    });
    expect(b1988.transitMode).toBe('birth_year');
    expect(b1988.rhythmV3.observationGuard?.lifeStage).not.toBe('pre_birth');

    // Direct reconciliation unit check: macro opportunity + 4 micro cautions -> adjusted away from opportunity
    const mockOppNode: LifelongYearNode = {
      ...b2032.lifelongCurveV52.nodes[44]!,
      stance: 'opportunity',
      score: 68,
    };
    const mockCautionNode: LifelongYearNode = {
      ...b2032.lifelongCurveV52.nodes[44]!,
      stance: 'caution',
      score: 48,
    };
    const baseWin = b2032.rhythmV3.windows[0]!;
    const mkWin = (
      id: string,
      archetype: RhythmWindowV3['archetype'],
      verdict: string,
      ev: string,
    ): RhythmWindowV3 => ({
      ...baseWin,
      id,
      archetype,
      hookTitle: archetype === 'expansion' ? '格局打开 · 借势扩容窗' : '结构承压 · 砍掉冗余负担',
      headline: archetype === 'expansion' ? '拓展与升级顺风期' : '结构减负校准期',
      oneLineVerdict: verdict,
      evidenceSummary: ev,
      synthesisV35: undefined,
    });

    const fourCautions = [
      mkWin('c1', 'calibration_recharge', '外部牵扯略多，易过载', '略显过载宜留白'),
      mkWin('c2', 'consolidation_review', '外部牵扯略多，易过载', '略显过载宜留白'),
      mkWin('c3', 'calibration_recharge', '外部牵扯略多，易过载', '略显过载宜留白'),
      mkWin('c4', 'consolidation_review', '外部牵扯略多，易过载', '略显过载宜留白'),
      mkWin('c5', 'breakthrough', '重心落在推进', '平和可调'),
    ];
    const recDown = reconcileMacroYearWithMicroWindows(mockOppNode, fourCautions);
    expect(recDown.wasAdjusted).toBe(true);
    expect(recDown.reconciledStance).toBe('breakthrough');
    expect(recDown.reconciliationNotePlain).toBeTruthy();

    const fourOpps = [
      mkWin('o1', 'expansion', '顺势起飞', '助喜顺势'),
      mkWin('o2', 'expansion', '顺势起飞', '助喜顺势'),
      mkWin('o3', 'expansion', '顺势起飞', '助喜顺势'),
      mkWin('o4', 'expansion', '顺势起飞', '助喜顺势'),
    ];
    const recUp = reconcileMacroYearWithMicroWindows(mockCautionNode, fourOpps);
    expect(recUp.wasAdjusted).toBe(true);
    expect(recUp.reconciledStance).toBe('breakthrough');
    expect(recUp.reconciliationNotePlain).toBeTruthy();
  });

  it('T6: handles newborn/1900/2090->2175 extreme boundaries, runs < 100ms, stays 100% taboo-free, and renders dual-mode UI cleanly', () => {
    // Newborn age-stage copy compliance
    const newbornBundle = computeCosmosClientBundle(CASE_2026_NEWBORN, { referenceUtcIso: REF_2026 });
    const nbCurve = newbornBundle.lifelongCurveV52;
    expect(nbCurve.computeDurationMs).toBeLessThan(100);
    for (const n of nbCurve.nodes) {
      if (n.age <= 11) {
        expect(n.ageStage).toBe('child_nurturing');
        expect(n.plainOneLine).not.toMatch(/职场|升职|加薪|创业|跳槽|融资|择偶|伴侣/);
      } else if (n.age <= 16) {
        expect(n.ageStage).toBe('youth_study');
      } else {
        expect(n.ageStage).toBe('adult');
      }
      expect(n.plainOneLine).not.toMatch(FORBIDDEN_LIFELONG_RE);
    }

    // 1900 early birth year (2026 > 1900 + 85): hides current marker, defaults to age 35
    const earlyBundle = computeCosmosClientBundle(CASE_1900_EARLY, { referenceUtcIso: REF_2026 });
    expect(earlyBundle.lifelongCurveV52.currentAgeIndex).toBeNull();
    expect(earlyBundle.lifelongCurveV52.defaultFocusAgeIndex).toBe(35);

    // 2090 future birth year drilling down into 2125 (age 35) and 2175 (age 85) with ZERO errors
    const b2125 = computeCosmosClientBundle(CASE_2090_FUTURE, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2125,
    });
    expect(b2125.rhythmV3.rangeStartUtc.startsWith('2125-01-01')).toBe(true);
    expect(b2125.lifelongCurveV52.nodes[85]!.calendarYear).toBe(2175);

    const b2175 = computeCosmosClientBundle(CASE_2090_FUTURE, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2175,
    });
    expect(b2175.rhythmV3.rangeStartUtc.startsWith('2175-01-01')).toBe(true);
    expect(b2175.rhythmV3.windows.length).toBeGreaterThan(0);

    // Verify RhythmTimelineSection date picker max supports up to 2199
    const timelineSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Timeline/RhythmTimelineSection.tsx'),
      'utf8',
    );
    expect(timelineSrc).toContain('max="2199-12-31"');

    // Dual-mode <App /> SSR verification
    const simpleHtml = renderToStaticMarkup(createElement(App));
    const simpleText = simpleHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    expect(simpleText).toContain('一生波段');
    expect(simpleText).toContain('你现在在这里');
    expect(simpleText).not.toMatch(FORBIDDEN_LIFELONG_RE);
    expect(simpleText).not.toMatch(/岁运并临|天克地冲|紫微十年大限|双忌叠冲/);

    const proHtml = renderToStaticMarkup(createElement(App, { initialViewMode: 'pro' }));
    const proText = proHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
    expect(proText).toContain('一生波段');
    expect(proText).toMatch(/八字大运|大限轨/);
  });
});
