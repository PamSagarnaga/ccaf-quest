/**
 * Seeds the Professional (CCAR-P) module: blueprint + question bank.
 *
 *   npm run seed:pro
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 * and migration 0003 applied. Touches only pro_* tables.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { proDomains, proTasks } from "../src/lib/pro/blueprint";

config({ path: ".env.local" });
const __dirname = dirname(fileURLToPath(import.meta.url));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("\n✗ Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local\n");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function upsert(table: string, rows: unknown[], onConflict: string) {
  const { error } = await db.from(table).upsert(rows as never[], { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
  console.log(`  ✓ ${table.padEnd(22)} ${rows.length} rows`);
}

interface QSeed {
  id: string; task_code: string; domain: number; stem: string;
  type: "single" | "multi"; difficulty: number;
  options: { label: string; body: string; is_correct: boolean; rationale: string | null }[];
}

async function main() {
  console.log("\n▲ Seeding Professional (CCAR-P)\n");
  await upsert("pro_domains", proDomains.map((d) => ({ ...d })), "number");
  await upsert("pro_tasks", proTasks.map((t, i) => ({ ...t, sort: i })), "code");

  const dir = resolve(__dirname, "seed/professional");
  const questions = readdirSync(dir)
    .filter((f) => f.startsWith("questions-") && f.endsWith(".json"))
    .sort()
    .flatMap((f) => JSON.parse(readFileSync(resolve(dir, f), "utf8")) as QSeed[]);

  await upsert(
    "pro_questions",
    questions.map(({ options, ...q }) => (void options, q)),
    "id"
  );
  // Replace options so re-seeding stays idempotent.
  const del = await db.from("pro_question_options").delete().in("question_id", questions.map((q) => q.id));
  if (del.error) throw new Error(`pro_question_options delete: ${del.error.message}`);
  await upsert(
    "pro_question_options",
    questions.flatMap((q) => q.options.map((o, i) => ({ ...o, question_id: q.id, sort: i }))),
    "id"
  );
  console.log("\n✓ Professional seed complete\n");
}
main().catch((e) => {
  console.error("\n✗ Seed failed:", e.message, "\n");
  process.exit(1);
});
