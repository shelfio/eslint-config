import youDontNeedLodash from 'eslint-plugin-you-dont-need-lodash-underscore';
import shelfNoLodash from 'eslint-plugin-shelf-no-need-lodash-methods';
import rules from '../../rules/you-dont-need-lodash.js';

export default [
  {
    name: 'shelf/backend/lodash/native-alternatives',
    // The plugin only exports legacy presets; its rules work directly in flat config.
    plugins: {'you-dont-need-lodash-underscore': youDontNeedLodash},
    rules: {...youDontNeedLodash.configs.compatible.rules, ...rules},
  },
  {name: 'shelf/backend/lodash/shelf-methods', ...shelfNoLodash.configs.all},
];
