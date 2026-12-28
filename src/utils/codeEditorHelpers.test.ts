import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCodeEditorKeyDown } from './codeEditorHelpers';

test('auto-closes opening brackets and places caret inside', () => {
  const paren = applyCodeEditorKeyDown({
    key: '(',
    value: 'print',
    selectionStart: 5,
    selectionEnd: 5,
  });
  assert.deepEqual(paren, {
    value: 'print()',
    selectionStart: 6,
    selectionEnd: 6,
  });

  const brace = applyCodeEditorKeyDown({
    key: '{',
    value: 'data = ',
    selectionStart: 7,
    selectionEnd: 7,
  });
  assert.deepEqual(brace, {
    value: 'data = {}',
    selectionStart: 8,
    selectionEnd: 8,
  });

  const square = applyCodeEditorKeyDown({
    key: '[',
    value: 'items = ',
    selectionStart: 8,
    selectionEnd: 8,
  });
  assert.deepEqual(square, {
    value: 'items = []',
    selectionStart: 9,
    selectionEnd: 9,
  });
});

test('auto-closes double, single, and backtick quotes and skips over closing quote', () => {
  const dbl = applyCodeEditorKeyDown({
    key: '"',
    value: 'print()',
    selectionStart: 6,
    selectionEnd: 6,
  });
  assert.deepEqual(dbl, {
    value: 'print("")',
    selectionStart: 7,
    selectionEnd: 7,
  });

  const skipQuote = applyCodeEditorKeyDown({
    key: '"',
    value: 'print("hi")',
    selectionStart: 9,
    selectionEnd: 9,
  });
  assert.deepEqual(skipQuote, {
    value: 'print("hi")',
    selectionStart: 10,
    selectionEnd: 10,
  });

  const backtick = applyCodeEditorKeyDown({
    key: '`',
    value: 'const msg = ',
    selectionStart: 12,
    selectionEnd: 12,
  });
  assert.deepEqual(backtick, {
    value: 'const msg = ``',
    selectionStart: 13,
    selectionEnd: 13,
  });
});

test('does not double apostrophes inside English contractions', () => {
  const contraction = applyCodeEditorKeyDown({
    key: "'",
    value: '# don',
    selectionStart: 5,
    selectionEnd: 5,
  });
  assert.equal(contraction, null);
});

test('wraps highlighted selection in brackets or quotes', () => {
  const wrapped = applyCodeEditorKeyDown({
    key: '"',
    value: 'print(hello)',
    selectionStart: 6,
    selectionEnd: 11,
  });
  assert.deepEqual(wrapped, {
    value: 'print("hello")',
    selectionStart: 7,
    selectionEnd: 12,
  });
});

test('skips over closing bracket when already next character', () => {
  const skip = applyCodeEditorKeyDown({
    key: ')',
    value: 'print("hi")',
    selectionStart: 10,
    selectionEnd: 10,
  });
  assert.deepEqual(skip, {
    value: 'print("hi")',
    selectionStart: 11,
    selectionEnd: 11,
  });
});

test('smart backspace deletes matching empty pair together', () => {
  const bs = applyCodeEditorKeyDown({
    key: 'Backspace',
    value: 'print("")',
    selectionStart: 7,
    selectionEnd: 7,
  });
  assert.deepEqual(bs, {
    value: 'print()',
    selectionStart: 6,
    selectionEnd: 6,
  });
});

test('smart enter indents after colon and expands between braces', () => {
  const afterColon = applyCodeEditorKeyDown({
    key: 'Enter',
    value: 'if total > 10:',
    selectionStart: 14,
    selectionEnd: 14,
    indentUnit: '    ',
  });
  assert.deepEqual(afterColon, {
    value: 'if total > 10:\n    ',
    selectionStart: 19,
    selectionEnd: 19,
  });

  const betweenBraces = applyCodeEditorKeyDown({
    key: 'Enter',
    value: 'function run() {}',
    selectionStart: 16,
    selectionEnd: 16,
    indentUnit: '  ',
  });
  assert.deepEqual(betweenBraces, {
    value: 'function run() {\n  \n}',
    selectionStart: 19,
    selectionEnd: 19,
  });
});

test('tab and shift+tab indent and dedent lines cleanly', () => {
  const indented = applyCodeEditorKeyDown({
    key: 'Tab',
    value: 'a = 1\nb = 2',
    selectionStart: 0,
    selectionEnd: 11,
    indentUnit: '  ',
  });
  assert.deepEqual(indented, {
    value: '  a = 1\n  b = 2',
    selectionStart: 2,
    selectionEnd: 15,
  });

  const dedented = applyCodeEditorKeyDown({
    key: 'Tab',
    shiftKey: true,
    value: '  a = 1\n  b = 2',
    selectionStart: 2,
    selectionEnd: 15,
    indentUnit: '  ',
  });
  assert.deepEqual(dedented, {
    value: 'a = 1\nb = 2',
    selectionStart: 0,
    selectionEnd: 11,
  });
});
