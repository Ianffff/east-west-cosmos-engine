import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
import { SharePosterModal } from '../src/components/Share/SharePosterModal';
import {
  DisciplineProofStrip,
  type DisciplineTab,
} from '../src/components/Timeline/DisciplineProofPanels';
import { LifelongCurvePanel } from '../src/components/Timeline/LifelongCurvePanel';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import {
  computeLifelongCurveV52,
  reconcileMacroYearWithMicroWindows,
} from '../src/engine/lifelongCurveEngine';
import { evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import { classifyPlainWindowStance } from '../src/ui/plainLanguage';
import { buildSharePosterModel } from '../src/ui/sharePoster';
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

const CASE_1975_MALE: BirthInput = {
  year: 1975,
  month: 4,
  day: 12,
  hour: 9,
  minute: 30,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_2026_1201: BirthInput = {
  year: 2026,
  month: 12,
  day: 1,
  hour: 10,
  minute: 0,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'female',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

describe('V5.2 Three-Party Audit Patch: 4 P1 + 5 P2 Regressions', () => {
  it('P1-1: guarantees 0-age overlap between goldenBands and turningBands and caps every band span <= 16 years across T1–T6 & 1975 Male', () => {
    const cases = [
      BEIJING_1988_F,
      BEIJING_1988_M,
      CASE_1998_FOLLOW,
      CASE_1978_FOUR_WU,
      CASE_1991_QUASI_FOLLOW,
      CASE_2026_NEWBORN,
      CASE_1900_EARLY,
      CASE_2090_FUTURE,
      CASE_1975_MALE,
    ];

    for (const inp of cases) {
      const curve = computeCosmosClientBundle(inp, { referenceUtcIso: REF_2026 }).lifelongCurveV52;
      const goldenAges = new Set<number>();
      for (const g of curve.goldenBands) {
        const span = g.endAge - g.startAge + 1;
        expect(span).toBeLessThanOrEqual(16);
        for (let a = g.startAge; a <= g.endAge; a += 1) {
          goldenAges.add(a);
        }
      }
      for (const t of curve.turningBands) {
        const span = t.endAge - t.startAge + 1;
        expect(span).toBeLessThanOrEqual(16);
        for (let a = t.startAge; a <= t.endAge; a += 1) {
          expect(goldenAges.has(a)).toBe(false);
        }
      }
    }
  });

  it('P1-2: uses youth_study (12–16 yrs) academic/growth micro-window copy for 2026-12-01 drilled into 2038–2042 with ZERO infant feeding/toy words & ZERO adult workplace words', () => {
    const FORBIDDEN_INFANT_WORDS = /规律喂养|喂养|绘本|熟悉的玩具|玩具|早教|拍嗝|趴卧|午睡|抱抱/;
    const FORBIDDEN_ADULT_WORK_WORDS = /职场|求职|升职|加薪|跳槽|融资|商业|客户|报价|签约|主业/;

    for (const year of [2038, 2041, 2042]) {
      const b = computeCosmosClientBundle(CASE_2026_1201, {
        referenceUtcIso: REF_2026,
        focusedCalendarYear: year,
      });
      expect(b.rhythmV3.windows.length).toBeGreaterThan(0);

      for (const w of b.rhythmV3.windows) {
        expect(w.minorSubStage).toBe('youth_study');
        const allText = [
          w.hookTitle,
          w.headline,
          w.oneLineVerdict,
          ...w.doList,
          ...w.avoidList,
          ...w.energyList,
          w.synthesisV35?.runningPanorama ?? '',
          w.synthesisV35?.convergence?.primaryFocus?.oneLineTakeaway ?? '',
          w.synthesisV35?.convergence?.unifiedConsensusSummary ?? '',
        ].join(' ');
        expect(allText).not.toMatch(FORBIDDEN_INFANT_WORDS);
        expect(allText).not.toMatch(FORBIDDEN_ADULT_WORK_WORDS);
      }

      // Check both Simple and Pro SSR rendering of RhythmTimelineSection for 2041 (age 15)
      if (year === 2041) {
        const simpleHtml = renderToStaticMarkup(
          createElement(RhythmTimelineSection, {
            snapshot: b.snapshot,
            rhythm: b.rhythmV3,
            referenceUtcIso: b.referenceUtcIso,
            transitMode: b.transitMode,
            focusedCalendarYear: 2041,
            focusedAge: 15,
            viewMode: 'simple',
            onChangeReferenceDate: () => {},
            onChangeTransitMode: () => {},
          }),
        );
        expect(simpleHtml).not.toMatch(FORBIDDEN_INFANT_WORDS);
        expect(simpleHtml).not.toMatch(FORBIDDEN_ADULT_WORK_WORDS);
      }
    }
  });

  it('P1-3 & P2-3: aligns Pro Mode reconciliation micro counts with Pro 5 window stance badges (1988 F drilled 2047) and shows YYYY-01-01 in Pro date picker', () => {
    const b2047 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2047,
    });
    const node2047 = b2047.lifelongCurveV52.nodes.find((n) => n.calendarYear === 2047)!;
    const rec = reconcileMacroYearWithMicroWindows(node2047, b2047.rhythmV3.windows);

    const proHtml = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: b2047.snapshot,
        rhythm: b2047.rhythmV3,
        referenceUtcIso: b2047.referenceUtcIso,
        transitMode: b2047.transitMode,
        focusedCalendarYear: 2047,
        focusedAge: node2047.age,
        viewMode: 'pro',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );

    // Count homologous stance badges rendered inside Pro window chips
    const proChipStances = b2047.rhythmV3.windows.map((w) => classifyPlainWindowStance(w).key);
    const expectedOpp = proChipStances.filter((k) => k === 'opportunity').length;
    const expectedBrk = proChipStances.filter((k) => k === 'breakthrough').length;
    const expectedCau = proChipStances.filter((k) => k === 'caution').length;
    expect(rec.microOpportunityCount).toBe(expectedOpp);
    expect(rec.microBreakthroughCount).toBe(expectedBrk);
    expect(rec.microCautionCount).toBe(expectedCau);

    // Every Pro chip renders its homologous 3-tier stance label matching the reconciliation count
    if (expectedCau > 0) {
      expect(proHtml).toContain('蓄力校准');
    }
    if (expectedBrk > 0) {
      expect(proHtml).toContain('破局攻坚');
    }
    if (expectedOpp > 0) {
      expect(proHtml).toContain('顺风机会');
    }

    // P2-3: Pro date input displays 2047-01-01 (not 2047-06-15) when drilled into full year 2047
    expect(proHtml).toContain('value="2047-01-01"');
    expect(proHtml).not.toContain('value="2047-06-15"');
  });

  it('P1-4: aligns 9:16 Share Poster status badge with classifyPlainWindowStance (no yellow->orange flip) and labels drilled year 2052 accurately instead of 今年', () => {
    const b2052 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2052,
    });
    const peak2052 =
      b2052.rhythmV3.windows.find((w) => w.isAnnualPeak) ?? b2052.rhythmV3.windows[0]!;
    const pageStance2052 = classifyPlainWindowStance(peak2052);
    const poster2052 = buildSharePosterModel(b2052, { shareUrl: 'https://qkxq.famli.cn/' });

    expect(poster2052.peakWindowStatusLabel).toBe(pageStance2052.badge);
    expect(poster2052.peakWindowLabel).toContain('2052');
    expect(poster2052.peakWindowLabel).not.toContain('今年');

    // Also check current year 2026/2027 default peak (no yellow->orange flip!)
    const bNow = computeCosmosClientBundle(BEIJING_1988_F, { referenceUtcIso: REF_2026 });
    const peakNow = bNow.rhythmV3.windows.find((w) => w.isAnnualPeak) ?? bNow.rhythmV3.windows[0]!;
    const pageStanceNow = classifyPlainWindowStance(peakNow);
    const posterNow = buildSharePosterModel(bNow, { shareUrl: 'https://qkxq.famli.cn/' });
    expect(posterNow.peakWindowStatusLabel).toBe(pageStanceNow.badge);
  });

  it('P2-1, P2-2, P2-4 & P2-5: keeps adult Act 2 intact on birth-year drill-down, provides reset on 2090->2120, stops 2016 Saturn Return bleed, uses 偏忌承压, adds scroll CTA & silver 65+ copy', () => {
    // P2-1: Adult 1988 drilled into birth year 1988 must STILL show adult Act 2 (not 宝宝成长特点)
    const b1988Drilled = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 1988,
    });
    const act2Html = renderToStaticMarkup(
      createElement(LifeFireSection, {
        snapshot: b1988Drilled.snapshot,
        lifeFire: b1988Drilled.lifeFireV3,
        natalProfile: b1988Drilled.natalProfileV4,
        currentFieldPercentages: b1988Drilled.currentFieldPercentages,
        referenceUtcIso: REF_2026, // real today, NOT drilled 1988
        viewMode: 'simple',
      }),
    );
    expect(act2Html).toContain('我的核心特点');
    expect(act2Html).not.toContain('宝宝成长特点');
    expect(act2Html).not.toContain('黑白卡注视');

    // P2-2 & P2-5: Future birth year 2090 drilled to 2120 provides reset button AND clickable scroll CTA
    const b2120 = computeCosmosClientBundle(CASE_2090_FUTURE, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2120,
    });
    const panel2120Html = renderToStaticMarkup(
      createElement(LifelongCurvePanel, {
        curve: b2120.lifelongCurveV52,
        focusedCalendarYear: 2120,
        reconciliation: null,
        viewMode: 'simple',
        onSelectYear: () => {},
        onResetToToday: () => {},
      }),
    );
    expect(panel2120Html).toContain('lifelong-reset-btn');
    expect(panel2120Html).toContain('查看 2120 年详细节奏');

    // P2-4: Quarterly ephemeris starts Jan 1 -> Jan 1, preventing early-2017 Saturn Return from bleeding into 2016 (age 28) for 1988-07-15
    const fCurve = computeCosmosClientBundle(BEIJING_1988_F, { referenceUtcIso: REF_2026 }).lifelongCurveV52;
    const node2016 = fCurve.nodes.find((n) => n.calendarYear === 2016)!;
    expect(node2016.milestones.some((m) => m.kind === 'saturn_return')).toBe(false);
    const satYears = fCurve.nodes
      .filter((n) => n.milestones.some((m) => m.kind === 'saturn_return'))
      .map((n) => n.calendarYear);
    expect(satYears).toContain(2017);
    expect(fCurve.nodes.every((n) => !n.proOneLine.includes('偏燥承压'))).toBe(true);

    // P2-5: Silver-hair >= 65 annual copy avoids 现金流 / 职场晋升 / 事业方向
    const silverNodes = fCurve.nodes.filter((n) => n.age >= 65);
    expect(silverNodes.length).toBe(21);
    for (const sn of silverNodes) {
      expect(sn.plainOneLine).not.toMatch(/现金流|职场|升职|事业方向|赛道/);
    }
  });
});

const CASE_1900_0501: BirthInput = {
  year: 1900,
  month: 5,
  day: 1,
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

function collectAllWindowAndFiveDisciplineText(win: RhythmWindowV3): string {
  const syn = win.synthesisV35;
  const parts: string[] = [
    win.hookTitle,
    win.headline,
    win.oneLineVerdict,
    win.baguaPostureLabel,
    ...win.doList,
    ...win.avoidList,
    ...win.energyList,
    win.symbolicEvidence.text,
  ];
  if (syn) {
    parts.push(syn.runningPanorama, syn.fourDisciplineTagline);
    // 1. BaZi
    parts.push(
      syn.baziDynamics.natalPatternLabel,
      syn.baziDynamics.flowNarrative,
      ...syn.baziDynamics.natalPillars.map((p) => `${p.domainLabel}`),
      ...syn.baziDynamics.interactions.map((h) => `${h.label} ${h.affectedDomain} ${h.plainMeaning}`),
    );
    // 2. ZiWei
    parts.push(
      syn.ziweiOverlay.summaryNarrative,
      ...syn.ziweiOverlay.annualSiHua.map((h) => h.plainMeaning),
      ...syn.ziweiOverlay.monthlySiHua.map((h) => h.plainMeaning),
      ...(syn.ziweiOverlay.daxianSiHua ?? []).map((h) => h.plainMeaning),
      ...(syn.ziweiOverlay.oppositeJiClashes ?? []).map((c) => c.plainMeaning),
      ...(syn.ziweiOverlay.stackedResonances ?? []).map((s) => s.summary),
    );
    // 3. Western Astro
    parts.push(
      syn.westernOverlay.natalHouseTitle,
      syn.westernOverlay.natalHouseArena,
      syn.westernOverlay.aspectSummary,
      syn.westernOverlay.narrative,
    );
    // 4. XuanKong (all 9 palaces!)
    if (syn.xuankongOverlay) {
      parts.push(
        syn.xuankongOverlay.quickGlanceLine,
        syn.xuankongOverlay.hemisphereNote,
        syn.xuankongOverlay.specialComboBadge ?? '',
        ...syn.xuankongOverlay.preferredPalaces.map((p) => p.reason),
        ...syn.xuankongOverlay.quietPalaces.map((p) => p.reason),
        ...syn.xuankongOverlay.palaces.map(
          (cell) => `${cell.stateTag} ${cell.comboLabel ?? ''} ${cell.symbolicNote} ${cell.actionNote}`,
        ),
      );
    }
    // 5. Bagua
    parts.push(
      syn.baguaSummary.postureLabel,
      syn.baguaSummary.seasonalNote,
      syn.baguaSummary.classicalImage,
      syn.baguaSummary.sovereignHexagram?.turningNote ?? '',
    );
    // Convergence votes & clusters
    if (syn.convergence) {
      parts.push(
        syn.convergence.unifiedConsensusSummary ?? '',
        syn.convergence.dispersedNote,
        syn.convergence.primaryFocus?.headline ?? '',
        syn.convergence.primaryFocus?.oneLineTakeaway ?? '',
        ...(syn.convergence.primaryFocus?.votes ?? []).map((v) => `${v.badgeText} ${v.evidenceBrief}`),
        ...(syn.convergence.overlapClusters ?? []).flatMap((c) => [
          c.domainCn,
          c.sharedCoreSummary,
          ...c.proofLines.map((pl) => `${pl.badgeText} ${pl.plainTakeaway}`),
        ]),
      );
    }
  }
  return parts.join('\n');
}

describe('V5.2 Final Closure TDD: P1-2 Youth 5-Panels, P2-5a Senior 65–85 Full-Chain, P2-5b Mobile Scroll & P1-4 Modal Subtitle', () => {
  it('P1-2 Deep Audit: 2026-12-01 (ages 12–16: years 2038–2042) has ZERO infant/toy/picture-book words and ZERO adult workplace words across ALL 5 windows × ALL 5 professional panels & quiet days', () => {
    const FORBIDDEN_INFANT_RE = /玩具|陪玩|绘本|早教|规律喂养|喂养|午睡|拍嗝|趴卧|抱抱|照护者|吃睡/;
    const FORBIDDEN_ADULT_WORK_RE =
      /职场|求职|升职|晋升|加薪|跳槽|融资|商业|客户|报价|签约|主业|副业|现金流|变现|办公区|工位|加班|赛道|辞职|解约|合同|预算|账目|合伙|债务|定价权|竞争壁垒|公关|履历|创收|守财|人情单/;

    const tabs: DisciplineTab[] = ['bazi', 'ziwei', 'astro', 'xuankong', 'bagua'];

    for (const year of [2038, 2039, 2040, 2041, 2042]) {
      const b = computeCosmosClientBundle(CASE_2026_1201, {
        referenceUtcIso: REF_2026,
        focusedCalendarYear: year,
      });
      expect(b.rhythmV3.windows.length).toBeGreaterThan(0);

      for (const w of b.rhythmV3.windows) {
        expect(w.minorSubStage).toBe('youth_study');
        const fullText = collectAllWindowAndFiveDisciplineText(w);
        expect(fullText, `Year ${year} window ${w.id} leaked infant word`).not.toMatch(FORBIDDEN_INFANT_RE);
        expect(fullText, `Year ${year} window ${w.id} leaked workplace word`).not.toMatch(
          FORBIDDEN_ADULT_WORK_RE,
        );

        // Render all 5 expanded DisciplineProofStrip panels for 2041 (age 15)
        if (year === 2041 && w.synthesisV35) {
          for (const tab of tabs) {
            const panelHtml = renderToStaticMarkup(
              createElement(DisciplineProofStrip, {
                synthesis: w.synthesisV35,
                ziweiChart: b.rhythmV3.ziweiChart,
                activeTab: tab,
                onToggleTab: () => {},
              }),
            );
            expect(panelHtml, `2041 ${w.id} tab ${tab} leaked infant word`).not.toMatch(
              FORBIDDEN_INFANT_RE,
            );
            expect(panelHtml, `2041 ${w.id} tab ${tab} leaked workplace word`).not.toMatch(
              FORBIDDEN_ADULT_WORK_RE,
            );
          }
        }
      }

      // Also verify quiet day probe in each year (12-16)
      const quietPt =
        b.rhythmV3.dailyIntensityCurve.find((pt) => pt.windowId === null) ??
        b.rhythmV3.dailyIntensityCurve[0]!;
      const quietProbe = evaluateDayV3(
        b.snapshot.layer1,
        b.snapshot.layer2,
        b.rhythmV3,
        quietPt.utcIso,
      );
      expect(quietProbe.minorSubStage).toBe('youth_study');
      const quietText = [
        quietProbe.quietHeadline,
        quietProbe.quietVerdict,
        ...quietProbe.quietDoList,
        ...quietProbe.quietAvoidList,
        ...quietProbe.quietEnergyList,
        quietProbe.quietSymbolicEvidence.text,
        quietProbe.synthesisV35?.baziDynamics.flowNarrative ?? '',
        quietProbe.synthesisV35?.ziweiOverlay.summaryNarrative ?? '',
        quietProbe.synthesisV35?.westernOverlay.narrative ?? '',
        quietProbe.synthesisV35?.xuankongOverlay?.quickGlanceLine ?? '',
        quietProbe.synthesisV35?.baguaSummary.classicalImage ?? '',
      ].join('\n');
      expect(quietText, `Year ${year} quiet day leaked infant word`).not.toMatch(FORBIDDEN_INFANT_RE);
      expect(quietText, `Year ${year} quiet day leaked workplace word`).not.toMatch(
        FORBIDDEN_ADULT_WORK_RE,
      );
    }
  });

  it('P2-5a Full-Chain Senior Audit: 1900-05-01 (1965–1985, ages 65–85) & 1988-07-15 (2053–2073, ages 65–85) have ZERO workplace jargon across ALL micro windows, quiet days & ALL 5 professional panels', () => {
    const FORBIDDEN_SENIOR_WORK_RE =
      /财务现金流|现金流|核心技能|盲目加班|加班|深度工作|办公区|工位|职场|升职|晋升|求职|跳槽|创业|融资|签约|合同|赛道|客户|报价|主业|副业|商业|变现|创收|事业|职业|履历|提案|工作流|辞职|解约|人情单|定价权|竞争壁垒|公关|守财/;
    const FORBIDDEN_SENIOR_INFANT_RE = /玩具|陪玩|绘本|早教|规律喂养|拍嗝|趴卧|黑白卡/;

    const seniorSuites: Array<{ label: string; input: BirthInput; startYear: number; endYear: number }> = [
      { label: '1900-05-01', input: CASE_1900_0501, startYear: 1965, endYear: 1985 },
      { label: '1988-07-15', input: BEIJING_1988_F, startYear: 2053, endYear: 2073 },
    ];

    for (const suite of seniorSuites) {
      for (let year = suite.startYear; year <= suite.endYear; year += 1) {
        const b = computeCosmosClientBundle(suite.input, {
          referenceUtcIso: REF_2026,
          focusedCalendarYear: year,
        });
        expect(b.rhythmV3.observationGuard?.lifeStage).toBe('senior');
        expect(b.rhythmV3.windows.length).toBeGreaterThan(0);

        for (const w of b.rhythmV3.windows) {
          expect(w.lifeStage).toBe('senior');
          const fullText = collectAllWindowAndFiveDisciplineText(w);
          expect(
            fullText,
            `${suite.label} year ${year} window ${w.id} leaked workplace word`,
          ).not.toMatch(FORBIDDEN_SENIOR_WORK_RE);
          expect(
            fullText,
            `${suite.label} year ${year} window ${w.id} leaked infant word`,
          ).not.toMatch(FORBIDDEN_SENIOR_INFANT_RE);
        }

        // Check quiet day probe & Simple Mode SSR on landmark senior years (65, 75, 80, 85)
        const age = year - suite.input.year;
        if (age === 65 || age === 75 || age === 80 || age === 85) {
          const quietPt =
            b.rhythmV3.dailyIntensityCurve.find((pt) => pt.windowId === null) ??
            b.rhythmV3.dailyIntensityCurve[0]!;
          const quietProbe = evaluateDayV3(
            b.snapshot.layer1,
            b.snapshot.layer2,
            b.rhythmV3,
            quietPt.utcIso,
          );
          expect(quietProbe.lifeStage).toBe('senior');
          const quietText = [
            quietProbe.quietHeadline,
            quietProbe.quietVerdict,
            ...quietProbe.quietDoList,
            ...quietProbe.quietAvoidList,
            ...quietProbe.quietEnergyList,
            quietProbe.quietSymbolicEvidence.text,
            ...(quietProbe.synthesisV35?.xuankongOverlay?.palaces.map(
              (c) => `${c.symbolicNote} ${c.actionNote}`,
            ) ?? []),
          ].join('\n');
          expect(quietText, `${suite.label} age ${age} quiet day leaked workplace word`).not.toMatch(
            FORBIDDEN_SENIOR_WORK_RE,
          );

          const simpleHtml = renderToStaticMarkup(
            createElement(RhythmTimelineSection, {
              snapshot: b.snapshot,
              rhythm: b.rhythmV3,
              referenceUtcIso: b.referenceUtcIso,
              transitMode: b.transitMode,
              focusedCalendarYear: year,
              focusedAge: age,
              viewMode: 'simple',
              onChangeReferenceDate: () => {},
              onChangeTransitMode: () => {},
            }),
          );
          expect(simpleHtml, `${suite.label} age ${age} simple SSR leaked workplace word`).not.toMatch(
            FORBIDDEN_SENIOR_WORK_RE,
          );
        }
      }
    }
  });

  it('P1-4 Modal Subtitle & P2-5b Mobile Scroll Safe Offset: syncs SharePosterModal outer copy to drilled year (2052年关键期) and ensures >= 74px sticky-bar clearance for #rhythm-year-detail', () => {
    const b2052 = computeCosmosClientBundle(BEIJING_1988_F, {
      referenceUtcIso: REF_2026,
      focusedCalendarYear: 2052,
    });
    const modalHtml = renderToStaticMarkup(
      createElement(SharePosterModal, {
        open: true,
        bundle: b2052,
        onClose: () => {},
      }),
    );
    expect(modalHtml).toContain('2052年关键期');
    expect(modalHtml).not.toContain('与今年关键期');

    const panelSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Timeline/LifelongCurvePanel.tsx'),
      'utf8',
    );
    expect(panelSrc).toMatch(/window\.scrollTo/);
    expect(panelSrc).toMatch(/\.act-nav/);

    const rhythmCss = fs.readFileSync(
      path.join(ROOT, 'src/components/Timeline/RhythmTimeline.css'),
      'utf8',
    );
    expect(rhythmCss).toMatch(/#rhythm-year-detail[\s\S]*?scroll-margin-top:\s*(?:7[4-9]|[89]\d|\d{3,})px/);
  });
});
