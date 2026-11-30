"use client";
import Link from "next/link";
import {
  BookOpen,
  Layers,
  Trophy,
  ClipboardList,
  FileBadge,
  History,
  GraduationCap,
} from "lucide-react";
import { PortalShell } from "./portal-shell";
type Course = { id: string; name: string; title: string; path?: string };
type Task = { id: string; title: string; submitted: boolean };
type Score = { id: string; name: string; score: number };
export function StudentDashboard({
  name,
  teacher,
  courses,
  tasks,
  scores,
  completed,
  submitted,
  total,
}: {
  name: string;
  teacher: boolean;
  courses: Course[];
  tasks: Task[];
  scores: Score[];
  completed: string[];
  submitted: number;
  total: number;
}) {
  const avg = scores.length
    ? scores.reduce((a, s) => a + s.score, 0) / scores.length
    : null;
  const percent = total ? Math.round((submitted / total) * 100) : 0;
  return (
    <PortalShell name={name} teacher={teacher}>
      <div className="reference-grid">
        <div className="reference-left">
          <div className="reference-stats">
            {[
              {
                icon: BookOpen,
                value: courses.length,
                label: "Lớp đang ghi danh",
              },
              {
                icon: Layers,
                value: completed.length,
                label: "Khóa đã hoàn thành",
              },
              {
                icon: Trophy,
                value: avg === null ? "—" : avg.toFixed(1),
                label: "Điểm TB đã công bố",
              },
              {
                icon: ClipboardList,
                value: tasks.filter((t) => !t.submitted).length,
                label: "Bài chưa nộp",
              },
            ].map(({ icon: Icon, value, label }) => (
              <section className="card reference-stat" key={label}>
                <span>
                  <Icon />
                </span>
                <div>
                  <strong>{value}</strong>
                  <p>{label}</p>
                </div>
              </section>
            ))}
          </div>
          <div className="reference-overview">
            <section className="card reference-course">
              <div className="reference-card-heading">
                <h2>
                  <BookOpen size={23} />
                  Khóa đang học
                </h2>
              </div>
              <div className="reference-course-body">
                <div>
                  <h3>{courses[0]?.title || "Chưa có khóa đang học"}</h3>
                  {courses[0]?.path && <p>Lộ trình: {courses[0].path}</p>}
                  <p>
                    {courses[0]
                      ? `Lớp: ${courses[0].name}`
                      : "Chưa có ghi danh cho tài khoản này."}
                  </p>
                </div>
                <Link
                  className="reference-course-action"
                  href={
                    courses.length
                      ? "#courses"
                      : teacher
                        ? "/teacher"
                        : "/information"
                  }
                >
                  {courses.length
                    ? "Xem bài học"
                    : teacher
                      ? "Quản lý lớp"
                      : "Xem thông tin"}
                </Link>
              </div>
            </section>
            <section className="card reference-progress">
              <div className="reference-card-heading">
                <h2>
                  <GraduationCap size={23} />
                  Tiến độ nộp bài
                </h2>
              </div>
              <div className="reference-progress-content">
                <strong className="live-progress-number">{percent}%</strong>
                <div className="reference-progress-detail">
                  <p>
                    <strong>{submitted}</strong> / {total} bài đã nộp
                  </p>
                  <progress
                    max={Math.max(total, 1)}
                    value={submitted}
                    aria-label="Tiến độ nộp bài"
                  />
                </div>
              </div>
            </section>
          </div>
          <section className="card reference-grades">
            <div className="reference-card-heading">
              <h2>
                <FileBadge size={23} />
                Kết quả đã công bố
              </h2>
            </div>
            {scores.length ? (
              <div className="live-grade-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Lớp</th>
                      <th>Tổng kết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scores.map((s) => (
                      <tr key={s.id}>
                        <td>{s.name}</td>
                        <td>
                          <strong>{s.score.toFixed(1)}</strong>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="live-empty">
                Chưa có điểm được công bố. Điểm chờ chấm không được tính là 0.
              </p>
            )}
          </section>
          <section className="card reference-history" id="courses">
            <div className="reference-card-heading">
              <h2>
                <BookOpen size={23} />
                Lớp và bài học của tôi
              </h2>
            </div>
            {courses.length ? (
              courses.map((c) => (
                <article className="live-course-row" key={c.id}>
                  <BookOpen size={21} />
                  <div>
                    <h3>{c.title}</h3>
                    <p>
                      {c.path ? `${c.path} · ` : ""}Lớp: {c.name}
                    </p>
                  </div>
                </article>
              ))
            ) : (
              <p className="live-empty">
                Tài khoản chưa được thêm vào lớp.{" "}
                {teacher
                  ? "Vào Quản lý lớp để kiểm tra dữ liệu."
                  : "Liên hệ giáo viên hoặc quản lý cơ sở để được ghi danh."}
              </p>
            )}
          </section>
          <section className="card reference-history">
            <div className="reference-card-heading">
              <h2>
                <History size={23} />
                Khóa đã học
              </h2>
            </div>
            {completed.length ? (
              <ul className="live-completed">
                {completed.map((c) => (
                  <li key={c}>
                    <span>{c}</span>
                    <span>Hoàn thành 100%</span>
                    <progress
                      max={100}
                      value={100}
                      aria-label={`Hoàn thành ${c}`}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="live-empty">Chưa có khóa hoàn thành.</p>
            )}
          </section>
        </div>
        <aside className="reference-right">
          <section className="card reference-tasks">
            <div className="reference-card-heading">
              <h2>
                <ClipboardList size={23} />
                Bài tập của tôi
              </h2>
            </div>
            {tasks.length ? (
              tasks.map((t) => (
                <Link
                  href={`/assignments/${t.id}`}
                  className="live-task"
                  key={t.id}
                >
                  <span className="reference-task-icon">
                    <ClipboardList size={22} />
                  </span>
                  <div>
                    <strong>{t.title}</strong>
                    <span>
                      {t.submitted
                        ? "Đã nộp · Xem kết quả"
                        : "Xem bài và hạn làm"}
                    </span>
                  </div>
                </Link>
              ))
            ) : (
              <p className="live-empty">
                Chưa có bài tập trong các lớp của bạn.
              </p>
            )}
          </section>
          <section className="card reference-notifications">
            <div className="reference-card-heading">
              <h2>
                <FileBadge size={23} />
                Thông tin học viên
              </h2>
            </div>
            <p className="live-empty">
              Xem hồ sơ, lớp đang học, lớp bảo lưu và lịch sử khóa học.
            </p>
            <Link className="live-link" href="/information">
              Mở thông tin cá nhân
            </Link>
          </section>
          {teacher && (
            <section className="card">
              <div className="reference-card-heading">
                <h2>
                  <GraduationCap size={23} />
                  Không gian quản lý
                </h2>
              </div>
              <p className="live-empty">
                Mở bài tập, chấm và điều chỉnh kết quả trong các lớp được phân
                quyền.
              </p>
              <Link className="live-link" href="/teacher">
                Mở quản lý lớp
              </Link>
            </section>
          )}
        </aside>
      </div>
    </PortalShell>
  );
}
