import { AdminPageHeader, AdminPanel } from "@/components/admin/CmsHooks";
import { NoAccess, SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";
import { listActivity } from "@/lib/admin/activity";
import { UserError } from "@/lib/admin/errors";
import type { ActivityEntry } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = await getSession();
  if (!session) return <SignedOut />;
  if (session.role !== "manager") return <NoAccess />;

  let entries: ActivityEntry[];
  try {
    entries = await listActivity();
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return <p className="text-red-700">{error.message}</p>;
  }

  return (
    <div>
      <AdminPageHeader eyebrow="Settings" title="History" description="Who changed what, newest first." />
      <AdminPanel>
        {entries.length === 0 ? (
          <p className="text-sm text-charcoal/50">No activity yet.</p>
        ) : (
          <ul className="divide-y divide-charcoal/10 text-sm">
            {entries.map((e) => (
              <li key={e.id} className="py-3">
                <span className="text-charcoal/45">{e.at.slice(0, 16).replace("T", " ")} UTC</span>
                <strong className="ml-3">{e.who}</strong> · {e.action}
                {e.detail && <p className="text-charcoal/55">{e.detail}</p>}
              </li>
            ))}
          </ul>
        )}
      </AdminPanel>
    </div>
  );
}
