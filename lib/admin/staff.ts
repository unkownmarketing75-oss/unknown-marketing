import { cmsBackend } from "@/lib/cms/store";
import { sql } from "@/lib/cms/pg-store";
import { readLocal, updateLocal } from "@/lib/admin/local";
import { explainDbError, UserError } from "@/lib/admin/errors";
import { hashPassword } from "@/lib/admin/password";
import type { Role, StaffMember } from "@/lib/types";

type Record_ = StaffMember & { passwordHash: string };

export function staffSupported(): boolean {
  return cmsBackend() !== "supabase";
}

function requireSupport() {
  if (!staffSupported()) {
    throw new UserError("Staff accounts need DATABASE_URL to be configured", 503);
  }
}

function toRecord(row: Record<string, unknown>): Record_ {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role === "manager" ? "manager" : "editor",
    active: Boolean(row.active),
    passwordHash: String(row.password_hash),
  };
}

async function records(): Promise<Record_[]> {
  requireSupport();
  if (cmsBackend() === "local") return (await readLocal()).users;
  try {
    return (await sql()`select * from unknown_marketing.admin_users order by name`).map(toRecord);
  } catch (error) {
    throw explainDbError(error);
  }
}

const publicFields = ({ id, name, email, role, active }: Record_): StaffMember => ({
  id,
  name,
  email,
  role,
  active,
});

export async function listStaff(): Promise<StaffMember[]> {
  return (await records()).map(publicFields);
}

export async function findStaffByEmail(email: string): Promise<Record_ | undefined> {
  return (await records()).find((user) => user.email === email.trim().toLowerCase());
}

export async function findStaffById(id: string): Promise<Record_ | undefined> {
  return (await records()).find((user) => user.id === id);
}

export async function createStaff(input: {
  name: string;
  email: string;
  role: Role;
  password: string;
}): Promise<StaffMember> {
  const email = input.email.trim().toLowerCase();
  if (await findStaffByEmail(email)) {
    throw new UserError("Someone already has that email", 409);
  }
  const user: Record_ = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email,
    role: input.role,
    active: true,
    passwordHash: await hashPassword(input.password),
  };
  if (cmsBackend() === "local") {
    await updateLocal((data) => {
      data.users.push(user);
    });
  } else {
    await sql()`
      insert into unknown_marketing.admin_users (id, name, email, role, password_hash, active)
      values (${user.id}, ${user.name}, ${user.email}, ${user.role}, ${user.passwordHash}, true)
    `;
  }
  return publicFields(user);
}

export async function updateStaff(
  id: string,
  patch: { role?: Role; active?: boolean; password?: string }
): Promise<StaffMember> {
  const current = await findStaffById(id);
  if (!current) throw new UserError("That account no longer exists", 404);
  const next: Record_ = {
    ...current,
    role: patch.role ?? current.role,
    active: patch.active ?? current.active,
    passwordHash: patch.password ? await hashPassword(patch.password) : current.passwordHash,
  };
  if (cmsBackend() === "local") {
    await updateLocal((data) => {
      data.users = data.users.map((user) => (user.id === id ? next : user));
    });
  } else {
    await sql()`
      update unknown_marketing.admin_users
      set role = ${next.role}, active = ${next.active}, password_hash = ${next.passwordHash}
      where id = ${id}
    `;
  }
  return publicFields(next);
}
