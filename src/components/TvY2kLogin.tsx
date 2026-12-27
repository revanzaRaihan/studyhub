import { useState } from 'react';
import { motion } from 'framer-motion';

/** 4-point Y2K white sparkle star */
function Sparkle4({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <path
        d="M20 0C21.2 13.5 26.5 18.8 40 20C26.5 21.2 21.2 26.5 20 40C18.8 26.5 13.5 21.2 0 20C13.5 18.8 18.8 13.5 20 0Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

/** Wobbly bubblegum-pink squiggly smiley sticker overlapping bottom-right of window */
function WobblySmileySticker({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 130 130" className={className} fill="none" aria-hidden="true">
      {/* Outer soft pink die-cut rim */}
      <path
        d="M65 7C75 7 80 15 89 14C99 13 107 19 108 29C109 38 119 42 121 51C123 61 116 68 119 78C122 87 116 97 107 100C98 103 95 114 86 116C76 118 69 111 60 114C50 117 40 114 36 105C32 96 20 95 16 86C12 77 18 68 14 59C10 50 14 39 23 35C32 31 33 19 42 15C51 11 56 7 65 7Z"
        fill="#FF7BC4"
      />
      {/* Inner black contour line */}
      <path
        d="M65 13C73 13 78 20 87 19C95 18 102 23 103 31C104 40 113 43 115 52C117 60 110 67 113 76C115 84 110 92 102 95C94 98 91 107 83 109C75 111 69 105 60 108C52 110 43 108 40 100C36 92 25 91 22 83C18 75 24 67 20 59C17 51 20 42 28 38C36 35 37 24 45 21C53 17 57 13 65 13Z"
        fill="#FF66B8"
        stroke="#111111"
        strokeWidth="2.4"
      />
      {/* Tilted oval black eyes */}
      <ellipse
        cx="56"
        cy="49"
        rx="4.8"
        ry="12.5"
        transform="rotate(9 56 49)"
        fill="#111111"
      />
      <ellipse
        cx="77"
        cy="51"
        rx="4.8"
        ry="12.5"
        transform="rotate(9 77 51)"
        fill="#111111"
      />
      {/* Squiggly melting smile */}
      <path
        d="M39 67C37 73 41 79 47 78C53 77 54 86 60 86C66 86 69 79 75 81C81 83 86 78 86 73C86 69 92 69 93 65"
        stroke="#111111"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface TvY2kLoginProps {
  onAuthenticate: (
    usn: string,
    password: string
  ) => Promise<string | null>;
}

export function TvY2kLogin({ onAuthenticate }: TvY2kLoginProps) {
  const [usnInput, setUsnInput] = useState('');
  const [pwInput, setPwInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const cleanUsn = usnInput.trim();
    const cleanPw = pwInput.trim();

    if (!/^\d{8}$/.test(cleanUsn)) {
      setLoginError('Enter the last 8 digits of your Timedoor USN.');
      return;
    }
    if (cleanPw !== cleanUsn) {
      setLoginError('Password must match your 8-digit Timedoor USN.');
      return;
    }

    setSubmitting(true);
    const err = await onAuthenticate(cleanUsn, cleanPw);
    setSubmitting(false);

    if (err) {
      setLoginError(err);
      return;
    }

    setUsnInput('');
    setPwInput('');
  };

  return (
    <div
      data-lenis-prevent
      className="absolute inset-0 overflow-hidden bg-[#4E84F7] flex items-center justify-center p-3 sm:p-6 select-none"
    >
      {/* Y2K White Graph Grid Background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-55"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.65) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.65) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />

      {/* Top-Left Vector Selection Bounding Box with Square Handles */}
      <div
        aria-hidden="true"
        className="hidden sm:block absolute top-[9%] left-[6%] w-[30%] h-[44%] border-[1.8px] border-[#111111] pointer-events-none"
      >
        <span className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-[#111111]" />
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-[#111111]" />
        <span className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-[#111111]" />
        <span className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-[#111111]" />
        <span className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-[#111111]" />
      </div>

      {/* Scatter 4-Point White Sparkles */}
      <Sparkle4 className="absolute top-[7%] left-[19%] w-7 h-7 sm:w-10 sm:h-10 pointer-events-none" />
      <Sparkle4 className="absolute top-[20%] left-[3%] w-5 h-5 sm:w-7 sm:h-7 pointer-events-none" />
      <Sparkle4 className="absolute top-[10%] right-[22%] w-6 h-6 sm:w-9 sm:h-9 pointer-events-none" />
      <Sparkle4 className="absolute top-[7%] right-[31%] w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 pointer-events-none" />
      <Sparkle4 className="absolute top-[24%] right-[5%] w-5 h-9 sm:w-7 sm:h-13 pointer-events-none" />
      <Sparkle4 className="absolute bottom-[19%] right-[7%] w-4 h-4 sm:w-5 sm:h-5 pointer-events-none" />

      {/* Bottom-Left Sunny Yellow Spiky Starburst */}
      <svg
        viewBox="0 0 180 180"
        aria-hidden="true"
        className="absolute -bottom-5 left-[2%] w-28 h-28 sm:w-44 sm:h-44 pointer-events-none"
        fill="none"
      >
        <polygon
          points="72,6 86,64 134,36 102,80 172,96 104,104 128,168 82,116 42,162 60,106 4,114 56,84 22,42 68,66"
          fill="#FFF44F"
        />
      </svg>

      {/* Bottom-Right Slinky / Spiral Wire Loops */}
      <svg
        viewBox="0 0 340 80"
        aria-hidden="true"
        className="hidden sm:block absolute -bottom-4 right-0 w-[58%] h-16 pointer-events-none"
        fill="none"
      >
        {Array.from({ length: 15 }).map((_, idx) => (
          <ellipse
            key={idx}
            cx={34 + idx * 20}
            cy="58"
            rx="24"
            ry="46"
            stroke="#111111"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      {/* CENTRAL POP-OS RETRO LOGIN WINDOW WRAPPER */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[390px] sm:max-w-[430px]"
      >
        {/* Peeking Acid-Lime Puffy Cloud Above Top-Left/Center of Window */}
        <svg
          viewBox="0 0 150 75"
          aria-hidden="true"
          className="absolute -top-9 sm:-top-12 left-[24%] w-24 sm:w-32 h-auto pointer-events-none -z-10"
          fill="none"
        >
          <path
            d="M28 66C14 66 5 57 5 45C5 34 14 25 26 25C28 25 30 25.3 32 26C35 12 47 4 61 4C74 4 85 11 89 22C94 19 99 18 105 18C121 18 134 30 134 45C134 58 123 66 108 66H28Z"
            fill="#B8FF1A"
            stroke="#111111"
            strokeWidth="2.4"
          />
        </svg>

        {/* Main White Window with Pink Titlebar + Hard Black Offset Shadow */}
        <div
          style={{ boxShadow: '7px 8px 0px #111111' }}
          className="w-full rounded-[9px] bg-white border-[2.2px] border-[#111111] overflow-hidden text-[#111111]"
        >
          {/* Bubblegum Pink Window Title Bar */}
          <div className="flex items-center justify-between px-3 py-1.5 sm:py-2 bg-[#FF63B6] border-b-[2.2px] border-[#111111]">
            <span className="font-retro text-[10.5px] sm:text-xs font-bold tracking-tight text-[#111111] uppercase">
              login.exe
            </span>

            {/* 3 Classic Square Window Controls: [ _ ] [ □ ] [ X ] */}
            <div className="flex items-center gap-1.5">
              <span className="w-5 h-5 sm:w-6 sm:h-6 bg-white border-[1.8px] border-[#111111] flex items-end justify-center pb-1">
                <span className="w-2.5 h-[1.8px] bg-[#111111]" />
              </span>
              <span className="w-5 h-5 sm:w-6 sm:h-6 bg-white border-[1.8px] border-[#111111] flex items-center justify-center">
                <span className="w-2.5 h-2.5 border-[1.8px] border-[#111111]" />
              </span>
              <span className="w-5 h-5 sm:w-6 sm:h-6 bg-white border-[1.8px] border-[#111111] flex items-center justify-center">
                <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="none">
                  <path
                    d="M2 2L10 10M10 2L2 10"
                    stroke="#111111"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </div>
          </div>

          {/* Crisp White Login Form Body */}
          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-6 pr-8 sm:pr-12 flex flex-col gap-2.5 sm:gap-3.5"
          >
            <div>
              <label className="block font-retro text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                Timedoor USN (Last 8 Digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={8}
                value={usnInput}
                onChange={(e) => setUsnInput(e.target.value.replace(/\D/g, ''))}
                placeholder="10000001"
                autoComplete="username"
                className="w-full px-3 py-1.5 sm:py-2 rounded-[5px] bg-[#F8FAFC] border-[2px] border-[#111111] focus:bg-[#FFFDE7] focus:outline-none font-retro text-xs sm:text-sm font-semibold text-[#111111] placeholder:text-[#94A3B8] tracking-widest"
              />
            </div>

            <div>
              <label className="block font-retro text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#111111] mb-1">
                Password
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={8}
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                className="w-full px-3 py-1.5 sm:py-2 rounded-[5px] bg-[#F8FAFC] border-[2px] border-[#111111] focus:bg-[#FFFDE7] focus:outline-none font-retro text-xs sm:text-sm font-semibold text-[#111111] placeholder:text-[#94A3B8] tracking-widest"
              />
            </div>

            {loginError && (
              <div className="font-retro text-[10.5px] font-semibold text-[#D92D20] leading-snug">
                {loginError}
              </div>
            )}

            <div className="pt-0.5">
              <button
                type="submit"
                disabled={submitting}
                style={{ boxShadow: '3px 3px 0px #111111' }}
                className="px-5 py-1.5 sm:py-2 rounded-[5px] bg-[#B8FF1A] hover:bg-[#c6ff47] active:translate-x-[2px] active:translate-y-[2px] disabled:opacity-50 border-[2px] border-[#111111] font-retro text-xs font-bold uppercase tracking-wider text-[#111111] cursor-pointer transition-transform"
              >
                {submitting ? 'Checking...' : 'Enter Hub →'}
              </button>
            </div>
          </form>
        </div>

        {/* Wobbly Bubblegum-Pink Smiley Sticker Overlapping Bottom-Right Edge */}
        <WobblySmileySticker className="pointer-events-none absolute -bottom-5 -right-4 sm:-bottom-7 sm:-right-6 w-18 h-18 sm:w-24 sm:h-24 z-20" />
      </motion.div>
    </div>
  );
}
