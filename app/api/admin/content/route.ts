import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { resetCms, writeCms } from "@/lib/cms/store";
import { mockDb } from "@/lib/data/mock";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { logActivity } from "@/lib/admin/activity";

// Bulk replacement of site content. Inquiries are stored separately and never touched.
async function bulk(req: Request, action: string, run: () => Promise<unknown>) {
  return withStaff(
    async (session) => {
      const body = await req.json().catch(() => ({}));
      if (body.confirm !== "DELETE") throw new UserError('Type "DELETE" to confirm.');
      await run();
      await logActivity(session.name, action);
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true });
    },
    { manager: true }
  );
}

/** Replace all site content with the bundled sample content. */
export async function POST(req: Request) {
  return bulk(req, "Loaded sample content", () => writeCms(mockDb()));
}

export async function DELETE(req: Request) {
  return bulk(req, "Cleared all site content", resetCms);
}
