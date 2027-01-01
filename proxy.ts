import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isWaitlistGateActive } from "@/lib/launch";

// 1. Keeps the Supabase Auth session fresh (rotates cookies when needed).
// 2. Pre-launch gate. While NEXT_PUBLIC_WAITLIST_MODE=true (and, with
//    WAITLIST_AUTO_OPEN=true, until the countdown ends), every visitor lands on
//    /waitlist. Only the pages below stay reachable. Signed-in accounts whose
//    confirmed email is in ADMIN_EMAILS (the team) can use the whole app.
const openDuringWaitlist = [
  "/waitlist",
  "/sign-in",
  "/sign-up",
  "/forgot-password",
  "/reset-password",
  "/auth",
  "/privacy",
  "/terms",
  "/pricing",
  "/help",
  "/contact",
  "/feedback",
  "/admin",
  "/api/health",
  "/api/waitlist",
  "/api/cron",
  "/api/webhooks",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
  "/icon",
];

function isOpenDuringWaitlist(pathname: string) {
  return openDuringWaitlist.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

const adminEmails = (process.env.ADMIN_EMAILS ?? "")
  .split(",")
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean);

export default async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const { pathname } = request.nextUrl;

  // Webhooks and cron jobs don't use sessions.
  if (pathname.startsWith("/api/webhooks") || pathname.startsWith("/api/cron")) return response;

  let user: { email?: string; email_confirmed_at?: string } | null = null;
  if (url && key) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (toSet) => {
          for (const { name, value } of toSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of toSet) response.cookies.set(name, value, options);
        },
      },
    });
    // getUser() verifies the session with Supabase and refreshes it if needed.
    const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    user = data.user;
  }

  if (!isWaitlistGateActive() || isOpenDuringWaitlist(pathname)) return response;

  const isAdmin = Boolean(user?.email && user.email_confirmed_at && adminEmails.includes(user.email.toLowerCase()));
  if (isAdmin) return response;

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Mentoro has not launched yet." }, { status: 403 });
  }
  const target = new URL("/waitlist", request.url);
  // Keep referral and campaign parameters when sending visitors to the waitlist.
  for (const name of ["ref", "utm_source", "utm_medium", "utm_campaign", "intent"]) {
    const value = request.nextUrl.searchParams.get(name);
    if (value) target.searchParams.set(name, value);
  }
  const redirect = NextResponse.redirect(target, 307);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
