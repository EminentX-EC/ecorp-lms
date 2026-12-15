import { z } from "zod";
import type { ExerciseDocument, Issue } from "./model";

export const findings = z
  .object({
    findings: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            reason: z.string().trim().min(1).max(420),
          })
          .strict(),
      )
      .max(250),
  })
  .strict();

export function applyFindings(doc: ExerciseDocument, response: unknown) {
  const notes = new Map<string, string>();
  for (const { id, reason } of findings.parse(response).findings) {
    if (notes.has(id)) throw Error("AI trả về mục trùng lặp.");
    notes.set(id, reason);
  }
  const result = structuredClone(doc);
  for (const p of result.parts)
    for (const t of p.tasks) {
      for (const node of [t, ...t.questions]) {
        const reason = notes.get(node.id);
        if (!reason) continue;
        notes.delete(node.id);
        // Never overwrite an outstanding issue or modify an answer.
        node.needsReview ||= "AI · " + reason;
      }
    }
  if (notes.size) throw Error("AI trả về vị trí không có trong bài.");
  return result;
}

export function confirmFinding(doc: ExerciseDocument, issue: Issue) {
  if (!issue.confirmable) return doc;
  const next = structuredClone(doc);
  const t = next.parts
    .find((p) => p.id === issue.part)
    ?.tasks.find((t) => t.id === issue.task);
  const target = issue.question
    ? t?.questions.find((q) => q.id === issue.question)
    : t;
  if (!target || target.needsReview !== issue.message) return doc;
  delete target.needsReview;
  return next;
}

export function reviewSummary(doc: ExerciseDocument, issues: Issue[]) {
  let tasks = 0,
    total = 0,
    clear = 0;
  for (const p of doc.parts)
    for (const t of p.tasks) {
      tasks++;
      for (const q of t.questions) {
        total++;
        if (
          !issues.some(
            (i) =>
              i.part === p.id &&
              (!i.task || i.task === t.id) &&
              (!i.question || i.question === q.id),
          )
        )
          clear++;
      }
    }
  const warnings = issues.filter((i) => i.confirmable).length;
  return { tasks, total, clear, warnings, errors: issues.length - warnings };
}
