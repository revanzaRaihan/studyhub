import assert from 'node:assert/strict';
import test from 'node:test';
import { STUDY_TRACKS } from '../data/studyCases.ts';
import {
  buildLessonCheckpointPages,
  computeMaxUnlockedPageIndex,
  resolveResumePageIndex,
} from './lessonCheckpoints.ts';

test('Lesson 1 Python Coder splits into 4 gated point pages + 1 Study Cases page', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson1 = pyTrack.lessons.find((l) => l.id === 'py-l1')!;
  const pages = buildLessonCheckpointPages(lesson1);

  assert.equal(pages.length, 5);
  assert.deepEqual(
    pages.map((p) => p.stepBadge),
    ['01', '02', '03', '04', 'Cases']
  );
  assert.equal(pages[0].practiceId, 'py-l1-cp1');
  assert.equal(pages[3].practiceId, 'py-l1-cp4');
  assert.equal(pages[4].kind, 'cases');

  // Fresh student can only access page 0
  assert.equal(computeMaxUnlockedPageIndex(pages, []), 0);

  // Solving point 01 & 02 unlocks up to page 2 (Poin 03)
  const maxAfter2 = computeMaxUnlockedPageIndex(pages, [
    'py-l1-cp1',
    'py-l1-cp2',
  ]);
  assert.equal(maxAfter2, 2);
  assert.equal(resolveResumePageIndex(null, maxAfter2), 2);
  assert.equal(resolveResumePageIndex(1, maxAfter2), 1);
  assert.equal(resolveResumePageIndex(4, maxAfter2), 2);
});

test('Lesson 2 Python Coder splits cleanly into 8 pages across Part 1 and Part 2', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson2 = pyTrack.lessons.find((l) => l.id === 'py-l2')!;
  const pages = buildLessonCheckpointPages(lesson2);

  assert.equal(pages.length, 8);
  assert.equal(pages[0].partLabel, 'Part 1');
  assert.equal(pages[0].practiceId, 'py-l2-p1-cp1');
  assert.equal(pages[1].practiceId, 'py-l2-p1-cp2');
  assert.equal(pages[2].practiceId, 'py-l2-p1-cp3');
  assert.equal(pages[3].kind, 'cases');
  assert.equal(pages[4].partLabel, 'Part 2');
  assert.equal(pages[4].practiceId, 'py-l2-p2-cp1');
  assert.equal(pages[5].practiceId, 'py-l2-p2-cp2');
  assert.equal(pages[6].practiceId, 'py-l2-p2-cp3');
  assert.equal(pages[7].kind, 'cases');
});

test('Lesson 3 Python Coder splits cleanly into 11 pages across Part 1, Part 2, and Part 3', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson3 = pyTrack.lessons.find((l) => l.id === 'py-l3')!;
  const pages = buildLessonCheckpointPages(lesson3);

  assert.equal(pages.length, 11);
  assert.deepEqual(
    pages.map((p) => `${p.partLabel}:${p.stepBadge}`),
    [
      'Part 1:01',
      'Part 1:02',
      'Part 1:03',
      'Part 1:Cases',
      'Part 2:01',
      'Part 2:02',
      'Part 2:Cases',
      'Part 3:01',
      'Part 3:02',
      'Part 3:03',
      'Part 3:Cases',
    ]
  );
  assert.equal(pages[0].practiceId, 'py-l3-p1-cp1');
  assert.equal(pages[2].practiceId, 'py-l3-p1-cp3');
  assert.equal(pages[3].kind, 'cases');
  assert.equal(pages[4].practiceId, 'py-l3-p2-cp1');
  assert.equal(pages[5].practiceId, 'py-l3-p2-cp2');
  assert.equal(pages[6].kind, 'cases');
  assert.equal(pages[7].practiceId, 'py-l3-p3-cp1');
  assert.equal(pages[9].practiceId, 'py-l3-p3-cp3');
  assert.equal(pages[10].kind, 'cases');
});

test('Lesson 4 Python Coder splits cleanly into 11 pages across Part 1, Part 2 (with Mini Literacy), and Part 3', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson4 = pyTrack.lessons.find((l) => l.id === 'py-l4')!;
  const pages = buildLessonCheckpointPages(lesson4);

  assert.equal(pages.length, 11);
  assert.deepEqual(
    pages.map((p) => `${p.partLabel}:${p.stepBadge}`),
    [
      'Part 1:01',
      'Part 1:02',
      'Part 1:Cases',
      'Part 2:01',
      'Part 2:02',
      'Part 2:03',
      'Part 2:Cases',
      'Part 3:01',
      'Part 3:02',
      'Part 3:03',
      'Part 3:Cases',
    ]
  );
  assert.equal(pages[0].practiceId, 'py-l4-p1-cp1');
  assert.equal(pages[1].practiceId, 'py-l4-p1-cp2');
  assert.equal(pages[2].kind, 'cases');
  assert.equal(pages[3].practiceId, 'py-l4-p2-cp1');
  assert.equal(pages[5].practiceId, 'py-l4-p2-cp3');
  assert.equal(pages[6].kind, 'cases');
  assert.equal(pages[7].practiceId, 'py-l4-p3-cp1');
  assert.equal(pages[9].practiceId, 'py-l4-p3-cp3');
  assert.equal(pages[10].kind, 'cases');
});

test('Lesson 5 Python Coder splits cleanly into 14 pages across Parts 1-4 (including Mini Literacy)', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson5 = pyTrack.lessons.find((l) => l.id === 'py-l5')!;
  const pages = buildLessonCheckpointPages(lesson5);

  assert.equal(pages.length, 14);
  assert.deepEqual(
    pages.map((p) => `${p.partLabel}:${p.stepBadge}`),
    [
      'Part 1:01',
      'Part 1:02',
      'Part 1:Cases',
      'Part 2:01',
      'Part 2:02',
      'Part 2:Cases',
      'Part 3:01',
      'Part 3:02',
      'Part 3:03',
      'Part 3:04',
      'Part 3:Cases',
      'Part 4:01',
      'Part 4:02',
      'Part 4:Cases',
    ]
  );
  assert.equal(pages[0].practiceId, 'py-l5-p1-cp1');
  assert.equal(pages[1].practiceId, 'py-l5-p1-cp2');
  assert.equal(pages[2].kind, 'cases');
  // Part 2 lead paragraphs attach cleanly to Part 2 Point 01
  assert.equal(pages[3].blocks[0].type, 'paragraph');
  assert.equal(pages[3].practiceId, 'py-l5-p2-cp1');
  assert.equal(pages[9].practiceId, 'py-l5-p3-cp4');
  assert.equal(pages[12].practiceId, 'py-l5-p4-cp2');
  assert.equal(pages[13].kind, 'cases');
});

test('Lesson 6 Python Coder splits cleanly into 12 pages across Parts 1-4', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson6 = pyTrack.lessons.find((l) => l.id === 'py-l6')!;
  const pages = buildLessonCheckpointPages(lesson6);

  assert.equal(pages.length, 12);
  assert.deepEqual(
    pages.map((p) => `${p.partLabel}:${p.stepBadge}`),
    [
      'Part 1:01',
      'Part 1:02',
      'Part 1:Cases',
      'Part 2:01',
      'Part 2:02',
      'Part 2:Cases',
      'Part 3:01',
      'Part 3:02',
      'Part 3:Cases',
      'Part 4:01',
      'Part 4:02',
      'Part 4:Cases',
    ]
  );
  assert.equal(pages[0].practiceId, 'py-l6-p1-cp1');
  assert.equal(pages[2].kind, 'cases');
  assert.equal(pages[3].practiceId, 'py-l6-p2-cp1');
  assert.equal(pages[6].practiceId, 'py-l6-p3-cp1');
  assert.equal(pages[9].practiceId, 'py-l6-p4-cp1');
  assert.equal(pages[10].practiceId, 'py-l6-p4-cp2');
  assert.equal(pages[11].kind, 'cases');
});

test('Lesson 7 Python Coder splits cleanly into 13 pages across Parts 1-3', () => {
  const pyTrack = STUDY_TRACKS.find((t) => t.id === 'python-coder')!;
  const lesson7 = pyTrack.lessons.find((l) => l.id === 'py-l7')!;
  const pages = buildLessonCheckpointPages(lesson7);

  assert.equal(pages.length, 13);
  assert.deepEqual(
    pages.map((p) => `${p.partLabel}:${p.stepBadge}`),
    [
      'Part 1:01',
      'Part 1:02',
      'Part 1:03',
      'Part 1:Cases',
      'Part 2:01',
      'Part 2:02',
      'Part 2:03',
      'Part 2:Cases',
      'Part 3:01',
      'Part 3:02',
      'Part 3:03',
      'Part 3:04',
      'Part 3:Cases',
    ]
  );
  assert.equal(pages[0].practiceId, 'py-l7-p1-cp1');
  assert.equal(pages[2].practiceId, 'py-l7-p1-cp3');
  assert.equal(pages[3].kind, 'cases');
  assert.equal(pages[4].practiceId, 'py-l7-p2-cp1');
  assert.equal(pages[7].kind, 'cases');
  assert.equal(pages[8].practiceId, 'py-l7-p3-cp1');
  assert.equal(pages[11].practiceId, 'py-l7-p3-cp4');
  assert.equal(pages[12].kind, 'cases');
});
