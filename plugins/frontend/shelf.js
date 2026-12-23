import {sourceFiles, testFiles, testSuites} from '../../common/files.js';
import preferSWRMutation, {swrMutationPlugin} from '../../rules/prefer-swr-mutation.js';
import noTestidOnlyTests, {testidOnlyTestsPlugin} from '../../rules/no-testid-only-tests.js';
import noFixtureAsExpected, {fixtureExpectedPlugin} from '../../rules/no-fixture-as-expected.js';
import noLiteralRegex, {literalRegexPlugin} from '../../rules/no-literal-regex.js';
import noPlaceholderArguments, {placeholderPlugin} from '../../rules/no-placeholder-arguments.js';
import noTernaryInCallPayload, {
  ternaryPayloadPlugin,
} from '../../rules/no-ternary-in-call-payload.js';
import noUiTestDoubles, {uiTestDoublesPlugin} from '../../rules/no-ui-test-doubles.js';

export default [
  {
    name: 'shelf/application-rules',
    files: sourceFiles,
    plugins: {
      shelf: {
        rules: {
          ...swrMutationPlugin.rules,
          ...testidOnlyTestsPlugin.rules,
          ...ternaryPayloadPlugin.rules,
          ...literalRegexPlugin.rules,
          ...fixtureExpectedPlugin.rules,
          ...uiTestDoublesPlugin.rules,
          ...placeholderPlugin.rules,
        },
      },
    },
    rules: {
      ...preferSWRMutation,
      ...noTernaryInCallPayload,
      ...noLiteralRegex,
      ...noPlaceholderArguments,
    },
  },
  {
    name: 'shelf/test-assertions',
    files: testFiles,
    rules: {...noTestidOnlyTests, ...noFixtureAsExpected},
  },
  {
    name: 'shelf/test-payloads',
    files: testFiles,
    rules: {'shelf/no-ternary-in-call-payload': ['error', {allowSingleLineArrowBodies: true}]},
  },
  {
    // `undefined` is often the case under test.
    name: 'shelf/test-placeholders',
    files: testFiles,
    rules: {'shelf/no-placeholder-arguments': ['error', {allowImported: true}]},
  },
  {
    // Not `testFiles`: shared mock files can hold doubles.
    name: 'shelf/test-doubles',
    files: testSuites,
    rules: noUiTestDoubles,
  },
];
