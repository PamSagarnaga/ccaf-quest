import Link from "next/link";
import { proExamMeta, PRO_EXAM_DOMAIN_TARGETS, proDomains } from "@/lib/pro/blueprint";
import { getProCounts } from "@/lib/pro/queries";

export const metadata = { title: "Exam simulation — Professional" };

export default async function ProExamLanding() {
  const { byDomain, total } = await getProCounts();
  const short = proDomains.filter(
    (d) => (byDomain[d.number] ?? 0) < (PRO_EXAM_DOMAIN_TARGETS[d.number] ?? 0)
  );
  const conditions = [
    { k: String(proExamMeta.items), v: "items, drawn by domain weight (17 / 13 / 19 / 16 / 14 / 14 / 7)" },
    { k: String(proExamMeta.minutes), v: "minutes on one countdown; it submits at zero" },
    { k: "0", v: "feedback until you submit, as in the real exam" },
    { k: String(proExamMeta.passScaled), v: "scaled cut score, on a 100–1,000 scale" },
  ];
  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      <Link href="/professional" className="font-mono text-xs text-muted hover:text-ink">
        ← Professional
      </Link>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Exam <span className="sheen italic">simulation</span>
      </h1>
      <p className="mt-4 text-dim">
        {proExamMeta.code} conditions. Some items ask for two answers and say so. Flag
        questions to revisit, then get a scaled score and a per-domain breakdown.
      </p>

      <div className="codex-panel mt-8 divide-y divide-[color:var(--border)]">
        {conditions.map((c) => (
          <div key={c.v} className="flex items-center gap-4 px-6 py-4">
            <span className="sheen w-14 shrink-0 font-display text-3xl font-semibold tabular">
              {c.k}
            </span>
            <span className="text-sm text-dim">{c.v}</span>
          </div>
        ))}
      </div>

      <p className="mt-4 font-mono text-[0.7rem] text-faint">
        The bank holds {total} questions, so a sitting reuses much of it and repeats come
        sooner than on the real exam. Treat the scaled score as an estimate and lean on the
        domain percentages.
      </p>
      {short.length > 0 && (
        <p className="mt-2 font-mono text-[0.7rem] text-cta">
          Short of the weighted quota in: {short.map((d) => `D${d.number}`).join(", ")}. The draw
          tops up from other domains.
        </p>
      )}

      <Link
        href="/professional/exam/run"
        className="mt-8 block rounded-lg px-6 py-3.5 text-center font-mono text-sm font-semibold text-[color:var(--bg)]"
        style={{ background: "var(--cta)" }}
      >
        Begin the {proExamMeta.minutes}-minute exam →
      </Link>
    </main>
  );
}
