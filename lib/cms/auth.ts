import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { findStaffById, staffSupported } from "@/lib/admin/staff";
import type { Role } from "@/lib/types";

export const ADMIN_COOKIE = "unknown_admin_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 7;

export type Session = { uid: string; name: string; role: Role };

const isProduction = process.env.NODE_ENV === "production";

/** In production both secrets must be set. There are no public fallbacks. */
function secret(): string | null {
  return process.env.ADMIN_SECRET || (isProduction ? null : "local-development-secret");
}

export function ownerPassword(): string | null {
  return process.env.ADMIN_DEMO_PASSWORD || (isProduction ? null : "unknown-admin");
}

export function authConfigured(): boolean {
  return Boolean(secret() && ownerPassword());
}

function sign(value: string): string {
  return createHmac("sha256", secret()!).update(value).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(sign(a));
  const right = Buffer.from(sign(b));
  return timingSafeEqual(left, right);
}

/** `credential` ties the session to a password, so changing it signs that person out. */
export function createSessionToken(session: Session, credential: string): string {
  const body = Buffer.from(
    JSON.stringify({
      ...session,
      check: sign(credential),
      exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS,
    })
  ).toString("base64url");
  return `${body}.${sign(body)}`;
}

export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token || !authConfigured()) return null;
  const [body, signature] = token.split(".");
  if (!body || !signature || !safeEqual(sign(body), signature)) return null;

  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (!data.exp || data.exp < Date.now() / 1000) return null;

    if (data.uid === "owner") {
      return data.check === sign(ownerPassword()!)
        ? { uid: "owner", name: data.name, role: "manager" }
        : null;
    }
    if (!staffSupported()) return null;
    const user = await findStaffById(data.uid);
    if (!user?.active || data.check !== sign(user.passwordHash)) return null;
    return { uid: user.id, name: user.name, role: user.role };
  } catch {
    return null;
  }
}
