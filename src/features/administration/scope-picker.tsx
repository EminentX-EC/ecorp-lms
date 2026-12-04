"use client";
import type { AdminSnapshot, StaffInput } from "./model";
export function StaffScopePicker({
  role,
  scopes,
  branches,
  classes,
  onChange,
  batch = false,
}: {
  role: StaffInput["role"];
  scopes: StaffInput["scopes"];
  branches: AdminSnapshot["branches"];
  classes: AdminSnapshot["classes"];
  onChange: (scopes: StaffInput["scopes"]) => void;
  batch?: boolean;
}) {
  if (role === "admin" || role === "student") return null;
  function change(id: string, branch: boolean, checked: boolean) {
    onChange(
      checked
        ? [
            ...scopes,
            { branch_id: branch ? id : null, class_id: branch ? null : id },
          ]
        : scopes.filter((s) =>
            branch ? s.branch_id !== id : s.class_id !== id,
          ),
    );
  }
  return (
    <section className="administration-scope-picker">
      <h3>Phạm vi phụ trách</h3>
      {role === "teacher" && batch ? (
        <p className="administration-note">
          Phân công lớp cho từng giáo viên tại Tài khoản sau khi nhập.
        </p>
      ) : (
        <>
          {role !== "teacher" && (
            <div>
              <strong>Cơ sở</strong>
              {branches.map((b) => (
                <label key={b.id}>
                  <input
                    type="checkbox"
                    checked={scopes.some((s) => s.branch_id === b.id)}
                    onChange={(e) => change(b.id, true, e.target.checked)}
                  />
                  {b.name}
                </label>
              ))}
            </div>
          )}
          {role !== "qlcl" && (
            <div>
              <strong>Lớp học</strong>
              {classes.map((c) => (
                <label key={c.id}>
                  <input
                    type="checkbox"
                    checked={scopes.some((s) => s.class_id === c.id)}
                    onChange={(e) => change(c.id, false, e.target.checked)}
                  />
                  {c.name}
                </label>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
