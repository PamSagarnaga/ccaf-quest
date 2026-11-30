import Link from "next/link";
import { proDomains, proTasks } from "@/lib/pro/blueprint";
import { getProCounts } from "@/lib/pro/queries";

export const metadata = { title: "Practice — Professional" };

const LENGTHS = { short: 10, long: 25 } as const;
type Length = keyof typeof LENGTHS;

export default async function ProPracticePage({
  searchParams,
}: {
  searchParams: Promise<{ len?: string }>;
}) {
  const { len } = await searchParams;
  const length: Length = len === "long" ? "long" : "short";
  const n = LENGTHS[length];
  const { byDomain, byTask, total } = await getProCounts();

  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
      <Link href="/professional" className="font-mono text-xs text-muted hover:text-ink">
        ← Professional
      </Link>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Choose your <span className="sheen italic">arena</span>
      </h1>
      <p className="mt-4 max-w-xl text-dim">
        Drill a whole domain, a single objective, or a mixed set across the blueprint.
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">Length</span>
        {(Object.keys(LENGTHS) as Length[]).map((k) => (
          <Link
            key={k}
            href={`/professional/practice?len=${k}`}
            scroll={false}
            aria-current={k === length ? "true" : undefined}
            className="rounded-md border px-3 py-1 font-mono text-xs capitalize transition-colors"
            style={{
              borderColor: k === length ? "var(--accent)" : "var(--border)",
              color: k === length ? "var(--accent)" : "var(--text-muted)",
            }}
          >
            {k} · {LENGTHS[k]}
          </Link>
        ))}
      </div>

      <Link
        href={`/professional/practice/run?n=${Math.min(n, total)}`}
        className="codex-panel mt-4 flex items-center justify-between gap-4 px-6 py-5 transition-colors hover:border-[color:var(--accent)]"
      >
        <div>
          <div className="font-display text-xl text-ink">Mixed set</div>
          <div className="mt-1 text-sm text-muted">
            {Math.min(n, total)} questions across all 7 domains
          </div>
        </div>
        <span className="font-mono text-sm text-accent">{total} total →</span>
      </Link>

      <h2 className="mb-4 mt-10 font-display text-xl text-ink">By domain and objective</h2>
      <div className="flex flex-col gap-4">
        {proDomains.map((d) => {
          const dn = byDomain[d.number] ?? 0;
          return (
            <section key={d.number} className="codex-panel overflow-hidden">
              <Link
                href={`/professional/practice/run?domain=${d.number}&n=${Math.min(n, dn)}`}
                className="flex items-center gap-3 px-5 py-4 transition-colors hover:bg-[color:var(--surface-2)]"
              >
                <span className="size-3 shrink-0 rounded-full" style={{ background: d.color }} />
                <span className="flex-1">
                  <span className="block text-sm font-medium text-ink">
                    D{d.number} · {d.name}
                  </span>
                  <span className="font-mono text-[0.7rem] text-muted">
                    {d.weight}% of the exam · drill the domain
                  </span>
                </span>
                <span className="font-mono text-xs tabular text-muted">{dn} Q →</span>
              </Link>
              <ul className="divide-y divide-[color:var(--border)] border-t border-[color:var(--border)]">
                {proTasks
                  .filter((t) => t.domain === d.number)
                  .map((t) => (
                    <li key={t.code}>
                      <Link
                        href={`/professional/practice/run?task=${t.code}&n=${byTask[t.code] ?? 0}`}
                        className="flex items-center gap-3 px-5 py-2.5 transition-colors hover:bg-[color:var(--surface-2)]"
                      >
                        <span className="w-7 shrink-0 font-mono text-xs text-muted">{t.code}</span>
                        <span className="flex-1 text-xs leading-snug text-dim">{t.statement}</span>
                        <span className="shrink-0 font-mono text-[0.7rem] tabular text-muted">
                          {byTask[t.code] ?? 0} Q
                        </span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </section>
          );
        })}
      </div>
    </main>
  );
}
