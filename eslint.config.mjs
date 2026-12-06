import js from '@eslint/js';
import angular from 'angular-eslint';
import prettier from 'eslint-config-prettier';
import cypress from 'eslint-plugin-cypress';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * Zasady testów z README egzekwuje linter, a nie pamięć recenzenta.
 * Specy nie znają selektorów CSS - do DOM-u sięgają przez zapytania z support/.
 */
const noRawSelectors = [
  {
    selector:
      "CallExpression[callee.object.name='cy'][callee.property.name='get'][arguments.0.type='Literal'][arguments.0.value=/^[^@]/]",
    message: "Użyj cy.getByCy('...'). cy.get() w specach służy tylko do aliasów ('@alias').",
  },
  {
    selector:
      "CallExpression[callee.property.name=/^(find|filter|closest|children|parent|parents|siblings|not)$/][arguments.0.type='Literal']",
    message: 'Selektory CSS należą do support/. W specach używaj getByCy() i zapytań domenowych.',
  },
];

export default defineConfig(
  { ignores: ['**/dist', '**/coverage', '**/.angular', '**/artifacts', '**/node_modules'] },

  {
    files: ['**/*.{js,mjs}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },

  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended, tseslint.configs.stylistic],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-definitions': 'off',
    },
  },

  {
    files: ['apps/web/src/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'hd', style: 'kebab-case' },
      ],
    },
  },
  {
    files: ['apps/web/src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },

  {
    files: ['e2e/**/*.ts', 'apps/web/**/*.cy.ts', 'apps/web/cypress/**/*.ts'],
    extends: [cypress.configs.recommended],
    rules: {
      'cypress/no-unnecessary-waiting': 'error',
      'cypress/no-force': 'error',
      'cypress/no-pause': 'error',
      'cypress/no-debug': 'error',
      'cypress/assertion-before-screenshot': 'error',
      // Asercje chai (`expect(x).to.be.true`) są wyrażeniami, nie wywołaniami.
      '@typescript-eslint/no-unused-expressions': 'off',
      // Cypress rozszerza typy przez `declare global { namespace Cypress }`.
      '@typescript-eslint/no-namespace': 'off',
    },
  },
  {
    files: ['e2e/specs/**/*.cy.ts', 'e2e/visual/**/*.cy.ts', 'apps/web/**/*.cy.ts'],
    rules: { 'no-restricted-syntax': ['error', ...noRawSelectors] },
  },

  prettier,
);
