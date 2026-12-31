"use client";

import { useActionState, useState } from "react";
import { changeEmail, deleteAccount, signOutEverywhere, updateProfile, type AccountState } from "@/lib/actions/account.actions";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { Field, FormMessage, inputClass } from "@/components/auth/fields";

export function ProfileForm({ firstName, lastName }: { firstName: string; lastName: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(updateProfile, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="First name"><input name="firstName" defaultValue={firstName} required maxLength={50} className={inputClass} autoComplete="given-name" /></Field>
        <Field label="Last name"><input name="lastName" defaultValue={lastName} maxLength={50} className={inputClass} autoComplete="family-name" /></Field>
      </div>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-primary self-start">{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(changeEmail, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Email address"><input name="email" type="email" defaultValue={email} required className={inputClass} autoComplete="email" /></Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending} className="btn-ghost self-start">{pending ? "Sending…" : "Change email"}</button>
    </form>
  );
}

export function PasswordForm() {
  return <ResetPasswordForm submitLabel="Update password" doneHref="/settings/account" />;
}

export function SessionsForm() {
  return (
    <form action={signOutEverywhere}>
      <button type="submit" className="btn-ghost">Sign out of all devices</button>
    </form>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<AccountState, FormData>(deleteAccount, null);
  const [typed, setTyped] = useState("");
  return (
    <form action={action} className="flex flex-col gap-3">
      <p className="text-sm text-slate-400">This permanently deletes your account, companions, lesson history and settings. It can&apos;t be undone.</p>
      <Field label='Type DELETE to confirm'>
        <input name="confirm" value={typed} onChange={(e) => setTyped(e.target.value)} className={inputClass} autoComplete="off" />
      </Field>
      <FormMessage state={state} />
      <button type="submit" disabled={pending || typed !== "DELETE"} className="self-start rounded-[0.8rem] bg-[#93000f] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b30014] disabled:cursor-not-allowed disabled:opacity-50">
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
