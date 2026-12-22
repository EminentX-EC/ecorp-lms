import {
  normalizeImportRows,
  parseCsv,
} from "./student-import-model";
export async function readStudentFile(file: File, allowParentContacts = true) {
  if (file.size > 1024 * 1024) throw Error("File tối đa 1 MB.");
  if (/\.csv$/i.test(file.name))
    return normalizeImportRows(
      parseCsv(await file.text()),
      allowParentContacts,
    );
  if (!/\.xlsx$/i.test(file.name))
    throw Error("Chọn file .xlsx hoặc .csv theo mẫu.");
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  if (!sheet) throw Error("File chưa có bảng học viên.");

  const raw: unknown[][] = [];
  sheet.eachRow((row, rowNumber) => {
    const values: unknown[] = [];
    row.eachCell((cell, columnNumber) => {
      const value = cell.value;
      if (value === null) return;
      if (typeof value !== "object") {
        values[columnNumber - 1] = value;
      } else if ("text" in value && "hyperlink" in value) {
        values[columnNumber - 1] = value.text;
      } else if ("richText" in value) {
        values[columnNumber - 1] = value.richText.map((run) => run.text).join("");
      } else {
        throw Error(`Ô ${cell.address}: chỉ nhận văn bản hoặc số. Hãy thay công thức hoặc giá trị đặc biệt bằng nội dung hiển thị.`);
      }
    });
    raw[rowNumber - 1] = values;
  });
  return normalizeImportRows(raw, allowParentContacts);
}
