import {fixupPluginRules} from '@eslint/compat';
import importPlugin from 'eslint-plugin-import';
import importOrder from '../../rules/import-order.js';
import sortImports from '../../rules/sort-imports.js';
import restrictedPackages from '../../rules/restricted-packages-import.js';

export default {
  name: 'shelf/backend/imports/policy',
  // eslint-plugin-import 2 still reads context.parserOptions, removed in ESLint 10.
  plugins: {import: fixupPluginRules(importPlugin)},
  settings: {'import/internal-regex': '^@shelf/'},
  rules: {...importOrder, ...sortImports, ...restrictedPackages},
};
