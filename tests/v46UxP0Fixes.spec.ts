import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { BirthInputForm } from '../src/components/BirthInputForm/BirthInputForm';
import { SolarSystem3DStage } from '../src/components/Compass/SolarSystem3DStage';
import { LifeFire4DCanvas } from '../src/components/LifeFire/LifeFire4DCanvas';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';

const ROOT = path.resolve(__dirname, '..');
const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const REF_2026 = '2026-12-03T00:00:00.000Z';

describe('V4.6 Dual-Reviewer UX Audit — 5 P0 Fixes Regression Suite', () => {
  it('P0-1: collapses raw ISO calibration cards by default behind a calm natural-language summary & keeps mobile header share CTA compact', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const formMarkup = renderToStaticMarkup(
      createElement(BirthInputForm, {
        value: BEIJING_1988.input,
        activePresetId: BEIJING_1988.id,
        layer1: bundle.snapshot.layer1,
        errorMessage: null,
        onApply: () => {},
      }),
    );

    // Must wrap the 4 engineering telemetry cards in a closed-by-default <details>
    expect(formMarkup).toMatch(/<details[^>]*class="[^"]*evidence-details[^"]*"(?![^>]*\bopen\b)/);

    const summaryMatch = formMarkup.match(/<summary[^>]*>([\s\S]*?)<\/summary>/);
    expect(summaryMatch, 'expected collapsed calibration <summary> bar').not.toBeNull();
    const summaryText = (summaryMatch?.[1] ?? '').replace(/<[^>]*>/g, ' ');

    expect(summaryText).toContain('真太阳时');
    expect(summaryText).toContain('校准');
    expect(summaryText).toContain('查看真太阳时与历法校准明细');
    // Summary visible on Screen 1 must NOT leak raw ISO strings or engineering delta offsets
    expect(summaryText).not.toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/);
    expect(summaryText).not.toContain('较钟表时');

    // Header share button must have its own modifier class so mobile does NOT turn it into a full-width golden hero CTA
    const appMarkup = renderToStaticMarkup(createElement(App));
    expect(appMarkup).toContain('cosmos-header-share-btn');

    const globalCss = fs.readFileSync(path.join(ROOT, 'src/styles/global.css'), 'utf8');
    const mobileBlock = globalCss.slice(globalCss.indexOf('@media (max-width: 768px)'));
    expect(mobileBlock).toMatch(/\.cosmos-header-share-btn\s*\{[^}]*width:\s*auto/);
    expect(mobileBlock).toMatch(/\.reading-guide-bar\s*\{[^}]*flex-wrap:\s*nowrap/);
  });

  it('P0-2: triggers unmistakable completion toast copy and deterministic smooth scroll to 3D Solar System on both desktop and mobile', () => {
    const solarStageSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/Compass/SolarSystem3DStage.tsx'),
      'utf8',
    );
    // Must never fall back to desktop `block: 'nearest'` which produced window.scrollY === 0 on 1440x900
    expect(solarStageSrc).not.toContain("isNarrow ? 'start' : 'nearest'");
    expect(solarStageSrc).toMatch(/window\.scrollTo\(|block:\s*'start'/);

    const birthFormSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.tsx'),
      'utf8',
    );
    expect(birthFormSrc).toContain('已为你重塑专属出生星穹与年度节律');
  });

  it('P0-3: styles explicit WebKit & Firefox range tracks with progress fill and removes zero-height mobile track collapse', () => {
    const globalCss = fs.readFileSync(path.join(ROOT, 'src/styles/global.css'), 'utf8');

    expect(globalCss).toContain('.obs-range::-webkit-slider-runnable-track');
    expect(globalCss).toContain('.obs-range::-moz-range-track');
    // Must remove the old border-box collapse bug (`height: 8px; padding: 14px 0; background-clip: content-box;`)
    expect(globalCss).not.toMatch(
      /\.obs-range\s*\{[^}]*height:\s*8px;[^}]*padding:\s*14px\s+0;[^}]*background-clip:\s*content-box/,
    );

    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const solarMarkup = renderToStaticMarkup(
      createElement(SolarSystem3DStage, { snapshot: bundle.snapshot }),
    );
    const rhythmMarkup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: bundle.rhythmV3,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );

    expect(solarMarkup).toContain('--range-pct:');
    expect(rhythmMarkup).toContain('--range-pct:');
  });

  it('P0-4: pins sticky bars flush at top: 0 with opaque backdrop and eliminates mobile double-bar collision & gap text bleed', () => {
    const globalCss = fs.readFileSync(path.join(ROOT, 'src/styles/global.css'), 'utf8');
    const rhythmCss = fs.readFileSync(
      path.join(ROOT, 'src/components/Timeline/RhythmTimeline.css'),
      'utf8',
    );

    const mobileGlobal = globalCss.slice(globalCss.indexOf('@media (max-width: 768px)'));
    // Mobile act-nav must stick flush at top: 0 with opaque background (never top: 6px leaving a peeking crack)
    expect(mobileGlobal).toMatch(/\.act-nav\s*\{[^}]*top:\s*0;/);
    expect(mobileGlobal).not.toMatch(/\.act-nav\s*\{[^}]*top:\s*6px;/);

    // Desktop & mobile sticky window bar must stick flush at top: 0 (never top: 10px or top: 56px stacked under act-nav)
    expect(rhythmCss).toMatch(/\.rhythm-sticky-window-bar\s*\{[^}]*top:\s*0;/);
    expect(rhythmCss).not.toMatch(/\.rhythm-sticky-window-bar\s*\{[^}]*top:\s*10px;/);
    expect(rhythmCss).not.toMatch(/\.rhythm-sticky-window-bar\s*\{[^}]*top:\s*56px;/);

    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    const rhythmMarkup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundle.snapshot,
        rhythm: bundle.rhythmV3,
        referenceUtcIso: bundle.referenceUtcIso,
        transitMode: bundle.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(rhythmMarkup).toContain('rhythm-sticky-nav-jump');
  });

  it('P0-5: keeps LifeFire drag hint consistent with toggle state, drops mobile-leaking desktop copy, and formats fingerprint cleanly', () => {
    const bundle = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    const markup = renderToStaticMarkup(
      createElement(LifeFire4DCanvas, { signature: bundle.lifeFireV3 }),
    );

    // Must preserve unique fingerprint data attribute and toggle button
    expect(markup).toContain(`data-fingerprint="${bundle.lifeFireV3.fingerprintCode}"`);
    expect(markup).toContain('开启拖拽旋转');

    // Must NEVER display contradictory "桌面端直接拖拽旋转四维视角" while drag toggle is OFF
    expect(markup).not.toContain('桌面端直接拖拽旋转四维视角');
    expect(markup).toContain('右上角开启拖拽旋转');

    // Fingerprint pill splits prefix & full code responsively so mobile never hard-truncates mid-token
    expect(markup).toContain('lifefire-fp-code');
  });
});
