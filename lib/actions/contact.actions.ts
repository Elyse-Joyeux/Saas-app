"use server";

import { headers } from "next/headers";
import { currentUser } from "@clerk/nextjs/server";
import { z } from "zod";
import { sendContactMessage } from "@/lib/email";
import { getEntitlements } from "@/lib/entitlements";

const schema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  topic: z.enum(["General question", "Billing", "Technical problem", "Feedback", "Partnership"]),
  message: z.string().trim().min(10, "Tell us a bit more (at least 10 characters).").max(4000),
  company: z.string().max(0).optional(), // honeypot
});

export type ContactState = { ok: boolean; message: string } | null;

// Simple per-instance limit: 5 messages per IP per hour.
const hits = new Map<string, number[]>();

export async function submitContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    topic: formData.get("topic"),
    message: formData.get("message"),
    company: formData.get("company") ?? "",
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the form." };
  if (parsed.data.company) return { ok: true, message: "Thanks! We'll be in touch." };

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= 5) return { ok: false, message: "Too many messages. Please try again in an hour." };
  hits.set(ip, [...recent, now]);

  const [ent, user] = await Promise.all([getEntitlements(), currentUser().catch(() => null)]);
  try {
    const result = await sendContactMessage({
      ...parsed.data,
      priority: ent.prioritySupport,
      plan: ent.plan,
      userId: user?.id ?? null,
    });
    if (!result.sent) {
      return { ok: false, message: "Messages can't be sent right now. Please email us directly." };
    }
  } catch {
    return { ok: false, message: "We couldn't send your message. Please try again in a moment." };
  }
  return {
    ok: true,
    message: ent.prioritySupport
      ? "Thanks! As a Pro member your message is marked priority. We'll reply soon."
      : "Thanks! We usually reply within one business day.",
  };
}
