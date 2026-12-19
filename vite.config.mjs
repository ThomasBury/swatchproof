import { createHash, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { defineConfig } from "vite";
import wada from "./public/wada-combinations.json" with { type: "json" };
import { adsTxt, analyticsScript, escapeHtml as escape, pageFile, paintPilotPath, renderSite, robotsTxt, wadaContrastCsv, webPilotPath } from "./src/pages.ts";
import { wadaCsvPath } from "./src/guides.ts";
import { imagePath, imageSvg } from "./src/images.ts";
import { renderPngAsync } from "./src/render.ts";
import { unpackCollection } from "./src/wada.ts";
import named from "./src/named-combinations.json" with { type: "json" };

const { combinations, swatches } = wada;
const collection = unpackCollection({ combinations, swatches });
const featured = [4, 125, 344].map((number) => collection[number - 1]);

const pilots = [
  {
    tool: "paint",
    path: paintPilotPath,
    palette: "/palettes/nordic-limewash",
    paletteName: "Nordic Limewash",
    title: "Sage green and warm cream for a living room",
    description: "Try soft sage walls and a warm cream ceiling under three light settings.",
    preset: "mode=pair&room=living&pair=ceiling&wall=A9B39E&ceiling=F3E5D5&lighting=north",
    guidance: "Use soft sage (#A9B39E) on the walls and warm cream (#F3E5D5) overhead. The cream picks up the warmth of oak or linen. Compare north-facing daylight with warm evening light, then check a sample where the wall meets the ceiling.",
  },
  {
    tool: "web",
    path: webPilotPath,
    palette: "/palettes/developer-docs",
    paletteName: "Developer Docs",
    title: "High-contrast cream and plum for websites",
    description: "Preview cream and deep plum on a dashboard with teal buttons and cream input surfaces.",
    preset: "mode=site&background=F3EADF&text=492E46&accent=35615E&onAccent=FFFFFF&theme=light",
    guidance: "Set paragraphs in deep plum (#492E46) on warm cream (#F3EADF). Reserve teal (#35615E) and white (#FFFFFF) for the primary action. Check the muted text, input border and alert icon separately, especially after switching to the dark preview.",
  },
];

const origin = process.env.SWATCHPROOF_ORIGIN ?? "https://swatchproof.com";
const originUrl = new URL(origin);
if (originUrl.origin !== origin || !["https:", "http:"].includes(originUrl.protocol))
  throw new Error("SWATCHPROOF_ORIGIN must be an HTTP(S) origin without a trailing slash, query or path.");
const canonical = (path) => new URL(path, origin).href;
const adsenseClient = process.env.SWATCHPROOF_ADSENSE_CLIENT || undefined;
if (adsenseClient && !/^ca-pub-\d{16}$/.test(adsenseClient))
  throw new Error("SWATCHPROOF_ADSENSE_CLIENT must look like ca-pub-0000000000000000.");
const beaconToken = process.env.SWATCHPROOF_CF_BEACON_TOKEN || undefined;
if (beaconToken && !/^[0-9a-f]{32}$/.test(beaconToken))
  throw new Error("SWATCHPROOF_CF_BEACON_TOKEN must be the 32-character Cloudflare Web Analytics token.");

const pinterestVerify = process.env.SWATCHPROOF_PINTEREST_VERIFY || undefined;
if (pinterestVerify && !/^[0-9a-f]{32}$/.test(pinterestVerify))
  throw new Error("SWATCHPROOF_PINTEREST_VERIFY must be the 32-character code from Pinterest's claim-website meta tag.");

const imageCache = new URL("./node_modules/.cache/swatchproof-images/", import.meta.url);
const renderInputs = createHash("sha256")
  .update(readFileSync(new URL("./src/render.ts", import.meta.url)))
  .update(readFileSync(new URL("./package-lock.json", import.meta.url)))
  .digest("hex");

/** Reuses a PNG when its drawing, renderer and locked font dependencies match. */
async function shareImage(format, spec) {
  const svg = imageSvg(format, spec);
  const cached = new URL(createHash("sha256").update(renderInputs).update(svg).digest("hex") + ".png", imageCache);
  try {
    return readFileSync(cached);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const png = await renderPngAsync(svg);
  mkdirSync(imageCache, { recursive: true });
  const temporary = new URL(randomUUID() + ".tmp", imageCache);
  try {
    writeFileSync(temporary, png);
    renameSync(temporary, cached);
  } finally {
    rmSync(temporary, { force: true });
  }
  return png;
}

const siteImages = (pages) => pages.flatMap(({ path, image }) =>
  image ? ["og", "pin"].map((format) => [imagePath(format, path), { format, image }]) : []);

const wadaSwatches = swatches.map(([name, hex]) => ({ name, hex }));
const fonts = [
  ["DM Sans", "@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2", "100 1000"],
  ["Instrument Serif", "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2", "400"],
  ["Geist Mono", "@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2", "100 900"],
];
const contentCss = (fontUrl) =>
  fonts.map(([family, file, weight]) =>
    `@font-face { font-family: "${family}"; src: url("${fontUrl(file)}") format("woff2"); font-weight: ${weight}; font-display: swap; }\n`).join("") +
  readFileSync(new URL("./src/content.css", import.meta.url), "utf8");
const site = (cssHref) => renderSite(collection, named, wadaSwatches, { origin, cssHref, adsenseClient, beaconToken, pinterestVerify });
const devCss = "/@swatchproof/content.css";

function pilotHtml(editor, { tool, path, palette, paletteName, title, description, preset, guidance }) {
  const pairing = `<section class="pairing" aria-labelledby="pairing-title"><h2 id="pairing-title">Pairing guidance</h2><p>${escape(guidance)}</p><p><a href="/${tool}/">Open the ${tool === "paint" ? "Wall paint" : "Website colours"} studio</a> · <a href="${escape(palette)}">${escape(paletteName)} palette</a></p></section>`;
  const html = editor
    .replace(/(<title>|property="og:title" content=")[^"<]+/g, `$1${escape(title)} · Swatchproof`)
    .replace(/((?:name|property)="(?:og:)?description"\s+content=")[^"]+/g, `$1${escape(description)}`)
    .replace(/((?:rel="canonical" href|property="og:url" content)=")[^"]+/g, `$1${escape(canonical(path))}`)
    .replace(`data-tool="${tool}"`, `data-tool="${tool}" data-preset="${escape(preset)}"`);
  return html
    .replace(/<h1 class="sr">[^<]+<\/h1>/,
      `<div class="intro"><h1>${escape(title)}</h1><p>${escape(description)}</p></div>`)
    .replace(/<\/main>(?:\s*<footer class="wrap" aria-label="Pairing guide">[\s\S]*?<\/footer>)?/, `${pairing}</main>`);
}

export default defineConfig({
  appType: "mpa",
  define: { __FEATURED_COMBINATIONS__: featured, __WADA_PIGMENTS__: swatches },
  plugins: [
    {
      name: "canonical-editor-pages",
      transformIndexHtml(html, { path }) {
        const route = path.replace(/index\.html$/, "");
        if (!["/paint/", "/web/"].includes(route)) return html;
        const url = escape(canonical(route));
        const head = `<link rel="canonical" href="${url}" /><meta property="og:url" content="${url}" />${analyticsScript(beaconToken)}`;
        html = html.replace("</head>", `  ${head}\n  </head>`);
        return html.replace(
          /(property="og:image" content=")(\/[^"]+)/,
          (_, prefix, image) => prefix + escape(canonical(image)),
        );
      },
      configureServer(server) {
        let pages;
        let images;
        server.middlewares.use((req, res, next) => {
          const path = req.url?.split("?")[0];
          if (path === wadaCsvPath) {
            res.setHeader("Content-Type", "text/csv; charset=utf-8");
            return res.end(wadaContrastCsv(collection));
          }
          if (path === devCss) {
            res.setHeader("Content-Type", "text/css; charset=utf-8");
            return res.end(contentCss((file) => "/node_modules/" + file));
          }
          if (!pages) {
            const generated = site(devCss);
            pages = new Map(generated.map((page) => [page.path, page.html]));
            images = new Map(siteImages(generated));
          }
          const share = images.get(path);
          if (share) {
            return shareImage(share.format, share.image).then((png) => {
              res.setHeader("Content-Type", "image/png");
              res.end(png);
            }, next);
          }
          const html = pages.get(path) ?? pages.get(path + "/");
          if (!html) return next();
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
        });
        server.middlewares.use(async (req, res, next) => {
          const path = req.url?.split("?")[0];
          const pilot = pilots.find((item) => item.path === path);
          if (!pilot) return next();
          try {
            const editor = `/${pilot.tool}/index.html`;
            const template = readFileSync(new URL("." + editor, import.meta.url), "utf8");
            const html = await server.transformIndexHtml(editor, template, req.url);
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.end(pilotHtml(html, pilot));
          } catch (error) {
            next(error);
          }
        });
      },
      generateBundle: {
        order: "post",
        async handler(_, bundle) {
          for (const pilot of pilots) {
            const { tool, path } = pilot;
            const editor = bundle[`${tool}/index.html`].source.toString();
            const source = pilotHtml(editor, pilot);
            this.emitFile({ type: "asset", fileName: path.slice(1) + ".html", source });
          }
          const fontFile = (file) => {
            const prefix = "assets/" + file.split("/").pop().replace(/\.woff2$/, "-");
            const name = Object.keys(bundle).find((key) => key.startsWith(prefix));
            if (!name) throw new Error("Missing bundled font " + file);
            return "/" + name;
          };
          const css = this.emitFile({ type: "asset", name: "content.css", source: contentCss(fontFile) });
          const pages = site("/" + this.getFileName(css));
          for (const { path, html } of pages) this.emitFile({ type: "asset", fileName: pageFile(path), source: html });
          const images = siteImages(pages);
          // Keep the number of uncompressed rasters in memory bounded during a cold build.
          const batchSize = 4;
          for (let start = 0; start < images.length; start += batchSize) {
            await Promise.all(images.slice(start, start + batchSize).map(async ([path, { format, image }]) => {
              const source = await shareImage(format, image);
              this.emitFile({ type: "asset", fileName: path.slice(1), source });
            }));
          }
          this.emitFile({ type: "asset", fileName: "robots.txt", source: robotsTxt(origin) });
          this.emitFile({ type: "asset", fileName: wadaCsvPath.slice(1), source: wadaContrastCsv(collection) });
          if (adsenseClient) this.emitFile({ type: "asset", fileName: "ads.txt", source: adsTxt(adsenseClient) });
          const urls = [...pages.map(({ path }) => path), "/paint/", "/web/", ...pilots.map(({ path }) => path)]
            .map((path) => `  <url><loc>${escape(canonical(path))}</loc></url>`);
          this.emitFile({ type: "asset", fileName: "sitemap.xml", source:
            ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...urls, "</urlset>", ""].join("\n"),
          });
        },
      },
    },
    {
      name: "bundled-licences",
      generateBundle() {
        const packages = {
          culori: "LICENSE",
          "apca-w3": "LICENSE.md",
          colorparsley: "LICENSE.md",
          "@fontsource/instrument-serif": "LICENSE",
          "@fontsource-variable/dm-sans": "LICENSE",
          "@fontsource-variable/geist": "LICENSE",
          "@fontsource-variable/geist-mono": "LICENSE",
        };
        const notices = Object.entries(packages).map(([pkg, file]) =>
          pkg + "\n\n" + readFileSync(`node_modules/${pkg}/${file}`, "utf8"));
        this.emitFile({ type: "asset", fileName: "licences.txt", source: notices.join("\n\n") });
      },
    },
  ],
  build: {
    rolldownOptions: {
      input: ["paint/index.html", "web/index.html"],
    },
  },
});
