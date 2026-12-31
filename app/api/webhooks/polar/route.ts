import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { webhooks } from "@polar-sh/sdk/2026-10";
import { billingTag } from "@/lib/billing";

// Polar webhook: when a subscription or order changes, clear that learner's
// cached plan so the change shows up right away.
export async function POST(request: NextRequest) {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 });

  const body = await request.text();
  let event;
  try {
    event = await webhooks.validateEvent(
      body,
      {
        "webhook-id": request.headers.get("webhook-id") ?? "",
        "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
        "webhook-signature": request.headers.get("webhook-signature") ?? "",
      },
      secret,
    );
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
    }
    // Event types this app doesn't use: acknowledge so Polar stops retrying.
    return NextResponse.json({ received: true, ignored: true });
  }

  const data = (event as unknown as { data?: Record<string, unknown> }).data ?? {};
  const customer = (data.customer ?? null) as { external_id?: string | null } | null;
  const externalId =
    customer?.external_id ??
    (typeof data.external_id === "string" ? data.external_id : null) ??
    (typeof data.external_customer_id === "string" ? data.external_customer_id : null);
  if (externalId) revalidateTag(billingTag(externalId), { expire: 0 });

  return NextResponse.json({ received: true });
}
