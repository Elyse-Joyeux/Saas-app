import { getAdminEmail } from "@/lib/admin";
import { getAllWaitlistRows, type WaitlistRow } from "@/lib/waitlist-admin";

const columns: (keyof WaitlistRow)[] = [
  "email",
  "name",
  "role",
  "status",
  "source",
  "referral_code",
  "referred_by",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "confirmation_sent_at",
  "created_at",
];

function csvCell(value: unknown) {
  if (value === null || value === undefined) return "";
  let text = String(value);
  // Stop spreadsheet apps from treating a cell as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export async function GET() {
  const adminEmail = await getAdminEmail();
  if (!adminEmail) return new Response("Not found", { status: 404 });

  const rows = await getAllWaitlistRows();
  if (!rows) return new Response("Set SUPABASE_SERVICE_ROLE_KEY to export the waitlist.", { status: 503 });

  const csv = [columns.join(","), ...rows.map((row) => columns.map((key) => csvCell(row[key])).join(","))].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);

  return new Response(`\uFEFF${csv}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mentoro-waitlist-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
