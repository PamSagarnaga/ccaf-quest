/**
 * Item-writing QA for the Professional (CCAR-P) question bank.
 *
 *   npx tsx scripts/qa-pro-questions.ts                 # whole bank + coverage
 *   npx tsx scripts/qa-pro-questions.ts questions-d1    # one batch, no coverage
 *
 * Same idea as qa-questions.ts (Foundations), stricter on length: a test-taker
 * must not be able to pick the key by how long it is. Beyond the Foundations
 * cues this adds
 *   - a hard cap on option-length spread inside one item,
 *   - a per-objective coverage check (every objective has its quota),
 *   - bank-level checks that the key is not systematically longest, shortest,
 *     or parked at one position.
 * Exit code 1 on any ERROR, so it can gate a commit.
 */
import { readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { proTasks, PRO_QUESTIONS_PER_TASK } from "../src/lib/pro/blueprint";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIR = resolve(__dirname, "seed/professional");

interface Option { label: string; body: string; is_correct: boolean; rationale: string | null }
interface Question {
  id: string; task_code: string | null; domain: number; stem: string;
  type: string; difficulty: number; options: Option[];
}
type Level = "ERROR" | "WARN";
interface Finding { level: Level; code: string; id: string; detail: string }

const ABSOLUTES =
  /\b(always|never|every single|in every case|in all cases|under no circumstances|impossible|guaranteed|regardless of)\b/i;
const HEDGES = /\b(usually|generally|typically|often|in most cases|tends to|can help|may help)\b/i;
const words = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 3);

/** Max allowed distance of any option from the item's mean length. */
const SPREAD = 0.25;

function findings(q: Question): Finding[] {
  const out: Finding[] = [];
  const push = (level: Level, code: string, detail: string) =>
    out.push({ level, code, id: q.id, detail });
  const correct = q.options.filter((o) => o.is_correct);
  const wrong = q.options.filter((o) => !o.is_correct);

  // ── Structure ──
  if (q.type === "single" && q.options.length !== 4)
    push("ERROR", "option-count", `single item has ${q.options.length} options (want 4)`);
  if (q.type === "multi" && q.options.length !== 5)
    push("ERROR", "option-count", `multi item has ${q.options.length} options (want 5)`);
  if (q.type === "single" && correct.length !== 1)
    push("ERROR", "key-count", `${correct.length} correct on a single-answer item`);
  if (q.type === "multi" && correct.length !== 2)
    push("ERROR", "key-count", `${correct.length} correct on a multi item (want 2)`);
  if (q.type === "multi" && !/select (two|2)/i.test(q.stem) && !/\bTWO\b/.test(q.stem))
    push("ERROR", "multi-stem", "multi item stem must say how many to select (TWO)");
  for (const o of q.options)
    if (!o.rationale?.trim()) push("ERROR", "no-rationale", `option ${o.label}`);
  if (!q.task_code) push("ERROR", "untagged-task", "no task_code");
  else {
    if (!proTasks.some((t) => t.code === q.task_code))
      push("ERROR", "unknown-task", q.task_code);
    if (Number(q.task_code.split(".")[0]) !== q.domain)
      push("ERROR", "task-domain-mismatch", `${q.task_code} tagged domain ${q.domain}`);
  }

  // ── Length: no option may stand out ──
  const lens = q.options.map((o) => o.body.length);
  const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
  for (const o of q.options) {
    const dev = (o.body.length - mean) / mean;
    if (Math.abs(dev) > SPREAD)
      push(
        "ERROR",
        "length-spread",
        `option ${o.label}${o.is_correct ? " (key)" : ""} is ${o.body.length} chars, ${Math.round(dev * 100)}% from mean ${Math.round(mean)}`
      );
  }
  if (correct.length >= 1 && wrong.length > 0) {
    const maxKey = Math.max(...correct.map((o) => o.body.length));
    const maxWrong = Math.max(...wrong.map((o) => o.body.length));
    const minKey = Math.min(...correct.map((o) => o.body.length));
    const minWrong = Math.min(...wrong.map((o) => o.body.length));
    if (correct.length === 1 && maxKey > maxWrong && maxKey >= mean * 1.1)
      push("WARN", "key-longest", `key ${maxKey} is the longest (mean ${Math.round(mean)})`);
    if (correct.length === 1 && minKey < minWrong && minKey <= mean * 0.9)
      push("WARN", "key-shortest", `key ${minKey} is the shortest (mean ${Math.round(mean)})`);
  }

  // ── Wording cues ──
  for (const o of q.options)
    if (/\b(all|none) of the above\b/i.test(o.body))
      push("ERROR", "all-of-the-above", `option ${o.label}`);
  if (correct.length === 1 && wrong.length > 1) {
    if (wrong.every((o) => ABSOLUTES.test(o.body)) && !ABSOLUTES.test(correct[0].body))
      push("WARN", "absolutes-eliminable", "every distractor is absolute, key is not");
    if (HEDGES.test(correct[0].body) && !wrong.some((o) => HEDGES.test(o.body)))
      push("WARN", "hedge-in-key", "only the key hedges");
    const stemWords = new Set(words(q.stem));
    const overlap = (o: Option) => words(o.body).filter((w) => stemWords.has(w)).length;
    const k = overlap(correct[0]);
    const mw = Math.max(...wrong.map(overlap));
    if (k >= 4 && k > mw + 2) push("WARN", "stem-echo", `key repeats ${k} stem words, best distractor ${mw}`);
  }
  for (let i = 0; i < q.options.length; i++)
    for (let j = i + 1; j < q.options.length; j++) {
      const a = new Set(words(q.options[i].body));
      const b = words(q.options[j].body);
      if (a.size && b.length && b.filter((w) => a.has(w)).length / Math.max(a.size, b.length) > 0.8)
        push("WARN", "near-duplicate", `options ${q.options[i].label}/${q.options[j].label}`);
    }
  for (const o of wrong)
    if ((o.rationale ?? "").trim().length < 25)
      push("WARN", "thin-rationale", `option ${o.label}`);
  return out;
}

function main() {
  const argv = process.argv.slice(2);
  const files = (
    argv.length
      ? argv.map((f) => (f.endsWith(".json") ? f : `${f}.json`))
      : readdirSync(DIR).filter((f) => f.startsWith("questions-") && f.endsWith(".json"))
  ).sort();

  const all: Question[] = [];
  for (const f of files)
    all.push(...(JSON.parse(readFileSync(resolve(DIR, f), "utf8")) as Question[]));

  const results: Finding[] = [];
  const ids = new Set<string>();
  const stems = new Set<string>();
  for (const q of all) {
    if (ids.has(q.id)) results.push({ level: "ERROR", code: "duplicate-id", id: q.id, detail: "id repeats" });
    ids.add(q.id);
    if (stems.has(q.stem)) results.push({ level: "ERROR", code: "duplicate-stem", id: q.id, detail: "stem repeats" });
    stems.add(q.stem);
    results.push(...findings(q));
  }

  // ── Coverage: only meaningful for the whole bank ──
  if (!argv.length) {
    const per = new Map<string, number>();
    for (const q of all) if (q.task_code) per.set(q.task_code, (per.get(q.task_code) ?? 0) + 1);
    for (const t of proTasks) {
      const n = per.get(t.code) ?? 0;
      if (n !== PRO_QUESTIONS_PER_TASK)
        results.push({ level: "ERROR", code: "coverage", id: t.code, detail: `objective ${t.code} has ${n} questions (want ${PRO_QUESTIONS_PER_TASK})` });
    }
  }

  // ── Bank-level key distribution (single-answer items) ──
  const singles = all.filter((q) => q.type === "single");
  let longest = 0, shortest = 0;
  const pos: Record<string, number> = {};
  for (const q of singles) {
    const c = q.options.find((o) => o.is_correct)!;
    const w = q.options.filter((o) => !o.is_correct);
    if (c.body.length > Math.max(...w.map((o) => o.body.length))) longest++;
    if (c.body.length < Math.min(...w.map((o) => o.body.length))) shortest++;
    pos[c.label] = (pos[c.label] ?? 0) + 1;
  }
  const n = singles.length || 1;
  const pct = (x: number) => Math.round((x / n) * 100);

  console.log(`\n  ${all.length} questions from ${files.length} file(s) (${singles.length} single, ${all.length - singles.length} multi)\n`);
  console.log(`  key is longest option : ${longest}/${singles.length} (${pct(longest)}%)  chance 25%`);
  console.log(`  key is shortest option: ${shortest}/${singles.length} (${pct(shortest)}%)  chance 25%`);
  console.log(`  key position          : ${Object.entries(pos).sort().map(([k, v]) => `${k}=${v}`).join("  ")}\n`);
  if (singles.length >= 20) {
    if (pct(longest) > 40 || pct(shortest) > 40)
      results.push({ level: "ERROR", code: "bank-length-bias", id: "bank", detail: `key longest ${pct(longest)}% / shortest ${pct(shortest)}%` });
    const maxPos = Math.max(...Object.values(pos));
    if (maxPos / n > 0.4)
      results.push({ level: "ERROR", code: "bank-position-bias", id: "bank", detail: "key parked at one position" });
  }

  const byCode = new Map<string, Finding[]>();
  for (const r of results) byCode.set(r.code, [...(byCode.get(r.code) ?? []), r]);
  for (const [code, rows] of [...byCode.entries()].sort(
    (a, b) => (a[1][0].level === "ERROR" ? 0 : 1) - (b[1][0].level === "ERROR" ? 0 : 1) || b[1].length - a[1].length
  )) {
    console.log(`  ${rows[0].level}  ${code}  ×${rows.length}`);
    for (const r of rows.slice(0, 12)) console.log(`      ${r.id.slice(-6)}  ${r.detail}`);
    if (rows.length > 12) console.log(`      … ${rows.length - 12} more`);
    console.log();
  }
  const errors = results.filter((r) => r.level === "ERROR").length;
  console.log(`  ${errors} error(s), ${results.length - errors} warning(s)\n`);
  process.exit(errors ? 1 : 0);
}
main();
