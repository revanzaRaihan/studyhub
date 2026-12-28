import type { StudyLesson, StudyTrack } from '../data/studyCases';
import { LessonArticleBlocks, RichEditorialText } from './RichEditorialText';

interface LessonPaperPageProps {
  track: StudyTrack;
  lesson: StudyLesson;
  lessonIndex: number;
  totalLessons: number;
  onBackToFolders: () => void;
  onSelectSiblingLesson: (nextIdx: number) => void;
  onOpenStudyCase: (caseIdx: number) => void;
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
  onBackToFolders,
  onSelectSiblingLesson,
  onOpenStudyCase,
}: LessonPaperPageProps) {
  const hasVideo = Boolean(lesson.youtubeId);
  const numberedHeadingCount =
    lesson.articleBlocks?.filter((b) => b.type === 'heading' && b.number)
      .length ?? 0;
  const studyCasesSectionNumber =
    numberedHeadingCount > 0
      ? String(numberedHeadingCount + 1).padStart(2, '0')
      : null;

  return (
    <div className="min-h-screen w-full bg-[#EDE4D3] text-[#2E231E] paper-grain selection:bg-[#F2A4B2]/45">
      <div className="max-w-[980px] mx-auto pb-24 sm:pb-32">
        {/* Quiet Print-Margin Top Line */}
        <header className="flex items-center justify-between gap-6 px-6 sm:px-10 pt-7 pb-5 font-retro text-[11.5px] tracking-[0.04em] text-[#2E231E]/65">
          <button
            type="button"
            onClick={onBackToFolders}
            className="hover:text-[#1E1612] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            ← Back to folders
          </button>

          <div className="flex items-center gap-5 whitespace-nowrap shrink-0">
            <span className="hidden sm:inline text-[#2E231E]/50">
              {track.title} · {lesson.label}
            </span>
            <span className="sm:hidden text-[#2E231E]/50">{lesson.label}</span>
            {lessonIndex > 0 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex - 1)}
                className="hover:text-[#1E1612] cursor-pointer underline underline-offset-4"
              >
                Prev
              </button>
            )}
            {lessonIndex < totalLessons - 1 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex + 1)}
                className="hover:text-[#1E1612] cursor-pointer underline underline-offset-4"
              >
                Next
              </button>
            )}
          </div>
        </header>

        {/* TOP FULL-BLEED YOUTUBE VIDEO + OVERLAPPING PAPER STARBURST (when video is provided) */}
        {hasVideo && (
          <div className="relative w-full sm:px-10">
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

            <PinkStarburst className="pointer-events-none select-none absolute -bottom-11 sm:-bottom-14 right-5 sm:right-16 w-24 h-24 sm:w-32 sm:h-32 z-10" />
          </div>
        )}

        {/* LESSON EXPLANATION BODY — Spacious editorial reading layout */}
        <main
          className={`px-6 sm:px-10 ${
            hasVideo
              ? 'pt-12 sm:pt-16'
              : 'pt-12 sm:pt-16 border-t border-[#2E231E]/14'
          }`}
        >
          {/* Editorial Masthead */}
          <div className="relative pb-12 sm:pb-16 mb-12 sm:mb-16 border-b border-[#2E231E]/14">
            <p
              className={`font-retro text-[12px] tracking-[0.04em] text-[#2E231E]/55 mb-5 ${
                !hasVideo ? 'pr-24 sm:pr-36' : ''
              }`}
            >
              {track.title} · {lesson.label}
            </p>

            <h1 className="font-poster font-black uppercase text-[#1E1612] text-[44px] sm:text-[68px] md:text-[78px] leading-[0.9] tracking-[-0.03em] text-balance select-none pr-16 sm:pr-32">
              {lesson.posterHeadline.map((line, idx) => (
                <span key={idx} className="block">
                  {line}
                </span>
              ))}
            </h1>

            <p className="font-reading text-[17px] sm:text-[19px] leading-[1.6] text-[#2E231E]/68 mt-6 max-w-[48ch]">
              {lesson.topic}
            </p>

            {!hasVideo && (
              <PinkStarburst className="pointer-events-none select-none absolute top-1 right-0 sm:right-1 w-20 h-20 sm:w-32 sm:h-32 z-10" />
            )}
          </div>

          {/* Spacious Editorial Lesson Explanation */}
          <section
            aria-label="Lesson Explanation"
            className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_200px] gap-12 lg:gap-16 items-start"
          >
            <div className="min-w-0">
              {lesson.articleBlocks && lesson.articleBlocks.length > 0 ? (
                <LessonArticleBlocks blocks={lesson.articleBlocks} />
              ) : (
                <div className="space-y-6 font-reading text-[16px] sm:text-[17px] leading-[1.85] text-[#2E231E]/88 max-w-[60ch]">
                  {lesson.description.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0
                          ? 'text-[17.5px] sm:text-[19px] leading-[1.72] font-medium text-[#1E1612]'
                          : ''
                      }
                    >
                      <RichEditorialText text={paragraph} />
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Quiet Marginalia & Teacher Signature */}
            <aside className="pt-8 lg:pt-1 border-t lg:border-t-0 lg:border-l border-[#2E231E]/14 lg:pl-8 lg:sticky lg:top-12 space-y-6 font-reading text-[13.5px] text-[#2E231E]/75">
              <div>
                <div className="font-retro text-[11px] text-[#2E231E]/48 mb-1.5">
                  Topic
                </div>
                <div className="text-[#1E1612] font-medium leading-[1.45]">
                  {lesson.topic}
                </div>
              </div>

              <div>
                <div className="font-retro text-[11px] text-[#2E231E]/48 mb-1.5">
                  Track Progress
                </div>
                <div className="font-retro text-[12.5px] text-[#1E1612] tabular-nums">
                  {lesson.label} · {lessonIndex + 1}/{totalLessons}
                </div>
              </div>

              <div>
                <div className="font-retro text-[11px] text-[#2E231E]/48 mb-1.5">
                  Practice Briefs
                </div>
                <div className="font-retro text-[12.5px] text-[#1E1612] tabular-nums">
                  {lesson.cases.length} Study Cases
                </div>
              </div>

              <div className="pt-2">
                <span className="font-signature text-[34px] leading-none text-[#1E1612] -rotate-2 inline-block select-none">
                  Mr. Revan
                </span>
              </div>
            </aside>
          </section>

          {/* SEPARATE STUDY CASES DIRECTORY — Each opens its own dedicated workspace page */}
          <section
            aria-labelledby="study-cases-heading"
            className="mt-20 sm:mt-28 pt-14 sm:pt-16 border-t border-[#2E231E]/16"
          >
            <div className="mb-9 sm:mb-10 max-w-[54ch]">
              {studyCasesSectionNumber && (
                <div className="font-retro text-[12px] font-medium tracking-[0.1em] text-[#2E231E]/45 tabular-nums mb-2">
                  {studyCasesSectionNumber}.
                </div>
              )}
              <h2
                id="study-cases-heading"
                className="font-poster font-black text-[28px] sm:text-[36px] leading-[1.1] tracking-[-0.02em] text-[#1E1612]"
              >
                Study Cases
              </h2>
              <p className="font-reading text-[15px] sm:text-[16px] leading-[1.7] text-[#2E231E]/68 mt-3">
                Open a study case to write, run, and submit your code on its own
                workspace page.
              </p>
            </div>

            <div
              className={`grid grid-cols-1 gap-5 sm:gap-6 ${
                lesson.cases.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {lesson.cases.map((studyCase, idx) => (
                <button
                  key={studyCase.id}
                  type="button"
                  onClick={() => onOpenStudyCase(idx)}
                  className="group text-left p-6 sm:p-7 rounded-[10px] border border-[#2E231E]/18 bg-[#F6F1E6]/80 hover:bg-[#FAF6EE] hover:border-[#2E231E]/45 transition-colors cursor-pointer flex flex-col justify-between gap-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E231E]"
                >
                  <div>
                    <div className="font-retro text-[11px] text-[#2E231E]/52 tabular-nums mb-3">
                      Case 0{idx + 1} · {studyCase.mode} · {studyCase.duration}
                    </div>
                    <h3 className="font-poster font-black text-[20px] sm:text-[22px] leading-[1.18] tracking-[-0.015em] text-[#1E1612] group-hover:underline decoration-2 underline-offset-4">
                      {studyCase.title}
                    </h3>
                    <p className="font-reading text-[14px] leading-[1.72] text-[#2E231E]/78 mt-3.5 line-clamp-3">
                      <RichEditorialText text={studyCase.scenario} />
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-[#2E231E]/12 font-retro text-[12px] text-[#1E1612]">
                    <span className="text-[#2E231E]/52 truncate pr-3">
                      {studyCase.folderName}
                    </span>
                    <span className="font-semibold whitespace-nowrap shrink-0 group-hover:translate-x-0.5 transition-transform">
                      Open Case →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Minimal Bottom Print Colophon */}
          <footer className="mt-20 sm:mt-24 pt-8 border-t border-[#2E231E]/12 flex items-center justify-between font-retro text-[11px] tracking-[0.05em] text-[#2E231E]/52">
            <span>Mr. Revan Study Hub</span>
            <span>{lesson.topic}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
