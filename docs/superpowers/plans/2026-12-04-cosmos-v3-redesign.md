# 乾坤星穹 V3 产品与移动端体验重塑 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the user-facing 「乾坤星穹」 web app into a calm, mobile-first 3-act experience (`一 · 生命初始化` 3D Heliocentric Solar System, `二 · 生命之火` unique per-person 4D fine aurora silk field, `三 · 时空流转` glowing multi-day highlight waveform + Style A result-first action cards fusing Astrology × WuXing × Later-Heaven Bagua) with zero precision regression to V1/V2 engines.

**Architecture:** Additive V3 engine and component layer. V1/V2 certified engines (`time.ts`, `ephemeris.ts`, `transits.ts`, `bazi.ts`, `fusionRules.ts`, `advisorMatrix.ts`, `snapshot.ts`) and all 561 existing tests remain 100% untouched; V3 types append to `types/cosmos.schema.ts`, two new pure engine modules (`src/engine/lifeFireEngine.ts` and `src/engine/rhythmV3Engine.ts`) are composed inside `src/ui/cosmosClient.ts`, and `src/App.tsx` switches exclusively to the new 3-act V3 UI so Vite tree-shakes unused 2D views out of the production bundle.

**Tech Stack:** TypeScript 5 (strict), React 19, Vite 7, Three.js (`React.lazy` async chunk), HTML5 2D Canvas (4D projection), Vitest 4, Luxon.

**Spec:** `docs/superpowers/specs/2026-12-03-cosmos-v3-redesign-design.md`

## Global Constraints

- Strict TypeScript (`npm run typecheck`: 0 errors); zero suppression comments (`@ts-ignore`, `@ts-nocheck`, `eslint-disable`), zero stubs/TODOs (`npm run check:floor` clean).
- Zero deleted tests or removed assertions in existing `tests/*.spec.ts`; total tests must exceed V2's 561 passing assertions with 0 failures (`npm test`).
- Gate-1 Layer 1 (`time.ts`, `ephemeris.ts`, `transits.ts`) and Layer 2 (`bazi.ts`, `fusionRules.ts`, `knowledgeDict.json`) remain unmodified.
- Frontend files (`src/App.tsx`, `src/components/**`, `src/ui/**`) MUST NOT import `astronomy-engine` or `lunar-javascript` or compute JD/ephemeris/pillar formulas (`tests/redlines.spec.ts`).
- Strict 3-layer ethical & scientific boundaries: zero fatalism (`必破财|克亲|血光|灾厄|诸事不宜|注定失败|大凶`), zero medical/trading commands, zero pseudo-physical causality (`引力/磁场` causing fortune/mood), zero naive wood-supplementing on scorching hot-dry zero-wood charts (`antiNaiveDeficiencyTriggered`), and pure `[物理观测]` statements free of symbolic terms (`五行|吉凶|宿命|庙旺|喜用|调候|共振`).
- Default rendered UI MUST include public tags `[物理观测]`, `[符号隐喻]`, `[行动参考]` and MUST NOT leak engineering jargon (`Layer 1/2/3`, `setSect`, `wuXingAssigned`, `PhysicalAstroPayload`, `SSOT V1`, `SCHEMA V1`) or raw ISO UTC timestamps (`YYYY-MM-DDTHH:mm:ss...Z`) in user-facing prose.
- Three.js MUST stay lazy-loaded in an async Vite chunk (main chunk gzip must not grow materially).
- Mobile-first (`375×812` & `390×844`): `scrollWidth <= innerWidth`, inputs `>= 16px`, interactive controls `>= 44px`, touch canvases default to scroll-safe `touch-action: pan-y` with explicit drag-rotate toggle, offscreen `rAF` paused via `IntersectionObserver`.

## Review Focus

- **Sparse or empty transit ranges (e.g., short range or zero aspects/ingresses):** `computeRhythmTimelineV3` never crashes or emits `NaN`, returns valid `dailyIntensityCurve` and `0..5` windows, and `RhythmTimelineSection` gracefully falls back to the `观测起点` quiet-day card (pinned in Task 2 & Task 6).
- **Scorching hot-dry zero-wood chart (`hangzhou-1978-fire-dry`, `antiNaiveDeficiencyTriggered: true`):** Every V3 text surface (`lifeFireEngine` + `rhythmV3Engine` highlight & quiet-day `doList`/`avoidList`/`energyList`/`symbolicEvidence`) avoids recommending wood supplementation and emphasizes cooling/pacing (pinned in Task 1 & Task 2).
- **Southern hemisphere (`sydney-2001-southern`) & polar circle (`tromso-2024-polar`):** Zero `NaN`/`Infinity` coordinates in 3D Solar System, 4D Life Fire, and SVG waveform; 3D Earth sky toggle preserves Southern flip orientation (pinned in Task 1, Task 4 & Task 5).
- **DaYun boundary & pre-DaYun dates (`birth_year` / 1991-04-24 vs 1991-04-26 vs 2095-07-01):** `RhythmTimelineSection` bottom DaYun drawer stays 1:1 locked to the active probed date via `cycles.find(c => c.index === currentDayunIndex)` and shows `起运前阶段` cleanly when `currentDayunIndex === null` (pinned in Task 2 & Task 6).
- **SSR & mobile touch-scroll environments (missing `IntersectionObserver` / WebGL / narrow 375px viewport):** `SolarSystem3DCanvas` and `LifeFire4DCanvas` render safely under `renderToStaticMarkup` and non-WebGL fallbacks, expose scroll-safe mobile toggle controls, and produce zero horizontal overflow on `375×812` and `390×844` (pinned in Task 4, Task 5 & Task 7).

---

## File Structure Map

| File | Action | Single Responsibility |
| :--- | :--- | :--- |
| `types/cosmos.schema.ts` | Modify (append) | Additive V3 SSOT interfaces (`LaterHeavenBaguaId`, `LifeFireSignatureV3`, `RhythmWindowV3`, `DayRhythmProbeV3`, `PersonalRhythmV3`) |
| `src/engine/lifeFireEngine.ts` | Create | Pure deterministic BaZi flow/clash + 7-planet aspect + unique 4D aurora silk manifold compiler |
| `src/engine/rhythmV3Engine.ts` | Create | Pure multi-day highlight window selector (7–21d, global non-overlap), 365-day curve, Astrology×WuXing×Bagua Style A copy generator, quiet-day evaluator |
| `src/ui/cosmosClient.ts` | Modify | Compose `lifeFireV3` and `rhythmV3` onto `CosmosClientBundle` (leaves `buildCosmosSnapshot` untouched) |
| `src/components/Compass/SolarSystem3DCanvas.tsx` | Create | Lazy-loaded Three.js 3D Heliocentric Solar System (glowing Sun, 9 tilted 3D orbits, Earth-Moon, bronze Zodiac/24-solar-term ring, WebGL fallback, mobile scroll-safe toggle, offscreen pause) |
| `src/components/Compass/SolarSystem3DStage.tsx` | Create | Act 1 stage wrapper: default 3D Solar System + corner toggle to 3D Geocentric `Armillary3DCanvas`, time scrubber, single Selected Body card, 1-line era badge, collapsed full ephemeris drawer |
| `src/components/Compass/SolarSystem3D.css` | Create | Scoped desktop & mobile-first styles for Act 1 3D stage |
| `src/components/BirthInputForm/BirthInputForm.tsx` & `.css` | Modify | Mobile-first compact 3+2 input grid, `>= 16px` input font, `>= 44px` touch targets |
| `src/components/LifeFire/LifeFire4DCanvas.tsx` | Create | Pure 4D Clifford/knot fine silk filaments (`0.45–1.7px`, zero cube wireframe), XW/YW/ZW double perspective projection, Bagua halo, 7 orbiting planets + quanta, mobile scroll-safe toggle, offscreen pause |
| `src/components/LifeFire/LifeFireSection.tsx` & `LifeFire.css` | Create | Act 2 container: 4D canvas hero, poetic temperament card, 5-bar WuXing strip, collapsible BaZi/quantification/resonance/balance drawer |
| `src/components/Timeline/RhythmTimelineSection.tsx` & `RhythmTimeline.css` | Create | Act 3 container: mode/date controls, snap-scroll mobile / 4-col desktop peak chips, glowing SVG waveform with `起点` marker, free-day scrubber, Style A result-first Action Hero Card + collapsed evidence drawer, quiet-day card, bottom collapsed 10-cycle DaYun & raw transit drawer |
| `src/App.tsx` & `src/styles/global.css` | Modify | Clean 3-Act V3 layout (`一 · 生命初始化` → `二 · 生命之火` → `三 · 时空流转`) + collapsed cultural footnotes appendix + mobile-first sticky nav & responsive polish |
| `tests/v3LifeFire.spec.ts` | Create | TDD unit & redline suite for `lifeFireEngine.ts` |
| `tests/v3RhythmEngine.spec.ts` | Create | TDD unit, boundary & redline suite for `rhythmV3Engine.ts` |
| `tests/v3ClientBundle.spec.ts` | Create | TDD integration suite for `computeCosmosClientBundle` V3 fields |
| `tests/v3Visual.spec.ts` | Create | TDD SSR & behavioral suite for Act 1, Act 2, Act 3, and full V3 `App` |

---

### Task 1: V3 SSOT Schema Contracts & `lifeFireEngine.ts`

**Files:**
- Modify: `types/cosmos.schema.ts:795-808` (append V3 section after `CosmosSnapshot`)
- Create: `src/engine/lifeFireEngine.ts`
- Test: `tests/v3LifeFire.spec.ts`

**Interfaces:**
- Consumes: `PhysicalAstroPayload`, `MetaphysicsFusionPayload`, `ClassicalSevenBodyId`, `WuXing` from `types/cosmos.schema.ts`.
- Produces:
  - `export type LaterHeavenBaguaId = '震' | '巽' | '离' | '坤' | '兑' | '乾' | '坎' | '艮';`
  - `export interface LifeFireAspectLinkV3 { fromIndex: number; toIndex: number; fromBody: ClassicalSevenBodyId; toBody: ClassicalSevenBodyId; kind: 'harmony' | 'tension'; aspectDeg: 0 | 60 | 90 | 120 | 180; exactSepDeg: number; }`
  - `export interface LifeFireRibbonV3 { id: number; element: WuXing; basePhi: number; shell: number; cliffordBeta: number; isCounter: boolean; lonAnchorRad: number; phase: number; weightNorm: number; }`
  - `export interface LifeFirePlanetNodeV3 { body: ClassicalSevenBodyId; cn: string; glyph: string; element: WuXing; lonDeg: number; v4: [number, number, number, number]; }`
  - `export interface LifeFireSignatureV3 { fingerprintCode: string; title: string; baziPillarsLabel: string; temperamentTag: string; poeticDescription: string; tag: '[符号隐喻]'; flowScore: number; clashScore: number; dominantElement: WuXing; secondaryElement: WuXing; weights: Record<WuXing, number>; knotP: number; knotQ: number; lobeHarmonic: number; pinchAmp: number; eccentricity: number; xwSpeed: number; ywSpeed: number; zwSpeed: number; ribbons: LifeFireRibbonV3[]; planets4D: LifeFirePlanetNodeV3[]; links: LifeFireAspectLinkV3[]; aspectHarmonyCount: number; aspectTensionCount: number; }`
  - `export function computeLifeFireSignature(layer1: PhysicalAstroPayload, layer2: MetaphysicsFusionPayload): LifeFireSignatureV3`

- [ ] **Step 1: Append V3 additive type definitions to `types/cosmos.schema.ts`**

Add `LaterHeavenBaguaId`, `LifeFireAspectLinkV3`, `LifeFireRibbonV3`, `LifeFirePlanetNodeV3`, `LifeFireSignatureV3`, `RhythmWindowV3`, `RhythmDayCurvePointV3`, `DayRhythmProbeV3`, and `PersonalRhythmV3` in a new `// V3.0 Additive Contracts (100% V1/V2-Backward-Compatible)` block at the bottom of `types/cosmos.schema.ts`. Do not alter any existing V1/V2 types.

- [ ] **Step 2: Write the failing test in `tests/v3LifeFire.spec.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { computeLifeFireSignature } from '../src/engine/lifeFireEngine';
import { buildCosmosSnapshot } from '../src/engine/snapshot';
import { BIRTH_PRESETS } from '../src/ui/cosmosClient';
import type { BirthInput } from '../types/cosmos.schema';

const REF = '2026-12-03T00:00:00.000Z';
const RANGE = { startUtc: REF, endUtc: '2027-12-03T00:00:00.000Z', stepDays: 0.5 };
const FORBIDDEN_COPY = /必破财|克亲|血光|灾厄|大凶|注定失败|引力.{0,30}(?:改变|决定|导致).{0,20}(?:运势|情绪|命运)|补(?:充|足)?木|增加木/;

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
      expect(sig.poeticDescription).not.toMatch(FORBIDDEN_COPY);
      expect(sig.title).not.toMatch(FORBIDDEN_COPY);
    }
  });

  it('distinguishes high-clash BaZi (子午冲 + 丑戌刑) from smooth generating BaZi and avoids wood-supplementing on hot-dry zero-wood chart', () => {
    const clashInput: BirthInput = {
      year: 1994, month: 12, day: 15, hour: 12, minute: 0,
      latitude: 39.9042, longitude: 116.4074, gender: 'male', ianaTimezoneOverride: 'Asia/Shanghai',
    };
    const hz = BIRTH_PRESETS.find((p) => p.id === 'hangzhou-1978-fire-dry')!.input;
    const snapClash = buildCosmosSnapshot(clashInput, RANGE, REF);
    const snapHz = buildCosmosSnapshot(hz, RANGE, REF);
    const sigClash = computeLifeFireSignature(snapClash.layer1, snapClash.layer2);
    const sigHz = computeLifeFireSignature(snapHz.layer1, snapHz.layer2);

    expect(sigClash.clashScore).toBeGreaterThan(0.25);
    expect(sigHz.weights.wood).toBe(0);
    expect(sigHz.poeticDescription).not.toMatch(/补木|增加木|缺木/);
    expect(sigHz.ribbons.every((r) => Number.isFinite(r.cliffordBeta) && Number.isFinite(r.weightNorm))).toBe(true);
  });
});
```

- [ ] **Step 3: Run test to verify RED**

Run: `npx vitest run tests/v3LifeFire.spec.ts`
Expected: FAIL with module not found (`../src/engine/lifeFireEngine`).

- [ ] **Step 4: Implement `computeLifeFireSignature` in `src/engine/lifeFireEngine.ts`**

Implement deterministic pure scoring:
- Score BaZi generating links (adjacent stem-to-stem generating pairs, pillar stem↔branch generating pairs, six-harmony / three-harmony branch pairs) normalized to `flowScore ∈ [0.1, 0.96]`.
- Score BaZi tension links (branch six-clashes 子午/丑未/寅申/卯酉/辰戌/巳亥, three-punishments/self-punishments 寅巳申/丑戌未/子卯/辰辰/午午/酉酉/亥亥, six-harms, adjacent stem clashes) normalized to `clashScore ∈ [0.08, 0.96]`.
- Compute pairwise angular separations among `Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn` from `layer1.geocentric`: `0° (±8°)`, `60° (±6°)`, `120° (±8°)` as `'harmony'`, `90° (±8°)`, `180° (±8°)` as `'tension'`; if fewer than 4 links exist, add subtle sequential harmonic/tension bridge links so energy exchange is always visible.
- Allocate 30 `LifeFireRibbonV3` filaments proportionally to `layer2.quantification.normalizedPercentages` (elements with `0%` get 0 ribbons; non-zero elements get at least 2 ribbons, summing to exactly 30).
- Derive `knotP`, `knotQ`, `lobeHarmonic`, `pinchAmp`, `eccentricity`, `counterSplit`, speeds, `fingerprintCode`, and non-fatalistic poetic title/description (honoring `antiNaiveDeficiencyTriggered`, zero pseudo-physical causal claims, tagged `'[符号隐喻]'`).

- [ ] **Step 5: Run tests & fast checks to verify GREEN**

Run: `npx vitest run tests/v3LifeFire.spec.ts && npm run check:fast`
Expected: PASS (all tests green, `tsc` 0 errors, `floor-guard` clean).

- [ ] **Step 6: Commit**

```bash
git add types/cosmos.schema.ts src/engine/lifeFireEngine.ts tests/v3LifeFire.spec.ts
git commit -m "feat(v3): add V3 schema contracts and deterministic lifeFireEngine"
```

---

### Task 2: `rhythmV3Engine.ts` — Multi-Day Windows & Astrology × WuXing × Bagua 3D Fusion

**Files:**
- Create: `src/engine/rhythmV3Engine.ts`
- Test: `tests/v3RhythmEngine.spec.ts`

**Interfaces:**
- Consumes: `PhysicalAstroPayload`, `MetaphysicsFusionPayload`, `LaterHeavenBaguaId`, `RhythmWindowV3`, `RhythmDayCurvePointV3`, `DayRhythmProbeV3`, `PersonalRhythmV3` from `types/cosmos.schema.ts`; `computeBaZiAndQuantification` from `src/engine/bazi.ts`; `knowledgeDict` from `src/data/knowledgeDict.json`.
- Produces:
  - `export interface RhythmWindowV3 { id: string; startUtcIso: string; peakUtcIso: string; endUtcIso: string; durationDays: number; shortSpanLabel: string; fullSpanLabel: string; hookTitle: string; headline: string; kindLabel: string; archetype: WindowArchetype; personalRelevanceScore: number; isAnnualPeak: boolean; triggerPlanet: FivePlanetId; baguaPrimary: LaterHeavenBaguaId; baguaPostureLabel: string; oneLineVerdict: string; doList: string[]; avoidList: string[]; energyList: string[]; evidenceSummary: string; physicalEvidence: TaggedStatement; symbolicEvidence: TaggedStatement; }`
  - `export interface RhythmDayCurvePointV3 { dayIndex: number; utcIso: string; dateLabel: string; intensity: number; windowId: string | null; }`
  - `export interface DayRhythmProbeV3 { probeUtcIso: string; probeDateLabel: string; matchedWindow: RhythmWindowV3 | null; nextWindow: { id: string; hookTitle: string; daysUntil: number } | null; intensity: number; eastern: TimelineProbeResult['eastern']; baguaPrimary: LaterHeavenBaguaId; baguaPostureLabel: string; quietHeadline: string; quietVerdict: string; quietDoList: string[]; quietAvoidList: string[]; quietEnergyList: string[]; quietPhysicalEvidence: TaggedStatement; quietSymbolicEvidence: TaggedStatement; }`
  - `export interface PersonalRhythmV3 { rangeStartUtc: string; rangeEndUtc: string; referenceUtcIso: string; totalDays: number; defaultFocusDayIndex: number; windows: RhythmWindowV3[]; dailyIntensityCurve: RhythmDayCurvePointV3[]; }`
  - `export function computeRhythmTimelineV3(layer1: PhysicalAstroPayload, layer2: MetaphysicsFusionPayload, referenceUtcIso: string): PersonalRhythmV3`
  - `export function evaluateDayV3(layer1: PhysicalAstroPayload, layer2: MetaphysicsFusionPayload, rhythm: PersonalRhythmV3, probeUtcIso: string): DayRhythmProbeV3`

- [ ] **Step 1: Write the failing test in `tests/v3RhythmEngine.spec.ts`**

Cover all spec rules + Review Focus cases:
1. Multi-day span verification: every highlight window has `durationDays >= 2` (or clipped span in tiny test ranges) and `Mercury/Venus` aspects/ingresses expand to `±3d` (7d), `Mars` to `±5d` (11d), `Jupiter/Saturn` to `±10d` (21d), and slow retrogrades ONLY emit `±3d` station bands (never 120–138d blocks, so `durationDays <= 22`).
2. Global cross-planet non-overlap: 3–5 selected windows sorted chronologically, every adjacent pair has `next.startUtcIso > prev.endUtcIso` with >= 4 days gap when candidates permit, exactly 1 window marked `isAnnualPeak: true`, and `defaultFocusDayIndex` lands on the annual peak.
3. Astrology × WuXing × Later-Heaven Bagua differentiation: given the same transit planet/aspect, two charts with opposite seasonal climate (`cold_wet` vs `hot_dry`) produce distinct `oneLineVerdict` / `doList` / `avoidList` / `energyList`; `baguaPrimary` matches active `liuyue.branch` → Later-Heaven Bagua (`卯→震、辰/巳→巽、午→离、未/申→坤、酉→兑、戌/亥→乾、子→坎、丑/寅→艮`); `evidenceSummary` names Eastern pillars + Bagua posture + Western trigger.
4. Zero raw ISO UTC timestamps (`/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/`) in user-facing copy (`hookTitle`, `headline`, `oneLineVerdict`, `doList`, `avoidList`, `energyList`, `evidenceSummary`, `fullSpanLabel`), zero forbidden fatalism/medical/trading/causal terms, zero wood recommendation on `hangzhou-1978-fire-dry`, and pure `[物理观测]` text containing zero symbolic words.
5. Sparse/empty transit range (`retrogrades: [], ingresses: [], aspects: []`) returns `windows: []`, valid `dailyIntensityCurve`, and `evaluateDayV3` returns a clean quiet-day card with `matchedWindow: null` and `nextWindow: null`.
6. DaYun boundary & pre-DaYun (`1991-04-24` → `null`, `1991-04-26` → `戊午`, `2026-12-03` → `乙卯`, `2095-07-01` → `己酉`) resolved identically to Gate 1 `computeBaZiAndQuantification` via `cycles.find(c => c.index === currentDayunIndex)`.

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3RhythmEngine.spec.ts`
Expected: FAIL with module not found (`../src/engine/rhythmV3Engine`).

- [ ] **Step 3: Implement `computeRhythmTimelineV3` and `evaluateDayV3` in `src/engine/rhythmV3Engine.ts`**

Key design specifics:
- Half-window orbs by planet speed: `Mercury: 3d`, `Venus: 3d`, `Mars: 5d`, `Jupiter: 10d`, `Saturn: 10d`; retrogrades emit ONLY `station-retrograde` (`±3d`) and `station-direct` (`±3d`), never full retrograde durations.
- Global non-overlap greedy selector with `4 * DAY_MS` buffer between selected windows (picking 3–5 highest personal-relevance peaks, falling back to zero-buffer non-overlap only if fewer than 3 exist in a short range).
- Single-authority Bagua lookup from `computeBaZiAndQuantification(layer1, peakUtc).bazi.currentTimeline.liuyue.branch` via branch→Bagua map (`knowledgeDict.solarTerms24`), plus secondary spatial accent in `symbolicEvidence` when the triggering planet falls in a different `zodiacSectors` Bagua.
- Action copy matrix crossing `(planet domain: 5) × (event dynamics: flow / focus / friction / review) × (climate alignment: favorable / neutral / strained + hotDryAntiWood guardrail) × (Bagua posture: 8)` — zero filler words (`不妨|也许|可以试试`), specific concrete scenes, clean human date formatting (`YYYY年M月D日`, `MM.DD – MM.DD`).
- Smooth 365-day `dailyIntensityCurve` using baseline + Gaussian peaks over selected windows & secondary triggers, clamped to `[12, 98]`.

- [ ] **Step 4: Run tests & fast checks to verify GREEN**

Run: `npx vitest run tests/v3RhythmEngine.spec.ts && npm run check:fast`
Expected: PASS (0 failures, `tsc` 0 errors, `floor-guard` clean).

- [ ] **Step 5: Commit**

```bash
git add src/engine/rhythmV3Engine.ts tests/v3RhythmEngine.spec.ts
git commit -m "feat(v3): add rhythmV3Engine with multi-day windows and 3-way East-West-Bagua synthesis"
```

---

### Task 3: Wire V3 Engines into `src/ui/cosmosClient.ts`

**Files:**
- Modify: `src/ui/cosmosClient.ts:14-40`, `510-650`
- Test: `tests/v3ClientBundle.spec.ts`

**Interfaces:**
- Consumes: `computeLifeFireSignature` (Task 1), `computeRhythmTimelineV3`, `evaluateDayV3` (Task 2).
- Produces:
  - Extended `CosmosClientBundle` with additive fields `lifeFireV3: LifeFireSignatureV3` and `rhythmV3: PersonalRhythmV3`.
  - Thin wrapper `export function evaluateRhythmDayV3(snapshot: CosmosSnapshot, rhythm: PersonalRhythmV3, probeUtcIso: string): DayRhythmProbeV3` so UI components never import engine internals directly.

- [ ] **Step 1: Write the failing test in `tests/v3ClientBundle.spec.ts`**

Assert `computeCosmosClientBundle(preset.input, { referenceUtcIso, transitMode })` populates valid `lifeFireV3` and `rhythmV3` in both `'reference_year'` and `'birth_year'` modes without mutating `snapshot.layer1`, `snapshot.layer2`, or `snapshot.layer3`, and `evaluateRhythmDayV3(bundle.snapshot, bundle.rhythmV3, probeUtcIso)` returns valid probed day data.

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3ClientBundle.spec.ts`
Expected: FAIL (`lifeFireV3` / `rhythmV3` / `evaluateRhythmDayV3` missing).

- [ ] **Step 3: Update `src/ui/cosmosClient.ts`**

Add `lifeFireV3` and `rhythmV3` to `CosmosClientBundle`, compute them via `computeLifeFireSignature(snapshot.layer1, snapshot.layer2)` and `computeRhythmTimelineV3(snapshot.layer1, snapshot.layer2, validRefIso)`, and export `evaluateRhythmDayV3(snapshot: CosmosSnapshot, rhythm: PersonalRhythmV3, probeUtcIso: string): DayRhythmProbeV3`.

- [ ] **Step 4: Run tests & redline checks to verify GREEN**

Run: `npx vitest run tests/v3ClientBundle.spec.ts tests/redlines.spec.ts tests/visualIntegration.spec.ts && npm run check:fast`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/cosmosClient.ts tests/v3ClientBundle.spec.ts
git commit -m "feat(v3): compose lifeFireV3 and rhythmV3 inside cosmosClient bundle"
```

---

### Task 4: Act 1 — `一 · 生命初始化` (3D Heliocentric Solar System + Geocentric Toggle + Mobile Form Polish)

**Files:**
- Create: `src/components/Compass/SolarSystem3DCanvas.tsx` (default export for `React.lazy`)
- Create: `src/components/Compass/SolarSystem3DStage.tsx`
- Create: `src/components/Compass/SolarSystem3D.css`
- Modify: `src/components/Compass/Armillary3DCanvas.tsx` (add mobile scroll-safe touch toggle + `IntersectionObserver` offscreen rAF pause so the secondary 3D Geocentric view matches Act 1 mobile ergonomics)
- Modify: `src/components/BirthInputForm/BirthInputForm.tsx` & `src/components/BirthInputForm/BirthInputForm.css`
- Test: `tests/v3Visual.spec.ts` (Act 1 suite)

**Interfaces:**
- Consumes: `CosmosSnapshot`, `SolarSystemBodyId`, `computeShiftedCompassState`, `BODY_DISPLAY_META`, `CLASSICAL_SEVEN_ORDER`, `KNOWLEDGE_DICT`, `Armillary3DCanvas` (lazy).
- Produces: `export const SolarSystem3DStage: React.FC<{ snapshot: CosmosSnapshot }>`.

- [ ] **Step 1: Write failing Act 1 tests in `tests/v3Visual.spec.ts`**

Assert via `renderToStaticMarkup`:
- `SolarSystem3DStage` defaults to `☉ 3D 太阳系` (`data-perspective="heliocentric3d"`), offers corner toggle `⊕ 3D 地球出生天穹`, contains zero 2D `五层同心浑天八卦罗盘` or 2D `太阳系上帝视角日心坐标星轨图` SVG markup.
- Shows 1-line era badge (`九紫离火运` / `风象`), single Selected Body card with separated `[物理观测]` and `[符号隐喻]` tags, and collapsed `查看全部星体精确星历` drawer.
- `SolarSystem3DCanvas` renders safely in SSR/non-WebGL environments with zero `NaN`/`Infinity`, includes mobile scroll-safe toggle button (`开启拖拽旋转`), and handles `sydney-2001-southern` and `tromso-2024-polar` cleanly.
- `BirthInputForm` renders compact mobile-friendly form without breaking any V2 city lookup or province-conflict behavior.

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3Visual.spec.ts`
Expected: FAIL (missing `SolarSystem3DStage` / `SolarSystem3DCanvas`).

- [ ] **Step 3: Implement `SolarSystem3DCanvas.tsx`, `SolarSystem3DStage.tsx`, `SolarSystem3D.css`, and mobile `BirthInputForm` polish**

Implementation specifics:
- `SolarSystem3DCanvas.tsx`:
  - Three.js scene with glowing multi-halo Sun at `(0, 0, 0)`, 9 planets positioned from `ephemeris.heliocentric[body]` using exact `longitudeDeg`, true 3D `latitudeDeg` orbital inclination, and compressed logarithmic AU radius (`auToRadius3D`), plus Moon mini-orbit around Earth and Saturn ring.
  - Inner 5 visible planets render with warm bronze/mineral solid orbital rings; outer 3 planets (`Uranus`, `Neptune`, `Pluto`) render with dashed steel rings explicitly labeled as generational backdrop (zero WuXing).
  - Outer bronze ecliptic calibration ring with 12 Zodiac glyphs + 4 cardinal equinox/solstice & 8 principal solar term markers.
  - Camera presets (`panorama45`「45° 太阳系全景」, `top_polar`「极轴顶视」, `ecliptic_side`「黄道倾角侧视」), raycasting body click selection, `Math.min(dpr, 2)`, `IntersectionObserver` pausing `rAF` when scrolled offscreen (guarded `typeof IntersectionObserver !== 'undefined'`), clean GPU resource disposal.
  - Mobile scroll-safe ergonomics: on touch/narrow viewports, defaults to `touchInteractive = false` (`touch-action: pan-y`, OrbitControls touch rotate disabled until user taps `🖐 开启拖拽旋转`), while desktop mouse drag works immediately.
- `SolarSystem3DStage.tsx`:
  - `React.lazy(() => import('./SolarSystem3DCanvas'))` and `React.lazy(() => import('./Armillary3DCanvas'))` — keeps Three.js strictly out of main chunk.
  - Default `perspective = 'heliocentric3d'`, corner pill toggles between `☉ 3D 太阳系` and `⊕ 3D 地球天穹`.
  - Compact time scrubber (`±72小时` / `±180天`, Play/Pause, Reset to T+0) synchronized with both 3D views via `computeShiftedCompassState`.
  - Compact 1-line era badge (`macroEraContext.sanyuanJiuyun.currentLabel` · `jupiterSaturnEra.label`), single focused Selected Body card, and collapsed full ephemeris drawer.
- `BirthInputForm.css` / `.tsx`:
  - Mobile `< 640px`: compact 3-column (Year/Month/Day) + 2-column (Hour/Minute) row layout, `font-size: 16px` on inputs to prevent iOS Safari zoom, `min-height: 44px` buttons, horizontally swipeable preset chips with zero horizontal page overflow.

- [ ] **Step 4: Run tests & build check to verify GREEN**

Run: `npx vitest run tests/v3Visual.spec.ts tests/v2Visual.spec.ts tests/redlines.spec.ts && npm run check:fast`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Compass/SolarSystem3DCanvas.tsx src/components/Compass/SolarSystem3DStage.tsx src/components/Compass/SolarSystem3D.css src/components/BirthInputForm/BirthInputForm.tsx src/components/BirthInputForm/BirthInputForm.css tests/v3Visual.spec.ts
git commit -m "feat(v3): add Act 1 3D heliocentric solar system stage and mobile form polish"
```

---

### Task 5: Act 2 — `二 · 生命之火` (`LifeFire4DCanvas.tsx` + `LifeFireSection.tsx`)

**Files:**
- Create: `src/components/LifeFire/LifeFire4DCanvas.tsx`
- Create: `src/components/LifeFire/LifeFireSection.tsx`
- Create: `src/components/LifeFire/LifeFire.css`
- Modify: `tests/v3Visual.spec.ts` (append Act 2 assertions)

**Interfaces:**
- Consumes: `CosmosSnapshot`, `LifeFireSignatureV3`, `WuXing` from `types/cosmos.schema.ts`; existing `BaZiPillarsCard`, `BalanceNeedPanel`, `PlanetResonanceBars` for collapsed detail drawer.
- Produces: `export const LifeFireSection: React.FC<{ snapshot: CosmosSnapshot; lifeFire: LifeFireSignatureV3; currentFieldPercentages: Record<WuXing, number> | null }>`.

- [ ] **Step 1: Append failing Act 2 tests to `tests/v3Visual.spec.ts`**

Assert via `renderToStaticMarkup`:
- `LifeFireSection` renders the 4D canvas container (`data-fingerprint={lifeFire.fingerprintCode}`), mobile touch-drag toggle (`开启拖拽旋转`), poetic title, `[符号隐喻]` tag, 5-element percentage bars, and default-collapsed `查看四柱八字、五行量化与星体共振明细` drawer (not cluttering default view).
- Renders cleanly with zero `NaN`, zero cube wireframe labels, and zero wood-supplementing copy on `hangzhou-1978-fire-dry`.

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3Visual.spec.ts`
Expected: FAIL (missing `LifeFireSection`).

- [ ] **Step 3: Implement `LifeFire4DCanvas.tsx`, `LifeFireSection.tsx`, and `LifeFire.css`**

Implementation specifics locked to approved visual `life-fire-4d-fine-v3.html`:
- Pure HTML5 Canvas 2D with `Math.min(dpr, 2)` and `globalCompositeOperation = 'lighter'`.
- **Zero cube/tesseract straight wireframe lines.**
- Renders `lifeFire.ribbons` (30 filaments) on individualized 4D Clifford/knot manifold with `XW / YW / ZW` rotation + double perspective projection (`wDist = 2.65`, `zDist = 3.1`) and **single-pass fine silk line weight** `lw = (0.45 + avgD * 1.25) * (0.85 + rb.weightNorm * 0.25)`, `alpha = (0.055 + avgD * 0.29) * (0.72 + rb.weightNorm * 0.45)`.
- Subtle outer Bagua celestial halo + 7 orbiting planetary orbs + fine aspect arcs + 110 flowing energy quanta + delicate central breathing core.
- Smooth interpolation when `lifeFire` changes (user switches birth chart) + desktop drag orbit + mobile scroll-safe default (`touch-action: pan-y` with `🖐 开启拖拽旋转` toggle) + `IntersectionObserver` pausing `rAF` offscreen.
- `LifeFireSection`: canvas hero + compact temperament narrative card & 5-element mineral bars + collapsed drawer revealing `BaZiPillarsCard`, `PlanetResonanceBars`, `BalanceNeedPanel`, and 4-layer WuXing breakdown table.

- [ ] **Step 4: Run tests & fast checks to verify GREEN**

Run: `npx vitest run tests/v3Visual.spec.ts tests/redlines.spec.ts && npm run check:fast`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/LifeFire/LifeFire4DCanvas.tsx src/components/LifeFire/LifeFireSection.tsx src/components/LifeFire/LifeFire.css tests/v3Visual.spec.ts
git commit -m "feat(v3): add Act 2 pure 4D fine aurora silk LifeFire section"
```

---

### Task 6: Act 3 — `三 · 时空流转` (`RhythmTimelineSection.tsx` + `RhythmTimeline.css`)

**Files:**
- Create: `src/components/Timeline/RhythmTimelineSection.tsx`
- Create: `src/components/Timeline/RhythmTimeline.css`
- Modify: `tests/v3Visual.spec.ts` (append Act 3 assertions)

**Interfaces:**
- Consumes: `CosmosSnapshot`, `PersonalRhythmV3`, `DayRhythmProbeV3`, `TransitWindowMode` (`cosmosClient`), `evaluateDayV3` (`evaluateRhythmDayV3` from `cosmosClient`).
- Produces: `export const RhythmTimelineSection: React.FC<{ snapshot: CosmosSnapshot; rhythm: PersonalRhythmV3; referenceUtcIso: string; transitMode: TransitWindowMode; onChangeReferenceDate: (iso: string) => void; onChangeTransitMode: (mode: TransitWindowMode) => void }>`.

- [ ] **Step 1: Append failing Act 3 tests to `tests/v3Visual.spec.ts`**

Assert via `renderToStaticMarkup`:
- Defaults to `rhythm.defaultFocusDayIndex` (the `isAnnualPeak` window), rendering the 3–5 curiosity peak chips with multi-day spans (never `YYYY-MM-DD 至 YYYY-MM-DD` identical-day spans when `durationDays >= 2`), the glowing SVG waveform with `起点` marker and zero `NaN` attributes, and the dominant Style A Action Hero Card (`这几天适合做`, `容易踩的坑`, `精力抓手`, `[行动参考]`).
- Evidence block (`为什么是这几天？查看天象实测与命理依据`) is collapsed by default while keeping `[物理观测]` and `[符号隐喻]` tags available in the evidence/summary markup and zero raw ISO timestamps in visible prose.
- When passed an empty-windows `PersonalRhythmV3`, cleanly renders the quiet-day card with zero crashes.
- Bottom DaYun/raw-transit drawer is collapsed by default; when rendered with `defaultShowFullDetails={true}`, highlights the exact 10-year DaYun matching the active probed date (`cycles.find(c => c.index === currentDayunIndex)`).

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3Visual.spec.ts`
Expected: FAIL (missing `RhythmTimelineSection`).

- [ ] **Step 3: Implement `RhythmTimelineSection.tsx` and `RhythmTimeline.css`**

Implementation specifics locked to approved interactive mockup `timeline-v3-concept-a1.html`:
- Top bar: `观测日起未来一年` / `出生后第一年` segmented control + `观测起点` `<input type="date">` (`font-size: 16px` on mobile).
- Peak chips rail: desktop 3–5 column grid; mobile `< 720px` smooth horizontal snap-scroll carousel (`scroll-snap-type: x mandatory`, `76%` card width peeking next card, tap auto-scrolls into view).
- Glowing SVG waveform (`viewBox="0 0 880 148"`): smooth spline curve & area fill, highlight bands for the 3–5 windows, distinct `起点` tick for `referenceUtcIso` when within range, active probe needle, clickable anywhere to probe any day.
- Free-day range scrubber below waveform.
- Result-first Style A Action Hero Card: big serif title + multi-day span badge + archetype badge + resonance score dial + high-contrast 1-line verdict banner + 3 prominent action blocks (`✓ 这几天适合做`, `⚠ 容易踩的坑`, `✦ 精力抓手`, 15px–16px mobile-comfortable text) + default-collapsed `▸ 为什么是这几天？查看天象实测与命理依据` drawer displaying `[物理观测]` and `[符号隐喻]` blocks.
- Quiet-day card when probing a non-window day: includes `距离下一个重要窗口「xxx」还有 N 天 → 点击直达` quick-jump button.
- Bottom collapsed drawer `▸ 展开完整十年大运与原始天文明细`: displays `当前探测日期：YYYY年MM月DD日`, active DaYun hero + all 10 cycles + tabbed retrogrades/ingresses/aspects table.

- [ ] **Step 4: Run tests & fast checks to verify GREEN**

Run: `npx vitest run tests/v3Visual.spec.ts tests/redlines.spec.ts && npm run check:fast`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/Timeline/RhythmTimelineSection.tsx src/components/Timeline/RhythmTimeline.css tests/v3Visual.spec.ts
git commit -m "feat(v3): add Act 3 glowing rhythm waveform timeline and Style A action card"
```

---

### Task 7: Assemble 3-Act V3 `App.tsx`, Mobile-First Global Styles & Full Verification Gate

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/styles/global.css`
- Modify: `tests/v3Visual.spec.ts` (append full `App` V3 integration assertions)

**Interfaces:**
- Consumes: `BirthInputForm`, `SolarSystem3DStage` (Task 4), `LifeFireSection` (Task 5), `RhythmTimelineSection` (Task 6), `computeCosmosClientBundle` (Task 3).
- Produces: Complete mobile-first 3-Act `App` root (`#act-1` `一 · 生命初始化`, `#act-2` `二 · 生命之火`, `#act-3` `三 · 时空流转` + bottom collapsed cultural footnotes drawer).

- [ ] **Step 1: Append failing full-App V3 tests to `tests/v3Visual.spec.ts`**

Assert on `renderToStaticMarkup(createElement(App))`:
- Contains exact 3 act titles: `生命初始化`, `生命之火`, `时空流转`.
- Does NOT render removed V2 sections in `App`: no `回到出生现场`, no `个人宇宙观节奏建议面板`, no `三文明历史对照`, no 2D `五层同心浑天八卦罗盘`, no 2D `太阳系上帝视角日心坐标星轨图`.
- Preserves public source labels `[物理观测]`, `[符号隐喻]`, `[行动参考]`, zero forbidden code jargon, and zero raw UTC ISO timestamps in visible prose.

- [ ] **Step 2: Run test to verify RED**

Run: `npx vitest run tests/v3Visual.spec.ts`
Expected: FAIL (`App` still renders V2 acts).

- [ ] **Step 3: Refactor `src/App.tsx` and polish `src/styles/global.css` for mobile-first ergonomics**

- Wire `App.tsx` cleanly to the 3 V3 acts + bottom collapsed `▸ 深度参考：跨文化历法科普注脚` drawer reading `activeBundle.snapshot.layer3?.culturalFootnotes`.
- Polish `global.css`: compact sticky/clean 3-pill mobile navigation bar (`生命初始化` / `生命之火` / `时空流转`), zero horizontal overflow at `375px` & `390px`, crisp typography hierarchy, touch-friendly padding & spacing.

- [ ] **Step 4: Run full verification suite (`npm run check:task` + `npm audit --omit=dev`)**

Run: `npm run check:task && npm audit --omit=dev`
Expected:
- `tsc --noEmit`: 0 errors
- `scripts/floor-guard.mjs`: `floor-guard: clean`
- `vitest run`: 0 failures, > 580 passing tests across all V1/V2 + V3 suites
- `vite build`: exit 0, Three.js isolated in async chunk(s), unused 2D components tree-shaken out
- `npm audit --omit=dev`: `found 0 vulnerabilities`

- [ ] **Step 5: Live Orca Chromium dual-viewport audit (Desktop `1440×1000` + Mobile `390×844` & `375×812`)**

Verify live on `http://127.0.0.1:5173/`:
- Zero console errors / page errors.
- `document.documentElement.scrollWidth <= window.innerWidth` on `390×844` and `375×812`.
- 3D Solar System renders WebGL canvas by default, switches to 3D Geocentric Earth dome cleanly, and switches back.
- 4D Life Fire renders fine aurora silk canvas cleanly and updates fingerprint when changing birth city/date (e.g. `辽宁省沈阳市` or switching preset to `hangzhou-1978-fire-dry`).
- Act 3 waveform & Style A action card render multi-day spans (zero `12.29–12.29`), peak chips switch cards cleanly, quiet-day quick-jump works, and evidence drawer expands/collapses cleanly.
- Mobile touch-scroll lock toggle works so vertical scrolling past 3D/4D canvases is smooth.

- [ ] **Step 6: Commit & push final V3 state cleanly**

```bash
git add src/App.tsx src/styles/global.css tests/v3Visual.spec.ts
git commit -m "feat(v3): assemble mobile-first three-act V3 app and verify dual viewports"
```
