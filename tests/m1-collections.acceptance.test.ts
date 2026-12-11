import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { decode } from "../src/design.ts";
import namedCombinations from "../src/named-combinations.json" with { type: "json" };
import { cssColours, editorLinks, pageFile, palettePath, renderSite } from "../src/pages.ts";
import { unpackCollection, type Combination } from "../src/wada.ts";

const readJson = <T>(relativePath: string): T | undefined => {
  try {
    return JSON.parse(readFileSync(fileURLToPath(new URL(relativePath, import.meta.url)), "utf8")) as T;
  } catch {
    return undefined;
  }
};

type CollectionDefinition = {
  slug: string;
  title: string;
  description: string;
  intro: string;
  studio: "paint" | "web";
  palettes: (number | string)[];
};
type WadaTags = { bold: number[]; warmNeutral: number[] };
type WadaData = { swatches: [string, string][]; combinations: [number, ...number[]][] };

const collectionsValue = readJson<CollectionDefinition[]>("../src/collections-data.json");
const wadaTagsValue = readJson<WadaTags>("../src/wada-tags.json");
const wadaData = JSON.parse(readFileSync(fileURLToPath(new URL("../public/wada-combinations.json", import.meta.url)), "utf8")) as WadaData;
const named = namedCombinations as Combination[];
const wadaSwatches = wadaData.swatches.map(([name, hex]) => ({ name, hex }));
const options = { origin: "https://example.test", cssHref: "/assets/content.css" };
const currentWada = unpackCollection(wadaData);
const pages = renderSite(currentWada, named, wadaSwatches, options);
const paths = pages.map(({ path }) => path);
const byPath = new Map(pages.map((page) => [page.path, page]));
const allPalettes = [...named, ...currentWada];
const byPaletteId = new Map(allPalettes.map((palette) => [palette.id, palette]));
const required = <T>(value: T | undefined, filename: string): T => {
  assert.ok(value, `Required milestone input src/${filename} is missing or invalid; this test needs that file to run.`);
  return value;
};
const hrefs = (html: string) => [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([, href, text]) => ({ href, text: text.replace(/<[^>]*>/g, "").trim() }));
const unescapeHtml = (value: string) => value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">");
const decodedLink = (href: string, tool: "paint" | "web") => decode(tool, new URLSearchParams(new URL(unescapeHtml(href), "https://example.test").search));

test("collection data follows the approved shape, ranges and palette references", () => {
  const collections = required(collectionsValue, "collections-data.json");
  assert.ok(Array.isArray(collections), "src/collections-data.json must contain an array");
  assert.ok(collections.length >= 8 && collections.length <= 10, "expected 8–10 thematic collections");
  const slugs = collections.map(({ slug }) => slug);
  assert.equal(new Set(slugs).size, slugs.length, "collection slugs must be unique");
  for (const collection of collections) {
    assert.match(collection.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `invalid kebab-case slug: ${collection.slug}`);
    assert.ok(["paint", "web"].includes(collection.studio), `${collection.slug}: studio must be paint or web`);
    for (const [field, value] of Object.entries({ title: collection.title, description: collection.description, intro: collection.intro }))
      assert.ok(typeof value === "string" && value.trim().length > 0, `${collection.slug}: ${field} must be non-empty`);
    assert.ok(Array.isArray(collection.palettes) && collection.palettes.length >= 6 && collection.palettes.length <= 12, `${collection.slug}: expected 6–12 palettes`);
    assert.equal(new Set(collection.palettes).size, collection.palettes.length, `${collection.slug}: palette IDs must be unique`);
    for (const id of collection.palettes) assert.ok(byPaletteId.has(id), `${collection.slug}: palette ID ${String(id)} must resolve to a named or Wada palette`);
  }
});

test("collection index and detail pages are generated once at the approved URLs without palette collisions", () => {
  const collections = required(collectionsValue, "collections-data.json");
  assert.equal(paths.filter((path) => path === "/palettes/collections/").length, 1, "collection index must be generated once");
  for (const { slug } of collections) {
    const path = `/palettes/collections/${slug}`;
    assert.equal(paths.filter((candidate) => candidate === path).length, 1, `${path} must be generated exactly once`);
    assert.ok(!allPalettes.some((palette) => palettePath(palette) === path), `${path} collides with a palette URL`);
  }
  const paletteDetailPaths = allPalettes.map(palettePath);
  assert.equal(new Set(paletteDetailPaths).size, paletteDetailPaths.length, "existing canonical palette paths must remain unique");
  for (const path of paletteDetailPaths) assert.equal(paths.filter((candidate) => candidate === path).length, 1, `${path} must remain generated exactly once`);
  assert.equal(new Set(paths.map(pageFile)).size, paths.length, "no generated pages may resolve to the same output file");
});

test("collection pages render member links, decoded studio previews, breadcrumbs and share images", () => {
  const collections = required(collectionsValue, "collections-data.json");
  const index = byPath.get("/palettes/collections/");
  assert.ok(index, "renderSite must include /palettes/collections/");
  assert.equal(index.image, undefined, "the collection index has no share image");
  assert.match(index.html, /<h1>[\s\S]*?<\/h1>/);
  for (const collection of collections) {
    const path = `/palettes/collections/${collection.slug}`;
    const page = byPath.get(path);
    assert.ok(page, `renderSite must include ${path}`);
    assert.ok(page.image, `${path} must have a share image`);
    const heading = page.html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1];
    assert.equal(heading && unescapeHtml(heading.replace(/<[^>]*>/g, "")), collection.title, `${path} h1 must use its collection title`);
    assert.ok(unescapeHtml(page.html).includes(collection.intro), `${path} must include the editorial intro`);
    assert.match(page.html, /aria-label="Breadcrumb"[\s\S]*?<a href="\/palettes\/">Palettes<\/a>[\s\S]*?Collections/);
    for (const id of collection.palettes) {
      const palette = byPaletteId.get(id)!;
      const paletteHref = palettePath(palette);
      assert.equal(hrefs(page.html).filter(({ href }) => href === paletteHref).length, 1, `${path} must link to ${paletteHref} once`);
      const studioLinks = hrefs(page.html).filter(({ href }) => href.startsWith("/paint/?") || href.startsWith("/web/?"));
      const paintLinks = studioLinks.filter(({ href, text }) => text === "Try on walls" && href.startsWith("/paint/?"));
      const webLinks = studioLinks.filter(({ href, text }) => text === "Preview on a website" && href.startsWith("/web/?"));
      assert.equal(paintLinks.length, collection.palettes.length, `${path} needs one Try on walls link per member`);
      assert.equal(webLinks.length, collection.palettes.length, `${path} needs one Preview on a website link per member`);
      const expectedLinks = editorLinks(palette);
      for (const [tool, links, expectedHref] of [["paint", paintLinks, expectedLinks.paint], ["web", webLinks, expectedLinks.web]] as const) {
        const designs = links.map(({ href }) => decodedLink(href, tool));
        assert.ok(designs.every(Boolean), `${path}: every ${tool} preview must decode`);
        const expected = decodedLink(expectedHref, tool);
        assert.ok(expected, `${tool} editorLinks output must decode for ${String(id)}`);
        assert.ok(designs.some((design) => JSON.stringify(design) === JSON.stringify(expected)), `${path}: ${tool} preview for ${String(id)} must decode to editorLinks for that palette`);
      }
    }
  }
});

test("collections surface from the home and palette hubs and link back from every member palette", () => {
  const collections = required(collectionsValue, "collections-data.json");
  const home = byPath.get("/")!;
  const paletteHub = byPath.get("/palettes/")!;
  for (const { slug, palettes } of collections) {
    const path = `/palettes/collections/${slug}`;
    assert.equal(hrefs(home.html).filter(({ href }) => href === path).length, 1, `homepage must link to ${path} once`);
    assert.equal(hrefs(paletteHub.html).filter(({ href }) => href === path).length, 1, `/palettes/ must link to ${path} once`);
    for (const id of palettes) {
      const palettePage = byPath.get(palettePath(byPaletteId.get(id)!));
      assert.ok(palettePage, `member palette ${String(id)} must have a generated page`);
      assert.ok(hrefs(palettePage.html).some(({ href }) => href === path), `${palettePage.path} must link back to ${path}`);
    }
  }
});

test("existing palette and colour URLs remain generated, unique, and internally linked", () => {
  for (const palette of allPalettes) assert.equal(paths.filter((path) => path === palettePath(palette)).length, 1, `existing palette URL ${palettePath(palette)}`);
  const legacyUrls = ["/palettes/", "/colours/", "/css-colours/", ...currentWada.map(palettePath), ...named.map(palettePath)];
  for (const path of legacyUrls) assert.ok(byPath.has(path), `existing URL must remain generated: ${path}`);
  const colourPaths = [
    ...hrefs(byPath.get("/colours/")!.html).map(({ href }) => href).filter((href) => href.startsWith("/colours/") && href !== "/colours/"),
    ...hrefs(byPath.get("/css-colours/")!.html).map(({ href }) => href).filter((href) => href.startsWith("/css-colours/") && href !== "/css-colours/"),
  ];
  assert.equal(colourPaths.filter((path) => path.startsWith("/colours/")).length, wadaSwatches.length);
  assert.equal(colourPaths.filter((path) => path.startsWith("/css-colours/")).length, cssColours().length);
  for (const path of colourPaths) assert.equal(paths.filter((candidate) => candidate === path).length, 1, `existing colour URL ${path} must remain generated once`);
  const known = new Set([...paths, "/paint/", "/web/", "/wall-paint/sage-green-and-warm-cream-living-room", "/website-colours/high-contrast-cream-and-plum-palette", "/wada-license.txt", "/licences.txt", "/mark.svg", "/paint-preview.png", "/web-preview.png"]);
  for (const page of pages) for (const { href } of hrefs(page.html)) {
    if (href.startsWith("/") && !href.startsWith("/#") && !href.startsWith("/?"))
      assert.ok(known.has(href) || href.startsWith("/assets/") || href.startsWith("/paint/?") || href.startsWith("/web/?"), `${page.path} has unresolved internal link ${unescapeHtml(href)}`);
  }
});

test("Wada tag data has unique in-range IDs and applies only the approved tags", () => {
  const tags = required(wadaTagsValue, "wada-tags.json");
  assert.ok(typeof tags === "object" && !Array.isArray(tags), "src/wada-tags.json must be an object");
  for (const key of ["bold", "warmNeutral"] as const) {
    assert.ok(Array.isArray(tags[key]), `wada-tags.json ${key} must be an array`);
    assert.equal(new Set(tags[key]).size, tags[key].length, `${key} IDs must be unique`);
    assert.ok(tags[key].every((id) => Number.isInteger(id) && id >= 1 && id <= 348), `${key} IDs must be integers from 1 through 348`);
  }
  const unpacked = unpackCollection(wadaData, tags);
  const bold = new Set(tags.bold);
  const warm = new Set(tags.warmNeutral);
  assert.equal(unpacked.length, 348);
  for (const palette of unpacked) {
    assert.equal(palette.tags?.era, "Early Shōwa", `Wada ${palette.id} keeps its era`);
    assert.equal(palette.tags?.mood === "Bold", bold.has(palette.id as number), `Wada ${palette.id} Bold membership`);
    assert.equal(palette.tags?.warmNeutral === true, warm.has(palette.id as number), `Wada ${palette.id} Warm Neutral membership`);
  }
});

test("curated and Wada palettes together provide at least 24 Bold and Warm Neutral matches", () => {
  const tags = required(wadaTagsValue, "wada-tags.json");
  const wada = unpackCollection(wadaData, tags);
  const all = [...named, ...wada];
  assert.ok(all.filter(({ tags: item }) => item?.mood === "Bold").length >= 24, "at least 24 palettes must match Style Bold");
  assert.ok(all.filter(({ tags: item }) => item?.warmNeutral === true).length >= 24, "at least 24 palettes must match Style Warm Neutral");
});
