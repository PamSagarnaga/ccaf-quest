import Link from "next/link";
import { ProProgress } from "@/components/pro/ProProgress";
import { getProCounts } from "@/lib/pro/queries";

export const metadata = { title: "Progress — Professional" };

export default async function ProProgressPage() {
  const { byTask, byDomain } = await getProCounts();
  return (
    <main className="mx-auto w-full max-w-4xl px-5 pb-24 pt-10 sm:px-8 sm:pt-14">
      <Link href="/professional" className="font-mono text-xs text-muted hover:text-ink">
        ← Professional
      </Link>
      <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        The <span className="sheen italic">ascent</span>
      </h1>
      <p className="mt-4 max-w-xl text-dim">
        Accuracy is measured on each question&apos;s latest answer. Coverage shows how many of the
        questions for each objective you have seen.
      </p>
      <ProProgress byTask={byTask} byDomain={byDomain} />
    </main>
  );
}
