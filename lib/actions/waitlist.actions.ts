"use server";

import { createHash } from "node:crypto";
import { headers } from "next/headers";
import * as Sentry from "@sentry/nextjs";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { sendWaitlistConfirmation } from "@/lib/email";
import { getLaunchDate } from "@/lib/launch";

export type WaitlistState = {
  status: "idle" | "success" | "error";
  message: string;
  email?: string;
  name?: string;
  position?: number | null;
  referralCode?: string | null;
};

const ROLES = ["student", "parent", "teacher", "professional", "school", "other"] as const;

const schema = z.object({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  name: z.string().trim().max(80).optional().transform((value) => value || null),
  role: z.enum(ROLES).optional().nullable().catch(null),
  ref: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{4,16}$/i)
    .optional()
    .nullable()
    .catch(null),
  intent: z.string().trim().max(32).optional().nullable().catch(null),
  utm_source: z.string().trim().max(100).optional().nullable().catch(null),
  utm_medium: z.string().trim().max(100).optional().nullable().catch(null),
  utm_campaign: z.string().trim().max(100).optional().nullable().catch(null),
});

const SUCCESS_MESSAGE = "You're on the Mentoro waitlist. Check your inbox for a confirmation.";
const UNIQUE_VIOLATION = "23505";
const MAX_SIGNUPS_PER_IP_PER_HOUR = 5;

function field(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" && value.length > 0 ? value : null;
}

async function getClientFingerprint() {
  const headerList = await headers();
  const ip =
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || headerList.get("x-real-ip") || "unknown";
  const salt = process.env.WAITLIST_IP_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "mentoro";
  return {
    ipHash: createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32),
    userAgent: headerList.get("user-agent")?.slice(0, 300) ?? null,
  };
}

export async function joinWaitlist(_prev: WaitlistState, formData: FormData): Promise<WaitlistState> {
  // Honeypot: real visitors never see or fill this field. Bots get a quiet success.
  if (field(formData, "company")) {
    return { status: "success", message: SUCCESS_MESSAGE };
  }

  const rawEmail = String(formData.get("email") ?? "");
  const rawName = String(formData.get("name") ?? "");
  const parsed = schema.safeParse({
    email: rawEmail,
    name: rawName,
    role: field(formData, "role"),
    ref: field(formData, "ref"),
    intent: field(formData, "intent"),
    utm_source: field(formData, "utm_source"),
    utm_medium: field(formData, "utm_medium"),
    utm_campaign: field(formData, "utm_campaign"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Enter a valid email address.", email: rawEmail, name: rawName };
  }
  const data = parsed.data;
  const source = data.intent === "demo" ? "demo-request" : "waitlist-page";

  const admin = getSupabaseAdmin();

  // Without the service role key, fall back to the insert-only public policy.
  if (!admin) {
    return joinWithPublicKey(data.email, source, rawEmail, rawName);
  }

  const { ipHash, userAgent } = await getClientFingerprint();

  // Basic abuse protection: a handful of signups per network per hour.
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count: recent } = await admin
    .from("waitlist")
    .select("id", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .gte("created_at", hourAgo);
  if ((recent ?? 0) >= MAX_SIGNUPS_PER_IP_PER_HOUR) {
    return {
      status: "error",
      message: "Too many signups from this network. Please try again in an hour.",
      email: rawEmail,
      name: rawName,
    };
  }

  const { data: inserted, error } = await admin
    .from("waitlist")
    .insert({
      email: data.email,
      name: data.name,
      role: data.role ?? (data.intent === "demo" ? "school" : null),
      source,
      referred_by: data.ref?.toLowerCase() ?? null,
      utm_source: data.utm_source,
      utm_medium: data.utm_medium,
      utm_campaign: data.utm_campaign,
      ip_hash: ipHash,
      user_agent: userAgent,
    })
    .select("id, name, referral_code, unsubscribe_token, created_at")
    .single();

  if (error && error.code === UNIQUE_VIOLATION) {
    // Same answer for repeat signups, so the form never reveals who is listed.
    return { status: "success", message: "You're already on the list. We'll be in touch when Mentoro opens." };
  }
  if (error || !inserted) {
    Sentry.captureException(new Error(`Waitlist signup failed: ${error?.code ?? "unknown"} ${error?.message ?? ""}`));
    return {
      status: "error",
      message: "We couldn't add you just now. Please try again in a moment.",
      email: rawEmail,
      name: rawName,
    };
  }

  const { count: ahead } = await admin
    .from("waitlist")
    .select("id", { count: "exact", head: true })
    .lte("created_at", inserted.created_at);
  const position = ahead ?? null;

  try {
    const result = await sendWaitlistConfirmation({
      to: data.email,
      name: inserted.name,
      position,
      referralCode: inserted.referral_code,
      unsubscribeToken: inserted.unsubscribe_token,
      launchDate: getLaunchDate(),
    });
    if (result.sent) {
      await admin
        .from("waitlist")
        .update({ confirmation_sent_at: new Date().toISOString() })
        .eq("id", inserted.id);
    }
  } catch (mailError) {
    // The signup is saved; a failed email should not fail the form.
    Sentry.captureException(mailError);
  }

  return {
    status: "success",
    message: SUCCESS_MESSAGE,
    name: inserted.name ?? undefined,
    position,
    referralCode: inserted.referral_code,
  };
}

async function joinWithPublicKey(
  email: string,
  source: string,
  rawEmail: string,
  rawName: string,
): Promise<WaitlistState> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    Sentry.captureMessage("Waitlist signup failed: Supabase environment variables are missing.", "error");
    return {
      status: "error",
      message: "The waitlist is not available right now. Please try again later.",
      email: rawEmail,
      name: rawName,
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await supabase.from("waitlist").insert({ email, source });

  if (error && error.code !== UNIQUE_VIOLATION) {
    Sentry.captureException(new Error(`Waitlist signup failed: ${error.code ?? "unknown"} ${error.message}`));
    return {
      status: "error",
      message: "We couldn't add you just now. Please try again in a moment.",
      email: rawEmail,
      name: rawName,
    };
  }
  return { status: "success", message: "You're on the Mentoro waitlist. We'll email you when early access opens." };
}
