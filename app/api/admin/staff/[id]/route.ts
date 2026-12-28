import { NextResponse } from "next/server";
import { z } from "zod";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { updateStaff } from "@/lib/admin/staff";
import { logActivity } from "@/lib/admin/activity";

const schema = z
  .object({
    role: z.enum(["manager", "editor"]),
    active: z.boolean(),
    password: z.string().min(10),
  })
  .partial()
  .strict();

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return withStaff(
    async (session) => {
      const parsed = schema.safeParse(await req.json().catch(() => null));
      if (!parsed.success) throw new UserError("Passwords need at least 10 characters.");
      const user = await updateStaff((await ctx.params).id, parsed.data);
      await logActivity(
        session.name,
        "Changed staff account",
        `${user.name}: ${Object.keys(parsed.data).join(", ")}`
      );
      return NextResponse.json(user);
    },
    { manager: true }
  );
}
