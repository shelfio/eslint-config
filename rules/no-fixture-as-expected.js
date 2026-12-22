/**
 * Reject expected values that are also the test input.
 *
 * `load.mockResolvedValue(rows)` followed by `expect(result).toEqual(rows)`
 * reads the same fixture on both sides: an edit or an in-place mutation of the
 * fixture changes the input and the expected value together, so the assertion
 * cannot show the difference. The rule reports a const that holds a literal of
 * plain data when a deep-equality or mock-call assertion expects it and the
 * test also passes it in. Runtime values such as an `AbortSignal` or a mock,
 * builder calls, imported fixtures, `toBe`, and round trips such as
 * `expect(decode(encode(x))).toEqual(x)` stay out of scope.
 */

const wrapperTypes = new Set([
  'ChainExpression',
  'TSAsExpression',
  'TSNonNullExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
]);

// The arguments that hold the expected value, as a range for `slice`.
const matcherArguments = new Map([
  ['toEqual', [0, 1]],
  ['toStrictEqual', [0, 1]],
  ['toMatchObject', [0, 1]],
  ['toHaveBeenCalledWith', [0]],
  ['toHaveBeenLastCalledWith', [0]],
  ['toHaveBeenNthCalledWith', [1]],
]);

const deepAssertNames = new Set(['deepEqual', 'deepStrictEqual']);

// The parts of a literal that must be plain data too. A type that is not here, such as a call or a function, is not plain data.
const plainDataChildren = {
  ArrayExpression: node => node.elements,
  BinaryExpression: node => [node.left, node.right],
  Literal: () => [],
  MemberExpression: node => [node.object],
  ObjectExpression: node => node.properties,
  Property: node => (node.computed ? [node.key, node.value] : [node.value]),
  SpreadElement: node => [node.argument],
  TemplateLiteral: node => node.expressions,
  UnaryExpression: node => [node.argument],
};

// Expressions whose result still holds the value that is read inside them.
const carrierTypes = new Set([
  ...wrapperTypes,
  'ArrayExpression',
  'AwaitExpression',
  'ConditionalExpression',
  'JSXExpressionContainer',
  'LogicalExpression',
  'MemberExpression',
  'ObjectExpression',
  'Property',
  'SpreadElement',
  'TemplateLiteral',
]);

const callTypes = new Set(['CallExpression', 'NewExpression']);
const jsxAttributeTypes = new Set(['JSXAttribute', 'JSXSpreadAttribute']);

const unwrap = node => (wrapperTypes.has(node?.type) ? unwrap(node.expression) : node);

// Resolves `item`, `item.owner.id`, and `item!.tags[0]` to the node of `item`.
const rootOf = node => {
  const value = unwrap(node);

  return value?.type === 'MemberExpression' ? rootOf(value.object) : value;
};

const isCallRootedAt = (node, name) =>
  node?.type === 'CallExpression' && rootOf(node.callee).name === name;

// `expect(value)`, `expect.soft(value)`, and asymmetric matchers such as `expect.objectContaining(value)`.
const isExpectCall = node => isCallRootedAt(node, 'expect');
const isAssertCall = node => isCallRootedAt(node, 'assert');
const isMatcherCall = node => node.type === 'CallExpression' && isExpectCall(rootOf(node.callee));

// The parts of an expected value that are expected values themselves.
const expectedChildren = {
  ArrayExpression: node => node.elements,
  CallExpression: node => (isExpectCall(node) ? node.arguments : []),
  ObjectExpression: node => node.properties,
  Property: node => [node.value],
  SpreadElement: node => [node.argument],
};

const getExpectedNodes = call => {
  const name = call.callee.property?.name;

  if (isAssertCall(call)) {
    return deepAssertNames.has(name) ? call.arguments.slice(1, 2) : [];
  }

  const range = isMatcherCall(call) && matcherArguments.get(name);

  return range ? call.arguments.slice(...range) : [];
};

// Finds the assertion around a node, and tells whether the node is on its expected side.
const findAssertion = node => {
  const {parent} = node;

  if (!parent) {
    return null;
  }

  if (isMatcherCall(parent)) {
    return {call: parent, isExpected: parent.callee !== node};
  }

  if (isAssertCall(parent)) {
    return {call: parent, isExpected: parent.arguments[0] !== node};
  }

  return findAssertion(parent);
};

const isExpectedRead = identifier => Boolean(findAssertion(identifier)?.isExpected);

const carriesValue = (parent, node) =>
  carrierTypes.has(parent.type) ||
  (parent.type === 'ArrowFunctionExpression' && parent.body === node) ||
  (parent.type === 'CallExpression' && parent.callee === node);

const isNonEmptyLiteral = node =>
  node?.type === 'ObjectExpression' ? node.properties.length > 0 : node?.elements?.length > 0;

// Returns the initializer of `const name = …`, but not of a destructured const. A global has no variable or no definition.
const getConstInit = variable => {
  const definition = variable?.defs[0];
  const isNamedConst =
    definition?.type === 'Variable' &&
    definition.parent.kind === 'const' &&
    definition.node.id.type === 'Identifier';

  return isNamedConst ? unwrap(definition.node.init) : null;
};

// Stores false before the check, so that a const that refers to itself ends the recursion.
const memoize = check => {
  const results = new Map();

  return variable => {
    if (!results.has(variable)) {
      results.set(variable, false);
      results.set(variable, check(variable));
    }

    return results.get(variable);
  };
};

export const noFixtureExpectedRule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require expected values that do not come from the test input',
    },
    schema: [],
    messages: {
      sharedFixture:
        'This expected value is also the test input, so one edit changes both sides. Write the expected fields inline; use expect.any(Object) for irrelevant nested data.',
    },
  },

  create(context) {
    const {sourceCode} = context;

    const resolveVariable = identifier =>
      sourceCode
        .getScope(identifier)
        .references.find(reference => reference.identifier === identifier)?.resolved;

    const isPlainData = node => {
      const value = unwrap(node);

      if (value?.type === 'Identifier') {
        return value.name === 'undefined' || isPlainConst(resolveVariable(value));
      }

      // An array hole has no node.
      return value === null || Boolean(plainDataChildren[value.type]?.(value).every(isPlainData));
    };

    const isPlainConst = memoize(variable => {
      const init = getConstInit(variable);

      return Boolean(init) && isPlainData(init);
    });

    // A const built from the fixture is input too, unless only expected values read it.
    const hasReadOutsideExpected = declarator =>
      sourceCode
        .getDeclaredVariables(declarator)
        .flatMap(variable => variable.references)
        .some(reference => !reference.init && !isExpectedRead(reference.identifier));

    const reachesInput = node => {
      const {parent} = node;

      if (callTypes.has(parent.type) && parent.arguments.includes(node)) {
        return !isExpectCall(parent) && !isAssertCall(parent);
      }

      if (parent.type === 'VariableDeclarator') {
        return hasReadOutsideExpected(parent);
      }

      return (
        jsxAttributeTypes.has(parent.type) || (carriesValue(parent, node) && reachesInput(parent))
      );
    };

    const isInput = memoize(variable => {
      const reads = variable.references
        .filter(reference => reference.isRead())
        .map(({identifier}) => {
          return {identifier, assertion: findAssertion(identifier)};
        });
      // An assertion that expects the fixture and also reads it on the actual side is a round trip.
      const expectingCalls = new Set(
        reads.filter(({assertion}) => assertion?.isExpected).map(({assertion}) => assertion.call)
      );

      return reads.some(
        ({identifier, assertion}) =>
          !expectingCalls.has(assertion?.call) && reachesInput(identifier)
      );
    });

    const isSharedFixture = identifier => {
      const variable = resolveVariable(identifier);

      return (
        isNonEmptyLiteral(getConstInit(variable)) && isPlainConst(variable) && isInput(variable)
      );
    };

    const visitExpected = node => {
      const value = unwrap(node);
      const children = expectedChildren[value?.type]?.(value);

      if (children) {
        children.forEach(visitExpected);

        return;
      }

      const root = rootOf(value);

      if (root?.type === 'Identifier' && isSharedFixture(root)) {
        context.report({node: value, messageId: 'sharedFixture'});
      }
    };

    return {
      CallExpression(node) {
        getExpectedNodes(node).forEach(visitExpected);
      },
    };
  },
};

export const fixtureExpectedPlugin = {
  rules: {
    'no-fixture-as-expected': noFixtureExpectedRule,
  },
};

export default {
  'shelf/no-fixture-as-expected': 'error',
};
