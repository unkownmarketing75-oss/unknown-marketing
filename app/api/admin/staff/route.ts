import { NextResponse } from "next/server";
import { z } from "zod";
import { withStaff } from "@/lib/admin/api";
import { UserError } from "@/lib/admin/errors";
import { createStaff } from "@/lib/admin/staff";
import { logActivity } from "@/lib/admin/activity";

const schema = z.object({
  name: z.string().trim().min(1),
  email: z.string().trim().email(),
  role: z.enum(["manager", "editor"]),
  password: z.string().min(10),
});

export async function POST(req: Request) {
  return withStaff(
    async (session) => {
      const parsed = schema.safeParse(await req.json().catch(() => null));
      if (!parsed.success) {
        throw new UserError("Enter a name, a valid email and a password of at least 10 characters.");
      }
      const user = await createStaff(parsed.data);
      await logActivity(session.name, "Added staff account", `${user.name} (${user.role})`);
      return NextResponse.json(user);
    },
    { manager: true }
  );
}
