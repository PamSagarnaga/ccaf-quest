"use client";

import type { ProQuestion } from "@/lib/pro/types";

/**
 * One question's options. Single items pick one; multi items toggle a set and
 * the stem says how many ("TWO"). `reveal` colours the key and shows each
 * option's rationale; `locked` stops further changes without revealing
 * (used by the exam before submit, where it is never set).
 */
export function OptionList({
  q,
  selected,
  onToggle,
  reveal,
}: {
  q: ProQuestion;
  selected: string[];
  onToggle: (label: string) => void;
  reveal: boolean;
}) {
  const multi = q.type === "multi";
  return (
    <div
      className="flex flex-col gap-2.5"
      role={multi ? "group" : "radiogroup"}
      aria-label={multi ? "Select all that apply" : "Select one answer"}
    >
      {q.options.map((o) => {
        const isSelected = selected.includes(o.label);
        let ring = "var(--border)";
        let bg = "var(--surface)";
        if (reveal) {
          if (o.is_correct) {
            ring = "var(--correct)";
            bg = "color-mix(in oklab, var(--correct) 12%, transparent)";
          } else if (isSelected) {
            ring = "var(--wrong)";
            bg = "color-mix(in oklab, var(--wrong) 12%, transparent)";
          }
        } else if (isSelected) {
          ring = "var(--accent)";
          bg = "color-mix(in oklab, var(--accent) 10%, transparent)";
        }
        const tone = reveal
          ? o.is_correct
            ? "var(--correct)"
            : isSelected
              ? "var(--wrong)"
              : "var(--text-muted)"
          : isSelected
            ? "var(--accent)"
            : "var(--text-muted)";
        return (
          <button
            key={o.label}
            type="button"
            disabled={reveal}
            role={multi ? "checkbox" : "radio"}
            aria-checked={isSelected}
            onClick={() => onToggle(o.label)}
            className="rounded-xl border px-4 py-3.5 text-left transition-all duration-200 disabled:cursor-default"
            style={{ borderColor: ring, background: bg }}
          >
            <div className="flex gap-3">
              <span
                className={`grid size-6 shrink-0 place-items-center font-mono text-xs font-semibold ${
                  multi ? "rounded-sm" : "rounded-full"
                }`}
                style={{
                  color: tone,
                  background: isSelected
                    ? "color-mix(in oklab, currentColor 14%, transparent)"
                    : "transparent",
                  border: `1px solid ${isSelected ? "currentColor" : "var(--border)"}`,
                }}
              >
                {o.label}
              </span>
              <span className="flex-1 text-sm leading-relaxed text-dim">
                {o.body}
              </span>
              {reveal && (o.is_correct || isSelected) && (
                <span
                  className="shrink-0 font-mono text-xs font-semibold"
                  style={{
                    color: o.is_correct ? "var(--correct)" : "var(--wrong)",
                  }}
                >
                  {o.is_correct ? "✓" : "✗"}
                </span>
              )}
            </div>
            {reveal && o.rationale && (
              <p className="pl-9 pt-2 text-xs leading-relaxed text-muted">
                {o.rationale}
              </p>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Exact-set grading: every correct option and nothing else. */
export function isCorrectSelection(q: ProQuestion, selected: string[]): boolean {
  const key = q.options.filter((o) => o.is_correct).map((o) => o.label).sort();
  const got = [...selected].sort();
  return key.length === got.length && key.every((l, i) => l === got[i]);
}

/** Toggle rule: single replaces; multi toggles, capped at the number of keys. */
export function nextSelection(
  q: ProQuestion,
  selected: string[],
  label: string
): string[] {
  if (q.type === "single") return [label];
  if (selected.includes(label)) return selected.filter((l) => l !== label);
  const cap = q.options.filter((o) => o.is_correct).length;
  return selected.length >= cap ? [...selected.slice(1), label] : [...selected, label];
}
