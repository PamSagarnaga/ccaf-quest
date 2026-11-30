"use client";

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  PRO_ANSWERS_KEY,
  PRO_SITTINGS_KEY,
  type ProAnswerEvent,
  type ProSitting,
} from "@/lib/pro/storage";
import { proDomains, proTasks, proExamMeta } from "@/lib/pro/blueprint";

// Read the two raw strings straight from localStorage so the view stays
// consistent with the store and refreshes when the cloud hydrate lands.
function subscribe(cb: () => void) {
  window.addEventListener("ccarp:hydrated", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("ccarp:hydrated", cb);
    window.removeEventListener("storage", cb);
  };
}
const snap = (key: string) => () => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
};
const server = () => "";

function parse<T>(raw: string): T[] {
  try {
    return raw ? (JSON.parse(raw) as T[]) : [];
  } catch {
    return [];
  }
}

interface Tally {
  seen: number;
  correct: number;
}

/**
 * Accuracy is measured on each question's LATEST answer, not on every attempt:
 * re-drilling a question you have since learned should lift the number, and a
 * question answered ten times should not outweigh ten questions answered once.
 */
export function ProProgress({
  byTask,
  byDomain,
}: {
  byTask: Record<string, number>;
  byDomain: Record<number, number>;
}) {
  const rawAnswers = useSyncExternalStore(subscribe, snap(PRO_ANSWERS_KEY), server);
  const rawSittings = useSyncExternalStore(subscribe, snap(PRO_SITTINGS_KEY), server);

  const { perTask, perDomain, answered } = useMemo(() => {
    const latest = new Map<string, ProAnswerEvent>();
    for (const e of parse<ProAnswerEvent>(rawAnswers)) latest.set(e.itemId, e);
    const perTask: Record<string, Tally> = {};
    const perDomain: Record<number, Tally> = {};
    for (const e of latest.values()) {
      const d = (perDomain[e.domain] ??= { seen: 0, correct: 0 });
      d.seen++;
      if (e.correct) d.correct++;
      if (e.task) {
        const t = (perTask[e.task] ??= { seen: 0, correct: 0 });
        t.seen++;
        if (e.correct) t.correct++;
      }
    }
    return { perTask, perDomain, answered: latest.size };
  }, [rawAnswers]);

  const sittings = useMemo(() => parse<ProSitting>(rawSittings).slice().reverse(), [rawSittings]);
  const totalBank = Object.values(byDomain).reduce((a, b) => a + b, 0);
  const totalCorrect = Object.values(perDomain).reduce((a, b) => a + b.correct, 0);

  if (answered === 0 && sittings.length === 0)
    return (
      <div className="codex-panel mt-8 px-6 py-8 text-center">
        <p className="font-display text-xl text-ink">Nothing to show yet.</p>
        <p className="mt-2 text-sm text-dim">
          Answer a few practice questions and your accuracy by domain and objective will
          appear here.
        </p>
        <Link
          href="/professional/practice"
          className="mt-5 inline-block font-mono text-sm text-accent hover:underline"
        >
          Start practising →
        </Link>
      </div>
    );

  return (
    <>
      <div className="mt-8 grid grid-cols-3 gap-3">
        <Stat label="Questions seen" value={`${answered}/${totalBank}`} />
        <Stat
          label="Accuracy (latest)"
          value={answered ? `${Math.round((totalCorrect / answered) * 100)}%` : "–"}
        />
        <Stat
          label="Best exam"
          value={sittings.length ? String(Math.max(...sittings.map((s) => s.scaled))) : "–"}
        />
      </div>

      <h2 className="mb-3 mt-10 font-display text-xl text-ink">By domain and objective</h2>
      <div className="flex flex-col gap-4">
        {proDomains.map((d) => {
          const t = perDomain[d.number] ?? { seen: 0, correct: 0 };
          const bank = byDomain[d.number] ?? 0;
          const pct = t.seen ? Math.round((t.correct / t.seen) * 100) : null;
          return (
            <section key={d.number} className="codex-panel overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
                <span className="flex-1 text-sm font-medium text-ink">
                  D{d.number} · {d.name}
                </span>
                <span className="font-mono text-xs tabular text-muted">
                  {t.seen}/{bank} seen · {pct === null ? "–" : `${pct}%`}
                </span>
              </div>
              <div className="h-1" style={{ background: "var(--border)" }}>
                <div
                  className="h-full"
                  style={{ width: `${pct ?? 0}%`, background: d.color }}
                />
              </div>
              <ul className="divide-y divide-[color:var(--border)]">
                {proTasks
                  .filter((x) => x.domain === d.number)
                  .map((x) => {
                    const tt = perTask[x.code] ?? { seen: 0, correct: 0 };
                    const p = tt.seen ? Math.round((tt.correct / tt.seen) * 100) : null;
                    return (
                      <li key={x.code} className="flex items-center gap-3 px-5 py-2.5">
                        <span className="w-7 shrink-0 font-mono text-xs text-muted">{x.code}</span>
                        <span className="flex-1 text-xs leading-snug text-dim">{x.statement}</span>
                        <span className="shrink-0 font-mono text-[0.7rem] tabular text-muted">
                          {tt.seen}/{byTask[x.code] ?? 0}
                        </span>
                        <span
                          className="w-10 shrink-0 text-right font-mono text-xs tabular"
                          style={{
                            color:
                              p === null
                                ? "var(--text-faint)"
                                : p >= 70
                                  ? "var(--correct)"
                                  : "var(--wrong)",
                          }}
                        >
                          {p === null ? "–" : `${p}%`}
                        </span>
                      </li>
                    );
                  })}
              </ul>
            </section>
          );
        })}
      </div>

      {sittings.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 font-display text-xl text-ink">Exam sittings</h2>
          <div className="codex-panel divide-y divide-[color:var(--border)]">
            {sittings.map((s) => (
              <div key={s.ts} className="flex items-center gap-4 px-5 py-3">
                <span className="font-mono text-xs text-muted">
                  {new Date(s.ts).toLocaleDateString()}
                </span>
                <span
                  className="font-mono text-sm font-semibold tabular"
                  style={{ color: s.pass ? "var(--correct)" : "var(--wrong)" }}
                >
                  {s.scaled}
                </span>
                <span className="flex-1 font-mono text-xs text-muted">
                  {s.correct}/{s.total} · cut {proExamMeta.passScaled}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="codex-panel px-4 py-3">
      <div className="font-mono text-[0.65rem] uppercase tracking-widest text-muted">{label}</div>
      <div className="mt-1 font-display text-2xl tabular text-ink">{value}</div>
    </div>
  );
}
