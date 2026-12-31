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
  const port = Number(process.env.SMTP_PORT ?? 465);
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
