import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  getAdminSnapshot,
  getStudentHelpMessages,
  markAdminThreadReadOptimistic,
  markStudentHelpReadOptimistic,
  refreshAdminSnapshot,
  refreshStudentHelpMessages,
  removeAdminHelpMessage,
  removeStudentHelpMessage,
  subscribeAdminSnapshot,
  subscribeStudentHelp,
  upsertAdminHelpMessage,
  upsertStudentHelpMessage,
  type AdminSnapshot,
} from '../lib/adminStore';
import {
  supabase,
  type StudentCharacter,
  type StudentHelpMessage,
  type StudentRosterEntry,
} from '../lib/supabase';
import { Ps1SpriteAvatar } from './Ps1SpriteAvatar';

interface TvHelpChatProps {
  userId: string;
  isAdmin: boolean;
  character: StudentCharacter | null;
  timedoorUsn: string;
  onUnreadChanged?: () => void;
  onClose: () => void;
}

interface AdminStudentThread {
  userId: string;
  timedoorUsn: string;
  displayName: string;
  enrolledTracks: string[];
  character: StudentCharacter | null;
  messages: StudentHelpMessage[];
  unreadCount: number;
  lastMessageAt: number;
}

const STUDENT_QUICK_PROMPTS = [
  'Mr. Revan, aku bingung di materi Lesson ',
  'Mr. Revan, kodeku kena error seperti ini:\n',
  'Mr. Revan, mau tanya soal Study Case ',
];

const TRACK_BADGE_MAP: Record<string, string> = {
  'python-coder': 'PY',
  'python-gamedev': 'GAME',
  'js-dev': 'JS',
};

interface ParsedRejectionNotice {
  courseLine: string;
  caseLine: string;
  reason: string;
}

function parseRejectionNotice(body: string): ParsedRejectionNotice | null {
  if (!body.startsWith('[REJECTED_SUBMISSION]')) return null;
  const lines = body.split('\n').slice(1);
  let courseLine = '';
  let caseLine = '';
  const reasonLines: string[] = [];
  let inReason = false;

  for (const line of lines) {
    if (!inReason && line.startsWith('Course:')) {
      courseLine = line.slice('Course:'.length).trim();
    } else if (!inReason && line.startsWith('Case:')) {
      caseLine = line.slice('Case:'.length).trim();
    } else if (!inReason && line.startsWith('Alasan:')) {
      inReason = true;
      reasonLines.push(line.slice('Alasan:'.length).trim());
    } else if (inReason) {
      reasonLines.push(line);
    }
  }

  return {
    courseLine,
    caseLine,
    reason: reasonLines.join('\n').trim() || body,
  };
}

function summarizeInboxLastMessage(msg: StudentHelpMessage): string {
  const parsed = parseRejectionNotice(msg.body);
  if (parsed) {
    return `✕ Revisi: ${parsed.reason}`;
  }
  return `${msg.sender_is_admin ? 'Kamu: ' : ''}${msg.body}`;
}

function formatMessageTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
}

function formatDayLabel(iso: string): string {
  try {
    const d = new Date(iso);
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    if (sameDay) return 'Hari ini';

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getFullYear() === yesterday.getFullYear() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getDate() === yesterday.getDate();
    if (isYesterday) return 'Kemarin';

    return d.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return '';
  }
}

function SendPaperPlaneIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-3.5 h-3.5 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.2 9.7L16.6 3.4L12.7 16.8L9.3 11.3L3.2 9.7Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M9.3 11.3L16.4 3.6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TvHelpChat({
  userId,
  isAdmin,
  character,
  timedoorUsn,
  onUnreadChanged,
  onClose,
}: TvHelpChatProps) {
  const [adminSnap, setAdminSnap] = useState<AdminSnapshot | null>(() =>
    isAdmin ? getAdminSnapshot(userId) : null
  );
  const [studentMsgs, setStudentMsgs] = useState<StudentHelpMessage[] | null>(
    () => (!isAdmin ? getStudentHelpMessages(userId) : null)
  );

  const pickBestAdminThread = useCallback(
    (snap: AdminSnapshot | null): string | null => {
      if (!snap) return null;
      const nonAdminRoster = snap.roster.filter(
        (r) => !r.is_admin && Boolean(r.user_id)
      );
      let bestUid: string | null = null;
      let bestScore = -1;
      for (const r of nonAdminRoster) {
        if (!r.user_id) continue;
        const tMsgs = snap.helpMessages.filter(
          (m) => m.student_user_id === r.user_id
        );
        const hasUnread = tMsgs.some(
          (m) => !m.sender_is_admin && m.read_at === null
        );
        const lastTs =
          tMsgs.length > 0
            ? new Date(tMsgs[tMsgs.length - 1].created_at).getTime()
            : 0;
        const score = (hasUnread ? 1e15 : 0) + lastTs;
        if (score > bestScore) {
          bestScore = score;
          bestUid = r.user_id;
        }
      }
      return bestUid ?? nonAdminRoster[0]?.user_id ?? null;
    },
    []
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    () => (isAdmin ? pickBestAdminThread(getAdminSnapshot(userId)) : userId)
  );
  const [mobileShowInbox, setMobileShowInbox] = useState(isAdmin);
  const [searchQuery, setSearchQuery] = useState('');

  const [draftBody, setDraftBody] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loading = isAdmin ? adminSnap === null : studentMsgs === null;
  const messages = useMemo(
    () => (isAdmin ? adminSnap?.helpMessages ?? [] : studentMsgs ?? []),
    [isAdmin, adminSnap, studentMsgs]
  );
  const rosterList = useMemo<StudentRosterEntry[]>(
    () =>
      isAdmin
        ? (adminSnap?.roster ?? []).filter(
            (r) => !r.is_admin && Boolean(r.user_id)
          )
        : [],
    [isAdmin, adminSnap]
  );
  const charMap = useMemo<Record<string, StudentCharacter>>(
    () => (isAdmin ? adminSnap?.charMap ?? {} : {}),
    [isAdmin, adminSnap]
  );

  const scrollToBottom = useCallback((smooth = false) => {
    requestAnimationFrame(() => {
      feedEndRef.current?.scrollIntoView({
        behavior: smooth ? 'smooth' : 'auto',
        block: 'end',
      });
    });
  }, []);

  // Mark incoming unread messages in the active thread as read (0ms optimistic!)
  const markThreadAsRead = useCallback(
    async (threadStudentId: string) => {
      const nowIso = new Date().toISOString();
      const targetUnreadIds = isAdmin
        ? markAdminThreadReadOptimistic(userId, threadStudentId, nowIso)
        : markStudentHelpReadOptimistic(userId, nowIso);

      if (targetUnreadIds.length === 0) return;
      onUnreadChanged?.();

      await supabase
        .from('student_help_messages')
        .update({ read_at: nowIso })
        .in('id', targetUnreadIds);
    },
    [isAdmin, userId, onUnreadChanged]
  );

  // Instant 0ms cache subscription + silent background SWR refresh
  useEffect(() => {
    if (isAdmin) {
      const sync = () => {
        const next = getAdminSnapshot(userId);
        setAdminSnap(next);
        setSelectedStudentId((prev) => prev ?? pickBestAdminThread(next));
      };
      sync();
      const unsub = subscribeAdminSnapshot(sync);

      const cur = getAdminSnapshot(userId);
      if (!cur || Date.now() - cur.loadedAt > 8_000) {
        void refreshAdminSnapshot(userId);
      }
      return unsub;
    }

    const sync = () => setStudentMsgs(getStudentHelpMessages(userId));
    sync();
    const unsub = subscribeStudentHelp(sync);
    void refreshStudentHelpMessages(userId);
    scrollToBottom(false);
    return unsub;
  }, [isAdmin, userId, pickBestAdminThread, scrollToBottom]);

  // Auto-mark active thread read & scroll down whenever messages or active thread changes
  const activeThreadId = isAdmin ? selectedStudentId : userId;

  const activeMessages = useMemo(() => {
    if (!activeThreadId) return [];
    return messages.filter((m) => m.student_user_id === activeThreadId);
  }, [messages, activeThreadId]);

  useEffect(() => {
    if (!activeThreadId || loading) return;
    if (isAdmin && mobileShowInbox && window.innerWidth < 640) return;
    void markThreadAsRead(activeThreadId);
    scrollToBottom(true);
  }, [
    activeThreadId,
    activeMessages.length,
    loading,
    isAdmin,
    mobileShowInbox,
    markThreadAsRead,
    scrollToBottom,
  ]);

  // Escape key closes chat
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Build sorted Admin inbox threads
  const adminThreads = useMemo<AdminStudentThread[]>(() => {
    if (!isAdmin) return [];

    const grouped = new Map<string, StudentHelpMessage[]>();
    for (const m of messages) {
      const arr = grouped.get(m.student_user_id);
      if (arr) arr.push(m);
      else grouped.set(m.student_user_id, [m]);
    }

    const list: AdminStudentThread[] = [];
    for (const r of rosterList) {
      if (!r.user_id) continue;
      const char = charMap[r.user_id] ?? null;
      const tMsgs = grouped.get(r.user_id) ?? [];
      const unreadCount = tMsgs.filter(
        (m) => !m.sender_is_admin && m.read_at === null
      ).length;
      const lastMessageAt =
        tMsgs.length > 0
          ? new Date(tMsgs[tMsgs.length - 1].created_at).getTime()
          : 0;
      const displayName =
        r.admin_nickname || char?.display_usn || r.timedoor_usn;

      list.push({
        userId: r.user_id,
        timedoorUsn: r.timedoor_usn,
        displayName,
        enrolledTracks: r.enrolled_tracks,
        character: char,
        messages: tMsgs,
        unreadCount,
        lastMessageAt,
      });
    }

    list.sort((a, b) => {
      if (a.unreadCount > 0 !== b.unreadCount > 0) {
        return a.unreadCount > 0 ? -1 : 1;
      }
      if (a.lastMessageAt !== b.lastMessageAt) {
        return b.lastMessageAt - a.lastMessageAt;
      }
      return a.displayName.localeCompare(b.displayName);
    });

    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        t.displayName.toLowerCase().includes(q) ||
        t.timedoorUsn.toLowerCase().includes(q)
    );
  }, [isAdmin, messages, rosterList, charMap, searchQuery]);

  const activeAdminThread = useMemo(
    () =>
      isAdmin
        ? adminThreads.find((t) => t.userId === selectedStudentId) ??
          (selectedStudentId
            ? {
                userId: selectedStudentId,
                timedoorUsn: '',
                displayName: 'Student',
                enrolledTracks: [],
                character: charMap[selectedStudentId] ?? null,
                messages: activeMessages,
                unreadCount: 0,
                lastMessageAt: 0,
              }
            : null)
        : null,
    [isAdmin, adminThreads, selectedStudentId, charMap, activeMessages]
  );

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const targetStudentId = isAdmin ? selectedStudentId : userId;
    const cleanBody = draftBody.trim();
    if (!targetStudentId || !cleanBody) return;

    setSendError(null);

    // 0ms instant optimistic DM bubble + clear input immediately
    const tempId = -Date.now();
    const optimisticMsg: StudentHelpMessage = {
      id: tempId,
      student_user_id: targetStudentId,
      sender_user_id: userId,
      sender_is_admin: isAdmin,
      body: cleanBody,
      read_at: null,
      created_at: new Date().toISOString(),
    };

    setDraftBody('');
    if (isAdmin) {
      upsertAdminHelpMessage(userId, optimisticMsg);
    } else {
      upsertStudentHelpMessage(userId, optimisticMsg);
    }
    scrollToBottom(true);
    textareaRef.current?.focus();

    const { data, error } = await supabase
      .from('student_help_messages')
      .insert({
        student_user_id: targetStudentId,
        sender_user_id: userId,
        sender_is_admin: isAdmin,
        body: cleanBody,
      })
      .select('*')
      .single();

    if (error || !data) {
      if (isAdmin) {
        removeAdminHelpMessage(userId, tempId);
      } else {
        removeStudentHelpMessage(userId, tempId);
      }
      setDraftBody((cur) => (cur ? cur : cleanBody));
      setSendError('Gagal mengirim pesan. Coba lagi.');
      return;
    }

    const inserted = data as StudentHelpMessage;
    if (isAdmin) {
      upsertAdminHelpMessage(userId, inserted, tempId);
    } else {
      upsertStudentHelpMessage(userId, inserted, tempId);
    }
  };

  const renderTimeline = () => {
    if (loading) {
      return (
        <div className="flex-1 flex items-center justify-center font-retro text-xs text-white/45">
          Memuat percakapan...
        </div>
      );
    }

    if (isAdmin && !activeThreadId) {
      return (
        <div className="flex-1 flex items-center justify-center p-4 text-center font-retro text-xs text-white/45">
          Pilih akun siswa di sebelah kiri untuk membuka chat bantuan.
        </div>
      );
    }

    let lastDay = '';

    return (
      <div
        data-lenis-prevent
        className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 space-y-2"
      >
        {/* Private Direct Hotline Pill */}
        <div className="flex justify-center mb-2">
          <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 font-retro text-[9.5px] text-white/50">
            {isAdmin
              ? `Direct Help · @${activeAdminThread?.displayName ?? 'siswa'}`
              : 'Chat privat 1-on-1 langsung ke akun Mr. Revan'}
          </span>
        </div>

        {activeMessages.length === 0 ? (
          <div className="my-4 mx-auto max-w-[330px] rounded-[12px] bg-white/[0.04] border border-white/10 p-3.5 text-center">
            {!isAdmin ? (
              <>
                <div className="mx-auto w-11 h-11 rounded-full bg-[#281924] border border-[#fb7185]/35 flex items-center justify-center mb-2">
                  <Ps1SpriteAvatar animal="mouse" hat="halo" size={34} />
                </div>
                <p className="font-sans text-xs font-semibold text-white">
                  Ada kesulitan di materi atau Study Case?
                </p>
                <p className="font-sans text-[11px] text-white/55 mt-1 leading-relaxed">
                  Tulis pertanyaan atau tempel potongan kodemu di bawah. Pesan
                  ini hanya masuk ke Mr. Revan.
                </p>
                <div className="flex flex-wrap justify-center gap-1.5 mt-3">
                  {STUDENT_QUICK_PROMPTS.map((tpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setDraftBody(tpl);
                        textareaRef.current?.focus();
                      }}
                      className="px-2 py-1 rounded-full bg-[#f43f5e]/15 hover:bg-[#f43f5e]/28 border border-[#fb7185]/30 font-retro text-[9.5px] text-[#fda4af] cursor-pointer transition-colors"
                    >
                      {i === 0
                        ? 'Bingung materi...'
                        : i === 1
                          ? 'Kode kena error...'
                          : 'Tanya Study Case...'}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="font-sans text-[11.5px] text-white/55 leading-relaxed">
                Belum ada pesan dari{' '}
                <span className="text-white font-semibold">
                  @{activeAdminThread?.displayName}
                </span>
                . Kamu juga bisa menyapa atau mengirim catatan lebih dulu.
              </p>
            )}
          </div>
        ) : (
          activeMessages.map((msg) => {
            const isMine = isAdmin ? msg.sender_is_admin : !msg.sender_is_admin;
            const dayLabel = formatDayLabel(msg.created_at);
            const showDayChip = dayLabel !== lastDay;
            lastDay = dayLabel;
            const rejectionNotice = parseRejectionNotice(msg.body);

            return (
              <div key={msg.id}>
                {showDayChip && (
                  <div className="flex justify-center my-2">
                    <span className="px-2 py-0.5 rounded-full bg-black/35 font-retro text-[9px] text-white/40">
                      {dayLabel}
                    </span>
                  </div>
                )}

                <div
                  className={`flex items-end gap-1.5 ${
                    isMine ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isMine && (
                    <div className="w-6 h-6 rounded-full bg-[#242632] border border-white/15 flex items-center justify-center shrink-0 mb-0.5 overflow-hidden">
                      {msg.sender_is_admin ? (
                        <Ps1SpriteAvatar animal="mouse" hat="halo" size={22} />
                      ) : activeAdminThread?.character ? (
                        <Ps1SpriteAvatar
                          animal={activeAdminThread.character.animal}
                          hat={activeAdminThread.character.hat}
                          size={22}
                        />
                      ) : (
                        <span className="font-retro text-[9px] text-white/70">
                          {activeAdminThread?.displayName
                            ?.slice(0, 1)
                            .toUpperCase() ?? '?'}
                        </span>
                      )}
                    </div>
                  )}

                  {rejectionNotice ? (
                    <div
                      className={`max-w-[86%] sm:max-w-[78%] rounded-[12px] border border-[#ef4444]/40 bg-[#25171c] text-[#f8fafc] overflow-hidden shadow-md ${
                        isMine ? 'rounded-br-[3px]' : 'rounded-bl-[3px]'
                      }`}
                    >
                      <div className="px-3 py-1.5 bg-[#ef4444]/20 border-b border-[#ef4444]/30 flex items-center justify-between gap-2">
                        <span className="font-retro text-[10px] font-semibold text-[#fca5a5]">
                          ✕ Submission Perlu Revisi
                        </span>
                      </div>
                      <div className="px-3 py-2 space-y-1.5 text-[11.5px] sm:text-[12px]">
                        {(rejectionNotice.courseLine ||
                          rejectionNotice.caseLine) && (
                          <div className="font-retro text-[9.5px] text-white/60 leading-snug">
                            {rejectionNotice.courseLine && (
                              <div>{rejectionNotice.courseLine}</div>
                            )}
                            {rejectionNotice.caseLine && (
                              <div className="text-white/80 font-medium">
                                {rejectionNotice.caseLine}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="rounded-[6px] bg-black/30 border border-white/[0.08] px-2.5 py-1.5">
                          <div className="font-retro text-[9px] uppercase tracking-wider text-[#fda4af] mb-0.5">
                            Alasan / Catatan Mr. Revan
                          </div>
                          <p className="m-0 font-sans text-white whitespace-pre-wrap break-words leading-relaxed">
                            {rejectionNotice.reason}
                          </p>
                        </div>
                        {!isAdmin && (
                          <div className="font-sans text-[10px] text-white/48">
                            Balas di bawah jika ingin bertanya, atau kirim ulang
                            perbaikanmu lewat menu Submission.
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-1 font-retro text-[9px] text-white/48">
                          <span>{formatMessageTime(msg.created_at)}</span>
                          {isMine && (
                            <span
                              title={
                                msg.id < 0
                                  ? 'Mengirim...'
                                  : msg.read_at
                                    ? 'Sudah dibaca'
                                    : 'Terkirim'
                              }
                              className={
                                msg.read_at
                                  ? 'text-[#7dd3fc] font-semibold'
                                  : 'text-white/60'
                              }
                            >
                              {msg.id < 0 ? '⋯' : msg.read_at ? '✓✓' : '✓'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[80%] sm:max-w-[74%] px-3 py-2 text-[11.5px] sm:text-[12.5px] leading-[1.48] shadow-sm ${
                        isMine
                          ? 'bg-[#2563eb] text-white rounded-[13px] rounded-br-[3px]'
                          : 'bg-[#252834] border border-white/10 text-[#f1f5f9] rounded-[13px] rounded-bl-[3px]'
                      }`}
                    >
                      <p className="m-0 font-sans whitespace-pre-wrap break-words">
                        {msg.body}
                      </p>
                      <div
                        className={`flex items-center justify-end gap-1 mt-1 font-retro text-[9px] ${
                          isMine ? 'text-white/70' : 'text-white/42'
                        }`}
                      >
                        <span>{formatMessageTime(msg.created_at)}</span>
                        {isMine && (
                          <span
                            title={
                              msg.id < 0
                                ? 'Mengirim...'
                                : msg.read_at
                                  ? 'Sudah dibaca'
                                  : 'Terkirim'
                            }
                            className={
                              msg.read_at
                                ? 'text-[#7dd3fc] font-semibold'
                                : 'text-white/60'
                            }
                          >
                            {msg.id < 0 ? '⋯' : msg.read_at ? '✓✓' : '✓'}
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div ref={feedEndRef} />
      </div>
    );
  };

  const totalAdminUnread = useMemo(
    () => adminThreads.reduce((acc, t) => acc + t.unreadCount, 0),
    [adminThreads]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.2, ease: 'easeOut' } }}
      exit={{ opacity: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="absolute inset-0 z-20 bg-black/60"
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
        className="absolute inset-x-[2.5%] top-[5.8%] bottom-[5.5%] flex flex-col rounded-[6px] overflow-hidden bg-[#15171e] border border-white/15 text-[#f1f3f5] shadow-2xl gpu-layer"
      >
        {/* TOP SOCIAL DM HEADER BAR */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#1d202a] border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (isAdmin && !mobileShowInbox && window.innerWidth < 640) {
                  setMobileShowInbox(true);
                } else {
                  onClose();
                }
              }}
              className="px-2 py-0.5 rounded-[4px] bg-white/[0.07] hover:bg-white/[0.15] font-retro text-[11px] text-white cursor-pointer shrink-0 transition-colors"
            >
              ←
            </button>

            {!isAdmin ? (
              <div className="flex items-center gap-2 min-w-0">
                <div className="relative w-7 h-7 rounded-full bg-[#281924] border border-[#fb7185]/45 flex items-center justify-center shrink-0">
                  <Ps1SpriteAvatar animal="mouse" hat="halo" size={25} />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22c55e] border-2 border-[#1d202a]" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="font-sans text-xs sm:text-[13px] font-bold text-white truncate">
                      Mr. Revan
                    </span>
                    <span className="px-1.5 py-[0.5px] rounded-full bg-[#f43f5e]/20 text-[#fda4af] font-retro text-[8.5px]">
                      MENTOR
                    </span>
                  </div>
                  <div className="font-retro text-[9.5px] text-white/48 truncate">
                    @mr_revan · Tanya jawab langsung ({character ? `@${character.display_usn}` : timedoorUsn})
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-sans text-xs sm:text-[13px] font-bold text-white truncate">
                  Help Messages
                </span>
                {totalAdminUnread > 0 && (
                  <span className="px-1.5 py-[1px] rounded-full bg-[#f43f5e] text-white font-retro text-[9.5px] font-semibold">
                    {totalAdminUnread} baru
                  </span>
                )}
                {activeAdminThread && (
                  <span className="hidden sm:inline font-retro text-[10.5px] text-white/50 truncate">
                    · @{activeAdminThread.displayName} ({activeAdminThread.timedoorUsn})
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close help chat"
            className="w-6 h-6 rounded-[4px] hover:bg-[#c42b1c] flex items-center justify-center text-white/75 hover:text-white text-xs cursor-pointer shrink-0 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* BODY: 1-ON-1 CHAT FOR STUDENT | SPLIT INBOX + THREAD FOR ADMIN */}
        <div className="flex-1 min-h-0 flex">
          {isAdmin && (
            <aside
              className={`${
                mobileShowInbox ? 'flex' : 'hidden sm:flex'
              } w-full sm:w-[205px] md:w-[225px] shrink-0 flex-col bg-[#181a22] border-r border-white/10`}
            >
              <div className="p-2 border-b border-white/[0.08]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari siswa / USN..."
                  className="w-full px-2.5 py-1 rounded-[5px] bg-white/[0.06] border border-white/12 font-retro text-[10px] text-white placeholder:text-white/35 focus:border-[#fb7185] focus:outline-none"
                />
              </div>

              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto divide-y divide-white/[0.05]"
              >
                {loading ? (
                  <div className="p-3 font-retro text-[10.5px] text-white/40">
                    Memuat inbox...
                  </div>
                ) : adminThreads.length === 0 ? (
                  <div className="p-3 font-retro text-[10.5px] text-white/40">
                    Siswa tidak ditemukan.
                  </div>
                ) : (
                  adminThreads.map((thread) => {
                    const isActive = thread.userId === selectedStudentId;
                    const lastMsg =
                      thread.messages[thread.messages.length - 1] ?? null;

                    return (
                      <button
                        key={thread.userId}
                        type="button"
                        onClick={() => {
                          setSelectedStudentId(thread.userId);
                          setMobileShowInbox(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 flex items-center gap-2 cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-white/[0.11]'
                            : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="w-7 h-7 rounded-full bg-[#242734] border border-white/12 flex items-center justify-center shrink-0 overflow-hidden">
                          {thread.character ? (
                            <Ps1SpriteAvatar
                              animal={thread.character.animal}
                              hat={thread.character.hat}
                              size={25}
                            />
                          ) : (
                            <span className="font-retro text-[10px] text-white/60">
                              {thread.displayName.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`font-sans text-[11.5px] truncate ${
                                thread.unreadCount > 0
                                  ? 'font-bold text-white'
                                  : 'font-medium text-white/88'
                              }`}
                            >
                              @{thread.displayName}
                            </span>
                            {thread.unreadCount > 0 ? (
                              <span className="px-1.5 py-[0.5px] rounded-full bg-[#f43f5e] text-white font-retro text-[9px] font-bold shrink-0">
                                {thread.unreadCount}
                              </span>
                            ) : (
                              lastMsg && (
                                <span className="font-retro text-[8.5px] text-white/35 shrink-0">
                                  {formatMessageTime(lastMsg.created_at)}
                                </span>
                              )
                            )}
                          </div>

                          <div className="font-sans text-[10px] text-white/45 truncate mt-0.5">
                            {lastMsg
                              ? summarizeInboxLastMessage(lastMsg)
                              : `USN ${thread.timedoorUsn}`}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {/* ACTIVE CONVERSATION PANE */}
          <div
            className={`${
              isAdmin && mobileShowInbox ? 'hidden sm:flex' : 'flex'
            } flex-1 min-w-0 flex-col bg-[#13151c]`}
          >
            {/* Active Student Sub-strip for Admin */}
            {isAdmin && activeAdminThread && (
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#191c25] border-b border-white/[0.08] text-[10.5px] shrink-0">
                <div className="flex items-center gap-1.5 min-w-0 font-retro">
                  <span className="text-white font-semibold truncate">
                    @{activeAdminThread.displayName}
                  </span>
                  <span className="text-white/40">
                    · {activeAdminThread.timedoorUsn}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 font-retro text-[9px]">
                  {activeAdminThread.enrolledTracks.map((tr) => (
                    <span
                      key={tr}
                      className="px-1.5 py-[0.5px] rounded-[2px] bg-white/[0.09] text-white/75"
                    >
                      {TRACK_BADGE_MAP[tr] ?? tr}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {renderTimeline()}

            {/* MESSAGE COMPOSER */}
            <form
              onSubmit={(e) => void handleSendMessage(e)}
              className="p-2 sm:p-2.5 bg-[#1b1e28] border-t border-white/10 shrink-0"
            >
              {sendError && (
                <div className="font-retro text-[9.5px] text-[#fda4af] mb-1 px-1">
                  {sendError}
                </div>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={textareaRef}
                  rows={1}
                  maxLength={2000}
                  disabled={isAdmin && !selectedStudentId}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendMessage();
                    }
                  }}
                  placeholder={
                    isAdmin
                      ? activeAdminThread
                        ? `Balas ke @${activeAdminThread.displayName}... (Enter kirim, Shift+Enter baris baru)`
                        : 'Pilih siswa untuk membalas...'
                      : 'Tulis pertanyaanmu ke Mr. Revan... (Enter kirim, Shift+Enter baris baru)'
                  }
                  className="flex-1 min-h-[34px] max-h-[84px] resize-y px-3 py-1.5 rounded-[14px] bg-[#101218] border border-white/14 font-sans text-xs text-white placeholder:text-white/38 focus:border-[#fb7185] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!draftBody.trim() || (isAdmin && !selectedStudentId)}
                  aria-label="Kirim pesan"
                  className="h-[34px] px-3 rounded-[14px] bg-[#f43f5e] hover:bg-[#fb7185] disabled:opacity-40 disabled:cursor-not-allowed text-white font-sans text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <SendPaperPlaneIcon />
                  <span className="hidden sm:inline">Kirim</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
