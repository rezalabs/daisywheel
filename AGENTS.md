# Daisywheel

Static Astro 7 site with one Svelte 5 runes island: a browser-only CV builder whose printed paper is a real A4 page. Requires Node.js 22.23.4 or newer.

## Development

When starting the dev server, use background mode:

```sh
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

The production address (`https://rezalabs.github.io/daisywheel/`) is `SITE_URL` in `src/lib/site.ts`; `astro.config.mjs` derives the origin and base path from it, so canonical and Open Graph URLs follow it at build time. Update it when the address changes.

The product name lives in `src/lib/site.ts`; run `npm run brand` after changing it. Storage keys derive from it in `src/lib/storage.ts`; application code reads them from there, and tests assert the persisted names directly.

Design tokens live in `src/styles/global.css` (OKLCH primitives, then semantic roles as `light-dark()` pairs); components use only the semantic roles. Controls on the green casing or the dark roller sit in an `.on-casing` or `.on-platen` scope, which re-points those roles. Motion has three verbs with one duration each: strike (press), feed (things arriving), spin (the wheel). The A4 paper in `Preview.svelte` keeps its own print colors and system fonts on purpose, because the page must look the same on screen and in the saved PDF.

## Static checks

Run `npm run verify` (typecheck, lint, lint:css, knip, tests, build) before considering work done. Individual gates: `npm run typecheck` (astro check + svelte-check), `npm run lint` (ESLint), `npm run lint:css` (Stylelint), `npm run knip` (dead code).

- The E2E suite drives the built site, so run `npm run build` before `npm run test:e2e`. Playwright starts its own preview on port 32094 and serves the app under `/daisywheel/`, never reusing a running server, so the dev server on port 16909 (also under `/daisywheel/`) can keep running.
- Astro allows one preview server per project, so stop a manual `astro preview` before `npm run test:e2e`.
- Playwright deletes everything under `test-results/` at the start of each run; keep anything you need elsewhere.
- Both interface languages are first-class: a new user-visible string needs a key in both dictionaries in `src/lib/i18n.ts`, and the i18n test fails if they drift apart.
- The printed paper, the exported JSON shape (`version: 1`), and the twelve scored checks are contracts with tests around them; change a test only when the intended behaviour changed.

## Documentation

Astro documentation: <https://docs.astro.build>
