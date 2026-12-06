import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BirthInputForm } from '../src/components/BirthInputForm/BirthInputForm';
import { SolarSystem3DStage } from '../src/components/Compass/SolarSystem3DStage';
import { NatalBasicProfilePanel } from '../src/components/LifeFire/NatalBasicProfilePanel';
import { DisciplineProofStrip, UnifiedFocusStrip } from '../src/components/Timeline/DisciplineProofPanels';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import * as cosmosClient from '../src/ui/cosmosClient';
import { BIRTH_PRESETS, computeCosmosClientBundle, computeShiftedCompassState } from '../src/ui/cosmosClient';
import type { BirthInput } from '../types/cosmos.schema';

const ROOT = path.resolve(__dirname, '..');
const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const HANGZHOU_1978 = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
const CHENGDU_1995 = BIRTH_PRESETS.find((p) => p.id === 'chengdu-1995-shichen')!;
const SYDNEY_2001 = BIRTH_PRESETS.find((p) => p.id === 'sydney-2001-southern')!;
const REF_2026 = '2026-12-06T00:00:00.000Z';

describe('V4.8 Core P1-1: 9:16 Exclusive Black-Gold Share Poster & Scannable QR Matrix', () => {
  it('generates a valid scannable QR matrix and builds a privacy-safe 9:16 poster model without leaking birth date/time', async () => {
    const qrMod = (await import('../src/ui/qrMatrix').catch(() => null)) as {
      generateQrMatrix?: (text: string) => boolean[][];
    } | null;
    expect(typeof qrMod?.generateQrMatrix, 'src/ui/qrMatrix.ts must export generateQrMatrix').toBe('function');

    const matrix = qrMod!.generateQrMatrix!('https://qkxq.famli.cn/');
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    expect(matrix.length % 4).toBe(1);
    expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
    // Top-left 7x7 finder outer border must be solid dark
    for (let i = 0; i < 7; i += 1) {
      expect(matrix[0]![i]).toBe(true);
      expect(matrix[6]![i]).toBe(true);
      expect(matrix[i]![0]).toBe(true);
      expect(matrix[i]![6]).toBe(true);
    }

    const posterMod = (await import('../src/ui/sharePoster').catch(() => null)) as {
      buildSharePosterModel?: (
        bundle: ReturnType<typeof computeCosmosClientBundle>,
        options?: { shareUrl?: string },
      ) => {
        width: number;
        height: number;
        title: string;
        temperamentTag: string;
        topStrengths: Array<{ titleCn: string; score: number; styleArchetype: string }>;
        peakWindowHeadline: string;
        peakWindowSpan: string;
        qrUrl: string;
        footerNote: string;
      };
    } | null;
    expect(typeof posterMod?.buildSharePosterModel, 'src/ui/sharePoster.ts must export buildSharePosterModel').toBe(
      'function',
    );

    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const model = posterMod!.buildSharePosterModel!(bundle, { shareUrl: 'https://qkxq.famli.cn/' });
    expect(model.width).toBe(1080);
    expect(model.height).toBe(1920);
    expect(model.height / model.width).toBeCloseTo(16 / 9, 4);
    expect(model.title.length).toBeGreaterThan(2);
    expect(model.topStrengths).toHaveLength(2);
    expect(model.qrUrl).toBe('https://qkxq.famli.cn/');

    // Strict privacy: poster content must NEVER expose concrete birth year/month/day/hour/minute
    const serialized = JSON.stringify(model);
    expect(serialized).not.toMatch(/1988|07-15|7月15|14:30|戊辰/);

    // Wired into App header/footer & LifeFireSection
    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    const lfSrc = fs.readFileSync(path.join(ROOT, 'src/components/LifeFire/LifeFireSection.tsx'), 'utf8');
    expect(appSrc).toContain('SharePosterModal');
    expect(lfSrc).toContain('onOpenPoster');
  });
});

describe('V4.8 Core P1-2: Act 3 Copy Dedup, Collapsed Panorama, Zero Nested Parens & Plain Consensus Label', () => {
  it('replaces 收敛 X/99 with 多脉共识度 X%, collapses runningPanorama behind 查看五脉推演原文, removes nested parentheses, and prevents BaZi subject/template repetition', () => {
    const bundles = [BEIJING_1988, HANGZHOU_1978, CHENGDU_1995, SYDNEY_2001].map((p) =>
      computeCosmosClientBundle(p.input, { referenceUtcIso: REF_2026, transitMode: 'reference_year' }),
    );

    const tabs = ['bazi', 'ziwei', 'astro', 'xuankong', 'bagua'] as const;

    for (const bundle of bundles) {
      const timelineHtml = renderToStaticMarkup(
        createElement(RhythmTimelineSection, {
          snapshot: bundle.snapshot,
          rhythm: bundle.rhythmV3,
          referenceUtcIso: bundle.referenceUtcIso,
          transitMode: bundle.transitMode,
          onChangeReferenceDate: () => {},
          onChangeTransitMode: () => {},
        }),
      );

      // 1. Human-readable consensus label (no cryptic 收敛 X/99)
      expect(timelineHtml).not.toMatch(/收敛\s*\d+\/99/);
      if (bundle.rhythmV3.windows.some((w) => w.synthesisV35?.convergence?.primaryFocus)) {
        const focusWin = bundle.rhythmV3.windows.find((w) => w.synthesisV35?.convergence?.primaryFocus)!;
        const stripHtml = renderToStaticMarkup(
          createElement(UnifiedFocusStrip, {
            synthesis: focusWin.synthesisV35!,
            onJumpToDiscipline: () => {},
          }),
        );
        expect(stripHtml).toMatch(/多脉共识度\s*\d+%/);
        expect(stripHtml).not.toMatch(/收敛\s*\d+\/99/);
      }

      // 2. 240+ char panorama tucked inside collapsed-by-default <details> with 查看五脉推演原文
      expect(timelineHtml).toContain('rhythm-panorama-details');
      expect(timelineHtml).toContain('查看五脉推演原文');
      expect(timelineHtml).not.toMatch(/<details[^>]*class="[^"]*rhythm-panorama-details[^"]*"[^>]*\bopen\b/);

      // 3. Zero nested Chinese parentheses anywhere in default Act 3 view or any expanded tab
      const visibleDefault = timelineHtml.replace(/<[^>]*>/g, ' ');
      expect(visibleDefault, 'Nested parentheses leaked in Act 3').not.toMatch(/（[^）]*（/);

      for (const win of bundle.rhythmV3.windows) {
        const syn = win.synthesisV35!;
        // Summary concise (<= 2 items) and does not echo 20% clutter already in doList/avoidList
        expect(win.energyList.length).toBeLessThanOrEqual(2);
        const doAvoidText = [...win.doList, ...win.avoidList].join('\n');
        const energyText = win.energyList.join('\n');
        if (/20%/.test(doAvoidText)) {
          expect(energyText).not.toContain('20%');
        }

        // BaZi Ten-God interactions: zero subject repetition ("A：A...") and zero duplicate plainMeaning rows
        const seenMeanings = new Set<string>();
        for (const hit of syn.baziDynamics.interactions) {
          expect(
            hit.plainMeaning.startsWith(hit.affectedDomain),
            `BaZi interaction repeated subject "${hit.affectedDomain}" at start of "${hit.plainMeaning}"`,
          ).toBe(false);
          expect(
            seenMeanings.has(hit.plainMeaning),
            `Duplicate BaZi interaction plainMeaning detected: "${hit.plainMeaning}"`,
          ).toBe(false);
          seenMeanings.add(hit.plainMeaning);
        }

        for (const tab of tabs) {
          const tabHtml = renderToStaticMarkup(
            createElement(DisciplineProofStrip, {
              synthesis: syn,
              ziweiChart: bundle.rhythmV3.ziweiChart,
              activeTab: tab,
              onToggleTab: () => {},
            }),
          );
          const tabText = tabHtml.replace(/<[^>]*>/g, ' ');
          expect(tabText, `Nested parens in tab ${tab}`).not.toMatch(/（[^）]*（/);
        }
      }
    }
  });
});

describe('V4.8 Core P1-3: Demo Banner, Relocated QA Cases, Zero Typo & No Duplicate Municipality Select', () => {
  it('shows prominent demo banner on default preset, separates friendly PUBLIC_DEMO_PRESETS from technical QA cases, fixes 回拔 typo, and collapses single-city municipality dropdowns', () => {
    const publicDemos = (cosmosClient as unknown as { PUBLIC_DEMO_PRESETS?: readonly cosmosClient.BirthPreset[] })
      .PUBLIC_DEMO_PRESETS;
    expect(Array.isArray(publicDemos), 'cosmosClient must export PUBLIC_DEMO_PRESETS').toBe(true);
    expect(publicDemos!.length).toBeGreaterThanOrEqual(3);
    for (const demo of publicDemos!) {
      expect(demo.badge).not.toMatch(/DST -60m|TST -195m|69\.6°N|反缺啥补啥|23:30/);
    }

    // Zero typo 夏令时回拔 anywhere under src/
    const walkSrc = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
        const full = path.join(dir, ent.name);
        return ent.isDirectory() ? walkSrc(full) : /\.(ts|tsx|css|json)$/.test(ent.name) ? [full] : [];
      });
    for (const file of walkSrc(path.join(ROOT, 'src'))) {
      expect(fs.readFileSync(file, 'utf8'), `Typo 夏令时回拔 found in ${file}`).not.toContain('夏令时回拔');
    }

    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    // Default Beijing preset -> visible demo notice + hides duplicate second city select for single-city municipality
    const bjHtml = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: BEIJING_1988.input,
        activePresetId: BEIJING_1988.id,
        layer1: bundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );
    expect(bjHtml).toContain('示例');
    expect(bjHtml).toContain('请输入你的生辰');
    expect(bjHtml).toContain('is-single-city');
    expect(bjHtml).toContain('city-single-hidden-select');
    expect(bjHtml).toMatch(/搜索.*城市/);

    // Multi-city province (Hangzhou / 浙江省) MUST render both province and city <select> visibly
    const hzBundle = computeCosmosClientBundle(HANGZHOU_1978.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const hzHtml = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: HANGZHOU_1978.input,
        activePresetId: null,
        layer1: hzBundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );
    expect(hzHtml).toContain('id="birth-region"');
    expect(hzHtml).toContain('aria-label="出生城市"');
    expect(hzHtml).not.toContain('city-single-hidden-select');

    // Technical QA cases moved into Advanced Calibration section
    const formSrc = fs.readFileSync(path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.tsx'), 'utf8');
    expect(formSrc).toContain('历法精度验证案例');
    expect(formSrc).toContain('PUBLIC_DEMO_PRESETS');
  });
});

describe('V4.8 Core Anchor Residual & P2-1..P2-8 Polish Verification', () => {
  it('Anchor residual: reserves fixed non-shifting slot for ✦ 星穹已重绘 badge so mobile #act-2 never shifts upward', () => {
    const stageSrc = fs.readFileSync(path.join(ROOT, 'src/components/Compass/SolarSystem3DStage.tsx'), 'utf8');
    const stageCss = fs.readFileSync(path.join(ROOT, 'src/components/Compass/SolarSystem3D.css'), 'utf8');
    // Badge must stay mounted in a reserved slot toggled by class/visibility rather than conditional mount inside wrapping heading
    expect(stageSrc).toContain('solar-updated-slot');
    expect(stageCss).toMatch(/\.solar-updated-slot\s*\{[\s\S]*?(?:min-height|height):/);
  });

  it('P2-1 & P2-8: adds Uranus & Neptune quick pills, corrects 九大行星 copy, zooms mobile 3D camera out, and separates colliding 4D Sun/Moon labels', async () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const stageHtml = renderToStaticMarkup(
      createElement(SolarSystem3DStage, { snapshot: bundle.snapshot }),
    );
    expect(stageHtml).toContain('天王星');
    expect(stageHtml).toContain('海王星');
    expect(stageHtml).toContain('八大行星及矮行星冥王星');
    expect(stageHtml).not.toContain('九大行星');

    const canvas3dSrc = fs.readFileSync(path.join(ROOT, 'src/components/Compass/SolarSystem3DCanvas.tsx'), 'utf8');
    expect(canvas3dSrc).toContain('getResponsiveCameraPos');

    const lfCanvasMod = (await import('../src/components/LifeFire/LifeFire4DCanvas')) as unknown as {
      resolveLabelPositions2D?: (
        items: Array<{ id: string; x: number; y: number; width: number; height: number }>,
        bounds: { minX: number; maxX: number; minY: number; maxY: number },
      ) => Array<{ id: string; x: number; y: number; width: number; height: number }>;
    };
    expect(typeof lfCanvasMod.resolveLabelPositions2D, 'LifeFire4DCanvas must export resolveLabelPositions2D').toBe(
      'function',
    );

    const separated = lfCanvasMod.resolveLabelPositions2D!(
      [
        { id: 'Sun', x: 180, y: 160, width: 46, height: 15 },
        { id: 'Moon', x: 181, y: 160, width: 46, height: 15 },
        { id: 'Mercury', x: 185, y: 163, width: 46, height: 15 },
      ],
      { minX: 30, maxX: 330, minY: 44, maxY: 310 },
    );
    for (let i = 0; i < separated.length; i += 1) {
      const a = separated[i]!;
      expect(a.x).toBeGreaterThanOrEqual(30);
      expect(a.x).toBeLessThanOrEqual(330);
      expect(a.y).toBeGreaterThanOrEqual(44);
      expect(a.y).toBeLessThanOrEqual(310);
      for (let j = i + 1; j < separated.length; j += 1) {
        const b = separated[j]!;
        const overlapX = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
        const overlapY = (a.height + b.height) / 2 - Math.abs(a.y - b.y);
        expect(overlapX > 0 && overlapY > 0, `4D labels ${a.id} and ${b.id} still overlap`).toBe(false);
      }
    }
  });

  it('P2-2: orders the two ★ 核心长板 cards into the first row (positions 0 and 1) of NatalBasicProfilePanel', () => {
    for (const preset of [BEIJING_1988, HANGZHOU_1978, SYDNEY_2001]) {
      const bundle = computeCosmosClientBundle(preset.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      const html = renderToStaticMarkup(
        createElement(NatalBasicProfilePanel, { profile: bundle.natalProfileV4 }),
      );
      const cards = html.match(/<article class="natal-dim-card[^"]*"/g) ?? [];
      expect(cards.length).toBeGreaterThanOrEqual(6);
      expect(cards[0]).toContain('is-top-strength');
      expect(cards[1]).toContain('is-top-strength');
    }
  });

  it('P2-3: anchors 3D Solar System era label strictly to the instrument epoch (zero jump on +0.5h slider or Act 3 reference date change)', () => {
    const b2026 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: '2026-12-06T00:00:00.000Z',
      transitMode: 'reference_year',
    });
    const b2005 = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: '2005-06-15T00:00:00.000Z',
      transitMode: 'reference_year',
    });

    const atZero = computeShiftedCompassState(b2026.snapshot, 0);
    const atHalfHour = computeShiftedCompassState(b2026.snapshot, 0.5);
    const atZeroOtherRef = computeShiftedCompassState(b2005.snapshot, 0);

    // 1988 birth moment belongs to 下元七运 (1984–2003), must stay consistent across T+0 and T+0.5h and independent of Act 3 ref date!
    expect(atZero.wheelAlignment.macroEraContext.sanyuanJiuyun.currentLabel).toBe(
      atHalfHour.wheelAlignment.macroEraContext.sanyuanJiuyun.currentLabel,
    );
    expect(atZero.wheelAlignment.macroEraContext.sanyuanJiuyun.currentLabel).toBe(
      atZeroOtherRef.wheelAlignment.macroEraContext.sanyuanJiuyun.currentLabel,
    );
    expect(atZero.wheelAlignment.macroEraContext.sanyuanJiuyun.currentLabel).toContain('七运');
  });

  it('P2-4, P2-5, P2-6 & P2-7: translates DST gap errors to Chinese + marks stale chart, validates invalid lat inline, syncs birth_year locked date box, and syncs coordinates immediately on city match', () => {
    // P2-4: Chinese error translator for DST jump gap (1988-04-17 02:30 Asia/Shanghai)
    const translate = (
      cosmosClient as unknown as {
        formatCosmosErrorMessageCn?: (err: unknown, input?: BirthInput) => string;
      }
    ).formatCosmosErrorMessageCn;
    expect(typeof translate, 'cosmosClient must export formatCosmosErrorMessageCn').toBe('function');

    const dstGapInput: BirthInput = {
      ...BEIJING_1988.input,
      year: 1988,
      month: 4,
      day: 17,
      hour: 2,
      minute: 30,
    };
    const cnErr = translate!(
      new RangeError('Invalid or nonexistent birth civil time in Asia/Shanghai'),
      dstGapInput,
    );
    expect(cnErr).toContain('夏令时');
    expect(cnErr).toMatch(/跳时|不存在/);
    expect(cnErr).not.toContain('Invalid or nonexistent');

    const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8');
    expect(appSrc).toContain('formatCosmosErrorMessageCn');
    expect(appSrc).toContain('上次成功生成');

    // P2-5 & P2-7: BirthInputForm inline invalid-coord guard & immediate coordinate sync on matched city
    const formSrc = fs.readFileSync(path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.tsx'), 'utf8');
    expect(formSrc).toContain('coordFieldError');
    expect(formSrc).toContain('latInputRef');
    // P2-5: must NOT show 已优先采用手动校准坐标 when manual coords are out of range
    expect(formSrc).toMatch(/hasManualGeoOverride\s*&&\s*!hasInvalidManualCoord/);
    // P2-7: inside handleLocationChange, when probe.matchedCity matches, immediately sync latitude/longitude into draft & coordDraftText
    const locHandler = formSrc.match(/const handleLocationChange[\s\S]*?setShowSuggestions\(true\);/)?.[0] ?? '';
    expect(locHandler).toContain('probe.matchedCity.latitude');
    expect(locHandler).toContain('probe.matchedCity.longitude');

    // P2-6: birth_year locked date input displays actual birth start date (1988-07-15), NOT today (2026-12-06)
    const birthYearBundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    const birthYearHtml = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: birthYearBundle.snapshot,
        rhythm: birthYearBundle.rhythmV3,
        referenceUtcIso: birthYearBundle.referenceUtcIso,
        transitMode: 'birth_year',
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(birthYearHtml).toContain('起止由出生日锁定');
    expect(birthYearHtml).toContain('value="1988-07-15"');
    expect(birthYearHtml).not.toContain('value="2026-12-06"');
  });
});
