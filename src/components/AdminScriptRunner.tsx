import { useCallback, useEffect, useRef, useState } from 'react';
import {
  formatShortStudyCaseLabel,
  type StudentSubmission,
} from '../lib/supabase';
import { buildJsSandboxDoc } from '../utils/jsSandbox';

interface AdminScriptRunnerProps {
  submission: StudentSubmission;
  accepting?: boolean;
  onAccept?: () => void;
  onReject?: (reason: string) => void;
  onBack: () => void;
  onClose: () => void;
}

interface ConsoleEntry {
  kind: 'stdout' | 'warn' | 'stderr' | 'info';
  text: string;
}

type JsViewMode = 'auto' | 'console' | 'split' | 'preview';

export function AdminScriptRunner({
  submission,
  accepting = false,
  onAccept,
  onReject,
  onBack,
  onClose,
}: AdminScriptRunnerProps) {
  const [code, setCode] = useState(submission.code_solution);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isRunning, setIsRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState(
    submission.rejection_reason ?? ''
  );

  // Interactive Python `input()` state
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [promptReply, setPromptReply] = useState('');
  const collectedInputsRef = useRef<string[]>([]);
  const runSeedRef = useRef<number>(42);

  // Pygame HTML5 Canvas state
  const [hasPygameCanvas, setHasPygameCanvas] = useState(false);
  const pgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pgLogicalSizeRef = useRef<[number, number]>([400, 300]);

  // JS Sandbox iframe run key, view modes & adjustable split sizes
  const [jsSrcDoc, setJsSrcDoc] = useState<string | null>(null);
  const [jsRunKey, setJsRunKey] = useState(0);
  const jsRunKeyRef = useRef(0);
  const jsIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [jsHasDom, setJsHasDom] = useState(false);
  const [jsViewMode, setJsViewMode] = useState<JsViewMode>('auto');
  const [jsLightSurface, setJsLightSurface] = useState(false);

  // Adjustable workspace & output split ratios
  const [editorWidthPct, setEditorWidthPct] = useState(48);
  const [outputMaximized, setOutputMaximized] = useState(false);
  const [previewHeightPct, setPreviewHeightPct] = useState(52);
  const [activeDrag, setActiveDrag] = useState<'cols' | 'rows' | null>(null);
  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const outputBodyRef = useRef<HTMLDivElement | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const outputEndRef = useRef<HTMLDivElement | null>(null);

  const isJsTrack = submission.track_id === 'js-dev';

  useEffect(() => {
    setCode(submission.code_solution);
    setLogs([]);
    setStatusText('Ready');
    setPendingPrompt(null);
    setHasPygameCanvas(false);
    setJsSrcDoc(null);
    setJsHasDom(false);
    setJsViewMode('auto');
    setRejectOpen(false);
    setRejectReason(submission.rejection_reason ?? '');
  }, [submission]);

  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ block: 'nearest' });
  }, [logs, pendingPrompt]);

  // Smooth pointer-drag resizing for Editor <-> Output (cols) and Preview <-> Console (rows)
  useEffect(() => {
    if (!activeDrag) return;

    const onPointerMove = (e: PointerEvent) => {
      if (activeDrag === 'cols' && workspaceRef.current) {
        const rect = workspaceRef.current.getBoundingClientRect();
        if (rect.width > 0) {
          const pct = ((e.clientX - rect.left) / rect.width) * 100;
          setEditorWidthPct(Math.min(76, Math.max(22, pct)));
        }
      } else if (activeDrag === 'rows' && outputBodyRef.current) {
        const rect = outputBodyRef.current.getBoundingClientRect();
        if (rect.height > 0) {
          const pct = ((e.clientY - rect.top) / rect.height) * 100;
          setPreviewHeightPct(Math.min(82, Math.max(20, pct)));
        }
      }
    };

    const onPointerUp = () => setActiveDrag(null);

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [activeDrag]);

  // Listen for console, DOM detection & completion messages from the sandboxed JS runner iframe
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
        setStatusText((prev) =>
          prev === 'Error' ? 'Error' : !msg.ok ? 'Error' : dom ? 'Live DOM' : 'Finished'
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

  // Draw incoming Pygame batch commands onto our CRT HTML5 Canvas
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
        setLogs((prev) => [...prev, { kind: 'stdout', text: String(msg.text) }]);
      } else if (msg.type === 'stderr') {
        setLogs((prev) => [...prev, { kind: 'stderr', text: String(msg.text) }]);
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

  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
        workerRef.current = null;
      }
    };
  }, []);

  const handleRun = () => {
    setPendingPrompt(null);
    setPromptReply('');

    if (isJsTrack) {
      const nextKey = jsRunKeyRef.current + 1;
      jsRunKeyRef.current = nextKey;
      setLogs([]);
      setJsHasDom(false);
      setStatusText('Running...');
      setJsSrcDoc(buildJsSandboxDoc(code, nextKey, jsLightSurface));
      setJsRunKey(nextKey);
      return;
    }

    setHasPygameCanvas(code.includes('pygame'));
    collectedInputsRef.current = [];
    runSeedRef.current = Math.floor(Math.random() * 100000);
    setIsRunning(true);

    const w = ensureWorker();
    w.postMessage({
      type: 'run',
      code,
      inputs: [],
      seed: runSeedRef.current,
    });
  };

  const handleToggleJsSurface = () => {
    const next = !jsLightSurface;
    setJsLightSurface(next);
    jsIframeRef.current?.contentWindow?.postMessage(
      { __studyhub_theme: next ? 'light' : 'dark' },
      '*'
    );
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextVal = code.slice(0, start) + '  ' + code.slice(end);
      setCode(nextVal);
      requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const handleStop = () => {
    if (isJsTrack) {
      setJsSrcDoc(null);
      setStatusText('Stopped');
      return;
    }

    // Terminate worker cleanly so even infinite `while True:` loops halt immediately!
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

    const w = ensureWorker();
    w.postMessage({
      type: 'run',
      code,
      inputs: nextInputs,
      seed: runSeedRef.current,
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors cleanly
    }
  };

  const forwardCanvasKey = (e: React.KeyboardEvent, down: boolean) => {
    if (!workerRef.current || !isRunning) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    workerRef.current.postMessage({ type: 'pg_key', key: e.key, down });
  };

  const forwardCanvasMouse = (
    e: React.MouseEvent<HTMLCanvasElement>,
    click: boolean
  ) => {
    if (!workerRef.current || !isRunning) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const [lw, lh] = pgLogicalSizeRef.current;
    const x = ((e.clientX - rect.left) / rect.width) * lw;
    const y = ((e.clientY - rect.top) / rect.height) * lh;
    workerRef.current.postMessage({ type: 'pg_mouse', x, y, click });
  };

  // Resolve effective JS output layout:
  // 'auto' hides the blank DOM box completely on pure console.log scripts, and opens 'split' automatically whenever HTML/DOM is rendered!
  const effectiveJsView: 'console' | 'split' | 'preview' =
    jsViewMode === 'auto'
      ? jsHasDom
        ? 'split'
        : 'console'
      : jsViewMode;

  const showJsPreview =
    isJsTrack &&
    Boolean(jsSrcDoc) &&
    (effectiveJsView === 'split' || effectiveJsView === 'preview');

  const showConsolePane =
    !isJsTrack || !jsSrcDoc || effectiveJsView !== 'preview';

  return (
    <div
      ref={workspaceRef}
      className={`flex flex-col w-full h-full ${
        activeDrag === 'cols'
          ? 'select-none cursor-col-resize'
          : activeDrag === 'rows'
            ? 'select-none cursor-row-resize'
            : ''
      }`}
    >
      {/* Top Runner Bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#202024] border-b border-white/10 shrink-0 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (isRunning) handleStop();
              onBack();
            }}
            className="px-2 py-0.5 rounded-[3px] bg-white/[0.06] hover:bg-white/[0.14] font-retro text-[11px] cursor-pointer shrink-0"
          >
            ←
          </button>
          <span className="font-retro text-xs font-semibold text-white truncate">
            @{submission.student_name} —{' '}
            {formatShortStudyCaseLabel(submission.lesson_label)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 font-retro text-[10.5px]">
          {submission.status === 'accepted' ||
          submission.review_status === 'accepted' ? (
            <span className="px-2 py-0.5 rounded-[2px] bg-[#22c55e]/20 text-[#4ade80] font-semibold">
              ✓ Accepted
            </span>
          ) : submission.review_status === 'rejected' ? (
            <span
              title={
                submission.rejection_reason
                  ? `Alasan: ${submission.rejection_reason}`
                  : 'Rejected'
              }
              className="px-2 py-0.5 rounded-[2px] bg-[#ef4444]/20 text-[#fca5a5] font-semibold"
            >
              ✕ Rejected
            </span>
          ) : (
            <>
              {onAccept && (
                <button
                  type="button"
                  disabled={accepting}
                  onClick={onAccept}
                  className="px-2 py-0.5 rounded-[2px] bg-[#ffca1a] hover:bg-[#ffe066] text-[#111115] font-semibold cursor-pointer"
                >
                  {accepting ? '...' : '✓ Accept'}
                </button>
              )}
              {onReject && (
                <button
                  type="button"
                  onClick={() => setRejectOpen((v) => !v)}
                  className={`px-2 py-0.5 rounded-[2px] font-semibold cursor-pointer transition-colors ${
                    rejectOpen
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-white/[0.08] hover:bg-[#ef4444]/25 text-white/75 hover:text-[#fca5a5]'
                  }`}
                >
                  ✕ Reject
                </button>
              )}
            </>
          )}

          {isRunning ? (
            <button
              type="button"
              onClick={handleStop}
              className="px-2.5 py-0.5 rounded-[2px] bg-[#d93829] hover:bg-[#c02d20] text-white font-semibold cursor-pointer"
            >
              ■ Stop
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRun}
              className="px-2.5 py-0.5 rounded-[2px] bg-[#2fb354] hover:bg-[#38c760] text-[#09180d] font-semibold cursor-pointer"
            >
              ▶ Run
            </button>
          )}

          {code !== submission.code_solution && (
            <button
              type="button"
              onClick={() => setCode(submission.code_solution)}
              className="px-2 py-0.5 rounded-[2px] bg-white/10 hover:bg-white/20 text-white/80 cursor-pointer"
            >
              Reset
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyCode}
            className="px-2 py-0.5 rounded-[2px] bg-white/10 hover:bg-white/20 text-[#ffe81f] cursor-pointer"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (isRunning) handleStop();
              onClose();
            }}
            className="w-6 h-6 rounded-[3px] hover:bg-[#c42b1c] flex items-center justify-center text-white/75 hover:text-white text-xs cursor-pointer"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Minimal Single-Line Reject Reason Bar inside Script Runner */}
      {rejectOpen &&
        onReject &&
        submission.status !== 'accepted' &&
        submission.review_status !== 'accepted' &&
        submission.review_status !== 'rejected' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const clean = rejectReason.trim();
              if (!clean) return;
              onReject(clean);
              setRejectOpen(false);
            }}
            className="px-3 sm:px-4 py-1.5 bg-[#1b191d] border-b border-white/10 shrink-0 flex items-center gap-1.5"
          >
            <input
              type="text"
              autoFocus
              maxLength={1000}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.stopPropagation();
                  setRejectOpen(false);
                }
              }}
              placeholder={`Alasan ke inbox @${submission.student_name}...`}
              className="flex-1 px-2.5 py-1 rounded-[2px] bg-[#111216] border border-white/15 focus:border-[#ef4444]/70 font-sans text-xs text-white placeholder:text-white/35 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!rejectReason.trim()}
              className="px-2.5 py-1 rounded-[2px] bg-[#ef4444] hover:bg-[#f87171] disabled:opacity-40 text-white font-retro text-[10px] font-semibold cursor-pointer shrink-0"
            >
              Send
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="px-1.5 py-1 rounded-[2px] bg-white/[0.07] hover:bg-white/[0.15] text-white/65 font-retro text-[10px] cursor-pointer shrink-0"
            >
              ✕
            </button>
          </form>
        )}

      {/* Adjustable Split Workspace: Editable Code (Left) + Draggable Handle + Refined Output Window (Right) */}
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
        {/* Left: Code Editor (collapsible when Output is maximized) */}
        {!outputMaximized && (
          <div
            style={{
              flexBasis: `${editorWidthPct}%`,
            }}
            className="flex flex-col min-h-[130px] sm:min-h-0 sm:shrink-0 sm:grow-0 bg-[#13151b] border-b sm:border-b-0 border-white/10"
          >
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#181a22] border-b border-white/[0.07] font-retro text-[10px] text-white/50 shrink-0">
              <span className="truncate">{submission.track_title}</span>
              <span className="shrink-0">USN {submission.timedoor_usn}</span>
            </div>

            <textarea
              data-lenis-prevent
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              className="flex-1 w-full resize-none bg-transparent p-2.5 sm:p-3 font-retro text-[11px] sm:text-xs leading-relaxed text-[#e8eef7] focus:outline-none"
            />
          </div>
        )}

        {/* Draggable Vertical Divider (Editor <-> Output) */}
        {!outputMaximized && (
          <div
            role="separator"
            aria-orientation="vertical"
            title="Drag to resize output width (double-click to reset)"
            onPointerDown={(e) => {
              e.preventDefault();
              setActiveDrag('cols');
            }}
            onDoubleClick={() => setEditorWidthPct(48)}
            className="hidden sm:flex w-1.5 shrink-0 bg-[#181a22] hover:bg-[#ffe81f]/35 active:bg-[#ffe81f]/60 border-x border-white/[0.08] cursor-col-resize items-center justify-center transition-colors group"
          >
            <span className="w-[2px] h-6 rounded-full bg-white/20 group-hover:bg-[#ffe81f]" />
          </div>
        )}

        {/* Right: Output Window (Smart JS Console / Resizable DOM Split + Python/Pygame Output) */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#0d0f14]">
          {/* Refined Output Toolbar */}
          <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1 bg-[#181a22] border-b border-white/[0.07] font-retro text-[10px] shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-white/60 font-medium">Output</span>

              {/* JS View Mode Switcher (Console | Split | Preview) */}
              {isJsTrack && jsSrcDoc && (
                <div className="flex items-center rounded-[3px] bg-black/35 p-[1px] border border-white/10 ml-1">
                  {(
                    [
                      { id: 'console', label: 'Console' },
                      { id: 'split', label: 'Split' },
                      { id: 'preview', label: 'DOM' },
                    ] as const
                  ).map((tab) => {
                    const active = effectiveJsView === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setJsViewMode(tab.id)}
                        className={`px-1.5 py-[1px] rounded-[2px] text-[9.5px] cursor-pointer transition-colors ${
                          active
                            ? 'bg-white/18 text-white font-semibold'
                            : 'text-white/45 hover:text-white/80'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Light / Dark Canvas Toggle when DOM Preview is visible */}
              {showJsPreview && (
                <button
                  type="button"
                  onClick={handleToggleJsSurface}
                  title={
                    jsLightSurface
                      ? 'Switch DOM preview to dark surface'
                      : 'Switch DOM preview to light paper surface'
                  }
                  className="px-1.5 py-[1px] rounded-[2px] bg-white/[0.07] hover:bg-white/15 text-white/75 cursor-pointer text-[9.5px]"
                >
                  {jsLightSurface ? '☀ Light' : '☾ Dark'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {logs.length > 0 && showConsolePane && (
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="text-white/40 hover:text-white/80 cursor-pointer text-[9.5px]"
                >
                  Clear
                </button>
              )}

              <span
                className={
                  statusText === 'Error'
                    ? 'text-[#ff6b6b] font-semibold'
                    : statusText === 'Finished' || statusText === 'Live DOM'
                      ? 'text-[#4ade80]'
                      : 'text-[#ffe81f]'
                }
              >
                {statusText}
              </span>

              <button
                type="button"
                onClick={() => setOutputMaximized((m) => !m)}
                title={
                  outputMaximized
                    ? 'Restore split view'
                    : 'Expand output window'
                }
                className="px-1.5 py-[1px] rounded-[2px] bg-white/[0.07] hover:bg-white/16 text-white/75 hover:text-white cursor-pointer text-[10px]"
              >
                {outputMaximized ? '⤡ Split' : '⤢'}
              </button>
            </div>
          </div>

          {/* Output Body */}
          <div
            ref={outputBodyRef}
            className="relative flex-1 min-h-0 flex flex-col"
          >
            {/* Sandboxed JS / DOM Preview (mounted while active so timers stay alive; hidden cleanly in Console-only mode!) */}
            {isJsTrack && jsSrcDoc && (
              <div
                style={
                  showJsPreview
                    ? effectiveJsView === 'preview'
                      ? { flex: '1 1 0%' }
                      : { height: `${previewHeightPct}%` }
                    : undefined
                }
                className={
                  showJsPreview
                    ? 'w-full min-h-[72px] shrink-0 flex flex-col overflow-hidden bg-[#12151c]'
                    : 'sr-only pointer-events-none w-0 h-0 overflow-hidden absolute'
                }
              >
                <iframe
                  ref={jsIframeRef}
                  key={jsRunKey}
                  sandbox="allow-scripts"
                  srcDoc={jsSrcDoc}
                  title="JS Runner Sandbox"
                  className={`w-full flex-1 border-0 ${
                    jsLightSurface ? 'bg-white' : 'bg-[#12151c]'
                  } ${activeDrag ? 'pointer-events-none' : ''}`}
                />
              </div>
            )}

            {/* Draggable Horizontal Divider (DOM Preview <-> Console) in Split mode */}
            {showJsPreview && effectiveJsView === 'split' && (
              <div
                role="separator"
                aria-orientation="horizontal"
                title="Drag to resize DOM preview vs Console (double-click to reset)"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setActiveDrag('rows');
                }}
                onDoubleClick={() => setPreviewHeightPct(52)}
                className="h-1.5 shrink-0 bg-[#181a22] hover:bg-[#ffe81f]/35 active:bg-[#ffe81f]/60 border-y border-white/[0.09] cursor-row-resize flex items-center justify-center transition-colors group"
              >
                <span className="w-7 h-[2px] rounded-full bg-white/20 group-hover:bg-[#ffe81f]" />
              </div>
            )}

            {/* Console Output + Pygame Canvas + Interactive Python input() */}
            {showConsolePane && (
              <div
                data-lenis-prevent
                className="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3 flex flex-col gap-2 font-retro text-[11px]"
              >
                {/* Pygame Live Canvas (shown automatically when script uses pygame) */}
                {!isJsTrack && hasPygameCanvas && (
                  <div className="flex flex-col items-center gap-1">
                    <canvas
                      ref={pgCanvasRef}
                      tabIndex={0}
                      onKeyDown={(e) => forwardCanvasKey(e, true)}
                      onKeyUp={(e) => forwardCanvasKey(e, false)}
                      onMouseMove={(e) => forwardCanvasMouse(e, false)}
                      onMouseDown={(e) => {
                        e.currentTarget.focus();
                        forwardCanvasMouse(e, true);
                      }}
                      className="w-full max-h-[190px] object-contain bg-black rounded-[2px] border border-white/20 focus:border-[#ffe81f] focus:outline-none cursor-crosshair"
                    />
                    <span className="text-[9.5px] text-white/40">
                      Click canvas to send keyboard / mouse input
                    </span>
                  </div>
                )}

                {/* Console Output Lines */}
                {logs.length === 0 &&
                !pendingPrompt &&
                !isRunning &&
                !jsSrcDoc ? (
                  <div className="text-white/35 text-[11px] m-auto text-center py-6">
                    Click ▶ Run (or Ctrl+Enter) to execute this submission
                  </div>
                ) : logs.length === 0 && isJsTrack && jsSrcDoc ? (
                  <div className="text-white/30 text-[10.5px] py-1 select-none">
                    {jsHasDom
                      ? '› No console output yet (interact with DOM above)'
                      : '› Script finished with no console output'}
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.05] whitespace-pre-wrap break-words leading-relaxed">
                    {logs.map((entry, idx) => (
                      <div
                        key={idx}
                        className={`py-1 first:pt-0 flex items-start gap-1.5 ${
                          entry.kind === 'stderr'
                            ? 'text-[#ff6b6b]'
                            : entry.kind === 'warn'
                              ? 'text-[#fcd34d]'
                              : entry.kind === 'info'
                                ? 'text-[#93c5fd]'
                                : 'text-[#d9f99d]'
                        }`}
                      >
                        <span className="opacity-45 select-none shrink-0">
                          {entry.kind === 'stderr'
                            ? '✕'
                            : entry.kind === 'warn'
                              ? '!'
                              : '›'}
                        </span>
                        <span className="min-w-0 flex-1">{entry.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline Interactive Python `input()` Prompt */}
                {pendingPrompt !== null && (
                  <form
                    onSubmit={handleInputSubmit}
                    className="flex items-center gap-1.5 pt-1 border-t border-white/10"
                  >
                    {pendingPrompt && (
                      <span className="text-[#ffe81f] shrink-0">
                        {pendingPrompt}
                      </span>
                    )}
                    <input
                      type="text"
                      autoFocus
                      value={promptReply}
                      onChange={(e) => setPromptReply(e.target.value)}
                      placeholder="type input & Enter..."
                      className="flex-1 min-w-0 px-2 py-0.5 rounded-[2px] bg-white/10 border border-[#ffe81f]/60 text-white text-[11px] focus:outline-none"
                    />
                  </form>
                )}

                <div ref={outputEndRef} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
