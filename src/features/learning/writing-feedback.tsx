"use client";

import { queryOptions, type UseQueryResult } from "@tanstack/react-query";

import { writingFeedbackSchema, type WritingFeedbackResult } from "../../../v2/lib/writing-feedback";

const topicLabels = {
  on_topic: "Đúng chủ đề",
  partly_on_topic: "Đúng chủ đề một phần",
  off_topic: "Lạc đề",
  unclear: "Chưa đủ căn cứ để đánh giá",
};

export function writingFeedbackQuery(submissionId: string, questionId: string) {
  return queryOptions({
    queryKey: ["writing-feedback-v2", submissionId, questionId],
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    retry: false,
    queryFn: async (): Promise<WritingFeedbackResult> => {
      const params = new URLSearchParams({ submission: submissionId, question: questionId });
      const { teacherRequest } = await import("@v2/session");
      const response = await teacherRequest("/.netlify/functions/writing-feedback?" + params, "");
      const data = await response.json();
      if (!response.ok) throw Error(data.error || "Chưa lấy được nhận xét Writing.");
      const parsed = writingFeedbackSchema.safeParse(data);
      if (!parsed.success) throw Error("Chưa lấy được nhận xét Writing. Vui lòng thử lại.");
      return parsed.data;
    },
  });
}

export function WritingFeedback({ feedback }: { feedback: UseQueryResult<WritingFeedbackResult> }) {
  return (
    <section className="worksheet-writing-feedback" aria-label="Nhận xét Writing">
      <strong>AI nhận xét</strong>
      {feedback.data ? (
        <>
          <strong>1. Ngữ pháp</strong>
          <p>Câu đơn: <b>{feedback.data.simpleSentences}</b> · Câu phức: <b>{feedback.data.complexSentences}</b></p>
          {feedback.data.grammarErrors.length > 0 ? <ul>
            {feedback.data.grammarErrors.map(({ name, original, revision, explanation }, index) => (
              <li key={index}>
                <strong>{name}</strong>
                <p>Câu gốc · <q lang="en">{original}</q></p>
                <p>Gợi ý · <span lang="en">{revision}</span></p>
                <p>{explanation}</p>
              </li>
            ))}
          </ul> : <p>AI chưa xác định được lỗi ngữ pháp rõ ràng.</p>}
          <strong>2. Tính liên kết và mạch lạc</strong>
          <p><b>{topicLabels[feedback.data.topic]}</b> · {feedback.data.topicExplanation}</p>
        </>
      ) : feedback.isFetching || !feedback.error ? (
        <p role="status">Đang tạo nhận xét…</p>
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
