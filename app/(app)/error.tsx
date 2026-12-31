"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <main className="min-h-[60vh] items-center justify-center text-center">
      <div className="surface-card flex max-w-md flex-col items-center gap-4 p-8">
        <h1 className="text-2xl">Something went wrong</h1>
        <p className="text-sm text-slate-400">
          We couldn&apos;t load this page. The error has been reported. Try again, or come back in a minute.
        </p>
        {error.digest && <p className="text-xs text-slate-500">Reference: {error.digest}</p>}
        <button type="button" onClick={reset} className="btn-primary h-11 px-6">
          Try again
        </button>
      </div>
    </main>
  );
}
