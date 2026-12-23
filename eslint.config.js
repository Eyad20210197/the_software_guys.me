import js from '@eslint/js';
import globals from 'globals';
export default [
  { ignores: ['**/node_modules/**', '**/.next/**', '**/coverage/**'] },
  js.configs.recommended,
  { files: ['**/*.js', '**/*.mjs'], languageOptions: { globals: globals.node } },
  { files: ['apps/web/src/lib/**/*.js'], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { files: ['apps/web/public/sw.js'], languageOptions: { globals: globals.serviceworker } },
  { files: ['apps/web/**/*.jsx'], languageOptions: {
    globals: { ...globals.browser, ...globals.node },
    parserOptions: { ecmaFeatures: { jsx: true } },
  }, rules: {
    'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z]', argsIgnorePattern: '^_' }],
  } },
];
