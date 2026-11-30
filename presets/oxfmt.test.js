import assert from 'node:assert/strict';
import test from 'node:test';
import config, {recommendedIgnorePatterns} from './oxfmt.js';

test('the oxfmt config keeps the Shelf formatting options', () => {
  assert.deepEqual(config, {
    printWidth: 100,
    singleQuote: true,
    bracketSpacing: false,
    trailingComma: 'es5',
    arrowParens: 'avoid',
    sortPackageJson: false,
  });
});

test('the oxfmt config ignores build and test output', () => {
  assert.deepEqual(recommendedIgnorePatterns, [
    '**/.next/**',
    '**/out/**',
    '**/build/**',
    '**/dist/**',
    '**/coverage/**',
    '**/next-env.d.ts',
  ]);
});
