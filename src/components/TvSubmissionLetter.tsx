import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { StudyTrack } from '../data/studyCases';
import { supabase } from '../lib/supabase';

interface TvSubmissionLetterProps {
  userId: string;
  timedoorUsn: string;
  studentName: string;
  allowedTracks: StudyTrack[];
  onSubmitted?: () => void;
  onClose: () => void;
}

type LetterPhase = 'unscrambling' | 'writing' | 'crumpling' | 'mograph';

const SUBMITTED_CHARS = 'SUBMITTED'.split('');

/* -------------------------------------------------------------------------- */
/* 1. IN-TV EMPTY SCRAMBLED PAPER UNFOLDING MESH                              */
/* -------------------------------------------------------------------------- */
type VList = [number, number][];

const WAD_0: VList = [
  [42, 39],
  [51, 36],
  [59, 41],
  [61, 50],
  [57, 60],
  [49, 62],
  [40, 58],
  [38, 49],
  [46, 46],
  [54, 49],
  [48, 55],
];

const WAD_1: VList = [
  [23, 19],
  [49, 14],
  [76, 22],
  [81, 50],
  [73, 79],
  [49, 83],
  [22, 76],
  [18, 49],
  [39, 36],
  [62, 48],
  [43, 64],
];

const WAD_2: VList = [
  [5, 6],
  [51, 2],
  [94, 8],
  [97, 51],
  [93, 93],
  [49, 97],
  [6, 92],
  [3, 49],
  [34, 33],
  [67, 48],
  [37, 69],
];

const FLAT_3: VList = [
  [0, 0],
  [50, 0],
  [100, 0],
  [100, 50],
  [100, 100],
  [50, 100],
  [0, 100],
  [0, 50],
  [33, 34],
  [68, 48],
  [36, 70],
];

const UNFOLD_KEYS: VList[] = [WAD_0, WAD_1, WAD_2, FLAT_3];

const PAPER_FACETS: {
  tri: [number, number, number];
  shade: [number, number, number];
}[] = [
  { tri: [0, 1, 8], shade: [252, 247, 236] },
  { tri: [1, 2, 9], shade: [220, 208, 186] },
  { tri: [1, 9, 8], shade: [238, 228, 209] },
  { tri: [2, 3, 9], shade: [248, 242, 229] },
  { tri: [3, 4, 9], shade: [208, 194, 170] },
  { tri: [4, 5, 9], shade: [233, 222, 202] },
  { tri: [5, 10, 9], shade: [246, 239, 224] },
  { tri: [8, 9, 10], shade: [214, 200, 176] },
  { tri: [5, 6, 10], shade: [225, 214, 193] },
  { tri: [6, 7, 10], shade: [250, 244, 231] },
  { tri: [7, 8, 10], shade: [211, 197, 173] },
  { tri: [0, 8, 7], shade: [235, 224, 205] },
];

const CREASES: [number, number][] = [
  [1, 8],
  [8, 9],
  [9, 3],
  [9, 5],
  [8, 10],
  [10, 6],
  [7, 8],
  [9, 10],
];

const PAPER_FLAT_RGB: [number, number, number] = [246, 239, 224]; // #F6EFE0

function lerpNum(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function ScrumbledPaperMesh({
  direction,
  onDone,
}: {
  direction: 'unfold' | 'fold';
  onDone: () => void;
}) {
  const polyRefs = useRef<(SVGPolygonElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let cancelled = false;
    const start = performance.now();
    const DURATION = direction === 'unfold' ? 740 : 380;

    const applyMesh = (p: number, opacity: number) => {
      if (wrapRef.current) {
        wrapRef.current.style.opacity = opacity.toFixed(3);
      }

      const scaled = p * (UNFOLD_KEYS.length - 1);
      const seg = Math.min(UNFOLD_KEYS.length - 2, Math.floor(scaled));
      const lt = scaled - seg;
      const segEase =
        lt < 0.5 ? 2 * lt * lt : 1 - Math.pow(-2 * lt + 2, 2) / 2;

      const from = UNFOLD_KEYS[seg];
      const to = UNFOLD_KEYS[seg + 1];
      const verts: VList = from.map(([fx, fy], i) => [
        lerpNum(fx, to[i][0], segEase),
        lerpNum(fy, to[i][1], segEase),
      ]);

      const flatT = Math.pow(p, 1.5);
      const creaseAlpha = (1 - flatT * 0.88) * 0.45;

      for (let i = 0; i < PAPER_FACETS.length; i++) {
        const el = polyRefs.current[i];
        if (!el) continue;
        const { tri, shade } = PAPER_FACETS[i];
        const pts = `${verts[tri[0]][0].toFixed(2)},${verts[tri[0]][1].toFixed(2)} ${verts[tri[1]][0].toFixed(2)},${verts[tri[1]][1].toFixed(2)} ${verts[tri[2]][0].toFixed(2)},${verts[tri[2]][1].toFixed(2)}`;
        const r = Math.round(lerpNum(shade[0], PAPER_FLAT_RGB[0], flatT));
        const g = Math.round(lerpNum(shade[1], PAPER_FLAT_RGB[1], flatT));
        const b = Math.round(lerpNum(shade[2], PAPER_FLAT_RGB[2], flatT));
        el.setAttribute('points', pts);
        el.setAttribute('fill', `rgb(${r},${g},${b})`);
        el.setAttribute('stroke', `rgb(${r},${g},${b})`);
      }

      for (let i = 0; i < CREASES.length; i++) {
        const ln = lineRefs.current[i];
        if (!ln) continue;
        const [a, b] = CREASES[i];
        ln.setAttribute('x1', verts[a][0].toFixed(2));
        ln.setAttribute('y1', verts[a][1].toFixed(2));
        ln.setAttribute('x2', verts[b][0].toFixed(2));
        ln.setAttribute('y2', verts[b][1].toFixed(2));
        ln.setAttribute(
          'stroke',
          `rgba(130, 108, 80, ${creaseAlpha.toFixed(3)})`
        );
      }
    };

    // Draw initial frame synchronously so 'fold' begins seamlessly from flat sheet
    applyMesh(direction === 'unfold' ? 0 : 1, 1);

    const tick = (now: number) => {
      if (cancelled) return;
      const raw = Math.min(1, Math.max(0, (now - start) / DURATION));

      if (direction === 'unfold') {
        const p = 1 - Math.pow(1 - raw, 2.15);
        applyMesh(p, Math.min(1, raw * 4.5));
      } else {
        const p = 1 - Math.pow(raw, 1.75);
        const fadeOut = raw > 0.76 ? 1 - (raw - 0.76) / 0.24 : 1;
        applyMesh(p, fadeOut);
      }

      if (raw < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        onDone();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [direction, onDone]);

  return (
    <div
      ref={wrapRef}
      className="w-full h-full relative flex items-center justify-center"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full block rounded-[4px]"
      >
        {PAPER_FACETS.map((_, idx) => (
          <polygon
            key={idx}
            ref={(el) => {
              polyRefs.current[idx] = el;
            }}
            strokeWidth="0.4"
            strokeLinejoin="round"
          />
        ))}
        {CREASES.map((_, idx) => (
          <line
            key={idx}
            ref={(el) => {
              lineRefs.current[idx] = el;
            }}
            strokeWidth="0.3"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. CUSTOM HIGH-CONTRAST SMOOTH PAPER DROPDOWN                              */
/* -------------------------------------------------------------------------- */
interface SelectOption {
  value: string;
  label: string;
}

interface PaperSelectProps {
  id: string;
  prefix: string;
  value: string;
  options: SelectOption[];
  openDropdownId: string | null;
  onToggleOpen: (id: string | null) => void;
  onChange: (nextVal: string) => void;
}

function PaperSelect({
  id,
  prefix,
  value,
  options,
  openDropdownId,
  onToggleOpen,
  onChange,
}: PaperSelectProps) {
  const isOpen = openDropdownId === id;
  const current = options.find((o) => o.value === value) ?? options[0];

  return (
    <div className="relative min-w-0">
      <button
        type="button"
        onClick={() => onToggleOpen(isOpen ? null : id)}
        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[5px] bg-[#FFFDF8] border-[1.8px] text-left cursor-pointer transition-colors shadow-[0_1px_0_rgba(43,33,28,0.12)] ${
          isOpen
            ? 'border-[#C9362B] ring-2 ring-[#C9362B]/20'
            : 'border-[#5C4938] hover:border-[#2B211C] hover:bg-white'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-retro text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[#7A5E42] shrink-0">
            {prefix}
          </span>
          <span className="font-retro text-[11px] sm:text-xs font-semibold text-[#1F1713] truncate">
            {current?.label ?? 'Select...'}
          </span>
        </div>

        <motion.svg
          viewBox="0 0 16 16"
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="w-3.5 h-3.5 shrink-0 text-[#2B211C]"
          fill="none"
        >
          <path
            d="M3.5 6L8 10.5L12.5 6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -5, scaleY: 0.94 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -4, scaleY: 0.95 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '50% 0%' }}
            data-lenis-prevent
            className="absolute left-0 right-0 top-[calc(100%+5px)] z-50 max-h-[175px] sm:max-h-[205px] overflow-y-auto rounded-[6px] bg-[#FFFDF8] border-[2px] border-[#2B211C] shadow-[0_12px_28px_rgba(20,14,10,0.38)] py-1 divide-y divide-[#EDE2CC]"
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    onToggleOpen(null);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left font-retro text-[11px] sm:text-xs cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#2B211C] text-[#FAF4E4] font-semibold'
                      : 'text-[#221A15] hover:bg-[#EFE4CE]'
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {selected && (
                    <span className="text-[#FFE81F] text-xs shrink-0">✓</span>
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MOGRAPH FOLD -> RED RIBBON CINCH -> BOTTLE DROP ANIMATION               */
/* -------------------------------------------------------------------------- */
function MographRibbonBottleScene({ onDone }: { onDone: () => void }) {
  return (
    <motion.div
      exit={{
        opacity: 0,
        scale: 0.88,
        y: 18,
        transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
      }}
      className="w-full h-full flex flex-col items-center justify-center p-4 text-white select-none"
    >
      <div className="relative w-56 h-52 sm:w-64 sm:h-56 flex items-center justify-center">
        {/*
          BEAT 1 -> 2 -> 3: THE PAPER SHEET FOLDS INTO A SCROLL,
          PINCHES AT THE WAIST AS THE RED RIBBON TIGHTENS,
          THEN DROPS STRAIGHT DOWN INTO THE GLASS BOTTLE!
        */}
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: [-20, -24, -38, 22] }}
          transition={{
            duration: 2.25,
            times: [0, 0.58, 0.72, 1],
            ease: ['easeOut', 'easeInOut', [0.34, 0, 0.2, 1]],
          }}
          className="absolute z-10 flex items-center justify-center"
        >
          {/* Paper Sheet Morphing Into Rolled Scroll + Waist Pinch on Ribbon Tighten */}
          <motion.div
            initial={{
              width: 196,
              height: 128,
              borderRadius: 4,
              scaleX: 1,
              scaleY: 1,
              rotate: 0,
            }}
            animate={{
              width: [196, 176, 32, 32, 30, 28],
              height: [128, 52, 80, 80, 82, 74],
              borderRadius: [4, 5, 14, 14, 14, 13],
              // At ~0.48..0.60 the red ribbon cinches tight -> paper waist pinches!
              scaleX: [1, 1, 1, 0.78, 0.94, 0.9],
              scaleY: [1, 1, 1, 1.07, 1, 0.96],
              rotate: [0, 0, 0, -2, 0, 7],
            }}
            transition={{
              duration: 2.2,
              times: [0, 0.16, 0.32, 0.52, 0.64, 1],
              ease: 'easeInOut',
            }}
            className="relative bg-[#F6EDDA] border-[2.2px] border-[#9E8460] shadow-md overflow-visible flex items-center justify-center"
          >
            {/* Subtle horizontal tri-fold crease lines visible during folding */}
            <motion.div
              initial={{ opacity: 0.45 }}
              animate={{ opacity: [0.45, 0.7, 0.18] }}
              transition={{ duration: 0.75, times: [0, 0.5, 1] }}
              className="absolute inset-2 border-y border-dashed border-[#8E734E]/50 pointer-events-none"
            />

            {/* RED RIBBON WRAPPING IN FROM LEFT & RIGHT AND TIGHTENING */}
            <motion.div
              initial={{ width: 96, opacity: 0, scaleY: 1.35 }}
              animate={{
                width: [96, 56, 26, 31],
                opacity: [0, 1, 1, 1],
                scaleY: [1.35, 1.15, 0.88, 1],
              }}
              transition={{
                delay: 0.72,
                duration: 0.62,
                times: [0, 0.35, 0.78, 1],
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative h-3 bg-[#D92D27] border-y-[1.5px] border-[#7D1310] rounded-full flex items-center justify-center"
            >
              {/* Tied Red Mograph Bow Loops + Tails Popping on Tight Cinch */}
              <motion.svg
                viewBox="0 0 44 30"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.28, 1], opacity: 1 }}
                transition={{
                  delay: 1.14,
                  duration: 0.34,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="absolute w-9 h-6 pointer-events-none"
                fill="none"
              >
                {/* Left & Right Bow Loops */}
                <path
                  d="M22 14C15 6 7 7 7 13C7 19 15 19 22 14Z"
                  fill="#EF4444"
                  stroke="#7D1310"
                  strokeWidth="1.8"
                />
                <path
                  d="M22 14C29 6 37 7 37 13C37 19 29 19 22 14Z"
                  fill="#EF4444"
                  stroke="#7D1310"
                  strokeWidth="1.8"
                />
                {/* Hanging Ribbon Tails */}
                <path
                  d="M20 15L14 27M24 15L30 27"
                  stroke="#D92D27"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                {/* Center Knot */}
                <circle
                  cx="22"
                  cy="14"
                  r="3.2"
                  fill="#B91C1C"
                  stroke="#7D1310"
                  strokeWidth="1.4"
                />
              </motion.svg>
            </motion.div>
          </motion.div>

          {/* Mograph Radial Cinch Accent Bursts Right When Ribbon Tightens! */}
          <motion.svg
            viewBox="0 0 120 80"
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0.65, 1.18, 1.35],
            }}
            transition={{ delay: 1.1, duration: 0.42, ease: 'easeOut' }}
            className="absolute w-28 h-20 pointer-events-none"
            fill="none"
          >
            <line x1="8" y1="40" x2="22" y2="40" stroke="#FFE81F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="98" y1="40" x2="112" y2="40" stroke="#FFE81F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="16" y1="18" x2="27" y2="26" stroke="#FF6B6B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="104" y1="18" x2="93" y2="26" stroke="#FF6B6B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="16" y1="62" x2="27" y2="54" stroke="#FF6B6B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="104" y1="62" x2="93" y2="54" stroke="#FF6B6B" strokeWidth="2.5" strokeLinecap="round" />
          </motion.svg>
        </motion.div>

        {/*
          BEAT 3 & 4: GLASS BOTTLE RISES -> SCROLL LANDS INSIDE ->
          CORK SLAMS IN WITH SQUASH & STRETCH MOGRAPH BOUNCE!
        */}
        <motion.div
          initial={{ opacity: 0, y: 42, scaleX: 1, scaleY: 1, rotate: 0 }}
          animate={{
            opacity: 1,
            y: 0,
            scaleX: [1, 1, 1.07, 0.97, 1],
            scaleY: [1, 1, 0.92, 1.04, 1],
            rotate: [0, 0, -5, 3.5, -1.5, 0],
          }}
          transition={{
            opacity: { delay: 1.42, duration: 0.28 },
            y: { delay: 1.42, duration: 0.34, ease: [0.22, 1, 0.36, 1] },
            scaleX: { delay: 2.28, duration: 0.45 },
            scaleY: { delay: 2.28, duration: 0.45 },
            rotate: { delay: 2.28, duration: 0.72, ease: 'easeInOut' },
          }}
          style={{ transformOrigin: '50% 85%' }}
          className="relative z-20 w-38 h-48 sm:w-44 sm:h-52 flex items-center justify-center pointer-events-none"
        >
          {/* Tapered Wooden Cork Slamming Into Bottle Neck */}
          <motion.div
            initial={{ y: -48, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: 2.2,
              type: 'spring',
              stiffness: 460,
              damping: 22,
            }}
            style={{ top: '10.5%' }}
            className="absolute w-6 h-5 rounded-t-[3px] rounded-b-[5px] bg-[#C5894E] border-2 border-[#6E451F] z-10"
          />

          {/* Translucent Glass Bottle SVG (front specular shine sits OVER the ribbon-tied scroll!) */}
          <svg
            viewBox="0 0 140 180"
            className="w-full h-full relative z-20"
            fill="none"
          >
            <rect
              x="50"
              y="23"
              width="40"
              height="8"
              rx="3.5"
              fill="rgba(165, 236, 255, 0.32)"
              stroke="#B3EEFF"
              strokeWidth="2.6"
            />
            <path
              d="M55 31V55L33 79C29 84 27 91 27 98V152C27 161 34 168 43 168H97C106 168 113 161 113 152V98C113 91 111 84 107 79L85 55V31H55Z"
              fill="rgba(116, 216, 255, 0.18)"
              stroke="#B3EEFF"
              strokeWidth="2.8"
            />
            <path
              d="M37 92V146"
              stroke="#FFFFFF"
              strokeOpacity="0.58"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M41 78L56 61"
              stroke="#FFFFFF"
              strokeOpacity="0.48"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </motion.div>
      </div>

      {/* BEAT 5: STAGGERED "S U B M I T T E D" KINETIC TEXT + "+200 COINS" REWARD PILL */}
      <div className="mt-0.5 flex items-center justify-center gap-1 font-retro text-base sm:text-xl font-bold tracking-widest text-[#FFE81F]">
        {SUBMITTED_CHARS.map((ch, idx) => (
          <motion.span
            key={idx}
            initial={{ opacity: 0, y: 10, scale: 0.55 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 2.38 + idx * 0.05,
              type: 'spring',
              stiffness: 420,
              damping: 20,
            }}
          >
            {ch}
          </motion.span>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.7, y: 6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{
          delay: 2.75,
          type: 'spring',
          stiffness: 380,
          damping: 20,
        }}
        className="mt-1.5 flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#FFCA1A] border-[1.8px] border-[#111115] font-retro text-[10.5px] sm:text-xs font-bold text-[#111115] shadow-[2px_3px_0_#0D0D12]"
      >
        <img
          src="/sprites/icons/coin_stack.png?v=3"
          alt=""
          draggable={false}
          style={{ imageRendering: 'pixelated' }}
          className="w-4 h-4 object-contain"
        />
        <span>+200 COINS · +1 LVL WHEN ACCEPTED</span>
      </motion.div>

      <motion.button
        type="button"
        onClick={onDone}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.9, duration: 0.25 }}
        className="mt-2.5 px-4 py-1 rounded-[4px] bg-white/14 hover:bg-white/24 border border-white/30 font-retro text-[11px] text-white cursor-pointer transition-colors"
      >
        Done
      </motion.button>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN COMPONENT                                                             */
/* -------------------------------------------------------------------------- */
export function TvSubmissionLetter({
  userId,
  timedoorUsn,
  studentName,
  allowedTracks,
  onSubmitted,
  onClose,
}: TvSubmissionLetterProps) {
  const [phase, setPhase] = useState<LetterPhase>('unscrambling');
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const [trackId, setTrackId] = useState<StudyTrack['id']>(
    allowedTracks[0]?.id ?? 'python-coder'
  );
  const selectedTrack =
    allowedTracks.find((t) => t.id === trackId) ?? allowedTracks[0];

  const [lessonId, setLessonId] = useState<string>(
    selectedTrack?.lessons[0]?.id ?? ''
  );
  const selectedLesson =
    selectedTrack?.lessons.find((l) => l.id === lessonId) ??
    selectedTrack?.lessons[0];

  const [caseId, setCaseId] = useState<string>(
    selectedLesson?.cases[0]?.id ?? ''
  );
  const selectedCase =
    selectedLesson?.cases.find((c) => c.id === caseId) ??
    selectedLesson?.cases[0];

  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRequestBack = () => {
    if (submitting || phase === 'crumpling') return;
    setOpenDropdownId(null);
    if (phase === 'writing') {
      setPhase('crumpling');
    } else {
      onClose();
    }
  };

  // Close open custom dropdown on click-outside/Escape, or crumple-close sheet on Escape
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (
        openDropdownId &&
        formRef.current &&
        !formRef.current.contains(e.target as Node)
      ) {
        setOpenDropdownId(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (openDropdownId) {
        setOpenDropdownId(null);
      } else if (phase === 'writing' && !submitting) {
        setPhase('crumpling');
      } else if (phase === 'mograph') {
        onClose();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openDropdownId, phase, submitting, onClose]);

  useEffect(() => {
    if (!selectedTrack) return;
    const firstLesson = selectedTrack.lessons[0];
    if (firstLesson && !selectedTrack.lessons.some((l) => l.id === lessonId)) {
      setLessonId(firstLesson.id);
      setCaseId(firstLesson.cases[0]?.id ?? '');
    }
  }, [selectedTrack, lessonId]);

  useEffect(() => {
    if (!selectedLesson) return;
    const firstCase = selectedLesson.cases[0];
    if (firstCase && !selectedLesson.cases.some((c) => c.id === caseId)) {
      setCaseId(firstCase.id);
    }
  }, [selectedLesson, caseId]);

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOpenDropdownId(null);
    setErrorMsg(null);

    if (!selectedTrack || !selectedLesson || !selectedCase) {
      setErrorMsg('Select a valid course, lesson, and study case.');
      return;
    }

    if (!code.trim()) {
      setErrorMsg('Paste or write your code solution on the paper first.');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase.from('student_submissions').insert({
      user_id: userId,
      timedoor_usn: timedoorUsn,
      student_name: studentName,
      track_id: selectedTrack.id,
      track_title: selectedTrack.title,
      lesson_id: selectedLesson.id,
      lesson_label: `${selectedLesson.label} — ${selectedLesson.topic}`,
      case_id: selectedCase.id,
      case_title: selectedCase.partLabel
        ? `${selectedCase.partLabel} — ${selectedCase.title}`
        : selectedCase.title,
      code_solution: code.trim(),
    });
    setSubmitting(false);

    if (error) {
      setErrorMsg('Could not submit right now. Please try again.');
      return;
    }

    onSubmitted?.();
    setPhase('mograph');
  };

  const trackOptions: SelectOption[] = allowedTracks.map((t) => ({
    value: t.id,
    label: t.title,
  }));

  const lessonOptions: SelectOption[] = (selectedTrack?.lessons ?? []).map(
    (l) => ({
      value: l.id,
      label: `${l.label} — ${l.topic}`,
    })
  );

  const caseOptions: SelectOption[] = (selectedLesson?.cases ?? []).map(
    (c, idx) => ({
      value: c.id,
      label: c.partLabel
        ? `0${idx + 1} · ${c.partLabel} — ${c.title}`
        : `0${idx + 1} · ${c.title}`,
    })
  );

  return (
    /* Full dimmed CRT stage so background vinyls never clash behind the paper & bottle */
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.18, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeInOut' } }}
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === 'writing') {
          handleRequestBack();
        }
      }}
      className="absolute inset-0 z-20 bg-[#0b0e14]/94 flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
    >
      {phase === 'unscrambling' && (
        <div className="w-full h-full">
          <ScrumbledPaperMesh
            direction="unfold"
            onDone={() => setPhase('writing')}
          />
        </div>
      )}

      {phase === 'crumpling' && (
        <div className="w-full h-full">
          <ScrumbledPaperMesh direction="fold" onDone={onClose} />
        </div>
      )}

      {phase === 'writing' && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenDropdownId(null);
          }}
          className="w-full h-full bg-[#F6EFE0] text-[#2B211C] border-2 border-[#bfa989] rounded-[4px] flex flex-col overflow-visible shadow-2xl"
        >
          {/* Auto-Inserted Name & Course Letterhead */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2 }}
            className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#EDE2CC] border-b border-[#cfc0a6] rounded-t-[2px] shrink-0"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-retro text-[10.5px] sm:text-xs min-w-0">
              <span className="truncate">
                <strong className="text-[#7A5E42]">FROM:</strong> @{studentName}
              </span>
              <span className="text-[#9a8467]">•</span>
              {allowedTracks.length <= 1 ? (
                <span className="truncate font-semibold text-[#1F1713]">
                  {selectedTrack?.title ?? 'No Course'}
                </span>
              ) : (
                <div className="w-40 sm:w-48">
                  <PaperSelect
                    id="track"
                    prefix="Course"
                    value={trackId}
                    options={trackOptions}
                    openDropdownId={openDropdownId}
                    onToggleOpen={setOpenDropdownId}
                    onChange={(v) => setTrackId(v as StudyTrack['id'])}
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleRequestBack}
              className="px-2.5 py-1 rounded-[4px] bg-[#dfd1b6] hover:bg-[#d2c09e] font-retro text-[10px] sm:text-[11px] font-semibold text-[#2B211C] cursor-pointer shrink-0 transition-colors"
            >
              ← Back
            </button>
          </motion.div>

          {/* Smooth High-Contrast Custom Dropdowns for Lesson & Study Case */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.22, delay: 0.04 }}
            className="relative z-30 grid grid-cols-1 sm:grid-cols-2 gap-2 px-3 sm:px-4 py-2.5 bg-[#F2E9D6] border-b border-[#d8cab2] shrink-0"
          >
            <PaperSelect
              id="lesson"
              prefix="Lesson"
              value={selectedLesson?.id ?? ''}
              options={lessonOptions}
              openDropdownId={openDropdownId}
              onToggleOpen={setOpenDropdownId}
              onChange={(v) => setLessonId(v)}
            />

            <PaperSelect
              id="case"
              prefix="Case"
              value={selectedCase?.id ?? ''}
              options={caseOptions}
              openDropdownId={openDropdownId}
              onToggleOpen={setOpenDropdownId}
              onChange={(v) => setCaseId(v)}
            />
          </motion.div>

          {/* Paper Code Body */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.24, delay: 0.07 }}
            onClick={() => setOpenDropdownId(null)}
            className="relative z-10 flex-1 flex flex-col p-2.5 sm:p-3.5 min-h-0"
          >
            <textarea
              data-lenis-prevent
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onFocus={() => setOpenDropdownId(null)}
              onKeyDown={handleCodeKeyDown}
              placeholder="# Paste or write your code solution here..."
              spellCheck={false}
              className="flex-1 w-full resize-none rounded-[4px] bg-[#FCF9F0] border-[1.6px] border-[#cbb99c] p-2.5 sm:p-3 font-retro text-[11px] sm:text-xs leading-relaxed text-[#1F1713] placeholder:text-[#8f7e66] focus:border-[#5C4938] focus:bg-white focus:outline-none"
            />
          </motion.div>

          {/* Footer — Signature & Submit */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.24, delay: 0.09 }}
            className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#EDE2CC] border-t border-[#cfc0a6] rounded-b-[2px] shrink-0"
          >
            <div className="min-w-0 truncate">
              {errorMsg ? (
                <span className="font-retro text-[10.5px] sm:text-[11px] font-semibold text-[#C9362B]">
                  {errorMsg}
                </span>
              ) : (
                <span className="font-signature text-xl sm:text-2xl text-[#4a392c] select-none">
                  {studentName}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-1.5 rounded-[4px] bg-[#C9362B] hover:bg-[#b22c22] disabled:opacity-50 text-white font-retro text-[11px] sm:text-xs font-semibold uppercase tracking-wider cursor-pointer shrink-0 transition-colors shadow-xs"
            >
              {submitting ? 'Folding...' : 'Submit Solution'}
            </button>
          </motion.div>
        </form>
      )}

      {phase === 'mograph' && <MographRibbonBottleScene onDone={onClose} />}
    </motion.div>
  );
}
