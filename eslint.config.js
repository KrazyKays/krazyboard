import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'test-results/', 'playwright-report/'] },
  js.configs.recommended,
  { files: ['js/**'], languageOptions: { globals: globals.browser } },
  { files: ['scripts/**', 'tests/**', '*.config.js'], languageOptions: { globals: globals.node } },
  // Les fonctions passées à page.evaluate s'exécutent dans le navigateur.
  { files: ['tests/e2e/**'], languageOptions: { globals: globals.browser } },
];
