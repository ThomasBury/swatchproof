import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "@playwright/test";

const dist = new URL("../../dist/", import.meta.url);
const origin = process.env.SWATCHPROOF_ORIGIN ?? "https://swatchproof.com";

// Inspect the emitted HTML, including the two editors and their preset routes, after Vite's transforms.
test("the built site has one discoverable canonical per file, unique metadata and working share images", () => {
  const files = new Set(readdirSync(dist, { recursive: true }).map((file) => file.replaceAll("\\", "/")));
  const read = (file: string) => readFileSync(new URL(file, dist), "utf8");
  const sitemap = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
  const pages = new Map([...files].filter((file) => file.endsWith(".html"))
    .map((file) => ["/" + file.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, ""), file]));
  assert.equal(pages.size, sitemap.length);
  assert.deepEqual([...pages.keys()].map((path) => origin + path).sort(), sitemap.sort());
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  const linked = new Set<string>();
  const checkImage = (url: string, page: string) => {
    assert.ok(url.startsWith(origin + "/") && url.endsWith(".png"), page + " image " + url);
    const file = url.slice(origin.length + 1);
    assert.ok(files.has(file), page + " is missing " + file);
    const bytes = readFileSync(new URL(file, dist));
    assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", file);
  };
  for (const [path, file] of pages) {
    const html = read(file);
    const value = (pattern: RegExp) => {
      const matches = [...html.matchAll(pattern)];
      assert.equal(matches.length, 1, path + " needs exactly one " + pattern);
      return matches[0][1].trim();
    };
    const title = value(/<title>([^<]+)<\/title>/g);
    const description = value(/name="description"\s+content="([^"]+)"/g);
    assert.ok(title && !titles.has(title), path + " duplicate or empty title " + title);
    assert.ok(description && !descriptions.has(description), path + " duplicate or empty description " + description);
    titles.add(title);
    descriptions.add(description);
    assert.doesNotMatch(html, /<meta [^>]*noindex/i, path);
    assert.equal(value(/rel="canonical" href="([^"]+)"/g), origin + path);
    assert.equal(value(/property="og:url" content="([^"]+)"/g), origin + path);
    if (html.includes("<body data-tool=")) assert.doesNotMatch(html, /adsbygoogle|google-adsense-account/, path);
    assert.equal(html.includes("cloudflareinsights.com/beacon.min.js"), Boolean(process.env.SWATCHPROOF_CF_BEACON_TOKEN), path);
    checkImage(value(/property="og:image" content="([^"]+)"/g), path);
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      const url = new URL(href.replaceAll("&amp;", "&"), origin + path);
      if (url.hostname === "www.pinterest.com") {
        assert.equal(url.searchParams.get("url"), origin + path);
        checkImage(url.searchParams.get("media") ?? "", path);
      }
      if (url.origin !== origin) continue;
      assert.ok(pages.has(url.pathname) || files.has(url.pathname.slice(1)), path + " links to " + href);
      if (url.pathname !== path) linked.add(url.pathname);
      else if (url.hash) assert.ok(html.includes(`id="${url.hash.slice(1)}"`), path + " links to " + href);
    }
  }
  for (const path of pages.keys()) assert.ok(linked.has(path), "No incoming link to " + path);
});
