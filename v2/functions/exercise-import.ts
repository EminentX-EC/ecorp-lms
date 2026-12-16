import { parseStandard } from "../lib/standard";
import { exerciseScope } from "../lib/model";
import {
  aiConfigured,
  generateWordDraft,
  reviseContent,
  reviewWorksheet,
  maxWordBytes,
  readWord,
} from "../lib/word-import";
import { createClient } from "@supabase/supabase-js";

import { settings } from "../lib/settings";

export default async function POST(request: Request) {
  const url = new URL(request.url);
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return Response.json({ error: "Yêu cầu không hợp lệ." }, { status: 403 });
  const scope = exerciseScope.safeParse({
    version: url.searchParams.get("version"),
    number: Number(url.searchParams.get("number")),
  });
  if (!scope.success)
    return Response.json({ error: "Lesson không hợp lệ." }, { status: 400 });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const config = settings(request);
  if (!config.auth || !config.key || !config.url)
    return Response.json(
      { error: "Phiên đăng nhập không hợp lệ." },
      { status: 401 },
    );
  const db = createClient(config.url, config.key, {
    global: { headers: { Authorization: config.auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user },
  } = await db.auth.getUser(config.auth.slice(7));
  if (!user)
    return Response.json({ error: "Hãy đăng nhập lại." }, { status: 401 });
  const { data, error } = await db.rpc("training_exercise_document", {
    vid: scope.data.version,
    lesson: scope.data.number,
  });
  if (error || !data)
    return Response.json(
      { error: "Bạn chưa có quyền biên soạn Lesson này." },
      { status: 403 },
    );
  const mode = url.searchParams.get("mode") ?? "ai";
  if (!["standard", "ai", "edit", "review"].includes(mode))
    return Response.json({ error: "Chế độ không hợp lệ." }, { status: 400 });
  if (mode !== "standard" && !aiConfigured())
    return Response.json(
      { error: "Máy chủ chưa cấu hình dịch vụ AI." },
      { status: 503 },
    );
  if (
    !request.body ||
    Number(request.headers.get("content-length")) > maxWordBytes
  )
    return Response.json({ error: "Tệp Word tối đa 4 MB." }, { status: 413 });
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxWordBytes) {
        await reader.cancel();
        return Response.json(
          { error: "Tệp Word tối đa 4 MB." },
          { status: 413 },
        );
      }
      chunks.push(value);
    }
    const content = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      content.set(chunk, offset);
      offset += chunk.length;
    }
    if (mode === "review")
      return Response.json(
        await reviewWorksheet(JSON.parse(new TextDecoder().decode(content))),
      );
    if (mode === "edit") {
      if (size > 300000) throw Error("Chọn phạm vi nhỏ hơn.");
      return Response.json(
        await reviseContent(JSON.parse(new TextDecoder().decode(content))),
      );
    }
    let doc: ArrayBuffer = content.buffer;
    let key: string | undefined;
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const form = await new Response(doc, {
        headers: { "content-type": request.headers.get("content-type")! },
      }).formData();
      const file = form.get("worksheet"),
        answers = form.get("answers");
      if (!(file instanceof Blob)) throw Error("Thiếu file đề.");
      doc = await file.arrayBuffer();
      if (answers instanceof Blob)
        key = (await readWord(await answers.arrayBuffer(), scope.data.number))
          .text;
    }
    const { text, images } = await readWord(doc, scope.data.number, mode === "ai");
    if (key && /^answer\s*key\s*:?$/im.test(text))
      throw Error("Chỉ dùng một nguồn đáp án.");
    const draft =
      mode === "standard"
        ? parseStandard(text, key)
        : await generateWordDraft(
            key ? text + "\nANSWER KEY\n" + key : text,
            scope.data.number,
          );
    if (images && draft.parts[0]?.tasks[0])
      draft.parts[0].tasks[0].needsReview = (
        "Kiểm tra và chèn lại " +
        images +
        " ảnh trong Word trước khi dùng. " +
        (draft.parts[0].tasks[0].needsReview ?? "")
      )
        .trim()
        .slice(0, 500);
    return Response.json({ draft, images });
  } catch (error) {
    const message =
      error instanceof Error &&
      !["SyntaxError", "ZodError", "TimeoutError"].includes(error.name)
        ? error.message
        : "Chưa thể đọc bản nháp. Kiểm tra định dạng Word hoặc thử lại.";
    return Response.json({ error: message }, { status: 422 });
  } finally {
    reader.releaseLock();
  }
}
