import { contrast, correction, suggestions } from "./colour.ts";
import { defaultFloor, example, lightingPresets, shareParams, startingPalette, type Design, type Tool } from "./design.ts";
import { roomSample, webSample } from "./specimens.ts";
import { contrastResults, resolveWeb } from "./web-preview.ts";
import type { Swatch } from "./wada.ts";

export const guidesPath = "/guides/";
export const ceilingPath = guidesPath + "wall-and-ceiling-colours";
export const featurePath = guidesPath + "feature-wall-door-and-floor";
export const lightingPath = guidesPath + "paint-in-different-light";
export const themePath = guidesPath + "light-and-dark-website-colours";
export const buttonPath = guidesPath + "button-colour-contrast";
export const wadaPath = guidesPath + "wada-text-contrast";
export const wadaCsvPath = "/assets/wada-text-contrast.csv";
export const paintPilotPath = "/wall-paint/sage-green-and-warm-cream-living-room";
export const webPilotPath = "/website-colours/high-contrast-cream-and-plum-palette";

export interface Guide {
  path: string;
  tool: Tool;
  title: string;
  description: string;
  intro: string;
  examples: string[];
  body: string;
  colours: string[];
}

const ratio = (value: number) => value.toFixed(2) + ":1";
const preset = (tool: Tool, d: Design) =>
  `/${tool}/?${shareParams(tool, d).toString().replaceAll("&", "&amp;")}`;
const swatch = (label: string, value: string) =>
  `<div><dt><i class="chip" style="background:${value}"></i> ${label}</dt><dd><code>${value}</code></dd></div>`;

export function paintExample(id: string, d: Design, name: string, note: string) {
  const { wall, feature, ceiling } = d.colours;
  return `<figure>
    ${roomSample(d, id)}
    <figcaption><h2>${name}</h2><p>${note}</p>
      <dl class="readings">${swatch("Main wall", wall)}
        ${d.pair === "feature" ? swatch("Feature wall", feature) : ""}
        ${swatch("Ceiling", ceiling)}
        ${d.door ? swatch("Door", d.door) : ""}
        ${swatch("Floor", d.floor ?? defaultFloor)}
      </dl>
      <a class="try" href="${preset("paint", d)}">Try ${name}</a>
    </figcaption>
  </figure>`;
}

export function sageRoom(): Design {
  const d = example("paint");
  d.mode = "pair";
  d.ceilingMode = "manual";
  d.colours.ceiling = "#F3E5D5";
  return d;
}

function ceilings(): Guide {
  const d = sageRoom();
  const wall = d.colours.wall;
  const choices = suggestions(wall, "ceiling", d.colours.ceiling);
  const mist = choices.find(({ name }) => name === "Mist")!.value;
  const chalk = choices.find(({ name }) => name === "Chalk")!.value;
  const option = (ceiling: string) => ({ ...d, colours: { ...d.colours, ceiling } });
  return {
    path: ceilingPath, tool: "paint", title: "What ceiling colour goes with sage green walls?",
    description: "Compare a pale sage tint, warm cream and chalk white above the same sage walls. Try each ceiling in a room and check the join against your trim.",
    colours: [wall, mist, d.colours.ceiling, chalk],
    intro: "Start with cream if you want to pick up the oak floor, or a pale tint of the wall colour if you want the corner to fade. White draws the sharpest line. Compare the strip above the picture in these three rooms.",
    examples: [
      paintExample("mist", option(mist), "Mist", "The ceiling keeps a trace of green. Look at the left corner above the window, where the change of colour is easiest to see."),
      paintExample("cream", d, "Warm cream", "The ceiling echoes the sofa and floor. Against that warmer edge the green on the back wall stands apart."),
      paintExample("chalk", option(chalk), "Chalk", "The brightest ceiling separates the two planes. Compare it with the skirting under the end table. The trim now looks cream."),
    ],
    body: `
      <h2>Check the white you already have</h2>
      <p>In this <a href="${paintPilotPath}">sage and cream living room</a>, the skirting stays <code>#EBE4D7</code>. If your room has a white cornice, that strip will sit between the two colours. Hold the ceiling sample beside the cornice before you judge it against the wall. Two whites that look alike on separate cards can show a pink or yellow edge side by side.</p>
      <h2>Make a tint of your own wall colour</h2>
      <p>In Wall paint, select the main wall and enter your HEX code in Tune. Select the ceiling and compare the suggestions. Mist raises lightness by 0.13 on the 0–1 OKLCH scale and keeps 40% of the wall’s chroma, a measure of colour intensity. Chalk raises lightness by 0.30 and keeps only 12% of the chroma. For this sage, Chalk reaches the brightest value the screen can show.</p>
      <p>For a fourth comparison, <a href="${preset("paint", { ...d, mode: "single" })}">carry the sage across the ceiling</a>. A single colour removes the painted line. The way the light falls can still leave a visible corner.</p>
      <h2>Test the join in the room</h2>
      <p>Hold one dry sample vertically and the other horizontally where the surfaces meet. Look from the doorway, then from your usual seat with the lamps on. The screen preview is approximate. Test a physical paint sample in the intended finish before buying the full amount.</p>
      <p>Next, <a href="${lightingPath}">compare one paint under three lights</a> or browse <a href="/palettes/collections/sage-and-olive-greens">sage and olive palettes</a>.</p>`,
  };
}

function features(): Guide {
  const d = example("paint", 2, "bedroom");
  d.ceilingMode = "manual";
  d.colours.wall = "#96ADB3";
  d.floor = defaultFloor;
  d.door = "#F5F0E6";
  const choices = suggestions(d.colours.wall, "feature", d.colours.wall);
  const notes = {
    Tonal: "The smaller change keeps the headboard and the picture prominent. Start here if patterned bedding already draws your eye.",
    Deep: "The darker wall outlines the timber bed. The pale door on the right now stands out as a second light shape.",
    Shifted: "The extra blue in this grey picks up the cooler side of the window. Compare the edge of the wooden headboard against it.",
  };
  const variations = choices.map(({ value }) => ({ ...d, colours: { ...d.colours, feature: value } }));
  const deep = variations[1];
  return {
    path: featurePath, tool: "paint", title: "Match a feature wall to the door and floor",
    description: "Test three blue-grey feature walls behind a timber bed. Change just the door or floor to see which choice competes with the headboard.",
    colours: [d.floor, d.colours.wall, ...choices.map(({ value }) => value)],
    intro: "Set the colour of the floor first. Then try the wall behind the largest piece of furniture. Here the floor, pale door and side walls stay fixed so you can judge the outline of one bed against three blue-greys.",
    examples: choices.map(({ name }, i) => paintExample(name.toLowerCase(), variations[i], name, notes[name as keyof typeof notes])),
    body: `
      <h2>Does the door need to stand out?</h2>
      <p>Look at Deep from the foot of the bed. The contrast behind the headboard helps frame it, but the pale door catches the eye too. <a href="${preset("paint", { ...deep, door: undefined })}">Let the door follow the main wall</a> and compare the two ends of the room. Keep the door distinct if finding it easily matters more than blending it in.</p>
      <p>In Wall paint, <strong>Edit door colour</strong> sets an independent colour. <strong>Match main wall</strong> makes the door follow future changes to the side walls. Putting the same HEX code in both fields only matches them until you edit one.</p>
      <h2>Try a different floor without repainting</h2>
      <p><a href="${preset("paint", { ...deep, floor: "#A2A5A3" })}">Replace the oak colour with a grey tile colour</a>. The bed now carries most of the warmth. If the floor and wall start to run together, compare the light strip of skirting between them before you pick another blue. The illustration changes the floor colour only. It cannot reproduce the grain or shine of your floor.</p>
      <h2>Take two options back to the bedroom</h2>
      <p>Set <strong>Existing floor</strong> to the main colour you see from the doorway. Save two designs in Saved swatches, then print a paint spec sheet for each. Screen previews are approximate. Put a dry physical sample behind the headboard and then near the skirting. Check both spots with your bedside light on.</p>
      <p>Compare <a href="/palettes/collections/coastal-and-muted-blues">other muted blues</a> or <a href="${ceilingPath}">choose a ceiling for the side walls</a>.</p>`,
  };
}

function light(): Guide {
  const d = example("paint", 1, "kitchen");
  d.ceilingMode = "manual";
  const notes = {
    north: "Look above the shelf on the left. The cooler cast is easiest to judge beside the cream cups and the pale ceiling.",
    golden: "The warm light from the left brings the clay wall closer to the timber shelf. Check whether you can still pick out its edge.",
    evening: "Compare the corner by the door with the open wall above the sink. Notice how different the same paint looks across one surface.",
  };
  return {
    path: lightingPath, tool: "paint", title: "How light changes a paint colour",
    description: "See the same terracotta kitchen in north daylight, golden hour and evening light. Use a simple sample test to choose paint for the hours you spend there.",
    colours: [d.colours.wall, d.colours.ceiling, defaultFloor, "#685A48"],
    intro: "Judge the wall at the time you use the room most. In a kitchen where you cook after dark, check the evening view first. These three views use exactly the same clay paint and cream ceiling.",
    examples: (["north", "golden", "evening"] as const).map((lighting) =>
      paintExample(lighting, { ...d, lighting }, lightingPresets[lighting], notes[lighting])),
    body: `
      <h2>Why the HEX stays the same</h2>
      <p>The wall stays <a href="/colours/terracotta">terracotta <code>#C78E76</code></a>. Swatchproof draws a cool or warm layer over the whole scene. The evening preset concentrates the glow near the left and darkens the opposite corner. The swatches and printed sheet keep the underlying colours.</p>
      <p>These are approximate illustrations. The 2700 K label describes the warm lamp the illustration suggests. It cannot predict how a particular bulb, window or paint finish will change the light in your kitchen.</p>
      <h2>Make a one-day sample sheet</h2>
      <p>Paint a moveable board for each candidate and let it dry according to the maker’s instructions. Label the back. Put one physical paint sample at a time beside the cabinet, then move it to the darkest corner. Record the time and the lights that were on.</p>
      <ol>
        <li><strong>In daylight</strong>, check whether the cupboard still looks the colour you want beside the wall.</li>
        <li><strong>Near sunset</strong>, stand where you first see the kitchen. Note any patch that becomes too orange for your taste.</li>
        <li><strong>After dark</strong>, turn on the lights you use to cook. Check the backsplash and the shadow under the shelf separately.</li>
      </ol>
      <p>If only one candidate works during dinner, keep that one for a larger test. If both go dull under the shelf, try the task light before changing the paint. See <a href="https://www.benjaminmoore.com/en-us/color-overview/color-insights/color-handbook">Benjamin Moore’s notes on moving samples between light sources</a>.</p>
      <p>Try <a href="/palettes/collections/earthy-terracotta-and-clay">other clay colours</a> or <a href="${featurePath}">test a feature wall against a fixed floor</a>.</p>`,
  };
}

function website(background: string, text: string, accent: string, onAccent: string): Design {
  const d = example("web", 1);
  Object.assign(d.colours, { background, text, accent, onAccent });
  return d;
}

type Check = ReturnType<typeof contrastResults>[number]["label"];

export function webExample(d: Design, name: string, note: string, checks: Check[]) {
  const tokens = resolveWeb(d);
  const results = contrastResults(tokens);
  const rows = checks.map((label) => {
    const { aa, ratio: value } = results.find((r) => r.label === label)!;
    return `<div><dt>${label}</dt><dd>${ratio(value)} <b class="${aa ? "pass" : "fail"}">${aa ? "Pass" : "Fail"}</b></dd></div>`;
  }).join("");
  return `<figure>
    ${webSample(d)}
    <figcaption><h2>${name}</h2><p>${note}</p>
      <dl class="readings">
        ${swatch("Page", tokens.background)}${swatch("Text", tokens["primary-text"])}
        ${d.mode === "site" ? swatch("Button", tokens.accent) + swatch("Label", tokens["text-on-accent"]) : ""}
        ${rows}
      </dl>
      <a class="try" href="${preset("web", d)}">Open ${name}</a>
    </figcaption>
  </figure>`;
}

const wcagText = "https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html";
const wcagUI = "https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html";

export const creamSite = () => website("#F3EADF", "#492E46", "#35615E", "#FFFFFF");

function themes(): Guide {
  const light = creamSite();
  const dark = { ...light, theme: "dark" } as const;
  const fixed = website(light.colours.background, "#321F30", "#75C6BA", "#132A27");
  fixed.theme = "dark";
  const starter = startingPalette("web");
  const darkStarter = { ...starter, theme: "dark" } as const;
  const linkRatio = (d: Design) => {
    const { accent, surface } = resolveWeb(d);
    return ratio(contrast(accent, surface));
  };
  const checks: Check[] = ["Page text", "Muted card text", "Input border", "Alert icon"];
  return {
    path: themePath, tool: "web", title: "Build a website palette for light and dark mode",
    description: "Follow a cream and plum palette into dark mode. Check muted text, borders and icons on the card, fix the failing colours and export both themes.",
    colours: ["#F3EADF", "#492E46", "#35615E", "#75C6BA", "#132A27"],
    intro: "The paragraph still passes in dark mode, but the small caption, input border and alert icon fail. Test each against the surface it touches. Here is what changes when you switch one cream and plum dashboard to dark mode.",
    examples: [
      webExample(light, "Light theme", "Deep plum sits on cream. The slightly lighter card behind the caption and input has its own background colour.", checks),
      webExample(dark, "First dark theme", "The page and text change lightness. Teal stays fixed, so the button and alert icon almost disappear against the card.", checks),
      webExample(fixed, "Revised dark theme", "Lighter text strengthens the caption and input border. Mint replaces teal, with a dark label for the button.", checks),
    ],
    body: `
      <h2>Find the colour underneath the text</h2>
      <p>In the <a href="${webPilotPath}">light dashboard</a>, page text sits on <code>#F3EADF</code>. The Activity card uses <code>#FDF4E9</code>. Its “Projects this month” caption mixes the primary text with 23% of that card colour. Testing the page paragraph alone misses both changes.</p>
      <p>Open the first dark theme and select <strong>Tune</strong>. Compare Page text with Muted card text. Then check Input border and Alert icon. The border follows the text colour, while the icon follows the accent. The two failures need different fixes.</p>
      <h2>Adjust the base, then the accent</h2>
      <ol>
        <li>Set the base text to <code>#321F30</code>. In dark mode Swatchproof reverses the lightness of the base text and background. A darker base gives lighter displayed text, here <code>#B79FB4</code>. The border also gets lighter.</li>
        <li>Set the accent to <code>#75C6BA</code> and its label to <code>#132A27</code>. The accent stays the same when you switch modes. Recheck the link as well as the icon because they share that colour.</li>
        <li>Export the revised dark theme while Dark is selected. Open the original light example separately for the light export. Switching the revised palette back to Light leaves a pale mint link on a pale card.</li>
      </ol>
      <h2>Can one accent work in both themes?</h2>
      <p>Yes, if the two card colours are far enough apart. The studio’s starting pink <code>${starter.colours.accent}</code> gives a View report link of <a href="${preset("web", starter)}">${linkRatio(starter)} on the light card</a> and <a href="${preset("web", darkStarter)}">${linkRatio(darkStarter)} on the dark card</a>. Both just clear 4.5:1.</p>
      <p>Try tinting the light card by changing the page background to <code>#F3EADF</code>. The pink stays the same, but the link falls below 4.5:1. That narrow margin is a reason to consider separate accents for each theme.</p>
      <h2>What a pass covers</h2>
      <p>These are WCAG 2.2 AA contrast checks. <a href="${wcagText}">Ordinary text needs 4.5:1</a>. <a href="${wcagUI}">Required input outlines and meaningful icons need 3:1</a> against adjacent colours. Check focus, hover, error states and keyboard use on your finished site too.</p>
      <p>Next, <a href="${buttonPath}">test a button label and its fill separately</a> or browse <a href="/palettes/collections/dark-mode-interfaces">dark interface palettes</a>.</p>`,
  };
}

function buttons(): Guide {
  const bg = "#F8F7F2";
  const ink = "#1C1F2A";
  const pink = "#F16AB7";
  const berry = "#AC2360";
  const checks: Check[] = ["Button label", "Button fill", "View report text"];
  return {
    path: buttonPath, tool: "web", title: "How to fix button colour contrast",
    description: "Test a pink button against three WCAG checks. Compare a dark label with a darker fill, then check whether the accent also works as link text.",
    colours: [bg, pink, berry, ink],
    intro: "Changing a white label to near-black fixes the words inside this pink button. The button edge and the link beside it still fail. If one accent has to do all three jobs, change the fill as well.",
    examples: [
      webExample(website(bg, ink, pink, "#FFFFFF"), "White on pink", "The label blends into the fill. The same pink also has too little contrast against the card for a small text link.", checks),
      webExample(website(bg, ink, pink, "#111111"), "Dark label", "The label is readable. Compare the last two rows with the first example. Neither ratio has moved.", checks),
      webExample(website(bg, ink, berry, "#FFFFFF"), "Berry button", "A darker pink works against the card. White works again inside the button, and the same berry can carry the link.", checks),
    ],
    body: `
      <h2>Check three different pairs</h2>
      <ol>
        <li><strong>Button label.</strong> Compare the words “Create project” with the rectangle behind them. For this ordinary-sized text the <a href="${wcagText}">AA minimum is 4.5:1</a>.</li>
        <li><strong>Button fill.</strong> Compare the rectangle with the card <code>#FCFBF6</code>, not the page behind the card. The studio checks 3:1. <a href="${wcagUI}">WCAG requires that contrast for visual cues needed to identify the control</a>. A decorative fill around an already identifiable control can be different.</li>
        <li><strong>View report text.</strong> The dashboard uses the accent for this ordinary-sized link too. Against the card it has exactly the fill’s ratio, but needs 4.5:1. Underline links in running text so colour is never the only clue.</li>
      </ol>
      <h2>If the pink must stay</h2>
      <p>Keep the dark label and try a dark outline in your own component. Check the outline against its surroundings. Give text links a separate darker colour. The studio uses a single accent for the button and the link, so split those two roles in your CSS after export.</p>
      <p>Open <a href="${preset("web", { ...website(bg, ink, pink, "#111111"), theme: "dark" })}">the original pink with a dark label on a dark card</a>. The label contrast is unchanged. The edge and link now stand out. Keep a separate set of colours for each theme if that gives your brand colour a useful role in both.</p>
      <p>Try the same checks on <a href="/palettes/collections/high-contrast-accessible-ui">high-contrast palettes</a> or <a href="${themePath}">build a second theme</a>.</p>`,
  };
}

interface PaletteResult {
  id: number | string;
  size: number;
  pairs: { a: Swatch; b: Swatch; ratio: number; body: boolean; aaa: boolean }[];
}

function textDesign(pair: PaletteResult["pairs"][number]) {
  const d = example("web");
  const [a, b] = [pair.a.hex.toUpperCase(), pair.b.hex.toUpperCase()];
  const lighter = contrast(a, "#000000") >= contrast(b, "#000000");
  d.colours.background = lighter ? a : b;
  d.colours.text = lighter ? b : a;
  return d;
}

function wadaStudy(results: PaletteResult[]): Guide {
  const passing = results.filter(({ pairs }) => pairs[0].body);
  const allPairs = results.flatMap(({ pairs }) => pairs);
  const aaa = passing.filter(({ pairs }) => pairs[0].aaa).length;
  const checks: Check[] = ["Page text", "Muted card text"];
  const first = textDesign(results.find(({ id }) => id === 1)!.pairs[0]);
  const adjusted = { ...first, colours: {
    ...first.colours, text: correction(first.colours.text, first.colours.background)!,
  } };
  const lemon = textDesign(results.find(({ id }) => id === 60)!.pairs[0]);
  const groups = [2, 3, 4].map((size) => {
    const matches = passing.filter((entry) => entry.size === size).sort((a, b) => b.pairs[0].ratio - a.pairs[0].ratio);
    const total = results.filter((entry) => entry.size === size).length;
    const items = matches.map(({ id, pairs: [best] }) => {
      const d = textDesign(best);
      const { background, text } = d.colours;
      return `<li><a href="/palettes/wada-${id}">Wada #${id}</a>
        <span class="type-sample" style="background:${background};color:${text}" aria-hidden="true">Aa</span>
        <span><code>${text}</code> on <code>${background}</code></span>
        <span>${ratio(best.ratio)} · ${best.aaa ? "AAA" : "AA"}</span>
        <a href="${preset("web", d)}" aria-label="Try the strongest text pair from Wada ${id}">Try pair</a></li>`;
    }).join("");
    return `<details class="pair-finder"><summary>${size} colours · ${matches.length} of ${total} palettes pass</summary><ul>${items}</ul></details>`;
  }).join("");
  return {
    path: wadaPath, tool: "web", title: "Which Sanzo Wada palettes work for text?",
    description: `We tested every pair in ${results.length} Sanzo Wada palettes. Find the ${passing.length} with a text and background pair that meets WCAG AA without changing either colour.`,
    colours: [first.colours.background, first.colours.text, adjusted.colours.text, lemon.colours.background, lemon.colours.text],
    intro: `${passing.length} of the ${results.length} palettes contain at least one pair that meets WCAG AA for ordinary text. Only ${aaa} contain a pair that reaches AAA. Compare the original colours in #1 with a darker text adjustment and an unaltered pair from #60.`,
    examples: [
      webExample(first, "Original #1", "English Red and Cerulian Blue differ sharply in hue but have almost the same relative luminance. The words are hard to pick out.", checks),
      webExample(adjusted, "Adjusted #1", "Swatchproof darkens the blue until the paragraph passes. This new shade is outside the original pair. The muted caption still fails.", checks),
      webExample(lemon, "Original #60", "Dark Tyrian Blue on Pale Lemon Yellow leaves enough contrast for the softer caption as well. Both page colours come from the original pair.", checks),
    ],
    body: `
      <h2>Find a pair you can use unchanged</h2>
      <p>Choose the size of the original palette. Each row gives its strongest pair, with the darker colour as text. Open the number for the complete palette, or try the two colours on a dashboard. The studio supplies its own button colours in text mode.</p>
      ${groups}
      <p><a download href="${wadaCsvPath}">Download all ${allPairs.length.toLocaleString("en-US")} comparisons (CSV)</a>, including the pairs that fall short. In a spreadsheet, filter <code>aa_text</code> to TRUE and sort <code>ratio</code> from highest to lowest. The two HEX columns follow the swatch order in the book’s <a href="/wada-license.txt">licensed digital dataset</a>.</p>
      <h2>How we counted</h2>
      <p>We used the <a href="https://github.com/mattdesl/dictionary-of-colour-combinations/tree/c142bd0bc8049ea48db4da5eb397981f047e8ef4">digital swatches in the Wada dataset</a>. A two-colour palette gives one pair, a trio gives three and a set of four gives six. That makes 120 × 1 + 120 × 3 + 108 × 6 = ${allPairs.length.toLocaleString("en-US")} comparisons. A pair that occurs in two palettes counts once in each.</p>
      <p>For each pair we divide the lighter colour’s relative luminance plus 0.05 by the darker colour’s relative luminance plus 0.05. Reversing foreground and background leaves that number unchanged. We compare the full result with <a href="${wcagText}">4.5:1 for AA</a> and <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html">7:1 for AAA</a> before rounding for display.</p>
      <p>${allPairs.filter(({ body }) => body).length} comparisons meet AA. Several can belong to one palette, so we count each qualifying palette once. In <a href="/palettes/wada-125">#125</a>, only Violet Blue on Fawn clears 4.5:1. Putting Cerulian Blue on Fawn misses it. A pass for the strongest pair says nothing about the remaining swatches, small captions or <a href="${buttonPath}">button labels</a>.</p>
      <p>The numbers apply to opaque screen colours. Printed inks, paper and the light in a room fall outside this test. See <a href="/about">how Swatchproof handles source colours and adjustments</a>.</p>`,
  };
}

export function buildGuides(results: PaletteResult[]) {
  const guides = [ceilings(), features(), light(), themes(), buttons()];
  // Partial catalogues used for previews cannot support the full-dictionary comparison.
  if (results.length === 348) guides.push(wadaStudy(results));
  return guides;
}
