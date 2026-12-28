import { AdminShell } from "@/components/admin/AdminShell";
import { authConfigured, getSession } from "@/lib/cms/auth";
import { listLeads } from "@/lib/admin/leads";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  let newLeads = 0;
  if (session) {
    try {
      newLeads = (await listLeads()).filter((lead) => lead.status === "new").length;
    } catch (error) {
      console.warn("[admin] could not count new leads:", error);
    }
  }
  return (
    <AdminShell
      user={session && { name: session.name, role: session.role }}
      configured={authConfigured()}
      newLeads={newLeads}
    >
      {children}
    </AdminShell>
  );
}
