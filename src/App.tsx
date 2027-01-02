import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import type { User } from '@supabase/supabase-js';
import { useLenis } from './hooks/useLenis';
import {
  STUDY_TRACKS,
  type StudyCase,
  type StudyLesson,
  type StudyTrack,
} from './data/studyCases';
import { clearAdminSnapshot } from './lib/adminStore';
import {
  emptyStudentProgress,
  normalizeCharacterRow,
  supabase,
  timedoorUsnToEmail,
  type StudentCharacter,
  type StudentProgress,
} from './lib/supabase';
import { TvScreenHub } from './components/TvScreenHub';
import { LessonPaperPage } from './components/LessonPaperPage';
import { StudyCasePage } from './components/StudyCasePage';
import {
  PaperUnscrambleTransition,
  type PaperAnimMode,
} from './components/PaperUnscrambleTransition';
import { RoamingGroundCharacter } from './components/RoamingGroundCharacter';
import { TvPaperCutoutLoader } from './components/TvPaperCutoutLoader';
import { resolvePageTitle, type HubSubMenu } from './utils/pageTitle';

export default function App() {
  const lenisRef = useLenis();

  const [isPoweredOn, setIsPoweredOn] = useState(true);
  const [penguinNote, setPenguinNote] = useState<'book' | 'laptop' | null>(null);

  // Initial full-screen paper cutout page loader (runs once on first load)
  const [pageLoaderVisible, setPageLoaderVisible] = useState(true);
  const [pageLoaderExiting, setPageLoaderExiting] = useState(false);
  const pageLoadStartRef = useRef<number>(
    typeof performance !== 'undefined' ? performance.now() : 0
  );

  // Supabase Auth, Course Enrollment, Admin Flag, Personal Character & Global Classmate Crowd
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [timedoorUsn, setTimedoorUsn] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminNickname, setAdminNickname] = useState<string | null>(null);
  const [enrolledTracks, setEnrolledTracks] = useState<string[]>([]);
  const [character, setCharacter] = useState<StudentCharacter | null>(null);
  const [progress, setProgress] = useState<StudentProgress | null>(null);
  const [globalCharacters, setGlobalCharacters] = useState<StudentCharacter[]>(
    []
  );

  const [selectedTrackId, setSelectedTrackId] = useState<
    StudyTrack['id'] | null
  >(null);
  const [isExplorerOpen, setIsExplorerOpen] = useState(false);
  const [activeHubSubMenu, setActiveHubSubMenu] = useState<HubSubMenu>('none');
  const [activeRoute, setActiveRoute] = useState<{
    trackId: StudyTrack['id'];
    lessonIdx: number;
    caseIdx?: number | null;
  } | null>(null);

  // Crumpled paper unscramble / fold transition state
  const [paperMode, setPaperMode] = useState<PaperAnimMode>('idle');
  const pendingRouteRef = useRef<{
    trackId: StudyTrack['id'];
    lessonIdx: number;
    caseIdx?: number | null;
  } | null>(null);

  // Guard ref so explicit login awaits roster + character BEFORE setting user (eliminates Customizer flash!)
  const manualLoginInFlightRef = useRef(false);

  // Fetch global roaming character crowd (visible to everyone visiting the Study Hub!)
  const loadGlobalCrowd = useCallback(async () => {
    const { data } = await supabase
      .from('student_characters')
      .select('user_id, display_usn, animal, hat, equipped_hat, is_hidden')
      .eq('is_hidden', false)
      .order('updated_at', { ascending: false })
      .limit(30);

    if (data) {
      setGlobalCharacters(data.map((row) => normalizeCharacterRow(row)));
    }
  }, []);

  const refreshStudentProgress = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from('student_progress')
      .select(
        'user_id, coins, xp_level, total_accepted, claimed_tiers, unlocked_hats, present_claimed'
      )
      .eq('user_id', uid)
      .maybeSingle();

    setProgress(
      (data as StudentProgress | null) ?? emptyStudentProgress(uid)
    );
  }, []);

  // Fetch logged-in student's RLS-protected enrolled courses, admin flag, personal character & pass progress atomically
  const hydrateAuthenticatedUser = useCallback(async (authUser: User) => {
    const [rosterRes, charRes, progRes] = await Promise.all([
      supabase
        .from('student_roster')
        .select('timedoor_usn, enrolled_tracks, is_admin, admin_nickname')
        .eq('user_id', authUser.id)
        .maybeSingle(),
      supabase
        .from('student_characters')
        .select('user_id, display_usn, animal, hat, equipped_hat, is_hidden')
        .eq('user_id', authUser.id)
        .maybeSingle(),
      supabase
        .from('student_progress')
        .select(
          'user_id, coins, xp_level, total_accepted, claimed_tiers, unlocked_hats, present_claimed'
        )
        .eq('user_id', authUser.id)
        .maybeSingle(),
    ]);

    const tracks =
      (rosterRes.data?.enrolled_tracks as string[] | undefined) ?? [];
    // Batch all state updates together so `user`, `character`, and `progress` commit in the exact same render!
    setTimedoorUsn((rosterRes.data?.timedoor_usn as string | undefined) ?? '');
    setIsAdmin(Boolean(rosterRes.data?.is_admin));
    setAdminNickname(
      (rosterRes.data?.admin_nickname as string | null | undefined) ?? null
    );
    setEnrolledTracks(tracks);
    setCharacter(charRes.data ? normalizeCharacterRow(charRes.data) : null);
    setProgress(
      (progRes.data as StudentProgress | null) ??
        emptyStudentProgress(authUser.id)
    );
    setUser(authUser);
  }, []);

  const handleAuthenticate = useCallback(
    async (cleanUsn: string, cleanPw: string): Promise<string | null> => {
      manualLoginInFlightRef.current = true;
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: timedoorUsnToEmail(cleanUsn),
          password: cleanPw,
        });

        if (error || !data.user) {
          manualLoginInFlightRef.current = false;
          return 'USN not registered yet. Ask Mr. Revan!';
        }

        await hydrateAuthenticatedUser(data.user);
        manualLoginInFlightRef.current = false;
        return null;
      } catch {
        manualLoginInFlightRef.current = false;
        return 'Connection error. Please try again.';
      }
    },
    [hydrateAuthenticatedUser]
  );

  // Subscribe to Realtime changes on student_characters so new classmates appear live
  useEffect(() => {
    void loadGlobalCrowd();

    const channel = supabase
      .channel('public-characters-feed')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_characters',
        },
        (payload) => {
          void loadGlobalCrowd();
          const newRow = payload.new as
            | {
                user_id?: string;
                display_usn?: string;
                animal?: string;
                hat?: string | null;
                equipped_hat?: string | null;
                is_hidden?: boolean | null;
              }
            | undefined;
          if (
            newRow &&
            newRow.user_id &&
            newRow.display_usn &&
            newRow.animal &&
            newRow.user_id === user?.id
          ) {
            setCharacter(
              normalizeCharacterRow({
                user_id: newRow.user_id,
                display_usn: newRow.display_usn,
                animal: newRow.animal,
                hat: newRow.hat,
                equipped_hat: newRow.equipped_hat,
                is_hidden: newRow.is_hidden,
              })
            );
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadGlobalCrowd, user?.id]);

  const handleCharacterSaved = useCallback((saved: StudentCharacter) => {
    setCharacter(saved);
    setGlobalCharacters((prev) => {
      if (saved.is_hidden) {
        return prev.filter((c) => c.user_id !== saved.user_id);
      }
      const idx = prev.findIndex((c) => c.user_id === saved.user_id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = saved;
        return copy;
      }
      return [saved, ...prev];
    });
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      const sessionUser = session?.user ?? null;
      if (sessionUser) {
        await hydrateAuthenticatedUser(sessionUser);
      } else {
        setUser(null);
      }
      if (mounted) setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Skip intermediate commit while handleAuthenticate is hydrating character & admin flags!
      if (manualLoginInFlightRef.current) return;

      const nextUser = session?.user ?? null;
      if (nextUser) {
        void hydrateAuthenticatedUser(nextUser);
      } else {
        clearAdminSnapshot();
        setUser(null);
        setTimedoorUsn('');
        setIsAdmin(false);
        setAdminNickname(null);
        setEnrolledTracks([]);
        setCharacter(null);
        setProgress(null);
        setIsExplorerOpen(false);
        setActiveRoute(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateAuthenticatedUser]);

  // Lock page scroll while the initial full-screen loading screen covers the viewport
  useEffect(() => {
    if (pageLoaderVisible && !pageLoaderExiting) {
      document.body.style.overflow = 'hidden';
      lenisRef.current?.stop();
      return () => {
        document.body.style.overflow = '';
        lenisRef.current?.start();
      };
    }
    document.body.style.overflow = '';
    lenisRef.current?.start();
  }, [pageLoaderVisible, pageLoaderExiting, lenisRef]);

  // Dismiss initial full-screen paper cutout loader once auth + core scene assets are ready
  useEffect(() => {
    if (authLoading || !pageLoaderVisible) return;

    let cancelled = false;
    let exitTimer: number | undefined;
    let hideTimer: number | undefined;

    const preloadCoreImages = Promise.all(
      ['/assets/bg-sky.webp', '/assets/tv-frame.webp', '/assets/fg-grass.webp'].map(
        (src) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => resolve();
            img.onerror = () => resolve();
            img.src = src;
          })
      )
    );

    // Cap image wait so a slow connection never stalls the intro curtain
    const imageGate = Promise.race([
      preloadCoreImages,
      new Promise<void>((resolve) => window.setTimeout(resolve, 650)),
    ]);

    void imageGate.then(() => {
      if (cancelled) return;
      const elapsed = performance.now() - pageLoadStartRef.current;
      const minIntroMs = 950;
      const waitMs = Math.max(0, minIntroMs - elapsed);

      exitTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPageLoaderExiting(true);
        hideTimer = window.setTimeout(() => {
          if (!cancelled) setPageLoaderVisible(false);
        }, 450);
      }, waitMs);
    });

    return () => {
      cancelled = true;
      if (exitTimer !== undefined) window.clearTimeout(exitTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
    };
  }, [authLoading, pageLoaderVisible]);

  // Live Realtime updates on student_progress (coins from submit + XP level when Admin accepts!)
  useEffect(() => {
    if (!user) return;
    const uid = user.id;

    const progChannel = supabase
      .channel(`student-progress-${uid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'student_progress',
          filter: `user_id=eq.${uid}`,
        },
        () => {
          void refreshStudentProgress(uid);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(progChannel);
    };
  }, [user, refreshStudentProgress]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // Enforce course access authorization on active route (Admin can preview all tracks)
  const activeTrack: StudyTrack | null =
    activeRoute && (isAdmin || enrolledTracks.includes(activeRoute.trackId))
      ? (STUDY_TRACKS.find((t) => t.id === activeRoute.trackId) ?? null)
      : null;

  const activeLesson: StudyLesson | null =
    activeTrack && activeRoute
      ? (activeTrack.lessons[activeRoute.lessonIdx] ?? null)
      : null;

  const activeStudyCase: StudyCase | null =
    activeLesson &&
    activeRoute &&
    typeof activeRoute.caseIdx === 'number'
      ? (activeLesson.cases[activeRoute.caseIdx] ?? null)
      : null;

  const selectedTrackTitle =
    selectedTrackId
      ? (STUDY_TRACKS.find((t) => t.id === selectedTrackId)?.title ?? null)
      : null;

  useEffect(() => {
    document.title = resolvePageTitle({
      authLoading,
      isAuthenticated: Boolean(user),
      isAdmin,
      hasCharacter: Boolean(character),
      subMenu: activeHubSubMenu,
      isExplorerOpen,
      selectedTrackTitle,
      activeLessonLabel: activeLesson?.label ?? null,
      activeLessonTopic: activeLesson?.topic ?? null,
      activeCaseTitle: activeStudyCase?.title ?? null,
    });
  }, [
    authLoading,
    user,
    isAdmin,
    character,
    activeHubSubMenu,
    isExplorerOpen,
    selectedTrackTitle,
    activeLesson,
    activeStudyCase,
  ]);

  const resetScrollTopImmediate = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
      requestAnimationFrame(() => lenisRef.current?.resize());
    } else {
      window.scrollTo(0, 0);
    }
  }, [lenisRef]);

  const handleEnterLesson = (track: StudyTrack, lesson: StudyLesson) => {
    if (paperMode !== 'idle') return;
    if (!isAdmin && !enrolledTracks.includes(track.id)) return;
    const idx = track.lessons.findIndex((l) => l.id === lesson.id);
    if (idx < 0) return;

    window.history.pushState(
      { trackId: track.id, lessonIdx: idx, caseIdx: null },
      ''
    );
    pendingRouteRef.current = {
      trackId: track.id,
      lessonIdx: idx,
      caseIdx: null,
    };
    setPaperMode('unscrambling');
  };

  const handleOpenStudyCase = useCallback(
    (caseIdx: number) => {
      if (!activeTrack || !activeLesson || !activeRoute) return;
      if (caseIdx < 0 || caseIdx >= activeLesson.cases.length) return;
      const nextRoute = {
        trackId: activeTrack.id,
        lessonIdx: activeRoute.lessonIdx,
        caseIdx,
      };
      window.history.pushState(nextRoute, '');
      setActiveRoute(nextRoute);
      resetScrollTopImmediate();
    },
    [activeTrack, activeLesson, activeRoute, resetScrollTopImmediate]
  );

  const handleSelectStudyCase = useCallback(
    (nextCaseIdx: number) => {
      if (!activeTrack || !activeLesson || !activeRoute) return;
      if (nextCaseIdx < 0 || nextCaseIdx >= activeLesson.cases.length) return;
      const nextRoute = {
        trackId: activeTrack.id,
        lessonIdx: activeRoute.lessonIdx,
        caseIdx: nextCaseIdx,
      };
      window.history.replaceState(nextRoute, '');
      setActiveRoute(nextRoute);
      resetScrollTopImmediate();
    },
    [activeTrack, activeLesson, activeRoute, resetScrollTopImmediate]
  );

  const handleBackToLesson = useCallback(() => {
    setActiveRoute((prev) =>
      prev
        ? { trackId: prev.trackId, lessonIdx: prev.lessonIdx, caseIdx: null }
        : null
    );
    resetScrollTopImmediate();
  }, [resetScrollTopImmediate]);

  const handleSheetFlattened = useCallback(() => {
    setActiveRoute(pendingRouteRef.current);
    resetScrollTopImmediate();
    requestAnimationFrame(() => {
      setPaperMode('revealing');
    });
  }, [resetScrollTopImmediate]);

  const handlePaperFinished = useCallback(() => {
    setPaperMode('idle');
  }, []);

  const handleBackToFolders = useCallback(() => {
    if (paperMode !== 'idle') return;
    setActiveRoute(null);
    resetScrollTopImmediate();
    setPaperMode('folding');
  }, [paperMode, resetScrollTopImmediate]);

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const state = e.state as {
        trackId?: StudyTrack['id'];
        lessonIdx?: number;
        caseIdx?: number | null;
      } | null;

      if (state?.trackId && typeof state.lessonIdx === 'number') {
        setActiveRoute({
          trackId: state.trackId,
          lessonIdx: state.lessonIdx,
          caseIdx:
            typeof state.caseIdx === 'number' ? state.caseIdx : null,
        });
        resetScrollTopImmediate();
        return;
      }

      setActiveRoute(null);
      resetScrollTopImmediate();
      setPaperMode('folding');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [resetScrollTopImmediate]);

  const handleSelectSiblingLesson = (nextIdx: number) => {
    if (!activeTrack || !activeRoute) return;
    if (nextIdx < 0 || nextIdx >= activeTrack.lessons.length) return;
    const nextRoute = {
      trackId: activeTrack.id,
      lessonIdx: nextIdx,
      caseIdx: null,
    };
    window.history.replaceState(nextRoute, '');
    setActiveRoute(nextRoute);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 0.5 });
      requestAnimationFrame(() => lenisRef.current?.resize());
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Normalized cursor coordinates (-0.5 to +0.5) for 60fps Framer Motion parallax
  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);

  const smoothX = useSpring(rawMouseX, {
    stiffness: 70,
    damping: 22,
    mass: 0.5,
    restDelta: 0.0005,
  });
  const smoothY = useSpring(rawMouseY, {
    stiffness: 70,
    damping: 22,
    mass: 0.5,
    restDelta: 0.0005,
  });

  useEffect(() => {
    if (activeLesson !== null) return;

    let rafId = 0;
    let nextX = 0;
    let nextY = 0;
    let pending = false;

    const flush = () => {
      pending = false;
      rawMouseX.set(nextX);
      rawMouseY.set(nextY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      nextX = e.clientX / window.innerWidth - 0.5;
      nextY = e.clientY / window.innerHeight - 0.5;
      if (!pending) {
        pending = true;
        rafId = requestAnimationFrame(flush);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [activeLesson, rawMouseX, rawMouseY]);

  const { scrollYProgress } = useScroll();
  const skyScrollY = useTransform(scrollYProgress, [0, 1], [0, 36]);
  const tvScrollY = useTransform(scrollYProgress, [0, 1], [0, -14]);

  const skyX = useTransform(smoothX, [-0.5, 0.5], [14, -14]);
  const skyMouseY = useTransform(smoothY, [-0.5, 0.5], [10, -10]);
  const skyCombinedY = useTransform(() => skyMouseY.get() + skyScrollY.get());

  const headerX = useTransform(smoothX, [-0.5, 0.5], [-7, 7]);
  const headerY = useTransform(smoothY, [-0.5, 0.5], [-4, 4]);

  const tvX = useTransform(smoothX, [-0.5, 0.5], [-13, 13]);
  const tvMouseY = useTransform(smoothY, [-0.5, 0.5], [-8, 8]);
  const tvCombinedY = useTransform(() => tvMouseY.get() + tvScrollY.get());

  const grassX = useTransform(smoothX, [-0.5, 0.5], [-22, 22]);
  const grassY = useTransform(smoothY, [-0.5, 0.5], [-10, 10]);

  const bookPenguinX = useTransform(smoothX, [-0.5, 0.5], [-32, 32]);
  const bookPenguinY = useTransform(smoothY, [-0.5, 0.5], [-16, 16]);

  const laptopPenguinX = useTransform(smoothX, [-0.5, 0.5], [-42, 42]);
  const laptopPenguinY = useTransform(smoothY, [-0.5, 0.5], [-20, 20]);

  return (
    <>
      {pageLoaderVisible && (
        <TvPaperCutoutLoader
          label="Loading..."
          exiting={pageLoaderExiting}
          fullScreen
        />
      )}

      <PaperUnscrambleTransition
        mode={paperMode}
        onSheetFlattened={handleSheetFlattened}
        onFinished={handlePaperFinished}
      />

      {activeTrack &&
      activeLesson &&
      activeRoute &&
      activeStudyCase &&
      typeof activeRoute.caseIdx === 'number' ? (
        <StudyCasePage
          track={activeTrack}
          lesson={activeLesson}
          studyCase={activeStudyCase}
          caseIndex={activeRoute.caseIdx}
          totalCases={activeLesson.cases.length}
          userId={user?.id ?? ''}
          timedoorUsn={timedoorUsn}
          studentName={
            adminNickname || character?.display_usn || timedoorUsn || 'student'
          }
          onBackToLesson={handleBackToLesson}
          onSelectCase={handleSelectStudyCase}
          onSubmitted={() => {
            if (user) void refreshStudentProgress(user.id);
          }}
        />
      ) : activeTrack && activeLesson && activeRoute ? (
        <LessonPaperPage
          track={activeTrack}
          lesson={activeLesson}
          lessonIndex={activeRoute.lessonIdx}
          totalLessons={activeTrack.lessons.length}
          userId={user?.id ?? ''}
          isAdmin={isAdmin}
          onBackToFolders={handleBackToFolders}
          onSelectSiblingLesson={handleSelectSiblingLesson}
          onOpenStudyCase={handleOpenStudyCase}
        />
      ) : (
        <div className="relative min-h-[126vh] w-full overflow-hidden bg-[#a7d7ff] flex flex-col">
          {/* LAYER 0: Single-Layer GPU Dithered Blue Sky & Clouds Backdrop */}
          <div
            aria-hidden="true"
            className="fixed inset-0 -z-0 pointer-events-none overflow-hidden"
          >
            <motion.img
              src="/assets/bg-sky.webp"
              alt=""
              decoding="async"
              draggable={false}
              style={{ x: skyX, y: skyCombinedY, scale: 1.07 }}
              className="w-full h-full object-cover object-top select-none gpu-layer will-change-transform"
            />
          </div>

          {/* LAYER 1: Top Editorial Serif Header */}
          <motion.header
            style={{ x: headerX, y: headerY }}
            className="relative z-30 w-full max-w-[1220px] mx-auto px-5 sm:px-10 pt-5 sm:pt-7 flex items-baseline justify-between gap-4 select-none gpu-layer"
          >
            <h1
              className="font-editorial italic text-white text-[34px] sm:text-[52px] lg:text-[60px] leading-none tracking-[-0.01em]"
              style={{ textShadow: '0 2px 8px rgba(24, 84, 170, 0.35)' }}
            >
              Mr. Revan
            </h1>

            <p
              className="font-editorial italic text-[24px] sm:text-[40px] lg:text-[46px] leading-none tracking-[-0.01em] text-right"
              style={{ textShadow: '0 2px 8px rgba(24, 84, 170, 0.32)' }}
            >
              <span className="text-white">collection of </span>
              <span className="text-[#ffe81f]">studycase</span>
            </p>
          </motion.header>

          {/* MAIN SCENE STAGE: CRT TV Monitor + Flat Ground Below TV + Roaming Character + Penguins */}
          <main className="relative z-10 w-full flex-1 flex flex-col items-center pt-3 sm:pt-5">
            <motion.div
              style={{
                width: 'var(--crt-w)',
                x: tvX,
                y: tvCombinedY,
                aspectRatio: '1512 / 1643',
              }}
              className="relative z-10 gpu-layer will-change-transform"
            >
              <div
                aria-hidden="true"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(15, 49, 102, 0.30) 35%, rgba(15, 49, 102, 0) 74%)',
                }}
                className="absolute -inset-x-[6%] top-[2%] bottom-[10%] pointer-events-none"
              />

              <TvScreenHub
                isPoweredOn={isPoweredOn}
                authLoading={authLoading}
                user={user}
                timedoorUsn={timedoorUsn}
                isAdmin={isAdmin}
                adminNickname={adminNickname}
                enrolledTracks={enrolledTracks}
                character={character}
                progress={progress}
                onProgressUpdated={setProgress}
                onRefreshProgress={() => {
                  if (user) void refreshStudentProgress(user.id);
                }}
                onModerationChanged={() => {
                  void loadGlobalCrowd();
                }}
                onAuthenticate={handleAuthenticate}
                onCharacterSaved={handleCharacterSaved}
                onSignOut={handleSignOut}
                selectedTrackId={selectedTrackId}
                onSelectTrackId={setSelectedTrackId}
                isExplorerOpen={isExplorerOpen}
                onExplorerOpenChange={setIsExplorerOpen}
                onEnterLesson={handleEnterLesson}
                onSubMenuChange={setActiveHubSubMenu}
              />

              <img
                src="/assets/tv-frame.webp"
                alt="Retro CRT Monitor Frame"
                decoding="async"
                draggable={false}
                className="relative z-10 w-full h-full object-contain pointer-events-none select-none"
              />

              <button
                type="button"
                onClick={() => setIsPoweredOn((prev) => !prev)}
                title={isPoweredOn ? 'Turn CRT screen off' : 'Turn CRT screen on'}
                aria-label="Toggle monitor power"
                style={{
                  left: '92.6%',
                  top: '77.8%',
                  width: '5.4%',
                  height: '4.6%',
                }}
                className="absolute z-20 rounded-full cursor-pointer hover:ring-2 hover:ring-[#ffe81f]/80"
              />
            </motion.div>

            {/* LAYER 3 + 4 + 5: Flat Grassy Ground Below TV + Student's Roaming Low-Poly Character + Penguins */}
            <div
              style={{ marginTop: 'calc(var(--crt-w) * -0.171)' }}
              className="relative z-20 w-full pointer-events-none flex-1 flex flex-col"
            >
              <motion.div
                style={{ x: grassX, y: grassY }}
                className="relative w-[110%] -left-[5%] -mb-6 flex-1 flex flex-col gpu-layer will-change-transform"
              >
                <img
                  src="/assets/fg-grass.webp"
                  alt=""
                  decoding="async"
                  draggable={false}
                  className="w-full flex-1 min-h-[260px] sm:min-h-[370px] lg:min-h-[430px] object-cover object-top select-none block"
                />
              </motion.div>

              {/* Global Crowd of Students' Low-Poly 3D Characters Roaming & Meeting on the Grass */}
              <motion.div
                style={{ x: grassX, y: grassY }}
                className="absolute inset-0 gpu-layer"
              >
                <RoamingGroundCharacter
                  characters={globalCharacters}
                  currentUserId={user?.id ?? null}
                />
              </motion.div>

              <div className="absolute inset-0 max-w-[1180px] mx-auto px-4 sm:px-10">
                {/* Left Penguin Reading Book */}
                <motion.div
                  style={{ x: bookPenguinX, y: bookPenguinY }}
                  className="absolute left-3 sm:left-6 lg:left-8 -top-12 sm:-top-22 lg:-top-26 w-[136px] sm:w-[215px] lg:w-[250px] pointer-events-auto gpu-layer will-change-transform"
                >
                  <AnimatePresence>
                    {penguinNote === 'book' && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.9 }}
                        className="absolute -top-9 left-2 px-2.5 py-1 rounded-[4px] bg-[#fffef8] text-[#18202c] border border-[#2b3445] font-retro text-[10px] sm:text-xs whitespace-nowrap shadow-md"
                      >
                        psst... read the brief twice!
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={() =>
                      setPenguinNote((cur) => (cur === 'book' ? null : 'book'))
                    }
                    aria-label="Penguin reading a book"
                    className="w-full cursor-pointer focus:outline-none transition-transform duration-150 hover:scale-105 hover:-rotate-2 active:scale-95"
                  >
                    <img
                      src="/assets/penguin-book.webp"
                      alt="Halftone penguin reading a book"
                      decoding="async"
                      draggable={false}
                      className="w-full h-auto select-none"
                    />
                  </button>
                </motion.div>

                {/* Right Penguin Typing on Laptop */}
                <motion.div
                  style={{ x: laptopPenguinX, y: laptopPenguinY }}
                  className="absolute right-3 sm:right-8 lg:right-10 top-8 sm:top-14 lg:top-16 w-[152px] sm:w-[240px] lg:w-[280px] pointer-events-auto gpu-layer will-change-transform"
                >
                  <AnimatePresence>
                    {penguinNote === 'laptop' && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 4, scale: 0.9 }}
                        className="absolute -top-9 right-2 px-2.5 py-1 rounded-[4px] bg-[#fffef8] text-[#18202c] border border-[#2b3445] font-retro text-[10px] sm:text-xs whitespace-nowrap shadow-md"
                      >
                        cooking studycase solutions...
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <button
                    type="button"
                    onClick={() =>
                      setPenguinNote((cur) =>
                        cur === 'laptop' ? null : 'laptop'
                      )
                    }
                    aria-label="Penguin working on a laptop"
                    className="w-full cursor-pointer focus:outline-none transition-transform duration-150 hover:scale-105 hover:rotate-2 active:scale-95"
                  >
                    <img
                      src="/assets/penguin-laptop.webp"
                      alt="Halftone penguin typing on a laptop"
                      decoding="async"
                      draggable={false}
                      className="w-full h-auto select-none"
                    />
                  </button>
                </motion.div>
              </div>
            </div>
          </main>
        </div>
      )}
    </>
  );
}
