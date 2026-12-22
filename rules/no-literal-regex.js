/**
 * Reject inline regexes that hold only fixed text.
 *
 * `/^job:/.test(id)` or `path.replace(/\/$/, '')` asks the reader to decode
 * anchors and escapes to find a plain string. String methods and string
 * matchers say the same thing directly, and a regex then signals a real
 * format. Quantifiers, classes, groups, alternation, and the `i`, `m`, `s` and
 * `y` flags stay valid, and so do `String#match`, `new RegExp`, and APIs that
 * take a regex for another reason, such as `getByText`.
 */

// An optional leading ^, then only literal characters, escaped punctuation, \n, \t or \r, then an optional trailing $.
// A brace is literal unless it is a quantifier such as {2} or {2,}.
const fixedTextPattern =
  /^(?<start>\^?)(?<body>(?:[^\\^$.*+?()[{|]|\{(?!\d+(?:,\d*)?\})|\\[^\da-zA-Z]|\\[ntr])+)(?<end>\$?)$/;

// A backslash and the character it escapes.
const escapePattern = /\\(.)/g;

const controlCharacters = {n: '\n', t: '\t', r: '\r'};
const textFlags = new Set(['g', 'u', 'v']);

const parseFixedText = ({pattern, flags}) => {
  const groups = fixedTextPattern.exec(pattern)?.groups;

  if (!groups || ![...flags].every(flag => textFlags.has(flag))) {
    return null;
  }

  const text = groups.body.replace(
    escapePattern,
    (_, character) => controlCharacters[character] ?? character
  );

  return {
    text: JSON.stringify(text),
    atStart: groups.start !== '',
    atEnd: groups.end !== '',
    isGlobal: flags.includes('g'),
  };
};

const stringCheck = ({text, atStart, atEnd}) => {
  if (atStart && atEnd) {
    return `value === ${text}`;
  }

  if (atStart) {
    return `value.startsWith(${text})`;
  }

  return atEnd ? `value.endsWith(${text})` : `value.includes(${text})`;
};

const testAdvice = fixed => `use ${stringCheck(fixed)}`;

// A regex anchored at one or both ends selects a prefix, a suffix, or the whole string.
const anchoredEditAdvice = ({text, atStart, atEnd}) => {
  if (atStart && atEnd) {
    return `compare with === ${text}`;
  }

  if (atStart) {
    return `check startsWith(${text}), then slice(prefix.length)`;
  }

  return atEnd ? `check endsWith(${text}), then slice(0, -suffix.length)` : null;
};

const replaceAdvice = fixed =>
  anchoredEditAdvice(fixed) ?? `use ${fixed.isGlobal ? 'replaceAll' : 'replace'}(${fixed.text}, …)`;

const splitAdvice = fixed => anchoredEditAdvice(fixed) ?? `use split(${fixed.text})`;

const toMatchAdvice = fixed => {
  if (fixed.atStart && fixed.atEnd) {
    return `use toBe(${fixed.text})`;
  }

  return fixed.atStart || fixed.atEnd
    ? `assert on ${stringCheck(fixed)}`
    : `use toContain(${fixed.text})`;
};

const toThrowAdvice = ({text}) =>
  `use toThrow(${text}), or toThrow(new Error(…)) with the full message`;

const stringMatchingAdvice = fixed => {
  if (fixed.atStart && fixed.atEnd) {
    return `use the string ${fixed.text}`;
  }

  const contains = `use expect.stringContaining(${fixed.text})`;

  return fixed.atStart || fixed.atEnd
    ? `${contains}, or assert on ${stringCheck(fixed)}`
    : contains;
};

const assertMatchAdvice = fixed => `assert on ${stringCheck(fixed)}`;

const assertThrowsAdvice = ({text}) =>
  `use {message: …} with the full message, or a predicate that checks error.message for ${text}`;

// Methods that take the regex as argument 0.
const firstArgumentAdvice = new Map([
  ['replace', replaceAdvice],
  ['replaceAll', replaceAdvice],
  ['split', splitAdvice],
  ['toMatch', toMatchAdvice],
  ['toThrow', toThrowAdvice],
  ['toThrowError', toThrowAdvice],
  ['stringMatching', stringMatchingAdvice],
]);

// Methods of `assert` that take the regex as argument 1.
const assertAdvice = new Map([
  ['match', assertMatchAdvice],
  ['doesNotMatch', assertMatchAdvice],
  ['throws', assertThrowsAdvice],
  ['rejects', assertThrowsAdvice],
]);

const isMethodCall = node =>
  node.type === 'CallExpression' &&
  node.callee.type === 'MemberExpression' &&
  !node.callee.computed;

// Returns the advice for the place that uses the regex, or undefined when the rule does not check that place.
const findAdvice = node => {
  const {parent} = node;

  if (parent.type === 'MemberExpression') {
    const call = parent.parent;
    const isTestCall =
      isMethodCall(call) &&
      call.callee === parent &&
      parent.object === node &&
      parent.property.name === 'test';

    return isTestCall ? testAdvice : undefined;
  }

  if (!isMethodCall(parent)) {
    return undefined;
  }

  const {object, property} = parent.callee;

  if (parent.arguments[0] === node) {
    return firstArgumentAdvice.get(property.name);
  }

  const isAssertArgument = object.name === 'assert' && parent.arguments[1] === node;

  return isAssertArgument ? assertAdvice.get(property.name) : undefined;
};

export const noLiteralRegexRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require string methods and matchers instead of a regex that holds only text',
    },
    schema: [],
    messages: {
      literalText: 'This regex matches only the fixed text {{text}}. Instead, {{advice}}.',
    },
  },

  create(context) {
    return {
      'Literal[regex]'(node) {
        const advice = findAdvice(node);
        const fixed = advice && parseFixedText(node.regex);

        if (fixed) {
          context.report({
            node,
            messageId: 'literalText',
            data: {text: fixed.text, advice: advice(fixed)},
          });
        }
      },
    };
  },
};

export const literalRegexPlugin = {
  rules: {
    'no-literal-regex': noLiteralRegexRule,
  },
};

export default {
  'shelf/no-literal-regex': 'error',
};
