# Busy Bee — Free Browser Tools Directory

Busy Bee is a browser-based directory of 78 tools for files, creative work, writing, data, and business powered by **Astro (pure static)**, **React 19**, **Tailwind CSS v4**, **Mediabunny (WebCodecs)**, **WebGPU/WebGL2/OffscreenCanvas**, and **OPFS streaming**.

- **Literal $0/month infrastructure**: Assets-only Cloudflare Workers Static Assets (`wrangler.jsonc` has no `main` Worker script → unlimited free static requests).
- **Local processing and restricted networking**: Strict `Content-Security-Policy` (`connect-src 'self'`) via `public/_headers`, zero external CDNs/analytics/fonts, and a privacy inspector that reports observed resources without claiming to measure request bodies.
- **Works 100% offline**: Service Worker PWA (`public/sw.js`) caches the app shell, fonts, and engine chunks for true Airplane-Mode processing.
- **12 Studio Tools + 52 Programmatic SEO Landing Pages**: Smart Compressor (BPP auto-scaler + 3s Before/After split preview), Lossless Trimmer, Format Converter (instant remux + lazy self-hosted FFmpeg fallback for AVI/WMV/FLV), iPhone HDR Fixer, Audio Extractor (Copy/MP3/WAV/FLAC), Instant Mute, Crop/Resize/Blur-Fill Reframer, 256-color GIF89a Maker, Multi-Clip Merger, Rotate/Flip/Speed Controller, Forensic Privacy Metadata Stripper, and Batch Queue + Streaming ZIP Export.

---

## Local Development & Testing

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Start local dev server
npm run dev

# 3. Run typecheck, linter, and Vitest unit tests
npm run typecheck
npm run lint
npm run test:unit

# 4. Build static site & verify Cloudflare <25 MiB asset limits + zero external URLs
npm run build && npm run build:verify

# 5. Generate synthetic test media fixtures & run Playwright E2E / Zero-Leak / Offline PWA tests
npm run test:fixtures
npx playwright install chromium
npx playwright test --project=chromium
```

---

## One-Command $0/Month Production Deployment (Cloudflare Workers Static Assets)

`wrangler.jsonc` is configured in **assets-only mode** (`"assets": { "directory": "./dist" }` with **no** `"main"` Worker entrypoint), guaranteeing unlimited free requests on Cloudflare's Free plan.

```bash
# Step 1: Authenticate with Cloudflare once
npx wrangler login

# Step 2: Build, verify <25 MiB & zero-leak guardrails, and deploy static assets
npm run deploy
```

### Automated GitHub Actions CI/CD
Push to `main` with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets configured. `.github/workflows/ci-deploy.yml` automatically runs `typecheck`, `lint`, `test:unit`, `build:verify`, and Playwright E2E + Zero-Leak + Offline PWA gates before deploying.

### Custom Domain Setup (Cloudflare Free Plan)
1. Add your domain to Cloudflare DNS (Free plan).
2. In Cloudflare Dashboard → **Workers & Pages** → **localcut-video** → **Settings → Domains & Routes**, attach `localcut.app` (or your domain). SSL/TLS and HTTP/3 are provisioned automatically at $0/month.

---

## Extending LocalCut in 5 Minutes

### Add a New SEO Preset Landing Page
Add an entry to `SEEDS` in `src/data/seo-pages.ts` with a unique `slug`, `title` (30–65 chars), `description` (110–160 chars), and `preset` mapping to any of the 12 tools. Astro automatically builds the static HTML page, JSON-LD structured data, internal links, and updates `sitemap-index.xml`. Run `npm run test:unit` to validate metadata rules.

### Add a New Language (i18n)
1. Copy `src/i18n/en.json` to `src/i18n/<locale>.json` (e.g., `es.json`, `hi.json`, `pt.json`).
2. Register the dictionary in `src/i18n/index.ts`.
3. Add the locale code to `i18n.locales` in `astro.config.mjs`.

## Busy Bee utility upgrades (December 2026)

The 30-tool studio now includes local saved settings, frame stepping across tools,
continued editing of exported video, custom crop dimensions, logo watermarks,
and multiple timed blur/pixelation/opaque regions with manual movement keyframes.
Visual effects share drawing functions between the preview and export.

Compression distinguishes decimal MB from binary MiB, verifies the exported byte
count, and retries a bounded number of times before explaining an infeasible target.
Reverse/boomerang uses bounded bitmap windows rather than silently cutting at 15s.
Splitting includes the entire source, custom part lengths, precision selection and
a boundary manifest. Timelapse and photo/audio exports no longer silently cap duration.
GIF timing uses cumulative centisecond rounding; animated WebP uses native frame
encoding with a local RIFF animation muxer. GIF quantization runs in the media worker.

Audio gain, sample-peak normalization and music mixing copy compatible video packets
without decoding/re-encoding the picture. Music can retain the original audio, use
separate levels, start at an offset, loop or play once, and fade. Extraction supports
track selection, sample rate and channel controls. Constant-frame-rate conversion
uses the conversion engine's timestamp correction, including NTSC options. A strict
compatible-stream join path is available to merging and looping; mismatches use the
normalization path. Speed changes retain and retime audio (with a matching pitch
change), or can explicitly mute it. Cancellation handles local jobs as well as worker jobs.

The inspector exports JSON, includes track information and sampled cadence, and
leaves unknown color information unknown. Metadata cleanup reports the scope and
results of supported checks; it does not promise complete forensic anonymity.
Peak normalization is not LUFS/true-peak normalization. HDR output currently depends
on browser color management; reference HDR mapping and Dolby Vision mastering are
not implemented. There is no measured claim of universal superiority over paid tools.

`npm run build` also creates a versioned offline asset manifest and service worker.
Core modules, codecs, styles and fonts are pre-cached; legacy FFmpeg payloads stay
lazy and become available offline after their first use. The local static server
redirects to the deployed `/busybee-video/` base so offline tests use the correct scope.

Validation includes independent ffprobe/FFmpeg checks of downloaded files, copied
video packet hashes, source/music test tones, redaction pixels, cadence/duration,
contact sheets, animation decoding, size ceilings and cancellation. Run the standard
checks above. To use an installed Chromium browser locally, optionally set
`PLAYWRIGHT_CHROMIUM_PATH` when running Playwright.

## Tool discovery and reliability updates

The home page and directory share ten categories with the category hubs, navigation,
sidebars, and breadcrumbs. Existing tool URLs are retained. Common task filters,
keyboard search, favorites, and recent tools help users find tools without browsing
all 78 cards. Favorites and history store tool IDs only in local storage.

Choosing a file in the router passes it to the destination tool through a one-use
IndexedDB handoff. The handoff is bound to that tool's path and expires after five
minutes; consumed records are deleted and expired records are purged on the next
router visit. No file is sent to a server. A failed handoff keeps a visible error.
File-based suite tools can generate PDF, image, and audio examples locally.

The offline manifest now includes HTML routes as well as the module graph.
Navigation uses a canonical cache key without search parameters, so reloading an
individual tool offline keeps that tool open. Legacy FFmpeg payloads remain lazy.

YAML conversion uses the YAML 1.2 parser with bounded alias expansion. The thread
splitter accounts for multi-digit counters and never cuts UTF-16 surrogate pairs.
Markdown PDF export wraps measured text and adds pages instead of truncating lines.
Its built-in PDF font supports Latin text; unsupported characters produce an error
and the HTML download retains the original text. QR previews preserve a 1024px
export while constraining the on-screen canvas. Time and random values are generated
after hydration to keep server and browser markup consistent.

`tests/e2e/discovery-regressions.spec.ts` covers file handoff, keyboard search, mobile
categories, favorites/history, examples, YAML, thread/PDF exports, QR downloads, and
hydration. The existing offline test verifies a full offline export.

## Directory experience

Busy Bee is organized as a general tools directory. Ten primary categories separate
images, PDF, video, audio, design/social, writing, developer tools, data, finance/business,
and everyday utilities. Existing tool routes are preserved. The homepage balances
featured tools across categories and links to curated freelancer, creator, and file
cleanup collections. The full directory supports category and subgroup filters,
collections, tasks, A–Z sorting, grid/list layouts, favorites and recent tools.

## Signup-free release UX and privacy

Directory filters are bookmarkable and work with reload/Back. Saved-tool IDs can be
exported/imported as a bounded JSON backup. The suite workspace provides a shared
result panel with preview, repeat download, a fresh task, and compatible next tools.
Form controls can be saved explicitly on the current device; text fields require
separate opt-in and files/artwork are excluded. Saved data can be deleted in Privacy
& Local Data. This is browser storage, not an encrypted vault or an account backup.

Application pages load no analytics script and emit no tool telemetry. CSP script
and connection policies allow this origin only; executable third-party origins are
not allowlisted. A dedicated origin remains the hosting-level isolation boundary
if these tools are mounted under another application's domain.

Core regression coverage exercises every tool's primary workflow in Chromium;
Firefox and WebKit CI cover the suite, directory, settings, recovery, and privacy
flows. Browser-dependent codecs retain the limits described by the individual tool.
