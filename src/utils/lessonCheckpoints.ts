import type { LessonContentBlock, StudyLesson } from '../data/studyCases';

export interface LessonCheckpointPage {
  id: string;
  index: number;
  kind: 'point' | 'cases';
  partLabel?: string;
  partTitle?: string;
  stepBadge: string;
  title: string;
  blocks: LessonContentBlock[];
  /** When present, solving this Coba Mandiri checkpoint is required to unlock the next page */
  practiceId?: string;
  /** Case IDs displayed when kind === 'cases' */
  caseIds?: string[];
  casesDescription?: string;
}

/**
 * Splits a lesson into focused, bite-sized checkpoint pages (one learning point per page,
 * plus dedicated Study Cases page(s)) so students never face an intimidating wall of scroll.
 */
export function buildLessonCheckpointPages(
  lesson: StudyLesson
): LessonCheckpointPage[] {
  const blocks = lesson.articleBlocks;

  if (!blocks || blocks.length === 0) {
    const pages: LessonCheckpointPage[] = [
      {
        id: `${lesson.id}::overview`,
        index: 0,
        kind: 'point',
        stepBadge: '01',
        title: lesson.topic,
        blocks: lesson.description.map((text) => ({
          type: 'paragraph' as const,
          text,
        })),
      },
    ];

    if (lesson.cases.length > 0) {
      pages.push({
        id: `${lesson.id}::cases-final`,
        index: 1,
        kind: 'cases',
        stepBadge: 'Cases',
        title: 'Study Cases',
        blocks: [],
        caseIds: lesson.cases.map((c) => c.id),
        casesDescription:
          'Pilih salah satu study case di bawah untuk menulis, menjalankan, dan mengumpulkan kodemu di halaman workspace.',
      });
    }

    return pages;
  }

  const rawPages: Omit<LessonCheckpointPage, 'index'>[] = [];
  let activePart: { label: string; title: string } | null = null;
  let pendingLeadBlocks: LessonContentBlock[] = [];
  let currentPoint: {
    partLabel?: string;
    partTitle?: string;
    stepBadge: string;
    title: string;
    blocks: LessonContentBlock[];
    practiceId?: string;
  } | null = null;

  const flushCurrentPoint = () => {
    if (!currentPoint) return;
    rawPages.push({
      id: `${lesson.id}::pt-${rawPages.length}`,
      kind: 'point',
      partLabel: currentPoint.partLabel,
      partTitle: currentPoint.partTitle,
      stepBadge: currentPoint.stepBadge,
      title: currentPoint.title,
      blocks: currentPoint.blocks,
      practiceId: currentPoint.practiceId,
    });
    currentPoint = null;
  };

  for (const block of blocks) {
    if (block.type === 'part') {
      flushCurrentPoint();
      activePart = { label: block.label, title: block.title };
      continue;
    }

    if (block.type === 'heading') {
      flushCurrentPoint();
      const pointCountSoFar = rawPages.filter((p) => p.kind === 'point').length;
      const fallbackNum = String(pointCountSoFar + 1).padStart(2, '0');
      currentPoint = {
        partLabel: activePart?.label,
        partTitle: activePart?.title,
        stepBadge: block.number ?? fallbackNum,
        title: block.text,
        blocks: [...pendingLeadBlocks, block],
      };
      pendingLeadBlocks = [];
      continue;
    }

    if (block.type === 'cases') {
      flushCurrentPoint();
      rawPages.push({
        id: `${lesson.id}::cases-${rawPages.length}`,
        kind: 'cases',
        partLabel: activePart?.label,
        partTitle: activePart?.title,
        stepBadge: 'Cases',
        title: block.title,
        blocks: [],
        caseIds: block.caseIds,
        casesDescription: block.description,
      });
      continue;
    }

    if (!currentPoint) {
      pendingLeadBlocks.push(block);
    } else {
      currentPoint.blocks.push(block);
      if (block.type === 'practice') {
        currentPoint.practiceId = block.id;
      }
    }
  }

  flushCurrentPoint();

  if (pendingLeadBlocks.length > 0 && rawPages.length === 0) {
    rawPages.push({
      id: `${lesson.id}::pt-0`,
      kind: 'point',
      partLabel: activePart?.label,
      partTitle: activePart?.title,
      stepBadge: '01',
      title: lesson.topic,
      blocks: pendingLeadBlocks,
    });
  }

  const hasInlineCases = blocks.some((b) => b.type === 'cases');
  if (!hasInlineCases && lesson.cases.length > 0) {
    rawPages.push({
      id: `${lesson.id}::cases-final`,
      kind: 'cases',
      stepBadge: 'Cases',
      title: 'Study Cases',
      blocks: [],
      caseIds: lesson.cases.map((c) => c.id),
      casesDescription:
        'Pilih salah satu study case di bawah untuk menulis, menjalankan, dan mengumpulkan kodemu di halaman workspace.',
    });
  }

  return rawPages.map((p, index) => ({ ...p, index }));
}

/** Token stored in completedCheckpointIds to mark a page passed */
export function getPageCompletionToken(page: LessonCheckpointPage): string {
  return page.practiceId ?? page.id;
}

/**
 * Computes the highest page index (0..pages.length-1) unlocked sequentially so far.
 */
export function computeMaxUnlockedPageIndex(
  pages: LessonCheckpointPage[],
  completedTokens: Iterable<string>,
  unlockAll = false
): number {
  if (pages.length === 0) return 0;
  if (unlockAll) return pages.length - 1;

  const done = new Set(completedTokens);
  let maxIdx = 0;
  for (let i = 0; i < pages.length - 1; i++) {
    const token = getPageCompletionToken(pages[i]);
    if (done.has(token)) {
      maxIdx = i + 1;
    } else {
      break;
    }
  }
  return maxIdx;
}

/**
 * Clamps a saved page index safely against currently unlocked checkpoints.
 */
export function resolveResumePageIndex(
  savedPageIdx: number | null,
  maxUnlockedIdx: number
): number {
  if (savedPageIdx === null || Number.isNaN(savedPageIdx) || savedPageIdx < 0) {
    return maxUnlockedIdx;
  }
  return Math.min(savedPageIdx, maxUnlockedIdx);
}

/* -------------------------------------------------------------------------- */
/* LOCALSTORAGE PERSISTENCE FOR PAUSE & RESUME ANYTIME                        */
/* -------------------------------------------------------------------------- */
export function getLessonCompletedStorageKey(
  userId: string,
  lessonId: string
): string {
  return `studyhub_lesson_cp_${userId || 'guest'}_${lessonId}`;
}

export function getLessonActivePageStorageKey(
  userId: string,
  lessonId: string
): string {
  return `studyhub_lesson_page_${userId || 'guest'}_${lessonId}`;
}

export function readCompletedLessonTokens(
  userId: string,
  lessonId: string
): string[] {
  try {
    const raw = window.localStorage.getItem(
      getLessonCompletedStorageKey(userId, lessonId)
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

export function writeCompletedLessonTokens(
  userId: string,
  lessonId: string,
  tokens: string[]
): void {
  try {
    window.localStorage.setItem(
      getLessonCompletedStorageKey(userId, lessonId),
      JSON.stringify(tokens)
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function readSavedLessonPageIndex(
  userId: string,
  lessonId: string
): number | null {
  try {
    const raw = window.localStorage.getItem(
      getLessonActivePageStorageKey(userId, lessonId)
    );
    if (raw === null) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSavedLessonPageIndex(
  userId: string,
  lessonId: string,
  pageIdx: number
): void {
  try {
    window.localStorage.setItem(
      getLessonActivePageStorageKey(userId, lessonId),
      String(pageIdx)
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface FolderCheckpointSummary {
  started: boolean;
  completedAllPoints: boolean;
  donePoints: number;
  totalPoints: number;
  resumeStepLabel: string;
}

/**
 * Lightweight summary for the CRT folder explorer so students can see where to resume.
 * For Admin accounts, all course lessons automatically report 100% unlocked & completed.
 */
export function getFolderCheckpointSummary(
  userId: string,
  lesson: StudyLesson,
  isAdmin = false
): FolderCheckpointSummary {
  const pages = buildLessonCheckpointPages(lesson);
  const pointPages = pages.filter((p) => p.kind === 'point');

  if (isAdmin) {
    return {
      started: true,
      completedAllPoints: true,
      donePoints: pointPages.length,
      totalPoints: pointPages.length,
      resumeStepLabel: '01',
    };
  }

  const tokens = readCompletedLessonTokens(userId, lesson.id);
  const savedIdx = readSavedLessonPageIndex(userId, lesson.id);
  const tokenSet = new Set(tokens);

  const donePoints = pointPages.filter((p) =>
    tokenSet.has(getPageCompletionToken(p))
  ).length;
  const maxUnlocked = computeMaxUnlockedPageIndex(pages, tokenSet, false);
  const resumeIdx = resolveResumePageIndex(savedIdx, maxUnlocked);
  const resumePage = pages[resumeIdx] ?? pages[0];

  const started = donePoints > 0 || (savedIdx !== null && savedIdx > 0);
  const completedAllPoints =
    pointPages.length > 0 && donePoints >= pointPages.length;

  return {
    started,
    completedAllPoints,
    donePoints,
    totalPoints: pointPages.length,
    resumeStepLabel: resumePage?.stepBadge ?? '01',
  };
}
