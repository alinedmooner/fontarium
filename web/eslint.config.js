import js from '@eslint/js';
import { defineConfig } from 'eslint/config';
import jsdoc from 'eslint-plugin-jsdoc';
import solid from 'eslint-plugin-solid/configs/v2';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * ESLint flat config.
 *
 * - typescript-eslint strict, type-aware rules.
 * - eslint-plugin-solid with its Solid 2 rule set.
 * - eslint-plugin-jsdoc: every exported declaration needs a JSDoc block.
 */
export default defineConfig(
  {
    ignores: [
      'dist/**',
      'src/platform/font-meta/wasm/**',
      'src/platform/font-meta/generated/**',
      'src/platform/api/generated/**',
      'src/design-system/**',
      'file-routes.d.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: { allowDefaultProject: ['eslint.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ...solid,
  },
  jsdoc.configs['flat/recommended-typescript-error'],
  {
    files: ['src/**/*.{ts,tsx}', 'scripts/**/*.ts'],
    ignores: ['src/**/*.test.{ts,tsx}'],
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: {
            FunctionDeclaration: true,
            ArrowFunctionExpression: true,
            ClassDeclaration: true,
            MethodDefinition: true,
          },
          contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration', 'TSEnumDeclaration'],
        },
      ],
      'jsdoc/require-param': 'error',
      'jsdoc/require-returns': 'off',
      'jsdoc/tag-lines': ['error', 'any', { startLines: 1 }],
    },
  },
  {
    files: ['src/**/*.test.{ts,tsx}', 'e2e/**/*.ts'],
    rules: {
      'jsdoc/require-jsdoc': 'off',
      'jsdoc/require-param': 'off',
      'jsdoc/require-returns': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Testing Library queries are safe to destructure from render().
      '@typescript-eslint/unbound-method': 'off',
    },
  },
);
