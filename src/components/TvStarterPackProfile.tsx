import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  normalizeCharacterRow,
  supabase,
  type AnimalKind,
  type HatKind,
  type StudentCharacter,
  type StudentProgress,
} from '../lib/supabase';
import {
  HAT_CATALOG,
  HAT_META_MAP,
  isStarterHat,
  type HatCatalogItem,
} from '../data/achievementPass';
import { Ps1SpriteAvatar } from './Ps1SpriteAvatar';

const ANIMALS: { id: AnimalKind; label: string }[] = [
  { id: 'cat', label: 'Cat' },
  { id: 'dog', label: 'Dog' },
  { id: 'snake', label: 'Snake' },
  { id: 'mouse', label: 'Mouse' },
];

/** Renders either the PS1 3D rendered hat PNG icon or the dashed 'Bare' circle */
function HatAccessoryIcon({ item }: { item: HatCatalogItem }) {
  if (!item.iconUrl) {
    return (
      <svg viewBox="0 0 36 28" className="w-7 h-6" fill="none">
        <circle
          cx="18"
          cy="14"
          r="8"
          stroke="#064E3B"
          strokeOpacity="0.65"
          strokeWidth="2"
          strokeDasharray="3 2.5"
        />
      </svg>
    );
  }
  return (
    <img
      src={item.iconUrl}
      alt={item.label}
      draggable={false}
      style={{ imageRendering: 'pixelated' }}
      className="w-7 h-7 object-contain select-none"
    />
  );
}

/** 5-point textured collectible star inside the main figure blister */
function BlisterStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <polygon
        points="20,2 25,14 38,15 28,24 31,37 20,30 9,37 12,24 2,15 15,14"
        fill="#EB5638"
        stroke="#8C2612"
        strokeWidth="1.5"
      />
    </svg>
  );
}

/** Retail packaging barcode top-left */
function RetailBarcode({ idText }: { idText: string }) {
  const widths = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2];
  let x = 0;
  return (
    <div className="flex flex-col items-center select-none">
      <svg viewBox="0 0 56 22" className="w-13 sm:w-16 h-5 sm:h-6" fill="none">
        {widths.map((w, idx) => {
          const curX = x;
          x += w + 1.1;
          return (
            <rect
              key={idx}
              x={curX}
              y="0"
              width={w * 0.85}
              height="22"
              fill="#141414"
            />
          );
        })}
      </svg>
      <span className="font-sans text-[7.5px] sm:text-[8.5px] font-semibold text-[#1c1917] leading-none mt-0.5 tracking-tight">
        {idText ? `ID ${idText}` : 'Made in StudyHub'}
      </span>
    </div>
  );
}

interface TvStarterPackProfileProps {
  userId: string;
  timedoorUsn: string;
  isAdmin: boolean;
  adminNickname?: string | null;
  character: StudentCharacter | null;
  progress: StudentProgress | null;
  onSaved: (char: StudentCharacter) => void;
  onBackToMenu: () => void;
  onOpenAdminCourses: () => void;
  onSignOut: () => void;
}

export function TvStarterPackProfile({
  userId,
  timedoorUsn,
  isAdmin,
  adminNickname = null,
  character,
  progress,
  onSaved,
  onBackToMenu,
  onOpenAdminCourses,
  onSignOut,
}: TvStarterPackProfileProps) {
  const lockedByAdmin = Boolean(adminNickname && !isAdmin);
  const [draftName, setDraftName] = useState(
    adminNickname || character?.display_usn || ''
  );
  const [draftAnimal, setDraftAnimal] = useState<AnimalKind>(
    character?.animal ?? 'cat'
  );
  const [draftHat, setDraftHat] = useState<HatKind>(character?.hat ?? 'cap');
  const [previewWalk, setPreviewWalk] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (adminNickname) {
      setDraftName(adminNickname);
    } else if (character) {
      setDraftName(character.display_usn);
    }
    if (character) {
      setDraftAnimal(character.animal);
      setDraftHat(character.hat);
    }
  }, [character, adminNickname]);

  useEffect(() => {
    if (!character) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBackToMenu();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [character, onBackToMenu]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = (adminNickname || draftName).trim();
    if (trimmed.length < 2 || trimmed.length > 18) {
      setErrorMsg('Name: 2–18 chars');
      return;
    }

    setSaving(true);
    const legacyHat = isStarterHat(draftHat) ? draftHat : 'none';
    const { data, error } = await supabase
      .from('student_characters')
      .upsert(
        {
          user_id: userId,
          display_usn: trimmed,
          animal: draftAnimal,
          hat: legacyHat,
          equipped_hat: draftHat,
        },
        { onConflict: 'user_id' }
      )
      .select('user_id, display_usn, animal, hat, equipped_hat, is_hidden')
      .single();
    setSaving(false);

    if (error || !data) {
      setErrorMsg('Save failed, retry');
      return;
    }

    onSaved(normalizeCharacterRow(data));
  };

  const unlockedSet = new Set(progress?.unlocked_hats ?? []);
  const draftHatMeta = HAT_META_MAP[draftHat];

  return (
    <motion.div
      data-lenis-prevent
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.22, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.22, ease: 'easeIn' } }}
      onClick={(e) => {
        if (e.target === e.currentTarget && character) {
          onBackToMenu();
        }
      }}
      className="absolute inset-0 z-20 bg-[#080a0f]/82 flex items-center justify-center overflow-y-auto px-[2.5%] py-[4.5%] p-1.5 sm:p-3"
    >
      <motion.form
        onSubmit={handleSave}
        initial={{ opacity: 0, scale: 0.88, y: 24, rotate: -1.4 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          rotate: 0,
          transition: {
            type: 'spring',
            stiffness: 360,
            damping: 26,
            mass: 0.78,
          },
        }}
        exit={{
          opacity: 0,
          scale: 0.88,
          y: 26,
          rotate: 1.4,
          transition: { duration: 0.21, ease: [0.4, 0, 1, 1] },
        }}
        className="relative w-full max-w-[495px] my-auto flex flex-col items-center gpu-layer"
      >
        {/* TOP RETAIL PEG-HOOK HANG TAB */}
        <div className="w-24 sm:w-28 h-4 sm:h-5 bg-[#ffe02e] rounded-t-[10px] flex items-center justify-center pt-1 shadow-[inset_0_2px_0_rgba(255,252,196,0.85)] -mb-[1px] relative z-10">
          {/* Punched Euro-Slot Cutout showing dark CRT behind */}
          <div className="w-11 sm:w-13 h-2 sm:h-2.5 rounded-full bg-[#0c0e13] shadow-[inset_0_1px_2px_rgba(0,0,0,0.9),0_1px_0_rgba(255,252,196,0.75)]" />
        </div>

        {/* DIE-CUT YELLOW STARTER PACK CARD */}
        <div className="w-full starter-card-yellow rounded-[18px] sm:rounded-[22px] p-2.5 sm:p-3.5 text-[#171717]">
          {/* Header Row: Barcode + Coins/Level | Sticker "to @name" + "2026 starter pack" */}
          <div className="flex items-center justify-between gap-2 px-1 pb-2 sm:pb-2.5">
            <div className="flex items-center gap-2">
              <RetailBarcode idText={timedoorUsn} />
              {progress && !isAdmin && (
                <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-[6px] bg-[#171717] text-white font-retro text-[9.5px] font-semibold select-none">
                  <img
                    src="/sprites/icons/coin_stack.png?v=3"
                    alt=""
                    style={{ imageRendering: 'pixelated' }}
                    className="w-3.5 h-3.5 object-contain"
                  />
                  <span className="text-[#ffe02e]">{progress.coins}</span>
                  <span className="text-white/40">·</span>
                  <span>LV.{progress.xp_level}</span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <span className="hidden sm:inline font-poster font-black text-base md:text-lg tracking-tight text-[#2563EB] sticker-outline-sm truncate max-w-[140px]">
                to {draftName.trim() || 'student'}
              </span>

              <div className="flex flex-col items-end leading-none select-none">
                <span className="font-poster font-black text-xl sm:text-3xl tracking-tight text-[#2563EB] sticker-outline">
                  2026
                </span>
                <span className="font-poster font-black text-[11px] sm:text-sm uppercase tracking-tight text-[#E13827] sticker-outline-sm -mt-0.5">
                  starter pack
                </span>
              </div>
            </div>
          </div>

          {/* MOLDED PLASTIC BLISTER COMPARTMENTS GRID */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.16fr_0.94fr] gap-2 sm:gap-2.5 items-stretch">
            {/* LEFT COLUMN: 3 Molded Blister Trays */}
            <div className="flex flex-col gap-2">
              {/* Compartment 1: Polaroid Name Tape + 4 Animal Mini-Figures */}
              <div className="blister-cavity rounded-[12px] p-2 sm:p-2.5 flex flex-col gap-2">
                {/* Polaroid White Frame around Username Input */}
                <div className="bg-[#f8fafc] rounded-[4px] p-1.5 shadow-xs border border-black/15">
                  <div className="flex items-center justify-between text-[8.5px] font-retro uppercase text-[#475569] px-0.5 mb-0.5">
                    <span>
                      {lockedByAdmin
                        ? 'Nickname (by Mr. Revan)'
                        : 'Username (USN)'}
                    </span>
                    {errorMsg && (
                      <span className="text-[#dc2626] font-semibold">
                        {errorMsg}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    maxLength={18}
                    readOnly={lockedByAdmin}
                    value={draftName}
                    onChange={(e) => {
                      if (!lockedByAdmin) setDraftName(e.target.value);
                    }}
                    placeholder="type your usn..."
                    title={
                      lockedByAdmin
                        ? 'Nickname diberikan oleh Mr. Revan'
                        : undefined
                    }
                    className={`w-full px-2 py-1 rounded-[2px] bg-[#EB5335] text-white placeholder:text-white/70 font-poster font-extrabold text-xs sm:text-sm tracking-wide uppercase text-center focus:outline-none ${
                      lockedByAdmin
                        ? 'opacity-92 cursor-not-allowed'
                        : 'focus:ring-2 focus:ring-[#171717]'
                    }`}
                  />
                </div>

                {/* 4 Animal Figure Blister Slots */}
                <div className="grid grid-cols-4 gap-1 relative z-10">
                  {ANIMALS.map((a) => {
                    const active = draftAnimal === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => setDraftAnimal(a.id)}
                        className={`flex flex-col items-center py-1 px-0.5 rounded-[7px] cursor-pointer transition-all ${
                          active
                            ? 'bg-[#ffe02e] text-[#141414] shadow-xs scale-[1.03]'
                            : 'bg-[#075e50]/45 text-white/90 hover:bg-[#075e50]/75'
                        }`}
                      >
                        <Ps1SpriteAvatar
                          animal={a.id}
                          hat="none"
                          size={34}
                        />
                        <span className="font-retro text-[8.5px] sm:text-[9px] font-semibold leading-none mt-0.5">
                          {a.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compartment 2: Starter + Achievement Pass Hat Accessories Blister Tray */}
              <div className="blister-cavity rounded-[12px] px-2 py-1.5 sm:py-2 flex flex-col gap-1">
                <div className="flex items-center justify-between font-retro text-[8px] uppercase text-[#022c25]/85 px-0.5 relative z-10">
                  <span>Hats ({5 + unlockedSet.size}/{HAT_CATALOG.length})</span>
                  <span>★ = Special Idle</span>
                </div>

                <div
                  data-lenis-prevent
                  className="grid grid-cols-5 gap-1 max-h-[88px] sm:max-h-[104px] overflow-y-auto relative z-10"
                >
                  {HAT_CATALOG.map((h) => {
                    const isUnlocked =
                      h.unlockTier === 0 ||
                      isAdmin ||
                      unlockedSet.has(h.id);
                    const active = draftHat === h.id;
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => {
                          if (!isUnlocked) {
                            setErrorMsg(`Pass Lv.${h.unlockTier}`);
                            return;
                          }
                          setErrorMsg(null);
                          setDraftHat(h.id);
                        }}
                        title={
                          isUnlocked
                            ? h.idleLabel
                              ? `${h.label} — Special Idle: ${h.idleLabel}`
                              : h.label
                            : `Unlock at Achievement Pass Level ${h.unlockTier}`
                        }
                        className={`relative flex flex-col items-center justify-center py-1 px-0.5 rounded-[7px] transition-all ${
                          active
                            ? 'bg-[#ffe02e] text-[#141414] shadow-xs scale-[1.03] cursor-pointer'
                            : isUnlocked
                              ? 'bg-[#075e50]/45 text-white/95 hover:bg-[#075e50]/75 cursor-pointer'
                              : 'bg-[#04382f]/55 text-white/45 cursor-not-allowed'
                        }`}
                      >
                        <div className={isUnlocked ? '' : 'opacity-40 grayscale'}>
                          <HatAccessoryIcon item={h} />
                        </div>
                        <span className="font-retro text-[7.5px] sm:text-[8px] font-semibold leading-none mt-0.5 truncate max-w-full">
                          {isUnlocked ? h.label : `Lv.${h.unlockTier}`}
                        </span>
                        {h.idleLabel && isUnlocked && (
                          <span className="absolute top-0.5 right-1 text-[8px] leading-none text-[#facc15] drop-shadow">
                            ★
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compartment 3: Bottom Blister Note + Starter Pack Actions */}
              <div className="blister-cavity rounded-[12px] p-2 sm:p-2.5 flex flex-col justify-between gap-2 flex-1">
                <p className="font-sans text-[9.5px] sm:text-[10.5px] leading-snug text-[#032b24] font-medium relative z-10">
                  Pick your figure &amp; hat to roam the Study Hub lawn with
                  classmates and ship studycases!
                </p>

                <div className="flex flex-wrap items-center gap-1.5 relative z-10">
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex-1 py-1.5 px-2.5 rounded-[6px] bg-[#ffe02e] hover:bg-[#ffea61] border-[1.5px] border-[#171717] font-poster font-black text-[11px] sm:text-xs uppercase tracking-wide text-[#171717] cursor-pointer shadow-[0_2px_0_#171717] active:translate-y-[1px]"
                  >
                    {saving ? 'Packing...' : 'Save Pack'}
                  </button>

                  {character && (
                    <button
                      type="button"
                      onClick={onBackToMenu}
                      className="py-1.5 px-2 rounded-[6px] bg-white/90 hover:bg-white border-[1.5px] border-[#171717] font-retro text-[9.5px] sm:text-[10px] font-semibold text-[#171717] cursor-pointer shadow-[0_2px_0_#171717]"
                    >
                      Menu
                    </button>
                  )}

                  {isAdmin && character && (
                    <button
                      type="button"
                      onClick={onOpenAdminCourses}
                      className="py-1.5 px-2 rounded-[6px] bg-[#2563EB] hover:bg-[#3b82f6] border-[1.5px] border-[#171717] font-retro text-[9.5px] sm:text-[10px] font-semibold text-white cursor-pointer shadow-[0_2px_0_#171717]"
                    >
                      Courses
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="py-1.5 px-2 rounded-[6px] bg-[#E13827] hover:bg-[#ef4444] border-[1.5px] border-[#171717] font-retro text-[9.5px] sm:text-[10px] font-semibold text-white cursor-pointer shadow-[0_2px_0_#171717]"
                  >
                    Logout
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Tall Main Action-Figure Showcase Blister */}
            <div
              onClick={() => setPreviewWalk((w) => !w)}
              title="Click figure to toggle walk / idle pose"
              className="blister-cavity rounded-[14px] p-2 sm:p-3 flex flex-col items-center justify-center min-h-[155px] sm:min-h-[275px] cursor-pointer group select-none overflow-hidden"
            >
              {/* Collectible Star Stickers inside the Figure Blister */}
              <BlisterStar className="absolute top-4 left-3 w-6 h-6 sm:w-8 sm:h-8 -rotate-12 pointer-events-none z-10" />
              <BlisterStar className="absolute bottom-9 right-3 w-6 h-6 sm:w-8 sm:h-8 rotate-12 pointer-events-none z-10" />
              <BlisterStar className="hidden sm:block absolute bottom-14 left-4 w-4 h-4 rotate-6 pointer-events-none z-10" />

              {/* Main Low-Poly Action Figure */}
              <div className="relative z-10 transition-transform duration-200 group-hover:scale-105">
                <div className="sm:hidden">
                  <Ps1SpriteAvatar
                    animal={draftAnimal}
                    hat={draftHat}
                    isWalking={previewWalk}
                    size={112}
                  />
                </div>
                <div className="hidden sm:block">
                  <Ps1SpriteAvatar
                    animal={draftAnimal}
                    hat={draftHat}
                    isWalking={previewWalk}
                    size={164}
                  />
                </div>
              </div>

              <span className="relative z-10 mt-1 px-2 py-0.5 rounded-full bg-[#064e40]/65 font-retro text-[8.5px] sm:text-[9.5px] text-white/90 text-center">
                {previewWalk
                  ? '★ walking (tap)'
                  : draftHatMeta?.idleLabel
                    ? `★ ${draftHatMeta.idleLabel} (tap)`
                    : '★ idle (tap)'}
              </span>
            </div>
          </div>
        </div>
      </motion.form>
    </motion.div>
  );
}
