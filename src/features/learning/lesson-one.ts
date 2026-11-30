// Public question/source definitions only. Correct answers live in private.answer_keys.
import { globalWarming, writingTask } from "@/features/demo/lesson-two-source";
import {
  vocabulary,
  readingPairs,
  readingResponses,
  statements,
  extraReading,
  writingSections,
} from "@/features/demo/lesson-two-data";

export const lessonOneTemplateKey = "ielts-foundation-lesson-1-v1";
export type LessonAnswer = string | string[];
export type LessonAnswers = Record<string, LessonAnswer>;
export type PersistedQuestion = {
  id: string;
  ui_key: string | null;
  kind: string;
  options: unknown;
  position: number;
  prompt: string;
  max_points: number;
};
export const listeningPrompts = [
  "Tour information · Tour type",
  "Tour information · The Queen Victoria ___",
  "Tour information · From 7 am to ___ pm",
  "Tour information · Closest stop: ___ metres",
  "Tour information · At the front of the ___",
  "Minimal ticket · Price ($)",
  "Minimal ticket · Valid for ___ hours",
  "___ ticket · $30, lasts all day",
  "Premium ticket · Price ($)",
  "Premium ticket · Includes free drinks, snacks and ___",
];
export const lessonOneQuestions = [
  ...vocabulary.map(([before, word, after, options], i) => ({
    ui_key: `read${i + 1}`,
    kind: "quiz",
    prompt: `${before}${word}${after}`,
    options: [...options],
    max_points: 1,
  })),
  ...readingPairs.map((p) => ({
    ui_key: p.id,
    kind: "quiz",
    prompt: p.text,
    options: readingResponses.map((r) => `${r.id}. ${r.text}`),
    max_points: 1,
  })),
  ...statements.map((prompt, i) => ({
    ui_key: `read${i + 10}`,
    kind: "quiz",
    prompt,
    options: ["Yes", "No", "Not Given"],
    max_points: 1,
  })),
  ...extraReading.map(({ prompt, options }, i) => ({
    ui_key: `read${i + 17}`,
    kind: "quiz",
    prompt,
    options,
    max_points: 1,
  })),
  ...listeningPrompts.map((prompt, i) => ({
    ui_key: `listen${i + 1}`,
    kind: "written",
    prompt,
    options: null,
    max_points: 1,
  })),
  {
    ui_key: "writing",
    kind: "written",
    prompt: writingTask,
    options: null,
    max_points: 10,
  },
].map((q, i) => ({ ...q, position: i + 1 }));
export const lessonOneContent = {
  parts: ["Reading Part 1", "Listening Part 1", "Writing Part 1"],
  reading: { title: "Global Warming", paragraphs: globalWarming },
  listening: {
    audio: "https://ielts-up.com/listening/l1.mp3",
    source: "https://ielts-up.com/listening/ielts-listening-sample-6.1.html",
    grading: "teacher",
  },
  writing: {
    prompt: writingTask,
    chart: "/images/lesson-two-food-chart.png",
    sections: writingSections,
  },
  total_questions: 31,
  max_points: 40,
};

export function encodeLessonAnswers(
  questions: PersistedQuestion[],
  answers: LessonAnswers,
) {
  const form = new FormData();
  for (const q of questions) {
    const key = q.ui_key;
    if (!key) throw new Error("Missing question mapping");
    let response: string;
    if (key === "writing") {
      const writing = Object.fromEntries(
        writingSections.map(({ id }) => [id, String(answers[id] ?? "").trim()]),
      );
      if (Object.values(writing).some((v) => !v))
        throw new Error("Hoàn thành đủ bốn đoạn Writing trước khi nộp.");
      response = JSON.stringify(writing);
    } else if (q.kind === "quiz") {
      const options = Array.isArray(q.options) ? q.options.map(String) : [];
      const value = answers[key];
      const index = options.findIndex((o) =>
        /^read[6-9]$/.test(key) ? o.startsWith(`${value}. `) : o === value,
      );
      if (index < 0) throw new Error("Vui lòng trả lời đủ câu hỏi.");
      response = String(index);
    } else {
      response = String(answers[key] ?? "").trim();
      if (!response) throw new Error("Vui lòng trả lời đủ câu hỏi.");
    }
    form.set(`q-${q.id}`, response);
  }
  return form;
}
export function decodeLessonAnswers(
  questions: PersistedQuestion[],
  rows: { question_id: string; response: string }[],
): LessonAnswers {
  const result: LessonAnswers = {};
  for (const q of questions) {
    const r = rows.find((r) => r.question_id === q.id);
    if (!r || !q.ui_key) continue;
    if (q.ui_key === "writing") {
      try {
        const value = JSON.parse(r.response);
        for (const { id } of writingSections)
          if (typeof value[id] === "string") result[id] = value[id];
      } catch {}
    } else if (q.kind === "quiz" && Array.isArray(q.options)) {
      const text = String(q.options[Number(r.response)] ?? "");
      result[q.ui_key] = /^read[6-9]$/.test(q.ui_key) ? text.charAt(0) : text;
    } else result[q.ui_key] = r.response;
  }
  return result;
}

export function formatGuidedWriting(response: string) {
  try {
    const value = JSON.parse(response);
    if (writingSections.every(({ id }) => typeof value[id] === "string"))
      return writingSections
        .map(({ id, title }) => title + "\n" + value[id])
        .join("\n\n");
  } catch {}
  return response;
}
