import assert from 'node:assert/strict';
import test from 'node:test';
import {ESLint} from 'eslint';
import typescriptConfig from './typescript.js';

const resolvedRule = async (config, rule, filePath = 'src/index.ts') => {
  const eslint = new ESLint({overrideConfigFile: true, overrideConfig: config});
  const resolved = await eslint.calculateConfigForFile(filePath);

  return resolved.rules[rule];
};

test('the typescript config requires braces around every block', async () => {
  assert.deepEqual(await resolvedRule(typescriptConfig, 'curly'), [2, 'all']);
});

test('the typescript config requires named ternary results in call payloads', async () => {
  const rule = 'shelf/no-ternary-in-call-payload';

  assert.equal((await resolvedRule(typescriptConfig, rule))[0], 2);
  assert.deepEqual(await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'), [
    2,
    {allowSingleLineArrowBodies: true},
  ]);
});

test('the typescript config requires an expected error in toThrow', async () => {
  const rule = 'jest/require-to-throw-message';

  assert.equal((await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'))[0], 2);
});

test('the typescript config rejects test input as the expected value in test files only', async () => {
  const rule = 'shelf/no-fixture-as-expected';

  assert.equal(await resolvedRule(typescriptConfig, rule), undefined);
  assert.equal((await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'))[0], 2);
});

test('the typescript config rejects regexes that hold only fixed text', async () => {
  const rule = 'shelf/no-literal-regex';

  assert.equal((await resolvedRule(typescriptConfig, rule))[0], 2);
  assert.equal((await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'))[0], 2);
});

test('the typescript config allows four parameters at most', async () => {
  const rule = '@typescript-eslint/max-params';

  assert.deepEqual(await resolvedRule(typescriptConfig, rule), [2, {max: 4}]);
  assert.deepEqual(await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'), [2, {max: 4}]);
});

test('the typescript config rejects placeholder arguments and lets tests pass them to imports', async () => {
  const rule = 'shelf/no-placeholder-arguments';

  assert.deepEqual(await resolvedRule(typescriptConfig, rule), [
    2,
    {allowImported: false, modules: []},
  ]);
  assert.deepEqual(await resolvedRule(typescriptConfig, rule, 'src/index.test.ts'), [
    2,
    {allowImported: true, modules: []},
  ]);
});
