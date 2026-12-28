import type { Inquiry } from "@/lib/types";

/**
 * Optional new-lead alerts. Does nothing unless configured:
 * LEAD_WEBHOOK_URL (Slack-style incoming webhook) and/or
 * RESEND_API_KEY + LEAD_NOTIFY_TO + LEAD_NOTIFY_FROM (email).
 */
export async function notifyNewLead(lead: Inquiry): Promise<void> {
  const text = [
    `New inquiry from ${lead.name}${lead.company ? ` (${lead.company})` : ""}`,
    `Email: ${lead.email}`,
    lead.phone && `Phone: ${lead.phone}`,
    lead.needs.length && `Needs: ${lead.needs.join(", ")}`,
    lead.budget && `Budget: ${lead.budget}`,
    lead.timeline && `Timeline: ${lead.timeline}`,
    lead.description && `\n${lead.description}`,
  ]
    .filter(Boolean)
    .join("\n");

  const send = async (url: string, body: unknown, headers: Record<string, string> = {}) => {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) console.warn("[notify] alert failed with status", res.status);
    } catch (error) {
      console.warn("[notify] alert failed:", error);
    }
  };

  const { LEAD_WEBHOOK_URL, RESEND_API_KEY, LEAD_NOTIFY_TO, LEAD_NOTIFY_FROM } = process.env;
  const jobs: Promise<void>[] = [];
  if (LEAD_WEBHOOK_URL) jobs.push(send(LEAD_WEBHOOK_URL, { text }));
  if (RESEND_API_KEY && LEAD_NOTIFY_TO && LEAD_NOTIFY_FROM) {
    jobs.push(
      send(
        "https://api.resend.com/emails",
        {
          from: LEAD_NOTIFY_FROM,
          to: LEAD_NOTIFY_TO.split(",").map((s) => s.trim()),
          reply_to: lead.email,
          subject: `New inquiry: ${lead.name}`,
          text,
        },
        { Authorization: `Bearer ${RESEND_API_KEY}` }
      )
    );
  }
  await Promise.all(jobs);
}
