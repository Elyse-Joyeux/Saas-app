"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInWithPassword, type AuthState } from "@/lib/actions/auth.actions";
import GoogleButton from "./GoogleButton";
import { Field, FormMessage, PasswordInput, inputClass } from "./fields";

// Shown once Google is enabled in Supabase (Authentication → Providers).
const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE === "true";

export default function SignInForm({ next, error }: { next: string; error?: string }) {
  const [state, action, pending] = useActionState<AuthState, FormData>(signInWithPassword, error ? { ok: false, message: error } : null);
  const q = next !== "/companions" ? `?redirect_url=${encodeURIComponent(next)}` : "";
  return (
    <div className="flex flex-col gap-5">
      {googleEnabled && (
        <>
          <GoogleButton next={next} />
          <div className="flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-white/10" />or<span className="h-px flex-1 bg-white/10" /></div>
        </>
      )}
      <form action={action} className="flex flex-col gap-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email address">
          <input key={state?.email ?? ""} name="email" type="email" required autoComplete="email" placeholder="you@example.com" defaultValue={state?.email ?? ""} className={inputClass} />
        </Field>
        <Field label="Password">
          <PasswordInput name="password" autoComplete="current-password" />
        </Field>
        <Link href="/forgot-password" className="-mt-2 self-end text-xs text-cyan-300 hover:text-cyan-200">Forgot password?</Link>
        <FormMessage state={state} />
        <button type="submit" disabled={pending} className="btn-primary h-11">{pending ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="text-center text-sm text-slate-400">
        Don&apos;t have an account? <Link href={`/sign-up${q}`} className="font-semibold text-cyan-300 hover:text-cyan-200">Sign up</Link>
      </p>
    </div>
  );
}
