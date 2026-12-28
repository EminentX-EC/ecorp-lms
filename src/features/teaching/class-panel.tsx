import "@/features/attendance/attendance.css";
import { ClassOverview } from "./class-overview";
import { Suspense, useState } from "react";
import { ClassReportView } from "@v2/Dashboard";
import { StudentImport } from "./student-import";
import { HomeworkReset } from "./homework-reset";
import { PortalLink } from "@/features/portal/portal-link";
import {
  CalendarDays,
  ClipboardList,
  Info,
  Users,
  Pencil,
  KeyRound,
} from "lucide-react";
import { CarePanel } from "./care-panel";
import { CareDialog } from "./care-dialog";
import { ClassTabLink } from "./class-tabs";
import { RosterTable } from "./roster-table";
import { AttendanceTable } from "./attendance-table";
import { ActionForm } from "@/components/action-form";
import { openAssignment } from "@/app/actions";
import { AssignmentUnlock } from "./assignment-unlock";
import { displayDate, displayScore } from "@/lib/data";
import type { TeacherClassData } from "./class-data";
import type { ClassTab } from "./class-tab-state";
export function ClassPanel({
  data,
  classId: id,
  tab,
  selectedCareEnrollment,
  careSessionId,
}: {
  data: TeacherClassData;
  classId: string;
  tab: ClassTab;
  selectedCareEnrollment?: string;
  careSessionId?: string;
}) {
  const [visibleName, setVisibleName] = useState("");
  const has = (cap: string) => data.permissions?.includes(cap) ?? false;
  if (tab === "overview")
    return (
      <>
        <Suspense fallback={null}>
          <ClassReportView detail={id} />
        </Suspense>
        <ClassOverview data={data} classId={id} />
      </>
    );
  if (tab === "care")
    return (
      <CarePanel
        data={data}
        classId={id}
        selected={selectedCareEnrollment}
        sessionId={careSessionId}
      />
    );
  const group = data.summaries.find((c) => c.id === id)!;
  const students = data.enrollments.filter((e) => e.class_id === id);
  const careStudents = students.map((e) => ({
    enrollmentId: e.id,
    name:
      data.students.find((s) => s.id === e.student_id)?.displayName ?? "Học viên",
  }));
  const sessions = data.sessions.filter((s) => s.class_id === id);
  const assignments = data.assignments.filter((a) => a.class_id === id);
  const experience = data.policies.find(
    (p) =>
      p.id === data.classes.find((c) => c.id === id)!.course_versions.policy_id,
  )?.experience;
  const scoreColumns = [
    "HW",
    ...(experience ? ["TB Experience"] : []),
    "Midterm",
    "Final",
    "Tổng kết",
  ];
  const lessonScores = new Map((data.submittedLessonScores ?? data.lessons).map(
    (lesson) => [`${lesson.enrollment_id}:${lesson.session_id}`, lesson.score] as const,
  ));
  const summaryScores = (eid: string) => {
    const published = data.published.find((p) => p.enrollment_id === eid),
      ass = data.assessments.find((a) => a.enrollment_id === eid);
    const ready = data.lessons.filter(
      (l) => l.enrollment_id === eid && l.score !== null,
    );
    const required = new Set(assignments.map((a) => a.session_id));
    const scored = ready.filter((l) => required.has(l.session_id));
    const avg =
      required.size > 0 && scored.length === required.size
        ? scored.reduce((sum, l) => sum + (l.score ?? 0), 0) / scored.length
        : null;
    const exps = [ass?.exp1, ass?.exp2, ass?.exp3, ass?.exp4];
    return [
      avg,
      ...(experience
        ? [
            exps.every((n) => n != null)
              ? exps.reduce<number>((a, n) => a + (n ?? 0), 0) / 4
              : null,
          ]
        : []),
      ass?.mid,
      ass?.final,
      published?.overall,
    ];
  };
  const assessmentCell = (
    value: number | null | undefined,
    column: string,
    name: string,
  ) => (
    <span className="teacher-assessment-cell">
      <span>{displayScore(value)}</span>
      <button
        type="button"
        className="teacher-assessment-entry"
        disabled
        aria-label={`Nhập điểm ${column} · ${name}`}
        title={`Nhập điểm ${column}`}
      >
        <Pencil size={12} aria-hidden="true" />
      </button>
    </span>
  );
  const ownCare = data.care.filter((c) => c.classId === id);
  return (
    <>
      <section
        className="teacher-card teacher-gradebook portal-table-card"
        data-tab={tab}
      >
        {tab !== "assignments" && (
          <div className="teacher-gradebook-heading portal-table-toolbar">
            <h3>
              {tab === "grades"
                ? "Bảng điểm lớp"
                : tab === "roster"
                  ? "Danh sách học viên"
                  : tab === "attendance"
                    ? "Chuyên cần"
                    : "Bài tập"}
            </h3>
            {tab === "grades" && <span>Điểm Lesson / 10</span>}
            {tab === "roster" && has("roster.manage") && (
              <StudentImport classId={id} />
            )}
          </div>
        )}
        {tab === "grades" ? (
          <>
            {visibleName && <p role="status" className="grade-name-full">
              {careStudents.find(s => s.enrollmentId === visibleName)?.name}
            </p>}
            <div className="teacher-grade-viewport">
              <div className="teacher-grade-grid" data-view="grades">
                <div className="teacher-grade-names">
                  <table className="portal-table" aria-label="Học viên cố định">
                    <thead>
                      <tr>
                        <th>Họ và tên</th>
                        <th>Nghỉ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((e) => (
                        <tr
                          key={e.id}
                          data-alert={ownCare.some((c) => c.id === e.id)}
                        >
                          <th scope="row">
                            <span className="care-student-name">
                              <button type="button" className="care-learner-label grade-name"
                                title={careStudents.find(s => s.enrollmentId === e.id)?.name}
                                aria-expanded={visibleName === e.id}
                                onBlur={() => setVisibleName("")}
                                onClick={() => setVisibleName(visibleName === e.id ? "" : e.id)}>
                                {careStudents.find(s => s.enrollmentId === e.id)?.name}
                              </button>
                              <CareDialog
                                disabled={!has("care.create")}
                                classId={id}
                                className={group.code}
                                students={careStudents}
                                selected={e.id}
                                iconOnly
                              />
                            </span>
                          </th>
                          <td
                            data-alert-cell={data.attendance.some(
                              (a) =>
                                a.enrollment_id === e.id &&
                                a.status === "absent",
                            )}
                          >
                            {data.attendance.filter(
                              (a) =>
                                a.enrollment_id === e.id &&
                                a.status === "absent",
                            ).length || "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div
                  className="teacher-grade-scroll"
                  role="region"
                  tabIndex={0}
                  aria-label="Điểm các Lesson; cuộn ngang"
                >
                  <table
                    className="portal-table"
                    style={{ width: Math.max(1, sessions.length) * 58 }}
                    aria-label="Điểm từng Lesson"
                  >
                    <thead>
                      <tr>
                        {sessions.map((s) => (
                          <th key={s.id}>
                            <span className="teacher-grade-lesson-label">
                              L{s.number}
                            </span>
                            <span className="teacher-grade-lesson-date">
                              {s.is_vlog
                                ? "Vlog"
                                : new Date(s.starts_at).toLocaleDateString(
                                    "vi-VN",
                                    {
                                      timeZone: "Asia/Ho_Chi_Minh",
                                      day: "2-digit",
                                      month: "2-digit",
                                    },
                                  )}
                            </span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((e) => (
                        <tr
                          key={e.id}
                          data-alert={ownCare.some((c) => c.id === e.id)}
                        >
                          {sessions.map((s) => (
                            <td
                              key={s.id}
                              data-alert-cell={data.lessonCompletions?.some(
                                (l) =>
                                  l.enrollment_id === e.id &&
                                  l.session_id === s.id &&
                                  l.value === 0,
                              )}
                            >
                              <HomeworkReset
                                eid={e.id}
                                sid={s.id}
                                name={
                                  data.students.find(
                                    (p) => p.id === e.student_id,
                                  )?.displayName ?? "Học viên"
                                }
                                lesson={`Lesson ${s.number} · ${s.title}`}
                                value={lessonScores.get(`${e.id}:${s.id}`) ?? null}
                                available={
                                  has("assignment.reset") &&
                                  assignments.some((a) => a.session_id === s.id)
                                }
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="teacher-grade-totals">
                  <table
                    className="portal-table"
                    style={{ width: scoreColumns.length * 76 }}
                    aria-label="Điểm tổng hợp cố định"
                  >
                    <thead>
                      <tr>
                        {scoreColumns.map((c) => (
                          <th key={c}>{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((e) => (
                        <tr
                          key={e.id}
                          data-alert={ownCare.some((c) => c.id === e.id)}
                        >
                          {summaryScores(e.id).map((v, i) => (
                            <td
                              key={i}
                              data-grade={
                                i === scoreColumns.length - 1
                                  ? "total"
                                  : undefined
                              }
                            >
                              {i === scoreColumns.length - 1 ? (
                                <span className="grade-total-pill">
                                  {displayScore(v)}
                                </span>
                              ) : ["Midterm", "Final"].includes(
                                  scoreColumns[i],
                                ) ? (
                                assessmentCell(
                                  v,
                                  scoreColumns[i],
                                  careStudents.find(
                                    (s) => s.enrollmentId === e.id,
                                  )?.name ?? "Học viên",
                                )
                              ) : (
                                displayScore(v)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <p className="grade-explainer"><span>↔ Cuộn ngang để xem các Lesson. </span>
              Điểm từng Lesson tính trên thang 10. HW là trung bình điểm tổng kết các Lesson có bài tập. Bài đúng dưới 50% số câu hoặc quá hạn chưa nộp được tính 0.
            </p>
            <details className="teacher-mobile-totals">
              <summary>Điểm tổng hợp</summary>
              {students.map((e) => (
                <div className="teacher-mobile-score" key={e.id}>
                  <strong>
                    {
                      data.students.find((s) => s.id === e.student_id)
                        ?.displayName
                    }
                  </strong>
                  <dl>
                    {summaryScores(e.id).map((v, i) => (
                      <div key={i}>
                        <dt>{scoreColumns[i]}</dt>
                        <dd>
                          {["Midterm", "Final"].includes(scoreColumns[i])
                            ? assessmentCell(
                                v,
                                scoreColumns[i],
                                careStudents.find(
                                  (s) => s.enrollmentId === e.id,
                                )?.name ?? "Học viên",
                              )
                            : displayScore(v)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </details>
          </>
        ) : tab === "attendance" ? (
          <AttendanceTable
            data={{ ...data, enrollments: students, sessions }}
          />
        ) : tab === "roster" ? (
          <>
            <RosterTable
              data={data}
              classId={id}
              canManage={has("roster.manage")}
            />
          </>
        ) : (
          <>
            <div className="teacher-assignment-container">
              <div className="teacher-assignment-grid">
                {sessions.map((session) => {
                  const items = assignments.filter(
                    (a) => a.session_id === session.id,
                  );
                  const members = students.filter((e) => e.status === "active");
                  return (
                    <section
                      className="teacher-assignment-tile"
                      key={session.id}
                    >
                      <span className="teacher-assignment-number">
                        <ClipboardList size={20} />
                        {String(session.number).padStart(2, "0")}
                      </span>
                      <h4>
                        Lesson {session.number} · {session.title}
                      </h4>
                      {items.length ? (
                        items.map((a) => {
                          const submitted = data.submissions.filter(
                            (s) =>
                              s.assignment_id === a.id &&
                              members.some((e) => e.id === s.enrollment_id),
                          );
                          const questions = data.questions.filter(
                            (q) => q.assignment_id === a.id,
                          ).length;
                          return (
                            <div className="teacher-assignment-item" key={a.id}>
                              {items.length > 1 && <h5>{a.title}</h5>}
                              <p>
                                {submitted.length}/{members.length} học viên đã
                                nộp · {questions} câu hỏi
                              </p>
                              <small>
                                {a.due_at &&
                                  (new Date(a.due_at).getTime() <= Date.now()
                                    ? "Đã qua 72 giờ"
                                    : "Hạn nộp")}
                                {a.due_at ? `: ${displayDate(a.due_at)}` : " "}
                              </small>
                              <div className="teacher-assignment-actions">
                                <AssignmentUnlock
                                  action={openAssignment.bind(null, a.id)}
                                  opened={Boolean(a.opened_at)}
                                  disabled={
                                    group.ended || !has("assignment.unlock")
                                  }
                                />
                                <PortalLink
                                  href={`/teacher/assignments/${a.id}/preview?key=1`}
                                  prefetch={false}
                                  className="teacher-assignment-preview-link"
                                  aria-label="Key Answers"
                                  title="Key Answers"
                                >
                                  <KeyRound size={16} aria-hidden="true" />
                                  <span className="teacher-assignment-action-label">
                                    Key Answers
                                  </span>
                                </PortalLink>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <div className="teacher-assignment-item">
                          <p>—</p>
                          <div className="teacher-assignment-actions">
                            <AssignmentUnlock disabled />
                            <button
                              type="button"
                              className="teacher-assignment-preview-link"
                              disabled
                              aria-label="Key Answers"
                              title="Key Answers"
                            >
                              <KeyRound size={16} aria-hidden="true" />
                              <span className="teacher-assignment-action-label">
                                Key Answers
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </section>
      {tab === "grades" && (
        <div className="teacher-class-insights">
          <section className="teacher-card teacher-panel teacher-monthly-lessons">
            <h3>
              <CalendarDays size={18} />
              Số buổi dạy theo tháng
            </h3>
            <select disabled aria-label="Tháng thống kê">
              <option>
                {new Date().toLocaleDateString("vi-VN", {
                  timeZone: "Asia/Ho_Chi_Minh",
                  month: "long",
                  year: "numeric",
                })}
              </option>
            </select>
            <p className="teacher-disabled-value">—</p>
          </section>
          <section className="teacher-card teacher-panel">
            <h3>
              <Info size={18} />
              Học viên cần chú ý
            </h3>
            {ownCare.length ? (
              ownCare.map((c) => (
                <p className="teacher-disabled-value" key={c.id}>
                  {c.name} · {c.note}{" "}
                  <CareDialog
                    disabled={!has("care.create")}
                    classId={id}
                    className={group.code}
                    students={careStudents}
                    selected={c.id}
                    iconOnly
                  />
                </p>
              ))
            ) : (
              <p className="teacher-disabled-value">—</p>
            )}
          </section>
          <section className="teacher-card teacher-panel teacher-homework-summary">
            <h3>
              <Users size={18} />
              Tình hình bài tập
            </h3>
            <p>
              {data.assignmentCounts?.submitted ?? "—"} /{" "}
              {data.assignmentCounts?.total ?? "—"} lượt bài đã nộp
            </p>
            <p>{data.assignmentCounts?.pending ?? "—"} bài chờ chấm</p>
            <ClassTabLink tab="assignments">Xem bài tập →</ClassTabLink>
          </section>
        </div>
      )}
    </>
  );
}
