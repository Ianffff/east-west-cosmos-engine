import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LifeFireSection } from '../src/components/LifeFire/LifeFireSection';
import { computePersonalNatalProfileV4 } from '../src/engine/natalProfileEngine';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';

const FORBIDDEN_NATAL_RE =
  /必破财|注定大富|注定失败|克亲|克夫|克妻|必离婚|必生重病|血光|灾厄|大凶|绝症|缺木补木|五帝钱|化太岁符/;

const CANONICAL_DIM_IDS = [
  'wealth',
  'vitality',
  'emotion',
  'logic',
  'talent',
  'career',
  'social',
  'resilience',
] as const;

describe('V4.2 Act 2 Natal Basic Profile (8-Dimension Personal Energy Portrait)', () => {
  it('computes deterministic, 8-dimension natal profiles with distinct scores & archetypes across presets and zero forbidden claims', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
    const sy = BIRTH_PRESETS.find((p) => p.id === 'sydney-2001-southern')!;
    const tr = BIRTH_PRESETS.find((p) => p.id === 'tromso-2024-polar')!;

    const bundles = [bj, hz, sy, tr].map((preset) =>
      computeCosmosClientBundle(preset.input, {
        referenceUtcIso: '2026-12-03T00:00:00.000Z',
        transitMode: 'reference_year',
      }),
    );

    const scoreVectors = new Set<string>();

    for (const bundle of bundles) {
      const profile = bundle.natalProfileV4;
      expect(profile).toBeDefined();
      expect(profile.tag).toBe('[符号隐喻]');
      expect(profile.dimensions).toHaveLength(8);
      expect(profile.dimensions.map((d) => d.id)).toEqual([...CANONICAL_DIM_IDS]);
      expect(profile.topStrengthIds).toHaveLength(2);
      expect(CANONICAL_DIM_IDS).toContain(profile.growthFocusId);

      // Identity strip completeness
      expect(profile.identity.dayMasterLabel).toBeTruthy();
      expect(profile.identity.ziweiCoreLabel).toContain('局');
      expect(profile.identity.westernBigThreeLabel).toContain('日');
      expect(profile.identity.westernBigThreeLabel).toContain('月');
      expect(profile.identity.westernBigThreeLabel).toContain('升');
      expect(profile.identity.personalKuaLabel).toContain('命卦');
      expect(profile.identity.oneLineEssence.length).toBeGreaterThan(15);

      for (const dim of profile.dimensions) {
        expect(Number.isFinite(dim.score)).toBe(true);
        expect(dim.score).toBeGreaterThanOrEqual(42);
        expect(dim.score).toBeLessThanOrEqual(96);
        expect(dim.styleArchetype.length).toBeGreaterThan(2);
        expect(dim.oneLineReadout.length).toBeGreaterThan(12);
        expect(dim.classicalAnchors.length).toBeGreaterThanOrEqual(2);
        expect(dim.leverageAdvice.length).toBeGreaterThan(12);
        expect(dim.blindspotWatch.length).toBeGreaterThan(12);
      }

      expect(JSON.stringify(profile)).not.toMatch(FORBIDDEN_NATAL_RE);
      scoreVectors.add(profile.dimensions.map((d) => d.score).join(','));
    }

    // Distinct birth charts must produce distinct 8-dimension profiles
    expect(scoreVectors.size).toBe(4);

    // Determinism check
    const bjRepeat = computePersonalNatalProfileV4(
      bundles[0]!.snapshot.layer1,
      bundles[0]!.snapshot.layer2,
      bundles[0]!.rhythmV3.ziweiChart,
    );
    expect(bjRepeat).toEqual(bundles[0]!.natalProfileV4);

    // Hangzhou 1978 fire-dry chart must NEVER recommend 补木/增加木/缺木
    const hzSerialized = JSON.stringify(bundles[1]!.natalProfileV4);
    expect(hzSerialized).not.toMatch(/补木|增加木|缺木/);
  });

  it('renders the Identity Strip and all 8 panoramic energy cards inside Act 2 LifeFireSection above the collapsed details drawer', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
    const bundle = computeCosmosClientBundle(bj.input, {
      referenceUtcIso: '2026-12-03T00:00:00.000Z',
      transitMode: 'reference_year',
    });

    const markup = renderToStaticMarkup(
      createElement(LifeFireSection, {
        snapshot: bundle.snapshot,
        lifeFire: bundle.lifeFireV3,
        natalProfile: bundle.natalProfileV4,
        currentFieldPercentages: bundle.currentFieldPercentages,
      }),
    );

    expect(markup).toContain('本命基本盘');
    expect(markup).toContain('财富能量');
    expect(markup).toContain('身体能量');
    expect(markup).toContain('情感能量');
    expect(markup).toContain('逻辑思维');
    expect(markup).toContain('核心天赋');
    expect(markup).toContain('事业格局');
    expect(markup).toContain('贵人社交');
    expect(markup).toContain('抗压回血');
    expect(markup).toContain('原生高能长板');
    // Must appear BEFORE the collapsed details drawer button
    const profilePos = markup.indexOf('财富能量');
    const drawerPos = markup.indexOf('查看四柱八字、五行量化与星体共振明细');
    expect(profilePos).toBeGreaterThan(-1);
    expect(drawerPos).toBeGreaterThan(profilePos);
    expect(markup).not.toMatch(FORBIDDEN_NATAL_RE);
  });
});
