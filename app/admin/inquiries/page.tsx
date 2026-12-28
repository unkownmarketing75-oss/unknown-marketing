import { LeadsBoard } from "@/components/admin/LeadsBoard";
import { SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";
import { listLeads } from "@/lib/admin/leads";
import { listStaff, staffSupported } from "@/lib/admin/staff";

export const dynamic = "force-dynamic";

export default async function AdminInquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; due?: string }>;
}) {
  const session = await getSession();
  if (!session) return <SignedOut />;

  const { status, due } = await searchParams;
  const leads = await listLeads();
  let staff: string[] = [];
  try {
    if (staffSupported()) staff = (await listStaff()).filter((s) => s.active).map((s) => s.name);
  } catch (error) {
    console.warn("[admin] staff list unavailable:", error);
  }

  return (
    <LeadsBoard
      key={`${status}-${due}`}
      initial={leads}
      staff={staff}
      canExport={session.role === "manager"}
      initialStatus={status}
      initialDue={due === "1"}
    />
  );
}
