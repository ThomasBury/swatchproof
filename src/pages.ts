import { colorsNamed, formatHex, hsl, oklab, oklch, rgb } from "culori";
import { contrast, neutralText, pairingGroups, passes, toHex, type PairingColour } from "./colour.ts";
import { getColorDisplayName } from "./colour-name.ts";
import { example, shareParams, type Pair } from "./design.ts";
import { imagePath, imageSizes, type ImageSpec } from "./images.ts";
import collectionsData from "./collections-data.json" with { type: "json" };
import { assignWeb, combinationName, paletteCeiling, type Combination, type Swatch } from "./wada.ts";

/** A curated thematic collection of existing palettes, defined in collections-data.json. */
export interface Collection {
  slug: string;
  title: string;
  description: string;
  intro: string;
  studio: "paint" | "web";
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
export const paintPilotPath = "/wall-paint/sage-green-and-warm-cream-living-room";
export const webPilotPath = "/website-colours/high-contrast-cream-and-plum-palette";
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
    assignments,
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
  if (!asText) web.colours.accent = partner;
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
    ${(Object.keys(pairingRoles) as (keyof typeof pairingRoles)[]).map((role) => {
      const [heading, description] = pairingRoles[role];
      const rows = groups[role].map((partner) => {
        const paintPair = role === "tonal" && partner.lighter ? "ceiling" : "feature";
        const links = recommendedLinks(hex, partner.hex, paintPair, role === "text");
        const pair = escapeHtml(`${name} and ${partner.name}`);
        const source = partner.nearestWada ? `Pairs with ${partner.nearestWada} (nearest Wada colour)`
          : partner.palettes ? "Palette partner" : "Swatchproof suggestion";
        return `<tr><th scope="row">${chip(hex)}${chip(partner.hex)} ${escapeHtml(partner.name)}<br><small>${escapeHtml(source)}</small></th>
          <td><code>${partner.hex}</code></td><td>${ratioText(partner.ratio)}</td><td>${pass(passes(partner.ratio))}</td>
          <td><a href="${escapeHtml(links.paint)}" aria-label="Try ${pair} in Wall paint on the wall and ${paintPair === "ceiling" ? "ceiling" : "feature wall"}">Wall paint</a> · <a href="${escapeHtml(links.web)}" aria-label="Try ${pair} in Website colours as background and ${role === "text" ? "text" : "accent"}">Website colours</a></td></tr>`;
      });
      if (!rows.length) return "";
      return `<h3>${escapeHtml(heading)}</h3><p>${description}</p>
        <div class="scroll"><table aria-label="${escapeHtml(heading)}">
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
  const nav = [["/palettes/", "Palettes"], ["/colours/", "Colours"], ["/paint/", "Wall paint"], ["/web/", "Website colours"]]
    .map(([href, label]) =>
      `<a href="${href}"${page.path.startsWith(href) ? ' aria-current="page"' : ""}>${label}</a>`).join("");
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
      <p>Wada palettes and colour names from <a href="https://github.com/mattdesl/dictionary-of-colour-combinations">dictionary-of-colour-combinations</a> (<a href="/wada-license.txt">MIT</a>). On-screen colours vary by display, so check a physical sample before you buy paint.</p>
      <p><a href="/css-colours/">CSS colour names</a> · <a href="/about">About</a> · <a href="/privacy">Privacy</a> · <a href="/licences.txt">Licences</a></p>
    </footer>
  </body>
</html>
`;
}

function card(combination: Combination, after = "") {
  const names = combination.swatches.map(nameOf);
  return `<li><a class="card" href="${palettePath(combination)}">
    <span class="band" aria-hidden="true">${combination.swatches.map(({ hex }) => chip(hex)).join("")}</span>
    <b>${escapeHtml(combinationName(combination))}</b>
    <small>${escapeHtml(names.join(" · "))}</small>
  </a>${after}</li>`;
}

const cards = (combinations: Combination[]) =>
  `<ul class="cards">${combinations.map((combination) => card(combination)).join("")}</ul>`;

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
        <td><code>${upper(swatch.hex)}</code></td><td><code>${rgbText(swatch.hex)}</code></td><td><code>${oklchText(swatch.hex)}</code></td>
        <td>${text === "#000000" ? "Black" : "White"} (${ratioText(contrast(text, swatch.hex))})</td></tr>`;
    }).join("")}</tbody>
  </table></div>`;
}

function contrastSection(swatches: Swatch[]) {
  const pairs = pairResults(swatches);
  const passing = pairs.filter(({ body }) => body).length;
  const [best] = pairs;
  const summary = passing
    ? `${passing} of ${pairs.length} colour ${pairs.length === 1 ? "pair passes" : "pairs pass"} WCAG AA for body text. The strongest is ${escapeHtml(nameOf(best.a))} with ${escapeHtml(nameOf(best.b))} at ${ratioText(best.ratio)}.`
    : `No pair reaches the 4.5:1 that WCAG AA needs for body text. The strongest is ${escapeHtml(nameOf(best.a))} with ${escapeHtml(nameOf(best.b))} at ${ratioText(best.ratio)}${best.large ? ", which is enough for large headings, borders and icons" : ""}. Use black or white for paragraphs.`;
  return `<section aria-labelledby="contrast-title">
    <h2 id="contrast-title">Contrast between the colours</h2>
    <p>${summary}</p>
    <div class="scroll"><table>
      <thead><tr><th scope="col">Pair</th><th scope="col">Ratio</th><th scope="col">Body text AA (4.5:1)</th><th scope="col">Body text AAA (7:1)</th><th scope="col">Large text and icons (3:1)</th></tr></thead>
      <tbody>${pairs.map(({ a, b, ratio, body, aaa, large }) =>
        `<tr><th scope="row">${chip(a.hex)}${chip(b.hex)} ${escapeHtml(nameOf(a))} / ${escapeHtml(nameOf(b))}</th><td>${ratioText(ratio)}</td><td>${pass(body)}</td><td>${pass(aaa)}</td><td>${pass(large)}</td></tr>`).join("")}</tbody>
    </table></div>
    <p class="note">Results use the unrounded WCAG 2.2 ratio, so a pair shown as 4.50:1 can still fail. <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html">W3C contrast guidance</a></p>
  </section>`;
}

const roleLabels = { background: "Background", text: "Text", accent: "Button", onAccent: "Button text" } as const;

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
    <p>Swatchproof puts the lightest workable colour behind the text and changes as few colours as possible to reach 4.5:1. ${combination.swatches.length === 2 ? "With two colours, buttons use the studio defaults." : ""}</p>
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
    ? `Combination ${combination.id} in Sanzo Wada's <cite>A Dictionary of Color Combinations</cite> uses ${combination.swatches.length} colours: ${escapeHtml(list(names))}.`
    : `${escapeHtml(combination.note ?? "")} The palette uses ${escapeHtml(list(names))}.`;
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
    <section aria-labelledby="codes-title"><h2 id="codes-title">Colour codes</h2>${codesTable(combination.swatches, wadaHexes, cssHexes)}</section>
    ${contrastSection(combination.swatches)}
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
  const links = colourEditorLinks(hex);
  const white = contrast("#FFFFFF", hex);
  const black = contrast("#000000", hex);
  const textAdvice = white >= black
    ? `White text reaches ${ratioText(white)} on ${escapeHtml(name)}, so use white${white >= 4.5 ? "" : " only for large headings and icons"}.`
    : `Black text reaches ${ratioText(black)} on ${escapeHtml(name)}, so use black${black >= 4.5 ? "" : " only for large headings and icons"}.`;
  const description = `${name} (${hex}) from Sanzo Wada's colour dictionary: RGB and OKLCH codes, text contrast and the ${palettes.length} ${palettes.length === 1 ? "palette" : "palettes"} that use it.`;
  const body = `
    <div class="intro"><h1>${escapeHtml(name)} <span class="hex">${hex}</span></h1>
      <p>${escapeHtml(name)} appears in ${wadaCount} of the 348 combinations in Sanzo Wada's <cite>A Dictionary of Color Combinations</cite>${palettes.length > wadaCount ? ` and ${palettes.length - wadaCount} curated Swatchproof ${palettes.length - wadaCount === 1 ? "palette" : "palettes"}` : ""}. ${textAdvice}</p></div>
    <div class="hero single" aria-hidden="true"><span style="background:${hex};color:${neutralText(hex)}"><b>${escapeHtml(name)}</b>${hex}</span></div>
    <p class="actions"><a class="button" href="${escapeHtml(links.paint)}">Try on walls</a> <a class="button outline" href="${escapeHtml(links.web)}">Preview on a website</a> ${pinLink(options, path, description)}</p>
    <section aria-labelledby="codes-title"><h2 id="codes-title">Colour codes</h2>
      <table class="roles"><tbody>
        <tr><th scope="row">HEX</th><td><code>${hex}</code></td></tr>
        <tr><th scope="row">RGB</th><td><code>${rgbText(hex)}</code></td></tr>
        <tr><th scope="row">OKLCH</th><td><code>${oklchText(hex)}</code></td></tr>
        <tr><th scope="row">White text</th><td>${ratioText(white)} · body text AA ${pass(white >= 4.5)}</td></tr>
        <tr><th scope="row">Black text</th><td>${ratioText(black)} · body text AA ${pass(black >= 4.5)}</td></tr>
      </tbody></table>
    </section>
    ${recommendations(name, hex, partners)}
    <section aria-labelledby="partners-title"><h2 id="partners-title">Colours paired with ${escapeHtml(name)}, by contrast</h2>
      <p>Every colour that shares a Wada combination or curated palette with ${escapeHtml(name)}, ranked by contrast. Pairs at 4.5:1 or more work for body text.</p>
      <div class="scroll"><table>
        <thead><tr><th scope="col">Colour</th><th scope="col">HEX</th><th scope="col">Ratio</th><th scope="col">Body text AA</th></tr></thead>
        <tbody>${ranked.map(({ other, ratio }) =>
          `<tr><th scope="row">${chip(other.hex)} ${swatchLink(other, wadaHexes, cssHexes, other.name)}</th><td><code>${upper(other.hex)}</code></td><td>${ratioText(ratio)}</td><td>${pass(ratio >= 4.5)}</td></tr>`).join("")}</tbody>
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
  const pairing = textPairing(hex);
  const pairingRatio = contrast(pairing.text, pairing.background);
  const links = colourEditorLinks(hex);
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
    <div class="hero single" aria-hidden="true"><span style="background:${hex};color:${neutralText(hex)}"><b>${escapeHtml(name)}</b>${hex}</span></div>
    <p class="actions"><a class="button" href="${escapeHtml(links.paint)}">Try on walls</a> <a class="button outline" href="${escapeHtml(links.web)}">Preview on a website</a> ${pinLink(options, path, description)}</p>
    <section aria-labelledby="codes-title"><h2 id="codes-title">Colour codes</h2>
      <table class="roles"><tbody>
        ${cssColour ? `<tr><th scope="row">CSS keyword</th><td>${keywords}</td></tr>` : ""}
        <tr><th scope="row">HEX</th><td><code>${hex}</code></td></tr>
        <tr><th scope="row">RGB</th><td><code>${rgbText(hex)}</code></td></tr>
        <tr><th scope="row">HSL</th><td><code>${hslText(hex)}</code></td></tr>
        <tr><th scope="row">OKLCH</th><td><code>${oklchText(hex)}</code></td></tr>
        <tr><th scope="row">White text</th><td>${ratioText(white)} · body text AA ${pass(white >= 4.5)}</td></tr>
        <tr><th scope="row">Black text</th><td>${ratioText(black)} · body text AA ${pass(black >= 4.5)}</td></tr>
      </tbody></table>
    </section>
    ${recommendations(name, hex, partners)}
    <section aria-labelledby="partners-title"><h2 id="partners-title">Colours that go with ${escapeHtml(name)}</h2>
      <p>The closest colour in Sanzo Wada's <cite>A Dictionary of Color Combinations</cite> is <a href="${colourPath(wada.name)}">${escapeHtml(wada.name)}</a> (${upper(wada.hex)}), ${closeness(distance)}. These are the other colours from palettes that contain ${matchedNames}, ranked by their contrast with ${escapeHtml(name)} itself.</p>
      <div class="scroll"><table>
        <thead><tr><th scope="col">Colour</th><th scope="col">HEX</th><th scope="col">Contrast with ${escapeHtml(name)}</th><th scope="col">Body text AA</th></tr></thead>
        <tbody>${ranked.map(({ other, ratio }) =>
          `<tr><th scope="row">${chip(hex)}${chip(other.hex)} ${swatchLink(other, wadaHexes, cssHexes, other.name)}</th><td><code>${upper(other.hex)}</code></td><td>${ratioText(ratio)}</td><td>${pass(ratio >= 4.5)}</td></tr>`).join("")}</tbody>
      </table></div>
    </section>
    ${palettes.length ? `<section aria-labelledby="palettes-title"><h2 id="palettes-title">Palettes with ${matchedNames}</h2>${cards(cssColour ? palettes.slice(0, 12) : palettes)}</section>` : ""}
    <section aria-labelledby="scale-title"><h2 id="scale-title">Shades and tints of ${escapeHtml(name)}</h2>
      <p>Nine lightness steps in OKLCH that keep the hue of ${escapeHtml(name)}. Chroma is reduced only where sRGB cannot show it.</p>
      <ul class="swatches">${scale.map(({ step, hex: value }) =>
        `<li><span>${chip(value, " large")}<b>${step}</b><small>${value}</small></span></li>`).join("")}</ul>
      <pre><code>:root {\n${scale.map(({ step, hex: value }) => `  --${keyword}-${step}: ${value};`).join("\n")}\n}</code></pre>
    </section>
    <section aria-labelledby="text-title"><h2 id="text-title">Text that keeps ${escapeHtml(name)} on screen</h2>
      <p>${chip(pairing.background)}${chip(pairing.text)} Text <code>${pairing.text}</code> on <code>${pairing.background}</code> reaches ${ratioText(pairingRatio)}, which ${pairingRatio >= 4.5 ? "passes" : "fails"} WCAG AA for body text. <a href="${escapeHtml(links.web)}">Check it on a dashboard</a></p>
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

function collectionPage(collection: Collection, members: Combination[], options: SiteOptions): Page {
  const path = collectionPath(collection);
  const { title, description, intro, studio } = collection;
  const items = members.map((combination) => {
    const links = editorLinks(combination);
    const paint = `<a href="${escapeHtml(links.paint)}">Try on walls</a>`;
    const web = `<a href="${escapeHtml(links.web)}">Preview on a website</a>`;
    return card(combination, `<p class="card-actions">${studio === "paint" ? `${paint} · ${web}` : `${web} · ${paint}`}</p>`);
  }).join("");
  const body = `
    <div class="intro"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(intro)}</p></div>
    <p class="note">${members.length} palettes, best previewed in <a href="/${studio}/">${studioNames[studio]}</a>. Open a palette for its codes and contrast checks, or send it straight to a studio.</p>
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
    html: shell(options, { path, title: `${title} colour palettes`, description, body, ads: true, share,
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

  add("/", {
    title: "Colour palettes you can try on walls and websites",
    description: "Try paint colours in an illustrated room or a website palette on a live dashboard. Browse 380 palettes with HEX codes and WCAG contrast.",
    ads: false,
    image: "/paint-preview.png",
    body: `
      <div class="intro home"><h1>Try a colour palette where you will use it</h1>
        <p>Swatchproof shows colours together on the walls of a room or on a website, with contrast checks you can trust. Start from your own colour or one of 380 palettes.</p></div>
      <ul class="tools">
        <li><a href="/paint/"><img src="/paint-preview.png" alt="" width="600" height="315" /><b>Wall paint</b><span>Try wall, ceiling and feature colours in three illustrated rooms and three kinds of light. Print a paint spec sheet or tint your own photo.</span></a></li>
        <li><a href="/web/"><img src="/web-preview.png" alt="" width="600" height="315" /><b>Website colours</b><span>Preview a palette on a dashboard in light and dark themes, check WCAG and APCA contrast, then export CSS, Tailwind or Figma variables.</span></a></li>
      </ul>
      <section aria-labelledby="featured-title"><h2 id="featured-title">Palettes to start from</h2>${cards(named.slice(0, 8))}
        <p><a href="/palettes/">Browse all 380 palettes</a> · <a href="/colours/">Browse the 159 Wada colours</a> · <a href="/css-colours/">Browse the CSS colour names</a></p>
        <p>Pairing guides: <a href="${paintPilotPath}">Sage green and warm cream for a living room</a> · <a href="${webPilotPath}">High-contrast cream and plum for websites</a></p></section>
      <section aria-labelledby="everyday-title"><h2 id="everyday-title">Everyday colours</h2>
        <p>${everydayColours.map(({ name }) => `<a href="${colourPath(name)}">${name}</a>`).join(" · ")}
          · <a href="/css-colours/navy">Navy blue</a> · <a href="/css-colours/olive">Olive</a> · <a href="/colours/olive-green">Olive green</a>
          · <a href="/css-colours/forestgreen">Forest green</a> · <a href="/css-colours/beige">Beige</a> · <a href="/css-colours/lavender">Lavender</a></p></section>
      <section aria-labelledby="collections-title"><h2 id="collections-title">Collections</h2>
        <p>${collectionLinks(collections)}</p></section>`,
  });

  const byCount = (count: number) => collection.filter(({ swatches }) => swatches.length === count);
  add("/palettes/", {
    title: "Colour palettes with HEX codes and contrast",
    description: "380 colour palettes, including all 348 combinations from Sanzo Wada's A Dictionary of Color Combinations, with HEX codes and WCAG contrast for every pair.",
    ads: true,
    crumbs: [["Palettes", "/palettes/"]],
    body: `
      <div class="intro"><h1>Colour palettes</h1><p>Each palette page lists HEX, RGB and OKLCH codes, checks the contrast of every pair against WCAG 2.2 and suggests website roles. Open any palette in Wall paint or Website colours to try it.</p></div>
      <p class="jump">Jump to <a href="#collections">collections</a> · <a href="#curated">curated palettes</a> · <a href="#wada-2">Wada pairs</a> · <a href="#wada-3">Wada trios</a> · <a href="#wada-4">Wada fours</a> · <a href="/colours/">Wada colours</a> · <a href="/css-colours/">CSS colour names</a></p>
      <p class="jump">Pairing guides: <a href="${paintPilotPath}">Sage green and warm cream for a living room</a> · <a href="${webPilotPath}">High-contrast cream and plum for websites</a></p>
      <section aria-labelledby="collections"><h2 id="collections">Collections</h2><p>${collectionLinks(collections)} · <a href="${collectionsPath}">About the collections</a></p></section>
      <section aria-labelledby="curated"><h2 id="curated">Curated palettes</h2>${cards(named)}</section>
      ${[2, 3, 4].map((count) => `<section aria-labelledby="wada-${count}"><h2 id="wada-${count}">Sanzo Wada: ${count}-colour combinations</h2>${cards(byCount(count))}</section>`).join("")}`,
  });

  add("/colours/", {
    title: "The 159 colours of Sanzo Wada's dictionary",
    description: "All 159 colours from Sanzo Wada's A Dictionary of Color Combinations with HEX, RGB and OKLCH codes, text contrast and the palettes that use each one.",
    ads: true,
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
    ads: true,
    crumbs: [["Palettes", "/palettes/"], ["Collections", collectionsPath]],
    body: `
      <div class="intro"><h1>Palette collections</h1><p>Each collection gathers palettes from Sanzo Wada's dictionary and Swatchproof's curated set around one look or use, explains what they share, and links every palette to the Wall paint and Website colours studios.</p></div>
      <ul class="cards">${collections.map((entry) => `<li><a class="card" href="${collectionPath(entry)}">
        <span class="band" aria-hidden="true">${members.get(entry)!.slice(0, 6).map(({ swatches: [first] }) => chip(first.hex)).join("")}</span>
        <b>${escapeHtml(entry.title)}</b><small>${escapeHtml(entry.description)}</small></a></li>`).join("")}</ul>`,
  });
  for (const entry of collections) pages.push(collectionPage(entry, members.get(entry)!, options));
  for (const swatch of wadaSwatches) pages.push(colourPage(swatch, wadaSwatches, all, wadaHexes, css, cssHexes, options));

  add("/css-colours/", {
    title: `All ${css.length} CSS colour names with HEX, RGB and HSL`,
    description: `Every named colour in CSS, from aliceblue to yellowgreen, with HEX, RGB, HSL and OKLCH codes, shade scales, text contrast and matching palettes.`,
    ads: true,
    crumbs: [["CSS colours", "/css-colours/"]],
    body: `
      <div class="intro"><h1>CSS colour names</h1><p>CSS defines ${css.length} distinct named colours, plus spellings such as <code>grey</code> for <code>gray</code>. Each page gives the codes, a shade scale, the best text colour and the Wada colours that go with it.</p></div>
      <ul class="swatches">${css.map(({ keyword, name, hex }) =>
        `<li><a href="${cssPath(keyword)}">${chip(hex, " large")}<b>${escapeHtml(name)}</b><small><code>${keyword}</code> ${hex}</small></a></li>`).join("")}</ul>`,
  });
  for (const colour of [...css, ...everydayColours]) pages.push(namedColourPage(colour, css, cssHexes, wadaSwatches, wadaHexes, all, options));

  add("/about", {
    title: "About Swatchproof",
    description: "What Swatchproof is, where its palettes come from and how it checks contrast.",
    crumbs: [["About", "/about"]],
    body: `
      <div class="intro"><h1>About Swatchproof</h1><p>Swatchproof is a free colour tool for two jobs: choosing paint for a room and choosing colours for a website.</p></div>
      <section><h2>Where the palettes come from</h2>
        <p>The 348 numbered palettes and 159 colour names come from Sanzo Wada's <cite>A Dictionary of Color Combinations</cite>, through the MIT-licensed <a href="https://github.com/mattdesl/dictionary-of-colour-combinations">dictionary-of-colour-combinations</a> dataset. Swatchproof keeps Wada's swatch names, HEX values and swatch order. The curated palettes were chosen and tagged for Swatchproof.</p></section>
      <section><h2>How contrast is checked</h2>
        <p>Contrast uses the WCAG 2.2 formula on the final sRGB colours: 4.5:1 for body text, 7:1 for AAA and 3:1 for large text, borders and icons. Pass or fail uses the unrounded ratio. The Website colours studio also shows APCA lightness contrast.</p></section>
      <section><h2>Paint colours on screen</h2>
        <p>Screens, lighting and paint finish all change how a colour looks. Use Swatchproof to narrow your choice, then test a physical sample where it will be used.</p></section>
      <section><h2>Contact</h2>
        <p>Swatchproof is <a href="https://github.com/ThomasBury/swatchproof">open source</a>. To report a problem or suggest a palette, <a href="https://github.com/ThomasBury/swatchproof/issues">open an issue on GitHub</a>.</p></section>`,
  });

  const ads = options.adsenseClient
    ? `<section><h2>Advertising</h2>
        <p>Palette and colour pages show ads from Google AdSense. Google and its partners use cookies to show ads based on your visits to this and other websites. In the EEA, the UK and Switzerland, Google asks for your consent before it uses cookies for personalised ads.</p>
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
      <div class="intro"><h1>Privacy policy</h1><p>Last updated 5 December 2026.</p></div>
      <section><h2>Your designs stay in your browser</h2>
        <p>The studios keep your current design in the browser tab's session storage and up to four saved designs per studio in local storage. Neither is sent to Swatchproof. Clear your browser's site data to remove them. A share link contains the colours and settings in its address, so anyone you send it to can see them.</p>
        <p>Tint a photo works entirely in your browser. Your photo is not uploaded.</p></section>
      <section><h2>Hosting</h2>
        <p>Cloudflare hosts Swatchproof and processes your IP address and browser details to deliver pages and protect the site. <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare privacy policy</a></p></section>
      ${analytics}
      ${ads}
      <section><h2>Contact</h2>
        <p>For questions about this policy, <a href="https://github.com/ThomasBury/swatchproof/issues">open an issue on GitHub</a>.</p></section>`,
  });

  return pages;
}
