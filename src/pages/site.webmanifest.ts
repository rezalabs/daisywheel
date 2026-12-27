import type { APIRoute } from 'astro';
import { APP_NAME } from '../lib/site';

/** Generated rather than static, so the name has one source (lib/site.ts). */
export const GET: APIRoute = () => {
  const base = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;
  const asset = (path: string) => `${base}${path}`;
  return new Response(
    JSON.stringify(
      {
        name: APP_NAME,
        short_name: APP_NAME,
        description: 'Write an ATS-friendly CV beside a live A4 page. Everything stays in your browser.',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#1d7a4a',
        theme_color: '#1d7a4a',
        icons: [
          { src: asset('icon-192.png'), sizes: '192x192', type: 'image/png' },
          { src: asset('icon-512.png'), sizes: '512x512', type: 'image/png' },
          { src: asset('icon-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
};
