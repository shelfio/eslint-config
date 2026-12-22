import assert from 'node:assert/strict';
import test from 'node:test';
import tsEslint from 'typescript-eslint';
import {RuleTester} from 'eslint';
import {testSuites} from '../common/files.js';
import frontend from '../presets/frontend.js';
import {noUiTestDoublesRule} from './no-ui-test-doubles.js';

test('the frontend preset enforces the rule for test suites', () => {
  assert.ok(
    frontend.some(
      entry => entry.files === testSuites && entry.rules?.['shelf/no-ui-test-doubles'] === 'error'
    )
  );
});

const ruleTester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    parser: tsEslint.parser,
    parserOptions: {ecmaFeatures: {jsx: true}},
    sourceType: 'module',
  },
});

const invalid = code => {
  return {code, errors: [{messageId: 'double'}]};
};

ruleTester.run('no-ui-test-doubles', noUiTestDoublesRule, {
  valid: [
    // Router and SDK boundaries.
    `vi.mock('next/router', () => ({useRouter: () => ({push: vi.fn()})}));`,
    `vi.mock('@acme/sdk', () => ({OrdersApi: {list: vi.fn()}}));`,
    `vi.mock('@acme/sdk');`,
    // API objects, also from a local module or a data-hooks package.
    `vi.mock('@/lib/api', () => ({UsersApi: {get: vi.fn()}}));`,
    `vi.mock('@acme/data-hooks', () => ({UsersApi: {get: vi.fn()}}));`,
    `vi.mock('@acme/data-hooks');`,
    // Local helpers and constants.
    `vi.mock('./formatPrice', () => ({formatPrice: () => '$1'}));`,
    `vi.mock('./formatPrice', () => ({default: () => '$1'}));`,
    `vi.mock('./limits', () => ({MAX_ROWS: () => 2, userLimit: vi.fn(() => 3)}));`,
    `vi.mock('./logger');`,
    // A mock function without an implementation, such as a constructor.
    `vi.mock('./Tracker', () => ({Tracker: vi.fn()}));`,
    // The spy option keeps the real hook.
    `vi.mock('./useOrders', {spy: true});`,
    // A third-party component.
    `vi.mock('chart-library', () => ({LineChart: () => <svg />}));`,
    // A package whose name only starts with swr.
    `vi.mock('swr-devtools', () => ({SWRDevTools: () => null}));`,
    // Only the object that the factory returns counts.
    `vi.mock('./api', () => {
       const build = () => {
         return {Header: () => null};
       };

       return {load: vi.fn(build)};
     });`,
    `vi.mock('./api', () => {
       if (isOffline) {
         return;
       }

       return createApi();
     });`,
    // Other calls, and specifiers that are not fixed text.
    `vi.unmock('swr');`,
    `server.mock('swr');`,
    `vi.mock(path, () => ({Header: () => null}));`,
    // An allowed specifier.
    {
      code: `vi.mock('@/platform/useBridge', () => ({useBridge: () => ({send: vi.fn()})}));`,
      options: [{allow: ['@/platform/useBridge']}],
    },
  ],
  invalid: [
    // SWR and its entry points.
    invalid(`vi.mock('swr', () => ({default: vi.fn()}));`),
    invalid(`vi.mock('swr');`),
    invalid(`jest.mock('swr/mutation', () => jest.fn());`),
    invalid(`vi.mock(import('swr'), async importOriginal => {
      const swr = await importOriginal();

      return {...swr, useSWRConfig: () => ({mutate})};
    });`),
    // Local components.
    invalid(`vi.mock('./Header', () => ({Header: () => <p>Header</p>}));`),
    invalid(`jest.mock('../Header', () => ({Header() { return null; }}));`),
    invalid(`vi.doMock('@/ui/Header', () => ({'Header': vi.fn(() => null)}));`),
    invalid(`jest.doMock('~/ui/Header', () => ({Header: jest.fn(function () { return null; })}));`),
    invalid(`vi.mock('./Header', () => ({Header: (() => null) as typeof Header}));`),
    invalid(`vi.mock(import('./Header'), async importOriginal => {
      const header = await importOriginal();

      return {...header, Header: ({title}: {title: string}) => <h1>{title}</h1>};
    });`),
    invalid(`vi.mock('./Header', () => {
      if (isCompact) {
        return {Header: () => null};
      }

      return {};
    });`),
    // A default export has the name of its module.
    invalid(`jest.mock('./Header.tsx', () => ({__esModule: true, default: () => <p>Header</p>}));`),
    invalid(`vi.mock('./useOrders', () => ({default: vi.fn()}));`),
    // Several doubles in one mock are one problem.
    invalid(`vi.mock('./layout', () => ({Header: () => null, Footer: () => null}));`),
    // Hooks.
    invalid(`vi.mock('@/hooks', () => ({useOrders: vi.fn()}));`),
    invalid(`vi.mock('./useOrders', () => ({useOrders: mocks.useOrders}));`),
    invalid(`vi.mock('@acme/data-hooks', () => ({useUser: () => ({data: user})}));`),
    invalid(`vi.mock('../hooks/useOrders');`),
    invalid(`vi.mock(import('./useOrders.ts'));`),
    // The allow option matches the exact specifier.
    {
      ...invalid(`vi.mock('../platform/useBridge');`),
      options: [{allow: ['@/platform/useBridge']}],
    },
  ],
});
