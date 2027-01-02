import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  normalizeCharacterRow,
  supabase,
  type HatKind,
  type PassHatKind,
  type StudentCharacter,
  type StudentProgress,
} from '../lib/supabase';
import {
  HAT_META_MAP,
  PASS_TIERS,
  type PassTierDefinition,
} from '../data/achievementPass';
import { Ps1SpriteAvatar } from './Ps1SpriteAvatar';

interface TvAchievementPassProps {
  character: StudentCharacter;
  progress: StudentProgress;
  onProgressUpdated: (next: StudentProgress) => void;
  onCharacterSaved: (next: StudentCharacter) => void;
  onClose: () => void;
}

const PAPER_SPRING = {
  type: 'spring' as const,
  stiffness: 295,
  damping: 25,
  mass: 0.78,
};

const CONTENT_EXIT_EASE = [0.36, 0, 0.82, 0.18] as const;
const BACKDROP_EXIT_EASE = [0.32, 0, 0.2, 1] as const;

// Staged part-by-part closing choreography: content peels away first, background curtains part last
export const PASS_CLOSE_TIMING = {
  menuButton: { duration: 0.3, delay: 0, ease: CONTENT_EXIT_EASE },
  ticketLeft: { duration: 0.34, delay: 0.06, ease: CONTENT_EXIT_EASE },
  ticketRight: { duration: 0.34, delay: 0.11, ease: CONTENT_EXIT_EASE },
  rewardTrack: { duration: 0.42, delay: 0.16, ease: CONTENT_EXIT_EASE },
  topBanner: { duration: 0.4, delay: 0.32, ease: CONTENT_EXIT_EASE },
  backdropCurtains: { duration: 0.48, delay: 0.56, ease: BACKDROP_EXIT_EASE },
  totalDurationMs: 1060,
} as const;

function CutoutSparkle({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M18 2C19.2 12.6 23.4 16.8 34 18C23.4 19.2 19.2 23.4 18 34C16.8 23.4 12.6 19.2 2 18C12.6 16.8 16.8 12.6 18 2Z"
        fill="#FDF3E7"
        stroke="#111115"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Chunky cutout padlock badge on locked Pass cards (matching reference screenshot) */
function CutoutPadlock({ gold = false }: { gold?: boolean }) {
  return (
    <svg
      viewBox="0 0 28 32"
      className="w-5 h-5.5 sm:w-6 sm:h-6.5 drop-shadow-[2px_2px_0_#0D0D12]"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 14V10C8 6.69 10.69 4 14 4C17.31 4 20 6.69 20 10V14"
        stroke="#111115"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M8 14V10C8 6.69 10.69 4 14 4C17.31 4 20 6.69 20 10V14"
        stroke={gold ? '#FFCA1A' : '#5EEAD4'}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <rect
        x="4"
        y="13"
        width="20"
        height="16"
        rx="5"
        fill={gold ? '#FFCA1A' : '#5EEAD4'}
        stroke="#111115"
        strokeWidth="2.2"
      />
      <circle cx="14" cy="20" r="2" fill="#111115" />
      <path
        d="M14 21.5V24.5"
        stroke="#111115"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Die-cut notched Season Pass ticket header */
function CutoutTicketHeader({
  title,
  subtitle,
  bg,
  textColor = '#111115',
}: {
  title: string;
  subtitle: string;
  bg: string;
  textColor?: string;
}) {
  return (
    <div
      style={{
        backgroundColor: bg,
        color: textColor,
        boxShadow: '4px 5px 0px #0D0D12',
      }}
      className="relative px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-[7px] border-[2.2px] border-[#111115] text-center select-none overflow-hidden"
    >
      {/* Left & Right ticket punch notches */}
      <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#4A3DF2] border-[2px] border-[#111115]" />
      <span className="absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-[#4A3DF2] border-[2px] border-[#111115]" />

      <div className="font-poster font-black text-xs sm:text-sm uppercase tracking-wide leading-none">
        {title}
      </div>
      <div className="font-retro text-[8.5px] sm:text-[9.5px] font-semibold opacity-80 mt-0.5 leading-none">
        {subtitle}
      </div>
    </div>
  );
}

export function TvAchievementPass({
  character,
  progress,
  onProgressUpdated,
  onCharacterSaved,
  onClose,
}: TvAchievementPassProps) {
  const [claimingTier, setClaimingTier] = useState<number | null>(null);
  const [equippingHat, setEquippingHat] = useState<PassHatKind | null>(null);
  const [previewHat, setPreviewHat] = useState<HatKind>(character.hat);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    if (isClosing) return;
    setIsClosing(true);
  };

  useEffect(() => {
    if (!isClosing) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, PASS_CLOSE_TIMING.totalDurationMs);
    return () => window.clearTimeout(timer);
  }, [isClosing, onClose]);

  useEffect(() => {
    setPreviewHat(character.hat);
  }, [character.hat]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsClosing(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const handleClaimTier = async (tierDef: PassTierDefinition) => {
    if (claimingTier !== null) return;
    setClaimingTier(tierDef.tier);

    const { data, error } = await supabase.rpc('claim_pass_tier', {
      p_tier: tierDef.tier,
    });
    setClaimingTier(null);

    if (error || !data) {
      showToast('Could not claim right now.');
      return;
    }

    const updated = data as StudentProgress;
    onProgressUpdated(updated);

    if (tierDef.kind === 'hat' && tierDef.hat) {
      setPreviewHat(tierDef.hat);
      showToast(`Unlocked ${tierDef.title}! Click Equip to wear it!`);
    } else if (tierDef.kind === 'present') {
      showToast("🎉 Mr. Revan's Present Unlocked! Show Mr. Revan!");
    } else {
      showToast(`+${tierDef.coins ?? 0} Coins added!`);
    }
  };

  const handleQuickEquipHat = async (hat: PassHatKind) => {
    if (equippingHat) return;
    setEquippingHat(hat);
    setPreviewHat(hat);

    const { data, error } = await supabase
      .from('student_characters')
      .upsert(
        {
          user_id: character.user_id,
          display_usn: character.display_usn,
          animal: character.animal,
          hat: 'none',
          equipped_hat: hat,
        },
        { onConflict: 'user_id' }
      )
      .select('user_id, display_usn, animal, hat, equipped_hat, is_hidden')
      .single();

    setEquippingHat(null);

    if (error || !data) {
      showToast('Could not equip hat.');
      return;
    }

    const saved = normalizeCharacterRow(data);
    onCharacterSaved(saved);
    showToast(`Equipped ${HAT_META_MAP[hat]?.label ?? hat}!`);
  };

  const claimedSet = new Set(progress.claimed_tiers ?? []);
  const unlockedHatsSet = new Set(progress.unlocked_hats ?? []);
  const xpPct = Math.min(100, Math.round((progress.xp_level / 25) * 100));
  const previewMeta = HAT_META_MAP[previewHat];

  const renderRewardCard = (tierDef: PassTierDefinition) => {
    const isUnlocked = progress.xp_level >= tierDef.tier;
    const isClaimed = claimedSet.has(tierDef.tier);
    const canClaim = isUnlocked && !isClaimed;
    const isHat = tierDef.kind === 'hat' && Boolean(tierDef.hat);
    const hatId = tierDef.hat;
    const isEquipped = hatId && character.hat === hatId;

    const cardBg =
      tierDef.cardTone === 'pink'
        ? '#FF85D0'
        : tierDef.cardTone === 'gold'
          ? '#FFCA1A'
          : '#38BDF8';

    const innerWellBg =
      tierDef.cardTone === 'pink'
        ? '#FCEEE2'
        : tierDef.cardTone === 'gold'
          ? '#FFF5C2'
          : '#E0F5FE';

    return (
      <div
        onMouseEnter={() => {
          if (hatId) setPreviewHat(hatId);
        }}
        style={{
          backgroundColor: cardBg,
          boxShadow: '4px 5px 0px #0D0D12',
        }}
        className={`relative w-full max-w-[176px] sm:max-w-[205px] rounded-[9px] border-[2.2px] border-[#111115] p-2 sm:p-2.5 flex flex-col items-center text-[#111115] transition-transform ${
          canClaim ? 'scale-[1.02]' : ''
        }`}
      >
        {/* Top-Right Lock Badge when Locked */}
        {!isUnlocked && (
          <div className="absolute -top-2.5 -right-2 z-20 pointer-events-none">
            <CutoutPadlock
              gold={tierDef.cardTone === 'gold' || tierDef.cardTone === 'pink'}
            />
          </div>
        )}

        {/* Top Green Cutout "Claim" Ribbon Button (matching reference screenshot!) */}
        {canClaim && (
          <button
            type="button"
            disabled={claimingTier === tierDef.tier}
            onClick={() => void handleClaimTier(tierDef)}
            style={{ boxShadow: '2px 3px 0px #0D0D12' }}
            className="w-full mb-1.5 py-1 px-2 rounded-[5px] bg-[#22C55E] hover:bg-[#4ADE80] active:translate-y-[1px] border-[2px] border-[#111115] font-poster font-black text-[11px] sm:text-xs uppercase tracking-wide text-[#07190e] cursor-pointer"
          >
            {claimingTier === tierDef.tier ? 'Claiming...' : 'Claim'}
          </button>
        )}

        {/* Claimed / Equip Hat Action Bar */}
        {isClaimed && (
          <div className="w-full mb-1.5 flex items-center justify-center gap-1">
            {isHat && hatId && unlockedHatsSet.has(hatId) ? (
              <button
                type="button"
                disabled={Boolean(isEquipped) || equippingHat === hatId}
                onClick={() => void handleQuickEquipHat(hatId)}
                className={`w-full py-0.5 px-2 rounded-[4px] border-[1.8px] border-[#111115] font-retro text-[9.5px] sm:text-[10px] font-bold uppercase tracking-tight ${
                  isEquipped
                    ? 'bg-[#111115] text-[#FFCA1A] cursor-default'
                    : 'bg-[#FCEEE2] hover:bg-white text-[#111115] cursor-pointer'
                }`}
              >
                {isEquipped
                  ? '★ Wearing'
                  : equippingHat === hatId
                    ? 'Equipping...'
                    : 'Equip Hat'}
              </button>
            ) : (
              <span className="px-2 py-0.5 rounded-[4px] bg-[#111115]/15 font-retro text-[9px] font-bold uppercase text-[#111115]">
                ✓ Claimed
              </span>
            )}
          </div>
        )}

        {/* PS1 Low-Poly 3D Rendered Icon Well */}
        <div
          style={{ backgroundColor: innerWellBg }}
          className={`w-full rounded-[6px] border-[1.8px] border-[#111115] py-1.5 px-2 flex flex-col items-center justify-center ${
            !isUnlocked ? 'opacity-80' : ''
          }`}
        >
          <img
            src={tierDef.iconUrl}
            alt={tierDef.title}
            draggable={false}
            style={{ imageRendering: 'pixelated' }}
            className="w-11 h-11 sm:w-13 sm:h-13 object-contain select-none"
          />
        </div>

        {/* Prize Title & Special Idle Subtitle */}
        <div className="mt-1.5 text-center leading-tight">
          <div className="font-poster font-black text-xs sm:text-sm tracking-tight text-[#111115]">
            {tierDef.kind === 'coins' ? `${tierDef.coins}` : tierDef.title}
          </div>
          <div className="font-retro text-[8.5px] sm:text-[9.5px] font-semibold text-[#111115]/80 mt-0.5">
            {tierDef.subtitle}
          </div>
        </div>
      </div>
    );
  };

  const regularTiers = PASS_TIERS.filter((t) => t.tier < 25);
  const finaleTier = PASS_TIERS.find((t) => t.tier === 25)!;
  const finaleUnlocked = progress.xp_level >= 25;
  const finaleClaimed = claimedSet.has(25) || progress.present_claimed;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      className={`absolute inset-0 z-25 overflow-hidden select-none flex flex-col ${
        isClosing ? 'pointer-events-none' : ''
      }`}
    >
      {/* PAPER-CUTOUT SPLIT CROSS-GRID BACKDROP (Enters first, Exits LAST after content clears!) */}
      <motion.div
        initial={{ y: '-104%' }}
        animate={{ y: isClosing ? '-105%' : '0%' }}
        transition={
          isClosing
            ? PASS_CLOSE_TIMING.backdropCurtains
            : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          backgroundImage:
            'linear-gradient(45deg, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(-45deg, rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
        className="absolute inset-x-0 top-0 h-[51%] bg-[#4A3DF2] pointer-events-none gpu-layer"
      />
      <motion.div
        initial={{ y: '104%' }}
        animate={{ y: isClosing ? '105%' : '0%' }}
        transition={
          isClosing
            ? PASS_CLOSE_TIMING.backdropCurtains
            : { duration: 0.26, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          backgroundImage:
            'linear-gradient(45deg, rgba(255,255,255,0.09) 1px, transparent 1px), linear-gradient(-45deg, rgba(255,255,255,0.09) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
        className="absolute inset-x-0 bottom-0 h-[51%] bg-[#4A3DF2] pointer-events-none gpu-layer"
      />

      {/* TOP PAPER-CUTOUT SEASON BANNER & XP LEVEL BAR (Exits UP after the reward track clears!) */}
      <motion.div
        initial={{ y: -220, rotate: -1.5, opacity: 1 }}
        animate={
          isClosing
            ? { y: -260, rotate: 2.5, opacity: 0 }
            : { y: 0, rotate: 0, opacity: 1 }
        }
        transition={
          isClosing
            ? PASS_CLOSE_TIMING.topBanner
            : { ...PAPER_SPRING, delay: 0.06 }
        }
        className="relative z-20 mx-2.5 sm:mx-4 mt-2 sm:mt-3 shrink-0 gpu-layer"
      >
        <CutoutSparkle className="hidden sm:block absolute -top-2 right-20 w-5 h-5 z-30 pointer-events-none" />

        <div
          style={{ boxShadow: '6px 7px 0px #0D0D12' }}
          className="rounded-[9px] bg-[#FCEEE2] border-[2.4px] border-[#111115] overflow-hidden text-[#111115]"
        >
          {/* Bubblegum Pink Title Strip */}
          <div className="flex items-center justify-between gap-2 px-2.5 sm:px-3.5 py-1.5 bg-[#FF85D0] border-b-[2.2px] border-[#111115]">
            <div className="flex items-center gap-2 min-w-0">
              <div className="hidden sm:flex items-center gap-1 shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[#FF85D0] border-[1.6px] border-[#111115]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FFCA1A] border-[1.6px] border-[#111115]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#FCEEE2] border-[1.6px] border-[#111115]" />
              </div>

              <span className="font-poster font-black text-xs sm:text-base uppercase tracking-wide text-[#111115] truncate">
                Season 1 · Study Pass
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Live PS1 3D Coin Counter Pill */}
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFCA1A] border-[1.8px] border-[#111115] font-retro text-[10px] sm:text-xs font-bold text-[#111115]">
                <img
                  src="/sprites/icons/coin_stack.png?v=3"
                  alt=""
                  draggable={false}
                  style={{ imageRendering: 'pixelated' }}
                  className="w-4 h-4 object-contain"
                />
                <span>{progress.coins}</span>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close Achievement Pass"
                className="w-6 h-6 rounded-[5px] bg-[#FCEEE2] hover:bg-[#FFCA1A] border-[1.8px] border-[#111115] flex items-center justify-center font-sans text-xs font-black text-[#111115] cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Cream Progress Row + Live Hat Idle Mini-Stage */}
          <div className="px-2.5 sm:px-4 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5">
            {/* Left: Ticket Icon + Level Progress Track */}
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <img
                src="/sprites/icons/pass_ticket.png?v=3"
                alt=""
                draggable={false}
                style={{ imageRendering: 'pixelated' }}
                className="w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0"
              />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between font-retro text-[9.5px] sm:text-[10.5px] font-bold text-[#111115] mb-1">
                  <span>+200 Coins/Submit · +1 LVL/Accepted</span>
                  <span>LVL {progress.xp_level} / 25</span>
                </div>

                {/* Cutout Progress Track */}
                <div className="w-full h-4 sm:h-4.5 rounded-[5px] bg-white border-[2px] border-[#111115] overflow-hidden">
                  <div
                    style={{ width: `${Math.max(4, xpPct)}%` }}
                    className="h-full bg-[#FF85D0] border-r-[2px] border-[#111115] transition-[width] duration-300"
                  />
                </div>
              </div>

              {/* Bold Circular Level Badge */}
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FFCA1A] border-[2.2px] border-[#111115] flex items-center justify-center font-poster font-black text-sm sm:text-base text-[#111115] shrink-0 shadow-[2px_2px_0_#0D0D12]">
                {progress.xp_level}
              </div>
            </div>

            {/* Right: Live Mini Idle Preview Sticker (Hover any Hat card below to preview its Special Idle!) */}
            <div className="hidden md:flex items-center gap-2 pl-2.5 border-l-[2px] border-[#111115]/15 shrink-0">
              <div className="w-11 h-11 rounded-[6px] bg-[#4A3DF2]/15 border-[1.8px] border-[#111115] flex items-center justify-center overflow-visible">
                <Ps1SpriteAvatar
                  animal={character.animal}
                  hat={previewHat}
                  size={44}
                />
              </div>
              <div className="leading-tight">
                <div className="font-poster font-black text-[11px] uppercase text-[#111115]">
                  {HAT_META_MAP[previewHat]?.label ?? 'Hat'}
                </div>
                <div className="font-retro text-[8.5px] font-semibold text-[#4A3DF2]">
                  {previewMeta?.idleLabel
                    ? `Idle: ${previewMeta.idleLabel}`
                    : 'Starter Idle'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Toast Feedback Banner */}
      {toastMsg && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.94 }}
          animate={
            isClosing
              ? { opacity: 0, scale: 0.88 }
              : { opacity: 1, y: 0, scale: 1 }
          }
          transition={isClosing ? { duration: 0.16 } : undefined}
          className="relative z-30 self-center mt-1.5 px-3 py-1 rounded-full bg-[#FFCA1A] border-[2px] border-[#111115] font-retro text-[10px] sm:text-[11px] font-bold text-[#111115] shadow-[3px_3px_0_#0D0D12]"
        >
          {toastMsg}
        </motion.div>
      )}

      {/* VERTICAL SEASON PASS TRACK (Inner parts peel away first before banner & background!) */}
      <div
        data-lenis-prevent
        className="relative z-10 flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-2.5 sm:px-5 pt-3 pb-14"
      >
        <div className="max-w-[540px] mx-auto">
          {/* Two Notched Ticket Column Headers (peel outward left & right on close!) */}
          <div className="grid grid-cols-[1fr_38px_1fr] sm:grid-cols-[1fr_48px_1fr] items-center gap-2 mb-4">
            <motion.div
              initial={{ x: -70, opacity: 0, rotate: -3 }}
              animate={
                isClosing
                  ? { x: -150, y: 26, rotate: -7, opacity: 0 }
                  : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={
                isClosing
                  ? PASS_CLOSE_TIMING.ticketLeft
                  : { ...PAPER_SPRING, delay: 0.1 }
              }
              className="gpu-layer"
            >
              <CutoutTicketHeader
                title="Special Prizes"
                subtitle="8 Idle Hats & Gold"
                bg="#FFCA1A"
              />
            </motion.div>
            <div />
            <motion.div
              initial={{ x: 70, opacity: 0, rotate: 3 }}
              animate={
                isClosing
                  ? { x: 150, y: 26, rotate: 7, opacity: 0 }
                  : { x: 0, y: 0, rotate: 0, opacity: 1 }
              }
              transition={
                isClosing
                  ? PASS_CLOSE_TIMING.ticketRight
                  : { ...PAPER_SPRING, delay: 0.12 }
              }
              className="gpu-layer"
            >
              <CutoutTicketHeader
                title="Coin Drops"
                subtitle="250 -> 1,000 Coins"
                bg="#38BDF8"
              />
            </motion.div>
          </div>

          {/* TIERS 1 .. 25 CONTENT SPINE (Glides down smoothly after ticket headers kick off) */}
          <motion.div
            initial={{ y: 260, opacity: 0 }}
            animate={
              isClosing ? { y: 360, opacity: 0 } : { y: 0, opacity: 1 }
            }
            transition={
              isClosing
                ? PASS_CLOSE_TIMING.rewardTrack
                : { ...PAPER_SPRING, delay: 0.14 }
            }
            className="gpu-layer"
          >
          {/* TIERS 1 .. 24 ALONG CENTER NUMBERED SPINE */}
          <div className="relative">
            {/* Central Dark Cutout Spine Rail */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 -translate-x-1/2 top-2 bottom-2 w-3 sm:w-3.5 rounded-full bg-[#191636] border-[2px] border-[#111115]"
            />

            <div className="flex flex-col gap-3.5 sm:gap-4 relative z-10">
              {regularTiers.map((tierDef) => {
                // Special Hats & Royal Gold Chests sit on the LEFT column; regular Coin & Cobalt Chests sit on the RIGHT column!
                const isLeftLane =
                  tierDef.kind === 'hat' || tierDef.cardTone === 'gold';
                const reached = progress.xp_level >= tierDef.tier;

                return (
                  <div
                    key={tierDef.tier}
                    className="grid grid-cols-[1fr_38px_1fr] sm:grid-cols-[1fr_48px_1fr] items-center gap-2"
                  >
                    {/* Left Lane */}
                    <div className="flex justify-end">
                      {isLeftLane ? (
                        renderRewardCard(tierDef)
                      ) : (
                        <div className="pr-1 sm:pr-2 text-right select-none">
                          <span className="inline-block px-2 py-0.5 rounded-[5px] bg-[#191636]/55 border border-white/15 font-retro text-[8.5px] sm:text-[9.5px] text-white/75">
                            Tier {tierDef.tier}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Center Numbered Milestone Node ( 1 .. 24 ) */}
                    <div className="flex items-center justify-center">
                      <div
                        style={{ boxShadow: '2px 3px 0px #0D0D12' }}
                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-[2.2px] border-[#111115] flex items-center justify-center font-poster font-black text-xs sm:text-sm ${
                          reached
                            ? 'bg-[#FFCA1A] text-[#111115]'
                            : 'bg-[#64748B] text-white'
                        }`}
                      >
                        {tierDef.tier}
                      </div>
                    </div>

                    {/* Right Lane */}
                    <div className="flex justify-start">
                      {!isLeftLane ? (
                        renderRewardCard(tierDef)
                      ) : (
                        <div className="pl-1 sm:pl-2 text-left select-none">
                          <span className="inline-block px-2 py-0.5 rounded-[5px] bg-[#FFCA1A]/20 border border-[#FFCA1A]/45 font-retro text-[8.5px] sm:text-[9.5px] font-semibold text-[#FFCA1A]">
                            {tierDef.kind === 'hat' ? '★ Special Hat' : '★ Gold Tier'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* LEVEL 25 GRAND FINALE: PRESENT FROM MR. REVAN */}
          <div className="mt-6 relative flex flex-col items-center">
            {/* Level 25 Crown Milestone Badge */}
            <div
              style={{ boxShadow: '3px 4px 0px #0D0D12' }}
              className={`z-20 -mb-3 px-4 py-1 rounded-full border-[2.4px] border-[#111115] font-poster font-black text-xs sm:text-sm uppercase tracking-wider ${
                finaleUnlocked
                  ? 'bg-[#FFCA1A] text-[#111115]'
                  : 'bg-[#64748B] text-white'
              }`}
            >
              ★ Level 25 End Goal ★
            </div>

            <div
              style={{ boxShadow: '7px 8px 0px #0D0D12' }}
              className="relative w-full rounded-[12px] bg-[#FFCA1A] border-[2.6px] border-[#111115] p-3.5 sm:p-5 text-[#111115] overflow-hidden"
            >
              <CutoutSparkle className="absolute top-2.5 left-3 w-5 h-5 pointer-events-none" />
              <CutoutSparkle className="absolute bottom-2.5 right-3 w-6 h-6 pointer-events-none" />

              {!finaleUnlocked && (
                <div className="absolute top-2.5 right-3">
                  <CutoutPadlock gold />
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3.5 sm:gap-5">
                {/* Chunky PS1 3D Wrapped Present Icon */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[10px] bg-[#FCEEE2] border-[2.2px] border-[#111115] flex items-center justify-center shrink-0 shadow-[3px_4px_0_#0D0D12]">
                  <img
                    src={finaleTier.iconUrl}
                    alt="Present from Mr. Revan"
                    draggable={false}
                    style={{ imageRendering: 'pixelated' }}
                    className="w-16 h-16 sm:w-20 sm:h-20 object-contain animate-float-subtle"
                  />
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <div className="inline-block px-2 py-0.5 rounded-[4px] bg-[#FF85D0] border-[1.8px] border-[#111115] font-retro text-[9px] sm:text-[10px] font-bold uppercase mb-1">
                    Ultimate Study Hub Reward
                  </div>
                  <h3 className="font-poster font-black text-lg sm:text-2xl uppercase leading-none tracking-tight text-[#111115]">
                    Present from Mr. Revan
                  </h3>
                  <p className="font-retro text-[10px] sm:text-xs text-[#111115]/85 mt-1 leading-snug">
                    Reach Level 25 by getting 25 studycase submissions accepted
                    by Mr. Revan (+1,000 bonus coins &amp; a real special
                    present!).
                  </p>

                  <div className="mt-3">
                    {finaleClaimed ? (
                      <div className="px-3 py-2 rounded-[6px] bg-[#22C55E] border-[2px] border-[#111115] font-retro text-[10.5px] sm:text-xs font-bold text-[#07190e] shadow-[3px_3px_0_#0D0D12]">
                        🎁 PRESENT UNLOCKED! Show this Golden Pass to Mr. Revan!
                      </div>
                    ) : finaleUnlocked ? (
                      <button
                        type="button"
                        disabled={claimingTier === 25}
                        onClick={() => void handleClaimTier(finaleTier)}
                        style={{ boxShadow: '4px 4px 0px #0D0D12' }}
                        className="px-5 py-2 rounded-[7px] bg-[#22C55E] hover:bg-[#4ADE80] border-[2.2px] border-[#111115] font-poster font-black text-sm uppercase tracking-wide text-[#07190e] cursor-pointer"
                      >
                        {claimingTier === 25
                          ? 'Opening...'
                          : "🎁 Claim Mr. Revan's Present!"}
                      </button>
                    ) : (
                      <span className="inline-block px-3 py-1 rounded-[5px] bg-[#FCEEE2] border-[1.8px] border-[#111115] font-retro text-[10px] sm:text-[11px] font-bold text-[#111115]">
                        Progress: {progress.xp_level} / 25 Levels
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
          </motion.div>
        </div>
      </div>

      {/* BOTTOM-LEFT CHUNKY CUTOUT BACK BUTTON (Exits FIRST on click!) */}
      <motion.button
        type="button"
        onClick={handleClose}
        initial={{ y: 90, opacity: 0 }}
        animate={
          isClosing
            ? { y: 96, rotate: -6, opacity: 0 }
            : { y: 0, rotate: 0, opacity: 1 }
        }
        transition={
          isClosing
            ? PASS_CLOSE_TIMING.menuButton
            : { ...PAPER_SPRING, delay: 0.18 }
        }
        style={{ boxShadow: '4px 5px 0px #0D0D12' }}
        aria-label="Back to CRT menu"
        className="absolute left-3 bottom-2.5 z-30 px-3 py-1.5 rounded-[8px] bg-[#38BDF8] hover:bg-[#7DD3FC] active:translate-y-[1px] border-[2.2px] border-[#111115] flex items-center gap-1.5 font-poster font-black text-xs uppercase text-[#111115] cursor-pointer"
      >
        <span>◀</span>
        <span>Menu</span>
      </motion.button>
    </motion.div>
  );
}
