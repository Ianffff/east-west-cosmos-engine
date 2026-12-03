import { describe, expect, it } from 'vitest';
import { computeRhythmTimelineV3, evaluateDayV3 } from '../src/engine/rhythmV3Engine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';
import type { BirthInput, PhysicalAstroPayload } from '../types/cosmos.schema';

const REF_2026 = '2026-12-03T00:00:00.000Z';
const RANGE_2026 = { startUtc: REF_2026, endUtc: '2027-12-03T00:00:00.000Z', stepDays: 0.5 };
const RAW_ISO_RE = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/;
const FORBIDDEN_COPY =
  /必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶|诊断|处方|买入|卖出|做空|荐股|(?:引力|磁场|能量场).{0,32}(?:改变|决定|导致|操控).{0,24}(?:财运|运势|情绪|健康|命运)/i;
const SYMBOLIC_WORDS = /五行|八字|吉凶|宿命|庙旺|落陷|喜用|偏喜|偏忌|调候|日主|八卦|大运|流年|流月|共振/;
const RECOMMENDS_WOOD = /补(?:充|足|强)?\s*木|(?:增加|增强|增补|助长)\s*木|宜\s*(?:用|取|多)\s*木/;

const BRANCH_TO_BAGUA: Record<string, string> = {
  卯: '震',
  辰: '巽',
  巳: '巽',
  午: '离',
  未: '坤',
  申: '坤',
  酉: '兑',
  戌: '乾',
  亥: '乾',
  子: '坎',
  丑: '艮',
  寅: '艮',
};

describe('V3 Rhythm Timeline Engine (Multi-day windows & Astrology × WuXing × Bagua)', () => {
  it('fixes single-day 12.29-12.29 bug, caps slow retrogrades to ±3d stations, and picks 3–5 globally non-overlapping highlight windows', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const snap = buildCosmosSnapshot(bj, RANGE_2026, REF_2026);
    const rhythm = computeRhythmTimelineV3(snap.layer1, snap.layer2, REF_2026);

    expect(rhythm.windows.length).toBeGreaterThanOrEqual(3);
    expect(rhythm.windows.length).toBeLessThanOrEqual(5);
    expect(rhythm.windows.filter((w) => w.isAnnualPeak)).toHaveLength(1);
    expect(rhythm.dailyIntensityCurve.length).toBeGreaterThanOrEqual(365);

    const annualPeak = rhythm.windows.find((w) => w.isAnnualPeak)!;
    const defaultPoint = rhythm.dailyIntensityCurve[rhythm.defaultFocusDayIndex];
    expect(defaultPoint?.windowId).toBe(annualPeak.id);

    for (let i = 0; i < rhythm.windows.length; i += 1) {
      const w = rhythm.windows[i]!;
      expect(w.durationDays).toBeGreaterThanOrEqual(2);
      // Never emit 120-138d slow-planet retrograde plateaus as a highlight window
      expect(w.durationDays).toBeLessThanOrEqual(22);
      expect(w.shortSpanLabel).not.toMatch(/^(\d{2}\.\d{2})\s*[–-]\s*\1$/);
      expect(w.doList.length).toBeGreaterThanOrEqual(2);
      expect(w.avoidList.length).toBeGreaterThanOrEqual(1);
      expect(w.energyList.length).toBeGreaterThanOrEqual(1);

      // Zero raw ISO timestamps in all user-facing strings
      const userProse = [
        w.shortSpanLabel,
        w.fullSpanLabel,
        w.hookTitle,
        w.headline,
        w.oneLineVerdict,
        ...w.doList,
        ...w.avoidList,
        ...w.energyList,
        w.evidenceSummary,
        w.physicalEvidence.text,
        w.symbolicEvidence.text,
      ];
      for (const line of userProse) {
        expect(line, `Raw ISO leaked: ${line}`).not.toMatch(RAW_ISO_RE);
        expect(line, `Forbidden copy leaked: ${line}`).not.toMatch(FORBIDDEN_COPY);
      }

      // Strict Layer 1 separation on physicalEvidence
      expect(w.physicalEvidence.tag).toBe('[物理观测]');
      expect(w.physicalEvidence.text).not.toMatch(SYMBOLIC_WORDS);
      expect(w.symbolicEvidence.tag).toBe('[符号隐喻]');

      // Global cross-planet non-overlap in strict chronological order
      if (i > 0) {
        const prev = rhythm.windows[i - 1]!;
        expect(Date.parse(w.startUtcIso)).toBeGreaterThan(Date.parse(prev.endUtcIso));
      }
    }
  });

  it('differentiates Style A advice by WuXing climate + Later-Heaven Bagua and enforces hot-dry anti-wood redline', () => {
    const hotDry = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;
    const coldWinter: BirthInput = {
      year: 1992,
      month: 12,
      day: 20,
      hour: 6,
      minute: 30,
      latitude: 41.8057,
      longitude: 123.4315,
      gender: 'female',
      ianaTimezoneOverride: 'Asia/Shanghai',
    };

    const snapHot = buildCosmosSnapshot(hotDry, RANGE_2026, REF_2026);
    const snapCold = buildCosmosSnapshot(coldWinter, RANGE_2026, REF_2026);
    const rhythmHot = computeRhythmTimelineV3(snapHot.layer1, snapHot.layer2, REF_2026);
    const rhythmCold = computeRhythmTimelineV3(snapCold.layer1, snapCold.layer2, REF_2026);

    expect(rhythmHot.windows.length).toBeGreaterThanOrEqual(3);
    expect(rhythmCold.windows.length).toBeGreaterThanOrEqual(3);

    // Every hot-dry text surface must NEVER recommend supplementing Wood
    for (const w of rhythmHot.windows) {
      const combined = [
        w.headline,
        w.oneLineVerdict,
        ...w.doList,
        ...w.avoidList,
        ...w.energyList,
        w.symbolicEvidence.text,
      ].join(' ');
      expect(combined).not.toMatch(RECOMMENDS_WOOD);
      expect(w.evidenceSummary).toContain(`${w.baguaPrimary}卦`);
    }

    // Verify single-authority Bagua matches probed liuyue.branch
    const probeHot = evaluateDayV3(snapHot.layer1, snapHot.layer2, rhythmHot, rhythmHot.windows[0]!.peakUtcIso);
    expect(probeHot.matchedWindow?.id).toBe(rhythmHot.windows[0]!.id);
    expect(probeHot.baguaPrimary).toBe(BRANCH_TO_BAGUA[probeHot.eastern.liuyue.branch]);

    // Different charts yield different top window guidance
    expect(rhythmHot.windows[0]!.oneLineVerdict).not.toBe(rhythmCold.windows[0]!.oneLineVerdict);
  });

  it('handles sparse/empty transit ranges without crashing and resolves exact DaYun boundaries on probed days', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const snap = buildCosmosSnapshot(bj, RANGE_2026, REF_2026);
    const emptyLayer1: PhysicalAstroPayload = {
      ...snap.layer1,
      transits: {
        ...snap.layer1.transits,
        retrogrades: [],
        ingresses: [],
        aspects: [],
      },
    };
    const emptyRhythm = computeRhythmTimelineV3(emptyLayer1, snap.layer2, REF_2026);
    expect(emptyRhythm.windows).toEqual([]);
    expect(emptyRhythm.dailyIntensityCurve.length).toBeGreaterThanOrEqual(365);
    expect(emptyRhythm.dailyIntensityCurve.every((p) => Number.isFinite(p.intensity))).toBe(true);

    const quietProbe = evaluateDayV3(emptyLayer1, snap.layer2, emptyRhythm, REF_2026);
    expect(quietProbe.matchedWindow).toBeNull();
    expect(quietProbe.nextWindow).toBeNull();
    expect(quietProbe.quietDoList.length).toBeGreaterThanOrEqual(1);
    expect(quietProbe.quietPhysicalEvidence.tag).toBe('[物理观测]');
    expect(quietProbe.quietPhysicalEvidence.text).not.toMatch(SYMBOLIC_WORDS);

    // Exact DaYun boundary checks (pre-DaYun null, first cycle 戊午, 2026 乙卯, 2095 己酉)
    const boundaryChecks: Array<[string, string | null]> = [
      ['1991-04-24T00:00:00.000Z', null],
      ['1991-04-26T00:00:00.000Z', '戊午'],
      ['2026-12-03T00:00:00.000Z', '乙卯'],
      ['2095-07-01T00:00:00.000Z', '己酉'],
    ];
    for (const [iso, expectedGz] of boundaryChecks) {
      const probed = evaluateDayV3(snap.layer1, snap.layer2, emptyRhythm, iso);
      expect(probed.eastern.activeDayun?.ganZhi ?? null).toBe(expectedGz);
    }
  });

  it('enforces planetary diversity (no single planet monopolizing all 5 peaks), unique hook titles, and clean prose across all 9 BIRTH_PRESETS', () => {
    for (const preset of BIRTH_PRESETS) {
      const snap = buildCosmosSnapshot(preset.input, RANGE_2026, REF_2026);
      const rhythm = computeRhythmTimelineV3(snap.layer1, snap.layer2, REF_2026);
      expect(rhythm.windows.length, preset.id).toBeGreaterThanOrEqual(3);
      expect(rhythm.windows.length, preset.id).toBeLessThanOrEqual(5);

      const distinctPlanets = new Set(rhythm.windows.map((w) => w.triggerPlanet));
      expect(distinctPlanets.size, `${preset.id} should span >= 2 distinct planets`).toBeGreaterThanOrEqual(2);

      const distinctHooks = new Set(rhythm.windows.map((w) => w.hookTitle));
      expect(distinctHooks.size, `${preset.id} hookTitles must be unique`).toBe(rhythm.windows.length);

      for (const w of rhythm.windows) {
        expect(w.physicalEvidence.text, preset.id).not.toMatch(SYMBOLIC_WORDS);
        expect(w.oneLineVerdict, preset.id).not.toMatch(RAW_ISO_RE);
      }
    }
  });
});
