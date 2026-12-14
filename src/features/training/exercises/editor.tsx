"use client";

import { useEffect, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, BookOpen, ChevronRight, ClipboardList, Eye, Plus, Save, Trash2, Upload } from "lucide-react";
import { PortalLink } from "@/features/portal/portal-link";
import { RichEditor } from "../rich-editor";
import { previewExerciseDraft, saveExerciseDraft } from "./actions";
import { ExercisePreview } from "./preview";
import { QuestionEditor, TaskEditor } from "./task-editor";
import { exerciseSchema, kinds, newPart, newQuestion, newTask, validateDraft, type ExerciseDocument, type ExerciseScope, type Kind } from "./model";
import "../../learning/persisted-lesson.css";
import "./editor.css";

function AiIcon() {
  return <svg width={16} height={16} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z" />
  </svg>;
}

type Selection = { part: string; task?: string; question?: string };
const first = (document: ExerciseDocument): Selection | null => document.parts[0] ? { part: document.parts[0].id } : null;

function move<T extends { id: string }>(items: T[], id: string | undefined, shift: number) {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0 || index + shift < 0 || index + shift >= items.length) return items;
  const result = [...items];
  [result[index], result[index + shift]] = [result[index + shift], result[index]];
  return result;
}

export function ExerciseEditor({ scope, courseTitle, title, initial, initialRevision, aiAvailable }: {
  scope: ExerciseScope; courseTitle: string; title: string; initial: ExerciseDocument; initialRevision: number; aiAvailable: boolean;
}) {
  const [draft, setDraft] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [revision, setRevision] = useState(initialRevision);
  const [selected, setSelected] = useState<Selection | null>(() => first(initial));
  const [tab, setTab] = useState<"manual" | "ai">("manual");
  const [preview, setPreview] = useState<ExerciseDocument | null>(null);
  const [pending, start] = useTransition();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [imported, setImported] = useState<ExerciseDocument | null>(null);
  const [images, setImages] = useState(0);
  const [reviewOnly, setReviewOnly] = useState(false);
  const [questionKind, setQuestionKind] = useState<Kind>("single");
  const dirty = draft !== saved;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const part = draft.parts.find((p) => p.id === selected?.part);
  const task = part?.tasks.find((t) => t.id === selected?.task);
  const question = task?.questions.find((q) => q.id === selected?.question);
  const issues = validateDraft(draft);
  const importedIssues = imported ? validateDraft(imported) : [];
  const visibleIssues = issues.filter((issue) => issue.part === part?.id &&
    (question ? issue.question === question.id : task ? issue.task === task.id && !issue.question : !issue.task));

  function edit(update: (doc: ExerciseDocument) => ExerciseDocument) {
    setMessage("");
    setDraft(update);
  }
  const editPart = (update: (p: NonNullable<typeof part>) => NonNullable<typeof part>) => edit((doc) => ({
    parts: doc.parts.map((item) => item.id === part?.id ? update(item) : item),
  }));
  const editTask = (update: (t: NonNullable<typeof task>) => NonNullable<typeof task>) =>
    editPart((p) => ({ ...p, tasks: p.tasks.map((item) => item.id === task?.id ? update(item) : item) }));

  function save() {
    setError("");
    setMessage("");
    start(async () => {
      try {
        const result = await saveExerciseDraft({ ...scope, revision, document: draft });
        if (result.error) setError(result.error);
        else if (typeof result.revision === "number") {
          setRevision(result.revision);
          setSaved(draft);
          setMessage("Đã lưu bản nháp.");
        }
      } catch { setError("Kết nối bị gián đoạn. Nội dung đang sửa vẫn ở đây."); }
    });
  }

  function openPreview() {
    setError("");
    if (preview) { setPreview(null); return; }
    start(async () => {
      try {
        const result = await previewExerciseDraft(draft);
        if (result.document) setPreview(result.document);
        else setError(result.error);
      } catch { setError("Không mở được bản xem trước."); }
    });
  }

  function addPart() {
    const next = newPart();
    edit((doc) => ({ parts: [...doc.parts, next] }));
    setSelected({ part: next.id });
  }
  function addTask() {
    if (!part) return;
    const next = newTask();
    editPart((p) => ({ ...p, tasks: [...p.tasks, next] }));
    setSelected({ part: part.id, task: next.id });
  }
  function addQuestion() {
    if (!part || !task) return;
    const next = newQuestion(questionKind);
    editTask((t) => ({ ...t, questions: [...t.questions, next] }));
    setSelected({ part: part.id, task: task.id, question: next.id });
  }
  function remove() {
    if (!part || !window.confirm(`Xóa ${question ? "câu hỏi" : task ? "Task và các câu bên trong" : "Part và các Task bên trong"} khỏi bản nháp?`)) return;
    if (task && question) {
      editTask((t) => ({ ...t, questions: t.questions.filter((q) => q.id !== question.id), body: t.body.replaceAll(`[[${question.id}]]`, "") }));
      setSelected({ part: part.id, task: task.id });
    } else if (task) {
      editPart((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== task.id) }));
      setSelected({ part: part.id });
    } else {
      const parts = draft.parts.filter((p) => p.id !== part.id);
      edit(() => ({ parts }));
      setSelected(first({ parts }));
    }
  }
  function reorder(direction: number) {
    if (!part) return;
    if (question) editTask((t) => ({ ...t, questions: move(t.questions, question.id, direction) }));
    else if (task) editPart((p) => ({ ...p, tasks: move(p.tasks, task.id, direction) }));
    else edit((doc) => ({ parts: move(doc.parts, part.id, direction) }));
  }

  async function analyze() {
    if (!file || loading) return;
    if (!/\.docx$/i.test(file.name) || file.size > 4 * 1024 * 1024) {
      setError("Chọn tệp Word .docx tối đa 4 MB."); return;
    }
    setError("");
    setLoading(true);
    setImported(null);
    setImages(0);
    try {
      const query = new URLSearchParams({ version: scope.version, number: String(scope.number) });
      const response = await (await import("@v2/session")).teacherRequest("/.netlify/functions/exercise-import?" + query,file);
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Chưa phân tích được tệp Word.");
      const parsed = exerciseSchema.safeParse(result.draft);
      if (!parsed.success) throw Error("Bản nháp AI có nội dung không hợp lệ.");
      setImported(parsed.data);
      setImages(typeof result.images === "number" ? result.images : 0);
    } catch (error) { setError(error instanceof Error ? error.message : "Chưa phân tích được tệp Word."); }
    finally { setLoading(false); }
  }

  function useImport(selection?: Selection) {
    if (!imported) return;
    const combined = { parts: [...draft.parts, ...imported.parts] };
    if (!exerciseSchema.safeParse(combined).success) {
      setError("Không thể thêm bản nháp vì vượt giới hạn bài tập.");
      return;
    }
    edit(() => combined);
    setSelected(selection ?? first(imported));
    setImported(null);
    setTab("manual");
  }

  function switchTab(next: "manual" | "ai") {
    setPreview(null); setTab(next); setError("");
  }
  const activeId = question?.id || task?.id || part?.id;
  const siblings = question ? task?.questions : task ? part?.tasks : draft.parts;
  const selectedIndex = siblings?.findIndex((item) => item.id === activeId) ?? -1;

  return <main className="assignment-page assignment-player lesson-content-page exercise-author">
    <div className="assignment-navigation">
      <nav className="assignment-breadcrumb" aria-label="Đường dẫn bài tập">
        <PortalLink href="/admin/training/assignments">Đào tạo</PortalLink><ChevronRight size={13} />
        <PortalLink href={`/admin/training/assignments?course=${scope.version}`}>{courseTitle}</PortalLink><ChevronRight size={13} />
        <span className="lesson-breadcrumb-title" aria-current="page">Lesson {scope.number}: {title}</span>
      </nav>
      <PortalLink className="exercise-secondary" href={`/admin/training/lessons/${scope.version}/${scope.number}`}>Bài học</PortalLink>
    </div>
    <div className="exercise-author-toolbar">
      <h1>Soạn bài tập</h1>
      <div className="exercise-mode" aria-label="Cách tạo bài tập">
        <button type="button" aria-pressed={tab === "manual"} onClick={() => switchTab("manual")}><ClipboardList size={16} /> Tạo thủ công</button>
        <button type="button" aria-pressed={tab === "ai"} onClick={() => switchTab("ai")}><AiIcon /> Tạo với AI</button>
      </div>
      <div className="exercise-inline-actions exercise-author-actions">
        <button type="button" className="exercise-secondary" disabled={pending} onClick={openPreview}><Eye size={16} />{preview ? "Quay lại soạn" : "Xem trước"}</button>
        <button type="button" className="exercise-primary" disabled={pending || !dirty} onClick={save}><Save size={16} /> Lưu bản nháp</button>
      </div>
    </div>
    {error && <p className="exercise-alert" role="alert">{error}</p>}
    {message && <p className="exercise-success" role="status">{message}</p>}
    {preview ? <ExercisePreview document={preview} /> : tab === "manual" ? <div className="exercise-author-grid">
      <aside className="exercise-card exercise-tree">
        <header><h2>Cấu trúc bài tập</h2><button type="button" className="exercise-secondary" disabled={draft.parts.length >= 16} onClick={addPart}><Plus size={16} /> Part</button></header>
        <ul>
          {draft.parts.map((p, i) => <li key={p.id}>
            <button type="button" className="exercise-tree-item" aria-current={activeId === p.id ? "true" : undefined}
              onClick={() => setSelected({ part: p.id })}><BookOpen size={15} /> {p.title || `Part ${i + 1}`}</button>
            {p.id === part?.id && <ul>
              {p.tasks.map((t, j) => <li key={t.id}>
                <button type="button" className="exercise-tree-item" aria-current={activeId === t.id ? "true" : undefined}
                  onClick={() => setSelected({ part: p.id, task: t.id })}>{t.title || `Task ${j + 1}`}</button>
                {t.id === task?.id && <ul>{t.questions.map((q, k) => <li key={q.id}>
                  <button type="button" className="exercise-tree-item" aria-current={activeId === q.id ? "true" : undefined}
                    onClick={() => setSelected({ part: p.id, task: t.id, question: q.id })}>Câu {k + 1}</button>
                </li>)}</ul>}
              </li>)}
            </ul>}
          </li>)}
        </ul>
        {draft.parts.length === 0 && <p>Bắt đầu bằng cách thêm Part.</p>}
      </aside>
      <section className="exercise-card exercise-main-editor">
        {part && <>
          <header><h2>{question ? `Chỉnh sửa câu ${selectedIndex + 1}` : task ? "Chỉnh sửa Task" : "Chỉnh sửa Part"}</h2>
            <div className="exercise-inline-actions">
              <button type="button" className="exercise-secondary exercise-icon" aria-label="Di chuyển lên" disabled={selectedIndex <= 0} onClick={() => reorder(-1)}><ArrowUp size={16} /></button>
              <button type="button" className="exercise-secondary exercise-icon" aria-label="Di chuyển xuống" disabled={selectedIndex >= (siblings?.length ?? 0) - 1} onClick={() => reorder(1)}><ArrowDown size={16} /></button>
              <button type="button" className="exercise-secondary exercise-icon" aria-label="Xóa mục đã chọn" onClick={remove}><Trash2 size={16} /></button>
            </div>
          </header>
          {question && task ? <QuestionEditor key={question.id} question={question} task={task} onChange={(updated) =>
            editTask((t) => ({ ...t, questions: t.questions.map((q) => q.id === question.id ? updated : q) }))} />
          : task ? <TaskEditor key={task.id} task={task} onChange={(updated) => editTask(() => updated)}
            onSelect={(id) => setSelected({ part: part.id, task: task.id, question: id })} />
          : <div className="exercise-fields">
            <label>Tiêu đề Part<input value={part.title} maxLength={180} onChange={(e) => editPart((p) => ({ ...p, title: e.target.value }))} /></label>
            <RichEditor key={part.id} initialHtml={part.html} label="Nội dung Part" scope={scope} onChange={(html) => editPart((p) => ({ ...p, html }))} />
            {part.tasks.length > 0 && <div className="exercise-question-list">
              {part.tasks.map((item, i) => <button type="button" key={item.id} onClick={() => setSelected({ part: part.id, task: item.id })}>{item.title || `Task ${i + 1}`}</button>)}
            </div>}
          </div>}
          {visibleIssues.length > 0 && <ul className="exercise-alert">{visibleIssues.map((issue, i) => <li key={i}>{issue.message}</li>)}</ul>}
          <div className="exercise-inline-actions exercise-add-actions">
            {task && <>
              <select aria-label="Dạng câu mới" value={questionKind} onChange={(e) => setQuestionKind(e.target.value as Kind)}>
                {Object.entries(kinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
              <button type="button" className="exercise-secondary" disabled={task.questions.length >= 120 || draft.parts.reduce((total, p) => total + p.tasks.reduce((count, t) => count + t.questions.length, 0), 0) >= 250} onClick={addQuestion}><Plus size={16} /> Thêm câu</button>
            </>}
            {!task && <button type="button" className="exercise-secondary" disabled={part.tasks.length >= 30} onClick={addTask}><Plus size={16} /> Thêm Task</button>}
          </div>
        </>}
        {!part && <div className="exercise-empty"><h2>Chưa có Part</h2><button type="button" className="exercise-primary" onClick={addPart}><Plus size={16} /> Thêm Part</button></div>}
      </section>
    </div> : <div className="exercise-author-grid exercise-ai-grid">
      <section className="exercise-card exercise-fields">
        <h2>Tải bài tập từ Word</h2>
        <label className="exercise-upload"><Upload size={24} /> Tệp Word của Lesson này
          <input type="file" accept=".docx" disabled={loading} onChange={(e) => { setFile(e.target.files?.[0] ?? null); setImported(null); setError(""); }} />
        </label>
        {!aiAvailable && <p className="exercise-alert">Máy chủ chưa cấu hình dịch vụ AI.</p>}
        <button className="exercise-primary" type="button" disabled={!file || !aiAvailable || loading} onClick={analyze}><AiIcon />{loading ? "Đang phân tích…" : "Phân tích bằng AI"}</button>
      </section>
      <section className="exercise-card exercise-ai-results">
        <header><h2>Bản nháp từ AI</h2>{imported && <label className="exercise-checkbox"><input type="checkbox" checked={reviewOnly} onChange={(e) => setReviewOnly(e.target.checked)} /> Chỉ hiện mục cần kiểm tra</label>}</header>
        {loading && <p role="status">Đang đọc nội dung Word…</p>}
        {!imported && !loading && <p>Bản nháp sẽ xuất hiện sau khi phân tích tệp Word.</p>}
        {imported && <>
          <p>{imported.parts.length} Part · {imported.parts.reduce((n, p) => n + p.tasks.length, 0)} Task · {imported.parts.flatMap((p) => p.tasks).reduce((n, t) => n + t.questions.length, 0)} câu</p>
          {importedIssues.length > 0 && <p className="exercise-alert">{importedIssues.length} mục cần kiểm tra.</p>}
          {images > 0 && <p className="exercise-alert">Tệp có {images} hình. Kiểm tra vị trí và chèn ảnh vào Part sau khi mở trình soạn thảo.</p>}
          {imported.parts.map((p, i) => (!reviewOnly || importedIssues.some((issue) => issue.part === p.id)) && (
            <details key={p.id} open>
              <summary>{p.title || `Part ${i + 1}`} · {p.tasks.length} Task</summary>
              {p.tasks.map((t, j) => {
                const found = importedIssues.filter((issue) => issue.task === t.id);
                if (reviewOnly && !found.length) return null;
                const types = [...new Set(t.questions.map((q) => kinds[q.kind]))].join(", ");
                return <div className="exercise-ai-row" key={t.id}>
                  <div><strong>{t.title || `Task ${j + 1}`}</strong><small>{types} · {t.questions.length} câu</small></div>
                  <span className={found.length ? "exercise-alert" : "exercise-success"}>
                    {found.some((issue) => issue.kind === "answer") ? "Thiếu đáp án" : found.length ? "Cần kiểm tra" : "Đã sẵn sàng"}
                  </span>
                  <button type="button" className="exercise-secondary" onClick={() => useImport({ part: p.id, task: t.id })}>Xem Task</button>
                </div>;
              })}
            </details>
          ))}
          <button type="button" className="exercise-primary" onClick={() => useImport()}>Thêm vào trình soạn thảo</button>
        </>}
      </section>
    </div>}
  </main>;
}
