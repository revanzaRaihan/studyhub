import { useEffect, useState } from 'react';
import type { StudyCase, StudyLesson, StudyTrack } from '../data/studyCases';

interface LessonPaperPageProps {
  track: StudyTrack;
  lesson: StudyLesson;
  lessonIndex: number;
  totalLessons: number;
  onBackToFolders: () => void;
  onSelectSiblingLesson: (nextIdx: number) => void;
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
}: LessonPaperPageProps) {
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setSelectedCaseIdx(0);
    setCopied(false);
  }, [lesson.id]);

  const activeCase: StudyCase =
    lesson.cases[selectedCaseIdx] ?? lesson.cases[0];

  const handleCopy = async () => {
    if (!activeCase) return;
    const text = [
      `${track.title} — ${lesson.label}: ${lesson.topic}`,
      `Study Case: ${activeCase.title} (${activeCase.mode}, ${activeCase.duration})`,
      '',
      activeCase.scenario,
      '',
      ...activeCase.tasks.map((t, i) => `${i + 1}. ${t}`),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard errors cleanly
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#EDE4D3] text-[#2E231E] paper-grain selection:bg-[#F2A4B2]/45">
      <div className="max-w-[860px] mx-auto pb-16 sm:pb-20">
        {/* Quiet Print-Margin Top Line (zero box, zero border) */}
        <div className="flex items-center justify-between px-5 sm:px-0 pt-5 pb-3 font-retro text-[11px] uppercase tracking-[0.08em] text-[#2E231E]/70">
          <button
            type="button"
            onClick={onBackToFolders}
            className="hover:text-[#2E231E] cursor-pointer transition-colors"
          >
            ← Back to folders
          </button>

          <div className="flex items-center gap-3">
            <span>
              {track.title} · {lesson.label}
            </span>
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
        </div>

        {/* TOP FULL-BLEED YOUTUBE VIDEO + OVERLAPPING PAPER STARBURST */}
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

          {/* Flat Dusty-Pink Starburst Bridging the Video-to-Paper Seam */}
          <PinkStarburst className="pointer-events-none select-none absolute -bottom-11 sm:-bottom-16 right-5 sm:right-10 w-24 h-24 sm:w-36 sm:h-36 z-10" />
        </div>

        {/* EDITORIAL ZINE SHEET BODY (Zero boxes, zero section cards — pure ink on warm paper) */}
        <div className="px-6 sm:px-4 pt-10 sm:pt-14">
          {/* Massive Stacked Geometric Uppercase Headline */}
          <h1 className="font-poster font-black uppercase text-[#2E231E] text-[52px] sm:text-[82px] md:text-[98px] leading-[0.86] tracking-[-0.03em] mb-9 sm:mb-12 select-none">
            {lesson.posterHeadline.map((line, idx) => (
              <span key={idx} className="block">
                {line}
              </span>
            ))}
          </h1>

          {/* Pure 2-Column Typewriter Prose Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-9 md:gap-14 font-retro text-[13px] sm:text-[14px] leading-[1.6] text-[#2E231E]">
            {/* Left Column: Conversational Lesson Note */}
            <div className="space-y-6">
              {lesson.description.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>

            {/* Right Column: Inline Study Case Picker & Prompt + Handwritten Signature */}
            <div className="space-y-5">
              {/* Understated Raw-Ink Case Selector */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs uppercase tracking-[0.06em] text-[#2E231E]/60">
                <span>Study Case:</span>
                {lesson.cases.map((c, idx) => {
                  const isActive = idx === selectedCaseIdx;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCaseIdx(idx);
                        setCopied(false);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isActive
                          ? 'text-[#2E231E] font-semibold underline decoration-2 underline-offset-4'
                          : 'hover:text-[#2E231E]'
                      }`}
                    >
                      0{idx + 1} · {c.folderName}
                    </button>
                  );
                })}
              </div>

              {activeCase && (
                <>
                  <p>
                    <strong className="font-semibold">
                      {activeCase.title}
                    </strong>{' '}
                    ({activeCase.mode}, {activeCase.duration}) —{' '}
                    {activeCase.scenario}
                  </p>

                  <p className="space-y-1.5 block">
                    {activeCase.tasks.map((task, idx) => (
                      <span key={idx} className="block">
                        0{idx + 1}. {task}
                      </span>
                    ))}
                  </p>

                  <div className="pt-1 flex items-center justify-between">
                    <span className="font-signature text-[30px] sm:text-[34px] leading-none text-[#2E231E] -rotate-2 select-none">
                      Mr. Revan
                    </span>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="text-xs uppercase tracking-[0.08em] text-[#2E231E]/65 hover:text-[#2E231E] underline underline-offset-4 cursor-pointer"
                    >
                      {copied ? 'Copied to clipboard' : 'Copy study case'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Minimal Bottom-Left Print Colophon */}
          <div className="mt-16 sm:mt-24 flex items-center justify-between font-sans text-[10px] uppercase tracking-[0.12em] text-[#2E231E]/65">
            <span>MR.REVANSTUDYHUB</span>
            <span>{lesson.topic}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
