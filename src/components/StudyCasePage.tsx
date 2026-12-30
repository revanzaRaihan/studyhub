import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { StudyCase, StudyLesson, StudyTrack } from '../data/studyCases';
import { supabase } from '../lib/supabase';
import {
  applyCodeEditorKeyDown,
  applyCodeEditorShortcut,
} from '../utils/codeEditorHelpers';
import {
  applyCodeSuggestion,
  getCodeSuggestions,
  type CodeSuggestion,
  type EditorLanguage,
  type SuggestionQueryResult,
} from '../utils/codeSuggestions';
import {
  createEditorHistory,
  pushEditorHistory,
  redoEditorHistory,
  undoEditorHistory,
  type EditorHistoryState,
} from '../utils/editorHistory';
import { buildJsSandboxDoc } from '../utils/jsSandbox';
import { EditorSuggestPopup } from './EditorSuggestPopup';
import { RichEditorialText } from './RichEditorialText';

interface StudyCasePageProps {
  track: StudyTrack;
  lesson: StudyLesson;
  studyCase: StudyCase;
  caseIndex: number;
  totalCases: number;
  userId: string;
  timedoorUsn: string;
  studentName: string;
  onBackToLesson: () => void;
  onSelectCase: (nextCaseIdx: number) => void;
  onSubmitted?: () => void;
}

interface ConsoleEntry {
  kind: 'stdout' | 'warn' | 'stderr' | 'info';
  text: string;
}

function getDraftKey(caseId: string): string {
  return `studyhub_case_draft_${caseId}`;
}

function readSavedDraft(caseId: string): string {
  try {
    return window.localStorage.getItem(getDraftKey(caseId)) ?? '';
  } catch {
    return '';
  }
}

export function StudyCasePage({
  track,
  lesson,
  studyCase,
  caseIndex,
  totalCases,
  userId,
  timedoorUsn,
  studentName,
  onBackToLesson,
  onSelectCase,
  onSubmitted,
}: StudyCasePageProps) {
  const isJsTrack = track.id === 'js-dev';
  const fileExt = isJsTrack ? 'js' : 'py';
  const indentUnit = isJsTrack ? '  ' : '    ';

  const [code, setCode] = useState<string>(() => readSavedDraft(studyCase.id));
  const [copiedBrief, setCopiedBrief] = useState(false);

  // Runner & terminal output state
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isRunning, setIsRunning] = useState(false);

  // Interactive Python `input()` prompt state
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [promptReply, setPromptReply] = useState('');
  const collectedInputsRef = useRef<string[]>([]);
  const runSeedRef = useRef<number>(42);

  // Pygame HTML5 Canvas state (for python-gamedev cases)
  const [hasPygameCanvas, setHasPygameCanvas] = useState(false);
  const pgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pgLogicalSizeRef = useRef<[number, number]>([400, 300]);

  // JS Sandbox iframe state (for js-dev cases)
  const [jsSrcDoc, setJsSrcDoc] = useState<string | null>(null);
  const [jsRunKey, setJsRunKey] = useState(0);
  const jsRunKeyRef = useRef(0);
  const jsIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [jsHasDom, setJsHasDom] = useState(false);
  const [jsLightSurface, setJsLightSurface] = useState(false);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const editorLanguage: EditorLanguage = isJsTrack ? 'javascript' : 'python';

  // VS Code-style method/identifier IntelliSense popup state
  const [suggestState, setSuggestState] = useState<{
    query: SuggestionQueryResult;
    activeIdx: number;
    top: number;
    left: number;
  } | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const editorBodyRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(
    null
  );
  const historyRef = useRef<EditorHistoryState>(
    createEditorHistory(readSavedDraft(studyCase.id))
  );
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const outputEndRef = useRef<HTMLDivElement | null>(null);
  const promptInputRef = useRef<HTMLInputElement | null>(null);
  const charWidthRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const pending = pendingSelectionRef.current;
    if (pending && textareaRef.current) {
      pendingSelectionRef.current = null;
      textareaRef.current.setSelectionRange(pending.start, pending.end);
    }
  }, [code]);

  // Reset workspace cleanly when switching between study cases
  useEffect(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    const nextDraft = readSavedDraft(studyCase.id);
    setCode(nextDraft);
    historyRef.current = createEditorHistory(nextDraft);
    setLogs([]);
    setStatusText('Ready');
    setIsRunning(false);
    setPendingPrompt(null);
    setPromptReply('');
    setHasPygameCanvas(false);
    setJsSrcDoc(null);
    setJsHasDom(false);
    setSubmitError(null);
    setSubmitSuccess(null);
    setCopiedBrief(false);
    setSuggestState(null);
  }, [studyCase.id]);

  // Persist draft code locally per study case
  useEffect(() => {
    try {
      window.localStorage.setItem(getDraftKey(studyCase.id), code);
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [studyCase.id, code]);

  // Terminate Python worker on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ block: 'nearest' });
  }, [logs, pendingPrompt]);

  useEffect(() => {
    if (pendingPrompt !== null) {
      promptInputRef.current?.focus();
    }
  }, [pendingPrompt]);

  // Listen for console & DOM messages from the sandboxed JS runner iframe
  useEffect(() => {
    if (!isJsTrack) return;
    const onMsg = (e: MessageEvent) => {
      const msg = e.data;
      if (!msg?.__studyhub_js) return;
      if (typeof msg.runId === 'number' && msg.runId !== jsRunKeyRef.current) {
        return;
      }

      if (msg.kind === 'clear') {
        setLogs([]);
        return;
      }
      if (msg.kind === 'dom_state') {
        setJsHasDom(Boolean(msg.hasDom));
        return;
      }
      if (msg.kind === 'status') {
        setStatusText(String(msg.status ?? 'Error'));
        return;
      }
      if (msg.kind === 'done') {
        const dom = Boolean(msg.hasDom);
        setJsHasDom(dom);
        setIsRunning(false);
        setStatusText((prev) =>
          prev === 'Error'
            ? 'Error'
            : !msg.ok
              ? 'Error'
              : dom
                ? 'Live Preview'
                : 'Finished'
        );
        return;
      }

      const kind: ConsoleEntry['kind'] =
        msg.kind === 'stderr'
          ? 'stderr'
          : msg.kind === 'warn'
            ? 'warn'
            : msg.kind === 'info'
              ? 'info'
              : 'stdout';

      if (kind === 'stderr') {
        setStatusText('Error');
      }

      setLogs((prev) => [
        ...prev,
        {
          kind,
          text: String(msg.text ?? ''),
        },
      ]);
    };

    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isJsTrack]);

  // Draw incoming Pygame batch commands onto the output canvas
  const renderPygameFrame = useCallback(
    (w: number, h: number, cmds: unknown[]) => {
      setHasPygameCanvas(true);
      const canvas = pgCanvasRef.current;
      if (!canvas) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        pgLogicalSizeRef.current = [w, h];
      }
      const ctx = canvas.getContext('2d');
      if (!ctx || !Array.isArray(cmds)) return;

      for (const raw of cmds) {
        const cmd = Array.isArray(raw) ? raw : [];
        const op = cmd[0];
        if (op === 'fill') {
          ctx.fillStyle = String(cmd[1]);
          ctx.fillRect(0, 0, w, h);
        } else if (op === 'rect') {
          const [, color, x, y, rw, rh, strokeW] = cmd as [
            string,
            string,
            number,
            number,
            number,
            number,
            number,
          ];
          if (strokeW > 0) {
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeW;
            ctx.strokeRect(x, y, rw, rh);
          } else {
            ctx.fillStyle = color;
            ctx.fillRect(x, y, rw, rh);
          }
        } else if (op === 'circle') {
          const [, color, cx, cy, r, strokeW] = cmd as [
            string,
            string,
            number,
            number,
            number,
            number,
          ];
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(0, r), 0, Math.PI * 2);
          if (strokeW > 0) {
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeW;
            ctx.stroke();
          } else {
            ctx.fillStyle = color;
            ctx.fill();
          }
        } else if (op === 'line') {
          const [, color, x1, y1, x2, y2, lw] = cmd as [
            string,
            string,
            number,
            number,
            number,
            number,
            number,
          ];
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(1, lw);
          ctx.stroke();
        } else if (op === 'ellipse') {
          const [, color, x, y, rw, rh, strokeW] = cmd as [
            string,
            string,
            number,
            number,
            number,
            number,
            number,
          ];
          ctx.beginPath();
          ctx.ellipse(
            x + rw * 0.5,
            y + rh * 0.5,
            Math.max(0, rw * 0.5),
            Math.max(0, rh * 0.5),
            0,
            0,
            Math.PI * 2
          );
          if (strokeW > 0) {
            ctx.strokeStyle = color;
            ctx.lineWidth = strokeW;
            ctx.stroke();
          } else {
            ctx.fillStyle = color;
            ctx.fill();
          }
        } else if (op === 'text') {
          const [, txt, tx, ty, color, fontSize] = cmd as [
            string,
            string,
            number,
            number,
            string,
            number,
          ];
          ctx.fillStyle = color;
          ctx.font = `${fontSize}px "IBM Plex Mono", monospace`;
          ctx.textBaseline = 'top';
          ctx.fillText(txt, tx, ty);
        }
      }
    },
    []
  );

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(
      new URL('../workers/pythonRunner.worker.ts', import.meta.url),
      { type: 'module' }
    );

    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data;
      if (!msg) return;

      if (msg.type === 'clear_output') {
        setLogs([]);
      } else if (msg.type === 'status') {
        setStatusText(String(msg.text));
      } else if (msg.type === 'stdout') {
        setLogs((prev) => [
          ...prev,
          { kind: 'stdout', text: String(msg.text) },
        ]);
      } else if (msg.type === 'stderr') {
        setLogs((prev) => [
          ...prev,
          { kind: 'stderr', text: String(msg.text) },
        ]);
      } else if (msg.type === 'pygame_frame') {
        renderPygameFrame(msg.width, msg.height, msg.cmds);
      } else if (msg.type === 'need_input') {
        setPendingPrompt(String(msg.prompt ?? ''));
        setStatusText('Waiting for input...');
      } else if (msg.type === 'finished') {
        setPendingPrompt(null);
        setIsRunning(false);
        setStatusText(msg.ok ? 'Finished' : 'Error');
      }
    };

    workerRef.current = worker;
    return worker;
  }, [renderPygameFrame]);

  const handleRun = useCallback(() => {
    setPendingPrompt(null);
    setPromptReply('');
    setSubmitError(null);

    if (!code.trim()) {
      setLogs([{ kind: 'info', text: 'Write some code in the editor first.' }]);
      setStatusText('Ready');
      return;
    }

    if (isJsTrack) {
      const nextKey = jsRunKeyRef.current + 1;
      jsRunKeyRef.current = nextKey;
      setLogs([]);
      setJsHasDom(false);
      setIsRunning(true);
      setStatusText('Running...');
      setJsSrcDoc(buildJsSandboxDoc(code, nextKey, jsLightSurface));
      setJsRunKey(nextKey);
      return;
    }

    setLogs([]);
    setHasPygameCanvas(code.includes('pygame'));
    collectedInputsRef.current = [];
    runSeedRef.current = Math.floor(Math.random() * 100000);
    setIsRunning(true);
    setStatusText('Running...');

    const w = ensureWorker();
    w.postMessage({
      type: 'run',
      code,
      inputs: [],
      seed: runSeedRef.current,
    });
  }, [code, ensureWorker, isJsTrack, jsLightSurface]);

  const handleStop = () => {
    if (isJsTrack) {
      setJsSrcDoc(null);
      setIsRunning(false);
      setStatusText('Stopped');
      return;
    }
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setPendingPrompt(null);
    setIsRunning(false);
    setStatusText('Stopped');
    setLogs((prev) => [...prev, { kind: 'info', text: '[Execution stopped]' }]);
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingPrompt === null) return;
    const nextInputs = [...collectedInputsRef.current, promptReply];
    collectedInputsRef.current = nextInputs;
    setPromptReply('');
    setPendingPrompt(null);
    setStatusText('Running...');

    const w = ensureWorker();
    w.postMessage({
      type: 'run',
      code,
      inputs: nextInputs,
      seed: runSeedRef.current,
    });
  };

  const computeSuggestPosition = useCallback(
    (el: HTMLTextAreaElement, value: string, cursorPos: number) => {
      const style = window.getComputedStyle(el);
      const lineHeight = parseFloat(style.lineHeight) || 21.45;
      const paddingTop = parseFloat(style.paddingTop) || 14;
      const paddingLeft = parseFloat(style.paddingLeft) || 16;

      if (charWidthRef.current === null) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
          charWidthRef.current = ctx.measureText('M').width || 7.8;
        } else {
          charWidthRef.current = 7.8;
        }
      }

      const textBefore = value.slice(0, cursorPos);
      const lines = textBefore.split('\n');
      const row = lines.length - 1;
      const currentLine = lines[row] ?? '';
      const expandedCol = currentLine.replace(/\t/g, '    ').length;

      const gutterWidth = gutterRef.current?.offsetWidth ?? 48;
      const containerWidth = editorBodyRef.current?.clientWidth ?? 640;
      const containerHeight = editorBodyRef.current?.clientHeight ?? 320;
      const popupWidth = Math.min(376, containerWidth - 24);
      const estimatedPopupHeight = 248;

      const rawLeft =
        gutterWidth + paddingLeft + expandedCol * charWidthRef.current - el.scrollLeft;
      const left = Math.max(
        gutterWidth + 6,
        Math.min(rawLeft, containerWidth - popupWidth - 10)
      );

      const belowTop = paddingTop + (row + 1) * lineHeight - el.scrollTop + 2;
      const aboveTop =
        paddingTop + row * lineHeight - el.scrollTop - estimatedPopupHeight - 4;
      const top =
        belowTop + estimatedPopupHeight > containerHeight + 90 && aboveTop > 6
          ? aboveTop
          : Math.max(6, belowTop);

      return { top, left };
    },
    []
  );

  const refreshSuggestions = useCallback(
    (value: string, cursorPos: number, manualTrigger = false) => {
      const el = textareaRef.current;
      if (!el) {
        setSuggestState(null);
        return;
      }
      const query = getCodeSuggestions(
        value,
        cursorPos,
        editorLanguage,
        manualTrigger
      );
      if (!query) {
        setSuggestState(null);
        return;
      }
      const pos = computeSuggestPosition(el, value, cursorPos);
      setSuggestState({
        query,
        activeIdx: 0,
        top: pos.top,
        left: pos.left,
      });
    },
    [computeSuggestPosition, editorLanguage]
  );

  const applyProgrammaticEdit = useCallback(
    (
      el: HTMLTextAreaElement,
      next: { value: string; selectionStart: number; selectionEnd: number },
      recordHistory = true
    ) => {
      if (next.value === el.value) {
        pendingSelectionRef.current = null;
        el.setSelectionRange(next.selectionStart, next.selectionEnd);
        return;
      }

      if (recordHistory) {
        historyRef.current = pushEditorHistory(historyRef.current, next, {
          coalesce: false,
        });
      }

      pendingSelectionRef.current = {
        start: next.selectionStart,
        end: next.selectionEnd,
      };
      el.value = next.value;
      el.setSelectionRange(next.selectionStart, next.selectionEnd);
      setCode(next.value);
      if (submitError) setSubmitError(null);
      if (submitSuccess) setSubmitSuccess(null);
    },
    [submitError, submitSuccess]
  );

  const acceptSuggestion = useCallback(
    (chosen: CodeSuggestion) => {
      const el = textareaRef.current;
      if (!el || !suggestState) return;

      const applied = applyCodeSuggestion(
        el.value,
        suggestState.query,
        chosen
      );
      applyProgrammaticEdit(el, applied, true);
      setSuggestState(null);
      el.focus();
    },
    [applyProgrammaticEdit, suggestState]
  );

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const mod = e.ctrlKey || e.metaKey;
    const lowerKey = e.key.toLowerCase();

    if (mod && e.key === 'Enter') {
      e.preventDefault();
      setSuggestState(null);
      handleRun();
      return;
    }

    // Undo: Ctrl+Z / Cmd+Z
    if (mod && !e.shiftKey && !e.altKey && lowerKey === 'z') {
      e.preventDefault();
      setSuggestState(null);
      const undone = undoEditorHistory(historyRef.current);
      if (undone) {
        historyRef.current = undone.state;
        applyProgrammaticEdit(el, undone.snapshot, false);
      }
      return;
    }

    // Redo: Ctrl+Y / Cmd+Y / Ctrl+Shift+Z / Cmd+Shift+Z
    if (
      (mod && !e.shiftKey && !e.altKey && lowerKey === 'y') ||
      (mod && e.shiftKey && !e.altKey && lowerKey === 'z')
    ) {
      e.preventDefault();
      setSuggestState(null);
      const redone = redoEditorHistory(historyRef.current);
      if (redone) {
        historyRef.current = redone.state;
        applyProgrammaticEdit(el, redone.snapshot, false);
      }
      return;
    }

    // VS Code shortcut: Ctrl+Space manually triggers IntelliSense
    if (e.ctrlKey && !e.metaKey && !e.altKey && (e.key === ' ' || e.code === 'Space')) {
      e.preventDefault();
      refreshSuggestions(el.value, el.selectionStart, true);
      return;
    }

    // VS Code editing shortcuts: Ctrl+/, Alt+Up/Down, Shift+Alt+Up/Down, Ctrl+Shift+D, Ctrl+Shift+K, Ctrl+L, Ctrl+D
    const shortcutEdit = applyCodeEditorShortcut({
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
      value: el.value,
      selectionStart: el.selectionStart,
      selectionEnd: el.selectionEnd,
      commentPrefix: isJsTrack ? '//' : '#',
    });
    if (shortcutEdit) {
      e.preventDefault();
      setSuggestState(null);
      applyProgrammaticEdit(el, shortcutEdit, shortcutEdit.value !== el.value);
      return;
    }

    // Intercept navigation & acceptance keys while IntelliSense popup is open
    if (suggestState && suggestState.query.items.length > 0) {
      const count = suggestState.query.items.length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggestState((prev) =>
          prev ? { ...prev, activeIdx: (prev.activeIdx + 1) % count } : null
        );
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggestState((prev) =>
          prev
            ? { ...prev, activeIdx: (prev.activeIdx - 1 + count) % count }
            : null
        );
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        const chosen =
          suggestState.query.items[suggestState.activeIdx] ??
          suggestState.query.items[0];
        if (chosen) acceptSuggestion(chosen);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setSuggestState(null);
        return;
      }
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'Home' ||
        e.key === 'End'
      ) {
        setSuggestState(null);
      }
    }

    const edit = applyCodeEditorKeyDown({
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
      value: el.value,
      selectionStart: el.selectionStart,
      selectionEnd: el.selectionEnd,
      indentUnit,
    });

    if (edit) {
      e.preventDefault();
      const changed = edit.value !== el.value;
      applyProgrammaticEdit(el, edit, changed);
      if (changed && e.key === 'Backspace') {
        refreshSuggestions(edit.value, edit.selectionStart, false);
      } else {
        setSuggestState(null);
      }
    }
  };

  const handleEditorScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
    if (suggestState) {
      setSuggestState(null);
    }
  };

  const handleToggleJsSurface = () => {
    const next = !jsLightSurface;
    setJsLightSurface(next);
    jsIframeRef.current?.contentWindow?.postMessage(
      { __studyhub_theme: next ? 'light' : 'dark' },
      '*'
    );
  };

  const forwardCanvasKey = (e: React.KeyboardEvent, down: boolean) => {
    if (!workerRef.current || !isRunning) return;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)
    ) {
      e.preventDefault();
    }
    workerRef.current.postMessage({
      type: down ? 'pygame_keydown' : 'pygame_keyup',
      key: e.key.toLowerCase(),
    });
  };

  const handleCopyBrief = async () => {
    const sections = [
      `${track.title} — ${lesson.label}: ${lesson.topic}`,
      `Study Case: ${studyCase.title} (${studyCase.mode}, ${studyCase.duration})`,
      '',
    ];
    if (studyCase.quote) {
      sections.push(`${studyCase.quote.label}:`, studyCase.quote.text, '');
    }
    sections.push(studyCase.scenario, '');
    if (studyCase.notes) {
      sections.push(
        `${studyCase.notes.title}:`,
        ...studyCase.notes.items.map((item) => `- ${item}`),
        ''
      );
    }
    sections.push(...studyCase.tasks.map((t, i) => `${i + 1}. ${t}`));
    const text = sections.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 1800);
    } catch {
      // Ignore clipboard errors cleanly
    }
  };

  const handleSubmitSolution = async () => {
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!code.trim()) {
      setSubmitError('Write your code solution before submitting.');
      textareaRef.current?.focus();
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('student_submissions').insert({
      user_id: userId,
      timedoor_usn: timedoorUsn,
      student_name: studentName,
      track_id: track.id,
      track_title: track.title,
      lesson_id: lesson.id,
      lesson_label: `${lesson.label} — ${lesson.topic}`,
      case_id: studyCase.id,
      case_title: studyCase.partLabel
        ? `${studyCase.partLabel} — ${studyCase.title}`
        : studyCase.title,
      code_solution: code.trim(),
    });
    setSubmitting(false);

    if (error) {
      setSubmitError('Could not submit right now. Please try again.');
      return;
    }

    onSubmitted?.();
    setSubmitSuccess(
      'Solution submitted! +200 Coins awarded — waiting for Mr. Revan to review.'
    );
  };

  const lineCount = useMemo(
    () => Math.max(12, code.split('\n').length),
    [code]
  );

  const statusTone =
    statusText === 'Error'
      ? 'text-[#FCA5A5]'
      : statusText === 'Finished' || statusText === 'Live Preview'
        ? 'text-[#86EFAC]'
        : statusText === 'Waiting for input...' || statusText === 'Running...'
          ? 'text-[#FDE047]'
          : 'text-white/55';

  return (
    <div className="min-h-screen w-full bg-[#EDE4D3] text-[#2E231E] paper-grain selection:bg-[#F2A4B2]/45">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-12 lg:px-14 pb-20 sm:pb-28">
        {/* Top Editorial Navigation Strip */}
        <header className="flex items-center justify-between gap-4 pt-7 pb-5 border-b border-[#2E231E]/14 font-retro text-[11.5px] tracking-[0.04em] text-[#2E231E]/65">
          <button
            type="button"
            onClick={onBackToLesson}
            className="hover:text-[#1E1612] cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            ← Back to {lesson.label}
          </button>

          <nav
            aria-label="Study cases in this lesson"
            className="flex items-center gap-4 sm:gap-5 overflow-x-auto"
          >
            <span className="hidden md:inline text-[#2E231E]/48 whitespace-nowrap shrink-0">
              {track.title} · {lesson.label}
            </span>
            {lesson.cases.map((c, idx) => {
              const active = idx === caseIndex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCase(idx)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'text-[#1E1612] font-semibold underline decoration-2 underline-offset-4'
                      : 'text-[#2E231E]/55 hover:text-[#1E1612]'
                  }`}
                >
                  Case 0{idx + 1}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="pt-10 sm:pt-12">
          {/* 1. TOP SECTION: STUDY CASE BRIEF */}
          <section
            aria-labelledby="study-case-title"
            className="pb-10 sm:pb-12 border-b border-[#2E231E]/16"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 font-retro text-[12px] text-[#2E231E]/55 mb-3.5">
              <span className="tabular-nums">
                {studyCase.partLabel ? `${studyCase.partLabel} · ` : ''}Study
                Case 0{caseIndex + 1} of 0{totalCases} · {studyCase.mode} ·{' '}
                {studyCase.duration}
              </span>
              <button
                type="button"
                onClick={handleCopyBrief}
                className="underline underline-offset-4 hover:text-[#1E1612] cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedBrief ? 'Copied brief' : 'Copy brief'}
              </button>
            </div>

            <h1
              id="study-case-title"
              className="font-poster font-black text-[34px] sm:text-[48px] leading-[1.02] tracking-[-0.025em] text-[#1E1612] text-balance max-w-[24ch]"
            >
              {studyCase.title}
            </h1>

            <div className="mt-8 sm:mt-9 grid grid-cols-1 lg:grid-cols-[1.12fr_1fr] gap-8 lg:gap-14 font-reading text-[15.5px] sm:text-[16px] leading-[1.82] text-[#2E231E]/88">
              <div className="space-y-6">
                {studyCase.quote && (
                  <div className="rounded-[10px] border border-[#2E231E]/16 bg-[#F6F1E6]/90 px-5 py-5 sm:px-6 sm:py-5">
                    <div className="font-retro text-[11px] tracking-[0.06em] text-[#2E231E]/50 mb-2">
                      {studyCase.quote.label}
                    </div>
                    <p className="text-[15px] sm:text-[15.5px] leading-[1.8] text-[#1E1612]/92">
                      <RichEditorialText text={studyCase.quote.text} />
                    </p>
                  </div>
                )}

                <p className="max-w-[68ch] text-[#2E231E]/88">
                  <RichEditorialText text={studyCase.scenario} />
                </p>

                {studyCase.notes && (
                  <div className="pt-2">
                    <div className="font-retro text-[11px] tracking-[0.06em] text-[#2E231E]/52 font-medium mb-3">
                      {studyCase.notes.title}
                    </div>
                    <ul className="space-y-2.5 list-none p-0 m-0 text-[15px] leading-[1.72] text-[#2E231E]/88">
                      {studyCase.notes.items.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="font-retro text-[#2E231E]/45 shrink-0 mt-[2px]">
                            —
                          </span>
                          <span>
                            <RichEditorialText text={item} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="lg:pt-1">
                <div className="font-retro text-[11px] tracking-[0.06em] text-[#2E231E]/50 mb-3.5">
                  Requirements
                </div>
                <ol className="space-y-4 list-none p-0 m-0">
                  {studyCase.tasks.map((task, idx) => (
                    <li key={idx} className="flex items-start gap-3.5">
                      <span className="font-retro text-[12px] text-[#2E231E]/48 font-medium tabular-nums shrink-0 mt-[5px]">
                        0{idx + 1}.
                      </span>
                      <span>
                        <RichEditorialText text={task} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </section>

          {/* 2. MIDDLE SECTION: CODE EDITOR (TERMINAL) */}
          <section aria-label="Code editor" className="mt-9 sm:mt-10">
            <div className="rounded-[8px] border border-[#2E231E]/35 bg-[#151820] text-[#E8ECF2] shadow-[0_14px_34px_rgba(46,35,30,0.14)]">
              {/* Editor Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#1C202B] border-b border-white/10 rounded-t-[7px]">
                <div className="flex items-center gap-3 min-w-0 font-retro text-xs">
                  <span className="text-white font-semibold truncate">
                    {studyCase.folderName}.{fileExt}
                  </span>
                  <span className="hidden sm:inline text-white/40 whitespace-nowrap">
                    Auto-close · Ctrl+Space suggest · Ctrl+Enter run
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (code.length > 0) {
                        historyRef.current = pushEditorHistory(
                          historyRef.current,
                          { value: '', selectionStart: 0, selectionEnd: 0 },
                          { coalesce: false }
                        );
                      }
                      setCode('');
                      setSuggestState(null);
                      setSubmitError(null);
                      setSubmitSuccess(null);
                      textareaRef.current?.focus();
                    }}
                    className="px-3 py-1.5 rounded-[5px] border border-white/15 bg-white/[0.05] hover:bg-white/[0.11] text-white/80 font-retro text-xs cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    Clear
                  </button>

                  {isRunning && (
                    <button
                      type="button"
                      onClick={handleStop}
                      className="px-3 py-1.5 rounded-[5px] border border-red-400/40 bg-red-500/20 hover:bg-red-500/30 text-red-200 font-retro text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                    >
                      Stop
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRun}
                    className="px-4 py-1.5 rounded-[5px] bg-[#FFE81F] hover:bg-[#FFF05A] active:translate-y-[0.5px] text-[#151820] font-retro text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    ▶ Run Code
                  </button>
                </div>
              </div>

              {/* Line-Numbered Monospace Code Input with VS Code-style Method Suggestions */}
              <div
                ref={editorBodyRef}
                className="relative flex h-[290px] sm:h-[340px] rounded-b-[7px]"
              >
                <div
                  ref={gutterRef}
                  aria-hidden="true"
                  className="w-11 sm:w-12 shrink-0 py-3.5 pr-2.5 text-right font-retro text-[12.5px] leading-[1.65] text-white/30 bg-[#12151C] border-r border-white/[0.07] rounded-bl-[7px] select-none overflow-hidden tabular-nums"
                >
                  {Array.from({ length: lineCount }, (_, idx) => (
                    <div key={idx}>{idx + 1}</div>
                  ))}
                </div>

                <textarea
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => {
                    pendingSelectionRef.current = null;
                    const nextVal = e.target.value;
                    historyRef.current = pushEditorHistory(
                      historyRef.current,
                      {
                        value: nextVal,
                        selectionStart: e.target.selectionStart,
                        selectionEnd: e.target.selectionEnd,
                      },
                      { coalesce: true }
                    );
                    setCode(nextVal);
                    if (submitError) setSubmitError(null);
                    if (submitSuccess) setSubmitSuccess(null);
                    refreshSuggestions(nextVal, e.target.selectionStart, false);
                  }}
                  onKeyDown={handleEditorKeyDown}
                  onScroll={handleEditorScroll}
                  onClick={() => setSuggestState(null)}
                  onBlur={() => setSuggestState(null)}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-gramm="false"
                  data-gramm_editor="false"
                  data-enable-grammarly="false"
                  aria-label="Study case code editor"
                  placeholder={
                    isJsTrack
                      ? `// Write your JavaScript solution for ${studyCase.title}...\nconsole.log("Hello, Study Hub!");`
                      : `# Write your Python solution for ${studyCase.title}...\nprint("Hello, Study Hub!")`
                  }
                  className="flex-1 w-full h-full resize-none bg-transparent text-[#F1F5F9] placeholder:text-white/25 font-retro text-[13px] leading-[1.65] px-4 py-3.5 rounded-br-[7px] focus:outline-none overflow-y-auto whitespace-pre"
                />

                {suggestState && (
                  <EditorSuggestPopup
                    items={suggestState.query.items}
                    activeIndex={suggestState.activeIdx}
                    top={suggestState.top}
                    left={suggestState.left}
                    onSelect={acceptSuggestion}
                    onHoverIndex={(idx) =>
                      setSuggestState((prev) =>
                        prev ? { ...prev, activeIdx: idx } : null
                      )
                    }
                  />
                )}
              </div>
            </div>
          </section>

          {/* 3. BELOW THE EDITOR: OUTPUT TERMINAL */}
          <section aria-label="Program output" className="mt-5 sm:mt-6">
            <div className="rounded-[8px] border border-[#2E231E]/35 bg-[#11131A] text-[#E6E9EF] overflow-hidden">
              {/* Output Header Bar */}
              <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#1A1E28] border-b border-white/10 font-retro text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-white/90 font-semibold">Output</span>
                  <span className="text-white/25" aria-hidden="true">
                    ·
                  </span>
                  <span className={statusTone}>{statusText}</span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {isJsTrack && jsHasDom && (
                    <button
                      type="button"
                      onClick={handleToggleJsSurface}
                      className="text-white/65 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                    >
                      {jsLightSurface ? 'Dark Preview' : 'Light Preview'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setLogs([]);
                      setStatusText('Ready');
                      if (isJsTrack) {
                        setJsSrcDoc(null);
                        setJsHasDom(false);
                      }
                    }}
                    className="text-white/60 hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                  >
                    Clear output
                  </button>
                </div>
              </div>

              {/* Pygame Canvas Preview (when python-gamedev uses pygame) */}
              {!isJsTrack && hasPygameCanvas && (
                <div className="p-3 border-b border-white/10 bg-[#0B0D12] flex justify-center">
                  <canvas
                    ref={pgCanvasRef}
                    tabIndex={0}
                    onKeyDown={(e) => forwardCanvasKey(e, true)}
                    onKeyUp={(e) => forwardCanvasKey(e, false)}
                    className="max-w-full max-h-[280px] rounded-[4px] border border-white/15 bg-black focus:outline-none focus:ring-2 focus:ring-[#FFE81F]/70"
                  />
                </div>
              )}

              {/* Sandboxed JS Live DOM Preview (hidden when script only uses console.log) */}
              {isJsTrack && jsSrcDoc && (
                <div
                  className={
                    jsHasDom
                      ? 'border-b border-white/10 bg-[#0E1016]'
                      : 'sr-only pointer-events-none w-0 h-0 overflow-hidden absolute'
                  }
                >
                  <iframe
                    key={jsRunKey}
                    ref={jsIframeRef}
                    title="JavaScript Output Preview"
                    sandbox="allow-scripts"
                    srcDoc={jsSrcDoc}
                    className="w-full h-[220px] border-0 block bg-transparent"
                  />
                </div>
              )}

              {/* Console Output Lines & Interactive Python input() Prompt */}
              <div
                data-lenis-prevent
                className="min-h-[150px] max-h-[300px] overflow-y-auto px-4 py-3.5 font-retro text-[12.5px] leading-[1.65]"
              >
                {logs.length === 0 && pendingPrompt === null ? (
                  <p className="text-white/35">
                    Press Run Code (or Ctrl+Enter) to see your program output
                    here.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {logs.map((entry, idx) => (
                      <pre
                        key={idx}
                        className={`m-0 whitespace-pre-wrap break-words font-retro ${
                          entry.kind === 'stderr'
                            ? 'text-[#FCA5A5]'
                            : entry.kind === 'warn'
                              ? 'text-[#FDE047]'
                              : entry.kind === 'info'
                                ? 'text-[#93C5FD]'
                                : 'text-[#E8ECF2]'
                        }`}
                      >
                        {entry.text}
                      </pre>
                    ))}
                  </div>
                )}

                {pendingPrompt !== null && (
                  <form
                    onSubmit={handleInputSubmit}
                    className="mt-3 pt-2.5 border-t border-white/10 flex items-center gap-2"
                  >
                    <label
                      htmlFor="terminal-stdin-input"
                      className="text-[#FDE047] shrink-0"
                    >
                      {pendingPrompt || 'Input:'}
                    </label>
                    <input
                      id="terminal-stdin-input"
                      ref={promptInputRef}
                      type="text"
                      value={promptReply}
                      onChange={(e) => setPromptReply(e.target.value)}
                      autoComplete="off"
                      placeholder="Type input and press Enter..."
                      className="flex-1 min-w-0 bg-[#1B1F2A] border border-white/20 rounded-[4px] px-2.5 py-1 text-white font-retro text-xs focus:outline-none focus:border-[#FFE81F]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-[4px] bg-[#FFE81F] text-[#151820] font-retro text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Send
                    </button>
                  </form>
                )}

                <div ref={outputEndRef} />
              </div>
            </div>
          </section>

          {/* 4. BOTTOM RIGHT BELOW THE OUTPUT: SUBMIT BUTTON & FEEDBACK */}
          <div className="mt-6 sm:mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-h-[24px] font-retro text-xs sm:text-[13px]">
              {submitError && (
                <p role="alert" className="text-[#991B1B] font-medium">
                  Notice: {submitError}
                </p>
              )}
              {submitSuccess && (
                <p role="status" className="text-[#166534] font-medium">
                  {submitSuccess}
                </p>
              )}
            </div>

            <div className="flex justify-end shrink-0">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitSolution()}
                className="px-6 py-3 rounded-[7px] bg-[#2E231E] hover:bg-[#1B1411] active:translate-y-[0.5px] disabled:opacity-55 text-[#EDE4D3] font-poster font-black uppercase tracking-[0.04em] text-sm cursor-pointer transition-colors whitespace-nowrap shrink-0 shadow-[0_6px_16px_rgba(46,35,30,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E231E]"
              >
                {submitting
                  ? 'Submitting...'
                  : submitSuccess
                    ? 'Submitted ✓'
                    : 'Submit Solution'}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
