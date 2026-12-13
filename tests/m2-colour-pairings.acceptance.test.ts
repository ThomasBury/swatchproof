// Acceptance tests for Milestone 2 in PLAN.md. They read generated pages the way a visitor does (URLs, visible
// text and studio links), so they do not depend on markup, class names, headings or internal data structures.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { oklab, oklch } from "culori";
import { contrast, suggestions } from "../src/colour.ts";
import { decode, editable, neutral, shareParams, type Design, type Tool } from "../src/design.ts";
import namedCombinations from "../src/named-combinations.json" with { type: "json" };
import { cssColours, hslText, lightnessScale, oklchText, pageFile, palettePath, renderSite, rgbText, slug } from "../src/pages.ts";
import { unpackCollection, type Combination } from "../src/wada.ts";
import { resolveWeb } from "../src/web-preview.ts";

type ColourPage = { path: string; hex: string };

const wadaFile = readFileSync(new URL("../public/wada-combinations.json", import.meta.url), "utf8");
const wadaData = JSON.parse(wadaFile);
const wada = unpackCollection(wadaData);
const named = namedCombinations as Combination[];
const palettes = [...named, ...wada];
const wadaSwatches: { name: string; hex: string }[] = wadaData.swatches.map(([name, hex]: [string, string]) => ({ name, hex: hex.toUpperCase() }));
const options = { origin: "https://example.test", cssHref: "/assets/content.css" };
const pages = renderSite(wada, named, wadaSwatches, options);
const paths = pages.map(({ path }) => path);
const htmlByPath = new Map(pages.map(({ path, html }) => [path, html]));

// PLAN.md names the slugs and their sources: the Swatchproof reference colours in src/colour-name.ts,
// Flower Market's Flamingo Plume for dusty rose and the Burnt Orange reference for rust.
const everyday: ColourPage[] = Object.entries({
  "sage-green": "#A9B39E",
  terracotta: "#C78E76",
  burgundy: "#681B2C",
  taupe: "#998877",
  charcoal: "#343638",
  cream: "#F3E5D5",
  "dusty-rose": "#D58592",
  mustard: "#AD8426",
  rust: "#C25321",
}).map(([name, hex]) => ({ path: `/colours/${name}`, hex }));
const wadaPages: ColourPage[] = wadaSwatches.map(({ name, hex }) => ({ path: `/colours/${slug(name)}`, hex }));
const cssPages: ColourPage[] = cssColours().map(({ keyword, hex }) => ({ path: `/css-colours/${keyword}`, hex }));
const existing = [...wadaPages, ...cssPages];
const colourPages = [...existing, ...everyday];
// Pages that PLAN.md says already answer an everyday name and must be enriched instead of duplicated.
const canonical = ["/css-colours/navy", "/css-colours/olive", "/css-colours/beige", "/css-colours/lavender", "/css-colours/forestgreen", "/colours/olive-green"]
  .map((path) => colourPages.find((page) => page.path === path)!);

const roles = {
  "tonal and neutral partners": /\btonal\b/i,
  "harmonious and analogous partners": /\b(?:harmonious|analogous)\b/i,
  "contrasting accents": /\bcontrasting accents?\b/i,
  "accessible text pairings": /\baccessible text\b/i,
};

const unescapeHtml = (value: string) => value.replaceAll("&quot;", '"').replaceAll("&#39;", "'")
  .replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
const htmlOf = (path: string) => {
  const html = htmlByPath.get(path);
  assert.ok(html, `renderSite must generate ${path}`);
  return html;
};
const bodyOf = (path: string) => htmlOf(path).replace(/^[\s\S]*?<body\b/, "<body").replace(/<script\b[\s\S]*?<\/script>/g, "");
const toText = (html: string) => unescapeHtml(html.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ");
const textOf = (path: string) => toText(bodyOf(path));
const linksOf = (path: string) => [...bodyOf(path).matchAll(/\bhref=(["'])(.*?)\1/g)]
  .map(([, , href]) => new URL(unescapeHtml(href), options.origin + path));
const internalPaths = (path: string) => linksOf(path).filter(({ origin }) => origin === options.origin).map(({ pathname }) => pathname);
const displayRatio = (a: string, b: string) => `${contrast(a, b).toFixed(2)}:1`;

/** Every studio link on a page that carries a design, decoded. */
function previews(path: string, tool: Tool) {
  return linksOf(path)
    .filter(({ origin, pathname, search }) => origin === options.origin && pathname === `/${tool}/` && search)
    .map(({ href, searchParams }) => {
      const design = decode(tool, searchParams);
      assert.ok(design, `${path}: ${href} must decode as a ${tool} design`);
      return { href, design };
    });
}
const pairPreviews = (path: string) => previews(path, "paint").filter(({ design }) => design.mode === "pair");
const sitePreviews = (path: string) => previews(path, "web").filter(({ design }) => design.mode === "site");

/** The colour paired with `hex` on the main wall and the ceiling or feature wall. */
function paintPartner({ pair, colours }: Design, hex: string) {
  const shown = [colours.wall, colours[pair]];
  return shown.includes(hex) ? shown.find((value) => value !== hex) : undefined;
}
/** Colours that could be paired with `hex`: the background with the accent or the text, as the preview shows them. */
function webPartners(design: Design, hex: string) {
  const shown = resolveWeb(design);
  const foregrounds = [shown.accent, shown["primary-text"]];
  return [
    ...(shown.background === hex ? foregrounds : []),
    ...(foregrounds.includes(hex) ? [shown.background] : []),
  ].filter((value) => value !== hex);
}
const recommended = ({ path, hex }: ColourPage) =>
  new Set(pairPreviews(path).map(({ design }) => paintPartner(design, hex)).filter((value) => value !== undefined));

test("M2 adds exactly the nine missing everyday colour pages, each at a unique URL", () => {
  for (const { path } of everyday) {
    assert.equal(paths.filter((candidate) => candidate === path).length, 1, `${path} must be generated once`);
    assert.ok(!paths.includes(path.replace("/colours/", "/css-colours/")), `${path} must not be duplicated as a CSS colour`);
  }
  const detail = paths.filter((path) => /^\/(?:css-)?colours\/./.test(path));
  assert.deepEqual(detail.toSorted(), colourPages.map(({ path }) => path).toSorted(), "no colour page may be lost, renamed or duplicated under another name");
  assert.equal(new Set(paths).size, paths.length, "every canonical URL must be unique");
  assert.equal(new Set(paths.map(pageFile)).size, paths.length, "every page must have its own output file");
});

test("everyday colour pages give the reference colour, its codes and a nine-step lightness scale", () => {
  for (const { path, hex } of everyday) {
    const html = htmlOf(path);
    const text = textOf(path);
    const words = path.slice("/colours/".length).split("-");
    assert.equal(html.match(/<h1\b/g)?.length, 1, `${path} needs one h1`);
    assert.match(toText(html.match(/<h1\b[\s\S]*?<\/h1>/)![0]), new RegExp(words.join("[ -]"), "i"), `${path} must name its colour in the h1`);
    assert.ok(html.includes(`<link rel="canonical" href="${options.origin}${path}"`), `${path} must be its own canonical URL`);
    for (const code of [hex, rgbText(hex), hslText(hex), oklchText(hex)]) assert.ok(text.includes(code), `${path} must show ${code}`);
    const scale = lightnessScale(hex);
    assert.equal(scale.length, 9);
    for (const step of scale) assert.ok(text.includes(step.hex), `${path} must show lightness step ${step.hex}`);
  }
});

test("everyday colour pages list matching palettes and identify nearest-Wada matches", () => {
  const distance = (a: string, b: string) => {
    const [x, y] = [oklab(a)!, oklab(b)!];
    return Math.hypot(x.l - y.l, x.a - y.a, x.b - y.b);
  };
  for (const { path, hex } of everyday) {
    const linked = new Set(internalPaths(path));
    const shown = palettes.filter((palette) => linked.has(palettePath(palette)));
    const holdsColour = ({ swatches }: Combination) => swatches.some((swatch) => swatch.hex.toUpperCase() === hex);
    assert.ok(shown.length > 0, `${path} must link to matching palettes`);
    for (const palette of palettes.filter(holdsColour)) assert.ok(shown.includes(palette), `${path} must link to ${palettePath(palette)}, which contains ${hex}`);
    if (shown.every(holdsColour)) continue;
    const nearest = wadaSwatches.toSorted((a, b) => distance(hex, a.hex) - distance(hex, b.hex))[0];
    const text = textOf(path);
    const credited = [...text.matchAll(/\b(?:nearest|closest)\b/gi)]
      .some(({ index }) => text.slice(Math.max(0, index - 300), index + 300).includes(nearest.name));
    assert.ok(credited, `${path} lists palettes without ${hex}, so it must identify ${nearest.name} as the nearest Wada colour`);
  }
});

test("the homepage links to every everyday colour page", () => {
  const linked = internalPaths("/");
  for (const { path } of everyday) assert.ok(linked.includes(path), `/ must link to ${path}`);
});

test("colour pages group pairings by practical role", () => {
  for (const { path } of [...everyday, ...canonical]) {
    const text = textOf(path);
    for (const [role, label] of Object.entries(roles)) assert.match(text, label, `${path} must offer ${role}`);
  }
  // A role with no suitable partner may be left out elsewhere, but black or white text always gives an accessible pairing.
  for (const { path } of existing) {
    const text = textOf(path);
    assert.match(text, roles["accessible text pairings"], `${path} must offer accessible text pairings`);
    assert.ok(Object.values(roles).filter((label) => label.test(text)).length >= 2, `${path} must offer pairings for more than one role`);
  }
});

test("every studio preview link on every colour page decodes", () => {
  for (const { path } of colourPages) {
    assert.ok(previews(path, "paint").length > 0, `${path} needs a Paint preview`);
    assert.ok(previews(path, "web").length > 0, `${path} needs a Website preview`);
  }
});

test("recommended pairs keep both HEX values in meaningful Paint and Website roles", () => {
  for (const page of colourPages) {
    const { path, hex } = page;
    const paint = pairPreviews(path);
    const web = sitePreviews(path);
    assert.ok(paint.length > 0, `${path} needs a /paint/?mode=pair preview`);
    assert.ok(web.length > 0, `${path} needs a /web/?mode=site preview`);
    for (const { href, design } of paint)
      assert.ok(paintPartner(design, hex), `${path}: ${href} must pair ${hex} with another colour on the wall and ${design.pair}`);
    const partners = recommended(page);
    assert.ok(partners.size >= 2, `${path} must recommend more than one partner`);
    const inWebsite = new Set<string>();
    for (const { href, design } of web) {
      const shared = webPartners(design, hex).filter((value) => partners.has(value));
      assert.ok(shared.length > 0, `${path}: ${href} must show ${hex} and a recommended partner, unchanged, as background with accent or text`);
      for (const value of shared) inWebsite.add(value);
    }
    for (const partner of partners) assert.ok(inWebsite.has(partner), `${path}: ${partner} opens in Paint but not in Website`);
  }
});

test("recommendations draw on palette co-occurrence and OKLCH suggestions, not only black and white", () => {
  for (const page of wadaPages) {
    const together = new Set(palettes.map(({ swatches }) => swatches.map((swatch) => swatch.hex.toUpperCase()))
      .filter((hexes) => hexes.includes(page.hex)).flat());
    if (!together.size) continue;
    assert.ok([...recommended(page)].some((partner) => together.has(partner)), `${page.path} must recommend a colour that shares a palette with it`);
  }
  assert.ok(colourPages.some((page) => {
    const partners = recommended(page);
    return (["ceiling", "feature"] as const).some((target) => suggestions(page.hex, target, page.hex).some(({ value }) => partners.has(value)));
  }), "some recommendations must come from suggestions()");
  for (const page of [...everyday, ...canonical]) {
    const base = oklch(page.hex)!;
    // Deliberately wide limits: PLAN.md asks for low chroma or the same hue without fixing thresholds.
    const tonalOrNeutral = [...recommended(page)].filter((partner) => !["#000000", "#FFFFFF"].includes(partner)).some((partner) => {
      const { c, h = 0 } = oklch(partner)!;
      const turn = Math.abs(h - (base.h ?? 0)) % 360;
      return c < 0.05 || Math.min(turn, 360 - turn) <= 30;
    });
    assert.ok(tonalOrNeutral, `${page.path} must recommend a tonal or neutral partner besides black and white`);
  }
});

test("every colour page recommends a text pairing that reaches an unrounded 4.5:1", () => {
  for (const page of colourPages) {
    const { path, hex } = page;
    const partners = recommended(page);
    const text = textOf(path);
    const accessible = sitePreviews(path).some(({ design }) => {
      const shown = resolveWeb(design);
      const pair = [shown.background, shown["primary-text"]];
      const partner = pair.find((value) => value !== hex);
      return pair.includes(hex) && partner !== undefined && partners.has(partner) &&
        contrast(hex, partner) >= 4.5 && text.includes(displayRatio(hex, partner));
    });
    assert.ok(accessible, `${path} must preview and state the ratio of a recommended text and background pair at 4.5:1 or more`);
  }
});

test("colour pages show the WCAG ratio of every recommended pair", () => {
  for (const page of colourPages) {
    const partners = recommended(page);
    assert.ok(partners.size > 0, `${page.path} must recommend partners`);
    const text = textOf(page.path);
    for (const partner of partners)
      assert.ok(text.includes(displayRatio(page.hex, partner)), `${page.path} must show ${displayRatio(page.hex, partner)} for ${page.hex} with ${partner}`);
  }
});

test("contrast figures and Pass or Fail badges on colour pages match the unrounded WCAG ratio", () => {
  for (const { path, hex } of colourPages) {
    const body = bodyOf(path);
    const figures = [...body.matchAll(/(?<![\d.])(\d+\.\d{2}):1\b/g)];
    assert.ok(figures.length > 0, `${path} must show contrast ratios`);
    figures.forEach((figure, position) => {
      // A figure describes colours named near it: between the previous figure and the next one.
      const end = figure.index + figure[0].length;
      const previous = figures[position - 1];
      const before = body.slice(Math.max(previous ? previous.index + previous[0].length : 0, figure.index - 1200), figure.index);
      const after = body.slice(end, Math.min(figures[position + 1]?.index ?? body.length, end + 1200));
      const nearby = [...`${before} ${after}`.matchAll(/[#=]([\da-f]{6})\b/gi)].map(([, value]) => `#${value.toUpperCase()}`);
      const colours = [...new Set([hex, "#000000", "#FFFFFF", ...nearby])];
      // Each colour is also compared with itself: white text on the White page is 1.00:1.
      const ratios = colours.flatMap((a, index) => colours.slice(index).map((b) => contrast(a, b)))
        .filter((ratio) => ratio.toFixed(2) === figure[1]);
      const where = `${path}: "${toText(before).slice(-80)}${figure[0]}"`;
      // Copy may mention the 4.50:1 threshold itself without naming a pair.
      if (!ratios.length && figure[1] === "4.50") return;
      assert.ok(ratios.length > 0, `${where} matches no pair of colours shown with it`);
      const badge = toText(after).match(/^([^.]{0,40}?)\b(Pass|Fail)\b/);
      if (badge && !/large|icon|AAA|[37]:1/i.test(badge[1]))
        assert.ok(ratios.some((ratio) => (ratio >= 4.5) === (badge[2] === "Pass")), `${where} has the wrong ${badge[2]} badge`);
    });
  }
});

test("existing colour pages, indexes and shared slugs keep their URLs, names and codes", () => {
  assert.equal(wadaPages.length, 159);
  assert.equal(cssPages.length, 139);
  const heading = (path: string) => toText(htmlOf(path).match(/<h1\b[\s\S]*?<\/h1>/)![0]);
  wadaSwatches.forEach(({ name }, index) => assert.ok(heading(wadaPages[index].path).includes(name), `${wadaPages[index].path} must keep the Wada name ${name}`));
  cssColours().forEach(({ name }, index) => assert.ok(heading(cssPages[index].path).includes(name), `${cssPages[index].path} must keep the name ${name}`));
  for (const { path, hex } of existing) {
    const text = textOf(path);
    for (const code of [hex, rgbText(hex), oklchText(hex), displayRatio(hex, "#FFFFFF"), displayRatio(hex, "#000000")])
      assert.ok(text.includes(code), `${path} must still show ${code}`);
  }
  for (const { path, hex } of cssPages) {
    const text = textOf(path);
    for (const code of [hslText(hex), ...lightnessScale(hex).map((step) => step.hex)]) assert.ok(text.includes(code), `${path} must still show ${code}`);
  }
  for (const [index, expected] of [["/colours/", wadaPages], ["/css-colours/", cssPages]] as const) {
    const listed = new Set(internalPaths(index).filter((path) => path.startsWith(index) && path !== index));
    assert.deepEqual([...listed].toSorted(), expected.map(({ path }) => path).toSorted(), `${index} must keep listing its own colours`);
  }
  const shared = cssPages.filter(({ path }) => wadaPages.some((page) => page.path === path.replace("/css-colours/", "/colours/")));
  assert.ok(shared.some(({ path }) => path === "/css-colours/olive"), "olive exists in both namespaces");
});

test("the Wada source data keeps its names, HEX values and order", () => {
  assert.equal(createHash("sha256").update(wadaFile).digest("hex"), "1ea9f9cd53247d8cb39aadea1b2aa1f674fdf99fc71d5c070267d4c0f73bb412");
});

test("colour pages stay static and keep the advertising policy", () => {
  for (const { path } of colourPages)
    for (const [tag] of htmlOf(path).matchAll(/<script\b[^>]*>/g)) assert.match(tag, /application\/ld\+json/, `${path} must not load JavaScript`);
  const withAds = new Map(renderSite(wada, named, wadaSwatches, { ...options, adsenseClient: "ca-pub-1234567890123456" }).map(({ path, html }) => [path, html]));
  for (const { path } of colourPages) assert.match(withAds.get(path) ?? "", /adsbygoogle/, `${path} carries ads when they are configured`);
  for (const path of ["/", "/about", "/privacy"]) assert.doesNotMatch(withAds.get(path)!, /adsbygoogle/, `${path} must stay free of ads`);
});

test("every internal link on the homepage and colour pages resolves", () => {
  const known = new Set([...paths, "/paint/", "/web/", "/wall-paint/sage-green-and-warm-cream-living-room",
    "/website-colours/high-contrast-cream-and-plum-palette", "/wada-license.txt", "/licences.txt", "/mark.svg"]);
  for (const path of ["/", "/colours/", "/css-colours/", ...colourPages.map((page) => page.path)])
    for (const target of internalPaths(path)) assert.ok(known.has(target), `${path} links to missing ${target}`);
});

test("existing share links keep their colours, manual choices and encoding", () => {
  const links: [Tool, string, Partial<Design>, Partial<Design["colours"]>][] = [
    ["paint", "mode=single&room=living&lighting=north&wall=A9B39E", { mode: "single", room: "living" }, { wall: "#A9B39E" }],
    ["paint", "mode=pair&room=bedroom&pair=ceiling&lighting=golden&wall=C78E76&ceiling=F3E5D5",
      { pair: "ceiling", ceilingMode: "manual", lighting: "golden" }, { wall: "#C78E76", ceiling: "#F3E5D5" }],
    ["paint", "mode=pair&room=living&pair=ceiling&ceilingMode=auto&lighting=north&wall=C78E76&ceiling=F3E5D5",
      { pair: "ceiling", ceilingMode: "auto" }, { wall: "#C78E76", ceiling: "#F3E5D5" }],
    ["paint", "mode=pair&room=kitchen&pair=feature&floor=8B5A2B&door=24553F&lighting=evening&wall=C3D0D0&feature=657F89&ceiling=F5F0E6",
      { room: "kitchen", pair: "feature", ceilingMode: "manual", floor: "#8B5A2B", door: "#24553F", lighting: "evening" },
      { wall: "#C3D0D0", feature: "#657F89", ceiling: "#F5F0E6" }],
    ["web", "mode=text&theme=light&background=F3EEDF&text=353C30", { mode: "text", theme: "light" }, { background: "#F3EEDF", text: "#353C30" }],
    ["web", "mode=site&theme=dark&background=F1EFDF&text=343F32&accent=4C6447&onAccent=FFFFFF",
      { mode: "site", theme: "dark" }, { background: "#F1EFDF", text: "#343F32", accent: "#4C6447", onAccent: "#FFFFFF" }],
  ];
  for (const [tool, query, settings, colours] of links) {
    const design = decode(tool, new URLSearchParams(query));
    assert.ok(design, `${tool}: ${query} must decode`);
    for (const [key, value] of Object.entries(settings)) assert.equal(design[key as keyof Design], value, `${query}: ${key}`);
    for (const [role, value] of Object.entries(colours)) assert.equal(design.colours[role as keyof Design["colours"]], value, `${query}: ${role}`);
    assert.equal(shareParams(tool, design).toString(), query, `${query} must encode unchanged`);
  }
  const legacy = decode("paint", new URLSearchParams("mode=pair&room=living&pair=feature&wall=C3D0D0&feature=657F89"));
  assert.ok(legacy, "links from before lighting and ceiling parameters must decode");
  assert.deepEqual([legacy.lighting, legacy.ceilingMode, legacy.colours.ceiling], ["north", "auto", neutral.ceiling]);
  assert.equal(decode("web", new URLSearchParams("mode=text&background=F3EEDF&text=353C30"))?.theme, "light");
  for (const [tool, query] of [
    ["paint", "mode=pair&room=living&pair=ceiling&lighting=north&wall=nope&ceiling=F3E5D5"],
    ["paint", "mode=pair&room=living&pair=door&lighting=north&wall=C78E76&ceiling=F3E5D5"],
    ["web", "mode=site&theme=light&background=F1EFDF&text=343F32&accent=4C6447"],
  ] as const) assert.equal(decode(tool, new URLSearchParams(query)), null, `${query} must stay invalid`);
});

test("manual roles are unchanged and the Website surface still follows the background", () => {
  const paint = decode("paint", new URLSearchParams("mode=pair&room=living&pair=feature&lighting=north&wall=C3D0D0&feature=657F89&ceiling=F5F0E6"))!;
  assert.deepEqual(editable(paint).toSorted(), ["ceiling", "feature", "wall"]);
  assert.deepEqual(editable({ ...paint, pair: "ceiling" }).toSorted(), ["ceiling", "wall"]);
  assert.deepEqual(editable({ ...paint, mode: "single" }), ["wall"]);
  const site = "mode=site&theme=light&background=E0D3C4&text=492E46&accent=35615E&onAccent=FFFFFF";
  const web = decode("web", new URLSearchParams(site))!;
  assert.deepEqual(editable(web).toSorted(), ["accent", "background", "onAccent", "text"]);
  assert.deepEqual(editable({ ...web, mode: "text" }).toSorted(), ["background", "text"]);
  assert.equal(decode("web", new URLSearchParams(`${site}&surface=FFFFFF`)), null, "the surface is not a separate choice");
  const { surface } = resolveWeb(web);
  assert.ok(Math.abs(oklch(surface)!.l - oklch(web.colours.background)!.l - 0.035) < 0.003, "the surface is a small lift from the background");
  assert.equal(resolveWeb({ ...web, colours: { ...web.colours, text: "#000000", accent: "#C03E1F" } }).surface, surface, "only the background sets the surface");
  assert.notEqual(resolveWeb({ ...web, colours: { ...web.colours, background: "#A9B39E" } }).surface, surface, "a new background moves the surface");
});
