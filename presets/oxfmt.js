// Build and test output of Shelf projects, at any depth.
export const recommendedIgnorePatterns = [
  '**/.next/**',
  '**/out/**',
  '**/build/**',
  '**/dist/**',
  '**/coverage/**',
  '**/next-env.d.ts',
];

const config = {
  printWidth: 100,
  singleQuote: true,
  bracketSpacing: false,
  trailingComma: 'es5',
  arrowParens: 'avoid',
  sortPackageJson: false,
};

export default config;
