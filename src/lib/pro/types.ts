// Server-free types for the Professional module (safe to import from client
// components — nothing here touches next/headers or the Supabase server client).

export interface ProOption {
  label: string;
  body: string;
  is_correct: boolean;
  rationale: string | null;
  sort: number;
}

export interface ProQuestion {
  id: string;
  domain: number;
  task_code: string | null;
  stem: string;
  type: "single" | "multi";
  difficulty: number | null;
  options: ProOption[];
}
