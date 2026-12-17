import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSync } from "esbuild";
import { createRequire } from "node:module";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import JSZip from "jszip";

const temp = mkdtempSync(join(tmpdir(), "ecorp-exercise-test-"));
const require = createRequire(import.meta.url);
let model, word, media, html, standard;
try {
  buildSync({
    entryPoints: {
      model: "src/features/training/exercises/model.ts",
      word: "src/features/training/exercises/word-import.ts",
      standard: "v2/lib/standard.ts",
      media: "src/features/learning/rich-media.ts",
      html: "src/features/learning/lesson-html.ts",
    },
    bundle: true, platform: "node", format: "cjs", outExtension: { ".js": ".cjs" },
    outdir: temp, conditions: ["react-server"],
  });
  [model, word, media, html, standard] = ["model", "word", "media", "html", "standard"].map((name) => require(join(temp, name + ".cjs")));
} finally {
  rmSync(temp, { recursive: true, force: true });
}

test("gap scoring accepts only declared variants after whitespace, case and apostrophe normalization", () => {
  const task = model.newTask();
  const question = { ...model.newQuestion("gap"), accepted: ["can't do", "cannot do"], maxWords: 2 };
  for (const answer of ["  CAN’T   do ", "cannot do", "cannot\n\tdo"])
    assert.equal(model.checkAnswer(task, question, answer), true);
  for (const answer of ["can do", "can't do.", "cannot do that", ""])
    assert.equal(model.checkAnswer(task, question, answer), false);
  assert.equal(model.countWords("A well-known idea can't work."), 5);
  assert.equal(model.checkAnswer(task, model.newQuestion("writing"), ["Some words"]), null);
});

test("reordering retains slot IDs while invalid references and missing answers are flagged", () => {
  const first = { ...model.newQuestion("gap"), accepted: ["one"] };
  const second = { ...model.newQuestion("gap"), accepted: ["two"] };
  const task = { ...model.newTask(), layout: "passage", body: `Word [[${first.id}]] and [[${second.id}]].`, questions: [second, first] };
  const part = { ...model.newPart(), title: "Reading", tasks: [task] };
  assert.deepEqual(model.validateDraft({ parts: [part] }), []);
  assert.deepEqual(model.slotIds(task.body), [first.id, second.id]);
  task.questions = [second];
  assert.equal(model.validateDraft({ parts: [part] })[0].kind, "review");
  second.accepted = [" "];
  assert(model.validateDraft({ parts: [part] }).some((issue) => issue.kind === "answer"));
  assert.equal(model.exerciseSchema.safeParse({ parts: [part, part] }).success, false);
});

test("Drive embeds and audio blocks accept only known providers and sanitized markup", () => {
  const id = "1jS2IBW6WYvstXEjtduSK0H8zZ7K5LmrP";
  const block = `<div data-drive-audio="${id}"></div>`;
  assert.equal(media.driveVideoId(`https://drive.google.com/file/d/${id}/preview`), id);
  assert.equal(html.cleanLessonHtml(block), "");
  assert.equal(html.cleanLessonHtml(block, { audio: true }), block);
  assert.equal(html.cleanLessonHtml(block.replace(id, "invalid/path"), { audio: true }), "");
  assert.equal(media.driveVideoId(`https://drive.google.com/file/d/${id}/view?t=1.267`), id);
  assert.equal(media.driveVideoId(`https://drive.google.com.bad.test/file/d/${id}/preview`), null);
  assert.equal(media.driveVideoId(`http://drive.google.com/file/d/${id}/preview`), null);
  assert.equal(html.cleanLessonHtml(`<div><p>Text</p></div><div data-drive-video="${id}" onclick="bad()"></div><iframe src="https://bad.test"></iframe>`),
    `<p>Text</p><div data-drive-video="${id}"></div>`);
  const path = "fa000000-0000-4000-8000-000000000001/1/fa000000-0000-4000-8000-000000000002.mp3";
  assert.equal(html.cleanLessonHtml(`<div data-exercise-audio="${path}"></div>`), "");
  assert.equal(html.cleanLessonHtml(`<div data-exercise-audio="${path}"></div>`, { audio: true }), `<div data-exercise-audio="${path}"></div>`);
});

test("Word extraction uses heading styles to split Lessons and preserves table cells and underline markers", async () => {
  const zip = new JSZip();
  zip.file("word/document.xml", `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Lesson 13 - Fashion</w:t></w:r></w:p>
    <w:p><w:r><w:t>Lesson 5: unstyled text</w:t></w:r></w:p>
    <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Lesson 14 - City</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:rPr><w:u w:val="single"/></w:rPr><w:t>traffic</w:t></w:r></w:p></w:tc>
    <w:tc><w:p><w:r><w:t>jam</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
    </w:body></w:document>`);
  const file = await zip.generateAsync({ type: "arraybuffer", compression: "DEFLATE" });
  const parsed = await word.readWord(file, 14);
  assert.match(parsed.text, /^Lesson 14 - City/);
  assert.match(parsed.text, /\[GẠCH CHÂN: traffic\]\n \| jam/);
  assert.doesNotMatch(parsed.text, /Fashion|unstyled/);
  assert.deepEqual(await word.readWord(file, 15), await word.readWord(file));
  await assert.rejects(() => word.readWord(new ArrayBuffer(40)), /không hợp lệ/);
});

test("AI import maps answer keys and inline slots onto generated IDs and keeps review flags", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(String(url), "https://ai.example.test/chat/completions");
    assert.equal(JSON.parse(options.body).model, "fixture");
    assert.match(JSON.parse(options.body).messages[1].content, /City life/);
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      parts: [{ title: "Reading", source: "<script>source</script>", tasks: [
        { title: "Gap", layout: "passage", body: "Try {{1}}.", questions: [{ kind: "gap", prompt: "", accepted: ["again", "once more"] }] },
        { title: "Bank", bank: ["one", "two"], questions: [{ kind: "bank", prompt: "Pick one", correct: [1], review: "Check Word key" }] },
      ] }],
    }) } }] });
  });
  const names = ["ECORP_AI_ENDPOINT", "ECORP_AI_MODEL", "ECORP_AI_KEY"];
  const previous = names.map((name) => process.env[name]);
  [process.env.ECORP_AI_ENDPOINT, process.env.ECORP_AI_MODEL, process.env.ECORP_AI_KEY] = [
    "https://ai.example.test/chat/completions", "fixture", "test-only",
  ];
  try {
    const draft = await word.generateWordDraft("Lesson 14 - City life", 14);
    const titled = await word.generateWordDraft("Lesson 14 - City life\n[Heading 3] First task\n[Heading 3] Second task", 14);
    assert.deepEqual(titled.parts[0].tasks.map(t => t.title), ["First task", "Second task"]);
    await assert.rejects(() => word.generateWordDraft("[Heading 3] One task", 14), /Heading 3/);
    const part = draft.parts[0];
    assert.match(part.html, /&lt;script&gt;/);
    assert.match(part.tasks[0].body, new RegExp(part.tasks[0].questions[0].id));
    assert.deepEqual(part.tasks[0].questions[0].accepted, ["again", "once more"]);
    assert.deepEqual(part.tasks[1].questions[0].correct, [part.tasks[1].bank[1].id]);
    assert.equal(model.validateDraft(draft)[0].message, "Check Word key");
  } finally {
    names.forEach((name, index) => {
      if (previous[index] === undefined) delete process.env[name];
      else process.env[name] = previous[index];
    });
  }
});

test("YouTube video links are reduced to a validated ID in lessons and exercise parts", () => {
  const id = "A1B2cD3_-45";
  for (const url of [
    `https://www.youtube.com/watch?v=${id}&list=abc`,
    `https://youtu.be/${id}?si=abc`,
    `https://m.youtube.com/shorts/${id}`,
    `https://youtube.com/live/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
  ]) assert.equal(media.youtubeVideoId(url), id);
  for (const url of [
    `https://youtube.com.bad.test/watch?v=${id}`,
    `https://youtu.be/${id}/extra`,
    `https://bad.test@www.youtube.com/watch?v=${id}`,
    `http://youtu.be/${id}`,
    "https://youtube.com/watch?v=too-short",
  ]) assert.equal(media.youtubeVideoId(url), null);
  const block = `<div data-youtube-video="${id}"></div>`;
  for (const audio of [true, false]) {
    assert.equal(html.cleanLessonHtml(block, { audio }), block);
    assert.equal(html.cleanLessonHtml(block.replace(id, "invalid/path"), { audio }), "");
  }
});

test("minimum writing length excludes repeated characters and repeated runs", () => {
  const task = model.newTask();
  const q = { ...model.newQuestion("writing"), grading: "word_count", minWords: 100 };
  const text = Array.from({length: 20}, (_, i) => "I like reading chapter " + (i + 1)).join(" ");
  assert.equal(model.checkAnswer(task, q, [text]), true);
  assert.equal(model.checkAnswer(task, q, text.split(" ").slice(1).join(" ") + " aaaaa bbbb cccc"), false);
  assert.equal(model.checkAnswer(task, q, "Hi! hi HI ".repeat(50)), false);
  assert.equal(model.checkAnswer(task, q, "I like music. ".repeat(50)), false);
  assert.equal(model.writingWordCount("I think that that book is well-known."), 7);
});

test("writing tolerates occasional emphasis but discounts batches of filler", () => {
  const count = model.writingWordCount;
  assert.equal(count("I likeeee this righttt now"), 5);
  assert.equal(count("I likeeee this righttt now sooo"), 3);
  assert.equal(count("I likeeee this righttt now sooo muchhhh"), 3);
  assert.equal(count("My name is Lan. asdfgh qwerty zxcvbn"), 4);
  assert.equal(count("I like I like I like music"), 7);
  assert.equal(count("I really love my school in 2026. BBC HTML HTTPS"), 10);
  assert.equal(count("She likes books and coffee and swimming."), 7);
});

test("structured Word can omit Type when the existing instructions identify the format", () => {
  const document = standard.parseStandard(
    "PART 1 – LANGUAGE PRACTICE\nDescription: Choose the correct answer.\n1. She ___ here.\nA. is\nB. are",
    "ANSWER KEY\nPART 1 – LANGUAGE PRACTICE\n1. A",
  );
  const [task] = document.parts[0].tasks;
  assert.equal(task.implicit, true);
  assert.equal(task.format, "Single Choice");
  assert.deepEqual(task.questions[0].correct, [task.questions[0].choices[0].id]);
  assert.throws(() => standard.parseStandard("PART 1\n1. Choose.\nA. A\nB. B"), /thiếu Type/);
});

test("a single keyed Writing task can use its heading as the prompt", () => {
  const document = standard.parseStandard(
    "PART 1 – LISTENING\nLink bài nghe http://media.example.com/audio.mp3\nType: Single Choice\n1. Which word do you hear?\nA. heat\nB. hit\nPART 2 – WRITING\n[Heading 3] Exercise 8: Write a paragraph about yourself\nType: Writing\nMinimum words: 100\nMaximum words: 140\nInstruction: Mention your hobbies.",
    "ANSWER KEY\nPART 1\n1. A\nPART 2\n1. word_count",
  );
  assert.match(document.parts[0].html, /data-mp3="https:\/\/media.example.com\/audio.mp3"/);
  const [question] = document.parts[1].tasks[0].questions;
  assert.equal(question.prompt, "Write a paragraph about yourself");
  assert.deepEqual([question.number, question.minWords, question.maxWords, question.grading], [1, 100, 140, "word_count"]);
});

test("imports a Reading passage after Type and uses a shared choice direction", () => {
  const passage = "Long reading material stays available in the Part panel while the learner moves between numbered questions and their choices.";
  const doc = standard.parseStandard([
    "PART 1 – READING", "[Heading 3] Exercise 1: Choose the correct answer",
    "Type: Single Choice", passage, "1.", "A. First", "B. Second",
  ].join("\n"), "ANSWER KEY\nPART 1\n1. B");
  assert.match(doc.parts[0].html, /Long reading material/);
  assert.equal(doc.parts[0].tasks[0].instructions, "Choose the correct answer");
  assert.deepEqual(model.validateDraft(doc), []);
});

test("recognizes Vietnamese part and question labels and an Exercise line without Word styles", () => {
  const doc = standard.parseStandard([
    "Phần 1 – Ngữ pháp",
    "Exercise 1: Choose the correct answer",
    "Type: Single Choice",
    "Câu 1: She is here.",
    "A. Yes",
    "B. No",
    "Phần 2 – Grammar",
    "Type: Single Choice",
    "Question 1. Are you ready?",
    "A. Yes",
    "B. No",
  ].join("\n"), [
    "ĐÁP ÁN", "Phần 1 – Ngữ pháp", "Exercise 1: Choose the correct answer", "1. A",
    "Phần 2 – Grammar", "1. B",
  ].join("\n"));
  assert.equal(doc.parts[0].tasks[0].title, "Exercise 1: Choose the correct answer");
  assert.equal(doc.parts[0].tasks[0].questions[0].prompt, "She is here.");
  assert.equal(doc.parts[1].tasks[0].implicit, true);
  assert.equal(doc.parts[1].tasks[0].title, "");
  assert.deepEqual(model.validateDraft(doc), []);
});

test("reads tab-aligned choices and retains unused options in a Word matching table", () => {
  const doc = standard.parseStandard([
    "PART 1 – GRAMMAR",
    "Type: Single Choice",
    "1. Choose the correct answer.",
    "A. first\tC. third",
    "B. second\tD. fourth",
    "2. A. her\tB. she\tC. it\tD. I",
    "PART 2 – VOCABULARY",
    "Type: Matching",
    "New Words\n | Definitions\n |",
    "1. Hobby\n2. Cycle",
    " | a. Đạp xe\nb. Sở thích\nc. Đọc sách\n |",
  ].join("\n"), "ANSWER KEY\nPART 1\n1. C\n2. B\nPART 2\n1. B\n2. A");
  const [first, second] = doc.parts[0].tasks[0].questions;
  assert.deepEqual(first.choices.map(choice => choice.text), ["first", "second", "third", "fourth"]);
  assert.equal(first.correct[0], first.choices[2].id);
  assert.equal(second.correct[0], second.choices[1].id);
  const [matching] = doc.parts[1].tasks;
  assert.deepEqual(matching.bank.map(option => option.text), ["Đạp xe", "Sở thích", "Đọc sách"]);
  assert.equal(matching.questions.length, 2);
  assert.deepEqual(model.validateDraft(doc).filter(issue => issue.part === doc.parts[1].id), []);
  assert.equal(matching.questions[0].correct[0], matching.bank[1].id);
});

test("recognizes Activity and Practice as Task labels without heading styles", () => {
  const doc = standard.parseStandard([
    "PART 1 – GRAMMAR",
    "Activity 1: Choose the correct answer",
    "Description: Choose one answer.",
    "Type: Single Choice",
    "1. Pick one.",
    "A. Yes",
    "B. No",
    "Practice 2: Choose the correct answer",
    "Type: Single Choice",
    "2. Pick one.",
    "A. Yes",
    "B. No",
  ].join("\n"), "ANSWER KEY\nPART 1\n1. A\n2. B");
  assert.deepEqual(doc.parts[0].tasks.map(task => task.questions[0].number), [1, 2]);
});

test("matching keys can require several connections in any order", () => {
  const doc = standard.parseStandard([
    "PART 1 – MATCHING", "Type: Matching",
    "Bank: clean the house | buy warm clothes | ancestor worship | eat hot pot | go to the beach | go celebrate Tet | eat icecream | watch the leaves fall",
    "1. Spring", "2. Summer", "3. Autumn", "4. Winter",
  ].join("\n"), "ANSWER KEY\nPART 1\n1. F, C, A\n2. G, E\n3. H\n4. B, D");
  const [task] = doc.parts[0].tasks;
  const [spring] = task.questions;
  assert.deepEqual(model.validateDraft(doc), []);
  assert.deepEqual(spring.correct, [5, 2, 0].map(index => task.bank[index].id));
  assert.equal(model.checkAnswer(task, spring, [...spring.correct].reverse()), true);
  assert.equal(model.checkAnswer(task, spring, spring.correct.slice(0, 2)), false);
  assert.equal(model.checkAnswer(task, spring, [...spring.correct, task.bank[1].id]), false);
});
