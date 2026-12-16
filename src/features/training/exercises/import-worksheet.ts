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
  useAI: boolean,
) {
  let fallback = "";
  if (useAI) {
    const body = new FormData();
    body.append("worksheet", file);
    if (answers) body.append("answers", answers);
    const query = new URLSearchParams({
      version: scope.version,
      number: String(scope.number),
      mode: "ai",
    });
    try {
      const { teacherRequest } = await import("@v2/session");
      const response = await teacherRequest(
        "/.netlify/functions/exercise-import?" + query,
        body,
      );
      const result = await response.json().catch(() => null);
      if (response.ok && result?.draft)
        return { draft: result.draft, images: result.images, fallback };
      if ([401, 403].includes(response.status))
        throw new Error(
          result?.error || "Kiểm tra phiên đăng nhập và quyền soạn bài.",
        );
      fallback = result?.error || "Dịch vụ AI chưa phản hồi.";
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      fallback = "Không kết nối được dịch vụ AI.";
    }
  }
  try {
    const { text, images } = await readFile(file, scope.number);
    const key = answers
      ? (await readFile(answers, scope.number)).text
      : undefined;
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
    return {
      draft,
      images,
      fallback:
        fallback &&
        "Đã nhập theo mẫu ECORP trên thiết bị. AI chưa rà soát nội dung.",
    };
  } catch (error) {
    const reason =
      error instanceof Error && error.name === "Error"
        ? error.message
        : "Kiểm tra nội dung, số câu và dạng bài trong Word.";
    throw new Error(fallback ? fallback + " " + reason : reason);
  }
}
