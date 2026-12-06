# LifeFire Narrative Expansion (B+C) Implementation Plan

> **For agentic workers:** Native execution in this session with strict TDD (`test-driven-development`) and full `npm run check:task` + live visual verification. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Expand the Act 2 LifeFire poetic narrative and 9:16 Share Poster quote from 60 titles / 3 templates to 120 titles / 6 balanced energy postures / 60 handcrafted `DayMaster × Posture` half-poetic-half-personality openings × 70 `WuXingRelation × DominantPlanet × DayNight` middle clauses × 6 climate closings.

**Architecture:** Extract all narrative dictionaries and pure classification helpers into a dedicated data/logic module `src/engine/lifeFireNarrativeDict.ts` with compile-time exhaustive Record typing (`10 HeavenlyStems × 6 LifeFirePostureId`), and wire `computeLifeFireSignature()` in `src/engine/lifeFireEngine.ts` to call it while keeping `LifeFireSignatureV3` and all Gate-1 files untouched.

**Tech Stack:** TypeScript, Vitest, Vite, existing Layer 1/Layer 2 snapshot engine (`types/cosmos.schema.ts`).

**Spec:** `docs/superpowers/specs/2026-12-06-lifefire-narrative-expansion-design.md`

## Global Constraints

- Zero edits to Gate-1 frozen files (`src/engine/time.ts`, `ephemeris.ts`, `transits.ts`, `bazi.ts`, `fusionRules.ts`, `src/data/knowledgeDict.json`) or `types/cosmos.schema.ts`.
- Keep `computeLifeFireSignature(layer1, layer2): LifeFireSignatureV3` signature and deterministic behavior unchanged.
- Zero forbidden fatalistic or naive-deficiency phrases (`/必破财|克亲|血光|灾厄|大凶|注定失败|补(?:充|足|强)?木|增加木|缺木/`).
- Zero age-restricted workplace/career/marriage jargon (`职场|老板|上司|晋升|KPI|跳槽|同事|相亲|结婚|婚恋`) and zero birth-date/year-GanZhi privacy leaks.
- Every one of the 60 openings must be 34–58 Chinese characters, contain zero internal `。` (so `poeticDescription.split('。')[0]` gives the exact 2-line 9:16 Share Poster quote), and contain zero nested Chinese parentheses (`（[^）]*（`).
- Every `temperamentTag` must be ≤ 18 chars so `tagText` fits inside the 9:16 Share Poster capsule cleanly.

## Review Focus

1. **Poster first-sentence clipping**: If any of the 60 openings exceeds ~58 chars or contains an internal `。`, the 9:16 Share Poster either truncates mid-sentence or draws a fragment. Pinned by an exhaustive 60-entry test in Task 1.
2. **Posture clustering regression**: If thresholds drift, >40% of real charts could collapse into one posture again. Pinned by a 120-real-chart empirical distribution test requiring all 6 postures to be hit and no single posture > 35%.
3. **Zero-percentage secondary element / dominant solo chart**: Extreme charts (e.g. `hangzhou-1978-fire-dry` with `0% wood`, or `beijing-1988-dst` with `62.6% earth`) must route cleanly to `dominant_solo` or valid active secondary element without saying `0.0%` awkwardly or violating anti-wood rules. Pinned in Task 2.
4. **All 7 classical planets reachable as dominant planet**: `resonanceProfiles` only covers 5 visible planets; `Sun` and `Moon` must also compete fairly via angularity/dignity/sect so all 7 classical bodies appear across diverse charts. Pinned in Task 2.
5. **Share Poster & Act 2 visual fit**: Long `temperamentTag` or 3-sentence paragraph must render cleanly on both Act 2 and the 9:16 Share Poster without overflow or truncation. Verified live in Chromium in Task 3.

---

### Task 1: Exhaustive Narrative Dictionary & Classifier (`src/engine/lifeFireNarrativeDict.ts`)

**Files:**
- Create: `src/engine/lifeFireNarrativeDict.ts`
- Test: `tests/v49LifeFireNarrative.spec.ts`

**Interfaces:**
- Produces:
  - `export type LifeFirePostureId = 'surging_dual' | 'prism_edge' | 'serene_stream' | 'deep_ember' | 'velvet_edge' | 'tempered_balance';`
  - `export type HeavenlyStemCn = '甲' | '乙' | '丙' | '丁' | '戊' | '己' | '庚' | '辛' | '壬' | '癸';`
  - `export type WuXingPairRelation = 'dominant_solo' | 'dom_generates_sec' | 'sec_generates_dom' | 'dom_controls_sec' | 'sec_controls_dom';`
  - `export const LIFEFIRE_POSTURE_META: Readonly<Record<LifeFirePostureId, { suffix: string; formatTag: (flowPct: number, clashPct: number) => string }>>`
  - `export const DAY_MASTER_POSTURE_OPENINGS: Readonly<Record<HeavenlyStemCn, Readonly<Record<LifeFirePostureId, string>>>>`
  - `export function classifyLifeFirePosture(flowScore: number, clashScore: number): LifeFirePostureId`
  - `export function classifyWuXingPairRelation(dominant: WuXing, secondary: WuXing, weights: Record<WuXing, number>): WuXingPairRelation`
  - `export function composeLifeFireNarrative(params: LifeFireNarrativeInput): { title: string; temperamentTag: string; poeticDescription: string; postureId: LifeFirePostureId }`

- [ ] **Step 1: Write the failing test suite `tests/v49LifeFireNarrative.spec.ts`** covering:
  - All 60 `DAY_MASTER_POSTURE_OPENINGS` entries exist, are unique, 34–58 chars long, zero internal `。`, zero nested parens, zero forbidden/workplace words.
  - All 6 `LifeFirePostureId` tags ≤ 18 chars and all 120 title combinations distinct.
  - End-to-end 120 real birth charts hit all 6 postures, max single posture share ≤ 35%, ≥ 95 distinct full descriptions, all 7 classical planets reachable as narrative focus, deterministic output, and hot-dry zero-wood chart (`hangzhou-1978-fire-dry`) stays anti-wood compliant.
- [ ] **Step 2: Run `npx vitest run tests/v49LifeFireNarrative.spec.ts` and verify RED failure.**
- [ ] **Step 3: Implement `src/engine/lifeFireNarrativeDict.ts`** with all 60 handcrafted half-poetic / half-personality-punchline openings, calibrated 6-posture classifier, 5 WuXing relation leads, 7×2 planet/day-night rhythm clauses, and 6 seasonal climate closings.

### Task 2: Integrate into `src/engine/lifeFireEngine.ts`

**Files:**
- Modify: `src/engine/lifeFireEngine.ts`
- Test: `tests/v49LifeFireNarrative.spec.ts`, `tests/v3LifeFire.spec.ts`, `tests/v48UxPolish.spec.ts`

**Interfaces:**
- Consumes: `composeLifeFireNarrative` from `./lifeFireNarrativeDict`
- Produces: unchanged `computeLifeFireSignature(layer1, layer2): LifeFireSignatureV3`

- [ ] **Step 1: Update `computeLifeFireSignature` in `src/engine/lifeFireEngine.ts`** to determine the strongest classical body (`Sun`/`Moon`/5 planets), day-vs-night chart flag (`layer1.geocentric.Sun.isAboveHorizon`), and delegate narrative synthesis to `composeLifeFireNarrative`.
- [ ] **Step 2: Run `npx vitest run tests/v49LifeFireNarrative.spec.ts tests/v3LifeFire.spec.ts tests/v48UxPolish.spec.ts` and verify GREEN.**

### Task 3: Full Automated Gates & Live Chromium Visual Verification

- [ ] **Step 1: Run `node scripts/floor-guard.mjs --base 048daa7 && npm run check:task && npm audit --omit=dev`** and confirm 26/26 test suites green, 0 TS errors, clean Vite build, 0 Gate-1 modifications.
- [ ] **Step 2: Inspect live Act 2 narrative card and 9:16 Share Poster modal in Chromium** (verifying 2-line poster quote has zero truncation, capsule tag has zero overflow, and multiple presets produce visibly distinct poetic + personality copy).
