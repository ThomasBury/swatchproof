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
import { contrast } from "../src/colour.ts";
import { unpackCollection, type Combination } from "../src/wada.ts";

const wadaFile = fileURLToPath(new URL("../public/wada-combinations.json", import.meta.url));
const data = JSON.parse(readFileSync(wadaFile, "utf8"));
const collection = unpackCollection(data);
const named = namedCombinations as Combination[];
const wadaSwatches = data.swatches.map(([name, hex]: [string, string]) => ({ name, hex }));
const options = { origin: "https://example.test", cssHref: "/assets/content.css" };
const pages = renderSite(collection, named, wadaSwatches, options);
const byPath = new Map(pages.map((page) => [page.path, page.html]));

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
  assert.equal(pages.length, 3 + 348 + named.length + 159 + 1 + 139 + 2 + 1 + collectionsData.length + 9);
  assert.equal(new Set(pages.map(({ path }) => pageFile(path))).size, pages.length);
  assert.equal(pageFile("/"), "index.html");
  assert.equal(pageFile("/palettes/"), "palettes/index.html");
  assert.equal(pageFile("/palettes/wada-1"), "palettes/wada-1.html");
  for (const { path, html } of pages) {
    assert.match(html, new RegExp(`<link rel="canonical" href="https://example.test${path}" />`));
    assert.equal(html.match(/<h1>/g)?.length, 1, path);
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
  for (const html of byPath.values()) assert.doesNotMatch(html, /adsbygoogle|cloudflareinsights/);
  assert.doesNotMatch(byPath.get("/privacy")!, /AdSense/);
  const client = "ca-pub-1234567890123456";
  const enabled = new Map(renderSite(collection, named, wadaSwatches, { ...options, adsenseClient: client, beaconToken: "0".repeat(32) })
    .map((page) => [page.path, page.html]));
  assert.match(enabled.get("/palettes/wada-1")!, /adsbygoogle\.js\?client=ca-pub-1234567890123456/);
  assert.match(enabled.get("/colours/")!, /adsbygoogle/);
  for (const path of ["/", "/about", "/privacy"]) assert.doesNotMatch(enabled.get(path)!, /adsbygoogle/, path);
  assert.match(enabled.get("/privacy")!, /Google AdSense[\s\S]*Cloudflare Web Analytics|Cloudflare Web Analytics[\s\S]*Google AdSense/);
  for (const html of enabled.values()) assert.match(html, /cloudflareinsights/);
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
