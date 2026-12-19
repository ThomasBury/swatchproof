import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const origin = "http://127.0.0.1:4173";
const editors = ["/paint/", "/web/"];
for (const route of [...editors, "/", "/guides/wada-text-contrast"]) {
  const editor = editors.includes(route);
  const timings = [];
  let scriptBytes = 0;
  let maxShift = 0;
  for (let run = 0; run < 3; run++) {
    const raw = execFileSync(
      process.execPath,
      [
        "node_modules/lighthouse/cli/index.js",
        origin + route,
        "--quiet",
        "--only-categories=performance",
        "--output=json",
        "--output-path=stdout",
        "--chrome-flags=--headless --disable-dev-shm-usage",
      ],
      { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 },
    );
    const report = JSON.parse(raw);
    if (report.runtimeError) throw Error(report.runtimeError.message);
    if (report.finalDisplayedUrl !== origin + route)
      throw Error("Unexpected page measured: " + report.finalDisplayedUrl);
    const lcp = report.audits["largest-contentful-paint"].numericValue;
    if (!Number.isFinite(lcp)) throw Error("Missing LCP");
    const cls = report.audits["cumulative-layout-shift"].numericValue;
    if (!Number.isFinite(cls)) throw Error("Missing CLS");
    maxShift = Math.max(maxShift, cls);
    timings.push(lcp);
    const requests = report.audits["network-requests"].details.items;
    const files = new Set(
      requests.filter((r) => r.resourceType === "Script").map((r) => r.url),
    );
    if (editor && !files.size) throw Error("No initial JavaScript measured");
    if (!editor && files.size) throw Error("Script on a static page: " + [...files].join(", "));
    let bytes = 0;
    for (const file of files) {
      const url = new URL(file);
      if (url.origin !== origin)
        throw Error("Unexpected external script: " + file);
      bytes += gzipSync(readFileSync("dist" + url.pathname)).length;
    }
    scriptBytes = Math.max(scriptBytes, bytes);
    console.log(
      route,
      "run",
      run + 1,
      Math.round(lcp),
      "ms, CLS",
      cls.toFixed(3) + ",",
      bytes,
      "JS gzip bytes",
    );
    if (run === 0)
      console.log(
        report.lighthouseVersion,
        report.environment.hostUserAgent,
        JSON.stringify(report.configSettings.throttling),
      );
  }
  const median = timings.sort((a, b) => a - b)[1];
  console.log(route, "median mobile LCP", Math.round(median), "ms, worst CLS", maxShift.toFixed(3));
  if (median > 2500 || scriptBytes > 75000 || maxShift > 0.1) process.exitCode = 1;
}
