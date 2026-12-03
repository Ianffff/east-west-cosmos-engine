import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SolarSystem3DCanvas } from '../src/components/Compass/SolarSystem3DCanvas';
import { SolarSystem3DStage } from '../src/components/Compass/SolarSystem3DStage';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';

const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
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
});
