import {
  normalizeCharacterRow,
  supabase,
  type StudentCharacter,
  type StudentHelpMessage,
  type StudentProgress,
  type StudentRosterEntry,
  type StudentSubmission,
} from './supabase';

export interface AdminSnapshot {
  roster: StudentRosterEntry[];
  charMap: Record<string, StudentCharacter>;
  progMap: Record<string, StudentProgress>;
  submissions: StudentSubmission[];
  helpMessages: StudentHelpMessage[];
  loadedAt: number;
}

interface RawAdminRpcPayload {
  roster?: StudentRosterEntry[];
  characters?: Array<{
    user_id: string;
    display_usn: string;
    animal: string;
    hat?: string | null;
    equipped_hat?: string | null;
    is_hidden?: boolean | null;
  }>;
  progress?: StudentProgress[];
  submissions?: StudentSubmission[];
  help_messages?: StudentHelpMessage[];
}

const ADMIN_STORAGE_PREFIX = 'studyhub_admin_snap_v1_';
const STUDENT_HELP_STORAGE_PREFIX = 'studyhub_stu_help_v1_';

let memAdminUserId: string | null = null;
let memAdminSnapshot: AdminSnapshot | null = null;
let inFlightAdminPromise: Promise<AdminSnapshot> | null = null;

const adminListeners = new Set<() => void>();

function notifyAdminListeners() {
  for (const fn of adminListeners) {
    fn();
  }
}

function saveAdminToSession(userId: string, snap: AdminSnapshot) {
  try {
    window.sessionStorage.setItem(
      `${ADMIN_STORAGE_PREFIX}${userId}`,
      JSON.stringify(snap)
    );
  } catch {
    // Ignore sessionStorage quota issues
  }
}

function loadAdminFromSession(userId: string): AdminSnapshot | null {
  try {
    const raw = window.sessionStorage.getItem(
      `${ADMIN_STORAGE_PREFIX}${userId}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminSnapshot;
    if (!parsed || !Array.isArray(parsed.roster)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function subscribeAdminSnapshot(listener: () => void): () => void {
  adminListeners.add(listener);
  return () => {
    adminListeners.delete(listener);
  };
}

export function getAdminSnapshot(userId: string): AdminSnapshot | null {
  if (!userId) return null;
  if (memAdminUserId === userId && memAdminSnapshot) {
    return memAdminSnapshot;
  }
  const hydrated = loadAdminFromSession(userId);
  if (hydrated) {
    memAdminUserId = userId;
    memAdminSnapshot = hydrated;
    return hydrated;
  }
  return null;
}

export function clearAdminSnapshot() {
  memAdminUserId = null;
  memAdminSnapshot = null;
  inFlightAdminPromise = null;
  notifyAdminListeners();
}

function commitAdminSnapshot(userId: string, next: AdminSnapshot) {
  memAdminUserId = userId;
  memAdminSnapshot = next;
  saveAdminToSession(userId, next);
  notifyAdminListeners();
}

/**
 * Fetches all Admin panels data (Users, Characters, Progress, Submissions, Help Messages)
 * in a SINGLE Postgres RPC round-trip, deduplicating concurrent requests.
 */
export function refreshAdminSnapshot(userId: string): Promise<AdminSnapshot> {
  if (inFlightAdminPromise && memAdminUserId === userId) {
    return inFlightAdminPromise;
  }

  memAdminUserId = userId;

  const task = (async (): Promise<AdminSnapshot> => {
    const { data, error } = await supabase.rpc('get_admin_snapshot');

    if (!error && data) {
      const payload = data as RawAdminRpcPayload;
      const charMap: Record<string, StudentCharacter> = {};
      for (const raw of payload.characters ?? []) {
        const c = normalizeCharacterRow(raw);
        charMap[c.user_id] = c;
      }

      const progMap: Record<string, StudentProgress> = {};
      for (const p of payload.progress ?? []) {
        progMap[p.user_id] = p;
      }

      const snap: AdminSnapshot = {
        roster: payload.roster ?? [],
        charMap,
        progMap,
        submissions: payload.submissions ?? [],
        helpMessages: payload.help_messages ?? [],
        loadedAt: Date.now(),
      };
      commitAdminSnapshot(userId, snap);
      return snap;
    }

    // Fallback parallel queries if RPC is unavailable
    const [rRes, cRes, pRes, sRes, mRes] = await Promise.all([
      supabase
        .from('student_roster')
        .select(
          'id, user_id, timedoor_usn, admin_nickname, is_character_hidden, enrolled_tracks, is_admin, created_at'
        )
        .order('id', { ascending: true }),
      supabase
        .from('student_characters')
        .select('user_id, display_usn, animal, hat, equipped_hat, is_hidden'),
      supabase
        .from('student_progress')
        .select(
          'user_id, coins, xp_level, total_accepted, claimed_tiers, unlocked_hats, present_claimed'
        ),
      supabase
        .from('student_submissions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150),
      supabase
        .from('student_help_messages')
        .select('*')
        .order('created_at', { ascending: true })
        .limit(400),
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

    const snap: AdminSnapshot = {
      roster: (rRes.data as StudentRosterEntry[] | null) ?? [],
      charMap,
      progMap,
      submissions: (sRes.data as StudentSubmission[] | null) ?? [],
      helpMessages: (mRes.data as StudentHelpMessage[] | null) ?? [],
      loadedAt: Date.now(),
    };
    commitAdminSnapshot(userId, snap);
    return snap;
  })();

  inFlightAdminPromise = task.finally(() => {
    inFlightAdminPromise = null;
  });

  return inFlightAdminPromise;
}

/* -------------------------------------------------------------------------- */
/* 0ms OPTIMISTIC & REALTIME PATCH HELPERS FOR ADMIN SNAPSHOT                 */
/* -------------------------------------------------------------------------- */

export function patchAdminRosterEntry(
  userId: string,
  entryId: number,
  patch: Partial<StudentRosterEntry>
) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;

  let targetUid: string | null = null;
  const nextRoster = cur.roster.map((r) => {
    if (r.id !== entryId) return r;
    targetUid = r.user_id;
    return { ...r, ...patch };
  });

  let nextCharMap = cur.charMap;
  if (targetUid && cur.charMap[targetUid]) {
    const existingChar = cur.charMap[targetUid];
    nextCharMap = {
      ...cur.charMap,
      [targetUid]: {
        ...existingChar,
        display_usn:
          patch.admin_nickname !== undefined && patch.admin_nickname !== null
            ? patch.admin_nickname
            : existingChar.display_usn,
        is_hidden:
          patch.is_character_hidden !== undefined
            ? patch.is_character_hidden
            : existingChar.is_hidden,
      },
    };
  }

  commitAdminSnapshot(userId, {
    ...cur,
    roster: nextRoster,
    charMap: nextCharMap,
  });
}

export function upsertAdminRosterRow(userId: string, row: StudentRosterEntry) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;
  const exists = cur.roster.some((r) => r.id === row.id);
  const nextRoster = exists
    ? cur.roster.map((r) => (r.id === row.id ? { ...r, ...row } : r))
    : [...cur.roster, row];
  commitAdminSnapshot(userId, { ...cur, roster: nextRoster });
}

export function upsertAdminCharacterRow(
  userId: string,
  rawChar: {
    user_id: string;
    display_usn: string;
    animal: string;
    hat?: string | null;
    equipped_hat?: string | null;
    is_hidden?: boolean | null;
  }
) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;
  const normalized = normalizeCharacterRow(rawChar);
  commitAdminSnapshot(userId, {
    ...cur,
    charMap: { ...cur.charMap, [normalized.user_id]: normalized },
  });
}

export function upsertAdminProgressRow(userId: string, prog: StudentProgress) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;
  commitAdminSnapshot(userId, {
    ...cur,
    progMap: { ...cur.progMap, [prog.user_id]: prog },
  });
}

export function upsertAdminSubmissionRow(
  userId: string,
  sub: StudentSubmission
) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;
  const exists = cur.submissions.some((s) => s.id === sub.id);
  const nextSubs = exists
    ? cur.submissions.map((s) => (s.id === sub.id ? sub : s))
    : [sub, ...cur.submissions];
  commitAdminSnapshot(userId, { ...cur, submissions: nextSubs });
}

export function upsertAdminHelpMessage(
  userId: string,
  msg: StudentHelpMessage,
  replaceTempId?: number
) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;

  let list = cur.helpMessages;
  if (replaceTempId !== undefined) {
    list = list.filter((m) => m.id !== replaceTempId);
  }
  const exists = list.some((m) => m.id === msg.id);
  const nextMsgs = exists
    ? list.map((m) => (m.id === msg.id ? msg : m))
    : [...list, msg];

  commitAdminSnapshot(userId, { ...cur, helpMessages: nextMsgs });
}

export function removeAdminHelpMessage(userId: string, messageId: number) {
  const cur = getAdminSnapshot(userId);
  if (!cur) return;
  commitAdminSnapshot(userId, {
    ...cur,
    helpMessages: cur.helpMessages.filter((m) => m.id !== messageId),
  });
}

export function markAdminThreadReadOptimistic(
  userId: string,
  studentUserId: string,
  readIso: string
): number[] {
  const cur = getAdminSnapshot(userId);
  if (!cur) return [];

  const targetIds: number[] = [];
  const nextMsgs = cur.helpMessages.map((m) => {
    if (
      m.student_user_id === studentUserId &&
      !m.sender_is_admin &&
      m.read_at === null &&
      m.id > 0
    ) {
      targetIds.push(m.id);
      return { ...m, read_at: readIso };
    }
    return m;
  });

  if (targetIds.length > 0) {
    commitAdminSnapshot(userId, { ...cur, helpMessages: nextMsgs });
  }
  return targetIds;
}

/* -------------------------------------------------------------------------- */
/* STUDENT HELP MESSAGES 0ms SWR CACHE                                        */
/* -------------------------------------------------------------------------- */

const memStudentHelp = new Map<string, StudentHelpMessage[]>();
const inFlightStudentHelp = new Map<string, Promise<StudentHelpMessage[]>>();
const studentHelpListeners = new Set<() => void>();

function notifyStudentHelpListeners() {
  for (const fn of studentHelpListeners) {
    fn();
  }
}

export function subscribeStudentHelp(listener: () => void): () => void {
  studentHelpListeners.add(listener);
  return () => {
    studentHelpListeners.delete(listener);
  };
}

export function getStudentHelpMessages(
  studentUserId: string
): StudentHelpMessage[] | null {
  if (!studentUserId) return null;
  const mem = memStudentHelp.get(studentUserId);
  if (mem) return mem;

  try {
    const raw = window.sessionStorage.getItem(
      `${STUDENT_HELP_STORAGE_PREFIX}${studentUserId}`
    );
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentHelpMessage[];
    if (!Array.isArray(parsed)) return null;
    memStudentHelp.set(studentUserId, parsed);
    return parsed;
  } catch {
    return null;
  }
}

export function commitStudentHelpMessages(
  studentUserId: string,
  msgs: StudentHelpMessage[]
) {
  memStudentHelp.set(studentUserId, msgs);
  try {
    window.sessionStorage.setItem(
      `${STUDENT_HELP_STORAGE_PREFIX}${studentUserId}`,
      JSON.stringify(msgs)
    );
  } catch {
    // Ignore sessionStorage quota issues
  }
  notifyStudentHelpListeners();
}

export function refreshStudentHelpMessages(
  studentUserId: string
): Promise<StudentHelpMessage[]> {
  const existing = inFlightStudentHelp.get(studentUserId);
  if (existing) return existing;

  const task = (async () => {
    const { data } = await supabase
      .from('student_help_messages')
      .select('*')
      .eq('student_user_id', studentUserId)
      .order('created_at', { ascending: true })
      .limit(300);

    const msgs = (data as StudentHelpMessage[] | null) ?? [];
    commitStudentHelpMessages(studentUserId, msgs);
    return msgs;
  })().finally(() => {
    inFlightStudentHelp.delete(studentUserId);
  });

  inFlightStudentHelp.set(studentUserId, task);
  return task;
}

export function upsertStudentHelpMessage(
  studentUserId: string,
  msg: StudentHelpMessage,
  replaceTempId?: number
) {
  let list = getStudentHelpMessages(studentUserId) ?? [];
  if (replaceTempId !== undefined) {
    list = list.filter((m) => m.id !== replaceTempId);
  }
  const exists = list.some((m) => m.id === msg.id);
  const next = exists
    ? list.map((m) => (m.id === msg.id ? msg : m))
    : [...list, msg];
  commitStudentHelpMessages(studentUserId, next);
}

export function removeStudentHelpMessage(
  studentUserId: string,
  messageId: number
) {
  const list = getStudentHelpMessages(studentUserId);
  if (!list) return;
  commitStudentHelpMessages(
    studentUserId,
    list.filter((m) => m.id !== messageId)
  );
}

export function markStudentHelpReadOptimistic(
  studentUserId: string,
  readIso: string
): number[] {
  const list = getStudentHelpMessages(studentUserId);
  if (!list) return [];

  const targetIds: number[] = [];
  const next = list.map((m) => {
    if (m.sender_is_admin && m.read_at === null && m.id > 0) {
      targetIds.push(m.id);
      return { ...m, read_at: readIso };
    }
    return m;
  });

  if (targetIds.length > 0) {
    commitStudentHelpMessages(studentUserId, next);
  }
  return targetIds;
}
