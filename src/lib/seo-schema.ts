const SITE_ORIGIN = 'https://trydemotion.com';
const BASE_PATH = '/busybee-video';

export function canonicalUrlFor(path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, '');
  if (!clean) return `${SITE_ORIGIN}${BASE_PATH}/`;
  return `${SITE_ORIGIN}${BASE_PATH}/${clean}/`;
}

export function buildBreadcrumbSchema(items: { label: string; path: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      item: canonicalUrlFor(item.path),
    })),
  };
}

export function buildFaqSchema(faqs: { q: string; a: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.a,
      },
    })),
  };
}

export function buildHowToSchema(
  name: string,
  description: string,
  steps: { title: string; detail: string }[]
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name,
    description,
    step: steps.map((s, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: s.title,
      text: s.detail,
    })),
  };
}

export function buildArticleSchema(opts: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified: string;
}): Record<string, unknown> {
  const url = canonicalUrlFor(opts.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    url,
    mainEntityOfPage: url,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    author: {
      '@type': 'Organization',
      name: 'Busy Bee Video',
      url: canonicalUrlFor(''),
    },
    publisher: {
      '@type': 'Organization',
      name: 'DEmotion',
      url: SITE_ORIGIN,
    },
  };
}
