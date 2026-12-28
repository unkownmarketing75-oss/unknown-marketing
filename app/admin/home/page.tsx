import { HomeEditor } from "@/components/admin/HomeEditor";
import { SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";

export default async function Page() {
  const session = await getSession();
  if (!session) return <SignedOut />;
  return <HomeEditor />;
}
