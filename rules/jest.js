export default {
  'jest/consistent-test-it': [
    'error',
    {
      fn: 'it',
      withinDescribe: 'it',
    },
  ],
  'jest/expect-expect': [
    'warn',
    {
      assertFunctionNames: ['expect'],
    },
  ],
  // A title often starts with the name of the component under test, such as `describe('CoverPreview')`.
  'jest/prefer-lowercase-title': 'off',
  'jest/no-commented-out-tests': 'error',
  'jest/no-duplicate-hooks': 'error',
  'jest/no-export': 'error',
  'jest/no-large-snapshots': 'warn',
  'jest/no-conditional-in-test': 'warn',
  'jest/no-mocks-import': 'warn',
  'jest/no-standalone-expect': 'warn',
  'jest/no-done-callback': 'error',
  'jest/no-test-return-statement': 'warn',
  'jest/prefer-called-with': 'warn',
  'jest/prefer-spy-on': 'warn',
  'jest/prefer-todo': 'warn',
  // A bare `toThrow()` also passes on an unrelated error, such as a TypeError after the guard is removed.
  'jest/require-to-throw-message': 'error',
  'jest/valid-title': 'error',
  'jest/no-conditional-expect': 'off',
  'jest/prefer-to-be': 'off',
};
