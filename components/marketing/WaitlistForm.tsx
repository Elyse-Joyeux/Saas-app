"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, CheckCircle2, ChevronDown, Copy, Loader2 } from "lucide-react";
import { joinWaitlist, type WaitlistState } from "@/lib/actions/waitlist.actions";

const initialState: WaitlistState = { status: "idle", message: "" };

const roles = [
  { value: "", label: "I am a… (optional)" },
  { value: "student", label: "Student" },
  { value: "parent", label: "Parent" },
  { value: "teacher", label: "Teacher or tutor" },
  { value: "professional", label: "Working professional" },
  { value: "school", label: "School or team" },
  { value: "other", label: "Something else" },
];

function ShareLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? `/waitlist?ref=${code}` : `${window.location.origin}/waitlist?ref=${code}`;
  const shareText = encodeURIComponent("I just joined the Mentoro waitlist, a voice-first AI learning companion. Join me:");

  return (
    <div className="mt-4 flex flex-col gap-3 text-left">
      <p className="text-sm text-slate-300">Invite friends with your link to get access sooner.</p>
      <div className="flex gap-2">
        <label htmlFor="referral-link" className="sr-only">
          Your invite link
        </label>
        <input id="referral-link" readOnly value={url} className="input h-11 flex-1 text-slate-300" onFocus={(e) => e.target.select()} />
        <button
          type="button"
          className="btn-signin h-11 shrink-0"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <a
          className="btn-ghost h-10"
          target="_blank"
          rel="noopener noreferrer"
          href={`https://twitter.com/intent/tweet?text=${shareText}&url=${encodeURIComponent(url)}`}
        >
          Share on X
        </a>
        <a
          className="btn-ghost h-10"
          target="_blank"
          rel="noopener noreferrer"
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
        >
          Share on LinkedIn
        </a>
        <a className="btn-ghost h-10" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${shareText}%20${encodeURIComponent(url)}`}>
          Share on WhatsApp
        </a>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? "Invite link copied" : ""}
      </span>
    </div>
  );
}

export default function WaitlistForm({ id = "join" }: { id?: string }) {
  const [state, formAction, pending] = useActionState(joinWaitlist, initialState);
  const params = useSearchParams();
  const intent = params.get("intent");
  const isDemo = intent === "demo";

  if (state.status === "success") {
    return (
      <div id={id} className="mx-auto w-full max-w-xl scroll-mt-28">
        <div role="status" className="glow-frame rounded-2xl px-5 py-5 text-center sm:px-6">
          <p className="flex items-center justify-center gap-2 font-semibold text-white">
            <CheckCircle2 className="size-5 shrink-0 text-cyan-300" aria-hidden="true" />
            {state.name ? `Thanks, ${state.name}!` : "You're in!"}
          </p>
          {state.position ? (
            <p className="mt-2 text-slate-300">
              You are <span className="font-bold text-cyan-300">#{state.position}</span> on the waitlist.
            </p>
          ) : null}
          <p className="mt-1 text-sm text-slate-400">{state.message}</p>
          {state.referralCode ? <ShareLink code={state.referralCode} /> : null}
        </div>
      </div>
    );
  }

  const hasError = state.status === "error";

  return (
    <div id={id} className="mx-auto w-full max-w-xl scroll-mt-28">
      <form action={formAction} className="flex w-full flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor="waitlist-name" className="text-xs font-semibold text-slate-300">
              First name <span className="font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="waitlist-name"
              name="name"
              type="text"
              maxLength={80}
              autoComplete="given-name"
              placeholder="Ada"
              defaultValue={state.name ?? ""}
              className="input h-12"
            />
          </div>
          <div className="flex flex-col gap-1.5 text-left">
            <label htmlFor="waitlist-role" className="text-xs font-semibold text-slate-300">
              Who is it for?
            </label>
            <div className="relative">
              <select
                id="waitlist-role"
                name="role"
                defaultValue={isDemo ? "school" : ""}
                className="input h-12 cursor-pointer appearance-none pr-10"
              >
                {roles.map((role) => (
                  <option key={role.value} value={role.value} className="bg-[#0f1838]">
                    {role.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 text-left">
          <label htmlFor="waitlist-email" className="text-xs font-semibold text-slate-300">
            Email address
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="waitlist-email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              defaultValue={state.email ?? ""}
              aria-invalid={hasError}
              aria-describedby={hasError ? "waitlist-error" : "waitlist-note"}
              className="input h-12 flex-1"
            />
            <button type="submit" disabled={pending} className="btn-primary h-12 min-w-44 px-6">
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Joining…
                </>
              ) : isDemo ? (
                "Request a demo"
              ) : (
                "Join the waitlist"
              )}
            </button>
          </div>
        </div>
        <input type="hidden" name="ref" value={params.get("ref") ?? ""} />
        <input type="hidden" name="intent" value={intent ?? ""} />
        <input type="hidden" name="utm_source" value={params.get("utm_source") ?? ""} />
        <input type="hidden" name="utm_medium" value={params.get("utm_medium") ?? ""} />
        <input type="hidden" name="utm_campaign" value={params.get("utm_campaign") ?? ""} />
        {/* Honeypot field. Hidden from people and assistive tech; bots tend to fill it. */}
        <div className="hidden" aria-hidden="true">
          <label htmlFor="waitlist-company">Company</label>
          <input id="waitlist-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
        </div>
      </form>
      <p id="waitlist-error" role="alert" className="mt-2 min-h-5 text-left text-sm text-rose-300">
        {hasError ? state.message : ""}
      </p>
      <p id="waitlist-note" className="text-left text-xs text-slate-500">
        By joining you agree to our{" "}
        <a href="/terms" className="underline hover:text-slate-300">
          terms
        </a>{" "}
        and{" "}
        <a href="/privacy" className="underline hover:text-slate-300">
          privacy policy
        </a>
        . Unsubscribe any time.
      </p>
    </div>
  );
}
