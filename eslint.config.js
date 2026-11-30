import typescriptConfig from './presets/typescript.js';

export default [...typescriptConfig, {rules: {'jest/no-deprecated-functions': 'off'}}];
