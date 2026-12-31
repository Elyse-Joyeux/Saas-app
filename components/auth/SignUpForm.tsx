"use client";

import Link from "next/link";
import { useActionState } from "react";
import { MailCheck } from "lucide-react";
import { signUpWithPassword, type AuthState } from "@/lib/actions/auth.actions";
import GoogleButton from "./GoogleButton";
import { Field, FormMessage, PasswordInput, inputClass } from "./fields";

// Shown once Google is enabled in Supabase (Authentication → Providers).
const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";

export default function SignUpForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signUpWithPassword, null);
  const q = next !== "/companions" ? `?redirect_url=${encodeURIComponent(next)}` : "";

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 text-center" role="status">
        <MailCheck className="size-10 text-cyan-300" aria-hidden="true" />
        <p className="font-semibold">Check your email</p>
        <p className="text-sm text-slate-400">{state.message}</p>
        <Link href="/sign-in" className="btn-ghost mt-2">Back to sign in</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <GoogleButton next={next} label="Sign up with Google" />
          <div className="flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
        </>
      )}
      <form key={state ? `${state.email}|${state.message}` : "new"} action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name">
            <input name="firstName" required maxLength={50} autoComplete="given-name" defaultValue={state?.firstName ?? ""} className={inputClass} />
          </Field>
          <Field label="Last name">
            <input name="lastName" maxLength={50} autoComplete="family-name" defaultValue={state?.lastName ?? ""} className={inputClass} />
          </Field>
        </div>
        <Field label="Email address">
          <input name="email" type="email" required autoComplete="email" placeholder="you@example.com" defaultValue={state?.email ?? ""} className={inputClass} />
        </Field>
        <Field label="Password" hint="At least 8 characters, with a letter and a number.">
          <PasswordInput name="password" autoComplete="new-password" />
        </Field>
        <label className="flex items-start gap-2 text-xs text-slate-400">
          <input type="checkbox" name="terms" required className="mt-0.5 accent-cyan-300" />
          <span>I agree to the <Link href="/terms" className="text-cyan-300 underline">Terms</Link> and <Link href="/privacy" className="text-cyan-300 underline">Privacy Policy</Link>.</span>
        </label>
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className="btn-primary h-11">{pending ? "Creating account…" : "Create account"}</button>
      </form>
      <p className="text-center text-sm text-slate-400">
        Already have an account? <Link href={`/sign-in${q}`} className="font-semibold text-cyan-300 hover:text-cyan-200">Sign in</Link>
      </p>
    </div>
  );
}
