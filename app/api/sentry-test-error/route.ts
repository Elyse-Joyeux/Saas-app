import * as Sentry from "@sentry/nextjs";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const eventId = Sentry.captureException(
    new Error(`Sentry manual test ${new Date().toISOString()}`),
  );
  const flushed = await Sentry.flush(10_000);

  return Response.json({ eventId, flushed });
}
