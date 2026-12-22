// Lowercase words separated by hyphens. Keep it linear: nested quantifiers backtrack exponentially.
export const testIdPattern = '^[a-z][a-z-]*$';

export const sourceFiles = ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'];

export const testSuites = ['**/*{.test,.spec,_test,_spec}.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'];

export const testFiles = [
  ...testSuites,
  '**/{__tests__,__mocks__}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
  '**/*mock?(s).{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
];
