// The Vitest counterpart of `rules/jest.js`. Keep the two policies in sync.
export default {
  'vitest/consistent-test-it': [
    'error',
    {
      fn: 'it',
      withinDescribe: 'it',
    },
  ],
  'vitest/expect-expect': [
    'warn',
    {
      assertFunctionNames: ['expect'],
    },
  ],
  // A title often starts with the name of the component under test, such as `describe('CoverPreview')`.
  'vitest/prefer-lowercase-title': 'off',
  'vitest/no-commented-out-tests': 'error',
  'vitest/no-duplicate-hooks': 'error',
  'vitest/no-large-snapshots': 'warn',
  'vitest/no-conditional-in-test': 'warn',
  'vitest/no-mocks-import': 'warn',
  'vitest/no-standalone-expect': 'warn',
  'vitest/no-done-callback': 'error',
  'vitest/no-test-return-statement': 'warn',
  'vitest/prefer-spy-on': 'warn',
  'vitest/prefer-todo': 'warn',
  // A bare `toThrow()` also passes on an unrelated error, such as a TypeError after the guard is removed.
  'vitest/require-to-throw-message': 'error',
  'vitest/valid-title': 'error',
  // Vitest takes a failure message as the second argument: `expect(value, message)`.
  'vitest/valid-expect': ['error', {maxArgs: 2}],
  'vitest/no-conditional-expect': 'off',
  // Their fixes change `toHaveBeenCalled()` and `toHaveBeenCalledOnce()` to checks for a call
  // without arguments, which breaks tests that call the mock with arguments.
  'vitest/prefer-called-with': 'off',
  'vitest/prefer-called-exactly-once-with': 'off',
};
