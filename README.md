# LocalCut — 100% Client-Side Studio Video Suite ($0/Month Infrastructure)

LocalCut is a 100% browser-based, studio-grade video utility platform powered by **Astro (pure static)**, **React 19**, **Tailwind CSS v4**, **Mediabunny (WebCodecs)**, **WebGPU/WebGL2/OffscreenCanvas**, and **OPFS streaming**.

- **Literal $0/month infrastructure**: Assets-only Cloudflare Workers Static Assets (`wrangler.jsonc` has no `main` Worker script → unlimited free static requests).
- **Verifiable zero data exfiltration**: Strict `Content-Security-Policy` (`connect-src 'self'`) via `public/_headers`, zero external CDNs/analytics/fonts, and a live **Privacy Inspector** drawer.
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
