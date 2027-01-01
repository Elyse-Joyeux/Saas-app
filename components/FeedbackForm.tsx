"use client";

import { useActionState, useState } from "react";
import { Bug, CheckCircle2, Heart, Lightbulb, MessageSquare, Sparkles, Star } from "lucide-react";
import { submitFeedback, type FeedbackState } from "@/lib/actions/feedback.actions";
import { FEEDBACK_KIND_LABELS, FEEDBACK_KINDS, type FeedbackKind } from "@/lib/feedback";
import { cn } from "@/lib/utils";

const field = "input h-11 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 text-sm";

const ICONS: Record<FeedbackKind, typeof Bug> = {
  bug: Bug,
  improvement: Sparkles,
  feature: Lightbulb,
  praise: Heart,
  other: MessageSquare,
};

const PROMPTS: Record<FeedbackKind, { title: string; message: string }> = {
  bug: { title: "e.g. Lesson stops after a few seconds", message: "What did you do, what did you expect, and what happened instead? Your browser and device help too." },
  improvement: { title: "e.g. Make transcripts searchable", message: "What could work better, and why would it help you?" },
  feature: { title: "e.g. Quiz me at the end of a lesson", message: "Describe the feature and how you'd use it." },
  praise: { title: "e.g. The history companion is amazing", message: "Tell us what you enjoy. We'd love to hear it!" },
  other: { title: "A short summary", message: "Tell us anything on your mind." },
};

type Props = { signedIn: boolean; defaultKind?: FeedbackKind; pageUrl?: string };

export default function FeedbackForm({ signedIn, defaultKind = "bug", pageUrl = "" }: Props) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(submitFeedback, null);
  const [kind, setKind] = useState<FeedbackKind>(defaultKind);
  const [rating, setRating] = useState(0);

  if (state?.ok) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
        <CheckCircle2 className="size-10 text-cyan-300" aria-hidden="true" />
        <p className="text-lg font-semibold">Feedback sent</p>
        <p className="max-w-sm text-sm text-slate-400">{state.message}</p>
        <button type="button" className="btn-ghost mt-2" onClick={() => window.location.reload()}>Send more feedback</button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm">What would you like to share?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {FEEDBACK_KINDS.map((k) => {
            const Icon = ICONS[k];
            return (
              <label
                key={k}
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-1.5 rounded-[0.8rem] border px-2 py-3 text-center text-xs transition",
                  kind === k ? "border-cyan-300/70 bg-cyan-300/10 text-white" : "border-white/10 text-slate-300 hover:border-white/25",
                )}
              >
                <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="sr-only" />
                <Icon className={cn("size-5", kind === k ? "text-cyan-300" : "text-slate-400")} aria-hidden="true" />
                {FEEDBACK_KIND_LABELS[k]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm">
        Title
        <input name="title" required minLength={4} maxLength={140} placeholder={PROMPTS[kind].title} className={field} />
      </label>

      <label className="flex flex-col gap-1.5 text-sm">
        Details
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          placeholder={PROMPTS[kind].message}
          className="input h-auto min-h-36 w-full rounded-[0.8rem] border border-white/10 bg-[#040a28] px-4 py-3 text-sm"
        />
      </label>

      <div className="flex flex-col gap-1.5 text-sm">
        <span id="rating-label">How is Mentoro so far? <span className="text-slate-500">(optional)</span></span>
        <div className="flex gap-1" role="radiogroup" aria-labelledby="rating-label">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setRating(rating === n ? 0 : n)}
              className="rounded-md p-1 hover:bg-white/5"
            >
              <Star className={cn("size-6", n <= rating ? "fill-cyan-300 text-cyan-300" : "text-slate-600")} aria-hidden="true" />
            </button>
          ))}
        </div>
        {rating > 0 && <input type="hidden" name="rating" value={rating} />}
      </div>

      {!signedIn && (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            Name <span className="text-slate-500">(optional)</span>
            <input name="name" maxLength={80} className={field} autoComplete="name" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            Email <span className="text-slate-500">(optional, so we can reply)</span>
            <input name="email" type="email" maxLength={254} className={field} autoComplete="email" />
          </label>
        </div>
      )}

      <input type="hidden" name="pageUrl" value={pageUrl} />
      <div aria-hidden="true" className="hidden">
        <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
      </div>

      {state && !state.ok && <p role="alert" className="text-sm text-red-300">{state.message}</p>}
      <button type="submit" className="btn-primary h-11" disabled={pending}>{pending ? "Sending…" : "Send feedback"}</button>
    </form>
  );
}
