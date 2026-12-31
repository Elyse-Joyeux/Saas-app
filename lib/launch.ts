// Launch and waitlist settings, read from environment variables.
//
// How the launch date is chosen (first match wins):
//   1. NEXT_PUBLIC_LAUNCH_AT            an exact date, e.g. 2027-01-15T09:00:00Z
//   2. NEXT_PUBLIC_WAITLIST_STARTED_AT + NEXT_PUBLIC_WAITLIST_DAYS
//   3. the build time + NEXT_PUBLIC_WAITLIST_DAYS (resets on every deploy, so set 1 or 2 in production)
// NEXT_PUBLIC_WAITLIST_DAYS defaults to 15.

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string | undefined) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export const waitlistDays = (() => {
  const days = Number(process.env.NEXT_PUBLIC_WAITLIST_DAYS ?? 15);
  return Number.isFinite(days) && days > 0 ? days : 15;
})();

export function getLaunchDate(): Date {
  const exact = parseDate(process.env.NEXT_PUBLIC_LAUNCH_AT);
  if (exact) return exact;

  const start =
    parseDate(process.env.NEXT_PUBLIC_WAITLIST_STARTED_AT) ??
    parseDate(process.env.NEXT_PUBLIC_BUILD_TIME) ??
    new Date(0);
  return new Date(start.getTime() + waitlistDays * DAY_MS);
}

// NEXT_PUBLIC_WAITLIST_MODE=true turns on the pre-launch gate.
export const waitlistMode = process.env.NEXT_PUBLIC_WAITLIST_MODE === "true";

// WAITLIST_AUTO_OPEN=true lifts the gate by itself once the countdown reaches zero.
export const waitlistAutoOpen = process.env.WAITLIST_AUTO_OPEN === "true";

export function isWaitlistGateActive(now = Date.now()) {
  if (!waitlistMode) return false;
  if (waitlistAutoOpen && now >= getLaunchDate().getTime()) return false;
  return true;
}
