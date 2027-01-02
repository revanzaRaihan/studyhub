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

test('validatePracticeSubmission checks Lesson 5 if/elif/else, comparison/logical ops, break, and = vs == hint', () => {
  // Single `=` inside `if` gives friendly == hint
  const assignInIf = validatePracticeSubmission(
    'if cuaca = "hujan":\n  print("Payung")',
    {
      ok: false,
      stdout: '',
      stderr:
        "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
    },
    { requireIfStatement: true },
    'python'
  );
  assert.equal(assignInIf.passed, false);
  assert.match(assignInIf.feedback, /==/);

  // Full if / elif / else + logical operator check
  const decisionPass = validatePracticeSubmission(
    'skor = 78\naktif = True\nif skor >= 90 and aktif:\n  print("Rank S")\nelif skor >= 75:\n  print("Rank A")\nelse:\n  print("Rank B")',
    { ok: true, stdout: 'Rank A', stderr: '' },
    {
      requireIfStatement: true,
      requireElifBranch: true,
      requireElseBranch: true,
      requireComparisonOp: true,
      requireLogicalOp: true,
      minPrintCalls: 3,
    },
    'python'
  );
  assert.equal(decisionPass.passed, true);

  // Conditional loop with `break` must exclude items after break target
  const missingBreak = validatePracticeSubmission(
    'laci = ["Kertas", "Kunci Rahasia", "Buku"]\nfor x in laci:\n  print(x)',
    { ok: true, stdout: 'Kertas\nKunci Rahasia\nBuku', stderr: '' },
    {
      requireForLoop: true,
      requireIfStatement: true,
      requireBreakKeyword: true,
      mustIncludeOutput: ['Kunci Rahasia'],
      mustExcludeOutput: ['Buku'],
    },
    'python'
  );
  assert.equal(missingBreak.passed, false);

  const validBreak = validatePracticeSubmission(
    'laci = ["Kertas", "Kunci Rahasia", "Buku"]\nfor x in laci:\n  print(x)\n  if x == "Kunci Rahasia":\n    break',
    { ok: true, stdout: 'Kertas\nKunci Rahasia', stderr: '' },
    {
      requireForLoop: true,
      requireIfStatement: true,
      requireBreakKeyword: true,
      mustIncludeOutput: ['Kunci Rahasia'],
      mustExcludeOutput: ['Buku'],
    },
    'python'
  );
  assert.equal(validBreak.passed, true);
});

test('validatePracticeSubmission checks Lesson 6 def definitions, function calls with (), and built-in functions', () => {
  // Defined function without calling `mulai()` must fail with friendly call hint
  const definedNotCalled = validatePracticeSubmission(
    'def mulai():\n  print("Siap")\n\nmulai',
    { ok: true, stdout: '', stderr: '' },
    { minFunctionDefs: 1, minCustomFunctionCalls: 1 },
    'python'
  );
  assert.equal(definedNotCalled.passed, false);
  assert.match(definedNotCalled.feedback, /belum dipanggil/);

  // Calling user-defined function twice passes
  const calledTwice = validatePracticeSubmission(
    'def header():\n  print("=== TOKO ===")\n\nheader()\nheader()',
    { ok: true, stdout: '=== TOKO ===\n=== TOKO ===', stderr: '' },
    {
      minFunctionDefs: 1,
      minCustomFunctionCalls: 2,
      maxPrintCalls: 1,
      minOutputLines: 2,
    },
    'python'
  );
  assert.equal(calledTwice.passed, true);

  // Built-in functions distinct count check (sum, len, round)
  const onlyOneBuiltin = validatePracticeSubmission(
    'skor = [80, 85, 92]\nprint(sum(skor))',
    { ok: true, stdout: '257', stderr: '' },
    {
      minBuiltinCallsFrom: {
        names: ['sum', 'len', 'round'],
        minDistinct: 3,
      },
    },
    'python'
  );
  assert.equal(onlyOneBuiltin.passed, false);

  const allThreeBuiltins = validatePracticeSubmission(
    'skor = [80, 85, 92]\nrata = sum(skor) / len(skor)\nprint(round(rata, 1))',
    { ok: true, stdout: '85.7', stderr: '' },
    {
      minBuiltinCallsFrom: {
        names: ['sum', 'len', 'round'],
        minDistinct: 3,
      },
      mustIncludeOutput: ['85.7'],
    },
    'python'
  );
  assert.equal(allThreeBuiltins.passed, true);
});

test('validatePracticeSubmission checks Lesson 7 ternary one-liner, list comprehension, and function parameters/defaults', () => {
  // Multi-line if/else must not pass requireTernaryOneLiner
  const multiIf = validatePracticeSubmission(
    'suhu = 32\nif suhu >= 30:\n  s = "Panas"\nelse:\n  s = "Sejuk"\nprint(s)',
    { ok: true, stdout: 'Panas', stderr: '' },
    { requireTernaryOneLiner: true, minPrintCalls: 1 },
    'python'
  );
  assert.equal(multiIf.passed, false);

  const ternaryPass = validatePracticeSubmission(
    'suhu = 32\ns = "Panas" if suhu >= 30 else "Sejuk"\nprint(s)',
    { ok: true, stdout: 'Panas', stderr: '' },
    { requireTernaryOneLiner: true, minPrintCalls: 1 },
    'python'
  );
  assert.equal(ternaryPass.passed, true);

  // List comprehension check
  const listCompPass = validatePracticeSubmission(
    'poin = [5, 10, 15]\nhasil = [x * 2 for x in poin]\nprint(hasil)',
    { ok: true, stdout: '[10, 20, 30]', stderr: '' },
    {
      requireListComprehension: true,
      mustIncludeOutput: ['[10, 20, 30]'],
    },
    'python'
  );
  assert.equal(listCompPass.passed, true);

  // Parameterized function with default parameter + maxFunctionDefs=1
  const twoSeparateFuncs = validatePracticeSubmission(
    'def a(x):\n  print(x)\ndef b(y):\n  print(y)\na(1)\nb(2)',
    { ok: true, stdout: '1\n2', stderr: '' },
    {
      minFunctionDefs: 1,
      maxFunctionDefs: 1,
      minParameterizedFunctionParams: 1,
    },
    'python'
  );
  assert.equal(twoSeparateFuncs.passed, false);

  const defaultParamPass = validatePracticeSubmission(
    'def hitung(harga, diskon=0):\n  print(harga - diskon)\n\nhitung(50000)\nhitung(harga=50000, diskon=10000)',
    { ok: true, stdout: '50000\n40000', stderr: '' },
    {
      minFunctionDefs: 1,
      maxFunctionDefs: 1,
      minParameterizedFunctionParams: 2,
      requireDefaultParam: true,
      minCustomFunctionCalls: 2,
    },
    'python'
  );
  assert.equal(defaultParamPass.passed, true);
});
