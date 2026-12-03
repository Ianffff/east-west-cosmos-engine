import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SolarSystem3DCanvas } from '../src/components/Compass/SolarSystem3DCanvas';
import { SolarSystem3DStage } from '../src/components/Compass/SolarSystem3DStage';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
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
    expect(markup).toContain('3D 地球出生天穹');
    expect(markup).toContain('查看全部星体精确星历');
    expect(markup).toContain('[物理观测]');
    expect(markup).toContain('[符号隐喻]');
    // Era lightweight badge (replaces heavy standalone HistoricalEpochPanel)
    expect(markup).toMatch(/离火|九运/);
    // Must not render removed 2D views
    expect(markup).not.toContain('五层同心浑天八卦罗盘');
    expect(markup).not.toContain('太阳系上帝视角日心坐标星轨图');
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
});
