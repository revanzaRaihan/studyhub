import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCodeSuggestion,
  getCodeSuggestions,
} from './codeSuggestions';

test('suggests Python string methods after inferred string variable dot', () => {
  const code = 'name = input("Name: ")\nname.';
  const res = getCodeSuggestions(code, code.length, 'python');
  assert.ok(res);
  assert.equal(res.trigger, 'dot');
  const labels = res.items.map((i) => i.label);
  assert.ok(labels.includes('strip'));
  assert.ok(labels.includes('lower'));
  assert.ok(labels.includes('split'));
});

test('filters Python list methods and places caret inside parentheses for args', () => {
  const code = 'items = [1, 2]\nitems.ap';
  const res = getCodeSuggestions(code, code.length, 'python');
  assert.ok(res);
  assert.equal(res.items[0].label, 'append');
  const applied = applyCodeSuggestion(code, res, res.items[0]);
  assert.equal(applied.value, 'items = [1, 2]\nitems.append()');
  // Caret lands inside `append(|)`
  assert.equal(applied.selectionStart, applied.value.length - 1);
});

test('supports chained Pygame module completions', () => {
  const code = 'import pygame\npygame.draw.';
  const res = getCodeSuggestions(code, code.length, 'python');
  assert.ok(res);
  const labels = res.items.map((i) => i.label);
  assert.ok(labels.includes('rect'));
  assert.ok(labels.includes('circle'));
  assert.ok(labels.includes('line'));
});

test('suggests JavaScript console, document, and inferred DOM element methods', () => {
  const code1 = 'console.l';
  const res1 = getCodeSuggestions(code1, code1.length, 'javascript');
  assert.ok(res1);
  assert.equal(res1.items[0].label, 'log');
  const applied1 = applyCodeSuggestion(code1, res1, res1.items[0]);
  assert.equal(applied1.value, 'console.log()');
  assert.equal(applied1.selectionStart, 'console.log('.length);

  const code2 = 'const btn = document.querySelector("#go");\nbtn.add';
  const res2 = getCodeSuggestions(code2, code2.length, 'javascript');
  assert.ok(res2);
  assert.equal(res2.items[0].label, 'addEventListener');
});

test('suppresses suggestions inside strings and comments', () => {
  const pyStr = 'msg = "hello.st';
  assert.equal(getCodeSuggestions(pyStr, pyStr.length, 'python'), null);

  const pyComment = '# print';
  assert.equal(getCodeSuggestions(pyComment, pyComment.length, 'python'), null);

  const jsComment = '// console.';
  assert.equal(getCodeSuggestions(jsComment, jsComment.length, 'javascript'), null);
});

test('includes locally defined functions and variables in suggestions', () => {
  const code = 'def calc_total(price):\n    return price\ncalc';
  const res = getCodeSuggestions(code, code.length, 'python');
  assert.ok(res);
  assert.equal(res.items[0].label, 'calc_total');
  assert.equal(res.items[0].kind, 'function');
});

test('avoids duplicating parentheses when opening paren already follows caret', () => {
  const code = 'pr("hi")';
  const res = getCodeSuggestions(code, 2, 'python', true);
  assert.ok(res);
  const printItem = res.items.find((i) => i.label === 'print');
  assert.ok(printItem);
  const applied = applyCodeSuggestion(code, res, printItem);
  assert.equal(applied.value, 'print("hi")');
});
