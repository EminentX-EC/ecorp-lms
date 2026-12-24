"use client";

import { queryOptions, type UseQueryResult } from "@tanstack/react-query";

type Feedback = {
  summary: string;
  suggestions: {
    kind: "grammar" | "vocabulary";
    original: string;
    revision: string;
    explanation: string;
  }[];
};

export function writingFeedbackQuery(submissionId: string, questionId: string) {
  return queryOptions({
    queryKey: ["writing-feedback", submissionId, questionId],
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<Feedback> => {
      const params = new URLSearchParams({ submission: submissionId, question: questionId });
      const { teacherRequest } = await import("@v2/session");
      const response = await teacherRequest("/.netlify/functions/writing-feedback?" + params, "");
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Chưa lấy được nhận xét Writing.");
      return data;
    },
  });
}

export function WritingFeedback({ feedback }: { feedback: UseQueryResult<Feedback> }) {
  return (
    <section className="worksheet-writing-feedback" aria-label="Nhận xét Writing">
      <strong>Nhận xét Writing</strong>
      {feedback.data ? (
        <>
          <p>{feedback.data.summary}</p>
          {feedback.data.suggestions.length > 0 && <ul>
            {feedback.data.suggestions.map(({ kind, original, revision, explanation }, index) => (
              <li key={index}>
                <strong>{kind === "grammar" ? "Ngữ pháp" : "Cách dùng từ"}</strong>
                <p>Câu gốc · <q lang="en">{original}</q></p>
                <p>Gợi ý · <span lang="en">{revision}</span></p>
                <p>{explanation}</p>
              </li>
            ))}
          </ul>}
        </>
      ) : feedback.isFetching || !feedback.error ? (
        <p role="status">Đang tạo nhận xét về ngữ pháp và cách dùng từ…</p>
      ) : (
        <>
          <p role="alert">{feedback.error.message}</p>
          <button className="exercise-secondary" type="button"
            onClick={() => void feedback.refetch({ cancelRefetch: false })}>
            Thử lại
          </button>
        </>
      )}
    </section>
  );
}
