import assert from 'node:assert/strict';
import test from 'node:test';
import {
  summarizeActiveCode,
  validatePracticeSubmission,
} from './lessonCheckpointRunner.ts';

test('summarizeActiveCode ignores commented print and masks strings', () => {
  const s = summarizeActiveCode(
    '# print("komentar")\nprint("Halo " + "Dunia")\nprint(10 * 3)',
    'python'
  );
  assert.equal(s.stringLiteralCount, 2);
  assert.ok(!s.codeWithoutStringsOrComments.includes('komentar'));
  assert.ok(s.codeWithoutStringsOrComments.includes('__STR__'));
});

test('validatePracticeSubmission catches Print capital P error kindly', () => {
  const res = validatePracticeSubmission(
    'Print("Halo")',
    {
      ok: false,
      stdout: '',
      stderr: "NameError: name 'Print' is not defined",
    },
    { minPrintCalls: 1, minOutputLines: 1 },
    'python'
  );
  assert.equal(res.passed, false);
  assert.match(res.feedback, /huruf kecil/);
});

test('validatePracticeSubmission enforces real numeric math & string concat on Point 04', () => {
  // Hardcoded string "48" instead of real unquoted math must fail
  const fakeMath = validatePracticeSubmission(
    'print("12 * 4")\nprint("Halo " + "Coder")',
    {
      ok: true,
      stdout: '12 * 4\nHalo Coder',
      stderr: '',
    },
    {
      minPrintCalls: 2,
      minOutputLines: 2,
      requireNumericMath: true,
      requireStringConcat: true,
    },
    'python'
  );
  assert.equal(fakeMath.passed, false);
  assert.match(fakeMath.feedback, /tanpa tanda kutip/);

  // Genuine unquoted math + genuine string concatenation passes
  const realBoth = validatePracticeSubmission(
    'print(12 * 4)\nprint("Halo " + "Coder")',
    {
      ok: true,
      stdout: '48\nHalo Coder',
      stderr: '',
    },
    {
      minPrintCalls: 2,
      minOutputLines: 2,
      requireNumericMath: true,
      requireStringConcat: true,
    },
    'python'
  );
  assert.equal(realBoth.passed, true);
});

test('validatePracticeSubmission checks Lesson 2 variables, type casting, list literal, index, and append', () => {
  // Type casting check
  const noCast = validatePracticeSubmission(
    'uang = input("Bayar: ")\nprint(uang)',
    { ok: true, stdout: 'Bayar: 20000\n20000', stderr: '' },
    { allowInput: true, minInputCalls: 1, requireTypeCast: true },
    'python'
  );
  assert.equal(noCast.passed, false);
  assert.match(noCast.feedback, /Type Casting/i);

  const withCast = validatePracticeSubmission(
    'uang = int(input("Bayar: "))\nprint(uang - 15000)',
    { ok: true, stdout: 'Bayar: 20000\n5000', stderr: '' },
    { allowInput: true, minInputCalls: 1, requireTypeCast: true, minPrintCalls: 1 },
    'python'
  );
  assert.equal(withCast.passed, true);

  // List + index + append checks
  const listRes = validatePracticeSubmission(
    'items = ["A", "B", "C"]\nprint(items[0])\nitems[1] = "Z"\nitems.append("D")\nprint(items)',
    { ok: true, stdout: "A\n['A', 'Z', 'C', 'D']", stderr: '' },
    {
      requireListLiteralMinItems: 3,
      requireIndexAccess: true,
      requireIndexAssignment: true,
      requireMethodCall: 'append',
      minPrintCalls: 2,
    },
    'python'
  );
  assert.equal(listRes.passed, true);
});

test('validatePracticeSubmission checks Lesson 3 dictionary literals, key access/assignment, any-method, and removal', () => {
  // Set literal {1, 2} without colons must not count as dictionary
  const setNotDict = validatePracticeSubmission(
    'angka = {1, 2}\nprint(angka)',
    { ok: true, stdout: '{1, 2}', stderr: '' },
    { requireDictLiteralMinPairs: 2, minPrintCalls: 1 },
    'python'
  );
  assert.equal(setNotDict.passed, false);

  // Dictionary creation + key access + key assignment + pop
  const dictPass = validatePracticeSubmission(
    'karakter = {"nama": "Kairo", "level": 10, "hp": 100}\nprint(karakter["nama"])\nkarakter["senjata"] = "Pedang"\nkarakter.pop("hp")\nprint(karakter)',
    {
      ok: true,
      stdout: "Kairo\n{'nama': 'Kairo', 'level': 10, 'senjata': 'Pedang'}",
      stderr: '',
    },
    {
      requireDictLiteralMinPairs: 3,
      requireDictKeyAccess: true,
      requireDictKeyAssignment: true,
      requireMethodCall: 'pop',
      minPrintCalls: 2,
      mustExcludeLastLine: ["'hp'"],
    },
    'python'
  );
  assert.equal(dictPass.passed, true);

  // List management: insert/append + remove + final line exclusion
  const listManagePass = validatePracticeSubmission(
    'keranjang = ["Buku", "Pensil", "Penghapus"]\nkeranjang.insert(0, "Spidol")\nkeranjang.remove("Pensil")\nprint(keranjang)',
    {
      ok: true,
      stdout: "['Spidol', 'Buku', 'Penghapus']",
      stderr: '',
    },
    {
      requireAnyMethodCall: ['append', 'insert'],
      requireMethodCall: 'remove',
      minPrintCalls: 1,
      mustExcludeLastLine: ['Pensil'],
    },
    'python'
  );
  assert.equal(listManagePass.passed, true);
});

test('validatePracticeSubmission checks Lesson 4 for/while loops, maxPrintCalls, indentation maxOutputLines, and error hints', () => {
  // 4 manual print() calls without a for loop must fail maxPrintCalls / requireForLoop
  const manualPrints = validatePracticeSubmission(
    'print("Siap")\nprint("Siap")\nprint("Siap")\nprint("Siap")',
    { ok: true, stdout: 'Siap\nSiap\nSiap\nSiap', stderr: '' },
    {
      requireForLoop: true,
      requireRangeCall: true,
      minPrintCalls: 1,
      maxPrintCalls: 1,
      minOutputLines: 4,
    },
    'python'
  );
  assert.equal(manualPrints.passed, false);

  const validForLoop = validatePracticeSubmission(
    'for i in range(4):\n  print("Siap")',
    { ok: true, stdout: 'Siap\nSiap\nSiap\nSiap', stderr: '' },
    {
      requireForLoop: true,
      requireRangeCall: true,
      minPrintCalls: 1,
      maxPrintCalls: 1,
      minOutputLines: 4,
    },
    'python'
  );
  assert.equal(validForLoop.passed, true);

  // IndentationError and InfiniteLoopGuard friendly Indonesian messages
  const indentErr = validatePracticeSubmission(
    'for i in range(3):\nprint("Halo")',
    {
      ok: false,
      stdout: '',
      stderr: 'IndentationError: expected an indented block',
    },
    { requireForLoop: true },
    'python'
  );
  assert.equal(indentErr.passed, false);
  assert.match(indentErr.feedback, /menjorok ke kanan/);

  const infErr = validatePracticeSubmission(
    'while True:\n  print("x")',
    {
      ok: false,
      stdout: 'x\nx',
      stderr: '_InfiniteLoopError: InfiniteLoopGuard: Output melebihi 1500 baris',
    },
    { requireWhileLoop: true },
    'python'
  );
  assert.equal(infErr.passed, false);
  assert.match(infErr.feedback, /Infinite Loop/);

  // Indenting the closing print inside the loop (6 output lines instead of 4) fails with custom hint
  const overIndented = validatePracticeSubmission(
    'for i in range(3):\n  print("Pemanasan", i)\n  print("Selesai!")',
    {
      ok: true,
      stdout:
        'Pemanasan 0\nSelesai!\nPemanasan 1\nSelesai!\nPemanasan 2\nSelesai!',
      stderr: '',
    },
    {
      requireForLoop: true,
      minPrintCalls: 2,
      minOutputLines: 4,
      maxOutputLines: 4,
      maxOutputLinesFeedback: 'Pastikan tetap rata kiri di luar loop!',
    },
    'python'
  );
  assert.equal(overIndented.passed, false);
  assert.match(overIndented.feedback, /rata kiri/);
});
