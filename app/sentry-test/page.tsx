import { notFound } from "next/navigation";
import SentryTestButton from "./SentryTestButton";

export default function SentryTestPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return (
    <main className="flex max-w-xl flex-col gap-4">
      <h1>Sentry test</h1>
      <p>Send a labeled test exception to the configured Sentry project.</p>
      <SentryTestButton />
    </main>
  );
}
