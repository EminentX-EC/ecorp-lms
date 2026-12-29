"use client";
import { createPortal } from "react-dom";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Camera, LockKeyhole, X, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveAvatar, changePassword } from "./actions";
import { MAX_AVATAR_BYTES, passwordIssue } from "./avatar";
import { AccountAvatar, useAccountAvatar } from "./account-context";

export function AccountControls({
  children,
  trigger,
  name = "",
}: {
  children?: ReactNode;
  name?: string;
  trigger?: (open: (mode: "avatar" | "password") => void) => ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const [mode, setMode] = useState<"avatar" | "password">("avatar");
  const [busy, setBusy] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const [visible, setVisible] = useState(false);
  const [file, setFile] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => setSuccess(""), 4200);
    return () => clearTimeout(timer);
  }, [success]);
  const selection = useRef(0);
  const { setUrl } = useAccountAvatar();
  function open(next: "avatar" | "password") {
    selection.current++;
    setPreparing(false);
    setMode(next);
    setError("");
    setSuccess("");
    setFile(null);
    setPreview(null);
    setVisible(false);
    formRef.current?.reset();
    ref.current?.showModal();
  }
  function close() {
    if (!busy) {
      selection.current++;
      ref.current?.close();
      formRef.current?.reset();
      setFile(null);
      setPreview(null);
    }
  }
  async function choose(source?: File) {
    const request = ++selection.current;
    setFile(null);
    setPreview(null);
    setError("");
    if (!source) return;
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(source.type) ||
      source.size > 10 * 1024 * 1024
    ) {
      setError("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10 MB.");
      return;
    }
    setPreparing(true);
    try {
      const image = await createImageBitmap(source);
      try {
        if (image.width * image.height > 40_000_000) throw new Error();
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const context = canvas.getContext("2d");
        if (!context) throw new Error();
        const side = Math.min(image.width, image.height);
        context.drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          512,
          512,
        );
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", 0.88),
        );
        if (!blob || blob.size > MAX_AVATAR_BYTES || blob.type !== "image/webp")
          throw new Error();
        const reader = new FileReader();
        const url = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (request === selection.current) {
          setFile(blob);
          setPreview(url);
        }
      } finally {
        image.close();
      }
    } catch {
      if (request === selection.current)
        setError("Không đọc được ảnh. Vui lòng chọn ảnh khác.");
    } finally {
      if (request === selection.current) setPreparing(false);
    }
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || preparing) return;
    setError("");
    const form = new FormData(event.currentTarget);
    if (mode === "password") {
      const issue = passwordIssue(
        String(form.get("current") ?? ""),
        String(form.get("password") ?? ""),
        String(form.get("confirmation") ?? ""),
      );
      if (issue) {
        setError(issue);
        return;
      }
    } else {
      if (!file) {
        setError("Vui lòng chọn ảnh đại diện.");
        return;
      }
      form.set("avatar", file, "avatar.webp");
    }
    setBusy(true);
    try {
      if (mode === "avatar") {
        const result = await saveAvatar(form);
        if (result.error) {
          setError(result.error);
          return;
        }
        if (result.url) setUrl(result.url);
        setSuccess("Đã cập nhật ảnh đại diện.");
      } else {
        const result = await changePassword(form);
        if (result.error) {
          setError(result.error);
          return;
        }
        setSuccess(
          "Đã đổi mật khẩu. Hãy dùng mật khẩu mới cho lần đăng nhập tiếp theo.",
        );
      }
      ref.current?.close();
      formRef.current?.reset();
      setFile(null);
      setPreview(null);
    } catch {
      setError("Kết nối bị gián đoạn. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {trigger ? (
        trigger(open)
      ) : (
        <div className="profile-actions">
          <button type="button" onClick={() => open("avatar")}>
            <Camera size={18} />
            Đổi ảnh đại diện
          </button>
          <button type="button" onClick={() => open("password")}>
            <LockKeyhole size={18} />
            Đổi mật khẩu
          </button>
          {children}
        </div>
      )}
      {success && (
        <p
          className={trigger ? "account-toast" : "account-success"}
          role="status"
        >
          {success}
        </p>
      )}
      {typeof document !== "undefined" &&
        createPortal(
          <dialog
            className="account-dialog"
            ref={ref}
            aria-labelledby={titleId}
            onCancel={(e) => {
              if (busy) e.preventDefault();
              else close();
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <header className="crm-avatar-heading">
              {mode === "avatar" ? <Camera /> : <LockKeyhole />}
              <h2 id={titleId}>
                {mode === "avatar" ? "Đổi ảnh đại diện" : "Đổi mật khẩu"}
              </h2>
              <button
                type="button"
                className="crm-avatar-close"
                aria-label="Đóng"
                onClick={close}
                disabled={busy}
              >
                <X />
              </button>
            </header>
            <form ref={formRef} onSubmit={submit} aria-busy={busy || preparing}>
              <fieldset
                className={mode === "avatar" ? "crm-avatar-body" : ""}
                disabled={busy}
              >
                {mode === "avatar" ? (
                  <>
                    {preview ? (
                      <img
                        className="crm-avatar-preview"
                        src={preview}
                        alt="Xem trước ảnh đại diện"
                      />
                    ) : (
                      <AccountAvatar
                        className="crm-avatar-preview"
                        name={name || "EC"}
                      />
                    )}
                    <label className="crm-avatar-upload">
                      Chọn ảnh
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => void choose(e.target.files?.[0])}
                      />
                    </label>
                    <small>
                      JPG, PNG hoặc WebP · Tối đa 10 MB · Cắt vuông ở giữa
                    </small>
                    {preparing && <p role="status">Đang xử lý ảnh…</p>}
                  </>
                ) : (
                  <>
                    <p>Mật khẩu mới có ít nhất 8 ký tự.</p>
                    {[
                      ["current", "Mật khẩu hiện tại"],
                      ["password", "Mật khẩu mới"],
                      ["confirmation", "Nhập lại mật khẩu mới"],
                    ].map(([name, label]) => (
                      <label key={name} className="password-field">
                        <span>{label}</span>
                        <input
                          placeholder=" "
                          name={name}
                          type={visible ? "text" : "password"}
                          autoComplete={
                            name === "current"
                              ? "current-password"
                              : "new-password"
                          }
                          required
                          minLength={name === "current" ? 1 : 8}
                          maxLength={name === "current" ? 1024 : 72}
                        />
                      </label>
                    ))}
                    <button
                      className="account-visibility"
                      type="button"
                      aria-pressed={visible}
                      onClick={() => setVisible(!visible)}
                    >
                      {visible ? <EyeOff size={16} /> : <Eye size={16} />}{" "}
                      {visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    </button>
                  </>
                )}
              </fieldset>
              {error && (
                <p className="account-error" role="alert">
                  {error}
                </p>
              )}
              <footer className="crm-avatar-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={close}
                  disabled={busy}
                >
                  Hủy
                </Button>
                <Button
                  type="submit"
                  disabled={busy || preparing || (mode === "avatar" && !file)}
                >
                  {busy ? "Đang lưu…" : "Lưu thay đổi"}
                </Button>
              </footer>
            </form>
          </dialog>,
          document.body,
        )}
    </>
  );
}
