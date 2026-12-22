import assert from 'node:assert/strict';
import test from 'node:test';
import tsEslint from 'typescript-eslint';
import {RuleTester} from 'eslint';
import frontend from '../presets/frontend.js';
import typescript from '../presets/typescript.js';
import {noLiteralRegexRule} from './no-literal-regex.js';

const enablesRule = config =>
  config.some(entry => entry.plugins?.shelf && entry.rules?.['shelf/no-literal-regex'] === 'error');

test('both presets reject literal regexes', () => {
  assert.equal(enablesRule(frontend), true);
  assert.equal(enablesRule(typescript), true);
});

const ruleTester = new RuleTester({
  languageOptions: {ecmaVersion: 'latest', parser: tsEslint.parser, sourceType: 'module'},
});

const invalid = (code, text, advice) => {
  return {
    code,
    errors: [{messageId: 'literalText', data: {text: JSON.stringify(text), advice}}],
  };
};

ruleTester.run('no-literal-regex', noLiteralRegexRule, {
  valid: [
    String.raw`/^\d+$/.test(s);`,
    '/foo/i.test(s);',
    '/^foo/m.test(s);',
    '/foo/s.test(s);',
    '/foo/y.test(s);',
    '/a|b/.test(s);',
    '/(foo)/.test(s);',
    '/a.b/.test(s);',
    '/a{2}/.test(s);',
    '/a{2,}/.test(s);',
    String.raw`/\bfoo/.test(s);`,
    String.raw`/\x41/.test(s);`,
    String.raw`/\u{1F600}/u.test(s);`,
    '/^/.test(s);',
    String.raw`s.replace(/\/+$/, '');`,
    String.raw`s.replace(/[_\s-]+/g, ' ');`,
    's.match(/x/g);',
    's.search(/x/);',
    "new RegExp('x').test(s);",
    'page.getByText(/Save/);',
    'expect(page).toHaveURL(/settings/);',
    'verifier.match(s, /x/);',
    'assert.throws(run, TypeError, /x/);',
    "s.startsWith('/');",
    "assert.throws(run, {message: 'Missing key'});",
  ],
  invalid: [
    invalid(String.raw`/^\//.test(p);`, '/', 'use value.startsWith("/")'),
    invalid('/-end$/.test(s);', '-end', 'use value.endsWith("-end")'),
    invalid('/^ready$/.test(s);', 'ready', 'use value === "ready"'),
    invalid(String.raw`/a\.b/u.test(s);`, 'a.b', 'use value.includes("a.b")'),
    invalid(String.raw`/cost: \$/.test(s);`, 'cost: $', 'use value.includes("cost: $")'),
    invalid('/^{id}/.test(s);', '{id}', 'use value.startsWith("{id}")'),
    invalid('/x/v.test(s);', 'x', 'use value.includes("x")'),
    invalid(
      String.raw`url.replace(/\/$/, '');`,
      '/',
      'check endsWith("/"), then slice(0, -suffix.length)'
    ),
    invalid(
      "id.replace(/^job#/, '');",
      'job#',
      'check startsWith("job#"), then slice(prefix.length)'
    ),
    invalid("s.replace(/^none$/, '');", 'none', 'compare with === "none"'),
    invalid("s.replace(/-/g, '_');", '-', 'use replaceAll("-", …)'),
    invalid("s?.replace(/-/, '_');", '-', 'use replace("-", …)'),
    invalid("s.replaceAll(/-/g, '_');", '-', 'use replaceAll("-", …)'),
    invalid(String.raw`s.split(/\n/);`, '\n', String.raw`use split("\n")`),
    invalid('expect(t).toMatch(/^tp1:/);', 'tp1:', 'assert on value.startsWith("tp1:")'),
    invalid('expect(t).not.toMatch(/saved/);', 'saved', 'use toContain("saved")'),
    invalid('expect(t).toMatch(/^saved$/);', 'saved', 'use toBe("saved")'),
    invalid(
      'expect(fn).toThrow(/conflicting values/);',
      'conflicting values',
      'use toThrow("conflicting values"), or toThrow(new Error(…)) with the full message'
    ),
    invalid(
      'expect(load()).rejects.toThrowError(/HTTP 500/);',
      'HTTP 500',
      'use toThrow("HTTP 500"), or toThrow(new Error(…)) with the full message'
    ),
    invalid(
      'expect.stringMatching(/-cil$/);',
      '-cil',
      'use expect.stringContaining("-cil"), or assert on value.endsWith("-cil")'
    ),
    invalid('expect.stringMatching(/cil/);', 'cil', 'use expect.stringContaining("cil")'),
    invalid('expect.stringMatching(/^cil$/);', 'cil', 'use the string "cil"'),
    invalid('assert.match(html, /Total/);', 'Total', 'assert on value.includes("Total")'),
    invalid('assert.doesNotMatch(html, /Total/);', 'Total', 'assert on value.includes("Total")'),
    invalid(
      String.raw`assert.throws(fn, /Unknown config\.json key/);`,
      'Unknown config.json key',
      'use {message: …} with the full message, or a predicate that checks error.message for "Unknown config.json key"'
    ),
    invalid(
      'assert.rejects(p, /Stopped before/);',
      'Stopped before',
      'use {message: …} with the full message, or a predicate that checks error.message for "Stopped before"'
    ),
  ],
});
