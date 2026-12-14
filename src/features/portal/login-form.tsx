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
    <form
      onInvalid={(event) => {
        const field = event.target;
        if (field instanceof HTMLInputElement)
          field.setCustomValidity(
            field.name === "email"
              ? "Enter a valid email address."
              : "Enter your password.",
          );
      }}
      onInput={(event) => {
        if (event.target instanceof HTMLInputElement)
          event.target.setCustomValidity("");
      }}
      action={action}
      className="ecorp-signin-form"
      aria-busy={pending}
    >
      <div className="ecorp-field">
        <label htmlFor="ecorp-email">Email address</label>
        <div className="ecorp-input-wrap">
          <Mail size={19} aria-hidden="true" />
          <input
            id="ecorp-email"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Email address"
            maxLength={254}
            required
          />
        </div>
      </div>
      <div className="ecorp-field">
        <label htmlFor="ecorp-password">Password</label>
        <div className="ecorp-input-wrap">
          <LockKeyhole size={19} aria-hidden="true" />
          <input
            id="ecorp-password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Password"
            maxLength={1024}
            required
          />
          <button
            type="button"
            className="ecorp-password-toggle"
            onClick={() => setVisible(!visible)}
            aria-label={visible ? "Hide password" : "Show password"}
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
            "Your account has been disabled. Please contact your administrator."}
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
            Signing in…
          </>
        ) : (
          <>
            Sign in
            <ArrowRight size={19} aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  );
}
