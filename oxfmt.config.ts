import baseConfig from './presets/oxfmt.js';

export default {
  ...baseConfig,
  // The style guide's "Wrong" code blocks intentionally show bad formatting.
  ignorePatterns: ['docs/style-guide.md'],
};
