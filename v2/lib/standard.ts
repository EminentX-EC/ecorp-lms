import { underlineSegments } from "../../src/features/training/exercises/underline";
import { partPattern, isTaskLine, keyPattern, questionPattern, taskPattern, explicitTaskPattern } from "./word-structure";
import { embedListeningAudio } from "./listening-media";
import { writingLimits } from "./writing-limits";
import {
  exerciseSchema,
  formats,
  newChoice,
  newPart,
  newQuestion,
  newTask,
  type Part,
  type Task,
  type Question,
  type Kind,
} from "./model";
type Format = keyof typeof formats;
export const escapeText = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const normalize = (s: string) => s.toLowerCase().replace(/[\s/–-]+/g, "");
const lines = (s: string) =>
  s
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
function groups(data: string[], startsGroup: (line: string) => boolean) {
  const out: string[][] = [];
  for (const line of data) {
    if (startsGroup(line)) out.push([]);
    if (!out.length)
      throw Error("Cần tiêu đề PART trước dòng “" + line.slice(0, 60) + "”.");
    out.at(-1)!.push(line);
  }
  return out;
}
function keyMap(data: string[]) {
  const map = new Map<string, string>();
  let part = "";
  for (const line of data) {
    const match = line.match(partPattern);
    if (match) {
      part = match[1];
      continue;
    }
    if (keyPattern.test(line) || isTaskLine(line)) continue;
    const m = line.match(questionPattern);
    if (!part || !m)
      throw Error(
        "Answer Key cần ghi rõ PART và số câu. Kiểm tra “" +
          line.slice(0, 60) +
          "”.",
      );
    const id = part + "." + Number(m[1]);
    if (map.has(id)) throw Error("Trùng đáp án Part " + id);
    map.set(id, m[2].trim());
  }
  return map;
}
function answer(t: Task, q: Question, raw: string, part: string) {
  if (!raw || raw === "—") return;
  if (q.kind === "writing" || q.kind === "speaking") {
    if (/^(ai|self|manual|rubric)$/i.test(raw) || (q.kind === "writing" && raw === "word_count"))
      q.grading = raw.toLowerCase() as Question["grading"];
    else q.needsReview = "Kiểm tra hướng dẫn chấm tự luận.";
    return;
  }
  if (q.kind === "gap") {
    q.accepted = raw.split(/\s+\/\s+/).map((x) => x.trim());
    return;
  }
  const options = ["bank", "match"].includes(q.kind) ? t.bank : q.choices;
  for (const label of raw.split(/\s*[,>]\s*/)) {
    const item =
      options.find((c) => c.text.toLowerCase() === label.toLowerCase()) ??
      (/^[a-z]$/i.test(label)
        ? options[label.toUpperCase().charCodeAt(0) - 65]
        : undefined);
    if (!item || q.correct.includes(item.id))
      throw Error(`Đáp án không khớp ở Part ${part}, câu ${q.number} (mục ${label}).`);
    q.correct.push(item.id);
  }
}
function inferFormat(rows: string[]): Format | undefined {
  const instruction = rows
    .filter(line => /^(?:description|instructions?)\s*:/i.test(line))
    .join(" ");
  const text = rows.join("\n");
  const inlineGap = /\(\d+\)\s*_{2,}/.test(text);
  const bank = rows.some(line => /^bank\s*:/i.test(line));
  if (bank && inlineGap && !/correct form|change the form|word formation/i.test(instruction))
    return "Word Bank";
  if (bank && !inlineGap && /\bmatch(?:ing)?\b/i.test(instruction))
    return "Matching";
  if (inlineGap && !bank) return / \| /.test(text) ? "Table Completion" : "Gap Filling";
  if (/^(?:Minimum|Maximum) words:\s*\d+$/im.test(text) || /\bwrite\b.{0,100}\b\d+.{0,16}\bwords\b/i.test(instruction))
    return "Writing";
  if (/\btrue\b.*\bfalse\b.*\bnot given\b/i.test(instruction)) return "True False Not Given";
  if (/\byes\b.*\bno\b.*\bnot given\b/i.test(instruction)) return "Yes No Not Given";
  if (/^B[.)]\s+\S/m.test(text)) {
    if (/choose\s+(?:two|three|four|[2-4]|all)\b/i.test(instruction)) return "Multiple Choice";
    if (/choose\s+(?:one|the\s+(?:correct|best)\s+(?:answer|option))\b/i.test(instruction)) return "Single Choice";
  }
}
function splitChoiceLine(line: string): string[] {
  const question = questionPattern.exec(line);
  const value = question ? question[2] : line;
  if (!/^[A-Z][.)]\s+/i.test(value)) return [line];
  const choices = value.split(/(?:\t+| {2,})(?=[A-Z][.)]\s+)/i);
  if (choices.length < 2 || new Set(choices.map(choice => choice[0].toUpperCase())).size !== choices.length)
    return [line];
  return question ? [question[1] + ".", ...choices] : choices;
}

function matchingTable(rows: string[]) {
  if (!rows.some(line => /\s\||^\|/.test(line)) || rows.some(line => /^bank:/i.test(line))) return null;
  const items = rows.flatMap(line => line.split(/\s*\|\s*/)).map(line => line.trim()).filter(Boolean);
  const options = items.flatMap(line => {
    const match = /^([A-Z])[.)]\s+(.+)$/i.exec(line);
    return match ? [{ line, label: match[1].toUpperCase(), text: match[2] }] : [];
  });
  if (!items.some(line => questionPattern.test(line)) || options.length < 2 ||
      !options.every((option, i) => option.label.charCodeAt(0) === 65 + i)) return null;
  const labels = new Set(options.map(option => option.line));
  return { rows: items.filter(line => !labels.has(line)), bank: options.map(option => newChoice(option.text)) };
}

function parseTask(
  rows: string[],
  implicit: boolean,
  part: string,
  keys: Map<string, string>,
  seen: Set<number>,
) {
  const task = newTask();
  task.implicit = implicit;
  task.title = implicit ? "" : rows.shift()!.replace(/^\[Heading 3\] /i, "");
  if (rows.filter((x) => /^type\s*:/i.test(x)).length > 1)
    throw Error("Mỗi Task hoặc Part độc lập chỉ có một dòng Type.");
  const typeRow = rows.find((x) => /^type\s*:/i.test(x));
  const format = typeRow ? (Object.keys(formats) as Format[]).find(
    (k) => normalize(k) === normalize(typeRow?.split(":")[1] ?? ""),
  ) : inferFormat(rows);
  if (!format)
    throw Error(
      "Part " +
        part +
        " · " +
        task.title +
        " thiếu Type hoặc dạng bài chưa hỗ trợ.",
    );
  task.format = format;
  const [kind, layout, ...fixed] = formats[format];
  task.layout = layout as Task["layout"];
  let q: Question | undefined;
  const labeledOptions = new Map<Question, Map<string, string>>();
  let minWords = 0,
    maxWords = 0;
  function add(n: number, prompt: string) {
    if (!n || seen.has(n))
      throw Error("Trùng hoặc sai số câu " + n + " trong Part " + part + ".");
    seen.add(n);
    const question = {
      ...newQuestion(kind as Kind),
      number: n,
      prompt,
      minWords,
      maxWords,
      choices: fixed.map(newChoice),
    };
    task.questions.push(question);
    return question;
  }
  const tableMatch = kind === "match" ? matchingTable(rows) : null;
  if (tableMatch) task.bank = tableMatch.bank;
  const input = tableMatch?.rows ?? (["single", "multiple", "order"].includes(kind) ? rows.flatMap(splitChoiceLine) : rows);
  for (const line of input) {
    if (/^type\s*:/i.test(line)) continue;
    const words = line.match(/^(Minimum|Maximum) words:\s*(\d+)$/i);
    if (words) {
      if (/^min/i.test(words[1])) minWords = +words[2];
      else maxWords = +words[2];
      continue;
    }
    if (/^bank:/i.test(line)) {
      const items = line.slice(5).split("|").map(item => item.trim());
      const labeled = items.every((item, index) => index < 26 && item.startsWith(String.fromCharCode(65 + index) + ". "));
      task.bank = items.map(item => newChoice(labeled ? item.slice(3) : item));
      continue;
    }
    const description = line.match(
      /^(?:task\s+)?(?:description|instructions?|mô tả|hướng dẫn)\s*:\s*(.*)$/i,
    );
    if (!task.questions.length && description) {
      task.instructions = [task.instructions, description[1]]
        .filter(Boolean)
        .join("\n");
      continue;
    }
    if (layout === "passage" || layout === "table") {
      if (/\[\[|\]\]/.test(line))
        throw Error("Dùng (1) ______ để tạo ô trống.");
      const body = line.replace(
        /\((\d+)\)\s*_{2,}/g,
        (_, n) => "[[" + add(+n, "").id + "]]",
      );
      task.body += (task.body ? "\n" : "") + body;
      continue;
    }
    const m = line.match(questionPattern);
    if (m) {
      q = add(+m[1], m[2]);
      continue;
    }
    const choice = line.match(/^([A-Z])[.)]\s+(.+)$/i);
    if (q && choice && ["single", "multiple", "order"].includes(kind)) {
      const options = labeledOptions.get(q) ?? new Map<string, string>();
      const label = choice[1].toUpperCase();
      if (options.has(label))
        throw Error(`Part ${part}, câu ${q.number} lặp lựa chọn ${label}.`);
      options.set(label, choice[2]);
      labeledOptions.set(q, options);
      continue;
    }
    if (q) q.prompt += "\n" + line;
    else task.instructions += (task.instructions ? "\n" : "") + line;
  }
  if ((kind === "match" || kind === "bank") && !task.bank.length)
    task.needsReview = "Bổ sung Bank dùng chung.";
  if (!task.instructions && task.questions.some(question => !question.prompt.trim()) &&
      ["single", "multiple"].includes(kind)) {
    const direction = task.title.replace(/^(?:exercise|task)\s+\d+\s*[:.–—-]\s*/i, "");
    if (/^(?:odd one out|listen\b|choose\b|select\b|identify\b)/i.test(direction))
      task.instructions = direction;
  }
  if (!task.questions.length && kind === "writing" && task.title && minWords > 0) {
    const candidates = [...keys].filter(([id, value]) => id.startsWith(part + ".") && value === "word_count");
    if (candidates.length === 1) {
      const number = Number(candidates[0][0].split(".")[1]);
      if (!seen.has(number)) add(number, task.title.replace(/^(?:exercise|task)\s+\d+\s*[:.–—-]\s*/i, ""));
    }
  }
  if (!task.questions.length)
    throw Error(
      "Part " + part + " · " + task.title + " chưa nhận diện được câu hỏi.",
    );
  for (const item of task.questions) {
    const options = labeledOptions.get(item);
    if (options) {
      const ordered = [...options].sort(([a], [b]) => a.localeCompare(b));
      if (item.choices.length || !ordered.every(([label], index) => label.charCodeAt(0) === 65 + index))
        throw Error(`Kiểm tra các nhãn lựa chọn ở Part ${part}, câu ${item.number}.`);
      item.choices = ordered.map(([, value]) => newChoice(value));
    }
    const id = part + "." + item.number;
    answer(task, item, keys.get(id) ?? "", part);
    if (item.kind === "writing" && !item.minWords && !item.maxWords) {
      Object.assign(item, writingLimits([item.prompt, task.instructions, task.title].join("\n")));
    }
    keys.delete(id);
  }
  return task;
}
export function parseStandard(text: string, separate?: string) {
  const all = lines(
    text.replace(/\n \| /g, " | ").replace(/ \| (?=\n|$)/g, ""),
  );
  const markedTitles = new Set(all.flatMap(line =>
    taskPattern.test(line) ? [line.replace(taskPattern, "")] : [],
  ));
  const content = all.filter(line => !markedTitles.has(line));
  const start = content.findIndex((s) => partPattern.test(s));
  if (start < 0) throw Error("Không tìm thấy PART trong Word.");
  const split = content.findIndex((s) => keyPattern.test(s));
  if (
    split < 0 &&
    content.some((s) => /^(answer[s]?\s*key|answers|đáp án)\b/i.test(s))
  )
    throw Error("Ghi ANSWER KEY trên một dòng riêng.");
  if (separate && split >= 0)
    throw Error("Đề đã có Answer Key. Chỉ dùng một nguồn đáp án.");
  const keys = keyMap(
    separate ? lines(separate) : split < 0 ? [] : content.slice(split + 1),
  );
  const ids = new Set<string>();
  const parts: Part[] = groups(
    content.slice(start, split < 0 ? undefined : split),
    line => partPattern.test(line),
  ).map((rows) => {
    const p = newPart();
    p.title = rows.shift()!;
    const id = p.title.match(partPattern)![1];
    if (ids.has(id)) throw Error("Trùng PART " + id);
    ids.add(id);
    const seen = new Set<number>();
    for (const [index, line] of rows.entries()) {
      if (!taskPattern.test(line)) continue;
      const title = line.replace(taskPattern, "");
      if (!explicitTaskPattern.test(title) && !/^type\s*:/i.test(rows[index + 1] ?? "") &&
          !/\b(?:task|exercise|bài tập)\b/i.test(title)) rows[index] = title;
    }
    let first = rows.findIndex(
      (x) => isTaskLine(x) || /^type\s*:/i.test(x),
    );
    if (first < 0) {
      first = rows.findIndex(line => /^(?:description|instructions?|bank|minimum words|maximum words)\s*:/i.test(line)
        || questionPattern.test(line) || /\(\d+\)\s*_{2,}/.test(line));
    }
    if (first < 0) throw Error("Cần Type hoặc câu hỏi cho " + p.title);
    const source = rows.slice(0, first);
    const implicit = !isTaskLine(rows[first]);
    if (implicit && rows.some((x) => isTaskLine(x)))
      throw Error("Chọn Type ở từng Task khi Part có nhiều Task.");
    const blocks = implicit ? [rows.slice(first)] : groups(rows.slice(first), isTaskLine);
    // Reading documents often put the shared passage after the Task heading
    // and Type. Only move prose for a single list-format block.
    if (blocks.length === 1 && /reading|bài đọc/i.test(p.title)) {
      const block = blocks[0];
      const firstQuestion = block.findIndex(line => questionPattern.test(line));
      const declared = block.find(line => /^type\s*:/i.test(line));
      const listChoice = declared && /^(?:Single Choice|Multiple Choice|True False Not Given|Yes No Not Given)$/i.test(declared.split(":")[1]?.trim() ?? "");
      if (firstQuestion > 0 && listChoice) {
        const prose = block.slice(implicit ? 0 : 1, firstQuestion).filter(line =>
          !/^(?:type|description|instructions?|mô tả|hướng dẫn)\s*:/i.test(line));
        if (prose.some(line => line.length >= 100)) {
          source.push(...prose);
          blocks[0] = block.filter((line, index) => index >= firstQuestion || !prose.includes(line));
        }
      }
    }
    p.html = source.map(line =>
      "<p>" + underlineSegments(line).map(({ text, underlined }) =>
        underlined ? "<u>" + escapeText(text) + "</u>" : escapeText(text),
      ).join("") + "</p>",
    ).join("");
    if (/listening|bài nghe/i.test(p.title) || rows.some(x => /listen to/i.test(x))) p.html = embedListeningAudio(p.html);
    p.tasks = blocks.map(block => parseTask(block, implicit, id, keys, seen));
    return p;
  });
  if (keys.size)
    throw Error(
      "Đáp án thừa hoặc sai số câu ở Part " + keys.keys().next().value,
    );
  return exerciseSchema.parse({ parts });
}
