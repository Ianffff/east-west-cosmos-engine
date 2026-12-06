import { describe, expect, it } from 'vitest';
import { computeLifeFireSignature } from '../src/engine/lifeFireEngine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS, PUBLIC_DEMO_PRESETS, computeCosmosClientBundle } from '../src/ui/cosmosClient';
import { buildSharePosterModel } from '../src/ui/sharePoster';
import type { WuXing } from '../types/cosmos.schema';

const REF = '2026-12-03T00:00:00.000Z';
const RANGE = { startUtc: REF, endUtc: '2026-12-10T00:00:00.000Z', stepDays: 2 };

const FORBIDDEN_COPY =
  /必破财|克亲|血光|灾厄|大凶|注定失败|(?:引力|磁场|能量场).{0,30}(?:改变|决定|导致|操控).{0,20}(?:运势|情绪|命运|财运)|补(?:充|足|强)?木|增加木|缺木/;
const AGE_RESTRICTED_JARGON =
  /职场|老板|上司|晋升|KPI|跳槽|同事|辞职|相亲|结婚|婚恋|伴侣|婚姻|恋爱/;

const TEN_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const SIX_POSTURES = [
  'surging_dual',
  'prism_edge',
  'serene_stream',
  'deep_ember',
  'velvet_edge',
  'tempered_balance',
] as const;

describe('V4.9 LifeFire B+C Narrative Expansion (60 Handcrafted Openings × 6 Postures × 7 Planets × 6 Climates)', () => {
  it('provides 60 unique handcrafted DayMaster × Posture openings sized cleanly for 9:16 poster quotes and 6 concise posture tags', async () => {
    const mod = (await import('../src/engine/lifeFireNarrativeDict').catch(() => null)) as {
      LIFEFIRE_POSTURE_META?: Record<
        string,
        { suffix: string; formatTag: (flowPct: number, clashPct: number) => string }
      >;
      DAY_MASTER_POSTURE_OPENINGS?: Record<string, Record<string, string>>;
      classifyLifeFirePosture?: (flowScore: number, clashScore: number) => string;
      classifyWuXingPairRelation?: (
        dominant: WuXing,
        secondary: WuXing,
        weights: Record<WuXing, number>,
      ) => string;
    } | null;

    expect(mod, 'src/engine/lifeFireNarrativeDict.ts must exist').not.toBeNull();
    expect(mod?.LIFEFIRE_POSTURE_META).toBeDefined();
    expect(mod?.DAY_MASTER_POSTURE_OPENINGS).toBeDefined();

    const suffixes = new Set<string>();
    for (const posture of SIX_POSTURES) {
      const meta = mod!.LIFEFIRE_POSTURE_META![posture];
      expect(meta, `Missing posture meta for ${posture}`).toBeDefined();
      expect(meta!.suffix.length).toBe(4);
      suffixes.add(meta!.suffix);

      const sampleTag = meta!.formatTag(68, 54);
      expect(sampleTag.length, `Tag too wide for 9:16 poster pill: ${sampleTag}`).toBeLessThanOrEqual(
        18,
      );
    }
    expect(suffixes.size).toBe(6);

    const seenOpenings = new Set<string>();
    for (const stem of TEN_STEMS) {
      const stemMap = mod!.DAY_MASTER_POSTURE_OPENINGS![stem];
      expect(stemMap, `Missing openings for Day Master ${stem}`).toBeDefined();
      for (const posture of SIX_POSTURES) {
        const line = stemMap![posture];
        expect(line, `Missing opening for ${stem} × ${posture}`).toBeTruthy();
        expect(line!, `Duplicate opening at ${stem} × ${posture}`).not.toContain('。');
        expect(line!, `Nested parens in ${stem} × ${posture}`).not.toMatch(/（[^）]*（/);
        expect(line!, `Forbidden wording in ${stem} × ${posture}`).not.toMatch(FORBIDDEN_COPY);
        expect(line!, `Workplace/marriage jargon in ${stem} × ${posture}`).not.toMatch(
          AGE_RESTRICTED_JARGON,
        );
        expect(line!.length, `Opening too short (${line!.length}): ${line}`).toBeGreaterThanOrEqual(
          34,
        );
        expect(line!.length, `Opening too long for 2-line poster (${line!.length}): ${line}`).toBeLessThanOrEqual(
          58,
        );
        seenOpenings.add(line!);
      }
    }
    expect(seenOpenings.size).toBe(60);

    // WuXing relation classification sanity
    expect(
      mod!.classifyWuXingPairRelation!('earth', 'wood', {
        wood: 15.7,
        fire: 15.3,
        earth: 62.6,
        metal: 5.8,
        water: 0.6,
      }),
    ).toBe('dominant_solo');
    expect(
      mod!.classifyWuXingPairRelation!('wood', 'fire', {
        wood: 36,
        fire: 28,
        earth: 14,
        metal: 12,
        water: 10,
      }),
    ).toBe('dom_generates_sec');
    expect(
      mod!.classifyWuXingPairRelation!('fire', 'wood', {
        wood: 28,
        fire: 36,
        earth: 14,
        metal: 12,
        water: 10,
      }),
    ).toBe('sec_generates_dom');
    expect(
      mod!.classifyWuXingPairRelation!('metal', 'wood', {
        wood: 25,
        fire: 15,
        earth: 15,
        metal: 35,
        water: 10,
      }),
    ).toBe('dom_controls_sec');
    expect(
      mod!.classifyWuXingPairRelation!('earth', 'wood', {
        wood: 28,
        fire: 15,
        earth: 34,
        metal: 13,
        water: 10,
      }),
    ).toBe('sec_controls_dom');
  });

  it('distributes 120 diverse real birth charts cleanly across all 6 postures with high copy uniqueness, zero forbidden/workplace leakage, and poster-safe first sentences', () => {
    const postureCounts = new Map<string, number>();
    const uniqueTitles = new Set<string>();
    const uniqueDescriptions = new Set<string>();
    const uniqueFirstSentences = new Set<string>();
    const planetMentions = new Set<string>();
    const expectedSuffixes = [
      '激荡双潮',
      '破壁星棱',
      '舒卷清流',
      '静水深潜',
      '柔中带锋',
      '锋中藏润',
    ];
    const planetNames = ['太阳', '月亮', '水星', '金星', '火星', '木星', '土星'];

    for (let i = 0; i < 120; i += 1) {
      const year = 1965 + Math.floor(i / 2);
      const month = ((i * 5) % 12) + 1;
      const day = ((i * 7) % 27) + 1;
      const hour = (i * 3) % 24;
      const snap = buildCosmosSnapshot(
        {
          year,
          month,
          day,
          hour,
          minute: 15,
          latitude: 39.9,
          longitude: 116.4,
          gender: i % 2 === 0 ? 'female' : 'male',
          ianaTimezoneOverride: 'Asia/Shanghai',
        },
        RANGE,
        REF,
      );
      const sig = computeLifeFireSignature(snap.layer1, snap.layer2);
      const suffix = sig.title.split('·')[1]?.trim() ?? '';
      expect(expectedSuffixes, `Unexpected title suffix in ${sig.title}`).toContain(suffix);
      postureCounts.set(suffix, (postureCounts.get(suffix) ?? 0) + 1);

      uniqueTitles.add(sig.title);
      uniqueDescriptions.add(sig.poeticDescription);

      const sentences = sig.poeticDescription
        .split('。')
        .map((s) => s.trim())
        .filter(Boolean);
      expect(sentences.length, `Expected 3 cohesive sentences: ${sig.poeticDescription}`).toBe(3);
      expect(sentences[0]!.length).toBeGreaterThanOrEqual(34);
      expect(sentences[0]!.length).toBeLessThanOrEqual(58);
      uniqueFirstSentences.add(sentences[0]!);

      expect(sig.temperamentTag.length).toBeLessThanOrEqual(18);
      expect(sig.poeticDescription).not.toMatch(FORBIDDEN_COPY);
      expect(sig.poeticDescription).not.toMatch(AGE_RESTRICTED_JARGON);
      expect(sig.poeticDescription).not.toMatch(/（[^）]*（/);
      expect(sig.poeticDescription).not.toContain(String(year));
      expect(sig.poeticDescription).not.toMatch(/（0\.0%|\b0\.0%/);

      for (const p of planetNames) {
        if (sentences[1]!.includes(p)) planetMentions.add(p);
      }
    }

    // All 6 postures must be reached empirically, and none may hoard > 35% (42/120)
    expect(postureCounts.size).toBe(6);
    for (const [suffix, count] of postureCounts) {
      expect(count, `Posture ${suffix} over-concentrated (${count}/120)`).toBeLessThanOrEqual(42);
      expect(count, `Posture ${suffix} under-represented (${count}/120)`).toBeGreaterThanOrEqual(5);
    }

    expect(uniqueTitles.size).toBeGreaterThanOrEqual(45);
    expect(uniqueDescriptions.size).toBeGreaterThanOrEqual(105);
    expect(uniqueFirstSentences.size).toBeGreaterThanOrEqual(36);
    expect(planetMentions.size).toBeGreaterThanOrEqual(5);
  });

  it('produces clean poster quotes and anti-wood climate phrasing for Beijing 1988 and Hangzhou 1978 presets without leaking birth year or year GanZhi', () => {
    const bj = BIRTH_PRESETS.find((p) => p.id === 'beijing-1988-dst')!.input;
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;

    const bjBundle = computeCosmosClientBundle(bj, {
      referenceUtcIso: REF,
      transitMode: 'reference_year',
    });
    const hzBundle = computeCosmosClientBundle(hz, {
      referenceUtcIso: REF,
      transitMode: 'reference_year',
    });

    const bjPoster = buildSharePosterModel(bjBundle, { shareUrl: 'https://qkxq.famli.cn/' });
    const hzPoster = buildSharePosterModel(hzBundle, { shareUrl: 'https://qkxq.famli.cn/' });

    expect(bjPoster.poeticSummary.length).toBeGreaterThanOrEqual(34);
    expect(bjPoster.poeticSummary.length).toBeLessThanOrEqual(58);
    expect(bjPoster.poeticSummary).not.toContain('在符号意象中，这团以');
    expect(bjPoster.temperamentTag.length).toBeLessThanOrEqual(18);
    expect(JSON.stringify(bjPoster)).not.toMatch(/1988|07-15|7月15|14:30|戊辰/);

    expect(hzBundle.lifeFireV3.poeticDescription).not.toMatch(/补木|增加木|缺木|（0\.0%|\b0\.0%/);
    expect(hzBundle.lifeFireV3.poeticDescription).toContain('降温');
    expect(hzPoster.poeticSummary).not.toBe(bjPoster.poeticSummary);
  });

  it('keeps PUBLIC_DEMO_PRESETS free of leading city/place-name prefixes in labels, badges, and descriptions', () => {
    expect(PUBLIC_DEMO_PRESETS).toHaveLength(4);
    for (const demo of PUBLIC_DEMO_PRESETS) {
      expect(demo.label, `Place name found in demo label: ${demo.label}`).not.toMatch(
        /北京|成都|杭州|悉尼|上海|广州|深圳|·/,
      );
      expect(demo.badge, `Place name found in demo badge: ${demo.badge}`).not.toMatch(
        /北京|成都|杭州|江南|西南|悉尼/,
      );
      expect(demo.description, `Place name found in demo description: ${demo.description}`).not.toMatch(
        /北京|成都|杭州|江南|西南|悉尼/,
      );
    }
  });
});
