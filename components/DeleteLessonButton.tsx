"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteLesson } from "@/lib/actions/lesson.actions";

export default function DeleteLessonButton({ id, redirectTo }: { id: string; redirectTo?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Delete this lesson and its transcript? This cannot be undone.")) return;
          setError(null);
          startTransition(async () => {
            try {
              await deleteLesson(id);
              if (redirectTo) router.push(redirectTo);
              else router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not delete the lesson.");
            }
          });
        }}
        className="inline-flex items-center gap-1.5 rounded-[0.8rem] border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-red-400/60 hover:text-red-300 disabled:opacity-50"
        aria-label="Delete lesson"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <p role="alert" className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
