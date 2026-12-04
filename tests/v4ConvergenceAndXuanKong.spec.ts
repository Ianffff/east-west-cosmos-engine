import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import {
  computeBaZiPeriodDynamics,
  resolveSovereignHexagram,
} from '../src/engine/baziDynamicsEngine';
import { computeMultiDisciplineConvergence } from '../src/engine/convergenceEngine';
import { getApparentGeocentricLongitudeDeg } from '../src/engine/ephemeris';
import { computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import {
  computeAnnualCenterStar,
  computeMonthlyCenterStar,
  computePersonalKua,
  computeXuanKongOverlay,
  flyStarToPalace,
} from '../src/engine/xuankongEngine';
import { computeZiWeiChart, computeZiWeiTransitOverlay } from '../src/engine/ziweiEngine';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import type { ConvergenceVoteV4 } from '../types/cosmos.schema';

const FORBIDDEN_V4_RE =
  /必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|缺木补木|五帝钱|铜葫芦|化太岁符|貔貅|安忍水|必生重病|招小人官非/;

describe('V4.0 Step 2: BaZi Clash-vs-Balance, Six-Harms, 12 Sovereign Hexagrams & ZiWei Opposite-Palace Clash', () => {
  it('resolves Jing Fang 12 Sovereign Hexagrams (十二消息卦) accurately across turning points', () => {
    const wu = resolveSovereignHexagram('午');
    expect(wu.nameCn).toBe('天风姤');
    expect(wu.yangLines).toBe(5);
    expect(wu.phaseLabel).toContain('阴');

    const zi = resolveSovereignHexagram('子');
    expect(zi.nameCn).toBe('地雷复');
    expect(zi.yangLines).toBe(1);
    expect(zi.phaseLabel).toContain('阳');

    const si = resolveSovereignHexagram('巳');
    expect(si.nameCn).toBe('乾为天');
    expect(si.yangLines).toBe(6);
  });

  it('differentiates clash-removes-unfavorable (冲忌解围) vs clash-shakes-favorable (冲喜承压) and detects Six-Harms', () => {
    const preset = BIRTH_PRESETS[0]!; // Beijing 1988: 戊辰 己未 辛未 乙未 (earth unfavorable, water/metal favorable)
    const layer1 = computePhysicalAstroPayload(preset.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });
    const layer2 = computeMetaphysicsFusionPayload(layer1, '2027-01-10T00:00:00.000Z');

    // 丑未冲 hits unfavorable 未 earth -> should resolve as catalyst (冲忌解围)
    const clashUnfav = computeBaZiPeriodDynamics(layer2.bazi, layer2.balanceNeed, {
      activeDayun: layer2.bazi.dayun.cycles.find((c) => c.ganZhi === '乙卯') ?? null,
      liunian: { year: 2027, stem: '丁', branch: '未', ganZhi: '丁未' },
      liuyue: { stem: '辛', branch: '丑', ganZhi: '辛丑', solarTermName: '小寒' },
    });
    const clashHit = clashUnfav.interactions.find((h) => h.kind === 'branch_clash');
    expect(clashHit).toBeDefined();
    expect(clashHit!.tone).toBe('catalyst');
    expect(clashHit!.plainMeaning).toMatch(/松动|解套|打破|清理/);

    // 子未害 (Six-Harm) between 庚子流月 and natal 未
    const harmCheck = computeBaZiPeriodDynamics(layer2.bazi, layer2.balanceNeed, {
      activeDayun: layer2.bazi.dayun.cycles.find((c) => c.ganZhi === '乙卯') ?? null,
      liunian: { year: 2026, stem: '丙', branch: '午', ganZhi: '丙午' },
      liuyue: { stem: '庚', branch: '子', ganZhi: '庚子', solarTermName: '大雪' },
    });
    expect(harmCheck.interactions.some((h) => h.kind === 'branch_harm')).toBe(true);
  });

  it('detects ZiWei opposite-palace Hua-Ji clashes (对宫化忌冲照)', () => {
    const preset = BIRTH_PRESETS[0]!;
    const layer1 = computePhysicalAstroPayload(preset.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });
    const chart = computeZiWeiChart(layer1.time, 2);
    const overlay = computeZiWeiTransitOverlay(chart, {
      liunian: { stem: '丁', branch: '未', ganZhi: '丁未' },
      liuyue: { stem: '乙', branch: '巳', ganZhi: '乙巳' },
    });

    expect(overlay.oppositeJiClashes).toBeDefined();
    expect(overlay.oppositeJiClashes!.length).toBeGreaterThanOrEqual(1);
    for (const c of overlay.oppositeJiClashes!) {
      expect(c.fromPalace).not.toBe(c.impactedPalace);
      expect(c.plainMeaning).not.toMatch(FORBIDDEN_V4_RE);
    }
  });
});

describe('V4.0 Step 3: Period-9 XuanKong Flying Star Engine (《紫白诀》《沈氏玄空学》)', () => {
  it('computes exact annual/monthly center stars, LuoShu flights, and personal Kua across centuries', () => {
    expect(computeAnnualCenterStar(1864)).toBe(1);
    expect(computeAnnualCenterStar(1924)).toBe(4);
    expect(computeAnnualCenterStar(1984)).toBe(7);
    expect(computeAnnualCenterStar(2024)).toBe(3);
    expect(computeAnnualCenterStar(2025)).toBe(2);
    expect(computeAnnualCenterStar(2026)).toBe(1);
    expect(computeAnnualCenterStar(2027)).toBe(9);

    // 2026 丙午年 (午=6 -> 子午卯酉组 -> 寅月起8)
    expect(computeMonthlyCenterStar(6, 2)).toBe(8); // 寅
    expect(computeMonthlyCenterStar(6, 6)).toBe(4); // 午 -> 与年1白组成「一四同宫」
    expect(computeMonthlyCenterStar(6, 9)).toBe(1); // 酉 -> 与年1白全盘伏吟
    expect(computeMonthlyCenterStar(6, 10)).toBe(9); // 戌 -> 与年1白组成「一九合十」

    // 2026年 1白入中顺飞: 东南巽(4)=9紫, 正南离(9)=5黄, 正北坎(1)=6白
    expect(flyStarToPalace(1, 5)).toBe(1);
    expect(flyStarToPalace(1, 4)).toBe(9);
    expect(flyStarToPalace(1, 9)).toBe(5);
    expect(flyStarToPalace(1, 1)).toBe(6);

    // Personal Kua (男五寄坤2, 女五寄艮8)
    expect(computePersonalKua(1984, 'male').kuaNumber).toBe(7);
    expect(computePersonalKua(1984, 'female').kuaNumber).toBe(8);
    expect(computePersonalKua(1988, 'female').kuaNumber).toBe(3);
    expect(computePersonalKua(1995, 'male').kuaNumber).toBe(2);
    expect(computePersonalKua(1995, 'female').kuaNumber).toBe(1);
    expect(computePersonalKua(2000, 'male').kuaNumber).toBe(9);
    expect(computePersonalKua(2000, 'female').kuaNumber).toBe(6);
  });

  it('detects 2026 special dual-star patterns, respects Period-9 vitality, anti-wood hot-dry filter, and Southern hemisphere note', () => {
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
    const sy = BIRTH_PRESETS.find((p) => p.id === 'sydney-2001-southern')!;

    // 2026-06-21 = 丙午年甲午月 (一四同宫 in center)
    const hzL1 = computePhysicalAstroPayload(hz.input, {
      startUtc: '2026-06-01T00:00:00.000Z',
      endUtc: '2026-11-30T00:00:00.000Z',
    });
    const hzL2 = computeMetaphysicsFusionPayload(hzL1, '2026-06-21T00:00:00.000Z');
    const xkWu = computeXuanKongOverlay(hzL2.bazi, hzL2.balanceNeed, hz.input);
    expect(xkWu.periodNumber).toBe(9);
    expect(xkWu.annualCenterStar).toBe(1);
    expect(xkWu.monthlyCenterStar).toBe(4);
    expect(xkWu.specialComboBadge).toContain('一四同宫');
    expect(xkWu.palaces).toHaveLength(9);
    expect(JSON.stringify(xkWu)).not.toMatch(FORBIDDEN_V4_RE);
    expect(JSON.stringify(xkWu)).not.toMatch(/补木|增加木/);

    // 2026-09-20 = 丙午年丁酉月 (全盘伏吟: 东南双九叠旺, 正南双五叠太岁)
    const hzL2You = computeMetaphysicsFusionPayload(hzL1, '2026-09-20T00:00:00.000Z');
    const xkYou = computeXuanKongOverlay(hzL2You.bazi, hzL2You.balanceNeed, hz.input);
    expect(xkYou.annualCenterStar).toBe(1);
    expect(xkYou.monthlyCenterStar).toBe(1);
    expect(xkYou.specialComboBadge).toContain('双九');
    const southPalace = xkYou.palaces.find((p) => p.palaceNumber === 9)!;
    expect(southPalace.annualStar).toBe(5);
    expect(southPalace.monthlyStar).toBe(5);
    expect(southPalace.isTaiSui).toBe(true);
    expect(southPalace.state).toBe('quiet_buffer');

    // Southern hemisphere note
    const syL1 = computePhysicalAstroPayload(sy.input, {
      startUtc: '2026-06-01T00:00:00.000Z',
      endUtc: '2026-08-01T00:00:00.000Z',
    });
    const syL2 = computeMetaphysicsFusionPayload(syL1, '2026-06-21T00:00:00.000Z');
    const xkSy = computeXuanKongOverlay(syL2.bazi, syL2.balanceNeed, sy.input);
    expect(xkSy.hemisphereNote).toContain('南半球');
  });
});

describe('V4.0 Step 4: Multi-Discipline Convergence Matrix (Anti-Collinearity & 3 Honest States)', () => {
  it('blocks public-calendar-only collinearity (requires >=3 channels AND >=2 natal birth-chart channels)', () => {
    const publicHeavyVotes: ConvergenceVoteV4[] = [
      {
        channel: 'xuankong',
        channelCn: '玄空飞星',
        traditionAxis: 'east_spacetime',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: 0.9,
        weight: 0.85,
        badgeText: '玄空·九紫当旺',
        evidenceBrief: '测试',
      },
      {
        channel: 'bagua',
        channelCn: '易学八卦',
        traditionAxis: 'east_spacetime',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: 0.85,
        weight: 0.7,
        badgeText: '离卦·公开明辨',
        evidenceBrief: '测试',
      },
      {
        channel: 'bazi',
        channelCn: '八字十神',
        traditionAxis: 'east_destiny',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: 0.8,
        weight: 1.0,
        badgeText: '八字·正官',
        evidenceBrief: '测试',
      },
    ];
    const blocked = computeMultiDisciplineConvergence(publicHeavyVotes, '辛金日主 · 中和');
    // Only 1 natal channel (bazi) -> MUST NOT trigger High-Convergence Focus!
    expect(blocked.hasHighConvergence).toBe(false);
    expect(blocked.primaryFocus).toBeNull();
  });

  it('elevates true 3+ channel (>=2 natal) convergence and detects dialectic_turning (外象开窗 x 内在刹车)', () => {
    const dialecticVotes: ConvergenceVoteV4[] = [
      {
        channel: 'astro',
        channelCn: '西方占星',
        traditionAxis: 'west_astro',
        domain: 'wealth',
        polarity: 'catalytic_flow',
        strength: 0.9,
        weight: 1.0,
        badgeText: '星盘·木入2宫',
        evidenceBrief: '木星拱照财帛',
      },
      {
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: 'wealth',
        polarity: 'tension_calibration',
        strength: 0.85,
        weight: 1.0,
        badgeText: '紫微·武曲化忌入财帛',
        evidenceBrief: '细节核查',
      },
      {
        channel: 'bazi',
        channelCn: '八字十神',
        traditionAxis: 'east_destiny',
        domain: 'wealth',
        polarity: 'catalytic_flow',
        strength: 0.75,
        weight: 1.0,
        badgeText: '八字·偏财当令',
        evidenceBrief: '资源流转',
      },
      {
        channel: 'xuankong',
        channelCn: '玄空飞星',
        traditionAxis: 'east_spacetime',
        domain: 'wealth',
        polarity: 'tension_calibration',
        strength: 0.7,
        weight: 0.85,
        badgeText: '玄空·静守风控',
        evidenceBrief: '预算留白',
      },
    ];

    const res = computeMultiDisciplineConvergence(dialecticVotes, '辛金日主 · 身偏旺');
    expect(res.hasHighConvergence).toBe(true);
    expect(res.primaryFocus).not.toBeNull();
    expect(res.primaryFocus!.domain).toBe('wealth');
    expect(res.primaryFocus!.state).toBe('dialectic_turning');
    expect(res.primaryFocus!.score).toBeLessThanOrEqual(99);
    expect(res.primaryFocus!.score).toBeGreaterThanOrEqual(60);
  });
});

describe('V4.0 Step 5: RhythmV3 Live Bugfixes (Quiet-Day Transit Lon & Dignity Alignment) + Full Preset Audit', () => {
  it('uses real probe-date transit longitude on quiet days (never natal birth longitude) and populates XuanKong + Convergence across all presets', () => {
    const bj = BIRTH_PRESETS[0]!;
    const layer1 = computePhysicalAstroPayload(bj.input, {
      startUtc: '2026-12-03T00:00:00.000Z',
      endUtc: '2027-12-03T00:00:00.000Z',
    });
    const layer2 = computeMetaphysicsFusionPayload(layer1, '2026-12-03T00:00:00.000Z');
    const rhythm = computeRhythmTimelineV3(layer1, layer2, '2026-12-03T00:00:00.000Z');

    // Find a quiet day well clear of aspects/ingresses and verify Jupiter uses real 2027 transit sign, not 1988 birth Taurus!
    const quietPt = rhythm.dailyIntensityCurve.find((pt) => pt.windowId === null)!;
    const probe = evaluateDayV3(layer1, layer2, rhythm, quietPt.utcIso);
    expect(probe.synthesisV35?.xuankongOverlay).toBeDefined();
    expect(probe.synthesisV35?.convergence).toBeDefined();
    expect(probe.synthesisV35?.baguaSummary.sovereignHexagram).toBeDefined();

    // Verify real probe-date Jupiter longitude is in Leo/Virgo (~140°-175°), NOT 1988 natal Taurus (~58°)
    const realJupLon = getApparentGeocentricLongitudeDeg('Jupiter', Date.parse(quietPt.utcIso));
    const natalJupLon = layer1.geocentric.Jupiter.apparentEclipticLongitudeDeg;
    expect(Math.abs(realJupLon - natalJupLon)).toBeGreaterThan(60);
    if (probe.synthesisV35!.westernOverlay.transitPlanetCn === '木星') {
      expect(probe.synthesisV35!.westernOverlay.transitZodiacCn).not.toBe('金牛座');
    }

    // Check every highlight window across Beijing & Hangzhou presets for zero forbidden terms
    for (const preset of [BIRTH_PRESETS[0]!, BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!]) {
      const l1 = computePhysicalAstroPayload(preset.input, {
        startUtc: '2026-12-03T00:00:00.000Z',
        endUtc: '2027-12-03T00:00:00.000Z',
      });
      const l2 = computeMetaphysicsFusionPayload(l1, '2026-12-03T00:00:00.000Z');
      const r = computeRhythmTimelineV3(l1, l2, '2026-12-03T00:00:00.000Z');
      for (const win of r.windows) {
        expect(win.synthesisV35?.xuankongOverlay).toBeDefined();
        expect(win.synthesisV35?.convergence).toBeDefined();
        expect(win.synthesisV35?.baguaSummary.sovereignHexagram).toBeDefined();
        expect(JSON.stringify(win.synthesisV35)).not.toMatch(FORBIDDEN_V4_RE);
      }
    }
  });
});

describe('V4.1 Unified Cross-Discipline Consensus Summary (Zero-Click Common-Ground View)', () => {
  it('computes ranked overlapClusters (3+ core consensus & 2-discipline natal-backed echoes) and blocks public-only pairs', () => {
    const votes: ConvergenceVoteV4[] = [
      // 3-discipline core consensus on wellbeing
      {
        channel: 'astro',
        channelCn: '西方占星',
        traditionAxis: 'west_astro',
        domain: 'wellbeing',
        polarity: 'tension_calibration',
        strength: 0.9,
        weight: 1.0,
        badgeText: '星盘·土星入第6宫',
        evidenceBrief: '土星落第6宫，提示作息承压',
      },
      {
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: 'wellbeing',
        polarity: 'tension_calibration',
        strength: 0.82,
        weight: 1.0,
        badgeText: '紫微·太阴忌冲疾厄',
        evidenceBrief: '太阴化忌冲照疾厄宫',
      },
      {
        channel: 'bazi',
        channelCn: '八字十神',
        traditionAxis: 'east_destiny',
        domain: 'wellbeing',
        polarity: 'tension_calibration',
        strength: 0.76,
        weight: 1.0,
        badgeText: '八字·长生死位',
        evidenceBrief: '日主行至静潜蓄能位',
      },
      // 2-discipline natal-backed echo on career
      {
        channel: 'bazi',
        channelCn: '八字十神',
        traditionAxis: 'east_destiny',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: 0.84,
        weight: 1.0,
        badgeText: '八字·财滋七杀',
        evidenceBrief: '资源与责任兑现同步拉升',
      },
      {
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: 0.8,
        weight: 1.0,
        badgeText: '紫微·太阴禄入父母',
        evidenceBrief: '长辈与平台资源助力',
      },
      // Pure public-only pair on space_mobility (MUST NOT become a personal overlap cluster)
      {
        channel: 'xuankong',
        channelCn: '玄空飞星',
        traditionAxis: 'east_spacetime',
        domain: 'space_mobility',
        polarity: 'catalytic_flow',
        strength: 0.75,
        weight: 1.0,
        badgeText: '玄空·东南宜专注',
        evidenceBrief: '东南方位宜专注',
      },
      {
        channel: 'bagua',
        channelCn: '易学八卦',
        traditionAxis: 'east_spacetime',
        domain: 'space_mobility',
        polarity: 'catalytic_flow',
        strength: 0.72,
        weight: 0.7,
        badgeText: '巽卦·顺风对齐',
        evidenceBrief: '巽卦节律',
      },
    ];

    const res = computeMultiDisciplineConvergence(votes, '辛金日主 · 身偏旺');
    expect(res.unifiedConsensusSummary).toBeTruthy();
    expect(res.overlapClusters).toBeDefined();
    expect(res.overlapClusters!.length).toBe(2);
    expect(res.overlapClusters![0]!.domain).toBe('wellbeing');
    expect(res.overlapClusters![0]!.tier).toBe('core_consensus');
    expect(res.overlapClusters![0]!.proofLines).toHaveLength(3);
    expect(res.overlapClusters![0]!.sharedCoreSummary).toContain('西方占星');
    expect(res.overlapClusters![1]!.domain).toBe('career');
    expect(res.overlapClusters![1]!.tier).toBe('echo_overlap');
    expect(res.overlapClusters![1]!.proofLines).toHaveLength(2);
    // Public-only space_mobility pair must be excluded
    expect(res.overlapClusters!.some((c) => c.domain === 'space_mobility')).toBe(false);
  });

  it('renders the unified Consensus Summary panel OPEN BY DEFAULT in RhythmTimelineSection without clicking 5 separate tabs', () => {
    const bj = BIRTH_PRESETS[0]!;
    const bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: '2026-12-03T00:00:00.000Z',
      transitMode: 'reference_year',
    });

    const markup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: bundle.rhythmV3,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );

    expect(markup).toContain('核心共识');
    expect(markup).toContain('五脉合参核心结论');
    expect(markup).toContain('核心相同之处');
    expect(markup).not.toMatch(FORBIDDEN_V4_RE);
  });
});
