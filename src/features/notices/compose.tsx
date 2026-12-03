"use client";
import type { NoticeSender } from "@/features/portal/notice-source";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Bell, X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { sendClassNotice } from "./actions";
import { useRouter } from "next/navigation";
export function ComposeClassNotice({
  classId,
  className,
  sender,
}: {
  classId: string;
  className: string;
  sender: NoticeSender;
}) {
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => setHost(document.querySelector(".live-portal")), []);
  const ref = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null),
    titleId = useId(),
    router = useRouter();
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false),
    [nonce, setNonce] = useState("");
  function open() {
    form.current?.reset();
    setNonce(crypto.randomUUID());
    setError("");
    setSent(false);
    ref.current?.showModal();
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const r = await sendClassNotice(classId, new FormData(e.currentTarget));
      if (r.error) setError(r.error);
      else {
        setSent(true);
        router.refresh();
      }
    } catch {
      setError("Kết nối gián đoạn. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <button type="button" onClick={open}>
        <span>
          <Bell size={20} />
        </span>
        Thông báo
      </button>
      {host &&
        createPortal(
          <dialog
            ref={ref}
            className="care-dialog notice-compose"
            aria-labelledby={titleId}
            onCancel={(e) => {
              if (pending) e.preventDefault();
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !pending)
                ref.current?.close();
            }}
          >
            <header>
              <Bell size={24} />
              <div>
                <h2 id={titleId}>Thông báo từ {sender}</h2>
                <p>Lớp {className}</p>
              </div>
              <button
                type="button"
                aria-label="Đóng thông báo"
                disabled={pending}
                onClick={() => ref.current?.close()}
              >
                <X size={20} />
              </button>
            </header>
            <form ref={form} onSubmit={submit}>
              <input type="hidden" name="nonce" value={nonce} />
              {sent ? (
                <p role="status">Đã gửi thông báo tới lớp {className}.</p>
              ) : (
                <>
                  <fieldset
                    disabled={pending}
                    className="notice-compose-fields"
                  >
                    <label>
                      Tiêu đề
                      <input name="title" maxLength={160} required autoFocus />
                    </label>
                    <label>
                      Nội dung
                      <textarea
                        name="body"
                        rows={6}
                        maxLength={5000}
                        required
                      />
                    </label>
                  </fieldset>
                  {error && (
                    <p role="alert" className="notice error">
                      {error}
                    </p>
                  )}
                </>
              )}
              <footer>
                <div>
                  <Button
                    variant="outline"
                    type="button"
                    disabled={pending}
                    onClick={() => ref.current?.close()}
                  >
                    {sent ? "Đóng" : "Hủy"}
                  </Button>
                  {!sent && (
                    <Button type="submit" disabled={pending}>
                      <Send size={16} />
                      {pending ? "Đang gửi…" : "Gửi thông báo"}
                    </Button>
                  )}
                </div>
              </footer>
            </form>
          </dialog>,
          host,
        )}
    </>
  );
}
