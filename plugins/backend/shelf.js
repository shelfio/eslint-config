import {sourceFiles, testFiles} from '../../common/files.js';
import noLiteralRegex, {literalRegexPlugin} from '../../rules/no-literal-regex.js';
import noTernaryInCallPayload, {
  ternaryPayloadPlugin,
} from '../../rules/no-ternary-in-call-payload.js';

export default [
  {
    name: 'shelf/backend/shelf/policy',
    files: sourceFiles,
    plugins: {shelf: {rules: {...ternaryPayloadPlugin.rules, ...literalRegexPlugin.rules}}},
    rules: {...noTernaryInCallPayload, ...noLiteralRegex},
  },
  {
    name: 'shelf/backend/shelf/test-payloads',
    files: testFiles,
    rules: {'shelf/no-ternary-in-call-payload': ['error', {allowSingleLineArrowBodies: true}]},
  },
];
