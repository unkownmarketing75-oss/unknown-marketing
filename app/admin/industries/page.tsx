import { IndustriesEditor } from "@/components/admin/editors";
import { SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";

export default async function Page() {
  const session = await getSession();
  if (!session) return <SignedOut />;
  return <IndustriesEditor />;
}
