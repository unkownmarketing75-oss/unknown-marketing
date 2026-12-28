import { NextResponse } from "next/server";
import { z } from "zod";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { updateLead } from "@/lib/admin/leads";
import { logActivity } from "@/lib/admin/activity";
import { LEAD_STATUSES } from "@/lib/types";

const schema = z
  .object({
    status: z.enum(LEAD_STATUSES),
    assignee: z.string().max(120),
    notes: z.string().max(5000),
    followUp: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  })
  .partial()
  .strict();

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withStaff(async (session) => {
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) throw new UserError("Invalid lead update");
    const lead = await updateLead((await ctx.params).id, parsed.data);
    await logActivity(
      session.name,
      "Updated lead",
      `${lead.name}: ${Object.keys(parsed.data).join(", ")}`
    );
    return NextResponse.json(lead);
  });
}
