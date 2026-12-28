import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEditorHistory,
  pushEditorHistory,
  redoEditorHistory,
  undoEditorHistory,
} from './editorHistory';

test('supports multi-step undo and redo with exact caret restoration', () => {
  let h = createEditorHistory('');
  h = pushEditorHistory(
    h,
    { value: 'print()', selectionStart: 6, selectionEnd: 6 },
    { now: 1000 }
  );
  h = pushEditorHistory(
    h,
    { value: 'print("hi")', selectionStart: 10, selectionEnd: 10 },
    { now: 2000 }
  );

  const u1 = undoEditorHistory(h);
  assert.ok(u1);
  assert.equal(u1.snapshot.value, 'print()');
  assert.equal(u1.snapshot.selectionStart, 6);

  const u2 = undoEditorHistory(u1.state);
  assert.ok(u2);
  assert.equal(u2.snapshot.value, '');
  assert.equal(undoEditorHistory(u2.state), null);

  const r1 = redoEditorHistory(u2.state);
  assert.ok(r1);
  assert.equal(r1.snapshot.value, 'print()');

  const r2 = redoEditorHistory(r1.state);
  assert.ok(r2);
  assert.equal(r2.snapshot.value, 'print("hi")');
  assert.equal(redoEditorHistory(r2.state), null);
});

test('coalesces rapid continuous word typing but splits on spaces and newlines', () => {
  let h = createEditorHistory('');
  h = pushEditorHistory(
    h,
    { value: 'a', selectionStart: 1, selectionEnd: 1 },
    { coalesce: true, now: 100 }
  );
  h = pushEditorHistory(
    h,
    { value: 'ab', selectionStart: 2, selectionEnd: 2 },
    { coalesce: true, now: 150 }
  );
  h = pushEditorHistory(
    h,
    { value: 'abc', selectionStart: 3, selectionEnd: 3 },
    { coalesce: true, now: 200 }
  );
  // Rapid typing merged into 1 undo step after ''
  assert.equal(h.entries.length, 2);
  assert.equal(h.entries[1].value, 'abc');

  // Typing a space creates a new checkpoint
  h = pushEditorHistory(
    h,
    { value: 'abc ', selectionStart: 4, selectionEnd: 4 },
    { coalesce: true, now: 250 }
  );
  assert.equal(h.entries.length, 3);
});

test('editing after undo discards the old redo branch', () => {
  let h = createEditorHistory('a');
  h = pushEditorHistory(h, { value: 'ab', selectionStart: 2, selectionEnd: 2 });
  h = pushEditorHistory(h, { value: 'abc', selectionStart: 3, selectionEnd: 3 });

  const u = undoEditorHistory(h);
  assert.ok(u);
  h = pushEditorHistory(u.state, {
    value: 'ax',
    selectionStart: 2,
    selectionEnd: 2,
  });

  assert.equal(redoEditorHistory(h), null);
  const back = undoEditorHistory(h);
  assert.ok(back);
  assert.equal(back.snapshot.value, 'ab');
});
