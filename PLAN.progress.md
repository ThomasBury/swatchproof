# Swatchproof plan — execution record

Approved requirements live in `PLAN.md`. This file records execution state only.

## M0 — Codebase data hygiene and encyclopedia unification

Status: merged
Risk: not set in the plan; treated as medium for the review (host's call, 2026-12-11)
Depends on: none
PR unit: M0

- Base SHA / branch: `32c5109` (main) → `feat/encyclopedia-unification`
- Acceptance tests SHA and paths: none (M0 was implemented before the quality-first process; its tests were written by the implementing agents in `tests/pages.test.ts`)
- Host model and effort: opencode `gemini-4-argon` (high), finished by Claude Opus 5.5 (high); reviewer: Codex (`codex exec -s read-only`), high
- Checks run (command → exit code):
  - `just check` → 0 (34 unit tests, 51 browser tests) on the tree committed as `4aa61b8`.
  - `just check` → 0 (34 unit tests, 51 browser tests) on `b374cbd`, after the review fix.
  - `just check` → 0 (43 unit tests, 54 browser tests) on `feat/curated-collections` after merging the fix (`0a42f04`).
- Pre-existing failures: none
- Review rounds: round 1 on `adc16a4` (diff `32c5109...adc16a4`, run from the M0 branch checkout) → `/tmp/claude-1000/s/297716548770/scratchpad/webcol-M0-review-1.md`: one minor finding, no blocking or major ones. No second round requested: the fix changes one heading, and a new assertion covers it.
- Findings and dispositions:
  - **Confirmed (minor):** a CSS colour page lists palettes that contain either the CSS colour or its nearest Wada colour, but the heading always named the Wada colour, so `/css-colours/orchid` read "Palettes with Lilac" over Malachite & Orchid.
  - **Fix:** an assertion added to the existing test "colour and palette pages connect curated palettes, CSS colour codes and repository links" failed first (actual: "Palettes with Lilac"). The heading now names whichever of the two colours the listed palettes contain, for example "Palettes with Orchid or Lilac". Committed as `b374cbd` and merged into `feat/curated-collections` as `0a42f04`.
- Approved deviations from the plan: the `/web/` studio does not link its pilot pairing page from its footer; commit `6cb9224` removed that footer on purpose and the layout tests expect a "Guide" button instead. The page is linked from `/`, `/palettes/` and `/colours/`.
- PR #16 reviews on `7c5587b`: Codex found no major issues, and CI passed. CodeRabbit left 6 minor comments:
  - **Confirmed and fixed in `17f1c5d`:** the partner table on Wada colour pages was headed "Wada's partners" although curated palettes now feed it. The CSS colour partner text credited only the nearest Wada colour. Regression checks failed first.
  - **Confirmed and fixed in `3b1fdcf`:** PLAN.md still listed the M0 gaps as open, and it overstated the viewport test coverage.
  - **Deferred to that milestone's plan check, since they change approved requirements:** the M2 slug-collision test must check full paths, because `/colours/olive` and `/css-colours/olive` already coexist. The M3 guide's bare `/paint/?lighting=` links don't decode, so they need the encoder.
- Residual risks and blockers: no frozen acceptance tests, because M0 predates the process; its coverage comes from tests written by the implementing agents.
- Commit / PR: `4aa61b8` (implementation), `adc16a4` (PLAN.md), `b374cbd` (review fix), `7c5587b` (1.7.0); PR #16 to `main`
- Merged into `main` as `7019538` in PR #16 after the required GitHub Actions check passed on rerun.

## M1 — Curated thematic collections and studio filter alignment

Status: merged
Risk: medium (approved 2026-12-09)
Depends on: M0 (approved integration base: stacked on `feat/encyclopedia-unification`)
PR unit: M1

- Base SHA / branch: `abd8e91` (PLAN.md with approved M1 decisions) → `feat/curated-collections`
- Acceptance tests SHA and paths: frozen at `d9cab02`; one approved change at `e3801b9`. Paths: `tests/m1-collections.acceptance.test.ts`, `tests/browser/m1-filters.acceptance.spec.ts`. Written by Codex (`codex exec -s workspace-write`, high effort) from PLAN.md and the public interface only, on 2026-12-10 after the quota reset.
  - Before freezing, its Active swatches check could never pass, because `decode()` fills all eight roles with defaults. Codex fixed it from host-supplied evidence about the base code only; the fixed check held for 128 sampled links on the base build.
  - On the base: 6 of 7 unit acceptance tests failed because the data files were missing, and the preservation test passed. The browser tests failed because Bold matched 16 (paint) and 17 (web), and `collections-data.json` was missing.
  - Approved change `e3801b9` (maintainer, 2026-12-10): `decodedLink` now unescapes `&amp;` in hrefs before parsing. Without it, correctly escaped studio links could never decode. A probe copy with only this change passed all 7 tests before the change was committed.
- Host model and effort: Claude Opus 5.5, high; reviewer: Codex (`codex exec -s read-only`), high
- Checks run (command → exit code):
  - `just check` → 0 on `5d9d6a0` (42 unit tests, 54 browser tests, including the 3 acceptance browser tests).
  - `just check` → 0 after the review fix (43 unit tests, 54 browser tests).
  - `git diff e3801b9 -- <acceptance paths>` → empty both times.
- Pre-existing failures: none
- Review rounds: round 1 on `5d9d6a0` → `/tmp/claude-1000/s/297716548770/scratchpad/webcol-M1-review-1.md`: one minor finding, no blocking or major ones. No second round requested: the fix only changes collection data, and a new test covers it.
- Findings and dispositions:
  - **Confirmed (minor):** two-colour palettes in website collections open Website colours in text mode, without the accent their collection intro promises. Codex flagged Wada #60 in High-contrast accessible UI. The host found the same problem with #52 (Dark mode interfaces) and with #109, #113 and #60 (Editorial and warm paper).
  - **Fix:** a new regression test, "every palette in a website collection opens Website colours with an accent", failed first. The five palettes were then replaced with 3–4 colour Wada palettes: #232, #256, #166, #336 and #151. Each opens in site mode with an accent and meets its intro's contrast claim (7.5:1 or better).
- Approved deviations from the plan: none. Existing tests changed with stated reasons:
  - The page and sitemap counts include the 11 new pages.
  - The empty-filter recovery browser test serves Wada data whose Bold four-colour combinations are trimmed to three swatches. Real data no longer leaves any source, count and style combination empty. All of the test's assertions are unchanged.
- Residual risks and blockers:
  - Warm Neutral clears the 24-match threshold with 26 palettes, a margin of 2.
  - Collection membership and Wada tags are editorial picks by the host; the maintainer may want to spot-check them.
  - `renderSite` skips unknown collection IDs instead of throwing, so it still renders partial fixtures; the acceptance test catches unknown IDs in the real data.
- Commit / PR: `5d9d6a0` (implementation), `9514340` (review fix), `f5df43e` (1.8.0); PR stacked on #16 (base `feat/encyclopedia-unification`)
- Merged into `main` as `c97c40a` in PR #17 after retargeting to `main` and passing the required GitHub Actions check on rerun.

## M2 — Upgrade colour pairing recommendations and fill everyday colour gaps

Status: merged
Risk: medium (approved 2026-12-13)
Depends on: M0 (merged)
PR unit: M2

- Base SHA / branch: `c97c40a321fc57c607ee2f5bc3060efba355c640` (`main`) → `feat/m2-colour-pairings`.
- Baseline checks: `just check` → 0 (TypeScript, 43 unit tests, production build and 54 browser tests).
- Pre-existing failures: none in the baseline run.
- Route audit: the generated sitemap has 159 Wada and 139 CSS colour detail URLs. Eleven slugs occur in both namespaces, including `olive`. All nine everyday colour slugs listed as gaps in M2 lack an exact detail URL in both namespaces.
- Plan decisions: check full canonical path uniqueness and preserve manual colour selection in both studios.
- Plan challenge: Claude (high effort) confirmed the nine free routes and existing editor role constraints. Use current share links, preserve the Wada index and its frozen M1 test by surfacing new pages from the homepage, reuse existing swatches for dusty rose and rust, and identify nearest-Wada palette matches. The challenge proposed new HEX values, a fixed number of results in every group, and dropping Paint links for text pairings. The existing swatches and both studio previews satisfy the milestone without those changes.
- Acceptance tests: Claude (high effort) wrote `tests/m2-colour-pairings.acceptance.test.ts` from the plan and public interfaces. Frozen at `e4ce768a6151040bda4eaf8f60336839a210a3be`.
- Red run: `node --experimental-strip-types tests/m2-colour-pairings.acceptance.test.ts` → 1 on the base implementation. Four preservation checks passed and 13 checks failed for the missing pages or pairing recommendations.
- Candidate checks: `just check` → 0 (61 unit tests, including all 17 acceptance tests, production build and 54 browser tests). `git diff --exit-code e4ce768 -- tests/m2-colour-pairings.acceptance.test.ts tests/m1-collections.acceptance.test.ts` → 0.
- Manual choice check: local Playwright smoke → 0. Sage green fit a 320-pixel viewport, and its recommended pair opened with the displayed HEX values in both studios. Both accepted a different HEX via their existing edit controls.
- Review round 1: Claude (high effort) reviewed `da9d1f2f4cbae705acfbc68bd4316ebbc67cb035`. Its report is in `/tmp/swatchproof-m2-review-da9d1f2.md`.
- Confirmed and fixed: nearest-Wada co-occurrence now credits the source shade. Harmonious partners prioritise related hues and neutrals, while the contrasting group prefers distinct partners and useful UI contrast. Paint links use the ceiling for lighter tonal partners and the feature wall for darker ones.
- Regressions: the ranking and Terracotta page checks failed before the fixes and passed afterwards. An audit of all 307 colour pages found zero false exact-palette attributions, zero darker ceiling recommendations, and zero identical or doubly overlapping harmony and accent lists. One hue-based accent remains below 1.1:1, down from 63 in the review. Its ratio is shown.
- Revised checks: `just check` → 0 on `9f62a3d` (63 unit tests and 54 browser tests). The Sage green manual-colour smoke passed again.
- Review round 2: Claude (high effort) reviewed `9f62a3dc784ea394a32f338763ccfd2de73695d6` and found no blocking or major issues. Its three minor findings are in `/tmp/swatchproof-m2-review-9f62a3d.md`.
- Confirmed and fixed: text previews reuse the accessible text colour for accents instead of carrying the starter accent. Harmony recommendations prefer partners that the tonal group has not already shown. The README documents everyday pages, groupings, and share images. Both behaviour regressions failed before the fixes and passed afterwards.
- Review round 3: Claude (high effort) reviewed `6a741b1eb8c44b8238b88182e131a8861825d64a`, found no blocking or major issues, and confirmed the acceptance criteria. The report is in `/tmp/swatchproof-m2-review-6a741b1.md`.
- Confirmed and fixed: accent recommendations prefer colours outside the companion groups at the same contrast level. Same-hue tonal steps keep chroma close to the base. The Beige and Cream regressions failed before these narrow ranking changes and passed afterwards.
- Handoff candidate: `52a6e6ad8c2772b7ddf8826b68cbc9f8c7a87505`. The two ranking refinements after the last independent review were verified by the regression tests, full suite, and an audit of 307 colour pages.
- Final checks: `just check` → 0 (66 unit tests, including all 17 frozen M2 tests, production build and 54 browser tests). The M1 and M2 frozen files match their committed versions. The local browser smoke passed after the final changes, including manual HEX edits in both studios and the accessible text preview.
- Residual guidance: one hue-based accent on Light Pinkish Cinnamon has a displayed contrast of 1.04:1. The accessible text recommendations measure the selected colours on the page background. The Website studio reports contrast on its derived card surface separately.
- Merged into `main` as `f5e3b44` in [PR #18](https://github.com/ThomasBury/swatchproof/pull/18).

## M3 and M4 — Practical guides and site checks

The site quality work started at `f5e3b44` on `feat/colour-guides-and-site-quality`. It keeps all 708 existing URLs and adds a guide index and six guides. The M1 and M2 acceptance files are unchanged.

- Three room guides compare ceilings, surfaces and lighting. Three web guides cover light and dark themes, button contrast and the original Wada text pairs. Their figures link to complete studio designs. The Wada download includes all 1,128 comparisons.
- The palette library filters original pairs. Individual palettes show both studios’ colours and an alternate room layout. Each of the ten collections compares two of its members. The 307 colour references show the actual text pairing beside the codes.
- The editors reserve space during startup. The website studio starts with a pink that passes all eleven AA checks in both themes. The previous orchid design remains available as a named palette and by share link.
- Advertising stays off the homepage, studio and preset routes, About and Privacy. The five navigation indexes are also ad-free. With a client configured, the homepage carries a verification meta tag. Only individual guides, collections, palettes and colour references can load the ad script.
- The build tests check the sitemap, incoming links, unique titles and descriptions, canonical and sharing URLs, PNGs and breadcrumbs. Lighthouse covers both editors, the homepage and the Wada study. The [measurement workflow](README.md#measuring-useful-visits) uses aggregate data and adds no tracking code.
- The baseline passed 66 unit tests and 54 browser tests. The 1.10.0 candidate passed `CI=1 just check` with 74 unit tests and 62 browser tests. A separate local build with placeholder publisher and analytics settings verified the advertising boundaries across all 715 HTML files.
- With JavaScript off, both studios and both preset pages load the stylesheet directly on the development server and in the production build. The links to the guides remain available and inactive controls stay hidden.
- The local ad-free `just measure` run measured median mobile LCP of 1,909 ms for paint, 1,958 ms for web and 756 ms for both the homepage and Wada study. The highest CLS across the twelve runs was 0.010. Each editor loaded 50,674 gzipped JavaScript bytes. Neither static page requested a script. These are lab measurements.
