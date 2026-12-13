# Swatchproof

[Open Swatchproof](https://swatchproof.com/)

Swatchproof is a static colour explorer with two editors. **Wall paint** opens at `/paint/` with an illustrated sage living room. Try one paint across the walls and ceiling or assign a second colour to the ceiling or feature wall. **Website colours** opens at `/web/` with a sample dashboard. Try a colour pair or edit a full site palette and check its contrast in light and dark previews. The home page at `/` introduces both editors.

The build generates static palette pages (`/palettes/`), thematic collections (`/palettes/collections/`), Wada and everyday colour pages (`/colours/`), CSS named colour pages (`/css-colours/`), plus About and Privacy pages. Colour pages group pairings by use and link each recommendation to both studios. Everyday and CSS colour pages include a nine-step shade scale. Each palette page lists HEX, RGB and OKLCH codes, the WCAG contrast of every pair, suggested website roles and links to either studio. The pages work without JavaScript. [Page generator](src/pages.ts)

## Run locally

Use Node 24, npm and [Just](https://just.systems/man/en/). Swatchproof uses Vite, vanilla TypeScript and Culori and serves its own fonts.

```sh
just install
just serve
```

Open the URL Vite prints. Run `just` to list commands or `just serve 5174` to choose a different port

## Using the studios

Both editors open on **Explore**, where each row shows the palette title or Wada combination number and its pigment names in swatch order. Hover over a row to see its HEX values. Search by HEX, palette or pigment name, Pantone code, or Wada number. Filter by source, swatch count and style. **High Contrast** in Website colours finds palettes whose assigned source text and background already meet 4.5:1. Click or tap a preset to apply it. On a desktop, hover to audition it and move away to return to the active design. **Randomize** uses the current filters, and **Undo** restores the previous palette.

Select a canvas surface or an active swatch to open **Tune**. Edit the HEX, lightness or warmth, see Paint suggestions or Website contrast, and lock any swatches you want to carry into the next preset. With focus on the workspace itself, press Space to randomize, S to swap roles, or Left and Right to cycle through the filtered Wada presets. On a phone you can collapse the palette sheet while you assess the preview.

In Wall paint, **Tune** lets you reassign an extra colour from a palette with three or four swatches. In Website colours, **Guide** in the preview header shows notes for the active palette. The swatch dock shows WCAG and APCA contrast for text and the accent against its background. **Auto-fix** picks the stronger APCA option from white and near-black for a low-contrast button label.

Each editor remembers the last design in the browser tab. A valid share URL takes precedence and includes the active colours, lighting or theme. **Saved swatches** stores up to four designs per editor in the browser for comparison and restore.

- **Paint spec sheet** lists the paint HEX for each surface and the existing floor. Use the print dialog to print it or save a PDF. The lighting presets are approximate. Check a physical sample where the paint will be used. **Tint a photo** works in the browser. A shared link opens the illustrated room with the same design.
- **Export theme** uses the active dashboard colours. Copy or download HEX or OKLCH CSS variables, Tailwind v4 `@theme` CSS, or sRGB DTCG JSON for Figma Variables. [Tailwind theme variables](https://tailwindcss.com/docs/theme) · [Figma mode import](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables/)

Paint suggestions adjust OKLCH lightness and chroma, then map each suggestion into sRGB before checking for duplicates. Web contrast also uses the final sRGB values. It checks body and large text against AA and AAA and required borders and icons against 3:1 AA. Pass decisions use the full ratio. For example, `#777773` on white displays 4.50:1 and fails body AA. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

The 348 numbered palettes keep Sanzo Wada’s swatch names, HEX values and swatch order from upstream revision `c142bd0bc8049ea48db4da5eb397981f047e8ef4`. Bold and Warm Neutral use reviewed tags on curated palettes and on Wada palettes, which are seeded from OKLCH chroma and hue and checked by hand. [Starting palettes](src/examples.json) · [Named palettes](src/named-combinations.json) · [Wada style tags](src/wada-tags.json) · [Collections](src/collections-data.json) · [Wada dataset](https://github.com/mattdesl/dictionary-of-colour-combinations/tree/c142bd0bc8049ea48db4da5eb397981f047e8ef4) · [MIT notice](public/wada-license.txt)

## Verify a release

```sh
just install-browser
just check
```

`just check` runs TypeScript, unit tests, the production build and browser tests. The browser suite serves `dist/` on port 4173. Run `PW_CHANNEL=chrome just test-browser` to use installed Google Chrome. The sole GitHub Actions workflow runs these checks on pull requests.

Run `just preview` and then `just measure` in another terminal for the production build’s performance check. The script measures three cold loads per editor with Lighthouse mobile emulation and simulated throttling. The budgets are 75,000 gzip bytes of initial JavaScript and 2,500 ms median largest contentful paint (LCP). Set `CHROME_PATH` to an installed browser if discovery needs a hint.

The build generates both pairing pages from the editor templates. Their pairing guidance is readable without JavaScript. The site includes clean canonical URLs in its sitemap and uses the same canonicals for shared query variants. `robots.txt` points to the sitemap.

### Share images

Each palette, collection, and colour detail page gets a landscape preview for shared links and a portrait image for **Save to Pinterest**. The build renders both PNGs from the page’s swatches and bundled fonts. Dev and production builds reuse cached images in `node_modules/.cache/swatchproof-images/`.

To claim `swatchproof.com` on Pinterest using an HTML tag, set `SWATCHPROOF_PINTEREST_VERIFY` in Cloudflare **Settings → Builds → Variables** to the 32-character value of the tag’s `content` attribute. The save links work without this variable. [Claim your website on Pinterest](https://help.pinterest.com/en/business/article/claim-your-website)

### Analytics and advertising

Both are off unless you set a build variable. Set them in Cloudflare **Settings → Builds → Variables**.

| Variable | Effect |
| --- | --- |
| `SWATCHPROOF_CF_BEACON_TOKEN` | Adds cookie-free Cloudflare Web Analytics to every page. Create the site in **Analytics & Logs → Web Analytics** and copy its 32-character token. |
| `SWATCHPROOF_ADSENSE_CLIENT` | Your AdSense ID, such as `ca-pub-0000000000000000`. Adds the AdSense tag to palette and colour pages only, emits `/ads.txt` and adds the advertising section to the privacy page. The editors, home, About and Privacy pages never load ads. |

Add `swatchproof.com` to your AdSense sites list. Google reads `https://swatchproof.com/ads.txt`. Check that AdSense reports it as found and that the site reaches **Ready** before you rely on ad revenue. [AdSense site management](https://support.google.com/adsense/answer/12131223) · [ads.txt crawler requirements](https://support.google.com/adsense/answer/7679060)

In AdSense, use Auto ads and turn on a Google-certified consent message for the EEA, the UK and Switzerland under **Privacy & messaging**. Use the same build variables when running the browser tests. `just measure` fails on external scripts, so measure a build without these variables.

## Deploy with Cloudflare Workers

The production origin is `https://swatchproof.com`. Register the domain in the same Cloudflare account first: `wrangler.toml` attaches it as a Workers custom domain on deploy and the deploy fails without it. The production `workers.dev` URL is off, so the site has one address. Workers Static Assets serves `dist/` with a real 404 for unknown URLs. To set up the **tintfolio** Worker, connect the repository under **Workers & Pages → Create → Import a repository**. [Workers custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Static asset routing](https://developers.cloudflare.com/workers/static-assets/routing/)

| Setting | Value |
| --- | --- |
| Git repository | `ThomasBury/swatchproof` |
| Production branch | `main` |
| Root directory | Repository root |
| Build command | `npm run build` |
| Deploy command | `npx --no-install wrangler deploy` |
| Preview command | `npx --no-install wrangler preview` |
| Build variables | `NODE_VERSION=24`, `SWATCHPROOF_ORIGIN=https://swatchproof.com` |

Enable **Builds for Preview branches**. Preview URLs stay on `workers.dev` and send `X-Robots-Tag: noindex`. Wrangler is pinned in `package.json` and `package-lock.json`. Require the `build` GitHub Actions job on an up-to-date branch and require a pull request to merge to `main`, including for administrators. [Workers Previews](https://developers.cloudflare.com/workers/previews/) · [GitHub protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)

Before handing over a release, check the single GitHub workflow and Cloudflare Preview on the PR. After merging, confirm one production deployment in Cloudflare and smoke-test the home page, a palette page, both editors and a shared link.

After the first production deploy, verify `swatchproof.com` as a Domain property in Google Search Console and submit `https://swatchproof.com/sitemap.xml`.

To roll back, open **Workers & Pages → tintfolio → Deployments**, select the last known-good version’s menu and choose **Rollback**. Confirm the new active deployment and open both editors. [Cloudflare rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)
