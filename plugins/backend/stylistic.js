import stylistic from '@stylistic/eslint-plugin';
import paddingLineRules from '../../rules/padding-line-between-statements.js';

export default {
  name: 'shelf/backend/stylistic/policy',
  plugins: {'@stylistic': stylistic},
  rules: {
    ...paddingLineRules,
    '@stylistic/multiline-comment-style': ['error', 'separate-lines'],
  },
};
