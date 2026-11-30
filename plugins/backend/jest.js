import {fixupPluginRules} from '@eslint/compat';
import jestPlugin from 'eslint-plugin-jest';
import jestFormatting from 'eslint-plugin-jest-formatting';
import jestRules from '../../rules/jest.js';

export default [
  {
    name: 'shelf/backend/jest/formatting',
    ...jestFormatting.configs.strict.overrides[0],
    // jest-formatting 3 still uses context.getSourceCode(), removed in ESLint 10.
    plugins: {'jest-formatting': fixupPluginRules(jestFormatting)},
  },
  {name: 'shelf/backend/jest/recommended', ...jestPlugin.configs['flat/recommended']},
  {name: 'shelf/backend/jest/style', ...jestPlugin.configs['flat/style']},
  {name: 'shelf/backend/jest/policy', rules: jestRules},
  {
    name: 'shelf/backend/jest/mock-casts',
    files: ['**/*.test.{ts,tsx}', '**/*mock?(s).{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "TSAsExpression[typeAnnotation.typeName.left.name='jest'][typeAnnotation.typeName.right.name='Mock']",
          message:
            "Don't cast to mock type with jest.Mock, use jest.mocked instead: https://jestjs.io/docs/mock-function-api/#jestmockedsource-options",
        },
      ],
    },
  },
];
