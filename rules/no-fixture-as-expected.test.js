import assert from 'node:assert/strict';
import test from 'node:test';
import tsEslint from 'typescript-eslint';
import {RuleTester} from 'eslint';
import {testFiles} from '../common/files.js';
import frontend from '../presets/frontend.js';
import typescript from '../presets/typescript.js';
import {noFixtureExpectedRule} from './no-fixture-as-expected.js';

const enablesRule = config =>
  config.some(
    entry => entry.files === testFiles && entry.rules?.['shelf/no-fixture-as-expected'] === 'error'
  );

test('both presets enforce the rule for test files', () => {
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

const invalid = (code, ...reported) => {
  return {
    code,
    errors: reported.map(([line, column]) => {
      return {messageId: 'sharedFixture', line, column};
    }),
  };
};

ruleTester.run('no-fixture-as-expected', noFixtureExpectedRule, {
  valid: [
    // The expected fields are inline.
    `const rows = [{id: 'row-1'}];
     load.mockResolvedValue(rows);
     expect(await list()).toEqual([{id: 'row-1'}]);`,
    // toBe checks identity.
    `const row = {id: 'row-1'};
     expect(pick(row)).toBe(row);
     expect(run(row)).toBe(row.id);`,
    // Primitives.
    `const id = 'row-1';
     remove(id);
     expect(send).toHaveBeenCalledWith({id});`,
    `const {id} = {id: 'row-1'};
     remove(id);
     expect(send).toHaveBeenCalledWith({id});`,
    // it.each parameters.
    `it.each([[{id: 'row-1'}]])('saves %o', row => {
       save(row);
       expect(send).toHaveBeenCalledWith(row);
     });`,
    // Constants that only assertions read.
    `const expected = {id: 'row-1'};
     expect(first()).toEqual(expected);
     expect(second()).toEqual({row: expected});
     assert.deepEqual(third(), expected);
     assert.equal(fourth().id, expected.id);
     expect(fifth()).toContainEqual(expected);`,
    `const owner = {id: 'user-1'};
     const expected = {owner, count: 1};
     expect(first()).toEqual(owner);
     expect(second()).toEqual(expected);`,
    `const row = {id: 'row-1'};
     const matcher = expect.objectContaining(row);
     expect(first()).toEqual(row);
     expect(second()).toEqual([matcher]);`,
    // Literals that hold a function, a call or a new value.
    `const deps = {send: () => null};
     create(deps);
     expect(build).toHaveBeenCalledWith(deps);`,
    `const send = jest.fn();
     const deps = {send, retries: 2};
     create(deps);
     expect(build).toHaveBeenCalledWith(deps);`,
    `const {signal} = new AbortController();
     const options = {signal, timeout: 5000};
     load(options);
     expect(fetch).toHaveBeenCalledWith(options);`,
    `const row = {createdAt: new Date(0)};
     save(row);
     expect(send).toHaveBeenCalledWith(row);`,
    `const pending = Promise.resolve({id: 'row-1'});
     track(pending);
     expect(wait).toHaveBeenCalledWith(pending);`,
    // Builders and imported fixtures.
    `const row = makeRow('row-1');
     save(row);
     expect(send).toHaveBeenCalledWith(row);`,
    `import {MAX_ENTRIES, row} from './module.js';
     save(row);
     expect(send).toHaveBeenCalledWith({row, limit: MAX_ENTRIES});`,
    // Round trips.
    `const row = {id: 'row-1'};
     expect(decode(encode(row))).toEqual(row);
     expect(parse(format(row))).toStrictEqual(row);
     assert.deepEqual(JSON.parse(JSON.stringify(row)), row);`,
    // Empty literals, and variables that can change.
    `const rows = [];
     load.mockResolvedValue(rows);
     expect(await list()).toEqual(rows);`,
    `let row = {id: 'row-1'};
     save(row);
     expect(send).toHaveBeenCalledWith(row);`,
    // Another variable with the same name.
    `const row = {id: 'row-1'};
     const run = row => save(row);
     expect(send).toHaveBeenCalledWith(row);`,
    // The call number and calls in the expected value.
    `const counts = {first: 1};
     run(counts);
     expect(send).toHaveBeenNthCalledWith(counts.first, 'row-1');`,
    `const row = {id: 'row-1'};
     save(row);
     expect(send).toHaveBeenCalledWith(format(row));`,
    // Consts that refer to each other.
    `const first = [second];
     const second = [first];
     save(first);
     expect(send).toHaveBeenCalledWith(first);`,
  ],
  invalid: [
    invalid(
      `const rows = [{id: 'row-1'}, {id: 'row-2'}];
load.mockResolvedValue(rows);
expect(await list()).toEqual(rows);`,
      [3, 30]
    ),
    invalid(
      `const rows = [{id: 'row-1'}];
load.mockImplementation(async () => ({rows}));
expect(await list()).toStrictEqual({rows, total: rows.length});`,
      [3, 37],
      [3, 50]
    ),
    invalid(
      `const widget = {id: 'widget-1', size: {width: 2}} as const satisfies Widget;
create({...widget, title: 'Sales'});
expect(upload).toHaveBeenCalledWith('key', {body: [{...widget, isNew: true}]});
expect(upload).toHaveBeenLastCalledWith('key', widget.size!);
expect(upload).toHaveBeenNthCalledWith(1, 'key', widget as Widget);`,
      [3, 56],
      [4, 48],
      [5, 50]
    ),
    invalid(
      `const account = {id: 'account-1'};
const page = {from: 0, size: 5 * 10};
const request = {account, page};
await handler(request);
expect(getTerms).toHaveBeenCalledWith(expect.objectContaining({account, page}));`,
      [5, 64],
      [5, 73]
    ),
    invalid(
      `const event = {id: 'event-1'};
await expect(handler(event)).resolves.toBeUndefined();
await expect(publish(event)).resolves.toMatchObject({events: [event.id]});
expect(send).not.toHaveBeenCalledWith(event);`,
      [3, 63],
      [4, 39]
    ),
    invalid(
      `const items = [{id: 'item-1'}];
render(<List items={items} />);
expect(onChange).toHaveBeenCalledWith(items);`,
      [3, 39]
    ),
    invalid(
      `const props = {id: 'item-1'};
const view = <Item {...props} />;
expect(onSelect).toHaveBeenCalledWith(...[props]);`,
      [3, 43]
    ),
    invalid(
      `const id = 'row-1';
const base = {id, status: undefined, tags: ['a', , \`\${id}-tag\`]};
const row = {...base, level: -1};
assert.deepEqual(new Store(row).read(), {row});
new Store(row);
assert.deepStrictEqual(store.read(), row);`,
      [4, 42],
      [6, 38]
    ),
    invalid(
      `const rows = [{id: 'row-1'}];
seed(rows.map(row => row.id));
expect(await list()).toEqual(rows);`,
      [3, 30]
    ),
  ],
});
