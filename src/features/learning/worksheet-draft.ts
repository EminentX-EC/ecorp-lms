import { useEffect, useLayoutEffect, useState } from "react";
import {
  readDraft,
  type Answers,
  type WorksheetDraft,
} from "./worksheet-progress";
export type { WorksheetDraft } from "./worksheet-progress";

export function useWorksheetAnswers(draft?: WorksheetDraft, saved?: Answers) {
  const [answers, setAnswers] = useState<Answers>(
    () => saved ?? readDraft(draft),
  );
  const [saveFailed, setSaveFailed] = useState(false);
  useLayoutEffect(() => {
    if (!draft || saved || !Object.keys(answers).length) return;
    const done = draft.ids.filter((id) => {
      const value = answers[id];
      return Array.isArray(value) ? value.some((v) => v.trim()) : value?.trim();
    }).length;
    try {
      localStorage.setItem(
        draft.key,
        JSON.stringify({
          version: draft.version,
          answers,
          done,
          total: draft.ids.length,
        }),
      );
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [draft, saved, answers]);
  useEffect(() => {
    if (!saveFailed) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    const leave = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("a[href]") &&
        !window.confirm(
          "Chưa lưu được bài trên thiết bị. Rời trang sẽ mất phần vừa nhập. Tiếp tục?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("click", leave, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("click", leave, true);
    };
  }, [saveFailed]);
  function clearDraft() {
    if (draft) {
      try {
        localStorage.removeItem(draft.key);
      } catch {
        /* Already submitted. */
      }
    }
    setSaveFailed(false);
  }
  return { answers, setAnswers, saveFailed, clearDraft };
}
