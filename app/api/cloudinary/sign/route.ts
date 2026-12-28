import { NextResponse } from "next/server";
import { getUploadSignature, hasCloudinary } from "@/lib/cloudinary";
import { withStaff } from "@/lib/admin/api";

export async function POST(req: Request) {
  return withStaff(async () => {
    if (!hasCloudinary()) {
      return NextResponse.json({ ok: false, error: "Cloudinary not configured" }, { status: 503 });
    }
    const body = await req.json().catch(() => ({}));
    const folder =
      typeof body.folder === "string" && /^unknown(\/[a-z0-9-]+)*$/.test(body.folder)
        ? body.folder
        : "unknown";
    return NextResponse.json({ ok: true, ...getUploadSignature(folder) });
  });
}
