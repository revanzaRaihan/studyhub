import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

interface TvPaperCutoutLoaderProps {
  label?: string;
  /** True when async task is done and cutout pieces should shoot out UP & DOWN off-screen */
  exiting?: boolean;
  /** True when covering the entire viewport on initial page load */
  fullScreen?: boolean;
}

/** 4-point cutout paper sparkle with black outline */
function CutoutSparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
      <path
        d="M18 2C19.2 12.6 23.4 16.8 34 18C23.4 19.2 19.2 23.4 18 34C16.8 23.4 12.6 19.2 2 18C12.6 16.8 16.8 12.6 18 2Z"
        fill="#FDF3E7"
        stroke="#111115"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PAPER_SPRING = {
  type: 'spring' as const,
  stiffness: 290,
  damping: 24,
  mass: 0.75,
};

const PAPER_EXIT = {
  duration: 0.3,
  ease: [0.4, 0, 0.85, 0.15] as const,
};

const FULLSCREEN_PAPER_EXIT = {
  duration: 0.42,
  ease: [0.4, 0, 0.85, 0.15] as const,
};

export function TvPaperCutoutLoader({
  label = 'Loading...',
  exiting = false,
  fullScreen = false,
}: TvPaperCutoutLoaderProps) {
  const [pct, setPct] = useState(16);

  useEffect(() => {
    if (exiting) {
      setPct(100);
      return;
    }
    const t1 = window.setTimeout(() => setPct(58), 90);
    const t2 = window.setTimeout(() => setPct(86), 340);
    const t3 = window.setTimeout(() => setPct(96), 620);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [exiting]);

  const exitTransition = fullScreen ? FULLSCREEN_PAPER_EXIT : PAPER_EXIT;

  return (
    <div
      data-testid={fullScreen ? 'page-cutout-loader' : 'tv-cutout-loader'}
      className={`${
        fullScreen ? 'fixed inset-0 z-[100]' : 'absolute inset-0 z-40'
      } overflow-hidden select-none flex items-center justify-center ${
        exiting ? 'pointer-events-none' : ''
      }`}
    >
      {/* Split Backdrop Halves (Top half slides down from top & exits UP; Bottom half slides up from bottom & exits DOWN) */}
      <motion.div
        initial={{ y: fullScreen ? '0%' : '-102%' }}
        animate={{ y: exiting ? '-104%' : '0%' }}
        transition={
          exiting ? exitTransition : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          backgroundImage:
            'linear-gradient(45deg, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(-45deg, rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: fullScreen ? '42px 42px' : '34px 34px',
        }}
        className="absolute inset-x-0 top-0 h-[51%] bg-[#4A3DF2] gpu-layer will-change-transform"
      />
      <motion.div
        initial={{ y: fullScreen ? '0%' : '102%' }}
        animate={{ y: exiting ? '104%' : '0%' }}
        transition={
          exiting ? exitTransition : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          backgroundImage:
            'linear-gradient(45deg, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(-45deg, rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: fullScreen ? '42px 42px' : '34px 34px',
        }}
        className="absolute inset-x-0 bottom-0 h-[51%] bg-[#4A3DF2] gpu-layer will-change-transform"
      />

      {/* COLLAGE STAGE */}
      <div
        className={`relative z-10 w-full h-full flex items-center justify-center px-4 ${
          fullScreen
            ? 'max-w-[680px] max-h-[500px]'
            : 'max-w-[500px] max-h-[370px]'
        }`}
      >
        {/* CUTOUT 1 (TOP-LEFT): Yellow "[ </> ] Coding" Tab — Enters from TOP, Exits DOWN */}
        <motion.div
          initial={{ y: fullScreen ? '-65vh' : -260, rotate: -4 }}
          animate={
            exiting
              ? { y: fullScreen ? '85vh' : 290, rotate: 5 }
              : { y: 0, rotate: -1.5 }
          }
          transition={exiting ? exitTransition : { ...PAPER_SPRING, delay: 0.05 }}
          style={{ boxShadow: '5px 6px 0px #0D0D12' }}
          className={`hidden sm:flex absolute z-10 items-center gap-2 rounded-[6px] bg-[#FFCA1A] border-[2.2px] border-[#111115] gpu-layer will-change-transform ${
            fullScreen
              ? 'left-[2%] top-[18%] px-3.5 py-2.5'
              : 'left-[3%] top-[22%] px-3 py-2'
          }`}
        >
          <span className="px-1.5 py-0.5 rounded-[4px] bg-[#FF85D0] border-[1.8px] border-[#111115] font-retro text-[11px] font-bold text-[#111115]">
            &lt;/&gt;
          </span>
          <span className="font-sans text-sm font-bold text-[#111115] pr-2">
            Coding
          </span>
        </motion.div>

        {/* CUTOUT 2 (BOTTOM-LEFT): Cream & Pink Search Pill — Enters from BOTTOM, Exits UP */}
        <motion.div
          initial={{ y: fullScreen ? '65vh' : 260, rotate: 4 }}
          animate={
            exiting
              ? { y: fullScreen ? '-85vh' : -300, rotate: -4 }
              : { y: 0, rotate: 0.5 }
          }
          transition={exiting ? exitTransition : { ...PAPER_SPRING, delay: 0.08 }}
          style={{ boxShadow: '5px 6px 0px #0D0D12' }}
          className={`hidden sm:flex absolute z-10 items-center gap-2 px-3 py-2 rounded-[6px] bg-[#FCEEE2] border-[2.2px] border-[#111115] gpu-layer will-change-transform ${
            fullScreen
              ? 'left-[3%] bottom-[14%] w-[265px]'
              : 'left-[4%] bottom-[16%] w-[235px]'
          }`}
        >
          <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none">
            <circle cx="8.5" cy="8.5" r="5.5" stroke="#111115" strokeWidth="2" />
            <path d="M13 13L17.5 17.5" stroke="#111115" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <div className="flex-1 h-4 rounded-[3px] bg-[#FF85D0] border-[1.6px] border-[#111115]" />
        </motion.div>

        {/* CUTOUT 3 (CENTER HERO): Tilted Pink/Cream "Loading..." Window + Yellow Loopy Ribbon — Enters from TOP, Exits UP */}
        <motion.div
          initial={{ y: fullScreen ? '-70vh' : -320, rotate: -6 }}
          animate={
            exiting
              ? { y: fullScreen ? '-90vh' : -340, rotate: 4 }
              : { y: 0, rotate: -1.8 }
          }
          transition={exiting ? exitTransition : { ...PAPER_SPRING, delay: 0.02 }}
          className={`relative z-20 gpu-layer will-change-transform ${
            fullScreen ? 'w-[88%] sm:w-[430px]' : 'w-[86%] sm:w-[355px]'
          }`}
        >
          {/* Yellow Loopy Spiral Ribbon Over Top Bar */}
          <svg
            viewBox="0 0 150 56"
            aria-hidden="true"
            className="absolute -top-6 right-[16%] w-26 sm:w-32 h-auto z-30 pointer-events-none"
            fill="none"
          >
            {/* Solid black cutout shadow */}
            <path
              d="M6 16C26 12 45 20 46 35C47 45 38 49 34 42C29 33 43 13 68 14C92 15 101 34 96 44C92 50 83 46 84 36C86 21 112 13 136 36"
              stroke="#0D0D12"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            {/* Black outline */}
            <path
              d="M10 13C30 9 49 17 50 32C51 42 42 46 38 39C33 30 47 10 72 11C96 12 105 31 100 41C96 47 87 43 88 33C90 18 116 10 140 33"
              stroke="#111115"
              strokeWidth="8.5"
              strokeLinecap="round"
            />
            {/* Golden yellow ribbon fill */}
            <path
              d="M10 13C30 9 49 17 50 32C51 42 42 46 38 39C33 30 47 10 72 11C96 12 105 31 100 41C96 47 87 43 88 33C90 18 116 10 140 33"
              stroke="#FFCA1A"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
          </svg>

          {/* Sparkles hugging the window */}
          <CutoutSparkle className="absolute -top-3 left-[36%] w-5 h-5 z-30 pointer-events-none" />
          <CutoutSparkle className="absolute -top-3.5 -right-2.5 w-6 h-6 z-30 pointer-events-none" />
          <CutoutSparkle className="absolute top-[42%] -left-6 w-5 h-5 z-30 pointer-events-none" />
          <CutoutSparkle className="absolute top-[55%] -left-4 w-3.5 h-3.5 z-30 pointer-events-none" />

          {/* Main Cutout Window Box */}
          <div
            style={{ boxShadow: '7px 8px 0px #0D0D12' }}
            className="w-full rounded-[8px] bg-[#FCEEE2] border-[2.4px] border-[#111115] overflow-hidden text-[#111115]"
          >
            {/* Pink Top Title Bar */}
            <div className="flex items-center justify-between px-3 py-2 bg-[#FF85D0] border-b-[2.2px] border-[#111115]">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded-full bg-[#FF85D0] border-[1.8px] border-[#111115]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#FFCA1A] border-[1.8px] border-[#111115]" />
                <span className="w-3.5 h-3.5 rounded-full bg-[#FCEEE2] border-[1.8px] border-[#111115]" />
              </div>

              <div className="flex items-center gap-2 text-[#111115]">
                <span className="w-3 h-[2px] bg-[#111115] translate-y-1" />
                <svg viewBox="0 0 12 12" className="w-3 h-3" fill="none">
                  <path
                    d="M1.5 1.5L10.5 10.5M10.5 1.5L1.5 10.5"
                    stroke="#111115"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* Cream Window Body + Progress Bar */}
            <div className="px-5 sm:px-7 pt-4 pb-5 flex flex-col">
              <span className="font-sans text-base sm:text-xl font-bold text-[#111115] tracking-tight mb-2.5">
                {label}
              </span>

              {/* Cutout Rounded Progress Track */}
              <div className="w-full h-7 sm:h-8 rounded-[6px] bg-[#FCEEE2] border-[2.2px] border-[#111115] overflow-hidden p-0">
                <div
                  style={{ width: `${pct}%` }}
                  className="h-full bg-[#FF85D0] border-r-[2.2px] border-[#111115] transition-[width] duration-300 ease-out"
                />
              </div>

              {/* Yellow Pill Tag */}
              <div className="mt-4 self-center px-5 py-1 rounded-[5px] bg-[#FFCA1A] border-[2px] border-[#111115] font-sans text-xs sm:text-sm font-bold text-[#111115]">
                Syncing
              </div>
            </div>
          </div>
        </motion.div>

        {/* CUTOUT 4 (MID-RIGHT): Pink "[ ↗ ]" Square Tile — Enters from BOTTOM, Exits UP */}
        <motion.div
          initial={{ y: fullScreen ? '65vh' : 260, rotate: 8 }}
          animate={
            exiting
              ? { y: fullScreen ? '-85vh' : -290, rotate: -8 }
              : { y: 0, rotate: 2 }
          }
          transition={exiting ? exitTransition : { ...PAPER_SPRING, delay: 0.07 }}
          style={{ boxShadow: '4px 5px 0px #0D0D12' }}
          className={`hidden sm:flex absolute z-30 rounded-[5px] bg-[#FF85D0] border-[2.2px] border-[#111115] items-center justify-center gpu-layer will-change-transform ${
            fullScreen
              ? 'right-[8%] top-[42%] w-12 h-12'
              : 'right-[10%] top-[44%] w-11 h-11'
          }`}
        >
          <svg viewBox="0 0 20 20" className="w-5 h-5" fill="none">
            <path
              d="M5 15L15 5M15 5H7M15 5V13"
              stroke="#111115"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>

        {/* CUTOUT 5 (BOTTOM-RIGHT): Golden Pill + Pink Cursor Arrow — Enters from BOTTOM, Exits DOWN */}
        <motion.div
          initial={{ y: fullScreen ? '70vh' : 280, rotate: -5 }}
          animate={
            exiting
              ? { y: fullScreen ? '90vh' : 310, rotate: 6 }
              : { y: 0, rotate: 0 }
          }
          transition={exiting ? exitTransition : { ...PAPER_SPRING, delay: 0.1 }}
          className={`absolute z-30 gpu-layer will-change-transform ${
            fullScreen
              ? 'right-[5%] sm:right-[4%] bottom-[10%] sm:bottom-[12%]'
              : 'right-[5%] sm:right-[6%] bottom-[11%] sm:bottom-[13%]'
          }`}
        >
          <div
            style={{ boxShadow: '5px 6px 0px #0D0D12' }}
            className="px-4 sm:px-6 py-1.5 sm:py-2 rounded-full bg-[#FFCA1A] border-[2.2px] border-[#111115] font-sans text-xs sm:text-sm font-bold text-[#111115]"
          >
            Study Hub
          </div>

          {/* Chunky Pink Cutout Mouse Pointer */}
          <svg
            viewBox="0 0 38 44"
            aria-hidden="true"
            className="absolute -bottom-5 right-3 w-7 h-8 sm:w-8 sm:h-9 pointer-events-none"
            fill="none"
          >
            <path
              d="M5 4L32 23L20 26L27 39L21 42L14 29L6 36L5 4Z"
              fill="#0D0D12"
              transform="translate(-3, 2)"
            />
            <path
              d="M7 3L34 22L22 25L29 38L23 41L16 28L8 35L7 3Z"
              fill="#FF85D0"
              stroke="#111115"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      </div>
    </div>
  );
}
