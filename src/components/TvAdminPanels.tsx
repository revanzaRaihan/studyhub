import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  normalizeCharacterRow,
  supabase,
  type StudentCharacter,
  type StudentProgress,
  type StudentRosterEntry,
  type StudentSubmission,
} from '../lib/supabase';
import { AdminScriptRunner } from './AdminScriptRunner';

const TRACK_CHIPS: { id: 'python-coder' | 'python-gamedev' | 'js-dev'; short: string }[] = [
  { id: 'python-coder', short: 'PY' },
  { id: 'python-gamedev', short: 'GAME' },
  { id: 'js-dev', short: 'JS' },
];

export interface PreloadedAdminUsers {
  roster: StudentRosterEntry[];
  charMap: Record<string, StudentCharacter>;
  progMap: Record<string, StudentProgress>;
}

export async function fetchAdminUsersData(): Promise<PreloadedAdminUsers> {
  const [rRes, cRes, pRes] = await Promise.all([
    supabase
      .from('student_roster')
      .select(
        'id, user_id, timedoor_usn, student_note, enrolled_tracks, is_admin, created_at'
      )
      .order('id', { ascending: true }),
    supabase
      .from('student_characters')
      .select('user_id, display_usn, animal, hat, equipped_hat'),
    supabase
      .from('student_progress')
      .select(
        'user_id, coins, xp_level, total_accepted, claimed_tiers, unlocked_hats, present_claimed'
      ),
  ]);

  const charMap: Record<string, StudentCharacter> = {};
  for (const raw of cRes.data ?? []) {
    const c = normalizeCharacterRow(raw);
    charMap[c.user_id] = c;
  }

  const progMap: Record<string, StudentProgress> = {};
  for (const p of (pRes.data as StudentProgress[] | null) ?? []) {
    progMap[p.user_id] = p;
  }

  return {
    roster: (rRes.data as StudentRosterEntry[] | null) ?? [],
    charMap,
    progMap,
  };
}

export async function fetchAdminSubmissionsData(): Promise<StudentSubmission[]> {
  const { data } = await supabase
    .from('student_submissions')
    .select('*')
    .order('created_at', { ascending: false });
  return (data as StudentSubmission[] | null) ?? [];
}

export function AdminUsersPanel({
  initialData,
  onClose,
}: {
  initialData?: PreloadedAdminUsers | null;
  onClose: () => void;
}) {
  const [roster, setRoster] = useState<StudentRosterEntry[]>(
    initialData?.roster ?? []
  );
  const [charMap, setCharMap] = useState<Record<string, StudentCharacter>>(
    initialData?.charMap ?? {}
  );
  const [progMap, setProgMap] = useState<Record<string, StudentProgress>>(
    initialData?.progMap ?? {}
  );
  const [loading, setLoading] = useState(!initialData);

  const [newUsn, setNewUsn] = useState('');
  const [newTracks, setNewTracks] = useState<string[]>(['python-coder']);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const fetchAll = useCallback(async () => {
    const res = await fetchAdminUsersData();
    setRoster(res.roster);
    setCharMap(res.charMap);
    setProgMap(res.progMap);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!initialData) {
      void fetchAll();
    }
  }, [initialData, fetchAll]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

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
    const { error } = await supabase.from('student_roster').insert({
      timedoor_usn: clean,
      enrolled_tracks: newTracks,
    });
    setAdding(false);

    if (error) {
      setStatusMsg('USN already exists or could not be added.');
      return;
    }

    setNewUsn('');
    setStatusMsg(`Added ${clean} (password: ${clean})`);
    void fetchAll();
  };

  const handleToggleStudentTrack = async (
    entry: StudentRosterEntry,
    trackId: string
  ) => {
    const has = entry.enrolled_tracks.includes(trackId);
    const updated = has
      ? entry.enrolled_tracks.filter((t) => t !== trackId)
      : [...entry.enrolled_tracks, trackId];

    setRoster((prev) =>
      prev.map((r) =>
        r.id === entry.id ? { ...r, enrolled_tracks: updated } : r
      )
    );

    await supabase
      .from('student_roster')
      .update({ enrolled_tracks: updated })
      .eq('id', entry.id);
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
            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 text-xs hover:bg-white/[0.04]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-retro">
                    <span className="text-white font-semibold">
                      {entry.timedoor_usn}
                    </span>
                    {entry.is_admin ? (
                      <span className="px-1.5 py-[1px] rounded-[2px] bg-[#ffe81f]/20 text-[#ffe81f] text-[9.5px]">
                        ADMIN
                      </span>
                    ) : (
                      prog && (
                        <span className="px-1.5 py-[1px] rounded-[2px] bg-white/[0.08] text-[#ffdf38] text-[9.5px]">
                          LV.{prog.xp_level}/25 · {prog.coins}c
                        </span>
                      )
                    )}
                    {prog && prog.xp_level >= 25 && (
                      <span className="px-1.5 py-[1px] rounded-[2px] bg-[#22c55e]/20 text-[#4ade80] text-[9.5px] font-semibold">
                        🎁 LV.25 PRESENT
                      </span>
                    )}
                  </div>
                  <div className="font-retro text-[10.5px] text-white/55 truncate mt-0.5">
                    {char
                      ? `@${char.display_usn} · ${char.animal} (${char.hat})`
                      : 'No character created yet'}
                  </div>
                </div>

                {/* Live Course Access Toggles */}
                <div className="flex items-center gap-1 shrink-0 font-retro text-[10px]">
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
            );
          })
        )}
      </div>
      </motion.div>
    </motion.div>
  );
}

export function AdminSubmissionsPanel({
  initialSubmissions,
  onClose,
}: {
  initialSubmissions?: StudentSubmission[] | null;
  onClose: () => void;
}) {
  const [submissions, setSubmissions] = useState<StudentSubmission[]>(
    initialSubmissions ?? []
  );
  const [loading, setLoading] = useState(!initialSubmissions);
  const [filterTrack, setFilterTrack] = useState<string>('all');
  const [selectedSub, setSelectedSub] = useState<StudentSubmission | null>(null);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);

  const handleAcceptSubmission = useCallback(async (sub: StudentSubmission) => {
    if (sub.status === 'accepted') return;
    setAcceptingId(sub.id);

    const { data, error } = await supabase
      .from('student_submissions')
      .update({ status: 'accepted' })
      .eq('id', sub.id)
      .select('*')
      .single();

    setAcceptingId(null);
    if (error || !data) return;

    const updated = data as StudentSubmission;
    setSubmissions((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedSub((cur) => (cur?.id === updated.id ? updated : cur));
  }, []);

  useEffect(() => {
    if (initialSubmissions) return;
    let mounted = true;
    fetchAdminSubmissionsData().then((data) => {
      if (!mounted) return;
      setSubmissions(data);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [initialSubmissions]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedSub) {
        setSelectedSub(null);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedSub, onClose]);

  const visible =
    filterTrack === 'all'
      ? submissions
      : submissions.filter((s) => s.track_id === filterTrack);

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
                Submissions ({visible.length})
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

          {/* Simple Course Filter Bar */}
          <div className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 bg-[#1c1c20] border-b border-white/10 shrink-0 font-retro text-[10px]">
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
                    ? 'bg-white text-[#111318] font-semibold'
                    : 'bg-white/[0.06] text-white/60 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div data-lenis-prevent className="flex-1 overflow-y-auto divide-y divide-white/[0.07]">
            {loading ? (
              <div className="p-5 font-retro text-xs text-white/45">
                Loading submissions...
              </div>
            ) : visible.length === 0 ? (
              <div className="p-6 font-retro text-xs text-white/45 text-center">
                No bottled letters submitted yet.
              </div>
            ) : (
              visible.map((sub) => {
                const isAccepted = sub.status === 'accepted';
                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSub(sub)}
                    className="w-full flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 text-left hover:bg-white/[0.05] cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-retro text-xs text-white font-medium truncate">
                        @{sub.student_name}{' '}
                        <span className="text-white/45 font-normal">
                          ({sub.timedoor_usn})
                        </span>
                      </div>
                      <div className="font-retro text-[10.5px] text-white/60 truncate mt-0.5">
                        {sub.track_title} · {sub.lesson_label} · {sub.case_title}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 font-retro text-[10px]">
                      {isAccepted ? (
                        <span className="px-2 py-0.5 rounded-[2px] bg-[#22c55e]/20 text-[#4ade80] font-semibold">
                          ✓ Accepted
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={acceptingId === sub.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleAcceptSubmission(sub);
                          }}
                          className="px-2 py-0.5 rounded-[2px] bg-[#ffca1a] hover:bg-[#ffe066] text-[#111115] font-semibold cursor-pointer"
                        >
                          {acceptingId === sub.id ? '...' : '✓ Accept +1 LVL'}
                        </button>
                      )}

                      <span className="px-1.5 py-0.5 text-[#2fb354]">
                        ▶ Run
                      </span>
                    </div>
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
