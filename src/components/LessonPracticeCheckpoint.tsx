import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { LessonPracticeBlock } from '../data/studyCases';
import { applyCodeEditorKeyDown } from '../utils/codeEditorHelpers';
import {
  executePythonCheckpoint,
  validatePracticeSubmission,
} from '../utils/lessonCheckpointRunner';
import { RichEditorialText } from './RichEditorialText';

interface LessonPracticeCheckpointProps {
  block: LessonPracticeBlock;
  isCompleted: boolean;
  onCompleted: (checkpointId: string) => void;
}

type ConfettiGlyph = 'starburst' | 'sparkle' | 'code' | 'check' | 'pennant' | 'ring';

interface ConfettiPiece {
  id: number;
  glyph: ConfettiGlyph;
  color: string;
  originX: number; // % across terminal width
  dx: number;      // px horizontal travel
  peakY: number;   // px upward arc
  endY: number;    // px final settle offset
  rotStart: number;
  rotEnd: number;
  size: number;
  delay: number;
  duration: number;
}

const CONFETTI_PALETTE = [
  '#FFE81F', // CRT yellow
  '#F2A4B2', // editorial dusty pink starburst
  '#4ADE80', // mint emerald
  '#38BDF8', // sky cyan
  '#C4A7E7', // lavender syntax
  '#F6C177', // warm amber string
];

const CONFETTI_GLYPHS: ConfettiGlyph[] = [
  'starburst',
  'sparkle',
  'code',
  'check',
  'pennant',
  'ring',
];

function createConfettiPieces(): ConfettiPiece[] {
  const count = 20;
  return Array.from({ length: count }, (_, idx) => {
    const spread = idx / (count - 1); // 0 .. 1 across terminal
    const originX = 12 + spread * 76;
    const angleBias = (spread - 0.5) * 2; // -1 .. +1
    const jitter = ((idx * 37) % 19) - 9;
    return {
      id: idx,
      glyph: CONFETTI_GLYPHS[idx % CONFETTI_GLYPHS.length],
      color: CONFETTI_PALETTE[idx % CONFETTI_PALETTE.length],
      originX,
      dx: angleBias * 74 + jitter * 3.2,
      peakY: -46 - ((idx * 29) % 54),
      endY: 36 + ((idx * 23) % 52),
      rotStart: (idx % 2 === 0 ? -1 : 1) * (12 + (idx * 17) % 30),
      rotEnd: (idx % 2 === 0 ? 1 : -1) * (95 + (idx * 41) % 140),
      size: 14 + (idx % 3) * 3,
      delay: (idx % 5) * 0.028,
      duration: 1.05 + (idx % 4) * 0.1,
    };
  });
}

const STATIC_CONFETTI_PIECES = createConfettiPieces();

function ConfettiIconSvg({
  glyph,
  color,
  size,
}: {
  glyph: ConfettiGlyph;
  color: string;
  size: number;
}) {
  if (glyph === 'starburst') {
    return (
      <svg width={size + 3} height={size + 3} viewBox="0 0 24 24" fill="none">
        <polygon
          points="12,1 14.4,8.2 21.5,5 16.8,11.2 23,14 15.8,15.4 18.5,22.2 12.4,17.5 8.5,23 8.8,15.6 1.5,16.5 7.4,11.6 3,5.5 9.8,8.6"
          fill={color}
          stroke="#11131A"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (glyph === 'sparkle') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <path
          d="M12 1.5C12.9 8.6 15.4 11.1 22.5 12C15.4 12.9 12.9 15.4 12 22.5C11.1 15.4 8.6 12.9 1.5 12C8.6 11.1 11.1 8.6 12 1.5Z"
          fill={color}
          stroke="#11131A"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (glyph === 'code') {
    return (
      <span
        style={{ backgroundColor: color }}
        className="inline-flex items-center justify-center px-1.5 py-[1px] rounded-[4px] border border-[#11131A] font-retro text-[9.5px] font-bold leading-none text-[#11131A] shadow-xs"
      >
        &lt;/&gt;
      </span>
    );
  }
  if (glyph === 'check') {
    return (
      <span
        style={{ backgroundColor: color }}
        className="inline-flex items-center justify-center w-4 h-4 rounded-full border border-[#11131A] font-retro text-[10px] font-bold leading-none text-[#11131A]"
      >
        ✓
      </span>
    );
  }
  if (glyph === 'ring') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <circle
          cx="10"
          cy="10"
          r="6.5"
          stroke={color}
          strokeWidth="3.2"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <polygon
        points="3,16 10,3 17,15"
        fill={color}
        stroke="#11131A"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Celebratory icon confetti bursting across the terminal surface */
function TerminalIconConfetti({ burstKey }: { burstKey: number }) {
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 overflow-visible select-none"
    >
      {STATIC_CONFETTI_PIECES.map((p) => (
        <motion.div
          key={p.id}
          initial={{
            opacity: 0,
            x: 0,
            y: 12,
            scale: 0.25,
            rotate: p.rotStart,
          }}
          animate={{
            opacity: [0, 1, 1, 0],
            x: [0, p.dx * 0.68, p.dx],
            y: [12, p.peakY, p.endY],
            scale: [0.25, 1.16, 0.96, 0.55],
            rotate: [p.rotStart, p.rotEnd * 0.55, p.rotEnd],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            times: [0, 0.36, 0.75, 1],
            ease: ['easeOut', 'easeIn', 'easeOut'],
          }}
          style={{
            left: `${p.originX}%`,
            top: '26%',
          }}
          className="absolute gpu-layer"
        >
          <ConfettiIconSvg glyph={p.glyph} color={p.color} size={p.size} />
        </motion.div>
      ))}
    </div>
  );
}

function getPracticeCodeStorageKey(id: string): string {
  return `studyhub_practice_draft_${id}`;
}

export function LessonPracticeCheckpoint({
  block,
  isCompleted,
  onCompleted,
}: LessonPracticeCheckpointProps) {
  const initialDefault = block.starterCode ?? '';
  const [code, setCode] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(
        getPracticeCodeStorageKey(block.id)
      );
      return saved !== null ? saved : initialDefault;
    } catch {
      return initialDefault;
    }
  });

  const [isRunning, setIsRunning] = useState(false);
  const [stdout, setStdout] = useState<string>('');
  const [stderr, setStderr] = useState<string>('');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [promptReply, setPromptReply] = useState<string>('');
  const collectedInputsRef = useRef<string[]>([]);
  const runSeedRef = useRef<number>(42);

  const [feedback, setFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);
  const [confettiBurstKey, setConfettiBurstKey] = useState<number>(0);
  const [confettiActive, setConfettiActive] = useState(false);
  const [errorShakeKey, setErrorShakeKey] = useState<number>(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const promptInputRef = useRef<HTMLInputElement | null>(null);
  const confettiTimerRef = useRef<number | undefined>(undefined);
  const pendingSelectionRef = useRef<{ start: number; end: number } | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (confettiTimerRef.current !== undefined) {
        window.clearTimeout(confettiTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (pendingPrompt !== null) {
      promptInputRef.current?.focus();
    }
  }, [pendingPrompt]);

  useLayoutEffect(() => {
    const sel = pendingSelectionRef.current;
    if (sel && textareaRef.current) {
      pendingSelectionRef.current = null;
      textareaRef.current.setSelectionRange(sel.start, sel.end);
    }
  }, [code]);

  useEffect(() => {
    try {
      window.localStorage.setItem(getPracticeCodeStorageKey(block.id), code);
    } catch {
      // Ignore storage quota errors
    }
  }, [block.id, code]);

  const executeWithInputs = async (inputsToUse: string[], seedToUse: number) => {
    setIsRunning(true);
    setFeedback(null);

    const execRes = await executePythonCheckpoint(code, inputsToUse, seedToUse);
    setStdout(execRes.stdout);
    setStderr(execRes.stderr);

    if (execRes.needInput && block.check.allowInput) {
      setIsRunning(false);
      setPendingPrompt(execRes.needInputPrompt ?? '');
      return;
    }

    setPendingPrompt(null);
    const outcome = validatePracticeSubmission(
      code,
      execRes,
      block.check,
      block.language,
      block.successMessage
    );

    setIsRunning(false);
    setFeedback({
      passed: outcome.passed,
      message: outcome.feedback,
    });

    if (outcome.passed) {
      setConfettiBurstKey((k) => k + 1);
      setConfettiActive(true);
      if (confettiTimerRef.current !== undefined) {
        window.clearTimeout(confettiTimerRef.current);
      }
      confettiTimerRef.current = window.setTimeout(() => {
        setConfettiActive(false);
      }, 1550);
      onCompleted(block.id);
    } else {
      setErrorShakeKey((k) => k + 1);
    }
  };

  const handleRunAndCheck = async () => {
    if (isRunning) return;
    setPendingPrompt(null);
    setPromptReply('');
    collectedInputsRef.current = [];
    runSeedRef.current = Math.floor(Math.random() * 100000);
    await executeWithInputs([], runSeedRef.current);
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingPrompt === null || isRunning) return;
    const nextInputs = [...collectedInputsRef.current, promptReply];
    collectedInputsRef.current = nextInputs;
    setPromptReply('');
    setPendingPrompt(null);
    await executeWithInputs(nextInputs, runSeedRef.current);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void handleRunAndCheck();
      return;
    }

    const el = e.currentTarget;
    const edit = applyCodeEditorKeyDown({
      key: e.key,
      shiftKey: e.shiftKey,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
      value: code,
      selectionStart: el.selectionStart,
      selectionEnd: el.selectionEnd,
      indentUnit: block.language === 'python' ? '    ' : '  ',
    });

    if (edit) {
      e.preventDefault();
      pendingSelectionRef.current = {
        start: edit.selectionStart,
        end: edit.selectionEnd,
      };
      setCode(edit.value);
    }
  };

  const handleReset = () => {
    setCode(initialDefault);
    setStdout('');
    setStderr('');
    setPendingPrompt(null);
    setPromptReply('');
    setFeedback(null);
    textareaRef.current?.focus();
  };

  const actualLines = code.split('\n').length;
  const visibleRows = Math.max(8, Math.min(16, actualLines + 2));
  const gutterLines = Math.max(visibleRows, actualLines);

  return (
    <div className="mt-11 mb-7 pt-8 border-t border-dashed border-[#2E231E]/20">
      {/* Clean, Minimal Coba Mandiri Heading */}
      <div className="flex items-center justify-between gap-2.5 mb-3">
        <span className="font-poster font-black text-[20px] sm:text-[22px] tracking-[-0.015em] text-[#1E1612]">
          Coba Mandiri
        </span>

        {isCompleted && (
          <motion.span
            initial={{ opacity: 0, scale: 0.84 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#166534]/12 border border-[#166534]/28 font-retro text-[10.5px] font-semibold text-[#166534]"
          >
            <span>✓</span>
            <span>Selesai</span>
          </motion.span>
        )}
      </div>

      <p className="font-reading text-[15.5px] sm:text-[16px] leading-[1.78] text-[#1E1612] max-w-[76ch] mb-4">
        <RichEditorialText text={block.prompt} />
      </p>

      {/* Terminal Wrapper (overflow-visible so Icon Confetti arcs freely over the terminal!) */}
      <motion.div
        key={errorShakeKey > 0 ? `shake-${errorShakeKey}` : 'steady'}
        animate={
          errorShakeKey > 0 && feedback && !feedback.passed
            ? { x: [0, -5, 5, -3.5, 3.5, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.28, ease: 'easeInOut' }}
        className="relative"
      >
        {confettiActive && <TerminalIconConfetti burstKey={confettiBurstKey} />}

        {/* Compact Dark Code Terminal */}
        <div
          className={`rounded-[11px] bg-[#151820] text-[#E8ECF2] overflow-hidden transition-all duration-300 ${
            confettiActive
              ? 'border-[1.5px] border-[#4ADE80] ring-4 ring-[#4ADE80]/18 shadow-[0_14px_32px_rgba(22,101,52,0.18)]'
              : isCompleted
                ? 'border border-[#166534]/45 shadow-[0_12px_28px_rgba(46,35,30,0.11)]'
                : 'border border-[#2E231E]/28 shadow-[0_12px_28px_rgba(46,35,30,0.11)]'
          }`}
        >
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#1C202B] border-b border-white/10 font-retro text-[11px]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 mr-0.5" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-white/18" />
                <span className="w-2 h-2 rounded-full bg-white/18" />
                <span className="w-2 h-2 rounded-full bg-white/18" />
              </div>
              <span className="tracking-[0.04em] text-white/70 truncate">
                coba_mandiri.{block.language === 'python' ? 'py' : 'js'}
              </span>
              <span className="hidden md:inline text-white/32">
                · Ctrl+Enter
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {code !== initialDefault && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-2.5 py-1 rounded-[5px] text-white/60 hover:text-white hover:bg-white/[0.07] cursor-pointer transition-colors"
                >
                  Reset
                </button>
              )}

              <button
                type="button"
                disabled={isRunning}
                onClick={() => void handleRunAndCheck()}
                className={`px-3.5 py-1 rounded-[5px] disabled:opacity-60 font-semibold cursor-pointer transition-all active:translate-y-[0.5px] whitespace-nowrap ${
                  isCompleted
                    ? 'bg-[#86EFAC] hover:bg-[#A7F3D0] text-[#0B2615]'
                    : 'bg-[#FFE81F] hover:bg-[#FFF05A] text-[#151820]'
                }`}
              >
                {isRunning
                  ? 'Memeriksa...'
                  : isCompleted
                    ? '▶ Cek Ulang'
                    : '▶ Jalankan & Cek'}
              </button>
            </div>
          </div>

          {/* Numbered Code Editor (Roomy 8..16 line height) */}
          <div className="flex font-retro text-[13px] leading-[1.75]">
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-10 py-4 pr-2.5 text-right select-none text-white/25 bg-[#12151C] border-r border-white/[0.07] tabular-nums shrink-0 overflow-hidden"
            >
              {Array.from({ length: gutterLines }, (_, idx) => (
                <div key={idx}>{idx + 1}</div>
              ))}
            </div>

            <textarea
              ref={textareaRef}
              data-lenis-prevent
              rows={visibleRows}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={(e) => {
                if (gutterRef.current) {
                  gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                }
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              placeholder={block.placeholder ?? ''}
              className="flex-1 min-w-0 resize-none bg-transparent py-4 px-4 font-retro text-[13px] leading-[1.75] text-[#F1F5F9] placeholder:text-white/28 focus:outline-none"
            />
          </div>

          {/* Inline Output, Interactive Python input() Prompt, & Error Hint Strip */}
          <AnimatePresence initial={false}>
            {(stdout ||
              stderr ||
              pendingPrompt !== null ||
              (feedback && !feedback.passed)) && (
              <motion.div
                key="terminal-output"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="border-t border-white/10 bg-[#0F1218] px-4 py-3 font-retro text-[12px] leading-[1.65] space-y-2.5"
              >
                {(stdout || stderr) && (
                  <div>
                    {stdout && (
                      <pre className="m-0 whitespace-pre-wrap break-words text-[#E2E8F0]">
                        {stdout}
                      </pre>
                    )}
                    {stderr && (
                      <pre className="m-0 whitespace-pre-wrap break-words text-[#FCA5A5]">
                        {stderr}
                      </pre>
                    )}
                  </div>
                )}

                {pendingPrompt !== null && (
                  <form
                    onSubmit={(e) => void handlePromptSubmit(e)}
                    className={`${
                      stdout || stderr ? 'pt-2 border-t border-white/10' : ''
                    } flex flex-wrap sm:flex-nowrap items-center gap-2`}
                  >
                    <label className="text-[#FDE047] shrink-0">
                      {pendingPrompt || 'Input:'}
                    </label>
                    <input
                      ref={promptInputRef}
                      type="text"
                      value={promptReply}
                      onChange={(e) => setPromptReply(e.target.value)}
                      autoComplete="off"
                      placeholder="Ketik jawaban lalu tekan Enter..."
                      className="flex-1 min-w-[160px] bg-[#1B1F2A] border border-white/20 rounded-[5px] px-2.5 py-1 text-white font-retro text-xs focus:outline-none focus:border-[#FFE81F]"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-[5px] bg-[#FFE81F] hover:bg-[#FFF05A] text-[#151820] font-retro text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Kirim
                    </button>
                  </form>
                )}

                {feedback && !feedback.passed && pendingPrompt === null && (
                  <div
                    role="status"
                    className={`${
                      stdout || stderr ? 'pt-1.5 border-t border-white/[0.07]' : ''
                    } font-reading text-[13.5px] leading-[1.58] flex items-start gap-2 text-[#FDE68A]`}
                  >
                    <span className="font-retro shrink-0 mt-[1px]">→</span>
                    <span>
                      <RichEditorialText text={feedback.message} />
                    </span>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
