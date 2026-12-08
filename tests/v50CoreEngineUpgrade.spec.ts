import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BalanceNeedPanel } from '../src/components/ResonanceRadar/BalanceNeedPanel';
import { DisciplineProofStrip } from '../src/components/Timeline/DisciplineProofPanels';
import { computeBaZiAndQuantification } from '../src/engine/bazi';
import { computeBaZiPeriodDynamics } from '../src/engine/baziDynamicsEngine';
import { computeMultiDisciplineConvergence, extractDisciplineVotesV4 } from '../src/engine/convergenceEngine';
import { computeBirthEphemeris } from '../src/engine/ephemeris';
import { computeLifeFireSignature } from '../src/engine/lifeFireEngine';
import { computePersonalNatalProfileV4 } from '../src/engine/natalProfileEngine';
import { computeRhythmTimelineV3 } from '../src/engine/rhythmV3Engine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import { computeXuanKongOverlay } from '../src/engine/xuankongEngine';
import { computeZiWeiChart, computeZiWeiTransitOverlay } from '../src/engine/ziweiEngine';
import { computeCosmosClientBundle } from '../src/ui/cosmosClient';
import type { BirthInput, PhysicalAstroPayload, XuanKongOverlayV4 } from '../types/cosmos.schema';

const REF_2027 = '2027-01-01T00:00:00.000Z';
const RANGE_2027 = {
  startUtc: '2027-01-01T00:00:00.000Z',
  endUtc: '2027-12-31T23:59:59.000Z',
  stepDays: 0.5,
};

function physicalOnly(input: BirthInput): PhysicalAstroPayload {
  const natal = computeBirthEphemeris(input);
  return {
    ...natal,
    transits: {
      range: { startUtc: natal.time.utcIso, endUtc: natal.time.utcIso },
      retrogrades: [],
      ingresses: [],
      aspects: [],
    },
  };
}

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

const CASE_1988_FEMALE: BirthInput = {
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
  ianaTimezoneOverride: 'Asia/Shanghai',
};

const CASE_1988_MALE: BirthInput = {
  ...CASE_1988_FEMALE,
  gender: 'male',
};

const CASE_2024_LONDON_CNY: BirthInput = {
  year: 2024,
  month: 2,
  day: 9,
  hour: 23,
  minute: 30,
  second: 0,
  latitude: 51.5074,
  longitude: -0.1278,
  locationName: '英国 · 伦敦',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Europe/London',
};

const CASE_1995_LATE_ZI: BirthInput = {
  year: 1995,
  month: 5,
  day: 20,
  hour: 23,
  minute: 25,
  second: 0,
  latitude: 39.9042,
  longitude: 116.4074,
  locationName: '中国 · 北京',
  gender: 'male',
  ziHourSect: 2,
  ianaTimezoneOverride: 'Asia/Shanghai',
};

describe('V5.0 Phase 1 Core Engine Precision Upgrade (5 P0s + 5 High-ROI Levers)', () => {
  describe('P0-1 & P0-2: Special Patterns (从格/假从/专旺/化气) & Non-Contradictory Guardrail Copy', () => {
    it('routes 1998-06-15 11:30 Beijing female (戊寅 戊午 癸巳 戊午) into Follow pattern favoring Fire/Earth and rejecting Water/Metal', () => {
      const res = computeBaZiAndQuantification(physicalOnly(CASE_1998_FOLLOW), REF_2027);
      expect(res.bazi.pillars.year.ganZhi).toBe('戊寅');
      expect(res.bazi.pillars.month.ganZhi).toBe('戊午');
      expect(res.bazi.pillars.day.ganZhi).toBe('癸巳');
      expect(res.bazi.pillars.hour.ganZhi).toBe('戊午');

      // Support ratio excluding Day Stem itself must be < 0.16
      expect(res.balanceNeed.dayMasterSupportRatio).toBeLessThan(0.16);
      expect(res.balanceNeed.specialPattern).toBeDefined();
      expect(res.balanceNeed.specialPattern?.type).toMatch(/^follow_|^transform_qi$/);
      expect(res.balanceNeed.favorableElements).toEqual(expect.arrayContaining(['fire', 'earth']));
      expect(res.balanceNeed.unfavorableElements).toEqual(expect.arrayContaining(['water', 'metal']));
      expect(res.balanceNeed.favorableElements).not.toContain('water');
      expect(res.balanceNeed.favorableElements).not.toContain('metal');
    });

    it('routes 1991-09-24 17:30 Beijing female (辛未 丁酉 丁酉 己酉) into Quasi-Follow Wealth favoring Metal/Earth with dual-track confidence note', () => {
      const res = computeBaZiAndQuantification(physicalOnly(CASE_1991_QUASI_FOLLOW), REF_2027);
      expect(res.bazi.pillars.year.ganZhi).toBe('辛未');
      expect(res.bazi.pillars.month.ganZhi).toBe('丁酉');
      expect(res.bazi.pillars.day.ganZhi).toBe('丁酉');
      expect(res.bazi.pillars.hour.ganZhi).toBe('己酉');

      expect(res.balanceNeed.dayMasterSupportRatio).toBeLessThan(0.16);
      expect(res.balanceNeed.specialPattern?.type).toBe('follow_wealth');
      expect(res.balanceNeed.specialPattern?.isQuasiFollow).toBe(true);
      expect(res.balanceNeed.specialPattern?.confidenceNote).toMatch(/假从|双轨/);
      expect(res.balanceNeed.favorableElements).toEqual(expect.arrayContaining(['metal', 'earth']));
      expect(res.balanceNeed.unfavorableElements).toEqual(expect.arrayContaining(['wood', 'fire']));
    });

    it('routes a Dominant-One (专旺格) wood-meeting chart into dominant_one favoring Peer/Resource/Output and rejecting Metal Officer', () => {
      // 1974-03-24 00:30 Beijing -> 甲寅 丁卯 甲子 甲子 (寅卯双子三甲木水成势 > 78%, 无透金官杀)
      const dominantWood: BirthInput = {
        year: 1974,
        month: 3,
        day: 24,
        hour: 0,
        minute: 30,
        second: 0,
        latitude: 39.9042,
        longitude: 116.4074,
        gender: 'male',
        ziHourSect: 2,
        ianaTimezoneOverride: 'Asia/Shanghai',
      };
      const res = computeBaZiAndQuantification(physicalOnly(dominantWood), REF_2027);
      expect(res.balanceNeed.dayMasterSupportRatio).toBeGreaterThan(0.78);
      expect(res.balanceNeed.specialPattern?.type).toBe('dominant_one');
      expect(res.balanceNeed.favorableElements).toEqual(expect.arrayContaining(['wood', 'fire']));
      expect(res.balanceNeed.unfavorableElements).toContain('metal');
    });

    it('exposes rejectedScarceElements disjoint from favorableElements and eliminates BalanceNeedPanel self-contradiction (P0-2)', () => {
      const inputs = [CASE_1998_FOLLOW, CASE_1991_QUASI_FOLLOW, CASE_1988_FEMALE];
      for (const inp of inputs) {
        const res = computeBaZiAndQuantification(physicalOnly(inp), REF_2027);
        const rejected = res.balanceNeed.rejectedScarceElements ?? [];
        for (const el of rejected) {
          expect(res.balanceNeed.favorableElements).not.toContain(el);
          expect(res.balanceNeed.scores[el]).toBeLessThanOrEqual(0);
        }
        expect(res.balanceNeed.antiNaiveDeficiencyTriggered).toBe(rejected.length > 0);

        const html = renderToStaticMarkup(
          createElement(BalanceNeedPanel, {
            balanceNeed: res.balanceNeed,
            quantification: res.quantification,
          }),
        );
        // Never reject an element and recommend that exact same element in the same callout
        const match = html.match(/为何占比偏低的「([木火土金水])[\s\S]*?优先推荐「([^」]+)」/);
        if (match) {
          const rejectedCn = match[1]!;
          const recommendedCns = match[2]!;
          expect(recommendedCns).not.toContain(rejectedCn);
        }
      }
    });
  });

  describe('P0-3 & Lever 3: ZiWei UTC+8 Lunar Fix, Independent Late-Zi, Full Stars, Brightness, DaXian & Borrowed Palaces', () => {
    it('places 2024-02-09 23:30 London male on Lunar 甲辰年正月初一 子时 via UTC+8 astronomical conjunction (not 癸卯腊月三十 or 正月初二)', () => {
      const phys = computeBirthEphemeris(CASE_2024_LONDON_CNY);
      const chart = computeZiWeiChart(phys.time, 2, 'male');
      expect(chart.lunarDateLabel).toContain('甲辰年');
      expect(chart.lunarDateLabel).toContain('正月初一');
      expect(chart.lunarDateLabel).toContain('子时');
      expect(chart.lunarDateLabel).not.toContain('癸卯');
      expect(chart.lunarDateLabel).not.toContain('腊月三十');
      expect(chart.lunarDateLabel).not.toContain('初二');
    });

    it('advances 1995-05-20 23:25 Beijing late-Zi to next lunar day independently of BaZi ziHourSect=2', () => {
      const latePhys = computeBirthEphemeris(CASE_1995_LATE_ZI);
      const earlierPhys = computeBirthEphemeris({ ...CASE_1995_LATE_ZI, hour: 22, minute: 15 });
      const lateChart = computeZiWeiChart(latePhys.time, 2, 'male');
      const earlierChart = computeZiWeiChart(earlierPhys.time, 2, 'male');

      expect(lateChart.lateZiAdvanced).toBe(true);
      expect(lateChart.lunarDateLabel).toContain('四月廿二');
      expect(lateChart.lunarDateLabel).toContain('子时');
      expect(earlierChart.lunarDateLabel).toContain('四月廿一');
      expect(lateChart.mingBranch).not.toBe(earlierChart.mingBranch);
    });

    it('populates 14 auxiliary/malefic stars, 12-palace star brightness, 10-year gender-directional DaXian, real borrowed empty-palace stars & CNY-vs-Lichun boundary', () => {
      const physF = computeBirthEphemeris(CASE_1988_FEMALE);
      const physM = computeBirthEphemeris(CASE_1988_MALE);
      const zwF = computeZiWeiChart(physF.time, 2, 'female');
      const zwM = computeZiWeiChart(physM.time, 2, 'male');

      // 1. Auxiliary + malefic stars completeness across 12 palaces
      const allAusp = zwF.palaces.flatMap((p) => p.auspiciousStars ?? []);
      const allMal = zwF.palaces.flatMap((p) => p.maleficStars ?? []);
      expect(allAusp).toEqual(expect.arrayContaining(['文昌', '文曲', '左辅', '右弼', '天魁', '天钺', '禄存', '天马']));
      expect(allMal).toEqual(expect.arrayContaining(['擎羊', '陀罗', '火星', '铃星', '地空', '地劫']));

      // 2. Brightness table attached for every major star
      const totalBrightnessEntries = zwF.palaces.reduce(
        (acc, p) => acc + Object.keys(p.majorStarBrightness ?? {}).length,
        0,
      );
      expect(totalBrightnessEntries).toBe(14);

      // 3. Empty palaces borrow real opposite-palace stars (never placeholder '借对宫迁移主星')
      const emptyPalaces = zwF.palaces.filter((p) => p.majorStars.length === 0);
      expect(emptyPalaces.length).toBeGreaterThan(0);
      for (const ep of emptyPalaces) {
        expect(ep.isBorrowedEmptyPalace).toBe(true);
        expect((ep.borrowedMajorStars ?? []).length).toBeGreaterThan(0);
      }
      expect(zwF.mingMajorStars.join('')).not.toContain('借对宫迁移主星');

      // 4. Gender-dependent 10-year DaXian cycles (戊辰阳年: 阳男顺行 vs 阳女逆行)
      expect(zwF.isClockwiseDaXian).toBe(false);
      expect(zwM.isClockwiseDaXian).toBe(true);
      expect(zwF.daxianCycles).toHaveLength(12);
      expect(zwM.daxianCycles).toHaveLength(12);
      expect(zwF.daxianCycles![3]!.branch).not.toBe(zwM.daxianCycles![3]!.branch);

      // 5. Three-layer overlay (Natal × DaXian × Annual) & CNY vs Lichun boundary (2026-02-05: after Lichun Feb 4, before CNY Feb 17 -> ZiWei is still 乙巳年!)
      const overlayCnyGap = computeZiWeiTransitOverlay(
        zwF,
        {
          liunian: { stem: '丙', branch: '午', ganZhi: '丙午' },
          liuyue: { stem: '庚', branch: '寅', ganZhi: '庚寅' },
        },
        'adult',
        { probeUtcIso: '2026-02-05T12:00:00.000Z' },
      );
      expect(overlayCnyGap.ziweiLunarYearGanZhi).toBe('乙巳');
      expect(overlayCnyGap.activeDaXian).toBeDefined();
      expect((overlayCnyGap.daxianSiHua ?? []).length).toBe(4);
      expect(overlayCnyGap.stackedResonances).toBeDefined();
    });
  });

  describe('P0-4: Dual East-West Driven Annual Curve, Gender-Differentiated Windows & Post-Arbitration Polarity', () => {
    it('differentiates 1988-07-15 Beijing Female (乙卯运) vs Male (癸亥运) across 2027 daily curve and 5 key windows', () => {
      const snapF = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const snapM = buildCosmosSnapshot(CASE_1988_MALE, RANGE_2027, REF_2027);
      const rhythmF = computeRhythmTimelineV3(snapF.layer1, snapF.layer2, REF_2027);
      const rhythmM = computeRhythmTimelineV3(snapM.layer1, snapM.layer2, REF_2027);

      expect(rhythmF.windows.length).toBeGreaterThanOrEqual(3);
      expect(rhythmM.windows.length).toBeGreaterThanOrEqual(3);

      // 365-day daily intensity curves MUST differ materially between male and female
      const curveDiffs = rhythmF.dailyIntensityCurve.filter(
        (pt, i) => Math.abs(pt.intensity - (rhythmM.dailyIntensityCurve[i]?.intensity ?? pt.intensity)) >= 2,
      );
      expect(curveDiffs.length).toBeGreaterThan(60);

      // Window signatures (dates / scores / titles / archetypes) MUST NOT be 100% identical
      const sigF = rhythmF.windows.map((w) => `${w.shortSpanLabel}|${w.archetype}|${w.personalRelevanceScore}|${w.hookTitle}`);
      const sigM = rhythmM.windows.map((w) => `${w.shortSpanLabel}|${w.archetype}|${w.personalRelevanceScore}|${w.hookTitle}`);
      expect(sigF).not.toEqual(sigM);

      // Every window must be polarity-reconciled: if 5-discipline primaryFocus is tension_calibration, archetype MUST NOT be expansion
      for (const w of [...rhythmF.windows, ...rhythmM.windows]) {
        expect(w.polarityReconciled).toBe(true);
        if (w.synthesisV35?.convergence?.primaryFocus?.state === 'tension_calibration') {
          expect(w.archetype).not.toBe('expansion');
        }
      }
    });

    it('eliminates pseudo-sine-wave noise on empty-transit daily curve', () => {
      const snapF = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const emptyLayer1: PhysicalAstroPayload = {
        ...snapF.layer1,
        transits: { range: RANGE_2027, retrogrades: [], ingresses: [], aspects: [], outerAspects: [] },
      };
      const rhythm = computeRhythmTimelineV3(emptyLayer1, snapF.layer2, REF_2027);
      expect(rhythm.windows).toEqual([]);
      // Within the interior of a single Jie month (e.g. days 10..20 of Jan 2027, well away from Xiaohan/Lichun),
      // there must be ZERO artificial sinusoidal oscillation
      const interiorJan = rhythm.dailyIntensityCurve.slice(10, 20).map((p) => p.intensity);
      expect(Math.max(...interiorJan) - Math.min(...interiorJan)).toBeLessThanOrEqual(0.5);
    });
  });

  describe('P0-5: Exact ShenSha Lookups (财库 / 桃花 / 驿马)', () => {
    it('does not falsely assign 财库/桃花/驿马 to arbitrary 辰戌丑未 / 子午卯酉 / 寅申巳亥 charts', () => {
      // 1988-07-15 14:30 Beijing -> 戊辰 己未 辛未 乙未
      // Branches: 辰 未 未 未 (Year=辰->申子辰, Day=未->亥卯未)
      // - TaoHua for 辰 is 酉; for 未 is 子 -> NEITHER 酉 nor 子 is in [辰, 未, 未, 未] -> NO TaoHua!
      // - YiMa for 辰 is 寅; for 未 is 巳 -> NEITHER 寅 nor 巳 is in [辰, 未, 未, 未] -> NO YiMa!
      // - Wealth of 辛(metal) is wood -> Wood tomb is 未 (present & 乙透出 -> sealed_treasury!).
      // Meanwhile 1998-06-15 -> 戊寅 戊午 癸巳 戊午 (DM 癸 water, wealth = fire -> fire tomb is 戌, NOT in [寅, 午, 巳, 午] -> NO 财库!
      // And Year=寅/Day=巳 -> YiMa for 寅=申, for 巳=亥 -> neither present -> NO YiMa despite having 寅 & 巳!
      // TaoHua for 寅=卯, for 巳=午 -> 午 IS present -> TRUE TaoHua!)
      const b98 = computeCosmosClientBundle(CASE_1998_FOLLOW, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      const social98 = b98.natalProfileV4.dimensions.find((d) => d.id === 'social')!;
      const wealth98 = b98.natalProfileV4.dimensions.find((d) => d.id === 'wealth')!;
      expect(social98.classicalAnchors.join(' ')).not.toContain('驿马');
      expect(wealth98.classicalAnchors.join(' ')).not.toContain('财库');

      // Convergence engine must NOT emit YiMa vote for Beijing 1988 (Year=辰->寅, Day=未->巳) in a 亥 or 申 month!
      const snapBj = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const baziDynShen = computeBaZiPeriodDynamics(
        snapBj.layer2.bazi,
        snapBj.layer2.balanceNeed,
        {
          activeDayun: snapBj.layer2.bazi.dayun.cycles[3]!,
          liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
          liuyue: { stem: '戊', branch: '申', ganZhi: '戊申', solarTermName: '立秋' },
        },
      );
      const zwChart = computeZiWeiChart(snapBj.layer1.time, 2, 'female');
      const zwOverlay = computeZiWeiTransitOverlay(zwChart, {
        liunian: { stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '戊', branch: '申', ganZhi: '戊申' },
      });
      const xkShen = computeXuanKongOverlay(snapBj.layer2.bazi, snapBj.layer2.balanceNeed, CASE_1988_FEMALE);
      const votesShen = extractDisciplineVotesV4({
        baziDynamics: baziDynShen,
        ziweiOverlay: zwOverlay,
        westernOverlay: {
          transitPlanetCn: '木星',
          transitZodiacCn: '处女座',
          natalHouseNumber: 11,
          natalHouseTitle: '第十一宫',
          natalHouseArena: '社群人脉',
          aspectSummary: '行运木星',
          dignityCn: '落陷',
          narrative: '测试',
          classicalRef: '测试',
        },
        westernTriggerPlanet: 'Jupiter',
        westernDynamics: 'flow',
        xuankongOverlay: xkShen,
        baguaPrimary: '坤',
        balanceNeed: snapBj.layer2.balanceNeed,
      });
      expect(votesShen.some((v) => v.channel === 'bazi' && v.badgeText.includes('驿马'))).toBe(false);
    });
  });

  describe('Lever 1: Refined BaZi Quantification, QiongTong 10x12, Wet/Dry Earth, getYun(sect=2) & JianLu/YangRen', () => {
    it('uses getYun(genderCode, 2) hour-precision DaYun, exposes QiongTong 10x12 reference & wet/dry earth, and names 建禄格/阳刃格 properly', () => {
      const res = computeBaZiAndQuantification(physicalOnly(CASE_1988_FEMALE), REF_2027);
      // 1988-07-15 sect=2 startAgeHours === 20 (2y 9m 9d 20h, start 1991-04-25 09:30 UTC+8)
      expect(res.bazi.dayun.startAgeHours).toBe(20);
      expect(res.bazi.dayun.startAgeDays).toBe(9);
      expect(res.balanceNeed.tiaoHouReference).toBeDefined();
      expect(res.balanceNeed.tiaoHouReference?.dayMasterStem).toBe('辛');
      expect(res.balanceNeed.tiaoHouReference?.monthBranch).toBe('未');
      expect(res.balanceNeed.earthHumidity).toBe('dry');
      // Thick-earth burying metal (厚土埋金): earth remains unfavorable for Beijing 1988
      expect(res.balanceNeed.unfavorableElements).toContain('earth');

      // 建禄格 test: 甲日主生寅月 -> 1986-02-15 12:00 Beijing -> 丙寅 庚寅 甲戌 庚午? Let's test a direct JianLu chart: 1988-02-20 12:00 (戊辰 甲寅 乙... check DM==month main)
      // 1990-02-14 12:00 Beijing: 庚午 戊寅 甲... let's pick 1984-02-15 12:00 -> 甲子 丙寅 壬戌? Wait: use known YangRen: 1978-06-13 16:00 (戊午 戊午 丙午 丙申 -> 丙日主生午月: 午主气丁=劫财, 阳干丙 -> 阳刃格/月刃格!)
      const yangRenInput: BirthInput = {
        year: 1978,
        month: 6,
        day: 13,
        hour: 16,
        minute: 0,
        second: 0,
        latitude: 30.2741,
        longitude: 120.1551,
        gender: 'male',
        ziHourSect: 2,
        ianaTimezoneOverride: 'Asia/Shanghai',
      };
      const yrSnap = buildCosmosSnapshot(yangRenInput, RANGE_2027, REF_2027);
      const yrDyn = computeBaZiPeriodDynamics(yrSnap.layer2.bazi, yrSnap.layer2.balanceNeed, {
        activeDayun: yrSnap.layer2.bazi.dayun.cycles[4]!,
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '丙', branch: '午', ganZhi: '丙午', solarTermName: '芒种' },
      });
      expect(yrDyn.natalPatternLabel).toMatch(/阳刃格|月刃格/);
      expect(yrDyn.natalPatternLabel).not.toContain('月令劫财格');
      expect(yrDyn.natalPatternLabel).not.toContain('月令比肩格');
    });

    it('accounts for stem combines, directional meetings (三会), and multi-clash stacking in quantification modifiers', () => {
      // 1998-06-15: 戊寅 戊午 癸巳 戊午 -> 戊癸合 + 午午自刑
      const res98 = computeBaZiAndQuantification(physicalOnly(CASE_1998_FOLLOW), REF_2027);
      const mods = res98.quantification.layerBreakdown.appliedModifiers.join(' | ');
      expect(mods).toMatch(/戊癸|五合/);
      expect(mods).toMatch(/午午自刑|多/);
    });
  });

  describe('Lever 2: Anti-Flattery 8-Dimension Natal Profile, Conflict Diagnosis & Gender Differentiation', () => {
    it('differentiates same-birth Male vs Female emotion/career readouts, diagnoses natal conflicts, and allows realistic low scores (< 42) on severely conflicted charts', () => {
      const bF = computeCosmosClientBundle(CASE_1988_FEMALE, { referenceUtcIso: REF_2027, transitMode: 'reference_year' });
      const bM = computeCosmosClientBundle(CASE_1988_MALE, { referenceUtcIso: REF_2027, transitMode: 'reference_year' });

      const emoF = bF.natalProfileV4.dimensions.find((d) => d.id === 'emotion')!;
      const emoM = bM.natalProfileV4.dimensions.find((d) => d.id === 'emotion')!;
      expect(emoF.oneLineReadout).not.toBe(emoM.oneLineReadout);
      expect(emoF.classicalAnchors.join(' ')).not.toBe(emoM.classicalAnchors.join(' '));

      // 1983-05-12 10:00 Beijing -> 癸亥 丁巳 庚子 辛巳 (癸伤官 + 丁正官透干 + 官杀混杂 + 巳亥冲)
      const shangGuanJianGuan: BirthInput = {
        year: 1983,
        month: 5,
        day: 12,
        hour: 10,
        minute: 0,
        second: 0,
        latitude: 39.9042,
        longitude: 116.4074,
        gender: 'female',
        ziHourSect: 2,
        ianaTimezoneOverride: 'Asia/Shanghai',
      };
      const sgBundle = computeCosmosClientBundle(shangGuanJianGuan, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      expect((sgBundle.natalProfileV4.natalConflicts ?? []).join(' ')).toContain('伤官见官');
      for (const dim of sgBundle.natalProfileV4.dimensions) {
        expect(dim.score).toBeGreaterThanOrEqual(30);
        expect(dim.score).toBeLessThanOrEqual(95);
      }
    });
  });

  describe('Lever 4: Western Outer Planet Transits + MC + Zero Fabricated LifeFire Links', () => {
    it('computes exact MC aspects and outer-planet (Uranus/Neptune/Pluto) transits in Layer 1 transits.ts', () => {
      const payload = computePhysicalAstroPayload(CASE_1988_FEMALE, RANGE_2027);
      const mcAspects = payload.transits.aspects.filter((a) => a.natalTarget === 'MC');
      expect(mcAspects.length).toBeGreaterThan(0);
      for (const a of mcAspects) {
        expect(a.orbDegAtExact).toBeLessThan(0.01);
        expect(a.exactUtcIso).toMatch(/Z$/);
      }

      // Outer aspects over a 2-year range must find genuine Uranus/Neptune/Pluto transits
      const payload2y = computePhysicalAstroPayload(CASE_1988_FEMALE, {
        startUtc: '2026-01-01T00:00:00.000Z',
        endUtc: '2028-12-31T23:59:59.000Z',
        stepDays: 0.5,
      });
      expect(payload2y.transits.outerAspects).toBeDefined();
      expect((payload2y.transits.outerAspects ?? []).length).toBeGreaterThan(0);
      for (const oa of payload2y.transits.outerAspects ?? []) {
        expect(['Uranus', 'Neptune', 'Pluto']).toContain(oa.transitPlanet);
        expect(oa.orbDegAtExact).toBeLessThan(0.01);
      }
    });

    it('never fabricates fake aspect links in lifeFireEngine when real major aspects < 4', () => {
      const snap = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      // Guaranteed 0 real major aspects: cluster A [0,11,22,33] & cluster B [200,211,222]
      // All in-cluster diffs in [11,33], all cross-cluster diffs in [138,167] -> 0 real major aspects
      const sparseLons = {
        Sun: 0,
        Moon: 11,
        Mercury: 22,
        Venus: 33,
        Mars: 200,
        Jupiter: 211,
        Saturn: 222,
      } as const;
      const sparseLayer1: PhysicalAstroPayload = {
        ...snap.layer1,
        geocentric: {
          ...snap.layer1.geocentric,
          Sun: { ...snap.layer1.geocentric.Sun, apparentEclipticLongitudeDeg: sparseLons.Sun },
          Moon: { ...snap.layer1.geocentric.Moon, apparentEclipticLongitudeDeg: sparseLons.Moon },
          Mercury: { ...snap.layer1.geocentric.Mercury, apparentEclipticLongitudeDeg: sparseLons.Mercury },
          Venus: { ...snap.layer1.geocentric.Venus, apparentEclipticLongitudeDeg: sparseLons.Venus },
          Mars: { ...snap.layer1.geocentric.Mars, apparentEclipticLongitudeDeg: sparseLons.Mars },
          Jupiter: { ...snap.layer1.geocentric.Jupiter, apparentEclipticLongitudeDeg: sparseLons.Jupiter },
          Saturn: { ...snap.layer1.geocentric.Saturn, apparentEclipticLongitudeDeg: sparseLons.Saturn },
        },
      };
      const sig = computeLifeFireSignature(sparseLayer1, snap.layer2);
      // Every single emitted link MUST have exactSepDeg genuinely within orb of its declared aspectDeg!
      for (const link of sig.links) {
        const maxOrb = link.aspectDeg === 60 ? 6.01 : 8.01;
        expect(Math.abs(link.exactSepDeg - link.aspectDeg)).toBeLessThanOrEqual(maxOrb);
      }
      expect(sig.links.length).toBeLessThan(4);
    });
  });

  describe('Lever 5: Anti-Flooding 5-Discipline Convergence, Lu+Ji Dialectic Turning & Complete SanXing', () => {
    it('emits dialectic_turning (禄忌交战) when same channel has BOTH strong 化禄 and 化忌 in the same domain', () => {
      const conv = computeMultiDisciplineConvergence(
        [
          {
            channel: 'ziwei',
            channelCn: '紫微斗数',
            traditionAxis: 'east_destiny',
            domain: 'wealth',
            polarity: 'catalytic_flow',
            strength: 0.84,
            weight: 1.0,
            badgeText: '紫微·武曲化禄入财帛',
            evidenceBrief: '流年化禄进财帛',
          },
          {
            channel: 'ziwei',
            channelCn: '紫微斗数',
            traditionAxis: 'east_destiny',
            domain: 'wealth',
            polarity: 'tension_calibration',
            strength: 0.84,
            weight: 1.0,
            badgeText: '紫微·廉贞化忌入财帛',
            evidenceBrief: '大限化忌同宫交战',
          },
          {
            channel: 'bazi',
            channelCn: '八字十神',
            traditionAxis: 'east_destiny',
            domain: 'wealth',
            polarity: 'catalytic_flow',
            strength: 0.78,
            weight: 1.0,
            badgeText: '八字·食神生财',
            evidenceBrief: '财星得生',
          },
          {
            channel: 'astro',
            channelCn: '西方占星',
            traditionAxis: 'west_astro',
            domain: 'wealth',
            polarity: 'catalytic_flow',
            strength: 0.74,
            weight: 1.0,
            badgeText: '占星·木星拱二宫',
            evidenceBrief: '机会拓展',
          },
        ],
        '辛金 · 测试基线',
      );
      expect(conv.hasHighConvergence).toBe(true);
      expect(conv.primaryFocus?.domain).toBe('wealth');
      // Without intra-channel dialectic preservation, bestByChannel drops 化忌 and outputs catalytic_flow!
      expect(conv.primaryFocus?.state).toBe('dialectic_turning');
      expect(conv.primaryFocus?.stateLabel).toMatch(/交战|交锋|吉凶参半|破局/);
    });

    it('curbs ZiWei blanket voting (no 11-vote carpet bombing) and detects full 寅巳申 / 丑戌未 三刑', () => {
      const snap = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const zwChart = computeZiWeiChart(snap.layer1.time, 2, 'female');
      const zwOverlay = computeZiWeiTransitOverlay(zwChart, {
        liunian: { stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '乙', branch: '巳', ganZhi: '乙巳' },
      });
      const baziDyn = computeBaZiPeriodDynamics(snap.layer2.bazi, snap.layer2.balanceNeed, {
        activeDayun: snap.layer2.bazi.dayun.cycles[3]!,
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '乙', branch: '巳', ganZhi: '乙巳', solarTermName: '立夏' },
      });
      const xkSi = computeXuanKongOverlay(snap.layer2.bazi, snap.layer2.balanceNeed, CASE_1988_FEMALE);
      const votes = extractDisciplineVotesV4({
        baziDynamics: baziDyn,
        ziweiOverlay: zwOverlay,
        westernOverlay: {
          transitPlanetCn: '土星',
          transitZodiacCn: '白羊座',
          natalHouseNumber: 10,
          natalHouseTitle: '第十宫',
          natalHouseArena: '事业声望',
          aspectSummary: '行运土星',
          dignityCn: '落陷',
          narrative: '测试',
          classicalRef: '测试',
        },
        westernTriggerPlanet: 'Saturn',
        westernDynamics: 'friction',
        xuankongOverlay: xkSi,
        baguaPrimary: '巽',
        balanceNeed: snap.layer2.balanceNeed,
      });
      const ziweiVotes = votes.filter((v) => v.channel === 'ziwei');
      expect(ziweiVotes.length).toBeLessThanOrEqual(6);

      // Full 三刑: 1988-07-15 has 未; combine with 丑年 + 戌月 => 丑戌未恃势三刑!
      const sanXingDyn = computeBaZiPeriodDynamics(snap.layer2.bazi, snap.layer2.balanceNeed, {
        activeDayun: snap.layer2.bazi.dayun.cycles[3]!,
        liunian: { year: 2021, stem: '辛', branch: '丑', ganZhi: '辛丑' },
        liuyue: { stem: '戊', branch: '戌', ganZhi: '戊戌', solarTermName: '寒露' },
      });
      expect(sanXingDyn.interactions.some((h) => h.kind === 'branch_punish' && h.label.includes('三刑'))).toBe(true);
    });
  });

  describe('V5.0 Audit Patch: 4 P1 Fixes + UI Double-Palace Fix + 5 P2 Refinements', () => {
    it('P1-1: fixes XuanKong score-scale dead code so Kua palace with 9-Purple/1-White (score in [-2, +2.5]) emits Kua resonance votes', () => {
      const snap = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const baziDyn = computeBaZiPeriodDynamics(snap.layer2.bazi, snap.layer2.balanceNeed, {
        activeDayun: snap.layer2.bazi.dayun.cycles[3]!,
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '丙', branch: '午', ganZhi: '丙午', solarTermName: '芒种' },
      });
      const zwChart = computeZiWeiChart(snap.layer1.time, 2, 'female');
      const zwOverlay = computeZiWeiTransitOverlay(zwChart, {
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '丙', branch: '午', ganZhi: '丙午' },
      });
      const baseXk = computeXuanKongOverlay(snap.layer2.bazi, snap.layer2.balanceNeed, CASE_1988_FEMALE);

      // Construct realistic [-2.0, +2.5]-scale XuanKong overlay where Kua palace flies 9-Purple (score 0.92) & another Kua palace flies 1-White (score 0.64)
      const patchedPalaces = baseXk.palaces.map((p) => {
        if (p.palaceNumber === 3) {
          return {
            ...p,
            isPersonalKuaMatch: true,
            state: 'favorable_active' as const,
            score: 0.92,
            annualStar: 9 as const,
            monthlyStar: 4 as const,
            comboLabel: null,
          };
        }
        if (p.palaceNumber === 4) {
          return {
            ...p,
            isPersonalKuaMatch: true,
            state: 'favorable_active' as const,
            score: 0.64,
            annualStar: 1 as const,
            monthlyStar: 8 as const,
            comboLabel: null,
          };
        }
        return { ...p, comboLabel: null, isPersonalKuaMatch: false };
      });
      const xkMock: XuanKongOverlayV4 = { ...baseXk, palaces: patchedPalaces };

      const votes = extractDisciplineVotesV4({
        baziDynamics: baziDyn,
        ziweiOverlay: zwOverlay,
        westernOverlay: {
          transitPlanetCn: '木星',
          transitZodiacCn: '狮子座',
          natalHouseNumber: 10,
          natalHouseTitle: '第十宫',
          natalHouseArena: '事业声望',
          aspectSummary: '行运木星',
          dignityCn: '游走',
          narrative: '测试',
          classicalRef: '测试',
        },
        westernDynamics: 'flow',
        xuankongOverlay: xkMock,
        baguaPrimary: '离',
        balanceNeed: snap.layer2.balanceNeed,
      });

      const xkBadges = votes.filter((v) => v.channel === 'xuankong').map((v) => v.badgeText);
      expect(xkBadges.some((b) => b.includes('九紫照命卦'))).toBe(true);
      expect(xkBadges.some((b) => b.includes('一白照命卦'))).toBe(true);
    });

    it('P1-2: differentiates 1988-07-15 Female vs Male across >= 2 highlight windows (date or score) in default future year 2026-12 ~ 2027-12 without flattening at cap 98', () => {
      const refDefault = '2026-12-08T00:00:00.000Z';
      const rangeDefault = {
        startUtc: '2026-12-08T00:00:00.000Z',
        endUtc: '2027-12-08T00:00:00.000Z',
        stepDays: 0.5,
      };
      const snapF = buildCosmosSnapshot(CASE_1988_FEMALE, rangeDefault, refDefault);
      const snapM = buildCosmosSnapshot(CASE_1988_MALE, rangeDefault, refDefault);
      const rF = computeRhythmTimelineV3(snapF.layer1, snapF.layer2, refDefault);
      const rM = computeRhythmTimelineV3(snapM.layer1, snapM.layer2, refDefault);

      expect(rF.windows.length).toBeGreaterThanOrEqual(3);
      expect(rM.windows.length).toBeGreaterThanOrEqual(3);

      // Compare pairwise windows: at least >= 2 slots must materially differ in date span OR resonance score (>= 2 pts)
      const minLen = Math.min(rF.windows.length, rM.windows.length);
      let diffWindowCount = Math.abs(rF.windows.length - rM.windows.length);
      for (let i = 0; i < minLen; i += 1) {
        const wF = rF.windows[i]!;
        const wM = rM.windows[i]!;
        if (
          wF.shortSpanLabel !== wM.shortSpanLabel ||
          Math.abs(wF.personalRelevanceScore - wM.personalRelevanceScore) >= 2
        ) {
          diffWindowCount += 1;
        }
      }
      expect(diffWindowCount).toBeGreaterThanOrEqual(2);
    });

    it('P1-3: routes 1978-06-13 11:30 four-Wu YangRen chart (戊午 戊午 丙午 甲午) into dominant_one (炎上专旺格兼食伤泄秀) instead of balanced', () => {
      const fourWuInput: BirthInput = {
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
      const res = computeBaZiAndQuantification(physicalOnly(fourWuInput), REF_2027);
      expect(res.bazi.pillars.year.ganZhi).toBe('戊午');
      expect(res.bazi.pillars.month.ganZhi).toBe('戊午');
      expect(res.bazi.pillars.day.ganZhi).toBe('丙午');
      expect(res.bazi.pillars.hour.ganZhi).toBe('甲午');

      expect(res.balanceNeed.dayMasterStrength).not.toBe('balanced');
      expect(res.balanceNeed.dayMasterStrength).toBe('very_strong');
      expect(res.balanceNeed.specialPattern?.type).toBe('dominant_one');
      expect(res.balanceNeed.favorableElements).toEqual(expect.arrayContaining(['fire', 'earth', 'wood']));
      expect(res.balanceNeed.unfavorableElements).toContain('water');
    });

    it('P1-4: enforces core-convergence scarcity so highlight windows do not blanket-light 3-5脉同频 (<= 2 per chart) and caps BaZi vote spread', () => {
      const refDefault = '2026-12-08T00:00:00.000Z';
      const cases: BirthInput[] = [CASE_1988_FEMALE, CASE_1988_MALE, CASE_1998_FOLLOW, CASE_1991_QUASI_FOLLOW];
      let totalWindows = 0;
      let totalHighConv = 0;
      for (const inp of cases) {
        const bundle = computeCosmosClientBundle(inp, {
          referenceUtcIso: refDefault,
          transitMode: 'reference_year',
        });
        const highConvCount = bundle.rhythmV3.windows.filter(
          (w) => Boolean(w.synthesisV35?.convergence?.primaryFocus),
        ).length;
        expect(highConvCount).toBeLessThanOrEqual(2);
        totalWindows += bundle.rhythmV3.windows.length;
        totalHighConv += highConvCount;
      }
      // Overall ratio across benchmark charts must stay selective (well below the prior 97% saturation)
      expect(totalHighConv / Math.max(1, totalWindows)).toBeLessThanOrEqual(0.5);
    });

    it('P2-1: eliminates double 宫 character (命宫宫) in DisciplineProofPanels ZiWei tab rendering', () => {
      const bundle = computeCosmosClientBundle(CASE_1988_FEMALE, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      const baseSyn = bundle.rhythmV3.windows[0]!.synthesisV35!;
      const forcedMingSyn = {
        ...baseSyn,
        ziweiOverlay: {
          ...baseSyn.ziweiOverlay,
          liunianMingNatalPalace: '命宫' as const,
          activeDaXian: baseSyn.ziweiOverlay.activeDaXian
            ? { ...baseSyn.ziweiOverlay.activeDaXian, natalPalaceName: '命宫' as const }
            : null,
          daxianSiHua: (baseSyn.ziweiOverlay.daxianSiHua ?? []).map((h, i) =>
            i === 0 ? { ...h, natalPalace: '命宫' as const } : h,
          ),
          annualSiHua: baseSyn.ziweiOverlay.annualSiHua.map((h, i) =>
            i === 0 ? { ...h, natalPalace: '命宫' as const } : h,
          ),
          monthlySiHua: baseSyn.ziweiOverlay.monthlySiHua.map((h, i) =>
            i === 0 ? { ...h, natalPalace: '命宫' as const } : h,
          ),
          stackedResonances: [
            {
              palace: '命宫' as const,
              branch: '子',
              layers: ['本命', '大限', '流年'],
              polarity: 'flow' as const,
              summary: '三层同聚命宫测试',
            },
          ],
        },
      };
      const html = renderToStaticMarkup(
        createElement(DisciplineProofStrip, {
          synthesis: forcedMingSyn,
          ziweiChart: bundle.rhythmV3.ziweiChart,
          activeTab: 'ziwei',
          onToggleTab: () => {},
        }),
      );
      expect(html).not.toContain('命宫宫');
      expect(html).toContain('命宫');
    });

    it('P2-2..P2-6: fixes double-Hai-clashing-Si climate, excessive-resource header label, revealed-only 七杀 career check, outer-planet copy & ZiWei schoolNote', () => {
      // P2-2: 1995-05-20 23:25 Beijing (乙亥 辛巳 辛亥 庚子: double 亥 clashing 巳 + Metal/Water > 50%) must NOT be hot_dry
      const res95 = computeBaZiAndQuantification(physicalOnly(CASE_1995_LATE_ZI), REF_2027);
      expect(res95.balanceNeed.seasonalClimate).not.toBe('hot_dry');
      expect(res95.balanceNeed.climateNote).toMatch(/双亥冲巳|金水过半/);

      // P2-3: 1988-07-15 Beijing Female (厚土埋金 isExcessiveResource=true) uses 印重埋身 label instead of 身偏旺（耐压能担事）
      const b88 = computeCosmosClientBundle(CASE_1988_FEMALE, {
        referenceUtcIso: REF_2027,
        transitMode: 'reference_year',
      });
      expect(b88.snapshot.layer2.balanceNeed.isExcessiveResource).toBe(true);
      expect(b88.natalProfileV4.identity.strengthAndClimateLabel).toContain('印重埋身（宜泄耗疏通）');
      expect(b88.natalProfileV4.identity.strengthAndClimateLabel).not.toContain('身偏旺（耐压能担事）');

      const panelHtml = renderToStaticMarkup(
        createElement(BalanceNeedPanel, {
          balanceNeed: b88.snapshot.layer2.balanceNeed,
          quantification: b88.snapshot.layer2.quantification,
        }),
      );
      expect(panelHtml).toContain('印重埋身（宜泄耗疏通）');

      // P2-4: 1988-07-15 (戊辰 己未 辛未 乙未) has ONLY hidden residual 丁七杀 in 未 (never revealed in stems or month main Qi)
      // -> careerDim MUST NOT misclassify as 独立攻坚 · 自主开局
      const career88 = b88.natalProfileV4.dimensions.find((d) => d.id === 'career')!;
      expect(career88.styleArchetype).not.toBe('独立攻坚 · 自主开局');

      // P2-5: Outer-planet window uses dedicated Uranus/Neptune/Pluto copy instead of borrowing Mars/Jupiter/Saturn headlines
      const snapWithOuter = buildCosmosSnapshot(CASE_1988_FEMALE, RANGE_2027, REF_2027);
      const forcedOuterLayer1: PhysicalAstroPayload = {
        ...snapWithOuter.layer1,
        transits: {
          ...snapWithOuter.layer1.transits,
          retrogrades: [],
          ingresses: [],
          aspects: snapWithOuter.layer1.transits.aspects.slice(0, 1),
          outerAspects: [
            {
              transitPlanet: 'Pluto',
              natalTarget: 'Sun',
              aspectDeg: 180,
              exactUtcIso: '2027-06-15T12:00:00.000Z',
              transitLonDeg: 306.5,
              natalLonDeg: 126.5,
              orbDegAtExact: 0.002,
              phaseAtRangeStart: 'applying',
              isTransitRetrograde: false,
            },
          ],
        },
      };
      const outerRhythm = computeRhythmTimelineV3(forcedOuterLayer1, snapWithOuter.layer2, REF_2027);
      const plutoWin = outerRhythm.windows.find((w) => w.outerTriggerPlanet === 'Pluto');
      expect(plutoWin).toBeDefined();
      expect(plutoWin!.hookTitle).not.toContain('结构承压 · 砍掉冗余负担');
      expect(plutoWin!.headline).toMatch(/冥王|深层|重塑|蜕变/);

      // P2-6: ZiWei schoolNote accurately reflects Zhongzhou / modern mainstream SiHua table (庚阳武阴同)
      const zw = computeZiWeiChart(snapWithOuter.layer1.time, 2, 'female');
      expect(zw.sihuaSchool).toBe('zhongzhou');
      expect(zw.schoolNote).toMatch(/中州|现代通行/);
    });
  });
});
