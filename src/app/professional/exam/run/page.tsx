import Link from "next/link";
import { ProExam } from "@/components/pro/ProExam";
import { getProPool } from "@/lib/pro/queries";

export const metadata = { title: "Exam — Professional" };

export default async function ProExamRunPage() {
  const pool = await getProPool({});
  if (pool.length < 10)
    return (
      <main className="mx-auto w-full max-w-2xl px-5 py-24 text-center">
        <p className="font-display text-2xl text-ink">Not enough questions for an exam yet.</p>
        <Link href="/professional" className="mt-6 inline-block font-mono text-sm text-accent hover:underline">
          ← Professional
        </Link>
      </main>
    );
  return <ProExam pool={pool} />;
}
