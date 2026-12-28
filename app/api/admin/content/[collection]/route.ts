import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { readCmsFresh, updateCollection } from "@/lib/cms/store";
import type { CmsCollection, CmsDatabase } from "@/lib/cms/types";
import { applyFields, applyList } from "@/lib/cms/apply-patch";
import type { Item, Patch } from "@/lib/cms/patch";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { logActivity } from "@/lib/admin/activity";

const COLLECTIONS: CmsCollection[] = [
  "services",
  "projects",
  "industries",
  "articles",
  "team",
  "clients",
  "testimonials",
  "stats",
  "jobs",
  "home",
  "site",
];
const MANAGER_ONLY: CmsCollection[] = ["site"];

type Ctx = { params: Promise<{ collection: string }> };

async function resolve(ctx: Ctx): Promise<CmsCollection> {
  const { collection } = await ctx.params;
  if (!(COLLECTIONS as string[]).includes(collection)) {
    throw new UserError("Unknown section", 404);
  }
  return collection as CmsCollection;
}

export async function GET(_req: Request, ctx: Ctx) {
  return withStaff(async (session) => {
    const collection = await resolve(ctx);
    if (MANAGER_ONLY.includes(collection) && session.role !== "manager") {
      throw new UserError("Only a manager can open this.", 403);
    }
    return NextResponse.json((await readCmsFresh())[collection]);
  });
}

export async function PATCH(req: Request, ctx: Ctx) {
  return withStaff(async (session) => {
    const collection = await resolve(ctx);
    if (MANAGER_ONLY.includes(collection) && session.role !== "manager") {
      throw new UserError("Only a manager can change this.", 403);
    }
    const patch = (await req.json().catch(() => null)) as Patch | null;
    if (!patch || !Array.isArray(patch.changes)) throw new UserError("Invalid request");

    const fields = collection === "home" || collection === "site";
    const saved = await updateCollection(collection, (current) =>
      fields
        ? (applyFields(current as unknown as Item, patch) as unknown as CmsDatabase[typeof collection])
        : (applyList(collection, current as unknown as Item[], patch) as unknown as CmsDatabase[typeof collection])
    );

    const names = patch.changes.map((c) => {
      const item = (c.next ?? c.base) as Item | null;
      if (fields) return c.key;
      const verb = c.base === null ? "added" : c.next === null ? "removed" : "edited";
      return `${verb} ${item?.title ?? item?.name ?? item?.label ?? "item"}`;
    });
    await logActivity(session.name, `Saved ${collection}`, names.join(", ") || "reordered");
    revalidatePath("/", "layout");
    return NextResponse.json(saved);
  });
}
