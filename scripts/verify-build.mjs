import { readdir, stat, readFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { URL } from 'node:url';
import { gzipSync } from 'node:zlib';

const DIST_DIR = join(process.cwd(), 'dist');
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MiB Cloudflare static asset cap
const MAX_FILE_COUNT = 20_000; // Cloudflare Free plan asset count cap
const REQUIRED_FILES = [
  '_headers',
  'manifest.webmanifest',
  'sw.js',
  'sitemap-index.xml',
];

const ALLOWED_EXTERNAL_PREFIXES = [
  'https://schema.org',
  'http://www.w3.org/',
  'https://www.w3.org/',
  'https://trydemotion.com',
  'https://developer.mozilla.org',
  'https://github.com/',
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

async function main() {
  const files = await walk(DIST_DIR);
  const errors = [];
  let largestFile = { path: '', bytes: 0 };

  if (files.length >= MAX_FILE_COUNT) {
    errors.push(`Total file count ${files.length} exceeds limit of ${MAX_FILE_COUNT}`);
  }

  // 1. Verify required files
  const relSet = new Set(files.map((f) => relative(DIST_DIR, f)));
  for (const req of REQUIRED_FILES) {
    if (!relSet.has(req)) {
      errors.push(`Missing required dist file: ${req}`);
    }
  }

  const headers = await readFile(join(DIST_DIR, '_headers'), 'utf8');
  const policy = headers.split('Content-Security-Policy:')[1]?.split('\n')[0] || '';
  for (const directive of ['script-src','connect-src']) {
    const value = policy.split(';').find(part=>part.trim().startsWith(directive+' ')) || '';
    if (!value.includes("'self'") || /https?:|\*/.test(value)) errors.push(`${directive} must restrict application access to this origin`);
  }

  // 2. Verify < 25 MiB per file & scan HTML/JS for unapproved external URLs
  for (const file of files) {
    const info = await stat(file);
    const rel = relative(DIST_DIR, file);
    if (info.size > largestFile.bytes) {
      largestFile = { path: rel, bytes: info.size };
    }
    if (info.size >= MAX_FILE_BYTES) {
      errors.push(`Asset ${rel} is ${(info.size / 1024 / 1024).toFixed(2)} MiB (>= 25 MiB limit)`);
    }

    const ext = extname(file).toLowerCase();
    if (ext === '.html' || ext === '.js' || ext === '.mjs' || ext === '.css') {
      const content = await readFile(file, 'utf8');
      if (ext === '.html' && /<script[^>]+src=["'](?:https?:)?\/\//i.test(content)) errors.push(`External executable script in ${rel}`);
      const matches = content.match(/https?:\/\/[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]+/g) || [];
      for (const rawUrl of matches) {
        const clean = rawUrl.replace(/[)"'`,;>]+$/, '');
        const allowed = ALLOWED_EXTERNAL_PREFIXES.some((prefix) => clean.startsWith(prefix));
        // Ignore third-party library license comments or source-map URLs if any, flag actual external CDN/API endpoints
        if (
          !allowed &&
          (clean.includes('fonts.googleapis.com') ||
            clean.includes('fonts.gstatic.com') ||
            clean.includes('unpkg.com') ||
            clean.includes('jsdelivr.net') ||
            clean.includes('cdnjs.cloudflare.com') ||
            clean.includes('googletagmanager.com') ||
            clean.includes('google-analytics.com') ||
            clean.includes('plausible.io') ||
            clean.includes('segment.io') ||
            clean.includes('sentry.io'))
        ) {
          errors.push(`Disallowed external URL "${clean}" found in ${rel}`);
        }
      }
    }
  }

  // 3. Measure initial landing page HTML + CSS gzipped size
  // Cloudflare serves directory pages with a trailing slash. Sitemaps and
  // canonical tags must identify that final URL rather than a redirect.
  for (const file of files.filter((file) => /sitemap-\d+\.xml$/.test(file))) {
    const sitemap = await readFile(file, 'utf8');
    for (const [, loc] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const url = new URL(loc);
      if (url.origin !== 'https://trydemotion.com' || !url.pathname.startsWith('/busybee-video/') || !url.pathname.endsWith('/')) {
        errors.push(`Sitemap URL does not match the final public route: ${loc}`);
        continue;
      }
      const pageFile = join(DIST_DIR, url.pathname.slice('/busybee-video/'.length), 'index.html');
      try {
        const html = await readFile(pageFile, 'utf8');
        const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/);
        if (canonical?.[1] !== loc) errors.push(`Canonical does not match sitemap: ${loc}`);
      } catch {
        errors.push(`Sitemap URL has no built HTML page: ${loc}`);
      }
    }
  }

  const indexPath = join(DIST_DIR, 'index.html');
  let indexGzipKb = 0;
  try {
    const indexBuf = await readFile(indexPath);
    indexGzipKb = gzipSync(indexBuf).length / 1024;
  } catch {
    errors.push('Missing dist/index.html');
  }

  console.log('=== Busy Bee Build Verification ===');
  console.log(`Total files in dist/: ${files.length} / ${MAX_FILE_COUNT}`);
  console.log(
    `Largest asset: ${largestFile.path} (${(largestFile.bytes / 1024 / 1024).toFixed(3)} MiB / 25.000 MiB)`
  );
  console.log(`Landing page index.html gzipped: ${indexGzipKb.toFixed(2)} kB`);

  if (errors.length > 0) {
    console.error('\nBuild verification FAILED:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\nBuild verification PASSED: 0 errors.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
