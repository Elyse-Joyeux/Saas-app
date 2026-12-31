import { clerkClient, clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isWaitlistGateActive } from "@/lib/launch";

// Pre-launch gate. While NEXT_PUBLIC_WAITLIST_MODE=true (and, with
// WAITLIST_AUTO_OPEN=true, until the countdown ends), every visitor lands on
// /waitlist. Only the pages below stay reachable. Signed-in accounts whose
// email is in ADMIN_EMAILS (the team) can use the whole app as normal.
const openDuringWaitlist = [
  "/waitlist",
  "/sign-in",
  "/privacy",
  "/terms",
  "/pricing",
  "/help",
  "/contact",
  "/admin",
  "/api/cron",
  "/api/health",
  "/api/waitlist",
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

async function isAdmin(userId: string) {
  if (adminEmails.length === 0) return false;
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    return user.emailAddresses.some(
      (address) =>
        address.verification?.status === "verified" && adminEmails.includes(address.emailAddress.toLowerCase()),
    );
  } catch {
    return false;
  }
}

export default clerkMiddleware(async (auth, request) => {
  const { pathname } = request.nextUrl;
  if (!isWaitlistGateActive() || isOpenDuringWaitlist(pathname)) return;

  const { userId } = await auth();
  if (userId && (await isAdmin(userId))) return;

  const url = new URL("/waitlist", request.url);
  // Keep referral and campaign parameters when sending visitors to the waitlist.
  for (const key of ["ref", "utm_source", "utm_medium", "utm_campaign", "intent"]) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) url.searchParams.set(key, value);
  }
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Mentoro has not launched yet." }, { status: 403 });
  }
  return NextResponse.redirect(url, 307);
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
