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

test('covers full Python 3 str, set, dict, tuple, int, and file methods', () => {
  const strCode = 's = "hello"\ns.remove';
  const strRes = getCodeSuggestions(strCode, strCode.length, 'python');
  assert.ok(strRes);
  const strLabels = strRes.items.map((i) => i.label);
  assert.ok(strLabels.includes('removeprefix'));
  assert.ok(strLabels.includes('removesuffix'));
  assert.equal(strRes.items[0].returnType, 'str');

  const setCode = 'tags = {"py", "js"}\ntags.inter';
  const setRes = getCodeSuggestions(setCode, setCode.length, 'python');
  assert.ok(setRes);
  assert.equal(setRes.items[0].label, 'intersection');

  const dictCode = 'user = {"name": "Alex"}\nuser.setdef';
  const dictRes = getCodeSuggestions(dictCode, dictCode.length, 'python');
  assert.ok(dictRes);
  assert.equal(dictRes.items[0].label, 'setdefault');

  const fileCode = 'with open("notes.txt", "r") as f:\n    f.readl';
  const fileRes = getCodeSuggestions(fileCode, fileCode.length, 'python');
  assert.ok(fileRes);
  const fileLabels = fileRes.items.map((i) => i.label);
  assert.ok(fileLabels.includes('readline'));
  assert.ok(fileLabels.includes('readlines'));
});

test('supports Python import, from-import, and module alias resolution', () => {
  const impCode = 'import ma';
  const impRes = getCodeSuggestions(impCode, impCode.length, 'python');
  assert.ok(impRes);
  assert.equal(impRes.trigger, 'import');
  assert.equal(impRes.items[0].label, 'math');

  const fromCode = 'from math import sq';
  const fromRes = getCodeSuggestions(fromCode, fromCode.length, 'python');
  assert.ok(fromRes);
  assert.equal(fromRes.trigger, 'import');
  assert.equal(fromRes.items[0].label, 'sqrt');
  // In import statements, inserting sqrt must NOT append ()
  const appliedImport = applyCodeSuggestion(fromCode, fromRes, fromRes.items[0]);
  assert.equal(appliedImport.value, 'from math import sqrt');

  const aliasCode = 'import pygame as pg\nscreen = pg.display.set_mode((800, 600))\nscreen.bl';
  const aliasRes = getCodeSuggestions(aliasCode, aliasCode.length, 'python');
  assert.ok(aliasRes);
  assert.equal(aliasRes.items[0].label, 'blit');

  const pgDrawAlias = 'import pygame as pg\npg.draw.cir';
  const pgDrawRes = getCodeSuggestions(pgDrawAlias, pgDrawAlias.length, 'python');
  assert.ok(pgDrawRes);
  assert.equal(pgDrawRes.items[0].label, 'circle');

  const fromSymCode = 'from random import choice as pick\npi';
  const fromSymRes = getCodeSuggestions(fromSymCode, fromSymCode.length, 'python');
  assert.ok(fromSymRes);
  assert.ok(fromSymRes.items.some((i) => i.label === 'pick'));
});

test('parses user-defined Python classes for self. and instance members', () => {
  const insideClass = [
    'class Hero:',
    '    def __init__(self, name, hp):',
    '        self.name = name',
    '        self.hp = hp',
    '    def heal(self, amount):',
    '        self.',
  ].join('\n');
  const selfRes = getCodeSuggestions(insideClass, insideClass.length, 'python');
  assert.ok(selfRes);
  const selfLabels = selfRes.items.map((i) => i.label);
  assert.ok(selfLabels.includes('name'));
  assert.ok(selfLabels.includes('hp'));
  assert.ok(selfLabels.includes('heal'));

  const instanceCode = [
    'class Hero:',
    '    def __init__(self, name, hp):',
    '        self.name = name',
    '        self.hp = hp',
    '    def heal(self, amount):',
    '        self.hp += amount',
    '',
    'player = Hero("Alex", 100)',
    'player.',
  ].join('\n');
  const instRes = getCodeSuggestions(instanceCode, instanceCode.length, 'python');
  assert.ok(instRes);
  const instLabels = instRes.items.map((i) => i.label);
  assert.ok(instLabels.includes('heal'));
  assert.ok(instLabels.includes('name'));
  assert.ok(instLabels.includes('hp'));
});

test('infers types from annotations, chained method calls, and Pygame loops', () => {
  const annotCode = 'def format_user(name: str, scores: list):\n    name.title\n    scores.ex';
  const annotRes = getCodeSuggestions(annotCode, annotCode.length, 'python');
  assert.ok(annotRes);
  assert.equal(annotRes.items[0].label, 'extend');

  const chainCode = 'line = "  a,b,c  "\nline.strip().sp';
  const chainRes = getCodeSuggestions(chainCode, chainCode.length, 'python');
  assert.ok(chainRes);
  assert.equal(chainRes.items[0].label, 'split');

  const chainListCode = 'line = "a,b,c"\nline.split(",").ap';
  const chainListRes = getCodeSuggestions(chainListCode, chainListCode.length, 'python');
  assert.ok(chainListRes);
  assert.equal(chainListRes.items[0].label, 'append');

  const eventCode = 'import pygame\nfor event in pygame.event.get():\n    event.';
  const eventRes = getCodeSuggestions(eventCode, eventCode.length, 'python');
  assert.ok(eventRes);
  const eventLabels = eventRes.items.map((i) => i.label);
  assert.ok(eventLabels.includes('type'));
  assert.ok(eventLabels.includes('key'));
});

test('suggests Python exceptions cleanly after except and raise', () => {
  const exceptCode = 'try:\n    int("x")\nexcept Val';
  const exceptRes = getCodeSuggestions(exceptCode, exceptCode.length, 'python');
  assert.ok(exceptRes);
  assert.equal(exceptRes.items[0].label, 'ValueError');
  const appliedExcept = applyCodeSuggestion(exceptCode, exceptRes, exceptRes.items[0]);
  assert.equal(appliedExcept.value, 'try:\n    int("x")\nexcept ValueError');

  const raiseCode = 'raise ZeroDiv';
  const raiseRes = getCodeSuggestions(raiseCode, raiseCode.length, 'python');
  assert.ok(raiseRes);
  assert.equal(raiseRes.items[0].label, 'ZeroDivisionError');
  const appliedRaise = applyCodeSuggestion(raiseCode, raiseRes, raiseRes.items[0]);
  assert.equal(appliedRaise.value, 'raise ZeroDivisionError()');
});

test('supports Python standard library modules like json, re, collections, pathlib, datetime', () => {
  const jsonCode = 'import json\njson.du';
  const jsonRes = getCodeSuggestions(jsonCode, jsonCode.length, 'python');
  assert.ok(jsonRes);
  assert.ok(jsonRes.items.some((i) => i.label === 'dumps'));
  assert.ok(jsonRes.items.some((i) => i.label === 'dump'));

  const counterCode = 'from collections import Counter\nc = Counter("banana")\nc.most';
  const counterRes = getCodeSuggestions(counterCode, counterCode.length, 'python');
  assert.ok(counterRes);
  assert.equal(counterRes.items[0].label, 'most_common');

  const pathCode = 'from pathlib import Path\np = Path("notes.txt")\np.read_t';
  const pathRes = getCodeSuggestions(pathCode, pathCode.length, 'python');
  assert.ok(pathRes);
  assert.equal(pathRes.items[0].label, 'read_text');

  const dtCode = 'from datetime import datetime\nnow = datetime.now()\nnow.strf';
  const dtRes = getCodeSuggestions(dtCode, dtCode.length, 'python');
  assert.ok(dtRes);
  assert.equal(dtRes.items[0].label, 'strftime');
});

test('suggests short Python keywords like if, in, or, for from first letter without hiding exact matches', () => {
  // Typing `i` immediately surfaces `if` at #1 and excludes mid-word fuzzy matches
  const oneChar = getCodeSuggestions('i', 1, 'python');
  assert.ok(oneChar);
  assert.equal(oneChar.items[0].label, 'if');
  assert.ok(!oneChar.items.some((i) => i.label === 'elif'));

  // Typing `if` keeps `if` at #1 above `elif`
  const twoChar = getCodeSuggestions('if', 2, 'python');
  assert.ok(twoChar);
  assert.equal(twoChar.items[0].label, 'if');
  assert.equal(twoChar.items[1].label, 'elif');

  // Typing `el` shows `elif` and `else`
  const elRes = getCodeSuggestions('el', 2, 'python');
  assert.ok(elRes);
  const elLabels = elRes.items.map((i) => i.label);
  assert.ok(elLabels.includes('elif'));
  assert.ok(elLabels.includes('else'));

  // Completed sole non-callable keyword closes auto-popup so Enter/`:` works cleanly
  assert.equal(getCodeSuggestions('else', 4, 'python', false), null);
  assert.ok(getCodeSuggestions('else', 4, 'python', true));

  // Single letter with no prefix matches (e.g. `x`) does not spam fuzzy matches like `max`/`hex`
  assert.equal(getCodeSuggestions('x', 1, 'python'), null);

  // Lowercase `true`, `false`, `none` stay open so student can press Enter to insert `True`, `False`, `None`
  const lowerTrue = getCodeSuggestions('while true', 'while true'.length, 'python');
  assert.ok(lowerTrue);
  assert.equal(lowerTrue.items[0].label, 'True');
  const appliedTrue = applyCodeSuggestion('while true', lowerTrue, lowerTrue.items[0]);
  assert.equal(appliedTrue.value, 'while True');

  const lowerFalse = getCodeSuggestions('done = false', 'done = false'.length, 'python');
  assert.ok(lowerFalse);
  assert.equal(lowerFalse.items[0].label, 'False');

  const lowerNone = getCodeSuggestions('x = none', 'x = none'.length, 'python');
  assert.ok(lowerNone);
  assert.equal(lowerNone.items[0].label, 'None');

  // Exact-case `True` already matches so auto-popup closes cleanly
  assert.equal(getCodeSuggestions('while True', 'while True'.length, 'python'), null);

  // JavaScript `i` also surfaces `if`
  const jsOneChar = getCodeSuggestions('i', 1, 'javascript');
  assert.ok(jsOneChar);
  assert.ok(jsOneChar.items.some((i) => i.label === 'if'));
});
