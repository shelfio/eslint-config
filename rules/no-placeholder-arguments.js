/**
 * Reject `undefined` passed only to reach a later argument.
 *
 * `loadReport(id, undefined, {limit})` makes the reader count positions to see
 * which input is skipped, and each new optional input adds one more
 * placeholder. The rule reports a call of a function that the project can
 * change: one imported from a local module, or one of the same file whose
 * parameter there is optional. It also reports the promise `setTimeout` that
 * gets only a signal, because `scheduler.wait` takes the signal directly.
 * Methods, constructors, packages, trailing `undefined`, and required
 * parameters of the same file stay out of scope.
 */

const functionTypes = new Set(['ArrowFunctionExpression', 'FunctionExpression']);
const typeWrappers = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression']);

const timerModules = new Set(['timers/promises', 'node:timers/promises']);

// The dot matches `./`, `../`, and the bare `.` and `..`.
const localPrefixes = ['.', '@/', '~/', 'src/'];

const unwrap = node => (typeWrappers.has(node?.type) ? unwrap(node.expression) : node);

const isUndefined = node => node.type === 'Identifier' && node.name === 'undefined';

const isPlaceholder = (argument, index, callArguments) =>
  isUndefined(argument) && callArguments.slice(index + 1).some(later => !isUndefined(later));

const findVariable = (scope, name) =>
  scope && (scope.set.get(name) ?? findVariable(scope.upper, name));

const isTimerImport = ({node, parent}) =>
  timerModules.has(parent.source?.value) &&
  (node.imported?.name ?? node.imported?.value) === 'setTimeout';

const isSignalOnly = node =>
  node?.type === 'ObjectExpression' &&
  node.properties.length === 1 &&
  !node.properties[0].computed &&
  node.properties[0].key?.name === 'signal';

// Returns the function that `function name() {}` or `const name = () => {}` defines.
const getFunction = ({type, node, parent}) => {
  if (type === 'FunctionName') {
    return node;
  }

  if (type !== 'Variable' || parent.kind !== 'const' || node.id.type !== 'Identifier') {
    return null;
  }

  const init = unwrap(node.init);

  return functionTypes.has(init?.type) ? init : null;
};

const hasOptionalParameter = (definition, index) => {
  // The `this` parameter of TypeScript takes no argument.
  const parameter = getFunction(definition)?.params.filter(({name}) => name !== 'this')[index];

  return parameter?.type === 'AssignmentPattern' || Boolean(parameter?.optional);
};

export const noPlaceholderRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require named options instead of undefined placeholder arguments',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowImported: {type: 'boolean'},
          modules: {type: 'array', items: {type: 'string', minLength: 1}, uniqueItems: true},
        },
        additionalProperties: false,
      },
    ],
    defaultOptions: [{allowImported: false, modules: []}],
    messages: {
      placeholder:
        'Take the optional inputs as one named options object, so that callers pass only what they use.',
      timer: 'Use scheduler.wait(ms, {signal}) from node:timers/promises.',
    },
  },

  create(context) {
    const [{allowImported, modules}] = context.options;
    const prefixes = [...localPrefixes, ...modules];

    const isLocalImport = ({parent}) =>
      prefixes.some(prefix => parent.source?.value.startsWith(prefix));

    const getImportProblem = (definition, call) => {
      if (isTimerImport(definition)) {
        const [, value, options] = call.arguments;

        return isUndefined(value) && isSignalOnly(options) ? 'timer' : null;
      }

      return !allowImported && isLocalImport(definition) ? 'placeholder' : null;
    };

    // Overloads are several definitions: each one must let the caller skip the argument.
    const canSkip = (definitions, index) =>
      definitions.every(definition => hasOptionalParameter(definition, index));

    const checkCall = (call, placeholders) => {
      const scope = context.sourceCode.getScope(call);
      const definitions = findVariable(scope, call.callee.name)?.defs ?? [];

      // A global has no variable or no definition.
      if (definitions.length === 0) {
        return;
      }

      if (definitions[0].type === 'ImportBinding') {
        const messageId = getImportProblem(definitions[0], call);

        if (messageId) {
          context.report({node: placeholders[0], messageId});
        }

        return;
      }

      const skipped = placeholders.find(node => canSkip(definitions, call.arguments.indexOf(node)));

      if (skipped) {
        context.report({node: skipped, messageId: 'placeholder'});
      }
    };

    return {
      CallExpression(node) {
        const placeholders = node.arguments.filter(isPlaceholder);

        if (node.callee.type === 'Identifier' && placeholders.length > 0) {
          checkCall(node, placeholders);
        }
      },
    };
  },
};

export const placeholderPlugin = {
  rules: {
    'no-placeholder-arguments': noPlaceholderRule,
  },
};

export default {
  'shelf/no-placeholder-arguments': 'error',
};
