import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getTokenFromRequest, isValidAdminToken } from "@/lib/cms/auth";
import { readCmsFresh, resetCms, writeCms } from "@/lib/cms/store";
import type { CmsDatabase } from "@/lib/cms/types";
import { mockDb } from "@/lib/data/mock";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function assertAuth(req: Request) {
  return isValidAdminToken(getTokenFromRequest(req));
}

function revalidateSite() {
  revalidatePath("/", "layout");
  revalidatePath("/admin", "layout");
}

export async function GET(req: Request) {
  if (!assertAuth(req)) return unauthorized();
  try {
    const db = await readCmsFresh();
    return NextResponse.json(db);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to read CMS";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  if (!assertAuth(req)) return unauthorized();
  const body = (await req.json().catch(() => null)) as CmsDatabase | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }
  try {
    const saved = await writeCms(body);
    revalidateSite();
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to write CMS";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** Replace all CMS content with the bundled mock data. */
export async function POST(req: Request) {
  if (!assertAuth(req)) return unauthorized();
  try {
    const saved = await writeCms(mockDb());
    revalidateSite();
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to load mock data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  if (!assertAuth(req)) return unauthorized();
  try {
    const saved = await resetCms();
    revalidateSite();
    return NextResponse.json(saved);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Failed to clear CMS";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
