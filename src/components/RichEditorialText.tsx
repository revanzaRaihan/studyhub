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
    <div className="my-8 sm:my-10 rounded-[10px] border border-[#2E231E]/24 bg-[#151820] text-[#E8ECF2] overflow-hidden shadow-[0_12px_28px_rgba(46,35,30,0.1)]">
      <div className="flex items-center justify-between px-5 py-2.5 bg-[#1C202B] border-b border-white/10 font-retro text-[11px]">
        <span className="tracking-[0.06em] text-white/50">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-white/65 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
        >
          {copied ? 'Copied ✓' : 'Copy snippet'}
        </button>
      </div>
      <div className="overflow-x-auto py-5 px-5 sm:px-6 font-retro text-[13px] sm:text-[13.5px] leading-[1.78]">
        <pre className="m-0">
          {lines.map((line, idx) => (
            <div key={idx} className="flex">
              <span
                aria-hidden="true"
                className="w-8 pr-4 text-right select-none text-white/25 tabular-nums shrink-0"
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
    <div className="font-reading text-[16px] sm:text-[17px] leading-[1.85] text-[#2E231E]/88">
      {blocks.map((block, idx) => {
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
          const isFirst = idx === 0;
          return (
            <div
              key={idx}
              className={
                isFirst
                  ? 'mb-6 sm:mb-7'
                  : 'mt-16 sm:mt-20 pt-10 sm:pt-12 mb-6 sm:mb-7 border-t border-[#2E231E]/14'
              }
            >
              {block.number && (
                <div className="font-retro text-[12px] font-medium tracking-[0.1em] text-[#2E231E]/45 tabular-nums mb-2">
                  {block.number}.
                </div>
              )}
              <h2 className="font-poster font-black text-[28px] sm:text-[34px] leading-[1.12] tracking-[-0.02em] text-[#1E1612] text-balance">
                {block.text}
              </h2>
            </div>
          );
        }

        if (block.type === 'subheading') {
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
            <p key={idx} className="mb-5 last:mb-0 max-w-[60ch] text-[#2E231E]/88">
              <RichEditorialText text={block.text} />
            </p>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              className="my-6 space-y-3.5 pl-0 list-none max-w-[60ch]"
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
            />
          );
        }

        return null;
      })}
    </div>
  );
}
