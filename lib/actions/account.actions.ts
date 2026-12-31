"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/auth";
import { getBillingFresh } from "@/lib/billing";
import { siteUrl } from "@/lib/site";

export type AccountState = { ok: boolean; message: string } | null;

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return host ? `${proto}://${host}` : siteUrl;
}

export async function updateProfile(_: AccountState, form: FormData): Promise<AccountState> {
  const parsed = z
    .object({ firstName: z.string().trim().min(1, "Enter your first name.").max(50), lastName: z.string().trim().max(50) })
    .safeParse({ firstName: form.get("firstName"), lastName: form.get("lastName") ?? "" });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createSupabaseClient();
  const { firstName, lastName } = parsed.data;
  const { error } = await supabase.auth.updateUser({
    data: { first_name: firstName, last_name: lastName || null, full_name: [firstName, lastName].filter(Boolean).join(" ") },
  });
  if (error) return { ok: false, message: error.message };
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function changeEmail(_: AccountState, form: FormData): Promise<AccountState> {
  const parsed = z.string().trim().toLowerCase().email("Enter a valid email address.").safeParse(form.get("email"));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in again to change your email." };
  if (parsed.data === user.email) return { ok: false, message: "That's already your email." };
  const supabase = await createSupabaseClient();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data },
    { emailRedirectTo: `${await origin()}/auth/callback?next=/settings/account` },
  );
  if (error) return { ok: false, message: /rate|too many/i.test(error.message) ? "Too many attempts. Try again in a minute." : error.message };
  return { ok: true, message: `Check ${parsed.data} (and your current inbox) for a confirmation link. The change applies after you confirm.` };
}

export async function signOutEverywhere() {
  const supabase = await createSupabaseClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/sign-in");
}

export async function deleteAccount(_: AccountState, form: FormData): Promise<AccountState> {
  if (form.get("confirm") !== "DELETE") return { ok: false, message: 'Type DELETE to confirm.' };
  const user = await getUser();
  if (!user) return { ok: false, message: "Sign in again to delete your account." };

  const billing = await getBillingFresh(user.id);
  if (billing.plan !== "basic" && !billing.cancelAtPeriodEnd) {
    return { ok: false, message: "Cancel your subscription in Billing first, then delete your account." };
  }

  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, message: "Account deletion isn't available right now. Contact support." };

  // Remove the learner's data, then the account itself.
  for (const [table, column] of [
    ["session_history", "user_id"],
    ["bookmarks", "user_id"],
    ["user_preferences", "user_id"],
    ["companions", "author"],
  ] as const) {
    const { error } = await admin.from(table).delete().eq(column, user.id);
    if (error && error.code !== "PGRST205" && error.code !== "42P01") {
      return { ok: false, message: "We couldn't delete all of your data. Please contact support." };
    }
  }
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return { ok: false, message: "We couldn't delete your account. Please contact support." };

  const supabase = await createSupabaseClient();
  await supabase.auth.signOut().catch(() => undefined);
  redirect("/?account=deleted");
}
