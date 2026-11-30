/**
 * Compiles the authoring sources in scripts/seed/professional/src/*.json into
 * the seed files in scripts/seed/professional/questions-d*.json.
 *
 *   npx tsx scripts/build-pro-questions.ts
 *
 * Authoring format (one object per question):
 *   { "t": "1.1", "k": "single" | "multi", "diff": 1-3, "stem": "...",
 *     "o": [["option body", "rationale"], ...], "n": <how many of the first
 *     options are correct> }
 * The correct options are written FIRST; this step shuffles them with a seed
 * derived from the question id, so output is stable between runs, and assigns
 * the A..E labels. Ids are deterministic: domain * 1e6 + task * 1e3 + index.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(__dirname, "seed/professional/src");
const OUT = resolve(__dirname, "seed/professional");

interface Src {
  t: string;
  k: "single" | "multi";
  diff: number;
  stem: string;
  o: [string, string][];
  n: number;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LABELS = ["A", "B", "C", "D", "E", "F"];

for (const f of readdirSync(SRC).filter((x) => x.endsWith(".json")).sort()) {
  const rows = JSON.parse(readFileSync(resolve(SRC, f), "utf8")) as Src[];
  const perTask = new Map<string, number>();
  const out = rows.map((r) => {
    const [d, k] = r.t.split(".").map(Number);
    const idx = (perTask.get(r.t) ?? 0) + 1;
    perTask.set(r.t, idx);
    const num = d * 1_000_000 + k * 1_000 + idx;
    const id = `c0a70000-0000-4000-8000-${String(num).padStart(12, "0")}`;
    const rand = rng(num * 2654435761);
    const opts = r.o.map(([body, rationale], i) => ({
      body,
      rationale,
      is_correct: i < r.n,
    }));
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return {
      id,
      task_code: r.t,
      domain: d,
      stem: r.stem,
      type: r.k,
      difficulty: r.diff,
      options: opts.map((o, i) => ({ label: LABELS[i], ...o })),
    };
  });
  writeFileSync(
    resolve(OUT, f.replace(/^/, "questions-")),
    JSON.stringify(out, null, 2) + "\n"
  );
  console.log(`  ✓ ${f}: ${out.length} questions`);
}
