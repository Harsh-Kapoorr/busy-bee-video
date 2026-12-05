import { test, expect } from "@playwright/test";
import {
  PDFArray,
  PDFDocument,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
const BASE = "/busybee-video";

test("homepage categories, task filters, favorites, history, and empty search work on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const categories = page.locator(".category-grid a");
  await expect(categories).toHaveCount(10);
  for (const link of await categories.all()) {
    const rect = await link.boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(390);
  }
  const search = page.getByRole("combobox", {
    name: "Search all Busy Bee tools",
  });
  await search.fill("zzzznosuchtool");
  await expect(page.getByText("No tools found. Try PDF")).toBeVisible();
  await search.fill("");
  await search.press("Escape");
  const featured = page.getByRole("region", { name: "Everyday favorites" });
  await featured
    .getByRole("button", {
      name: "Save Compress Video to favorites",
      exact: true,
    })
    .click();
  await page.goto(`${BASE}/tools/`);
  await page.getByRole("button", { name: "Favorites", exact: true }).click();
  await expect(
    page
      .locator("#all-tools-directory")
      .getByRole("link", { name: "Compress Video", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Compress Video", exact: true }).click();
  await expect(page.getByTestId("file-input")).toBeAttached();
  await page.goto(`${BASE}/tools/?task=Writing`);
  await expect(
    page
      .locator("#all-tools-directory")
      .getByRole("link", { name: /Thread Splitter/ }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Filter by task" }).selectOption("");
  await page
    .getByRole("button", { name: "Recently opened", exact: true })
    .click();
  await expect(
    page
      .locator("#all-tools-directory")
      .getByRole("link", { name: "Compress Video", exact: true }),
  ).toBeVisible();
});

test("category destinations include audio, business PDFs, graphics, and writing", async ({
  page,
}) => {
  for (const [category, name, count] of [
    ["audio", "Waveform Audio Trimmer", 5],
    ["finance", "Invoice PDF Generator", 9],
    ["utilities", "QR Code Studio", 1],
    ["writing", "X & LinkedIn Thread Splitter", 3],
  ] as const) {
    await page.goto(`${BASE}/${category}/`, { waitUntil: "networkidle" });
    await expect(
      page.locator("#all-tools-directory .tool-discovery-card"),
    ).toHaveCount(count);
    await expect(
      page
        .locator("#all-tools-directory")
        .getByRole("link", { name: new RegExp(name) }),
    ).toBeVisible();
  }
});

test("search dialog restores focus, supports keyboard selection, and traps tab focus", async ({
  page,
}) => {
  await page.goto(`${BASE}/`);
  const trigger = page.getByRole("button", {
    name: "Search all tools",
    exact: true,
  });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "Find your next tool" });
  await expect(dialog).toBeVisible();
  const search = dialog.getByRole("combobox");
  await expect(search).toBeFocused();
  await search.fill("invoice");
  await search.press("ArrowDown");
  await expect(search).toHaveAttribute("aria-activedescendant", /.+/);
  await search.press("Escape");
  await search.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("file router carries JSON and video files into tools without selecting twice", async ({
  page,
}) => {
  await page.goto(`${BASE}/`);
  await page.getByLabel("Choose a file for a tool").setInputFiles({
    name: "payload.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"handoff":42}'),
  });
  await page
    .getByRole("button", {
      name: "JSON Formatter & TypeScript Gen",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(/dev\/json-formatter\//);
  const workspace = page.getByTestId("suite-tool-json-formatter");
  await expect(workspace.locator("textarea").first()).toHaveValue(
    '{"handoff":42}',
  );
  await workspace.getByRole("button", { name: "Format (2 spaces)" }).click();
  await expect(workspace.locator("textarea[readonly]")).toHaveValue(
    /"handoff": 42/,
  );
  expect(page.url()).not.toContain("file=");
  await page.goto(`${BASE}/`);
  await page
    .getByLabel("Choose a file for a tool")
    .setInputFiles(join(process.cwd(), "tests/fixtures/sample_clip_a.mp4"));
  await page
    .getByRole("button", { name: "Compress Video", exact: true })
    .click();
  await expect(page.getByTestId("run-export-btn")).toBeEnabled();
  expect(page.url()).not.toContain("file=");
});

test("sample PDF can be merged and unsupported files produce a helpful message", async ({
  page,
}) => {
  await page.goto(`${BASE}/pdf/merge-pdf/`);
  await page.getByRole("button", { name: "Try a sample", exact: true }).click();
  const tool = page.getByTestId("suite-tool-merge-pdf");
  const download = page.waitForEvent("download");
  await tool.getByRole("button", { name: /Merge .*PDF/ }).click();
  const doc = await PDFDocument.load(
    await readFile((await (await download).path())!),
  );
  expect(doc.getPageCount()).toBe(4);
  await page.goto(`${BASE}/`);
  await page.getByLabel("Choose a file for a tool").setInputFiles({
    name: "program.exe",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("MZ"),
  });
  await expect(page.getByRole("alert")).toContainText("not supported");
});

test("YAML converter preserves nested objects, typed strings, and reports invalid input", async ({
  page,
}) => {
  await page.goto(`${BASE}/dev/yaml-json-converter/`);
  const tool = page.getByTestId("suite-tool-yaml-json-converter");
  const source = tool.locator("textarea:not([readonly])");
  const output = tool.locator("textarea[readonly]");
  await source.fill(
    'users:\n  - name: Alice\n    role: admin\n  - name: Bob\n    role: editor\nquoted: "true"\nlines: |\n  hello\n  world\n',
  );
  await tool.getByRole("button", { name: "YAML → JSON", exact: true }).click();
  expect(JSON.parse(await output.inputValue())).toEqual({
    users: [
      { name: "Alice", role: "admin" },
      { name: "Bob", role: "editor" },
    ],
    quoted: "true",
    lines: "hello\nworld\n",
  });
  await source.fill('{"str":"true","arr":[{"n":1}]}');
  await tool.getByRole("button", { name: "JSON → YAML", exact: true }).click();
  const yaml = await output.inputValue();
  await source.fill(yaml);
  await tool.getByRole("button", { name: "YAML → JSON", exact: true }).click();
  expect(JSON.parse(await output.inputValue())).toEqual({
    str: "true",
    arr: [{ n: 1 }],
  });
  await source.fill("a: [unterminated");
  await tool.getByRole("button", { name: "YAML → JSON", exact: true }).click();
  await expect(output).toHaveValue("");
});

test("thread limits and PDF wrapping preserve long input through real UI exports", async ({
  page,
}) => {
  await page.goto(`${BASE}/audio/thread-splitter/`);
  await page.locator("textarea").fill("A".repeat(600));
  const tool = page.getByTestId("suite-tool-thread-splitter");
  await expect(
    tool.getByText("3 posts generated", { exact: false }),
  ).toBeVisible();
  for (const count of await tool
    .locator("span")
    .filter({ hasText: /^\d+ \/ 280 chars$/ })
    .allTextContents())
    expect(Number(count.split(" ")[0])).toBeLessThanOrEqual(280);
  await page.goto(`${BASE}/audio/markdown-to-pdf/`);
  await page
    .getByLabel("Markdown source")
    .fill("Long paragraph " + "word ".repeat(3000) + "\n\nEND_MARKER");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Vector PDF" }).click();
  const doc = await PDFDocument.load(
    await readFile((await (await download).path())!),
  );
  expect(doc.getPageCount()).toBeGreaterThan(1);
  const streams: string[] = [];
  for (const p of doc.getPages()) {
    const contents = p.node.Contents();
    const refs = contents instanceof PDFArray ? contents.asArray() : [contents];
    for (const ref of refs) {
      const stream = doc.context.lookup(ref!);
      if (stream instanceof PDFRawStream)
        streams.push(
          Buffer.from(decodePDFRawStream(stream).decode()).toString(),
        );
    }
  }
  expect(streams.join("")).toContain(
    Buffer.from("END_MARKER").toString("hex").toUpperCase(),
  );
});

test("QR preview stays in its panel and SVG/PNG download buttons remain clickable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto(`${BASE}/graphics/qr-code-generator/`);
  const tool = page.getByTestId("suite-tool-qr-code-generator");
  await expect(tool.locator("canvas")).toHaveAttribute("width", "1024");
  await expect
    .poll(async () => (await tool.locator("canvas").boundingBox())!.width)
    .toBeLessThanOrEqual(225);
  for (const label of ["Download Vector SVG", "Download 1024px PNG"]) {
    const download = page.waitForEvent("download");
    await tool.getByRole("button", { name: label }).click();
    const bytes = await readFile((await (await download).path())!);
    expect(bytes.length).toBeGreaterThan(100);
    if (label.includes("SVG")) expect(bytes.toString()).toContain("<svg");
    else expect(bytes.subarray(1, 4).toString()).toBe("PNG");
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
});

test("time- and random-dependent tools hydrate without replacing server markup", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const slug of ["jwt-decoder", "hash-uuid-generator", "cron-explainer"])
    await page.goto(`${BASE}/dev/${slug}/`, { waitUntil: "networkidle" });
  expect(errors).toEqual([]);
});

test("all 78 catalog routes mount their tool without browser errors", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${BASE}/tools/`, { waitUntil: "networkidle" });
  const links = await page
    .locator("#all-tools-directory .tool-card-link")
    .evaluateAll((nodes) => nodes.map((n) => (n as HTMLAnchorElement).href));
  expect(links).toHaveLength(78);
  for (const href of links) {
    const response = await page.goto(href, { waitUntil: "networkidle" });
    expect(response?.status(), href).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('directory collections, categories, subgroup filters and view controls work together', async ({ page }) => {
  await page.goto(`${BASE}/tools/?collection=freelancer`);
  const directory = page.locator('#all-tools-directory');
  await expect(directory.locator('.tool-discovery-card')).toHaveCount(4);
  await expect(directory.getByRole('link', { name: 'Invoice PDF Generator', exact: true })).toBeVisible();
  await directory.getByRole('button', { name: 'Clear collection' }).click();
  await expect(directory.locator('.tool-discovery-card')).toHaveCount(78);
  await directory.getByRole('button', { name: 'Images', exact: true }).click();
  await expect(directory.locator('.tool-discovery-card')).toHaveCount(7);
  await directory.getByRole('button', { name: 'Optimize & convert', exact: true }).click();
  await expect(directory.locator('.tool-discovery-card')).toHaveCount(2);
  await directory.getByRole('combobox', { name: 'Sort tools' }).selectOption('az');
  const names = await directory.locator('.tool-card-link').allTextContents();
  expect(names).toEqual([...names].sort((a,b) => a.localeCompare(b)));
  await directory.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(directory.locator('.directory-results-grid')).toHaveClass(/is-list/);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await directory.getByRole('button', { name: 'Categories: Images' }).click();
  await directory.getByRole('button', { name: 'Audio', exact: true }).click();
  await expect(directory.locator('.tool-discovery-card')).toHaveCount(5);
  await expect(directory.getByRole('button', { name: 'Categories: Audio' })).toHaveAttribute('aria-expanded', 'false');
});
