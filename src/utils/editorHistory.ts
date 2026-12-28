export interface EditorSnapshot {
  value: string;
  selectionStart: number;
  selectionEnd: number;
}

export interface EditorHistoryState {
  entries: EditorSnapshot[];
  index: number;
  lastPushAt: number;
}

const MAX_HISTORY_ENTRIES = 200;
const COALESCE_WINDOW_MS = 450;

export function createEditorHistory(initialValue = ''): EditorHistoryState {
  return {
    entries: [
      {
        value: initialValue,
        selectionStart: initialValue.length,
        selectionEnd: initialValue.length,
      },
    ],
    index: 0,
    lastPushAt: 0,
  };
}

/**
 * Records a new editor state onto the undo/redo stack.
 * When `coalesce` is true (normal single-character typing), continuous typing
 * within the coalesce window updates the current snapshot unless a word/line
 * boundary was typed or the delta is larger than 1 character.
 */
export function pushEditorHistory(
  state: EditorHistoryState,
  next: EditorSnapshot,
  options?: { coalesce?: boolean; now?: number }
): EditorHistoryState {
  const current = state.entries[state.index];
  if (current && current.value === next.value) {
    // Only caret moved — keep stack intact
    return state;
  }

  const now = options?.now ?? Date.now();
  const coalesce = options?.coalesce ?? false;

  // Check if this edit can merge into the tip of the undo stack
  const atTip = state.index === state.entries.length - 1;
  const deltaLen = current ? Math.abs(next.value.length - current.value.length) : 99;
  const addedChar =
    current && next.value.length === current.value.length + 1
      ? next.value[next.selectionStart - 1]
      : '';
  const isBoundaryChar =
    addedChar === ' ' || addedChar === '\n' || addedChar === '\t';

  if (
    coalesce &&
    atTip &&
    state.index > 0 &&
    deltaLen === 1 &&
    !isBoundaryChar &&
    now - state.lastPushAt <= COALESCE_WINDOW_MS
  ) {
    const entries = state.entries.slice();
    entries[state.index] = { ...next };
    return {
      entries,
      index: state.index,
      lastPushAt: now,
    };
  }

  // Truncate any redo branch and push new snapshot
  let entries = state.entries.slice(0, state.index + 1);
  entries.push({ ...next });

  if (entries.length > MAX_HISTORY_ENTRIES) {
    entries = entries.slice(entries.length - MAX_HISTORY_ENTRIES);
  }

  return {
    entries,
    index: entries.length - 1,
    lastPushAt: now,
  };
}

export function undoEditorHistory(
  state: EditorHistoryState
): { state: EditorHistoryState; snapshot: EditorSnapshot } | null {
  if (state.index <= 0) return null;
  const nextIndex = state.index - 1;
  const snapshot = state.entries[nextIndex];
  return {
    state: {
      ...state,
      index: nextIndex,
      lastPushAt: 0,
    },
    snapshot,
  };
}

export function redoEditorHistory(
  state: EditorHistoryState
): { state: EditorHistoryState; snapshot: EditorSnapshot } | null {
  if (state.index >= state.entries.length - 1) return null;
  const nextIndex = state.index + 1;
  const snapshot = state.entries[nextIndex];
  return {
    state: {
      ...state,
      index: nextIndex,
      lastPushAt: 0,
    },
    snapshot,
  };
}
