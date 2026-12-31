import "server-only";
import { getUser } from "@/lib/auth";

// Comma-separated list of emails allowed into /admin and past the waitlist gate.
export function getAdminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined) {
  if (!email) return false;
  return getAdminEmails().includes(email.toLowerCase());
}

// Returns the signed-in admin's email, or null when the viewer is not an admin.
// The email must be confirmed.
export async function getAdminEmail() {
  const user = await getUser();
  if (!user?.email || !user.emailVerified) return null;
  return isAdminEmail(user.email) ? user.email : null;
}
