import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { StudyCase, StudyLesson, StudyTrack } from '../data/studyCases';
import {
  buildLessonCheckpointPages,
  computeMaxUnlockedPageIndex,
  getPageCompletionToken,
  readCompletedLessonTokens,
  readSavedLessonPageIndex,
  resolveResumePageIndex,
  writeCompletedLessonTokens,
  writeSavedLessonPageIndex,
} from '../utils/lessonCheckpoints';
import {
  LessonArticleBlocks,
  StudyCaseCardsGrid,
} from './RichEditorialText';

interface LessonPaperPageProps {
  track: StudyTrack;
  lesson: StudyLesson;
  lessonIndex: number;
  totalLessons: number;
  userId?: string;
  isAdmin?: boolean;
  onBackToFolders: () => void;
  onSelectSiblingLesson: (nextIdx: number) => void;
  onOpenStudyCase: (caseIdx: number) => void;
}

function PadlockMiniIcon({ unlocked = false }: { unlocked?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 20"
      className="w-3.5 h-3.5 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="M5.5 9V6.2C5.5 4.27 7.07 2.7 9 2.7C10.93 2.7 12.5 4.27 12.5 6.2V9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        initial={false}
        animate={
          unlocked
            ? { y: -2.2, rotate: -24, originX: '12.5px', originY: '9px' }
            : { y: 0, rotate: 0 }
        }
        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
      />
      <rect
        x="3.2"
        y="8.8"
        width="11.6"
        height="8.8"
        rx="2.2"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

/** Flat 9-point asymmetrical paper starburst accent matching reference poster */
function PinkStarburst({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <polygon
        points="82,4 95,54 139,24 109,68 156,82 108,95 141,134 93,108 86,156 71,108 26,138 56,94 6,84 55,69 27,26 71,55"
        fill="#F2A4B2"
      />
    </svg>
  );
}

export function LessonPaperPage({
  track,
  lesson,
  lessonIndex,
  totalLessons,
  userId = '',
  isAdmin = false,
  onBackToFolders,
  onSelectSiblingLesson,
  onOpenStudyCase,
}: LessonPaperPageProps) {
  const pages = useMemo(() => buildLessonCheckpointPages(lesson), [lesson]);
  const allPageTokens = useMemo(
    () => pages.map((p) => getPageCompletionToken(p)),
    [pages]
  );

  // Admin accounts automatically default to 100% unlocked & completed (with optional toggle to test student locks)
  const [adminUnlockAll, setAdminUnlockAll] = useState<boolean>(() => isAdmin);

  useEffect(() => {
    setAdminUnlockAll(isAdmin);
  }, [isAdmin]);

  const [completedTokens, setCompletedTokens] = useState<string[]>(() =>
    readCompletedLessonTokens(userId, lesson.id)
  );

  const effectiveCompletedTokens = useMemo(
    () =>
      adminUnlockAll
        ? Array.from(new Set([...completedTokens, ...allPageTokens]))
        : completedTokens,
    [adminUnlockAll, completedTokens, allPageTokens]
  );

  const maxUnlockedIdx = useMemo(
    () =>
      computeMaxUnlockedPageIndex(
        pages,
        effectiveCompletedTokens,
        adminUnlockAll
      ),
    [pages, effectiveCompletedTokens, adminUnlockAll]
  );

  const [activePageIdx, setActivePageIdx] = useState<number>(() => {
    const savedIdx = readSavedLessonPageIndex(userId, lesson.id);
    if (isAdmin) {
      return savedIdx !== null && savedIdx >= 0
        ? Math.min(savedIdx, Math.max(0, pages.length - 1))
        : 0;
    }
    const initialTokens = readCompletedLessonTokens(userId, lesson.id);
    const initialMax = computeMaxUnlockedPageIndex(pages, initialTokens, false);
    return resolveResumePageIndex(savedIdx, initialMax);
  });

  const [pageDirection, setPageDirection] = useState<1 | -1>(1);
  const [justUnlockedPageIdx, setJustUnlockedPageIdx] = useState<number | null>(
    null
  );
  const stageTopRef = useRef<HTMLDivElement | null>(null);

  // Reload saved progress & resume page whenever user or lesson changes
  useEffect(() => {
    const nextTokens = readCompletedLessonTokens(userId, lesson.id);
    const savedIdx = readSavedLessonPageIndex(userId, lesson.id);
    setCompletedTokens(nextTokens);
    if (isAdmin) {
      setActivePageIdx(
        savedIdx !== null && savedIdx >= 0
          ? Math.min(savedIdx, Math.max(0, pages.length - 1))
          : 0
      );
    } else {
      const nextMax = computeMaxUnlockedPageIndex(pages, nextTokens, false);
      setActivePageIdx(resolveResumePageIndex(savedIdx, nextMax));
    }
    setJustUnlockedPageIdx(null);
  }, [userId, lesson.id, pages, isAdmin]);

  // Persist current checkpoint page so student can pause & resume anytime
  useEffect(() => {
    writeSavedLessonPageIndex(userId, lesson.id, activePageIdx);
  }, [userId, lesson.id, activePageIdx]);

  const markTokenCompleted = useCallback(
    (token: string, unlockedNextIdx?: number) => {
      let wasNew = false;
      setCompletedTokens((prev) => {
        if (prev.includes(token)) return prev;
        wasNew = true;
        const next = [...prev, token];
        writeCompletedLessonTokens(userId, lesson.id, next);
        return next;
      });

      if (wasNew && typeof unlockedNextIdx === 'number') {
        setJustUnlockedPageIdx(unlockedNextIdx);
      }

      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
      });
    },
    [userId, lesson.id]
  );

  const navigateToPage = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= pages.length) return;
      if (!adminUnlockAll && nextIdx > maxUnlockedIdx) return;
      if (nextIdx === activePageIdx) return;

      setPageDirection(nextIdx > activePageIdx ? 1 : -1);
      setActivePageIdx(nextIdx);
      setJustUnlockedPageIdx(null);

      requestAnimationFrame(() => {
        if (stageTopRef.current) {
          const top =
            stageTopRef.current.getBoundingClientRect().top +
            window.scrollY -
            20;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        window.dispatchEvent(new Event('resize'));
      });
    },
    [pages.length, adminUnlockAll, maxUnlockedIdx, activePageIdx]
  );

  const safeIdx = Math.min(activePageIdx, Math.max(0, pages.length - 1));
  const currentPage = pages[safeIdx] ?? pages[0];
  const nextPage =
    safeIdx + 1 < pages.length ? pages[safeIdx + 1] : null;
  const prevPage = safeIdx > 0 ? pages[safeIdx - 1] : null;

  const completedSet = useMemo(
    () => new Set(effectiveCompletedTokens),
    [effectiveCompletedTokens]
  );

  const currentPageToken = currentPage
    ? getPageCompletionToken(currentPage)
    : '';
  const requiresPractice = Boolean(currentPage?.practiceId);
  const isCurrentPracticeDone = requiresPractice
    ? completedSet.has(currentPageToken) || adminUnlockAll
    : true;

  const handleAdvanceNext = () => {
    if (!currentPage || !nextPage) return;
    if (requiresPractice && !isCurrentPracticeDone) return;

    // For reading-only pages without a Coba Mandiri block, advancing marks the page read!
    if (!requiresPractice && !completedSet.has(currentPageToken)) {
      const nextTokens = [...completedTokens, currentPageToken];
      setCompletedTokens(nextTokens);
      writeCompletedLessonTokens(userId, lesson.id, nextTokens);
    }

    setPageDirection(1);
    setActivePageIdx(nextPage.index);
    setJustUnlockedPageIdx(null);

    requestAnimationFrame(() => {
      if (stageTopRef.current) {
        const top =
          stageTopRef.current.getBoundingClientRect().top +
          window.scrollY -
          20;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      window.dispatchEvent(new Event('resize'));
    });
  };

  const hasVideo = Boolean(lesson.youtubeId);
  const showFullMasthead = safeIdx === 0;

  const matchedCasesForPage = useMemo(() => {
    if (!currentPage || currentPage.kind !== 'cases') return [];
    const ids = currentPage.caseIds ?? lesson.cases.map((c) => c.id);
    return ids
      .map((id) => {
        const caseIdx = lesson.cases.findIndex((c) => c.id === id);
        return caseIdx >= 0
          ? { studyCase: lesson.cases[caseIdx], caseIdx }
          : null;
      })
      .filter(
        (entry): entry is { studyCase: StudyCase; caseIdx: number } =>
          entry !== null
      );
  }, [currentPage, lesson.cases]);

  return (
    <div className="min-h-screen w-full bg-[#EDE4D3] text-[#2E231E] paper-grain selection:bg-[#F2A4B2]/45">
      <div className="max-w-[1280px] mx-auto pb-24 sm:pb-28">
        {/* Quiet Print-Margin Top Line with Save & Pause Reassurance */}
        <header className="flex items-center justify-between gap-4 px-6 sm:px-12 lg:px-14 pt-6 pb-4 font-retro text-[11.5px] tracking-[0.03em] text-[#2E231E]/65">
          <button
            type="button"
            onClick={onBackToFolders}
            className="hover:text-[#1E1612] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            ← Simpan &amp; Kembali ke Folder
          </button>

          <div className="flex items-center gap-4 sm:gap-5 whitespace-nowrap shrink-0">
            <span className="hidden sm:inline text-[#2E231E]/50">
              {track.title} · {lesson.label}
            </span>
            {lessonIndex > 0 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex - 1)}
                className="hover:text-[#1E1612] cursor-pointer underline underline-offset-4"
              >
                Prev Lesson
              </button>
            )}
            {lessonIndex < totalLessons - 1 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex + 1)}
                className="hover:text-[#1E1612] cursor-pointer underline underline-offset-4"
              >
                Next Lesson
              </button>
            )}
          </div>
        </header>

        {/* TOP VIDEO (Shown only on Checkpoint Page 1 when lesson provides a YouTube video) */}
        {hasVideo && showFullMasthead && (
          <div className="relative w-full sm:px-12 lg:px-14 mb-2">
            <div className="w-full aspect-video bg-[#1E1815] overflow-hidden sm:rounded-[10px]">
              <iframe
                key={lesson.youtubeId}
                src={`https://www.youtube.com/embed/${lesson.youtubeId}?rel=0&modestbranding=1`}
                title={`${lesson.label} — ${lesson.topic}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 block"
              />
            </div>

            <PinkStarburst className="pointer-events-none select-none absolute -bottom-11 sm:-bottom-14 right-5 sm:right-20 w-24 h-24 sm:w-32 sm:h-32 z-10" />
          </div>
        )}

        <main
          className={`px-6 sm:px-12 lg:px-14 ${
            showFullMasthead
              ? hasVideo
                ? 'pt-10 sm:pt-14'
                : 'pt-10 sm:pt-12 border-t border-[#2E231E]/14'
              : 'pt-5 sm:pt-6 border-t border-[#2E231E]/14'
          }`}
        >
          {/* Full Editorial Poster Masthead on Page 1; Clean Single Title Line on Pages 2..N */}
          {showFullMasthead ? (
            <div className="relative pb-9 sm:pb-11 mb-9 sm:mb-11 border-b border-[#2E231E]/14">
              <h1 className="font-poster font-black uppercase text-[#1E1612] text-[42px] sm:text-[64px] md:text-[74px] leading-[0.9] tracking-[-0.03em] text-balance select-none pr-16 sm:pr-32">
                {lesson.posterHeadline.map((line, idx) => (
                  <span key={idx} className="block">
                    {line}
                  </span>
                ))}
              </h1>

              <p className="font-reading text-[16.5px] sm:text-[18px] leading-[1.6] text-[#2E231E]/68 mt-5 max-w-[68ch]">
                {lesson.topic}
              </p>

              {!hasVideo && (
                <PinkStarburst className="pointer-events-none select-none absolute top-0 right-0 sm:right-1 w-20 h-20 sm:w-30 sm:h-30 z-10" />
              )}
            </div>
          ) : (
            <div className="pb-4 mb-8 border-b border-[#2E231E]/12">
              <div className="font-poster font-black uppercase text-[18px] sm:text-[21px] tracking-[-0.015em] text-[#1E1612]">
                {lesson.label}: {lesson.topic}
              </div>
            </div>
          )}

          {/* FOCUSED SINGLE-CHECKPOINT READING STAGE + RIGHT CHECKPOINT OUTLINE */}
          <section
            ref={stageTopRef}
            aria-label="Halaman Checkpoint Pembelajaran"
            className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_265px] gap-12 lg:gap-16 items-start"
          >
            <div className="min-w-0">
              <AnimatePresence mode="wait" custom={pageDirection}>
                {currentPage && (
                  <motion.div
                    key={currentPage.id}
                    custom={pageDirection}
                    initial={{ opacity: 0, x: pageDirection * 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: pageDirection * -24 }}
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {currentPage.kind === 'cases' ? (
                      <div>
                        <div className="mb-8 sm:mb-9 max-w-[72ch]">
                          <h2 className="font-poster font-black text-[30px] sm:text-[38px] leading-[1.08] tracking-[-0.022em] text-[#1E1612]">
                            {currentPage.title}
                          </h2>
                          {currentPage.casesDescription && (
                            <p className="font-reading text-[15.5px] sm:text-[16px] leading-[1.72] text-[#2E231E]/72 mt-3">
                              {currentPage.casesDescription}
                            </p>
                          )}
                        </div>

                        <StudyCaseCardsGrid
                          items={matchedCasesForPage}
                          onOpenStudyCase={onOpenStudyCase}
                        />
                      </div>
                    ) : (
                      <LessonArticleBlocks
                        blocks={currentPage.blocks}
                        cases={lesson.cases}
                        onOpenStudyCase={onOpenStudyCase}
                        completedCheckpointIds={effectiveCompletedTokens}
                        unlockAll
                        onCompleteCheckpoint={(cpId) =>
                          markTokenCompleted(
                            cpId,
                            nextPage ? nextPage.index : undefined
                          )
                        }
                      />
                    )}

                    {/* BOTTOM CHECKPOINT NAVIGATION FOOTER (Prev | Unlocking Next Checkpoint CTA) */}
                    <div className="mt-10 pt-7 border-t border-[#2E231E]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        {prevPage && (
                          <button
                            type="button"
                            onClick={() => navigateToPage(prevPage.index)}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[7px] border border-[#2E231E]/22 bg-[#F6F1E6]/80 hover:bg-[#FAF6EE] hover:border-[#2E231E]/45 font-retro text-xs text-[#1E1612] cursor-pointer transition-colors"
                          >
                            <span>←</span>
                            <span>
                              {prevPage.kind === 'cases'
                                ? prevPage.title
                                : `Poin ${prevPage.stepBadge}`}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="flex justify-end">
                        {nextPage ? (
                          <AnimatePresence mode="wait" initial={false}>
                            {isCurrentPracticeDone ? (
                              <motion.button
                                key="next-unlocked"
                                type="button"
                                onClick={handleAdvanceNext}
                                initial={{ opacity: 0, scale: 0.92, y: 8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{
                                  type: 'spring',
                                  stiffness: 380,
                                  damping: 24,
                                }}
                                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-[8px] bg-[#1E1612] hover:bg-[#110C09] active:translate-y-[0.5px] text-[#EDE4D3] font-poster font-black uppercase tracking-[0.03em] text-[13.5px] sm:text-sm cursor-pointer shadow-[0_8px_20px_rgba(30,22,18,0.20)] transition-colors"
                              >
                                {justUnlockedPageIdx === nextPage.index && (
                                  <PadlockMiniIcon unlocked />
                                )}
                                <span>
                                  {nextPage.kind === 'cases'
                                    ? `Buka ${nextPage.title} →`
                                    : `Lanjut ke Poin ${nextPage.stepBadge} →`}
                                </span>
                              </motion.button>
                            ) : (
                              <motion.div
                                key="next-locked"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0, y: -6 }}
                                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[7px] border border-[#2E231E]/14 bg-[#2E231E]/[0.04] font-retro text-[11.5px] text-[#2E231E]/52 select-none"
                              >
                                <PadlockMiniIcon />
                                <span>
                                  Selesaikan Coba Mandiri untuk membuka{' '}
                                  {nextPage.kind === 'cases'
                                    ? nextPage.title
                                    : `Poin ${nextPage.stepBadge}`}
                                </span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        ) : (
                          <span className="font-retro text-xs font-medium text-[#166534]">
                            ✓ Semua checkpoint materi selesai
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* RIGHT SIDEBAR: Clickable Daftar Checkpoint & Teacher Signature */}
            <aside className="pt-8 lg:pt-1 border-t lg:border-t-0 lg:border-l border-[#2E231E]/14 lg:pl-7 lg:sticky lg:top-10 space-y-6 font-reading text-[13.5px] text-[#2E231E]/75">
              <div>
                <div className="font-retro text-[11px] uppercase tracking-[0.06em] text-[#2E231E]/48 mb-3">
                  Daftar Checkpoint
                </div>

                <ol className="space-y-2 list-none p-0 m-0">
                  {pages.map((p, idx) => {
                    const isCurrent = p.index === safeIdx;
                    const isUnlocked =
                      adminUnlockAll || p.index <= maxUnlockedIdx;
                    const isDone = completedSet.has(getPageCompletionToken(p));
                    const showPartGroupHeader =
                      Boolean(p.partLabel) &&
                      (idx === 0 || pages[idx - 1]?.partLabel !== p.partLabel);

                    return (
                      <li key={p.id}>
                        {showPartGroupHeader && (
                          <div
                            className={`font-retro text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#2E231E]/45 ${
                              idx > 0 ? 'mt-4 pt-3 border-t border-[#2E231E]/12' : ''
                            } mb-1.5`}
                          >
                            {p.partLabel}
                            {p.partTitle ? ` · ${p.partTitle}` : ''}
                          </div>
                        )}
                        <button
                          type="button"
                          disabled={!isUnlocked}
                          onClick={() => navigateToPage(p.index)}
                          className={`w-full text-left flex items-start gap-2 py-1 rounded-[5px] transition-colors ${
                            isCurrent
                              ? 'text-[#1E1612] font-semibold cursor-default'
                              : isUnlocked
                                ? 'text-[#2E231E]/72 hover:text-[#1E1612] cursor-pointer'
                                : 'text-[#2E231E]/35 cursor-not-allowed'
                          }`}
                        >
                          <span className="font-retro text-[11px] tabular-nums shrink-0 mt-[2px] w-5">
                            {!isUnlocked ? (
                              <PadlockMiniIcon />
                            ) : isDone && !isCurrent ? (
                              <span className="text-[#166534]">✓</span>
                            ) : (
                              `${p.stepBadge === 'Cases' ? '★' : p.stepBadge}.`
                            )}
                          </span>
                          <span className="text-[13px] leading-[1.4] line-clamp-2">
                            {p.title}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAdminUnlockAll((v: boolean) => !v)}
                    className="mt-3 font-retro text-[11px] underline underline-offset-4 text-[#2E231E]/60 hover:text-[#1E1612] cursor-pointer"
                  >
                    {adminUnlockAll
                      ? '✓ 100% Terbuka · Uji kunci siswa'
                      : 'Kembalikan 100% Terbuka (Admin)'}
                  </button>
                )}
              </div>

              <div className="pt-3 border-t border-[#2E231E]/12">
                <span className="font-signature text-[32px] leading-none text-[#1E1612] -rotate-2 inline-block select-none">
                  Mr. Revan
                </span>
              </div>
            </aside>
          </section>

          {/* Minimal Bottom Print Colophon */}
          <footer className="mt-16 sm:mt-20 pt-7 border-t border-[#2E231E]/12 flex items-center justify-between font-retro text-[11px] tracking-[0.05em] text-[#2E231E]/52">
            <span>Mr. Revan Study Hub</span>
            <span>{lesson.topic}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
