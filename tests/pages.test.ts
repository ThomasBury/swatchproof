import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { oklch } from "culori";
import { loadConfigFromFile, normalizePath } from "vite";
import { decode, neutral } from "../src/design.ts";
import collectionsData from "../src/collections-data.json" with { type: "json" };
import namedCombinations from "../src/named-combinations.json" with { type: "json" };
import { adsTxt, colourEditorLinks, cssColours, cssDisplayName, editorLinks, lightnessScale, pageFile, paintPilotPath, pairResults, palettePath, renderSite, robotsTxt, webPilotPath } from "../src/pages.ts";
import { contrast, suggestions } from "../src/colour.ts";
import { contrastResults, resolveWeb } from "../src/web-preview.ts";
import { unpackCollection, type Combination } from "../src/wada.ts";

const wadaFile = fileURLToPath(new URL("../public/wada-combinations.json", import.meta.url));
const data = JSON.parse(readFileSync(wadaFile, "utf8"));
const collection = unpackCollection(data);
const named = namedCombinations as Combination[];
const wadaSwatches = data.swatches.map(([name, hex]: [string, string]) => ({ name, hex }));
const options = { origin: "https://example.test", cssHref: "/assets/content.css" };
const pages = renderSite(collection, named, wadaSwatches, options);
const byPath = new Map(pages.map((page) => [page.path, page.html]));
const guides = [
  "/guides/wall-and-ceiling-colours",
  "/guides/feature-wall-door-and-floor",
  "/guides/paint-in-different-light",
  "/guides/light-and-dark-website-colours",
  "/guides/button-colour-contrast",
  "/guides/wada-text-contrast",
];

test("studio templates load their stylesheet without running the editor in development", () => {
  // The production build extracts CSS even if only the JavaScript entry imports it.
  for (const tool of ["paint", "web"]) {
    const html = readFileSync(new URL(`../${tool}/index.html`, import.meta.url), "utf8");
    assert.match(html, /<link\b(?=[^>]*rel="stylesheet")[^>]*href="\/src\/style\.css"/, tool);
  }
});

test("the development server tracks Wada data as a Vite config dependency", async () => {
  const configFile = fileURLToPath(new URL("../vite.config.mjs", import.meta.url));
  const loaded = await loadConfigFromFile({ command: "serve", mode: "development" }, configFile);
  assert.ok(loaded?.dependencies.map(normalizePath).includes(normalizePath(wadaFile)));
});

test("featured Wada palettes keep their Style tags and the dev server tracks the M1 data", async () => {
  const configFile = fileURLToPath(new URL("../vite.config.mjs", import.meta.url));
  const loaded = (await loadConfigFromFile({ command: "serve", mode: "development" }, configFile))!;
  const dependencies = loaded.dependencies.map(normalizePath);
  for (const file of ["../src/wada-tags.json", "../src/collections-data.json"])
    assert.ok(dependencies.includes(normalizePath(fileURLToPath(new URL(file, import.meta.url)))), file);
  const featured = (loaded.config.define as { __FEATURED_COMBINATIONS__: Combination[] }).__FEATURED_COMBINATIONS__;
  assert.ok(featured.length > 0);
  for (const combination of featured) assert.deepEqual(combination, collection[(combination.id as number) - 1]);
});

test("the site has one unique page per palette, colour and section", () => {
  assert.equal(pages.length, 3 + 348 + named.length + 159 + 1 + 139 + 2 + 1 + collectionsData.length + 9 + 1 + guides.length);
  assert.equal(new Set(pages.map(({ path }) => pageFile(path))).size, pages.length);
  assert.equal(pageFile("/"), "index.html");
  assert.equal(pageFile("/palettes/"), "palettes/index.html");
  assert.equal(pageFile("/palettes/wada-1"), "palettes/wada-1.html");
  for (const { path, html } of pages) {
    assert.match(html, new RegExp(`<link rel="canonical" href="https://example.test${path}" />`));
    assert.equal(html.match(/<h1>/g)?.length, 1, path);
  }
});

test("structured breadcrumbs match every visible name, destination and position", () => {
  for (const { path, html } of pages) {
    const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    const trail = html.match(/<nav [^>]*aria-label="Breadcrumb">([\s\S]*?)<\/nav>/)?.[1];
    assert.equal(scripts.length, path === "/" ? 0 : 1, path);
    if (path === "/") {
      assert.equal(trail, undefined);
      continue;
    }
    assert.ok(trail, path);
    const items = [...trail.matchAll(/<li\b[^>]*>(.*?)<\/li>/g)].map(([, item], index) => {
      const link = item.match(/^<a href="([^"]+)">(.+)<\/a>$/);
      const name = (link?.[2] ?? item).replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
      return { "@type": "ListItem", position: index + 1, name, item: options.origin + (link?.[1] ?? path) };
    });
    assert.ok(items.length >= 2, path);
    assert.equal(items.at(-1)?.item, options.origin + path);
    assert.deepEqual(JSON.parse(scripts[0][1]), {
      "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items,
    }, path);
  }
});

function guideExamples(path: string) {
  const html = byPath.get(path);
  assert.ok(html, path);
  return [...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)].map(([, figure]) => {
    const [, tool, query] = figure.match(/href="\/(paint|web)\/\?([^"]+)"/) ?? [];
    assert.ok(tool === "paint" || tool === "web", path);
    const design = decode(tool, new URLSearchParams(query.replaceAll("&amp;", "&")));
    assert.ok(design, path);
    return { design, figure };
  });
}

test("six illustrated guides connect the homepage, guide index, both pairing pilots and working studio presets", () => {
  const index = byPath.get("/guides/");
  assert.ok(index);
  for (const path of [...guides, paintPilotPath, webPilotPath]) assert.ok(index.includes(`href="${path}"`), path);
  for (const [i, path] of guides.entries()) {
    assert.ok(byPath.get("/")!.includes(`href="${path}"`), path);
    const html = byPath.get(path)!;
    assert.match(html, /<article\b/);
    assert.doesNotMatch(html, /<script(?! type="application\/ld\+json")/);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(([, id]) => id);
    assert.equal(new Set(ids).size, ids.length, path);
    for (const [, ref] of html.matchAll(/(?:url\(#|href="#)([^")]+)/g)) assert.ok(ids.includes(ref), path + " #" + ref);
    const examples = guideExamples(path);
    assert.ok(examples.length >= 3, path);
    if (i < 3) assert.match(html, /physical (paint )?sample/i);
    for (const [, tool, query] of html.matchAll(/href="\/(paint|web)\/\?([^"]+)"/g)) {
      assert.equal(tool, i < 3 ? "paint" : "web");
      assert.ok(decode(tool, new URLSearchParams(query.replaceAll("&amp;", "&"))), path + query);
    }
    for (const { figure } of examples) assert.match(figure, /<svg\b/);
  }
});

test("room comparisons use the studio suggestions and isolate the lighting change", () => {
  const ceilings = guideExamples(guides[0]).map(({ design }) => design);
  const sage = "#A9B39E";
  const choices = suggestions(sage, "ceiling", sage);
  for (const colour of ["#F3E5D5", ...choices.filter(({ name }) => name !== "Linen").map(({ value }) => value)])
    assert.ok(ceilings.some(({ colours, pair, ceilingMode }) =>
      colours.wall === sage && pair === "ceiling" && colours.ceiling === colour && ceilingMode === "manual"), colour);
  const features = guideExamples(guides[1]).map(({ design }) => design);
  for (const { value } of suggestions(features[0].colours.wall, "feature", features[0].colours.wall))
    assert.ok(features.some(({ colours, pair, floor }) => pair === "feature" && colours.feature === value && floor === features[0].floor));
  assert.ok(features.some(({ door, floor }) => door && floor));
  const light = guideExamples(guides[2]).map(({ design }) => design);
  assert.deepEqual(light.map(({ lighting }) => lighting), ["north", "golden", "evening"]);
  for (const design of light) assert.deepEqual({ ...design, lighting: "north" }, light[0]);
});

test("website guides show measured failures and fixes for the exact active preview", () => {
  const themes = guideExamples(guides[3]);
  const buttons = guideExamples(guides[4]);
  assert.deepEqual(themes.map(({ design }) => design.theme), ["light", "dark", "dark"]);
  assert.deepEqual(themes[0].design.colours, themes[1].design.colours);
  for (const group of [themes, buttons]) {
    for (const { figure, design } of group) {
      const results = contrastResults(resolveWeb(design));
      for (const row of results.filter(({ label }) => group === themes
        ? ["Page text", "Muted card text", "Input border", "Alert icon"].includes(label)
        : ["Button label", "Button fill", "View report text"].includes(label))) {
        assert.ok(figure.includes(row.ratio.toFixed(2) + ":1"), row.label);
      }
    }
    assert.ok(contrastResults(resolveWeb(group[1].design)).some(({ aa }) => !aa));
    assert.ok(contrastResults(resolveWeb(group.at(-1)!.design)).every(({ aa }) => aa));
  }
});

test("the Wada study lists the best original text pair in every qualifying palette, without corrections", () => {
  const html = byPath.get(guides[5])!;
  const rows = [...html.matchAll(/<li[^>]*>([^<]*<a href="\/palettes\/wada-(\d+)"[\s\S]*?)<\/li>/g)];
  const expected = collection.filter(({ swatches }) => pairResults(swatches).some(({ body }) => body));
  assert.equal(expected.length, 135);
  assert.equal(rows.length, expected.length);
  const links = new Map(rows.map(([, row, id]) => [Number(id), row]));
  for (const { id, swatches } of expected) {
    const row = links.get(Number(id))!;
    assert.ok(row, String(id));
    const query = row.match(/href="\/web\/\?([^"]+)"/)![1].replaceAll("&amp;", "&");
    const { background, text } = decode("web", new URLSearchParams(query))!.colours;
    for (const value of [background, text]) assert.ok(swatches.some(({ hex }) => hex.toUpperCase() === value));
    assert.equal(contrast(background, text), pairResults(swatches)[0].ratio);
    assert.ok(row.includes(contrast(background, text).toFixed(2) + ":1"));
  }
});

test("every internal link points to a generated page, an editor or a static file", () => {
  const known = new Set([...byPath.keys(), "/paint/", "/web/", paintPilotPath, webPilotPath, "/wada-license.txt", "/licences.txt", "/mark.svg"]);
  for (const { path, html } of pages)
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g))
      assert.ok(known.has(href) || href.startsWith("/assets/"), `${path} links to ${href}`);
});

test("every curated palette has a rationale note, structured tags, readable pigment names and a stable slug", () => {
  assert.equal(named.length, 32);
  for (const combination of named) {
    assert.equal(typeof combination.id, "string");
    assert.doesNotMatch(String(combination.id), /^Pantone /);
    assert.ok(combination.note && combination.note.trim().length > 10, String(combination.id));
    assert.ok(combination.tags, String(combination.id));
    assert.ok(["Calm", "Bold", "Focused"].includes(combination.tags.mood ?? ""), String(combination.id));
    assert.equal(combination.tags.era, "Contemporary", String(combination.id));
    assert.equal(typeof combination.tags.warmNeutral, "boolean", String(combination.id));
    assert.ok(Array.isArray(combination.tags.use) && combination.tags.use.length > 0, String(combination.id));
    assert.ok(combination.tags.use.every((entry) => typeof entry === "string" && entry.trim().length > 0), String(combination.id));
    for (const swatch of combination.swatches) {
      assert.doesNotMatch(swatch.name, /^(?:P )?\d+(?:-\d+)? (?:C|U|TCX|TPG|TN)$/i, `${combination.id}: ${swatch.name}`);
    }
    assert.ok(byPath.has(palettePath(combination)), palettePath(combination));
  }
  assert.ok(byPath.has("/palettes/pantone-532-c-p-1-1-c-232-u"));
  assert.match(byPath.get("/palettes/pantone-532-c-p-1-1-c-232-u")!, /<h1>Midnight Ink &amp; Orchid Pink colour palette<\/h1>/);
});

test("colour and palette pages connect curated palettes, CSS colour codes and repository links", () => {
  assert.match(byPath.get("/colours/white")!, /href="\/palettes\/developer-docs"/);
  assert.match(byPath.get("/css-colours/white")!, /href="\/palettes\/developer-docs"/);
  assert.match(byPath.get("/css-colours/orchid")!, /href="\/palettes\/malachite-orchid"/);
  const orchidPalettes = byPath.get("/css-colours/orchid")!.match(/<h2 id="palettes-title">([^<]*)<\/h2>/)?.[1];
  assert.match(orchidPalettes ?? "", /^Palettes with Orchid( or .+)?$/, "palettes holding the CSS colour itself are credited to it, not only to the nearest Wada colour");
  assert.match(byPath.get("/css-colours/orchid")!, /colours from palettes that contain Orchid or Lilac, ranked/, "partners from palettes holding Orchid itself are credited to it");
  assert.match(byPath.get("/colours/white")!, /<h2 id="partners-title">Colours paired with White, by contrast<\/h2>/, "curated palette partners are not attributed to Wada");
  assert.match(byPath.get("/palettes/developer-docs")!, /href="\/colours\/white">Paper white<\/a>/);
  assert.match(byPath.get("/palettes/malachite-orchid")!, /href="\/css-colours\/orchid">Orchid<\/a>/);
  assert.match(byPath.get("/palettes/nordic-limewash")!, new RegExp(`href="${paintPilotPath}"`));
  assert.match(byPath.get("/palettes/developer-docs")!, new RegExp(`href="${webPilotPath}"`));
  for (const path of ["/about", "/privacy"]) {
    const html = byPath.get(path)!;
    assert.match(html, /https:\/\/github\.com\/ThomasBury\/swatchproof/);
    assert.doesNotMatch(html, /tintfolio/);
  }
});

test("every sitemap URL is reachable via internal links starting from the homepage", () => {
  const paintHtml = readFileSync(new URL("../paint/index.html", import.meta.url), "utf8");
  const webHtml = readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  const graph = new Map<string, string>([
    ...byPath.entries(),
    ["/paint/", paintHtml],
    ["/web/", webHtml],
    [paintPilotPath, paintHtml],
    [webPilotPath, webHtml],
  ]);
  const sitemapUrls = new Set([...pages.map(({ path }) => path), "/paint/", "/web/", paintPilotPath, webPilotPath]);
  const visited = new Set<string>(["/"]);
  const queue = ["/"];
  while (queue.length) {
    const current = queue.shift()!;
    const html = graph.get(current) ?? "";
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
      if (sitemapUrls.has(href) && !visited.has(href)) {
        visited.add(href);
        queue.push(href);
      }
    }
  }
  assert.deepEqual(visited, sitemapUrls);
});

test("each collection compares two of its members and the dark collection opens the displayed theme", () => {
  const byId = new Map([...named, ...collection].map((combination) => [combination.id, combination]));
  for (const entry of collectionsData) {
    const path = "/palettes/collections/" + entry.slug;
    const examples = guideExamples(path);
    assert.equal(examples.length, 2, path);
    assert.equal(new Set(entry.examples.map(({ id }) => id)).size, 2, path);
    const dark = entry.slug === "dark-mode-interfaces";
    for (const [i, { figure, design }] of examples.entries()) {
      const { id } = entry.examples[i];
      assert.ok(entry.palettes.includes(id), String(id));
      const links = editorLinks(byId.get(id)!);
      const tool = entry.studio === "web" ? "web" : "paint";
      const expected = decode(tool, new URL(links[tool], options.origin).searchParams)!;
      if (dark) expected.theme = "dark";
      assert.deepEqual(design, expected, path);
      if (tool === "web") {
        const tokens = resolveWeb(design);
        assert.ok(figure.includes(tokens.background), path);
        for (const { label, ratio, aa } of contrastResults(tokens)) {
          if (!figure.includes(`<dt>${label}</dt>`)) continue;
          assert.ok(figure.includes(`<dt>${label}</dt><dd>${ratio.toFixed(2)}:1 <b class="${aa ? "pass" : "fail"}"`), path);
        }
      } else assert.ok(figure.includes(design.colours.feature), path);
    }
    if (dark) {
      const hrefs = [...byPath.get(path)!.matchAll(/href="\/web\/\?([^"]+)">Try in dark mode</g)];
      assert.equal(hrefs.length, entry.palettes.length);
      for (const [, query] of hrefs)
        assert.equal(decode("web", new URLSearchParams(query.replaceAll("&amp;", "&")))?.theme, "dark");
    }
  }
});

test("each palette tests its own website roles and offers a second room layout", () => {
  for (const palette of [...collection, ...named]) {
    const path = palettePath(palette);
    const html = byPath.get(path)!;
    const section = html.match(/<section aria-labelledby="samples-title">([\s\S]*?)<\/section>/)?.[1];
    assert.ok(section, path);
    assert.equal(section.match(/<svg\b[^>]*role="img"/g)?.length, 2, path);
    const { paintDesign, webDesign } = editorLinks(palette);
    const query = section.match(/href="\/paint\/\?([^"]+)"/)![1];
    const changed = decode("paint", new URLSearchParams(query.replaceAll("&amp;", "&")))!;
    const colours = palette.swatches.map(({ hex }) => hex.toUpperCase());
    if (colours.length === 4) assert.equal(changed.door, colours[3]);
    else if (colours.length === 3 && colours[2] !== neutral.ceiling) {
      assert.equal(changed.colours.ceiling, neutral.ceiling);
      assert.equal(changed.ceilingMode, "manual");
    } else assert.equal(changed.colours.wall, paintDesign.colours.feature);
    const label = webDesign.mode === "site" ? "View report text" : "Muted card text";
    const check = contrastResults(resolveWeb(webDesign)).find((r) => r.label === label)!;
    assert.ok(section.includes(`${check.ratio.toFixed(2)}:1 and ${check.aa ? "passes" : "fails"}`), path);
  }
});

test("every palette in a website collection opens Website colours with an accent", () => {
  const byId = new Map([...named, ...collection].map((combination) => [combination.id, combination]));
  for (const { slug, studio, palettes } of collectionsData) {
    if (studio !== "web") continue;
    for (const id of palettes) {
      const params = new URL(editorLinks(byId.get(id)!).web, options.origin).searchParams;
      assert.equal(params.get("mode"), "site", `${slug}: palette ${id} opens without an accent`);
      assert.ok(params.has("accent"), `${slug}: palette ${id} has no accent`);
    }
  }
});

test("editor links open the palette's own colours", () => {
  const combination = collection[124];
  const links = editorLinks(combination);
  const paint = decode("paint", new URLSearchParams(links.paint.split("?")[1]))!;
  assert.equal(paint.colours.wall, combination.swatches[0].hex.toUpperCase());
  assert.equal(paint.colours.feature, combination.swatches[1].hex.toUpperCase());
  assert.equal(paint.colours.ceiling, combination.swatches[2].hex.toUpperCase());
  assert.equal(paint.ceilingMode, "auto");
  const web = decode("web", new URLSearchParams(links.web.split("?")[1]))!;
  assert.equal(web.mode, "site");
  for (const { role, hex } of links.assignments) assert.equal(web.colours[role], hex.toUpperCase());
  const pair = editorLinks(collection[0]);
  const webPair = decode("web", new URLSearchParams(pair.web.split("?")[1]))!;
  assert.equal(webPair.mode, "text");
  const paintPair = decode("paint", new URLSearchParams(pair.paint.split("?")[1]))!;
  assert.equal(paintPair.colours.ceiling, neutral.ceiling);
});

test("pair results use the unrounded ratio", () => {
  const [result] = pairResults([{ name: "Grey", hex: "#777773" }, { name: "White", hex: "#FFFFFF" }]);
  assert.equal(result.ratio.toFixed(2), "4.50");
  assert.equal(result.body, false);
  assert.equal(result.large, true);
});

test("Terracotta's recommendations credit the nearest Wada colour and preview darker partners on the feature wall", () => {
  const html = byPath.get("/colours/terracotta")!;
  const recommendations = html.match(/<section aria-labelledby="recommendations-title">[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(recommendations, /Light Brown Drab[^<]*nearest Wada/);
  assert.doesNotMatch(recommendations, /<small>Palette partner<\/small>/);
  assert.match(byPath.get("/colours/sage-green")!, /Warm cream<br><small>Palette partner<\/small>/);
  const previews = [...recommendations.matchAll(/href="(\/paint\/\?[^"]+)"/g)]
    .map(([, href]) => decode("paint", new URL(href.replaceAll("&amp;", "&"), options.origin).searchParams)!);
  const darkPairs = previews.filter(({ colours, pair }) => oklch(colours[pair])!.l < oklch(colours.wall)!.l);
  assert.ok(darkPairs.length > 0);
  assert.ok(darkPairs.every(({ pair }) => pair === "feature"));
});

test("accessible text previews reuse the readable colour for dashboard accents", () => {
  const table = byPath.get("/colours/dusty-rose")!
    .match(/<table aria-label="Accessible text pairings">([\s\S]*?)<\/table>/)![1];
  const links = [...table.matchAll(/href="(\/web\/\?[^"]+)"/g)];
  assert.ok(links.length > 0);
  for (const [, href] of links) {
    const design = decode("web", new URL(href.replaceAll("&amp;", "&"), options.origin).searchParams)!;
    assert.equal(design.colours.accent, design.colours.text);
    assert.ok(contrast(design.colours.accent, design.colours.background) >= 4.5);
  }
});

test("pairing roles offer different partners when alternatives exist", () => {
  for (const [path, otherRole] of [
    ["/colours/mustard", "Harmonious &amp; analogous partners"],
    ["/css-colours/beige", "Contrasting accents"],
  ]) {
    const html = byPath.get(path)!;
    const partners = (heading: string) => {
      const table = html.match(new RegExp(`<table aria-label="${heading}">([\\s\\S]*?)<\\/table>`))![1];
      return [...table.matchAll(/<code>(#[0-9A-F]{6})<\/code>/g)].map(([, hex]) => hex).sort();
    };
    assert.notDeepEqual(partners("Tonal &amp; neutral partners"), partners(otherRole), path);
  }
});

test("pages escape palette names and notes", () => {
  const hostile: Combination = {
    id: '<script>alert("x")</script>',
    note: "<img src=x onerror=alert(1)>",
    swatches: [{ name: "A", hex: "#000000" }, { name: "B", hex: "#FFFFFF" }],
  };
  const html = renderSite([], [hostile], wadaSwatches, options).find(({ path }) => path.startsWith("/palettes/script"))!.html;
  assert.doesNotMatch(html, /<script>alert|<img src=x/);
});

test("advertising and analytics appear only when configured", () => {
  for (const html of byPath.values()) assert.doesNotMatch(html, /google-adsense-account|adsbygoogle|cloudflareinsights/);
  assert.doesNotMatch(byPath.get("/privacy")!, /AdSense/);
  const client = "ca-pub-1234567890123456";
  const enabled = new Map(renderSite(collection, named, wadaSwatches, { ...options, adsenseClient: client, beaconToken: "0".repeat(32) })
    .map((page) => [page.path, page.html]));
  assert.ok(enabled.get("/")!.includes(`<meta name="google-adsense-account" content="${client}"`));
  assert.match(enabled.get("/palettes/wada-1")!, /adsbygoogle\.js\?client=ca-pub-1234567890123456/);
  const adFree = new Set(["/", "/about", "/privacy", "/guides/", "/palettes/", "/palettes/collections/", "/colours/", "/css-colours/"]);
  for (const [path, html] of enabled) {
    assert.equal(html.match(/adsbygoogle\.js/g)?.length ?? 0, adFree.has(path) ? 0 : 1, path);
    assert.equal(html.match(/cloudflareinsights/g)?.length, 1, path);
    assert.equal(html.includes("google-adsense-account"), path === "/", path);
  }
  assert.match(enabled.get("/privacy")!, /Google AdSense[\s\S]*Cloudflare Web Analytics|Cloudflare Web Analytics[\s\S]*Google AdSense/);
  assert.equal(adsTxt(client), "google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
  assert.match(robotsTxt("https://example.test"), /^Sitemap: https:\/\/example\.test\/sitemap\.xml$/m);
});

test("CSS colours get one page per distinct value with readable names", () => {
  const css = cssColours();
  assert.equal(css.length, 139);
  const byKeyword = new Map(css.map((colour) => [colour.keyword, colour]));
  assert.deepEqual(byKeyword.get("darkslategray"), { keyword: "darkslategray", aliases: ["darkslategrey"], name: "Dark slate gray", hex: "#2F4F4F" });
  assert.deepEqual(byKeyword.get("cyan")?.aliases, ["aqua"]);
  assert.equal(cssDisplayName("lightgoldenrodyellow"), "Light goldenrod yellow");
  assert.equal(cssDisplayName("mediumaquamarine"), "Medium aquamarine");
  assert.equal(byKeyword.get("navy")?.hex, "#000080");
  assert.match(byPath.get("/css-colours/navy")!, /<h1>Navy <span class="hex">#000080<\/span><\/h1>/);
  assert.match(byPath.get("/colours/fawn")!, /href="\/css-colours\/[a-z]+"/);
});

test("shade scales and single-colour links keep the colour usable", () => {
  for (const { hex } of cssColours()) {
    const scale = lightnessScale(hex);
    assert.equal(scale.length, 9);
    assert.ok(scale.every(({ hex: value }) => /^#[0-9A-F]{6}$/.test(value)));
    const web = decode("web", new URLSearchParams(colourEditorLinks(hex).web.split("?")[1]))!;
    assert.ok([web.colours.text, web.colours.background].includes(hex) && contrast(web.colours.text, web.colours.background) > 1, hex);
    const paint = decode("paint", new URLSearchParams(colourEditorLinks(hex).paint.split("?")[1]))!;
    assert.equal(paint.mode, "single");
    assert.equal(paint.colours.wall, hex);
  }
});
