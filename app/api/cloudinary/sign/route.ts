import { NextResponse } from "next/server";
import { getUploadSignature, hasCloudinary } from "@/lib/cloudinary";
import { getTokenFromRequest, isValidAdminToken } from "@/lib/cms/auth";

export async function POST(req: Request) {
  if (!isValidAdminToken(getTokenFromRequest(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!hasCloudinary()) {
    return NextResponse.json(
      { ok: false, error: "Cloudinary not configured" },
      { status: 503 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const folder = typeof body.folder === "string" ? body.folder : "unknown";
  const signature = getUploadSignature(folder);
  return NextResponse.json({ ok: true, ...signature });
}
