import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

function seoRoutesIntegration() {
  return {
    name: 'busy-bee-seo-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        injectRoute({
          pattern: '/[slug]',
          entrypoint: './src/templates/SeoToolPage.astro',
        });
      },
    },
  };
}

export default defineConfig({
  site: 'https://trydemotion.com',
  base: '/busybee-video',
  output: 'static',
  trailingSlash: 'always',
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
