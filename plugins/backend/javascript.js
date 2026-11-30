import globals from 'globals';
import node from 'eslint-plugin-n';
import preferEs6 from '../../rules/prefer-es6.js';

export default {
  name: 'shelf/backend/javascript/policy',
  // Registered as `node` so that projects can configure its rules.
  plugins: {node},
  languageOptions: {
    globals: globals.node,
    parserOptions: {ecmaFeatures: {jsx: true}},
  },
  rules: {
    ...preferEs6,
    'comma-dangle': 'off',
    eqeqeq: ['error', 'smart'],
    'new-cap': 'error',
    'no-extend-native': 'error',
    'require-await': 'error',
    complexity: ['warn', {max: 5}],
    'no-nested-ternary': 'error',
    curly: ['error', 'all'],
    camelcase: [
      'error',
      {properties: 'never', ignoreGlobals: true, allow: ['hash_key', 'range_key']},
    ],
    'no-use-before-define': 'off',
    'arrow-body-style': ['error', 'as-needed', {requireReturnForObjectLiteral: true}],
    'id-length': ['warn', {min: 1, max: 22, properties: 'never'}],
    'no-unreachable': 'error',
    'no-restricted-syntax': [
      'error',
      {
        selector: "ObjectExpression > Property[key.name='accountId'] ~ SpreadElement",
        message: "Danger, this can overwrite 'accountId'. Rearrange the order.",
      },
    ],
  },
};
