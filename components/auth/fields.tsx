"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export const inputClass =
  "h-11 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm text-white placeholder:text-slate-500 outline-none focus:border-cyan-300/50";

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-xs font-semibold text-white">
      {label}
      {children}
      {hint && <span className="font-normal text-slate-500">{hint}</span>}
    </label>
  );
}

export function PasswordInput({ name, autoComplete, placeholder }: { name: string; autoComplete: string; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} placeholder={placeholder} className={`${inputClass} pr-11`} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-white"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </span>
  );
}

export function FormMessage({ state }: { state: { ok: boolean; message: string } | null }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-[0.8rem] px-3 py-2 text-sm ${state.ok ? "bg-emerald-400/10 text-emerald-200" : "bg-red-400/10 text-red-200"}`}>
      {state.message}
    </p>
  );
}
