import nodemailer from "nodemailer";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";

/** Sends a contact-form notification if SMTP is configured. Never throws. */
export async function notifyContact(msg: { name: string; email: string; subject: string; message: string }) {
  const e = env();
  const to = e.CONTACT_TO || getSettings().contactEmail;
  if (!e.SMTP_HOST || !to) return;
  try {
    const transport = nodemailer.createTransport({
      host: e.SMTP_HOST,
      port: e.SMTP_PORT,
      secure: e.smtpSecure,
      auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASS } : undefined,
    });
    const station = getSettings().stationName;
    await transport.sendMail({
      from: e.SMTP_FROM || e.SMTP_USER,
      to,
      replyTo: { name: msg.name, address: msg.email },
      subject: `[${station}] ${msg.subject || `Message from ${msg.name}`}`.replace(/[\r\n]+/g, " ").slice(0, 200),
      text: `${msg.message}\n\n— ${msg.name} <${msg.email}>\n${e.SITE_URL}/admin/messages`,
    });
  } catch (err) {
    console.error("[mail] contact notification failed:", (err as Error).message);
  }
}
