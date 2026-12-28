import { after, NextResponse } from "next/server";
import { z } from "zod";
import { createLead } from "@/lib/admin/leads";
import { notifyNewLead } from "@/lib/admin/notify";

const text = (max = 200) => z.string().trim().max(max).optional().default("");

const schema = z.object({
  name: z.string().trim().min(1).max(200),
  company: text(),
  email: z.string().trim().email().max(200),
  phone: text(60),
  industry: text(),
  website: text(300),
  location: text(),
  needs: z.array(z.string().max(60)).max(20).default([]),
  description: text(5000),
  budget: text(),
  timeline: text(),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Please check your details." }, { status: 400 });
  }
  try {
    const id = await createLead(parsed.data);
    after(() => notifyNewLead(parsed.data));
    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error("[inquiries] could not save:", error);
    return NextResponse.json(
      { ok: false, error: "We could not save your brief. Please try again." },
      { status: 500 }
    );
  }
}
