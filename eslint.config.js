import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import vue from 'eslint-plugin-vue';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', 'api/drizzle/**', '.vercel/**'],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
    rules: {
      // TypeScript already reports unknown names, and this rule does not know browser globals.
      'no-undef': 'off',
    },
  },
  {
    rules: {
      curly: ['error', 'all'],
      'no-ternary': 'error',
      'no-nested-ternary': 'error',
      'no-unneeded-ternary': 'error',
      'no-unused-expressions': 'off',
      '@typescript-eslint/no-unused-expressions': 'error',
      '@typescript-eslint/explicit-function-return-type': 'error',
    },
  },
  prettier,
);
