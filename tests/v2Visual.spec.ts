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
});
