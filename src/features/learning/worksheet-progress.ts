import type { Answer } from "@/features/training/exercises/model";

export type Answers = Record<string, Answer>;
export type WorksheetDraft = { key: string; version: string; ids: string[] };

export function readDraft(draft?: WorksheetDraft): Answers {
  if (!draft) return {};
  try {
    const saved = JSON.parse(localStorage.getItem(draft.key) ?? "null");
    if (saved?.version !== draft.version || !saved.answers) return {};
    return Object.fromEntries(
      draft.ids.flatMap((id) => {
        const v = saved.answers[id];
        return typeof v === "string" ||
          (Array.isArray(v) && v.every((x) => typeof x === "string"))
          ? [[id, v]]
          : [];
      }),
    );
  } catch {
    return {};
  }
}

export function worksheetScore(
  questions: { id: string; max_points: number }[],
  answers: Map<string, { earned_points: number | null }>,
) {
  let earned = 0,
    possible = 0;
  for (const q of questions) {
    const points = answers.get(q.id)?.earned_points;
    if (points == null) return null;
    earned += points;
    possible += q.max_points;
  }
  return possible ? (earned * 10) / possible : null;
}
