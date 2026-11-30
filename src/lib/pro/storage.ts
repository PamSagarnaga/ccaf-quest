"use client";
/**
 * Per-user state for the Professional module. Deliberately separate from the
 * Foundations stores: every key is ccarp_*, and nothing here reads or writes a
 * ccaf_* key, so results and "seen" history never mix. Synced through the same
 * user_state table (pushToCloud takes any key), hydrated by ProCloudSync.
 */
import { pushToCloud } from "@/lib/sync";
import { createClient } from "@/lib/supabase/client";
import type { ProQuestion } from "@/lib/pro/types";

export const PRO_ANSWERS_KEY = "ccarp_answers";
export const PRO_SITTINGS_KEY = "ccarp_sittings";
export const PRO_STORAGE_KEYS = [PRO_ANSWERS_KEY, PRO_SITTINGS_KEY] as const;

const MAX_EVENTS = 4000;
const MAX_SITTINGS = 30;

export interface ProAnswerEvent {
  ts: string;
  itemId: string;
  mode: "quiz" | "exam";
  domain: number;
  task: string | null;
  correct: boolean;
}

export interface ProSitting {
  ts: string;
  total: number;
  correct: number;
  scaled: number;
  pass: boolean;
  seconds: number;
  /** domain number → [correct, total] */
  byDomain: Record<number, [number, number]>;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    void pushToCloud(key);
  } catch {
    // non-fatal: the answer was already graded on screen
  }
}

export const loadProAnswers = () => read<ProAnswerEvent[]>(PRO_ANSWERS_KEY, []);
export const loadProSittings = () => read<ProSitting[]>(PRO_SITTINGS_KEY, []);

export function logProAnswers(events: ProAnswerEvent[]) {
  if (typeof window === "undefined" || events.length === 0) return;
  write(PRO_ANSWERS_KEY, [...loadProAnswers(), ...events].slice(-MAX_EVENTS));
}

export function saveProSitting(s: ProSitting) {
  const all = loadProSittings();
  // StrictMode double-invokes effects in dev; identical consecutive sittings are one sitting.
  if (all[all.length - 1]?.ts === s.ts) return;
  write(PRO_SITTINGS_KEY, [...all, s].slice(-MAX_SITTINGS));
}

/**
 * Prefer questions not answered in the most recent pass over the bank: sort by
 * how recently each id was answered (never-answered first), keeping a random
 * order within ties. Small bank, so this is a nudge, not a lockout.
 */
export function pickFresh(pool: ProQuestion[], count: number): ProQuestion[] {
  const lastSeen = new Map<string, number>();
  loadProAnswers().forEach((e, i) => lastSeen.set(e.itemId, i));
  return [...pool]
    .map((q, i) => ({ q, i, s: lastSeen.get(q.id) ?? -1 }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .slice(0, count)
    .map((x) => x.q);
}

/** Pull this module's keys from the cloud into localStorage. Never throws. */
export async function hydrateProFromCloud(): Promise<void> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("user_state")
      .select("key,value")
      .eq("user_id", user.id)
      .in("key", [...PRO_STORAGE_KEYS]);
    for (const row of data ?? [])
      localStorage.setItem(row.key, JSON.stringify(row.value));
  } catch {
    // offline / signed out: local data stands
  }
}
