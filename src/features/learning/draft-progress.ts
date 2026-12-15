export function lessonDraftKey(user: string, id: string, attempt = "initial") {
  return `ecorp-live-lesson-v1:${user}:${id}${attempt === "initial" ? "" : ":" + attempt}`;
}
export function draftProgress(key: string | null) {
  if (!key || typeof window === "undefined") return null;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (!saved || saved.submitted) return null;
    const { done, total } = saved;
    return Number.isInteger(total) &&
      Number.isInteger(done) &&
      done > 0 &&
      total >= done
      ? { done: Number(done), total: Number(total) }
      : null;
  } catch {
    return null;
  }
}
