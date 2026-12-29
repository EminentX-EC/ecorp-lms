import { LearnerCondition, showCondition } from "./learner-condition";
import type { TeacherClassData } from "./class-data";
import { RosterEditor } from "./roster-editor";
export function RosterTable({
  data,
  classId,
  canManage = false,
}: {
  data: TeacherClassData;
  classId: string;
  canManage?: boolean;
}) {
  const students = data.enrollments.filter((e) => e.class_id === classId);
  return (
    <div
      className="teacher-roster portal-table-frame"
      tabIndex={0}
      role="region"
      aria-label="Danh sách học viên; cuộn ngang"
    >
      <table className="teacher-class-table portal-table portal-table--named">
        <thead>
          <tr>
            <th>Họ và tên</th>
            {showCondition(data.permissions) && <th>Tình trạng</th>}
            <th>Số điện thoại</th>
            <th>Email</th>
            <th>Phụ huynh</th>
            <th>SĐT Phụ huynh</th>
            <th>Giới tính</th>
            <th>Năm sinh</th>
            <th>Trạng thái</th>
            {canManage && (
              <th>
                <span className="sr-only">Chỉnh sửa</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {students.map((e) => {
            const student = data.students.find((s) => s.id === e.student_id);
            if (!student) return null;
            return (
              <tr key={e.id}>
                <td className="learner-name">{student.displayName}</td>
                {showCondition(data.permissions) && <td>
                  <LearnerCondition cid={classId} eid={e.id} name={student.displayName}
                    editable={!!data.permissions?.includes("care.create")} />
                </td>}
                <td>{student.phone || "—"}</td>
                <td className="roster-email">{student.email || "—"}</td>
                <td>{student.parent_name || "—"}</td>
                <td>{student.parent_phone || "—"}</td>
                <td>
                  {student.gender === "male"
                    ? "Nam"
                    : student.gender === "female"
                      ? "Nữ"
                      : student.gender === "other"
                        ? "Khác"
                        : "—"}
                </td>
                <td>{student.birth_year ?? "—"}</td>
                <td>
                  {{
                    active: "Đang học",
                    on_hold: "Bảo lưu",
                    completed: "Đã học",
                    withdrawn: "Đã rời lớp",
                  }[e.status] ?? e.status}
                </td>
                {canManage && (
                  <td>
                    <RosterEditor
                      classId={classId}
                      student={student}
                      status={e.status}
                    />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
