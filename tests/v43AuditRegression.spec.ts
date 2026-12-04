import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BirthInputForm } from '../src/components/BirthInputForm/BirthInputForm';
import {
  applyBirthDateFieldChange,
  formatCityDisplayName,
  getDaysInMonth,
} from '../src/components/BirthInputForm/cityLookup';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
import {
  DisciplineProofStrip,
  UnifiedFocusStrip,
} from '../src/components/Timeline/DisciplineProofPanels';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import { CITY_CATALOG, resolveCityByName } from '../src/data/cities';
import { computeBaZiAndQuantification } from '../src/engine/bazi';
import { computeBaZiPeriodDynamics } from '../src/engine/baziDynamicsEngine';
import {
  computeMultiDisciplineConvergence,
  extractDisciplineVotesV4,
} from '../src/engine/convergenceEngine';
import { computePhysicalAstroPayload } from '../src/engine/transits';
import { computeMetaphysicsFusionPayload } from '../src/engine/fusionRules';
import { computePersonalNatalProfileV4 } from '../src/engine/natalProfileEngine';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { computeXuanKongOverlay, flyStarToPalace } from '../src/engine/xuankongEngine';
import { computeZiWeiChart } from '../src/engine/ziweiEngine';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import type { BirthInput, ConvergenceVoteV4 } from '../types/cosmos.schema';

const REF_2026 = '2026-12-03T00:00:00.000Z';
const NONFINITE_RE = /(?:d|x|y|cx|cy|points|width|height)="[^"]*\b(?:NaN|Infinity|undefined)\b/;

describe('V4.3 Multi-Reviewer Audit Regression Suite (Engines + Classical Accuracy)', () => {
  it('1. resolves exact Lichun-authoritative Personal Kua identically across Act 2 and Act 3', () => {
    const cases: Array<{ label: string; input: BirthInput; expectedKua: string }> = [
      {
        label: 'darwin-2000-tropical (2000-01-15 female -> 1999 己卯 -> 8 命卦)',
        input: BIRTH_PRESETS.find((p) => p.id === 'darwin-2000-tropical')!.input,
        expectedKua: '8 命卦（西四命）',
      },
      {
        label: '1996-01-18 female -> 1995 乙亥 -> 1 命卦（东四命）',
        input: {
          year: 1996,
          month: 1,
          day: 18,
          hour: 5,
          minute: 30,
          second: 0,
          latitude: 41.8057,
          longitude: 123.4315,
          locationName: '辽宁省 · 沈阳市',
          gender: 'female',
          ziHourSect: 2,
        },
        expectedKua: '1 命卦（东四命）',
      },
      {
        label: '2000-02-04 10:00 Beijing female (pre-Lichun 20:40 -> 1999 己卯 -> 8 命卦)',
        input: {
          year: 2000,
          month: 2,
          day: 4,
          hour: 10,
          minute: 0,
          second: 0,
          latitude: 39.9042,
          longitude: 116.4074,
          ianaTimezoneOverride: 'Asia/Shanghai',
          locationName: '中国 · 北京',
          gender: 'female',
          ziHourSect: 2,
        },
        expectedKua: '8 命卦（西四命）',
      },
      {
        label: '2026-02-03 16:00 New York male (post-Lichun UTC -> 2026 丙午 -> 1 命卦)',
        input: {
          year: 2026,
          month: 2,
          day: 3,
          hour: 16,
          minute: 0,
          second: 0,
          latitude: 40.7128,
          longitude: -74.006,
          ianaTimezoneOverride: 'America/New_York',
          locationName: '美国 · 纽约',
          gender: 'male',
          ziHourSect: 2,
        },
        expectedKua: '1 命卦（东四命）',
      },
    ];

    for (const c of cases) {
      const bundle = computeCosmosClientBundle(c.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      const act2Kua = bundle.natalProfileV4.identity.personalKuaLabel;
      const focusDay = bundle.rhythmV3.dailyIntensityCurve[bundle.rhythmV3.defaultFocusDayIndex]!;
      const probe = evaluateDayV3(
        bundle.snapshot.layer1,
        bundle.snapshot.layer2,
        bundle.rhythmV3,
        focusDay.utcIso,
      );
      const act3Kua = probe.synthesisV35?.xuankongOverlay?.personalKuaLabel;

      expect(act2Kua, c.label).toBe(c.expectedKua);
      expect(act3Kua, c.label).toBe(c.expectedKua);
    }
  });

  it('2. resolves retrograde zodiac ingresses to their true target sign, dignity, and whole-sign house', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    // Find every retrograde ingress in Layer 1 transits (e.g. 2027-02-18 Pisces->Aquarius, 2027-06-26 Cancer->Gemini)
    const rxIngresses = bundle.snapshot.layer1.transits.ingresses.filter(
      (ing) => ing.direction === 'retrograde',
    );
    expect(rxIngresses.length).toBeGreaterThan(0);

    // Every ingress window in rhythmV3 must align transitZodiacCn with the target sign in aspectSummary
    for (const win of bundle.rhythmV3.windows) {
      const ov = win.synthesisV35?.westernOverlay;
      if (!ov) continue;
      const m = ov.aspectSummary.match(/(?:重入|进入)([^，。、]+座)/);
      if (m) {
        expect(ov.transitZodiacCn).toBe(m[1]);
      }
    }

    // Probing right after a retrograde ingress boundary (e.g. 2027-02-18 Pisces -> Aquarius across 330°)
    // must resolve Aquarius (toSectorIndex), NEVER Pisces (fromSectorIndex)
    const febRx = rxIngresses.find((i) => i.utcIso.startsWith('2027-02-'));
    expect(febRx).toBeDefined();
    const febProbe = evaluateDayV3(
      bundle.snapshot.layer1,
      bundle.snapshot.layer2,
      bundle.rhythmV3,
      febRx!.utcIso,
    );
    expect(febProbe.synthesisV35!.westernOverlay.transitZodiacCn).toBe('水瓶座');
    expect(febProbe.synthesisV35!.westernOverlay.transitZodiacCn).not.toBe('双鱼座');

    // Also test a Mercury Rx Cancer->Gemini window by probing a quiet-window or direct ingress date
    const juneRx = rxIngresses.find((i) => i.utcIso.startsWith('2027-06-'));
    if (juneRx) {
      const juneProbe = evaluateDayV3(
        bundle.snapshot.layer1,
        bundle.snapshot.layer2,
        bundle.rhythmV3,
        juneRx.utcIso,
      );
      expect(juneProbe.synthesisV35!.westernOverlay.narrative).not.toContain('巨蟹座（尊贵度：入庙');
    }
  });

  it('3. avoids doubled 闰闰 in ZiWei lunarDateLabel on lunar leap months', () => {
    const leapBirth: BirthInput = {
      year: 2023,
      month: 3,
      day: 25,
      hour: 12,
      minute: 0,
      second: 0,
      latitude: 39.9042,
      longitude: 116.4074,
      ianaTimezoneOverride: 'Asia/Shanghai',
      locationName: '中国 · 北京',
      gender: 'female',
      ziHourSect: 2,
    };
    const l1 = computePhysicalAstroPayload(leapBirth);
    const zw = computeZiWeiChart(l1.time, 2);
    expect(zw.lunarDateLabel).toContain('闰二月');
    expect(zw.lunarDateLabel).not.toContain('闰闰');
  });

  it('4. keeps evaluateDayV3 synthesisV35 liuyue/liunian 1:1 synced when a window crosses a Jie solar-term boundary', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    for (const pt of bundle.rhythmV3.dailyIntensityCurve) {
      if (!pt.windowId) continue;
      const probe = evaluateDayV3(
        bundle.snapshot.layer1,
        bundle.snapshot.layer2,
        bundle.rhythmV3,
        pt.utcIso,
      );
      const syn = probe.synthesisV35!;
      expect(syn.baziDynamics.periodTenGods.liuyueLabel.startsWith(probe.eastern.liuyue.ganZhi)).toBe(true);
      expect(syn.baziDynamics.periodTenGods.liunianLabel.startsWith(probe.eastern.liunian.ganZhi)).toBe(true);
      expect(syn.xuankongOverlay?.liuyueGanZhi).toBe(probe.eastern.liuyue.ganZhi);
      expect(syn.xuankongOverlay?.liunianGanZhi).toBe(probe.eastern.liunian.ganZhi);
    }
  });

  it('5. derives dynamic Sanyuan Jiuyun period in XuanKong for birth_year mode (1988 -> Period 7, 2026 -> Period 9)', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const birthYearBundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    const probe1988 = evaluateDayV3(
      birthYearBundle.snapshot.layer1,
      birthYearBundle.snapshot.layer2,
      birthYearBundle.rhythmV3,
      '1988-08-15T04:00:00.000Z',
    );
    const xk1988 = probe1988.synthesisV35!.xuankongOverlay!;
    expect(xk1988.baziYear).toBe(1988);
    expect(xk1988.periodNumber).toBe(7);
    expect(xk1988.periodLabel).toContain('七运');
    expect(xk1988.periodLabel).not.toContain('九运');
    expect(xk1988.periodLabel).not.toContain('2024–2043');
    for (const cell of xk1988.palaces) {
      expect(cell.periodStar).toBe(flyStarToPalace(7, cell.palaceNumber));
    }

    const ref2026Bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const xk2026 = ref2026Bundle.rhythmV3.windows[0]!.synthesisV35!.xuankongOverlay!;
    expect(xk2026.periodNumber).toBe(9);
    expect(xk2026.periodLabel).toContain('九运');
  });

  it('6. eliminates broken mid-parenthesis BaZi badges, fixes unfavorable fire triple-harmony tone/source, book typo, and softens life stages', () => {
    // 6a. Across all 9 built-in presets, zero unclosed '(' in convergence badges & proof lines
    for (const preset of BIRTH_PRESETS) {
      const bundle = computeCosmosClientBundle(preset.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      for (const win of bundle.rhythmV3.windows) {
        const conv = win.synthesisV35?.convergence;
        if (!conv) continue;
        const badges = [
          ...(conv.primaryFocus?.votes.map((v) => v.badgeText) ?? []),
          ...(conv.overlapClusters?.flatMap((c) => c.proofLines.map((p) => p.badgeText)) ?? []),
        ];
        for (const b of badges) {
          const opens = (b.match(/（/g) ?? []).length;
          const closes = (b.match(/）/g) ?? []).length;
          expect(opens, `Unbalanced badge "${b}" in ${preset.id}`).toBe(closes);
        }
      }
      // Also verify natalProfileV4 has no typo '敷衍敷衍', no '定投', and no raw '「死」位'/'「病」位'/'「绝」位'
      const profileJson = JSON.stringify(bundle.natalProfileV4);
      expect(profileJson).not.toContain('敷衍敷衍');
      expect(profileJson).not.toContain('定投');
      expect(profileJson).not.toMatch(/「(?:死|病|绝|墓)」位/);
    }

    // 6b. Hangzhou 1978 fire-dry chart in 2026 丙午年 戊戌月: 午戌半合火局 must be tension & cite 戊戌 (not 癸亥 DaYun)
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
    const l1 = computePhysicalAstroPayload(hz.input);
    const l2 = computeMetaphysicsFusionPayload(l1, '2026-10-15T04:00:00.000Z');
    const eventBaZi = computeBaZiAndQuantification(l1, '2026-10-15T04:00:00.000Z').bazi;
    const activeDayun =
      eventBaZi.currentTimeline.currentDayunIndex === null
        ? null
        : (eventBaZi.dayun.cycles.find((c) => c.index === eventBaZi.currentTimeline.currentDayunIndex) ?? null);
    const dyn = computeBaZiPeriodDynamics(eventBaZi, l2.balanceNeed, {
      activeDayun,
      liunian: eventBaZi.currentTimeline.liunian,
      liuyue: eventBaZi.currentTimeline.liuyue,
    });
    const fireHalf = dyn.interactions.find((h) => h.kind === 'branch_triple' && h.label.includes('火局'));
    expect(fireHalf).toBeDefined();
    expect(fireHalf!.tone).toBe('tension');
    expect(fireHalf!.sourceLabel).toContain('戊戌');
    expect(fireHalf!.sourceLabel).not.toContain('癸亥');
    expect(dyn.classicalRef).toContain('《子平真诠》');
    expect(dyn.classicalRef).not.toContain('《子平真栓》');
    expect(dyn.flowNarrative).not.toMatch(/「(?:死|病|绝|墓)」位/);
  });

  it('7. fixes XuanKong non-SuiPo quiet label, center palace phrasing, 5-Yellow Kua guard, NaN resilience & natal echo priority', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const bjL1 = computePhysicalAstroPayload(bj.input);
    const bjL2 = computeMetaphysicsFusionPayload(bjL1, '2026-09-20T04:00:00.000Z');
    const bjEventBaZi = computeBaZiAndQuantification(bjL1, '2026-09-20T04:00:00.000Z').bazi;
    const xkSep = computeXuanKongOverlay(bjEventBaZi, bjL2.balanceNeed, bj.input);
    const swQuiet = xkSep.quietPalaces.find((q) => q.directionCn === '西南');
    if (swQuiet) {
      expect(swQuiet.reason).not.toBe('岁破静守');
    }
    const center = xkSep.palaces.find((p) => p.palaceNumber === 5)!;
    expect(center.symbolicNote).not.toContain('中宫（中宫）');

    // Hangzhou 1978 on 2026-04-15: 东南 has annual 9 + monthly 5 (quiet_buffer) -> must NOT emit positive 九紫照命卦 vote
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
    const hzL1 = computePhysicalAstroPayload(hz.input);
    const hzL2 = computeMetaphysicsFusionPayload(hzL1, '2026-04-15T04:00:00.000Z');
    const hzEvent = computeBaZiAndQuantification(hzL1, '2026-04-15T04:00:00.000Z').bazi;
    const hzXk = computeXuanKongOverlay(hzEvent, hzL2.balanceNeed, hz.input);
    const hzZw = computeZiWeiChart(hzL1.time, 2);
    const hzDyn = computeBaZiPeriodDynamics(hzEvent, hzL2.balanceNeed, {
      activeDayun:
        hzEvent.currentTimeline.currentDayunIndex === null
          ? null
          : (hzEvent.dayun.cycles.find((c) => c.index === hzEvent.currentTimeline.currentDayunIndex) ?? null),
      liunian: hzEvent.currentTimeline.liunian,
      liuyue: hzEvent.currentTimeline.liuyue,
    });
    const dummyRhythm = computeRhythmTimelineV3(hzL1, hzL2, '2026-04-15T04:00:00.000Z');
    const probeApr = evaluateDayV3(hzL1, hzL2, dummyRhythm, '2026-04-15T04:00:00.000Z');
    const votes = extractDisciplineVotesV4({
      baziDynamics: hzDyn,
      ziweiOverlay: probeApr.synthesisV35!.ziweiOverlay,
      westernOverlay: probeApr.synthesisV35!.westernOverlay,
      westernDynamics: 'flow',
      xuankongOverlay: hzXk,
      baguaPrimary: probeApr.baguaPrimary,
      easternStance: 'neutral',
    });
    expect(votes.some((v) => v.badgeText === '玄空·九紫照命卦(东南)')).toBe(false);
    expect(hzZw.bureauNumber).toBeGreaterThan(0);

    // NaN strength vote must be rejected cleanly, and 2-natal echo must outrank 1-natal+2-public echo
    const testVotes: ConvergenceVoteV4[] = [
      {
        channel: 'astro',
        channelCn: '西方占星',
        traditionAxis: 'west_astro',
        domain: 'career',
        polarity: 'catalytic_flow',
        strength: Number.NaN,
        weight: 1,
        badgeText: '坏数据',
        evidenceBrief: '坏数据',
      },
      // 1-natal + 2-public (3 channels, 1 natal) on space_mobility
      {
        channel: 'bazi',
        channelCn: '八字十神',
        traditionAxis: 'east_destiny',
        domain: 'space_mobility',
        polarity: 'catalytic_flow',
        strength: 0.75,
        weight: 1,
        badgeText: '八字·驿马',
        evidenceBrief: '驿马动',
      },
      {
        channel: 'xuankong',
        channelCn: '玄空飞星',
        traditionAxis: 'east_spacetime',
        domain: 'space_mobility',
        polarity: 'catalytic_flow',
        strength: 0.8,
        weight: 1,
        badgeText: '玄空·东南宜专注',
        evidenceBrief: '东南宜专注',
      },
      {
        channel: 'bagua',
        channelCn: '易学八卦',
        traditionAxis: 'east_spacetime',
        domain: 'space_mobility',
        polarity: 'catalytic_flow',
        strength: 0.72,
        weight: 0.7,
        badgeText: '巽卦',
        evidenceBrief: '巽卦',
      },
      // 2-natal East-West echo (astro + ziwei) on relationships
      {
        channel: 'astro',
        channelCn: '西方占星',
        traditionAxis: 'west_astro',
        domain: 'relationships',
        polarity: 'catalytic_flow',
        strength: 0.85,
        weight: 1,
        badgeText: '星盘·金星入7宫',
        evidenceBrief: '金星入7宫',
      },
      {
        channel: 'ziwei',
        channelCn: '紫微斗数',
        traditionAxis: 'east_destiny',
        domain: 'relationships',
        polarity: 'catalytic_flow',
        strength: 0.82,
        weight: 1,
        badgeText: '紫微·化禄入夫妻',
        evidenceBrief: '化禄入夫妻',
      },
    ];
    const conv = computeMultiDisciplineConvergence(testVotes, '测试日主');
    for (const s of Object.values(conv.domainScores)) {
      expect(Number.isFinite(s)).toBe(true);
    }
    expect(conv.overlapClusters![0]!.domain).toBe('relationships');
    expect(conv.overlapClusters![0]!.natalChannelCount).toBe(2);
  });
});

describe('V4.3 Multi-Reviewer Audit Regression Suite (Frontend Pickers, Option A, Quiet Days & ARIA)', () => {
  it('8. roundtrips ALL 259 cities including Singapore (sg-singapore) and clamps leap/century dates accurately', () => {
    const failures: string[] = [];
    for (const city of CITY_CATALOG) {
      const display = formatCityDisplayName(city);
      const resolved = resolveCityByName(display);
      if (resolved?.id !== city.id) {
        failures.push(`${city.id} ("${display}" -> ${resolved?.id ?? 'null'})`);
      }
    }
    expect(failures).toEqual([]);

    expect(getDaysInMonth(1900, 2)).toBe(28);
    expect(getDaysInMonth(2000, 2)).toBe(29);
    expect(getDaysInMonth(2100, 2)).toBe(28);
    expect(getDaysInMonth(2024, 2)).toBe(29);
    expect(getDaysInMonth(2023, 4)).toBe(30);

    const leapInput: BirthInput = {
      ...BIRTH_PRESETS[0]!.input,
      year: 2024,
      month: 2,
      day: 29,
    };
    expect(applyBirthDateFieldChange(leapInput, 'year', 2023).day).toBe(28);
    const mar31: BirthInput = { ...leapInput, month: 3, day: 31 };
    expect(applyBirthDateFieldChange(mar31, 'month', 4).day).toBe(30);
  });

  it('9. renders Act 3 Option A with collapsed-by-default 5 raw proof panels, exercises all 5 expanded panels + dispersed focus + quiet-day pager', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const defaultMarkup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: bundle.rhythmV3,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );

    // Option A: raw panels collapsed by default, summary panorama inside energy-block, old V4.1 consensus panel gone
    expect(defaultMarkup).not.toContain('rhythm-disc-panel');
    expect(defaultMarkup).not.toContain('rhythm-luoshu-grid');
    expect(defaultMarkup).not.toContain('rhythm-consensus-panel');
    expect(defaultMarkup).toContain('rhythm-summary-panorama');
    expect(defaultMarkup).toContain('aria-expanded="false"');

    // Exercise all 5 expanded panels in DisciplineProofStrip + valid ARIA (no orphan gridcell without row)
    const sampleSyn = bundle.rhythmV3.windows[0]!.synthesisV35!;
    const tabs = ['bazi', 'ziwei', 'astro', 'xuankong', 'bagua'] as const;
    for (const tab of tabs) {
      const panelHtml = renderToStaticMarkup(
        createElement(DisciplineProofStrip, {
          synthesis: sampleSyn,
          ziweiChart: bundle.rhythmV3.ziweiChart,
          activeTab: tab,
          onToggleTab: () => {},
        }),
      );
      expect(panelHtml).toContain('rhythm-disc-panel');
      expect(panelHtml).not.toMatch(NONFINITE_RE);
      if (tab === 'xuankong') {
        expect(panelHtml).toContain('rhythm-luoshu-grid');
        expect(panelHtml).not.toContain('role="gridcell"');
      }
    }

    // Undefined xuankongOverlay must not render a dead empty panel or xuankong pill
    const noXkHtml = renderToStaticMarkup(
      createElement(DisciplineProofStrip, {
        synthesis: { ...sampleSyn, xuankongOverlay: undefined },
        activeTab: 'xuankong',
        onToggleTab: () => {},
      }),
    );
    expect(noXkHtml).not.toContain('rhythm-luoshu-grid');
    expect(noXkHtml).not.toContain('disc-btn-xuankong');

    // Dispersed UnifiedFocusStrip mode
    const dispersedHtml = renderToStaticMarkup(
      createElement(UnifiedFocusStrip, {
        synthesis: {
          ...sampleSyn,
          convergence: {
            ...sampleSyn.convergence!,
            hasHighConvergence: false,
            primaryFocus: null,
            overlapClusters: [],
          },
        },
        onJumpToDiscipline: () => {},
      }),
    );
    expect(dispersedHtml).toContain('多脉分散运行期');

    // Real quiet day (including after final highlight window) still renders bottom pager
    const quietAfterLastIdx = bundle.rhythmV3.dailyIntensityCurve.findIndex(
      (pt, i) => pt.windowId === null && i > bundle.rhythmV3.defaultFocusDayIndex,
    );
    const lastQuietIdx = [...bundle.rhythmV3.dailyIntensityCurve]
      .map((pt, i) => ({ pt, i }))
      .reverse()
      .find((x) => x.pt.windowId === null)?.i ?? 0;

    for (const qIdx of [quietAfterLastIdx, lastQuietIdx]) {
      if (qIdx < 0) continue;
      const quietHtml = renderToStaticMarkup(
        createElement(RhythmTimelineSection, {
          snapshot: bundle.snapshot,
          rhythm: { ...bundle.rhythmV3, defaultFocusDayIndex: qIdx },
          referenceUtcIso: bundle.referenceUtcIso,
          transitMode: bundle.transitMode,
          onChangeReferenceDate: () => {},
          onChangeTransitMode: () => {},
        }),
      );
      expect(quietHtml).toContain('平稳蓄能日');
      expect(quietHtml).toContain('rhythm-window-pager');
      expect(quietHtml).not.toMatch(NONFINITE_RE);
    }
  });

  it('10. renders valid BirthInputForm semantics (manual geo placeholder, no button inside label, radiogroup role=radio) & Southern/Tropical/Polar Act 2+3 SSR', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const manualInput: BirthInput = {
      ...bj.input,
      latitude: 31.1234,
      longitude: 121.5678,
      locationName: '自定义观测点',
    };
    const manualBundle = computeCosmosClientBundle(manualInput, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const formHtml = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: manualInput,
        activePresetId: null,
        layer1: manualBundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );

    expect(formHtml).toContain('自定义坐标 / 手动输入');
    expect(formHtml).not.toMatch(/<label[^>]*>(?:(?!<\/label>)[\s\S])*?<button/);
    expect(formHtml).toContain('role="radio"');
    expect(formHtml).toContain('aria-checked=');

    // Southern, Tropical (pre-Lichun), and Polar presets render cleanly in both Act 2 & Act 3
    for (const id of ['sydney-2001-southern', 'darwin-2000-tropical', 'tromso-2024-polar']) {
      const preset = BIRTH_PRESETS.find((p) => p.id === id)!;
      const b = computeCosmosClientBundle(preset.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      const act2 = renderToStaticMarkup(
        createElement(LifeFireSection, {
          snapshot: b.snapshot,
          lifeFire: b.lifeFireV3,
          natalProfile: b.natalProfileV4,
          currentFieldPercentages: b.currentFieldPercentages,
        }),
      );
      expect(act2).toContain('本命基本盘');
      expect(act2).toContain('aria-expanded="false"');
      expect(act2).not.toContain('natal-dim-advice-box');
      expect(act2).not.toMatch(NONFINITE_RE);

      const act3 = renderToStaticMarkup(
        createElement(RhythmTimelineSection, {
          snapshot: b.snapshot,
          rhythm: b.rhythmV3,
          referenceUtcIso: b.referenceUtcIso,
          transitMode: b.transitMode,
          onChangeReferenceDate: () => {},
          onChangeTransitMode: () => {},
        }),
      );
      expect(act3).toContain('rhythm-focus-strip');
      expect(act3).not.toMatch(NONFINITE_RE);
    }

    // Confirm natalProfileEngine NaN hardening via direct check (no NaN scores)
    const bjBundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const prof = computePersonalNatalProfileV4(
      bjBundle.snapshot.layer1,
      bjBundle.snapshot.layer2,
      bjBundle.rhythmV3.ziweiChart,
    );
    expect(prof.dimensions.every((d) => Number.isFinite(d.score))).toBe(true);
  });
});
