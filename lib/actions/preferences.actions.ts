"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseClient } from "@/lib/supabase";

export type Preferences = {
  default_voice: "male" | "female";
  default_style: "formal" | "casual";
  default_duration: number;
  weekly_goal: number;
  daily_reminder: boolean;
  reminder_hour: number;
  timezone: string;
  product_updates: boolean;
};

const DEFAULTS: Preferences = {
  default_voice: "female",
  default_style: "casual",
  default_duration: 15,
  weekly_goal: 3,
  daily_reminder: false,
  reminder_hour: 18,
  timezone: "UTC",
  product_updates: true,
};

const isTimeZone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const schema = z.object({
  default_voice: z.enum(["male", "female"]),
  default_style: z.enum(["formal", "casual"]),
  default_duration: z.coerce.number().int().min(5).max(60),
  weekly_goal: z.coerce.number().int().min(1).max(21),
  daily_reminder: z.boolean(),
  reminder_hour: z.coerce.number().int().min(0).max(23),
  timezone: z.string().min(1).max(64).refine(isTimeZone, "Unknown time zone."),
  product_updates: z.boolean(),
});

export async function getPreferences(): Promise<{ prefs: Preferences; available: boolean }> {
  const { userId } = await auth();
  if (!userId) return { prefs: DEFAULTS, available: false };
  const supabase = await createSupabaseClient();
  const { data, error } = await supabase
    .from("user_preferences")
    .select("default_voice, default_style, default_duration, weekly_goal, daily_reminder, reminder_hour, timezone, product_updates")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) return { prefs: DEFAULTS, available: error.code !== "PGRST205" && error.code !== "42P01" };
  return { prefs: { ...DEFAULTS, ...(data ?? {}) } as Preferences, available: true };
}

export async function savePreferences(input: Preferences) {
  const { userId } = await auth();
  if (!userId) return { ok: false as const, error: "Sign in to save your settings." };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check your settings." };

  const supabase = await createSupabaseClient();
  const { error } = await supabase
    .from("user_preferences")
    .upsert({ user_id: userId, ...parsed.data, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error?.code === "PGRST205" || error?.code === "42P01") {
    return { ok: false as const, error: "Settings storage is not set up yet. Run the latest Supabase migration." };
  }
  if (error) return { ok: false as const, error: error.message };
  revalidatePath("/settings");
  return { ok: true as const };
}
