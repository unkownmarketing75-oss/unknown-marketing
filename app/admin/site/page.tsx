import { SiteEditor } from "@/components/admin/SiteEditor";
import { NoAccess, SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";

export default async function Page() {
  const session = await getSession();
  if (!session) return <SignedOut />;
  if (session.role !== "manager") return <NoAccess />;
  return <SiteEditor />;
}
