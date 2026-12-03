import { describe, expect, it } from 'vitest';
import { computeLifeFireSignature } from '../src/engine/lifeFireEngine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';
import type { BirthInput } from '../types/cosmos.schema';

const REF = '2026-12-03T00:00:00.000Z';
const RANGE = { startUtc: REF, endUtc: '2027-12-03T00:00:00.000Z', stepDays: 0.5 };
const FORBIDDEN_COPY =
  /必破财|克亲|血光|灾厄|大凶|注定失败|(?:引力|磁场|能量场).{0,30}(?:改变|决定|导致|操控).{0,20}(?:运势|情绪|命运|财运)|补(?:充|足|强)?木|增加木/;

describe('V3 LifeFire deterministic 4D signature engine', () => {
  it('produces deterministic, unique 4D fingerprints across distinct birth charts with 30 fine ribbons and 7 planets', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;
    const syd = BIRTH_PRESETS.find((p) => p.id === 'sydney-2001-southern')!.input;
    const tr = BIRTH_PRESETS.find((p) => p.id === 'tromso-2024-polar')!.input;

    const snapBj = buildCosmosSnapshot(bj, RANGE, REF);
    const sigBj1 = computeLifeFireSignature(snapBj.layer1, snapBj.layer2);
    const sigBj2 = computeLifeFireSignature(snapBj.layer1, snapBj.layer2);
    expect(sigBj1).toEqual(sigBj2);

    const others = [hz, syd, tr].map((input) => {
      const s = buildCosmosSnapshot(input, RANGE, REF);
      return computeLifeFireSignature(s.layer1, s.layer2);
    });
    const all = [sigBj1, ...others];
    expect(new Set(all.map((s) => s.fingerprintCode)).size).toBe(4);

    for (const sig of all) {
      expect(sig.tag).toBe('[符号隐喻]');
      expect(sig.flowScore).toBeGreaterThanOrEqual(0);
      expect(sig.flowScore).toBeLessThanOrEqual(1);
      expect(sig.clashScore).toBeGreaterThanOrEqual(0);
      expect(sig.clashScore).toBeLessThanOrEqual(1);
      expect(sig.ribbons).toHaveLength(30);
      expect(sig.planets4D).toHaveLength(7);
      expect(sig.links.length).toBeGreaterThanOrEqual(4);
      expect(sig.planets4D.every((p) => p.v4.every(Number.isFinite))).toBe(true);
      expect(sig.ribbons.every((r) => Number.isFinite(r.cliffordBeta) && Number.isFinite(r.weightNorm))).toBe(true);
      expect(sig.poeticDescription).not.toMatch(FORBIDDEN_COPY);
      expect(sig.title).not.toMatch(FORBIDDEN_COPY);
    }
  });

  it('distinguishes high-clash BaZi (子午冲 + 丑戌刑) and avoids wood-supplementing on hot-dry zero-wood chart', () => {
    // 1994-12-15 12:00 Beijing -> 甲戌 丙子 庚午 壬午 (子午冲 + 午午自刑)
    const clashInput: BirthInput = {
      year: 1994,
      month: 12,
      day: 15,
      hour: 12,
      minute: 0,
      latitude: 39.9042,
      longitude: 116.4074,
      gender: 'male',
      ianaTimezoneOverride: 'Asia/Shanghai',
    };
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;
    const snapClash = buildCosmosSnapshot(clashInput, RANGE, REF);
    const snapHz = buildCosmosSnapshot(hz, RANGE, REF);
    const sigClash = computeLifeFireSignature(snapClash.layer1, snapClash.layer2);
    const sigHz = computeLifeFireSignature(snapHz.layer1, snapHz.layer2);

    expect(sigClash.clashScore).toBeGreaterThan(0.35);
    expect(sigHz.weights.wood).toBe(0);
    expect(sigHz.ribbons.filter((r) => r.element === 'wood')).toHaveLength(0);
    expect(sigHz.poeticDescription).not.toMatch(/补木|增加木|缺木/);
    expect(sigHz.title).not.toMatch(/补木|增加木|缺木/);
  });
});
