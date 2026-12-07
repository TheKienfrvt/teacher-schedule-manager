# Three-layer structure Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline. User explicitly requested autonomous, direct local edits. Do not pause for plan approval or create a worktree.

**Goal:** Reorganize Bông into presentation → business → data access and verify existing behavior.

**Architecture:** Keep Next.js entrypoints thin; isolate SQL in an injected D1 repository and split application services by existing action group. Move active React code out of legacy; keep framework tooling paths stable.

**Tech Stack:** Existing React 19, TypeScript 5.9, Next.js/Vinext, Cloudflare D1; Node 24 test runner and SQLite for isolated integration.

**Spec:** `docs/superpowers/specs/2026-12-06-three-layer-structure-design.md`

## Global Constraints

- Edit `D:\Bong` in place; no commit, push or deployment.
- Preserve API, migrations, UI, fee rules and account isolation.
- Existing untracked planning files and ignored local data are not this task's files.

## Review Focus

- Monthly reports include Vietnam month boundaries and stored historical prices.
- Foreign user IDs cannot read or update another teacher's records.
- Weekly materialization remains repeatable and respects stopped/deleted occurrences.
- Batch failure rolls back related changes including audit.
- Moved exports still find fonts; all active tooling points to current paths.

## Task 1: Characterize backend and enforce boundaries

- [x] Add isolated SQLite D1 transport using existing migrations, and integration tests for service entrypoint `executeAction(repository, userId, action, data)`.
- [x] Observe failure before implementation, then implement the entrypoint/repository extraction in Task 2.
- [x] Retain the 22 passing baseline regression cases.

## Task 2: Separate backend responsibilities

- [x] Extract SQL into `src/data-access/d1/bong-repository.ts` behind `src/business/contracts/bong-repository.ts`.
- [x] Extract validation/errors and student/session/attendance/report services under `src/business/`.
- [x] Compose in `src/composition/bong.ts`; route handles HTTP/auth only.
- [x] Run integration tests for writes, ownership, recurrence, fees and rollback.

## Task 3: Reorganize presentation, contracts and tests

- [x] Move domain functions into business, gateways/contracts into business contracts, React/views/styles/export into presentation; rewrite relative imports by resolved file identity.
- [x] Move tests into tests/unit, update scripts/config/schema paths and add architecture boundary check.
- [x] Run full tests, TypeScript, lint, build and feasible local smoke checks.

## Task 4: Review and handoff

- [x] Update current README, SITE and architecture docs with the actual tree and commands.
- [x] Get one independent final code review as required by executing-plans; resolve material issues and rerun affected checks.
- [x] Record exact results and limits in `docs/TEST_REPORT.md` and `.codex/PROGRESS.md`; inspect final diff and leave all edits local.
