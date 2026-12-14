import { exerciseScope } from "../lib/model";
import {
  aiConfigured,
  generateWordDraft,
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
  if (!aiConfigured())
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
    const { text, images } = await readWord(content.buffer, scope.data.number);
    const draft = await generateWordDraft(text, scope.data.number);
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
