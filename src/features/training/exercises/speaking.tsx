import { useRef, useState, useEffect } from "react";
export function SpeakingPreview() {
  const recorder = useRef<MediaRecorder | null>(null);
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<
    "idle" | "requesting" | "recording" | "error"
  >("idle");
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (recorder.current) {
        recorder.current.onstop = null;
        recorder.current.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );
  async function record() {
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
      return;
    }
    setStatus("requesting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const release = () => stream?.getTracks().forEach((t) => t.stop());
      if (!alive.current) {
        release();
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        release();
        if (alive.current) {
          setUrl(URL.createObjectURL(new Blob(parts, { type: r.mimeType })));
          setStatus("idle");
        }
      };
      r.start();
      setStatus("recording");
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setStatus("error");
    }
  }
  return (
    <div className="exercise-fields">
      <button
        type="button"
        disabled={status === "requesting"}
        className="exercise-secondary"
        onClick={record}
      >
        {status === "recording" ? "Dừng ghi" : "Ghi âm thử"}
      </button>
      {status === "error" && (
        <small>Không thể mở mic. Kiểm tra quyền ghi âm.</small>
      )}
      {url && <audio controls src={url} style={{ maxWidth: "100%" }} />}
      <small>Chỉ nghe thử trên thiết bị, không lưu bản ghi.</small>
    </div>
  );
}
