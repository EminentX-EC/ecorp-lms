"use client";

import { useActionState, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { login } from "@/app/actions";
import type { ActionState } from "@/components/action-form";

export function LoginForm({
  disabledAccount = false,
  signIn = login,
}: {
  disabledAccount?: boolean;
  signIn?: typeof login;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(
    signIn,
    {},
  );
  const [visible, setVisible] = useState(false);
  return (
    <form action={action} className="ecorp-signin-form" aria-busy={pending}>
      <div className="ecorp-field">
        <label htmlFor="ecorp-email">Email</label>
        <div className="ecorp-input-wrap">
          <Mail size={19} aria-hidden="true" />
          <input
            id="ecorp-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Email đăng nhập"
            maxLength={254}
            required
          />
        </div>
      </div>
      <div className="ecorp-field">
        <label htmlFor="ecorp-password">Mật khẩu</label>
        <div className="ecorp-input-wrap">
          <LockKeyhole size={19} aria-hidden="true" />
          <input
            id="ecorp-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Mật khẩu"
            maxLength={1024}
            required
          />
          <button
            type="button"
            className="ecorp-password-toggle"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={visible}
            aria-controls="ecorp-password"
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      </div>
      {(state.error || disabledAccount) && (
        <p className="ecorp-signin-error" role="alert">
          {state.error ||
            "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên."}
        </p>
      )}
      <button
        type="submit"
        className="ecorp-signin-submit primary"
        disabled={pending}
      >
        {pending ? (
          <>
            <LoaderCircle
              size={19}
              className="ecorp-loading"
              aria-hidden="true"
            />
            Đang đăng nhập…
          </>
        ) : (
          <>
            Đăng nhập
            <ArrowRight size={19} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
