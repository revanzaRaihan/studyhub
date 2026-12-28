import { Fragment, useState, type ReactNode } from 'react';
import type { LessonContentBlock } from '../data/studyCases';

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
              className="px-1.5 py-[1px] mx-[1px] rounded-[4px] bg-[#2E231E]/[0.09] text-[#2E231E] font-retro text-[0.9em] not-italic"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-semibold text-[#2E231E]">
              <RichEditorialText text={part.slice(2, -2)} />
            </strong>
          );
        }
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <em key={idx} className="italic text-[#2E231E]/95">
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
    /("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|`(?:\\.|[^`])*`|\b(?:function|let|const|var|if|else|while|for|return|true|false|null|undefined|def|elif|import|from|True|False|None)\b|\b\d+(?:\.\d+)?\b)/g;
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
          /^(?:function|let|const|var|if|else|while|for|return|true|false|null|undefined|def|elif|import|from|True|False|None)$/.test(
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

function EditorialCodeSnippet({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div className="my-5 rounded-[8px] border border-[#2E231E]/30 bg-[#151820] text-[#E8ECF2] overflow-hidden shadow-[0_10px_24px_rgba(46,35,30,0.1)]">
      <div className="flex items-center justify-between px-4 py-2 bg-[#1C202B] border-b border-white/10 font-retro text-[11px]">
        <span className="uppercase tracking-[0.08em] text-white/55">
          {language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-white/65 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
        >
          {copied ? 'Copied ✓' : 'Copy snippet'}
        </button>
      </div>
      <div className="overflow-x-auto py-3.5 px-4 font-retro text-[12.5px] sm:text-[13px] leading-[1.68]">
        <pre className="m-0">
          {lines.map((line, idx) => (
            <div key={idx} className="flex">
              <span
                aria-hidden="true"
                className="w-7 pr-3 text-right select-none text-white/25 tabular-nums shrink-0"
              >
                {idx + 1}
              </span>
              <code className="whitespace-pre">
                {line.length > 0 ? highlightCodeLine(line, language) : ' '}
              </code>
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
}

export function LessonArticleBlocks({
  blocks,
}: {
  blocks: LessonContentBlock[];
}) {
  return (
    <div className="space-y-5 font-retro text-[14px] sm:text-[15px] leading-[1.78] text-[#2E231E]">
      {blocks.map((block, idx) => {
        if (block.type === 'callout') {
          return (
            <div
              key={idx}
              className="rounded-[8px] border border-[#2E231E]/24 bg-[#F5EFE2]/85 p-5 sm:p-6"
            >
              <div className="font-retro text-[11px] uppercase tracking-[0.09em] text-[#2E231E]/60 mb-2">
                {block.title}
              </div>
              <p className="text-[14px] sm:text-[15.5px] leading-[1.75] text-[#2E231E]">
                <RichEditorialText text={block.text} />
              </p>
            </div>
          );
        }

        if (block.type === 'heading') {
          return (
            <div
              key={idx}
              className="pt-7 mt-7 border-t border-[#2E231E]/18 first:border-t-0 first:pt-0 first:mt-0"
            >
              <h2 className="font-poster font-black text-[24px] sm:text-[30px] leading-[1.06] tracking-[-0.02em] text-[#2E231E] flex items-baseline gap-3">
                {block.number && (
                  <span className="font-retro text-xs sm:text-sm font-semibold text-[#2E231E]/45 tabular-nums">
                    {block.number}
                  </span>
                )}
                <span>{block.text}</span>
              </h2>
            </div>
          );
        }

        if (block.type === 'subheading') {
          return (
            <h3
              key={idx}
              className="pt-3 font-poster font-black text-[18px] sm:text-[21px] leading-snug tracking-[-0.015em] text-[#2E231E]"
            >
              <RichEditorialText text={block.text} />
            </h3>
          );
        }

        if (block.type === 'paragraph') {
          return (
            <p key={idx} className="max-w-[65ch] text-[#2E231E]/95">
              <RichEditorialText text={block.text} />
            </p>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              className="space-y-2.5 pl-0 list-none max-w-[65ch]"
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx} className="flex items-start gap-3">
                  <span className="text-[#2E231E]/55 font-semibold tabular-nums shrink-0 mt-[1px]">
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
              className="my-5 overflow-x-auto rounded-[8px] border border-[#2E231E]/24 bg-[#F5EFE2]/75"
            >
              <table className="w-full min-w-[460px] border-collapse text-left font-retro text-[12px] sm:text-[12.5px] leading-[1.58]">
                <thead>
                  <tr className="bg-[#E3D8C2]/80 border-b border-[#2E231E]/20">
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        className={`px-3.5 py-2.5 font-semibold text-[#2E231E] align-bottom ${
                          hIdx === 0 ? 'w-[22%]' : 'w-[39%]'
                        }`}
                      >
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2E231E]/14">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="align-top">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-3.5 py-2.5 ${
                            cIdx === 0
                              ? 'font-semibold text-[#2E231E]'
                              : 'text-[#2E231E]/90'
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
            />
          );
        }

        return null;
      })}
    </div>
  );
}
