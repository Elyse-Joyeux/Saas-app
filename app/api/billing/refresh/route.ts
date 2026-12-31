import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { billingTag } from "@/lib/billing";

// Clears the cached plan after checkout or the portal, then continues.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const raw = searchParams.get("next") ?? "/settings/billing";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/settings/billing";
  const user = await getUser();
  if (user) revalidateTag(billingTag(user.id), { expire: 0 });
  return NextResponse.redirect(new URL(next, origin));
}
