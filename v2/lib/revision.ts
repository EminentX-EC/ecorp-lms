import { z } from "zod";
import { exerciseSchema, type ExerciseDocument } from "./model";
import { escapeText } from "./standard";
export const revisionInput = z
  .object({
    instruction: z.string().trim().min(1).max(1500),
    fields: z
      .array(
        z
          .object({ label: z.string().max(200), value: z.string().max(30000) })
          .strict(),
      )
      .min(1)
      .max(600),
  })
  .strict();
export const revisionOutput = z
  .object({
    changes: z
      .array(
        z
          .object({
            index: z.number().int().nonnegative(),
            value: z.string().trim().min(1).max(30000),
          })
          .strict(),
      )
      .max(100),
  })
  .strict();
export type Selection = { part: string; task?: string; question?: string };
export function editable(doc: ExerciseDocument, scope: Selection | null) {
  const fields: { label: string; value: string; set: (v: string) => void }[] =
    [];
  const review = "Nội dung đã sửa bằng AI. Kiểm tra lại đáp án.";
  for (const [i, p] of doc.parts.entries()) {
    if (scope && scope.part !== p.id) continue;
    const mark = () => p.tasks.forEach((t) => (t.needsReview ||= review));
    const part = "Part " + (i + 1);
    if (!scope?.task) {
      fields.push({
        label: part,
        value: p.title,
        set: (v) => {
          p.title = v;
          mark();
        },
      });
      // Expose text nodes only. Markup, attributes and embeds remain immutable.
      const chunks = p.html.split(/(<[^>]*>)/g);
      chunks.forEach((text, k) => {
        if (k % 2 === 0 && text.trim())
          fields.push({
            label: part + " · đoạn " + (k / 2 + 1),
            value: text
              .replaceAll("&lt;", "<")
              .replaceAll("&gt;", ">")
              .replaceAll("&amp;", "&"),
            set: (v) => {
              chunks[k] = escapeText(v);
              p.html = chunks.join("");
              mark();
            },
          });
      });
    }
    for (const [j, t] of p.tasks.entries()) {
      if (scope?.task && scope.task !== t.id) continue;
      const task = part + " · Task " + (j + 1);
      if (!scope?.question) {
        fields.push({
          label: task + " · Hướng dẫn",
          value: t.instructions,
          set: (v) => {
            t.instructions = v;
            t.needsReview ||= review;
          },
        });
        const cells = t.body.split(/(\[\[[a-f0-9-]{36}\]\]|\||\n)/gi);
        cells.forEach((s, k) => {
          if (k % 2 === 0 && s.trim())
            fields.push({
              label: task + " · nội dung " + (k / 2 + 1),
              value: s,
              set: (v) => {
                if (/[|\r\n]|\[\[|\]\]/.test(v))
                  throw Error("AI đã thay đổi cấu trúc bảng.");
                cells[k] = v;
                t.body = cells.join("");
                t.needsReview ||= review;
              },
            });
        });
        t.bank.forEach((c, k) =>
          fields.push({
            label: task + " · Bank " + (k + 1),
            value: c.text,
            set: (v) => {
              c.text = v;
              t.needsReview ||= review;
            },
          }),
        );
      }
      t.questions.forEach((q, k) => {
        if (scope?.question && scope.question !== q.id) return;
        const label = task + " · Câu " + (q.number ?? k + 1);
        fields.push({
          label,
          value: q.prompt,
          set: (v) => {
            q.prompt = v;
            q.needsReview ||= review;
          },
        });
        q.choices.forEach((c, n) =>
          fields.push({
            label: label + " · " + String.fromCharCode(n + 65),
            value: c.text,
            set: (v) => {
              c.text = v;
              q.needsReview ||= review;
            },
          }),
        );
      });
    }
  }
  return fields;
}
export function propose(
  doc: ExerciseDocument,
  scope: Selection | null,
  raw: unknown,
) {
  const copy = structuredClone(doc),
    fields = editable(copy, scope);
  const seen = new Set<number>();
  const diff = revisionOutput.parse(raw).changes.map(({ index, value }) => {
    const field = fields[index];
    if (!field || seen.has(index) || /<\/?[a-z][^>]*>/i.test(value))
      throw Error("Đề xuất vượt phạm vi chỉnh sửa.");
    seen.add(index);
    field.set(value);
    return { label: field.label, before: field.value, after: value };
  });
  return { diff, next: exerciseSchema.parse(copy) };
}
