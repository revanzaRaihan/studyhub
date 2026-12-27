import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ??
  'https://omqwmtkywhbmnexhljjn.supabase.co';

const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  'sb_publishable_YdYeXWhZAI3oQcCWmJ_mgg_1wpEDoCz';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

export type AnimalKind = 'cat' | 'dog' | 'snake' | 'mouse';
export type StarterHatKind = 'none' | 'cap' | 'party' | 'wizard' | 'crown';
export type PassHatKind =
  | 'sprout'
  | 'headphones'
  | 'propeller'
  | 'viking'
  | 'cowboy'
  | 'cyber'
  | 'astro'
  | 'halo';
export type HatKind = StarterHatKind | PassHatKind;

export interface StudentCharacter {
  user_id: string;
  display_usn: string;
  animal: AnimalKind;
  hat: HatKind;
  equipped_hat?: HatKind;
}

export function normalizeCharacterRow(raw: {
  user_id: string;
  display_usn: string;
  animal: string;
  hat?: string | null;
  equipped_hat?: string | null;
}): StudentCharacter {
  const effectiveHat = (raw.equipped_hat || raw.hat || 'cap') as HatKind;
  return {
    user_id: raw.user_id,
    display_usn: raw.display_usn,
    animal: raw.animal as AnimalKind,
    hat: effectiveHat,
    equipped_hat: effectiveHat,
  };
}

export interface StudentProgress {
  user_id: string;
  coins: number;
  xp_level: number; // 0 .. 25
  total_accepted: number;
  claimed_tiers: number[];
  unlocked_hats: string[];
  present_claimed: boolean;
}

export function emptyStudentProgress(userId: string): StudentProgress {
  return {
    user_id: userId,
    coins: 0,
    xp_level: 0,
    total_accepted: 0,
    claimed_tiers: [],
    unlocked_hats: [],
    present_claimed: false,
  };
}

export interface StudentRosterEntry {
  id: number;
  user_id: string | null;
  timedoor_usn: string;
  student_note?: string | null;
  enrolled_tracks: string[];
  is_admin: boolean;
  created_at?: string;
}

export interface StudentSubmission {
  id: number;
  user_id: string;
  timedoor_usn: string;
  student_name: string;
  track_id: 'python-coder' | 'python-gamedev' | 'js-dev';
  track_title: string;
  lesson_id: string;
  lesson_label: string;
  case_id: string;
  case_title: string;
  code_solution: string;
  status?: 'pending' | 'accepted';
  accepted_at?: string | null;
  created_at: string;
}

export function timedoorUsnToEmail(timedoorUsn: string): string {
  return `${timedoorUsn.trim().toLowerCase()}@timedoor.studyhub.internal`;
}
