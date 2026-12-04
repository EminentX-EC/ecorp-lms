import { z } from "zod";
import { scopeSchema } from "./model";
import { studentInput } from "@/features/teaching/student-import-model";
export const staffImportRow = studentInput.extend({
  full_name: z.string().trim().min(2, "Họ tên cần ít nhất 2 ký tự").max(150),
});
export type StaffImportRow = z.infer<typeof staffImportRow>;
export const staffImportSettings = z
  .object({
    role: z.enum(["teacher", "qlcl", "cskh"]),
    scopes: z.array(scopeSchema).max(200),
  })
  .superRefine((p, ctx) => {
    if (p.role === "teacher" && p.scopes.length)
      ctx.addIssue({
        code: "custom",
        path: ["scopes"],
        message: "Phân công lớp cho giáo viên sau khi nhập.",
      });
    if (
      p.role === "qlcl" &&
      (!p.scopes.length || p.scopes.some((s) => !s.branch_id))
    )
      ctx.addIssue({
        code: "custom",
        path: ["scopes"],
        message: "Chọn cơ sở phụ trách cho QLCL.",
      });
  });
const rows = z
  .array(staffImportRow)
  .min(1)
  .max(100)
  .superRefine((items, ctx) => {
    const seen = new Set();
    for (const [i, r] of items.entries()) {
      if (seen.has(r.email))
        ctx.addIssue({
          code: "custom",
          path: [i, "email"],
          message: "Email trùng trong danh sách.",
        });
      seen.add(r.email);
    }
  });
export const staffImportFile = rows;
export const staffImportRequest = z.object({
  settings: staffImportSettings,
  people: rows.refine((p) => p.length <= 5, "Tối đa 5 nhân sự mỗi lượt xử lý."),
  preview: z.boolean(),
});
export const staffImportResult = z.object({
  email: z.string(),
  status: z.enum(["ready", "created", "existing", "error"]),
  message: z.string().optional(),
});
export type StaffImportResult = z.infer<typeof staffImportResult>;
export const staffImportLabels = {
  ready: "Sẽ tạo tài khoản",
  created: "Đã thêm nhân sự",
  existing: "Đã có tài khoản · giữ nguyên",
  error: "Chưa nhập được",
};
