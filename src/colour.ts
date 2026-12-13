import {
  clampChroma,
  formatHex,
  oklch,
  parse,
  wcagContrast,
  type Oklch,
} from "culori";
import { hex } from "./design.ts";
export const contrast = wcagContrast;
export const passes = (ratio: number) => ratio >= 4.5;
export const toHex = (c: Oklch) =>
  formatHex(clampChroma(c, "oklch", "rgb")).toUpperCase();

export function parseColour(input: string) {
  const value = input.trim().toLowerCase();
  const normalisedHex = hex(value);
  if (normalisedHex) return normalisedHex;
  if (!value.startsWith("oklch(") || /\/\s*none\s*\)$/.test(value)) return null;
  const colour = parse(value);
  if (colour?.mode !== "oklch" || (colour.alpha ?? 1) !== 1) return null;
  const { l = 0, c = 0, h = 0 } = colour;
  if (![l, c, h].every(Number.isFinite)) return null;
  return toHex({ ...colour, l, c, h: h % 360 });
}
export function suggestions(
  wall: string,
  target: "ceiling" | "feature",
  current: string,
) {
  const base = oklch(wall)!;
  const choices =
    target === "ceiling"
      ? ([
          ["Mist", 0.13, 0.4, 0],
          ["Linen", 0.22, 0.25, -12],
          ["Chalk", 0.3, 0.12, 8],
        ] as const)
      : ([
          ["Tonal", -0.1, 0.85, 0],
          ["Deep", -0.21, 0.75, 0],
          ["Shifted", -0.15, 0.85, 22],
        ] as const);
  const seen = new Set([wall.toUpperCase(), current.toUpperCase()]);
  const result: { name: string; value: string }[] = [];
  for (const [name, lightness, chroma, angle] of choices) {
    const gray = base.c < 0.025;
    const value = toHex({
      mode: "oklch",
      l: Math.max(0, Math.min(1, base.l + lightness)),
      c: gray ? 0 : base.c * chroma,
      h: gray ? undefined : (base.h ?? 0) + angle,
    });
    if (!seen.has(value)) result.push({ name, value });
    seen.add(value);
  }
  return result;
}
export function neutralText(bg: string) {
  return contrast("#000000", bg) >= contrast("#FFFFFF", bg)
    ? "#000000"
    : "#FFFFFF";
}

export interface PairingColour {
  name: string;
  hex: string;
  palettes: number;
  nearestWada?: string;
}

export function pairingGroups(hex: string, partners: PairingColour[]) {
  const base = oklch(hex)!;
  const paletteColours = [...partners].sort((a, b) => b.palettes - a.palettes);
  const text = neutralText(hex);
  const generated = (["ceiling", "feature"] as const).flatMap((target) =>
    suggestions(hex, target, hex).map(({ name, value }) => ({ name, hex: value, palettes: 0 })));
  const seen = new Set([hex]);
  const colours: PairingColour[] = [...paletteColours, ...generated, { name: text === "#000000" ? "Black" : "White", hex: text, palettes: 0 }];
  const candidates = colours
    .filter((colour) => {
      if (seen.has(colour.hex)) return false;
      seen.add(colour.hex);
      return true;
    }).map((colour) => {
      const { l, c, h } = oklch(colour.hex)!;
      const lightness = Math.abs(base.l - l);
      const hue = Math.abs((base.h ?? 0) - (h ?? 0));
      const hueGap = Math.min(hue, 360 - hue);
      // Near-neutral swatches have no reliable hue relationship.
      const bothChromatic = base.c >= 0.025 && c >= 0.025;
      const related = (bothChromatic && hueGap <= 45) || (base.c < 0.025 && c < 0.025 && lightness <= 0.18);
      const tonalStep = bothChromatic && hueGap <= 22 && lightness >= 0.06 && c <= base.c + 0.02;
      return {
        ...colour,
        lighter: l >= base.l,
        ratio: contrast(hex, colour.hex),
        tonal: c < 0.045 || tonalStep,
        related,
        accent: lightness >= 0.18 || (bothChromatic && hueGap >= 45) || (base.c < 0.025 && c >= 0.07),
      };
    });
  const tonal = candidates.filter(({ tonal }) => tonal).slice(0, 3);
  const tonalHexes = new Set(tonal.map(({ hex }) => hex));
  const harmonious = candidates.filter(({ related, palettes }) => related || palettes >= 2)
    .sort((a, b) => Number(tonalHexes.has(a.hex)) - Number(tonalHexes.has(b.hex))
      || Number(b.related) - Number(a.related) || b.palettes - a.palettes).slice(0, 3);
  const companionHexes = new Set([...tonal, ...harmonious].map(({ hex }) => hex));
  const accents = candidates.filter(({ accent }) => accent)
    .sort((a, b) => Number(b.ratio >= 3) - Number(a.ratio >= 3)
      || Number(companionHexes.has(a.hex)) - Number(companionHexes.has(b.hex))
      || b.palettes - a.palettes || b.ratio - a.ratio).slice(0, 3);
  return {
    tonal,
    harmonious,
    accent: accents,
    text: candidates.filter(({ ratio }) => passes(ratio)).slice(0, 3),
  };
}

export function correction(fg: string, bg: string): string | null {
  if (passes(contrast(fg, bg))) return null;
  const base = oklch(fg)!;
  const neutral = neutralText(bg);
  const target = neutral === "#000000" ? 0 : 1;
  for (let i = 1; i <= 20; i++) {
    const value = toHex({
      ...base,
      l: base.l + ((target - base.l) * i) / 20,
    });
    if (passes(contrast(value, bg))) return value;
  }
  return neutral;
}
