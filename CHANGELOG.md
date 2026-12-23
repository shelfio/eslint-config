## 12.0.0

- **Breaking:** `typescript.js` enforces `@typescript-eslint/max-params` with a maximum of 4, as `frontend.js` does. Take the other inputs as one named options object. If your config enables the core `max-params` rule, remove it: both rules report the same function. To record the current hits in `eslint-suppressions.json`, run `eslint . --suppress-rule @typescript-eslint/max-params`.
- **Breaking:** both presets enforce `shelf/no-placeholder-arguments`. It reports an `undefined` argument before a later argument, such as `loadReport(id, undefined, {limit})`, when the function comes from a local module or is in the same file with an optional parameter there. Take the optional inputs as one named options object. It also reports `setTimeout(ms, undefined, {signal})` from `timers/promises`: use `scheduler.wait(ms, {signal})`. Test files can pass `undefined` to imported functions. List other import prefixes of local modules in the `modules` option. To record the current hits, run `eslint . --suppress-rule shelf/no-placeholder-arguments`.

## 11.0.0

- **Breaking:** both presets enforce `shelf/no-ternary-in-call-payload`. It reports a ternary inside an object or array literal passed to a call or constructor, including nested fields, array entries, values such as `fallback ?? (c ? a : b)`, and conditional spreads written with `?:` or `&&`. Name the result in a const before the call. To keep the current hits, run `eslint . --suppress-rule shelf/no-ternary-in-call-payload`.
- **Breaking:** both presets enforce `shelf/no-literal-regex`. It reports an inline regex that holds only fixed text, such as `/^job:/.test(id)`, `path.replace(/\/$/, '')`, or `expect(text).toMatch(/saved/)`. Use string methods and string matchers instead. To record the current hits in `eslint-suppressions.json`, run `eslint . --suppress-rule shelf/no-literal-regex`.
- **Breaking:** `jest/require-to-throw-message` and `vitest/require-to-throw-message` are errors. A bare `toThrow()` passes on any error, so the test stays green when the guard it names is removed. Pass the expected message, a pattern or an error class. `not.toThrow()` does not change.
- **Breaking:** both presets enforce `shelf/no-fixture-as-expected` in test files. It reports a const of plain data that a test passes in as input and also expects back in `toEqual`, `toStrictEqual`, `toMatchObject`, `toHaveBeenCalledWith`, `toHaveBeenLastCalledWith`, `toHaveBeenNthCalledWith`, `assert.deepEqual`, or `assert.deepStrictEqual`. Write the expected fields inline. Record existing places with `eslint . --suppress-rule shelf/no-fixture-as-expected`.
- **Breaking:** `frontend.js` enforces `shelf/no-ui-test-doubles` in `.test`, `.spec`, `_test`, and `_spec` files. It reports `vi.mock` and `jest.mock` calls that replace SWR, an app component, or an app hook. Render the real code and mock the API method, router, or browser boundary instead. List local boundary modules in the `allow` option. To upgrade, run ESLint on the paths of your lint script with `--suppress-rule shelf/no-ui-test-doubles` and commit `eslint-suppressions.json`.

## 10.0.3

- Let `vitest/valid-expect` take a failure message as the second argument: `expect(value, message)`.

## 10.0.2

- Disable `vitest/prefer-lowercase-title` and `jest/prefer-lowercase-title`. A test title often starts with the name of the component under test, such as `describe('CoverPreview')`.

## 10.0.1

- Disable `vitest/prefer-called-with` and `vitest/prefer-called-exactly-once-with`. Their fixes change `toHaveBeenCalled()` and `toHaveBeenCalledOnce()` to `toHaveBeenCalledWith()` and `toHaveBeenCalledExactlyOnceWith()`, which also check that the call has no arguments. `eslint --fix` then breaks tests that call the mock with arguments. `jest/prefer-called-with` does not change, because it has no fix.

## 10.0.0

- **Breaking:** remove `recommendedIgnorePatterns` from `oxfmt.js`. Oxfmt reads `.gitignore`, which already ignores build and test output. Remove `...recommendedIgnorePatterns` from the project Oxfmt config.
- `typescript.js` is composed from named modules in `plugins/backend/`, as `frontend.js` is from `plugins/frontend/`. The effective rules do not change.
- **Breaking:** the package has an `exports` map. Import only `@shelf/eslint-config`, `/typescript.js`, `/frontend.js`, and `/oxfmt.js`; other files are private.
- `frontend.js` runs the Vitest rules when the project depends on `vitest`, and the Jest rules otherwise. `defineFrontendConfig({testFramework})` sets the test framework explicitly.
- **Breaking:** remove `frontend-typescript-no-prettier.js` and `base-no-prettier.js`. Use `frontend.js`. To keep the React Compiler diagnostics, add `reactCompiler`.
- **Breaking:** rename `typescript-no-prettier.js` to `typescript.js`. The package `main` is now `typescript.js`. The rules do not change.
- **Breaking:** remove the `eslint-config-prettier` dependency. Oxfmt owns formatting, and the configs do not enable rules that conflict with it.

- Add the `frontend.js` preset for ESLint 10. One module in `plugins/` owns the rules and file overrides of each plugin. The preset uses the TypeScript syntax parser without a type graph; run Oxfmt and the TypeScript checker as separate checks.
- Add the opt-in `reactCompiler` config for the React Compiler diagnostics. Import it from `frontend.js`.
- `frontend.js` makes `import/no-default-export` and `barrel-files/avoid-barrel-files` errors. Framework entry points, Storybook files, and tool configs can keep their default exports.
- typescript-eslint now runs on TypeScript 6 that this package installs (`@typescript/typescript6`). A project can use TypeScript 7 for its own checker. This works with pnpm, which resolves the `typescript` peer of the typescript-eslint packages from this package.
- Update the dependencies. `eslint-plugin-sonarjs` 4.2.2 adds `sonarjs/no-debounce-throttle-in-render` to its recommended rules: it reports a debounced or throttled function that a component creates again on each render. The preset no longer enables `sonarjs/no-mixed-completion-style`, because Sonar removed it from its recommended rules.

## 9.1.0

- `no-restricted-imports` no longer blocks `natural-orderby`. `@shelf/fast-natural-order-by` 2.0.0 only re-exports it, so import `natural-orderby` directly. The `javascript-natural-sort` message now recommends `natural-orderby`.

## 9.0.0

- Add the shared Oxfmt config as `@shelf/eslint-config/oxfmt.js`, with types in `oxfmt.d.ts`. It replaces `@shelf/prettier-config/oxfmt`: change the import in `oxfmt.config.ts` and remove `@shelf/prettier-config`.
- **Breaking:** remove the Prettier entrypoints `base.js`, `typescript.js`, and `frontend-typescript.js`, and the `eslint-plugin-prettier` dependency. `prettier` is no longer a peer dependency. Use `typescript-no-prettier.js` or `frontend-typescript-no-prettier.js` with Oxfmt.
- **Breaking:** the package `main` is now `typescript-no-prettier.js` instead of `base.js`.

## 8.0.0

- `common/overrides.js` no longer lists `*wallaby.config.js` in `allowRequireInConfigs`. Shelf repositories do not use Wallaby anymore.
- **Breaking:** `typescript-no-prettier.js` now enforces `curly` (`all`) again. `eslint-config-prettier` turned it off, so repos on Oxfmt accepted `if` statements without braces. Run `eslint --fix`, then Oxfmt, to add the braces.

## 7.0.0

- **Breaking:** Frontend configs now enforce `shelf/prefer-swr-mutation` for manually managed remote loading state.

## 3.0.0

Override recommended no explicit type any in tests

## 2.0.0

Removed separate file for testing-library, added testing-library rules to `frontend-typescript.js`.
Extended `frontend.js` in `frontend-typescript.js` and `frontend-typescript-vue.js`.

## 1.0.0

Breaking changes of the eslint-config-prettier 8.0.0
