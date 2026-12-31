// Public site settings shared by metadata, robots and sitemap.
export const siteName = "Mentoro";

export const siteDescription =
  "Mentoro is a voice-first learning app. Build an AI companion for any subject and learn by talking with it.";

export const siteUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

// When true, signed-out visitors only see the waitlist (enforced in proxy.ts).
export const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE === "true";
