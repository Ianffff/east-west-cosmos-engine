import fs from 'node:fs';
import path from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { RhythmTimelineSection } from '../src/components/Timeline/RhythmTimelineSection';
import { DisciplineProofStrip } from '../src/components/Timeline/DisciplineProofPanels';
import * as cityLookup from '../src/components/BirthInputForm/cityLookup';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import { buildShareableCosmosSummary } from '../src/ui/shareSummary';
import type { BirthInput, RhythmWindowV3 } from '../types/cosmos.schema';

const ROOT = path.resolve(__dirname, '..');
const BEIJING_1988 = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!;
const HANGZHOU_1978 = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!;
const TROMSO_2024 = BIRTH_PRESETS.find((p) => p.id === 'tromso-2024-polar')!;
const REF_2026 = '2026-12-06T00:00:00.000Z';

const FORBIDDEN_INFANT_WORKPLACE_RE =
  /办公区|在跑事务|主业|职场|事业格局|副业|客户|合作方|签约|合同|报价|谈妥|变现|现金流|加班|工位|项目|交付|工作流|绩效|汇报|商业|赛道|重资产|人情单|谈判|核心事务/;
const SYMBOLIC_WORDS_RE = /五行|八字|吉凶|宿命|庙旺|落陷|喜用|偏喜|偏忌|调候|日主|八卦|大运|流年|流月|共振/;
const RECOMMENDS_WOOD_RE = /补(?:充|足|强)?\s*木|(?:增加|增强|增补|助长)\s*木|宜\s*(?:用|取|多)\s*木/;

function collectWindowUserText(win: RhythmWindowV3): string {
  const syn = win.synthesisV35;
  const conv = syn?.convergence;
  return [
    win.hookTitle,
    win.headline,
    win.oneLineVerdict,
    ...win.doList,
    ...win.avoidList,
    ...win.energyList,
    syn?.runningPanorama ?? '',
    syn?.westernOverlay.natalHouseArena ?? '',
    syn?.westernOverlay.narrative ?? '',
    conv?.primaryFocus?.domainCn ?? '',
    conv?.primaryFocus?.headline ?? '',
    conv?.primaryFocus?.oneLineTakeaway ?? '',
    conv?.secondaryFocus?.domainCn ?? '',
    conv?.secondaryFocus?.headline ?? '',
    conv?.secondaryFocus?.oneLineTakeaway ?? '',
    conv?.unifiedConsensusSummary ?? '',
    conv?.dispersedNote ?? '',
    ...(conv?.overlapClusters?.flatMap((c) => [c.domainCn, c.sharedCoreSummary]) ?? []),
  ].join('\n');
}

describe('V4.7 P1-1: Block Unmatched City Submission With Stale/Beijing Coordinates', () => {
  it('blocks submitting an unmatched city (英国剑桥) when no manual coordinates were entered, and accepts once valid manual geo or matched city is provided', () => {
    const validate = (
      cityLookup as unknown as {
        validateBirthLocationForSubmit?: (
          draft: BirthInput,
          options: cityLookup.SubmitPreparationOptions,
        ) => {
          canSubmit: boolean;
          issueKind: string;
          blockReason: string | null;
          prepared: cityLookup.SubmitPreparationResult;
        };
      }
    ).validateBirthLocationForSubmit;

    expect(typeof validate, 'cityLookup must export validateBirthLocationForSubmit').toBe('function');

    const cambridgeWithBeijingCoords: BirthInput = {
      ...BEIJING_1988.input,
      locationName: '英国剑桥',
      // Still holding Beijing coordinates & Asia/Shanghai!
      latitude: 39.9042,
      longitude: 116.4074,
      ianaTimezoneOverride: 'Asia/Shanghai',
    };

    // Unmatched dirty text -> MUST block
    const blockedDirty = validate!(cambridgeWithBeijingCoords, {
      hasManualGeoOverride: false,
      locationTextDirty: true,
    });
    expect(blockedDirty.canSubmit).toBe(false);
    expect(blockedDirty.issueKind).toBe('unmatched_city');
    expect(blockedDirty.blockReason).toContain('英国剑桥');

    // Even after input blur (locationTextDirty = false), unmatched city without manual override MUST STILL block
    const blockedAfterBlur = validate!(cambridgeWithBeijingCoords, {
      hasManualGeoOverride: false,
      locationTextDirty: false,
    });
    expect(blockedAfterBlur.canSubmit).toBe(false);
    expect(blockedAfterBlur.issueKind).toBe('unmatched_city');

    // Valid manual coordinates & timezone for 英国剑桥 -> MUST allow cleanly
    const manualCambridge: BirthInput = {
      ...cambridgeWithBeijingCoords,
      latitude: 52.2053,
      longitude: 0.1218,
      ianaTimezoneOverride: 'Europe/London',
    };
    const allowedManual = validate!(manualCambridge, {
      hasManualGeoOverride: true,
      locationTextDirty: false,
    });
    expect(allowedManual.canSubmit).toBe(true);
    expect(allowedManual.issueKind).toBe('none');
    expect(allowedManual.prepared.nextInput.locationName).toBe('英国剑桥');
    expect(allowedManual.prepared.nextInput.latitude).toBeCloseTo(52.2053, 4);
    expect(allowedManual.prepared.nextInput.longitude).toBeCloseTo(0.1218, 4);
    expect(allowedManual.prepared.nextInput.ianaTimezoneOverride).toBe('Europe/London');

    // Invalid manual coordinates -> MUST block
    const badCoords = validate!(
      { ...manualCambridge, latitude: 95 },
      { hasManualGeoOverride: true, locationTextDirty: false },
    );
    expect(badCoords.canSubmit).toBe(false);
    expect(badCoords.issueKind).toBe('invalid_coords');

    // Invalid manual IANA timezone -> MUST block
    const badTz = validate!(
      { ...manualCambridge, ianaTimezoneOverride: 'Mars/Olympus' },
      { hasManualGeoOverride: true, locationTextDirty: false },
    );
    expect(badTz.canSubmit).toBe(false);
    expect(badTz.issueKind).toBe('invalid_timezone');

    // Valid catalog city (内蒙古通辽市) -> MUST resolve and allow cleanly
    const validCatalog = validate!(
      { ...BEIJING_1988.input, locationName: '内蒙古通辽市' },
      { hasManualGeoOverride: false, locationTextDirty: true },
    );
    expect(validCatalog.canSubmit).toBe(true);
    expect(validCatalog.prepared.matchedCity?.nameCn).toBe('通辽');
    expect(validCatalog.prepared.nextInput.latitude).toBeCloseTo(43.6525, 3);
  });

  it('wires validateBirthLocationForSubmit in BirthInputForm so unmatched cities cannot trigger onApply or stale Beijing timezone', () => {
    const formSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.tsx'),
      'utf8',
    );
    expect(formSrc).toContain('validateBirthLocationForSubmit');
    expect(formSrc).toContain('locationBlockError');
    expect(formSrc).toContain('hasExplicitTzOverride');
  });
});

describe('V4.7 P1-2: Pre-Birth Observation Guard & Infant/Child Caregiver Rhythm Context', () => {
  it('blocks personal action advice when birth date is in the future (2090) or observation precedes birth date', () => {
    const future2090: BirthInput = {
      ...BEIJING_1988.input,
      year: 2090,
      month: 7,
      day: 15,
    };

    const bundleFuture = computeCosmosClientBundle(future2090, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });

    expect(bundleFuture.rhythmV3.windows).toEqual([]);
    expect(bundleFuture.rhythmV3.observationGuard?.lifeStage).toBe('pre_birth');
    expect(bundleFuture.rhythmV3.observationGuard?.noticeText).toContain('早于出生日期');

    const probePreBirth = evaluateDayV3(
      bundleFuture.snapshot.layer1,
      bundleFuture.snapshot.layer2,
      bundleFuture.rhythmV3,
      '2026-12-20T00:00:00.000Z',
    );
    expect(probePreBirth.lifeStage).toBe('pre_birth');
    expect(probePreBirth.matchedWindow).toBeNull();
    expect(probePreBirth.synthesisV35).toBeUndefined();
    expect(probePreBirth.quietDoList).toEqual([]);
    expect(probePreBirth.quietAvoidList).toEqual([]);
    expect(probePreBirth.quietEnergyList).toEqual([]);
    expect(probePreBirth.quietPhysicalEvidence.tag).toBe('[物理观测]');
    expect(probePreBirth.quietPhysicalEvidence.text).not.toMatch(SYMBOLIC_WORDS_RE);

    // UI must render explicit pre-birth guard card and zero personal action lists (✓ 适宜 / ⚠ 注意 / ✦ 总结)
    const markup = renderToStaticMarkup(
      createElement(RhythmTimelineSection, {
        snapshot: bundleFuture.snapshot,
        rhythm: bundleFuture.rhythmV3,
        referenceUtcIso: bundleFuture.referenceUtcIso,
        transitMode: bundleFuture.transitMode,
        onChangeReferenceDate: () => {},
        onChangeTransitMode: () => {},
      }),
    );
    expect(markup).toContain('rhythm-prebirth-card');
    expect(markup).toContain('早于出生日期');
    expect(markup).not.toContain('✓ 适宜');
    expect(markup).not.toContain('⚠ 注意');
    expect(markup).not.toContain('✦ 总结');

    // Past observation range before an adult's 1995 birthday (e.g. 1990 observation) must also trigger pre_birth guard
    const born1995: BirthInput = { ...BEIJING_1988.input, year: 1995, month: 3, day: 20 };
    const bundlePast = computeCosmosClientBundle(born1995, {
      referenceUtcIso: '1990-01-01T00:00:00.000Z',
      transitMode: 'reference_year',
    });
    expect(bundlePast.rhythmV3.windows).toEqual([]);
    expect(bundlePast.rhythmV3.observationGuard?.lifeStage).toBe('pre_birth');
  });

  it('filters out pre-birth windows when birth falls mid-window and switches post-birth infant days to caregiver context', () => {
    const midWindowBirth: BirthInput = {
      ...BEIJING_1988.input,
      year: 2027,
      month: 5,
      day: 1,
    };
    const range = {
      startUtc: '2026-12-06T00:00:00.000Z',
      endUtc: '2027-12-06T00:00:00.000Z',
      stepDays: 0.5,
    };
    const snap = buildCosmosSnapshot(midWindowBirth, range, '2026-12-06T00:00:00.000Z');
    const rhythm = computeRhythmTimelineV3(snap.layer1, snap.layer2, '2026-12-06T00:00:00.000Z');
    const birthMs = Date.parse(snap.layer1.time.utcIso);

    for (const w of rhythm.windows) {
      expect(Date.parse(w.startUtcIso)).toBeGreaterThanOrEqual(birthMs - 60_000);
      expect(w.lifeStage).toBe('infant_child');
      expect(collectWindowUserText(w)).not.toMatch(FORBIDDEN_INFANT_WORKPLACE_RE);
    }

    const beforeBirthProbe = evaluateDayV3(snap.layer1, snap.layer2, rhythm, '2027-01-15T00:00:00.000Z');
    expect(beforeBirthProbe.lifeStage).toBe('pre_birth');
    expect(beforeBirthProbe.quietDoList).toEqual([]);

    const afterBirthProbe = evaluateDayV3(snap.layer1, snap.layer2, rhythm, '2027-08-15T00:00:00.000Z');
    expect(afterBirthProbe.lifeStage).toBe('infant_child');
  });

  it('switches birth_year mode (0-1yo infant) and low-age children (age < 16) to caregiver/growth nurturing copy with zero workplace jargon while preserving adult guidance', () => {
    // 1. Beijing 1988 in birth_year mode (0-1yo infant)
    const bjInfant = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    expect(bjInfant.rhythmV3.windows.length).toBeGreaterThanOrEqual(3);
    expect(bjInfant.rhythmV3.observationGuard?.lifeStage).toBe('infant_child');

    for (const win of bjInfant.rhythmV3.windows) {
      expect(win.lifeStage).toBe('infant_child');
      const text = collectWindowUserText(win);
      expect(text, `Workplace jargon leaked into infant window ${win.id}`).not.toMatch(
        FORBIDDEN_INFANT_WORKPLACE_RE,
      );
      expect(text).toMatch(/照护|作息|养护|陪伴|睡眠|成长|启蒙/);
    }

    const quietInfantPt =
      bjInfant.rhythmV3.dailyIntensityCurve.find((pt) => pt.windowId === null) ??
      bjInfant.rhythmV3.dailyIntensityCurve[0]!;
    const quietInfantProbe = evaluateDayV3(
      bjInfant.snapshot.layer1,
      bjInfant.snapshot.layer2,
      bjInfant.rhythmV3,
      quietInfantPt.utcIso,
    );
    expect(quietInfantProbe.lifeStage).toBe('infant_child');
    const quietInfantText = [
      quietInfantProbe.quietHeadline,
      quietInfantProbe.quietVerdict,
      ...quietInfantProbe.quietDoList,
      ...quietInfantProbe.quietAvoidList,
      ...quietInfantProbe.quietEnergyList,
    ].join('\n');
    expect(quietInfantText).not.toMatch(FORBIDDEN_INFANT_WORKPLACE_RE);

    // 2. Hangzhou 1978 hot-dry chart in birth_year mode must STILL obey anti-wood redline AND zero workplace jargon
    const hzInfant = computeCosmosClientBundle(HANGZHOU_1978.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    for (const win of hzInfant.rhythmV3.windows) {
      const text = collectWindowUserText(win);
      expect(text).not.toMatch(FORBIDDEN_INFANT_WORKPLACE_RE);
      expect(text).not.toMatch(RECOMMENDS_WOOD_RE);
    }

    // 3. Tromso 2024 toddler (age ~2.5 in 2026) and 2015 child (age ~11 in 2026) must also use infant_child context
    const child2015: BirthInput = { ...BEIJING_1988.input, year: 2015, month: 6, day: 1 };
    for (const input of [TROMSO_2024.input, child2015]) {
      const b = computeCosmosClientBundle(input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      });
      expect(b.rhythmV3.observationGuard?.lifeStage).toBe('infant_child');
      for (const win of b.rhythmV3.windows) {
        expect(win.lifeStage).toBe('infant_child');
        expect(collectWindowUserText(win)).not.toMatch(FORBIDDEN_INFANT_WORKPLACE_RE);
      }
    }

    // 4. Adult (Beijing 1988 in 2026, age 38) remains adult context
    const bjAdult = computeCosmosClientBundle(BEIJING_1988.input, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    expect(bjAdult.rhythmV3.observationGuard?.lifeStage).toBe('adult');
    expect(bjAdult.rhythmV3.windows.every((w) => w.lifeStage === 'adult')).toBe(true);
  });
});

describe('V4.7 Appended V4.6 P0 Residuals (Toast Click-Through & LifeFire Drag Lock)', () => {
  it('P0-4 residual: positions generate Toast safely away from top sticky nav (bottom floating) with pointer-events: none pass-through', () => {
    const formCss = fs.readFileSync(
      path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.css'),
      'utf8',
    );
    const toastBlock = formCss.match(/\.cosmos-generate-toast\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(toastBlock).toContain('bottom:');
    expect(toastBlock).not.toMatch(/\btop:\s*max\(/);
    expect(toastBlock).toMatch(/pointer-events:\s*none/);

    const closeBlock = formCss.match(/\.cosmos-toast-close\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(closeBlock).toMatch(/pointer-events:\s*auto/);
  });

  it('P0-5 residual: blocks desktop mouse drag rotation on LifeFire4DCanvas whenever drag toggle is OFF (aria-pressed=false)', () => {
    const canvasSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/LifeFire/LifeFire4DCanvas.tsx'),
      'utf8',
    );
    // Must gate ALL pointer types (mouse + touch) on touchRotateRef.current, never bypassing for mouse
    expect(canvasSrc).not.toContain("e.pointerType === 'touch' && !touchRotateRef.current");
    expect(canvasSrc).toContain('if (!touchRotateRef.current) return;');

    const lifeFireCss = fs.readFileSync(
      path.join(ROOT, 'src/components/LifeFire/LifeFire.css'),
      'utf8',
    );
    const frameBlock = lifeFireCss.match(/\.lifefire-stage-frame\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(frameBlock).not.toMatch(/cursor:\s*grab/);
    expect(lifeFireCss).toMatch(/\.lifefire-stage-frame\.touch-rotate-on\s*\{[\s\S]*?cursor:\s*grab/);
  });
});

const FORBIDDEN_DEEP_INFANT_RE =
  /核心工作|深度阅读|提案沟通|办公|工位|在跑事务|事业平台|事业推进|事业格局|主业|职场|副业|客户|合作方|签约|合同|契约|报价|谈妥|变现|现金流|加班|项目|交付|工作流|绩效|汇报|商业|赛道|重资产|人情单|谈判|核心事务|书面共识|口头默契|核心文档|接单|分成|晋升|权威建立|战线|止损|大刀阔斧|开疆|资产沉淀|公关|统筹全局|市场需求|把标准写清楚/;

describe('V4.7.1 Hardening: Close P1-1 Timezone/Rename Bypasses, P1-2 Expanded Drawer Leaks & Mobile Anchor Margin', () => {
  it('P1-1 bypass A & B: blocks timezone-only edit on unmatched city and blocks renaming after manual coords without re-confirming', () => {
    const cambridgeWithBeijingCoordsAndLondonTz: BirthInput = {
      ...BEIJING_1988.input,
      locationName: '英国剑桥',
      latitude: 39.9042,
      longitude: 116.4074,
      ianaTimezoneOverride: 'Europe/London',
    };

    // Bypass A: user ONLY changed timezone to Europe/London while keeping Beijing coords -> MUST BLOCK
    const tzOnlyBlocked = cityLookup.validateBirthLocationForSubmit(
      cambridgeWithBeijingCoordsAndLondonTz,
      {
        hasManualGeoOverride: true,
        hasManualCoordsConfirmed: false,
        manualCoordsBoundLocation: null,
        locationTextDirty: true,
      },
    );
    expect(tzOnlyBlocked.canSubmit).toBe(false);
    expect(tzOnlyBlocked.issueKind).toBe('unmatched_city');

    // Bypass B: user confirmed manual coords for 英国剑桥, then renamed location to 美国马萨诸塞州剑桥 without re-confirming -> MUST BLOCK
    const renamedAfterManual: BirthInput = {
      ...BEIJING_1988.input,
      locationName: '美国马萨诸塞州剑桥',
      latitude: 52.2053,
      longitude: 0.1218,
      ianaTimezoneOverride: 'Europe/London',
    };
    const renameBlocked = cityLookup.validateBirthLocationForSubmit(renamedAfterManual, {
      hasManualGeoOverride: true,
      hasManualCoordsConfirmed: true,
      manualCoordsBoundLocation: '英国剑桥',
      locationTextDirty: true,
    });
    expect(renameBlocked.canSubmit).toBe(false);
    expect(renameBlocked.issueKind).toBe('unmatched_city');

    // Once user explicitly confirms coords bound to 美国马萨诸塞州剑桥 -> MUST ALLOW
    const reconfirmed = cityLookup.validateBirthLocationForSubmit(
      { ...renamedAfterManual, latitude: 42.3736, longitude: -71.1097, ianaTimezoneOverride: 'America/New_York' },
      {
        hasManualGeoOverride: true,
        hasManualCoordsConfirmed: true,
        manualCoordsBoundLocation: '美国马萨诸塞州剑桥',
        locationTextDirty: false,
      },
    );
    expect(reconfirmed.canSubmit).toBe(true);

    // BirthInputForm must track manualCoordsBoundLocation and NOT let handleTimezoneOverrideChange confirm coords
    const formSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/BirthInputForm/BirthInputForm.tsx'),
      'utf8',
    );
    expect(formSrc).toContain('manualCoordsBoundLocation');
    const tzHandler =
      formSrc.match(/const handleTimezoneOverrideChange[\s\S]*?\};/)?.[0] ?? '';
    expect(tzHandler).not.toContain('setHasManualGeoOverride(true)');
  });

  it('P1-2 leak A: hides personal DaYun cycles, start age, and natal aspects inside expanded details drawer when observation precedes birth', () => {
    const scenarios: Array<{ label: string; input: BirthInput; refIso: string }> = [
      {
        label: 'future-2090',
        input: { ...BEIJING_1988.input, year: 2090, month: 7, day: 15 },
        refIso: REF_2026,
      },
      {
        label: 'past-1980-for-1988-birth',
        input: BEIJING_1988.input,
        refIso: '1980-01-01T00:00:00.000Z',
      },
    ];

    for (const sc of scenarios) {
      const bundle = computeCosmosClientBundle(sc.input, {
        referenceUtcIso: sc.refIso,
        transitMode: 'reference_year',
      });
      const expandedHtml = renderToStaticMarkup(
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
      expect(expandedHtml, `${sc.label} leaked start age`).not.toContain('起运：');
      expect(expandedHtml, `${sc.label} leaked DaYun cycles grid`).not.toContain('dayun-cycles-grid');
      expect(expandedHtml, `${sc.label} leaked DaYun direction`).not.toContain('排运方向');
      expect(expandedHtml, `${sc.label} leaked personal natal aspects tab`).not.toMatch(/相位 \(\d+\)/);
      expect(expandedHtml, `${sc.label} missing pre-birth pure astronomy notice`).toContain('早于出生日期');
    }
  });

  it('P1-2 leak B: eliminates ALL workplace/career/written-consensus leaks across ALL 5 expanded discipline panels (incl. LuoShu 9 palaces & BaZi Ten Gods) and share summary in birth_year & child modes', () => {
    const infantBundles = [
      computeCosmosClientBundle(BEIJING_1988.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'birth_year',
      }),
      computeCosmosClientBundle(HANGZHOU_1978.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'birth_year',
      }),
      computeCosmosClientBundle(TROMSO_2024.input, {
        referenceUtcIso: REF_2026,
        transitMode: 'reference_year',
      }),
    ];

    const tabs = ['bazi', 'ziwei', 'astro', 'xuankong', 'bagua'] as const;

    for (const bundle of infantBundles) {
      expect(bundle.rhythmV3.windows.length).toBeGreaterThanOrEqual(3);
      for (const win of bundle.rhythmV3.windows) {
        const syn = win.synthesisV35!;
        // 1. Check ALL 9 palaces of XuanKong LuoShu grid (every palace, not just default selected!)
        for (const cell of syn.xuankongOverlay?.palaces ?? []) {
          expect(cell.actionNote, `XuanKong palace ${cell.directionCn} leaked workplace copy`).not.toMatch(
            FORBIDDEN_DEEP_INFANT_RE,
          );
          expect(cell.symbolicNote, `XuanKong symbolicNote ${cell.directionCn} leaked workplace copy`).not.toMatch(
            FORBIDDEN_DEEP_INFANT_RE,
          );
        }
        expect(syn.xuankongOverlay?.hemisphereNote ?? '').not.toMatch(FORBIDDEN_DEEP_INFANT_RE);

        // 2. Check ALL 5 expanded DisciplineProofStrip tabs rendered via SSR
        for (const tab of tabs) {
          const tabHtml = renderToStaticMarkup(
            createElement(DisciplineProofStrip, {
              synthesis: syn,
              ziweiChart: bundle.rhythmV3.ziweiChart,
              activeTab: tab,
              onToggleTab: () => {},
            }),
          );
          const visible = tabHtml.replace(/<[^>]*>/g, ' ');
          expect(visible, `Window ${win.shortSpanLabel} tab "${tab}" leaked workplace copy`).not.toMatch(
            FORBIDDEN_DEEP_INFANT_RE,
          );
        }
      }

      // 3. Share summary for infant must also avoid workplace jargon
      const shareText = buildShareableCosmosSummary(bundle);
      expect(shareText).not.toMatch(FORBIDDEN_DEEP_INFANT_RE);
    }
  });

  it('mobile anchor tweak: gives .cosmos-act >= 70px scroll-margin-top on mobile so first click clears the 57px sticky nav', () => {
    const globalCss = fs.readFileSync(path.join(ROOT, 'src/styles/global.css'), 'utf8');
    const mobileBlock = globalCss.slice(globalCss.indexOf('@media (max-width: 768px)'));
    const actRule = mobileBlock.match(/\.cosmos-act\s*\{[\s\S]*?\}/)?.[0] ?? '';
    const marginMatch = actRule.match(/scroll-margin-top:\s*(\d+)px/);
    expect(marginMatch, 'mobile .cosmos-act must define scroll-margin-top in px').not.toBeNull();
    expect(Number(marginMatch![1])).toBeGreaterThanOrEqual(70);
  });
});
