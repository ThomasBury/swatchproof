import { room } from "./room.ts";
import { resolveWeb } from "./web-preview.ts";
import type { Design } from "./design.ts";

/** Each instance needs its own gradients, masks and fragment links, especially for lighting comparisons. */
export function roomSample(design: Design, id: string) {
  return room(design).replace(/(id="|href="#|url\(#)/g, "$1" + id + "-");
}

/** A static excerpt from the dashboard. The editor supplies every displayed colour. */
export function webSample(design: Design) {
  const t = resolveWeb(design);
  const primary = t["primary-text"];
  const muted = t["muted-text"];
  if (design.mode === "text") {
    return `<svg viewBox="0 0 360 184" role="img" aria-label="Sample type in ${primary} on ${t.background}">
      <rect width="360" height="184" fill="${t.background}"/>
      <g fill="${primary}" text-anchor="middle">
        <text x="180" y="79" font-family="Instrument Serif, Georgia, serif" font-size="62">Colour study</text>
        <text x="180" y="108" font-size="15">A sample line of body text.</text>
        <rect x="24" y="126" width="312" height="38" rx="5" fill="${t.surface}"/>
        <text x="180" y="150" font-size="13" fill="${muted}">A muted caption on the card</text>
      </g></svg>`;
  }
  return `<svg viewBox="0 0 360 184" role="img" aria-label="Website sample with ${primary} text and a ${t.accent} button on a ${t.surface} card">
    <rect width="360" height="184" fill="${t.background}"/>
    <g fill="${primary}" font-size="11">
      <text x="19" y="30" font-size="18" font-weight="650">Workspace</text>
      <rect x="18" y="44" width="154" height="123" rx="6" fill="${t.surface}"/>
      <text x="31" y="65" font-weight="650">Activity</text>
      <text x="31" y="91" font-size="22" font-weight="600">24</text>
      <text x="31" y="106" fill="${muted}" font-size="10">Projects this month</text>
      ${[4, 5, 6, 9].map((n, i) => `<rect x="${32 + i * 33}" y="${135 - n * 2.5}" width="26" height="${n * 2.5}" rx="2" fill="${i === 3 ? t.accent : muted}"/>`).join("")}
      <g fill="${t.accent}">
        <circle cx="37" cy="151" r="5" fill="none" stroke="${t.accent}" stroke-width="1.5"/>
        <path d="M37 148v3m0 1v1" stroke="${t.accent}" stroke-width="1.5"/>
        <text x="48" y="155" font-size="11" font-weight="600" text-decoration="underline">View report</text>
      </g>
      <rect x="182" y="44" width="160" height="123" rx="6" fill="${t.surface}"/>
      <text x="195" y="65" font-weight="650">New project</text>
      <text x="195" y="88" font-size="10">Project name</text>
      <rect x="195" y="94" width="134" height="23" rx="3" stroke="${t.border}" fill="none"/>
      <rect x="195" y="126" width="134" height="26" rx="4" fill="${t.accent}"/>
      <text x="262" y="143" text-anchor="middle" fill="${t["text-on-accent"]}" font-weight="600">Create project</text>
    </g></svg>`;
}
