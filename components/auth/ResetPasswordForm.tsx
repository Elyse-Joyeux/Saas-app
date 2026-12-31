"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updatePassword, type AuthState } from "@/lib/actions/auth.actions";
import { Field, FormMessage, PasswordInput } from "./fields";

export default function ResetPasswordForm({ submitLabel = "Save new password", doneHref = "/companions" }: { submitLabel?: string; doneHref?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, null);
  if (state?.ok) {
    return (
      <div className="flex flex-col gap-3">
        <FormMessage state={state} />
        <Link href={doneHref} className="btn-primary h-11">Continue</Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="New password" hint="At least 8 characters, with a letter and a number.">
        <PasswordInput name="password" autoComplete="new-password" />
      </Field>
      <Field label="Confirm new password">
        <PasswordInput name="confirm" autoComplete="new-password" />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary h-11">{pending ? "Saving…" : submitLabel}</button>
    </form>
  );
}
