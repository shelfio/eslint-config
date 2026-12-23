import assert from 'node:assert/strict';
import test from 'node:test';
import tsEslint from 'typescript-eslint';
import {RuleTester} from 'eslint';
import frontend from '../presets/frontend.js';
import typescript from '../presets/typescript.js';
import {noPlaceholderRule} from './no-placeholder-arguments.js';

const enablesRule = config =>
  config.some(
    entry => entry.plugins?.shelf && entry.rules?.['shelf/no-placeholder-arguments'] === 'error'
  );

test('both presets enforce the rule', () => {
  assert.equal(enablesRule(frontend), true);
  assert.equal(enablesRule(typescript), true);
});

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    parser: tsEslint.parser,
    sourceType: 'module',
  },
});

const placeholder = code => {
  return {code, errors: [{messageId: 'placeholder'}]};
};

const timer = code => {
  return {code, errors: [{messageId: 'timer'}]};
};

ruleTester.run('no-placeholder-arguments', noPlaceholderRule, {
  valid: [
    // Named options, and undefined that skips nothing.
    `import {loadReport} from './report'; loadReport(id, {limit: 5});`,
    `import {loadReport} from './report'; loadReport(id, undefined);`,
    `import {loadReport} from './report'; loadReport(id, undefined, undefined);`,
    // Methods and constructors.
    `import {reports} from './reports'; reports.load(id, undefined, {limit: 5});`,
    `import {Report} from './report'; new Report(id, undefined, {limit: 5});`,
    // Packages, globals, and an import without a module specifier.
    `import {sendCommand} from '@acme/sdk'; sendCommand(id, undefined, {limit: 5});`,
    `setTimeout(run, undefined, id);`,
    `loadReport(id, undefined, {limit: 5});`,
    `import load = Reports.load; load(id, undefined, {limit: 5});`,
    // Timers that need more than a signal, or that resolve with a value.
    `import {setTimeout} from 'node:timers/promises'; setTimeout(5, undefined, {ref: false});`,
    `import {setTimeout} from 'node:timers/promises'; setTimeout(5, undefined, {signal, ref: false});`,
    `import {setTimeout} from 'node:timers/promises'; setTimeout(5, undefined, options);`,
    `import {setTimeout} from 'node:timers/promises'; setTimeout(5, undefined, {...options});`,
    `import {setTimeout} from 'node:timers/promises'; setTimeout(5, 'late', {signal});`,
    `import {setImmediate} from 'node:timers/promises'; setImmediate(5, undefined, {signal});`,
    `import {scheduler} from 'node:timers/promises'; scheduler.wait(5, {signal});`,
    // The caller must pass a required parameter of the same file.
    `function build(id: string, owner: string | undefined, limit: number) {}
     build('a', undefined, 5);`,
    `const build = (id: string, owner: string | undefined, limit = 5) => {};
     build('a', undefined, 5);`,
    `function build(id: string, ...rest: unknown[]) {}
     build('a', undefined, 5);`,
    `function build(this: Job, id: string, owner: string | undefined, limit?: number) {}
     build('a', undefined, 5);`,
    // One overload requires the argument.
    `function build(id: string, owner: string | undefined, limit: number): void;
     function build(id: string, owner?: string, limit?: number) {}
     build('a', undefined, 5);`,
    // A spread moves the argument to a required parameter, or its length is unknown.
    `function build(id = 'a', team = 'b', owner: string | undefined, limit = 5) {}
     build(...(['a', 'b'] as const), undefined, 5);`,
    `function build(id: string, owner?: string, limit = 5) {}
     build(...getKey(), undefined, 5);`,
    `function build(id: string, owner?: string, limit = 5) {}
     const key = [...ids] as const;
     build(...key, undefined, 5);`,
    // The callee is not a function that the file defines.
    `const run = (build, owner?: string) => build(id, undefined, 5);`,
    `const {build = (id, owner = '', limit = 5) => {}} = tools; build('a', undefined, 5);`,
    `const build = createBuilder(); build('a', undefined, 5);`,
    // Test files can pass undefined to the imported function under test.
    {
      code: `import {loadReport} from './report'; loadReport(id, undefined, {limit: 5});`,
      options: [{allowImported: true}],
    },
  ],
  invalid: [
    // Local modules.
    placeholder(`import {loadReport} from './report'; loadReport(id, undefined, {limit: 5});`),
    placeholder(`import {loadReport} from '..'; loadReport(id, undefined, {limit: 5});`),
    placeholder(`import {loadReport} from '../report.js'; loadReport(undefined, 5);`),
    placeholder(`import loadReport from '@/report'; loadReport(id, undefined, 5);`),
    placeholder(`import {load as loadReport} from '~/report'; loadReport(id, undefined, 5);`),
    placeholder(`import {loadReport} from 'src/report'; loadReport(id, undefined, 5);`),
    placeholder(
      `import {loadReport} from './report'; class A { rows = loadReport(undefined, 5); }`
    ),
    // Several placeholders in one call are one problem.
    placeholder(`import {loadReport} from './report'; loadReport(id, undefined, undefined, 5);`),
    {
      ...placeholder(`import {loadReport} from '#lib/report'; loadReport(id, undefined, 5);`),
      options: [{modules: ['#lib/']}],
    },
    // Functions of the same file.
    placeholder(`function build(id: string, owner?: string, limit?: number) {}
      build('a', undefined, 5);`),
    placeholder(`const build = (id: string, owner = 'me', limit = 5) => {};
      build('a', undefined, 5);`),
    placeholder(`const build = function (id, {name} = {}, limit = 5) {};
      build('a', undefined, 5);`),
    placeholder(`const build = ((id, owner = 'me', limit = 5) => {}) satisfies Build;
      build('a', undefined, 5);`),
    placeholder(`function build(this: Job, id: string, owner?: string, limit?: number) {}
      build('a', undefined, 5);`),
    placeholder(`function build(id: string, owner: string | undefined, team?: string, limit = 5) {}
      build('a', undefined, undefined, 5);`),
    // A spread before the placeholder fills several parameters.
    placeholder(`function build(id: string, count: number, owner?: string, limit = 5) {}
      const key: [string, number] = ['a', 1];
      build(...key, undefined, 5);`),
    placeholder(`function build(id: string, count: number, owner?: string, limit = 5) {}
      build(...(['a', 1] as const), undefined, 5);`),
    {
      ...placeholder(`const build = (id: string, owner?: string, limit?: number) => {};
        build('a', undefined, 5);`),
      options: [{allowImported: true}],
    },
    // Timers, under any local name and also in test files.
    timer(`import {setTimeout} from 'node:timers/promises'; setTimeout(5, undefined, {signal});`),
    timer(`import {setTimeout as delay} from 'timers/promises';
      delay(5, undefined, {signal: controller.signal});`),
    {
      ...timer(`import {setTimeout as sleep} from 'node:timers/promises';
        sleep(5, undefined, {signal});`),
      options: [{allowImported: true}],
    },
  ],
});
