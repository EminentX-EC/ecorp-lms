import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFile } from "node:fs/promises";
const out = await build({
  entryPoints: ["src/features/teaching/student-import-model.ts"],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const {
  normalizeImportRows,
  parseCsv,
  importHeaders,
  studentImportHeaders,
  studentBatch,
} = await import(
  `data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`
);
test("CSV preserves accents, leading zeros and quoted commas/newlines", () => {
  const r = normalizeImportRows(
    parseCsv(
      "\ufeff" +
        importHeaders.join(",") +
        '\r\n"Nguyễn, An",2005,Nam,0901234567, AN@EXAMPLE.COM \r\n',
    ),
  );
  assert.deepEqual(r.errors, []);
  assert.equal(r.rows[0].phone, "0901234567");
  assert.equal(r.rows[0].email, "an@example.com");
  assert.equal(r.rows[0].gender, "male");
  assert.equal(parseCsv('"a\nb",c')[0][0], "a\nb");
  assert.throws(() => parseCsv('"broken'));
});
test("import rejects duplicate emails, invalid years, extra columns and wrong headers", () => {
  const row = ["Test", 2005, "Nữ", "0900", "a@example.com"];
  assert(
    normalizeImportRows([
      importHeaders,
      row,
      [...row.slice(0, 4), "A@EXAMPLE.COM"],
    ]).errors.some((e) => e.includes("trùng")),
  );
  assert(
    normalizeImportRows([
      importHeaders,
      ["Bad", 1800, "Nam", "", "a@example.com"],
    ]).errors.length,
  );
  assert.throws(() => normalizeImportRows([["Name"], row]));
  assert.throws(() =>
    normalizeImportRows([importHeaders, ...Array(101).fill(row)]),
  );
  assert(normalizeImportRows([importHeaders, [...row, "extra"]]).errors.length);
  assert(!studentBatch.safeParse([]).success);
});
test("Excel template has exact headers and a text-formatted phone column", async () => {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(await readFile("public/templates/hoc-vien-mau.xlsx"));
  const sheet = book.worksheets[0];
  assert.deepEqual(sheet.getRow(1).values.slice(1), studentImportHeaders);
  assert.equal(sheet.getColumn(7).numFmt, "@");
  assert.equal(sheet.getCell("G2").value, "0901234568");
  assert.equal(sheet.getColumn(4).numFmt, "@");
  assert.equal(sheet.getCell("D2").value, "0901234567");
  assert.equal(
    normalizeImportRows([
      sheet.getRow(1).values.slice(1),
      sheet.getRow(2).values.slice(1),
    ]).errors.length,
    0,
  );
});

test("student template round-trips both parent fields and legacy templates still import", async () => {
  const csv = await readFile("public/templates/hoc-vien-mau.csv", "utf8");
  const parsed = normalizeImportRows(parseCsv(csv));
  assert.deepEqual(parsed.errors, []);
  assert.equal(parsed.rows[0].parent_name, "Nguyễn Minh Hà");
  assert.equal(parsed.rows[0].parent_phone, "0901234568");
  assert.throws(() => normalizeImportRows(parseCsv(csv), false));
});
