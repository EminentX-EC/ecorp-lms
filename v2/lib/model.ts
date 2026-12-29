import { normalizeTaskTitle } from "./task-heading";
import { z } from "zod";
import { databaseId } from "./identifiers";

export const exerciseScope = z.object({
  version: databaseId,
  number: z.number().int().min(1).max(200),
});
export type ExerciseScope = z.infer<typeof exerciseScope>;

import formats from "./types.json";
export { formats };
export const kinds = {
  order: "Sắp xếp",
  speaking: "Ghi âm",
  single: "Trắc nghiệm · một đáp án",
  multiple: "Trắc nghiệm · nhiều đáp án",
  match: "Nối cột",
  gap: "Điền ô trống",
  bank: "Kéo thả từ cho sẵn",
  writing: "Tự luận",
} as const;

const item = z.object({ id: databaseId, text: z.string().max(500) });
const questionSchema = z.object({
  id: databaseId,
  kind: z.enum([
    "single",
    "multiple",
    "match",
    "gap",
    "bank",
    "writing",
    "order",
    "speaking",
  ]),
  grading: z.enum(["ai", "self", "manual", "rubric", "word_count"]).optional(),
  number: z.number().int().positive().max(9999).optional(),
  prompt: z.string().max(6000),
  points: z.number().min(0.01).max(100),
  choices: z.array(item).max(30),
  correct: z.array(databaseId).max(30),
  accepted: z.array(z.string().max(400)).max(30),
  minWords: z.number().int().min(0).max(5000),
  maxWords: z.number().int().min(0).max(5000),
  fields: z.array(z.string().max(300)).max(12),
  location: z
    .object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) })
    .optional(),
  needsReview: z.string().max(500).optional(),
});
const taskSchema = z.object({
  format: z
    .enum(
      Object.keys(formats) as [
        keyof typeof formats,
        ...(keyof typeof formats)[],
      ],
    )
    .optional(),
  implicit: z.boolean().optional(),
  multipleMatches: z.boolean().optional(),
  id: databaseId,
  title: z.string().max(180),
  instructions: z.string().max(6000),
  layout: z.enum(["list", "passage", "table", "form", "diagram"]),
  body: z.string().max(30000),
  image: z.string().max(2000),
  bank: z.array(item).max(80),
  reuse: z.boolean(),
  questions: z.array(questionSchema).max(120),
  needsReview: z.string().max(500).optional(),
}).transform(task => ({
  ...task,
  title: normalizeTaskTitle(task.title, task.questions.length),
}));
const partSchema = z.object({
  id: databaseId,
  title: z.string().max(180),
  html: z.string().max(100000),
  tasks: z.array(taskSchema).max(30),
});
export const exerciseSchema = z
  .object({
    parts: z.array(partSchema).max(16),
  })
  .superRefine(({ parts }, ctx) => {
    const seen = new Set<string>();
    const add = (id: string) => {
      if (seen.has(id))
        ctx.addIssue({ code: "custom", message: "Mã nội dung bị trùng." });
      seen.add(id);
    };
    let total = 0;
    for (const part of parts) {
      add(part.id);
      for (const task of part.tasks) {
        add(task.id);
        task.bank.forEach(({ id }) => add(id));
        total += task.questions.length;
        for (const question of task.questions) {
          add(question.id);
          question.choices.forEach(({ id }) => add(id));
        }
      }
    }
    if (total > 250)
      ctx.addIssue({
        code: "custom",
        message: "Tối đa 250 câu trong một bài.",
      });
  });

export type ExerciseDocument = z.infer<typeof exerciseSchema>;
export type Part = z.infer<typeof partSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Question = z.infer<typeof questionSchema>;
export type Kind = Question["kind"];
export type Choice = z.infer<typeof item>;

export function newChoice(text = ""): Choice {
  return { id: crypto.randomUUID(), text };
}
export function newQuestion(kind: Kind = "single"): Question {
  return {
    id: crypto.randomUUID(),
    kind,
    prompt: "",
    points: 1,
    correct: [],
    accepted: [],
    choices:
      kind === "single" || kind === "multiple"
        ? [newChoice(), newChoice()]
        : [],
    minWords: 0,
    maxWords: 0,
    fields: [],
  };
}
export function newTask(): Task {
  return {
    id: crypto.randomUUID(),
    title: "",
    instructions: "",
    layout: "list",
    body: "",
    image: "",
    bank: [],
    reuse: false,
    questions: [],
  };
}
export function newPart(): Part {
  return { id: crypto.randomUUID(), title: "", html: "", tasks: [] };
}

const wordPattern = /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu;
export function countWords(value: string) {
  return value.match(wordPattern)?.length ?? 0;
}
// Only for minimum-length writing tasks. Keep gap-fill word limits unchanged.
export function writingWordCount(value: string) {
  const words = value.normalize("NFC").match(wordPattern) ?? [];
  // A typo or an emphatic spelling alone is not evidence of padding.
  const normalized = words.map(normalizeAnswer);
  const suspicious = normalized.map((word, i) => {
    if (/(\p{L})\1{2,}/u.test(word) || /^([a-z]{2,6})\1{3,}$/.test(word))
      return true;
    // Keep numbers, proper names and initialisms out of the keyboard-mash check.
    if (!/^[a-z]{4,}$/.test(words[i])) return false;
    return /^(?:[bcdfghjklmnpqrstvwxz]{5,}|(?:qwer|asdf|zxcv|hjkl)[a-z]*)$/.test(word);
  });
  const valid = suspicious.filter(Boolean).length >= 3
    ? normalized.filter((_, i) => !suspicious[i])
    : normalized;
  let total = 0;
  for (let i = 0; i < valid.length;) {
    let advance = 1, credit = 1;
    // Reserve duplicate-block detection for sustained copy/paste, not ordinary emphasis.
    for (let size = 1; size <= 12 && i + 5 * size <= valid.length; size++) {
      let end = i + size;
      while (end < valid.length && valid[end] === valid[end - size]) end++;
      const repeats = Math.floor((end - i) / size);
      if (repeats >= 5) {
        advance = repeats * size;
        credit = size;
        break;
      }
    }
    total += credit;
    i += advance;
  }
  return total;
}
export function normalizeAnswer(value: string) {
  return value
    .normalize("NFC")
    .replaceAll("’", "'")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("en");
}
export const slotPattern = /\[\[([0-9a-f-]{36})\]\]/gi;
export function slotIds(body: string) {
  return [...body.matchAll(slotPattern)].map((match) => match[1]);
}
export type Answer = string | string[];

export function checkAnswer(
  _task: Task,
  question: Question,
  answer: Answer | undefined,
): boolean | null {
  if (question.kind === "writing" && question.grading === "word_count") {
    const text = Array.isArray(answer) ? answer.join(" ") : answer ?? "";
    return question.minWords > 0 && writingWordCount(text) >= question.minWords;
  }
  if (question.kind === "writing" || question.kind === "speaking") return null;
  if (question.kind === "order")
    return (
      Array.isArray(answer) &&
      answer.length === question.choices.length &&
      answer.every((id, i) => id === question.correct[i])
    );
  if (typeof answer === "string" && question.kind === "gap")
    return (
      Boolean(answer.trim()) &&
      (!question.maxWords || countWords(answer) <= question.maxWords) &&
      question.accepted.some(
        (value) => normalizeAnswer(value) === normalizeAnswer(answer),
      )
    );
  if (
    answer === undefined ||
    question.kind === "gap" ||
    !question.correct.length
  )
    return false;
  const values = new Set(Array.isArray(answer) ? answer : [answer]);
  return (
    values.size === question.correct.length &&
    question.correct.every((id) => values.has(id)) &&
    (question.kind !== "bank" || values.size === 1)
  );
}

export type Issue = {
  confirmable?: boolean;
  part: string;
  task?: string;
  question?: string;
  kind: "answer" | "review";
  message: string;
};
export function validateDraft(document: ExerciseDocument): Issue[] {
  const issues: Issue[] = [];
  for (const part of document.parts) {
    if (!part.title.trim() || !part.tasks.length)
      issues.push({
        part: part.id,
        kind: "review",
        message: "Bổ sung tên Part và ít nhất một Task.",
      });
    const listening = part.tasks.find(t => /\blisten(?:ing)?\b/i.test([part.title,t.title,t.instructions].join(" ")));
    if (listening && !/data-(?:mp3|drive-audio|exercise-audio|youtube-video|drive-video)=/.test(part.html)) {
      const track = listening.instructions.match(/\bL\d+_R\d+\b/i)?.[0];
      issues.push({part:part.id, task:listening.id, kind:"review", message: "Thiếu audio" + (track ? " " + track : "") + ". Gắn bản ghi vào Part."});
    }
    const numbers = new Set<number>();
    for (const task of part.tasks) {
      const add = (kind: Issue["kind"], message: string, question?: string) =>
        issues.push({ part: part.id, task: task.id, question, kind, message });
      if (
        task.format &&
        (task.questions.some((q) => q.kind !== formats[task.format!][0]) ||
          task.layout !== formats[task.format][1])
      )
        add("review", "Dạng Word và cấu hình câu hỏi không khớp.");
      if (/\{\{\d+\}\}/.test(task.body))
        add("review", "Có ô chưa gắn với câu hỏi.");
      if (!task.questions.length) add("review", "Task chưa có câu hỏi.");
      if (task.needsReview)
        issues.push({
          part: part.id,
          task: task.id,
          kind: "review",
          message: task.needsReview,
          confirmable: true,
        });
      const range = task.title.match(
        /Questions?\s+(\d+)(?:\s*[-–—]\s*(\d+))?/i,
      );
      if (
        task.format &&
        range &&
        (task.questions.length !==
          Number(range[2] ?? range[1]) - Number(range[1]) + 1 ||
          task.questions.some((q, i) => q.number !== Number(range[1]) + i))
      )
        add("review", "Số câu không khớp tiêu đề Task.");
      const slots = slotIds(task.body);
      if (
        ["passage", "form", "table"].includes(task.layout) &&
        (new Set(slots).size !== slots.length ||
          slots.some(
            (id) =>
              !task.questions.some(
                (q) =>
                  q.id === id && ["gap", "bank", "single"].includes(q.kind),
              ),
          ))
      )
        add(
          "review",
          "Có ô trống lặp, không còn câu liên kết hoặc sai kiểu trả lời.",
        );
      if (task.layout === "diagram" && !safeImage(task.image))
        add("review", "Chưa có ảnh sơ đồ hợp lệ.");
      const assigned = new Set<string>();
      for (const q of task.questions) {
        if (q.number) {
          if (numbers.has(q.number))
            add("review", "Trùng số câu trong Part.", q.id);
          numbers.add(q.number);
        }
        if (
          q.kind === "order" &&
          (q.choices.length < 2 ||
            q.choices.some(
              (c) => !c.text.trim() || !q.correct.includes(c.id),
            ) ||
            q.correct.length !== q.choices.length)
        )
          add("answer", "Chọn đủ các mục theo thứ tự đúng.", q.id);
        if (q.needsReview)
          issues.push({
            part: part.id,
            task: task.id,
            question: q.id,
            kind: "review",
            message: q.needsReview,
            confirmable: true,
          });
        if (["single", "multiple"].includes(q.kind)) {
          if (q.choices.length < 2 || q.choices.some((c) => !c.text.trim()))
            add("review", "Cần ít nhất hai lựa chọn có nội dung.", q.id);
          if (
            !q.correct.length ||
            (q.kind === "single" && q.correct.length !== 1) ||
            q.correct.some(
              (id) => !q.choices.some((c) => c.id === id && c.text.trim()),
            )
          )
            add("answer", "Chọn đáp án đúng trong danh sách.", q.id);
        }
        if (q.kind === "gap" && !q.accepted.some((value) => value.trim()))
          add("answer", "Điền ít nhất một đáp án được chấp nhận.", q.id);
        if (
          q.kind === "gap" &&
          q.maxWords &&
          q.accepted.some((answer) => countWords(answer) > q.maxWords)
        )
          add("review", "Có đáp án vượt số từ tối đa.", q.id);
        if (q.kind === "bank" || q.kind === "match") {
          if (
            !q.correct.length ||
            (q.kind === "bank" && q.correct.length !== 1) ||
            new Set(q.correct).size !== q.correct.length ||
            q.correct.some(id => !task.bank.some(c => c.id === id && c.text.trim()))
          ) {
            add("answer", "Chọn đáp án từ danh sách dùng chung.", q.id);
          } else {
            if (!task.reuse && q.correct.some(id => assigned.has(id)))
              add("review", "Đáp án này đã được dùng trong Task.", q.id);
            q.correct.forEach(id => assigned.add(id));
          }
        }
        if (q.grading === "word_count" && (q.kind !== "writing" || !q.minWords))
          add("review", "Cần đặt số từ tối thiểu cho bài viết.", q.id);
        if (
          ["passage", "form", "table"].includes(task.layout) &&
          (q.kind === "gap" || q.kind === "bank") &&
          !slots.includes(q.id)
        )
          add("review", "Chưa đặt vị trí ô trống cho câu này.", q.id);
        if (
          task.layout === "diagram" &&
          (q.kind === "gap" || q.kind === "bank") &&
          !q.location
        )
          add("review", "Chưa đặt vị trí trên sơ đồ.", q.id);
        const sharedPrompt =
          (q.kind === "single" || q.kind === "multiple") &&
          task.instructions.trim();
        if (
          !q.prompt.trim() &&
          !slots.includes(q.id) &&
          !q.location &&
          !sharedPrompt
        )
          add("review", "Chưa có nội dung câu hỏi hoặc hướng dẫn chung.", q.id);
      }
    }
  }
  return issues;
}

export function safeImage(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
