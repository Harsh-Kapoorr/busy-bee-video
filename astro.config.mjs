import { defineConfig } from 'astro/config';
import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

function seoRoutesIntegration() {
  return {
    name: 'localcut-seo-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({
          pattern: '/[slug]',
          entrypoint: './src/templates/SeoToolPage.astro',
        });
      },
      'astro:build:done': async ({ dir }) => {
        const distDir = fileURLToPath(dir);
        const astroDir = join(distDir, '_astro');
        const urls = ['/boot.js'];
        try {
          const entries = await readdir(astroDir);
          for (const name of entries) {
            if (name.endsWith('.js') || name.endsWith('.css')) {
              urls.push(`/_astro/${name}`);
            }
          }
        } catch {
          // ignore if _astro directory is absent
        }
        await writeFile(join(distDir, 'sw-precache.json'), JSON.stringify(urls), 'utf8');
      },
    },
  };
}

export default defineConfig({
  site: 'https://localcut.app',
  output: 'static',
  trailingSlash: 'never',
  integrations: [
    react(),
    sitemap(),
    seoRoutesIntegration(),
  ],
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
    worker: {
      format: 'es',
    },
    optimizeDeps: {
      exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/core'],
    },
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      chunkSizeWarningLimit: 1200,
    },
  },
});
