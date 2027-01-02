import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  getAdminSnapshot,
  patchAdminRosterEntry,
  refreshAdminSnapshot,
  removeAdminHelpMessage,
  subscribeAdminSnapshot,
  upsertAdminHelpMessage,
  upsertAdminRosterRow,
  upsertAdminSubmissionRow,
  type AdminSnapshot,
} from '../lib/adminStore';
import {
  formatShortStudyCaseLabel,
  supabase,
  type StudentCharacter,
  type StudentHelpMessage,
  type StudentRosterEntry,
  type StudentSubmission,
} from '../lib/supabase';
import { AdminScriptRunner } from './AdminScriptRunner';

const TRACK_CHIPS: { id: 'python-coder' | 'python-gamedev' | 'js-dev'; short: string }[] = [
  { id: 'python-coder', short: 'PY' },
  { id: 'python-gamedev', short: 'GAME' },
  { id: 'js-dev', short: 'JS' },
];

function EyeVisibilityIcon({ hidden }: { hidden: boolean }) {
  if (hidden) {
    return (
      <svg
        viewBox="0 0 18 18"
        className="w-3 h-3 shrink-0"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M2.2 2.2L15.8 15.8M7.4 7.55A2.2 2.2 0 0 0 10.45 10.6M4.2 5.3C2.85 6.32 1.9 7.72 1.5 9C2.55 12.1 5.45 14.1 9 14.1C10.45 14.1 11.8 13.75 12.95 13.15M7.2 4.05C7.78 3.95 8.38 3.9 9 3.9C12.55 3.9 15.45 5.9 16.5 9C16.16 10.02 15.56 10.95 14.76 11.73"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 18 18"
      className="w-3 h-3 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1.5 9C2.55 5.9 5.45 3.9 9 3.9C12.55 3.9 15.45 5.9 16.5 9C15.45 12.1 12.55 14.1 9 14.1C5.45 14.1 2.55 12.1 1.5 9Z"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinejoin="round"
      />
      <circle
        cx="9"
        cy="9"
        r="2.3"
        stroke="currentColor"
        strokeWidth="1.55"
      />
    </svg>
  );
}

export function AdminUsersPanel({
  adminUserId,
  onClose,
  onModerationChanged,
}: {
  adminUserId: string;
  onClose: () => void;
  onModerationChanged?: () => void;
}) {
  const [snap, setSnap] = useState<AdminSnapshot | null>(() =>
    getAdminSnapshot(adminUserId)
  );

  const [newUsn, setNewUsn] = useState('');
  const [newTracks, setNewTracks] = useState<string[]>(['python-coder']);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Inline Nickname Editor state
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [nickDraft, setNickDraft] = useState('');
  const [nickError, setNickError] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => setSnap(getAdminSnapshot(adminUserId));
    sync();
    const unsub = subscribeAdminSnapshot(sync);

    // Silent background SWR revalidate
    const current = getAdminSnapshot(adminUserId);
    if (!current || Date.now() - current.loadedAt > 8_000) {
      void refreshAdminSnapshot(adminUserId);
    }

    return unsub;
  }, [adminUserId]);

  const roster = snap?.roster ?? [];
  const charMap = snap?.charMap ?? {};
  const progMap = snap?.progMap ?? {};
  const loading = snap === null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingEntryId !== null) {
          setEditingEntryId(null);
          setNickError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, editingEntryId]);

  const toggleNewTrack = (id: string) => {
    setNewTracks((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const clean = newUsn.trim();
    if (!/^\d{8}$/.test(clean)) {
      setStatusMsg('USN must be exactly 8 digits.');
      return;
    }

    setAdding(true);
    const { data, error } = await supabase
      .from('student_roster')
      .insert({
        timedoor_usn: clean,
        enrolled_tracks: newTracks,
      })
      .select(
        'id, user_id, timedoor_usn, admin_nickname, is_character_hidden, enrolled_tracks, is_admin, created_at'
      )
      .single();
    setAdding(false);

    if (error || !data) {
      setStatusMsg('USN already exists or could not be added.');
      return;
    }

    upsertAdminRosterRow(adminUserId, data as StudentRosterEntry);
    setNewUsn('');
    setStatusMsg(`Added ${clean} (password: ${clean})`);
  };

  const handleToggleStudentTrack = async (
    entry: StudentRosterEntry,
    trackId: string
  ) => {
    const has = entry.enrolled_tracks.includes(trackId);
    const updated = has
      ? entry.enrolled_tracks.filter((t) => t !== trackId)
      : [...entry.enrolled_tracks, trackId];

    // 0ms optimistic update
    patchAdminRosterEntry(adminUserId, entry.id, { enrolled_tracks: updated });

    const { error } = await supabase
      .from('student_roster')
      .update({ enrolled_tracks: updated })
      .eq('id', entry.id);

    if (error) {
      void refreshAdminSnapshot(adminUserId);
    }
  };

  const openNicknameEditor = (
    entry: StudentRosterEntry,
    char?: StudentCharacter
  ) => {
    setEditingEntryId(entry.id);
    setNickDraft(entry.admin_nickname ?? char?.display_usn ?? '');
    setNickError(null);
  };

  const handleSaveNickname = async (
    entry: StudentRosterEntry,
    nextNickname: string | null
  ) => {
    setNickError(null);
    const cleaned = nextNickname === null ? null : nextNickname.trim();
    if (cleaned !== null && (cleaned.length < 2 || cleaned.length > 18)) {
      setNickError('2–18 chars');
      return;
    }

    // 0ms optimistic update + close inline editor immediately
    patchAdminRosterEntry(adminUserId, entry.id, { admin_nickname: cleaned });
    setEditingEntryId(null);
    setStatusMsg(
      cleaned !== null
        ? `Nickname ${entry.timedoor_usn} → @${cleaned}`
        : `Nickname ${entry.timedoor_usn} dibuka kuncinya`
    );

    const { error } = await supabase
      .from('student_roster')
      .update({ admin_nickname: cleaned })
      .eq('id', entry.id);

    if (error) {
      setStatusMsg('Gagal menyimpan nickname.');
      void refreshAdminSnapshot(adminUserId);
      return;
    }

    onModerationChanged?.();
  };

  const handleToggleHideCharacter = async (
    entry: StudentRosterEntry,
    currentlyHidden: boolean
  ) => {
    const nextHidden = !currentlyHidden;

    // 0ms optimistic toggle
    patchAdminRosterEntry(adminUserId, entry.id, {
      is_character_hidden: nextHidden,
    });
    setStatusMsg(
      nextHidden
        ? `Karakter ${entry.timedoor_usn} disembunyikan`
        : `Karakter ${entry.timedoor_usn} ditampilkan kembali`
    );

    const { error } = await supabase
      .from('student_roster')
      .update({ is_character_hidden: nextHidden })
      .eq('id', entry.id);

    if (error) {
      void refreshAdminSnapshot(adminUserId);
      return;
    }

    onModerationChanged?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-20 bg-black/58"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.91, y: 18 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          transition: { duration: 0.23, ease: [0.22, 1, 0.36, 1] },
        }}
        exit={{
          opacity: 0,
          scale: 0.91,
          y: 18,
          transition: { duration: 0.19, ease: [0.4, 0, 1, 1] },
        }}
        className="absolute inset-x-[2.5%] top-[5.8%] bottom-[5.5%] flex flex-col rounded-[3px] overflow-hidden bg-[#18181a] border border-white/15 text-[#f1f3f5] shadow-2xl gpu-layer"
      >
        {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#202024] border-b border-white/10 shrink-0 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-[3px] bg-white/[0.06] hover:bg-white/[0.14] font-retro text-[11px] cursor-pointer"
          >
            ←
          </button>
          <span className="font-retro text-xs font-semibold text-white">
            Users ({roster.length})
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-6 h-6 rounded-[3px] hover:bg-[#c42b1c] flex items-center justify-center text-white/75 hover:text-white text-xs cursor-pointer"
        >
          ✕
        </button>
      </div>

      {/* Quick Add Student Form */}
      <form
        onSubmit={handleAddStudent}
        className="flex flex-wrap items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 bg-[#1c1c20] border-b border-white/10 shrink-0 font-retro text-[10.5px]"
      >
        <input
          type="text"
          inputMode="numeric"
          maxLength={8}
          value={newUsn}
          onChange={(e) => setNewUsn(e.target.value.replace(/\D/g, ''))}
          placeholder="New 8-digit USN"
          className="w-28 sm:w-32 px-2 py-1 rounded-[2px] bg-white/[0.07] border border-white/15 text-white placeholder:text-white/35 focus:border-[#ffe81f] focus:outline-none"
        />

        <div className="flex items-center gap-1">
          {TRACK_CHIPS.map((tc) => {
            const on = newTracks.includes(tc.id);
            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => toggleNewTrack(tc.id)}
                className={`px-1.5 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                  on
                    ? 'bg-[#ffe81f] text-[#111318] font-semibold'
                    : 'bg-white/[0.07] text-white/55 hover:text-white'
                }`}
              >
                {tc.short}
              </button>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={adding}
          className="px-2.5 py-1 rounded-[2px] bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
        >
          {adding ? '...' : '+ Add'}
        </button>

        {statusMsg && (
          <span className="text-[10px] text-[#ffe81f] truncate">
            {statusMsg}
          </span>
        )}
      </form>

      {/* Users Table List */}
      <div data-lenis-prevent className="flex-1 overflow-y-auto divide-y divide-white/[0.07]">
        {loading ? (
          <div className="p-5 font-retro text-xs text-white/45">Loading users...</div>
        ) : (
          roster.map((entry) => {
            const char = entry.user_id ? charMap[entry.user_id] : undefined;
            const prog = entry.user_id ? progMap[entry.user_id] : undefined;
            const isHidden = Boolean(
              entry.is_character_hidden ?? char?.is_hidden
            );
            const effectiveNick =
              entry.admin_nickname || char?.display_usn || null;
            const isEditingNick = editingEntryId === entry.id;
            const level = prog?.xp_level ?? 0;

            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 text-xs hover:bg-white/[0.04] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  {isEditingNick ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSaveNickname(entry, nickDraft);
                      }}
                      className="flex flex-wrap items-center gap-1 font-retro text-[10.5px]"
                    >
                      <input
                        type="text"
                        autoFocus
                        maxLength={18}
                        value={nickDraft}
                        onChange={(e) => {
                          setNickDraft(e.target.value);
                          setNickError(null);
                        }}
                        placeholder="Nickname (2–18)..."
                        className="w-34 sm:w-40 px-2 py-0.5 rounded-[2px] bg-[#101115] border border-white/25 focus:border-[#ffe81f] text-white placeholder:text-white/35 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2 py-0.5 rounded-[2px] bg-[#ffe81f] text-[#111318] font-semibold cursor-pointer"
                      >
                        Save
                      </button>
                      {entry.admin_nickname && (
                        <button
                          type="button"
                          onClick={() => void handleSaveNickname(entry, null)}
                          title="Unlock nickname"
                          className="px-1.5 py-0.5 rounded-[2px] bg-white/[0.08] text-white/70 hover:text-white cursor-pointer"
                        >
                          Unlock
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntryId(null);
                          setNickError(null);
                        }}
                        className="px-1.5 py-0.5 rounded-[2px] text-white/50 hover:text-white cursor-pointer"
                      >
                        ✕
                      </button>
                      {nickError && (
                        <span className="text-[#fca5a5] ml-1">{nickError}</span>
                      )}
                    </form>
                  ) : (
                    <div className="flex items-center gap-1.5 font-retro min-w-0">
                      <button
                        type="button"
                        onClick={() => openNicknameEditor(entry, char)}
                        title="Klik untuk ubah nickname"
                        className="group inline-flex items-center gap-1 text-left font-medium text-white hover:text-[#ffe81f] truncate cursor-pointer transition-colors"
                      >
                        <span className="truncate">
                          {effectiveNick ? `@${effectiveNick}` : '+ nickname'}
                        </span>
                        <span className="text-[10px] text-white/35 group-hover:text-[#ffe81f] shrink-0">
                          ✎
                        </span>
                      </button>
                      <span className="text-white/42 shrink-0">
                        ({entry.timedoor_usn})
                      </span>
                    </div>
                  )}

                  <div className="font-retro text-[10.5px] text-white/48 truncate mt-0.5">
                    {entry.is_admin
                      ? 'Admin'
                      : `Level ${level}/25${level >= 25 ? ' · 🎁' : ''}${
                          !char ? ' · no character' : isHidden ? ' · hidden' : ''
                        }`}
                  </div>
                </div>

                {/* Compact Eye Icon + Course Access Toggles */}
                <div className="flex items-center gap-1.5 shrink-0 font-retro text-[10px]">
                  <button
                    type="button"
                    onClick={() =>
                      void handleToggleHideCharacter(entry, isHidden)
                    }
                    title={
                      isHidden
                        ? 'Karakter disembunyikan (klik untuk tampilkan)'
                        : 'Sembunyikan karakter'
                    }
                    aria-label={isHidden ? 'Show character' : 'Hide character'}
                    className={`w-6 h-6 rounded-[2px] flex items-center justify-center cursor-pointer transition-colors ${
                      isHidden
                        ? 'bg-[#ef4444]/22 text-[#fca5a5] hover:bg-[#ef4444]/32'
                        : 'bg-white/[0.06] text-white/55 hover:text-white hover:bg-white/[0.13]'
                    }`}
                  >
                    <EyeVisibilityIcon hidden={isHidden} />
                  </button>

                  <div className="flex items-center gap-1">
                    {TRACK_CHIPS.map((tc) => {
                      const enrolled = entry.enrolled_tracks.includes(tc.id);
                      return (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => handleToggleStudentTrack(entry, tc.id)}
                          title={`Toggle ${tc.short}`}
                          className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                            enrolled
                              ? 'bg-white text-[#111318] font-semibold'
                              : 'bg-white/[0.06] text-white/40 hover:text-white/80'
                          }`}
                        >
                          {tc.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
      </motion.div>
    </motion.div>
  );
}

export function AdminSubmissionsPanel({
  adminUserId,
  onClose,
}: {
  adminUserId: string;
  onClose: () => void;
}) {
  const [snap, setSnap] = useState<AdminSnapshot | null>(() =>
    getAdminSnapshot(adminUserId)
  );
  const [boxCategory, setBoxCategory] = useState<'unread' | 'read'>('unread');
  const [filterTrack, setFilterTrack] = useState<string>('all');
  const [selectedSub, setSelectedSub] = useState<StudentSubmission | null>(null);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [rejectingSubId, setRejectingSubId] = useState<number | null>(null);
  const [inlineRejectReason, setInlineRejectReason] = useState('');

  useEffect(() => {
    const sync = () => setSnap(getAdminSnapshot(adminUserId));
    sync();
    const unsub = subscribeAdminSnapshot(sync);

    const current = getAdminSnapshot(adminUserId);
    if (!current || Date.now() - current.loadedAt > 8_000) {
      void refreshAdminSnapshot(adminUserId);
    }

    return unsub;
  }, [adminUserId]);

  const submissions = snap?.submissions ?? [];
  const loading = snap === null;

  const handleAcceptSubmission = useCallback(
    async (sub: StudentSubmission) => {
      if (sub.status === 'accepted') return;

      // 0ms optimistic accept
      const optimistic: StudentSubmission = {
        ...sub,
        status: 'accepted',
        review_status: 'accepted',
        rejection_reason: null,
        rejected_at: null,
        accepted_at: new Date().toISOString(),
      };
      upsertAdminSubmissionRow(adminUserId, optimistic);
      setSelectedSub((cur) => (cur?.id === sub.id ? optimistic : cur));
      setRejectingSubId((cur) => (cur === sub.id ? null : cur));

      setAcceptingId(sub.id);
      const { data, error } = await supabase
        .from('student_submissions')
        .update({ status: 'accepted' })
        .eq('id', sub.id)
        .select('*')
        .single();
      setAcceptingId(null);

      if (error || !data) {
        void refreshAdminSnapshot(adminUserId);
        return;
      }

      const updated = data as StudentSubmission;
      upsertAdminSubmissionRow(adminUserId, updated);
      setSelectedSub((cur) => (cur?.id === updated.id ? updated : cur));
    },
    [adminUserId]
  );

  const handleRejectSubmission = useCallback(
    async (sub: StudentSubmission, rawReason: string) => {
      const cleanReason = rawReason.trim();
      if (!cleanReason) return;

      const nowIso = new Date().toISOString();
      const tempMsgId = -Date.now();
      const shortCase = formatShortStudyCaseLabel(sub.lesson_label);
      const formattedBody = `[REJECTED_SUBMISSION]\nCourse: ${sub.track_title}\nCase: ${shortCase}\nAlasan: ${cleanReason}`;

      // 0ms optimistic update on submission + student's Help DM inbox thread!
      const optimisticSub: StudentSubmission = {
        ...sub,
        status: 'pending',
        review_status: 'rejected',
        rejection_reason: cleanReason,
        rejected_at: nowIso,
      };
      const optimisticMsg: StudentHelpMessage = {
        id: tempMsgId,
        student_user_id: sub.user_id,
        sender_user_id: adminUserId,
        sender_is_admin: true,
        body: formattedBody,
        read_at: null,
        created_at: nowIso,
      };

      upsertAdminSubmissionRow(adminUserId, optimisticSub);
      upsertAdminHelpMessage(adminUserId, optimisticMsg);
      setSelectedSub((cur) => (cur?.id === sub.id ? optimisticSub : cur));
      setRejectingSubId(null);
      setInlineRejectReason('');

      const { data, error } = await supabase.rpc('reject_student_submission', {
        p_submission_id: sub.id,
        p_reason: cleanReason,
      });

      if (error || !data) {
        removeAdminHelpMessage(adminUserId, tempMsgId);
        void refreshAdminSnapshot(adminUserId);
        return;
      }

      const payload = data as {
        submission?: StudentSubmission;
        message?: StudentHelpMessage;
      };
      if (payload.submission) {
        upsertAdminSubmissionRow(adminUserId, payload.submission);
        setSelectedSub((cur) =>
          cur?.id === payload.submission!.id ? payload.submission! : cur
        );
      }
      if (payload.message) {
        upsertAdminHelpMessage(adminUserId, payload.message, tempMsgId);
      }
    },
    [adminUserId]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (rejectingSubId !== null) {
        setRejectingSubId(null);
        setInlineRejectReason('');
      } else if (selectedSub) {
        setSelectedSub(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedSub, rejectingSubId, onClose]);

  const isReviewedSub = (s: StudentSubmission) =>
    s.status === 'accepted' ||
    s.review_status === 'accepted' ||
    s.review_status === 'rejected';

  const trackFiltered =
    filterTrack === 'all'
      ? submissions
      : submissions.filter((s) => s.track_id === filterTrack);

  const unreadList = trackFiltered.filter((s) => !isReviewedSub(s));
  const readList = trackFiltered.filter((s) => isReviewedSub(s));
  const visible = boxCategory === 'unread' ? unreadList : readList;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-20 bg-black/58"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.91, y: 18 }}
        animate={{
          opacity: 1,
          scale: 1,
          y: 0,
          transition: { duration: 0.23, ease: [0.22, 1, 0.36, 1] },
        }}
        exit={{
          opacity: 0,
          scale: 0.91,
          y: 18,
          transition: { duration: 0.19, ease: [0.4, 0, 1, 1] },
        }}
        className="absolute inset-x-[2.5%] top-[5.8%] bottom-[5.5%] flex flex-col rounded-[3px] overflow-hidden bg-[#18181a] border border-white/15 text-[#f1f3f5] shadow-2xl gpu-layer"
      >
        <AnimatePresence mode="wait" initial={false}>
          {selectedSub ? (
            <motion.div
              key={`runner-${selectedSub.id}`}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 18 }}
              transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 min-h-0 flex flex-col"
            >
              <AdminScriptRunner
                submission={selectedSub}
                accepting={acceptingId === selectedSub.id}
                onAccept={() => void handleAcceptSubmission(selectedSub)}
                onReject={(reason) =>
                  void handleRejectSubmission(selectedSub, reason)
                }
                onBack={() => setSelectedSub(null)}
                onClose={onClose}
              />
            </motion.div>
          ) : (
            <motion.div
              key="subs-inbox"
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.17, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 min-h-0 flex flex-col"
            >
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#202024] border-b border-white/10 shrink-0 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-0.5 rounded-[3px] bg-white/[0.06] hover:bg-white/[0.14] font-retro text-[11px] cursor-pointer shrink-0"
              >
                ←
              </button>
              <span className="font-retro text-xs font-semibold text-white truncate">
                Submissions
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-6 h-6 rounded-[3px] hover:bg-[#c42b1c] flex items-center justify-center text-white/75 hover:text-white text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Unread / Read Category + Course Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-1.5 bg-[#1c1c20] border-b border-white/10 shrink-0 font-retro text-[10px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setBoxCategory('unread')}
                className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                  boxCategory === 'unread'
                    ? 'bg-[#ffe81f] text-[#111318] font-semibold'
                    : 'bg-white/[0.06] text-white/60 hover:text-white'
                }`}
              >
                Unread ({unreadList.length})
              </button>
              <button
                type="button"
                onClick={() => setBoxCategory('read')}
                className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                  boxCategory === 'read'
                    ? 'bg-white text-[#111318] font-semibold'
                    : 'bg-white/[0.06] text-white/60 hover:text-white'
                }`}
              >
                Read ({readList.length})
              </button>
            </div>

            <div className="flex items-center gap-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'python-coder', label: 'Python' },
                { id: 'python-gamedev', label: 'Game Dev' },
                { id: 'js-dev', label: 'JavaScript' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTrack(tab.id)}
                  className={`px-2 py-0.5 rounded-[2px] cursor-pointer transition-colors ${
                    filterTrack === tab.id
                      ? 'bg-white/90 text-[#111318] font-semibold'
                      : 'bg-white/[0.06] text-white/55 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div data-lenis-prevent className="flex-1 overflow-y-auto divide-y divide-white/[0.07]">
            {loading ? (
              <div className="p-5 font-retro text-xs text-white/45">
                Loading submissions...
              </div>
            ) : visible.length === 0 ? (
              <div className="p-6 font-retro text-xs text-white/45 text-center">
                {boxCategory === 'unread'
                  ? 'All clean — no unread submissions.'
                  : 'No reviewed submissions in Read yet.'}
              </div>
            ) : (
              visible.map((sub) => {
                const isAccepted =
                  sub.status === 'accepted' || sub.review_status === 'accepted';
                const isRejected =
                  !isAccepted && sub.review_status === 'rejected';
                const isRejectDrawerOpen = rejectingSubId === sub.id;

                return (
                  <div key={sub.id} className="transition-colors hover:bg-white/[0.04]">
                    <div
                      onClick={() => setSelectedSub(sub)}
                      className="w-full flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-retro text-xs text-white font-medium truncate">
                          @{sub.student_name}{' '}
                          <span className="text-white/45 font-normal">
                            ({sub.timedoor_usn})
                          </span>
                        </div>
                        <div className="font-retro text-[10.5px] text-white/60 truncate mt-0.5">
                          {sub.track_title} ·{' '}
                          {formatShortStudyCaseLabel(sub.lesson_label)}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 font-retro text-[10px]">
                        {isAccepted ? (
                          <span className="px-2 py-0.5 rounded-[2px] bg-[#22c55e]/20 text-[#4ade80] font-semibold">
                            ✓ Accepted
                          </span>
                        ) : isRejected ? (
                          <span
                            title={
                              sub.rejection_reason
                                ? `Alasan: ${sub.rejection_reason}`
                                : 'Rejected'
                            }
                            className="px-2 py-0.5 rounded-[2px] bg-[#ef4444]/20 text-[#fca5a5] font-semibold"
                          >
                            ✕ Rejected
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={acceptingId === sub.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleAcceptSubmission(sub);
                              }}
                              className="px-2 py-0.5 rounded-[2px] bg-[#ffca1a] hover:bg-[#ffe066] text-[#111115] font-semibold cursor-pointer"
                            >
                              {acceptingId === sub.id ? '...' : '✓ Accept'}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isRejectDrawerOpen) {
                                  setRejectingSubId(null);
                                  setInlineRejectReason('');
                                } else {
                                  setRejectingSubId(sub.id);
                                  setInlineRejectReason('');
                                }
                              }}
                              className={`px-2 py-0.5 rounded-[2px] font-semibold cursor-pointer transition-colors ${
                                isRejectDrawerOpen
                                  ? 'bg-[#ef4444] text-white'
                                  : 'bg-white/[0.07] hover:bg-[#ef4444]/25 text-white/75 hover:text-[#fca5a5]'
                              }`}
                            >
                              ✕ Reject
                            </button>
                          </>
                        )}

                        <span className="px-1.5 py-0.5 text-[#2fb354]">
                          ▶ Run
                        </span>
                      </div>
                    </div>

                    {isRejectDrawerOpen && !isRejected && !isAccepted && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleRejectSubmission(sub, inlineRejectReason);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="px-3 sm:px-4 pb-2.5 pt-1 flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          maxLength={1000}
                          value={inlineRejectReason}
                          onChange={(e) => setInlineRejectReason(e.target.value)}
                          placeholder={`Alasan ke inbox @${sub.student_name}...`}
                          className="flex-1 px-2.5 py-1 rounded-[2px] bg-[#111216] border border-white/15 focus:border-[#ef4444]/70 font-sans text-xs text-white placeholder:text-white/35 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!inlineRejectReason.trim()}
                          className="px-2.5 py-1 rounded-[2px] bg-[#ef4444] hover:bg-[#f87171] disabled:opacity-40 text-white font-retro text-[10px] font-semibold cursor-pointer shrink-0"
                        >
                          Send
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingSubId(null);
                            setInlineRejectReason('');
                          }}
                          className="px-1.5 py-1 rounded-[2px] bg-white/[0.07] hover:bg-white/[0.15] text-white/65 font-retro text-[10px] cursor-pointer shrink-0"
                        >
                          ✕
                        </button>
                      </form>
                    )}
                  </div>
                );
              })
            )}
          </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
