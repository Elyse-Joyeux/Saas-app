// Public site settings shared by metadata, robots and sitemap.
export const siteName = "Mentoro";

export const siteDescription =
  "Mentoro is a voice-first learning app. Build an AI companion for any subject and learn by talking with it.";

// Public URL of the site, used in metadata and email links.
// Order: NEXT_PUBLIC_APP_URL, then the Vercel production URL, then the deployment URL, then localhost.
// Empty or invalid values are skipped so a blank variable never breaks the build.
function resolveSiteUrl() {
  const candidates = [
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL,
  ];
  for (const raw of candidates) {
    const value = raw?.trim();
    if (!value) continue;
    const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    try {
      return new URL(withProtocol).origin;
    } catch {
      // try the next one
    }
  }
  return "http://localhost:3000";
}

export const siteUrl = resolveSiteUrl();

// When true, signed-out visitors only see the waitlist (enforced in proxy.ts).
export const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE === "true";
