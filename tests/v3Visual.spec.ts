import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { SolarSystem3DCanvas } from '../src/components/Compass/SolarSystem3DCanvas';
import { SolarSystem3DStage } from '../src/components/Compass/SolarSystem3DStage';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';

const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const HANGZHOU_1978 = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
const SYDNEY_2001 = BIRTH_PRESETS.find((p) => p.id === 'sydney-2001-southern')!;
const TROMSO_2024 = BIRTH_PRESETS.find((p) => p.id === 'tromso-2024-polar')!;
const REF_2026 = '2026-12-03T00:00:00.000Z';
const NONFINITE_RE = /(?:d|x|y|cx|cy|points|width|height)="[^"]*\b(?:NaN|Infinity|undefined)\b/;

describe('V3 Visual Redesign TDD Suite', () => {
  it('Act 1: SolarSystem3DStage defaults to 3D heliocentric solar system with geocentric toggle, 1-line era badge, and zero 2D charts', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const markup = renderToStaticMarkup(
      createElement(SolarSystem3DStage, { snapshot: bundle.snapshot }),
    );

    expect(markup).toContain('data-perspective="heliocentric3d"');
    expect(markup).toContain('3D 太阳系');
    expect(markup).not.toContain('3D 地球出生天穹');
    expect(markup).toContain('查看全部星体精确星历');
    expect(markup).toContain('[物理观测]');
    expect(markup).toContain('[符号隐喻]');
    // Era lightweight badge (replaces heavy standalone HistoricalEpochPanel)
    expect(markup).toMatch(/离火|九运/);
    // Must not render removed 2D views
    expect(markup).not.toContain('五层同心浑天八卦罗盘');
    expect(markup).not.toContain('太阳系上帝视角日心坐标星轨图');
    expect(markup).not.toContain('UTC 1988-07-15');
    expect(markup).not.toContain('太阳 · 太阳');
    expect(markup).not.toMatch(NONFINITE_RE);
  });

  it('Act 1: SolarSystem3DCanvas renders SSR/non-WebGL safely with mobile scroll-safe toggle for Southern & Polar cases', () => {
    for (const preset of [SYDNEY_2001, TROMSO_2024]) {
      const bundle = computeCosmosClientBundle(preset.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      const markup = renderToStaticMarkup(
        createElement(SolarSystem3DCanvas, {
          ephemeris: bundle.snapshot.layer1,
          wheelAlignment: bundle.snapshot.layer2.wheelAlignment,
          selectedBody: 'Sun',
          onSelectBody: () => {},
        }),
      );
      expect(markup).toContain('开启拖拽旋转');
      expect(markup).toContain('45° 太阳系全景');
      expect(markup).not.toMatch(NONFINITE_RE);
    }
  });

  it('Act 2: LifeFireSection renders pure 4D aurora silk canvas with unique fingerprint, mobile toggle, 5-element bars, and collapsed details drawer', () => {
    const bjBundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const hzBundle = computeCosmosClientBundle(HANGZHOU_1978.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const bjMarkup = renderToStaticMarkup(
      createElement(LifeFireSection, {
        snapshot: bjBundle.snapshot,
        lifeFire: bjBundle.lifeFireV3,
        currentFieldPercentages: bjBundle.currentFieldPercentages,
      }),
    );

    expect(bjMarkup).toContain(`data-fingerprint="${bjBundle.lifeFireV3.fingerprintCode}"`);
    expect(bjMarkup).toContain(bjBundle.lifeFireV3.title);
    expect(bjMarkup).toContain('[符号隐喻]');
    expect(bjMarkup).toContain('开启拖拽旋转');
    expect(bjMarkup).toContain('查看四柱八字、五行量化与星体共振明细');
    // Must keep zero cube wireframe UI or static pentagram title in default collapsed state
    expect(bjMarkup).not.toContain('超立方晶格');
    expect(bjMarkup).not.toContain('五芒星五行相生相克双层雷达');
    expect(bjMarkup).not.toMatch(NONFINITE_RE);

    const hzMarkup = renderToStaticMarkup(
      createElement(LifeFireSection, {
        snapshot: hzBundle.snapshot,
        lifeFire: hzBundle.lifeFireV3,
        currentFieldPercentages: hzBundle.currentFieldPercentages,
      }),
    );
    expect(hzMarkup).toContain(`data-fingerprint="${hzBundle.lifeFireV3.fingerprintCode}"`);
    expect(hzBundle.lifeFireV3.fingerprintCode).not.toBe(bjBundle.lifeFireV3.fingerprintCode);
    expect(hzMarkup).not.toMatch(/补木|增加木|缺木/);
  });

  it('Act 3: RhythmTimelineSection defaults to annual peak Style A card with multi-day spans, collapsed evidence, empty-window fallback, and 1:1 DaYun sync', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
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

    expect(markup).toContain('全年最强');
    expect(markup).toContain('此时空你的八字与星象如何运转');
    expect(markup).toContain('八字十神');
    expect(markup).toContain('紫微四化');
    expect(markup).toContain('星盘落宫');
    expect(markup).toContain('玄空飞星');
    expect(markup).toContain('五行八卦');
    expect(markup).toContain('玄空方位');
    expect(markup).toContain('九宫微图');
    expect(markup).toContain('✓ 适宜');
    expect(markup).toContain('⚠ 注意');
    expect(markup).toContain('✦ 总结');
    expect(markup).toContain('[行动参考]');
    expect(markup).toContain('为什么是这几天？查看天象实测与命理依据');
    expect(markup).toContain('展开完整十年大运与原始天文明细');
    expect(markup).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/);
    expect(markup).not.toMatch(NONFINITE_RE);

    // Empty-windows resilience (quiet-day card without crash)
    const emptyMarkup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: {
          ...bundle.rhythmV3,
          windows: [],
          defaultFocusDayIndex: 0,
        },
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(emptyMarkup).toContain('平稳蓄能日');
    expect(emptyMarkup).not.toMatch(NONFINITE_RE);

    // Expanded DaYun drawer must sync 1:1 with probed date (Beijing 1988 in 2026/2027 -> 乙卯 2021–2030)
    const expandedMarkup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: bundle.rhythmV3,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        defaultShowFullDetails: true,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(expandedMarkup).toContain('当前探测日期');
    expect(expandedMarkup).toContain('乙卯');
    expect(expandedMarkup).toContain('2021–2030');
    expect(expandedMarkup).not.toMatch(/当前十年大运[：:]\s*甲寅/);
  });

  it('Full App V3: renders calm 3-act structure (生命初始化 / 生命之火 / 时空流转) with zero legacy 2D/Cosmology bloat, zero code jargon, and all 3 public source tags', () => {
    const markup = renderToStaticMarkup(createElement(App, { initialViewMode: 'pro' }));
    const visibleText = markup.replace(/<[^>]*>/g, ' ');

    expect(visibleText).toContain('生命初始化');
    expect(visibleText).toContain('生命之火');
    expect(visibleText).toContain('时空流转');
    expect(visibleText).toContain('3D 太阳系');
    expect(visibleText).toContain('适宜');
    expect(visibleText).toContain('总结');
    expect(visibleText).toContain('深度参考：跨文化历法科普注脚');

    // Removed V2 bloat must not render in App
    expect(visibleText).not.toContain('回到出生现场');
    expect(visibleText).not.toContain('个人宇宙观节奏建议面板');
    expect(visibleText).not.toContain('三文明历史对照');
    expect(markup).not.toContain('五层同心浑天八卦罗盘');
    expect(markup).not.toContain('太阳系上帝视角日心坐标星轨图');

    // Required public source labels & zero raw engineering jargon
    expect(visibleText).toContain('[物理观测]');
    expect(visibleText).toContain('[符号隐喻]');
    expect(visibleText).toContain('[行动参考]');
    expect(
      visibleText.match(
        /\b(?:Layer\s+[123]|setSect|wuXingAssigned|PhysicalAstroPayload|MetaphysicsFusionPayload|PersonalCosmologyPayload|SSOT\s+V1|SCHEMA\s+V1)\b/gi,
      ),
    ).toBeNull();
    expect(markup).not.toMatch(NONFINITE_RE);
  });
});
