# Constraints — 乾坤星穹（East-West Cosmos Engine）

Last reviewed: 2026-12-03 by Lead Orchestrator (Agent 1) & Project Owner

> Every agent MUST read this file before writing code. Do not weaken any rule, threshold, or test to make a change pass.

## Floor (always enforced, no setup required)

- No new suppression comments: `@ts-ignore`, `@ts-nocheck`, `eslint-disable`, `biome-ignore`, `istanbul ignore`, `nosemgrep`, `gitleaks:allow`
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`, or unimplemented `TODO` placeholders
- No skipped or deleted tests: no `.skip`, `.todo`, `xit`, `xdescribe`, or deleted test files / removed assertions
- No secrets in source
- This file does not get weakened to make a change pass

## Enforced with numbers

| Dimension | Rule | Checked by | Runs at |
| :--- | :--- | :--- | :--- |
| Types | Zero TypeScript strict-mode errors | `npm run typecheck` | every edit / task end |
| Floor guard | Zero diff-scoped floor violations | `npm run check:floor` | every edit / task end |
| Automated tests | Zero failures and at least 463 passing assertions (V1 baseline must never fall; V2 adds TDD regressions) | `npm test` | task end |
| Production build | Exit 0, zero bundle errors | `npm run build` | task end |
| Production dependency security | Zero high or critical vulnerabilities in runtime dependencies | `npm audit --omit=dev` | dependency change / review |
| Layer 1 & Layer 2 integrity | Gate-1-certified `time.ts`, `ephemeris.ts`, `transits.ts`, `bazi.ts`, `fusionRules.ts` precision & redlines preserved (geocentric lon < 1', fixed-model root < 1 min, 52 golden cases 100%) | `npm test` | task end |
| Architecture & UI redlines | Zero astronomy/calendar imports or JD/pillar formulas in `src/App.tsx`, `src/components/**`, `src/ui/**`; zero raw code jargon leaked to users (`setSect`, `wuXingAssigned`, `PhysicalAstroPayload`, `SSOT V1`, `SCHEMA V1`) | `npx vitest run tests/redlines.spec.ts` | task end / review |
| Visual & responsive geometry (External) | Zero SVG `<text>` AABB overlaps (`ox > 0 && oy > 0`), zero SVG edge clips (`clip > 0`), mobile `390x844` `scrollWidth <= 390`, zero console errors in Orca Chromium | Orca Chromium live audit (`docs/internal/AUDIT_REPORT.md`) | Gate 2 / Gate 3 review |

## Measured, not yet enforced

| Metric | V1.0 Baseline | Direction |
| :--- | :--- | :--- |
| Total automated test count | 463 assertions across 8 suites | must not fall (V2 target: >= 500) |
| Initial main JS gzip size | 336.18 kB (Three.js must be lazy-loaded in a separate async chunk) | main chunk must not grow materially |
| Vite production build time | 527 ms | under 3000 ms |

## Exceptions

| ID | Rule | Path | Reason | Owner | Expires |
| :--- | :--- | :--- | :--- | :--- | :--- |
| *(none)* | — | — | — | — | — |
