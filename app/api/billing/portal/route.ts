import * as Sentry from "@sentry/nextjs";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { getPolar } from "@/lib/billing";

// Opens Polar's customer portal: change or cancel plan, payment method, invoices.
export async function GET(request: NextRequest) {
  const { origin } = request.nextUrl;
  const user = await getUser();
  if (!user) return NextResponse.redirect(new URL("/sign-in?redirect_url=/settings/billing", origin));
  const polar = getPolar();
  if (!polar) return NextResponse.redirect(new URL("/settings/billing?portal=unavailable", origin));
  try {
    const session = await polar.customerSessions.create({
      external_customer_id: user.id,
      return_url: `${origin}/api/billing/refresh?next=/settings/billing`,
    });
    return NextResponse.redirect(session.customer_portal_url, 303);
  } catch (error) {
    // Usually a Polar token without the needed scopes, or a sandbox/production mix-up.
    Sentry.captureException(error, { tags: { area: "billing" } });
    // No Polar customer yet (never subscribed).
    return NextResponse.redirect(new URL("/settings/billing?portal=none", origin));
  }
}
