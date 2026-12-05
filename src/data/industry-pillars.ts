import { TOOL_REGISTRY } from '@/studio/toolRegistry';
import { SUITE_TOOLS, type SuiteToolEntry } from '@/data/suite-tools';

export type IndustryPillarId = 'video-audio' | 'pdf-docs' | 'images-design' | 'finance-biz' | 'dev-data' | 'audio' | 'writing' | 'design' | 'data' | 'utilities';

export interface IndustryPillarMeta {
  id: IndustryPillarId;
  name: string;
  shortName: string;
  tagline: string;
  accent: string;
  hubHref: string;
}

export interface UnifiedPillarTool {
  id: string;
  pillar: IndustryPillarId;
  name: string;
  shortName: string;
  chip: string;
  description: string;
  href: string;
  keywords: string[];
  popular?: boolean;
  group: string;
}

export const INDUSTRY_PILLARS: IndustryPillarMeta[] = [
  { id: 'images-design', name: 'Images', shortName: 'Images', tagline: 'Compress, convert, resize and polish your images.', accent: '#2563eb', hubHref: '/image/' },
  { id: 'pdf-docs', name: 'PDF & Documents', shortName: 'PDF & Docs', tagline: 'Merge, split, organize, sign and convert PDFs.', accent: '#4874ce', hubHref: '/pdf/' },
  { id: 'video-audio', name: 'Video', shortName: 'Video', tagline: 'Cut, compress, convert and give your clips a finishing touch.', accent: '#1d6cf6', hubHref: '/video/' },
  { id: 'audio', name: 'Audio', shortName: 'Audio', tagline: 'Trim sound, extract audio, adjust levels and create audiograms.', accent: '#6878d6', hubHref: '/audio/' },
  { id: 'design', name: 'Design & Social', shortName: 'Design & Social', tagline: 'Create mockups, social graphics, thumbnails and visual stories.', accent: '#4866d4', hubHref: '/graphics/' },
  { id: 'writing', name: 'Text & Writing', shortName: 'Text & Writing', tagline: 'Prepare threads, compare text and turn Markdown into documents.', accent: '#3d87bc', hubHref: '/writing/' },
  { id: 'dev-data', name: 'Developer', shortName: 'Developer', tagline: 'Format code, test expressions, inspect tokens and encode text.', accent: '#207bba', hubHref: '/dev/' },
  { id: 'data', name: 'Data & Spreadsheets', shortName: 'Data', tagline: 'Clean tables and convert between CSV, JSON and YAML.', accent: '#3673e0', hubHref: '/data/' },
  { id: 'finance-biz', name: 'Finance & Business', shortName: 'Finance & Business', tagline: 'Work out the numbers and create invoices, proposals and media kits.', accent: '#285da4', hubHref: '/finance/' },
  { id: 'utilities', name: 'Everyday Utilities', shortName: 'Utilities', tagline: 'Handy helpers for the little things, starting with QR codes.', accent: '#5886c8', hubHref: '/utilities/' },
];

export function getToolGroup(id: string): string {
  if (/csv|yaml/.test(id)) return 'Tables & conversion';
  if (/thread|markdown|text-diff/.test(id)) return 'Writing & documents';
  if (/invoice|proposal|media-kit/.test(id)) return 'Business documents';
  if (/calculator/.test(id)) return 'Calculators & pricing';
  if (/compress|convert|iphone-fix|change-fps/.test(id)) return 'Optimize & convert';
  if (/metadata|exif|inspector|batch|blur|redact/.test(id)) return 'Privacy & inspection';
  if (/audio|volume|music|mute/.test(id)) return 'Sound & levels';
  if (/merge|split|trim|crop|resize|rotate|loop|reverse|reorder/.test(id)) return 'Edit & organize';
  if (/pdf/.test(id)) return 'Sign & convert';
  if (/json|regex|jwt|encoder|hash|cron/.test(id)) return 'Code & utilities';
  return 'Create & style';
}

const POPULAR_IDS = new Set<string>([
  'compress',
  'trim',
  'convert',
  'resize-crop',
  'blur-video',
  'gif',
  'merge-pdf',
  'compress-pdf',
  'split-pdf',
  'sign-pdf',
  'pdf-to-image',
  'images-to-pdf',
  'compress-image',
  'screenshot-studio',
  'grid-slicer',
  'tier-list-maker',
  'viral-post-studio',
  'qr-code-generator',
  'compound-interest-calculator',
  'loan-emi-calculator',
  'freelance-rate-calculator',
  'gst-vat-tax-calculator',
  'invoice-pdf-generator',
  'proposal-pdf-generator',
  'json-formatter',
  'csv-json-converter',
  'csv-cleaner',
  'text-diff-checker',
  'jwt-decoder',
  'regex-tester',
]);

function mapSuiteToolToPillar(tool: SuiteToolEntry): IndustryPillarId {
  if (['thread-splitter', 'markdown-to-pdf', 'text-diff-checker'].includes(tool.id)) return 'writing';
  if (tool.category === 'audio') return 'audio';
  if (tool.category === 'pdf') return 'pdf-docs';
  if (tool.category === 'finance' || ['invoice-pdf-generator', 'media-kit-builder', 'proposal-pdf-generator'].includes(tool.id)) return 'finance-biz';
  if (tool.id === 'qr-code-generator') return 'utilities';
  if (['screenshot-studio', 'color-palette-extractor', 'favicon-generator'].includes(tool.id) || tool.category === 'graphics') return 'design';
  if (tool.category === 'image') return 'images-design';
  if (['csv-json-converter', 'csv-cleaner', 'yaml-json-converter'].includes(tool.id)) return 'data';
  return 'dev-data';
}

export function getAllUnifiedTools(base: string): UnifiedPillarTool[] {
  const cleanBase = base.replace(/\/+$/, '');

  const videoTools: UnifiedPillarTool[] = TOOL_REGISTRY.map((t) => ({
    id: t.id,
    pillar: ['extract-audio', 'normalize-audio', 'volume-boost'].includes(t.id) ? 'audio' : 'video-audio',
    group: getToolGroup(t.id),
    name: t.name,
    shortName: t.shortName,
    chip: t.visualChip,
    description: t.tagline,
    href: `${cleanBase}${t.slug}/`,
    keywords: t.keywords,
    popular: POPULAR_IDS.has(t.id),
  }));

  const suiteTools: UnifiedPillarTool[] = SUITE_TOOLS.map((t) => ({
    id: t.id,
    pillar: mapSuiteToolToPillar(t),
    group: getToolGroup(t.id),
    name: t.name,
    shortName: t.shortName,
    chip: t.chip,
    description: t.subheadline,
    href: `${cleanBase}/${t.category}/${t.slug}/`,
    keywords: t.keywords,
    popular: POPULAR_IDS.has(t.id),
  }));

  return [...videoTools, ...suiteTools];
}

export function getPillarMeta(id: IndustryPillarId): IndustryPillarMeta {
  return INDUSTRY_PILLARS.find((p) => p.id === id) ?? INDUSTRY_PILLARS[0]!;
}

export function getCategoryPillar(category: string): IndustryPillarId {
  const aliases: Record<string, IndustryPillarId> = { video: 'video-audio', audio: 'audio', pdf: 'pdf-docs', image: 'images-design', graphics: 'design', finance: 'finance-biz', dev: 'dev-data', writing: 'writing', data: 'data', utilities: 'utilities' };
  return aliases[category] ?? 'dev-data';
}
