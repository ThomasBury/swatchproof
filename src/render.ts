import { renderAsync } from "@resvg/resvg-js";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { crc32, deflate, inflateSync } from "node:zlib";

const fontFiles = [
  "@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff",
  "@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff",
  "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff",
];

/** Unpacks a WOFF 1.0 font into the TrueType or OpenType file it wraps, since resvg reads only those. */
function woffToSfnt(woff: Buffer) {
  if (woff.toString("latin1", 0, 4) !== "wOFF") throw new Error("Not a WOFF 1.0 font");
  const count = woff.readUInt16BE(12);
  const tables = Array.from({ length: count }, (_, index) => {
    const at = 44 + index * 20;
    const [offset, compressed, length] = [4, 8, 12].map((field) => woff.readUInt32BE(at + field));
    const raw = woff.subarray(offset, offset + compressed);
    return {
      tag: woff.subarray(at, at + 4),
      checksum: woff.readUInt32BE(at + 16),
      data: compressed < length ? inflateSync(raw) : raw,
    };
  });
  const power = 2 ** Math.floor(Math.log2(count));
  const header = Buffer.alloc(12 + 16 * count);
  header.writeUInt32BE(woff.readUInt32BE(4), 0);
  header.writeUInt16BE(count, 4);
  header.writeUInt16BE(power * 16, 6);
  header.writeUInt16BE(Math.log2(power), 8);
  header.writeUInt16BE(count * 16 - power * 16, 10);
  const parts: Buffer[] = [header];
  let offset = header.length;
  tables.forEach(({ tag, checksum, data }, index) => {
    const at = 12 + index * 16;
    tag.copy(header, at);
    header.writeUInt32BE(checksum, at + 4);
    header.writeUInt32BE(offset, at + 8);
    header.writeUInt32BE(data.length, at + 12);
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4);
    data.copy(padded);
    parts.push(padded);
    offset += padded.length;
  });
  return Buffer.concat(parts);
}

let fonts: string[] | undefined;
/** Writes the bundled fonts as TrueType files once, so every build renders with the same fonts. */
function loadFonts() {
  if (fonts) return fonts;
  const require = createRequire(import.meta.url);
  const directory = mkdtempSync(join(tmpdir(), "swatchproof-fonts-"));
  process.once("exit", () => rmSync(directory, { force: true, recursive: true }));
  fonts = fontFiles.map((file) => {
    const target = join(directory, file.split("/").pop()!.replace(/\.woff$/, ".ttf"));
    writeFileSync(target, woffToSfnt(readFileSync(require.resolve(file))));
    return target;
  });
  return fonts;
}

const options = () => ({ font: { loadSystemFonts: false, fontFiles: loadFonts(), defaultFontFamily: "DM Sans" } });

const deflateAsync = promisify(deflate);

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/**
 * Renders and compresses on libuv's thread pool, so a build can draw several images at once.
 * The images are opaque, so they are stored as RGB without an alpha channel.
 */
export async function renderPngAsync(svg: string) {
  const image = await renderAsync(svg, options());
  const { width, height } = image;
  const rgba = image.pixels;
  const rows = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0, out = 0, at = 0; y < height; y++) {
    rows[out++] = 0;
    for (let x = 0; x < width; x++, at += 4) {
      rows[out++] = rgba[at];
      rows[out++] = rgba[at + 1];
      rows[out++] = rgba[at + 2];
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", await deflateAsync(rows, { level: 6 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
