"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/lib/types";
import { primaryButton } from "./ui";

export function ConfirmButton({
  children,
  message,
  className,
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

export function SubmitButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button className={className ?? primaryButton} disabled={pending}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function StateForm({
  action,
  children,
  className,
  resetOnSuccess = false,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (resetOnSuccess && state.message) ref.current?.reset();
  }, [resetOnSuccess, state]);

  return (
    <form ref={ref} action={formAction} className={className}>
      {state.error ? <p className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{state.error}</p> : null}
      {state.message ? <p className="rounded-2xl bg-pine-soft px-3 py-2 text-sm text-pine">{state.message}</p> : null}
      {children}
    </form>
  );
}
