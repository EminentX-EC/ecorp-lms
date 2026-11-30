"use client";
import { useActionState } from "react";
import { LockKeyhole, LockKeyholeOpen, LoaderCircle } from "lucide-react";
import type { ActionState } from "@/components/action-form";
const unavailable = async (): Promise<ActionState> => ({});
export function AssignmentUnlock({
  action = unavailable,
  opened = false,
  disabled = false,
}: {
  action?: (state: ActionState, form: FormData) => Promise<ActionState>;
  opened?: boolean;
  disabled?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const unlocked = opened || Boolean(state.success);
  return (
    <form action={dispatch} className="teacher-unlock-form">
      <button
        type="submit"
        className="teacher-unlock"
        data-opened={unlocked}
        disabled={disabled || unlocked || pending}
      >
        {pending ? (
          <LoaderCircle size={17} className="animate-spin" />
        ) : unlocked ? (
          <LockKeyholeOpen size={17} />
        ) : (
          <LockKeyhole size={17} />
        )}
        {pending ? "Đang mở…" : unlocked ? "Unlocked" : "Unlock"}
      </button>
      {state.error && (
        <p role="alert" className="teacher-unlock-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
