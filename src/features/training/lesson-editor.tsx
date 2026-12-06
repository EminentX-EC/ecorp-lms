"use client";

import { useState, useTransition } from "react";
import { ChevronRight, Eye, Save } from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { RichContent } from "@/features/learning/embedded-media";
import { saveLessonContent, previewLessonContent } from "./lesson-actions";
import { RichEditor } from "./rich-editor";
import "../learning/persisted-lesson.css";
import "../learning/lesson-content.css";

export function LessonEditor({ version, number, courseTitle, title, initialHtml, initialRevision }: {
  version: string; number: number; courseTitle: string; title: string; initialHtml: string; initialRevision: number;
}) {
  const [html, setHtml] = useState(initialHtml);
  const [revision, setRevision] = useState(initialRevision);
  const [preview, setPreview] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function save() {
    setMessage("");
    setError("");
    start(async () => {
      try {
        const result = await saveLessonContent({ version, number, html, revision });
        if (result.error) setError(result.error);
        else if (typeof result.revision === "number") {
          setRevision(result.revision);
          setMessage("Đã lưu bài học.");
        }
      } catch { setError("Kết nối bị gián đoạn. Hãy thử lưu lại."); }
    });
  }

  return <div className="assignment-page assignment-player lesson-content-page">
    <div className="assignment-navigation">
      <nav className="assignment-breadcrumb" aria-label="Đường dẫn bài học">
        <PortalLink href="/admin/training/assignments">Đào tạo</PortalLink>
        <ChevronRight size={12} aria-hidden="true" />
        <PortalLink href={`/admin/training/assignments?course=${version}`}>{courseTitle}</PortalLink>
        <ChevronRight size={12} aria-hidden="true" />
        <h1 className="lesson-breadcrumb-title" aria-current="page">Lesson {number}: {title}</h1>
      </nav>
      <div className="assignment-controls lesson-editor-actions">
        <button type="button" className="portal-lesson-button" disabled={pending} onClick={() => {
          if (preview !== null) { setPreview(null); return; }
          start(async () => {
            try {
              const result = await previewLessonContent(html);
              if (result.error) setError(result.error);
              else setPreview(result.html ?? "");
            } catch { setError("Không thể mở bản xem trước."); }
          });
        }}><Eye size={15} /> {preview !== null ? "Về soạn bài" : "Xem trước"}</button>
        <button type="button" className="portal-lesson-button" disabled={pending} onClick={save}><Save size={15} /> Lưu bài học</button>
      </div>
    </div>
    {error && <p className="lesson-editor-message" role="alert">{error}</p>}
    {message && <p className="lesson-editor-message" role="status">{message}</p>}
    <div hidden={preview !== null}>
      <RichEditor initialHtml={initialHtml} label="Nội dung bài học" onChange={(next) => { setHtml(next); setMessage(""); }} />
    </div>
    {preview !== null && <article className="lesson-editor-card lesson-reading">
      {preview ? <RichContent html={preview} /> : <p>Chưa có nội dung bài học.</p>}
    </article>}
  </div>;
}
