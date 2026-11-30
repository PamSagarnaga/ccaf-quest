"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ProQuestion } from "@/lib/pro/types";
import {
  PRO_EXAM_DOMAIN_TARGETS,
  proDomainByNumber,
  proDomains,
  proExamMeta,
} from "@/lib/pro/blueprint";
import { logProAnswers, pickFresh, saveProSitting } from "@/lib/pro/storage";
import {
  OptionList,
  isCorrectSelection,
  nextSelection,
} from "@/components/pro/OptionList";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Weighted draw: each domain's quota, topped up from the rest if a domain is short. */
function drawExam(pool: ProQuestion[]): ProQuestion[] {
  const out: ProQuestion[] = [];
  for (const [d, target] of Object.entries(PRO_EXAM_DOMAIN_TARGETS))
    out.push(...pickFresh(pool.filter((q) => q.domain === Number(d)), target));
  if (out.length < proExamMeta.items) {
    const have = new Set(out.map((q) => q.id));
    out.push(
      ...shuffle(pool.filter((q) => !have.has(q.id))).slice(
        0,
        proExamMeta.items - out.length
      )
    );
  }
  return shuffle(out);
}

const fmt = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

export function ProExam({ pool }: { pool: ProQuestion[] }) {
  const [questions] = useState(() => drawExam(pool));
  const [startedAt] = useState(() => Date.now());
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flags, setFlags] = useState<Set<string>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState(proExamMeta.minutes * 60);
  const [submitted, setSubmitted] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const logged = useRef(false);

  function submit() {
    setElapsed(Math.round((Date.now() - startedAt) / 1000));
    setSubmitted(true);
  }

  useEffect(() => {
    if (submitted) return;
    const id = setInterval(() => {
      const left = proExamMeta.minutes * 60 - Math.floor((Date.now() - startedAt) / 1000);
      if (left <= 0) {
        setSecondsLeft(0);
        setElapsed(proExamMeta.minutes * 60);
        setSubmitted(true);
      } else setSecondsLeft(left);
    }, 1000);
    return () => clearInterval(id);
  }, [submitted, startedAt]);

  const graded = questions.map((q) => ({
    q,
    picked: answers[q.id] ?? [],
    correct: isCorrectSelection(q, answers[q.id] ?? []),
  }));
  const correctCount = graded.filter((g) => g.correct).length;
  const total = questions.length;
  const scaled = Math.round(
    proExamMeta.scaleMin +
      (correctCount / Math.max(1, total)) * (proExamMeta.scaleMax - proExamMeta.scaleMin)
  );
  const pass = scaled >= proExamMeta.passScaled;

  // Log once, when the sitting is submitted.
  useEffect(() => {
    if (!submitted || logged.current) return;
    logged.current = true;
    const ts = new Date().toISOString();
    logProAnswers(
      graded.map((g) => ({
        ts,
        itemId: g.q.id,
        mode: "exam" as const,
        domain: g.q.domain,
        task: g.q.task_code,
        correct: g.correct,
      }))
    );
    const byDomain: Record<number, [number, number]> = {};
    for (const g of graded) {
      const cur = byDomain[g.q.domain] ?? [0, 0];
      byDomain[g.q.domain] = [cur[0] + (g.correct ? 1 : 0), cur[1] + 1];
    }
    saveProSitting({ ts, total, correct: correctCount, scaled, pass, seconds: elapsed, byDomain });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted]);

  if (submitted)
    return (
      <Results
        graded={graded}
        scaled={scaled}
        pass={pass}
        correct={correctCount}
        total={total}
        elapsed={elapsed}
      />
    );

  const q = questions[idx];
  const need = q.options.filter((o) => o.is_correct).length;
  const picked = answers[q.id] ?? [];
  const answeredCount = Object.values(answers).filter((a) => a.length > 0).length;
  const dm = proDomainByNumber(q.domain);
  const low = secondsLeft < 300;

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-32 pt-6 sm:px-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="font-mono text-xs tabular text-muted">
          {idx + 1}/{total} · {answeredCount} answered
        </span>
        <span
          className="font-mono text-sm font-semibold tabular"
          style={{ color: low ? "var(--wrong)" : "var(--text)" }}
          aria-label="Time remaining"
        >
          {fmt(secondsLeft)}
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
          D{q.domain}
        </span>
        {q.type === "multi" && (
          <span className="rounded-md border border-dashed border-border px-2 py-1 font-mono text-[0.7rem] text-dim">
            Select {need}
          </span>
        )}
        <button
          onClick={() =>
            setFlags((f) => {
              const n = new Set(f);
              if (n.has(q.id)) n.delete(q.id);
              else n.add(q.id);
              return n;
            })
          }
          className="ml-auto rounded-md border px-2 py-1 font-mono text-[0.7rem]"
          style={{
            borderColor: flags.has(q.id) ? "var(--cta)" : "var(--border)",
            color: flags.has(q.id) ? "var(--cta)" : "var(--text-muted)",
          }}
        >
          {flags.has(q.id) ? "⚑ Flagged" : "⚐ Flag"}
        </button>
      </div>

      <h2 className="mb-6 font-display text-xl leading-snug text-ink sm:text-2xl">
        {q.stem}
      </h2>

      <OptionList
        q={q}
        selected={picked}
        reveal={false}
        onToggle={(l) =>
          setAnswers((a) => ({ ...a, [q.id]: nextSelection(q, a[q.id] ?? [], l) }))
        }
      />

      <div className="mt-8 flex flex-wrap gap-1.5" aria-label="Question navigator">
        {questions.map((x, i) => {
          const done = (answers[x.id] ?? []).length > 0;
          return (
            <button
              key={x.id}
              onClick={() => setIdx(i)}
              aria-label={`Question ${i + 1}${flags.has(x.id) ? ", flagged" : ""}${done ? ", answered" : ""}`}
              className="grid size-7 place-items-center rounded-md border font-mono text-[0.65rem] tabular"
              style={{
                borderColor:
                  i === idx ? "var(--accent)" : flags.has(x.id) ? "var(--cta)" : "var(--border)",
                background: done
                  ? "color-mix(in oklab, var(--accent) 16%, transparent)"
                  : "transparent",
                color: i === idx ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-[color:var(--bg)]/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <button
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            disabled={idx === 0}
            className="rounded-lg border border-border px-4 py-2.5 font-mono text-sm text-dim disabled:opacity-30"
          >
            ← Back
          </button>
          {idx < total - 1 ? (
            <button
              onClick={() => setIdx((i) => i + 1)}
              className="rounded-lg border border-border px-4 py-2.5 font-mono text-sm text-dim"
            >
              Next →
            </button>
          ) : null}
          <button
            onClick={() => {
              const open = total - answeredCount;
              if (
                open === 0 ||
                window.confirm(`${open} question(s) unanswered. Submit the exam anyway?`)
              )
                submit();
            }}
            className="rounded-lg px-5 py-2.5 font-mono text-sm font-semibold text-[color:var(--bg)]"
            style={{ background: "var(--cta)" }}
          >
            Submit exam
          </button>
        </div>
      </div>
    </main>
  );
}

function Results({
  graded,
  scaled,
  pass,
  correct,
  total,
  elapsed,
}: {
  graded: { q: ProQuestion; picked: string[]; correct: boolean }[];
  scaled: number;
  pass: boolean;
  correct: number;
  total: number;
  elapsed: number;
}) {
  const [review, setReview] = useState(false);
  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-14 sm:px-8">
      <p
        className="mb-3 font-mono text-xs uppercase tracking-[0.3em]"
        style={{ color: pass ? "var(--correct)" : "var(--wrong)" }}
      >
        {pass ? "Pass" : `Below the ${proExamMeta.passScaled} cut`}
      </p>
      <h1 className="font-display text-5xl font-semibold tabular text-ink">
        {scaled}
        <span className="ml-2 text-lg font-normal text-muted">/ 1,000</span>
      </h1>
      <p className="mt-2 font-mono text-xs text-muted">
        {correct}/{total} correct · {Math.round(elapsed / 60)} min · cut{" "}
        {proExamMeta.passScaled}
      </p>

      <div className="codex-panel mt-8 divide-y divide-[color:var(--border)]">
        {proDomains.map((d) => {
          const rows = graded.filter((g) => g.q.domain === d.number);
          if (!rows.length) return null;
          const c = rows.filter((g) => g.correct).length;
          const pct = Math.round((c / rows.length) * 100);
          return (
            <div key={d.number} className="flex items-center gap-3 px-5 py-3">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
              <span className="flex-1 text-sm text-dim">
                D{d.number} · {d.name}
              </span>
              <span className="font-mono text-xs tabular text-muted">
                {c}/{rows.length} · {pct}%
              </span>
            </div>
          );
        })}
      </div>

      <p className="mt-4 font-mono text-[0.7rem] text-faint">
        The official raw-to-scaled conversion is not published. This score is an estimate
        (100 + correct ÷ total × 900), and the per-domain percentages are the figure to act on.
      </p>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          onClick={() => setReview((r) => !r)}
          className="rounded-lg px-5 py-2.5 font-mono text-sm font-semibold text-[color:var(--bg)]"
          style={{ background: "var(--cta)" }}
        >
          {review ? "Hide review" : "Review answers"}
        </button>
        <Link
          href="/professional/progress"
          className="rounded-lg border border-border px-5 py-2.5 font-mono text-sm text-dim hover:border-[color:var(--accent)]"
        >
          Progress
        </Link>
        <Link
          href="/professional"
          className="rounded-lg border border-border px-5 py-2.5 font-mono text-sm text-dim hover:border-[color:var(--accent)]"
        >
          Done
        </Link>
      </div>

      {review && (
        <div className="mt-10 flex flex-col gap-10">
          {graded.map((g, i) => (
            <section key={g.q.id}>
              <p
                className="mb-2 font-mono text-xs"
                style={{ color: g.correct ? "var(--correct)" : "var(--wrong)" }}
              >
                {i + 1} · {g.correct ? "Correct" : g.picked.length ? "Incorrect" : "Unanswered"} ·
                Objective {g.q.task_code}
              </p>
              <h2 className="mb-4 font-display text-lg leading-snug text-ink">{g.q.stem}</h2>
              <OptionList q={g.q} selected={g.picked} reveal onToggle={() => {}} />
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
