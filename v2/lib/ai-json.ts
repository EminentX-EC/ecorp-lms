export class AiHttpError extends Error {
  constructor(readonly status: number, readonly quotaExhausted = false) {
    super("Dịch vụ AI chưa phân tích được tệp. Kiểm tra cấu hình hoặc thử lại.");
  }
}

export function aiConfigured() {
  return Boolean(
    process.env.ECORP_AI_ENDPOINT &&
    process.env.ECORP_AI_KEY &&
    process.env.ECORP_AI_MODEL,
  );
}

export async function requestJson(
  system: string,
  text: string,
  config = {
    endpoint: process.env.ECORP_AI_ENDPOINT!,
    key: process.env.ECORP_AI_KEY!,
    model: process.env.ECORP_AI_MODEL!,
  },
): Promise<unknown> {
  const address = new URL(config.endpoint);
  if (address.protocol !== "https:" || address.username || address.password)
    throw Error("Địa chỉ dịch vụ AI phải dùng HTTPS.");
  const response = await fetch(address, {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(23000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.key}`,
    },
    body: JSON.stringify({
      model: config.model,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: text },
      ],
    }),
  });
  if (!response.ok) {
    const details = response.status === 429 ? await response.json().catch(() => null) : null;
    throw new AiHttpError(response.status, details?.error?.code === "insufficient_quota");
  }
  const result = await response.json();
  const raw = result?.choices?.[0]?.message?.content;
  if (typeof raw !== "string" || raw.length > 400000)
    throw Error("Bản nháp AI thiếu nội dung hoặc quá lớn.");
  return JSON.parse(raw);
}
