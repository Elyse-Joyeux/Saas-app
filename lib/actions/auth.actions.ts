"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";
import { siteUrl } from "@/lib/site";
import { isAdminEmail } from "@/lib/admin";
import { isWaitlistGateActive } from "@/lib/launch";

export type AuthState = { ok: boolean; message: string; email?: string; firstName?: string; lastName?: string } | null;

// Only allow redirects to paths on this site.
function safeNext(value: FormDataEntryValue | string | null | undefined, fallback = "/") {
  const v = typeof value === "string" ? value : "";
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v : fallback;
}

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : siteUrl;
}

function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Wrong email or password.";
  if (m.includes("email not confirmed")) return "Confirm your email first. Check your inbox for the link.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with this email already exists. Sign in instead.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a minute and try again.";
  if (m.includes("password should be") || m.includes("weak")) return "Choose a stronger password (at least 8 characters, with letters and numbers).";
  if (m.includes("sending") && m.includes("email")) return "We couldn't send the email right now. Please try again in a few minutes, or contact support if it keeps happening.";
  if (m.includes("signups not allowed") || m.includes("signup is disabled")) return "New sign-ups are closed until launch. Join the waitlist to get early access.";
  return message;
}

const email = z.string().trim().toLowerCase().email("Enter a valid email address.");
const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use at most 72 characters.")
  .regex(/[a-zA-Z]/, "Include at least one letter.")
  .regex(/[0-9]/, "Include at least one number.");

export async function signInWithPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z.object({ email, password: z.string().min(1, "Enter your password.") }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  const typed = String(form.get("email") ?? "").slice(0, 254);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, email: typed };
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { ok: false, message: friendly(error.message), email: typed };
  redirect(safeNext(form.get("next"), "/companions"));
}

export async function signUpWithPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({
      firstName: z.string().trim().min(1, "Enter your first name.").max(50),
      lastName: z.string().trim().max(50).optional(),
      email,
      password,
      terms: z.literal("on", { message: "Please accept the terms to continue." }),
    })
    .safeParse({
      firstName: form.get("firstName"),
      lastName: form.get("lastName") ?? "",
      email: form.get("email"),
      password: form.get("password"),
      terms: form.get("terms"),
    });
  const keep = {
    email: String(form.get("email") ?? "").slice(0, 254),
    firstName: String(form.get("firstName") ?? "").slice(0, 50),
    lastName: String(form.get("lastName") ?? "").slice(0, 50),
  };
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, ...keep };
  const { firstName, lastName, ...creds } = parsed.data;
  const next = safeNext(form.get("next"), "/companions");

  // Before launch only the team (ADMIN_EMAILS) can create accounts.
  if (isWaitlistGateActive() && !isAdminEmail(creds.email)) {
    return { ok: false, message: "Sign-ups open at launch. Join the waitlist and we'll email you as soon as Mentoro opens.", ...keep };
  }

  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    ...creds,
    options: {
      data: { first_name: firstName, last_name: lastName || null, full_name: [firstName, lastName].filter(Boolean).join(" ") },
      emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) return { ok: false, message: friendly(error.message), ...keep };
  // Email confirmation off: the user is signed in right away.
  if (data.session) redirect(next);
  // Supabase returns a user with no identities when the email is already taken.
  if (data.user && data.user.identities?.length === 0) {
    return { ok: false, message: "An account with this email already exists. Sign in instead.", ...keep };
  }
  return { ok: true, message: `We sent a confirmation link to ${creds.email}. Open it to finish creating your account.` };
}

export async function signInWithGoogle(form: FormData) {
  const next = safeNext(form.get("next"), "/companions");
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect(`/sign-in?error=${encodeURIComponent("Google sign-in is not available right now.")}`);
  redirect(data.url);
}

export async function requestPasswordReset(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${await origin()}/auth/callback?next=/reset-password`,
  });
  if (error && /rate limit|too many|sending/i.test(error.message)) return { ok: false, message: friendly(error.message) };
  // Same answer whether or not the account exists.
  return { ok: true, message: `If an account exists for ${parsed.data}, you'll get an email with a reset link.` };
}

export async function updatePassword(_: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ password, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "The passwords don't match." })
    .safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createSupabaseClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, message: "Your reset link expired. Request a new one." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { ok: false, message: friendly(error.message) };
  return { ok: true, message: "Password updated." };
}

export async function signOut() {
  const supabase = await createSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}
