/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: [
    'dist/**',
    '.astro/**',
    'node_modules/**',
    'test-results/**',
    'playwright-report/**',
    'coverage/**',
    '.pi/**',
  ],
  rules: {
    // The stylesheets deliberately write compact rule blocks: multiple
    // declarations on one line and no blank line between successive rules.
    'at-rule-empty-line-before': null,
    'comment-empty-line-before': null,
    'custom-property-empty-line-before': null,
    'declaration-block-single-line-max-declarations': null,
    'rule-empty-line-before': null,

    // Alpha channels are written as decimals (rgb(0 0 0 / 0.5), not 50%).
    'alpha-value-notation': 'number',

    // Media queries use the classic min-width / max-height prefix syntax.
    'media-feature-range-notation': 'prefix',

    // The A4 page size keyword is conventionally written in upper case.
    'value-keyword-case': ['lower', { ignoreKeywords: ['A4'] }],

    // The Cascade is used deliberately here (hover/disabled pairs, focus
    // overrides); the ordering heuristic adds noise, not safety.
    'no-descending-specificity': null,
  },
  overrides: [
    {
      // Style blocks inside components are wrapped in HTML-like documents;
      // postcss-html extracts and lints the CSS in them.
      files: ['**/*.svelte', '**/*.astro'],
      customSyntax: 'postcss-html',
      rules: {
        // Svelte's :global() / :local() scoping directives are not part of
        // standard CSS but are required for component-scoped overrides.
        'selector-pseudo-class-no-unknown': [
          true,
          { ignorePseudoClasses: ['global', 'local'] },
        ],
      },
    },
  ],
};