import { useEffect, useRef, useState } from 'react';
import {
  supabase,
  type HatKind,
  type StudentCharacter,
} from '../lib/supabase';
import { HAT_META_MAP } from '../data/achievementPass';

interface RoamingGroundCharacterProps {
  characters: StudentCharacter[];
  currentUserId: string | null;
}

interface SimActor {
  userId: string;
  hat: HatKind;
  x: number; // 7 .. 93 (% of full meadow width)
  y: number; // 18 .. 88 (% from horizon top to foreground bottom)
  targetX: number;
  targetY: number;
  speedX: number;
  speedY: number;
  facingX: 1 | -1;
  facingBack: boolean; // true when walking uphill toward the horizon (shows Row 1 back view!)
  isWalking: boolean;
  frame: number;
  nextFrameAt: number;
  nextIdleTurnAt: number;
  pauseUntil: number;
  hopUntil: number;
  greetUntil: number;
  greetCooldownUntil: number;
  greetText: string;
}

const GREETINGS = [
  'hi! 👋',
  'yo! ✨',
  'coding~ 💻',
  'semangat! 🔥',
  'gg! 🎮',
  'santai~ 🌿',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Keep random waypoints clear of the two halftone penguin spots on the upper left/right
 * so character nametags never hide behind a penguin foot.
 */
function isInsidePenguinZone(x: number, y: number): boolean {
  // Left reading penguin sits near upper-left horizon (x ~ 6..25%, y ~ 0..34%)
  if (x < 26 && y < 36) return true;
  // Right laptop penguin sits near upper-mid right (x ~ 72..94%, y ~ 8..48%)
  if (x > 71 && y < 48) return true;
  return false;
}

function pickMeadowSpot(
  actors?: SimActor[],
  selfId?: string
): { x: number; y: number } {
  // 35% chance to stroll near a random classmate somewhere on the field ("bertemu")
  if (actors && actors.length > 1 && Math.random() < 0.35) {
    const others = actors.filter((a) => a.userId !== selfId);
    if (others.length > 0) {
      const buddy = others[Math.floor(Math.random() * others.length)];
      const offsetSide = Math.random() < 0.5 ? -1 : 1;
      const nx = Math.max(8, Math.min(92, buddy.x + offsetSide * (4 + Math.random() * 5)));
      const ny = Math.max(20, Math.min(88, buddy.y + (Math.random() - 0.5) * 10));
      if (!isInsidePenguinZone(nx, ny)) {
        return { x: nx, y: ny };
      }
    }
  }

  for (let attempt = 0; attempt < 12; attempt++) {
    const x = 8 + Math.random() * 84;
    const y = 24 + Math.random() * 60;
    if (!isInsidePenguinZone(x, y)) {
      return { x, y };
    }
  }
  return { x: 35 + Math.random() * 30, y: 45 + Math.random() * 35 };
}

export function RoamingGroundCharacter({
  characters,
  currentUserId,
}: RoamingGroundCharacterProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const actorsRef = useRef<Map<string, SimActor>>(new Map());
  const wrapperRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const spriteMobileRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const spriteDesktopRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const idleMotionRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const idleEmoteRefs = useRef<Map<string, HTMLSpanElement>>(new Map());
  const bubbleRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const [clickMarker, setClickMarker] = useState<{
    x: number;
    y: number;
    id: number;
  } | null>(null);

  // Sync character roster across the ENTIRE 2D meadow (x: 7..93%, y: 20..88%)
  useEffect(() => {
    const map = actorsRef.current;
    const activeIds = new Set(characters.map((c) => c.user_id));

    for (const key of Array.from(map.keys())) {
      if (!activeIds.has(key)) {
        map.delete(key);
      }
    }

    const now = performance.now();
    characters.forEach((char, idx) => {
      const existing = map.get(char.user_id);
      if (existing) {
        existing.hat = char.hat;
        return;
      }
      if (!map.has(char.user_id)) {
        const h = hashString(char.user_id);
        // Spread initial spawn widely across full X and full foreground-to-midground Y!
        let startX = 12 + ((h % 73) + idx * 19) % 76;
        let startY = 30 + (((h >> 3) % 52) + idx * 17) % 55;
        if (isInsidePenguinZone(startX, startY)) {
          startY = Math.min(86, startY + 28);
        }
        const firstDest = pickMeadowSpot();

        map.set(char.user_id, {
          userId: char.user_id,
          hat: char.hat,
          x: startX,
          y: startY,
          targetX: firstDest.x,
          targetY: firstDest.y,
          speedX: 8.5 + (h % 30) * 0.12,
          speedY: 11.5 + (h % 25) * 0.14,
          facingX: firstDest.x >= startX ? 1 : -1,
          facingBack: false,
          isWalking: false,
          frame: 0,
          nextFrameAt: now + 180,
          nextIdleTurnAt: now + 1800 + (h % 2200),
          pauseUntil: now + 300 + (h % 1100),
          hopUntil: 0,
          greetUntil: 0,
          greetCooldownUntil: now + 1800,
          greetText: GREETINGS[h % GREETINGS.length],
        });
      }
    });
  }, [characters]);

  // Realtime 2D walk broadcast across open browser sessions
  useEffect(() => {
    const ch = supabase
      .channel('studyhub-global-lawn')
      .on('broadcast', { event: 'walk_to_2d' }, ({ payload }) => {
        if (
          !payload?.userId ||
          typeof payload.targetX !== 'number' ||
          typeof payload.targetY !== 'number'
        ) {
          return;
        }
        const actor = actorsRef.current.get(payload.userId as string);
        if (actor) {
          actor.targetX = Math.max(6, Math.min(94, payload.targetX));
          actor.targetY = Math.max(16, Math.min(90, payload.targetY));
          actor.pauseUntil = 0;
        }
      })
      .subscribe();

    channelRef.current = ch;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(ch);
    };
  }, []);

  // Optional WASD / Arrow-key roaming for your own logged-in character when not typing in an input!
  useEffect(() => {
    if (!currentUserId) return;
    const held = new Set<string>();

    const isInputFocused = () => {
      const tag = document.activeElement?.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isInputFocused()) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd'].includes(k)) {
        held.add(k);
        const me = actorsRef.current.get(currentUserId);
        if (me) {
          const stepX = (held.has('d') ? 9 : 0) - (held.has('a') ? 9 : 0);
          const stepY = (held.has('s') ? 11 : 0) - (held.has('w') ? 11 : 0);
          me.targetX = Math.max(6, Math.min(94, me.x + stepX));
          me.targetY = Math.max(16, Math.min(90, me.y + stepY));
          me.pauseUntil = 0;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [currentUserId]);

  // Shared 60fps 2.5D meadow simulation loop (zero React re-renders!)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const actorList = Array.from(actorsRef.current.values());

      // 1. Check 2D proximity encounters across the meadow ("bertemu")
      for (let i = 0; i < actorList.length; i++) {
        const a = actorList[i];
        if (now < a.greetCooldownUntil) continue;

        for (let j = i + 1; j < actorList.length; j++) {
          const b = actorList[j];
          if (now < b.greetCooldownUntil) continue;

          const dist2D = Math.hypot(a.x - b.x, (a.y - b.y) * 0.65);
          if (dist2D < 6.2) {
            a.facingX = a.x <= b.x ? 1 : -1;
            b.facingX = b.x < a.x ? 1 : -1;
            a.facingBack = false;
            b.facingBack = false;
            a.pauseUntil = now + 1900;
            b.pauseUntil = now + 1900;
            a.greetUntil = now + 1850;
            b.greetUntil = now + 1850;
            a.hopUntil = now + 240;
            b.hopUntil = now + 240;
            a.greetCooldownUntil = now + 9000;
            b.greetCooldownUntil = now + 9000;
            a.greetText =
              GREETINGS[Math.floor((now + i * 17) % GREETINGS.length)];
            b.greetText =
              GREETINGS[Math.floor((now + j * 31 + 2) % GREETINGS.length)];
            break;
          }
        }
      }

      // 2. Advance 2D movement, 2.5D depth scaling, front/back row switching, & idle antics
      for (const actor of actorList) {
        if (now < actor.pauseUntil) {
          actor.isWalking = false;
          // Always face forward toward viewer when resting & occasionally glance left/right or hop!
          actor.facingBack = false;
          if (now >= actor.nextIdleTurnAt) {
            if (Math.random() < 0.65) {
              actor.facingX = actor.facingX === 1 ? -1 : 1;
            } else {
              actor.hopUntil = now + 220;
            }
            actor.nextIdleTurnAt = now + 1500 + Math.random() * 2500;
          }
        } else {
          const dx = actor.targetX - actor.x;
          const dy = actor.targetY - actor.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 0.55) {
            actor.isWalking = false;
            actor.facingBack = false;
            actor.pauseUntil = now + 1400 + Math.random() * 2400;
            const nextSpot = pickMeadowSpot(actorList, actor.userId);
            actor.targetX = nextSpot.x;
            actor.targetY = nextSpot.y;
          } else {
            const nx = dx / dist;
            const ny = dy / dist;
            actor.isWalking = true;
            if (Math.abs(dx) > 0.15) {
              actor.facingX = dx >= 0 ? 1 : -1;
            }
            // Show Back-3/4 sprite row when walking uphill toward the CRT horizon!
            actor.facingBack = ny < -0.32;

            actor.x += nx * Math.min(Math.abs(dx), actor.speedX * dt);
            actor.y += ny * Math.min(Math.abs(dy), actor.speedY * dt);
          }
        }

        // Advance 4-column frame animation (using special idle cadence for unlocked Pass hats!)
        const hatMeta = HAT_META_MAP[actor.hat];
        if (now >= actor.nextFrameAt) {
          if (actor.isWalking) {
            actor.frame = actor.frame === 2 ? 3 : 2;
            actor.nextFrameAt = now + 175;
          } else {
            actor.frame = actor.frame === 0 ? 1 : 0;
            actor.nextFrameAt = now + (hatMeta?.idleFrameMs ?? 500);
          }
        }

        // Toggle special hat idle motion & floating emote only while resting (!isWalking)
        const idleBox = idleMotionRefs.current.get(actor.userId);
        if (idleBox) {
          const wantClass =
            !actor.isWalking && hatMeta?.idleAnimClass
              ? hatMeta.idleAnimClass
              : '';
          if (idleBox.dataset.idleCls !== wantClass) {
            idleBox.dataset.idleCls = wantClass;
            idleBox.className = wantClass
              ? `relative flex flex-col items-center ${wantClass}`
              : 'relative flex flex-col items-center';
          }
        }

        const emoteEl = idleEmoteRefs.current.get(actor.userId);
        if (emoteEl) {
          const showEmote = !actor.isWalking && Boolean(hatMeta?.idleEmote);
          emoteEl.style.opacity = showEmote ? '1' : '0';
        }

        // 2.5D Perspective Depth Scale: 0.86x near top horizon -> 1.34x in near foreground!
        const depthT = Math.max(0, Math.min(1, (actor.y - 20) / 66));
        const depthScale = 0.86 + depthT * 0.48;
        const hopY = now < actor.hopUntil ? -14 : 0;

        const wrapper = wrapperRefs.current.get(actor.userId);
        if (wrapper) {
          wrapper.style.left = `${actor.x.toFixed(2)}%`;
          wrapper.style.top = `${actor.y.toFixed(2)}%`;
          wrapper.style.zIndex = String(Math.round(15 + actor.y));
          wrapper.style.transform = `translate3d(-50%, calc(-100% + ${hopY}px), 0) scale(${depthScale.toFixed(3)})`;
        }

        const flipScale = actor.facingX === -1 ? 'scaleX(-1)' : 'scaleX(1)';
        const rowIdx = actor.facingBack ? 1 : 0;

        const mobSprite = spriteMobileRefs.current.get(actor.userId);
        if (mobSprite) {
          mobSprite.style.backgroundPosition = `-${actor.frame * 88}px -${rowIdx * 88}px`;
          mobSprite.style.transform = flipScale;
        }

        const deskSprite = spriteDesktopRefs.current.get(actor.userId);
        if (deskSprite) {
          deskSprite.style.backgroundPosition = `-${actor.frame * 124}px -${rowIdx * 124}px`;
          deskSprite.style.transform = flipScale;
        }

        const bubble = bubbleRefs.current.get(actor.userId);
        if (bubble) {
          const showBubble = now < actor.greetUntil;
          bubble.style.opacity = showBubble ? '1' : '0';
          if (showBubble && bubble.textContent !== actor.greetText) {
            bubble.textContent = actor.greetText;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMeadowClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!currentUserId || !stageRef.current) return;
    const myActor = actorsRef.current.get(currentUserId);
    if (!myActor) return;

    const rect = stageRef.current.getBoundingClientRect();
    const clickedX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickedY = ((e.clientY - rect.top) / rect.height) * 100;
    const clampedX = Math.max(7, Math.min(93, clickedX));
    const clampedY = Math.max(22, Math.min(86, clickedY));

    myActor.targetX = clampedX;
    myActor.targetY = clampedY;
    myActor.pauseUntil = 0;

    const markerId = Date.now();
    setClickMarker({ x: clampedX, y: clampedY, id: markerId });
    window.setTimeout(() => {
      setClickMarker((cur) => (cur?.id === markerId ? null : cur));
    }, 650);

    if (channelRef.current) {
      void channelRef.current.send({
        type: 'broadcast',
        event: 'walk_to_2d',
        payload: {
          userId: currentUserId,
          targetX: clampedX,
          targetY: clampedY,
        },
      });
    }
  };

  const handleTapCharacter = (e: React.MouseEvent, userId: string) => {
    e.stopPropagation();
    const actor = actorsRef.current.get(userId);
    if (!actor) return;
    const now = performance.now();
    actor.hopUntil = now + 260;
    actor.greetText = '👋';
    actor.greetUntil = now + 1350;
  };

  if (characters.length === 0) return null;

  return (
    /* Covers 100% of the wide green grassy field from horizon down to the bottom of the page! */
    <div
      ref={stageRef}
      onClick={handleMeadowClick}
      title={
        currentUserId
          ? 'Click anywhere on the grass (or use WASD) to walk around the field!'
          : 'Students roaming the Study Hub meadow'
      }
      className={`absolute inset-0 w-full h-full pointer-events-auto z-30 ${
        currentUserId ? 'cursor-pointer' : ''
      }`}
    >
      {/* Subtle 2D Click-to-Walk Target Ripple on the Grass */}
      {clickMarker && (
        <div
          key={clickMarker.id}
          style={{
            left: `${clickMarker.x}%`,
            top: `${clickMarker.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute w-9 h-3.5 rounded-full border-2 border-[#ffe81f] bg-[#ffe81f]/20 animate-ping pointer-events-none"
        />
      )}

      {characters.map((char) => {
        const isMe = char.user_id === currentUserId;
        const sheetUrl = `/sprites/${char.animal}_${char.hat}.png?v=3`;
        const hatMeta = HAT_META_MAP[char.hat];

        return (
          <div
            key={char.user_id}
            ref={(el) => {
              if (el) wrapperRefs.current.set(char.user_id, el);
              else wrapperRefs.current.delete(char.user_id);
            }}
            style={{
              left: '50%',
              top: '55%',
              transformOrigin: '50% 100%',
            }}
            className="absolute flex flex-col items-center gpu-layer will-change-transform"
          >
            {/* Meeting Greeting Bubble */}
            <div
              ref={(el) => {
                if (el) bubbleRefs.current.set(char.user_id, el);
                else bubbleRefs.current.delete(char.user_id);
              }}
              style={{ opacity: 0 }}
              className="mb-1 px-2 py-0.5 rounded-[4px] bg-[#fffef8] text-[#161c26] border border-[#242c3a] font-retro text-[10px] whitespace-nowrap shadow-xs pointer-events-none transition-opacity duration-150 select-none"
            >
              hi! 👋
            </div>

            {/* USN Nametag */}
            <div
              className={`mb-0.5 px-2 py-[1px] rounded-[3px] border font-retro text-[10px] font-medium whitespace-nowrap select-none ${
                isMe
                  ? 'bg-[#0e1525]/92 border-[#ffe81f]/85 text-[#ffe81f]'
                  : 'bg-[#0e1525]/82 border-white/40 text-white'
              }`}
            >
              {isMe ? `★ ${char.display_usn}` : char.display_usn}
            </div>

            {/* Low-Poly PS1/DS Character Sprite (8-frame Front + Back sheet + Special Hat Idle) */}
            <button
              type="button"
              onClick={(e) => handleTapCharacter(e, char.user_id)}
              aria-label={`${char.display_usn}'s character`}
              className="relative flex flex-col items-center cursor-pointer focus:outline-none"
            >
              <div
                ref={(el) => {
                  if (el) idleMotionRefs.current.set(char.user_id, el);
                  else idleMotionRefs.current.delete(char.user_id);
                }}
                className="relative flex flex-col items-center"
              >
                {hatMeta?.idleEmote && (
                  <span
                    ref={(el) => {
                      if (el) idleEmoteRefs.current.set(char.user_id, el);
                      else idleEmoteRefs.current.delete(char.user_id);
                    }}
                    style={{ opacity: 0 }}
                    className="hat-emote-float pointer-events-none absolute -top-1 right-1 z-10 text-xs sm:text-sm font-bold text-[#ffe81f] drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] transition-opacity duration-200 select-none"
                  >
                    {hatMeta.idleEmote}
                  </span>
                )}

                {/* Mobile 88px sprite (4x2 sheet -> 352x176) */}
                <div
                  ref={(el) => {
                    if (el) spriteMobileRefs.current.set(char.user_id, el);
                    else spriteMobileRefs.current.delete(char.user_id);
                  }}
                  style={{
                    width: '88px',
                    height: '88px',
                    backgroundImage: `url(${sheetUrl})`,
                    backgroundSize: '352px 176px',
                    backgroundPosition: '0px 0px',
                    backgroundRepeat: 'no-repeat',
                    imageRendering: 'pixelated',
                  }}
                  className="sm:hidden select-none"
                />

                {/* Desktop 124px sprite (4x2 sheet -> 496x248) */}
                <div
                  ref={(el) => {
                    if (el) spriteDesktopRefs.current.set(char.user_id, el);
                    else spriteDesktopRefs.current.delete(char.user_id);
                  }}
                  style={{
                    width: '124px',
                    height: '124px',
                    backgroundImage: `url(${sheetUrl})`,
                    backgroundSize: '496px 248px',
                    backgroundPosition: '0px 0px',
                    backgroundRepeat: 'no-repeat',
                    imageRendering: 'pixelated',
                  }}
                  className="hidden sm:block select-none"
                />
              </div>

              {/* Grass Contact Shadow directly beneath feet */}
              <div
                aria-hidden="true"
                className="w-12 sm:w-16 h-2.5 -mt-3.5 rounded-full bg-[#1a3d0c]/45"
              />
            </button>
          </div>
        );
      })}
    </div>
  );
}
