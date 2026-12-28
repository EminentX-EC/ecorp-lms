"use client";
import { displayScore } from "@/lib/score";
import { ContentLoader } from "@/components/loading";
import { useEffect, useRef, useState } from "react";
import { RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { loadHomeworkState, resetHomework } from "./homework-reset-action";
export function HomeworkReset({
  eid,
  sid,
  name,
  lesson,
  value,
  available = true,
}: {
  eid: string;
  sid: string;
  name: string;
  lesson: string;
  value: number | null;
  available?: boolean;
}) {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <button type="button" className="homework-cell" disabled={!available}
        aria-label={`Bài tập ${name}, ${lesson}`} onClick={() => setOpened(true)}>
        {displayScore(value)}
      </button>
      {opened && <ResetDialog eid={eid} sid={sid} name={name} lesson={lesson}
        value={value} dismiss={() => setOpened(false)} />}
    </>
  );
}

function ResetDialog({eid,sid,name,lesson,value,dismiss}: {
  eid:string; sid:string; name:string; lesson:string; value:number|null; dismiss:()=>void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    nonce = useRef("");
  const [state, setState] = useState<{
      has_submission: boolean;
      status: string;
    } | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [confirm, setConfirm] = useState(false),
    [done, setDone] = useState(false);
  useEffect(() => { void open(); }, []);
  async function open() {
    ref.current?.showModal();
    nonce.current = crypto.randomUUID();
    setError("");
    setConfirm(false);
    setDone(false);
    setState(null);
    try {
      setState(await loadHomeworkState(eid, sid));
    } catch {
      setError("Không thể tải trạng thái bài tập.");
    }
  }
  async function reset() {
    if (!confirm) {
      setConfirm(true);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const r = await resetHomework(eid, sid, nonce.current);
      if (r.error) {
        setError(r.error);
        return;
      }
      setDone(true);
      ref.current?.close();
      window.dispatchEvent(new Event("ecorp-homework-reset"));
    } catch {
      setError("Kết nối gián đoạn. Thử lại để kiểm tra trạng thái reset.");
    } finally {
      setBusy(false);
    }
  }
  const label =
    state?.status === "completed"
      ? "Đã hoàn thành"
      : state?.status === "not_completed"
        ? state.has_submission ? "Chưa đạt" : "Chưa làm"
        : state?.status === "pending_grading"
          ? "Chờ chấm"
          : state?.status === "locked"
            ? "Locked"
            : "Chưa làm";
  return (
    <>
      <dialog onClose={dismiss}
        ref={ref}
        className="care-dialog attendance-dialog"
        aria-label="Reset Homework"
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <header>
          <RefreshCw />
          <div>
            <h2>{lesson}</h2>
            <p>{name}</p>
          </div>
          <button
            disabled={busy}
            aria-label="Đóng Reset Homework"
            onClick={() => ref.current?.close()}
          >
            <X />
          </button>
        </header>
        <div className="attendance-detail-body">
          {state ? (
            <p>{label}{value !== null && !done ? ` · Điểm ${displayScore(value)}/10` : ""}</p>
          ) : error ? null : <ContentLoader label="Đang tải" compact />}
          {done ? (
            <p role="status">Đã reset. Học viên có thể làm lại bài tập.</p>
          ) : (
            confirm && (
              <p>
                Bài cũ được lưu lịch sử. Xác nhận cho học viên làm lại bài tập
                của buổi này?
              </p>
            )
          )}
          {error && <p role="alert">{error}</p>}
          <footer>
            <div>
              {confirm && !done && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => setConfirm(false)}
                >
                  Hủy
                </Button>
              )}
              <Button
                disabled={busy || !state?.has_submission || done}
                onClick={() => void reset()}
              >
                {busy ? "Đang reset…" : "Reset Homework"}
              </Button>
            </div>
          </footer>
        </div>
      </dialog>
    </>
  );
}
