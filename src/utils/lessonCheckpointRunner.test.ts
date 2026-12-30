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
