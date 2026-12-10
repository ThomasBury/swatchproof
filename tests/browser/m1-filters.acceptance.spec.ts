import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode } from "../../src/design.ts";
import namedCombinations from "../../src/named-combinations.json" with { type: "json" };
import { editorLinks } from "../../src/pages.ts";
import { unpackCollection, type Combination } from "../../src/wada.ts";

type CollectionDefinition = { slug: string; palettes: (number | string)[] };
type WadaData = { swatches: [string, string][]; combinations: [number, ...number[]][] };
const collectionsFile = fileURLToPath(new URL("../../src/collections-data.json", import.meta.url));
const wadaData = JSON.parse(readFileSync(fileURLToPath(new URL("../../public/wada-combinations.json", import.meta.url)), "utf8")) as WadaData;
const combinations = [...(namedCombinations as Combination[]), ...unpackCollection(wadaData)];
const readCollections = (): CollectionDefinition[] => {
  try {
    return JSON.parse(readFileSync(collectionsFile, "utf8")) as CollectionDefinition[];
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot run collection browser acceptance test: src/collections-data.json is missing or invalid (${reason})`);
  }
};
const studioColors = (page: Page) => page.getByRole("region", { name: "Room surfaces" });

for (const tool of ["paint", "web"] as const) {
  test(`${tool} Explore Bold and Warm Neutral filters each show at least 24 combinations`, async ({ page }) => {
    await page.goto(`/${tool}/`);
    await page.getByRole("button", { name: /^Filters/ }).click();
    const source = page.getByLabel("Source");
    const count = page.getByLabel("Swatch count");
    const style = page.getByLabel("Style");
    const status = page.getByRole("status").filter({ hasText: /combinations$/ });
    await source.selectOption("");
    await count.selectOption("0");
    for (const [label, value] of [["Bold", "bold"], ["Warm Neutral", "warm"]]) {
      await style.selectOption(value);
      await expect.poll(async () => {
        const text = await status.textContent() ?? "";
        return Number(text.match(/^(\d+) of .* combinations$/)?.[1] ?? 0);
      }, { message: `${tool} Style ${label} should return at least 24 combinations` }).toBeGreaterThanOrEqual(24);
    }
  });
}

test("collection pages work without JavaScript and both studio links apply their palette", async ({ browser, page }) => {
  const [collection] = readCollections();
  if (!collection) throw new Error("src/collections-data.json must define at least one collection");
  const id = collection.palettes[0];
  const combination = combinations.find((item) => item.id === id);
  if (!combination) throw new Error(`Collection member ${String(id)} does not resolve to a palette`);

  await page.goto("/");
  const origin = new URL(page.url()).origin;
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  try {
    await staticPage.goto(new URL(`/palettes/collections/${collection.slug}`, origin).toString());
    await expect(staticPage.getByRole("heading", { level: 1 })).toBeVisible();
    const paintLink = staticPage.getByRole("link", { name: "Try on walls", exact: true }).first();
    const webLink = staticPage.getByRole("link", { name: "Preview on a website", exact: true }).first();
    await expect(paintLink).toHaveAttribute("href", /^\/paint\/\?/);
    await expect(webLink).toHaveAttribute("href", /^\/web\/\?/);

    const paintHref = await paintLink.getAttribute("href");
    const paintDesign = decode("paint", new URLSearchParams(new URL(paintHref!, "http://127.0.0.1:4173").search));
    expect(paintDesign).not.toBeNull();
    const expectedPaint = decode("paint", new URLSearchParams(new URL(editorLinks(combination).paint, origin).search));
    expect(paintDesign!.colours).toEqual(expectedPaint!.colours);
    await page.goto(new URL(paintHref!, origin).toString());
    const region = studioColors(page);
    await expect(region).toBeVisible();
    const activeSwatches = page.getByRole("group", { name: "Active swatches" });
    for (const [role, value] of new URL(paintHref!, origin).searchParams) {
      if (Object.hasOwn(paintDesign!.colours, role)) {
        await expect(activeSwatches).toContainText(`#${value.toUpperCase()}`);
      }
    }
    expect(paintDesign!.colours.wall).toBe(combination.swatches[0].hex.toUpperCase());
    expect(paintDesign!.colours.feature).toBe(combination.swatches[1].hex.toUpperCase());

    const webHref = await webLink.getAttribute("href");
    const webDesign = decode("web", new URLSearchParams(new URL(webHref!, "http://127.0.0.1:4173").search));
    expect(webDesign).not.toBeNull();
    const expectedWeb = decode("web", new URLSearchParams(new URL(editorLinks(combination).web, origin).search));
    expect(webDesign!.colours).toEqual(expectedWeb!.colours);
    await page.goto(new URL(webHref!, origin).toString());
    const webSwatches = page.getByRole("group", { name: "Active swatches" });
    for (const [role, value] of new URL(webHref!, origin).searchParams) {
      if (Object.hasOwn(webDesign!.colours, role)) {
        await expect(webSwatches).toContainText(`#${value.toUpperCase()}`);
      }
    }
    expect(staticPage.url()).toContain(`/palettes/collections/${collection.slug}`);
  } finally {
    await staticPage.close();
  }
});
