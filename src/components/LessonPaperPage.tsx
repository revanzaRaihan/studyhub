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

  return (
    <div className="min-h-screen w-full bg-[#EDE4D3] text-[#2E231E] paper-grain selection:bg-[#F2A4B2]/45">
      <div className="max-w-[920px] mx-auto pb-16 sm:pb-24">
        {/* Quiet Print-Margin Top Line */}
        <header className="flex items-center justify-between gap-6 px-5 sm:px-4 pt-5 pb-3 font-retro text-[11px] uppercase tracking-[0.08em] text-[#2E231E]/75">
          <button
            type="button"
            onClick={onBackToFolders}
            className="hover:text-[#2E231E] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            ← Back to folders
          </button>

          <div className="flex items-center gap-4 whitespace-nowrap shrink-0">
            <span className="hidden sm:inline">
              {track.title} · {lesson.label}
            </span>
            <span className="sm:hidden">{lesson.label}</span>
            {lessonIndex > 0 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex - 1)}
                className="hover:text-[#2E231E] cursor-pointer underline underline-offset-4"
              >
                Prev
              </button>
            )}
            {lessonIndex < totalLessons - 1 && (
              <button
                type="button"
                onClick={() => onSelectSiblingLesson(lessonIndex + 1)}
                className="hover:text-[#2E231E] cursor-pointer underline underline-offset-4"
              >
                Next
              </button>
            )}
          </div>
        </header>

        {/* TOP FULL-BLEED YOUTUBE VIDEO + OVERLAPPING PAPER STARBURST (when video is provided) */}
        {hasVideo && (
          <div className="relative w-full">
            <div className="w-full aspect-video bg-[#1E1815] overflow-hidden">
              <iframe
                key={lesson.youtubeId}
                src={`https://www.youtube.com/embed/${lesson.youtubeId}?rel=0&modestbranding=1`}
                title={`${lesson.label} — ${lesson.topic}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0 block"
              />
            </div>

            <PinkStarburst className="pointer-events-none select-none absolute -bottom-11 sm:-bottom-16 right-5 sm:right-10 w-24 h-24 sm:w-36 sm:h-36 z-10" />
          </div>
        )}

        {/* LESSON EXPLANATION BODY — Dedicated solely to understanding the lesson */}
        <main className={`px-6 sm:px-4 ${hasVideo ? 'pt-10 sm:pt-14' : 'pt-8 sm:pt-12 border-t border-[#2E231E]/18'}`}>
          <div className="relative">
            <p
              className={`font-retro text-xs tracking-[0.06em] text-[#2E231E]/65 mb-3 ${
                !hasVideo ? 'pr-24 sm:pr-36' : ''
              }`}
            >
              {track.title} · {lesson.label} · {lesson.topic}
            </p>

            <h1 className="font-poster font-black uppercase text-[#2E231E] text-[44px] sm:text-[74px] md:text-[88px] leading-[0.87] tracking-[-0.03em] mb-10 sm:mb-12 text-balance select-none pr-12 sm:pr-28">
              {lesson.posterHeadline.map((line, idx) => (
                <span key={idx} className="block">
                  {line}
                </span>
              ))}
            </h1>

            {!hasVideo && (
              <PinkStarburst className="pointer-events-none select-none absolute top-2 right-0 sm:right-2 w-20 h-20 sm:w-32 sm:h-32 z-10" />
            )}
          </div>

          {/* Spacious Editorial Lesson Explanation */}
          <section
            aria-label="Lesson Explanation"
            className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_220px] gap-10 md:gap-12 items-start"
          >
            <div className="min-w-0">
              {lesson.articleBlocks && lesson.articleBlocks.length > 0 ? (
                <LessonArticleBlocks blocks={lesson.articleBlocks} />
              ) : (
                <div className="space-y-6 font-retro text-[14px] sm:text-[15px] leading-[1.78] text-[#2E231E] max-w-[65ch]">
                  {lesson.description.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className={
                        idx === 0 ? 'text-[15px] sm:text-[16.5px] font-medium' : ''
                      }
                    >
                      <RichEditorialText text={paragraph} />
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Quiet Marginalia & Teacher Signature */}
            <aside className="md:border-l md:border-[#2E231E]/18 md:pl-7 md:sticky md:top-8 space-y-5 font-retro text-xs text-[#2E231E]/75">
              <div>
                <div className="text-[11px] text-[#2E231E]/55 mb-1">Topic</div>
                <div className="text-[#2E231E] font-medium leading-snug">
                  {lesson.topic}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#2E231E]/55 mb-1">
                  Track Progress
                </div>
                <div className="text-[#2E231E] tabular-nums">
                  {lesson.label} · {lessonIndex + 1}/{totalLessons}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#2E231E]/55 mb-1">
                  Practice Briefs
                </div>
                <div className="text-[#2E231E] tabular-nums">
                  {lesson.cases.length} Study Cases
                </div>
              </div>

              <div className="pt-2">
                <span className="font-signature text-[32px] leading-none text-[#2E231E] -rotate-2 inline-block select-none">
                  Mr. Revan
                </span>
              </div>
            </aside>
          </section>

          {/* SEPARATE STUDY CASES DIRECTORY — Each opens its own dedicated workspace page */}
          <section
            aria-labelledby="study-cases-heading"
            className="mt-14 sm:mt-18 pt-10 border-t border-[#2E231E]/20"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
              <div>
                <h2
                  id="study-cases-heading"
                  className="font-poster font-black text-2xl sm:text-3xl tracking-[-0.02em] text-[#2E231E]"
                >
                  Study Cases
                </h2>
                <p className="font-retro text-xs sm:text-[13px] text-[#2E231E]/70 mt-1">
                  Open a study case to write, run, and submit your code on its
                  own workspace page.
                </p>
              </div>
            </div>

            <div
              className={`grid grid-cols-1 gap-4 sm:gap-5 ${
                lesson.cases.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
              }`}
            >
              {lesson.cases.map((studyCase, idx) => (
                <button
                  key={studyCase.id}
                  type="button"
                  onClick={() => onOpenStudyCase(idx)}
                  className="group text-left p-5 sm:p-6 rounded-[8px] border border-[#2E231E]/24 bg-[#F5EFE2]/70 hover:bg-[#F9F4E9] hover:border-[#2E231E]/55 transition-colors cursor-pointer flex flex-col justify-between gap-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E231E]"
                >
                  <div>
                    <div className="font-retro text-[11px] text-[#2E231E]/60 tabular-nums mb-2">
                      Case 0{idx + 1} · {studyCase.mode} · {studyCase.duration}
                    </div>
                    <h3 className="font-poster font-black text-xl sm:text-[21px] leading-tight text-[#2E231E] group-hover:underline decoration-2 underline-offset-4">
                      {studyCase.title}
                    </h3>
                    <p className="font-retro text-[12.5px] leading-[1.6] text-[#2E231E]/80 mt-2.5 line-clamp-3">
                      <RichEditorialText text={studyCase.scenario} />
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#2E231E]/12 font-retro text-xs text-[#2E231E]">
                    <span className="text-[#2E231E]/60 truncate pr-3">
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
          <footer className="mt-16 sm:mt-20 flex items-center justify-between font-sans text-[11px] tracking-[0.08em] text-[#2E231E]/60">
            <span>Mr. Revan Study Hub</span>
            <span>{lesson.topic}</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
