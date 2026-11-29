'use strict';

const js = require('@eslint/js');

const nodeGlobals = {
  require: 'readonly', module: 'writable', process: 'readonly', console: 'readonly',
  __dirname: 'readonly', fetch: 'readonly', AbortSignal: 'readonly',
};
const browserGlobals = { document: 'readonly', fetch: 'readonly', window: 'readonly', console: 'readonly' };

module.exports = [
  { ignores: ['node_modules/'] },
  js.configs.recommended,
  { files: ['**/*.js'], languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals } },
  { files: ['public/**/*.js'], languageOptions: { sourceType: 'module', globals: browserGlobals } },
];