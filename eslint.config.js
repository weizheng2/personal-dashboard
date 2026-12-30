// @ts-check
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

const layer = (name) => [`@${name}/*`, `**/${name}/**`];
const forbid = (patterns, message) => ({
  'no-restricted-imports': ['error', { patterns: [{ group: patterns, message }] }],
});
const specs = ['src/app/**/*.spec.ts'];

module.exports = defineConfig([
  globalIgnores(['dist/', '.angular/', 'coverage/']),
  {
    files: ['src/**/*.ts'],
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
      '@typescript-eslint/no-extraneous-class': 'off',
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  {
    files: ['src/app/domain/**/*.ts'],
    ignores: specs,
    rules: {
      ...forbid(
        [
          '@angular/*',
          'rxjs',
          'rxjs/*',
          '@testing/*',
          ...layer('application'),
          ...layer('infrastructure'),
          ...layer('ui'),
        ],
        'The domain is plain TypeScript and depends on no other layer (ADR-002).',
      ),
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage', 'navigator'],
    },
  },
  {
    files: ['src/app/application/**/*.ts'],
    ignores: specs,
    rules: forbid(
      ['@testing/*', ...layer('infrastructure'), ...layer('ui')],
      'The application layer depends only on the domain and its own ports (ADR-002).',
    ),
  },
  {
    files: ['src/app/infrastructure/**/*.ts'],
    ignores: specs,
    rules: forbid(['@testing/*', ...layer('ui')], 'Adapters do not depend on the UI (ADR-002).'),
  },
  {
    files: ['src/app/ui/**/*.ts'],
    ignores: specs,
    rules: forbid(
      ['@testing/*', ...layer('infrastructure')],
      'The UI talks to services, not to adapters (ADR-002).',
    ),
  },
]);
