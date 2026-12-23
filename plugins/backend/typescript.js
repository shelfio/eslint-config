import tseslint from 'typescript-eslint';
import typeAssertions from '../../rules/consistent-type-assertions.js';
import consistentTypeImports from '../../rules/consistent-type-imports.js';
import typescriptRules from '../../rules/typescript.js';

export default [
  ...tseslint.configs.recommended,
  {
    name: 'shelf/backend/typescript/policy',
    rules: {
      ...typeAssertions,
      ...consistentTypeImports,
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-non-null-assertion': 'off',
      ...typescriptRules,
      '@typescript-eslint/max-params': ['error', {max: 4}],
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    name: 'shelf/backend/typescript/commonjs-configs',
    files: ['webpack.config.js', 'babel.config.js', 'next.config.js', 'draft.js'],
    rules: {
      '@typescript-eslint/no-var-requires': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    name: 'shelf/backend/typescript/test-types',
    files: ['**/*.test.ts', '**/*mock?(s).ts'],
    rules: {
      // Test callbacks and mocks do not need explicit types.
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    name: 'shelf/backend/typescript/type-files',
    files: ['**/types.ts', '**/types/**/*.ts'],
    rules: {'@typescript-eslint/no-unused-vars': 'off'},
  },
  {
    name: 'shelf/backend/typescript/json',
    files: ['**/*.json'],
    rules: {'@typescript-eslint/no-unused-expressions': 'off'},
  },
];
