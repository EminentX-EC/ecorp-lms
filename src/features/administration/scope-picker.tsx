"use client";

import type { AdminSnapshot, StaffInput } from "./model";

export function StaffScopePicker({
  role,
  scopes,
  branches,
  onChange,
}: {
  role: StaffInput["role"];
  scopes: StaffInput["scopes"];
  branches: AdminSnapshot["branches"];
  onChange: (scopes: StaffInput["scopes"]) => void;
}) {
  if (role === "admin" || role === "student") return null;

  return (
    <fieldset className="administration-scope-picker">
      <legend>Cơ sở phụ trách {role === "qlcl" && "(bắt buộc)"}</legend>
      <div>
        {branches.map((branch) => (
          <label key={branch.id}>
            <input
              type="checkbox"
              checked={scopes.some((scope) => scope.branch_id === branch.id)}
              onChange={(event) =>
                onChange(
                  event.target.checked
                    ? [...scopes, { branch_id: branch.id, class_id: null }]
                    : scopes.filter((scope) => scope.branch_id !== branch.id),
                )
              }
            />
            {branch.name}
          </label>
        ))}
        {!branches.length && <p>Chưa có cơ sở để chọn.</p>}
      </div>
      {role === "teacher" && (
        <p className="administration-note">
          Phân công giáo viên trong Chỉnh sửa lớp học.
        </p>
      )}
    </fieldset>
  );
}
