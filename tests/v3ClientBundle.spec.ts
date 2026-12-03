import { describe, expect, it } from 'vitest';
import {
  BIRTH_PRESETS,
  computeCosmosClientBundle,
  evaluateRhythmDayV3,
} from '../src/ui/cosmosClient';

const REF_2026 = '2026-12-03T00:00:00.000Z';

describe('V3 CosmosClient bundle wiring', () => {
  it('exposes additive lifeFireV3 and rhythmV3 on computeCosmosClientBundle for both reference_year and birth_year modes', () => {
    const beijing = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;

    const refBundle = computeCosmosClientBundle(beijing, {
      referenceUtcIso: REF_2026,
      transitMode: 'reference_year',
    });
    expect(refBundle.lifeFireV3.ribbons).toHaveLength(30);
    expect(refBundle.lifeFireV3.planets4D).toHaveLength(7);
    expect(refBundle.rhythmV3.windows.length).toBeGreaterThanOrEqual(3);
    expect(refBundle.rhythmV3.dailyIntensityCurve.length).toBeGreaterThanOrEqual(365);

    const peakWin = refBundle.rhythmV3.windows.find((w) => w.isAnnualPeak)!;
    const probedPeak = evaluateRhythmDayV3(refBundle.snapshot, refBundle.rhythmV3, peakWin.peakUtcIso);
    expect(probedPeak.matchedWindow?.id).toBe(peakWin.id);

    const birthBundle = computeCosmosClientBundle(beijing, {
      referenceUtcIso: REF_2026,
      transitMode: 'birth_year',
    });
    expect(birthBundle.lifeFireV3.fingerprintCode).toBe(refBundle.lifeFireV3.fingerprintCode);
    expect(birthBundle.rhythmV3.windows.length).toBeGreaterThanOrEqual(3);
    const probedBirth = evaluateRhythmDayV3(
      birthBundle.snapshot,
      birthBundle.rhythmV3,
      birthBundle.rhythmV3.rangeStartUtc,
    );
    expect(probedBirth.eastern.activeDayun).toBeNull();
  });
});
