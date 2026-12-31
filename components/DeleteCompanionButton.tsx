"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { deleteCompanion } from "@/lib/actions/companion.actions";

export default function DeleteCompanionButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Delete this companion? This cannot be undone.")) return;
          setError(null);
          startTransition(async () => {
            try {
              await deleteCompanion(id);
              router.push("/my-journey");
              router.refresh();
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not delete the companion.");
            }
          });
        }}
        className="inline-flex items-center gap-1.5 rounded-[0.8rem] border border-white/10 px-3 py-2 text-xs text-slate-300 transition hover:border-red-400/60 hover:text-red-300 disabled:opacity-50"
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {pending ? "Deleting…" : "Delete"}
      </button>
      {error && <span role="alert" className="max-w-64 text-right text-xs text-red-300">{error}</span>}
    </span>
  );
}
