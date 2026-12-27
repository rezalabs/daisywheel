# Daisywheel

<img src="brand/wordmark.svg" alt="" width="280" />

[![CI](https://github.com/rezalabs/daisywheel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rezalabs/daisywheel/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Node.js](https://img.shields.io/badge/node-%3E%3D22.23.4-brightgreen.svg)](package.json)

**CV kamu, lolos ATS.** A resume and CV builder that produces clean, ATS-friendly, print-ready A4 PDFs, entirely in your browser. No account, no server, no tracking.

Production origin: <https://rezalabs.github.io/daisywheel/>

![Daisywheel: a CV that software can read and people want to](public/og.jpg)

A CV has two readers: the software that parses it, and the person who skims it for a few seconds. Daisywheel serves both. The paper is a real A4 page laid out in single-column semantic HTML with system fonts, so what an applicant tracking system parses is exactly what a human reads, and the PDF keeps crisp, selectable, machine-readable text. Above the live preview, an indicative ATS score is drawn as a daisy wheel with one petal per check, so you always know what to fix next.

A daisy wheel is the flower-shaped part of an old office printer. It could only print plain characters, which is still the best way to get a CV through a parser.

## Features

- **ATS-safe by construction.** Single-column layouts, standard section headings, system fonts (Georgia / Arial), semantic HTML, and plain selectable text. No tables, no icons, no photo, no text in images: the classic parsing traps are absent by design.
- **True A4 preview.** The live preview is a real 210 x 297 mm page; the print output is pixel-faithful to it, generated through the browser's own print pipeline (`@page size: A4`).
- **Three templates.** Classic (Georgia, a centered letterhead closed by a double rule), Modern (Arial, with an accent bar above the name and accent section headings), and Compact (Arial, tight spacing for long careers). All three stay strictly single-column and parseable.
- **Five accent colors** for the Modern and Compact templates, and three text sizes for all of them.
- **Indicative ATS score, petal by petal.** Twelve transparent checks (contact completeness, dates, bullet quality, quantified impact, action verbs, length, and more) computed locally. Failed checks are listed first, each with a tip and a button that takes you to the field or setting that fixes it.
- **Several CVs.** Duplicate one, tailor the copy to a job, and switch between them. All of them stay in this browser.
- **Match a job ad.** Paste an ad to see which of the words it leans on are already in your CV. A plain word comparison, run locally.
- **Plain text.** See roughly what a parser extracts, copy it into application forms, or download it as `.txt`.
- **Page break marks.** The preview shows where each printed page begins.
- **Undo and redo** for everything, including imports, deletions, and starting over.
- **Day and night themes**, following your device or set by hand. The paper stays white.
- **Works offline** after the first visit, and can be installed as an app.
- **Privacy first.** Everything runs client-side in a static site. Your CV autosaves to this browser's `localStorage` only. The only requests go to the site itself for its own files; even the fonts are bundled locally.
- **Move between devices.** Export your CV as a small JSON file, then import it on any other device, with the file picker or by dropping the file anywhere on the page.
- **Bilingual.** Interface in English or Bahasa Indonesia (English by default); the language of the printed paper is set separately in the preview toolbar.
- **Built for review.** A focus mode gives the paper the whole workspace, page count and paper settings share one toolbar, and the editor and preview become tabs on phones.

## Getting started

Requires Node.js 22.23.4 or newer.

```bash
git clone https://github.com/rezalabs/daisywheel.git
cd daisywheel
npm install
npm run dev       # http://localhost:16909/daisywheel/
npm run build     # static output in dist/
npm run preview   # http://localhost:26819/daisywheel/
```

The `dist/` folder is fully static; the GitHub Pages workflow (`.github/workflows/pages.yml`) deploys it to <https://rezalabs.github.io/daisywheel/> on every push to `main`. The production address is `SITE_URL` in `src/lib/site.ts`; `astro.config.mjs` derives the origin and base path from it at build time, so update it when the address changes. Other static hosts can serve `dist/` too; hosts that follow the static convention (Netlify, GitHub Pages, most others) serve `dist/404.html` as the error page automatically.

## How to save a PDF

1. Click **Simpan PDF / Save PDF**.
2. In the browser print dialog, choose **Save as PDF** as the destination.
3. Confirm the paper size is **A4** (most browsers preselect it because the page declares it).
4. Save. The suggested filename is `CV - <your name>`.

The printed output contains only the A4 paper: no app chrome, no lost colors (accent headings use `print-color-adjust: exact`), and entries never split across pages.

## Privacy and where your data lives

Daisywheel has no backend, no accounts, and no analytics. Everything below happens in the visitor's own browser:

- `localStorage["daisywheel:resume"]` holds the current CV (autosaved, debounced, and flushed the moment the tab hides or closes).
- Two open tabs stay consistent: a valid write from one tab is adopted by the other, so neither silently overwrites your work.
- `localStorage["daisywheel:doc:<id>"]` holds each CV that is not open, and `localStorage["daisywheel:library"]` the list of them: names, dates, and the job ad you matched each one against.
- `localStorage["daisywheel:ui"]` holds the interface language and theme.
- A service worker (`public/sw.js`) caches the app's own files for offline use. It has no access to your CVs.
- **Ekspor / Export** writes a `daisywheel-<name>-<date>.json` file you can keep or import elsewhere. Imports accept files up to 1 MB, validate the document structure, and repair minor field damage instead of failing hard.
- **Mulai baru / Start over** empties the open CV after a confirmation.

Nothing you write is ever sent anywhere: open DevTools and watch the network tab. The app only fetches its own files from its own site. Because the CV never leaves the device, clearing site data or using a private window means starting over, so export a file before switching devices.

## ATS notes

- The score is an honest heuristic, not a guarantee: it checks structure and writing-quality signals that real parsers rely on.
- Headings follow the standard vocabulary in both languages (Ringkasan / Summary, Pengalaman Kerja / Work Experience, Pendidikan / Education, Keahlian / Skills, Proyek / Projects, Sertifikasi / Certifications, Bahasa / Languages).
- Photos, tables, icons, and multi-column grids are deliberately absent from the paper: they are the classic parsing traps.
- The exported JSON is a plain document. Its `version: 1` is the version of the file format, not of the app.

## Tech stack

- [Astro 7](https://astro.build) static site, one [Svelte 5](https://svelte.dev) island (runes mode) for the editor.
- Zero runtime dependencies beyond the framework; the interface fonts are bundled locally via Fontsource (Solway for display, Plus Jakarta Sans Variable for everything else). The printed paper uses only system fonts.
- The print pipeline is pure CSS (`@media print` in `src/styles/global.css`), so it works from the button, Ctrl+P, or headless printing alike.
- Tests: [Vitest 4](https://vitest.dev) with jsdom and Testing Library, plus Playwright for end-to-end journeys.

### Project structure

```text
src/
  components/          Svelte island (App) + editor, preview, score
    form/              Section editors (profile, experience, skills, ...)
    __tests__/         Component tests (Preview, PreviewToolbar, ScorePanel)
  lib/                 Store (runes), i18n dictionaries, ATS scorer, sample data
    __tests__/         Unit tests (store, scorer, i18n, helpers)
  styles/global.css    Design tokens + print pipeline
  pages/index.astro    The app page
  pages/404.astro      Branded error page
  pages/site.webmanifest.ts  Web app manifest, generated from the product name
public/sw.js           Offline copy of the app
scripts/brand.mjs      Draws the icons, social card, and wordmark
e2e/                   Playwright journeys against the built site
```

### Conventions

- Both interface languages are first-class. Every user-visible string is a key in both dictionaries in `src/lib/i18n.ts`, the i18n test fails if they drift apart, and each new string stays short enough for the toolbar and the paper.
- Styles use the semantic tokens in `src/styles/global.css`; components never read the raw palette variables. The A4 paper keeps its own print colors and system fonts on purpose, because the page must look identical on screen and in the saved PDF.
- Tests live next to the code they cover (`src/lib/__tests__`, `src/components/__tests__`); user journeys live in `e2e/`.
- The printed paper, the exported JSON shape (`version: 1`), and the twelve scored checks are contracts covered by tests. Change a test only when the intended behaviour changed.

## Name, addresses, and brand assets

`src/lib/site.ts` holds the product name (`APP_NAME`), the site address (`SITE_URL`), and the repository address (`REPO_URL`). Copy, metadata, the manifest, storage keys, and export file names read the name from there.

The icons, social card, and wordmark are drawn by `scripts/brand.mjs`. Run `npm run brand` after changing the name, the headline, or the mark; it uses the Chromium browser installed for the end-to-end tests.

## Testing

```bash
npm test            # unit and component tests (Vitest)
npm run test:watch  # watch mode
npm run build       # the E2E suite drives dist/, so build first
npm run test:e2e    # Playwright journeys
npm run verify      # full gate: typecheck, lint, stylelint, knip, tests, build
```

Before the first end-to-end run, install the browser once with `npx playwright install chromium`. Playwright starts its own preview server on port 32094, serves the app under `/daisywheel/`, and always uses the build in `dist/`.

The suite covers:

- **ATS scorer**: score math (empty document, perfect sample), every individual check (quantified impact, action verbs including pasted bullet markers, dates with current roles, bullet minimum, skills threshold, page length), and band boundaries.
- **Store**: import validation (accepts valid documents, rejects garbage and duplicated section orders, never mutates state on failure), normalization that repairs field-level damage, list add/remove/reorder operations and their bounds, debounced persistence into `localStorage` plus an immediate flush, cross-tab adoption of valid external writes, section toggles and order integrity, and language switching persistence.
- **Components** (jsdom and Testing Library): the A4 paper renders the sample exactly, honors template, accent, and paper-language switches, hides toggled sections, follows a custom section order, and shows an inviting empty state; the score panel reports the empty document at 10/100 with the matching band and marks failed checks with text as well as color; the toolbar switches templates, accents, paper language, and focus mode, and labels a single page in the singular.
- **E2E** (`e2e/journey.spec.ts`, Playwright and Chromium against the built site): the welcome flow, the sample journey, interface versus paper language, template and accent switching, section hiding, autosave across a reload, a real export/import round trip with the overwrite confirmation, junk-import rejection, the reset flow, a true A4 PDF (`MediaBox 595x842`) that contains the resume and no app chrome, the on-screen placeholder name that never prints, mobile tabs with no horizontal overflow, the tab keyboard pattern, reduced-motion handling, canonical and Open Graph metadata, and the branded 404 page.
- **Features** (`e2e/features.spec.ts`): returning visitors, fix buttons, the CV library, undo, bullet editing, plain text, job matching, themes, zoom, page break marks compared with the real PDF in every template and text size, storage failure, offline use, and the manifest.
- **i18n**: the Indonesian and English dictionaries stay key-for-key in sync with no empty translations, and every score check has a label and a tip in both languages.

CI runs workflow checks, lint, typecheck, knip, advisory checks, unit tests, build, and end-to-end journeys. The Pages workflow runs CI first and deploys `main` to GitHub Pages. A weekly security workflow runs `npm audit` against the default branch.

## Quality gates

`npm run verify` runs the whole gate in sequence; CI runs each of these gates on every push and pull request.

| Command | Tool | What it checks |
| --- | --- | --- |
| `npm run typecheck` | `astro check` + `svelte-check` | Type errors across `.astro`, `.ts`, `.svelte`, and `.svelte.ts` files. `astro check` alone skips every `.svelte` file, so both run. |
| `npm run lint` | ESLint (`eslint.config.js`) | JS core, typescript-eslint, eslint-plugin-astro, and eslint-plugin-svelte recommended rules. Names prefixed with `_` mark intentionally unused values, mostly Svelte `{#each}` items the template cannot bind. |
| `npm run lint:css` | Stylelint (`stylelint.config.js`) | stylelint-config-standard over `src/styles/global.css` and the `<style>` blocks in `.svelte` and `.astro` files. Formatting rules are tuned to the codebase's compact style; content rules stay strict. |
| `npm run knip` | knip | Unused dependencies, exports, and types. Its Astro, Svelte, Vitest, and Playwright plugins detect the entry points automatically. |

## Roadmap

- Pinch gestures on the mobile preview
- Word (.docx) export
- Custom sections, which need version 2 of the document format
- More templates and per-section accent control
- PDF metadata tuning (author, keywords)

## Development Process

This project is built by [RezaLabs](https://rezalabs.com) with heavy assistance from large language models. Architecture, implementation, tests, and documentation are drafted through iterative prompting, and RezaLabs reviews every change before it lands.

- RezaLabs reviews and approves every commit and every release. AI proposes changes, and RezaLabs accepts, rejects, or rewrites them.
- RezaLabs owns every result. A defect is a failure of review, and RezaLabs fixes it as its own.
- The goal is deliberate: to show what AI-assisted engineering produces when it is held to strict standards of correctness, testing, and documentation.

## Contributing

RezaLabs does not accept outside contributions to this project. Pull requests, issues, and discussions are turned off.

Report security vulnerabilities privately as described in [`SECURITY.md`](./SECURITY.md).

## Support

If this project saves you time, you can support its continued development on [Ko-fi](https://ko-fi.com/rezalabs).

## Third-party notices

Bundled assets keep their own licenses: the typefaces are [Solway](https://github.com/mashavp/Solway) by The Solway Project Authors and [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) by Tokotype (both SIL Open Font License 1.1), and the GitHub mark comes from [Primer Octicons](https://github.com/primer/octicons) (MIT). The full texts are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Release notes live in [CHANGELOG.md](CHANGELOG.md).

## License

MIT License: see [`LICENSE`](./LICENSE).

Copyright (c) 2026 RezaLabs
