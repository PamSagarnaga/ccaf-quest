import Link from "next/link";
import { ProQuiz } from "@/components/pro/ProQuiz";
import { getProPool } from "@/lib/pro/queries";
import { proDomainByNumber, proTaskByCode } from "@/lib/pro/blueprint";

export const metadata = { title: "Quiz — Professional" };

function Empty({ message }: { message: string }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-5 py-24 text-center">
      <p className="font-display text-2xl text-ink">{message}</p>
      <Link
        href="/professional/practice"
        className="mt-6 inline-block font-mono text-sm text-accent hover:underline"
      >
        ← Back to practice
      </Link>
    </main>
  );
}

export default async function ProRunPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string; task?: string; n?: string }>;
}) {
  const p = await searchParams;
  const n = p.n ? Math.max(1, Math.min(80, Number(p.n) || 10)) : 10;
  const task = p.task && proTaskByCode(p.task) ? p.task : null;
  const domain = !task && p.domain ? Number(p.domain) : null;
  if (domain !== null && !(domain >= 1 && domain <= 7)) return <Empty message="No such domain." />;

  const pool = await getProPool({ task, domain });
  if (pool.length === 0) return <Empty message="No questions here yet." />;

  const label = task
    ? `Objective ${task}`
    : domain
      ? `D${domain} · ${proDomainByNumber(domain).name}`
      : "Mixed set";
  const retry = task
    ? `/professional/practice/run?task=${task}&n=${n}`
    : domain
      ? `/professional/practice/run?domain=${domain}&n=${n}`
      : `/professional/practice/run?n=${n}`;
  return <ProQuiz pool={pool} count={n} label={label} retryHref={retry} />;
}
