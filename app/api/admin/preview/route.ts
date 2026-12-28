import { draftMode } from "next/headers";
import { NextResponse } from "next/server";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { readCmsFresh } from "@/lib/cms/store";

export async function GET(req: Request) {
  return withStaff(async () => {
    const url = new URL(req.url);
    const type = url.searchParams.get("type");
    const slug = url.searchParams.get("slug");
    const db = await readCmsFresh();
    const list = type === "projects" ? db.projects : type === "articles" ? db.articles : [];
    // Redirect to the stored slug, never to whatever was in the address.
    const found = list.find((item) => item.slug === slug);
    if (!found) throw new UserError("Save this item first, then preview it.", 404);
    (await draftMode()).enable();
    const base = type === "projects" ? "/work" : "/thinking";
    return NextResponse.redirect(new URL(`${base}/${encodeURIComponent(found.slug)}`, url));
  });
}

/** Leave preview mode. */
export async function POST(req: Request) {
  (await draftMode()).disable();
  return NextResponse.redirect(new URL("/", req.url), 303);
}
