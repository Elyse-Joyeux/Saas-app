import "server-only";
import { cache } from "react";
import { createSupabaseClient } from "@/lib/supabase";

export type AppUser = {
  id: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  fullName: string | null;
  imageUrl: string | null;
  providers: string[];
  createdAt: string;
};

// The signed-in user, verified with Supabase Auth. Cached for one request.
export const getUser = cache(async (): Promise<AppUser | null> => {
  let supabase;
  try {
    supabase = await createSupabaseClient();
  } catch {
    return null;
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const u = data.user;
  const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const full = str(meta.full_name) ?? str(meta.name);
  const first = str(meta.first_name) ?? (full ? full.split(" ")[0] : null);
  const last = str(meta.last_name) ?? (full && full.includes(" ") ? full.split(" ").slice(1).join(" ") : null);
  return {
    id: u.id,
    email: u.email ?? null,
    emailVerified: Boolean(u.email_confirmed_at),
    firstName: first,
    lastName: last,
    fullName: [first, last].filter(Boolean).join(" ") || full,
    imageUrl: str(meta.avatar_url) ?? str(meta.picture),
    providers: (u.app_metadata?.providers as string[] | undefined) ?? (u.app_metadata?.provider ? [String(u.app_metadata.provider)] : []),
    createdAt: u.created_at,
  };
});

export async function getUserId() {
  return (await getUser())?.id ?? null;
}

// Small helper with the same shape the app used before: { userId }.
export async function auth() {
  return { userId: await getUserId() };
}
