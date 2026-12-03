import { describe, it, expect } from 'vitest';
import { SEO_PAGES, getSeoPageBySlug } from '@/data/seo-pages';
import { CALCULATOR_PAGES, getCalculatorBySlug } from '@/data/tofu-calculators';
import { TOFU_GUIDES, getGuideBySlug } from '@/data/tofu-guides';
import { PLATFORM_SPEC_PAGES, getPlatformSpecBySlug } from '@/data/mofu-specs';
import { COMPETITOR_COMPARISONS } from '@/data/mofu-comparisons';
import { FORMAT_COMPARISONS, getFormatComparisonBySlug } from '@/data/mofu-formats';

describe('Full-funnel pSEO quality & anti-thin-content gates', () => {
  it('covers ToFu, MoFu, and BoFu layers with expected minimum counts', () => {
    expect(SEO_PAGES.length).toBeGreaterThanOrEqual(80);
    expect(CALCULATOR_PAGES.length).toBeGreaterThanOrEqual(6);
    expect(TOFU_GUIDES.length).toBeGreaterThanOrEqual(12);
    expect(PLATFORM_SPEC_PAGES.length).toBeGreaterThanOrEqual(12);
    expect(COMPETITOR_COMPARISONS.length).toBeGreaterThanOrEqual(8);
    expect(FORMAT_COMPARISONS.length).toBeGreaterThanOrEqual(8);
  });

  it('enforces unique titles (30-65 chars) and descriptions (110-165 chars) across all layers', () => {
    const allEntries = [
      ...SEO_PAGES.map((p) => ({ route: `/${p.slug}/`, title: p.title, description: p.description })),
      ...CALCULATOR_PAGES.map((p) => ({ route: `/calculators/${p.slug}/`, title: p.title, description: p.description })),
      ...TOFU_GUIDES.map((p) => ({ route: `/guides/${p.slug}/`, title: p.title, description: p.description })),
      ...PLATFORM_SPEC_PAGES.map((p) => ({ route: `/specs/${p.slug}/`, title: p.title, description: p.description })),
      ...COMPETITOR_COMPARISONS.map((p) => ({ route: `/vs/${p.slug}/`, title: p.title, description: p.description })),
      ...FORMAT_COMPARISONS.map((p) => ({ route: `/compare/${p.slug}/`, title: p.title, description: p.description })),
    ];

    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const entry of allEntries) {
      expect(entry.title.length, `Title too short on ${entry.route}: "${entry.title}"`).toBeGreaterThanOrEqual(30);
      expect(entry.title.length, `Title too long on ${entry.route}: "${entry.title}"`).toBeLessThanOrEqual(65);
      expect(entry.description.length, `Description too short on ${entry.route}`).toBeGreaterThanOrEqual(110);
      expect(entry.description.length, `Description too long on ${entry.route}`).toBeLessThanOrEqual(165);
      expect(titles.has(entry.title), `Duplicate title on ${entry.route}: "${entry.title}"`).toBe(false);
      expect(descriptions.has(entry.description), `Duplicate description on ${entry.route}`).toBe(false);
      titles.add(entry.title);
      descriptions.add(entry.description);
    }
  });

  it('has zero duplicate FAQ questions across all 126+ pSEO pages', () => {
    const seenQuestions = new Map<string, string>();
    const buckets: { route: string; faqs: { q: string; a: string }[] }[] = [
      ...SEO_PAGES.map((p) => ({ route: `/${p.slug}/`, faqs: p.faqs })),
      ...CALCULATOR_PAGES.map((p) => ({ route: `/calculators/${p.slug}/`, faqs: p.faqs })),
      ...TOFU_GUIDES.map((p) => ({ route: `/guides/${p.slug}/`, faqs: p.faqs })),
      ...PLATFORM_SPEC_PAGES.map((p) => ({ route: `/specs/${p.slug}/`, faqs: p.faqs })),
      ...COMPETITOR_COMPARISONS.map((p) => ({ route: `/vs/${p.slug}/`, faqs: p.faqs })),
      ...FORMAT_COMPARISONS.map((p) => ({ route: `/compare/${p.slug}/`, faqs: p.faqs })),
    ];

    for (const bucket of buckets) {
      expect(bucket.faqs.length, `Too few FAQs on ${bucket.route}`).toBeGreaterThanOrEqual(3);
      for (const faq of bucket.faqs) {
        const key = faq.q.trim().toLowerCase();
        expect(
          seenQuestions.has(key),
          `Duplicate FAQ question "${faq.q}" on ${bucket.route} (already on ${seenQuestions.get(key)})`
        ).toBe(false);
        seenQuestions.set(key, bucket.route);
      }
    }
  });

  it('guarantees every BoFu page has unique intro, worked example, steps, and honest limits', () => {
    const intros = new Set<string>();
    for (const page of SEO_PAGES) {
      expect(page.uniqueIntro.length, `Intro too short on /${page.slug}/`).toBeGreaterThanOrEqual(100);
      expect(intros.has(page.uniqueIntro), `Duplicate intro on /${page.slug}/`).toBe(false);
      intros.add(page.uniqueIntro);
      expect(page.steps.length, `Missing HowTo steps on /${page.slug}/`).toBeGreaterThanOrEqual(3);
      expect(page.honestLimits.length, `Missing honest limits on /${page.slug}/`).toBeGreaterThanOrEqual(2);
      expect(page.workedExample.outputLabel.length).toBeGreaterThan(5);
    }
  });

  it('verifies all cross-funnel internal links resolve to real pages', () => {
    for (const page of SEO_PAGES) {
      for (const g of page.relatedGuideSlugs) expect(getGuideBySlug(g), `Broken guide "${g}" on /${page.slug}/`).toBeDefined();
      for (const s of page.relatedSpecSlugs) expect(getPlatformSpecBySlug(s), `Broken spec "${s}" on /${page.slug}/`).toBeDefined();
      for (const c of page.relatedCalcSlugs) expect(getCalculatorBySlug(c), `Broken calc "${c}" on /${page.slug}/`).toBeDefined();
      for (const f of page.relatedCompareSlugs) expect(getFormatComparisonBySlug(f), `Broken compare "${f}" on /${page.slug}/`).toBeDefined();
    }

    for (const guide of TOFU_GUIDES) {
      expect(getSeoPageBySlug(guide.primaryToolSlug), `Broken primaryToolSlug on guide ${guide.slug}`).toBeDefined();
      for (const t of guide.relatedToolSlugs) expect(getSeoPageBySlug(t), `Broken tool "${t}" on guide ${guide.slug}`).toBeDefined();
    }

    for (const spec of PLATFORM_SPEC_PAGES) {
      expect(getSeoPageBySlug(spec.primaryToolSlug), `Broken primaryToolSlug on spec ${spec.slug}`).toBeDefined();
      for (const t of spec.relatedToolSlugs) expect(getSeoPageBySlug(t), `Broken tool "${t}" on spec ${spec.slug}`).toBeDefined();
    }

    for (const comp of COMPETITOR_COMPARISONS) {
      expect(getSeoPageBySlug(comp.primaryToolSlug), `Broken primaryToolSlug on vs ${comp.slug}`).toBeDefined();
      for (const t of comp.relatedToolSlugs) expect(getSeoPageBySlug(t), `Broken tool "${t}" on vs ${comp.slug}`).toBeDefined();
    }

    for (const fmt of FORMAT_COMPARISONS) {
      expect(getSeoPageBySlug(fmt.primaryToolSlug), `Broken primaryToolSlug on compare ${fmt.slug}`).toBeDefined();
      for (const t of fmt.relatedToolSlugs) expect(getSeoPageBySlug(t), `Broken tool "${t}" on compare ${fmt.slug}`).toBeDefined();
    }
  });
});
