"use client";

import { useState } from "react";

export default function SentryTestButton() {
  const [status, setStatus] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function sendTestError() {
    setIsSending(true);
    setStatus(null);

    try {
      const response = await fetch("/api/sentry-test-error", { cache: "no-store" });
      const result = await response.json() as { eventId?: string; flushed?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not send the Sentry test event.");

      setStatus(
        result.flushed
          ? `Test event sent. Event ID: ${result.eventId}`
          : `Event queued with ID ${result.eventId}. Sentry did not confirm delivery yet; check the Issues page in a few seconds.`,
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not send the Sentry test event.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <button type="button" className="btn-primary" onClick={sendTestError} disabled={isSending}>
        {isSending ? "Sending…" : "Send test error"}
      </button>
      {status && <p role="status">{status}</p>}
    </div>
  );
}
