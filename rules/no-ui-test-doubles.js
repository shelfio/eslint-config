/**
 * Reject doubles of app components, app hooks, and SWR in UI tests.
 *
 * `vi.mock('./Header', () => ({Header: () => <p>Header</p>}))` replaces the
 * code that the user runs, so the test stays green when the real control, its
 * pending state, or its rendered result breaks. The rule reports a mock of
 * `swr`, a factory for a local module that returns a component or a hook, a
 * factory for a `data-hooks` package that returns a hook, and a local hook
 * module mocked without a factory. Mocks of API objects, routers, helpers, and
 * third-party components stay out of scope. The `allow` option lists local
 * modules that are a boundary themselves.
 */

const functionTypes = new Set([
  'ArrowFunctionExpression',
  'FunctionDeclaration',
  'FunctionExpression',
]);
const typeWrappers = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression']);

const mockObjects = new Set(['vi', 'jest']);
const mockMethods = new Set(['mock', 'doMock']);
const fnMethods = new Set(['fn']);

const swrModule = /^swr(?:\/|$)/;
const localModule = /^(?:\.{1,2}|[@~])\//;
const scriptExtension = /\.[cm]?[jt]sx?$/;

const hookName = /^use[A-Z]\w*$/;
// The lowercase letter keeps constants such as `MAX_ROWS` out.
const componentName = /^[A-Z][A-Z\d]*[a-z][A-Za-z\d]*$/;

const unwrap = node => (typeWrappers.has(node?.type) ? unwrap(node.expression) : node);
const isFunction = node => functionTypes.has(node?.type);

// Matches `vi.name()` and `jest.name()` for the given method names.
const isFrameworkCall = (node, methods) =>
  node?.type === 'CallExpression' &&
  node.callee.type === 'MemberExpression' &&
  !node.callee.computed &&
  mockObjects.has(node.callee.object.name) &&
  methods.has(node.callee.property.name);

// Reads `'./View'` and `import('./View')`.
const getSpecifier = node => {
  const source = node?.type === 'ImportExpression' ? node.source : node;

  return typeof source?.value === 'string' ? source.value : null;
};

const getModuleName = specifier => specifier.split('/').at(-1).replace(scriptExtension, '');

// A default export has the name of its module. A spread and a computed key have no name.
const getExportName = (property, specifier) => {
  if (property.type !== 'Property' || property.computed) {
    return '';
  }

  const name = property.key.name ?? property.key.value;

  return name === 'default' ? getModuleName(specifier) : name;
};

const isFunctionDouble = node => {
  const value = unwrap(node);

  return (
    isFunction(value) ||
    (isFrameworkCall(value, fnMethods) && isFunction(unwrap(value.arguments[0])))
  );
};

export const noUiTestDoublesRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Reject mocks that replace app components, app hooks, or SWR in UI tests',
    },
    schema: [
      {
        type: 'object',
        properties: {allow: {type: 'array', items: {type: 'string'}, uniqueItems: true}},
        additionalProperties: false,
      },
    ],
    defaultOptions: [{allow: []}],
    messages: {
      double:
        'Render the real component, hook and SWR; mock the API method, router or browser boundary instead.',
    },
  },

  create(context) {
    const [{allow}] = context.options;
    const {visitorKeys} = context.sourceCode;

    // Collects the values that a function body returns, without the returns of nested functions.
    const getReturnValues = node => {
      if (node.type === 'ReturnStatement') {
        return [node.argument];
      }

      if (isFunction(node)) {
        return [];
      }

      return visitorKeys[node.type]
        .flatMap(key => node[key])
        .filter(Boolean)
        .flatMap(getReturnValues);
    };

    const getFactoryProperties = ({body}) => {
      const values = body.type === 'BlockStatement' ? getReturnValues(body) : [body];

      return values
        .map(unwrap)
        .filter(value => value?.type === 'ObjectExpression')
        .flatMap(value => value.properties);
    };

    const isDouble = (specifier, mockArguments) => {
      if (swrModule.test(specifier)) {
        return true;
      }

      const isLocal = localModule.test(specifier);

      if (!isLocal && !specifier.endsWith('/data-hooks')) {
        return false;
      }

      if (mockArguments.length === 1) {
        return isLocal && hookName.test(getModuleName(specifier));
      }

      const factory = unwrap(mockArguments[1]);

      return (
        isFunction(factory) &&
        getFactoryProperties(factory).some(property => {
          const name = getExportName(property, specifier);

          return (
            hookName.test(name) ||
            (isLocal && componentName.test(name) && isFunctionDouble(property.value))
          );
        })
      );
    };

    return {
      CallExpression(node) {
        if (!isFrameworkCall(node, mockMethods)) {
          return;
        }

        const [target] = node.arguments;
        const specifier = getSpecifier(target);

        if (
          specifier !== null &&
          !allow.includes(specifier) &&
          isDouble(specifier, node.arguments)
        ) {
          context.report({node: target, messageId: 'double'});
        }
      },
    };
  },
};

export const uiTestDoublesPlugin = {
  rules: {
    'no-ui-test-doubles': noUiTestDoublesRule,
  },
};

export default {
  'shelf/no-ui-test-doubles': 'error',
};
