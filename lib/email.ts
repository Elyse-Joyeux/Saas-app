import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { siteName, siteUrl } from "@/lib/site";

// SMTP settings. For Gmail: SMTP_HOST=smtp.gmail.com, SMTP_PORT=465,
// SMTP_USER=you@gmail.com, SMTP_PASSWORD=<16-character app password>.
let transporter: Transporter | null = null;

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD);
}

function getTransporter() {
  if (!isEmailConfigured()) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });
  return transporter;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
  );
}

type WaitlistEmail = {
  to: string;
  name?: string | null;
  position?: number | null;
  referralCode?: string | null;
  unsubscribeToken?: string | null;
  launchDate: Date;
};

export async function sendWaitlistConfirmation(details: WaitlistEmail) {
  const transport = getTransporter();
  if (!transport) return { sent: false as const, reason: "not-configured" as const };

  const from = process.env.EMAIL_FROM || `${siteName} <${process.env.SMTP_USER}>`;
  const greeting = details.name ? `Hi ${escapeHtml(details.name)},` : "Hi there,";
  const launch = details.launchDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const referralUrl = details.referralCode ? `${siteUrl}/waitlist?ref=${details.referralCode}` : null;
  const unsubscribeUrl = details.unsubscribeToken
    ? `${siteUrl}/api/waitlist/unsubscribe?token=${details.unsubscribeToken}`
    : null;

  const text = [
    details.name ? `Hi ${details.name},` : "Hi there,",
    "",
    `You're on the ${siteName} waitlist${details.position ? ` at #${details.position}` : ""}.`,
    `We plan to open on ${launch}. We'll email you as soon as your access is ready.`,
    referralUrl ? `\nInvite friends with your link to get access sooner: ${referralUrl}` : "",
    "",
    `The ${siteName} team`,
    unsubscribeUrl ? `\nDon't want these emails? Unsubscribe: ${unsubscribeUrl}` : "",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;background:#040b2c;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#0f1838;border:1px solid #1e2a55;border-radius:16px;padding:32px">
        <tr><td>
          <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#ffffff">${siteName}</p>
          <p style="margin:0 0 16px;font-size:16px">${greeting}</p>
          <p style="margin:0 0 16px;font-size:16px;line-height:1.5">You're on the ${siteName} waitlist${
            details.position ? ` at <strong style="color:#00e3fd">#${details.position}</strong>` : ""
          }. We plan to open on <strong>${launch}</strong> and will email you as soon as your access is ready.</p>
          ${
            referralUrl
              ? `<p style="margin:24px 0 8px;font-size:14px;color:#94a3b8">Invite friends with your link to get access sooner:</p>
          <p style="margin:0 0 24px"><a href="${referralUrl}" style="display:inline-block;background:linear-gradient(90deg,#6b5bff,#00e3fd);color:#040b2c;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:12px">Share your invite link</a></p>
          <p style="margin:0 0 24px;font-size:13px;color:#94a3b8;word-break:break-all">${referralUrl}</p>`
              : ""
          }
          <p style="margin:0;font-size:14px;color:#94a3b8">The ${siteName} team</p>
        </td></tr>
      </table>
      ${
        unsubscribeUrl
          ? `<p style="margin:16px 0 0;font-size:12px;color:#64748b">Don't want these emails? <a href="${unsubscribeUrl}" style="color:#94a3b8">Unsubscribe</a></p>`
          : ""
      }
    </td></tr>
  </table>
</body></html>`;

  await transport.sendMail({
    from,
    to: details.to,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    subject: `You're on the ${siteName} waitlist`,
    text,
    html,
    headers: unsubscribeUrl
      ? { "List-Unsubscribe": `<${unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" }
      : undefined,
  });
  return { sent: true as const };
}

function shell(body: string, footer = "") {
  return `<!doctype html>
<html><body style="margin:0;background:#040b2c;font-family:Arial,Helvetica,sans-serif;color:#e2e8f0">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#0f1838;border:1px solid #1e2a55;border-radius:16px;padding:32px">
        <tr><td>
          <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#ffffff">${siteName}</p>
          ${body}
        </td></tr>
      </table>
      ${footer ? `<p style="margin:16px 0 0;font-size:12px;color:#64748b">${footer}</p>` : ""}
    </td></tr>
  </table>
</body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:24px 0"><a href="${href}" style="display:inline-block;background:linear-gradient(90deg,#6b5bff,#00e3fd);color:#040b2c;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:12px">${label}</a></p>`;

export async function sendLearningReminder(details: { to: string; name?: string | null; streak: number; weeklyDone: number; weeklyGoal: number }) {
  const transport = getTransporter();
  if (!transport) return { sent: false as const, reason: "not-configured" as const };
  const from = process.env.EMAIL_FROM || `${siteName} <${process.env.SMTP_USER}>`;
  const hello = details.name ? `Hi ${escapeHtml(details.name)},` : "Hi there,";
  const streakLine = details.streak > 0
    ? `You're on a ${details.streak}-day streak. One short lesson today keeps it going.`
    : "A short lesson today is a great way to start a new streak.";
  const goalLine = `This week: ${details.weeklyDone} of ${details.weeklyGoal} lessons.`;
  const settingsUrl = `${siteUrl}/settings`;

  await transport.sendMail({
    from,
    to: details.to,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    subject: details.streak > 0 ? `Keep your ${details.streak}-day streak going` : `Time for today's lesson`,
    text: `${details.name ? `Hi ${details.name},` : "Hi there,"}\n\n${streakLine}\n${goalLine}\n\nStart a lesson: ${siteUrl}/companions\n\nTurn off reminders: ${settingsUrl}`,
    html: shell(
      `<p style="margin:0 0 16px;font-size:16px">${hello}</p>
       <p style="margin:0 0 8px;font-size:16px;line-height:1.5">${streakLine}</p>
       <p style="margin:0;font-size:14px;color:#94a3b8">${goalLine}</p>
       ${button(`${siteUrl}/companions`, "Start a lesson")}
       <p style="margin:0;font-size:14px;color:#94a3b8">The ${siteName} team</p>`,
      `You get this because daily reminders are on. <a href="${settingsUrl}" style="color:#94a3b8">Change in settings</a>`,
    ),
    headers: { "List-Unsubscribe": `<${settingsUrl}>` },
  });
  return { sent: true as const };
}

export async function sendContactMessage(details: { name: string; email: string; topic: string; message: string; priority: boolean; plan: string | null; userId: string | null }) {
  const transport = getTransporter();
  if (!transport) return { sent: false as const, reason: "not-configured" as const };
  const to = process.env.SUPPORT_EMAIL || process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || process.env.SMTP_USER;
  if (!to) return { sent: false as const, reason: "not-configured" as const };
  const from = process.env.EMAIL_FROM || `${siteName} <${process.env.SMTP_USER}>`;
  const tag = details.priority ? "[PRIORITY] " : "";
  const meta = `Plan: ${details.plan ?? "none"} · User: ${details.userId ?? "signed out"}`;

  await transport.sendMail({
    from,
    to,
    replyTo: `${details.name.replace(/[<>"]/g, "")} <${details.email}>`,
    subject: `${tag}${siteName} contact: ${details.topic}`,
    priority: details.priority ? "high" : "normal",
    text: `From: ${details.name} <${details.email}>\n${meta}\nTopic: ${details.topic}\n\n${details.message}`,
    html: shell(
      `<p style="margin:0 0 8px;font-size:14px;color:#94a3b8">${details.priority ? '<strong style="color:#00e3fd">Priority support</strong> · ' : ""}${escapeHtml(meta)}</p>
       <p style="margin:0 0 4px;font-size:16px"><strong>${escapeHtml(details.name)}</strong> &lt;${escapeHtml(details.email)}&gt;</p>
       <p style="margin:0 0 16px;font-size:14px;color:#94a3b8">Topic: ${escapeHtml(details.topic)}</p>
       <p style="margin:0;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(details.message)}</p>`,
    ),
  });
  return { sent: true as const };
}

// Tells the team about new feedback. Best effort: the feedback is already saved.
export async function sendFeedbackAlert(details: {
  kind: string;
  title: string;
  message: string;
  email: string | null;
  name: string | null;
  rating: number | null;
  pageUrl: string | null;
  plan: string | null;
  userId: string | null;
  screenshot?: { content: Buffer; filename: string; contentType: string } | null;
}) {
  const transport = getTransporter();
  if (!transport) return { sent: false as const, reason: "not-configured" as const };
  const to = process.env.SUPPORT_EMAIL || process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || process.env.SMTP_USER;
  if (!to) return { sent: false as const, reason: "not-configured" as const };
  const from = process.env.EMAIL_FROM || `${siteName} <${process.env.SMTP_USER}>`;
  const label = details.kind === "bug" ? "Bug report" : details.kind === "feature" ? "Feature request" : details.kind === "improvement" ? "Improvement" : details.kind === "praise" ? "Praise" : "Feedback";
  const who = details.email ? `${details.name ?? ""} <${details.email}>`.trim() : "Anonymous";
  const meta = [
    `From: ${who}`,
    `Plan: ${details.plan ?? "none"} · User: ${details.userId ?? "signed out"}`,
    details.rating ? `Rating: ${details.rating}/5` : null,
    details.pageUrl ? `Page: ${details.pageUrl}` : null,
    details.screenshot ? "Screenshot attached" : null,
  ].filter(Boolean) as string[];

  await transport.sendMail({
    from,
    to,
    replyTo: details.email ? `${(details.name ?? "").replace(/[<>"]/g, "")} <${details.email}>` : undefined,
    subject: `${siteName} ${label}: ${details.title}`.slice(0, 180),
    priority: details.kind === "bug" ? "high" : "normal",
    attachments: details.screenshot ? [details.screenshot] : undefined,
    text: `${meta.join("\n")}\n\n${details.title}\n\n${details.message}\n\nInbox: ${siteUrl}/admin/feedback`,
    html: shell(
      `<p style="margin:0 0 8px;font-size:13px;color:#00e3fd;text-transform:uppercase;letter-spacing:.05em">${escapeHtml(label)}</p>
       <p style="margin:0 0 12px;font-size:18px"><strong>${escapeHtml(details.title)}</strong></p>
       ${meta.map((m) => `<p style="margin:0 0 4px;font-size:13px;color:#94a3b8">${escapeHtml(m)}</p>`).join("")}
       <p style="margin:16px 0;font-size:15px;line-height:1.6;white-space:pre-wrap">${escapeHtml(details.message)}</p>
       <p style="margin:0"><a href="${siteUrl}/admin/feedback" style="color:#00e3fd">Open the feedback inbox</a></p>`,
    ),
  });
  return { sent: true as const };
}
