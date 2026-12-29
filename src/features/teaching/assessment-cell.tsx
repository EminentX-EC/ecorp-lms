import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { db } from "@v2/session";

export function AssessmentCell({
  eid,
  column,
  name,
  value,
}: {
  eid: string;
  column: string;
  name: string;
  value: number | null | undefined;
}) {
  const key = column === "Midterm" ? "mid" : "final";
  const [draft, setDraft] = useState<string | null>(null);
  const [saved, setSaved] = useState(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const cancel = useRef(false);
  useEffect(() => setSaved(value), [value]);

  async function save(raw: string) {
    if (cancel.current) {
      cancel.current = false;
      return;
    }
    if (draft === null || busy) return;
    const text = raw.trim().replace(",", ".");
    const score = Number(text);
    if (!/^\d+(\.\d+)?$/.test(text) || score > 10) {
      setError("Nhập điểm từ 0 đến 10");
      return;
    }
    if (score === saved) {
      setDraft(null);
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (!db) throw Error();
      const result = await db.rpc("save_assessments", {
        eid,
        values_json: { [key]: score },
      });
      if (result.error) throw result.error;
      setSaved(score);
      setDraft(null);
      window.dispatchEvent(new Event("ecorp-exam-saved"));
    } catch {
      setError("Chưa lưu được. Nhấn Enter để thử lại");
    } finally {
      setBusy(false);
    }
  }
  return (
    <label className="teacher-assessment-cell">
      <input
        aria-label={`Nhập điểm ${column} · ${name}`}
        data-exam={key}
        disabled={busy}
        inputMode="decimal"
        enterKeyHint="next"
        autoComplete="off"
        value={draft ?? saved ?? ""}
        placeholder={busy ? "…" : "—"}
        aria-invalid={!!error}
        title={error || `${column} · ${name}`}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          setError("");
        }}
        onBlur={(e) => void save(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            cancel.current = true;
            setDraft(null);
            setError("");
            e.currentTarget.blur();
          }
          if (e.key === "Enter") {
            e.preventDefault();
            const el = e.currentTarget;
            const next = el
              .closest("tr")
              ?.nextElementSibling?.querySelector<HTMLInputElement>(
                `input[data-exam="${key}"]`,
              );
            if (next && !next.disabled) next.focus();
            else el.blur();
          }
        }}
      />
      <Pencil size={12} aria-hidden="true" />
      {error && (
        <span role="alert" className="sr-only">
          {name} · {column} · {error}
        </span>
      )}
    </label>
  );
}
