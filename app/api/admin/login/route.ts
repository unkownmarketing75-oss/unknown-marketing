import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  SESSION_SECONDS,
  authConfigured,
  createSessionToken,
  ownerPassword,
  safeEqual,
  type Session,
} from "@/lib/cms/auth";
import { findStaffByEmail, staffSupported } from "@/lib/admin/staff";
import { verifyPassword } from "@/lib/admin/password";
import { logActivity } from "@/lib/admin/activity";

// Slows password guessing. Per server instance, so a brake rather than a guarantee.
const failures = new Map<string, { count: number; until: number }>();
const MAX_FAILURES = 8;
const LOCK_MS = 10 * 60 * 1000;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!authConfigured()) {
    return fail("Sign-in is off until ADMIN_SECRET and ADMIN_DEMO_PASSWORD are set.", 503);
  }
  const body = await req.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const record = failures.get(ip);
  if (record && record.count >= MAX_FAILURES && record.until > Date.now()) {
    return fail("Too many attempts. Wait 10 minutes and try again.", 429);
  }

  let session: Session | null = null;
  let credential = "";
  if (!email) {
    const owner = ownerPassword()!;
    if (safeEqual(password, owner)) {
      session = { uid: "owner", name: "Owner", role: "manager" };
      credential = owner;
    }
  } else if (staffSupported()) {
    try {
      const user = await findStaffByEmail(email);
      if (user?.active && (await verifyPassword(password, user.passwordHash))) {
        session = { uid: user.id, name: user.name, role: user.role };
        credential = user.passwordHash;
      }
    } catch (error) {
      console.error("[admin] staff sign-in unavailable:", error);
      return fail("Staff accounts are not available yet. Ask your manager.", 503);
    }
  }

  if (!session) {
    const count = record && record.until > Date.now() ? record.count + 1 : 1;
    failures.set(ip, { count, until: Date.now() + LOCK_MS });
    return fail("Wrong email or password.", 401);
  }

  failures.delete(ip);
  await logActivity(session.name, "Signed in");
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, createSessionToken(session, credential), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
