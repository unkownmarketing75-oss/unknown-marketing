import { StaffManager } from "@/components/admin/StaffManager";
import { NoAccess, SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";
import { listStaff } from "@/lib/admin/staff";
import { UserError } from "@/lib/admin/errors";
import type { StaffMember } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const session = await getSession();
  if (!session) return <SignedOut />;
  if (session.role !== "manager") return <NoAccess />;

  let staff: StaffMember[];
  try {
    staff = await listStaff();
  } catch (error) {
    if (!(error instanceof UserError)) throw error;
    return <p className="text-red-700">{error.message}</p>;
  }
  return <StaffManager initial={staff} />;
}
