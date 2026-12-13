# Swatchproof — Product Development and Organic Growth Plan

The central principle is that **SEO is a consequence of building useful products and answering real questions, not an exercise in generating pages for Google.**

Swatchproof attracts users by helping them make colour decisions, retains them through interactive visualization, and monetizes their visits without degrading the experience.

---

## 1. Mission

- **Repository:** [https://github.com/ThomasBury/swatchproof](https://github.com/ThomasBury/swatchproof)
- **Production:** [https://swatchproof.com](https://swatchproof.com)

Develop Swatchproof into a comprehensive, fast, and reliable colour exploration platform that helps people discover, understand, combine, and visualize colours in practical contexts.

The business objective is to maximize sustainable organic traffic and advertising revenue by solving genuine user problems. The product must be useful even if search engines and advertising did not exist.

### Product principles

- Solve a specific user problem with every page and feature.
- Provide actionable answers rather than generic descriptions.
- Differentiate through interactive visualization and scientifically sound colour calculations.
- Reuse the existing colour engine, datasets, and rendering capabilities.
- Keep the website lightweight, accessible, and visually coherent.
- Make content discoverable through search engines and shareable on visual platforms.
- Monetize without obstructing the user's primary task.
- Measure outcomes before scaling development.

Do not generate content solely to target keywords. Do not introduce features merely because competitors have them.

---

## 2. Target users and problems

| User                  | Problem                                                        | Swatchproof solution                            |
| --------------------- | -------------------------------------------------------------- | ----------------------------------------------- |
| Homeowner             | I don't know whether these colours work together in my room.   | Interactive wall paint visualization (`/paint/`) |
| Homeowner             | What colours go with my existing furniture or wall colour?     | Curated pairings and room previews              |
| Interior designer     | I need coherent colour combinations for a project.             | Thematic palettes and printable specifications  |
| Creative professional | I need inspiration for a particular style or mood.             | Curated palette collections                     |
| Colour enthusiast     | I want to identify and understand a particular colour.         | Colour encyclopedia (`/colours/`, `/css-colours/`) |
| Web designer          | I need a coherent website colour scheme.                       | Interactive website visualization (`/web/`)     |
| Developer             | I need accessible colour combinations and usable colour codes. | WCAG/APCA contrast checks and theme exports     |

These problems define the product scope. Search queries are evidence of user demand, not the product specification itself.

---

## 3. Product architecture and current baseline

The site is organized around four complementary pillars. Any change must build on what is already implemented in the repository (`688` indexable URLs in `sitemap.xml`):

### A. Wall Paint Studio (`/paint/`)

- **Existing capabilities:** Single-colour and pair modes (`ceiling` or `feature` wall) across three illustrated rooms (`living`, `bedroom`, `kitchen`) and three lighting presets (`north`, `golden`, `evening`); independent floor and door colours; OKLCH-based ceiling and feature-wall suggestions (`suggestions` in `src/colour.ts`); printable paint spec sheet (`sheet` in `src/export.ts`); client-side photo recolouring (`src/photo.ts`); up to four saved swatches in `localStorage`.
- **Existing static entry points:** `/paint/` and the pilot pairing page `/wall-paint/sage-green-and-warm-cream-living-room`.
- **Constraint:** Clearly distinguish illustrative previews and lighting presets from physically accurate paint simulations; encourage physical sampling in the room.

### B. Palette Inspiration (`/palettes/`)

- **Existing capabilities:** 348 combinations from Sanzo Wada's *A Dictionary of Color Combinations* (`public/wada-combinations.json`) and 32 named palettes (`src/named-combinations.json`), plus 6 studio starter examples (`src/examples.json`). Each palette page (`/palettes/wada-1`..`wada-348` and `/palettes/<slug>`) renders HEX, RGB, and OKLCH values, unrounded WCAG 2.2 pairwise contrast tables (`pairResults`), automatic website role assignments (`assignWeb`), `:root` CSS custom properties, related palettes sharing HEX values, 1200×630 Open Graph and 1000×1500 Pinterest PNGs, and one-click links to `/paint/` and `/web/`.
- **Identified gaps to fix:**
  - *Fixed in Milestone 0:* 28 of the 32 entries in `src/named-combinations.json` lacked `note` rationales and 27 lacked `tags`; 10 entries (`lines 176–262`) used raw Pantone strings as titles.
  - *Fixed in Milestone 1:* no curated thematic collection pages existed, and the studio `Style` filter matched only 16 `Bold` and 8 `Warm Neutral` palettes, all from the 32 curated palettes, because the 348 Wada palettes carried no Style tags.

### C. Colour Encyclopedia (`/colours/` and `/css-colours/`)

- **Existing capabilities:**
  - 159 Wada colour pages (`/colours/<slug>`) with HEX, RGB, OKLCH, white/black text contrast advice, Wada partner colours ranked by contrast, Wada palettes containing the colour, 6 nearest Wada colours by Oklab Euclidean distance (`oklabDistance`), and the nearest CSS named colour.
  - 139 distinct CSS named colour pages (`/css-colours/<keyword>`, collapsing `grey`/`aqua`/`fuchsia` aliases) with keyword aliases, HEX, RGB, HSL, OKLCH, a 9-step OKLCH lightness scale (`lightnessScale`), CSS variable output, nearest Wada colour and its partners, readable text pairing (`textPairing`), and 6 nearest CSS colours.
- **Identified gaps to fix:**
  - *Fixed in Milestone 0:* `colourPage` and `cssColourPage` (`src/pages.ts:393, 465`) only searched `collection` (348 Wada combinations) and ignored `named` (`src/named-combinations.json`).
  - *Fixed in Milestone 0:* `codesTable` (`src/pages.ts:279`) only linked palette swatches to `/colours/` if an exact Wada HEX matched; swatches that exactly match a CSS named colour now link to `/css-colours/<keyword>`.
  - Still open: swatches that match neither exactly (for example Nordic Limewash's Soft sage) stay unlinked, even when a similar Wada colour exists.
  - Partner colours are sorted solely by WCAG contrast ratio (`sort((a, b) => b.ratio - a.ratio)`), which puts black or white first and buries tonal, analogous, and accent pairings.
  - Common interior/design colour terms already defined in `src/colour-name.ts:21–38` (such as `sage-green`, `terracotta`, `burgundy`, `taupe`, `charcoal`, `cream`, `dusty-rose`, `mustard`, `rust`) have no dedicated encyclopedia/pairing pages because they are neither Wada pigment names nor CSS keywords.

### D. Web Design Studio (`/web/`)

- **Existing capabilities:** Text-pair and full site-palette modes previewed on a sample dashboard in light and dark themes; unrounded WCAG 2.2 checks for body text (4.5:1 AA, 7:1 AAA), large text, required input borders, and icons (3:1 AA); APCA lightness contrast (`Lc`) with reference font-size tables and `Auto-fix` for button labels; theme exports (`src/export.ts`) in CSS variables (HEX), CSS variables (OKLCH), Tailwind v4 `@theme static`, and sRGB DTCG JSON for Figma Variables.
- **Existing static entry points:** `/web/` and the pilot pairing page `/website-colours/high-contrast-cream-and-plum-palette`.

---

## 4. Architecture constraints and resolved decisions

1. **Extend the existing TypeScript + Vite static generator (`src/pages.ts`).** Do not introduce a CMS, database, client-side routing framework, or paid external services. Keep static content usable without JavaScript (`content.css`).
2. **Generate all new content pages through `src/pages.ts`, not `vite.config.mjs` `pilotHtml`.** Static pages rendered by `src/pages.ts` ship zero first-party JavaScript, support optional AdSense (`ads: true`), and are tested in milliseconds by `tests/pages.test.ts`. Keep the two existing `pilots` routes working so current URLs and browser tests remain green, but do not create new `pilotHtml` editor clones.
3. **Preserve studio viewport budgets.** `tests/browser/editors.spec.ts:656–734` enforces a strict `52px` app bar height on `/web/` at desktop sizes, requires `#studio` and the guide links of both studios to fit 100% within desktop viewports (`1440×900`, `1280×720`), and requires the guide links and `#role-strip` to fit within the compact `1280×450` viewport. Treat the same budget as a design constraint for `/paint/` and for `#studio` at compact sizes, even where no test enforces it yet. Do not add navigation links to the studio `<header>`; expose new collections and guides through static page navigation (`src/pages.ts`), the homepage (`/`), and the studio `<nav class="wrap site-links">` footer.
4. **Do not cannibalize existing colour URLs.** Never create separate "what colours go with X" pages for colours already present in `/colours/<slug>` or `/css-colours/<keyword>`. Upgrade the pairing sections on those 298 existing pages and add dedicated pages only for high-demand everyday colour terms missing from both sets.
5. **Preserve URL stability and attribution.** Do not break existing public URLs in `sitemap.xml`. Preserve Sanzo Wada swatch names, HEX values, swatch order, and MIT attribution (`public/wada-license.txt`).
6. **Keep PNG share-image generation bounded.** Every `Page` with an `image: ImageSpec` renders two PNGs via Resvg (`og` at 1200×630 and `pin` at 1000×1500). Reuse cached images and only attach new `ImageSpec` objects to canonical collection and colour pages.

---

## 5. Implementation sequence and milestones

Complete and validate one milestone at a time using `just check`.

### Milestone 0 — Codebase data hygiene and encyclopedia unification (P0)

**Status:** Complete. Every deliverable below is implemented (PR #16).

**Objective:** Fix the data and internal-linking disconnects between `src/named-combinations.json`, `src/examples.json`, and `src/pages.ts` before adding new collections or guides.

**Dependencies:** None.

**Deliverables:**
1. **Complete metadata in `src/named-combinations.json`:**
   - Add concise, actionable editorial `note` rationales and structured `tags` (`mood`, `era`, `use`, `warmNeutral`) to all 32 curated palettes.
   - For the 10 Pantone-coded entries (`src/named-combinations.json:176–262`), preserve their existing canonical paths (`/palettes/pantone-...`) via an optional `slug` property on `Combination` (`src/wada.ts:14–20`) while giving them descriptive display titles and readable pigment names.
2. **Connect curated palettes to colour pages in `src/pages.ts`:**
   - Pass `all` (`[...named, ...collection]`) instead of `collection` into `colourPage` and `cssColourPage` so Wada and CSS colour pages list matching curated palettes alongside Wada combinations.
   - In `codesTable` (`src/pages.ts:274–287`), link palette swatches to `/colours/<slug>` when a Wada HEX matches, or to `/css-colours/<keyword>` when a CSS named colour HEX matches.
3. **Fix broken links and orphaned routes:**
   - Update `https://github.com/ThomasBury/tintfolio` to `https://github.com/ThomasBury/swatchproof` on `/about` and `/privacy` (`src/pages.ts:611, 637`).
   - Link `/css-colours/` and the two pilot pairing pages from the relevant hub pages (`/`, `/palettes/`, `/colours/`) and the studio `site-links` footer (`paint/index.html`, `web/index.html`), and cross-link the pilot pages with `/palettes/nordic-limewash` and `/palettes/developer-docs`.

**Verification checks:**
- `just check` passes.
- Unit test in `tests/pages.test.ts` asserts that every entry in `src/named-combinations.json` has a non-empty `note` and valid `tags`.
- Unit test in `tests/pages.test.ts` verifies that every URL in `sitemap.xml` is reachable via `<a href="...">` links starting from `/`.

---

### Milestone 1 — Curated thematic collections and studio filter alignment (P0)

**Objective:** Help users find palettes by aesthetic, mood, room, or interface use case both on static collection pages and inside the studio `Explore` drawer.

**Dependencies:** Milestone 0.

**Risk:** Medium. **PR unit:** M1, stacked on the Milestone 0 branch (`feat/encyclopedia-unification`).

**Approved decisions (2026-12-09)** — these define the interface tests target:
- **Collection data:** `src/collections-data.json` is a JSON array of 8–10 objects `{ "slug", "title", "description", "intro", "studio", "palettes" }`. `slug` is unique lowercase kebab-case; `studio` is `"paint"` or `"web"`; `palettes` holds 6–12 unique `Combination["id"]` values: numbers are Wada IDs (1–348), strings are `id`s from `src/named-combinations.json`.
- **Collection URLs:** an index at `/palettes/collections/` listing every collection, and one page per collection at `/palettes/collections/<slug>`, both returned by `renderSite` (signature unchanged), with breadcrumbs `Palettes › Collections`. No collection slug or index may collide with an existing palette URL.
- **Collection page content:** an `<h1>` with the collection title, the editorial `intro`, a link to every member palette's `palettePath`, and for every member a `Try on walls` link to `/paint/?…` and a `Preview on a website` link to `/web/?…` that decode to that palette's colours; one `ImageSpec` share image per collection page (none on the index).
- **Surfacing:** `/` and `/palettes/` link to every collection page; every palette page links to every collection that contains it.
- **Wada Style tags:** reviewed Wada ID lists in `src/wada-tags.json` as `{ "bold": number[], "warmNeutral": number[] }`, seeded from an OKLCH rule and checked by hand; `public/wada-combinations.json` stays unchanged. `unpackCollection` adds `mood: "Bold"` to Wada combinations listed in `bold` and `warmNeutral: true` to those listed in `warmNeutral`, keeping `era: "Early Shōwa"`.
- **"Genuinely useful" filters:** in both `/paint/` and `/web/`, the Explore drawer's `Style: Bold` and `Style: Warm Neutral` filters (all sources, any swatch count) each match at least 24 palettes (one full results page), and every match carries the selected tag.

**Deliverables:**
1. **Version-controlled collection definitions (`src/collections-data.json` or typed module):**
   - Define 8–10 curated collections referencing existing `Combination["id"]` values (no duplicated HEX arrays):
     - *Interiors & aesthetics:* Warm Neutrals, Sage & Olive Greens, Earthy Terracotta & Clay, Burgundy & Deep Wine, Japanese Vintage (Early Shōwa Wada highlights), Coastal & Muted Blues, Dark & Moody.
     - *Web & UI:* High-Contrast Accessible UI, Dark Mode Interfaces, Editorial & Warm Paper.
   - Each collection includes: stable `slug`, `title`, `description`, editorial `intro` explaining what characterizes the collection and where to use it, recommended studio (`paint` or `web`), and 6–12 curated palette IDs.
2. **Static collection pages in `src/pages.ts`:**
   - Render each collection page with its editorial explanation, palette cards, direct studio preview links (`Try on walls` / `Preview on a website`), and one `ImageSpec` share image per collection.
   - Surface collections on `/palettes/` and `/`, and link each individual palette page (`/palettes/...`) back to every collection it belongs to.
3. **Populate studio filter tags (`src/collection.ts`, `src/wada.ts`):**
   - Expand reviewed tags across curated and representative Wada palettes so filtering by `Style: Bold` or `Style: Warm Neutral` in `/paint/` and `/web/` returns a genuinely useful set of combinations.

**Verification checks:**
- `just check` passes (including Playwright filter and desktop/mobile layout tests).
- Unit tests in `tests/pages.test.ts` assert that:
  - Every palette ID referenced in a collection resolves to an existing `Combination`.
  - Every collection contains at least 6 palettes and non-empty editorial copy.
  - No duplicate canonical palette detail pages are introduced.

---

### Milestone 2 — Upgrade colour pairing recommendations and fill everyday colour gaps (P0)

**Objective:** Answer "What colours go with [colour]?" with role-specific, explainable combinations and immediate studio previews rather than raw WCAG contrast tables.

**Dependencies:** Milestone 0.

**Risk:** Medium. **PR unit:** M2.

**Deliverables:**
1. **Role-grouped pairing recommendations in `src/pages.ts` and `src/colour.ts`:**
   - On `/colours/<slug>` and `/css-colours/<keyword>` pages, retain the WCAG text-contrast column for legibility, and organize recommended pairings using OKLCH (`l`, `c`, `h`), `suggestions(...)`, and Wada/curated co-occurrence into practical roles:
     - **Tonal & neutral partners** (wall/ceiling or background/surface pairings with low chroma or same-hue lightness steps).
     - **Harmonious & analogous partners** (nearby OKLCH hue or multi-palette Wada partners).
     - **Contrasting accents** (feature wall, door, or UI button accent pairings).
     - **Accessible text pairings** (foreground/background pairs with unrounded WCAG contrast `≥ 4.5:1`).
   - Provide one-click links for recommended combinations that open `/paint/?mode=pair...` and `/web/?mode=site...` with those colours assigned to meaningful roles.
   - Keep both recommended HEX values in each preview. Use wall and ceiling or wall and feature in Paint, and background with accent or text in Website. The Website surface colour follows the background as it does today.
   - Preserve manual colour selection in both studios and keep existing share links working.
2. **Curated pages for missing everyday design colours:**
   - Audit high-demand everyday colour names against the existing 159 `/colours/` and 139 `/css-colours/` slugs.
   - Where a canonical page already exists (`navy`, `olive`, `beige`, `lavender`, `forestgreen`, `olive-green`), enrich that page and link synonyms to it.
   - Add dedicated pages for `sage-green`, `terracotta`, `burgundy`, `taupe`, `charcoal`, `cream`, `dusty-rose`, `mustard`, and `rust` under `/colours/<slug>`. Use the existing Swatchproof reference colours, with Flower Market’s Flamingo Plume as the dusty rose sample and the Burnt Orange reference as the rust sample. Each page has HEX/RGB/HSL/OKLCH codes, a 9-step OKLCH lightness scale, role-grouped pairings, matching palettes from `all`, and direct studio links. Identify any nearest-Wada matches as such.
   - Link the everyday colour pages from the homepage. Preserve the Wada index and CSS colour routes.

**Verification checks:**
- Unit tests in `tests/colour.test.ts` and `tests/pages.test.ts` verify:
  - Every canonical colour URL has a unique full path. Preserve the existing Wada and CSS paths, including shared slugs in their distinct namespaces.
  - Every studio preview link on every colour page decodes cleanly via `decode("paint", ...)` and `decode("web", ...)`.
  - All contrast badges match unrounded WCAG 2.2 ratios.

---

### Milestone 3 — Practical interior and web design guides (P1)

**Objective:** Help homeowners and web designers translate colour inspiration into concrete decorating and UI decisions.

**Dependencies:** Milestones 1 and 2.

**Deliverables:**
1. **Static guides rendered by `src/pages.ts`:**
   - Create 4–6 practical guides using `content.css` and inline SVG swatches/illustrations (no editor JS bundle required on the guide page itself), each with multiple one-click presets into `/paint/` or `/web/`:
     1. *Selecting wall and ceiling combinations* (when to use warm cream/chalk vs tonal tint ceilings, grounded in `suggestions(wall, "ceiling", ...)`).
     2. *Using a feature wall and coordinating door/floor colours* (tonal, deep, and shifted accents relative to existing timber/tile floors).
     3. *How north daylight, golden hour, and warm evening light affect wall colours* (with links directly to `/paint/?lighting=north|golden|evening`).
     4. *Building accessible light and dark mode website palettes* (coordinating background, surface, primary/muted text, and 3:1 borders/icons in `/web/`).
   - Connect the existing pilot pages (`/wall-paint/sage-green-and-warm-cream-living-room` and `/website-colours/high-contrast-cream-and-plum-palette`) into the guide navigation.
   - Explicitly remind readers on interior guides that screen colours and lighting presets are approximations and that physical paint samples should be tested in the room.

**Verification checks:**
- `just check` passes.
- Unit tests in `tests/pages.test.ts` verify that every studio deep link in every guide decodes into a valid `Design` state.
- Browser test in `tests/browser/editors.spec.ts` confirms guides render completely with `javaScriptEnabled: false` and their studio preset links apply the expected colours on click.

---

### Milestone 4 — Technical SEO regression suite, performance guardrails, and analytics (P1)

**Objective:** Guarantee technical discoverability, visual search metadata, ad-placement safety, and Core Web Vitals as the page count grows.

**Dependencies:** Milestones 0–3.

**Deliverables:**
1. **Expand SEO assertions in `tests/pages.test.ts` and `tests/browser/editors.spec.ts`:**
   - Assert that `<title>` and `<meta name="description">` are unique across all generated pages.
   - Assert that every emitted `<script type="application/ld+json">` block parses as valid JSON and matches the page's visible breadcrumb trail.
   - Assert that every `og:image` and Pinterest `media` URL maps to an emitted PNG in the build output.
   - Assert that `sitemap.xml` matches the exact set of canonical URLs and that no canonical page has zero incoming internal links.
2. **Maintain performance and monetization guardrails (`scripts/measure.mjs`):**
   - Preserve the selective advertising policy (`ads: false` on `/`, `/paint/`, `/web/`, `/about`, `/privacy`; `ads: true` on palette, colour, collection, and static guide pages when `SWATCHPROOF_ADSENSE_CLIENT` is set).
   - Keep `scripts/measure.mjs` enforcing median mobile `LCP ≤ 2,500 ms` and initial gzipped JS `≤ 75,000 bytes` on `/paint/` and `/web/`, and add a representative static content page check asserting `CLS ≤ 0.1`, `LCP ≤ 2,500 ms`, and zero first-party JS requests on ad-free builds.
3. **Evidence-driven iteration workflow (`README.md`):**
   - Use Google Search Console (queries, impressions, clicks, CTR, Google Images traffic, indexed page count) and Cloudflare Web Analytics (landing pages, referrers, studio entry pageviews) to measure which content clusters drive studio visits.
   - Do not add custom event-tracking beacons or third-party scripts that conflict with `/privacy`.

**Verification checks:**
- `just check` passes.
- `just preview` + `just measure` passes all Lighthouse mobile budgets.
- `tests/pages.test.ts` confirms AdSense and Cloudflare Beacon scripts appear only when configured and never on excluded routes.

---

## 6. Content quality gate

Every new indexable page must pass all checks below before merging:

| Question                                                    | Required answer |
| ----------------------------------------------------------- | --------------- |
| Does it address a specific user problem?                    | Yes             |
| Does it provide a useful answer immediately?                | Yes             |
| Does it offer something beyond generic colour descriptions? | Yes             |
| Are the colour values and unrounded contrast checks exact?  | Yes             |
| Can users immediately test the result in `/paint/` or `/web/`? | Yes          |
| Does it have a distinct purpose from existing `/colours/`, `/css-colours/`, and `/palettes/` URLs? | Yes |
| Would it still be worth publishing without SEO benefits?    | Yes             |
| Is the content appropriately sourced or curated?            | Yes             |
| Does it preserve performance and zero-JS static readability?| Yes             |

---

## 7. Explicit non-goals

Do not:

- Rewrite the website using another JavaScript framework or introduce a CMS/database.
- Generate thousands of AI-written articles or indexable pages for arbitrary RGB/HEX values or filter combinations.
- Create duplicate pairing pages for colours already covered by `/colours/` or `/css-colours/`.
- Add a generic blog without interactive studio tie-ins.
- Add navigation items to the 52px studio `<header>` that break the single-viewport studio layout.
- Add intrusive advertising to `/`, `/paint/`, `/web/`, `/about`, or `/privacy`.
- Add authentication, paid subscriptions, or cookie-based tracking outside the optional AdSense and Cloudflare Web Analytics integrations.

---

## 8. Open decisions to confirm before implementation

1. **Pantone-named palettes in `src/named-combinations.json` (`lines 176–262`):** Keep their existing `/palettes/pantone-...` URLs via an explicit `slug` field while giving them human display titles and editorial notes (recommended for zero broken links), or rename their slugs and configure 301 redirects? **Resolved in Milestone 0:** kept the existing URLs through the `slug` field.
2. **Collection URL path prefix:** Host thematic collections at `/palettes/collections/<slug>` (or `/collections/<slug>`) linked under the `Palettes` navigation pillar? **Resolved 2026-12-09:** `/palettes/collections/<slug>` (see Milestone 1).
