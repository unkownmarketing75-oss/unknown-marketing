import { withStaff } from "@/lib/admin/api";
import { listLeads } from "@/lib/admin/leads";
import { logActivity } from "@/lib/admin/activity";

// Form text is public input: a leading = + - @ would run as a formula in Excel.
function cell(value: unknown): string {
  let text = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export async function GET() {
  return withStaff(
    async (session) => {
      const header = [
        "Received", "Status", "Owner", "Follow up", "Name", "Company", "Email", "Phone",
        "Industry", "Website", "Location", "Needs", "Budget", "Timeline", "Brief", "Notes",
      ];
      const rows = (await listLeads()).map((l) => [
        l.created_at, l.status, l.assignee, l.followUp, l.name, l.company, l.email, l.phone,
        l.industry, l.website, l.location, l.needs.join(", "), l.budget, l.timeline,
        l.description, l.notes,
      ]);
      const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
      await logActivity(session.name, "Exported leads", `${rows.length} rows`);
      // The byte-order mark makes Excel read the file as UTF-8 (Arabic names included).
      return new Response("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    },
    { manager: true }
  );
}
