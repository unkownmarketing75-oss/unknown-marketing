import { NextResponse } from "next/server";
import { getSession, type Session } from "@/lib/cms/auth";
import { UserError } from "@/lib/admin/errors";

/** Run a route handler only for signed-in staff, optionally managers only. */
export async function withStaff(
  run: (session: Session) => Promise<Response>,
  { manager = false } = {}
): Promise<Response> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Your session ended. Sign in again." }, { status: 401 });
    }
    if (manager && session.role !== "manager") {
      return NextResponse.json({ error: "Only a manager can do this." }, { status: 403 });
    }
    return await run(session);
  } catch (error) {
    if (error instanceof UserError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[admin]", error);
    return NextResponse.json({ error: "Something went wrong on the server." }, { status: 500 });
  }
}
