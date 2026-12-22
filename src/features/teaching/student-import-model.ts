import { z } from "zod";
export const studentInput = z.object({
  full_name: z.string().trim().min(1, "Thiếu họ và tên").max(150),
  birth_year: z
    .number()
    .int()
    .min(1900)
    .max(new Date().getFullYear())
    .nullable(),
  gender: z.enum(["male", "female", "other", ""]),
  phone: z.string().trim().max(30),
  parent_name: z.string().trim().max(150).optional(),
  parent_phone: z.string().trim().max(30).optional(),
  email: z.email("Email không hợp lệ").trim().toLowerCase().max(254),
});
export type StudentInput = z.infer<typeof studentInput>;
export const studentBatch = z
  .array(studentInput)
  .min(1)
  .max(100)
  .superRefine((rows, ctx) => {
    const seen = new Set<string>();
    rows.forEach((r, i) => {
      if (seen.has(r.email))
        ctx.addIssue({
          code: "custom",
          path: [i, "email"],
          message: "Email trùng trong file",
        });
      seen.add(r.email);
    });
  });
export const importLabels: Record<string, string> = {
  new_account: "Tạo tài khoản và thêm vào lớp",
  existing_account: "Đã có tài khoản — sẽ thêm vào lớp",
  already_in_class: "Đã có trong lớp",
  staff_account: "Email thuộc tài khoản nhân sự",
  added: "Đã thêm vào lớp",
  error: "Chưa nhập được",
};
export const importHeaders = [
  "Họ và tên",
  "Năm sinh",
  "Giới tính",
  "Số điện thoại",
  "Email",
];
export const studentImportHeaders = [
  ...importHeaders,
  "Tên phụ huynh",
  "Số điện thoại phụ huynh",
];
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [],
    value = "",
    quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"';
        i++;
      } else if (quoted || value === "") quoted = !quoted;
      else throw Error("CSV có dấu ngoặc kép không hợp lệ.");
    } else if (c === "," && !quoted) {
      row.push(value);
      value = "";
    } else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else value += c;
  }
  if (quoted) throw Error("CSV thiếu dấu đóng ngoặc kép.");
  if (value || row.length) {
    row.push(value);
    rows.push(row);
  }
  return rows;
}
export function normalizeImportRows(
  raw: unknown[][],
  allowParentContacts = true,
) {
  const nonempty = raw.flatMap((cells, index) => {
    let last = cells.length;
    while (last && !String(cells[last - 1] ?? "").trim()) last--;
    return last ? [{ cells: cells.slice(0, last), line: index + 1 }] : [];
  });
  if (nonempty.length < 2) throw Error("File chưa có học viên.");
  if (nonempty.length > 101) throw Error("Mỗi lần nhập tối đa 100 học viên.");
  const header = Array.from(nonempty[0].cells, (v) => String(v ?? "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase());
  const hasParents =
    allowParentContacts && header.length === studentImportHeaders.length;
  const expectedHeaders = hasParents ? studentImportHeaders : importHeaders;
  if (
    expectedHeaders.some((h, i) => header[i] !== h.toLowerCase()) ||
    header.length !== expectedHeaders.length
  )
    throw Error("Các cột không đúng mẫu. Vui lòng tải file mẫu.");
  const rows: StudentInput[] = [],
    errors: string[] = [];
  const seen = new Set<string>();
  nonempty.slice(1).forEach(({ cells: r, line }) => {
    const year = String(r[1] ?? "").trim(),
      gender = String(r[2] ?? "")
        .trim()
        .toLowerCase();
    const parsed = studentInput.safeParse({
      full_name: String(r[0] ?? "").trim(),
      birth_year: year ? Number(year) : null,
      gender:
        (
          {
            nam: "male",
            nữ: "female",
            khác: "other",
            male: "male",
            female: "female",
            other: "other",
            "": "",
          } as Record<string, string>
        )[gender] ?? gender,
      phone: String(r[3] ?? "").trim(),
      ...(hasParents && {
        parent_name: String(r[5] ?? ""),
        parent_phone: String(r[6] ?? ""),
      }),
      email: String(r[4] ?? "")
        .trim()
        .toLowerCase(),
    });
    if (!parsed.success || r.length > expectedHeaders.length)
      errors.push(
        `Dòng ${line}: ${parsed.success ? "Thừa cột" : parsed.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ")}`,
      );
    else {
      if (seen.has(parsed.data.email)) errors.push(`Dòng ${line}: Email trùng trong file`);
      seen.add(parsed.data.email);
      rows.push(parsed.data);
    }
  });
  return { rows, errors };
}
