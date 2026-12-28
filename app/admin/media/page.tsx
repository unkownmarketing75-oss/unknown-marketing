import { MediaManager } from "@/components/admin/MediaManager";
import { SignedOut } from "@/components/admin/Gate";
import { getSession } from "@/lib/cms/auth";

export default async function Page() {
  if (!(await getSession())) return <SignedOut />;
  return <MediaManager />;
}
