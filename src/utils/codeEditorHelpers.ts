export interface EditorEditResult {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export interface EditorKeyInput {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  value: string;
  selectionStart: number;
  selectionEnd: number;
  indentUnit?: string;
}

const BRACKET_PAIRS: Record<string, string> = {
  '(': ')',
  '[': ']',
  '{': '}',
};

const CLOSING_BRACKETS = new Set(Object.values(BRACKET_PAIRS));

const QUOTE_CHARS = new Set(['"', "'", '`']);

const ALL_PAIRS: Record<string, string> = {
  ...BRACKET_PAIRS,
  '"': '"',
  "'": "'",
  '`': '`',
};

function isWordChar(ch: string | undefined): boolean {
  return Boolean(ch && /[A-Za-z0-9_$]/.test(ch));
}

function getLineIndent(value: string, pos: number): string {
  const lineStart = value.lastIndexOf('\n', pos - 1) + 1;
  const lineUpToCaret = value.slice(lineStart, pos);
  const match = lineUpToCaret.match(/^[ \t]*/);
  return match ? match[0] : '';
}

/**
 * Pure keystroke transformer for a clean code editor with auto-closing
 * brackets/strings, selection wrapping, skip-over closing chars, pair backspace,
 * smart Enter indentation, and Tab/Shift+Tab — intentionally with NO autocomplete.
 *
 * Returns `null` when the browser should perform its default key handling.
 */
export function applyCodeEditorKeyDown(
  input: EditorKeyInput
): EditorEditResult | null {
  const {
    key,
    shiftKey = false,
    ctrlKey = false,
    metaKey = false,
    altKey = false,
    value,
    selectionStart,
    selectionEnd,
    indentUnit = '    ',
  } = input;

  if (ctrlKey || metaKey || altKey) {
    return null;
  }

  const hasSelection = selectionEnd > selectionStart;
  const before = value.slice(0, selectionStart);
  const selected = value.slice(selectionStart, selectionEnd);
  const after = value.slice(selectionEnd);
  const prevChar = before.at(-1);
  const nextChar = after[0];

  // 1. Tab / Shift+Tab indentation
  if (key === 'Tab') {
    if (!hasSelection && !shiftKey) {
      return {
        value: before + indentUnit + after,
        selectionStart: selectionStart + indentUnit.length,
        selectionEnd: selectionStart + indentUnit.length,
      };
    }

    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
    const blockEndIdx =
      hasSelection && value[selectionEnd - 1] === '\n'
        ? selectionEnd - 1
        : selectionEnd;
    const nextNewline = value.indexOf('\n', blockEndIdx);
    const lineEnd = nextNewline === -1 ? value.length : nextNewline;
    const lines = value.slice(lineStart, lineEnd).split('\n');

    if (shiftKey) {
      let removedFirst = 0;
      let removedTotal = 0;
      const dedented = lines.map((line, idx) => {
        let removeCount = 0;
        if (line.startsWith(indentUnit)) {
          removeCount = indentUnit.length;
        } else if (line.startsWith('\t')) {
          removeCount = 1;
        } else {
          const leadingSpaces = line.match(/^ +/)?.[0].length ?? 0;
          removeCount = Math.min(leadingSpaces, indentUnit.length);
        }
        if (idx === 0) removedFirst = removeCount;
        removedTotal += removeCount;
        return line.slice(removeCount);
      });

      const nextValue =
        value.slice(0, lineStart) + dedented.join('\n') + value.slice(lineEnd);
      const nextStart = Math.max(lineStart, selectionStart - removedFirst);
      const nextEnd = hasSelection
        ? Math.max(nextStart, selectionEnd - removedTotal)
        : nextStart;
      return {
        value: nextValue,
        selectionStart: nextStart,
        selectionEnd: nextEnd,
      };
    }

    // Indent all lines in multi-line selection
    const indented = lines.map((line) => indentUnit + line);
    const nextValue =
      value.slice(0, lineStart) + indented.join('\n') + value.slice(lineEnd);
    return {
      value: nextValue,
      selectionStart: selectionStart + indentUnit.length,
      selectionEnd: selectionEnd + indentUnit.length * lines.length,
    };
  }

  // 2. Smart Backspace: delete empty matching pair `(|)`, `"|"`, etc.
  if (key === 'Backspace' && !hasSelection && selectionStart > 0) {
    if (prevChar && ALL_PAIRS[prevChar] && nextChar === ALL_PAIRS[prevChar]) {
      return {
        value: value.slice(0, selectionStart - 1) + value.slice(selectionStart + 1),
        selectionStart: selectionStart - 1,
        selectionEnd: selectionStart - 1,
      };
    }
    return null;
  }

  // 3. Smart Enter: preserve indentation, expand between brackets, auto-indent after `:` or `{`
  if (key === 'Enter') {
    const baseIndent = getLineIndent(value, selectionStart);

    // Expanding directly between matching brackets: `{|}` -> `{\n  |\n}`
    if (
      !hasSelection &&
      prevChar &&
      BRACKET_PAIRS[prevChar] &&
      nextChar === BRACKET_PAIRS[prevChar]
    ) {
      const innerIndent = baseIndent + indentUnit;
      const inserted = `\n${innerIndent}\n${baseIndent}`;
      const caretPos = selectionStart + 1 + innerIndent.length;
      return {
        value: before + inserted + after,
        selectionStart: caretPos,
        selectionEnd: caretPos,
      };
    }

    const trimmedBeforeOnLine = value
      .slice(value.lastIndexOf('\n', selectionStart - 1) + 1, selectionStart)
      .trimEnd();
    const shouldIncreaseIndent =
      trimmedBeforeOnLine.endsWith(':') ||
      trimmedBeforeOnLine.endsWith('{') ||
      trimmedBeforeOnLine.endsWith('[') ||
      trimmedBeforeOnLine.endsWith('(');

    const nextIndent = shouldIncreaseIndent
      ? baseIndent + indentUnit
      : baseIndent;
    const inserted = `\n${nextIndent}`;
    const caretPos = selectionStart + inserted.length;

    return {
      value: before + inserted + after,
      selectionStart: caretPos,
      selectionEnd: caretPos,
    };
  }

  // 4. Opening brackets `(`, `[`, `{`
  if (BRACKET_PAIRS[key]) {
    const close = BRACKET_PAIRS[key];
    if (hasSelection) {
      return {
        value: before + key + selected + close + after,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionEnd + 1,
      };
    }
    // Auto-close unless typing directly before an alphanumeric identifier character
    if (isWordChar(nextChar)) {
      return null;
    }
    return {
      value: before + key + close + after,
      selectionStart: selectionStart + 1,
      selectionEnd: selectionStart + 1,
    };
  }

  // 5. Closing brackets `)`, `]`, `}`: skip over if already immediately ahead
  if (CLOSING_BRACKETS.has(key) && !hasSelection && nextChar === key) {
    return {
      value,
      selectionStart: selectionStart + 1,
      selectionEnd: selectionStart + 1,
    };
  }

  // 6. Quotes `"`, `'`, `` ` ``
  if (QUOTE_CHARS.has(key)) {
    if (hasSelection) {
      return {
        value: before + key + selected + key + after,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionEnd + 1,
      };
    }

    // Skip over matching closing quote unless escaped with `\`
    if (nextChar === key && prevChar !== '\\') {
      // Allow Python triple-quote `""|` -> `"""|"""`
      if (
        (key === '"' || key === "'") &&
        before.endsWith(key + key) &&
        !before.endsWith(key + key + key)
      ) {
        return {
          value: before + key + key + key + key + after.slice(1),
          selectionStart: selectionStart + 1,
          selectionEnd: selectionStart + 1,
        };
      }
      return {
        value,
        selectionStart: selectionStart + 1,
        selectionEnd: selectionStart + 1,
      };
    }

    // Don't auto-close apostrophes after word characters (e.g., don't) or escaped quotes
    if (prevChar === '\\' || (key === "'" && isWordChar(prevChar))) {
      return null;
    }

    // Don't auto-close directly before a word character
    if (isWordChar(nextChar)) {
      return null;
    }

    return {
      value: before + key + key + after,
      selectionStart: selectionStart + 1,
      selectionEnd: selectionStart + 1,
    };
  }

  return null;
}

export interface EditorShortcutInput {
  key: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  value: string;
  selectionStart: number;
  selectionEnd: number;
  commentPrefix: string; // '#' for Python, '//' for JavaScript
}

function getSelectedLineRange(
  value: string,
  selectionStart: number,
  selectionEnd: number
): { lineStart: number; lineEnd: number; block: string } {
  const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
  const effectiveEnd =
    selectionEnd > selectionStart && value[selectionEnd - 1] === '\n'
      ? selectionEnd - 1
      : selectionEnd;
  const nextNl = value.indexOf('\n', effectiveEnd);
  const lineEnd = nextNl === -1 ? value.length : nextNl;
  return {
    lineStart,
    lineEnd,
    block: value.slice(lineStart, lineEnd),
  };
}

/**
 * Pure VS Code editing shortcut transformer:
 * - Ctrl+/ (Cmd+/): Toggle line comment (`# ` or `// `)
 * - Alt+ArrowUp / Alt+ArrowDown: Move current line or selected lines up/down
 * - Shift+Alt+ArrowUp / Shift+Alt+ArrowDown / Ctrl+Shift+D: Duplicate line(s)
 * - Ctrl+Shift+K: Delete current line or selected lines
 * - Ctrl+L: Select current line (extends by one line on repeated presses)
 * - Ctrl+D: Select word under cursor
 */
export function applyCodeEditorShortcut(
  input: EditorShortcutInput
): EditorEditResult | null {
  const {
    key,
    shiftKey = false,
    ctrlKey = false,
    metaKey = false,
    altKey = false,
    value,
    selectionStart,
    selectionEnd,
    commentPrefix,
  } = input;

  const mod = ctrlKey || metaKey;
  const lowerKey = key.toLowerCase();

  // 1. Ctrl+/ or Cmd+/: Toggle line comment
  if (mod && !altKey && !shiftKey && key === '/') {
    const { lineStart, lineEnd, block } = getSelectedLineRange(
      value,
      selectionStart,
      selectionEnd
    );
    const lines = block.split('\n');
    const nonEmptyLines = lines.filter((l) => l.trim().length > 0);
    const allCommented =
      nonEmptyLines.length > 0 &&
      nonEmptyLines.every((l) => l.trimStart().startsWith(commentPrefix));

    let firstLineDelta = 0;
    let totalDelta = 0;

    const updated = lines.map((line, idx) => {
      if (line.trim().length === 0) return line;
      const indentMatch = line.match(/^[ \t]*/);
      const indent = indentMatch ? indentMatch[0] : '';
      const rest = line.slice(indent.length);

      if (allCommented) {
        const afterPrefix = rest.slice(commentPrefix.length);
        const removeSpace = afterPrefix.startsWith(' ') ? 1 : 0;
        const delta = -(commentPrefix.length + removeSpace);
        if (idx === 0) firstLineDelta = delta;
        totalDelta += delta;
        return indent + afterPrefix.slice(removeSpace);
      }

      const delta = commentPrefix.length + 1;
      if (idx === 0) firstLineDelta = delta;
      totalDelta += delta;
      return `${indent}${commentPrefix} ${rest}`;
    });

    const nextValue =
      value.slice(0, lineStart) + updated.join('\n') + value.slice(lineEnd);
    const nextStart = Math.max(lineStart, selectionStart + firstLineDelta);
    const nextEnd =
      selectionStart === selectionEnd
        ? nextStart
        : Math.max(nextStart, selectionEnd + totalDelta);

    return {
      value: nextValue,
      selectionStart: nextStart,
      selectionEnd: nextEnd,
    };
  }

  // 2. Shift+Alt+ArrowUp / Shift+Alt+ArrowDown (or Ctrl+Shift+D): Duplicate line(s)
  if (
    (altKey && shiftKey && !mod && (key === 'ArrowDown' || key === 'ArrowUp')) ||
    (mod && shiftKey && !altKey && lowerKey === 'd')
  ) {
    const { lineEnd, block } = getSelectedLineRange(
      value,
      selectionStart,
      selectionEnd
    );
    const nextValue =
      value.slice(0, lineEnd) + '\n' + block + value.slice(lineEnd);

    if (key === 'ArrowUp') {
      return {
        value: nextValue,
        selectionStart,
        selectionEnd,
      };
    }

    const offset = block.length + 1;
    return {
      value: nextValue,
      selectionStart: selectionStart + offset,
      selectionEnd: selectionEnd + offset,
    };
  }

  // 3. Alt+ArrowUp / Alt+ArrowDown: Move line(s) up or down
  if (altKey && !shiftKey && !mod && (key === 'ArrowUp' || key === 'ArrowDown')) {
    const { lineStart, lineEnd, block } = getSelectedLineRange(
      value,
      selectionStart,
      selectionEnd
    );

    if (key === 'ArrowUp') {
      if (lineStart === 0) return null;
      const prevLineEnd = lineStart - 1;
      const prevLineStart = value.lastIndexOf('\n', prevLineEnd - 1) + 1;
      const prevLine = value.slice(prevLineStart, prevLineEnd);
      const nextValue =
        value.slice(0, prevLineStart) +
        block +
        '\n' +
        prevLine +
        value.slice(lineEnd);
      const delta = -(prevLine.length + 1);
      return {
        value: nextValue,
        selectionStart: selectionStart + delta,
        selectionEnd: selectionEnd + delta,
      };
    }

    // ArrowDown
    if (lineEnd >= value.length) return null;
    const nextLineStart = lineEnd + 1;
    const afterNextNl = value.indexOf('\n', nextLineStart);
    const nextLineEnd = afterNextNl === -1 ? value.length : afterNextNl;
    const nextLine = value.slice(nextLineStart, nextLineEnd);
    const nextValue =
      value.slice(0, lineStart) +
      nextLine +
      '\n' +
      block +
      value.slice(nextLineEnd);
    const delta = nextLine.length + 1;
    return {
      value: nextValue,
      selectionStart: selectionStart + delta,
      selectionEnd: selectionEnd + delta,
    };
  }

  // 4. Ctrl+Shift+K (Cmd+Shift+K): Delete current line(s)
  if (mod && shiftKey && !altKey && lowerKey === 'k') {
    const { lineStart, lineEnd } = getSelectedLineRange(
      value,
      selectionStart,
      selectionEnd
    );
    let nextValue: string;
    let nextCaret: number;

    if (lineEnd < value.length) {
      // Remove line plus trailing newline
      nextValue = value.slice(0, lineStart) + value.slice(lineEnd + 1);
      nextCaret = lineStart;
    } else if (lineStart > 0) {
      // Last line: remove preceding newline as well
      nextValue = value.slice(0, lineStart - 1);
      nextCaret = value.lastIndexOf('\n', lineStart - 2) + 1;
    } else {
      nextValue = '';
      nextCaret = 0;
    }

    return {
      value: nextValue,
      selectionStart: nextCaret,
      selectionEnd: nextCaret,
    };
  }

  // 5. Ctrl+L (Cmd+L): Select entire current line (and extend down on repeat)
  if (mod && !shiftKey && !altKey && lowerKey === 'l') {
    const lineStart = value.lastIndexOf('\n', selectionStart - 1) + 1;
    const searchFrom =
      selectionEnd > selectionStart && value[selectionEnd - 1] === '\n'
        ? selectionEnd
        : selectionEnd;
    const nextNl = value.indexOf('\n', searchFrom);
    const nextEnd = nextNl === -1 ? value.length : nextNl + 1;
    return {
      value,
      selectionStart: lineStart,
      selectionEnd: nextEnd,
    };
  }

  // 6. Ctrl+D (Cmd+D): Select word under cursor (when nothing selected)
  if (mod && !shiftKey && !altKey && lowerKey === 'd') {
    if (selectionEnd > selectionStart) return null;
    let start = selectionStart;
    let end = selectionEnd;
    while (start > 0 && isWordChar(value[start - 1])) start--;
    while (end < value.length && isWordChar(value[end])) end++;
    if (start === end) return null;
    return {
      value,
      selectionStart: start,
      selectionEnd: end,
    };
  }

  return null;
}

