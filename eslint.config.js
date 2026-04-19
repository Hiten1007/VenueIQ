/**
 * VenueIQ — ESLint Flat Configuration
 * ======================================
 * ESLint 9+ flat config format for consistent code quality
 * across backend (Node.js ESM) and frontend (browser) code.
 *
 * @see https://eslint.org/docs/latest/use/configure/configuration-files
 */

import globals from 'globals';

/** @type {import('eslint').Linter.Config[]} */
export default [
  // ─── Shared rules for all JavaScript files ───
  {
    files: ['src/**/*.js', 'public/js/**/*.js', 'tests/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.es2022
      }
    },
    rules: {
      // ── Error Prevention ──
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      'eqeqeq': ['error', 'always'],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-var': 'error',
      'prefer-const': 'warn',

      // ── Code Quality ──
      'curly': ['error', 'multi-line'],
      'default-case': 'warn',
      'dot-notation': 'warn',
      'no-duplicate-imports': 'error',
      'no-else-return': 'warn',
      'no-lonely-if': 'warn',
      'no-throw-literal': 'error',
      'no-useless-return': 'warn',
      'prefer-arrow-callback': 'warn',
      'prefer-template': 'warn',
      'object-shorthand': ['warn', 'always'],
      'no-param-reassign': ['warn', { props: false }],

      // ── Best Practices ──
      'no-multi-str': 'error',
      'no-new-wrappers': 'error',
      'no-proto': 'error',
      'no-self-compare': 'error',
      'no-sequences': 'error',
      'no-unmodified-loop-condition': 'warn',
      'radix': 'error'
    }
  },

  // ─── Node.js backend files ───
  {
    files: ['src/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.node
      }
    }
  },

  // ─── Browser frontend files ───
  {
    files: ['public/js/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        google: 'readonly',
        Accessibility: 'readonly',
        CrowdViz: 'readonly',
        AIChat: 'readonly',
        MapController: 'readonly',
        Charts: 'readonly',
        App: 'readonly',
        Attendee: 'readonly'
      }
    },
    rules: {
      // IIFE modules export globals — suppress false positives
      'no-unused-vars': ['warn', {
        argsIgnorePattern: '^_',
        varsIgnorePattern: '^(Accessibility|CrowdViz|AIChat|MapController|Charts|App|Attendee|_)',
        caughtErrorsIgnorePattern: '^_'
      }]
    }
  },

  // ─── Test files ───
  {
    files: ['tests/**/*.js'],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.jest
      }
    }
  },

  // ─── Config files (CJS) ───
  {
    files: ['jest.config.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        ...globals.node
      }
    }
  },

  // ─── Ignore patterns ───
  {
    ignores: ['node_modules/', 'coverage/', '*.min.js']
  }
];
