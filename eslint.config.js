// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';
import svelte from 'eslint-plugin-svelte';

export default [
  {
    ignores: [
      'dist/**',
      '.astro/**',
      'node_modules/**',
      'test-results/**',
      'playwright-report/**',
      'coverage/**',
      '.pi/**',
    ],
  },

  // Core JS rules everywhere, then the TypeScript rule set. typescript-eslint
  // applies its rules to every linted file, so .astro frontmatter and
  // <script> blocks in .svelte are covered as soon as their parsers are set
  // up by the Astro and Svelte plugins below.
  js.configs.recommended,
  ...tseslint.configs.recommended,

  // Underscore-prefixed names mark intentionally unused values (Svelte each
  // blocks that only need the index, throwaway loop variables).
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  ...astro.configs.recommended,
  ...svelte.configs.recommended,

  // Teach the Svelte parser to hand <script lang="ts"> bodies and
  // .svelte.ts/.svelte.js modules to the TypeScript parser.
  {
    files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.svelte'],
        sourceType: 'module',
      },
    },
  },

  // Browser runtime: components, pages, and the app code they import.
  {
    files: ['src/**/*.{js,ts,svelte,astro}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },

  // Service worker runtime.
  {
    files: ['public/sw.js'],
    languageOptions: {
      globals: { ...globals.serviceworker },
    },
  },

  // The brand script runs in Node and passes functions to the page it drives.
  {
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },

  // Node runtime: tooling configuration and Playwright specs.
  {
    files: ['**/*.config.{js,mjs,cjs,ts}', 'vitest.setup.ts', 'e2e/**/*.ts', 'scripts/**/*.mjs'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
];
