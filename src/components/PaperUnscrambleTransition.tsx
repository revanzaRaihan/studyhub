import { useEffect, useRef } from 'react';

/**
 * 11-vertex / 12-triangle origami-crumpled paper mesh in 0..100 viewport space.
 * Vertex indices:
 * 0: TL, 1: TM, 2: TR, 3: RM, 4: BR, 5: BM, 6: BL, 7: LM,
 * 8: Inner-UpperLeft, 9: Inner-Right, 10: Inner-LowerLeft
 */
type VertexList = [number, number][];

// Stage 0: Tight scrambled paper wad in center
const WAD_0: VertexList = [
  [44, 43],
  [51, 40],
  [57, 45],
  [59, 51],
  [55, 58],
  [49, 59],
  [42, 55],
  [41, 49],
  [47, 47],
  [53, 50],
  [48, 54],
];

// Stage 1: First crinkle pop — corners jutting asymmetrically
const UNFOLD_1: VertexList = [
  [27, 24],
  [49, 19],
  [71, 28],
  [76, 52],
  [68, 75],
  [48, 78],
  [25, 72],
  [22, 48],
  [41, 38],
  [60, 49],
  [43, 62],
];

// Stage 2: Broad crinkled sheet nearly open
const UNFOLD_2: VertexList = [
  [7, 9],
  [52, 4],
  [91, 11],
  [95, 51],
  [90, 91],
  [48, 95],
  [8, 89],
  [4, 49],
  [34, 33],
  [67, 48],
  [37, 69],
];

// Stage 3: Completely flat full-bleed viewport paper sheet (#EDE4D3)
const FLAT_3: VertexList = [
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

const KEYFRAMES: VertexList[] = [WAD_0, UNFOLD_1, UNFOLD_2, FLAT_3];

// 12 interlocking triangular paper facets + initial crumpled shading RGB -> flat #EDE4D3 (237, 228, 211)
const FACETS: { tri: [number, number, number]; shade: [number, number, number] }[] = [
  { tri: [0, 1, 8], shade: [247, 241, 229] },
  { tri: [1, 2, 9], shade: [216, 204, 182] },
  { tri: [1, 9, 8], shade: [233, 223, 204] },
  { tri: [2, 3, 9], shade: [244, 237, 223] },
  { tri: [3, 4, 9], shade: [204, 191, 168] },
  { tri: [4, 5, 9], shade: [228, 218, 198] },
  { tri: [5, 10, 9], shade: [242, 234, 219] },
  { tri: [8, 9, 10], shade: [211, 198, 175] },
  { tri: [5, 6, 10], shade: [221, 210, 189] },
  { tri: [6, 7, 10], shade: [246, 239, 226] },
  { tri: [7, 8, 10], shade: [207, 194, 171] },
  { tri: [0, 8, 7], shade: [229, 219, 200] },
];

// Crease lines drawn across interior folds, fading out as paper flattens
const CREASE_EDGES: [number, number][] = [
  [1, 8],
  [8, 9],
  [9, 3],
  [9, 5],
  [8, 10],
  [10, 6],
  [7, 8],
  [9, 10],
];

const TARGET_RGB: [number, number, number] = [237, 228, 211]; // #EDE4D3

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function sampleVertices(progress: number): VertexList {
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (KEYFRAMES.length - 1);
  const seg = Math.min(KEYFRAMES.length - 2, Math.floor(scaled));
  const localT = scaled - seg;
  // Tactile paper snap per fold stage
  const eased =
    localT < 0.5
      ? 2 * localT * localT
      : 1 - Math.pow(-2 * localT + 2, 2) / 2;

  const from = KEYFRAMES[seg];
  const to = KEYFRAMES[seg + 1];
  return from.map(([fx, fy], i) => [
    lerp(fx, to[i][0], eased),
    lerp(fy, to[i][1], eased),
  ]);
}

export type PaperAnimMode = 'idle' | 'unscrambling' | 'revealing' | 'folding';

interface PaperUnscrambleTransitionProps {
  mode: PaperAnimMode;
  onSheetFlattened: () => void;
  onFinished: () => void;
}

export function PaperUnscrambleTransition({
  mode,
  onSheetFlattened,
  onFinished,
}: PaperUnscrambleTransitionProps) {
  const polyRefs = useRef<(SVGPolygonElement | null)[]>([]);
  const lineRefs = useRef<(SVGLineElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (mode === 'idle') return;

    let rafId = 0;
    let cancelled = false;
    const start = performance.now();

    const DURATION =
      mode === 'unscrambling' ? 680 : mode === 'revealing' ? 280 : 440;

    const applyGeometry = (unfoldProgress: number, containerOpacity: number) => {
      if (containerRef.current) {
        containerRef.current.style.opacity = containerOpacity.toFixed(3);
      }

      const verts = sampleVertices(unfoldProgress);
      // Crease contrast is strong when crumpled (0), vanishes when flat (1)
      const flattenT = Math.pow(unfoldProgress, 1.6);
      const creaseAlpha = (1 - flattenT) * 0.42;

      for (let i = 0; i < FACETS.length; i++) {
        const el = polyRefs.current[i];
        if (!el) continue;
        const { tri, shade } = FACETS[i];
        const pts = `${verts[tri[0]][0].toFixed(2)},${verts[tri[0]][1].toFixed(2)} ${verts[tri[1]][0].toFixed(2)},${verts[tri[1]][1].toFixed(2)} ${verts[tri[2]][0].toFixed(2)},${verts[tri[2]][1].toFixed(2)}`;
        const r = Math.round(lerp(shade[0], TARGET_RGB[0], flattenT));
        const g = Math.round(lerp(shade[1], TARGET_RGB[1], flattenT));
        const b = Math.round(lerp(shade[2], TARGET_RGB[2], flattenT));
        el.setAttribute('points', pts);
        el.setAttribute('fill', `rgb(${r},${g},${b})`);
        el.setAttribute('stroke', `rgb(${r},${g},${b})`);
      }

      for (let i = 0; i < CREASE_EDGES.length; i++) {
        const line = lineRefs.current[i];
        if (!line) continue;
        const [aIdx, bIdx] = CREASE_EDGES[i];
        line.setAttribute('x1', verts[aIdx][0].toFixed(2));
        line.setAttribute('y1', verts[aIdx][1].toFixed(2));
        line.setAttribute('x2', verts[bIdx][0].toFixed(2));
        line.setAttribute('y2', verts[bIdx][1].toFixed(2));
        line.setAttribute(
          'stroke',
          `rgba(128, 108, 82, ${creaseAlpha.toFixed(3)})`
        );
      }
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const raw = Math.min(1, Math.max(0, (now - start) / DURATION));

      if (mode === 'unscrambling') {
        // Ease out from tight paper wad -> full flattened #EDE4D3 sheet
        const eased = 1 - Math.pow(1 - raw, 2.2);
        applyGeometry(eased, Math.min(1, raw * 5));
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          onSheetFlattened();
        }
      } else if (mode === 'revealing') {
        // Paper stays flat #EDE4D3 while cross-dissolving smoothly into the identical #EDE4D3 LessonPaperPage underneath
        applyGeometry(1, 1 - raw);
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          onFinished();
        }
      } else if (mode === 'folding') {
        // Reverse: flat sheet crumples back into a small wad and disappears
        const eased = 1 - Math.pow(raw, 1.8);
        const fadeOut = raw > 0.78 ? 1 - (raw - 0.78) / 0.22 : 1;
        applyGeometry(eased, fadeOut);
        if (raw < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          onFinished();
        }
      }
    };

    // Draw initial frame synchronously so 'folding' starts flat on frame 0 with zero flash
    if (mode === 'unscrambling') {
      applyGeometry(0, 0);
    } else {
      applyGeometry(1, 1);
    }

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [mode, onSheetFlattened, onFinished]);

  if (mode === 'idle') return null;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] pointer-events-auto"
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        {FACETS.map((_, idx) => (
          <polygon
            key={idx}
            ref={(el) => {
              polyRefs.current[idx] = el;
            }}
            strokeWidth="0.35"
            strokeLinejoin="round"
          />
        ))}
        {CREASE_EDGES.map((_, idx) => (
          <line
            key={idx}
            ref={(el) => {
              lineRefs.current[idx] = el;
            }}
            strokeWidth="0.25"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </div>
  );
}
