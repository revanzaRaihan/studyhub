import { useEffect, useRef } from 'react';
import type { CodeSuggestion, SuggestionKind } from '../utils/codeSuggestions';

interface EditorSuggestPopupProps {
  items: CodeSuggestion[];
  activeIndex: number;
  top: number;
  left: number;
  onSelect: (suggestion: CodeSuggestion) => void;
  onHoverIndex: (idx: number) => void;
}

const KIND_BADGE: Record<
  SuggestionKind,
  { glyph: string; colorClass: string; label: string }
> = {
  method: {
    glyph: 'ƒ',
    colorClass: 'text-[#C586C0] bg-[#C586C0]/15 border-[#C586C0]/30',
    label: 'method',
  },
  function: {
    glyph: 'ƒ',
    colorClass: 'text-[#DCDCAA] bg-[#DCDCAA]/15 border-[#DCDCAA]/30',
    label: 'fn',
  },
  property: {
    glyph: '◈',
    colorClass: 'text-[#9CDCFE] bg-[#9CDCFE]/15 border-[#9CDCFE]/30',
    label: 'prop',
  },
  module: {
    glyph: '⬡',
    colorClass: 'text-[#4EC9B0] bg-[#4EC9B0]/15 border-[#4EC9B0]/30',
    label: 'module',
  },
  variable: {
    glyph: '𝑥',
    colorClass: 'text-[#7CC4FA] bg-[#7CC4FA]/15 border-[#7CC4FA]/30',
    label: 'var',
  },
  keyword: {
    glyph: '⌘',
    colorClass: 'text-[#94A3B8] bg-white/[0.08] border-white/15',
    label: 'kw',
  },
  class: {
    glyph: 'C',
    colorClass: 'text-[#EE9D28] bg-[#EE9D28]/15 border-[#EE9D28]/35',
    label: 'class',
  },
  constant: {
    glyph: 'K',
    colorClass: 'text-[#4FC1FF] bg-[#4FC1FF]/15 border-[#4FC1FF]/35',
    label: 'const',
  },
};

export function EditorSuggestPopup({
  items,
  activeIndex,
  top,
  left,
  onSelect,
  onHoverIndex,
}: EditorSuggestPopupProps) {
  const listRef = useRef<HTMLUListElement | null>(null);
  const activeItem = items[activeIndex] ?? items[0];

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-suggest-idx="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (items.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Code suggestions"
      style={{ top: `${top}px`, left: `${left}px` }}
      onMouseDown={(e) => {
        // Keep focus on the textarea when interacting with suggestions
        e.preventDefault();
      }}
      className="absolute z-40 w-[320px] sm:w-[376px] max-w-[calc(100%-24px)] rounded-[6px] border border-[#343C52] bg-[#181C26] text-[#E6ECF5] shadow-[0_14px_32px_rgba(0,0,0,0.52)] overflow-hidden"
    >
      <ul
        ref={listRef}
        className="max-h-[212px] overflow-y-auto py-1 m-0 list-none"
      >
        {items.map((item, idx) => {
          const isActive = idx === activeIndex;
          const badge = KIND_BADGE[item.kind];
          return (
            <li
              key={`${item.kind}-${item.label}`}
              role="option"
              aria-selected={isActive}
              data-suggest-idx={idx}
              onMouseEnter={() => onHoverIndex(idx)}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(item);
              }}
              className={`flex items-center justify-between gap-2.5 px-2.5 py-1.5 font-retro text-[12px] cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#264F78] text-white'
                  : 'text-[#D6DCE6] hover:bg-white/[0.05]'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center justify-center w-[18px] h-[18px] rounded-[3px] border text-[11px] leading-none shrink-0 ${badge.colorClass}`}
                >
                  {badge.glyph}
                </span>
                <span className="truncate font-medium">
                  {item.signature ?? item.label}
                </span>
              </div>

              <span
                className={`text-[10px] shrink-0 max-w-[104px] truncate ${
                  isActive
                    ? 'text-white/85'
                    : item.returnType
                      ? 'text-[#7DD3FC]/75'
                      : 'text-white/40'
                }`}
              >
                {item.returnType ? `→ ${item.returnType}` : badge.label}
              </span>
            </li>
          );
        })}
      </ul>

      {/* VS Code-style bottom detail strip for the selected method */}
      {activeItem && (
        <div className="px-2.5 py-1.5 border-t border-white/10 bg-[#121620] flex items-center justify-between gap-3 font-retro text-[11px]">
          <span className="text-[#CBD5E1] truncate">
            {activeItem.detail}
          </span>
          <span className="text-white/40 whitespace-nowrap shrink-0">
            Tab / Enter
          </span>
        </div>
      )}
    </div>
  );
}
