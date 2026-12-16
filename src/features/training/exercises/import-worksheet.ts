import { readWord } from "../../../../v2/lib/word-reader";
import { parseStandard } from "../../../../v2/lib/standard";

async function readFile(file: File, lesson: number) {
  try {
    return await readWord(await file.arrayBuffer(), lesson);
  } catch (error) {
    const reason =
      error instanceof Error ? error.message : "Không đọc được tệp.";
    throw new Error(file.name + " · " + reason);
  }
}

export async function importWorksheet(
  file: File,
  answers: File | null,
  scope: { version: string; number: number },
) {
  const { text, images } = await readFile(file, scope.number);
  const key = answers
    ? (await readFile(answers, scope.number)).text
    : undefined;
  try {
    const draft = parseStandard(text, key);
    const first = draft.parts[0]?.tasks[0];
    if (images && first)
      first.needsReview = (
        "Kiểm tra và chèn lại " +
        images +
        " ảnh trong Word trước khi dùng. " +
        (first.needsReview ?? "")
      )
        .trim()
        .slice(0, 500);
    return { draft, images, usedAI: false };
  } catch (error) {
    // Clearly structured documents with invalid keys need correction, not guessed keys.
    if (error instanceof Error && /đáp án|Answer Key|nguồn đáp án/i.test(error.message)) throw error;
  }
  const body = new FormData();
  body.append("worksheet", file);
  if (answers) body.append("answers", answers);
  const query = new URLSearchParams({
    version: scope.version,
    number: String(scope.number),
    mode: "ai",
  });
  const { teacherRequest } = await import("@v2/session");
  const response = await teacherRequest(
    "/.netlify/functions/exercise-import?" + query,
    body,
  );
  const result = await response.json().catch(() => null);
  if (response.ok && result?.draft)
    return { draft: result.draft, images: result.images, usedAI: true };
  throw new Error(
    result?.error || "Dịch vụ phân tích Word chưa phản hồi. Vui lòng thử lại.",
  );
}
