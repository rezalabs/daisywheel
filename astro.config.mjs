// @ts-check
import { defineConfig } from 'astro/config';

import svelte from '@astrojs/svelte';
import { SITE_URL } from './src/lib/site.ts';

// https://astro.build/config
const production = new URL(SITE_URL);
const siteOrigin = process.env.SITE_ORIGIN || production.origin;
const basePath =
  process.env.BASE_PATH !== undefined
    ? process.env.BASE_PATH || '/'
    : production.pathname.replace(/\/$/, '') || '/';

export default defineConfig({
  // Canonical production origin: absolute metadata (canonical, og:url,
  // og:image) is derived from it at build time.
  site: siteOrigin,
  base: basePath,
  server: { port: 16909 },
  vite: {
    server: { strictPort: true },
    preview: { strictPort: true },
  },
  integrations: [svelte()],
});