import { createClient } from "@/lib/supabase/server";
import { bundledBank } from "@/lib/pro/bank";
import type { ProQuestion } from "@/lib/pro/types";

const SELECT =
  "id,domain,task_code,stem,type,difficulty,options:pro_question_options(label,body,is_correct,rationale,sort)";

/**
 * The whole Professional bank. Reads pro_questions from Supabase; if the table
 * is missing/empty (migration or seed not run yet) or the call fails, serves
 * the bundled bank instead. Every consumer goes through here so the fallback
 * is one decision, not many.
 */
export async function getProBank(): Promise<ProQuestion[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("pro_questions").select(SELECT);
    if (!error && data && data.length > 0)
      return data as unknown as ProQuestion[];
  } catch {
    // fall through to the bundled bank
  }
  console.warn(
    "[pro] pro_questions unavailable or empty; serving the bundled question bank"
  );
  return bundledBank;
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LABELS = ["A", "B", "C", "D", "E", "F"];

/** Randomise option order per serve and relabel; grading keys off is_correct. */
function shuffleOpts(q: ProQuestion): ProQuestion {
  return {
    ...q,
    options: shuffle(q.options).map((o, i) => ({
      ...o,
      label: LABELS[i] ?? o.label,
      sort: i,
    })),
  };
}

/** Shuffled pool, optionally narrowed to a domain and/or one objective. */
export async function getProPool(filter: {
  domain?: number | null;
  task?: string | null;
}): Promise<ProQuestion[]> {
  let all = await getProBank();
  if (filter.task) all = all.filter((q) => q.task_code === filter.task);
  else if (filter.domain) all = all.filter((q) => q.domain === filter.domain);
  return shuffle(all).map(shuffleOpts);
}

/** Question counts by domain and by objective (feeds coverage displays). */
export async function getProCounts(): Promise<{
  byDomain: Record<number, number>;
  byTask: Record<string, number>;
  total: number;
}> {
  const all = await getProBank();
  const byDomain: Record<number, number> = {};
  const byTask: Record<string, number> = {};
  for (const q of all) {
    byDomain[q.domain] = (byDomain[q.domain] ?? 0) + 1;
    if (q.task_code) byTask[q.task_code] = (byTask[q.task_code] ?? 0) + 1;
  }
  return { byDomain, byTask, total: all.length };
}
