import { Fragment, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LessonContentBlock, StudyCase } from '../data/studyCases';
import { LessonPracticeCheckpoint } from './LessonPracticeCheckpoint';

function StageLockIcon({ unlocked = false }: { unlocked?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 20"
      className="w-3.5 h-4 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <motion.path
        d="M5.5 9V6.2C5.5 4.27 7.07 2.7 9 2.7C10.93 2.7 12.5 4.27 12.5 6.2V9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        initial={false}
        animate={
          unlocked
            ? { y: -2.2, rotate: -22, originX: '12.5px', originY: '9px' }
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
        strokeWidth="1.7"
      />
    </svg>
  );
}

/**
 * Safely parses lightweight inline markdown (**bold**, *italic*, `code`)
 * including nested combinations (e.g. **bold with `code`** or *italic with **bold***)
 * into React nodes without ever using raw HTML injection.
 */
export function RichEditorialText({ text }: { text: string }) {
  // Match `code` first, then **bold**, then *italic* (allowing nested bold/code inside italic)
  const tokenRegex = /(`[^`]+`|\*\*(?:[^*]|\*(?!\*))+\*\*|\*(?:[^*]|\*\*[^*]+\*\*)+\*)/g;
  const parts = text.split(tokenRegex);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code
              key={idx}
              className="px-1.5 py-[2px] mx-[1px] rounded-[5px] bg-[#2E231E]/[0.075] border border-[#2E231E]/[0.09] text-[#1E1612] font-retro text-[0.86em] font-medium not-italic"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[#1E1612]">
              <RichEditorialText text={part.slice(2, -2)} />
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic text-[#1E1612]/92">
              <RichEditorialText text={part.slice(1, -1)} />
            </em>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

/** Lightweight safe syntax highlighting for JavaScript & Python tutorial snippets */
function highlightCodeLine(line: string, language: string): ReactNode {
  const trimmed = line.trimStart();
  if (
    (language === 'javascript' && trimmed.startsWith('//')) ||
    (language === 'python' && trimmed.startsWith('#'))
  ) {
    return <span className="text-[#7C8BA1] italic">{line}</span>;
  }

  // Split trailing inline comment first (outside quotes)
  let codePart = line;
  let commentPart = '';
  const commentToken = language === 'python' ? '#' : '//';
  let inQuote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuote) {
      if (ch === '\\') {
        i++;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inQuote = ch;
      continue;
    }
    if (line.startsWith(commentToken, i)) {
      codePart = line.slice(0, i);
      commentPart = line.slice(i);
      break;
    }
  }

  const tokenPattern =
    /("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b(?:function|let|const|var|if|else|while|for|in|and|or|not|break|continue|return|true|false|null|undefined|def|elif|import|from|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g;
  const pieces = codePart.split(tokenPattern);

  return (
    <>
      {pieces.map((piece, idx) => {
        if (!piece) return null;
        if (
          (piece.startsWith('"') && piece.endsWith('"')) ||
          (piece.startsWith("'") && piece.endsWith("'")) ||
          (piece.startsWith('`') && piece.endsWith('`'))
        ) {
          return (
            <span key={idx} className="text-[#F6C177]">
              {piece}
            </span>
          );
        }
        if (
          /^(?:function|let|const|var|if|else|while|for|in|and|or|not|break|continue|return|true|false|null|undefined|def|elif|import|from|True|False|None)$/.test(
            piece
          )
        ) {
          return (
            <span key={idx} className="text-[#C4A7E7] font-medium">
              {piece}
            </span>
          );
        }
        if (/^\d+(?:\.\d+)?$/.test(piece)) {
          return (
            <span key={idx} className="text-[#9CCFD8]">
              {piece}
            </span>
          );
        }
        return <Fragment key={idx}>{piece}</Fragment>;
      })}
      {commentPart && (
        <span className="text-[#7C8BA1] italic">{commentPart}</span>
      )}
    </>
  );
}

function computeWrapHangingCh(line: string, language: string): number {
  if (!line) return 0;
  const leadingSpaces = line.match(/^ */)?.[0].length ?? 0;
  const trimmed = line.slice(leadingSpaces);
  if (!trimmed) return 0;

  if (language === 'python' && trimmed.startsWith('#')) {
    const markerLen = trimmed.startsWith('# ') ? 2 : 1;
    return Math.min(leadingSpaces + markerLen, 16);
  }
  if (language !== 'python' && trimmed.startsWith('//')) {
    const markerLen = trimmed.startsWith('// ') ? 3 : 2;
    return Math.min(leadingSpaces + markerLen, 16);
  }

  return Math.min(leadingSpaces + 2, 16);
}

function EditorialCodeSnippet({
  language,
  code,
  output,
  hideOutput = false,
}: {
  language: string;
  code: string;
  output?: string;
  hideOutput?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');
  const hasOutput = typeof output === 'string' && output.length > 0;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  const codePane = (
    <div className="min-w-0 flex flex-col">
      <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 bg-[#1C202B] border-b border-white/10 font-retro text-[11px]">
        <span className="tracking-[0.06em] text-white/50">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-white/65 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
        >
          {copied ? 'Copied ✓' : 'Copy snippet'}
        </button>
      </div>
      <div className="py-4 sm:py-5 px-4 sm:px-5 font-retro text-[12.5px] sm:text-[13px] leading-[1.78] flex-1 min-w-0">
        <div role="code" className="m-0 min-w-0">
          {lines.map((line, idx) => {
            const hangingCh = computeWrapHangingCh(line, language);
            return (
              <div key={idx} className="flex items-start min-w-0">
                <span
                  aria-hidden="true"
                  className="w-7 pr-3.5 text-right select-none text-white/25 tabular-nums shrink-0"
                >
                  {idx + 1}
                </span>
                <code
                  style={
                    hangingCh > 0
                      ? {
                          paddingLeft: `${hangingCh}ch`,
                          textIndent: `-${hangingCh}ch`,
                        }
                      : undefined
                  }
                  className="block min-w-0 flex-1 whitespace-pre-wrap break-words"
                >
                  {line.length > 0 ? highlightCodeLine(line, language) : ' '}
                </code>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  if (hideOutput) {
    return (
      <div className="my-8 sm:my-10 rounded-[10px] border border-[#2E231E]/24 bg-[#151820] text-[#E8ECF2] overflow-hidden shadow-[0_12px_28px_rgba(46,35,30,0.1)]">
        {codePane}
      </div>
    );
  }

  return (
    <div className="my-8 sm:my-10 rounded-[10px] border border-[#2E231E]/24 bg-[#151820] text-[#E8ECF2] overflow-hidden shadow-[0_12px_28px_rgba(46,35,30,0.1)] grid grid-cols-1 md:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
      {codePane}

      <div className="min-w-0 flex flex-col bg-[#0F1218] border-t md:border-t-0 md:border-l border-white/10">
        <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 bg-[#171A23] border-b border-white/10 font-retro text-[11px]">
          <span className="tracking-[0.06em] text-white/50">output</span>
        </div>
        <div className="py-4 sm:py-5 px-4 sm:px-5 font-retro text-[12.5px] sm:text-[13px] leading-[1.78] flex-1">
          {hasOutput ? (
            <pre
              className={`m-0 whitespace-pre-wrap break-words ${
                /^[A-Z]\w*Error:/m.test(output)
                  ? 'text-[#FDA4AF]'
                  : 'text-[#DCE5F2]'
              }`}
            >
              {output}
            </pre>
          ) : (
            <span className="text-white/28 italic select-none">
              (belum ada output di layar)
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function StudyCaseCardsGrid({
  items,
  onOpenStudyCase,
}: {
  items: { studyCase: StudyCase; caseIdx: number }[];
  onOpenStudyCase: (caseIdx: number) => void;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-5 sm:gap-6 ${
        items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'
      }`}
    >
      {items.map(({ studyCase, caseIdx }, localIdx) => (
        <button
          key={studyCase.id}
          type="button"
          onClick={() => onOpenStudyCase(caseIdx)}
          className="group text-left p-6 sm:p-7 rounded-[10px] border border-[#2E231E]/18 bg-[#F6F1E6]/80 hover:bg-[#FAF6EE] hover:border-[#2E231E]/45 transition-colors cursor-pointer flex flex-col justify-between gap-6 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E231E]"
        >
          <div>
            <div className="font-retro text-[11px] text-[#2E231E]/52 tabular-nums mb-3">
              {studyCase.partLabel ? `${studyCase.partLabel} · ` : ''}Case 0
              {localIdx + 1} · {studyCase.mode} · {studyCase.duration}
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
  );
}

interface ArticleStage {
  gateCheckpointId: string | null;
  gateLabel: string | null;
  previewNumber?: string;
  previewTitle: string;
  blocks: LessonContentBlock[];
  startIdx: number;
}

function splitBlocksIntoProgressiveStages(
  blocks: LessonContentBlock[]
): ArticleStage[] {
  const stages: ArticleStage[] = [];
  let currentBlocks: LessonContentBlock[] = [];
  let currentStartIdx = 0;
  let nextGateId: string | null = null;
  let nextGateLabel: string | null = null;
  let activeGateId: string | null = null;
  let activeGateLabel: string | null = null;

  const deriveStagePreview = (
    stageBlocks: LessonContentBlock[],
    fallbackIdx: number
  ): { number?: string; title: string } => {
    for (const b of stageBlocks) {
      if (b.type === 'part') {
        return { number: b.label, title: b.title };
      }
      if (b.type === 'heading') {
        return { number: b.number, title: b.text };
      }
      if (b.type === 'cases') {
        return { title: b.title };
      }
    }
    return { title: `Bagian ${fallbackIdx + 1}` };
  };

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    currentBlocks.push(block);

    if (block.type === 'practice') {
      const preview = deriveStagePreview(currentBlocks, stages.length);
      stages.push({
        gateCheckpointId: activeGateId,
        gateLabel: activeGateLabel,
        previewNumber: preview.number,
        previewTitle: preview.title,
        blocks: currentBlocks,
        startIdx: currentStartIdx,
      });
      nextGateId = block.id;
      nextGateLabel = block.badge ?? 'Coba Mandiri sebelumnya';
      activeGateId = nextGateId;
      activeGateLabel = nextGateLabel;
      currentBlocks = [];
      currentStartIdx = i + 1;
    }
  }

  if (currentBlocks.length > 0) {
    const preview = deriveStagePreview(currentBlocks, stages.length);
    stages.push({
      gateCheckpointId: activeGateId,
      gateLabel: activeGateLabel,
      previewNumber: preview.number,
      previewTitle: preview.title,
      blocks: currentBlocks,
      startIdx: currentStartIdx,
    });
  }

  return stages;
}

export function LessonArticleBlocks({
  blocks,
  cases = [],
  onOpenStudyCase,
  completedCheckpointIds = [],
  newlyUnlockedCheckpointId = null,
  unlockAll = false,
  onCompleteCheckpoint,
}: {
  blocks: LessonContentBlock[];
  cases?: StudyCase[];
  onOpenStudyCase?: (caseIdx: number) => void;
  completedCheckpointIds?: string[];
  newlyUnlockedCheckpointId?: string | null;
  unlockAll?: boolean;
  onCompleteCheckpoint?: (checkpointId: string) => void;
}) {
  const completedSet = new Set(completedCheckpointIds);
  const stages = splitBlocksIntoProgressiveStages(blocks);

  const renderSingleBlock = (block: LessonContentBlock, idx: number) => {
    if (block.type === 'part') {
      const isFirst = idx === 0;
      return (
        <div
          key={idx}
          className={
            isFirst
              ? 'pb-7 sm:pb-8 mb-10 sm:mb-12 border-b border-[#2E231E]/18'
              : 'mt-20 sm:mt-26 pt-14 sm:pt-16 pb-7 sm:pb-8 mb-10 sm:mb-12 border-t-2 border-b border-[#2E231E]/18'
          }
        >
          <div className="font-retro text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#2E231E]/55 mb-2.5">
            {block.label}
          </div>
          <h2 className="font-poster font-black text-[30px] sm:text-[40px] leading-[1.06] tracking-[-0.025em] text-[#1E1612] text-balance">
            {block.title}
          </h2>
        </div>
      );
    }

    if (block.type === 'callout') {
      return (
        <div
          key={idx}
          className="mb-10 rounded-[10px] border border-[#2E231E]/16 bg-[#F6F1E6]/90 px-6 py-5 sm:px-7 sm:py-6"
        >
          <div className="font-retro text-[11px] tracking-[0.08em] text-[#2E231E]/55 mb-2.5">
            {block.title}
          </div>
          <p className="text-[15.5px] sm:text-[16.5px] leading-[1.82] text-[#1E1612]/90">
            <RichEditorialText text={block.text} />
          </p>
        </div>
      );
    }

    if (block.type === 'heading') {
      const prevType = blocks[idx - 1]?.type;
      const isFirstOrAfterGate =
        idx === 0 || prevType === 'part' || prevType === 'practice';
      return (
        <div
          key={idx}
          className={
            isFirstOrAfterGate
              ? 'mb-6 sm:mb-7'
              : 'mt-14 sm:mt-16 pt-9 sm:pt-10 mb-6 sm:mb-7 border-t border-[#2E231E]/14'
          }
        >
          <h2 className="font-poster font-black text-[30px] sm:text-[38px] leading-[1.08] tracking-[-0.022em] text-[#1E1612] text-balance">
            {block.text}
          </h2>
        </div>
      );
    }

    if (block.type === 'subheading') {
      if (block.divider) {
        return (
          <div
            key={idx}
            className="mt-12 sm:mt-14 pt-8 sm:pt-9 mb-4 border-t border-[#2E231E]/14"
          >
            <h3 className="font-poster font-black text-[22px] sm:text-[26px] leading-[1.15] tracking-[-0.018em] text-[#1E1612] text-balance">
              <RichEditorialText text={block.text} />
            </h3>
          </div>
        );
      }
      return (
        <h3
          key={idx}
          className="mt-11 sm:mt-13 mb-4 font-reading font-bold text-[18px] sm:text-[20px] leading-[1.35] tracking-[-0.015em] text-[#1E1612]"
        >
          <RichEditorialText text={block.text} />
        </h3>
      );
    }

    if (block.type === 'paragraph') {
      return (
        <p key={idx} className="mb-5 last:mb-0 max-w-[76ch] text-[#2E231E]/88">
          <RichEditorialText text={block.text} />
        </p>
      );
    }

    if (block.type === 'list') {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag
          key={idx}
          className="my-6 space-y-3.5 pl-0 list-none max-w-[76ch]"
        >
          {block.items.map((item, itemIdx) => (
            <li key={itemIdx} className="flex items-start gap-3.5">
              <span className="font-retro text-[12.5px] text-[#2E231E]/48 font-medium tabular-nums shrink-0 mt-[5px]">
                {block.ordered ? `0${itemIdx + 1}.` : '—'}
              </span>
              <span>
                <RichEditorialText text={item} />
              </span>
            </li>
          ))}
        </ListTag>
      );
    }

    if (block.type === 'table') {
      return (
        <div
          key={idx}
          className="my-8 overflow-x-auto rounded-[10px] border border-[#2E231E]/18 bg-[#F6F1E6]/80"
        >
          <table className="w-full min-w-[460px] border-collapse text-left font-reading text-[14px] leading-[1.65]">
            <thead>
              <tr className="bg-[#E6DCC9]/70 border-b border-[#2E231E]/16">
                {block.headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className={`px-4 py-3 font-semibold text-[#1E1612] align-bottom ${
                      hIdx === 0 ? 'w-[22%]' : 'w-[39%]'
                    }`}
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2E231E]/12">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx} className="align-top">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-4 py-3.5 ${
                        cIdx === 0
                          ? 'font-semibold text-[#1E1612]'
                          : 'text-[#2E231E]/88'
                      }`}
                    >
                      <RichEditorialText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === 'code') {
      return (
        <EditorialCodeSnippet
          key={idx}
          language={block.language}
          code={block.code}
          output={block.output}
          hideOutput={block.hideOutput}
        />
      );
    }

    if (block.type === 'practice') {
      return (
        <LessonPracticeCheckpoint
          key={block.id}
          block={block}
          isCompleted={completedSet.has(block.id)}
          onCompleted={(cpId) => onCompleteCheckpoint?.(cpId)}
        />
      );
    }

    if (block.type === 'cases' && onOpenStudyCase) {
      const matched = block.caseIds
        .map((id) => {
          const caseIdx = cases.findIndex((c) => c.id === id);
          return caseIdx >= 0 ? { studyCase: cases[caseIdx], caseIdx } : null;
        })
        .filter(
          (entry): entry is { studyCase: StudyCase; caseIdx: number } =>
            entry !== null
        );

      if (matched.length === 0) return null;

      return (
        <section
          key={idx}
          aria-label={block.title}
          className="mt-16 sm:mt-20 pt-11 sm:pt-13 border-t border-[#2E231E]/16"
        >
          <div className="mb-8 sm:mb-9 max-w-[56ch]">
            <h2 className="font-poster font-black text-[26px] sm:text-[34px] leading-[1.1] tracking-[-0.02em] text-[#1E1612]">
              {block.title}
            </h2>
            {block.description && (
              <p className="font-reading text-[15px] sm:text-[16px] leading-[1.7] text-[#2E231E]/68 mt-2.5">
                {block.description}
              </p>
            )}
          </div>

          <StudyCaseCardsGrid
            items={matched}
            onOpenStudyCase={onOpenStudyCase}
          />
        </section>
      );
    }

    return null;
  };

  // Cumulative lock check: a stage opens only when EVERY preceding checkpoint in order is solved
  let allPriorCompleted = true;

  return (
    <div className="font-reading text-[16px] sm:text-[17px] leading-[1.85] text-[#2E231E]/88">
      {stages.map((stage, stageIdx) => {
        if (stage.gateCheckpointId && !completedSet.has(stage.gateCheckpointId)) {
          allPriorCompleted = false;
        }
        const isStageUnlocked = unlockAll || allPriorCompleted;
        const justOpened =
          Boolean(stage.gateCheckpointId) &&
          newlyUnlockedCheckpointId === stage.gateCheckpointId;
        const shortGate =
          stage.gateLabel?.replace(/^Coba Mandiri\s*·\s*/i, '') ??
          'poin sebelumnya';

        return (
          <div
            key={`stage-slot-${stageIdx}`}
            data-stage-gate={stage.gateCheckpointId ?? undefined}
          >
            <AnimatePresence mode="wait" initial={false}>
              {!isStageUnlocked ? (
                <motion.div
                  key="locked"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    y: -10,
                    scale: 0.985,
                    transition: { duration: 0.18, ease: 'easeIn' },
                  }}
                  aria-disabled="true"
                  className="mt-6 pt-5 pb-1 border-t border-[#2E231E]/14 flex flex-wrap items-center justify-between gap-3 select-none text-[#2E231E]/40"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    {stage.previewNumber && (
                      <span className="font-retro text-[12px] tabular-nums shrink-0">
                        {stage.previewNumber}.
                      </span>
                    )}
                    <span className="font-poster font-black text-[20px] sm:text-[24px] leading-[1.15] tracking-[-0.02em] truncate">
                      {stage.previewTitle}
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 font-retro text-[10.5px] whitespace-nowrap shrink-0 px-2.5 py-1 rounded-full border border-[#2E231E]/14 bg-[#2E231E]/[0.04] text-[#2E231E]/48">
                    <StageLockIcon unlocked={false} />
                    <span>Selesaikan {shortGate}</span>
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key="unlocked"
                  initial={
                    justOpened ? { opacity: 0, y: 24 } : false
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.46,
                    delay: justOpened ? 0.08 : 0,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className={
                    stageIdx > 0 ? 'mt-14 sm:mt-18 pt-9 sm:pt-11 relative' : ''
                  }
                >
                  {/* Animated Top Divider Line + Transient Unlock Seal When Opening Next Point */}
                  {stageIdx > 0 && (
                    <div className="absolute inset-x-0 top-0 flex items-center">
                      <motion.div
                        initial={justOpened ? { scaleX: 0 } : false}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: 0.52,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        style={{ transformOrigin: '0% 50%' }}
                        className="h-[1px] flex-1 bg-[#2E231E]/16"
                      />

                      {justOpened && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.78, y: -4 }}
                          animate={{
                            opacity: [0, 1, 1, 0],
                            scale: [0.78, 1.04, 1, 0.94],
                            y: [-4, 0, 0, -3],
                          }}
                          transition={{
                            duration: 2.3,
                            times: [0, 0.14, 0.78, 1],
                            ease: 'easeOut',
                          }}
                          className="ml-3 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#166534]/12 border border-[#166534]/30 font-retro text-[10.5px] font-semibold text-[#166534] select-none"
                        >
                          <StageLockIcon unlocked />
                          <span>
                            {stage.previewNumber
                              ? `Poin ${stage.previewNumber} Terbuka`
                              : 'Bagian Baru Terbuka'}
                          </span>
                        </motion.span>
                      )}
                    </div>
                  )}

                  {/* Warm Golden Paper Highlight Wash on Newly Revealed Section */}
                  {justOpened && (
                    <motion.div
                      aria-hidden="true"
                      initial={{ opacity: 0.85 }}
                      animate={{ opacity: 0 }}
                      transition={{ duration: 1.35, delay: 0.15, ease: 'easeOut' }}
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255, 214, 46, 0.20) 0%, rgba(242, 164, 178, 0.10) 45%, rgba(237, 228, 211, 0) 100%)',
                      }}
                      className="pointer-events-none absolute -inset-x-4 top-1 h-44 rounded-[12px]"
                    />
                  )}

                  <div className="relative">
                    {stage.blocks.map((b, localIdx) =>
                      renderSingleBlock(b, stage.startIdx + localIdx)
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
