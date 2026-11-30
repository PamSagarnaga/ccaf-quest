// The bundled copy of the question bank. The database is the primary source
// (see queries.ts); this is the fallback used before migration 0003 is applied
// or when Supabase is unreachable, so the module always has something to serve.
import d1 from "../../../scripts/seed/professional/questions-d1.json";
import d2 from "../../../scripts/seed/professional/questions-d2.json";
import d3a from "../../../scripts/seed/professional/questions-d3a.json";
import d3b from "../../../scripts/seed/professional/questions-d3b.json";
import d4a from "../../../scripts/seed/professional/questions-d4a.json";
import d4b from "../../../scripts/seed/professional/questions-d4b.json";
import d5a from "../../../scripts/seed/professional/questions-d5a.json";
import d5b from "../../../scripts/seed/professional/questions-d5b.json";
import d6a from "../../../scripts/seed/professional/questions-d6a.json";
import d6b from "../../../scripts/seed/professional/questions-d6b.json";
import d7 from "../../../scripts/seed/professional/questions-d7.json";
import type { ProQuestion } from "./types";

type Seed = Omit<ProQuestion, "options"> & {
  options: { label: string; body: string; is_correct: boolean; rationale: string }[];
};

export const bundledBank: ProQuestion[] = (
  [...d1, ...d2, ...d3a, ...d3b, ...d4a, ...d4b, ...d5a, ...d5b, ...d6a, ...d6b, ...d7] as Seed[]
).map((q) => ({
  ...q,
  options: q.options.map((o, i) => ({ ...o, sort: i })),
}));
