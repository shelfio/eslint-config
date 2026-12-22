import {defineConfig} from 'eslint/config';
import lodash from '../plugins/backend/lodash.js';
import typescript from '../plugins/backend/typescript.js';
import javascript from '../plugins/backend/javascript.js';
import imports from '../plugins/backend/imports.js';
import stylistic from '../plugins/backend/stylistic.js';
import jest from '../plugins/backend/jest.js';
import shelf from '../plugins/backend/shelf.js';

export default defineConfig(lodash, typescript, javascript, imports, stylistic, jest, shelf);
