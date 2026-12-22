import assert from 'node:assert/strict';
import test from 'node:test';
import tsEslint from 'typescript-eslint';
import {RuleTester} from 'eslint';
import frontend from '../presets/frontend.js';
import typescript from '../presets/typescript.js';
import {noTernaryPayloadRule} from './no-ternary-in-call-payload.js';

const enablesRule = config =>
  config.some(
    entry => entry.plugins?.shelf && entry.rules?.['shelf/no-ternary-in-call-payload'] === 'error'
  );

test('both presets enforce the rule', () => {
  assert.equal(enablesRule(frontend), true);
  assert.equal(enablesRule(typescript), true);
});

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    parser: tsEslint.parser,
    parserOptions: {ecmaFeatures: {jsx: true}},
    sourceType: 'module',
  },
});

const named = {messageId: 'named'};
const namedSpread = {messageId: 'namedSpread'};

ruleTester.run('no-ternary-in-call-payload', noTernaryPayloadRule, {
  valid: [
    'f(a ? b : c);',
    'const o = {k: c ? 1 : 2};',
    "f({label: `${a ? 'x' : 'y'}`});",
    'f({onClick: () => (a ? b : c)});',
    'const view = <X v={c ? 1 : 2} />;',
    `
      const status = isDone ? 'closed' : 'open';
      const ownerFields = ownerId ? {ownerId} : {};
      updateTask({id, status, ...ownerFields});
    `,
    'f({k: compute(c ? 1 : 2)});',
    'f([a, b], {k: value});',
    'f({k: a && b, ...(fields ?? {})});',
    {
      code: "const loadItem = vi.fn(() => Promise.resolve({id: hit ? 'item-1' : null}));",
      options: [{allowSingleLineArrowBodies: true}],
    },
  ],
  invalid: [
    {code: 'f({k: c ? 1 : 2});', errors: [named]},
    {code: 'new C({...(c ? {k} : {})});', errors: [named]},
    {code: 'f({a: {b: c ? 1 : 2}});', errors: [named]},
    {code: 'f({ids: [...(m ? [m] : [])]});', errors: [named]},
    {code: "rows.push({unit: c ? 'a' : 'b'});", errors: [named]},
    {code: 'f([c ? 1 : 2]);', errors: [named]},
    {code: 'f({k: (c ? 1 : 2) as number} satisfies Payload);', errors: [named]},
    {code: 'f({a: g({b: c ? 1 : 2})});', errors: [named]},
    {code: 'f({k: fallback ?? (c ? 1 : 2)});', errors: [named]},
    {code: 'f({k: (c ? a : b).id, n: -(c ? 1 : 2)});', errors: [named, named]},
    {code: 'f({...(id && {id})});', errors: [namedSpread]},
    {code: 'new C({...(c !== undefined && {c})});', errors: [namedSpread]},
    {
      code: `
        createRunner({
          store,
          ...(retryMs !== undefined ? {retryMs} : {}),
          label: group ? group.label : 'All',
        });
      `,
      errors: [named, named],
    },
    {
      code: "const loadItem = vi.fn(() => Promise.resolve({id: hit ? 'item-1' : null}));",
      errors: [named],
    },
    {
      code: `
        const loadItem = vi.fn(() =>
          Promise.resolve({
            id: hit ? 'item-1' : null,
          })
        );
      `,
      options: [{allowSingleLineArrowBodies: true}],
      errors: [named],
    },
  ],
});
