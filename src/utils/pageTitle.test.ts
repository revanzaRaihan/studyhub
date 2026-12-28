import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePageTitle, type PageTitleContext } from './pageTitle';

const baseCtx: PageTitleContext = {
  authLoading: false,
  isAuthenticated: true,
  isAdmin: false,
  hasCharacter: true,
  subMenu: 'none',
  isExplorerOpen: false,
  selectedTrackTitle: null,
  activeLessonLabel: null,
  activeLessonTopic: null,
  activeCaseTitle: null,
};

test('returns StudyHub while auth is loading or on the main hub home', () => {
  assert.equal(resolvePageTitle({ ...baseCtx, authLoading: true }), 'StudyHub');
  assert.equal(resolvePageTitle(baseCtx), 'StudyHub');
});

test('returns Login — StudyHub when unauthenticated', () => {
  assert.equal(
    resolvePageTitle({ ...baseCtx, isAuthenticated: false }),
    'Login — StudyHub'
  );
});

test('returns Character Setup — StudyHub for students without a character', () => {
  assert.equal(
    resolvePageTitle({ ...baseCtx, hasCharacter: false }),
    'Character Setup — StudyHub'
  );
  // Admin bypasses character setup requirement
  assert.equal(
    resolvePageTitle({ ...baseCtx, isAdmin: true, hasCharacter: false }),
    'StudyHub'
  );
});

test('returns specific CRT submenu titles', () => {
  assert.equal(
    resolvePageTitle({ ...baseCtx, subMenu: 'achievement' }),
    'Study Pass — StudyHub'
  );
  assert.equal(
    resolvePageTitle({ ...baseCtx, subMenu: 'profile' }),
    'Starter Pack — StudyHub'
  );
  assert.equal(
    resolvePageTitle({ ...baseCtx, subMenu: 'submission' }),
    'Submit Work — StudyHub'
  );
  assert.equal(
    resolvePageTitle({ ...baseCtx, subMenu: 'admin-submissions' }),
    'Submissions Inbox — StudyHub'
  );
});

test('returns track title when course folder explorer is open', () => {
  assert.equal(
    resolvePageTitle({
      ...baseCtx,
      isExplorerOpen: true,
      selectedTrackTitle: 'Python Coder',
    }),
    'Python Coder — StudyHub'
  );
});

test('returns lesson and study case titles with proper priority', () => {
  assert.equal(
    resolvePageTitle({
      ...baseCtx,
      activeLessonLabel: 'Lesson 1',
      activeLessonTopic: 'Variables & User Input',
    }),
    'Lesson 1: Variables & User Input — StudyHub'
  );

  assert.equal(
    resolvePageTitle({
      ...baseCtx,
      activeLessonLabel: 'Lesson 1',
      activeLessonTopic: 'Variables & User Input',
      activeCaseTitle: 'Cafeteria Bill Splitter',
    }),
    'Cafeteria Bill Splitter — StudyHub'
  );
});
