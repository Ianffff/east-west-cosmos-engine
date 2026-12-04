import { describe, expect, it } from 'vitest';
import { computeBaZiPeriodDynamics, deriveLifeStage, deriveTenGod } from '../src/engine/baziDynamicsEngine';
import { computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import {
  computeZiWeiChart,
  computeZiWeiTransitOverlay,
  locateZiWeiStarIndex,
} from '../src/engine/ziweiEngine';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';

const FATALISTIC_RE = /必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|缺木补木|发横财/;

describe('V3.5 Classical BaZi Ten Gods & Period Dynamics Engine', () => {
  it('computes exact Ten Gods and Twelve Life Stages per classical ZiPing tables', () => {
    // 辛金日主 (Yin Metal)
    expect(deriveTenGod('辛', '甲')).toBe('正财');
    expect(deriveTenGod('辛', '乙')).toBe('偏财');
    expect(deriveTenGod('辛', '丙')).toBe('正官');
    expect(deriveTenGod('辛', '丁')).toBe('七杀');
    expect(deriveTenGod('辛', '戊')).toBe('正印');
    expect(deriveTenGod('辛', '己')).toBe('偏印');
    expect(deriveTenGod('辛', '庚')).toBe('劫财');
    expect(deriveTenGod('辛', '辛')).toBe('比肩');
    expect(deriveTenGod('辛', '壬')).toBe('伤官');
    expect(deriveTenGod('辛', '癸')).toBe('食神');

    // 甲木日主 (Yang Wood)
    expect(deriveTenGod('甲', '庚')).toBe('七杀');
    expect(deriveTenGod('甲', '辛')).toBe('正官');
    expect(deriveTenGod('甲', '丙')).toBe('食神');
    expect(deriveTenGod('甲', '丁')).toBe('伤官');

    // Twelve Life Stages (阳顺阴逆 per 《三命通会》)
    expect(deriveLifeStage('甲', '亥')).toBe('长生');
    expect(deriveLifeStage('甲', '卯')).toBe('帝旺');
    expect(deriveLifeStage('辛', '子')).toBe('长生');
    expect(deriveLifeStage('辛', '酉')).toBe('临官');
    expect(deriveLifeStage('辛', '申')).toBe('帝旺');
  });

  it('analyzes Beijing 1988 chart under DaYun/LiuNian/LiuYue and detects real Ten Gods & branch interactions', () => {
    const preset = BIRTH_PRESETS[0]!; // Beijing 1988-07-15 14:30 DST (戊辰 己未 辛未 乙未)
    const layer1 = computePhysicalAstroPayload(preset.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });
    const layer2 = computeMetaphysicsFusionPayload(layer1, '2027-05-21T00:00:00.000Z');

    const dynamics = computeBaZiPeriodDynamics(
      layer2.bazi,
      layer2.balanceNeed,
      {
        activeDayun: layer2.bazi.dayun.cycles.find((c) => c.ganZhi === '乙卯') ?? null,
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '乙', branch: '巳', ganZhi: '乙巳', solarTermName: '小满' },
      },
    );

    expect(dynamics.dayMaster).toBe('辛');
    expect(dynamics.natalPillars).toHaveLength(4);
    expect(dynamics.natalPillars[2]!.stemTenGod).toBe('日主');
    expect(dynamics.periodTenGods.dayunStemGod).toBe('偏财');
    expect(dynamics.periodTenGods.liunianStemGod).toBe('七杀');
    expect(dynamics.periodTenGods.liuyueStemGod).toBe('偏财');
    expect(dynamics.interactions.length).toBeGreaterThan(0);
    // 卯未半合木局 should be detected between active DaYun 乙卯 and natal 未 branches
    expect(dynamics.interactions.some((hit) => hit.kind === 'branch_triple')).toBe(true);
    expect(dynamics.flowNarrative.length).toBeGreaterThan(45);
    expect(dynamics.flowNarrative).not.toMatch(FATALISTIC_RE);

    // Clash test: 丑 month/year clashing natal 未 pillars must explicitly surface pillar & domain
    const clashDynamics = computeBaZiPeriodDynamics(
      layer2.bazi,
      layer2.balanceNeed,
      {
        activeDayun: layer2.bazi.dayun.cycles.find((c) => c.ganZhi === '乙卯') ?? null,
        liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
        liuyue: { stem: '辛', branch: '丑', ganZhi: '辛丑', solarTermName: '小寒' },
      },
    );
    expect(clashDynamics.interactions.some((hit) => hit.kind === 'branch_clash')).toBe(true);
  });
});

describe('V3.5 Classical Zi Wei Dou Shu Engine (《紫微斗数全书》)', () => {
  it('places ZiWei star identically to the canonical 5-Bureau table across days 1..4', () => {
    // 0=子, 1=丑, 2=寅, 3=卯, 4=辰, 5=巳, 6=午, 7=未, 8=申, 9=酉, 10=戌, 11=亥
    expect(locateZiWeiStarIndex(1, 2)).toBe(1); // 水二局初一在丑
    expect(locateZiWeiStarIndex(2, 2)).toBe(2); // 初二在寅
    expect(locateZiWeiStarIndex(1, 3)).toBe(4); // 木三局初一在辰
    expect(locateZiWeiStarIndex(2, 3)).toBe(1); // 初二在丑
    expect(locateZiWeiStarIndex(1, 4)).toBe(11); // 金四局初一在亥
    expect(locateZiWeiStarIndex(2, 4)).toBe(4); // 金四局初二在辰
    expect(locateZiWeiStarIndex(1, 5)).toBe(6); // 土五局初一在午
    expect(locateZiWeiStarIndex(1, 6)).toBe(9); // 火六局初一在酉
  });

  it('constructs exact natal ZiWei chart & annual/monthly SiHua overlay for Beijing 1988', () => {
    const preset = BIRTH_PRESETS[0]!; // 1988-07-15 14:30 DST -> TST 13:18 (农历戊辰年六月初二未时)
    const layer1 = computePhysicalAstroPayload(preset.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });

    const chart = computeZiWeiChart(layer1.time, preset.input.ziHourSect ?? 2);
    expect(chart.mingBranch).toBe('子');
    expect(chart.mingGanZhi).toBe('甲子');
    expect(chart.bureauName).toBe('金四局');
    expect(chart.bureauNumber).toBe(4);
    expect(chart.shenBranch).toBe('寅');
    expect(chart.palaces).toHaveLength(12);

    // Exactly all 14 major stars placed
    const allMajor = chart.palaces.flatMap((p) => p.majorStars);
    expect(allMajor).toHaveLength(14);
    // ZiWei at 辰, TianFu at 子 (命宫坐天府!)
    expect(chart.palaces.find((p) => p.branch === '辰')!.majorStars).toContain('紫微');
    expect(chart.palaces.find((p) => p.branch === '子')!.majorStars).toContain('天府');

    // Natal SiHua for 戊 year: 贪狼禄、太阴权、右弼科、天机忌
    expect(chart.natalSiHua.map((h) => `${h.star}${h.type}`)).toEqual([
      '贪狼化禄',
      '太阴化权',
      '右弼化科',
      '天机化忌',
    ]);

    // Annual & Monthly SiHua overlay (丁未流年 / 乙巳流月)
    const overlay = computeZiWeiTransitOverlay(chart, {
      liunian: { stem: '丁', branch: '未', ganZhi: '丁未' },
      liuyue: { stem: '乙', branch: '巳', ganZhi: '乙巳' },
    });
    expect(overlay.liunianMingBranch).toBe('未');
    expect(overlay.annualSiHua.map((h) => `${h.star}${h.type}`)).toEqual([
      '太阴化禄',
      '天同化权',
      '天机化科',
      '巨门化忌',
    ]);
    expect(overlay.monthlySiHua.map((h) => `${h.star}${h.type}`)).toEqual([
      '天机化禄',
      '天梁化权',
      '紫微化科',
      '太阴化忌',
    ]);
    expect(overlay.annualSiHua.every((h) => Boolean(h.annualPalace))).toBe(true);
    expect(overlay.summaryNarrative.length).toBeGreaterThan(40);
    expect(overlay.summaryNarrative).not.toMatch(FATALISTIC_RE);
  });

  it('handles Chinese lunar leap months cleanly across first-half vs second-half split', () => {
    // 2023-03-25 = 农历癸卯年闰二月初四 (day <= 15 -> month 2)
    // 2023-04-10 = 农历癸卯年闰二月二十 (day >= 16 -> month 3)
    const earlyLeap = computePhysicalAstroPayload(
      {
        year: 2023,
        month: 3,
        day: 25,
        hour: 12,
        minute: 0,
        second: 0,
        latitude: 39.9042,
        longitude: 116.4074,
        locationName: '中国 · 北京',
        gender: 'female',
        ziHourSect: 2,
      },
      { startUtc: '2026-01-01T00:00:00.000Z', endUtc: '2026-02-01T00:00:00.000Z' },
    );
    const lateLeap = computePhysicalAstroPayload(
      {
        year: 2023,
        month: 4,
        day: 10,
        hour: 12,
        minute: 0,
        second: 0,
        latitude: 39.9042,
        longitude: 116.4074,
        locationName: '中国 · 北京',
        gender: 'female',
        ziHourSect: 2,
      },
      { startUtc: '2026-01-01T00:00:00.000Z', endUtc: '2026-02-01T00:00:00.000Z' },
    );
    const c1 = computeZiWeiChart(earlyLeap.time, 2);
    const c2 = computeZiWeiChart(lateLeap.time, 2);
    expect(c1.mingBranch).not.toBe(c2.mingBranch);
    expect(c1.lunarDateLabel).toContain('闰');
  });
});

describe('V3.5 Multi-Discipline Rhythm Synthesis (BaZi Ten Gods × ZiWei × Astro Houses × Bagua)', () => {
  it('populates synthesisV35 across every highlight window and quiet day with zero fatalistic leaks', () => {
    const preset = BIRTH_PRESETS[0]!;
    const layer1 = computePhysicalAstroPayload(preset.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });
    const layer2 = computeMetaphysicsFusionPayload(layer1, '2026-12-03T00:00:00.000Z');
    const rhythm = computeRhythmTimelineV3(layer1, layer2, '2026-12-03T00:00:00.000Z');

    expect(rhythm.ziweiChart).toBeDefined();
    expect(rhythm.ziweiChart!.bureauName).toBe('金四局');
    expect(rhythm.windows.length).toBeGreaterThanOrEqual(3);

    const panoramas = new Set<string>();
    for (const win of rhythm.windows) {
      expect(win.synthesisV35).toBeDefined();
      const s = win.synthesisV35!;
      expect(s.runningPanorama.length).toBeGreaterThan(70);
      expect(s.runningPanorama).not.toMatch(FATALISTIC_RE);
      expect(s.fourDisciplineTagline).toContain('宫');
      expect(s.baziDynamics.natalPillars).toHaveLength(4);
      expect(s.ziweiOverlay.annualSiHua).toHaveLength(4);
      expect(s.westernOverlay.natalHouseNumber).toBeGreaterThanOrEqual(1);
      expect(s.westernOverlay.natalHouseNumber).toBeLessThanOrEqual(12);
      expect(win.doList.join(' ')).not.toMatch(FATALISTIC_RE);
      expect(win.avoidList.join(' ')).not.toMatch(FATALISTIC_RE);
      panoramas.add(s.runningPanorama);
    }
    // Every highlight window must have genuinely distinct narrative (no copy-paste templates)
    expect(panoramas.size).toBe(rhythm.windows.length);

    // Quiet day also gets complete 4-discipline synthesis
    const quietPt = rhythm.dailyIntensityCurve.find((pt) => pt.windowId === null)!;
    const probe = evaluateDayV3(layer1, layer2, rhythm, quietPt.utcIso);
    expect(probe.synthesisV35).toBeDefined();
    expect(probe.synthesisV35!.runningPanorama.length).toBeGreaterThan(60);
    expect(probe.synthesisV35!.runningPanorama).not.toMatch(FATALISTIC_RE);
  });
});
