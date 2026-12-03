import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { BirthInputForm } from '../src/components/BirthInputForm/BirthInputForm';
import { CosmosCompass } from '../src/components/Compass/CosmosCompass';
import { CosmologyPanel } from '../src/components/CosmologyPanel/CosmologyPanel';
import { ResonanceRadarSection } from '../src/components/ResonanceRadar/ResonanceRadarSection';
import { DualTrackTimeline } from '../src/components/Timeline/DualTrackTimeline';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';

const BEIJING_1988_PRESET = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const REF_2026 = '2026-12-03T00:00:00.000Z';

const FORBIDDEN_CODE_JARGON = [
  'setSect',
  'wuXingAssigned',
  'PhysicalAstroPayload',
  'MetaphysicsFusionPayload',
  'PersonalCosmologyPayload',
  'SSOT V1',
  'SSOT v1',
  'SCHEMA V1',
  'SCHEMA v1',
  '(SR)',
  '(SD)',
];

const NONFINITE_ATTR_RE = /(?:d|x|y|cx|cy|points|width|height)="[^"]*\b(?:NaN|Infinity|undefined)\b/;

describe('V2 Visual Redesign & Bugfix TDD Suite', () => {
  it('1. fixes DaYun index off-by-one bug so hero title, timeline track, and active card all match 乙卯 2021–2030', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const { bazi } = bundle.snapshot.layer2;
    const expectedActive = bazi.dayun.cycles.find(
      (c) => c.index === bazi.currentTimeline.currentDayunIndex,
    );
    expect(expectedActive).toBeDefined();
    expect(expectedActive?.ganZhi).toBe('乙卯');
    expect(expectedActive?.startYear).toBe(2021);
    expect(expectedActive?.endYear).toBe(2030);

    const markup = renderToStaticMarkup(
      createElement(DualTrackTimeline, {
        snapshot: bundle.snapshot,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );

    // Hero / summary and active track must show 乙卯 (2021–2030), NEVER off-by-one 甲寅 (2031–2040)
    expect(markup).toContain('乙卯');
    expect(markup).toContain('2021–2030');
    expect(markup).not.toMatch(/当前十年大运[：:]\s*甲寅/);
    expect(markup).not.toMatch(/大运[：:]\s*甲寅（2031–2040）/);
  });

  it('2. eliminates raw engineering/code jargon across all default visible UI views', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const allMarkup = renderToStaticMarkup(
      createElement(
        Fragment,
        null,
        createElement(App),
        createElement(BirthInputForm, {
          value: BEIJING_1988_PRESET.input,
          activePresetId: BEIJING_1988_PRESET.id,
          layer1: bundle.snapshot.layer1,
          errorMessage: null,
          onApply: () => {},
        }),
        createElement(CosmosCompass, { snapshot: bundle.snapshot }),
        createElement(ResonanceRadarSection, {
          snapshot: bundle.snapshot,
          currentFieldPercentages: bundle.currentFieldPercentages,
        }),
        createElement(DualTrackTimeline, {
          snapshot: bundle.snapshot,
          referenceUtcIso: bundle.referenceUtcIso,
          transitMode: bundle.transitMode,
          onChangeReferenceDate: () => {},
          onChangeTransitMode: () => {},
        }),
        createElement(CosmologyPanel, { layer3: bundle.snapshot.layer3 }),
      ),
    );

    for (const jargon of FORBIDDEN_CODE_JARGON) {
      expect(allMarkup, `UI leaked forbidden jargon: ${jargon}`).not.toContain(jargon);
    }
  });

  it('3. auto-resolves Chinese city input (辽宁省沈阳市) into exact coordinates and timezone', async () => {
    const { resolveBirthLocationInput } = await import(
      '../src/components/BirthInputForm/cityLookup'
    );
    const baseInput = { ...BEIJING_1988_PRESET.input };
    const resolved = resolveBirthLocationInput(baseInput, '辽宁省沈阳市');

    expect(resolved.matchedCity).not.toBeNull();
    expect(resolved.matchedCity?.nameCn).toBe('沈阳');
    expect(resolved.nextInput.latitude).toBeCloseTo(41.8057, 4);
    expect(resolved.nextInput.longitude).toBeCloseTo(123.4315, 4);
    expect(resolved.nextInput.ianaTimezoneOverride).toBe('Asia/Shanghai');
    expect(resolved.matchHint).toContain('辽宁省');
    expect(resolved.matchHint).toContain('沈阳');

    const sydneyResolved = resolveBirthLocationInput(baseInput, '悉尼');
    expect(sydneyResolved.matchedCity?.nameCn).toBe('悉尼');
    expect(sydneyResolved.nextInput.latitude).toBeCloseTo(-33.8688, 4);
    expect(sydneyResolved.nextInput.ianaTimezoneOverride).toBe('Australia/Sydney');
  });

  it('4. renders SingleAxisTimeline probe, HistoricalEpochPanel, and V2 CosmologyPanel with source tags and zero NaN', async () => {
    const [{ SingleAxisTimeline }, { HistoricalEpochPanel }] = await Promise.all([
      import('../src/components/Timeline/SingleAxisTimeline'),
      import('../src/components/Timeline/HistoricalEpochPanel'),
    ]);
    const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const singleAxisMarkup = renderToStaticMarkup(
      createElement(SingleAxisTimeline, {
        snapshot: bundle.snapshot,
        probeUtcIso: REF_2026,
        onChangeProbeUtcIso: () => {},
      }),
    );

    expect(singleAxisMarkup).toContain('乙卯');
    expect(singleAxisMarkup).toContain('丙午');
    expect(singleAxisMarkup).toContain('swimlane-station-band');
    expect(singleAxisMarkup).toContain('人');
    expect(singleAxisMarkup).toContain('事');
    expect(singleAxisMarkup).toContain('物');
    expect(singleAxisMarkup).toContain('[物理观测]');
    expect(singleAxisMarkup).toContain('[符号隐喻]');
    expect(singleAxisMarkup).toContain('[行动参考]');
    expect(singleAxisMarkup).not.toMatch(NONFINITE_ATTR_RE);

    const historicalMarkup = renderToStaticMarkup(
      createElement(HistoricalEpochPanel, {
        layer1: bundle.snapshot.layer1,
        layer2: bundle.snapshot.layer2,
      }),
    );

    expect(historicalMarkup).toContain('离火');
    expect(historicalMarkup).toContain('风象');
    expect(historicalMarkup).toContain('周易');
    expect(historicalMarkup).toContain('[符号隐喻]');
    expect(historicalMarkup).not.toContain('wuXingAssigned');

    const cosmologyMarkup = renderToStaticMarkup(
      createElement(CosmologyPanel, { layer3: bundle.snapshot.layer3 }),
    );

    expect(cosmologyMarkup).toContain('个人宇宙观节奏建议面板');
    expect(cosmologyMarkup).toContain('[物理观测]');
    expect(cosmologyMarkup).toContain('[符号隐喻]');
    expect(cosmologyMarkup).toContain('[行动参考]');
    const featuredCount = bundle.snapshot.layer3?.synthesisV2?.featuredWindows.length ?? 0;
    expect(featuredCount).toBeGreaterThanOrEqual(3);
    expect(featuredCount).toBeLessThanOrEqual(5);
    expect(cosmologyMarkup).toContain(
      bundle.snapshot.layer3!.synthesisV2!.closingReflection.headline,
    );
    expect(cosmologyMarkup).toContain(
      bundle.snapshot.layer3!.synthesisV2!.closingReflection.reflectionPrompts[0]!,
    );
    expect(cosmologyMarkup).not.toMatch(NONFINITE_ATTR_RE);
  });

  it('5. exposes 3-state perspective switcher in CosmosCompass including 3D Armillary Sphere tab', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const compassMarkup = renderToStaticMarkup(
      createElement(CosmosCompass, { snapshot: bundle.snapshot }),
    );

    expect(compassMarkup).toContain('2D 精密浑天盘');
    expect(compassMarkup).toContain('3D 立体浑天仪');
    expect(compassMarkup).toContain('太阳系日心视角');
    // Defaults to 2D on SSR for 100% V1 visual compatibility
    expect(compassMarkup).toContain('五层同心浑天八卦罗盘');
    expect(compassMarkup).not.toMatch(NONFINITE_ATTR_RE);
  });

  it('6. degrades Armillary3DCanvas gracefully to 2.5D fallback in non-WebGL environments with 3 camera presets', async () => {
    const { Armillary3DCanvas } = await import(
      '../src/components/Compass/Armillary3DCanvas'
    );
    const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const markup3d = renderToStaticMarkup(
      createElement(Armillary3DCanvas, {
        ephemeris: bundle.snapshot.layer1,
        wheelAlignment: bundle.snapshot.layer2.wheelAlignment,
        showLocalSpace: true,
        selectedBody: 'Sun',
        onSelectBody: () => {},
      }),
    );

    expect(markup3d).toContain('45° 浑天透视');
    expect(markup3d).toContain('顶视星图');
    expect(markup3d).toContain('地平视角');
    expect(markup3d).toContain('2.5D 空间透视预览');
    expect(markup3d).not.toMatch(NONFINITE_ATTR_RE);
  });

  it('7. keeps advanced calendar calibration collapsed by default and highlights late-Zi boundary gently', () => {
    const lateZiPreset = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1996-late-zi')!;
    const normalBundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
    });
    const lateZiBundle = computeCosmosClientBundle(lateZiPreset.input, {
      referenceUtcIso: REF_2026,
    });

    const normalForm = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: BEIJING_1988_PRESET.input,
        activePresetId: BEIJING_1988_PRESET.id,
        layer1: normalBundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );
    expect(normalForm).toContain('高级历法校准');
    expect(normalForm).not.toContain('早晚子时习惯（仅影响 23:00–24:00 出生）');
    expect(normalForm).not.toContain('晚子时区间');

    const lateZiForm = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: lateZiPreset.input,
        activePresetId: lateZiPreset.id,
        layer1: lateZiBundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );
    expect(lateZiForm).toContain('23:00–24:00 晚子时区间');
    expect(lateZiForm).not.toContain('setSect');
  });

  it('8. renders GlossaryTerm plain-Chinese annotations cleanly', async () => {
    const { GlossaryTerm } = await import('../src/components/Timeline/GlossaryTerm');
    const markup = renderToStaticMarkup(
      createElement(GlossaryTerm, { termKey: 'dayun', children: '十年大运' }),
    );
    expect(markup).toContain('十年大运');
    expect(markup).toContain('每十年轮换一次');
  });

  it('9. V2-01 preserves explicit manual coordinates and IANA override on submit even when locationName matches a city', async () => {
    const { resolveBirthLocationInput, prepareBirthInputForSubmit } = await import(
      '../src/components/BirthInputForm/cityLookup'
    );
    const shenyang = resolveBirthLocationInput(
      BEIJING_1988_PRESET.input,
      '辽宁省沈阳市',
    ).nextInput;

    const manuallyEdited = {
      ...shenyang,
      latitude: 41.9,
      longitude: 123.5,
      ianaTimezoneOverride: 'Asia/Tokyo',
    };

    const submitted = prepareBirthInputForSubmit(manuallyEdited, {
      hasManualGeoOverride: true,
      locationTextDirty: false,
    });
    expect(submitted.nextInput.latitude).toBe(41.9);
    expect(submitted.nextInput.longitude).toBe(123.5);
    expect(submitted.nextInput.ianaTimezoneOverride).toBe('Asia/Tokyo');

    // Unknown location surfaces explicit warning instead of silently using stale coordinates
    const unknownForm = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: { ...BEIJING_1988_PRESET.input, locationName: '不存在新城' },
        activePresetId: null,
        layer1: computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
          referenceUtcIso: REF_2026,
        }).snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );
    expect(unknownForm).toContain('未在离线城市库中精确匹配到该地点');
  });

  it('10. V2-03 syncs expanded DaYun hero and active cycle card across pre-luck, mid-luck, and post-final-cycle (2095)', () => {
    const renderExpandedTimeline = (referenceUtcIso: string) => {
      const bundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
        referenceUtcIso,
        transitMode: 'reference_year',
      });
      return renderToStaticMarkup(createElement(DualTrackTimeline, {
        snapshot: bundle.snapshot,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        defaultShowFullDetails: true,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }));
    };

    const activeCards = (markup: string) =>
      Array.from(markup.matchAll(/<div class="dayun-cycle-card active">(.*?)<\/div>/gs),
        ([, card]) => card);

    const preLuckExpanded = renderExpandedTimeline('1991-04-24T00:00:00.000Z');
    expect(preLuckExpanded).toContain('起运前阶段');
    expect(activeCards(preLuckExpanded)).toEqual([]);

    const midExpanded = renderExpandedTimeline(REF_2026);
    expect(midExpanded).toMatch(/当前十年大运[：:]\s*乙卯/);
    expect(midExpanded).toMatch(/dayun-cycle-card active[^>]*>[\s\S]*?乙卯[\s\S]*?2021–2030/);
    const midActive = activeCards(midExpanded);
    expect(midActive).toHaveLength(1);
    expect(midActive[0]).toContain('乙卯');
    expect(midActive[0]).toContain('2021–2030');

    const lateExpanded = renderExpandedTimeline('2095-07-01T00:00:00.000Z');
    expect(lateExpanded.match(/class="dayun-cycle-card ?(?:active)?"/g)).toHaveLength(10);
    expect(lateExpanded).toMatch(/当前十年大运[：:]\s*己酉/);
    expect(lateExpanded).toMatch(/dayun-cycle-card active[^>]*>[\s\S]*?己酉[\s\S]*?2081–2090/);
    const lateActive = activeCards(lateExpanded);
    expect(lateActive).toHaveLength(1);
    expect(lateActive[0]).toContain('己酉');
    expect(lateActive[0]).toContain('2081–2090');
  });

  it('11. V2-06 removes visible Layer 1/2/3 engineering labels while preserving V1 table boundary contract', () => {
    const appMarkup = renderToStaticMarkup(createElement(App));
    const visibleText = appMarkup.replace(/<[^>]*>/g, ' ');
    expect(visibleText.match(/\bLayer\s+[123]\b/gi)).toBeNull();
  });

  it('12. V2-08 displays proximity source tags on East/West/People/Work/Resources blocks and explains empty birth_year window cleanly', () => {
    const refBundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const markup = renderToStaticMarkup(
      createElement(CosmologyPanel, { layer3: refBundle.snapshot.layer3 }),
    );
    expect(markup).toMatch(/东方岁运脉络[\s\S]{0,120}\[符号隐喻\]/);
    expect(markup).toMatch(/西方行运脉络[\s\S]{0,120}\[符号隐喻\]/);
    expect(markup).toMatch(/人 · 关系沟通[\s\S]{0,120}\[行动参考\]/);
    expect(markup).toMatch(/事 · 节奏推进[\s\S]{0,120}\[行动参考\]/);
    expect(markup).toMatch(/物 · 精力与资源[\s\S]{0,120}\[行动参考\]/);

    // Birth-year historical mode renders real first-year curated windows with proximity tags
    const birthYearBundle = computeCosmosClientBundle(BEIJING_1988_PRESET.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    expect(birthYearBundle.snapshot.layer3?.synthesisV2?.featuredWindows.length).toBeGreaterThanOrEqual(3);
    const birthYearPopulatedMarkup = renderToStaticMarkup(
      createElement(CosmologyPanel, {
        layer3: birthYearBundle.snapshot.layer3,
        transitMode: 'birth_year',
      }),
    );
    expect(birthYearPopulatedMarkup).toContain('二 · 出生后首年核心共振窗口');
    expect(birthYearPopulatedMarkup).toMatch(/东方岁运脉络[\s\S]{0,120}\[符号隐喻\]/);
    expect(birthYearPopulatedMarkup).toMatch(/人 · 关系沟通[\s\S]{0,120}\[行动参考\]/);

    // Explicit empty featuredWindows snapshot exercises the calm fallback explanation branch
    const emptyLayer3 = birthYearBundle.snapshot.layer3?.synthesisV2
      ? {
          ...birthYearBundle.snapshot.layer3,
          synthesisV2: {
            ...birthYearBundle.snapshot.layer3.synthesisV2,
            featuredWindows: [],
          },
        }
      : birthYearBundle.snapshot.layer3;
    const birthYearMarkup = renderToStaticMarkup(
      createElement(CosmologyPanel, {
        layer3: emptyLayer3,
        transitMode: 'birth_year',
      }),
    );
    expect(birthYearMarkup).toContain('核心共振窗口');
    expect(birthYearMarkup).toContain('观测日起未来一年');
  });

  it('13. V2-02 prevents direct Enter from accepting fuzzy suggestion on conflicting province-city while allowing explicit Arrow selection and exact match', async () => {
    const {
      INITIAL_SUGGESTION_INDEX,
      stepSuggestionIndex,
      resolveLocationEnterAction,
      queryCitySuggestions,
      prepareBirthInputForSubmit,
    } = await import('../src/components/BirthInputForm/cityLookup');

    expect(INITIAL_SUGGESTION_INDEX).toBe(-1);

    // ArrowDown moves from -1 -> 0; ArrowUp from -1 wraps to last item
    expect(stepSuggestionIndex(-1, 'down', 3)).toBe(0);
    expect(stepSuggestionIndex(0, 'down', 3)).toBe(1);
    expect(stepSuggestionIndex(-1, 'up', 3)).toBe(2);

    // Case A: Conflicting province-city "辽宁省长春市" + direct Enter (highlightedIndex = -1)
    // MUST NOT adopt fuzzy suggestions[0] (Jilin Changchun); must fall through to form submit keeping Beijing coords
    const conflictDraft = { ...BEIJING_1988_PRESET.input, locationName: '辽宁省长春市' };
    const conflictSuggestions = queryCitySuggestions('辽宁省长春市', 8);
    expect(conflictSuggestions.length).toBeGreaterThan(0);

    const directConflict = resolveLocationEnterAction({
      draft: conflictDraft,
      suggestions: conflictSuggestions,
      highlightedIndex: -1,
      showSuggestions: true,
      hasManualGeoOverride: false,
    });
    expect(directConflict.kind).toBe('submit_form');
    const submittedConflict = prepareBirthInputForSubmit(conflictDraft, {
      hasManualGeoOverride: false,
      locationTextDirty: true,
    });
    expect(submittedConflict.nextInput.latitude).toBeCloseTo(39.9042, 4);
    expect(submittedConflict.nextInput.longitude).toBeCloseTo(116.4074, 4);
    expect(submittedConflict.unmatchedLocation).toBe(true);

    // Case B: Conflicting province-city + explicit ArrowDown selection (highlightedIndex = 0) + Enter
    // MUST honor the user's explicit dropdown selection
    const explicitSelect = resolveLocationEnterAction({
      draft: conflictDraft,
      suggestions: conflictSuggestions,
      highlightedIndex: 0,
      showSuggestions: true,
      hasManualGeoOverride: false,
    });
    expect(explicitSelect.kind).toBe('select_suggestion');
    if (explicitSelect.kind === 'select_suggestion') {
      expect(explicitSelect.city.nameCn).toBe('长春');
      expect(explicitSelect.city.provinceCn).toBe('吉林省');
    }

    // Case C: Valid exact match "辽宁省沈阳市" + direct Enter (highlightedIndex = -1)
    // MUST auto-resolve Shenyang (41.8057, 123.4315)
    const shenyangDraft = { ...BEIJING_1988_PRESET.input, locationName: '辽宁省沈阳市' };
    const shenyangSuggestions = queryCitySuggestions('辽宁省沈阳市', 8);
    const directShenyang = resolveLocationEnterAction({
      draft: shenyangDraft,
      suggestions: shenyangSuggestions,
      highlightedIndex: -1,
      showSuggestions: true,
      hasManualGeoOverride: false,
    });
    expect(directShenyang.kind).toBe('resolve_exact');
    if (directShenyang.kind === 'resolve_exact') {
      expect(directShenyang.city.nameCn).toBe('沈阳');
      expect(directShenyang.city.latitude).toBeCloseTo(41.8057, 4);
      expect(directShenyang.city.longitude).toBeCloseTo(123.4315, 4);
    }
  });
});
