# AGENTS.md — 乾坤星穹（East-West Cosmos Engine）

Read `CONSTRAINTS.md` before writing code. Do not weaken it to make a change pass.

## Canonical Documents (SSOT)
1. `CONSTRAINTS.md` — Written quality bar, diff-scoped floor guard, and enforced numerical thresholds.
2. `PROJECT_SPEC.md` — Global architecture (3-layer isolation), frozen module export contracts, and Gate 0–3 criteria.
3. `types/cosmos.schema.ts` — Frozen TypeScript schema shared by all agents.
4. `docs/internal/agents/01..06_*.md` — Per-role responsibilities and redlines.

## Mandatory Engineering Workflow
- **TDD (`test-driven-development`)**: Every bugfix and new V2 feature MUST start with a failing test (RED -> verify fail -> minimal implementation -> GREEN -> full `npm test`).
- **Verification (`verification-before-completion`)**: Never claim done without fresh output of `npm run check:task` (`typecheck` + `check:floor` + full `npm test` + `npm run build`).
- **Visual Design (`frontend-design`)**: Keep backend computation exact and frontend presentation calm, human-readable, and uncluttered. Hide engineering/expert jargon behind progressive disclosure.
