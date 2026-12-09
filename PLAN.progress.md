# Swatchproof plan — execution record

Approved requirements live in `PLAN.md`. This file records execution state only.

## M0 — Codebase data hygiene and encyclopedia unification

Status: ready-for-review
Risk: not set in the plan (implemented before this record existed)
Depends on: none
PR unit: M0

- Base SHA / branch: `32c5109` (main) → `feat/encyclopedia-unification`
- Acceptance tests SHA and paths: none (M0 was implemented before the quality-first process; its tests were written by the implementing agents in `tests/pages.test.ts`)
- Host model and effort: opencode `gemini-4-argon` (high), finished by Claude Opus 5.5 (high); reviewer: none yet
- Checks run (command → exit code): `just check` → 0 (34 unit tests, 51 browser tests) on the tree committed as `4aa61b8`
- Pre-existing failures: none
- Review rounds: none — independent review not yet performed
- Findings and dispositions: n/a
- Approved deviations from the plan: the `/web/` studio does not link its pilot pairing page from its footer; commit `6cb9224` removed that footer on purpose and the layout tests expect a "Guide" button instead. The page is linked from `/`, `/palettes/` and `/colours/`.
- Residual risks and blockers: no independent review
- Commit / PR: `4aa61b8` (implementation), `adc16a4` (PLAN.md); no PR yet
- Next action: independent review, then PR to `main`

## M1 — Curated thematic collections and studio filter alignment

Status: blocked
Risk: medium (approved 2026-12-09)
Depends on: M0 (approved integration base: stacked on `feat/encyclopedia-unification`)
PR unit: M1

- Base SHA / branch: `abd8e91` (PLAN.md with approved M1 decisions) → `feat/curated-collections`
- Acceptance tests SHA and paths: not yet written. Target paths: `tests/m1-collections.acceptance.test.ts`, `tests/browser/m1-filters.acceptance.spec.ts`
- Host model and effort: Claude Opus 5.5, high; reviewer: Codex (`codex exec`), high — not yet run
- Checks run (command → exit code): `just check` → 0 on the M0 tree (code identical to the base `abd8e91`; only PLAN.md differs)
- Pre-existing failures: none
- Review rounds: none
- Findings and dispositions: n/a
- Approved deviations from the plan: none
- Residual risks and blockers: **Codex is out of ChatGPT quota until 2026-12-10 09:50**, so the acceptance tests could not be written by the other provider (`codex exec -s workspace-write -c model_reasoning_effort=high`, prompt kept outside the repository). No files were written. Per the skill: wait for the quota, or the maintainer approves a same-provider (fresh Claude session) substitute, recorded as such.
- Commit / PR: none
- Next action: rerun the Codex acceptance-test step with the same prompt once quota resets (or on maintainer approval of a same-provider substitute), then commit the tests alone and freeze them
