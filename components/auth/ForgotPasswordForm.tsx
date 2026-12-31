"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type AuthState } from "@/lib/actions/auth.actions";
import { Field, FormMessage, inputClass } from "./fields";

export default function ForgotPasswordForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email address">
        <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={inputClass} />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary h-11">{pending ? "Sending…" : "Send reset link"}</button>
      <Link href="/sign-in" className="text-center text-sm text-cyan-300 hover:text-cyan-200">Back to sign in</Link>
    </form>
  );
}
