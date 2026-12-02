import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'dist');
const outDir = path.join(root, 'dist-cf');
const mountDir = path.join(outDir, 'busybee-video');

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(mountDir, { recursive: true });
fs.cpSync(srcDir, mountDir, { recursive: true });

// Cloudflare Workers Static Assets reads _headers from the root of the assets directory
const headersSrc = path.join(srcDir, '_headers');
if (fs.existsSync(headersSrc)) {
  fs.copyFileSync(headersSrc, path.join(outDir, '_headers'));
}

// Root redirect so visiting the preview workers.dev root lands directly on /busybee-video/
const redirectHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta http-equiv="refresh" content="0;url=/busybee-video/" />
  <title>Busy Bee — Redirecting...</title>
</head>
<body>
  <p>Redirecting to <a href="/busybee-video/">Busy Bee</a>...</p>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, 'index.html'), redirectHtml, 'utf8');
console.log('Staged Cloudflare Static Assets bundle at dist-cf/ (mounted at /busybee-video/)');
