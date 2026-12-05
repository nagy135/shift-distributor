import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  formatFileTimestamp,
  resolveSmtpConfig,
  sanitizePathSegment,
} from "@/lib/server/calendar-email-transport";

export type PendingRegistrationEmail = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!,
  );

// The link uses configured APP_URL only. Deriving it from request headers would
// let a forged Host header plant a foreign link in mail sent to admins.
function adminUsersUrl() {
  const base = process.env.APP_URL?.trim().replace(/\/+$/, "");
  return base ? `${base}/admin/users` : null;
}

export function buildPendingRegistrationEmails(
  registeredEmail: string,
  adminEmails: string[],
): PendingRegistrationEmail[] {
  const url = adminUsersUrl();
  const subject = "Dienstplan: Neue Registrierung wartet auf Freischaltung";
  const text = [
    "Ein neues Konto wurde registriert und wartet auf Freischaltung:",
    "",
    registeredEmail,
    "",
    url
      ? `Freischalten unter: ${url}`
      : "Freischalten im Dienstplan unter Benutzer.",
  ].join("\n");
  const html = [
    "<p>Ein neues Konto wurde registriert und wartet auf Freischaltung:</p>",
    `<p><strong>${escapeHtml(registeredEmail)}</strong></p>`,
    url
      ? `<p><a href="${escapeHtml(url)}">Benutzer im Dienstplan öffnen</a></p>`
      : "<p>Freischalten im Dienstplan unter Benutzer.</p>",
  ].join("\n");

  return adminEmails.map((to) => ({ to, subject, text, html }));
}

// Best effort: a failed notification must never fail the registration itself.
export async function notifyAdminsOfPendingRegistration(
  registeredEmail: string,
) {
  try {
    const adminEmails = db
      .select({ email: users.email })
      .from(users)
      .where(and(eq(users.admin, true), eq(users.approved, true)))
      .all()
      .map((row) => row.email);
    if (adminEmails.length === 0) return;

    const emails = buildPendingRegistrationEmails(registeredEmail, adminEmails);
    const mockFolder = process.env.MOCK_EMAIL_FOLDER?.trim();

    if (mockFolder) {
      const directory = path.resolve(mockFolder, "admin-notifications");
      await mkdir(directory, { recursive: true });
      const timestamp = formatFileTimestamp(new Date());
      for (const email of emails) {
        await writeFile(
          path.join(
            directory,
            `${timestamp}-${sanitizePathSegment(email.to)}.md`,
          ),
          [
            "# Mock email",
            "",
            `- To: ${email.to}`,
            `- Subject: ${email.subject}`,
            "",
            "```text",
            email.text,
            "```",
            "",
          ].join("\n"),
          { encoding: "utf8", mode: 0o600 },
        );
      }
      return;
    }

    const smtpConfig = resolveSmtpConfig();
    const transporter = nodemailer.createTransport(smtpConfig);
    for (const email of emails) {
      await transporter.sendMail({ from: smtpConfig.from, ...email });
    }
  } catch (error) {
    console.error("Pending registration notification failed", error);
  }
}
