import { Resend } from "resend";

type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

const from = process.env.EMAIL_FROM ?? "Shabdhan <notifications@shabdhan.com>";
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/**
 * Sends a transactional email without allowing a provider outage to break the
 * request that triggered it. The API key is intentionally read only on the
 * server, so it is safe to keep this helper in the Express backend.
 */
export async function sendTransactionalEmail(message: EmailMessage): Promise<boolean> {
  if (!resend) {
    console.warn("Transactional email skipped: RESEND_API_KEY is not configured");
    return false;
  }

  try {
    const result = await resend.emails.send({ from, ...message });
    if (result.error) {
      console.error("Resend rejected transactional email:", result.error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Failed to send transactional email:", error);
    return false;
  }
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>\"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}
