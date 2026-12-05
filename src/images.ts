import { neutralText } from "./colour.ts";
import type { Swatch } from "./wada.ts";

/** What a share image shows: a title, a line under it, the main colours and an optional strip of extra colours. */
export interface ImageSpec {
  title: string;
  subtitle: string;
  swatches: Swatch[];
  strip?: string[];
}
export type ImageFormat = "og" | "pin";
export const imageSizes = { og: [1200, 630], pin: [1000, 1500] } as const;
export const imagePath = (format: ImageFormat, pagePath: string) =>
  `/images/${format}/${pagePath.replace(/^\//, "").replace(/\/$/, "") || "home"}.png`;

const paper = "#F7F6F2";
const ink = "#30312D";
const muted = "#61625A";
const serif = "Instrument Serif";
const sans = "DM Sans";

const escapeXml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

/** Largest font size up to max that fits the text in width, from an average glyph width of `em` ems. */
const fit = (text: string, width: number, max: number, em: number) =>
  Math.floor(Math.min(max, width / Math.max(1, text.length * em)));

function text(x: number, y: number, value: string, size: number, options: {
  family?: string; weight?: number; fill?: string; anchor?: "start" | "middle" | "end";
} = {}) {
  const { family = sans, weight = 400, fill = ink, anchor = "start" } = options;
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${escapeXml(value)}</text>`;
}

function label(swatch: Swatch, x: number, y: number, width: number, anchor: "start" | "middle" = "start") {
  const fill = neutralText(swatch.hex);
  const name = fit(swatch.name, width, 30, 0.52);
  return text(x, y, swatch.name, name, { weight: 600, fill, anchor }) +
    text(x, y + 34, swatch.hex.toUpperCase(), 24, { fill, anchor });
}

function strip(colours: string[], x: number, y: number, width: number, height: number) {
  const step = width / colours.length;
  return colours.map((hex, index) =>
    `<rect x="${(x + index * step).toFixed(1)}" y="${y}" width="${(step + 0.5).toFixed(1)}" height="${height}" fill="${hex}"/>`).join("");
}

const brand = (x: number, y: number, anchor: "middle" | "end") =>
  text(x, y, "swatchproof.com", 28, { family: serif, fill: muted, anchor });

/** A landscape link preview: colour bands on top, title and site name below. */
function og({ title, subtitle, swatches, strip: extra }: ImageSpec) {
  const [width, height] = imageSizes.og;
  const margin = 48;
  const bandsHeight = extra ? 330 : 400;
  const bandWidth = (width - 2 * margin) / swatches.length;
  const bands = swatches.map((swatch, index) => {
    const x = margin + index * bandWidth;
    return `<rect x="${x.toFixed(1)}" y="${margin}" width="${(bandWidth + 0.5).toFixed(1)}" height="${bandsHeight}" fill="${swatch.hex}"/>` +
      label(swatch, x + 24, margin + bandsHeight - 52, bandWidth - 48);
  }).join("");
  const stripY = margin + bandsHeight;
  const titleY = height - 86;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${paper}"/>
  ${bands}
  ${extra ? strip(extra, margin, stripY, width - 2 * margin, 70) : ""}
  <rect x="${margin}" y="${margin}" width="${width - 2 * margin}" height="${bandsHeight + (extra ? 70 : 0)}" fill="none" stroke="${ink}" stroke-width="2"/>
  ${text(margin, titleY, title, fit(title, 760, 56, 0.42), { family: serif })}
  ${text(margin, titleY + 42, subtitle, fit(subtitle, 760, 26, 0.5), { fill: muted })}
  ${brand(width - margin, titleY + 42, "end")}
</svg>`;
}

/** A tall Pinterest image: title on top, one row per colour, site name at the foot. */
function pin({ title, subtitle, swatches, strip: extra }: ImageSpec) {
  const [width, height] = imageSizes.pin;
  const margin = 60;
  const top = 250;
  const foot = 110;
  const stripHeight = extra ? 120 : 0;
  const rowsHeight = height - top - foot - stripHeight;
  const rowHeight = rowsHeight / swatches.length;
  const rows = swatches.map((swatch, index) => {
    const y = top + index * rowHeight;
    return `<rect x="${margin}" y="${y.toFixed(1)}" width="${width - 2 * margin}" height="${(rowHeight + 0.5).toFixed(1)}" fill="${swatch.hex}"/>` +
      label(swatch, margin + 36, y + rowHeight - 66, width - 2 * margin - 72);
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${paper}"/>
  ${text(width / 2, 130, title, fit(title, width - 2 * margin, 72, 0.42), { family: serif, anchor: "middle" })}
  ${text(width / 2, 190, subtitle, fit(subtitle, width - 2 * margin, 30, 0.5), { fill: muted, anchor: "middle" })}
  ${rows}
  ${extra ? strip(extra, margin, top + rowsHeight, width - 2 * margin, stripHeight) : ""}
  <rect x="${margin}" y="${top}" width="${width - 2 * margin}" height="${rowsHeight + stripHeight}" fill="none" stroke="${ink}" stroke-width="2"/>
  ${brand(width / 2, height - 46, "middle")}
</svg>`;
}

export function imageSvg(format: ImageFormat, spec: ImageSpec) {
  return format === "og" ? og(spec) : pin(spec);
}
