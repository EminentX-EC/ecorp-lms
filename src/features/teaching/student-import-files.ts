import {
  normalizeImportRows,
  parseCsv,
  importHeaders,
  studentImportHeaders,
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
  const { Workbook } = await import("exceljs");
  const book = new Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0];
  const columnCount = sheet?.columnCount ?? 0;
  if (
    !sheet ||
    sheet.rowCount > 101 ||
    (columnCount !== importHeaders.length &&
      !(allowParentContacts && columnCount === studentImportHeaders.length))
  )
    throw Error("Các cột không đúng mẫu hoặc file có trên 100 dòng dữ liệu.");
  const raw: unknown[][] = [];
  sheet.eachRow((row) => {
    const values = [];
    for (let i = 1; i <= columnCount; i++) {
      const value = row.getCell(i).value;
      if (value !== null && typeof value === "object")
        throw Error(
          "File chỉ nhận văn bản và số, không nhận công thức hoặc đối tượng.",
        );
      values.push(value);
    }
    raw.push(values);
  });
  return normalizeImportRows(raw, allowParentContacts);
}
