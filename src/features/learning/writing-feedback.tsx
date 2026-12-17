"use client";

import { useQuery } from "@tanstack/react-query";

type Feedback = {
  summary: string;
  suggestions: {
    kind: "grammar" | "vocabulary";
    original: string;
    revision: string;
    explanation: string;
  }[];
};

export function WritingFeedback({ submissionId, questionId }: {
  submissionId: string;
  questionId: string;
}) {
  const feedback = useQuery<Feedback>({
    queryKey: ["writing-feedback", submissionId, questionId],
    enabled: false,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      const params = new URLSearchParams({ submission: submissionId, question: questionId });
      const { teacherRequest } = await import("@v2/session");
      const response = await teacherRequest("/.netlify/functions/writing-feedback?" + params, "");
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Chưa lấy được nhận xét Writing.");
      return data;
    },
  });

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
      ) : (
        <>
          <p>AI góp ý về ngữ pháp và cách dùng từ dựa trên đoạn viết đã nộp.</p>
          <button className="exercise-secondary" type="button" disabled={feedback.isFetching}
            onClick={() => void feedback.refetch({ cancelRefetch: false })}>
            {feedback.isFetching ? "Đang lấy nhận xét…" : feedback.error ? "Thử lại" : "Nhận xét bằng AI"}
          </button>
          {feedback.error && <p role="alert">{feedback.error.message}</p>}
        </>
      )}
    </section>
  );
}
