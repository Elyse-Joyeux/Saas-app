import "server-only";
import { currentUser } from "@clerk/nextjs/server";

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
export async function getAdminEmail() {
  const user = await currentUser();
  if (!user) return null;
  const emails = user.emailAddresses
    .filter((address) => address.verification?.status === "verified")
    .map((address) => address.emailAddress);
  return emails.find(isAdminEmail) ?? null;
}
