// @ts-check
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

/** The layers inside each module and inside `shared/` (ADR-007). Dependencies point inward. */
const LAYERS = {
  domain: {
    avoid: [
      '@angular/*',
      'rxjs',
      'rxjs/*',
      '**/application/**',
      '**/infrastructure/**',
      '**/ui/**',
    ],
    message: 'The domain is plain TypeScript and depends on no other layer (ADR-007).',
  },
  application: {
    avoid: ['**/infrastructure/**', '**/ui/**'],
    message: 'The application layer depends only on the domain and on ports (ADR-007).',
  },
  infrastructure: {
    avoid: ['**/ui/**'],
    message: 'Adapters do not depend on the UI (ADR-007).',
  },
  ui: {
    avoid: ['**/infrastructure/**'],
    message: 'The UI talks to services, not to adapters (ADR-007).',
  },
};
const TESTS = { group: ['@tests/**'], message: 'App code never imports test code.' };
const MODULES = { group: ['@modules/**'], message: 'Shared code depends on no module (ADR-007).' };

const layerRules = Object.entries(LAYERS).flatMap(([layer, { avoid, message }]) =>
  [
    { folder: 'modules/*', extra: [] },
    { folder: 'shared', extra: [MODULES] },
  ].map(({ folder, extra }) => ({
    files: [`src/app/${folder}/${layer}/**/*.ts`],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: avoid, message }, TESTS, ...extra] },
      ],
    },
  })),
);

module.exports = defineConfig([
  globalIgnores(['dist/', '.angular/', 'coverage/']),
  {
    files: ['{src,tests}/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strict,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/component-max-inline-declarations': ['error', { template: 1, styles: 0 }],
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  ...layerRules,
  {
    files: ['src/app/**/domain/**/*.ts'],
    rules: {
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
]);
