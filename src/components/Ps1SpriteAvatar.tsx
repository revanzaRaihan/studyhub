import { useEffect, useState } from 'react';
import type { AnimalKind, HatKind } from '../lib/supabase';
import { HAT_META_MAP } from '../data/achievementPass';

interface Ps1SpriteAvatarProps {
  animal: AnimalKind;
  hat: HatKind;
  isWalking?: boolean;
  facing?: 'left' | 'right';
  size?: number;
  showIdleEffect?: boolean;
}

/**
 * Displays an 8-frame (512x256) Python-rendered PS1/DS low-poly 3D sprite sheet
 * Frame 0 & 1 = Idle (with per-hat custom 3D pose & cadence), Frame 2 & 3 = Walk stride A/B
 */
export function Ps1SpriteAvatar({
  animal,
  hat,
  isWalking = false,
  facing = 'right',
  size = 96,
  showIdleEffect = true,
}: Ps1SpriteAvatarProps) {
  const [frame, setFrame] = useState(0);
  const meta = HAT_META_MAP[hat];
  const idleCadence = meta?.idleFrameMs ?? 520;

  useEffect(() => {
    setFrame(isWalking ? 2 : 0);
    const interval = window.setInterval(
      () => {
        setFrame((prev) => {
          if (isWalking) {
            return prev === 2 ? 3 : 2;
          }
          return prev === 0 ? 1 : 0;
        });
      },
      isWalking ? 185 : idleCadence
    );

    return () => window.clearInterval(interval);
  }, [isWalking, idleCadence]);

  const sheetUrl = `/sprites/${animal}_${hat}.png?v=3`;
  const activeIdleClass =
    !isWalking && showIdleEffect && meta?.idleAnimClass
      ? meta.idleAnimClass
      : '';

  return (
    <div
      aria-hidden="true"
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative select-none shrink-0 flex items-center justify-center"
    >
      <div className={`w-full h-full ${activeIdleClass}`}>
        <div
          style={{
            width: `${size}px`,
            height: `${size}px`,
            backgroundImage: `url(${sheetUrl})`,
            backgroundSize: `${size * 4}px ${size * 2}px`,
            backgroundPosition: `-${frame * size}px 0px`,
            backgroundRepeat: 'no-repeat',
            imageRendering: 'pixelated',
            transform: facing === 'left' ? 'scaleX(-1)' : 'scaleX(1)',
          }}
          className="w-full h-full"
        />
      </div>

      {!isWalking && showIdleEffect && meta?.idleEmote && size >= 72 && (
        <span className="hat-emote-float pointer-events-none absolute -top-1 right-1 text-xs sm:text-sm font-bold text-[#ffe81f] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
          {meta.idleEmote}
        </span>
      )}
    </div>
  );
}
