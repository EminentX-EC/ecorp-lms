"use client";
import { ContentLoader } from "@/components/loading";
import { useState, useRef, type ReactNode } from "react";
export function SubmissionReview({
  name,
  pending,
  load,
}: {
  name: string;
  pending: number;
  load: () => Promise<ReactNode>;
}) {
  const [content, setContent] = useState<ReactNode>(null);
  const [error, setError] = useState(false);
  const loading = useRef(false);
  async function read() {
    if (loading.current || content) return;
    loading.current = true;
    setError(false);
    try {
      setContent(await load());
    } catch {
      setError(true);
    } finally {
      loading.current = false;
    }
  }
  return (
    <details
      className="teacher-work-panel"
      onToggle={(event) => {
        if (event.currentTarget.open) void read();
      }}
    >
      <summary>
        {name} · {pending} câu chờ chấm
      </summary>
      {content ??
        (error ? (
          <div>
            <p role="alert">Không thể tải bài nộp.</p>
            <button type="button" onClick={() => void read()}>
              Thử lại
            </button>
          </div>
        ) : (
          <ContentLoader label="Đang tải bài nộp" compact />
        ))}
    </details>
  );
}
