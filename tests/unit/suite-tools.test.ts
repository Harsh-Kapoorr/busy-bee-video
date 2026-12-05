import { describe, it, expect } from 'vitest';
import { SUITE_CATEGORIES, SUITE_TOOLS, getSuiteTool } from '@/data/suite-tools';
import { SEO_PAGES } from '@/data/seo-pages';
import { parsePageRanges, formatBytes } from '@/suite/suiteUtils';

describe('Busy Bee All-in-One Suite catalog & SEO quality gates', () => {
  it('registers all 6 new studio categories and 48 tools', () => {
    expect(SUITE_CATEGORIES.length).toBe(6);
    expect(SUITE_TOOLS.length).toBe(48);
    for (const tool of SUITE_TOOLS) {
      expect(getSuiteTool(tool.category, tool.slug)).toBeDefined();
    }
  });

  it('enforces unique titles (30-65 chars) and descriptions (110-165 chars) with zero collisions across Video + Suite', () => {
    const titles = new Set<string>(SEO_PAGES.map((p) => p.title));
    const descriptions = new Set<string>(SEO_PAGES.map((p) => p.description));
    const routes = new Set<string>();

    for (const tool of SUITE_TOOLS) {
      const route = `/${tool.category}/${tool.slug}/`;
      expect(routes.has(route), `Duplicate suite route ${route}`).toBe(false);
      routes.add(route);

      expect(tool.title.length, `Title too short on ${route}: "${tool.title}"`).toBeGreaterThanOrEqual(30);
      expect(tool.title.length, `Title too long on ${route}: "${tool.title}"`).toBeLessThanOrEqual(65);
      expect(tool.description.length, `Description too short on ${route}`).toBeGreaterThanOrEqual(110);
      expect(tool.description.length, `Description too long on ${route}`).toBeLessThanOrEqual(165);

      expect(titles.has(tool.title), `Duplicate title on ${route}`).toBe(false);
      expect(descriptions.has(tool.description), `Duplicate description on ${route}`).toBe(false);
      titles.add(tool.title);
      descriptions.add(tool.description);
    }
  });

  it('enforces anti-thin-content fields and globally unique FAQ questions', () => {
    const faqSet = new Set<string>();
    for (const p of SEO_PAGES) {
      for (const f of p.faqs) faqSet.add(f.q.trim().toLowerCase());
    }

    const intros = new Set<string>();
    for (const tool of SUITE_TOOLS) {
      expect(tool.uniqueIntro.length, `Intro too short on ${tool.id}`).toBeGreaterThanOrEqual(100);
      expect(intros.has(tool.uniqueIntro), `Duplicate intro on ${tool.id}`).toBe(false);
      intros.add(tool.uniqueIntro);
      expect(tool.steps.length).toBeGreaterThanOrEqual(3);
      expect(tool.honestLimits.length).toBeGreaterThanOrEqual(2);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(3);

      for (const faq of tool.faqs) {
        const key = faq.q.trim().toLowerCase();
        expect(faqSet.has(key), `Duplicate FAQ "${faq.q}" on ${tool.id}`).toBe(false);
        faqSet.add(key);
      }
    }
  });

  it('parses PDF page ranges accurately and formats byte sizes cleanly', () => {
    expect(parsePageRanges('1-3, 5, 8-9', 10)).toEqual([0, 1, 2, 4, 7, 8]);
    expect(parsePageRanges('3-1', 5)).toEqual([2, 1, 0]);
    expect(parsePageRanges('99', 5)).toEqual([]);
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(1024 * 1024 * 2.5)).toBe('2.50 MB');
  });
});
