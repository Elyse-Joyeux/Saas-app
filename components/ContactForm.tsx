"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitContact, type ContactState } from "@/lib/actions/contact.actions";

const field = "input h-11 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm";

export default function ContactForm({ defaultName = "", defaultEmail = "" }: { defaultName?: string; defaultEmail?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(submitContact, null);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
        <CheckCircle2 className="size-10 text-cyan-300" aria-hidden="true" />
        <p className="text-lg font-semibold">Message sent</p>
        <p className="max-w-sm text-sm text-slate-400">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          Name
          <input name="name" required maxLength={80} defaultValue={defaultName} className={field} autoComplete="name" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Email
          <input name="email" type="email" required maxLength={254} defaultValue={defaultEmail} className={field} autoComplete="email" />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        Topic
        <select name="topic" className={field} defaultValue="General question">
          <option>General question</option>
          <option>Billing</option>
          <option>Technical problem</option>
          <option>Feedback</option>
          <option>Partnership</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        Message
        <textarea name="message" required minLength={10} maxLength={4000} rows={6} className="input h-auto min-h-36 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 py-3 text-sm" />
      </label>
      <div aria-hidden="true" className="hidden">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>
      {state && !state.ok && <p role="alert" className="text-sm text-red-300">{state.message}</p>}
      <button type="submit" className="btn-primary h-11" disabled={pending}>{pending ? "Sending…" : "Send message"}</button>
    </form>
  );
}
