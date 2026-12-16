"use client";
import { useState, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PortalLink } from "@/features/portal/portal-link";
import {
  BookOpen,
  ExternalLink,
  ClipboardList,
  Plus,
  Pencil,
  X,
  Trash2,
  Video,
} from "lucide-react";
import { createCourses, deleteLessons } from "./actions";
import {
  createCoursesSchema,
  plannedVlogs,
  coursePayload,
  type TrainingCatalog,
  type CourseDraft,
} from "./model";
import { RenameDialog, type RenameTarget } from "./rename-dialog";
import { LessonCreateDialog } from "./lesson-create-dialog";
import { CourseDeleteDialog } from "./course-delete-dialog";
import { CourseOrderDialog } from "./course-order-dialog";
import "./training.css";
const empty = (): CourseDraft => ({
  name: "",
  total: 25,
  interval: 0,
  maximum: 0,
  policy: "standard-v1",
});
export function TrainingWorkspace({ catalog, initialCourse, isAdmin }: { isAdmin: boolean; catalog: TrainingCatalog; initialCourse?: string }) {
  const initialPath = catalog.courses.find((course) => course.version === initialCourse)?.path;
  const [path, setPath] = useState(
    initialPath ?? catalog.paths.find((p) => p.id === "ielts")?.id ??
      catalog.paths[0]?.id ??
      "",
  );
  const [rename, setRename] = useState<RenameTarget | null>(null);
  const [selected, setSelected] = useState(initialCourse ?? "");
  const [drafts, setDrafts] = useState([empty()]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  const batch = useRef("");
  const deletionDialog = useRef<HTMLDialogElement>(null);
  const [selection, setSelection] = useState<{
    version: string;
    numbers: number[];
  }>({ version: "", numbers: [] });
  const [deletion, setDeletion] = useState<{
    version: string;
    lessons: { number: number; title: string }[];
  } | null>(null);
  const router = useRouter();
  const courses = catalog.courses.filter((c) => c.path === path);
  const course = courses.find((c) => c.version === selected) ?? courses[0];
  const checked =
    selection.version === course?.version
      ? selection.numbers.filter((n) =>
          course.lessons.some((l) => l.number === n),
        )
      : [];
  function confirmDelete(numbers: number[]) {
    if (!course || !numbers.length) return;
    setError("");
    setDeletion({
      version: course.version,
      lessons: course.lessons.filter((l) => numbers.includes(l.number)),
    });
    deletionDialog.current?.showModal();
  }
  function remove() {
    if (!deletion) return;
    start(async () => {
      try {
        const result = await deleteLessons({
          version: deletion.version,
          numbers: deletion.lessons.map((l) => l.number),
        });
        if (result.error) {
          setError(result.error);
          return;
        }
        deletionDialog.current?.close();
        setSelection({ version: "", numbers: [] });
        setMessage(`Đã xóa ${deletion.lessons.length} Lesson.`);
        router.refresh();
      } catch {
        setError("Kết nối bị gián đoạn. Vui lòng thử lại.");
      }
    });
  }
  function open() {
    batch.current = crypto.randomUUID();
    setDrafts([empty()]);
    setError("");
    dialog.current?.showModal();
  }
  function update<K extends keyof CourseDraft>(i: number, key: K, value: CourseDraft[K]) {
    setError("");
    batch.current = crypto.randomUUID();
    setDrafts((rows) =>
      rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)),
    );
  }
  function submit() {
    const input = {
      id: batch.current,
      path,
      courses: drafts.map(coursePayload),
    };
    const check = createCoursesSchema.safeParse(input);
    if (!check.success) {
      setError(check.error.issues[0].message);
      return;
    }
    start(async () => {
      try {
        const result = await createCourses(input);
        if (result.error) {
          setError(result.error);
          return;
        }
        dialog.current?.close();
        setMessage(`Đã tạo ${drafts.length} khóa học.`);
        router.refresh();
      } catch {
        setError("Kết nối bị gián đoạn. Bạn có thể thử lưu lại.");
      }
    });
  }
  return (
    <div className="profile-page training-page">
      <section className="teacher-card training-paths">
        <h1><BookOpen size={21} aria-hidden="true" />Đào tạo</h1>
        <div role="tablist" aria-label="Lộ trình">
          {catalog.paths.map((p) => (
            <button
              type="button"
              role="tab"
              key={p.id}
              data-track={p.id}
              aria-selected={path === p.id}
              onClick={() => {
                setPath(p.id);
                setSelected("");
                setSelection({ version: "", numbers: [] });
                setMessage("");
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <button type="button" className="training-add" onClick={open} disabled={!catalog.canCreate}>
          <Plus size={17} />
          Tạo khóa học
        </button>
      </section>
      {message && (
        <p role="status" className="training-success">
          {message}
        </p>
      )}
      <div className="training-layout">
        <aside className="teacher-card training-courses">
          <header>
            <h2>Khóa học</h2>
            {catalog.canCreate && courses.length > 0 && (
              <CourseOrderDialog courses={courses} onSave={() => {
                setSelected(course.version);
                setMessage("Đã lưu thứ tự khóa học.");
                router.refresh();
              }} />
            )}
          </header>
          <div className="training-course-options">
            {courses.map((c, index) => (
              <button
                type="button"
                key={c.version}
                aria-pressed={course?.version === c.version}
                onClick={() => {
                  setSelected(c.version);
                  setSelection({ version: "", numbers: [] });
                }}
              >
                <span className="training-order">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{c.name}</span>
              </button>
            ))}
          </div>
          {!courses.length && <p className="live-empty">Chưa có khóa học.</p>}
        </aside>
        <section className="teacher-card training-lessons">
          {course ? (
            <>
              <header>
                <div className="training-summary">
                  <div className="training-course-title">
                    <h2>{course.name}</h2>
                    {course.canEdit && (
                      <button type="button" className="training-pencil" title="Đổi tên khóa học"
                        aria-label="Đổi tên khóa học"
                        onClick={() => setRename({version:course.version, number:0, title:course.name})}>
                        <Pencil size={15} />
                      </button>
                    )}
                  </div>
                  <p>
                    {course.lessons.length} buổi ·{" "}
                    {course.lessons.filter((l) => !l.vlog).length} buổi học ·{" "}
                    {course.lessons.filter((l) => l.vlog).length} Vlog
                  </p>
                </div>
                {course.canDelete && course.lessons.length > 0 && (
                  <div className="training-bulk-actions">
                    <label>
                      <input
                        type="checkbox"
                        checked={checked.length === course.lessons.length}
                        ref={(node) => {
                          if (node)
                            node.indeterminate =
                              checked.length > 0 &&
                              checked.length < course.lessons.length;
                        }}
                        onChange={(e) =>
                          setSelection({
                            version: course.version,
                            numbers: e.target.checked
                              ? course.lessons.map((l) => l.number)
                              : [],
                          })
                        }
                      />
                      Chọn tất cả
                    </label>
                    {checked.length > 0 && (
                      <button
                        type="button"
                        className="training-delete"
                        disabled={pending}
                        onClick={() => confirmDelete(checked)}
                      >
                        <Trash2 size={15} />
                        Xóa đã chọn ({checked.length})
                      </button>
                    )}
                  </div>
                )}
                {course.canWrite && (
                  <LessonCreateDialog
                    key={`create-${course.version}`}
                    course={course}
                    onCreated={(number) => {
                      setMessage(`Đã tạo Lesson ${number} trong ${course.name}.`);
                      setSelection({ version: "", numbers: [] });
                      router.refresh();
                    }}
                  />
                )}
                {isAdmin && course.canDelete && (
                  <CourseDeleteDialog
                    key={course.version}
                    course={course}
                    onDeleted={() => {
                      setMessage(`Đã xóa khóa học ${course.name}.`);
                      setSelected(courses.find(c => c.version !== course.version)?.version ?? "");
                      setSelection({ version: "", numbers: [] });
                      router.refresh();
                    }}
                  />
                )}
              </header>
              <div className="training-lesson-list">
                {course.lessons.map((l) => (
                  <article className="training-lesson" key={l.number}>
                    <div className="training-lesson-heading">
                      <input
                        type="checkbox"
                        disabled={!course.canDelete}
                        aria-label={`Chọn Lesson ${l.number}`}
                        checked={checked.includes(l.number)}
                        onChange={(e) =>
                          setSelection({
                            version: course.version,
                            numbers: e.target.checked
                              ? [...checked, l.number]
                              : checked.filter((n) => n !== l.number),
                          })
                        }
                      />
                      <h3>
                        <span>{String(l.number).padStart(2, "0")}</span>
                        <span className="training-lesson-title">{l.title}</span>
                      </h3>
                      <div className="training-lesson-tools">
                        {l.vlog && (
                          <span>
                            <Video size={14} aria-hidden="true" />
                            Vlog
                          </span>
                        )}
                        {course.canWrite && (
                          <button type="button" className="training-pencil" title="Sửa Lesson"
                            aria-label={`Sửa Lesson ${l.number}`}
                            onClick={() => setRename({version:course.version, number:l.number, title:l.title, vlog:l.vlog})}>
                            <Pencil size={16} />
                          </button>
                        )}
                        {(course.canWrite || course.canWriteExercise) && (
                          <a
                            className="training-preview-link"
                            target="_blank"
                            rel="noopener noreferrer"
                            href={`/admin/training/assignments?course=${course.version}&preview=${l.number}${course.canWrite ? "" : "&exercise=1"}`}
                            title="Xem như học viên"
                            aria-label={`Xem như học viên · Lesson ${l.number}: ${l.title} (mở tab mới)`}
                          >
                            <ExternalLink size={16} aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          className="training-delete training-delete-lesson"
                          title="Xóa Lesson"
                          aria-label={`Xóa Lesson ${l.number}`}
                          disabled={pending || !course.canDelete}
                          onClick={() => confirmDelete([l.number])}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                    <div className="training-lesson-content">
                      {course.canWrite ? (
                        <PortalLink
                          className="training-content-button"
                          href={`/admin/training/lessons/${course.version}/${l.number}`}
                          aria-label={`Biên soạn bài học Lesson ${l.number}`}
                        ><BookOpen size={18} /><strong>Bài học</strong></PortalLink>
                      ) : (
                        <button type="button" className="training-content-button" disabled aria-label="Biên soạn bài học">
                          <BookOpen size={18} /><strong>Bài học</strong>
                        </button>
                      )}
                      {course.canWriteExercise ? (
                        <PortalLink
                          className="training-content-button"
                          href={`/admin/training/assignments/${course.version}/${l.number}`}
                          aria-label={`Biên soạn bài tập Lesson ${l.number}`}
                        >
                          <ClipboardList size={18} /><strong>Bài tập</strong>
                        </PortalLink>
                      ) : (
                        <button type="button" className="training-content-button" disabled>
                          <ClipboardList size={18} /><strong>Bài tập</strong>
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              {!course.lessons.length && (
                <p className="live-empty">Chưa có buổi học.</p>
              )}
            </>
          ) : (
            <div className="training-empty">
              <BookOpen />
              <p>Chọn hoặc tạo khóa học trong lộ trình.</p>
              <button type="button" className="training-add" onClick={open} disabled={!catalog.canCreate}>
                <Plus size={16} />
                Tạo khóa học
              </button>
            </div>
          )}
        </section>
      </div>
      {rename && (
        <RenameDialog target={rename} onClose={(saved) => {
          setRename(null);
          if (saved) {
            setMessage(rename.number ? `Đã cập nhật Lesson ${rename.number}.` : "Đã đổi tên khóa học.");
            router.refresh();
          }
        }} />
      )}
      <dialog
        ref={deletionDialog}
        className="training-dialog training-delete-dialog"
        aria-labelledby="training-delete-title"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <div className="care-dialog-header">
          <h2 id="training-delete-title">Xóa bài học</h2>
          <button
            type="button"
            aria-label="Đóng xác nhận"
            disabled={pending}
            onClick={() => deletionDialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            remove();
          }}
        >
          <p>
            Xóa {deletion?.lessons.length ?? 0} Lesson khỏi khóa học? Các lớp đã
            sử dụng vẫn giữ nguyên bài học và lịch sử.
          </p>
          <ul>
            {deletion?.lessons.map((l) => (
              <li key={l.number}>
                L{l.number} · {l.title}
              </li>
            ))}
          </ul>
          {error && (
            <p role="alert" className="training-error">
              {error}
            </p>
          )}
          <footer>
            <button
              type="button"
              disabled={pending}
              onClick={() => deletionDialog.current?.close()}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="training-delete-confirm"
              disabled={pending}
            >
              {pending
                ? "Đang xóa…"
                : `Xóa ${deletion?.lessons.length ?? 0} Lesson`}
            </button>
          </footer>
        </form>
      </dialog>
      <dialog
        ref={dialog}
        className="training-dialog"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <div className="care-dialog-header">
          <div>
            <h2>Tạo khóa học</h2>
            <p>{catalog.paths.find((p) => p.id === path)?.name}</p>
          </div>
          <button
            type="button"
            disabled={pending}
            aria-label="Đóng"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset disabled={pending}>
            <div className="training-drafts">
              {drafts.map((d, i) => {
                const vlogs = plannedVlogs(d);
                const manual = d.vlogs !== undefined;
                return (
                  <section className="training-draft" key={i}>
                    <header>
                      <h3>Khóa học {i + 1}</h3>
                      <button
                        type="button"
                        disabled={drafts.length === 1}
                        aria-label={`Xóa khóa học ${i + 1}`}
                        onClick={() => {
                          batch.current = crypto.randomUUID();
                          setDrafts((ds) => ds.filter((_, n) => n !== i));
                          setError("");
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </header>
                    <div className="training-fields">
                      <label>
                        Tên khóa học
                        <input
                          required
                          maxLength={120}
                          value={d.name}
                          onChange={(e) => update(i, "name", e.target.value)}
                        />
                      </label>
                      <label>
                        Tổng số buổi
                        <input
                          type="number"
                          required
                          min={1}
                          max={200}
                          value={d.total}
                          onChange={(e) =>
                            update(i, "total", Number(e.target.value))
                          }
                        />
                      </label>
                      {manual ? (
                        <div className="training-manual-vlogs">
                          <span>Chọn Vlog theo buổi</span>
                          <button type="button" onClick={() => update(i, "vlogs", undefined)}>
                            Quay lại lịch tự động
                          </button>
                        </div>
                      ) : (
                        <>
                          <label>
                            Cứ mấy buổi có 1 Vlog
                            <input
                              type="number"
                              required
                              min={0}
                              max={200}
                              value={d.interval}
                              onChange={(e) =>
                                update(i, "interval", Number(e.target.value))
                              }
                            />
                          </label>
                          <label>
                            Số Vlog tối đa
                            <input
                              type="number"
                              required
                              min={0}
                              max={
                                d.interval ? Math.floor(d.total / d.interval) : 0
                              }
                              disabled={!d.interval}
                              value={d.interval ? d.maximum : 0}
                              onChange={(e) =>
                                update(i, "maximum", Number(e.target.value))
                              }
                            />
                          </label>
                        </>
                      )}
                    </div>
                    <p className="training-plan">
                      <strong aria-live="polite">
                        {Math.max(0, d.total - vlogs.length)} buổi học · {vlogs.length} Vlog
                      </strong>
                      {" · "}Bấm vào từng buổi để chọn hoặc bỏ Vlog.
                    </p>
                    <div
                      className="training-plan-chips"
                      role="group"
                      aria-label={`Lịch dự kiến khóa học ${i + 1}`}
                    >
                      {Array.from(
                        { length: Math.max(0, Math.min(d.total, 200)) },
                        (_, n) => {
                          const number = n + 1;
                          const vlogIndex = vlogs.indexOf(number);
                          const active = vlogIndex >= 0;
                          return (
                            <button
                              type="button"
                              key={number}
                              aria-pressed={active}
                              aria-label={`Vlog buổi ${number}`}
                              title={active ? `Vlog ${vlogIndex + 1} · Bỏ Vlog` : "Chọn làm Vlog"}
                              onClick={() => update(i, "vlogs", active
                                ? vlogs.filter(v => v !== number)
                                : [...vlogs, number].sort((a, b) => a - b))}
                            >
                              L{number}
                              {active && <Video size={12} aria-hidden="true" />}
                            </button>
                          );
                        },
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
            <button
              type="button"
              className="training-add-row"
              disabled={drafts.length >= 20}
              onClick={() => {
                batch.current = crypto.randomUUID();
                setDrafts((ds) => [...ds, empty()]);
                setError("");
              }}
            >
              <Plus size={16} />
              Thêm khóa học
            </button>
          </fieldset>
          {error && (
            <p role="alert" className="training-error">
              {error}
            </p>
          )}
          <footer>
            <button
              type="button"
              disabled={pending}
              onClick={() => dialog.current?.close()}
            >
              Hủy
            </button>
            <button type="submit" className="training-add" disabled={pending}>
              {pending ? "Đang tạo…" : `Tạo khóa học (${drafts.length})`}
            </button>
          </footer>
        </form>
      </dialog>
    </div>
  );
}
