"use client";
import { useActionState } from "react";
import { Button } from "./ui/button";
export type ActionState = { error?: string; success?: string };
export function ActionForm({
  action,
  children,
  label,
}: {
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  label: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  return (
    <form action={dispatch} className="space-y-5">
      {children}
      {state.error && (
        <p className="notice error" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="notice" role="status">
          {state.success}
        </p>
      )}
      <Button disabled={pending} type="submit">
        {pending ? "Đang xử lý…" : label}
      </Button>
    </form>
  );
}
