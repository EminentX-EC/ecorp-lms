import { normalizeImportRows, parseCsv } from "./student-import-model";
export async function readStudentFile(file: File) {
  if (file.size > 1024 * 1024) throw Error("File tối đa 1 MB.");
  if (/\.csv$/i.test(file.name))
    return normalizeImportRows(parseCsv(await file.text()));
  if (!/\.xlsx$/i.test(file.name))
    throw Error("Chọn file .xlsx hoặc .csv theo mẫu.");
  const { Workbook } = await import("exceljs");
  const book = new Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  if (!sheet || sheet.rowCount > 101 || sheet.columnCount > 5)
    throw Error("File cần đúng 5 cột, tối đa 100 học viên.");
  const raw: unknown[][] = [];
  sheet.eachRow((row) => {
    const values = [];
    for (let i = 1; i <= 5; i++) {
      const value = row.getCell(i).value;
      if (value !== null && typeof value === "object")
        throw Error(
          "File chỉ nhận văn bản và số, không nhận công thức hoặc đối tượng.",
        );
      values.push(value);
    }
    raw.push(values);
  });
  return normalizeImportRows(raw);
}
