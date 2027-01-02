import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { User } from '@supabase/supabase-js';
import {
  STUDY_TRACKS,
  type StudyLesson,
  type StudyTrack,
} from '../data/studyCases';
import {
  getAdminSnapshot,
  getStudentHelpMessages,
  refreshAdminSnapshot,
  refreshStudentHelpMessages,
  subscribeAdminSnapshot,
  subscribeStudentHelp,
  upsertAdminCharacterRow,
  upsertAdminHelpMessage,
  upsertAdminProgressRow,
  upsertAdminRosterRow,
  upsertAdminSubmissionRow,
  upsertStudentHelpMessage,
  type AdminSnapshot,
} from '../lib/adminStore';
import {
  emptyStudentProgress,
  supabase,
  type StudentCharacter,
  type StudentHelpMessage,
  type StudentProgress,
  type StudentRosterEntry,
  type StudentSubmission,
} from '../lib/supabase';
import { PASS_TIERS } from '../data/achievementPass';
import { getFolderCheckpointSummary } from '../utils/lessonCheckpoints';
import { VinylShowcase } from './VinylShowcase';
import { TvSubmissionLetter } from './TvSubmissionLetter';
import { TvAchievementPass } from './TvAchievementPass';
import { TvHelpChat } from './TvHelpChat';
import {
  AdminSubmissionsPanel,
  AdminUsersPanel,
} from './TvAdminPanels';
import { TvStarterPackProfile } from './TvStarterPackProfile';
import { TvY2kLogin } from './TvY2kLogin';
import { TvPaperCutoutLoader } from './TvPaperCutoutLoader';
import type { HubSubMenu } from '../utils/pageTitle';

type ActiveSubMenu = HubSubMenu;

interface TvScreenHubProps {
  isPoweredOn: boolean;
  authLoading: boolean;
  user: User | null;
  timedoorUsn: string;
  isAdmin: boolean;
  adminNickname?: string | null;
  enrolledTracks: string[];
  character: StudentCharacter | null;
  progress: StudentProgress | null;
  onProgressUpdated: (next: StudentProgress) => void;
  onRefreshProgress: () => void;
  onModerationChanged?: () => void;
  onAuthenticate: (usn: string, password: string) => Promise<string | null>;
  onCharacterSaved: (char: StudentCharacter) => void;
  onSignOut: () => Promise<void>;
  selectedTrackId: StudyTrack['id'] | null;
  onSelectTrackId: (id: StudyTrack['id']) => void;
  isExplorerOpen: boolean;
  onExplorerOpenChange: (open: boolean) => void;
  onEnterLesson: (track: StudyTrack, lesson: StudyLesson) => void;
  onSubMenuChange?: (subMenu: HubSubMenu) => void;
}

function MediumLessonFolderIcon() {
  return (
    <svg
      viewBox="0 0 80 66"
      className="w-13 h-11 sm:w-[68px] sm:h-[56px] shrink-0 select-none"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 12C6 9.24 8.24 7 11 7H27.5C29.3 7 30.98 7.86 32.02 9.32L34.6 12.9C35.26 13.84 36.34 14.4 37.5 14.4H69C71.76 14.4 74 16.64 74 19.4V54C74 56.76 71.76 59 69 59H11C8.24 59 6 56.76 6 54V12Z"
        fill="#E8A018"
      />
      <rect x="9" y="17.5" width="62" height="32" rx="3" fill="#F6D785" />
      <g>
        <path
          d="M27 20.5H47.5L54 27V46H27V20.5Z"
          fill="#F8FAFC"
          stroke="#CBD5E1"
          strokeWidth="1"
        />
        <path d="M47.5 20.5V27H54L47.5 20.5Z" fill="#CBD5E1" />
        <rect x="31" y="26" width="12" height="1.8" rx="0.9" fill="#CBD5E1" />
        <rect x="31" y="30.5" width="18" height="1.8" rx="0.9" fill="#CBD5E1" />
        <rect x="31" y="35" width="16" height="1.8" rx="0.9" fill="#CBD5E1" />
      </g>
      <path
        d="M6 34.5C6 32.57 7.57 31 9.5 31H32.5C33.8 31 35.02 31.56 35.85 32.54L36.65 33.46C37.48 34.44 38.7 35 40 35H70.5C72.43 35 74 36.57 74 38.5V54C74 56.76 71.76 59 69 59H11C8.24 59 6 56.76 6 54V34.5Z"
        fill="url(#winFolderFront)"
      />
      <path
        d="M8 32H32.5L36.8 36H72"
        stroke="#FFE89C"
        strokeOpacity="0.7"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient
          id="winFolderFront"
          x1="40"
          y1="31"
          x2="40"
          y2="59"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFDC6B" />
          <stop offset="1" stopColor="#F3BE35" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TvScreenHub({
  isPoweredOn,
  authLoading,
  user,
  timedoorUsn,
  isAdmin,
  adminNickname = null,
  enrolledTracks,
  character,
  progress,
  onProgressUpdated,
  onRefreshProgress,
  onModerationChanged,
  onAuthenticate,
  onCharacterSaved,
  onSignOut,
  selectedTrackId,
  onSelectTrackId,
  isExplorerOpen,
  onExplorerOpenChange,
  onEnterLesson,
  onSubMenuChange,
}: TvScreenHubProps) {
  const [subMenu, setSubMenu] = useState<ActiveSubMenu>('none');

  useEffect(() => {
    onSubMenuChange?.(subMenu);
  }, [subMenu, onSubMenuChange]);

  // Shared 0ms SWR Cache + Realtime live feed for Admin (Users, Submissions, Help) & Student Help
  const [adminSnap, setAdminSnap] = useState<AdminSnapshot | null>(() =>
    user && isAdmin ? getAdminSnapshot(user.id) : null
  );
  const [studentHelpMsgs, setStudentHelpMsgs] = useState<
    StudentHelpMessage[] | null
  >(() => (user && !isAdmin ? getStudentHelpMessages(user.id) : null));

  useEffect(() => {
    if (!user) {
      setAdminSnap(null);
      setStudentHelpMsgs(null);
      return;
    }

    if (isAdmin) {
      const uid = user.id;
      const sync = () => setAdminSnap(getAdminSnapshot(uid));
      sync();
      const unsub = subscribeAdminSnapshot(sync);

      // Eager background single-RPC prefetch as soon as Admin lands on the menu!
      void refreshAdminSnapshot(uid);

      // Unified Admin Realtime feed patching changes directly in 0ms without extra HTTP calls
      const ch = supabase
        .channel(`admin-live-sync-${uid}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_help_messages' },
          (payload) => {
            if (
              payload.eventType === 'INSERT' ||
              payload.eventType === 'UPDATE'
            ) {
              upsertAdminHelpMessage(uid, payload.new as StudentHelpMessage);
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_submissions' },
          (payload) => {
            if (
              payload.eventType === 'INSERT' ||
              payload.eventType === 'UPDATE'
            ) {
              upsertAdminSubmissionRow(uid, payload.new as StudentSubmission);
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_characters' },
          (payload) => {
            if (
              payload.eventType === 'INSERT' ||
              payload.eventType === 'UPDATE'
            ) {
              upsertAdminCharacterRow(
                uid,
                payload.new as {
                  user_id: string;
                  display_usn: string;
                  animal: string;
                  hat?: string | null;
                  equipped_hat?: string | null;
                  is_hidden?: boolean | null;
                }
              );
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_roster' },
          (payload) => {
            if (
              payload.eventType === 'INSERT' ||
              payload.eventType === 'UPDATE'
            ) {
              upsertAdminRosterRow(uid, payload.new as StudentRosterEntry);
            }
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'student_progress' },
          (payload) => {
            if (
              payload.eventType === 'INSERT' ||
              payload.eventType === 'UPDATE'
            ) {
              upsertAdminProgressRow(uid, payload.new as StudentProgress);
            }
          }
        )
        .subscribe();

      return () => {
        unsub();
        void supabase.removeChannel(ch);
      };
    }

    // Student background prefetch & Realtime patch for 0ms Help DM open
    const uid = user.id;
    const syncStu = () => setStudentHelpMsgs(getStudentHelpMessages(uid));
    syncStu();
    const unsubStu = subscribeStudentHelp(syncStu);
    void refreshStudentHelpMessages(uid);

    const stuCh = supabase
      .channel(`stu-help-sync-${uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_help_messages',
          filter: `student_user_id=eq.${uid}`,
        },
        (payload) => {
          if (
            payload.eventType === 'INSERT' ||
            payload.eventType === 'UPDATE'
          ) {
            upsertStudentHelpMessage(uid, payload.new as StudentHelpMessage);
          }
        }
      )
      .subscribe();

    return () => {
      unsubStu();
      void supabase.removeChannel(stuCh);
    };
  }, [user, isAdmin]);

  const unreadHelpCount = isAdmin
    ? (adminSnap?.helpMessages ?? []).filter(
        (m) => !m.sender_is_admin && m.read_at === null
      ).length
    : (studentHelpMsgs ?? []).filter(
        (m) => m.sender_is_admin && m.read_at === null
      ).length;

  const unreadSubmissionsCount = isAdmin
    ? (adminSnap?.submissions ?? []).filter(
        (s) =>
          s.status !== 'accepted' &&
          s.review_status !== 'accepted' &&
          s.review_status !== 'rejected'
      ).length
    : 0;

  // Cutout-Paper Up/Down Loading Transition state
  const [loaderState, setLoaderState] = useState<{
    visible: boolean;
    exiting: boolean;
    label: string;
  }>({ visible: false, exiting: false, label: 'Loading...' });
  const loaderLockRef = useRef(false);

  const runWithPaperLoader = useCallback(
    async <T,>(
      label: string,
      task: () => Promise<T>,
      minMs = 760
    ): Promise<T> => {
      loaderLockRef.current = true;
      setLoaderState({ visible: true, exiting: false, label });
      const started = performance.now();

      try {
        const result = await task();
        const elapsed = performance.now() - started;
        if (elapsed < minMs) {
          await new Promise((r) => window.setTimeout(r, minMs - elapsed));
        }
        setLoaderState((prev) => ({ ...prev, exiting: true }));
        await new Promise((r) => window.setTimeout(r, 310));
        setLoaderState({ visible: false, exiting: false, label: 'Loading...' });
        loaderLockRef.current = false;
        return result;
      } catch (err) {
        setLoaderState((prev) => ({ ...prev, exiting: true }));
        await new Promise((r) => window.setTimeout(r, 310));
        setLoaderState({ visible: false, exiting: false, label: 'Loading...' });
        loaderLockRef.current = false;
        throw err;
      }
    },
    []
  );

  useEffect(() => {
    if (!user) {
      setSubMenu('none');
    }
  }, [user]);

  useEffect(() => {
    if (!isExplorerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExplorerOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExplorerOpen, onExplorerOpenChange]);

  const handleLoginWithLoader = useCallback(
    async (usn: string, password: string): Promise<string | null> => {
      return runWithPaperLoader(
        'Validating...',
        () => onAuthenticate(usn, password),
        860
      );
    },
    [onAuthenticate, runWithPaperLoader]
  );

  const handleOpenAdminUsers = useCallback(() => {
    setSubMenu('admin-users');
    if (user && isAdmin) {
      const cur = getAdminSnapshot(user.id);
      if (!cur || Date.now() - cur.loadedAt > 10_000) {
        void refreshAdminSnapshot(user.id);
      }
    }
  }, [user, isAdmin]);

  const handleOpenAdminSubmissions = useCallback(() => {
    setSubMenu('admin-submissions');
    if (user && isAdmin) {
      const cur = getAdminSnapshot(user.id);
      if (!cur || Date.now() - cur.loadedAt > 10_000) {
        void refreshAdminSnapshot(user.id);
      }
    }
  }, [user, isAdmin]);

  const handleSignOutWithLoader = useCallback(async () => {
    if (loaderLockRef.current) return;
    await runWithPaperLoader(
      'Signing out...',
      async () => {
        setSubMenu('none');
        await onSignOut();
      },
      620
    );
  }, [onSignOut, runWithPaperLoader]);

  const allowedTracks = isAdmin
    ? STUDY_TRACKS
    : STUDY_TRACKS.filter((t) => enrolledTracks.includes(t.id));

  const currentTrack: StudyTrack | null =
    allowedTracks.find((t) => t.id === selectedTrackId) ??
    allowedTracks[0] ??
    null;

  // First-time character setup opens automatically; returning users open via the Profile icon!
  const showProfileOrSetup =
    Boolean(user) && (!character || subMenu === 'profile');

  const safeProgress =
    progress ?? (user ? emptyStudentProgress(user.id) : null);
  const claimableTiersCount = safeProgress
    ? PASS_TIERS.filter(
        (t) =>
          t.tier <= safeProgress.xp_level &&
          !safeProgress.claimed_tiers.includes(t.tier)
      ).length
    : 0;
  const studentVinylCount = allowedTracks.length + (isAdmin ? 1 : 4);

  return (
    <div
      className="absolute overflow-hidden bg-[#0c0e12] select-none"
      style={{
        left: '9.55%',
        top: '9.62%',
        width: '80.65%',
        height: '64.02%',
        borderRadius: '4px',
      }}
    >
      <AnimatePresence mode="wait">
        {isPoweredOn ? (
          <motion.div
            key="crt-on"
            initial={{ opacity: 0, scaleY: 0.04 }}
            animate={{ opacity: 1, scaleY: 1 }}
            exit={{ opacity: 0, scaleY: 0.02 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full h-full"
          >
            {/* Subtle CRT wallpaper beneath faded blackish overlay */}
            <img
              src="/assets/tv-screen-bg.webp"
              alt=""
              decoding="async"
              draggable={false}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none opacity-30"
            />

            {/* Faded blackish background gradient */}
            <div
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(14, 17, 23, 0.68) 0%, rgba(7, 9, 13, 0.93) 100%)',
              }}
              className="absolute inset-0 pointer-events-none"
            />

            {/* CUTOUT-PAPER UP/DOWN LOADING & VALIDATION OVERLAY */}
            {loaderState.visible && (
              <TvPaperCutoutLoader
                label={loaderState.label}
                exiting={loaderState.exiting}
              />
            )}

            {authLoading ? null : !user ? (
              /* STATE 1: Y2K POP-OS RETRO LOGIN WINDOW */
              <TvY2kLogin onAuthenticate={handleLoginWithLoader} />
            ) : (
              /* STATE 2 + 3: CLEAN ICON-ONLY CRT HOME MENU + ANIMATED OVERLAY MENUS */
              <>
                <div className="absolute inset-x-[4%] top-[6.5%] bottom-[6.5%] flex items-center justify-center p-2 sm:p-5">
                  <AnimatePresence mode="wait" initial={false}>
                    {isAdmin && subMenu !== 'admin-courses' ? (
                      /* ADMIN 2x2 VINYL RECORD MENU: Users | Submission | Profile */
                      <motion.div
                        key="admin-vinyl-grid"
                        initial={{ opacity: 0, scale: 0.94, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -8 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full max-w-[540px] grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-10 sm:gap-y-6 place-items-center"
                      >
                        <button
                          type="button"
                          onClick={() => void handleOpenAdminUsers()}
                          className="group flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          <div className="animate-float-subtle">
                            <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                              <VinylShowcase trackId="users" />
                            </div>
                          </div>
                          <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                            Users
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenAdminSubmissions()}
                          className="group flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          <div
                            className="animate-float-subtle"
                            style={{ animationDelay: '0.6s' }}
                          >
                            <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                              <VinylShowcase
                                trackId="submission"
                                badgeText={
                                  unreadSubmissionsCount > 0
                                    ? `${unreadSubmissionsCount} NEW`
                                    : null
                                }
                              />
                            </div>
                          </div>
                          <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                            Submission
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSubMenu('help')}
                          className="group flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          <div
                            className="animate-float-subtle"
                            style={{ animationDelay: '0.9s' }}
                          >
                            <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                              <VinylShowcase
                                trackId="help"
                                badgeText={
                                  unreadHelpCount > 0
                                    ? `${unreadHelpCount} NEW`
                                    : null
                                }
                              />
                            </div>
                          </div>
                          <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                            Help
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSubMenu('profile')}
                          className="group flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          <div
                            className="animate-float-subtle"
                            style={{ animationDelay: '1.2s' }}
                          >
                            <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                              <VinylShowcase
                                trackId="profile"
                                character={character}
                              />
                            </div>
                          </div>
                          <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                            Profile
                          </span>
                        </button>
                      </motion.div>
                    ) : (
                      /* STUDENT (OR ADMIN PREVIEW) VINYL RECORD MENU: Enrolled Course(s) + Submission + Achievement + Profile */
                      <motion.div
                        key="course-vinyl-grid"
                        initial={{ opacity: 0, scale: 0.94, y: 8 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94, y: -8 }}
                        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                        className={`w-full grid grid-cols-2 ${
                          studentVinylCount > 4
                            ? 'max-w-[660px] sm:grid-cols-3 gap-x-3 gap-y-3 sm:gap-x-6 sm:gap-y-5'
                            : 'max-w-[540px] gap-x-3 gap-y-4 sm:gap-x-10 sm:gap-y-6'
                        } place-items-center`}
                      >
                        {allowedTracks.map((track, idx) => (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => {
                              onSelectTrackId(track.id);
                              onExplorerOpenChange(true);
                            }}
                            className="group flex flex-col items-center cursor-pointer focus:outline-none"
                          >
                            <div
                              className="animate-float-subtle"
                              style={{ animationDelay: `${idx * 0.55}s` }}
                            >
                              <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                                <VinylShowcase trackId={track.id} />
                              </div>
                            </div>

                            <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                              {track.title}
                            </span>
                          </button>
                        ))}

                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => setSubMenu('submission')}
                            className="group flex flex-col items-center cursor-pointer focus:outline-none"
                          >
                            <div
                              className="animate-float-subtle"
                              style={{ animationDelay: '0.7s' }}
                            >
                              <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                                <VinylShowcase trackId="submission" />
                              </div>
                            </div>
                            <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                              Submission
                            </span>
                          </button>
                        )}

                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => setSubMenu('achievement')}
                            className="group flex flex-col items-center cursor-pointer focus:outline-none"
                          >
                            <div
                              className="animate-float-subtle"
                              style={{ animationDelay: '1.0s' }}
                            >
                              <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                                <VinylShowcase
                                  trackId="achievement"
                                  badgeText={
                                    claimableTiersCount > 0
                                      ? `${claimableTiersCount} CLAIM`
                                      : null
                                  }
                                />
                              </div>
                            </div>
                            <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                              Achievement
                            </span>
                          </button>
                        )}

                        {!isAdmin && (
                          <button
                            type="button"
                            onClick={() => setSubMenu('help')}
                            className="group flex flex-col items-center cursor-pointer focus:outline-none"
                          >
                            <div
                              className="animate-float-subtle"
                              style={{ animationDelay: '1.15s' }}
                            >
                              <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                                <VinylShowcase
                                  trackId="help"
                                  badgeText={
                                    unreadHelpCount > 0
                                      ? `${unreadHelpCount} NEW`
                                      : null
                                  }
                                />
                              </div>
                            </div>
                            <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                              Help
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setSubMenu(
                              isAdmin && subMenu === 'admin-courses'
                                ? 'none'
                                : 'profile'
                            )
                          }
                          className="group flex flex-col items-center cursor-pointer focus:outline-none"
                        >
                          <div
                            className="animate-float-subtle"
                            style={{ animationDelay: '1.3s' }}
                          >
                            <div className="transition-transform duration-200 group-hover:scale-[1.04] group-active:scale-95">
                              <VinylShowcase
                                trackId="profile"
                                character={character}
                              />
                            </div>
                          </div>
                          <span className="mt-1.5 sm:mt-2.5 font-retro text-[11px] sm:text-sm font-medium tracking-tight text-white/90 group-hover:text-white text-center">
                            {isAdmin && subMenu === 'admin-courses'
                              ? 'Admin Menu'
                              : 'Profile'}
                          </span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* COLLECTIBLE TOY BLISTER-PACK "2026 STARTER PACK" PROFILE CUSTOMIZER */}
                <AnimatePresence>
                  {showProfileOrSetup && (
                    <TvStarterPackProfile
                      key="starter-pack-profile"
                      userId={user.id}
                      timedoorUsn={timedoorUsn}
                      isAdmin={isAdmin}
                      adminNickname={adminNickname}
                      character={character}
                      progress={safeProgress}
                      onSaved={(saved) => {
                        onCharacterSaved(saved);
                        setSubMenu('none');
                      }}
                      onBackToMenu={() => setSubMenu('none')}
                      onOpenAdminCourses={() => setSubMenu('admin-courses')}
                      onSignOut={() => {
                        void handleSignOutWithLoader();
                      }}
                    />
                  )}
                </AnimatePresence>

                {/* STUDENT PAPER-CUTOUT ACHIEVEMENT SEASON PASS (LEVEL 1 -> 25) */}
                <AnimatePresence>
                  {subMenu === 'achievement' && character && safeProgress && (
                    <TvAchievementPass
                      key="student-achievement-pass"
                      character={character}
                      progress={safeProgress}
                      onProgressUpdated={onProgressUpdated}
                      onCharacterSaved={onCharacterSaved}
                      onClose={() => setSubMenu('none')}
                    />
                  )}
                </AnimatePresence>

                {/* STUDENT LETTER-TO-BOTTLE SUBMISSION FLOW */}
                <AnimatePresence>
                  {subMenu === 'submission' && character && (
                    <TvSubmissionLetter
                      key="student-letter"
                      userId={user.id}
                      timedoorUsn={timedoorUsn}
                      studentName={character.display_usn}
                      allowedTracks={allowedTracks}
                      onSubmitted={onRefreshProgress}
                      onClose={() => setSubMenu('none')}
                    />
                  )}
                </AnimatePresence>

                {/* DIRECT 1-ON-1 SOCIAL DM HELP CHAT (STUDENT <-> MR. REVAN) */}
                <AnimatePresence>
                  {subMenu === 'help' && (
                    <TvHelpChat
                      key="help-direct-chat"
                      userId={user.id}
                      isAdmin={isAdmin}
                      character={character}
                      timedoorUsn={timedoorUsn}
                      onClose={() => setSubMenu('none')}
                    />
                  )}
                </AnimatePresence>

                {/* ADMIN USERS PANEL */}
                <AnimatePresence>
                  {isAdmin && subMenu === 'admin-users' && (
                    <AdminUsersPanel
                      key="admin-users"
                      adminUserId={user.id}
                      onModerationChanged={onModerationChanged}
                      onClose={() => setSubMenu('none')}
                    />
                  )}
                </AnimatePresence>

                {/* ADMIN SUBMISSIONS PANEL */}
                <AnimatePresence>
                  {isAdmin && subMenu === 'admin-submissions' && (
                    <AdminSubmissionsPanel
                      key="admin-subs"
                      adminUserId={user.id}
                      onClose={() => setSubMenu('none')}
                    />
                  )}
                </AnimatePresence>

                {/* LESSON 1 - 7 DARK EXPLORER WINDOW */}
                <AnimatePresence>
                  {isExplorerOpen && currentTrack && (
                    <motion.div
                      key="explorer-backdrop"
                      initial={{ opacity: 0 }}
                      animate={{
                        opacity: 1,
                        transition: { duration: 0.2, ease: 'easeOut' },
                      }}
                      exit={{
                        opacity: 0,
                        transition: { duration: 0.2, ease: 'easeIn' },
                      }}
                      onClick={(e) => {
                        if (e.target === e.currentTarget) {
                          onExplorerOpenChange(false);
                        }
                      }}
                      className="absolute inset-0 z-20 bg-black/58"
                    >
                      <motion.div
                        key="explorer-window"
                        initial={{ opacity: 0, scale: 0.91, y: 18 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          y: 0,
                          transition: {
                            duration: 0.23,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        }}
                        exit={{
                          opacity: 0,
                          scale: 0.91,
                          y: 18,
                          transition: { duration: 0.19, ease: [0.4, 0, 1, 1] },
                        }}
                        className="absolute inset-x-[2.5%] top-[5.8%] bottom-[5.5%] flex flex-col rounded-[3px] overflow-hidden bg-[#191919] border border-white/15 text-[#f1f3f5] shadow-2xl gpu-layer"
                      >
                      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#202022] border-b border-white/10 shrink-0 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() => onExplorerOpenChange(false)}
                            aria-label="Back to courses"
                            className="px-2 py-0.5 rounded-[3px] bg-white/[0.06] hover:bg-white/[0.14] text-white/90 font-retro text-[11px] cursor-pointer shrink-0 transition-colors"
                          >
                            ←
                          </button>

                          <div className="flex items-center gap-1.5 font-sans text-[11px] sm:text-xs text-white/65 truncate">
                            <button
                              type="button"
                              onClick={() => onExplorerOpenChange(false)}
                              className="hover:text-white cursor-pointer shrink-0"
                            >
                              menu
                            </button>
                            <span className="text-white/35">›</span>
                            <span className="text-white font-medium truncate">
                              {currentTrack.slug}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onExplorerOpenChange(false)}
                          aria-label="Close explorer"
                          className="w-6 h-6 rounded-[3px] hover:bg-[#c42b1c] flex items-center justify-center text-white/75 hover:text-white text-xs cursor-pointer transition-colors shrink-0"
                        >
                          ✕
                        </button>
                      </div>

                      <div
                        data-lenis-prevent
                        className="flex-1 overflow-y-auto p-4 sm:p-6 bg-[#191919]"
                      >
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-x-3 gap-y-4 sm:gap-x-5 sm:gap-y-6">
                          {currentTrack.lessons.map((lesson) => {
                            const cpSummary = getFolderCheckpointSummary(
                              user.id,
                              lesson,
                              isAdmin
                            );
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() =>
                                  onEnterLesson(currentTrack, lesson)
                                }
                                className="group flex flex-col items-center p-2 sm:p-3 rounded-[5px] hover:bg-white/[0.06] active:bg-white/[0.11] cursor-pointer transition-colors focus:outline-none"
                              >
                                <div className="transition-transform duration-150 group-hover:scale-105">
                                  <MediumLessonFolderIcon />
                                </div>
                                <span className="mt-1.5 sm:mt-2 font-sans text-xs sm:text-[13px] text-[#f2f2f2] text-center leading-snug">
                                  {lesson.label}
                                </span>
                                {cpSummary.started && (
                                  <span
                                    className={`mt-0.5 font-retro text-[9.5px] leading-none ${
                                      cpSummary.completedAllPoints
                                        ? 'text-[#4ade80]'
                                        : 'text-[#ffe81f]/80'
                                    }`}
                                  >
                                    {cpSummary.completedAllPoints
                                      ? isAdmin
                                        ? '✓ 100%'
                                        : '✓ Selesai'
                                      : `${cpSummary.donePoints}/${cpSummary.totalPoints} poin`}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}

            {/* Subtle CRT scanlines + glass vignette overlay */}
            <div className="absolute inset-0 crt-scanlines crt-vignette pointer-events-none z-30" />
          </motion.div>
        ) : (
          <motion.div
            key="crt-off"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full bg-[#0b0d11] flex flex-col items-center justify-center p-4 text-center crt-vignette"
          >
            <span className="font-retro text-[11px] sm:text-xs text-white/40 tracking-wide">
              STANDBY
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
