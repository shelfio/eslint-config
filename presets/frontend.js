import {defineConfig} from 'eslint/config';
import {defaultTestFramework} from '../common/test-framework.js';
import {frontendIgnores} from '../rules/ignores.js';
import eslint from '../plugins/frontend/eslint.js';
import typescript from '../plugins/frontend/typescript.js';
import youDontNeedLodash from '../plugins/frontend/you-dont-need-lodash.js';
import imports from '../plugins/frontend/imports.js';
import jest from '../plugins/frontend/jest.js';
import vitest from '../plugins/frontend/vitest.js';
import react from '../plugins/frontend/react.js';
import testingLibrary from '../plugins/frontend/testing-library.js';
import sonar from '../plugins/frontend/sonar.js';
import shelf from '../plugins/frontend/shelf.js';

export {default as reactCompiler} from '../plugins/frontend/react-compiler.js';
export {defaultTestFramework} from '../common/test-framework.js';

const testFrameworks = {jest, vitest};

export const defineFrontendConfig = ({testFramework = defaultTestFramework()} = {}) => {
  const tests = testFrameworks[testFramework];

  if (!tests) {
    throw new TypeError(`Unknown testFramework "${testFramework}". Use "jest" or "vitest".`);
  }

  return defineConfig(
    frontendIgnores,
    eslint,
    typescript,
    youDontNeedLodash,
    imports,
    tests,
    react,
    testingLibrary,
    sonar,
    shelf
  );
};

export default defineFrontendConfig();
