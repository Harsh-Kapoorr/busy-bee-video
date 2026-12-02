import { describe, it, expect } from 'vitest';
import { SEO_PAGES } from '@/data/seo-pages';
import { TOOL_REGISTRY } from '@/studio/toolRegistry';

describe('Programmatic SEO route registry', () => {
  it('generates at least 50 unique static landing pages', () => {
    expect(SEO_PAGES.length).toBeGreaterThanOrEqual(50);
  });

  it('has zero duplicate slugs', () => {
    const slugs = SEO_PAGES.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('validates meta title lengths (30-65 chars) and description lengths (110-165 chars)', () => {
    for (const page of SEO_PAGES) {
      expect(page.title.length, `Title too short/long for ${page.slug}: "${page.title}"`).toBeGreaterThanOrEqual(30);
      expect(page.title.length, `Title too long for ${page.slug}: "${page.title}"`).toBeLessThanOrEqual(65);
      expect(page.description.length, `Description too short for ${page.slug}`).toBeGreaterThanOrEqual(110);
      expect(page.description.length, `Description too long for ${page.slug}`).toBeLessThanOrEqual(165);
    }
  });

  it('maps every page preset to a valid registered ToolId', () => {
    const validTools = new Set(TOOL_REGISTRY.map((t) => t.id));
    for (const page of SEO_PAGES) {
      expect(validTools.has(page.preset.tool), `Invalid tool "${page.preset.tool}" on /${page.slug}`).toBe(true);
    }
  });
});
