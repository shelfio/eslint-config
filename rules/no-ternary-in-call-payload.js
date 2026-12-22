/**
 * Reject ternaries inside the object and array literals passed to a call.
 *
 * A call such as `update({status: done ? 'closed' : 'open'})` hides a decision
 * inside its payload, and conditional spreads such as `...(id ? {id} : {})` or
 * `...(id && {id})` hide which keys the call receives. A ternary under a
 * logical, binary, unary, await or member expression in the payload is
 * reported too. Name the result in a const before the
 * call, then pass it by shorthand or spread the named object, so the payload
 * reads as data. Direct ternary arguments, standalone objects, functions, JSX,
 * template literals and nested calls stay out of scope: each nested call is
 * checked on its own.
 */

const typeWrappers = new Set(['TSAsExpression', 'TSSatisfiesExpression', 'TSNonNullExpression']);
const literalTypes = new Set(['ObjectExpression', 'ArrayExpression']);

const expressionChildren = {
  AwaitExpression: ['argument'],
  BinaryExpression: ['left', 'right'],
  ChainExpression: ['expression'],
  LogicalExpression: ['left', 'right'],
  MemberExpression: ['object', 'property'],
  UnaryExpression: ['argument'],
};

const unwrap = node => (typeWrappers.has(node?.type) ? unwrap(node.expression) : node);

const isLogicalSpread = node =>
  node?.type === 'LogicalExpression' &&
  node.operator === '&&' &&
  literalTypes.has(unwrap(node.right)?.type);

const isSingleLineArrowBody = node => {
  const arrow = node.parent;

  return (
    arrow?.type === 'ArrowFunctionExpression' &&
    arrow.expression &&
    arrow.body === node &&
    arrow.loc.start.line === arrow.loc.end.line
  );
};

export const noTernaryPayloadRule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Require ternary results to be named before they enter a call payload',
    },
    schema: [
      {
        type: 'object',
        properties: {allowSingleLineArrowBodies: {type: 'boolean'}},
        additionalProperties: false,
      },
    ],
    defaultOptions: [{allowSingleLineArrowBodies: false}],
    messages: {
      named:
        'Name this ternary result in a const before the call, then pass it by shorthand or spread the named object (keep omitted keys omitted).',
      namedSpread:
        'Name this conditional spread in a const before the call, then spread the named object (keep omitted keys omitted).',
    },
  },

  create(context) {
    const [{allowSingleLineArrowBodies}] = context.options;

    const visitEntry = (entry, isSpread = false) => {
      const value = unwrap(entry);

      if (value?.type === 'ConditionalExpression') {
        context.report({node: value, messageId: 'named'});
      } else if (isSpread && isLogicalSpread(value)) {
        context.report({node: value, messageId: 'namedSpread'});
      } else if (literalTypes.has(value?.type)) {
        visitLiteral(value);
      } else {
        expressionChildren[value?.type]?.forEach(key => visitEntry(value[key]));
      }
    };

    const visitLiteral = literal => {
      const entries = literal.type === 'ObjectExpression' ? literal.properties : literal.elements;

      entries.forEach(entry => {
        if (entry?.type === 'SpreadElement') {
          visitEntry(entry.argument, true);
        } else if (entry?.type === 'Property') {
          visitEntry(entry.value);
        } else {
          visitEntry(entry);
        }
      });
    };

    const checkCall = node => {
      if (allowSingleLineArrowBodies && isSingleLineArrowBody(node)) {
        return;
      }

      node.arguments.forEach(argument => {
        const payload = unwrap(argument);

        if (literalTypes.has(payload.type)) {
          visitLiteral(payload);
        }
      });
    };

    return {CallExpression: checkCall, NewExpression: checkCall};
  },
};

export const ternaryPayloadPlugin = {
  rules: {
    'no-ternary-in-call-payload': noTernaryPayloadRule,
  },
};

export default {
  'shelf/no-ternary-in-call-payload': 'error',
};
