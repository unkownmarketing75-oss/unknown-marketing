import { NextResponse } from "next/server";
import { withStaff } from "@/lib/admin/api";
import { listMedia, hasCloudinary } from "@/lib/cloudinary";
import { UserError } from "@/lib/admin/errors";

export async function GET(req: Request) {
  return withStaff(async () => {
    if (!hasCloudinary()) throw new UserError("Cloudinary is not configured.", 503);
    const cursor = new URL(req.url).searchParams.get("cursor") || undefined;
    return NextResponse.json(await listMedia(cursor));
  });
}
