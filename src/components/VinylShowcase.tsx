import type { StudentCharacter } from '../lib/supabase';
import { TrackLogo, type VinylIconId } from './TrackLogos';
import { Ps1SpriteAvatar } from './Ps1SpriteAvatar';

interface VinylTheme {
  discBase: string;
  discMid: string;
  discRim: string;
  stickerBg: string;
  stickerText: string;
  volTag: string;
  editionTag: string;
  coverBg: string;
  coverTextColor: string;
  coverLine1: string;
  coverLine2: string;
}

const VINYL_THEMES: Record<VinylIconId, VinylTheme> = {
  'python-coder': {
    discBase: '#1d6fd8',
    discMid: '#378ef5',
    discRim: '#0e3c7d',
    stickerBg: '#2574db',
    stickerText: '#ffffff',
    volTag: 'VOL. 01',
    editionTag: 'COBALT LP',
    coverBg: 'linear-gradient(145deg, #1d222b 0%, #11141a 100%)',
    coverTextColor: '#4da3ff',
    coverLine1: 'Python',
    coverLine2: 'Coder',
  },
  'python-gamedev': {
    discBase: '#d92121',
    discMid: '#f73b3b',
    discRim: '#7c0d0d',
    stickerBg: '#e02828',
    stickerText: '#ffffff',
    volTag: 'VOL. 02',
    editionTag: 'RUBY LP',
    coverBg: 'linear-gradient(145deg, #242428 0%, #131316 100%)',
    coverTextColor: '#ff4242',
    coverLine1: 'Game',
    coverLine2: 'Dev',
  },
  'js-dev': {
    discBase: '#d9a406',
    discMid: '#f7df1e',
    discRim: '#856000',
    stickerBg: '#f7df1e',
    stickerText: '#121316',
    volTag: 'VOL. 03',
    editionTag: 'GOLD LP',
    coverBg: 'linear-gradient(145deg, #23221e 0%, #121210 100%)',
    coverTextColor: '#f7df1e',
    coverLine1: 'Java',
    coverLine2: 'Script',
  },
  submission: {
    discBase: '#0d9488',
    discMid: '#2dd4bf',
    discRim: '#064e49',
    stickerBg: '#14b8a6',
    stickerText: '#081c1a',
    volTag: 'SIDE B',
    editionTag: 'BOTTLE LP',
    coverBg: 'linear-gradient(145deg, #182326 0%, #0f1517 100%)',
    coverTextColor: '#5eead4',
    coverLine1: 'Send',
    coverLine2: 'Letter',
  },
  profile: {
    discBase: '#7c3aed',
    discMid: '#a78bfa',
    discRim: '#431b8a',
    stickerBg: '#9333ea',
    stickerText: '#ffffff',
    volTag: 'ID CARD',
    editionTag: 'AVATAR LP',
    coverBg: 'linear-gradient(145deg, #221c2b 0%, #131019 100%)',
    coverTextColor: '#c4b5fd',
    coverLine1: 'My',
    coverLine2: 'Profile',
  },
  users: {
    discBase: '#ea580c',
    discMid: '#fb923c',
    discRim: '#7c2d12',
    stickerBg: '#f97316',
    stickerText: '#ffffff',
    volTag: 'ADMIN',
    editionTag: 'ROSTER LP',
    coverBg: 'linear-gradient(145deg, #261e1b 0%, #15110f 100%)',
    coverTextColor: '#fdba74',
    coverLine1: 'Class',
    coverLine2: 'Users',
  },
  achievement: {
    discBase: '#d99b06',
    discMid: '#ffdf38',
    discRim: '#784800',
    stickerBg: '#ffca1a',
    stickerText: '#111115',
    volTag: 'SEASON 01',
    editionTag: 'PASS LP',
    coverBg: 'linear-gradient(145deg, #2b1f47 0%, #140f24 100%)',
    coverTextColor: '#ffdf38',
    coverLine1: 'Study',
    coverLine2: 'Pass',
  },
  help: {
    discBase: '#e11d48',
    discMid: '#fb7185',
    discRim: '#881337',
    stickerBg: '#f43f5e',
    stickerText: '#ffffff',
    volTag: 'DIRECT DM',
    editionTag: 'MENTOR LP',
    coverBg: 'linear-gradient(145deg, #281924 0%, #140d13 100%)',
    coverTextColor: '#fda4af',
    coverLine1: 'Ask',
    coverLine2: 'Revan',
  },
};

interface VinylShowcaseProps {
  trackId: VinylIconId;
  /** Optional character sprite featured as cover art on the Profile vinyl sleeve */
  character?: StudentCharacter | null;
  /** Optional pill badge (e.g. unclaimed pass rewards count) */
  badgeText?: string | null;
}

export function VinylShowcase({
  trackId,
  character,
  badgeText,
}: VinylShowcaseProps) {
  const theme = VINYL_THEMES[trackId];

  return (
    /* Scaled cleanly for 2x2 grid inside the CRT screen */
    <div className="relative w-[110px] h-[78px] sm:w-[180px] sm:h-[127px] md:w-[206px] md:h-[145px] select-none">
      {/* COLORED VINYL DISC (Peeks out right; slides out slightly further & spins gently on hover) */}
      <div
        style={{
          width: '67%',
          height: '95%',
          top: '2.5%',
          left: '31.5%',
        }}
        className="absolute z-0 rounded-full gpu-layer transition-transform duration-300 ease-out group-hover:translate-x-[10%] group-hover:rotate-[20deg]"
      >
        <div
          className="relative w-full h-full rounded-full overflow-hidden"
          style={{
            background: `radial-gradient(circle, ${theme.discMid} 0%, ${theme.discBase} 66%, ${theme.discRim} 100%)`,
            boxShadow:
              '0 8px 18px rgba(0, 0, 0, 0.52), inset 0 0 0 1.5px rgba(255, 255, 255, 0.18)',
          }}
        >
          {/* Realistic Anisotropic Vinyl Light Reflection Wedges */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'conic-gradient(from 28deg, rgba(255,255,255,0) 0deg, rgba(255,255,255,0.26) 24deg, rgba(255,255,255,0) 52deg, rgba(0,0,0,0.14) 130deg, rgba(255,255,255,0) 180deg, rgba(255,255,255,0.24) 204deg, rgba(255,255,255,0) 232deg, rgba(0,0,0,0.14) 315deg, rgba(255,255,255,0) 360deg)',
            }}
          />

          {/* Concentric Vinyl Micro-Grooves SVG */}
          <svg
            viewBox="0 0 200 200"
            className="absolute inset-0 w-full h-full pointer-events-none"
            fill="none"
          >
            <circle cx="100" cy="100" r="95" stroke="#000000" strokeOpacity="0.28" strokeWidth="1.6" />
            <circle cx="100" cy="100" r="87" stroke="#FFFFFF" strokeOpacity="0.14" strokeWidth="0.9" />
            <circle cx="100" cy="100" r="78" stroke="#000000" strokeOpacity="0.2" strokeWidth="1" />
            <circle cx="100" cy="100" r="69" stroke="#FFFFFF" strokeOpacity="0.13" strokeWidth="0.9" />
            <circle cx="100" cy="100" r="60" stroke="#000000" strokeOpacity="0.22" strokeWidth="1" />
            <circle cx="100" cy="100" r="48" stroke="#000000" strokeOpacity="0.28" strokeWidth="1.2" />
          </svg>

          {/* Center Record Artwork Label */}
          <div
            className="absolute inset-[33.5%] rounded-full overflow-hidden flex flex-col items-center justify-center border border-black/35"
            style={{ background: theme.coverBg }}
          >
            <span
              className="font-editorial italic text-[8px] sm:text-[11px] leading-none tracking-tight select-none"
              style={{ color: theme.coverTextColor }}
            >
              {theme.coverLine1}
            </span>
            <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#0b0d12] border border-black/60 mt-0.5" />
          </div>
        </div>
      </div>

      {/* SQUARE ALBUM COVER SLEEVE (Front Left) */}
      <div
        style={{
          width: '70.4%',
          height: '100%',
          background: theme.coverBg,
          boxShadow:
            '6px 0 14px rgba(0, 0, 0, 0.52), 0 10px 20px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
        }}
        className="relative z-10 rounded-[2px] overflow-hidden border border-white/12 gpu-layer"
      >
        {/* Cardboard Jacket Spine Crease on Left */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[4.5%] w-[2px] bg-gradient-to-r from-black/45 to-white/10 pointer-events-none z-20"
        />

        {/* Subtle Halftone Texture inside Sleeve */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255, 255, 255, 0.35) 0.75px, transparent 0.75px)',
            backgroundSize: '5px 5px',
          }}
        />

        {/* Top-Left Limited-Edition Hype Sticker */}
        <div
          style={{
            backgroundColor: theme.stickerBg,
            color: theme.stickerText,
          }}
          className="absolute top-1.5 left-2 sm:top-2 sm:left-2.5 z-20 px-1 py-0.5 rounded-[2px] leading-none text-center shadow-xs"
        >
          <div className="font-retro text-[4.5px] sm:text-[5.5px] font-bold tracking-wider uppercase">
            {theme.volTag}
          </div>
          <div className="font-retro text-[4px] sm:text-[5px] font-semibold tracking-wider uppercase opacity-90 mt-[1px]">
            {theme.editionTag}
          </div>
        </div>

        {/* Optional Notification Cutout Pill on Top-Right of Sleeve */}
        {badgeText && (
          <div className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 z-30 px-1.5 py-0.5 rounded-full bg-[#22C55E] border-[1.5px] border-[#111115] font-retro text-[6px] sm:text-[8px] font-bold text-[#07190e] leading-none shadow-xs">
            {badgeText}
          </div>
        )}

        {/* Cover Centerpiece Artwork (Live PS1 Avatar on Profile vinyl, sharp emblem on others) */}
        {trackId === 'profile' && character ? (
          <div className="absolute inset-0 flex items-center justify-center pt-1 pb-2 opacity-95">
            <div className="sm:hidden">
              <Ps1SpriteAvatar
                animal={character.animal}
                hat={character.hat}
                size={58}
              />
            </div>
            <div className="hidden sm:block">
              <Ps1SpriteAvatar
                animal={character.animal}
                hat={character.hat}
                size={94}
              />
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-3.5 sm:p-5 opacity-90">
            <div className="w-full h-full">
              <TrackLogo trackId={trackId} />
            </div>
          </div>
        )}

        {/* Overlaid Editorial Serif Display Title */}
        <div className="absolute inset-x-2 sm:inset-x-2.5 bottom-1.5 sm:bottom-2.5 z-20 pointer-events-none flex flex-col items-start">
          <span
            className="font-editorial italic text-base sm:text-[26px] md:text-[30px] leading-[0.82] tracking-tight"
            style={{
              color: theme.coverTextColor,
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.72)',
            }}
          >
            {theme.coverLine1}
          </span>
          <span
            className="font-editorial italic text-base sm:text-[26px] md:text-[30px] leading-[0.85] tracking-tight ml-2 sm:ml-3.5"
            style={{
              color: '#ffffff',
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.72)',
            }}
          >
            {theme.coverLine2}
          </span>
        </div>
      </div>
    </div>
  );
}
