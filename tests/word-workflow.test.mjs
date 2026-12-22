import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSync } from "esbuild";
import JSZip from "jszip";
const b = buildSync({
  stdin: {
    contents:
      "export * from './v2/lib/review';export * from './v2/lib/standard';export * from './v2/lib/model';export * from './v2/lib/revision';export * from './v2/lib/word-import';export * from './src/features/training/exercises/underline'",
    resolveDir: process.cwd(),
  },
  platform: "node",
  bundle: true,
  format: "cjs",
  write: false,
});
import { createRequire } from "node:module";
const mod = { exports: {} };
new Function("module", "require", b.outputFiles[0].text)(
  mod,
  createRequire(import.meta.url),
);
const {
  parseStandard,
  formats,
  validateDraft,
  readWord,
  checkAnswer,
  editable,
  propose,
} = mod.exports;
const file = readFileSync("v2/public/templates/ECORP-Worksheet.docx");
const { text } = await readWord(
  file.buffer.slice(file.byteOffset, file.byteOffset + file.length),
);
test("DOCX dropdowns and importer share the same 13 formats", async () => {
  const xml = await (
    await JSZip.loadAsync(file)
  )
    .file("word/document.xml")
    .async("string");
  const menus = [...xml.matchAll(/<w:dropDownList>(.*?)<\/w:dropDownList>/gs)];
  assert.equal(menus.length, 5);
  for (const [, menu] of menus)
    assert.deepEqual(
      [...menu.matchAll(/w:value="([^"]+)"/g)].map((m) => m[1]),
      Object.keys(formats),
    );
  const doc = parseStandard(text);
  assert.deepEqual(validateDraft(doc), []);
  assert.equal(doc.parts.length, 3);
  assert.equal(doc.parts[2].tasks[0].implicit, true);
  assert.equal(doc.parts[2].tasks[0].questions[0].grading, "self");
  assert.equal(doc.parts[0].tasks[1].questions[0].number, 3);
  const t = doc.parts[1].tasks[0];
  assert.ok(t.body.includes("[[" + t.questions[0].id + "]]"));
  assert.equal(t.body.split("\n").length, 3);
  assert.ok(checkAnswer(t, t.questions[0], " Tuesday "));
  assert.ok(checkAnswer(t, t.questions[0], "Tuesdays"));
});
test("allow separate keys, refuse mismatches, flag missing keys and bad ranges", () => {
  const [body, keys] = text.split("ANSWER KEY");
  assert.deepEqual(validateDraft(parseStandard(body, keys)), []);
  assert.throws(() => parseStandard(text, keys));
  assert.throws(() => parseStandard(body, keys + "\n5. A"));
  assert.throws(() => parseStandard(body, keys + "\n1. B"));
  assert.ok(
    validateDraft(parseStandard(body)).some((i) => i.kind === "answer"),
  );
  assert.ok(
    validateDraft(parseStandard(text.replace("1–2", "1–5"))).some(
      (i) => i.kind === "review",
    ),
  );
});
test("every catalog type has a parser, Ordering enforces sequence", () => {
  for (const [name, [kind, layout, ...fixed]] of Object.entries(formats)) {
    const body = ["passage", "table"].includes(layout)
      ? "The (1) ____"
      : "1. Question";
    const options =
      fixed.length === 0 && ["single", "multiple", "order"].includes(kind)
        ? "\nA. First\nB. Last"
        : "";
    const key = kind === "order" ? "B > A" : kind === "multiple" ? "A, B" : "A";
    const t = parseStandard(
      "PART 1\nType: " +
        name +
        "\nBank: First | Last\n" +
        body +
        options +
        "\nANSWER KEY\nPART 1\n1. " +
        key,
    ).parts[0].tasks[0];
    assert.equal(t.questions[0].kind, kind);
    if (kind === "order") {
      const q = t.questions[0];
      assert.ok(checkAnswer(t, q, q.correct));
      assert.ok(!checkAnswer(t, q, [...q.correct].reverse()));
    }
  }
});
test("AI changes only selected text and cannot write ids, HTML, score, structure or keys", () => {
  const doc = parseStandard(text),
    p = doc.parts[0],
    t = p.tasks[0],
    q = t.questions[0];
  const scope = { part: p.id, task: t.id, question: q.id };
  assert.equal(editable(doc, scope).length, 4);
  const patch = { index: 0, value: "New text" };
  const result = propose(doc, scope, { changes: [patch] });
  const next = result.next.parts[0].tasks[0].questions[0];
  assert.equal(next.prompt, patch.value);
  assert.notEqual(q.prompt, next.prompt);
  assert.deepEqual(q.correct, next.correct);
  assert.ok(next.needsReview);
  for (const change of [
    { ...patch, index: 4 },
    { ...patch, points: 1 },
    { ...patch, value: "<b>New</b>" },
    { ...patch, correct: [] },
  ]) {
    assert.throws(() => propose(doc, scope, { changes: [change] }));
  }
  assert.throws(() => propose(doc, scope, { changes: [patch, patch] }));
});

test("Word preserves the task name, description and instructions in order", () => {
  const task = parseStandard(text).parts[0].tasks[0];
  assert.equal(
    task.title,
    "TASK 1 – Questions 1–2 – Finding specific information",
  );
  assert.equal(
    task.instructions,
    "Read the passage about the library of things.\nChoose ONE correct answer, A, B or C.",
  );
});

test("optional Task metadata stays outside gaps and questions", () => {
  const read = (metadata) =>
    parseStandard(
      "PART 1\nType: Gap Filling\n" + metadata + "\nThe (1) ____ is open.",
    ).parts[0].tasks[0];
  const t = read("Task Description: Complete the sentence.");
  assert.equal(t.title, "");
  assert.equal(t.instructions, "Complete the sentence.");
  assert.match(t.body, /^The \[\[/);
  assert.equal(read("Description: Read first.").title, "");
  assert.equal(read("").title, "");
});

test("Word navigation nests Task headings under Part headings", async () => {
  const xml = await (
    await JSZip.loadAsync(file)
  )
    .file("word/document.xml")
    .async("string");
  const outline = [...xml.matchAll(/<w:p[ >].*?<\/w:p>/gs)]
    .filter(([p]) => /<w:t[^>]*>(PART |TASK |ANSWER KEY)/.test(p))
    .map(([p]) => p.match(/<w:pStyle w:val="Heading(\d)"/)?.[1]);
  assert.equal(outline.join(""), "23323321222");
});

test("an unnumbered Heading 3 becomes the entire task title", async () => {
  const zip = await JSZip.loadAsync(file);
  const xml = await zip.file("word/document.xml").async("string");
  const name = "Library rules: Find the facts (Questions 1–2)";
  zip.file(
    "word/document.xml",
    xml.replace("TASK 1 – Questions 1–2 – Finding specific information", name),
  );
  const source = await readWord(
    await zip.generateAsync({ type: "arraybuffer" }),
  );
  const task = parseStandard(source.text).parts[0].tasks[0];
  assert.equal(task.title, name);
  assert.equal(task.questions.length, 2);
  assert.match(task.instructions, /^Read the passage/);
});

test("Review confirms individual notes but cannot dismiss a missing answer or change keys", () => {
  const {applyFindings, confirmFinding, reviewSummary} = mod.exports;
  const doc=parseStandard(text);
  const [a,b]=doc.parts[0].tasks[0].questions;
  a.correct=[];
  const note={id:b.id,reason:"Check this option"};
  const flagged=applyFindings(doc,{findings:[note]});
  const items=validateDraft(flagged);
  assert.deepEqual(reviewSummary(flagged,items),{tasks:5,total:9,clear:7,errors:1,warnings:1});
  assert.equal(confirmFinding(flagged,items.find(i=>i.kind==="answer")),flagged);
  assert.deepEqual(confirmFinding(flagged,items.find(i=>i.confirmable)),doc);
  assert.throws(()=>applyFindings(doc,{findings:[note,note]}));
  assert.throws(()=>applyFindings(doc,{findings:[{...note,id:crypto.randomUUID()}]}));
  assert.throws(()=>applyFindings(doc,{findings:[{...note,correct:["B"]}]}));
});

test("Writing reads the requested minimum from each prompt and respects explicit settings", () => {
  const parse = (prompt, settings = "") =>
    parseStandard(
      "PART 1 – Writing\nTASK 1 – Introductions\nType: Writing\n" + settings + "1. " + prompt,
      "ANSWER KEY\nPART 1\nTASK 1\n1. word_count",
    ).parts[0].tasks[0].questions[0];
  const q = parse("Write 80–120 words about your family.");
  assert.equal(q.minWords, 80);
  assert.equal(q.maxWords, 120);
  assert.equal(q.grading, "word_count");
  assert.equal(parse("Write at least 65 words.").minWords, 65);
  assert.equal(parse("Viết tối thiểu 50 từ.").minWords, 50);
  assert.equal(parse("Write at most 80 words.").minWords, 0);
  assert.equal(parse("Write 100–140 words.", "Minimum words: 90\n").minWords, 90);
});

test("legacy pronunciation markup restores only the marked letters without changing normal capitalization", () => {
  const { restorePronunciationUnderline, underlineSegments, isPronunciationExercise } = mod.exports;
  assert.equal(isPronunciationExercise("PART 6 – PRONUNCIATION", "", "Odd one out"), true);
  assert.equal(isPronunciationExercise("READING", "Main ideas", "Choose one answer"), false);
  for (const [value, span] of [["fEEt", "ee"], ["hEAt", "ea"], ["bIt", "i"], ["bEE", "ee"]]) {
    const segments = underlineSegments(restorePronunciationUnderline(value));
    assert.equal(segments.map(item => item.text).join(""), value.toLowerCase());
    assert.deepEqual(segments.filter(item => item.underlined).map(item => item.text), [span]);
  }
  for (const word of ["London", "IELTS", "f[GẠCH CHÂN: ee]t"]) {
    assert.equal(restorePronunciationUnderline(word), word);
  }
});
