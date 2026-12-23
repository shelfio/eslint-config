import {sourceFiles, testFiles} from '../../common/files.js';
import noFixtureAsExpected, {fixtureExpectedPlugin} from '../../rules/no-fixture-as-expected.js';
import noLiteralRegex, {literalRegexPlugin} from '../../rules/no-literal-regex.js';
import noPlaceholderArguments, {placeholderPlugin} from '../../rules/no-placeholder-arguments.js';
import noTernaryInCallPayload, {
  ternaryPayloadPlugin,
} from '../../rules/no-ternary-in-call-payload.js';

export default [
  {
    name: 'shelf/backend/shelf/policy',
    files: sourceFiles,
    plugins: {
      shelf: {
        rules: {
          ...ternaryPayloadPlugin.rules,
          ...literalRegexPlugin.rules,
          ...fixtureExpectedPlugin.rules,
          ...placeholderPlugin.rules,
        },
      },
    },
    rules: {...noTernaryInCallPayload, ...noLiteralRegex, ...noPlaceholderArguments},
  },
  {name: 'shelf/backend/shelf/test-assertions', files: testFiles, rules: noFixtureAsExpected},
  {
    name: 'shelf/backend/shelf/test-payloads',
    files: testFiles,
    rules: {'shelf/no-ternary-in-call-payload': ['error', {allowSingleLineArrowBodies: true}]},
  },
  {
    // `undefined` is often the case under test.
    name: 'shelf/backend/shelf/test-placeholders',
    files: testFiles,
    rules: {'shelf/no-placeholder-arguments': ['error', {allowImported: true}]},
  },
];
