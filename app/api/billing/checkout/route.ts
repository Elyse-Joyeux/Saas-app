import * as Sentry from "@sentry/nextjs";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { getBilling, getPolar, getProductId } from "@/lib/billing";

// GET /api/billing/checkout?plan=core|pro&interval=month|year
// Sends the learner to Polar's hosted checkout for that plan.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const plan = searchParams.get("plan") === "pro" ? "pro" : searchParams.get("plan") === "core" ? "core" : null;
  const interval = searchParams.get("interval") === "year" ? "year" : "month";
  if (!plan) return NextResponse.redirect(new URL("/pricing", origin));

  const user = await getUser();
  if (!user) {
    const back = `/api/billing/checkout?plan=${plan}&interval=${interval}`;
    return NextResponse.redirect(new URL(`/sign-in?redirect_url=${encodeURIComponent(back)}`, origin));
  }

  const polar = getPolar();
  const productId = getProductId(plan, interval);
  if (!polar || !productId) {
    return NextResponse.redirect(new URL("/pricing?billing=unavailable", origin));
  }

  // Already subscribed: change plans in the customer portal instead of buying twice.
  const billing = await getBilling(user.id);
  if (billing.plan !== "basic") return NextResponse.redirect(new URL("/api/billing/portal", origin));

  try {
    const checkout = await polar.checkouts.create({
      products: [productId],
      external_customer_id: user.id,
      customer_email: user.email ?? undefined,
      customer_name: user.fullName ?? undefined,
      success_url: `${origin}/api/billing/refresh?next=${encodeURIComponent("/settings/billing?checkout=success")}`,
      return_url: `${origin}/pricing`,
      metadata: { plan, interval },
    });
    return NextResponse.redirect(checkout.url, 303);
  } catch (error) {
    // Usually a Polar token without the needed scopes, or a sandbox/production mix-up.
    Sentry.captureException(error, { tags: { area: "billing" } });
    return NextResponse.redirect(new URL("/pricing?billing=error", origin));
  }
}
