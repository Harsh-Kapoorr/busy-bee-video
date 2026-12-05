import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const DIST_DIR = join(process.cwd(), 'dist');
const SITE_BASE = 'https://trydemotion.com/busybee-video';

const PILLARS = [
  {
    name: 'Video & Audio (32 tools)',
    url: `${SITE_BASE}/video/`,
    tools: [
      ['Compress Video (Exact MB)', '/compress-video/'],
      ['Trim & Cut Video', '/trim-video/'],
      ['Convert Format (MOV/MKV/WebM/MP4)', '/convert-video/'],
      ['Crop & Reframe 9:16 Reels', '/resize-crop-video/'],
      ['Blur Faces & Privacy Mask', '/blur-video/'],
      ['Video to GIF89a', '/video-to-gif/'],
      ['Waveform Audio Trimmer', '/audio/audio-trimmer/'],
      ['Animated Audiogram Video', '/audio/audiogram-maker/'],
    ],
  },
  {
    name: 'PDF & Documents (12 tools)',
    url: `${SITE_BASE}/pdf/`,
    tools: [
      ['Merge PDF', '/pdf/merge-pdf/'],
      ['Split & Extract PDF', '/pdf/split-pdf/'],
      ['Compress PDF', '/pdf/compress-pdf/'],
      ['PDF to PNG / JPG', '/pdf/pdf-to-image/'],
      ['Images to PDF', '/pdf/images-to-pdf/'],
      ['Organize / Rotate PDF Pages', '/pdf/reorder-rotate-pdf/'],
      ['Watermark PDF', '/pdf/watermark-pdf/'],
      ['Sign PDF', '/pdf/sign-pdf/'],
      ['Extract PDF Text', '/pdf/extract-pdf-text/'],
      ['Strip PDF Metadata', '/pdf/strip-pdf-metadata/'],
      ['Markdown to PDF & HTML', '/audio/markdown-to-pdf/'],
      ['X & LinkedIn Thread Splitter', '/audio/thread-splitter/'],
    ],
  },
  {
    name: 'Images & Design (15 tools)',
    url: `${SITE_BASE}/image/`,
    tools: [
      ['Bulk Image Compressor (Target KB)', '/image/compress-image/'],
      ['Universal Image Converter', '/image/convert-image/'],
      ['Resize & Social Crop', '/image/resize-crop-image/'],
      ['Screenshot Mockup Studio', '/image/screenshot-studio/'],
      ['Carousel & 2x2 Grid Slicer', '/image/grid-slicer/'],
      ['Strip EXIF & GPS', '/image/strip-image-exif/'],
      ['Batch Image Watermark', '/image/image-watermark/'],
      ['Color Palette Extractor', '/image/color-palette-extractor/'],
      ['Favicon & PWA Icon Pack', '/image/favicon-generator/'],
      ['Blur & Redact Image', '/image/blur-redact-image/'],
      ['Tier List Maker', '/graphics/tier-list-maker/'],
      ['2x2 Quadrant Maker', '/graphics/quadrant-maker/'],
      ['Viral Carousel & Stat Cards', '/graphics/viral-post-studio/'],
      ['YouTube Thumbnail Previewer', '/graphics/youtube-thumbnail-preview/'],
      ['Permanent QR Code Studio', '/graphics/qr-code-generator/'],
    ],
  },
  {
    name: 'Finance & Business (9 tools)',
    url: `${SITE_BASE}/finance/`,
    tools: [
      ['Compound Interest & SIP Calculator', '/finance/compound-interest-calculator/'],
      ['Loan & Mortgage EMI Calculator', '/finance/loan-emi-calculator/'],
      ['Freelance Hourly & Retainer Rate', '/finance/freelance-rate-calculator/'],
      ['Profit Margin & Markup Calculator', '/finance/profit-margin-markup-calculator/'],
      ['Salary & Take-Home Pay Estimator', '/finance/salary-tax-takehome-calculator/'],
      ['GST / VAT Reverse Tax Calculator', '/finance/gst-vat-tax-calculator/'],
      ['Vector Invoice PDF Generator', '/graphics/invoice-pdf-generator/'],
      ['Creator Media Kit PDF Builder', '/graphics/media-kit-builder/'],
      ['Client Proposal PDF Builder', '/graphics/proposal-pdf-generator/'],
    ],
  },
  {
    name: 'Developer & Data (10 tools)',
    url: `${SITE_BASE}/dev/`,
    tools: [
      ['JSON Formatter & TypeScript Gen', '/dev/json-formatter/'],
      ['CSV <-> JSON & Markdown Table', '/dev/csv-json-converter/'],
      ['CSV Cleaner & Deduplicator', '/dev/csv-cleaner/'],
      ['Text & Code Diff Checker', '/dev/text-diff-checker/'],
      ['Live RegEx Tester', '/dev/regex-tester/'],
      ['Offline JWT Decoder', '/dev/jwt-decoder/'],
      ['Base64 & URL Encoder', '/dev/base64-url-encoder/'],
      ['SHA-256 Hash & UUID v4 Generator', '/dev/hash-uuid-generator/'],
      ['YAML <-> JSON Converter', '/dev/yaml-json-converter/'],
      ['Cron Expression Explainer', '/dev/cron-explainer/'],
    ],
  },
];

async function main() {
  const llmsLines = [
    '# Busy Bee — 78 Free Local Browser Tools & Agentic MCP Suite',
    '',
    '> 100% client-side, zero uploads, zero accounts, works offline, $0/month static infrastructure.',
    `> Hub: ${SITE_BASE}/`,
    `> Agent Docs & Live WebMCP Tester: ${SITE_BASE}/agents/`,
    `> Machine-Readable Tool Manifest: ${SITE_BASE}/agent-tools.json`,
    '',
    '## Agentic Access (WebMCP + Local MCP Server)',
    '- Browser Agents: `window.busyBee.invoke(toolName, params)` and WebMCP (`navigator.modelContext.registerTool`) are active on every Busy Bee page.',
    '- Local CLI / IDE Agents (Claude Desktop, Cursor, Windsurf, Gemini CLI): Run `node mcp/busybee-mcp.mjs --allow-dir ~/Downloads` over stdio.',
    '- Security: Read-only math/dev tools execute instantaneously with 0 bytes uploaded. File operations are strictly sandboxed to `--allow-dir`.',
    '',
  ];

  for (const pillar of PILLARS) {
    llmsLines.push(`## ${pillar.name}`);
    llmsLines.push(`Hub: ${pillar.url}`);
    for (const [label, path] of pillar.tools) {
      llmsLines.push(`- [${label}](${SITE_BASE}${path})`);
    }
    llmsLines.push('');
  }

  const manifest = {
    schemaVersion: '1.0.0',
    name: 'Busy Bee Local Browser Suite',
    hubUrl: `${SITE_BASE}/`,
    agentsDocUrl: `${SITE_BASE}/agents/`,
    privacy: {
      uploads: false,
      accountsRequired: false,
      offlineCapable: true,
      cspConnectSrc: 'self',
    },
    browserBridge: {
      globalObject: 'window.busyBee',
      webMcp: 'navigator.modelContext',
    },
    localMcp: {
      transport: 'stdio',
      command: 'node mcp/busybee-mcp.mjs --allow-dir ~/Downloads',
    },
    pillars: PILLARS.map((p) => ({
      name: p.name,
      hubUrl: p.url,
      tools: p.tools.map(([name, path]) => ({ name, url: `${SITE_BASE}${path}` })),
    })),
  };

  await writeFile(join(DIST_DIR, 'llms.txt'), llmsLines.join('\n'), 'utf8');
  await writeFile(join(DIST_DIR, 'agent-tools.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log('Generated dist/llms.txt and dist/agent-tools.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
