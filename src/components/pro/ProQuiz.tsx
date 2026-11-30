"use client";

import { useState } from "react";
import Link from "next/link";
import type { ProQuestion } from "@/lib/pro/types";
import { proDomainByNumber, proDomains } from "@/lib/pro/blueprint";
import { logProAnswers, pickFresh } from "@/lib/pro/storage";
import {
  OptionList,
  isCorrectSelection,
  nextSelection,
} from "@/components/pro/OptionList";

interface Result {
  q: ProQuestion;
  correct: boolean;
}

/**
 * Practice runner: one question at a time, graded and explained immediately,
 * every answer appended to the Professional answer log.
 */
export function ProQuiz({
  pool,
  count,
  label,
  retryHref,
}: {
  pool: ProQuestion[];
  count: number;
  label: string;
  retryHref: string;
}) {
  const [questions] = useState(() => pickFresh(pool, count));
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [finished, setFinished] = useState(false);

  const q = questions[idx];
  const need = q ? q.options.filter((o) => o.is_correct).length : 1;
  const isLast = idx === questions.length - 1;

  function check() {
    if (revealed || selected.length !== need) return;
    const correct = isCorrectSelection(q, selected);
    setRevealed(true);
    setResults((r) => [...r, { q, correct }]);
    logProAnswers([
      {
        ts: new Date().toISOString(),
        itemId: q.id,
        mode: "quiz",
        domain: q.domain,
        task: q.task_code,
        correct,
      },
    ]);
  }

  function next() {
    if (isLast) return setFinished(true);
    setIdx((i) => i + 1);
    setSelected([]);
    setRevealed(false);
  }

  if (finished) return <Summary results={results} label={label} retryHref={retryHref} />;

  const dm = proDomainByNumber(q.domain);
  const progress = ((idx + (revealed ? 1 : 0)) / questions.length) * 100;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-28 pt-8 sm:px-8">
      <div className="mb-6 flex items-center gap-4">
        <Link
          href="/professional/practice"
          className="font-mono text-xs text-muted transition-colors hover:text-ink"
        >
          ✕ Exit
        </Link>
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:color-mix(in_oklab,var(--accent)_14%,transparent)]">
          <div
            className="h-full rounded-full transition-[width] duration-300"
            style={{ background: "var(--accent)", width: `${progress}%` }}
          />
        </div>
        <span className="font-mono text-xs tabular text-muted">
          {idx + 1}/{questions.length}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span
          className="rounded-md px-2 py-1 font-mono text-[0.7rem] font-semibold"
          style={{
            color: dm.color,
            background: `color-mix(in oklab, ${dm.color} 14%, transparent)`,
          }}
        >
          D{q.domain} · {dm.name}
        </span>
        {q.task_code && (
          <span className="rounded-md border border-border px-2 py-1 font-mono text-[0.7rem] text-muted">
            Objective {q.task_code}
          </span>
        )}
        {q.type === "multi" && (
          <span className="rounded-md border border-dashed border-border px-2 py-1 font-mono text-[0.7rem] text-dim">
            Select {need}
          </span>
        )}
      </div>

      <h2 className="mb-6 font-display text-xl leading-snug text-ink sm:text-2xl">
        {q.stem}
      </h2>

      <OptionList
        q={q}
        selected={selected}
        reveal={revealed}
        onToggle={(l) => setSelected((s) => nextSelection(q, s, l))}
      />

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-[color:var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <span className="font-mono text-xs text-muted">
            {revealed
              ? results[results.length - 1]?.correct
                ? "Correct."
                : "Not quite. Read the explanations."
              : selected.length === need
                ? "Ready to check."
                : q.type === "multi"
                  ? `Select ${need} (${selected.length} chosen)`
                  : "Select an answer"}
          </span>
          {!revealed ? (
            <button
              onClick={check}
              disabled={selected.length !== need}
              className="rounded-lg px-5 py-2.5 font-mono text-sm font-semibold text-[color:var(--bg)] disabled:opacity-30"
              style={{ background: "var(--cta)" }}
            >
              Check answer
            </button>
          ) : (
            <button
              onClick={next}
              className="rounded-lg px-5 py-2.5 font-mono text-sm font-semibold text-[color:var(--bg)]"
              style={{ background: "var(--cta)" }}
            >
              {isLast ? "See results" : "Next →"}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}

function Summary({
  results,
  label,
  retryHref,
}: {
  results: Result[];
  label: string;
  retryHref: string;
}) {
  const correct = results.filter((r) => r.correct).length;
  const pct = Math.round((correct / Math.max(1, results.length)) * 100);
  const missed = results.filter((r) => !r.correct);
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-24 pt-14 sm:px-8">
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.3em] text-accent">
        {label}
      </p>
      <h1 className="font-display text-4xl font-semibold text-ink">
        {correct}/{results.length} <span className="text-dim">· {pct}%</span>
      </h1>

      <div className="codex-panel mt-8 divide-y divide-[color:var(--border)]">
        {proDomains.map((d) => {
          const rows = results.filter((r) => r.q.domain === d.number);
          if (rows.length === 0) return null;
          const c = rows.filter((r) => r.correct).length;
          return (
            <div key={d.number} className="flex items-center gap-3 px-5 py-3">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: d.color }}
              />
              <span className="flex-1 text-sm text-dim">
                D{d.number} · {d.name}
              </span>
              <span className="font-mono text-xs tabular text-muted">
                {c}/{rows.length}
              </span>
            </div>
          );
        })}
      </div>

      {missed.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 font-display text-lg text-ink">To revisit</h2>
          <ul className="flex flex-col gap-2">
            {missed.map((r) => (
              <li
                key={r.q.id}
                className="rounded-lg border border-border px-4 py-3 text-sm text-dim"
              >
                <span className="mr-2 font-mono text-xs text-muted">
                  {r.q.task_code}
                </span>
                {r.q.stem}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href={retryHref}
          className="rounded-lg px-5 py-2.5 font-mono text-sm font-semibold text-[color:var(--bg)]"
          style={{ background: "var(--cta)" }}
        >
          Go again
        </Link>
        <Link
          href="/professional/progress"
          className="rounded-lg border border-border px-5 py-2.5 font-mono text-sm text-dim hover:border-[color:var(--accent)]"
        >
          Progress
        </Link>
        <Link
          href="/professional/practice"
          className="rounded-lg border border-border px-5 py-2.5 font-mono text-sm text-dim hover:border-[color:var(--accent)]"
        >
          Back to practice
        </Link>
      </div>
    </main>
  );
}
