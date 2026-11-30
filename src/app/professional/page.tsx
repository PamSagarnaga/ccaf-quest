import Link from "next/link";
import { proExamMeta, proDomains } from "@/lib/pro/blueprint";
import { getProCounts } from "@/lib/pro/queries";

export const metadata = { title: "Professional — The Architect's Codex" };

export default async function ProfessionalHome() {
  const { byDomain, total } = await getProCounts();
  const cards = [
    {
      href: "/professional/practice",
      kicker: "Drill",
      title: "Practice",
      body: "By domain or by objective. Every answer explained the moment you check it.",
    },
    {
      href: "/professional/exam",
      kicker: "The real thing",
      title: "Exam simulation",
      body: `${proExamMeta.items} items, ${proExamMeta.minutes} minutes, a scaled score with the ${proExamMeta.passScaled} cut and a per-domain breakdown.`,
    },
    {
      href: "/professional/progress",
      kicker: "The ascent",
      title: "Progress",
      body: "Accuracy and coverage for each of the 7 domains and 38 objectives.",
    },
  ];
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
      <p className="rise mb-3 font-mono text-xs uppercase tracking-[0.3em] text-accent">
        {proExamMeta.code} · Professional
      </p>
      <h1
        className="rise font-display text-4xl font-semibold tracking-tight text-ink sm:text-6xl"
        style={{ animationDelay: "0.05s" }}
      >
        The Professional <span className="sheen italic">track</span>
      </h1>
      <p className="rise mt-4 max-w-xl text-dim" style={{ animationDelay: "0.1s" }}>
        Preparation for {proExamMeta.credential}. Its own question bank, results and
        progress, kept apart from the Foundations track.
      </p>
      <p className="mt-3 font-mono text-xs text-muted">
        {total} questions · 7 domains · 38 objectives, each tested twice
      </p>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((c, i) => (
          <Link
            key={c.href}
            href={c.href}
            className="rise codex-panel flex flex-col px-5 py-5 transition-colors hover:border-[color:var(--accent)]"
            style={{ animationDelay: `${0.14 + i * 0.04}s` }}
          >
            <span className="font-mono text-[0.65rem] uppercase tracking-widest text-cta">
              {c.kicker}
            </span>
            <span className="mt-1 font-display text-xl text-ink">{c.title}</span>
            <span className="mt-2 text-sm leading-relaxed text-dim">{c.body}</span>
          </Link>
        ))}
      </div>

      <h2 className="mb-3 mt-12 font-display text-xl text-ink">The blueprint</h2>
      <div className="codex-panel divide-y divide-[color:var(--border)]">
        {proDomains.map((d) => (
          <div key={d.number} className="flex items-center gap-3 px-5 py-3">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 text-sm text-dim">
              D{d.number} · {d.name}
            </span>
            <span className="font-mono text-xs tabular text-muted">
              {byDomain[d.number] ?? 0} Q
            </span>
            <span className="w-10 text-right font-mono text-xs tabular text-ink">{d.weight}%</span>
          </div>
        ))}
      </div>

      <Link
        href="/"
        className="mt-10 inline-block font-mono text-xs text-muted hover:text-ink"
      >
        ← Foundations track
      </Link>
    </main>
  );
}
