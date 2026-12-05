import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
const root = join(process.cwd(), 'dist');
const names = (await readdir(join(root, '_astro'))).filter(name => /\.(?:js|css|woff2?)$/.test(name)).sort();
const assets = names.map(name => `/busybee-video/_astro/${name}`);
async function collectPages(directory, prefix = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) await collectPages(join(directory, entry.name), `${prefix}${entry.name}/`);
    else if (entry.name === 'index.html') assets.push(`/busybee-video/${prefix}`);
  }
}
await collectPages(root);
const digest = createHash('sha256');
for (const name of names) digest.update(await readFile(join(root, '_astro', name)));
for (const url of assets.filter(url => !url.includes('/_astro/'))) {
  const relative = url.slice('/busybee-video/'.length);
  digest.update(await readFile(join(root, relative, 'index.html')));
}
digest.update(await readFile(join(process.cwd(), 'public/sw.js')));
const version = digest.digest('hex').slice(0, 16);
await writeFile(join(root, 'offline-assets.json'), JSON.stringify({ version, assets }));
const worker = await readFile(join(process.cwd(), 'public/sw.js'), 'utf8');
await writeFile(join(root, 'sw.js'), worker.replace('__BUILD_VERSION__', version));
console.log(`Offline cache manifest: ${assets.length} local assets, build ${version}`);
