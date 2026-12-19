import { colorsNamed, formatHex, hsl, oklab, oklch, rgb } from "culori";
import { contrast, neutralText, pairingGroups, passes, toHex, type PairingColour } from "./colour.ts";
import { getColorDisplayName } from "./colour-name.ts";
import { example, neutral, shareParams, type Pair } from "./design.ts";
import {
  buildGuides, buttonPath, ceilingPath, creamSite, featurePath, guidesPath, lightingPath, paintExample,
  paintPilotPath, sageRoom, themePath, wadaPath, webExample, webPilotPath, type Guide,
} from "./guides.ts";
import { imagePath, imageSizes, type ImageSpec } from "./images.ts";
import { roomSample, webSample } from "./specimens.ts";
import { contrastResults, resolveWeb } from "./web-preview.ts";
import collectionsData from "./collections-data.json" with { type: "json" };
import { assignWeb, combinationName, paletteCeiling, type Combination, type Swatch } from "./wada.ts";

/** A curated thematic collection of existing palettes, defined in collections-data.json. */
export interface Collection {
  slug: string;
  title: string;
  description: string;
  intro: string;
  studio: "paint" | "web";
  theme?: "dark";
  examples: { id: Combination["id"]; note: string }[];
  palettes: Combination["id"][];
}
const collections = collectionsData as Collection[];

export interface SiteOptions {
  origin: string;
  cssHref: string;
  adsenseClient?: string;
  beaconToken?: string;
  pinterestVerify?: string;
}
export interface Page {
  path: string;
  html: string;
  image?: ImageSpec;
}

export const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
export const slug = (value: string) =>
  value.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const pageFile = (path: string) =>
  path.endsWith("/") ? path.slice(1) + "index.html" : path.slice(1) + ".html";

export const palettePath = ({ id, slug: custom }: Combination) =>
  typeof id === "number" ? `/palettes/wada-${id}` : `/palettes/${custom ?? slug(id)}`;
export { paintPilotPath, webPilotPath };
const colourPath = (name: string) => `/colours/${slug(name)}`;
const collectionsPath = "/palettes/collections/";
const collectionPath = ({ slug: name }: Collection) => collectionsPath + name;
const collectionLinks = (list: Collection[]) =>
  list.map((collection) => `<a href="${collectionPath(collection)}">${escapeHtml(collection.title)}</a>`).join(" · ");
const cssPath = (keyword: string) => `/css-colours/${keyword}`;

// Swatchproof reference samples. Dusty rose is Flower Market's Flamingo Plume.
const everydayColours = [
  { name: "Sage green", hex: "#A9B39E", use: "Try soft cream above a sage wall, or a deeper olive for a feature." },
  { name: "Terracotta", hex: "#C78E76", use: "Try a light ceiling beside the clay colour, or a cool accent to pick out a small area." },
  { name: "Burgundy", hex: "#681B2C", use: "Try it as a dark wall or interface background with a light partner, and check the text contrast before using it for copy." },
  { name: "Taupe", hex: "#998877", use: "Compare a lighter ceiling with a cooler accent to see how each brings out the brown in this grey-brown sample." },
  { name: "Charcoal", hex: "#343638", use: "Compare light neutrals for the larger surfaces and more colourful shades for small accents." },
  { name: "Cream", hex: "#F3E5D5", use: "Try it as a light wall or page background and compare darker partners for trim or text." },
  { name: "Dusty rose", hex: "#D58592", use: "Try a quiet neutral for the larger surface and a deeper shade to give the muted pink some contrast." },
  { name: "Mustard", hex: "#AD8426", use: "Compare warm, muted neighbours for a tonal room or a distinct accent for a website." },
  { name: "Rust", hex: "#C25321", use: "Try the red-orange on a wall beside a cooler feature or use it for an accent with a readable label." },
];
const upper = (hex: string) => hex.toUpperCase();
const ratioText = (ratio: number) => ratio.toFixed(2) + ":1";
const pass = (ok: boolean) => ok ? '<span class="pass">Pass</span>' : '<span class="fail">Fail</span>';
const chip = (hex: string, size = "") =>
  `<i class="chip${size}" style="background:${upper(hex)}" aria-hidden="true"></i>`;
const nameOf = (swatch: Swatch) => getColorDisplayName(swatch.hex, swatch);

function list(names: string[]) {
  return names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

export function analyticsScript(token?: string) {
  return token
    ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${escapeHtml(token)}"}'></script>`
    : "";
}

export function adsTxt(client: string) {
  return `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`;
}

export function robotsTxt(origin: string) {
  return `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`;
}

export function rgbText(hex: string) {
  const { r, g, b } = rgb(hex)!;
  return `rgb(${[r, g, b].map((value) => Math.round(value * 255)).join(" ")})`;
}

export function oklchText(hex: string) {
  const { l, c, h } = oklch(hex)!;
  return `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${c < 0.0005 ? 0 : (h ?? 0).toFixed(1)})`;
}

export function hslText(hex: string) {
  const { h, s, l } = hsl(hex)!;
  return `hsl(${Math.round(s ? h ?? 0 : 0)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}

const cssWords = ("alice antique aqua aquamarine azure beige bisque black blanched almond blue blush brown burlywood cadet " +
  "chartreuse chiffon chocolate coral cornflower cornsilk cream crimson cyan dark deep dew dim dodger drab firebrick floral " +
  "forest fuchsia gainsboro ghost gold goldenrod gray green grey honeydew hot indian indigo ivory khaki lace lavender lawn " +
  "lemon light lime linen magenta maroon medium midnight mint misty moccasin navajo navy old olive orange orchid pale " +
  "papaya peach peru pink plum powder puff purple rebecca red rose rosy royal saddle salmon sandy sea seashell sienna " +
  "silver sky slate smoke snow spring steel tan teal thistle tomato turquoise violet wheat whip white yellow").split(" ");

/** Splits a CSS keyword such as "darkslategray" into "Dark slate gray". */
export function cssDisplayName(keyword: string) {
  const best: (string[] | undefined)[] = [[]];
  for (let end = 1; end <= keyword.length; end++)
    for (const word of cssWords) {
      const start = end - word.length;
      const before = start >= 0 && keyword.slice(start, end) === word ? best[start] : undefined;
      if (before && (!best[end] || before.length + 1 < best[end]!.length)) best[end] = [...before, word];
    }
  const words = best[keyword.length];
  if (!words) throw new Error(`Cannot split CSS colour ${keyword}`);
  const text = words.join(" ");
  return text[0].toUpperCase() + text.slice(1);
}

export interface CssColour {
  keyword: string;
  aliases: string[];
  name: string;
  hex: string;
}

/** One entry per distinct CSS named colour, with gray, cyan and magenta spellings as the page names. */
export function cssColours(): CssColour[] {
  const byHex = new Map<string, string[]>();
  for (const [keyword, value] of Object.entries(colorsNamed)) {
    const hex = formatHex(`#${value.toString(16).padStart(6, "0")}`)!.toUpperCase();
    byHex.set(hex, [...byHex.get(hex) ?? [], keyword]);
  }
  const rank = (keyword: string) => Number(/grey|aqua|fuchsia/.test(keyword));
  return [...byHex].map(([hex, keywords]) => {
    const [keyword, ...aliases] = keywords.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    return { keyword, aliases, name: cssDisplayName(keyword), hex };
  }).sort((a, b) => a.keyword.localeCompare(b.keyword));
}

/** A nine-step lightness scale in OKLCH that keeps the colour's hue and chroma where sRGB allows. */
export function lightnessScale(hex: string) {
  const { c, h } = oklch(hex)!;
  return [0.97, 0.92, 0.85, 0.76, 0.66, 0.55, 0.45, 0.35, 0.25].map((l, index) => ({
    step: (index + 1) * 100,
    hex: toHex({ mode: "oklch", l, c, h: c < 0.0005 ? 0 : h ?? 0 }),
  }));
}

const oklabDistance = (a: string, b: string) => {
  const [x, y] = [oklab(a)!, oklab(b)!];
  return Math.sqrt((x.l - y.l) ** 2 + (x.a - y.a) ** 2 + (x.b - y.b) ** 2);
};
const nearest = <T extends { hex: string }>(hex: string, candidates: T[]) =>
  candidates.map((item) => ({ item, distance: oklabDistance(hex, item.hex) }))
    .sort((a, b) => a.distance - b.distance);

export function pairResults(swatches: Swatch[]) {
  const pairs = [];
  for (let i = 0; i < swatches.length; i++)
    for (let j = i + 1; j < swatches.length; j++) {
      const [a, b] = [swatches[i], swatches[j]];
      const ratio = contrast(a.hex, b.hex);
      pairs.push({ a, b, ratio, body: ratio >= 4.5, aaa: ratio >= 7, large: ratio >= 3 });
    }
  return pairs.sort((x, y) => y.ratio - x.ratio);
}

/** Only numbered Wada palettes with validated six-digit swatches go into this export. */
export function wadaContrastCsv(collection: Combination[]) {
  const rows = collection.flatMap(({ id, swatches }) => {
    if (!Number.isInteger(id)) throw new Error("Expected a numbered Wada palette");
    return pairResults(swatches).map(({ a, b, ratio, body, aaa, large }) =>
      [id, upper(a.hex), upper(b.hex), ratio, body, aaa, large].join(","));
  });
  return ["wada_id,colour_a,colour_b,ratio,aa_text,aaa_text,aa_large_text", ...rows, ""].join("\r\n");
}

export function editorLinks(combination: Combination) {
  const { swatches } = combination;
  const paint = example("paint");
  paint.mode = "pair";
  paint.pair = "feature";
  paint.colours.wall = upper(swatches[0].hex);
  paint.colours.feature = upper(swatches[1].hex);
  paint.colours.ceiling = paletteCeiling(combination);
  const web = example("web");
  const assignments = combination.starter === undefined ? assignWeb(swatches) : [];
  web.mode = assignments.length > 2 ? "site" : "text";
  for (const { role, hex } of assignments) web.colours[role] = upper(hex);
  return {
    paint: "/paint/?" + shareParams("paint", paint),
    web: "/web/?" + shareParams("web", web),
    assignments, paintDesign: paint, webDesign: web,
  };
}

/** A readable text pairing that keeps the colour itself on screen. */
export function textPairing(hex: string) {
  const scale = lightnessScale(hex);
  const pale = scale[0].hex;
  const deep = scale.at(-1)!.hex;
  if (contrast(hex, pale) >= 4.5) return { background: pale, text: upper(hex) };
  if (contrast(deep, hex) >= 4.5) return { background: upper(hex), text: deep };
  return { background: upper(hex), text: neutralText(hex) };
}

export function colourEditorLinks(hex: string) {
  const paint = example("paint");
  paint.mode = "single";
  paint.colours.wall = upper(hex);
  const web = example("web");
  web.mode = "text";
  Object.assign(web.colours, textPairing(hex));
  return { paint: "/paint/?" + shareParams("paint", paint), web: "/web/?" + shareParams("web", web) };
}

function recommendedLinks(hex: string, partner: string, pair: Pair, asText: boolean) {
  const paint = example("paint");
  paint.mode = "pair";
  paint.pair = pair;
  if (paint.pair === "ceiling") paint.ceilingMode = "manual";
  paint.colours.wall = hex;
  paint.colours[paint.pair] = partner;
  const web = example("web");
  web.mode = "site";
  web.colours.background = hex;
  web.colours.text = asText ? partner : neutralText(hex);
  web.colours.accent = partner;
  web.colours.onAccent = neutralText(web.colours.accent);
  return { paint: "/paint/?" + shareParams("paint", paint), web: "/web/?" + shareParams("web", web) };
}

const pairingRoles = {
  tonal: ["Tonal & neutral partners", "Try a lighter partner on the ceiling or a deeper one on a feature wall. Either can work as a subtle website accent."],
  harmonious: ["Harmonious & analogous partners", "Try colours with nearby hues, similar neutrals or partners found together in several palettes."],
  accent: ["Contrasting accents", "Use a bigger shift in lightness or hue on a feature wall or a website accent."],
  text: ["Accessible text pairings", "Try these partners as body text on the page colour. Each pair reaches at least 4.5:1."],
} as const;

function recommendations(name: string, hex: string, partners: PairingColour[]) {
  const groups = pairingGroups(hex, partners);
  return `<section aria-labelledby="recommendations-title"><h2 id="recommendations-title">Pairing recommendations</h2>
    <p>For a room, compare <a href="${ceilingPath}">ceiling tints</a> and <a href="${featurePath}">feature walls</a>. For a website, the AA result here tests body text on ${escapeHtml(name)}. <a href="${buttonPath}">Buttons have separate checks</a>.</p>
    ${(Object.keys(pairingRoles) as (keyof typeof pairingRoles)[]).map((role) => {
      const [heading, description] = pairingRoles[role];
      const rows = groups[role].map((partner) => {
        const paintPair = role === "tonal" && partner.lighter ? "ceiling" : "feature";
        const links = recommendedLinks(hex, partner.hex, paintPair, role === "text");
        const pair = escapeHtml(`${name} and ${partner.name}`);
        const source = partner.nearestWada ? `Pairs with ${partner.nearestWada} (nearest Wada colour)`
          : partner.palettes ? "Palette partner" : "Swatchproof suggestion";
        return `<tr><th scope="row">${chip(hex)}${chip(partner.hex)} ${escapeHtml(partner.name)}<br><small>${escapeHtml(source)}</small></th>
          <td><code>${partner.hex}</code></td><td>${ratioText(partner.ratio)}</td><td data-label="Body AA">${pass(passes(partner.ratio))}</td>
          <td class="pair-actions"><a href="${escapeHtml(links.paint)}" aria-label="Try ${pair} in Wall paint on the wall and ${paintPair === "ceiling" ? "ceiling" : "feature wall"}">Wall paint</a> · <a href="${escapeHtml(links.web)}" aria-label="Try ${pair} in Website colours as background and ${role === "text" ? "text" : "accent"}">Website colours</a></td></tr>`;
      });
      if (!rows.length) return "";
      return `<h3>${escapeHtml(heading)}</h3><p>${description}</p>
        <div class="scroll pairs"><table aria-label="${escapeHtml(heading)}">
          <thead><tr><th scope="col">Partner</th><th scope="col">HEX</th><th scope="col">WCAG contrast</th><th scope="col">Body text AA</th><th scope="col">Preview</th></tr></thead>
          <tbody>${rows.join("")}</tbody></table></div>`;
    }).join("")}</section>`;
}

/** A plain link to Pinterest's save dialog, with the tall image for this page. No Pinterest script loads. */
function pinLink(options: SiteOptions, path: string, description: string) {
  const params = new URLSearchParams({
    url: options.origin + path,
    media: options.origin + imagePath("pin", path),
    description,
  });
  return `<a class="button outline" href="https://www.pinterest.com/pin/create/button/?${escapeHtml(params.toString())}" rel="noopener" target="_blank">Save to Pinterest</a>`;
}

function shell(options: SiteOptions, page: {
  path: string;
  title: string;
  description: string;
  body: string;
  crumbs?: [label: string, path: string][];
  ads?: boolean;
  image?: string;
  share?: ImageSpec;
}) {
  const canonical = options.origin + page.path;
  const image = page.share ? imagePath("og", page.path) : page.image ?? "/web-preview.png";
  const crumbs = page.crumbs ? [["Home", "/"], ...page.crumbs] : undefined;
  const structured = crumbs && JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, path], index) => ({
      "@type": "ListItem", position: index + 1, name, item: options.origin + path,
    })),
  }).replaceAll("<", "\\u003c");
  const nav = [["/paint/", "Wall paint", "Paint"], ["/web/", "Website colours", "Web"], ["/palettes/", "Palettes"], ["/colours/", "Colours"], [guidesPath, "Guides"]]
    .map(([href, label, short]) =>
      `<a href="${href}"${page.path === href ? ' aria-current="page"' : page.path.startsWith(href) ? ' aria-current="location"' : ""}>${short ? `<span>${label}</span><span class="short">${short}</span>` : label}</a>`).join("");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapeHtml(page.title)} · Swatchproof</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${escapeHtml(page.title)} · Swatchproof" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(options.origin + image)}" />
    ${page.share ? `<meta property="og:image:width" content="${imageSizes.og[0]}" /><meta property="og:image:height" content="${imageSizes.og[1]}" />` : ""}
    <meta name="twitter:card" content="summary_large_image" />
    ${page.path === "/" && options.adsenseClient ? `<meta name="google-adsense-account" content="${escapeHtml(options.adsenseClient)}" />` : ""}
    ${options.pinterestVerify ? `<meta name="p:domain_verify" content="${escapeHtml(options.pinterestVerify)}" />` : ""}
    <link rel="icon" href="/mark.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="${escapeHtml(options.cssHref)}" />
    ${structured ? `<script type="application/ld+json">${structured}</script>` : ""}
    ${analyticsScript(options.beaconToken)}
    ${page.ads && options.adsenseClient ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escapeHtml(options.adsenseClient)}" crossorigin="anonymous"></script>` : ""}
  </head>
  <body>
    <a class="skip" href="#content">Skip to content</a>
    <header>
      <div class="wrap top">
        <a class="brand" href="/"><img src="/mark.svg" alt="" width="34" height="34" />Swatchproof</a>
        <nav aria-label="Site">${nav}</nav>
      </div>
    </header>
    <main id="content" class="wrap">
      ${crumbs ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${crumbs.map(([label, path], index) =>
        index === crumbs.length - 1
          ? `<li aria-current="page">${escapeHtml(label)}</li>`
          : `<li><a href="${path}">${escapeHtml(label)}</a></li>`).join("")}</ol></nav>` : ""}
      ${page.body}
    </main>
    <footer class="wrap site-footer">
      <nav aria-label="More from Swatchproof"><a href="/palettes/collections/">Collections</a><a href="/css-colours/">CSS colours</a><a href="/about">About &amp; contact</a><a href="/privacy">Privacy</a><a href="/licences.txt">Licences</a></nav>
      <p>Wada swatches from the <a href="https://github.com/mattdesl/dictionary-of-colour-combinations">digital colour dictionary</a> (<a href="/wada-license.txt">MIT</a>). Check a physical sample before you buy paint.</p>
    </footer>
  </body>
</html>
`;
}

function card(combination: Combination, after = "", best?: ReturnType<typeof pairResults>[number]) {
  const names = combination.swatches.map(nameOf);
  const grade = best?.aaa ? "AAA" : best?.body ? "AA" : "Below AA";
  return `<li${best ? ` data-grade="${grade}"` : ""}><a class="card" href="${palettePath(combination)}">
    <span class="band" aria-hidden="true">${combination.swatches.map(({ hex }) => chip(hex)).join("")}</span>
    <b>${escapeHtml(combinationName(combination))}</b>
    <small>${escapeHtml(names.join(" · "))}</small>
    ${best ? `<small class="strongest">${chip(best.a.hex)}${chip(best.b.hex)} ${ratioText(best.ratio)} · ${grade}</small>` : ""}
  </a>${after}</li>`;
}

const cards = (combinations: Combination[]) =>
  `<ul class="cards">${combinations.map((combination) => card(combination)).join("")}</ul>`;

function paletteLibrary(named: Combination[], wada: Combination[]) {
  const best = new Map([...named, ...wada].map((palette) => [palette, pairResults(palette.swatches)[0]]));
  const pairs = [...best.values()];
  const group = (id: string, title: string, palettes: Combination[]) => `
    <section aria-labelledby="${id}">
      <div class="section-head"><h2 id="${id}">${title}</h2><a href="#contrast-filter">Filter</a></div>
      <ul class="cards">${palettes.map((palette) => card(palette, "", best.get(palette))).join("")}</ul>
    </section>`;
  return `<div class="palette-library">
    <fieldset id="contrast-filter">
      <legend>Original colours for body text</legend>
      <div>
        <label><input type="radio" name="contrast" value="all" checked> All · ${pairs.length}</label>
        <label><input type="radio" name="contrast" value="aa"> AA · ${pairs.filter(({ body }) => body).length}</label>
        <label><input type="radio" name="contrast" value="aaa"> AAA · ${pairs.filter(({ aaa }) => aaa).length}</label>
      </div>
    </fieldset>
    <p class="note">Each card shows the strongest pair before any adjustment. AA requires at least 4.5:1 and AAA requires 7:1. <a href="${wadaPath}">See the Wada results and download the data</a>.</p>
    ${group("curated", "Curated palettes", named)}
    ${[2, 3, 4].map((size) => group("wada-" + size, `Sanzo Wada · ${size} colours`, wada.filter((p) => p.swatches.length === size))).join("")}
  </div>`;
}

function swatchLink(swatch: Swatch, wadaHexes: Map<string, Swatch>, cssHexes: Map<string, CssColour>, label = nameOf(swatch)) {
  const text = escapeHtml(label);
  const wada = wadaHexes.get(upper(swatch.hex));
  if (wada) return `<a href="${colourPath(wada.name)}">${text}</a>`;
  const css = cssHexes.get(upper(swatch.hex));
  if (css) return `<a href="${cssPath(css.keyword)}">${text}</a>`;
  const everyday = everydayColours.find(({ hex }) => hex === upper(swatch.hex));
  return everyday ? `<a href="${colourPath(everyday.name)}">${text}</a>` : text;
}

function codesTable(swatches: Swatch[], wadaHexes: Map<string, Swatch>, cssHexes: Map<string, CssColour>) {
  return `<div class="scroll"><table>
    <thead><tr><th scope="col">Colour</th><th scope="col">HEX</th><th scope="col">RGB</th><th scope="col">OKLCH</th><th scope="col">Text on it</th></tr></thead>
    <tbody>${swatches.map((swatch) => {
      const label = swatchLink(swatch, wadaHexes, cssHexes);
      const text = neutralText(swatch.hex);
      return `<tr><th scope="row">${chip(swatch.hex)} ${label}${swatch.code ? ` <small>${escapeHtml(swatch.code)}</small>` : ""}</th>
        <td data-label="HEX"><code>${upper(swatch.hex)}</code></td><td data-label="RGB"><code>${rgbText(swatch.hex)}</code></td><td data-label="OKLCH"><code>${oklchText(swatch.hex)}</code></td>
        <td data-label="Text on it">${text === "#000000" ? "Black" : "White"} (${ratioText(contrast(text, swatch.hex))})</td></tr>`;
    }).join("")}</tbody>
  </table></div>`;
}

function contrastSection(swatches: Swatch[]) {
  const pairs = pairResults(swatches);
  const passing = pairs.filter(({ body }) => body).length;
  const [best] = pairs;
  const summary = passing
    ? `${passing === 1 ? "One pair passes" : `${passing} pairs pass`} WCAG AA for body text. ${escapeHtml(nameOf(best.a))} with ${escapeHtml(nameOf(best.b))} gives the highest contrast at ${ratioText(best.ratio)}.`
    : `No pair reaches the 4.5:1 that WCAG AA needs for body text. The strongest is ${escapeHtml(nameOf(best.a))} with ${escapeHtml(nameOf(best.b))} at ${ratioText(best.ratio)}${best.large ? ", which is enough for large headings, borders and icons" : ""}. Use black or white for paragraphs.`;
  return `<section aria-labelledby="contrast-title">
    <h2 id="contrast-title">Contrast between the colours</h2>
    <p>${summary}</p>
    <div class="scroll"><table>
      <thead><tr><th scope="col">Pair</th><th scope="col">Ratio</th><th scope="col">Body text AA (4.5:1)</th><th scope="col">Body text AAA (7:1)</th><th scope="col">Large text and icons (3:1)</th></tr></thead>
      <tbody>${pairs.map(({ a, b, ratio, body, aaa, large }) =>
        `<tr><th scope="row">${chip(a.hex)}${chip(b.hex)} ${escapeHtml(nameOf(a))} / ${escapeHtml(nameOf(b))}</th><td data-label="Ratio">${ratioText(ratio)}</td><td data-label="Body text AA (4.5:1)">${pass(body)}</td><td data-label="Body text AAA (7:1)">${pass(aaa)}</td><td data-label="Large text and icons (3:1)">${pass(large)}</td></tr>`).join("")}</tbody>
    </table></div>
    <p class="note">Results use the unrounded WCAG 2.2 ratio, so a pair shown as 4.50:1 can still fail. <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html">W3C contrast guidance</a></p>
  </section>`;
}

const roleLabels = { background: "Background", text: "Text", accent: "Button", onAccent: "Button text" } as const;

function paletteSamples({ swatches }: Combination, links: ReturnType<typeof editorLinks>) {
  const { paintDesign: paint, webDesign: web } = links;
  const [wall, feature, ceiling, fourth] = swatches.map((s) => escapeHtml(nameOf(s)));
  const alternate = { ...paint, colours: { ...paint.colours } };
  let action: string;
  if (fourth) {
    alternate.door = upper(swatches[3].hex);
    action = `Add ${fourth} to the door`;
  } else if (ceiling && paint.colours.ceiling !== neutral.ceiling) {
    alternate.colours.ceiling = neutral.ceiling;
    alternate.ceilingMode = "manual";
    action = "Compare with an ivory ceiling";
  } else {
    alternate.colours.wall = paint.colours.feature;
    alternate.colours.feature = paint.colours.wall;
    action = "Swap the main and feature walls";
  }
  const results = contrastResults(resolveWeb(web));
  const text = results.find(({ label }) => label === "Page text")!;
  const check = results.find(({ label }) => label === (web.mode === "site" ? "View report text" : "Muted card text"))!;
  const other = web.mode === "site" ? "the accent used as link text" : "the muted card caption";
  return `<section aria-labelledby="samples-title">
    <h2 id="samples-title">On a wall and on a screen</h2>
    <div class="applications">
      <div>${roomSample(paint, "palette")}
        <p>${wall} covers the side walls, ${feature} the back wall. The ceiling uses ${ceiling ?? `ivory (${neutral.ceiling})`}.</p>
        <a class="try" href="/paint/?${escapeHtml(shareParams("paint", alternate).toString())}">${action}</a>
      </div>
      <div>${webSample(web)}
        <p>With the <a href="#web-title">website colours below</a>, page text reaches ${ratioText(text.ratio)}. On the card, ${other} reaches ${ratioText(check.ratio)} and ${check.aa ? "passes" : "fails"} AA for body text.</p>
        <a class="try" href="${web.mode === "site" ? buttonPath : themePath}">${web.mode === "site" ? "Check button and link contrast" : "Check the card in a dark theme"}</a>
      </div>
    </div>
  </section>`;
}

function webSection(combination: Combination, links: ReturnType<typeof editorLinks>) {
  const { assignments } = links;
  if (!assignments.length) return "";
  const rows = assignments.map(({ role, hex, source }) => {
    const label = roleLabels[role as keyof typeof roleLabels];
    const changed = source && upper(source.hex) !== upper(hex)
      ? ` <small>adjusted from ${escapeHtml(nameOf(source))} ${upper(source.hex)} to reach 4.5:1</small>`
      : source ? ` <small>${escapeHtml(nameOf(source))}</small>` : "";
    return `<tr><th scope="row">${label}</th><td>${chip(hex)} <code>${upper(hex)}</code>${changed}</td></tr>`;
  }).join("");
  const css = assignments.map(({ role, hex }) =>
    `  --${role === "onAccent" ? "on-accent" : role}: ${upper(hex)};`).join("\n");
  return `<section aria-labelledby="web-title">
    <h2 id="web-title">Use it on a website</h2>
    <p>Swatchproof chooses the lightest background among assignments that need the fewest text corrections to reach 4.5:1. ${combination.swatches.length === 2 ? "With two colours, buttons use the studio defaults." : "Check the button and link against the card separately."}</p>
    <table class="roles"><tbody>${rows}</tbody></table>
    <pre><code>:root {\n${css}\n}</code></pre>
    <p><a class="button" href="${escapeHtml(links.web)}">Preview on a dashboard</a></p>
  </section>`;
}

function related(combination: Combination, all: Combination[]) {
  const hexes = new Set(combination.swatches.map(({ hex }) => upper(hex)));
  return all
    .filter((other) => other !== combination)
    .map((other) => ({ other, shared: other.swatches.filter(({ hex }) => hexes.has(upper(hex))).length }))
    .filter(({ shared }) => shared)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, 8)
    .map(({ other }) => other);
}

function palettePage(
  combination: Combination,
  index: number,
  group: Combination[],
  all: Combination[],
  wadaHexes: Map<string, Swatch>,
  cssHexes: Map<string, CssColour>,
  memberOf: Collection[],
  options: SiteOptions,
): Page {
  const path = palettePath(combination);
  const wada = typeof combination.id === "number";
  const names = combination.swatches.map(nameOf);
  const title = wada
    ? `Wada combination ${combination.id}: ${list(names)}`
    : `${combination.id} colour palette`;
  const description = wada
    ? `HEX, RGB and OKLCH codes for Sanzo Wada's combination ${combination.id} (${list(names)}), with WCAG contrast for every pair and a ready-made website theme.`
    : `HEX, RGB and OKLCH codes for the ${combination.id} palette (${list(names)}), with WCAG contrast for every pair and a ready-made website theme.`;
  const links = editorLinks(combination);
  const lead = wada
    ? `From Sanzo Wada’s <cite>A Dictionary of Color Combinations</cite>. ${pairResults(combination.swatches)[0].body
      ? "This palette contains a pair you can use for body text without changing either colour."
      : "None of these original pairs reaches 4.5:1 for body text. Compare the adjusted website colours below."}`
    : escapeHtml(combination.note ?? "");
  const nearby = related(combination, all);
  const previous = group[index - 1];
  const next = group[index + 1];
  const pilotGuide = path === "/palettes/nordic-limewash"
    ? `<p class="note">Pairing guide: <a href="${paintPilotPath}">Sage green and warm cream for a living room</a></p>`
    : path === "/palettes/developer-docs"
      ? `<p class="note">Pairing guide: <a href="${webPilotPath}">High-contrast cream and plum for websites</a></p>`
      : "";
  const body = `
    <div class="intro"><h1>${escapeHtml(title)}</h1><p>${lead}</p></div>
    <div class="hero" aria-hidden="true">${combination.swatches.map((swatch) =>
      `<span style="background:${upper(swatch.hex)};color:${neutralText(swatch.hex)}"><b>${escapeHtml(nameOf(swatch))}</b>${upper(swatch.hex)}</span>`).join("")}</div>
    <p class="actions"><a class="button" href="${escapeHtml(links.web)}">Preview on a website</a> <a class="button outline" href="${escapeHtml(links.paint)}">Try on walls</a> ${pinLink(options, path, description)}</p>
    ${pilotGuide}
    ${memberOf.length ? `<p class="note">In ${memberOf.length === 1 ? "the collection" : "the collections"} ${collectionLinks(memberOf)}</p>` : ""}
    ${paletteSamples(combination, links)}
    <section aria-labelledby="codes-title"><h2 id="codes-title">Colour codes</h2>${codesTable(combination.swatches, wadaHexes, cssHexes)}</section>
    ${contrastSection(combination.swatches)}
    ${wada ? `<p><a href="${wadaPath}">Find original Wada pairs that meet WCAG AA for text</a></p>` : ""}
    ${webSection(combination, links)}
    ${nearby.length ? `<section aria-labelledby="related-title"><h2 id="related-title">Palettes that share these colours</h2>${cards(nearby)}</section>` : ""}
    ${previous || next ? `<nav class="pager" aria-label="More palettes">${previous ? `<a href="${palettePath(previous)}" rel="prev">← ${escapeHtml(combinationName(previous))}</a>` : "<span></span>"}${next ? `<a href="${palettePath(next)}" rel="next">${escapeHtml(combinationName(next))} →</a>` : ""}</nav>` : ""}`;
  const share: ImageSpec = {
    title: wada ? `Wada combination ${combination.id}` : String(combination.id),
    subtitle: list(names),
    swatches: combination.swatches.map((swatch, index) => ({ name: names[index], hex: upper(swatch.hex) })),
  };
  return {
    path,
    image: share,
    html: shell(options, { path, title, description, body, ads: true, share, crumbs: [["Palettes", "/palettes/"], [combinationName(combination), path]] }),
  };
}

function palettePartners(palettes: Combination[], focal: string, wadaHexes: Map<string, Swatch>, nearest?: Swatch): PairingColour[] {
  const focalHexes = new Set([focal]);
  if (nearest) focalHexes.add(upper(nearest.hex));
  const partners = new Map<string, PairingColour>();
  for (const { swatches } of palettes) {
    const hasFocalColour = swatches.some(({ hex }) => upper(hex) === focal);
    const seen = new Set(focalHexes);
    for (const other of swatches) {
      const hex = upper(other.hex);
      if (seen.has(hex)) continue;
      seen.add(hex);
      const previous = partners.get(hex);
      const fromExactPalette = hasFocalColour || (previous !== undefined && !previous.nearestWada);
      partners.set(hex, {
        hex,
        name: wadaHexes.get(hex)?.name ?? other.name,
        palettes: (previous?.palettes ?? 0) + 1,
        nearestWada: fromExactPalette ? undefined : nearest?.name,
      });
    }
  }
  return [...partners.values()];
}

function colourReference(name: string, hex: string, options: SiteOptions, path: string, description: string, keywords = "") {
  const links = colourEditorLinks(hex);
  const { background, text } = textPairing(hex);
  const ratio = contrast(text, background);
  const white = contrast("#FFFFFF", hex);
  const black = contrast("#000000", hex);
  return `<div class="reference">
    <div class="swatch-proof">
      <div style="background:${hex};color:${neutralText(hex)}"><code>${hex}</code></div>
      <div style="background:${background};color:${text}">
        <b>${escapeHtml(name)} as ${text === hex ? "text" : "a background"}</b>
        <span><code>${text}</code> on <code>${background}</code> · ${ratioText(ratio)}</span>
      </div>
    </div>
    <section aria-labelledby="codes-title"><h2 id="codes-title">Colour codes</h2>
      <table class="roles"><tbody>
        ${keywords ? `<tr><th scope="row">CSS keyword</th><td>${keywords}</td></tr>` : ""}
        <tr><th scope="row">HEX</th><td><code>${hex}</code></td></tr>
        <tr><th scope="row">RGB</th><td><code>${rgbText(hex)}</code></td></tr>
        <tr><th scope="row">HSL</th><td><code>${hslText(hex)}</code></td></tr>
        <tr><th scope="row">OKLCH</th><td><code>${oklchText(hex)}</code></td></tr>
        <tr><th scope="row">White text</th><td>${ratioText(white)} · body text AA ${pass(passes(white))}</td></tr>
        <tr><th scope="row">Black text</th><td>${ratioText(black)} · body text AA ${pass(passes(black))}</td></tr>
      </tbody></table>
    </section>
  </div>
  <p class="actions"><a class="button" href="${escapeHtml(links.paint)}">Try on walls</a> <a class="button outline" href="${escapeHtml(links.web)}">Preview on a website</a> ${pinLink(options, path, description)}</p>`;
}

function colourPage(
  swatch: Swatch,
  wadaSwatches: Swatch[],
  all: Combination[],
  wadaHexes: Map<string, Swatch>,
  css: CssColour[],
  cssHexes: Map<string, CssColour>,
  options: SiteOptions,
): Page {
  const name = swatch.name;
  const hex = upper(swatch.hex);
  const path = colourPath(name);
  const title = `${name} ${hex}: codes, contrast and palettes`;
  const palettes = all.filter(({ swatches }) => swatches.some((other) => upper(other.hex) === hex));
  const wadaCount = palettes.filter(({ id }) => typeof id === "number").length;
  const partners = palettePartners(palettes, hex, wadaHexes);
  const ranked = partners
    .map((other) => ({ other, ratio: contrast(other.hex, hex) }))
    .sort((a, b) => b.ratio - a.ratio);
  const similar = nearest(hex, wadaSwatches.filter((other) => other !== swatch)).slice(0, 6);
  const [closestCss] = nearest(hex, css);
  const description = `${name} (${hex}) from Sanzo Wada's colour dictionary: RGB and OKLCH codes, text contrast and the ${palettes.length} ${palettes.length === 1 ? "palette" : "palettes"} that use it.`;
  const body = `
    <div class="intro"><h1>${escapeHtml(name)} <span class="hex">${hex}</span></h1>
      <p>${escapeHtml(name)} appears in ${wadaCount} of the 348 combinations in Sanzo Wada's <cite>A Dictionary of Color Combinations</cite>${palettes.length > wadaCount ? ` and ${palettes.length - wadaCount} curated Swatchproof ${palettes.length - wadaCount === 1 ? "palette" : "palettes"}` : ""}.</p></div>
    ${colourReference(name, hex, options, path, description)}
    ${recommendations(name, hex, partners)}
    <section aria-labelledby="partners-title"><h2 id="partners-title">Colours paired with ${escapeHtml(name)}, by contrast</h2>
      <p>Every colour that shares a Wada combination or curated palette with ${escapeHtml(name)}, ranked by contrast. Pairs at 4.5:1 or more work for body text.</p>
      <div class="scroll pairs"><table>
        <thead><tr><th scope="col">Colour</th><th scope="col">HEX</th><th scope="col">Ratio</th><th scope="col">Body text AA</th></tr></thead>
        <tbody>${ranked.map(({ other, ratio }) =>
          `<tr><th scope="row">${chip(other.hex)} ${swatchLink(other, wadaHexes, cssHexes, other.name)}</th><td><code>${upper(other.hex)}</code></td><td>${ratioText(ratio)}</td><td data-label="Body AA">${pass(ratio >= 4.5)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    <section aria-labelledby="palettes-title"><h2 id="palettes-title">Palettes with ${escapeHtml(name)}</h2>${cards(palettes)}</section>
    <section aria-labelledby="similar-title"><h2 id="similar-title">Similar colours</h2>
      <ul class="swatches">${similar.map(({ item }) =>
        `<li><a href="${colourPath(item.name)}">${chip(item.hex, " large")}<b>${escapeHtml(item.name)}</b><small>${upper(item.hex)}</small></a></li>`).join("")}</ul>
      <p>The nearest CSS named colour is <a href="${cssPath(closestCss.item.keyword)}">${escapeHtml(closestCss.item.name)}</a> (<code>${closestCss.item.keyword}</code>, ${closestCss.item.hex}).</p>
    </section>`;
  const share: ImageSpec = {
    title: name,
    subtitle: `${hex} · a colour from Sanzo Wada's dictionary, with partners`,
    swatches: [{ name, hex }],
    strip: ranked.slice(0, 8).map(({ other }) => upper(other.hex)),
  };
  return {
    path,
    image: share,
    html: shell(options, { path, title, description, body, ads: true, share, crumbs: [["Colours", "/colours/"], [name, path]] }),
  };
}

function closeness(distance: number) {
  return distance < 0.02 ? "nearly identical" : distance < 0.05 ? "close" : "the nearest, though visibly different";
}

function namedColourPage(
  colour: CssColour | (typeof everydayColours)[number],
  css: CssColour[],
  cssHexes: Map<string, CssColour>,
  wadaSwatches: Swatch[],
  wadaHexes: Map<string, Swatch>,
  all: Combination[],
  options: SiteOptions,
): Page {
  const { name, hex } = colour;
  const cssColour = "keyword" in colour;
  const keyword = cssColour ? colour.keyword : slug(name);
  const path = cssColour ? cssPath(keyword) : colourPath(name);
  const title = `${name} colour (${hex}): codes, shades and colours that go with it`;
  const [{ item: wada, distance }] = nearest(hex, wadaSwatches);
  const targetHexes = new Set([hex, upper(wada.hex)]);
  const palettes = all.filter(({ swatches }) => swatches.some((other) => targetHexes.has(upper(other.hex))));
  const matchedNames = [...new Map([[hex, name], [upper(wada.hex), wada.name]])]
    .filter(([value]) => palettes.some(({ swatches }) => swatches.some((other) => upper(other.hex) === value)))
    .map(([, label]) => escapeHtml(label)).join(" or ");
  const partners = palettePartners(palettes, hex, wadaHexes, wada);
  const ranked = partners
    .map((other) => ({ other, ratio: contrast(other.hex, hex) }))
    .sort((a, b) => b.ratio - a.ratio);
  const scale = lightnessScale(hex);
  const similar = cssColour
    ? nearest(hex, css.filter((other) => other !== colour)).slice(0, 6).map(({ item }) => ({ ...item, path: cssPath(item.keyword) }))
    : nearest(hex, wadaSwatches).slice(0, 6).map(({ item }) => ({ ...item, path: colourPath(item.name) }));
  const white = contrast("#FFFFFF", hex);
  const black = contrast("#000000", hex);
  const better = white >= black ? ["White", white] as const : ["Black", black] as const;
  const keywords = cssColour ? [keyword, ...colour.aliases].map((value) => `<code>${value}</code>`).join(" or ") : "";
  const description = `${name} (${hex})${cssColour ? ` is the CSS colour ${keyword}` : " is a Swatchproof reference colour"}. See its codes, shades, and pairings you can try on walls or websites.`;
  const intro = cssColour ? `${escapeHtml(name)} is one of the named colours in CSS, written ${keywords}.` : escapeHtml(colour.use);
  const body = `
    <div class="intro"><h1>${escapeHtml(name)} <span class="hex">${hex}</span></h1>
      <p>${intro} ${better[0]} text reaches ${ratioText(better[1])} on it${better[1] >= 4.5 ? ", enough for body text" : ", so keep text on it large"}.</p></div>
    ${colourReference(name, hex, options, path, description, keywords)}
    ${recommendations(name, hex, partners)}
    <section aria-labelledby="partners-title"><h2 id="partners-title">Colours that go with ${escapeHtml(name)}</h2>
      <p>The closest colour in Sanzo Wada's <cite>A Dictionary of Color Combinations</cite> is <a href="${colourPath(wada.name)}">${escapeHtml(wada.name)}</a> (${upper(wada.hex)}), ${closeness(distance)}. These are the other colours from palettes that contain ${matchedNames}, ranked by their contrast with ${escapeHtml(name)} itself.</p>
      <div class="scroll pairs"><table>
        <thead><tr><th scope="col">Colour</th><th scope="col">HEX</th><th scope="col">Contrast with ${escapeHtml(name)}</th><th scope="col">Body text AA</th></tr></thead>
        <tbody>${ranked.map(({ other, ratio }) =>
          `<tr><th scope="row">${chip(hex)}${chip(other.hex)} ${swatchLink(other, wadaHexes, cssHexes, other.name)}</th><td><code>${upper(other.hex)}</code></td><td>${ratioText(ratio)}</td><td data-label="Body AA">${pass(ratio >= 4.5)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    ${palettes.length ? `<section aria-labelledby="palettes-title"><h2 id="palettes-title">Palettes with ${matchedNames}</h2>${cards(cssColour ? palettes.slice(0, 12) : palettes)}</section>` : ""}
    <section aria-labelledby="scale-title"><h2 id="scale-title">Shades and tints of ${escapeHtml(name)}</h2>
      <p>Nine lightness steps in OKLCH that keep the hue of ${escapeHtml(name)}. Chroma is reduced only where sRGB cannot show it.</p>
      <ul class="swatches">${scale.map(({ step, hex: value }) =>
        `<li><span>${chip(value, " large")}<b>${step}</b><small>${value}</small></span></li>`).join("")}</ul>
      <pre><code>:root {\n${scale.map(({ step, hex: value }) => `  --${keyword}-${step}: ${value};`).join("\n")}\n}</code></pre>
    </section>
    <section aria-labelledby="similar-title"><h2 id="similar-title">Similar ${cssColour ? "CSS" : "Wada"} colours</h2>
      <ul class="swatches">${similar.map((item) =>
        `<li><a href="${item.path}">${chip(item.hex, " large")}<b>${escapeHtml(item.name)}</b><small>${upper(item.hex)}</small></a></li>`).join("")}</ul>
    </section>`;
  const share: ImageSpec = {
    title: name,
    subtitle: `${hex} · ${cssColour ? `CSS ${keyword}` : "Swatchproof reference"} · shades from light to dark`,
    swatches: [{ name, hex }],
    strip: scale.map(({ hex: value }) => value),
  };
  return {
    path,
    image: share,
    html: shell(options, { path, title, description, body, ads: true, share,
      crumbs: [cssColour ? ["CSS colours", "/css-colours/"] : ["Colours", "/colours/"], [name, path]] }),
  };
}

const studioNames = { paint: "Wall paint", web: "Website colours" } as const;

function guideLinks(guides: Guide[], showDescription = false) {
  return `<div class="guide-lists">${(["paint", "web"] as const).map((tool) => `
    <ul aria-label="${studioNames[tool]} guides">${guides.filter((guide) => guide.tool === tool).map((guide) => `
      <li><a href="${guide.path}">
        <span class="guide-print" aria-hidden="true">${guide.colours.map((hex) => chip(hex)).join("")}</span>
        <span>${escapeHtml(guide.title)}${showDescription ? `<small>${escapeHtml(guide.description)}</small>` : ""}</span>
      </a></li>`).join("")}</ul>`).join("")}</div>`;
}

const pilots = `<p class="pilot-links">Open the <a href="${paintPilotPath}">sage and cream living room</a>
  or the <a href="${webPilotPath}">cream and plum website</a> in the studio.</p>`;

function studios() {
  const paint = sageRoom();
  const web = creamSite();
  return `<ul class="tools">
    <li><a href="/paint/">
      ${roomSample(paint, "home")}
      <b>Wall paint</b><span>Move a colour from wall to ceiling, change the light or tint a photo of your own room. Print a list of the colours you chose.</span>
    </a><a class="try" href="/paint/?${escapeHtml(shareParams("paint", paint).toString())}">Try this sage and cream room</a></li>
    <li><a href="/web/">
      ${webSample(web)}
      <b>Website colours</b><span>Check text, buttons and borders in light and dark mode. Export the colours as CSS, Tailwind or Figma variables.</span>
    </a><a class="try" href="/web/?${escapeHtml(shareParams("web", web).toString())}">Try this plum and teal dashboard</a></li>
  </ul>`;
}

function collectionPage(collection: Collection, members: Combination[], options: SiteOptions): Page {
  const path = collectionPath(collection);
  const { title, description, intro, studio, theme } = collection;
  const examples = collection.examples.map(({ id, note }, i) => {
    const palette = members.find((member) => member.id === id);
    if (!palette) return "";
    const { paintDesign, webDesign } = editorLinks(palette);
    const name = escapeHtml(combinationName(palette));
    if (studio === "paint") return paintExample("room-" + i, paintDesign, name, escapeHtml(note));
    if (theme) webDesign.theme = theme;
    return webExample(webDesign, name, escapeHtml(note), theme
      ? ["Page text", "Muted card text", "Input border", "Button fill"]
      : ["Page text", "Muted card text", "Button label", "Button fill", "View report text"]);
  }).join("");
  const items = members.map((combination) => {
    const links = editorLinks(combination);
    const paint = `<a href="${escapeHtml(links.paint)}">Try on walls</a>`;
    const web = `<a href="${escapeHtml(links.web)}">Preview on a website</a>`;
    const dark = theme ? `<a href="/web/?${escapeHtml(shareParams("web", { ...links.webDesign, theme }).toString())}">Try in dark mode</a> · ` : "";
    return card(combination, `<p class="card-actions">${studio === "paint" ? `${paint} · ${web}` : `${dark}${web} · ${paint}`}</p>`);
  }).join("");
  const body = `
    <div class="intro"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(intro)}</p></div>
    <div class="comparison two">${examples}</div>
    <p class="note">${studio === "paint"
      ? `Screen colours are approximate. <a href="${lightingPath}">Compare the light</a> and check a physical sample in your room.`
      : `The studio checks text against the card or page where it appears. <a href="${theme ? themePath : buttonPath}">${theme ? "Check the light theme too" : "See how to fix contrast failures"}</a>.`}</p>
    <h2>All ${members.length} palettes in this collection</h2>
    ${theme ? "<p>Use Try in dark mode for the dark version. Preview on a website opens the light version.</p>" : ""}
    <ul class="cards with-actions">${items}</ul>
    <p><a href="${collectionsPath}">All collections</a> · <a href="/palettes/">All palettes</a></p>`;
  const swatches = [...new Map(members.map(({ swatches: [first] }) => [upper(first.hex), first])).values()].slice(0, 5);
  const share: ImageSpec = {
    title,
    subtitle: `${members.length} palettes`,
    swatches: swatches.map((swatch) => ({ name: nameOf(swatch), hex: upper(swatch.hex) })),
    strip: [...new Set(members.flatMap(({ swatches: all }) => all.map(({ hex }) => upper(hex))))],
  };
  return {
    path,
    image: share,
    html: shell(options, { path, title: /palettes|colours/i.test(title) ? title : `${title} colour palettes`, description, body, ads: true, share,
      crumbs: [["Palettes", "/palettes/"], ["Collections", collectionsPath], [title, path]] }),
  };
}

export function renderSite(collection: Combination[], named: Combination[], wadaSwatches: Swatch[], options: SiteOptions): Page[] {
  const wadaHexes = new Map(wadaSwatches.map((swatch) => [upper(swatch.hex), swatch]));
  const css = cssColours();
  const cssHexes = new Map(css.map((colour) => [upper(colour.hex), colour]));
  const all = [...named, ...collection];
  const byId = new Map(all.map((combination) => [combination.id, combination]));
  // Skip IDs missing from the given palettes so partial sites still render; tests check that the real data resolves.
  const members = new Map(collections.map((entry) =>
    [entry, entry.palettes.flatMap((id) => byId.get(id) ?? [])]));
  const memberOf = (combination: Combination) => collections.filter(({ palettes }) => palettes.includes(combination.id));
  const pages: Page[] = [];
  const add = (path: string, page: Omit<Parameters<typeof shell>[1], "path">) =>
    pages.push({ path, html: shell(options, { path, ...page }) });

  const guides = buildGuides(collection.map(({ id, swatches }) => ({
    id, size: swatches.length, pairs: pairResults(swatches),
  })));
  add("/", {
    title: "Colour palettes you can try on walls and websites",
    description: "Try paint colours in an illustrated room or a website palette on a live dashboard. Browse 380 palettes with HEX codes and WCAG contrast.",
    ads: false,
    image: "/paint-preview.png",
    body: `
      <div class="intro home"><h1>See colours together</h1>
        <p>Try paint in a room or check how easily you can read a website. Start with your own colour or choose from <a href="/palettes/">${all.length} palettes</a>.</p></div>
      ${studios()}
      <section aria-labelledby="guides-title" class="home-section"><div class="section-head"><h2 id="guides-title">Colour guides</h2><a href="${guidesPath}">All guides</a></div>
        ${guideLinks(guides)}</section>
      <section aria-labelledby="featured-title" class="home-section"><div class="section-head"><h2 id="featured-title">Palettes to start from</h2><a href="/palettes/">All ${all.length} palettes</a></div>
        ${cards(named.slice(0, 8))}
        ${pilots}</section>
      <section aria-labelledby="everyday-title"><h2 id="everyday-title">Everyday colours</h2>
        <ul class="everyday">${everydayColours.map(({ name, hex }) => `<li><a href="${colourPath(name)}">${chip(hex)}${name}</a></li>`).join("")}</ul>
        <p>More pairings with <a href="/css-colours/navy">navy blue</a>, <a href="/css-colours/olive">olive</a>, <a href="/colours/olive-green">olive green</a>, <a href="/css-colours/forestgreen">forest green</a>, <a href="/css-colours/beige">beige</a> and <a href="/css-colours/lavender">lavender</a>.</p>
        <p><a href="/colours/">Browse the 159 Wada colours</a> · <a href="/css-colours/">Browse CSS colour names</a></p></section>
      <section aria-labelledby="collections-title"><h2 id="collections-title">Collections</h2>
        <p>${collectionLinks(collections)}</p></section>`,
  });

  add(guidesPath, {
    title: "Colour guides for walls and websites",
    description: "Compare paint samples across rooms and lighting, test a dashboard in two themes and find Sanzo Wada colours that work together for text.",
    image: "/paint-preview.png",
    crumbs: [["Guides", guidesPath]],
    body: `
      <div class="intro"><h1>Colour guides</h1>
        <p>Compare the examples side by side. Open any one in a studio to change the colours, save it or share the result.</p></div>
      ${guideLinks(guides, true)}${pilots}`,
  });
  for (const { path, tool, title, description, intro, examples, body } of guides) {
    add(path, {
      title, description, ads: true, image: `/${tool}-preview.png`,
      crumbs: [["Guides", guidesPath], [title, path]],
      body: `<article>
        <div class="intro"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(intro)}</p></div>
        <div class="comparison">${examples.join("")}</div>
        <div class="reading">${body}</div>
        <footer class="article-end"><a href="/about">About Swatchproof and its methods</a> · <a href="${guidesPath}">All colour guides</a></footer>
      </article>`,
    });
  }

  add("/palettes/", {
    title: "Colour palettes with HEX codes and contrast",
    description: "380 colour palettes, including all 348 combinations from Sanzo Wada's A Dictionary of Color Combinations, with HEX codes and WCAG contrast for every pair.",
    crumbs: [["Palettes", "/palettes/"]],
    body: `
      <div class="intro"><h1>Colour palettes</h1><p>Open a palette for room and website previews, HEX, RGB and OKLCH codes, and contrast checks for every pair.</p></div>
      <p class="jump">Jump to <a href="#curated">curated palettes</a> · <a href="#wada-2">Wada pairs</a> · <a href="#wada-3">Wada trios</a> · <a href="#wada-4">Wada fours</a> · <a href="#collections">collections</a></p>
      ${paletteLibrary(named, collection)}
      <section aria-labelledby="collections"><h2 id="collections">Collections</h2><p>${collectionLinks(collections)} · <a href="${collectionsPath}">About the collections</a></p></section>
      ${pilots}
      <p><a href="/colours/">Wada colours</a> · <a href="/css-colours/">CSS colour names</a> · <a href="#content">Back to the top</a></p>`,
  });

  add("/colours/", {
    title: "The 159 colours of Sanzo Wada's dictionary",
    description: "All 159 colours from Sanzo Wada's A Dictionary of Color Combinations with HEX, RGB and OKLCH codes, text contrast and the palettes that use each one.",
    crumbs: [["Colours", "/colours/"]],
    body: `
      <div class="intro"><h1>Sanzo Wada's 159 colours</h1><p>Each colour page gives its codes and pairings you can try in either studio. Looking for a web colour such as navy or teal? See the <a href="/css-colours/">CSS colour names</a>, or explore pairing guides for <a href="${paintPilotPath}">sage green and warm cream walls</a> and <a href="${webPilotPath}">high-contrast cream and plum websites</a>.</p></div>
      <ul class="swatches">${wadaSwatches.map((swatch) =>
        `<li><a href="${colourPath(swatch.name)}">${chip(swatch.hex, " large")}<b>${escapeHtml(swatch.name)}</b><small>${upper(swatch.hex)}</small></a></li>`).join("")}</ul>`,
  });

  for (const group of [named, collection])
    group.forEach((combination, index) =>
      pages.push(palettePage(combination, index, group, all, wadaHexes, cssHexes, memberOf(combination), options)));

  add(collectionsPath, {
    title: "Colour palette collections for rooms and websites",
    description: `${collections.length} curated collections of colour palettes, from warm neutrals and sage greens to accessible and dark-mode website themes.`,
    crumbs: [["Palettes", "/palettes/"], ["Collections", collectionsPath]],
    body: `
      <div class="intro"><h1>Palette collections</h1><p>See how two palettes change the same room or dashboard. Open either example to adjust the colours, or choose another palette from the collection.</p></div>
      <ul class="cards">${collections.map((entry) => `<li><a class="card" href="${collectionPath(entry)}">
        <span class="band" aria-hidden="true">${members.get(entry)!.slice(0, 6).map(({ swatches: [first] }) => chip(first.hex)).join("")}</span>
        <b>${escapeHtml(entry.title)}</b><small>${escapeHtml(entry.description)}</small></a></li>`).join("")}</ul>`,
  });
  for (const entry of collections) pages.push(collectionPage(entry, members.get(entry)!, options));
  for (const swatch of wadaSwatches) pages.push(colourPage(swatch, wadaSwatches, all, wadaHexes, css, cssHexes, options));

  add("/css-colours/", {
    title: `All ${css.length} CSS colour names with HEX, RGB and HSL`,
    description: `Every named colour in CSS, from aliceblue to yellowgreen, with HEX, RGB, HSL and OKLCH codes, shade scales, text contrast and matching palettes.`,
    crumbs: [["CSS colours", "/css-colours/"]],
    body: `
      <div class="intro"><h1>CSS colour names</h1><p>CSS defines ${css.length} distinct named colours, plus spellings such as <code>grey</code> for <code>gray</code>. Each page gives the codes, a shade scale, the best text colour and the Wada colours that go with it.</p></div>
      <ul class="swatches">${css.map(({ keyword, name, hex }) =>
        `<li><a href="${cssPath(keyword)}">${chip(hex, " large")}<b>${escapeHtml(name)}</b><small><code>${keyword}</code> ${hex}</small></a></li>`).join("")}</ul>`,
  });
  for (const colour of [...css, ...everydayColours]) pages.push(namedColourPage(colour, css, cssHexes, wadaSwatches, wadaHexes, all, options));

  add("/about", {
    title: "About the colour tools and their sources",
    description: "Who maintains Swatchproof, how we select palettes, calculate contrast and simulate light, and where to report a colour or preview error.",
    crumbs: [["About", "/about"]],
    body: `
      <div class="intro"><h1>About Swatchproof</h1>
        <p>Thomas Bury maintains Swatchproof. It’s a free tool for trying a colour in a room or checking how it reads on a website. You can compare designs, save them in your browser and share a link without creating an account.</p></div>
      <section><h2>Where the colours come from</h2>
        <p>The 348 numbered palettes and 159 names come from Sanzo Wada’s <cite>A Dictionary of Color Combinations</cite>, via Matt DesLauriers’ <a href="https://github.com/mattdesl/dictionary-of-colour-combinations">digital swatches</a> (<a href="/wada-license.txt">MIT licence</a>). We keep the original order, names and HEX values from that dataset. The printed book may look different.</p>
        <p>The <a href="/palettes/">32 named palettes</a> are Swatchproof selections. Everyday colours like <a href="/colours/sage-green">sage green</a> are our reference samples. A name can cover many shades. Use the HEX value to reproduce the one you see here.</p>
        <p>When there’s no exact Wada match, we compare colours by distance in OKLab, a colour space designed to approximate perceived differences. The nearest swatch suggests other palettes to try. The reference page keeps the colour you started with.</p></section>
      <section><h2>What a contrast result means</h2>
        <p>The <a href="${wadaPath}">Wada comparison</a> tests every original pair. Website previews can adjust a text colour to make it readable. The palette page shows the original swatch alongside the adjustment.</p>
        <p>We use the final sRGB values and the <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html">WCAG 2.2 contrast formula</a>. Ordinary text needs 4.5:1 for AA and 7:1 for AAA. The studio checks large text and essential graphical cues at 3:1 for AA. We compare before rounding. The separate APCA lightness reading does not affect a WCAG grade.</p></section>
      <section><h2>What the room preview can tell you</h2>
        <p>The room illustration helps you judge how much of a colour you see and where two paints meet. The <a href="${lightingPath}">three lighting presets</a> change the illustration. They cannot predict the reflectance of a particular paint or finish. Try a dry sample in the room before you buy.</p></section>
      <section><h2>Updates and corrections</h2>
        <p>The <a href="${guidesPath}">illustrated guides</a> and collection notes were drafted with AI assistance. The previews and contrast results use the same calculations as the studios. Automated tests reopen example designs and compare their colours with the published examples.</p>
        <p>See <a href="https://github.com/ThomasBury/swatchproof/commits/main/">recent changes</a> or <a href="https://github.com/ThomasBury/swatchproof/issues">report a problem or suggest a palette on GitHub</a>. For a colour mismatch, include the page address, the HEX code and what you expected to see. Reports are public. Keep personal details and private photos out of them.</p></section>`,
  });

  const ads = options.adsenseClient
    ? `<section><h2>Advertising</h2>
        <p>Selected pages may load Google AdSense. Google and other advertising vendors may receive your IP address, browser information and the page address. They may use cookies or other identifiers to serve and measure ads and, where permitted, personalise them based on visits to this and other websites.</p>
        <p>Read <a href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites that use its services</a>. You can turn off personalised ads in <a href="https://myadcenter.google.com/">My Ad Center</a> or through <a href="https://www.aboutads.info/choices/">aboutads.info</a>.</p></section>`
    : "";
  const analytics = options.beaconToken
    ? `<section><h2>Visitor statistics</h2>
        <p>Swatchproof counts page views with Cloudflare Web Analytics. It sets no cookies and does not track you across sites. <a href="https://www.cloudflare.com/web-analytics/">About Cloudflare Web Analytics</a></p></section>`
    : "";
  add("/privacy", {
    title: "Privacy policy",
    description: "What Swatchproof stores, what it sends and what third parties receive.",
    crumbs: [["Privacy", "/privacy"]],
    body: `
      <div class="intro"><h1>Privacy policy</h1><p>Last updated 19 December 2026.</p></div>
      <section><h2>Designs, photos and shared links</h2>
        <p>The studios keep your current design in the tab’s session storage and up to four saved designs per studio in local storage. Clear the browser’s site data to remove them. Tint a photo works in your browser. Your photo is never uploaded or included in a share link.</p>
        <p>A shared link includes colours and settings in its address. Anyone who receives it can see them. Opening a shared link or a studio example sends that address to our hosting provider. It can also appear in your browser history.</p></section>
      <section><h2>Hosting</h2>
        <p>Cloudflare hosts Swatchproof and processes your IP address and browser details to deliver pages and protect the site. <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a></p></section>
      ${analytics}
      ${ads}
      <section><h2>Contact</h2>
        <p>For questions about this policy, <a href="https://github.com/ThomasBury/swatchproof/issues">open an issue on GitHub</a>. Issues are public. Do not include personal data.</p></section>`,
  });

  return pages;
}
