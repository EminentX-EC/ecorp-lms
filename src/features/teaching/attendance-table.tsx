import { AttendanceDetail } from "@/features/attendance/attendance-detail";
import { Check, X } from "lucide-react";
import type { TeacherClassData } from "./class-data";
export function AttendanceTable({ data }: { data: TeacherClassData }) {
  const totals = new Map<string, {present: number; total: number}>();
  for (const row of data.attendance) {
    if (row.status !== "present" && row.status !== "absent") continue;
    const count = totals.get(row.enrollment_id) ?? {present:0,total:0};
    count.total++;
    if (row.status === "present") count.present++;
    totals.set(row.enrollment_id,count);
  }
  return (
    <div className="teacher-grade-viewport">
      <div className="teacher-attendance-grid">
        <div className="teacher-grade-names">
          <table className="portal-table" aria-label="Học viên cố định">
            <thead>
              <tr>
                <th>Họ và tên</th><th title="Số buổi có mặt trên số buổi đã ghi nhận">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {data.enrollments.map((e) => (
                <tr key={e.id}>
                  <th scope="row">
                    {
                      data.students.find((s) => s.id === e.student_id)
                        ?.displayName
                    }
                  </th>
                  <td>{totals.get(e.id)?.present ?? 0}/{totals.get(e.id)?.total ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div
          className="teacher-grade-scroll"
          role="region"
          tabIndex={0}
          aria-label="Chuyên cần các Lesson; cuộn ngang"
        >
          <table
            className="portal-table"
            style={{ width: Math.max(1, data.sessions.length) * 68 }}
            aria-label="Điểm danh từng Lesson"
          >
            <thead>
              <tr>
                {data.sessions.map((s) => (
                  <th key={s.id}>
                    <span className="teacher-grade-lesson-label">
                      L{s.number}
                    </span>
                    <span className="teacher-grade-lesson-date">
                      {s.is_vlog
                        ? "Vlog"
                        : new Intl.DateTimeFormat("vi-VN", {
                            timeZone: "Asia/Ho_Chi_Minh",
                            day: "2-digit",
                            month: "2-digit",
                          }).format(new Date(s.starts_at))}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.enrollments.map((e) => (
                <tr key={e.id}>
                  {data.sessions.map((s) => {
                    const status = (data.attendance.find(
                          (a) =>
                            a.enrollment_id === e.id && a.session_id === s.id,
                        )?.status ?? "pending");
                    return (
                      <td
                        key={s.id}
                        data-alert-cell={status === "absent"}
                        aria-label={
                          status === "present"
                            ? "Đã điểm danh"
                            : status === "absent"
                              ? "Vắng"
                              : status === "vlog"
                                ? "Vlog chưa đến giờ"
                                : "Chưa ghi nhận"
                        }
                      >
                        {s.is_vlog && status === "present" ? (
                          <Check size={18} color="#087650" aria-label="Vlog đã tự điểm danh" style={{margin:"auto"}}/>
                        ) : status === "present" ? (
                          <AttendanceDetail
                            eid={e.id}
                            sid={s.id}
                            name={
                              data.students.find((p) => p.id === e.student_id)
                                ?.displayName ?? "Học viên"
                            }
                            lesson={`Lesson ${s.number} · ${s.title}`}
                            startsAt={s.starts_at}
                            attention={data.attendanceFeedback?.some(
                              (f) =>
                                f.enrollment_id === e.id &&
                                f.session_id === s.id &&
                                (f.teacher_rating === 1 ||
                                  f.ecorp_rating === 1),
                            )}
                          />
                        ) : status === "absent" ? (
                          <X className="attendance-absent" size={18} />
                        ) : (
                          <span className="attendance-pending">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
