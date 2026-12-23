# @shelf/eslint-config

## Style Guide

Read our [style guide](./docs/style-guide.md)

## Install

```bash
$ pnpm add --save-dev --save-exact @shelf/eslint-config
```

## Usage

The ESLint configs leave formatting to Oxfmt. Use them together with the Oxfmt config below.

### Backend

```js
import tsConfig from '@shelf/eslint-config/typescript.js';

export default [...tsConfig];
```

The preset is composed from named modules in `plugins/backend/`: Lodash, TypeScript,
JavaScript, imports, stylistic, Jest, and Shelf rules.

### Frontend

```js
import frontend from '@shelf/eslint-config/frontend.js';

export default frontend;
```

The preset is composed from named modules in `plugins/frontend/`: ESLint, TypeScript,
Lodash, imports, Jest or Vitest, React, Testing Library, Sonar, and Shelf rules. Each module owns its rules and file overrides. The entrypoints are in `presets/`, and the package exports them as `typescript.js`, `frontend.js`, and `oxfmt.js`. `frontend.js` is
the entrypoint for frontend projects using JavaScript or TypeScript.

This ESLint 10 preset matches JavaScript and TypeScript source files, detects React,
and keeps formatting separate. Run Oxfmt and the TypeScript checker as separate checks.
It uses the TypeScript syntax parser without building a TypeScript type graph.

typescript-eslint does not support TypeScript 7. This package installs TypeScript 6
as `@typescript/typescript6` for typescript-eslint, so your project can use TypeScript 7
for its own checker. With pnpm, typescript-eslint resolves its `typescript` peer from
this package. Plugins that your project installs itself still resolve TypeScript from
your project.

The default keeps Rules of Hooks and exhaustive dependency checks. React Compiler
diagnostics perform another parse and compiler analysis; enable them explicitly when needed:

```js
import frontend, {reactCompiler} from '@shelf/eslint-config/frontend.js';

export default [...frontend, reactCompiler];
```

#### Jest or Vitest

`frontend.js` runs the Vitest rules (`@vitest/eslint-plugin`) when the
`package.json` in the current directory has `vitest` in `dependencies` or
`devDependencies`. Otherwise, it runs the Jest rules. `typescript.js` always runs
the Jest rules.

When ESLint runs from another directory, such as the root of a monorepo, set the
test framework explicitly:

```js
import {defineFrontendConfig} from '@shelf/eslint-config/frontend.js';

export default defineFrontendConfig({testFramework: 'vitest'});
```

Add app-specific ignores and genuine policy exceptions after the preset. Consumer
overrides win, so remove obsolete compiler-rule `off` overrides when enabling the compiler.
Test-specific analysis runs in test/mock files. Test filename suffixes are
`.test`, `.spec`, `_test`, and `_spec`; names such as `useConnectionTest.tsx` stay
in production scope. Production JSX retains the `consistent-data-testid` naming
check. Custom test directory conventions can opt rules back in through a file-scoped
override.

The preset excludes AWS/CDK infrastructure checks and 28 Sonar rules that do nothing
without a TypeScript program. Use a separate appropriate configuration for infrastructure
code. Adding type-aware linting later requires an explicit rule review; do not assume
these disabled rules reactivate when setting `projectService`.

The frontend preset omits Sonar's `no-dead-store` and `no-redundant-assignments`
data-flow checks, plus the core `no-useless-assignment` check that ESLint 10
recommends. `@typescript-eslint/no-unused-vars` owns unused variables and
imports; `no-var` owns variable declaration policy. Their Sonar counterparts are
disabled. These checks cover type files and JavaScript configs too; the old blanket
unused-variable exemption for `types.ts` and `types/**` does not apply to this preset.
Consumer overrides can still add deliberate exceptions.

### Migrate from 9.x

- `typescript-no-prettier.js` is now `typescript.js`. The rules do not change.
- `frontend-typescript-no-prettier.js` and `base-no-prettier.js` are removed. Use
  `frontend.js`. To keep the React Compiler diagnostics, add `reactCompiler`.

## Oxfmt

Install `oxfmt`, and add an `oxfmt.config.ts` that extends the shared config:

```ts
export {default} from '@shelf/eslint-config/oxfmt.js';
```

Oxfmt reads `.gitignore`, so it does not format build and test output. To ignore other files, spread the config and add `ignorePatterns`.

The package types the import, so `oxfmt.config.ts` can stay in the TypeScript project.

## Remote Mutations

Frontend configs enforce `shelf/prefer-swr-mutation`. The rule reports React loading state that is manually toggled around an awaited `fetch`, Axios call, or Shelf API/client call:

```tsx
// Incorrect
const [isSaving, setIsSaving] = useState(false);

const save = async () => {
  setIsSaving(true);
  try {
    await ContentApi.save();
  } finally {
    setIsSaving(false);
  }
};
```

Use the mutation lifecycle as the source of truth instead:

```tsx
const {trigger: save, isMutating: isSaving} = useSWRMutation('save-content', () =>
  ContentApi.save()
);
```

Local UI state and asynchronous work that does not call a remote API remain valid.

## Named call payloads

Both presets enforce `shelf/no-ternary-in-call-payload`. The rule reports a ternary inside an object or array literal that is passed to a call or constructor, including nested fields, array entries, values such as `fallback ?? (c ? a : b)`, and conditional spreads written with `?:` or `&&`:

```ts
// Incorrect
updateTask({
  id,
  status: isDone ? 'closed' : 'open',
  ...(ownerId ? {ownerId} : {}),
  ...(dueAt && {dueAt}),
});
```

Name the result in a const before the call, then pass it by shorthand or spread the named object. Keep omitted keys omitted:

```ts
const status = isDone ? 'closed' : 'open';
const ownerFields = ownerId ? {ownerId} : {};
const dueFields = dueAt ? {dueAt} : {};

updateTask({id, status, ...ownerFields, ...dueFields});
```

A ternary passed directly as an argument, a standalone object, template interpolation, JSX props, and functions inside the payload remain valid. Each nested call is checked on its own. In test files, a call that is the whole body of a one-line arrow, such as `vi.fn(() => Promise.resolve({id: hit ? 'item-1' : null}))`, is allowed.

To adopt the rule in a project with existing hits, record them in `eslint-suppressions.json` and fix them over time:

```sh
eslint . --suppress-rule shelf/no-ternary-in-call-payload
```

## Fixed text without regexes

Both presets enforce `shelf/no-literal-regex`. The rule reports an inline regex that holds only fixed text, with an optional leading `^` and trailing `$`:

```ts
// Incorrect
const isJob = /^job:/.test(id);
const base = url.replace(/\/$/, '');
const slug = name.replace(/-/g, '_');
expect(message).toMatch(/saved/);
assert.throws(run, /Missing key/);
```

Use string methods, string matchers, or the full error message instead:

```ts
const isJob = id.startsWith('job:');
const base = url.endsWith('/') ? url.slice(0, -1) : url;
const slug = name.replaceAll('-', '_');
expect(message).toContain('saved');
assert.throws(run, {message: 'Missing key "id"'});
```

The rule checks `.test()`, `.replace()`, `.replaceAll()`, `.split()`, `toMatch`, `toThrow`, `toThrowError`, `expect.stringMatching`, and `assert.match`, `doesNotMatch`, `throws`, and `rejects`. A regex with a quantifier, class, group, alternation, or the `i`, `m`, `s`, or `y` flag remains valid. `String#match`, `new RegExp`, and other APIs that take a regex, such as `getByText`, remain valid too.

To adopt the rule in a project with existing hits, record them in `eslint-suppressions.json` and fix them over time:

```sh
eslint . --suppress-rule shelf/no-literal-regex
```

## Independent expected values

Both presets enforce `shelf/no-fixture-as-expected` in test files. The rule reports a const that holds plain data when the test passes it in as input and also expects it back. One edit or in-place mutation of the fixture then changes both sides of the assertion:

```ts
// Incorrect
const rows = [{id: 'row-1', title: 'Refunds'}];

load.mockResolvedValue(rows);
expect(await listRows()).toEqual(rows);
```

Write the expected fields inline. Use `expect.any(Object)` for nested data that the test is not about:

```ts
const rows = [{id: 'row-1', title: 'Refunds'}];

load.mockResolvedValue(rows);
expect(await listRows()).toEqual([{id: 'row-1', title: 'Refunds'}]);
```

The rule checks the expected value of `toEqual`, `toStrictEqual`, `toMatchObject`, `toHaveBeenCalledWith`, `toHaveBeenLastCalledWith`, `toHaveBeenNthCalledWith`, `assert.deepEqual`, and `assert.deepStrictEqual`, including members, spreads, and nested fields. `toBe`, primitives, `it.each` parameters, constants that only assertions read, and round trips such as `expect(decode(encode(row))).toEqual(row)` remain valid. A const that holds a function, a call, or a `new` value, such as a mock or an `AbortSignal`, remains valid too. The rule does not see fixtures that come from a builder call or an import.

To adopt the rule in a project with existing hits, record them in `eslint-suppressions.json` and fix them over time:

```sh
eslint . --suppress-rule shelf/no-fixture-as-expected
```

## UI Test Doubles

The frontend preset enforces `shelf/no-ui-test-doubles` in files with a `.test`, `.spec`, `_test`, or `_spec` suffix. The rule reports a module mock that replaces an app component, an app hook, or SWR. Such a test stays green when the real control, pending state, or rendered result breaks:

```tsx
// Incorrect
vi.mock('swr', () => ({default: () => ({data: {name: 'Ada'}})}));
vi.mock('./SaveButton', () => ({SaveButton: () => <button>Save</button>}));
vi.mock('@/hooks/useProfile');
```

Render the real component, hook, and SWR. Mock the API method, router, or browser boundary instead:

```tsx
vi.mock('@/lib/api', () => ({ProfileApi: {get: vi.fn(), save: vi.fn()}}));

vi.mocked(ProfileApi.get).mockResolvedValue({name: 'Ada'});
render(<Profile />);
await userEvent.click(await screen.findByRole('button', {name: 'Save'}));

expect(await screen.findByText('Saved')).toBeVisible();
```

The rule checks `mock` and `doMock` of `vi` and `jest`, with a string or an `import('…')` specifier. It reports:

- any mock of `swr` or `swr/*`;
- a factory for a local module (`./`, `../`, `@/`, `~/`) that returns an object with a `use*` hook, or with a component set to a function or `vi.fn(function)`. A `default` export has the name of its module;
- a factory for a package path that ends in `/data-hooks` and returns an object with a `use*` hook;
- a local `use*` module mocked without a factory.

Mocks of API objects, local helpers, and third-party components remain valid, and so do shared mock files. When a local module is itself a boundary, such as a browser bridge, list its exact specifier in `allow`:

```js
export default [
  ...frontend,
  {
    files: ['**/*.test.{ts,tsx}'],
    rules: {'shelf/no-ui-test-doubles': ['error', {allow: ['@/platform/useBridge']}]},
  },
];
```

To adopt the rule in a project with existing hits, run ESLint on the paths of your lint script, such as `src`. Record the hits in `eslint-suppressions.json` and fix them over time:

```sh
eslint src --suppress-rule shelf/no-ui-test-doubles
```

## Named optional inputs

Both presets allow at most four parameters (`@typescript-eslint/max-params`) and enforce `shelf/no-placeholder-arguments`. The rule reports an `undefined` argument that a call passes only to reach a later argument:

```ts
// Incorrect
import {setTimeout} from 'node:timers/promises';
import {loadReport} from './load-report';

const formatPrice = (amount: number, currency = 'USD', digits = 2) => {};

await loadReport(id, undefined, {limit: 5});
await setTimeout(500, undefined, {signal});
formatPrice(10, undefined, 0);
```

Take the optional inputs as one named options object. For a timer, use `scheduler.wait`:

```ts
import {scheduler} from 'node:timers/promises';
import {loadReport} from './load-report';

const formatPrice = (amount: number, {currency = 'USD', digits = 2} = {}) => {};

await loadReport(id, {limit: 5});
await scheduler.wait(500, {signal});
formatPrice(10, {digits: 0});
```

The rule checks calls of a plain name that is:

- imported from a local module (`./`, `../`, `@/`, `~/`, `src/`). In test files these calls are allowed, because `undefined` is often the case under test;
- a function of the same file whose parameter there is optional or has a default;
- `setTimeout` from `timers/promises`, under any local name, when its options hold only `signal`.

Method calls, constructors, package imports, a trailing `undefined`, and a required `T | undefined` parameter of a function in the same file remain valid. When the project has other import prefixes for its own modules, list them in `modules`. Keep `allowImported` for test files:

```js
const modules = ['#lib/'];

export default [
  ...tsConfig,
  {rules: {'shelf/no-placeholder-arguments': ['error', {modules}]}},
  {
    files: ['**/*.test.ts'],
    rules: {'shelf/no-placeholder-arguments': ['error', {modules, allowImported: true}]},
  },
];
```

If your config enables the core `max-params` rule, remove it: both rules report the same function.

To adopt the rules in a project with existing hits, record them in `eslint-suppressions.json` and fix them over time:

```sh
eslint . --suppress-rule @typescript-eslint/max-params --suppress-rule shelf/no-placeholder-arguments
```

## Rule inspection

```sh
pnpm inspect-config
```

`npx` runs the pinned ESLint inspector without installing it. The inspector shows which named module enables or overrides each
rule.

The frontend preset does not load `@stylistic` or enforce Jest
blank-line padding. Oxfmt owns whitespace formatting; the former custom blank-line
grouping requirements are intentionally removed. Import ordering remains an ESLint
policy until consumers configure equivalent Oxfmt sorting.

## Publish

Set the new version in `package.json` and add it to `CHANGELOG.md`. When the change merges to `master`, CI publishes the version to npm.

## License

MIT © [Shelf](https://shelf.io)
