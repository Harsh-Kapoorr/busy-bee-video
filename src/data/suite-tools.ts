import type { WorkedExample } from '@/lib/seo-types';

export type SuiteCategoryId = 'pdf' | 'image' | 'finance' | 'graphics' | 'audio' | 'dev';

export interface SuiteCategoryMeta {
  id: SuiteCategoryId;
  name: string;
  shortName: string;
  eyebrow: string;
  headline: string;
  description: string;
  accent: string;
  badge: string;
  accepts: string[];
}

export interface SuiteStep {
  title: string;
  detail: string;
}

export interface SuiteFaq {
  q: string;
  a: string;
}

export type SuiteToolId =
  // PDF Studio (10)
  | 'merge-pdf'
  | 'split-pdf'
  | 'compress-pdf'
  | 'pdf-to-image'
  | 'images-to-pdf'
  | 'reorder-rotate-pdf'
  | 'watermark-pdf'
  | 'sign-pdf'
  | 'extract-pdf-text'
  | 'strip-pdf-metadata'
  // Image & Visuals Studio (10)
  | 'compress-image'
  | 'convert-image'
  | 'resize-crop-image'
  | 'screenshot-studio'
  | 'grid-slicer'
  | 'strip-image-exif'
  | 'image-watermark'
  | 'color-palette-extractor'
  | 'favicon-generator'
  | 'blur-redact-image'
  // Finance & Business Calculators (6)
  | 'compound-interest-calculator'
  | 'loan-emi-calculator'
  | 'freelance-rate-calculator'
  | 'profit-margin-markup-calculator'
  | 'salary-tax-takehome-calculator'
  | 'gst-vat-tax-calculator'
  // Creator Graphics & Business PDFs (8)
  | 'tier-list-maker'
  | 'quadrant-maker'
  | 'viral-post-studio'
  | 'youtube-thumbnail-preview'
  | 'invoice-pdf-generator'
  | 'media-kit-builder'
  | 'proposal-pdf-generator'
  | 'qr-code-generator'
  // Audio & Writing Creator Tools (4)
  | 'audio-trimmer'
  | 'audiogram-maker'
  | 'thread-splitter'
  | 'markdown-to-pdf'
  // Data & Dev Utilities (10)
  | 'json-formatter'
  | 'csv-json-converter'
  | 'csv-cleaner'
  | 'text-diff-checker'
  | 'regex-tester'
  | 'jwt-decoder'
  | 'base64-url-encoder'
  | 'hash-uuid-generator'
  | 'yaml-json-converter'
  | 'cron-explainer';

export interface SuiteToolEntry {
  id: SuiteToolId;
  category: SuiteCategoryId;
  slug: string;
  name: string;
  shortName: string;
  chip: string;
  title: string; // 30-65 chars
  description: string; // 110-165 chars
  headline: string;
  subheadline: string;
  keywords: string[];
  highlights: string[];
  uniqueIntro: string;
  workedExample: WorkedExample;
  steps: SuiteStep[];
  honestLimits: string[];
  faqs: SuiteFaq[];
}

export const SUITE_CATEGORIES: SuiteCategoryMeta[] = [
  {
    id: 'pdf',
    name: 'PDF Studio',
    shortName: 'PDF',
    eyebrow: '10 Local PDF Tools',
    headline: 'Merge, split, compress, sign & convert PDFs locally',
    description:
      'Every PDF stays on your device. Merge assignments, compress under portal limits, sign contracts, convert pages to PNG, and strip metadata offline.',
    accent: '#DC2626',
    badge: '10 tools',
    accepts: ['.pdf', 'application/pdf'],
  },
  {
    id: 'image',
    name: 'Image & Visuals Studio',
    shortName: 'Image',
    eyebrow: '10 Local Image Tools',
    headline: 'Compress, convert, frame screenshots & slice carousels',
    description:
      'Studio-grade browser image processing: bulk compress to exact KB, convert PNG/JPG/WebP, frame Mac screenshots, slice 2×2 grids, strip GPS EXIF, and build favicons.',
    accent: '#EC4899',
    badge: '10 tools',
    accepts: ['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.svg'],
  },
  {
    id: 'finance',
    name: 'Finance & Business Calculators',
    shortName: 'Finance',
    eyebrow: '6 Local Finance Tools',
    headline: 'Compound interest, EMI, freelance rates, margins & taxes',
    description:
      'Instant financial math for founders, freelancers, students, and households: SIP/compound growth, loan EMI schedules, hourly rates, margins, take-home pay, and GST/VAT.',
    accent: '#0EA5E9',
    badge: '6 tools',
    accepts: ['.csv', '.json'],
  },
  {
    id: 'graphics',
    name: 'Creator Graphics & Business PDFs',
    shortName: 'Graphics',
    eyebrow: '8 Creator & Business Tools',
    headline: 'Viral graphics, thumbnails, invoices, media kits & QR codes',
    description:
      'Design S-to-F tier lists, 2×2 quadrants, viral carousels, YouTube thumbnail previews, clean vector Invoice/Media Kit/Proposal PDFs, and SVG QR codes locally.',
    accent: '#7C5CFF',
    badge: '8 tools',
    accepts: ['.png', '.jpg', '.webp', '.txt', '.md'],
  },
  {
    id: 'audio',
    name: 'Audio & Writing Studio',
    shortName: 'Audio & Write',
    eyebrow: '4 Creator Audio & Writing Tools',
    headline: 'Trim audio waveforms, build audiograms & format threads',
    description:
      'Cut MP3/WAV clips visually on a waveform, render animated audiogram videos in-browser, split X/LinkedIn threads cleanly, and export Markdown to print-ready PDF.',
    accent: '#F59E0B',
    badge: '4 tools',
    accepts: ['.mp3', '.wav', '.m4a', '.ogg', '.md', '.txt'],
  },
  {
    id: 'dev',
    name: 'Data & Dev Utilities',
    shortName: 'Data & Dev',
    eyebrow: '10 Instant Offline Utilities',
    headline: 'JSON, CSV, YAML, RegEx, Diff, JWT, Base64, Hash & Cron',
    description:
      'Zero-latency offline utilities for developers, analysts, and students. Format JSON, clean CSVs, diff code, test RegEx, decode JWTs, and hash files locally.',
    accent: '#059669',
    badge: '10 tools',
    accepts: ['.json', '.csv', '.yaml', '.yml', '.txt', '.tsv'],
  },
];

interface ToolSeed {
  id: SuiteToolId;
  category: SuiteCategoryId;
  name: string;
  shortName: string;
  chip: string;
  title: string;
  description: string;
  headline: string;
  subheadline: string;
  keywords: string[];
  uniqueIntro: string;
  workedExample: WorkedExample;
  steps: SuiteStep[];
  honestLimits: string[];
  faqs: SuiteFaq[];
}

function hydrateTool(seed: ToolSeed): SuiteToolEntry {
  return {
    ...seed,
    slug: seed.id,
    highlights: [
      `${seed.headline} runs 100% locally in your browser — files never leave your device.`,
      `Engine path: ${seed.workedExample.processingPath}.`,
      'Zero accounts, zero paywalls, zero watermarks, and works offline after first visit.',
    ],
  };
}

const SEEDS: ToolSeed[] = [
  // ==================== PILLAR A: PDF STUDIO (10) ====================
  {
    id: 'merge-pdf',
    category: 'pdf',
    name: 'Merge PDF',
    shortName: 'Merge PDF',
    chip: 'A + B → PDF',
    title: 'Merge PDF Files Online Free — 100% Local | Busy Bee',
    description: 'Combine multiple PDF documents into one clean file right in your browser. Drag to reorder files, see exact page counts, and export with zero uploads.',
    headline: 'Merge PDF Files Locally',
    subheadline: 'Combine multiple PDFs in exact order with live page counts and zero cloud uploads.',
    keywords: ['merge pdf', 'combine pdf', 'join pdf', 'pdf combiner', 'offline pdf merge'],
    uniqueIntro: 'Busy Bee Merge PDF stitches multiple PDF documents together directly inside browser memory using vector page copying, preserving sharp text, links, and original page dimensions without uploading confidential assignments, contracts, or tax forms to any server.',
    workedExample: {
      scenario: 'Combine 3 separate PDF reports (cover 1p, main report 14p, appendix 5p)',
      inputLabel: '3 PDF files · 20 total pages · 4.8 MB',
      outputLabel: '1 merged PDF · 20 pages · 4.8 MB (vector preserved)',
      processingPath: 'Client-side pdf-lib vector page copy (zero rasterization)',
      settingsSummary: 'Text remains selectable and searchable across every merged page.',
    },
    steps: [
      { title: 'Add PDF files', detail: 'Drop 2 or more PDF files from your computer or click to pick them.' },
      { title: 'Arrange page order', detail: 'Move files up or down to set the exact final sequence and check page totals.' },
      { title: 'Merge & download', detail: 'Click Merge PDFs to generate and download your combined document immediately.' },
    ],
    honestLimits: [
      'Password-encrypted PDFs that restrict copying must be unlocked before merging.',
      'Very large multi-hundred-megabyte scans depend on available browser tab RAM.',
    ],
    faqs: [
      { q: 'Does Merge PDF reduce text sharpness or rasterize pages?', a: 'No. Pages are copied at the PDF object level so vector fonts, charts, and selectable text remain 100% crisp.' },
      { q: 'Is there a file count or page limit when merging PDFs?', a: 'There is no paywall. Each batch accepts up to 50 files, under 100 MB each and 250 MB total. Available memory can impose smaller practical limits.' },
      { q: 'Are my merged PDF documents uploaded to a cloud server?', a: 'Never. Merging happens entirely inside your browser tab and works even in Airplane Mode.' },
    ],
  },
  {
    id: 'split-pdf',
    category: 'pdf',
    name: 'Split & Extract PDF',
    shortName: 'Split PDF',
    chip: '1–3, 5 → PDF',
    title: 'Split PDF & Extract Pages Locally — Free | Busy Bee',
    description: 'Split a PDF by custom page ranges (e.g. 1-3, 5, 8-10) or burst every page into individual PDFs inside a single ZIP archive 100% locally.',
    headline: 'Split PDF & Extract Pages',
    subheadline: 'Extract exact page ranges into a new PDF or split every page into a streaming ZIP.',
    keywords: ['split pdf', 'extract pdf pages', 'cut pdf', 'separate pdf pages', 'pdf splitter'],
    uniqueIntro: 'Extract only the pages you need from lengthy textbooks, slide decks, or contracts using flexible range notation like 1-3, 7, 10-12, or burst every page into separate numbered PDFs bundled in one ZIP file — entirely offline.',
    workedExample: {
      scenario: 'Extract signature pages 1, 14-15 from a 28-page commercial lease',
      inputLabel: 'lease-28p.pdf · 28 pages · 3.2 MB',
      outputLabel: 'lease-pages-1-14-15.pdf · 3 pages · 380 KB',
      processingPath: 'Client-side pdf-lib selective page copy + client-zip burst export',
      settingsSummary: 'Supports both single-PDF range extraction and per-page ZIP burst mode.',
    },
    steps: [
      { title: 'Load your PDF', detail: 'Drop any PDF to inspect its total page count instantly.' },
      { title: 'Choose split mode', detail: 'Enter custom page ranges (e.g. 1-3, 5) or pick Burst All Pages to ZIP.' },
      { title: 'Export cleanly', detail: 'Download your extracted PDF or multi-file ZIP archive in one click.' },
    ],
    honestLimits: [
      'Invalid page numbers outside the document range are automatically ignored.',
      'Encrypted PDFs with owner restrictions require decryption first.',
    ],
    faqs: [
      { q: 'How do I format custom page ranges when splitting a PDF?', a: 'Use commas and hyphens like "1-3, 5, 8-10". Pages are exported in the exact order you type.' },
      { q: 'Can I burst every single page into its own separate PDF file?', a: 'Yes. Switch to "Every Page (ZIP)" mode to download all pages individually inside one clean ZIP archive.' },
      { q: 'Does splitting a PDF preserve original hyperlinks and fonts?', a: 'Yes, copied pages retain their original vector text and embedded fonts.' },
    ],
  },
  {
    id: 'compress-pdf',
    category: 'pdf',
    name: 'Compress PDF',
    shortName: 'Compress PDF',
    chip: 'Shrink MB',
    title: 'Compress PDF Online Locally — Shrink MB | Busy Bee',
    description: 'Shrink large PDF files locally in your browser with lossless structure cleanup or balanced image re-encoding to hit strict portal upload caps.',
    headline: 'Compress PDF Locally',
    subheadline: 'Shrink oversized scans and decks to fit email, university, and government portal limits.',
    keywords: ['compress pdf', 'shrink pdf', 'reduce pdf size', 'pdf under 2mb', 'offline pdf compressor'],
    uniqueIntro: 'Choose between lossless PDF object-stream optimization (which keeps vector text 100% sharp) or balanced/compact DPI re-compression for heavy scanned documents — with instant before-and-after byte verification inside your browser.',
    workedExample: {
      scenario: 'Shrink a 12.4 MB scanned university application under a 2 MB portal cap',
      inputLabel: 'application-scan.pdf · 12.4 MB · 8 pages',
      outputLabel: 'application-compressed.pdf · 1.6 MB (-87%)',
      processingPath: 'Local pdfjs-dist canvas render + JPEG quantization → pdf-lib rebuild',
      settingsSummary: 'Lossless mode preserves selectable text; Balanced/Compact modes shrink heavy scans dramatically.',
    },
    steps: [
      { title: 'Drop your PDF', detail: 'Load any oversized PDF to check its current size and page count.' },
      { title: 'Pick compression level', detail: 'Select Lossless Cleanup (vector safe), Balanced (144 DPI), or Compact (100 DPI).' },
      { title: 'Verify & download', detail: 'Review exact MB saved and download the smaller PDF immediately.' },
    ],
    honestLimits: [
      'Balanced and Compact modes rasterize pages to JPEG images, so text is no longer selectable in those modes.',
      'Already-compressed text-only PDFs may see modest gains in Lossless mode.',
    ],
    faqs: [
      { q: 'Which PDF compression mode keeps text selectable?', a: 'Use Lossless Structure Cleanup to keep selectable vector text, or Balanced/Compact when shrinking large scanned image PDFs.' },
      { q: 'Why do scanned PDFs shrink by 70% to 90%?', a: 'Scanner apps often embed uncompressed or oversized 300+ DPI bitmaps; re-encoding at clean 100–144 DPI JPEG cuts size drastically.' },
      { q: 'Can I compress sensitive IDs or bank statements safely?', a: 'Yes. Every page is rendered and rebuilt locally in browser RAM with zero server uploads.' },
    ],
  },
  {
    id: 'pdf-to-image',
    category: 'pdf',
    name: 'PDF to PNG / JPG',
    shortName: 'PDF → Image',
    chip: 'PNG · JPG · ZIP',
    title: 'PDF to PNG & JPG Converter — High DPI Local | Busy Bee',
    description: 'Convert every PDF page into crisp 1x, 2x, or 3x high-DPI PNG, JPG, or WebP images locally and download individually or as one ZIP.',
    headline: 'PDF to PNG, JPG & WebP',
    subheadline: 'Render sharp high-DPI images of every PDF page locally and export as a ZIP.',
    keywords: ['pdf to png', 'pdf to jpg', 'convert pdf to image', 'pdf pages to png', 'pdf renderer'],
    uniqueIntro: 'Turn PDF slides, brochures, or resumes into crisp high-resolution PNG, JPEG, or WebP images using a self-hosted PDF.js worker. Preview every page thumbnail right in the tab and download individual images or a single ZIP archive.',
    workedExample: {
      scenario: 'Export a 6-slide pitch deck PDF as 2× Retina PNGs for LinkedIn',
      inputLabel: 'pitch-deck.pdf · 6 pages',
      outputLabel: 'pitch-deck-pages.zip · 6 × 2x PNG images',
      processingPath: 'Self-hosted pdfjs-dist worker → Offscreen/Canvas 2D → client-zip',
      settingsSummary: 'Zero external CDN workers — runs offline with strict CSP.',
    },
    steps: [
      { title: 'Upload a PDF', detail: 'Drop your PDF file to render previews of its pages locally.' },
      { title: 'Pick format & DPI scale', detail: 'Choose PNG, JPG, or WebP and select 1× (72 DPI), 2× (144 DPI), or 3× (216 DPI).' },
      { title: 'Download PNGs or ZIP', detail: 'Save any single page or export all rendered pages in one ZIP file.' },
    ],
    honestLimits: [
      'Rendering 50+ pages at 3× Retina scale takes several seconds and uses more browser RAM.',
      'Transparent PDF backgrounds automatically fill with clean white for JPEG output.',
    ],
    faqs: [
      { q: 'What scale should I pick for crisp social media or slide exports?', a: '2× (144 DPI) is ideal for sharp web and social posts; choose 3× (216 DPI) for print-quality detail.' },
      { q: 'Can I download all converted PDF pages at once?', a: 'Yes, click "Download All (ZIP)" to bundle every rendered page with zero-padded filenames.' },
      { q: 'Does PDF to Image require an internet connection?', a: 'No. The PDF rendering worker is hosted locally and cached offline.' },
    ],
  },
  {
    id: 'images-to-pdf',
    category: 'pdf',
    name: 'Images to PDF',
    shortName: 'Images → PDF',
    chip: 'JPG/PNG → PDF',
    title: 'Images to PDF Converter — JPG & PNG Local | Busy Bee',
    description: 'Combine JPG, PNG, and WebP photos into a clean A4, US Letter, or exact-fit PDF with custom margins and reordering 100% locally.',
    headline: 'Images to PDF Converter',
    subheadline: 'Turn photos, receipts, and screenshots into a single polished A4 or Letter PDF.',
    keywords: ['jpg to pdf', 'png to pdf', 'images to pdf', 'photos to pdf', 'combine images to pdf'],
    uniqueIntro: 'Assemble scanned notes, receipts, design boards, or phone photos into a clean multi-page PDF. Reorder images, pick A4, US Letter, or Auto-Fit page sizing, adjust page margins, and export instantaneously without uploading personal photos.',
    workedExample: {
      scenario: 'Bundle 5 receipt photos (PNG/JPG) into a single A4 expense PDF',
      inputLabel: '5 images (JPG & PNG) · 6.2 MB',
      outputLabel: 'expenses-receipts.pdf · 5 A4 pages · clean 24pt margin',
      processingPath: 'Local Canvas normalization + pdf-lib image embedding',
      settingsSummary: 'Automatically handles WebP/AVIF by converting cleanly before PDF embedding.',
    },
    steps: [
      { title: 'Drop your images', detail: 'Add JPG, PNG, or WebP files in any mix and reorder them as needed.' },
      { title: 'Configure page layout', detail: 'Pick Auto-Fit (exact image size), A4, or US Letter plus margin padding.' },
      { title: 'Generate PDF', detail: 'Export your finished multi-page PDF immediately in your browser.' },
    ],
    honestLimits: [
      'Very high-megapixel phone photos will produce proportionally larger PDFs unless compressed first.',
      'Animated GIFs embed their first frame.',
    ],
    faqs: [
      { q: 'Can I mix PNG, JPG, and WebP files in the same PDF?', a: 'Yes. Busy Bee embeds JPG and PNG natively and converts WebP frames cleanly inside your browser.' },
      { q: 'What is the difference between Auto-Fit and A4 page size?', a: 'Auto-Fit sizes each PDF page to match the image dimensions with zero white bars; A4/Letter places each image cleanly onto standard paper.' },
      { q: 'Are my photos ever uploaded when converting Images to PDF?', a: 'No. Every image is read from local disk and packaged into a PDF entirely inside your tab.' },
    ],
  },
  {
    id: 'reorder-rotate-pdf',
    category: 'pdf',
    name: 'Reorder, Rotate & Delete PDF Pages',
    shortName: 'Organize PDF',
    chip: 'Rotate · Delete',
    title: 'Rotate, Reorder & Delete PDF Pages Local | Busy Bee',
    description: 'Visually preview every PDF page thumbnail, rotate sideways scans 90°, reorder pages, or delete blank pages 100% locally in your browser.',
    headline: 'Organize, Rotate & Delete PDF Pages',
    subheadline: 'Visual page grid to fix sideways scans, remove blank pages, and reorder decks.',
    keywords: ['rotate pdf', 'delete pdf pages', 'reorder pdf', 'organize pdf pages', 'remove blank pdf page'],
    uniqueIntro: 'See every page of your PDF as a live thumbnail grid so you can rotate sideways scanned pages by 90°, shift pages left or right, or delete unwanted cover/blank pages — then export a clean vector PDF with zero re-encoding.',
    workedExample: {
      scenario: 'Fix 2 upside-down scanned pages and remove 1 blank page from a 10-page contract',
      inputLabel: 'scan-10p.pdf · 10 pages',
      outputLabel: 'scan-organized.pdf · 9 pages · all upright',
      processingPath: 'Local pdfjs-dist thumbnail preview + pdf-lib vector page transform',
      settingsSummary: 'Only page rotation metadata and page order change — text stays lossless.',
    },
    steps: [
      { title: 'Load your PDF', detail: 'Drop a PDF to render an interactive thumbnail grid of every page.' },
      { title: 'Rotate, move, or delete', detail: 'Use quick controls on each page card to rotate 90°, reorder, or remove.' },
      { title: 'Save organized PDF', detail: 'Export your clean, reordered document losslessly.' },
    ],
    honestLimits: [
      'Thumbnail preview renders up to 60 pages smoothly; very large PDFs still allow full page-number management.',
      'Deleting all pages is prevented so you always export a valid PDF.',
    ],
    faqs: [
      { q: 'Does rotating a PDF page degrade its quality?', a: 'No. Rotation updates the PDF page orientation property losslessly without touching images or fonts.' },
      { q: 'Can I undo deleting a page before exporting?', a: 'Yes. You can restore any deleted page or reset all changes before clicking Export.' },
      { q: 'Does the page organizer work on multi-orientation PDFs?', a: 'Yes, portrait and landscape pages can be rotated independently.' },
    ],
  },
  {
    id: 'watermark-pdf',
    category: 'pdf',
    name: 'Watermark PDF',
    shortName: 'Watermark PDF',
    chip: 'CONFIDENTIAL',
    title: 'Add Watermark to PDF Online — 100% Local | Busy Bee',
    description: 'Stamp custom diagonal or corner text watermarks (CONFIDENTIAL, DRAFT, brand name) onto every PDF page with opacity, angle, and color control.',
    headline: 'Add Watermark to PDF',
    subheadline: 'Stamp clean diagonal or tiled text watermarks across all pages locally.',
    keywords: ['watermark pdf', 'add draft to pdf', 'confidential pdf stamp', 'brand pdf watermark'],
    uniqueIntro: 'Protect draft proposals, client proofs, and internal handbooks by stamping crisp vector text watermarks across every page. Customize text, font size, angle, opacity, and hex color locally with zero third-party branding.',
    workedExample: {
      scenario: 'Stamp "CONFIDENTIAL — DO NOT DISTRIBUTE" at 35° and 18% opacity across a 12-page deck',
      inputLabel: 'investor-deck.pdf · 12 pages',
      outputLabel: 'investor-deck-watermarked.pdf · 12 pages · vector overlay',
      processingPath: 'Client-side pdf-lib vector Helvetica overlay per page',
      settingsSummary: 'Vector text stays crisp at any zoom level and adds < 15 KB to file size.',
    },
    steps: [
      { title: 'Drop your PDF', detail: 'Load any PDF document directly in the browser.' },
      { title: 'Style your watermark', detail: 'Set watermark text, font size, rotation angle, opacity, and color.' },
      { title: 'Apply & download', detail: 'Stamp every page instantaneously and save the watermarked PDF.' },
    ],
    honestLimits: [
      'Uses standard embedded PDF Latin fonts (Helvetica Bold) for universal compatibility and tiny file size.',
      'Watermarks are placed on top of page content; opaque fills above 50% may obscure underlying text.',
    ],
    faqs: [
      { q: 'Does Busy Bee add its own logo to my watermarked PDF?', a: 'Never. Only the exact watermark text you configure is stamped onto the document.' },
      { q: 'What opacity looks best for a "CONFIDENTIAL" or "DRAFT" stamp?', a: 'Between 12% and 22% opacity keeps the watermark unmistakable while leaving body text easy to read.' },
      { q: 'Are watermarked PDFs larger than the original?', a: 'Barely — vector text watermarks typically add only a few kilobytes.' },
    ],
  },
  {
    id: 'sign-pdf',
    category: 'pdf',
    name: 'Sign PDF',
    shortName: 'Sign PDF',
    chip: 'Draw · Place',
    title: 'Sign PDF Online Free — Draw & Place Local | Busy Bee',
    description: 'Draw a smooth handwritten signature or type a cursive signature, click anywhere on a PDF page to place it, and download a signed PDF locally.',
    headline: 'Sign PDF Locally',
    subheadline: 'Draw or type your signature, place it visually on any page, and export instantly.',
    keywords: ['sign pdf', 'electronic signature pdf', 'free pdf signer', 'draw signature on pdf'],
    uniqueIntro: 'Sign NDAs, freelance contracts, and permission slips without creating a DocuSign account or uploading private legal files. Draw with mouse or touch, or generate a clean typed signature, position it directly on the live PDF page preview, and export.',
    workedExample: {
      scenario: 'Place a drawn blue-ink signature + today’s date on page 3 of a freelance contract',
      inputLabel: 'freelance-nda.pdf · 3 pages',
      outputLabel: 'freelance-nda-signed.pdf · crisp transparent PNG signature embedded',
      processingPath: 'Local signature canvas PNG + pdfjs-dist preview + pdf-lib coordinate embed',
      settingsSummary: 'Click anywhere on the page preview to move the signature box before saving.',
    },
    steps: [
      { title: 'Open your PDF', detail: 'Drop the PDF you need to sign and select the target page.' },
      { title: 'Create your signature', detail: 'Draw smoothly on the signature pad or type your name, then choose ink color.' },
      { title: 'Click to place & export', detail: 'Click on the live page preview to position your signature, adjust size, and download.' },
    ],
    honestLimits: [
      'Embeds a visual electronic signature image; it does not apply a cryptographic X.509/PKI digital certificate.',
      'Always verify whether your recipient requires a visual e-signature or a certified PKI signature.',
    ],
    faqs: [
      { q: 'Is my drawn signature saved to any server?', a: 'Never. Your signature exists only in browser memory for the current session.' },
      { q: 'Can I choose which page of a multi-page PDF to sign?', a: 'Yes. Switch between pages using the page selector and click where you want the signature placed.' },
      { q: 'Can I add the current date next to my signature?', a: 'Yes, toggle "Include date stamp" to automatically print today’s date underneath your signature.' },
    ],
  },
  {
    id: 'extract-pdf-text',
    category: 'pdf',
    name: 'Extract PDF Text',
    shortName: 'PDF → Text',
    chip: 'PDF → TXT',
    title: 'Extract Text from PDF Locally — Free Tool | Busy Bee',
    description: 'Pull clean, selectable text page-by-page from any PDF document right inside your browser. Copy to clipboard or download as a .TXT file.',
    headline: 'Extract Text from PDF',
    subheadline: 'Read and export clean text from multi-page PDFs instantaneously with zero uploads.',
    keywords: ['extract text from pdf', 'pdf to txt', 'copy text from pdf', 'pdf text extractor'],
    uniqueIntro: 'Extract readable text from research papers, reports, manuals, and ebooks page by page without uploading documents to external parsers. Includes live word/character counts, one-click copy, and plain `.txt` download.',
    workedExample: {
      scenario: 'Extract clean study notes from an 18-page lecture PDF',
      inputLabel: 'lecture-04.pdf · 18 pages',
      outputLabel: 'lecture-04.txt · 6,420 words extracted in < 1s',
      processingPath: 'Self-hosted pdfjs-dist getTextContent() stream',
      settingsSummary: 'Separates each page cleanly with page headers for easy searching.',
    },
    steps: [
      { title: 'Drop any PDF', detail: 'Load a text-based PDF from your device.' },
      { title: 'Inspect extracted text', detail: 'Review page-by-page extracted text along with word and character counts.' },
      { title: 'Copy or download .TXT', detail: 'Copy everything to your clipboard or save as a clean `.txt` file.' },
    ],
    honestLimits: [
      'Extracts embedded text layers only — flat scanned image PDFs require OCR, which is not included in this lightweight offline extractor.',
      'Multi-column academic layouts may occasionally interleave columns depending on how the PDF author encoded reading order.',
    ],
    faqs: [
      { q: 'Why does a scanned PDF return empty text?', a: 'Scanned PDFs contain only flat pictures without an embedded text layer. This tool reads native PDF text streams locally.' },
      { q: 'Can I extract text from a 100-page PDF?', a: 'Yes, text extraction is very lightweight and typically processes 100 pages in a couple of seconds.' },
      { q: 'Does it preserve page boundaries in the output?', a: 'Yes, each page is clearly marked with a "--- Page N ---" header.' },
    ],
  },
  {
    id: 'strip-pdf-metadata',
    category: 'pdf',
    name: 'Strip PDF Metadata',
    shortName: 'Clean PDF Meta',
    chip: 'Author · Dates',
    title: 'Strip PDF Metadata & Author Tags Locally | Busy Bee',
    description: 'Inspect and clear hidden PDF Author, Creator, Producer, Subject, Keywords, and Creation Date fields 100% locally before sharing.',
    headline: 'Inspect & Strip PDF Metadata',
    subheadline: 'See hidden Author, software, and timestamp tags — then wipe them cleanly offline.',
    keywords: ['strip pdf metadata', 'remove pdf author', 'clean pdf properties', 'anonymous pdf'],
    uniqueIntro: 'Word processors and design tools silently embed your full name, software version, and exact creation timestamps inside PDF document properties. Inspect every detected metadata field and wipe them clean locally before sending resumes, blind reviews, or public reports.',
    workedExample: {
      scenario: 'Remove Author name, Word version, and creation date from a blind peer-review manuscript',
      inputLabel: 'manuscript.pdf · Author: "J. Doe", Creator: "Microsoft Word"',
      outputLabel: 'manuscript-clean.pdf · Author/Creator/Producer/Keywords cleared',
      processingPath: 'Client-side pdf-lib Info dictionary scrub & verification',
      settingsSummary: 'Displays exact before/after metadata inspection right in the UI.',
    },
    steps: [
      { title: 'Inspect your PDF', detail: 'Drop a PDF to view all detected Title, Author, Subject, Creator, and Date properties.' },
      { title: 'Wipe metadata fields', detail: 'Click Strip Metadata to clear standard PDF Info dictionary fields.' },
      { title: 'Verify & download', detail: 'Confirm the cleaned readout and download your scrubbed PDF.' },
    ],
    honestLimits: [
      'Clears standard PDF Info dictionary fields; custom XMP XML packets or embedded image EXIF inside PDFs may require re-exporting via Compress PDF.',
      'Does not redact visible text or names printed on the pages themselves.',
    ],
    faqs: [
      { q: 'What hidden metadata does a PDF usually contain?', a: 'Most PDFs store Title, Author (often your OS username), Subject, Keywords, Creator app (Word/InDesign), Producer, and Creation/Modification dates.' },
      { q: 'Does stripping PDF metadata change how the document looks?', a: 'Not at all — every page, font, and layout stays byte-for-byte intact.' },
      { q: 'Is metadata stripping verifiable before downloading?', a: 'Yes, Busy Bee displays every detected field before and after cleanup.' },
    ],
  },

  // ==================== PILLAR B: IMAGE & VISUALS STUDIO (10) ====================
  {
    id: 'compress-image',
    category: 'image',
    name: 'Bulk Image Compressor',
    shortName: 'Compress Img',
    chip: 'Target KB · ZIP',
    title: 'Bulk Image Compressor Online — Exact KB | Busy Bee',
    description: 'Compress PNG, JPG, and WebP images locally to a quality slider or exact KB target with live size savings and one-click ZIP export.',
    headline: 'Bulk Image Compressor',
    subheadline: 'Shrink 1 to 50 images to crisp WebP or JPEG with exact KB targeting and ZIP export.',
    keywords: ['compress image', 'reduce image size kb', 'bulk image compressor', 'shrink jpg png webp'],
    uniqueIntro: 'Shrink product photos, blog screenshots, and portal uploads in bulk right inside your browser. Choose a visual quality slider or set an exact KB ceiling (like 200 KB for government/job portals) with automatic binary-search quality fitting and instant ZIP export.',
    workedExample: {
      scenario: 'Shrink 12 product PNGs (28 MB total) under 250 KB each for a Shopify store',
      inputLabel: '12 PNG photos · 28.4 MB total',
      outputLabel: '12 WebP photos · 2.1 MB total (-92%) in 1 ZIP',
      processingPath: 'Browser Canvas 2D + binary-search target-KB encoder + client-zip',
      settingsSummary: 'Preserves aspect ratio and supports optional max-width resizing.',
    },
    steps: [
      { title: 'Drop 1 or more images', detail: 'Add PNG, JPG, or WebP files — batch processing works for dozens of images.' },
      { title: 'Pick Quality or Target KB', detail: 'Choose output format (WebP/JPEG), quality slider, or a strict KB ceiling.' },
      { title: 'Download or export ZIP', detail: 'Check exact byte savings per image and save individually or as a ZIP.' },
    ],
    honestLimits: [
      'Lossless PNG compression cannot hit aggressive KB targets; switch to WebP or JPEG for dramatic size drops.',
      'Very large 50+ megapixel images are bounded by browser canvas memory limits.',
    ],
    faqs: [
      { q: 'How does Target KB mode hit an exact image size?', a: 'Busy Bee runs a fast local binary search across encoder quality levels until the image lands cleanly under your KB target.' },
      { q: 'Should I choose WebP or JPEG for web images?', a: 'WebP is typically 25–35% smaller than JPEG at the same visual sharpness and supports transparency.' },
      { q: 'Can I compress 20 images at once?', a: 'Yes. Drop multiple images at once and click "Download All (ZIP)" when finished.' },
    ],
  },
  {
    id: 'convert-image',
    category: 'image',
    name: 'Universal Image Converter',
    shortName: 'Convert Img',
    chip: 'PNG · JPG · WebP',
    title: 'Image Format Converter (PNG, JPG, WebP) | Busy Bee',
    description: 'Convert single or batch images between PNG, JPEG, WebP, and AVIF instantaneously inside your browser with transparency background control.',
    headline: 'Universal Image Converter',
    subheadline: 'Batch convert PNG, JPG, WebP, and SVG into crisp downloads or one ZIP archive.',
    keywords: ['convert image', 'webp to png', 'png to jpg', 'jpg to webp', 'svg to png'],
    uniqueIntro: 'Convert WebP downloads to PNG, turn transparent PNGs into white-backed JPEGs, or rasterize SVG logos into crisp 2×/4× PNGs in batches — 100% locally with clear per-job limits or cloud queues.',
    workedExample: {
      scenario: 'Convert 8 WebP web assets into universal PNGs with preserved alpha transparency',
      inputLabel: '8 × .webp files',
      outputLabel: '8 × .png files bundled in converted-images.zip',
      processingPath: 'Native browser ImageBitmap decode → Canvas 2D encode',
      settingsSummary: 'Lets you choose a custom background fill color when converting transparent images to JPEG.',
    },
    steps: [
      { title: 'Drop your images', detail: 'Add PNG, JPG, WebP, GIF, or SVG files.' },
      { title: 'Pick target format', detail: 'Select PNG, JPEG, or WebP and optionally set a JPEG background fill.' },
      { title: 'Convert & download', detail: 'Export single files immediately or bundle all converted files in a ZIP.' },
    ],
    honestLimits: [
      'PNG, JPEG and WebP export depend on your browser. Unsupported formats produce a clear error.',
      'HEIC decoding depends on OS/browser support (Safari supports HEIC natively).',
    ],
    faqs: [
      { q: 'What happens to transparency when converting PNG to JPG?', a: 'JPEG does not support alpha transparency, so Busy Bee fills transparent areas cleanly with your chosen background color (default white).' },
      { q: 'Can I convert SVG logos to high-resolution PNG?', a: 'Yes. Drop any SVG and export it cleanly to PNG or WebP.' },
      { q: 'Is there any daily limit on image conversions?', a: 'No. Everything runs locally on your CPU/GPU with zero quotas.' },
    ],
  },
  {
    id: 'resize-crop-image',
    category: 'image',
    name: 'Resize & Social Crop Image',
    shortName: 'Resize Image',
    chip: '1:1 · 4:5 · 16:9',
    title: 'Resize & Crop Image for Social Media | Busy Bee',
    description: 'Resize images to exact pixels or crop to Instagram 4:5, Reels 9:16, YouTube 16:9, LinkedIn, and X presets with live preview locally.',
    headline: 'Resize & Social Image Cropper',
    subheadline: 'Exact pixel resizing and one-click aspect ratios for Instagram, YouTube, X, and LinkedIn.',
    keywords: ['resize image', 'crop image online', 'instagram 4:5 crop', 'youtube thumbnail resize'],
    uniqueIntro: 'Resize photos to exact pixel dimensions or snap instantly to platform-verified social presets (YouTube 1280×720, Instagram Portrait 1080×1350, Reels/Stories 1080×1920, LinkedIn/OG 1200×630, Square 1080×1080) with cover-crop or blur-pad framing.',
    workedExample: {
      scenario: 'Resize a 4000×3000 DSLR photo to a crisp 1200×630 Open Graph / LinkedIn cover',
      inputLabel: 'hero-raw.jpg · 4000×3000',
      outputLabel: 'hero-1200x630.jpg · exact 1200×630 · center-cropped',
      processingPath: 'High-quality bicubic Canvas 2D drawImage',
      settingsSummary: 'Choose Cover Crop (fills frame) or Contain + Blur/Color Pad (shows whole image).',
    },
    steps: [
      { title: 'Upload an image', detail: 'Drop any photo or screenshot to view its original pixel dimensions.' },
      { title: 'Choose preset or custom px', detail: 'Pick a social aspect preset or type custom width and height.' },
      { title: 'Export crisp file', detail: 'Download your resized PNG, JPG, or WebP immediately.' },
    ],
    honestLimits: [
      'Upscaling a small image beyond its native resolution softens detail (standard interpolation, not AI super-resolution).',
      'Always start from the highest-resolution source available.',
    ],
    faqs: [
      { q: 'What is the best size for Instagram portrait posts?', a: '1080×1350 px (4:5 aspect ratio) occupies the maximum vertical screen area in the Instagram feed.' },
      { q: 'Can I keep the entire photo without cutting off the edges?', a: 'Yes, switch Fit Mode from "Crop to Fill" to "Blur Fill" or "Solid Pad".' },
      { q: 'Does resizing strip quality unnecessarily?', a: 'Busy Bee uses high-quality image smoothing and exports at your selected PNG or high-bitrate JPEG/WebP quality.' },
    ],
  },
  {
    id: 'screenshot-studio',
    category: 'image',
    name: 'Screenshot Studio',
    shortName: 'Screenshot Studio',
    chip: 'Mac · Shadow',
    title: 'Screenshot Mockup Studio — Gradients & Shadows | Busy Bee',
    description: 'Turn plain screenshots into polished Mac window mockups with studio gradients, soft shadows, rounded corners, and your @handle stamp locally.',
    headline: 'Screenshot Mockup Studio',
    subheadline: 'Add studio gradients, macOS window frames, deep shadows, and @handle stamps in seconds.',
    keywords: ['screenshot mockup', 'beautify screenshot', 'mac screenshot frame', 'code screenshot studio'],
    uniqueIntro: 'Turn raw product captures, tweet screenshots, and code snippets into launch-ready visuals for X, LinkedIn, and Product Hunt. Customize gradient/mesh backdrops, macOS traffic-light chrome, corner radius, shadow depth, padding, aspect ratio, and an optional @handle badge — exported at crisp 2× Retina PNG.',
    workedExample: {
      scenario: 'Frame a 1440×900 app screenshot onto a 16:9 launch card with macOS title bar and @handle',
      inputLabel: 'app-capture.png · 1440×900',
      outputLabel: 'app-mockup-2x.png · crisp 2× Retina PNG with deep ambient shadow',
      processingPath: 'Real-time Canvas 2D compositor with 2× HiDPI export',
      settingsSummary: 'Also supports pasting screenshots directly from your clipboard (Cmd/Ctrl+V).',
    },
    steps: [
      { title: 'Drop or paste a screenshot', detail: 'Drag an image in or press Cmd/Ctrl+V to paste directly from your clipboard.' },
      { title: 'Customize backdrop & frame', detail: 'Pick a studio gradient, toggle macOS window chrome, adjust padding, radius, and shadow.' },
      { title: 'Export Retina PNG', detail: 'Download a sharp 2× PNG or copy directly to your clipboard.' },
    ],
    honestLimits: [
      'Clipboard image copy requires a secure HTTPS or localhost context.',
      'Extremely tall full-page screenshots look best with Auto aspect ratio rather than forced 16:9.',
    ],
    faqs: [
      { q: 'Can I paste a screenshot straight from my clipboard?', a: 'Yes! Click anywhere in Screenshot Studio and press Cmd+V (Mac) or Ctrl+V (Windows) to load your clipboard capture.' },
      { q: 'Can I stamp my X or product @handle on the mockup?', a: 'Yes, type your @handle or domain in the Watermark field to place a clean footer badge.' },
      { q: 'What resolution does Screenshot Studio export?', a: 'It exports high-DPI 2× Retina PNGs so text and UI edges remain razor sharp on social feeds.' },
    ],
  },
  {
    id: 'grid-slicer',
    category: 'image',
    name: 'Carousel & Grid Slicer',
    shortName: 'Grid Slicer',
    chip: '4-Slide · 2×2',
    title: 'Carousel & 2x2 Grid Image Slicer — Local | Busy Bee',
    description: 'Slice any wide banner into seamless 2 to 6 slide Instagram/LinkedIn carousels or split photos into 2x2 and 3x3 X/Instagram grids in one ZIP.',
    headline: 'Carousel & 2×2 Grid Slicer',
    subheadline: 'Split wide images into seamless swipeable carousels or 2×2 / 3×3 profile grids.',
    keywords: ['instagram grid splitter', 'carousel slicer', '2x2 twitter grid', 'split image into grid'],
    uniqueIntro: 'Create seamless swipeable Instagram/LinkedIn panoramic carousels (2–6 horizontal slices) or dramatic 2×2 X multi-photo grids and 3×3 Instagram profile puzzles. Preview exact slice cut lines live and download numbered PNGs in one ZIP.',
    workedExample: {
      scenario: 'Slice a 4320×1350 wide design into 4 seamless 1080×1350 Instagram carousel slides',
      inputLabel: 'panorama-design.png · 4320×1350',
      outputLabel: 'carousel-4-slides.zip · slide-01.png through slide-04.png',
      processingPath: 'Exact pixel-boundary Canvas 2D slicer + client-zip',
      settingsSummary: 'Numbered in exact upload order so you never scramble slides.',
    },
    steps: [
      { title: 'Upload your wide image', detail: 'Drop any wide banner, panorama, or square visual.' },
      { title: 'Pick Carousel or Grid mode', detail: 'Choose 2–6 horizontal carousel slides, a 2×2 X grid, or a 3×3 Instagram grid.' },
      { title: 'Download numbered ZIP', detail: 'Export all slices in exact order as crisp PNG files.' },
    ],
    honestLimits: [
      'Non-divisible image widths round slices to whole pixels; for pixel-perfect seams, use widths divisible by your column count.',
      'Does not upscale low-resolution source images.',
    ],
    faqs: [
      { q: 'What dimensions work best for a 4-slide Instagram portrait carousel?', a: 'Design at 4320×1350 px (4 × 1080 width by 1350 height) so every slice is an exact 1080×1350 Instagram 4:5 tile.' },
      { q: 'How are the sliced files named inside the ZIP?', a: 'Files are zero-padded sequentially (e.g. slice-01.png, slice-02.png) in reading order (left-to-right, top-to-bottom).' },
      { q: 'Can I preview the cut lines before slicing?', a: 'Yes, an interactive dashed overlay shows exact tile boundaries live on your image.' },
    ],
  },
  {
    id: 'strip-image-exif',
    category: 'image',
    name: 'Strip Image EXIF & GPS',
    shortName: 'Strip EXIF',
    chip: 'Remove GPS',
    title: 'Remove EXIF & GPS Data from Photos Local | Busy Bee',
    description: 'Inspect camera model, timestamp, and GPS metadata embedded in photos, then strip all EXIF tags cleanly 100% locally in your browser.',
    headline: 'Strip Photo EXIF & GPS Data',
    subheadline: 'Wipe hidden camera, lens, date, and GPS coordinates from photos before posting.',
    keywords: ['remove exif data', 'strip gps from photo', 'image metadata remover', 'clean photo exif'],
    uniqueIntro: 'Smartphones embed exact GPS coordinates, camera serial details, and timestamps into JPEG and WebP files. Busy Bee inspects raw JPEG APP1/EXIF segments locally and re-encodes clean pixel-only images with every metadata header stripped.',
    workedExample: {
      scenario: 'Clean GPS coordinates and iPhone model tags from 6 marketplace listing photos',
      inputLabel: '6 × iPhone JPGs (EXIF + GPS detected)',
      outputLabel: '6 × clean JPGs (0 EXIF bytes) in 1 ZIP',
      processingPath: 'Local binary EXIF scanner + clean Canvas pixel re-encode',
      settingsSummary: 'Preserves full image resolution and visual fidelity while removing all non-pixel segments.',
    },
    steps: [
      { title: 'Drop 1 or more photos', detail: 'Load JPG, PNG, or WebP photos to scan for embedded EXIF/metadata segments.' },
      { title: 'Review detected tags', detail: 'Check whether EXIF/GPS headers were found in each file.' },
      { title: 'Export clean photos', detail: 'Download scrubbed images individually or as a single ZIP.' },
    ],
    honestLimits: [
      'Re-encoding JPEGs at 95% quality prevents visible artifacts while guaranteeing all APP1/EXIF/IPTC/XMP segments are discarded.',
      'Does not blur visible faces or street signs inside the photo itself (use Blur/Redact Image for that).',
    ],
    faqs: [
      { q: 'How does Busy Bee guarantee GPS coordinates are gone?', a: 'Drawing the decoded bitmap onto a fresh canvas and encoding a brand-new file discards 100% of EXIF, IPTC, XMP, and GPS headers.' },
      { q: 'Can I scrub multiple photos at once?', a: 'Yes, drop a batch of photos and download all cleaned files in one ZIP archive.' },
      { q: 'Does stripping EXIF change image resolution?', a: 'No, your photos keep their exact original pixel width and height.' },
    ],
  },
  {
    id: 'image-watermark',
    category: 'image',
    name: 'Image Watermark & Handle',
    shortName: 'Watermark Img',
    chip: '@Handle · Tile',
    title: 'Add Watermark to Photos Online — Local | Busy Bee',
    description: 'Batch stamp your @handle, brand text, or tiled copyright watermark onto images with custom position, opacity, and size 100% locally.',
    headline: 'Batch Image Watermark Studio',
    subheadline: 'Stamp corner @handles or diagonal proof watermarks across single or batch photos.',
    keywords: ['watermark image', 'add logo to photo', 'batch photo watermark', 'handle stamp image'],
    uniqueIntro: 'Protect client photography proofs, portfolio pieces, and viral graphics by stamping clean text or tiled diagonal watermarks onto one or dozens of images simultaneously — with live preview and zero external branding.',
    workedExample: {
      scenario: 'Stamp "@studio.name" at 35% opacity in bottom-right across 15 client preview shots',
      inputLabel: '15 × JPG proofs',
      outputLabel: '15 × watermarked JPGs in 1 ZIP',
      processingPath: 'Canvas 2D typography compositor + batch client-zip',
      settingsSummary: 'Supports 5 corner/center placements plus full diagonal proof tiling.',
    },
    steps: [
      { title: 'Drop your images', detail: 'Load one photo or an entire folder of proofs.' },
      { title: 'Customize watermark', detail: 'Enter your text/@handle, pick corner or diagonal tile layout, color, size, and opacity.' },
      { title: 'Export watermarked files', detail: 'Preview live and download single images or a batch ZIP.' },
    ],
    honestLimits: [
      'Font sizing scales proportionally to image width so mixed-resolution batches look consistent.',
      'Watermarks are permanently baked into the exported pixels.',
    ],
    faqs: [
      { q: 'Can I create a tiled diagonal proof watermark across the whole photo?', a: 'Yes, select "Tiled Proof" placement to repeat your watermark cleanly across the entire frame.' },
      { q: 'Does it work on multiple images at once?', a: 'Yes, every uploaded image receives the exact same styling and can be downloaded together as a ZIP.' },
      { q: 'Can I change the watermark color for light vs. dark photos?', a: 'Yes, choose any color and adjust opacity with a live preview.' },
    ],
  },
  {
    id: 'color-palette-extractor',
    category: 'image',
    name: 'Color Palette Extractor',
    shortName: 'Color Palette',
    chip: 'HEX · RGB · CSS',
    title: 'Extract Color Palette from Image — HEX & CSS | Busy Bee',
    description: 'Extract dominant color palettes from any image or screenshot locally with one-click HEX, RGB, HSL copy and ready-to-paste CSS variables.',
    headline: 'Image Color Palette Extractor',
    subheadline: 'Pull dominant brand colors from any photo or screenshot and copy HEX or CSS variables.',
    keywords: ['color palette from image', 'extract hex colors', 'image color picker', 'css palette generator'],
    uniqueIntro: 'Drop any brand screenshot, movie still, or illustration to extract its 6 to 10 most distinct dominant colors using local quantized color clustering. Click any swatch to copy HEX, RGB, or export a ready-to-use CSS `:root` variables block.',
    workedExample: {
      scenario: 'Extract a 6-color UI palette from a hero illustration for Tailwind/CSS variables',
      inputLabel: 'brand-hero.png',
      outputLabel: '6 distinct HEX/RGB swatches + CSS :root snippet + PNG swatch card',
      processingPath: 'Local Canvas pixel sampling + median/distance color quantization',
      settingsSummary: 'Also exports a clean shareable PNG palette card.',
    },
    steps: [
      { title: 'Drop any image', detail: 'Load a photo, UI screenshot, or logo directly in your browser.' },
      { title: 'Inspect dominant swatches', detail: 'View extracted HEX, RGB, and HSL values ordered by prominence.' },
      { title: 'Copy HEX or CSS', detail: 'Click any color to copy its HEX code, or copy the full CSS variables block.' },
    ],
    honestLimits: [
      'Downsamples large images to 180×180 internally for sub-50ms extraction speed; tiny 1px accents may not appear as dominant clusters.',
      'Exported CSS uses clean numbered `--palette-1` variables you can rename.',
    ],
    faqs: [
      { q: 'How are the dominant colors calculated?', a: 'Busy Bee clusters sampled image pixels by color proximity in RGB space while enforcing minimum color distance so swatches stay distinct.' },
      { q: 'Can I export the palette as a visual PNG card?', a: 'Yes, click "Download Swatch Card (PNG)" to save a clean horizontal palette strip with HEX labels.' },
      { q: 'Can I copy all colors as CSS custom properties?', a: 'Yes, click "Copy CSS Variables" for a ready-to-paste `:root` block.' },
    ],
  },
  {
    id: 'favicon-generator',
    category: 'image',
    name: 'Favicon & App Icon Pack',
    shortName: 'Favicon Pack',
    chip: '16–512px · ZIP',
    title: 'Favicon & App Icon Pack Generator — Local | Busy Bee',
    description: 'Upload one logo PNG or SVG to generate a complete Favicon & PWA icon pack (16, 32, 48, 180, 192, 512px + manifest + HTML) in one ZIP.',
    headline: 'Favicon & PWA Icon Pack Generator',
    subheadline: 'Turn 1 logo into every browser favicon, Apple Touch Icon, Android icon, and manifest.',
    keywords: ['favicon generator', 'app icon pack', 'apple touch icon generator', 'pwa icons zip'],
    uniqueIntro: 'Stop exporting 8 separate icon sizes by hand. Drop a single square PNG or SVG logo, optionally add padding, rounded corners, or a background color, and download a complete production ZIP containing `favicon.ico`-ready PNGs (`16`, `32`, `48`), `apple-touch-icon.png` (`180`), PWA `192` & `512` icons, `site.webmanifest`, and copy-paste HTML `<link>` tags.',
    workedExample: {
      scenario: 'Generate a full web + iOS + Android favicon bundle from a 1024×1024 SVG brand mark',
      inputLabel: 'logo.svg · 1024×1024',
      outputLabel: 'favicon-pack.zip · 6 PNG sizes + site.webmanifest + HTML snippet',
      processingPath: 'Multi-resolution Canvas 2D rasterizer + client-zip',
      settingsSummary: 'Includes live browser tab & iOS home-screen previews.',
    },
    steps: [
      { title: 'Drop your square logo', detail: 'Upload a high-resolution PNG or SVG brand mark.' },
      { title: 'Tune padding & corners', detail: 'Adjust background fill, padding, and corner rounding with live browser-tab preview.' },
      { title: 'Download full ZIP + HTML', detail: 'Grab all 6 standard PNG sizes, `site.webmanifest`, and copy the `<head>` HTML snippet.' },
    ],
    honestLimits: [
      'Exports modern PNG favicons supported by all current browsers (Chrome, Safari, Firefox, Edge).',
      'Non-square logos are centered cleanly inside a square canvas.',
    ],
    faqs: [
      { q: 'Which icon sizes are included in the ZIP pack?', a: 'The bundle includes 16×16, 32×32, 48×48, 180×180 (Apple Touch Icon), 192×192, and 512×512 (Android/PWA) plus `site.webmanifest`.' },
      { q: 'Do I get the HTML `<link>` tags to paste into my site?', a: 'Yes, a ready-to-copy `<head>` snippet is shown right below the preview.' },
      { q: 'Can I add a solid background behind a transparent SVG logo?', a: 'Yes, toggle Background Fill and pick any brand color so iOS home-screen icons look crisp.' },
    ],
  },
  {
    id: 'blur-redact-image',
    category: 'image',
    name: 'Blur & Redact Image',
    shortName: 'Redact Image',
    chip: 'Blur · Pixelate',
    title: 'Blur & Redact Sensitive Info in Images | Busy Bee',
    description: 'Draw blur, pixelate, or solid black redaction boxes over emails, API keys, faces, or addresses in screenshots 100% locally before sharing.',
    headline: 'Blur & Redact Image Privacy Tool',
    subheadline: 'Hide API keys, emails, faces, and addresses with irreversible blur, pixelation, or solid bars.',
    keywords: ['blur image', 'redact screenshot', 'pixelate face photo', 'hide sensitive info image'],
    uniqueIntro: 'Before posting a bug screenshot, invoice, or photo online, draw one or multiple redaction regions directly over sensitive text or faces. Choose Gaussian blur, heavy pixelation, or irreversible solid black bars — baked permanently into the exported PNG so nothing can be recovered.',
    workedExample: {
      scenario: 'Redact 2 API keys and 1 customer email in a SaaS dashboard screenshot',
      inputLabel: 'dashboard-bug.png · 1920×1080',
      outputLabel: 'dashboard-redacted.png · 3 irreversible redaction regions baked in',
      processingPath: 'Interactive Canvas 2D region painter → flattened PNG export',
      settingsSummary: 'Solid Black mode destroys 100% of underlying pixel data irreversibly.',
    },
    steps: [
      { title: 'Drop or paste an image', detail: 'Load any screenshot or photo locally.' },
      { title: 'Drag boxes over private info', detail: 'Click and drag to add blur, pixelate, or solid black redaction rectangles.' },
      { title: 'Export flattened PNG', detail: 'Download your redacted image with all masks permanently flattened.' },
    ],
    honestLimits: [
      'For high-security redaction of text (passwords, SSNs, API keys), always use Solid Black rather than light blur.',
      'Undo removes the most recent box before exporting.',
    ],
    faqs: [
      { q: 'Is Solid Black redaction safer than blur for hiding text?', a: 'Yes. Solid black completely replaces the underlying pixels so text cannot be reconstructed.' },
      { q: 'Can I add multiple redaction boxes on one screenshot?', a: 'Yes, drag as many boxes as you need and undo individual boxes anytime before downloading.' },
      { q: 'Does the original unredacted screenshot leave my device?', a: 'Never. Everything stays inside your browser tab.' },
    ],
  },

  // ==================== PILLAR F: FINANCE & BUSINESS CALCULATORS (6) ====================
  {
    id: 'compound-interest-calculator',
    category: 'finance',
    name: 'Compound Interest & SIP Calculator',
    shortName: 'Compound / SIP',
    chip: 'Wealth · Real',
    title: 'Compound Interest & SIP Growth Calculator | Busy Bee',
    description: 'Project long-term wealth with starting principal, monthly SIP contributions, compounding returns, and inflation-adjusted purchasing power locally.',
    headline: 'Compound Interest & SIP Calculator',
    subheadline: 'Forecast investments with monthly contributions, visual growth splits, and inflation adjustment.',
    keywords: ['compound interest calculator', 'sip calculator', 'investment growth', 'inflation adjusted return'],
    uniqueIntro: 'Model how starting capital and steady monthly contributions compound over 1 to 45 years in USD, INR, EUR, or GBP. Includes an automatic inflation-adjusted purchasing-power column so you see both nominal future value and what that balance is actually worth in today’s money.',
    workedExample: {
      scenario: 'Invest $5,000 upfront + $500/month at 10% annual return for 15 years (3% inflation)',
      inputLabel: '$5,000 initial + $500/mo · 10% CAGR · 15 yrs',
      outputLabel: '$229,482 future value ($147,295 in today’s dollars)',
      settingsSummary: 'Monthly compounding with simultaneous inflation discounting.',
      processingPath: 'Instant local deterministic financial math',
    },
    steps: [
      { title: 'Pick currency & contributions', detail: 'Choose USD, INR, EUR, or GBP and enter starting principal plus monthly SIP.' },
      { title: 'Set return, years & inflation', detail: 'Dial in expected annual return, investment horizon, and inflation rate.' },
      { title: 'Inspect year-by-year table', detail: 'Compare total invested vs. compound gains and inflation-adjusted value.' },
    ],
    honestLimits: [
      'Assumes a constant average annual return; real markets fluctuate year to year.',
      'Does not deduct capital gains taxes or fund expense ratios unless subtracted from the return rate.',
    ],
    faqs: [
      { q: 'Why does the calculator show "Today’s Purchasing Power"?', a: 'Inflation erodes nominal future balances — discounting by your chosen inflation rate shows the real lifestyle value of your portfolio.' },
      { q: 'Does this work for monthly SIPs as well as lump-sum investments?', a: 'Yes. Set Monthly SIP to 0 for pure lump-sum compounding, or set Starting Amount to 0 for pure SIP growth.' },
      { q: 'Are my financial numbers saved or sent to any server?', a: 'Never. All calculations run strictly inside your browser tab.' },
    ],
  },
  {
    id: 'loan-emi-calculator',
    category: 'finance',
    name: 'Loan & Mortgage EMI Calculator',
    shortName: 'Loan / EMI',
    chip: 'EMI · Schedule',
    title: 'Loan & Mortgage EMI Amortization Calculator | Busy Bee',
    description: 'Calculate exact monthly EMI, total interest cost, principal-vs-interest split, and year-by-year amortization schedule locally in your browser.',
    headline: 'Loan & Mortgage EMI Calculator',
    subheadline: 'Compute exact monthly payments, total interest, and full yearly amortization schedules.',
    keywords: ['emi calculator', 'mortgage payment calculator', 'loan amortization schedule', 'car loan emi'],
    uniqueIntro: 'Check the true cost of any home mortgage, auto loan, or education loan before signing. Enter loan principal, annual interest rate, and tenure to see exact monthly EMI, total interest paid over the life of the loan, and a clean year-by-year principal-vs-interest amortization table.',
    workedExample: {
      scenario: 'Evaluate a $250,000 home mortgage at 6.8% APR over 20 years',
      inputLabel: '$250,000 principal · 6.8% APR · 20 years (240 months)',
      outputLabel: '$1,908/month EMI · $208,009 total interest · full 20-yr schedule',
      settingsSummary: 'Standard reducing-balance monthly compounding EMI formula.',
      processingPath: 'Instant client-side amortization engine',
    },
    steps: [
      { title: 'Select currency & loan principal', detail: 'Pick USD, INR, EUR, or GBP and type the borrowed amount.' },
      { title: 'Enter interest rate & tenure', detail: 'Set annual interest rate (%) and loan duration in years.' },
      { title: 'Review amortization table', detail: 'See how early years go mostly to interest and track remaining balance yearly.' },
    ],
    honestLimits: [
      'Assumes fixed-rate reducing-balance interest; floating rates, origination fees, and property insurance are not included.',
      'Exact bank statements may differ by a few dollars due to day-count conventions.',
    ],
    faqs: [
      { q: 'How is monthly EMI calculated?', a: 'It uses the standard reducing-balance formula: `EMI = P * r * (1+r)^n / ((1+r)^n - 1)`, where `r` is monthly rate and `n` is total months.' },
      { q: 'Why is interest higher in the early years of a loan?', a: 'Monthly interest is charged on the remaining principal, which is largest at the start of the loan and shrinks each year.' },
      { q: 'Can I use this for both mortgages and car or student loans?', a: 'Yes, any fixed-rate installment loan uses the exact same reducing-balance math.' },
    ],
  },
  {
    id: 'freelance-rate-calculator',
    category: 'finance',
    name: 'Freelance Hourly & Retainer Rate',
    shortName: 'Freelance Rate',
    chip: 'Hourly · Day',
    title: 'Freelance Hourly, Day & Retainer Calculator | Busy Bee',
    description: 'Calculate your sustainable freelance hourly rate, day rate, and monthly retainer from target income, overhead, taxes, vacation, and billable hours.',
    headline: 'Freelance Rate & Retainer Calculator',
    subheadline: 'Price your work profitably by factoring in taxes, overhead, time off, and real billable hours.',
    keywords: ['freelance rate calculator', 'hourly rate calculator', 'consultant day rate', 'retainer pricing'],
    uniqueIntro: 'Most freelancers underprice because they divide a target salary by 2,080 hours without accounting for unbillable sales/admin time, software overhead, self-employment taxes, or time off. Busy Bee works backwards from your real take-home goal to give you a sustainable hourly rate, 7-hour day rate, and monthly revenue target.',
    workedExample: {
      scenario: 'Target $90,000 net take-home with $8,000 overhead, 25% tax buffer, 25 billable hrs/wk, 4 weeks off',
      inputLabel: '$90k net + $8k overhead · 25% tax · 1,200 billable hrs/yr',
      outputLabel: '$109/hr minimum · $762/day · $10,889/mo gross target',
      settingsSummary: 'Accounts for non-billable weeks and self-employment tax buffer.',
      processingPath: 'Pure client-side pricing model',
    },
    steps: [
      { title: 'Set net income & overhead', detail: 'Enter your desired annual take-home pay plus annual software, gear, and insurance costs.' },
      { title: 'Add tax buffer & real billable hours', detail: 'Set realistic billable hours per week (typically 20–30) and vacation/sick weeks off.' },
      { title: 'Use your floor rates in proposals', detail: 'Apply your computed hourly, day, and monthly retainer floor when quoting clients.' },
    ],
    honestLimits: [
      'Provides a cost-plus minimum floor; value-based pricing for high-ROI projects should often be higher.',
      'Tax rates vary by country and entity structure — consult a local CPA for exact tax planning.',
    ],
    faqs: [
      { q: 'Why shouldn’t freelancers bill based on 40 billable hours per week?', a: 'Client outreach, invoicing, revisions, and admin typically consume 25% to 40% of a solo creator’s workweek.' },
      { q: 'How do I turn my hourly floor into a fixed project quote?', a: 'Estimate realistic total hours, add a 20% scope-buffer, and multiply by your minimum hourly rate.' },
      { q: 'Can I pair this with Busy Bee’s Proposal and Invoice PDF tools?', a: 'Yes — jump straight to Proposal PDF or Invoice PDF under Graphics & Business to send your quote.' },
    ],
  },
  {
    id: 'profit-margin-markup-calculator',
    category: 'finance',
    name: 'Profit Margin & Markup Calculator',
    shortName: 'Margin / Markup',
    chip: 'Margin · Break-Even',
    title: 'Profit Margin, Markup & Break-Even Tool | Busy Bee',
    description: 'Instantly calculate unit gross profit, gross margin %, markup %, and monthly break-even unit volume for e-commerce, SaaS, and agencies locally.',
    headline: 'Profit Margin, Markup & Break-Even',
    subheadline: 'Never confuse margin with markup — check unit profit and break-even sales volume live.',
    keywords: ['profit margin calculator', 'markup vs margin', 'break even calculator', 'ecommerce pricing tool'],
    uniqueIntro: 'Confusing a 50% markup with a 50% gross margin quietly destroys store and agency profitability. Enter your unit cost (COGS), selling price, and monthly fixed overhead to see exact gross profit per sale, gross margin %, markup %, and exact break-even unit volume instantaneously.',
    workedExample: {
      scenario: 'Price a $99 digital/physical product with $40 COGS and $2,500 monthly fixed costs',
      inputLabel: '$40 cost · $99 price · $2,500 fixed overhead',
      outputLabel: '$59 profit/unit · 59.6% gross margin · 147.5% markup · 43 units to break even',
      settingsSummary: 'Real-time margin, markup, and contribution-margin break-even math.',
      processingPath: 'Instant local unit-economics calculator',
    },
    steps: [
      { title: 'Enter unit cost & price', detail: 'Type your direct cost per unit (COGS) and customer selling price.' },
      { title: 'Add monthly fixed overhead', detail: 'Include rent, payroll, hosting, or ad baseline to compute break-even units.' },
      { title: 'Compare margin vs. markup', detail: 'Read exact gross profit, margin %, markup %, and monthly break-even volume.' },
    ],
    honestLimits: [
      'Payment processing fees (e.g. 2.9% + $0.30) and shipping should be included inside Unit Cost for accurate net margin.',
      'Assumes constant unit cost without volume tier discounts.',
    ],
    faqs: [
      { q: 'What is the difference between gross margin and markup?', a: 'Gross margin is profit divided by selling price; markup is profit divided by cost. A $40 item sold for $80 has a 100% markup but a 50% margin.' },
      { q: 'How is Break-Even Units calculated?', a: 'Monthly Fixed Costs divided by Gross Profit per Unit, rounded up to the next whole sale.' },
      { q: 'Does this work for SaaS or digital plugins too?', a: 'Yes — set Unit Cost to your payment fee + support/bandwidth cost per license.' },
    ],
  },
  {
    id: 'salary-tax-takehome-calculator',
    category: 'finance',
    name: 'Salary & Take-Home Pay Estimator',
    shortName: 'Salary Net Pay',
    chip: 'Gross → Net',
    title: 'Salary to Monthly & Hourly Take-Home Tool | Busy Bee',
    description: 'Convert annual gross salary into monthly take-home pay, net hourly wage, and monthly savings targets across USD, INR, EUR, and GBP locally.',
    headline: 'Salary & Take-Home Pay Estimator',
    subheadline: 'Convert annual offers into real monthly net pay, net hourly rate, and monthly savings.',
    keywords: ['salary take home calculator', 'annual to monthly salary', 'net hourly pay calculator', 'offer comparison'],
    uniqueIntro: 'Evaluating a job offer or planning your monthly budget? Convert any annual gross compensation package into net annual pay, net monthly cash flow, effective net hourly wage (based on 2,080 standard work hours), and automated monthly savings targets — 100% private in your browser.',
    workedExample: {
      scenario: 'Break down an $85,000 annual offer with 22% effective taxes and a 20% savings goal',
      inputLabel: '$85,000 gross · 22% effective tax · 20% savings rate',
      outputLabel: '$5,525/mo net · $31.88/hr net · $1,105/mo auto-savings',
      settingsSummary: 'Flexible effective tax rate works across any country or state.',
      processingPath: 'Instant client-side compensation breakdown',
    },
    steps: [
      { title: 'Pick currency & gross salary', detail: 'Choose USD, INR, EUR, or GBP and enter your annual gross compensation.' },
      { title: 'Set effective tax & savings %', detail: 'Adjust your combined effective tax/deduction rate and desired savings percentage.' },
      { title: 'Review monthly & hourly net', detail: 'See exact net monthly cash flow, hourly rate, and monthly savings amount.' },
    ],
    honestLimits: [
      'Uses a single effective tax percentage rather than country-specific progressive tax brackets.',
      'Hourly calculation assumes a standard 40-hour week × 52 weeks (2,080 hours/year).',
    ],
    faqs: [
      { q: 'Why does it ask for Effective Tax Rate instead of Marginal Bracket?', a: 'Because progressive tax systems tax each slab differently — your effective rate gives a fast, accurate estimate in any country.' },
      { q: 'How can I compare a salaried offer against freelancing?', a: 'Compare your Net Monthly Pay here against Busy Bee’s Freelance Rate Calculator.' },
      { q: 'Is my salary information tracked or stored?', a: 'Never. Everything stays strictly inside your browser session.' },
    ],
  },
  {
    id: 'gst-vat-tax-calculator',
    category: 'finance',
    name: 'GST / VAT / Sales Tax Calculator',
    shortName: 'GST / VAT Tax',
    chip: 'Add · Reverse',
    title: 'GST, VAT & Sales Tax Reverse Calculator | Busy Bee',
    description: 'Add GST/VAT to net prices or reverse-extract tax from tax-inclusive totals with one-click 5%, 10%, 12%, 18%, 20%, and 28% presets locally.',
    headline: 'GST, VAT & Sales Tax Calculator',
    subheadline: 'Add tax to quotes or reverse-extract exact tax amounts from inclusive receipts instantly.',
    keywords: ['gst calculator', 'vat reverse calculator', 'sales tax calculator', 'remove gst from total'],
    uniqueIntro: 'Stop making reverse-percentage mistakes when splitting tax-inclusive invoices or receipts. Toggle between Add Tax (Exclusive → Inclusive) and Reverse Extract (Inclusive → Net) with one-click presets for Indian GST slabs (5%, 12%, 18%, 28%), UK/EU VAT (20%), and custom local sales tax rates.',
    workedExample: {
      scenario: 'Reverse-extract 18% GST from a tax-inclusive ₹1,180 client invoice',
      inputLabel: '1,180 inclusive · 18% GST · Reverse mode',
      outputLabel: 'Net: 1,000.00 · Tax (18%): 180.00 · Gross: 1,180.00',
      settingsSummary: 'Uses exact `Net = Total / (1 + rate/100)` reverse-tax math.',
      processingPath: 'Instant local tax arithmetic + one-click copy',
    },
    steps: [
      { title: 'Pick Add or Reverse mode', detail: 'Choose whether your starting number excludes tax or already includes tax.' },
      { title: 'Enter amount & tax rate', detail: 'Type the price and click a common slab (5%, 10%, 12%, 18%, 20%, 28%) or custom %.' },
      { title: 'Copy clean tax breakdown', detail: 'Read Net, Tax, and Gross totals and copy the formatted summary in one click.' },
    ],
    honestLimits: [
      'Rounds displayed currency figures to 2 decimal places; verify statutory rounding rules on formal tax filings.',
      'Does not split CGST/SGST vs. IGST automatically (for 18% intra-state GST, divide Tax by 2 for 9% CGST + 9% SGST).',
    ],
    faqs: [
      { q: 'Why isn’t removing 18% GST the same as subtracting 18% of the total?', a: 'Because 18% was added onto the original net price — to reverse it accurately, you must divide the gross total by `1.18`.' },
      { q: 'Does this support Indian GST as well as UK/EU VAT and US sales tax?', a: 'Yes, one-click presets cover 5%, 10%, 12%, 18%, 20%, and 28%, plus any custom percentage.' },
      { q: 'Can I copy the Net/Tax/Total breakdown for an invoice?', a: 'Yes, click "Copy Tax Breakdown" to paste it straight into your invoice or email.' },
    ],
  },

  // ==================== PILLAR C: CREATOR GRAPHICS & BUSINESS PDFs (8) ====================
  {
    id: 'tier-list-maker',
    category: 'graphics',
    name: 'Tier List Maker',
    shortName: 'Tier List',
    chip: 'S · A · B · C · F',
    title: 'Free Tier List Maker Online — PNG Export | Busy Bee',
    description: 'Build shareable S, A, B, C, D, F tier lists with text cards or uploaded images, custom tier colors, and crisp 2x Retina PNG export locally.',
    headline: 'Studio Tier List Maker',
    subheadline: 'Rank anything with text badges or images, customize S–F labels, and export 2× PNG.',
    keywords: ['tier list maker', 's tier ranking maker', 'create tier list online', 'tier list png export'],
    uniqueIntro: 'Create crisp, viral S-to-F tier lists for YouTube thumbnails, X posts, and Discord communities without sign-ups or watermarks. Add text chips or drop multiple item images, click or move items across tiers, customize tier names and colors, and export a razor-sharp 2× Retina PNG.',
    workedExample: {
      scenario: 'Rank 12 AI coding tools across S, A, B, C tiers for an X post',
      inputLabel: '12 items + custom title + dark studio theme',
      outputLabel: 'tier-list-2x.png · 2400px wide crisp PNG · zero watermark',
      processingPath: 'Interactive React state + deterministic Canvas 2D HiDPI renderer',
      settingsSummary: 'Supports both text badges and uploaded square images in the same list.',
    },
    steps: [
      { title: 'Add items to rank', detail: 'Type item names (one per line) or upload images into the unranked pool.' },
      { title: 'Assign tiers & customize', detail: 'Click quick S/A/B/C/D/F buttons to place items and edit tier labels or title.' },
      { title: 'Export 2× Retina PNG', detail: 'Download a clean, watermark-free high-DPI PNG ready to post.' },
    ],
    honestLimits: [
      'Very long item names wrap cleanly up to 2 lines inside each badge.',
      'Tier lists stay in this open tab. Download your image before closing or reloading.',
    ],
    faqs: [
      { q: 'Can I use both text items and images in my tier list?', a: 'Yes! You can add quick text badges, upload images, or mix both in the same tier list.' },
      { q: 'Does Busy Bee put a watermark on exported tier lists?', a: 'No. Your exported 2× PNG is 100% clean and watermark-free.' },
      { q: 'Can I rename the S, A, B, C, D, F tier labels?', a: 'Yes, edit any tier label (for example "GOAT", "Solid", "Skip") directly in the editor.' },
    ],
  },
  {
    id: 'quadrant-maker',
    category: 'graphics',
    name: '2×2 Quadrant Matrix Maker',
    shortName: '2×2 Quadrant',
    chip: '2×2 Matrix',
    title: '2x2 Quadrant & Matrix Chart Maker — Local | Busy Bee',
    description: 'Plot ideas, products, or priorities on a crisp 2x2 quadrant matrix with custom X/Y axis labels, draggable points, and 2x PNG export.',
    headline: '2×2 Quadrant Matrix Maker',
    subheadline: 'Map Impact vs. Effort or any custom 2×2 framework and export crisp 2× PNGs.',
    keywords: ['2x2 quadrant maker', 'matrix chart generator', 'eisenhower matrix maker', 'impact effort chart'],
    uniqueIntro: 'Turn strategy frameworks, product comparisons, and viral X charts into publication-grade 2×2 quadrant graphics. Edit all four axis poles and quadrant corner labels, place and drag points with color-coded pills, and export a sharp 2× Retina PNG.',
    workedExample: {
      scenario: 'Plot 8 SaaS features on an Impact vs. Effort matrix for a product deck',
      inputLabel: '8 plotted items · custom axis labels · editorial light theme',
      outputLabel: 'quadrant-matrix-2x.png · 2000×2000 crisp PNG',
      processingPath: 'Interactive pointer coordinates → Canvas 2D HiDPI vector-sharp export',
      settingsSummary: 'Click or drag any point directly on the live matrix canvas.',
    },
    steps: [
      { title: 'Set axes & quadrant titles', detail: 'Customize Top/Bottom/Left/Right axis labels and the 4 quadrant names.' },
      { title: 'Add & position points', detail: 'Add items and drag them directly onto the 2×2 grid (or adjust X/Y sliders).' },
      { title: 'Export high-res PNG', detail: 'Choose Light or Dark theme and download a crisp 2× PNG.' },
    ],
    honestLimits: [
      'Works best with 4 to 20 labeled points so pills stay uncluttered and legible.',
      'Exports flat 2× PNG suitable for slides, Notion, and social feeds.',
    ],
    faqs: [
      { q: 'Can I drag points directly on the quadrant chart?', a: 'Yes, click and drag any plotted pill anywhere inside the 2×2 area to reposition it smoothly.' },
      { q: 'Can I customize all four quadrant corner labels?', a: 'Yes — every axis pole and quadrant title is editable for frameworks like Eisenhower, Magic Quadrant, or Impact/Effort.' },
      { q: 'Does it support both Light and Dark mode exports?', a: 'Yes, toggle between Editorial Light and Studio Dark themes before exporting.' },
    ],
  },
  {
    id: 'viral-post-studio',
    category: 'graphics',
    name: 'Post to Viral Carousel & Stat Card',
    shortName: 'Viral Post',
    chip: 'Carousel · Stat',
    title: 'Post to Viral Carousel & Stat Card Maker | Busy Bee',
    description: 'Paste a rough post or notes to generate ready-to-post LinkedIn/Instagram Carousel slides (ZIP), Stat Highlight cards, or Quote cards locally.',
    headline: 'Post to Viral Carousel & Cards',
    subheadline: 'Turn plain text notes into multi-slide carousels, bold stat cards, and quote graphics.',
    keywords: ['linkedin carousel maker', 'post to carousel', 'stat card generator', 'quote card maker'],
    uniqueIntro: 'Paste a rough thread, checklist, or lesson and watch it transform instantaneously into a cohesive multi-slide LinkedIn/Instagram Carousel (1080×1350), a bold Stat Highlight card, or an editorial Quote card. Customize typography theme, accent color, and @handle — then download all slides in one ZIP.',
    workedExample: {
      scenario: 'Turn a 5-point engineering thread into 6 cohesive 1080×1350 LinkedIn carousel slides',
      inputLabel: 'Title + 5 bullet takeaways + @handle',
      outputLabel: 'carousel-6-slides.zip · 6 × 1080×1350 crisp PNG slides',
      processingPath: 'Pure local slide parser + Canvas 2D editorial layout engine + client-zip',
      settingsSummary: 'Zero cloud AI required — deterministic, instant, and works offline.',
    },
    steps: [
      { title: 'Choose format & paste text', detail: 'Pick Carousel Slides, Stat Card, or Quote Card and paste your rough notes.' },
      { title: 'Select theme & branding', detail: 'Choose Editorial Paper, Obsidian Dark, or Cobalt Studio and enter your @handle.' },
      { title: 'Export slides or ZIP', detail: 'Preview every slide live and download a single PNG or complete carousel ZIP.' },
    ],
    honestLimits: [
      'Uses deterministic line/paragraph splitting rather than cloud LLMs so your drafts stay 100% private.',
      'Keep each carousel slide under ~45 words for maximum readability on mobile feeds.',
    ],
    faqs: [
      { q: 'How does the tool split my text into carousel slides?', a: 'Each blank-line paragraph or numbered bullet automatically becomes its own numbered slide (1/N, 2/N) after the cover slide.' },
      { q: 'What dimensions are the exported carousel slides?', a: 'Slides export at 1080×1350 px (4:5 portrait) — the highest-performing format for both LinkedIn and Instagram carousels.' },
      { q: 'Can I download all carousel slides together?', a: 'Yes, click "Download All Slides (ZIP)" to grab every numbered slide in one click.' },
    ],
  },
  {
    id: 'youtube-thumbnail-preview',
    category: 'graphics',
    name: 'YouTube Thumbnail Previewer',
    shortName: 'YT Thumbnail',
    chip: 'Home · Mobile',
    title: 'YouTube Thumbnail & Title Previewer — Free | Busy Bee',
    description: 'Test your YouTube thumbnail and title live across Desktop Home, Mobile Feed, Sidebar, Dark/Light themes, and timestamp safe-zones locally.',
    headline: 'YouTube Thumbnail & Title Tester',
    subheadline: 'Preview how your thumbnail and title actually look next to real feed layouts before publishing.',
    keywords: ['youtube thumbnail preview', 'thumbnail tester', 'youtube title length checker', 'thumbnail safe zone'],
    uniqueIntro: 'A thumbnail that looks great full-screen in Photoshop often fails at 320px width in a busy YouTube feed. Drop your thumbnail, type your title and channel name, and inspect it simultaneously across Desktop Home, Mobile Feed, and Up-Next Sidebar in both Dark and Light modes — with exact duration-badge safe-zone highlights.',
    workedExample: {
      scenario: 'Verify mobile legibility and title truncation for a 1280×720 YouTube launch thumbnail',
      inputLabel: 'thumb-v3.png · 64-char title · 14:22 duration badge',
      outputLabel: 'Live Desktop + Mobile + Sidebar preview + title truncation warning',
      processingPath: '100% local live DOM & aspect-accurate feed simulator',
      settingsSummary: 'Flags titles over 60 characters where mobile truncation cuts off hooks.',
    },
    steps: [
      { title: 'Drop your thumbnail', detail: 'Upload any 16:9 PNG or JPG thumbnail (nothing is uploaded to a server).' },
      { title: 'Enter title & channel info', detail: 'Type your video title, channel name, views, and timestamp duration.' },
      { title: 'Inspect all feed views', detail: 'Toggle Dark/Light mode and check Desktop Home, Mobile, and Sidebar legibility.' },
    ],
    honestLimits: [
      'Simulates standard YouTube 16:9 feed cards; exact truncation can vary slightly by device font scaling.',
      'Does not connect to YouTube APIs or fetch external channel thumbnails.',
    ],
    faqs: [
      { q: 'Where does the YouTube duration badge cover my thumbnail?', a: 'YouTube places the timestamp pill in the bottom-right corner — toggle "Safe Zone Overlay" to ensure your text never collides with it.' },
      { q: 'How long should a YouTube title be to avoid truncation?', a: 'Aim for under 55–60 characters so the core hook stays visible on both mobile and sidebar feeds.' },
      { q: 'Can I compare two thumbnail versions?', a: 'Yes, upload Thumbnail A and Thumbnail B to toggle side-by-side in the feed preview.' },
    ],
  },
  {
    id: 'invoice-pdf-generator',
    category: 'graphics',
    name: 'Invoice PDF Generator',
    shortName: 'Invoice PDF',
    chip: 'Vector PDF',
    title: 'Free Invoice PDF Generator — 100% Local | Busy Bee',
    description: 'Create clean, client-ready vector Invoice PDFs with line items, tax, discounts, multi-currency totals, and clear totals — zero sign-ups.',
    headline: 'Studio Invoice PDF Generator',
    subheadline: 'Build crisp vector PDF invoices with line items, tax, currency, and clear totals.',
    keywords: ['invoice generator pdf', 'free freelance invoice maker', 'create invoice offline', 'pdf invoice builder'],
    uniqueIntro: 'Generate clean, accountant-ready vector PDF invoices in under 60 seconds without signing up for invoicing SaaS. Configure your studio details, client billing address, itemized deliverables, currency (USD, EUR, GBP, INR, CAD, AUD), tax/discount percentages, and payment instructions — with automatic local draft saving.',
    workedExample: {
      scenario: 'Generate a 3-line-item USD retainer invoice with 0% tax and Net-15 wire details',
      inputLabel: 'Studio + Client details · 3 line items · $3,400 subtotal',
      outputLabel: 'INV-2026-042.pdf · crisp vector A4 PDF (18 KB)',
      processingPath: 'Client-side pdf-lib vector typography & table layout',
      settingsSummary: 'Drafts stay in this open tab. Download your invoice before closing or reloading.',
    },
    steps: [
      { title: 'Fill studio & client details', detail: 'Enter your business name, client name, invoice number, and due date.' },
      { title: 'Add line items & tax', detail: 'Add deliverables, quantities, rates, currency symbol, and optional tax or discount.' },
      { title: 'Download vector PDF', detail: 'Export a razor-sharp, print-ready A4 PDF invoice immediately.' },
    ],
    honestLimits: [
      'Uses standard clean PDF Latin fonts; non-Latin scripts should use ASCII transliteration for guaranteed glyph rendering.',
      'Drafts are not saved across reloads. Download your PDF before leaving this page.',
    ],
    faqs: [
      { q: 'Does Busy Bee store my client names or invoice amounts?', a: 'Never. Everything stays strictly inside your browser tab and local storage.' },
      { q: 'Are exported invoices sharp when printed?', a: 'Yes, invoices are rendered as native vector PDF text and lines — never blurry screenshots.' },
      { q: 'Which currencies are supported?', a: 'Supports USD ($), EUR (€), GBP (£), INR (Rs), CAD, AUD, and custom currency codes.' },
    ],
  },
  {
    id: 'media-kit-builder',
    category: 'graphics',
    name: 'Creator Media Kit PDF',
    shortName: 'Media Kit PDF',
    chip: '1-Page PDF',
    title: 'Creator Media Kit PDF Builder — Free Local | Busy Bee',
    description: 'Build a polished 1-page Creator Media Kit PDF with bio, audience stats, demographics, sponsorship packages, and contact info locally.',
    headline: 'Creator Media Kit PDF Builder',
    subheadline: 'Put your bio, audience metrics, and sponsorship packages on one clean vector PDF.',
    keywords: ['creator media kit maker', 'influencer media kit pdf', 'sponsorship rate card pdf', 'press kit builder'],
    uniqueIntro: 'Pitch brand sponsors with a sharp, editorial 1-page Media Kit PDF instead of a messy doc. Fill in your creator bio, up to 4 headline metrics (subscribers, monthly views, engagement rate, newsletter size), audience demographics, and 3 sponsorship tiers — exported as a crisp vector PDF.',
    workedExample: {
      scenario: 'Create a 1-page YouTube & X sponsorship media kit with 3 package tiers',
      inputLabel: 'Creator bio + 4 KPI cards + 3 sponsorship packages',
      outputLabel: 'creator-media-kit.pdf · 1-page editorial A4 vector PDF',
      processingPath: 'Client-side pdf-lib vector grid layout',
      settingsSummary: 'Clean typography with your chosen brand accent color.',
    },
    steps: [
      { title: 'Enter creator profile & stats', detail: 'Add your name, niche tagline, bio, and key channel numbers.' },
      { title: 'Define sponsorship packages', detail: 'List your deliverables and rates (e.g. Dedicated Video, 60s Integration, Bundle).' },
      { title: 'Export 1-page PDF', detail: 'Download a crisp, ready-to-email vector PDF media kit.' },
    ],
    honestLimits: [
      'Designed as a tight, scannable 1-page PDF; keep package descriptions concise so everything fits cleanly on page 1.',
      'Uses clean vector layout without requiring external font downloads.',
    ],
    faqs: [
      { q: 'Why is a 1-page Media Kit PDF better than a 10-slide deck?', a: 'Brand managers scan dozens of pitches daily — a single clean page with audience stats and clear packages gets faster replies.' },
      { q: 'Can I update my stats and re-export anytime?', a: 'You can edit your figures and export again while this tab is open. Inputs are not saved across reloads.' },
      { q: 'Is there any Busy Bee branding on the exported Media Kit?', a: 'No, your Media Kit PDF is 100% white-label.' },
    ],
  },
  {
    id: 'proposal-pdf-generator',
    category: 'graphics',
    name: 'Client Proposal PDF',
    shortName: 'Proposal PDF',
    chip: 'Scope · Terms',
    title: 'Freelance Proposal & Scope PDF Generator | Busy Bee',
    description: 'Generate clean client Proposal PDFs with project overview, deliverables, timeline milestones, pricing table, and payment terms 100% locally.',
    headline: 'Client Proposal & Retainer PDF Builder',
    subheadline: 'Turn project scope, milestones, pricing, and terms into a sharp client PDF.',
    keywords: ['freelance proposal pdf', 'retainer proposal generator', 'client scope document pdf', 'project quote pdf'],
    uniqueIntro: 'Close freelance and agency retainers faster by sending a structured, executive-ready Proposal PDF. Define the client problem, exact deliverables, milestone timeline, itemized investment, and payment terms — rendered locally as a clean multi-section vector PDF.',
    workedExample: {
      scenario: 'Send a 4-week video editing & motion graphics retainer proposal ($4,500/mo)',
      inputLabel: 'Client brief + 4 deliverables + 3 milestones + payment terms',
      outputLabel: 'client-proposal.pdf · clean vector PDF ready to sign',
      processingPath: 'Client-side pdf-lib structured document generator',
      settingsSummary: 'Edit the proposal in this tab and download your PDF before leaving.',
    },
    steps: [
      { title: 'Set client & project summary', detail: 'Enter your studio name, client name, project title, and executive summary.' },
      { title: 'Add deliverables & pricing', detail: 'List deliverables, timeline milestones, itemized fees, and payment terms.' },
      { title: 'Download Proposal PDF', detail: 'Export a crisp vector PDF ready to attach or sign.' },
    ],
    honestLimits: [
      'Generates a clean standard commercial proposal; consult a qualified attorney for specialized legal clauses.',
      'Optimized for concise 1–2 page executive proposals.',
    ],
    faqs: [
      { q: 'Can I reuse my proposal structure for future clients?', a: 'You can change the client details and pricing while this tab is open. Download the proposal before closing; drafts are not saved across reloads.' },
      { q: 'Can I sign the exported proposal right away?', a: 'Yes! Drop your exported Proposal PDF directly into Busy Bee’s Sign PDF tool to add your signature.' },
      { q: 'Does it calculate total project investment automatically?', a: 'Yes, itemized fees sum automatically in the pricing summary.' },
    ],
  },
  {
    id: 'qr-code-generator',
    category: 'graphics',
    name: 'QR Code Studio',
    shortName: 'QR Studio',
    chip: 'SVG · PNG · Wi-Fi',
    title: 'Free QR Code Generator — SVG & High-Res PNG | Busy Bee',
    description: 'Generate permanent, non-expiring QR codes for URLs, Wi-Fi networks, Email, or Text with custom colors and crisp SVG + 1024px PNG export.',
    headline: 'Permanent QR Code Studio',
    subheadline: 'Direct, non-expiring QR codes for URLs, Wi-Fi, and Email in crisp vector SVG & PNG.',
    keywords: ['qr code generator', 'free svg qr code', 'wifi qr code maker', 'permanent qr code'],
    uniqueIntro: 'Many free QR sites sneak in redirect links that expire after 14 days unless you pay. Busy Bee encodes your exact URL, Wi-Fi credentials, or email directly into a permanent, scannable QR code — exported as infinite-resolution vector SVG or 1024×1024 PNG with zero tracking redirects.',
    workedExample: {
      scenario: 'Create a brand-colored vector SVG QR code for a packaging insert URL',
      inputLabel: 'https://trydemotion.com · Level H error correction',
      outputLabel: 'qr-code.svg (vector) + qr-code-1024.png',
      processingPath: '100% local qrcode encoder (direct payload, zero redirect shortener)',
      settingsSummary: 'Never expires because there is no middleman redirect server.',
    },
    steps: [
      { title: 'Choose QR payload type', detail: 'Pick URL/Text, Wi-Fi Network (SSID + password), or Email.' },
      { title: 'Customize colors & error level', detail: 'Set foreground/background hex colors and error correction (L/M/Q/H).' },
      { title: 'Download SVG or PNG', detail: 'Export print-ready vector SVG or crisp 1024px PNG immediately.' },
    ],
    honestLimits: [
      'Always keep strong contrast (dark foreground on light background) so phone cameras scan reliably.',
      'Very long text payloads increase QR module density; keep URLs concise for small print sizes.',
    ],
    faqs: [
      { q: 'Do Busy Bee QR codes ever expire?', a: 'Never. Your data is encoded directly into the QR matrix with no tracking redirect or subscription.' },
      { q: 'Should I download SVG or PNG for print?', a: 'Download SVG for business cards, posters, and packaging so it stays razor sharp at any physical size.' },
      { q: 'How does the Wi-Fi QR code work?', a: 'It formats standard `WIFI:T:WPA;S:...;P:...;;` credentials so iOS and Android cameras join your network in one tap.' },
    ],
  },

  // ==================== PILLAR D: AUDIO & WRITING STUDIO (4) ====================
  {
    id: 'audio-trimmer',
    category: 'audio',
    name: 'Waveform Audio Trimmer',
    shortName: 'Audio Trimmer',
    chip: 'WAV · Fade',
    title: 'Online Audio Trimmer & Waveform Cutter | Busy Bee',
    description: 'Trim MP3, WAV, M4A, and OGG audio visually on an interactive waveform with smooth fade-in/fade-out and lossless 16-bit WAV export locally.',
    headline: 'Waveform Audio Trimmer',
    subheadline: 'Cut podcasts, voiceovers, and music clips visually with smooth fades and WAV export.',
    keywords: ['audio trimmer', 'cut mp3 online', 'trim wav audio', 'waveform audio cutter'],
    uniqueIntro: 'Drop any MP3, WAV, M4A, or OGG track to render a crisp interactive waveform right inside your browser. Dial in exact start and end timestamps, audition the selected region, apply optional fade-in and fade-out ramps, and export studio-clean 16-bit PCM WAV with zero uploads.',
    workedExample: {
      scenario: 'Trim a 45-second podcast highlight out of a 12-minute MP3 recording with 1s fades',
      inputLabel: 'podcast-ep12.mp3 · 12:04',
      outputLabel: 'podcast-ep12-trim.wav · 0:45 · 16-bit 48kHz stereo WAV',
      processingPath: 'Web Audio API decodeAudioData → sample-accurate slice + fade → PCM WAV',
      settingsSummary: 'Works completely offline with zero audio compression loss on export.',
    },
    steps: [
      { title: 'Drop an audio file', detail: 'Load any MP3, WAV, M4A, or OGG file to render its waveform.' },
      { title: 'Select start & end range', detail: 'Adjust trim handles or timestamps, preview playback, and set optional fades.' },
      { title: 'Export clean WAV', detail: 'Download your trimmed 16-bit PCM WAV audio immediately.' },
    ],
    honestLimits: [
      'Exports uncompressed 16-bit PCM WAV for universal editor compatibility (larger than MP3).',
      'Very long multi-hour recordings decode into memory and require sufficient browser RAM.',
    ],
    faqs: [
      { q: 'Why does Audio Trimmer export WAV instead of re-encoding MP3?', a: '16-bit PCM WAV avoids generational compression loss and drops cleanly into Premiere Pro, After Effects, Logic, and Audacity.' },
      { q: 'Can I preview my cut before exporting?', a: 'Yes, click Play Selection to audition the exact trimmed segment directly in the browser.' },
      { q: 'Can I add smooth fade-in and fade-out?', a: 'Yes, set fade durations from 0 to 5 seconds to prevent abrupt clicks at cut points.' },
    ],
  },
  {
    id: 'audiogram-maker',
    category: 'audio',
    name: 'Animated Audiogram Maker',
    shortName: 'Audiogram Video',
    chip: 'Audio → Video',
    title: 'Animated Audiogram & Waveform Video Maker | Busy Bee',
    description: 'Turn any podcast clip or voiceover into a shareable animated waveform audiogram video (1:1, 9:16, or 16:9) right in your browser.',
    headline: 'Animated Audiogram Video Maker',
    subheadline: 'Turn voice clips and podcasts into animated waveform videos for Reels, X, and LinkedIn.',
    keywords: ['audiogram maker', 'podcast waveform video', 'audio visualizer video', 'audio to social video'],
    uniqueIntro: 'Transform podcast soundbites, voice notes, or music previews into eye-catching animated waveform videos without paying for Headliner or Descript. Add a title, subtitle, optional cover art, pick 1:1, 9:16, or 16:9, and record a smooth real-time WebM video with synchronized audio right inside your tab.',
    workedExample: {
      scenario: 'Create a 20-second 1:1 podcast teaser with animated bars and cover artwork',
      inputLabel: 'clip-20s.mp3 + cover.jpg + episode title',
      outputLabel: 'audiogram-1x1.webm · 1080×1080 animated waveform + audio',
      processingPath: 'Web Audio AnalyserNode + Canvas 2D renderer + MediaRecorder capture',
      settingsSummary: 'Need MP4? Drop the exported WebM straight into Busy Bee Convert Format.',
    },
    steps: [
      { title: 'Load audio & optional cover', detail: 'Drop an audio clip (best under 60s) and optionally add a cover photo.' },
      { title: 'Style waveform & aspect', detail: 'Set title, subtitle, aspect ratio (1:1, 9:16, 16:9), accent color, and theme.' },
      { title: 'Render & download video', detail: 'Click Render Audiogram to capture live animated bars with synced audio.' },
    ],
    honestLimits: [
      'Renders in real time (a 15-second clip takes 15 seconds to record) using browser MediaRecorder.',
      'Exports WebM (VP8/VP9 + Opus); convert to MP4 in one click using Busy Bee’s WebM to MP4 tool if needed.',
    ],
    faqs: [
      { q: 'How long can my audiogram clip be?', a: 'Best for 10 to 60 second social soundbites since recording runs in real time inside the browser.' },
      { q: 'Can I convert the audiogram WebM to MP4 for Instagram?', a: 'Yes — Busy Bee’s built-in WebM to MP4 converter transcodes it locally in seconds.' },
      { q: 'Does the waveform react to the actual audio frequencies?', a: 'Yes, it uses a live Web Audio FFT analyzer so the bars bounce authentically to speech and beats.' },
    ],
  },
  {
    id: 'thread-splitter',
    category: 'audio',
    name: 'X & LinkedIn Thread Splitter',
    shortName: 'Thread Splitter',
    chip: '1/N · 280c',
    title: 'X (Twitter) & Threads Post Splitter Tool | Busy Bee',
    description: 'Split long-form drafts into clean, numbered X (280 chars), Threads (500 chars), or Bluesky (300 chars) posts with one-click copy per tweet.',
    headline: 'X, Threads & Bluesky Splitter',
    subheadline: 'Turn long essays into numbered, limit-safe social threads with live character gauges.',
    keywords: ['twitter thread splitter', 'x thread maker', 'threads post splitter', 'bluesky thread formatter'],
    uniqueIntro: 'Write naturally in one flow without counting characters. Busy Bee splits your draft cleanly at sentence and paragraph boundaries (never mid-word), appends optional `1/N` numbering, highlights any over-limit post, and gives every post a one-click Copy button.',
    workedExample: {
      scenario: 'Split a 1,450-character launch story into 6 crisp X posts numbered 1/6 through 6/6',
      inputLabel: '1,450-character draft · X (280 char) preset',
      outputLabel: '6 balanced posts · 100% under 280 chars · one-click copy',
      processingPath: 'Pure client-side sentence-aware greedy splitter',
      settingsSummary: 'Supports manual `---` split markers whenever you want exact slide breaks.',
    },
    steps: [
      { title: 'Paste your long draft', detail: 'Write or paste your thread draft — optionally insert `---` for forced breaks.' },
      { title: 'Pick platform & numbering', detail: 'Select X (280), Bluesky (300), Threads (500), or LinkedIn (3000) and toggle 1/N tags.' },
      { title: 'Copy posts sequentially', detail: 'Click Copy on each numbered card (with checked progress state) or copy all.' },
    ],
    honestLimits: [
      'Uses standard character counting; X counts all URLs as 23 characters via t.co shortening.',
      'Does not auto-post to social APIs — keeping your account credentials 100% private.',
    ],
    faqs: [
      { q: 'Can I force a break at a specific paragraph?', a: 'Yes! Put `---` on its own line anywhere in your draft to start a brand-new post right there.' },
      { q: 'Does the character limit account for the "1/6" counter?', a: 'Yes, Busy Bee reserves room for the numbering suffix so your final post never overflows the limit.' },
      { q: 'Are my unpublished drafts sent to any server?', a: 'No. Everything stays inside your browser tab.' },
    ],
  },
  {
    id: 'markdown-to-pdf',
    category: 'audio',
    name: 'Markdown to Clean PDF & HTML',
    shortName: 'Markdown → PDF',
    chip: 'MD → PDF/HTML',
    title: 'Markdown to PDF & HTML Converter — Local | Busy Bee',
    description: 'Write or paste Markdown with live formatted preview, word count, and one-click export to clean vector PDF or standalone HTML locally.',
    headline: 'Markdown to PDF & HTML Studio',
    subheadline: 'Live Markdown preview with instant vector PDF and clean standalone HTML export.',
    keywords: ['markdown to pdf', 'md to pdf online', 'markdown to html', 'readme to pdf converter'],
    uniqueIntro: 'Turn README files, study notes, technical specs, or blog drafts written in Markdown into clean, well-typeset PDF documents or standalone HTML pages — complete with headings, bullet lists, code blocks, quotes, and word/reading-time metrics.',
    workedExample: {
      scenario: 'Convert a 1,200-word technical RFC in Markdown into a clean shareable PDF',
      inputLabel: 'architecture-rfc.md · 1,200 words',
      outputLabel: 'architecture-rfc.pdf · multi-page vector A4 PDF',
      processingPath: 'Pure local Markdown parser + pdf-lib multi-page vector layout',
      settingsSummary: 'Also exports a clean single-file `.html` document with embedded typography.',
    },
    steps: [
      { title: 'Paste or drop Markdown', detail: 'Type directly or drop any `.md` / `.txt` file into the editor.' },
      { title: 'Check live preview', detail: 'Review rendered headings, lists, code blocks, word count, and reading time.' },
      { title: 'Export PDF or HTML', detail: 'Download a clean vector PDF or standalone HTML file in one click.' },
    ],
    honestLimits: [
      'PDF vector export supports headings, paragraphs, bullets, numbered lists, quotes, and code blocks cleanly; complex HTML tables render best in HTML export.',
      'Does not fetch external remote images referenced by URL.',
    ],
    faqs: [
      { q: 'Can I drop a `.md` file directly from my computer?', a: 'Yes, drag any `.md` or `.txt` file onto the editor to load it immediately.' },
      { q: 'Does Markdown to PDF support multi-page documents?', a: 'Yes, content automatically flows across as many A4 pages as needed with clean margins and page numbers.' },
      { q: 'Can I also export clean HTML?', a: 'Yes, click "Download HTML" to export a self-contained styled webpage.' },
    ],
  },

  // ==================== PILLAR E: DATA & DEV UTILITIES (10) ====================
  {
    id: 'json-formatter',
    category: 'dev',
    name: 'JSON Formatter & TypeScript Gen',
    shortName: 'JSON Studio',
    chip: 'Format · TS',
    title: 'JSON Formatter, Validator & TS Generator | Busy Bee',
    description: 'Format, validate, minify, sort keys, and generate TypeScript interfaces from any JSON payload instantaneously 100% offline in your browser.',
    headline: 'JSON Formatter, Validator & TS Generator',
    subheadline: 'Beautify, minify, sort keys, pinpoint syntax errors, and generate TypeScript types offline.',
    keywords: ['json formatter', 'json validator', 'json minify', 'json to typescript'],
    uniqueIntro: 'Paste API responses, config files, or logs to pretty-print with 2 or 4 spaces, minify for payloads, recursively sort keys for clean diffs, or instantaneously generate ready-to-paste TypeScript `interface` definitions — 100% offline so proprietary API payloads never touch a server.',
    workedExample: {
      scenario: 'Pretty-print a minified 45 KB webhook payload and generate its TypeScript interface',
      inputLabel: 'Minified JSON · 1 line · 45 KB',
      outputLabel: 'Formatted JSON + TypeScript interface · < 5ms local',
      processingPath: 'Native V8 JSON.parse + recursive TS type inference',
      settingsSummary: 'Shows exact parse error position when JSON is malformed.',
    },
    steps: [
      { title: 'Paste or drop JSON', detail: 'Paste raw JSON or drop a `.json` file into the editor.' },
      { title: 'Format, minify, or convert', detail: 'Click Format (2/4 spaces), Minify, Sort Keys, or Generate TypeScript.' },
      { title: 'Copy or download', detail: 'Copy output in one click or download as `.json` / `.ts`.' },
    ],
    honestLimits: [
      'Strict JSON syntax is enforced (no trailing commas or single-quoted keys).',
      'Very large 50+ MB JSON dumps may slow syntax textarea rendering in the browser.',
    ],
    faqs: [
      { q: 'Is it safe to paste production API keys or payloads here?', a: 'Yes. Busy Bee enforces zero network uploads (`connect-src \'self\'`) so pasted JSON never leaves your tab.' },
      { q: 'Can it generate TypeScript interfaces from nested JSON?', a: 'Yes, click "To TypeScript" to infer nested object interfaces and array types automatically.' },
      { q: 'What does Sort Keys do?', a: 'It recursively sorts object properties alphabetically so two JSON objects are easy to diff.' },
    ],
  },
  {
    id: 'csv-json-converter',
    category: 'dev',
    name: 'CSV ↔ JSON & Markdown Table',
    shortName: 'CSV ↔ JSON',
    chip: 'CSV · JSON · MD',
    title: 'CSV to JSON & JSON to CSV Converter Local | Busy Bee',
    description: 'Convert CSV to JSON, JSON arrays to CSV, or generate clean Markdown tables instantaneously in your browser with proper quoted-field parsing.',
    headline: 'CSV ↔ JSON & Markdown Table Converter',
    subheadline: 'Bidirectional RFC-4180 CSV/JSON conversion plus instant Markdown table export.',
    keywords: ['csv to json', 'json to csv', 'csv to markdown table', 'convert spreadsheet csv'],
    uniqueIntro: 'Convert exported spreadsheets into clean JSON arrays, turn API JSON arrays into Excel-ready CSV files, or generate aligned Markdown tables for GitHub READMEs — using a proper RFC-4180 parser that handles quoted commas and multiline cells cleanly.',
    workedExample: {
      scenario: 'Convert a 250-row SaaS pricing JSON array into an Excel-ready CSV file',
      inputLabel: 'pricing-tiers.json · 250 objects',
      outputLabel: 'pricing-tiers.csv · properly escaped headers & rows',
      processingPath: 'Pure TypeScript RFC-4180 CSV parser & serializer',
      settingsSummary: 'Auto-detects commas, semicolons, or tabs when parsing CSV/TSV.',
    },
    steps: [
      { title: 'Choose direction & load data', detail: 'Select CSV → JSON, JSON → CSV, or CSV → Markdown Table and paste or drop a file.' },
      { title: 'Inspect row/column preview', detail: 'Verify parsed row count, headers, and formatted output.' },
      { title: 'Copy or download file', detail: 'Copy to clipboard or save as `.json`, `.csv`, or `.md`.' },
    ],
    honestLimits: [
      'JSON → CSV expects an array of flat objects (nested objects are JSON-stringified inside cells).',
      'Best suited for files up to ~20 MB in browser memory.',
    ],
    faqs: [
      { q: 'Does the CSV parser handle commas inside quoted strings?', a: 'Yes, it follows RFC-4180 quoting rules so values like `"Kanpur, India"` stay intact in one column.' },
      { q: 'Can I paste tab-separated (TSV) data copied from Excel or Google Sheets?', a: 'Yes, tab delimiters are supported cleanly.' },
      { q: 'Can it convert CSV directly to a GitHub Markdown table?', a: 'Yes, click "CSV → Markdown" to generate a pipe-formatted table ready for docs or PRs.' },
    ],
  },
  {
    id: 'csv-cleaner',
    category: 'dev',
    name: 'CSV Cleaner & Deduplicator',
    shortName: 'CSV Cleaner',
    chip: 'Dedupe · Trim',
    title: 'CSV Cleaner, Deduplicator & Column Filter | Busy Bee',
    description: 'Clean messy CSV files locally: deduplicate rows, trim whitespace, drop empty rows, filter out unwanted columns, and export clean CSV.',
    headline: 'CSV Cleaner & Deduplicator',
    subheadline: 'Deduplicate rows, trim whitespace, strip blank lines, and filter columns offline.',
    keywords: ['csv cleaner', 'remove duplicate rows csv', 'clean spreadsheet csv', 'csv column filter'],
    uniqueIntro: 'Fix messy CRM exports, scraped lead lists, and student datasets without opening heavy spreadsheet software. Drop a CSV to trim stray spaces, remove empty rows, deduplicate exact or key-column rows, uncheck columns you do not need, and export a spotless CSV locally.',
    workedExample: {
      scenario: 'Deduplicate 1,200 CRM contacts by email column and strip 3 empty columns',
      inputLabel: 'leads-raw.csv · 1,200 rows · 11 columns',
      outputLabel: 'leads-clean.csv · 942 unique rows · 8 columns (-258 dupes)',
      processingPath: 'Pure local TypeScript streaming row processor',
      settingsSummary: 'Live stats show exact rows removed and columns kept before download.',
    },
    steps: [
      { title: 'Drop or paste your CSV', detail: 'Load any CSV file to inspect its columns and row count.' },
      { title: 'Toggle cleanup rules', detail: 'Enable trim whitespace, drop empty rows, deduplicate (all columns or specific key), and select columns to keep.' },
      { title: 'Export cleaned CSV', detail: 'Preview the cleaned table and download your ready CSV file.' },
    ],
    honestLimits: [
      'Deduplication keeps the first occurrence of each matching row.',
      'Files over ~25 MB may take a few seconds depending on browser memory.',
    ],
    faqs: [
      { q: 'Can I deduplicate rows based on just one column like Email?', a: 'Yes, choose any specific column in the "Deduplicate by" dropdown to remove duplicate entries on that key.' },
      { q: 'Are my customer email lists ever uploaded?', a: 'Never. All CSV cleaning runs 100% locally in your browser.' },
      { q: 'Does it preserve my original column order?', a: 'Yes, checked columns remain in their exact original sequence.' },
    ],
  },
  {
    id: 'text-diff-checker',
    category: 'dev',
    name: 'Text & Code Diff Checker',
    shortName: 'Diff Checker',
    chip: '+Add · -Del',
    title: 'Online Text & Code Diff Checker — Local | Busy Bee',
    description: 'Compare two text drafts, configs, or code snippets side-by-side locally with instant added/removed line highlights and change counts.',
    headline: 'Text & Code Diff Checker',
    subheadline: 'Spot every added, removed, and unchanged line between two versions instantaneously.',
    keywords: ['diff checker', 'compare two texts', 'code diff online', 'text comparison tool'],
    uniqueIntro: 'Compare contract revisions, `.env` configs, JSON payloads, or source files locally without pasting sensitive text into public diff sites. Uses an exact Longest Common Subsequence (LCS) line diff with optional ignore-whitespace and ignore-case toggles.',
    workedExample: {
      scenario: 'Compare two versions of a production Nginx config before deployment',
      inputLabel: 'Original (84 lines) vs. Modified (87 lines)',
      outputLabel: '+5 added · -2 removed · 82 unchanged lines highlighted',
      processingPath: 'Local Myers/LCS line diff algorithm',
      settingsSummary: 'Instant recalculation as you edit either pane.',
    },
    steps: [
      { title: 'Paste Original & Modified', detail: 'Drop or paste version A on the left and version B on the right.' },
      { title: 'Toggle diff options', detail: 'Optionally ignore leading/trailing whitespace or letter casing.' },
      { title: 'Inspect changes', detail: 'Scan green additions and red deletions with line numbers and summary counts.' },
    ],
    honestLimits: [
      'Uses line-level diffing; for huge 10,000+ line files, diffing may take a second.',
      'Binary files are not supported — text and code only.',
    ],
    faqs: [
      { q: 'Is it safe to diff private contracts or `.env` files here?', a: 'Yes. Comparison runs completely offline inside your browser tab.' },
      { q: 'Can I ignore indentation or trailing space changes?', a: 'Yes, enable the "Ignore whitespace" toggle to focus purely on content changes.' },
      { q: 'Does it show line numbers for both original and modified text?', a: 'Yes, each diff row displays left/right line numbers and `+` / `-` markers.' },
    ],
  },
  {
    id: 'regex-tester',
    category: 'dev',
    name: 'Live RegEx Tester',
    shortName: 'RegEx Tester',
    chip: '/pattern/g',
    title: 'Live RegEx Tester & Match Debugger — Local | Busy Bee',
    description: 'Test JavaScript regular expressions live with inline match highlighting, capture group inspection, flag toggles, and common pattern presets.',
    headline: 'Live RegEx Tester & Debugger',
    subheadline: 'Test patterns with instant match highlights, capture groups, and ready-made presets.',
    keywords: ['regex tester', 'regular expression debugger', 'javascript regex online', 'regex match highlighter'],
    uniqueIntro: 'Write and debug regular expressions with zero friction. Toggle `g`, `i`, `m`, and `s` flags, see every matched substring highlighted live inside your sample text, inspect numbered capture groups, and jump-start from battle-tested presets (Email, URL, ISO Date, IPv4, Hex Color, Semantic Version).',
    workedExample: {
      scenario: 'Extract all ISO dates and version numbers from a release changelog',
      inputLabel: 'Pattern: /(\\d{4}-\\d{2}-\\d{2})/g on 40-line changelog',
      outputLabel: '12 matches highlighted + capture group table',
      processingPath: 'Native browser RegExp engine with infinite-loop zero-width guard',
      settingsSummary: 'Safely prevents browser freezes on zero-length matches.',
    },
    steps: [
      { title: 'Enter pattern or pick a preset', detail: 'Type your RegEx pattern or click a preset like Email, URL, or Date.' },
      { title: 'Toggle flags & paste test text', detail: 'Enable g/i/m/s flags and paste your sample strings.' },
      { title: 'Inspect matches & groups', detail: 'Review highlighted inline matches and extracted capture groups.' },
    ],
    honestLimits: [
      'Uses JavaScript (ECMAScript) RegExp syntax; PCRE-only features like possessive quantifiers are not supported.',
      'Avoid nested catastrophic backtracking patterns on huge text blocks.',
    ],
    faqs: [
      { q: 'Which RegEx flavor does this tester use?', a: 'It uses your browser’s native ECMAScript (JavaScript) RegExp engine, including lookbehinds and named capture groups.' },
      { q: 'Can I see capture groups for each match?', a: 'Yes, every match lists its full text, character index, and all captured groups.' },
      { q: 'Are common patterns built in?', a: 'Yes — one-click presets cover Email, URL, ISO Date, IPv4, Hex Color, and SemVer.' },
    ],
  },
  {
    id: 'jwt-decoder',
    category: 'dev',
    name: 'Offline JWT Decoder',
    shortName: 'JWT Decoder',
    chip: 'Header · Payload',
    title: 'Offline JWT Decoder & Expiry Inspector | Busy Bee',
    description: 'Decode JSON Web Tokens (JWT) header and payload locally in your browser with automatic expiration status, issued-at timestamps, and zero leaks.',
    headline: 'Offline JWT Token Decoder',
    subheadline: 'Inspect JWT headers, claims, and exact expiration status without leaking tokens online.',
    keywords: ['jwt decoder', 'decode jwt offline', 'jwt inspector', 'json web token parser'],
    uniqueIntro: 'Never paste production authentication tokens into random cloud websites. Busy Bee decodes Base64URL JWT headers and payloads strictly inside your browser tab, converts Unix `exp` / `iat` / `nbf` claims into readable local timestamps, and immediately flags whether the token is active or expired.',
    workedExample: {
      scenario: 'Debug an expired OAuth access token’s scopes and `exp` timestamp',
      inputLabel: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      outputLabel: 'Decoded Header + Payload JSON + "Expired 2h 14m ago" badge',
      processingPath: 'Local Base64URL UTF-8 decoder (zero network calls)',
      settingsSummary: 'Decoding inspects claims only; cryptographic signature verification requires your server secret/JWKS.',
    },
    steps: [
      { title: 'Paste a JWT string', detail: 'Paste any `header.payload.signature` token (or load a sample token).' },
      { title: 'Inspect Header & Payload', detail: 'Read formatted JSON claims plus human-readable `exp` and `iat` dates.' },
      { title: 'Copy decoded JSON', detail: 'Copy the decoded header or payload with one click.' },
    ],
    honestLimits: [
      'Decodes unencrypted JWS tokens only; encrypted JWE tokens cannot be read without the decryption key.',
      'Does not verify cryptographic signatures against remote JWKS endpoints.',
    ],
    faqs: [
      { q: 'Why should I decode JWTs offline?', a: 'JWTs often contain user IDs, emails, and active session credentials — decoding locally guarantees they are never logged by a third-party server.' },
      { q: 'Does decoding a JWT verify that it is authentic?', a: 'No. Anyone can Base64-decode a JWT payload; signature verification must always happen on your backend with your secret or public key.' },
      { q: 'Does it automatically check if the token is expired?', a: 'Yes, if an `exp` claim is present, Busy Bee calculates whether the token is still valid or expired.' },
    ],
  },
  {
    id: 'base64-url-encoder',
    category: 'dev',
    name: 'Base64 & URL Encoder',
    shortName: 'Base64 / URL',
    chip: 'Text · Data URI',
    title: 'Base64 & URL Encoder / Decoder — Local | Busy Bee',
    description: 'Encode or decode UTF-8 text, URLs, and image/file Data URIs in Base64 instantaneously inside your browser with zero uploads.',
    headline: 'Base64 & URL Encoder / Decoder',
    subheadline: 'Convert UTF-8 text, query strings, and local files to/from Base64 & Data URIs.',
    keywords: ['base64 encode', 'base64 decode', 'url encoder', 'image to base64 data uri'],
    uniqueIntro: 'Switch cleanly between UTF-8 Base64 encoding/decoding, URL component encoding/decoding, and drag-and-drop File/Image → Data URI generation (`data:image/png;base64,...`) — all handled locally with proper Unicode support.',
    workedExample: {
      scenario: 'Convert a 4 KB SVG icon into a ready-to-paste CSS `data:image/svg+xml;base64,...` URI',
      inputLabel: 'icon.svg · 4.1 KB',
      outputLabel: 'data:image/svg+xml;base64,... · copied in 1 click',
      processingPath: 'Browser TextEncoder / FileReader API',
      settingsSummary: 'Full Unicode/emoji safe (unlike naive `btoa()`).',
    },
    steps: [
      { title: 'Choose mode', detail: 'Select Base64 Text, URL Encode/Decode, or File → Data URI.' },
      { title: 'Paste text or drop a file', detail: 'Input updates instantaneously as you type or drop a file.' },
      { title: 'Copy result', detail: 'Copy encoded or decoded output with one click.' },
    ],
    honestLimits: [
      'Base64 expands binary file size by ~33%; only inline small icons/assets as Data URIs.',
      'Invalid Base64 padding displays an inline validation error.',
    ],
    faqs: [
      { q: 'Does Base64 encoding support emojis and non-English UTF-8 text?', a: 'Yes. Busy Bee encodes via `TextEncoder` UTF-8 bytes so emojis, Hindi, Japanese, and accented text never throw errors.' },
      { q: 'Can I convert a PNG or SVG directly into a CSS Data URI?', a: 'Yes, switch to "File → Data URI" and drop your file.' },
      { q: 'Is Base64 encryption?', a: 'No — Base64 is a reversible text encoding format, not security encryption.' },
    ],
  },
  {
    id: 'hash-uuid-generator',
    category: 'dev',
    name: 'SHA Hash & UUID Generator',
    shortName: 'Hash & UUID',
    chip: 'SHA-256 · UUID',
    title: 'SHA-256 File Hasher & Bulk UUID Generator | Busy Bee',
    description: 'Compute SHA-1, SHA-256, and SHA-512 checksums for text or local files using Web Crypto API, plus generate bulk UUID v4 and secure passwords.',
    headline: 'SHA Checksum Hasher & UUID Studio',
    subheadline: 'Verify SHA-256/512 file checksums locally and generate bulk cryptographic UUIDs & passwords.',
    keywords: ['sha256 hash generator', 'file checksum verifier', 'uuid v4 generator', 'secure password generator'],
    uniqueIntro: 'Verify downloaded software checksums (SHA-1, SHA-256, SHA-512) directly on local files using your browser’s hardware-backed Web Crypto API, or generate batches of cryptographically secure UUID v4 identifiers and random passwords — completely offline.',
    workedExample: {
      scenario: 'Verify the SHA-256 checksum of a 120 MB installer file locally',
      inputLabel: 'installer.dmg · 120 MB',
      outputLabel: '64-hex-char SHA-256 digest + instant checksum match check',
      processingPath: 'Native Web Crypto API (`crypto.subtle.digest` & `crypto.randomUUID`)',
      settingsSummary: 'Paste an expected checksum to see a green Match / red Mismatch badge.',
    },
    steps: [
      { title: 'Hash text/file or pick UUIDs', detail: 'Drop a file or type text for SHA-1/256/512, or open the Bulk UUID / Password tab.' },
      { title: 'Compare expected checksum', detail: 'Optionally paste a published SHA-256 string to verify an exact match.' },
      { title: 'Copy digests or IDs', detail: 'Copy any hash, UUID batch, or generated password in one click.' },
    ],
    honestLimits: [
      'Uses Web Crypto API (SHA-1, SHA-256, SHA-512); legacy MD5 is intentionally omitted in favor of modern SHA digests.',
      'Files over 500 MB may take a few seconds to read into ArrayBuffer.',
    ],
    faqs: [
      { q: 'Are generated UUIDs and passwords cryptographically secure?', a: 'Yes, they use `crypto.randomUUID()` and `crypto.getRandomValues()` backed by your operating system’s CSPRNG.' },
      { q: 'Can I verify a downloaded file’s SHA-256 without using Terminal?', a: 'Yes — drop the file, paste the expected SHA-256 checksum, and Busy Bee checks for an exact match locally.' },
      { q: 'Are hashed files uploaded anywhere?', a: 'No. Hashing happens locally in browser memory.' },
    ],
  },
  {
    id: 'yaml-json-converter',
    category: 'dev',
    name: 'YAML ↔ JSON Converter',
    shortName: 'YAML ↔ JSON',
    chip: 'YAML · JSON',
    title: 'YAML to JSON & JSON to YAML Converter | Busy Bee',
    description: 'Convert Kubernetes, GitHub Actions, and Docker Compose YAML files to JSON (or JSON to clean YAML) instantaneously and offline.',
    headline: 'YAML ↔ JSON Converter',
    subheadline: 'Convert DevOps configs between clean YAML and formatted JSON 100% offline.',
    keywords: ['yaml to json', 'json to yaml', 'kubernetes yaml converter', 'github actions yaml to json'],
    uniqueIntro: 'Convert CI/CD workflows, Docker Compose stacks, and OpenAPI configs between clean indented YAML and formatted JSON without exposing internal infrastructure files to cloud converters.',
    workedExample: {
      scenario: 'Convert a 60-line GitHub Actions workflow YAML to JSON for schema validation',
      inputLabel: 'ci-deploy.yml · 60 lines',
      outputLabel: 'ci-deploy.json · formatted 2-space JSON',
      processingPath: 'Pure local TypeScript YAML ↔ JSON parser & serializer',
      settingsSummary: 'Handles nested objects, arrays, booleans, numbers, nulls, and quoted strings.',
    },
    steps: [
      { title: 'Pick YAML → JSON or JSON → YAML', detail: 'Choose your conversion direction and paste or drop a config file.' },
      { title: 'Verify clean output', detail: 'Inspect formatted output with instant syntax validation.' },
      { title: 'Copy or download', detail: 'Copy to clipboard or save as `.json` or `.yaml`.' },
    ],
    honestLimits: [
      'Supports JSON-compatible YAML mappings, sequences, scalars, inline arrays, and bounded alias expansion. Excessive alias expansion and invalid YAML are rejected.',
      'Comments in YAML are stripped when converting to JSON since JSON does not support comments.',
    ],
    faqs: [
      { q: 'Can I convert Docker Compose or GitHub Actions YAML to JSON?', a: 'Yes, standard nested mappings, lists, booleans, and quoted strings convert cleanly.' },
      { q: 'Does JSON to YAML produce readable 2-space indentation?', a: 'Yes, output uses clean 2-space YAML formatting without unnecessary quotes.' },
      { q: 'Are my DevOps config files sent to any server?', a: 'Never. Conversion runs completely offline inside your browser.' },
    ],
  },
  {
    id: 'cron-explainer',
    category: 'dev',
    name: 'Cron Expression Builder & Explainer',
    shortName: 'Cron Builder',
    chip: '*/5 * * * *',
    title: 'Cron Expression Explainer & Next Runs | Busy Bee',
    description: 'Translate any 5-field cron schedule into plain English, build schedules visually with presets, and preview the next 5 exact run timestamps locally.',
    headline: 'Cron Expression Builder & Explainer',
    subheadline: 'Decode cryptic cron schedules into plain English and verify the next 5 run times.',
    keywords: ['cron expression explainer', 'crontab generator', 'cron schedule tester', 'next cron run times'],
    uniqueIntro: 'Stop guessing whether `0 9 * * 1-5` runs on weekdays or weekends. Type or build any standard 5-field cron expression (`minute hour day month weekday`), read an instant plain-English explanation, and verify the exact next 5 upcoming execution timestamps in your local timezone.',
    workedExample: {
      scenario: 'Verify a GitHub Actions backup schedule `30 2 * * 1,4`',
      inputLabel: '30 2 * * 1,4',
      outputLabel: '"At 02:30 on Monday and Thursday" + next 5 exact dates',
      processingPath: 'Pure local 5-field cron parser & forward date iterator',
      settingsSummary: 'Includes one-click presets for common daily, hourly, weekly, and monthly jobs.',
    },
    steps: [
      { title: 'Type a cron or pick a preset', detail: 'Enter a 5-field cron expression or click a common schedule preset.' },
      { title: 'Read plain-English summary', detail: 'Confirm the human-readable schedule and individual field breakdown.' },
      { title: 'Check next 5 run timestamps', detail: 'Verify the exact upcoming dates and copy the final cron string.' },
    ],
    honestLimits: [
      'Evaluates standard 5-field UNIX/GitHub Actions/Cloudflare cron expressions (minute through day-of-week); 6-field seconds-precision Quartz crons are not used.',
      'Next run times are displayed in your browser’s local timezone (note that GitHub Actions and Cloudflare Workers run in UTC).',
    ],
    faqs: [
      { q: 'What are the 5 fields in a standard cron expression?', a: 'From left to right: Minute (0–59), Hour (0–23), Day of Month (1–31), Month (1–12), and Day of Week (0–6, where 0 is Sunday).' },
      { q: 'Does it support step values like `*/15` and ranges like `1-5`?', a: 'Yes, wildcards (`*`), steps (`*/n`), lists (`1,3,5`), and ranges (`1-5`) are all evaluated.' },
      { q: 'What timezone are the next 5 run times shown in?', a: 'They are calculated in your local browser timezone; remember to convert to UTC when pasting into GitHub Actions or Cloudflare Workers.' },
    ],
  },
];

export const SUITE_TOOLS: SuiteToolEntry[] = SEEDS.map(hydrateTool);

export function getSuiteTool(category: SuiteCategoryId, slug: string): SuiteToolEntry | undefined {
  return SUITE_TOOLS.find((t) => t.category === category && t.slug === slug);
}

export function getSuiteToolsByCategory(category: SuiteCategoryId): SuiteToolEntry[] {
  return SUITE_TOOLS.filter((t) => t.category === category);
}

export function getSuiteCategoryMeta(category: SuiteCategoryId): SuiteCategoryMeta {
  return SUITE_CATEGORIES.find((c) => c.id === category) ?? SUITE_CATEGORIES[0]!;
}
