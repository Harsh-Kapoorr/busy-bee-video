import { describe, it, expect } from "vitest";
import { splitThread, wrapText } from "@/suite/lib/textProcessing";
import { getAllUnifiedTools, INDUSTRY_PILLARS } from "@/data/industry-pillars";
import { matchesTool, toolHasTask, balancedTools, COLLECTIONS, FEATURED_IDS } from "@/suite/toolDiscovery";
import { getFileActions } from "@/suite/DropAnythingRouter";

describe("Text export regressions", () => {
  it("splits an oversized sentence without dropping content", () => {
    const input = "A".repeat(600);
    const posts = splitThread(input, 280, true);
    expect(posts.length).toBe(3);
    expect(posts.every((p) => p.length <= 280)).toBe(true);
    expect(posts.map((p) => p.split("\n\n")[0]).join("")).toBe(input);
  });
  it("reserves enough space for counters with three-digit totals and preserves emoji", () => {
    const input = "😀".repeat(20000);
    const posts = splitThread(input, 280, true);
    expect(posts.length).toBeGreaterThan(100);
    expect(posts.every((p) => p.length <= 280 && !p.includes("\uFFFD"))).toBe(
      true,
    );
    expect(posts.map((p) => p.split("\n\n")[0]).join("")).toBe(input);
  });
  it("keeps manual breaks and omits counters when disabled", () => {
    expect(splitThread("One\n---\nTwo", 280, false)).toEqual(["One", "Two"]);
  });
  it("wraps long unbroken words without losing the end of a PDF line", () => {
    const value = "A".repeat(300) + "END_MARKER";
    const lines = wrapText(value, 40, (s) => s.length);
    expect(lines.every((l) => l.length <= 40)).toBe(true);
    expect(lines.join("")).toBe(value);
  });
});

describe("Unified tool discovery", () => {
  const tools = getAllUnifiedTools("/busybee-video");
  it("assigns every unique tool to one browsable category", () => {
    expect(tools).toHaveLength(78);
    expect(new Set(tools.map((t) => t.id)).size).toBe(78);
    expect(
      INDUSTRY_PILLARS.reduce(
        (n, p) => n + tools.filter((t) => t.pillar === p.id).length,
        0,
      ),
    ).toBe(78);
    expect(tools.find((t) => t.id === "invoice-pdf-generator")?.pillar).toBe(
      "finance-biz",
    );
    expect(tools.find((t) => t.id === "audio-trimmer")?.pillar).toBe(
      "audio",
    );
    expect(tools.find((t) => t.id === "thread-splitter")?.pillar).toBe(
      "writing",
    );
  });
  it("keeps every category populated and balances the first directory results", () => {
    for (const category of INDUSTRY_PILLARS)
      expect(tools.some(t => t.pillar === category.id)).toBe(true);
    expect(new Set(balancedTools(tools).slice(0, 10).map(t => t.pillar)).size).toBe(10);
    expect(new Set(FEATURED_IDS.map(id => tools.find(t => t.id === id)?.pillar)).size).toBe(10);
    for (const collection of COLLECTIONS) {
      expect(collection.ids.every(id => tools.some(t => t.id === id))).toBe(true);
      expect(new Set(collection.ids.map(id => tools.find(t => t.id === id)?.pillar)).size).toBeGreaterThanOrEqual(1);
    }
  });
  it("finds tools by task words in any order and includes writing", () => {
    expect(
      matchesTool(
        tools.find((t) => t.id === "merge-pdf")!,
        "pdf merge",
      ),
    ).toBe(true);
    expect(
      toolHasTask(
        tools.find((t) => t.id === "thread-splitter")!,
        "Writing",
      ),
    ).toBe(true);
  });
  it("rejects unsupported file types and routes YAML to its matching tool", () => {
    expect(
      getFileActions({ name: "program.exe", type: "application/octet-stream" }),
    ).toBeNull();
    expect(getFileActions({ name: "settings.yml", type: "" })?.ids).toContain(
      "yaml-json-converter",
    );
  });
});
