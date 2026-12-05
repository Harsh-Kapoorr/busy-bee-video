import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, relative, isAbsolute } from 'node:path';

const DIST_DIR = join(process.cwd(), 'dist');
const BASE_PREFIX = '/busybee-video';
const portIdx = process.argv.indexOf('--port');
const PORT = portIdx !== -1 ? Number(process.argv[portIdx + 1]) : 4321;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'sha256-1BvDVWLr3QCC20uHhUDi27eDFVJpk1uMQJGIWKUks2I=' 'sha256-xKBggZ2csD5Lp4tQr9izOLUTCZc1Nf4gged/rUHQ2+Y='; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; worker-src 'self' blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

async function resolveFile(urlPath) {
  let cleanPath = decodeURIComponent(urlPath.split('?')[0] || '/');
  if (cleanPath === BASE_PREFIX || cleanPath === `${BASE_PREFIX}/`) {
    cleanPath = '/';
  } else if (cleanPath.startsWith(`${BASE_PREFIX}/`)) {
    cleanPath = cleanPath.slice(BASE_PREFIX.length);
  }

  const candidates = [];
  if (cleanPath === '/') {
    candidates.push(join(DIST_DIR, 'index.html'));
  } else {
    const trimmed = cleanPath.replace(/^\/+/, '');
    candidates.push(join(DIST_DIR, trimmed));
    candidates.push(join(DIST_DIR, trimmed, 'index.html'));
    candidates.push(join(DIST_DIR, `${trimmed}.html`));
  }

  for (const candidate of candidates) {
    const relativePath = relative(DIST_DIR, candidate);
    if (relativePath === '..' || relativePath.startsWith('../') || isAbsolute(relativePath)) continue;
    try {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  try {
    const rawUrl = req.url || '/';
    if (rawUrl === '/' || rawUrl === BASE_PREFIX || !rawUrl.startsWith(`${BASE_PREFIX}/`)) {
      res.writeHead(302, { Location: rawUrl === '/' || rawUrl === BASE_PREFIX ? `${BASE_PREFIX}/` : `${BASE_PREFIX}${rawUrl}` });
      res.end();
      return;
    }

    const filePath = await resolveFile(rawUrl);
    if (!filePath) {
      const notFoundPath = join(DIST_DIR, '404.html');
      try {
        const body = await readFile(notFoundPath);
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(body);
      } catch {
        res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
      }
      return;
    }

    const ext = extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const body = await readFile(filePath);
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      'Content-Type': contentType,
      'Cache-Control':
        rawUrl.includes('/_astro/') || rawUrl.includes('/wasm/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache',
    });
    res.end(body);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(String(err));
  }
});

server.listen(PORT, 'localhost', () => {
  console.log(`Busy Bee static server listening at http://localhost:${PORT}${BASE_PREFIX}`);
});
