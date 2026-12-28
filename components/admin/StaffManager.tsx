"use client";

import { useState } from "react";
import {
  AdminGhostButton,
  AdminPageHeader,
  AdminPanel,
  Field,
  inputClass,
} from "@/components/admin/CmsHooks";
import type { Role, StaffMember } from "@/lib/types";

const empty = { name: "", email: "", password: "", role: "editor" as Role };

export function StaffManager({ initial }: { initial: StaffMember[] }) {
  const [staff, setStaff] = useState(initial);
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState("");

  const send = async (url: string, method: string, body: unknown): Promise<StaffMember | null> => {
    setStatus("Saving…");
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    setStatus(res.ok ? "Saved." : data?.error || "That failed.");
    return res.ok ? data : null;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const user = await send("/api/admin/staff", "POST", form);
    if (user) {
      setStaff((all) => [...all, user]);
      setForm(empty);
    }
  };

  const change = async (id: string, patch: object) => {
    const user = await send(`/api/admin/staff/${id}`, "PATCH", patch);
    if (user) setStaff((all) => all.map((u) => (u.id === id ? user : u)));
  };

  const resetPassword = (user: StaffMember) => {
    const password = prompt(`New password for ${user.name} (10 characters or more)`);
    if (password) change(user.id, { password });
  };

  return (
    <div>
      <AdminPageHeader
        eyebrow="Settings"
        title="Staff accounts"
        description="Editors manage content and leads. Managers can also change settings, staff, export leads and see history."
      />
      {status && <p className="mb-4 text-sm text-charcoal/65">{status}</p>}

      <AdminPanel className="mb-8">
        {!staff.length && <p className="text-sm text-charcoal/50">No staff accounts yet.</p>}
        <ul className="divide-y divide-charcoal/10">
          {staff.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
              <span className="min-w-0 flex-1">
                <strong>{u.name}</strong> · {u.email}
                {!u.active && <span className="ml-2 text-red-700">Disabled</span>}
              </span>
              <select
                className="border border-charcoal/15 bg-white px-2 py-1.5"
                value={u.role}
                onChange={(e) => change(u.id, { role: e.target.value })}
              >
                <option value="editor">Editor</option>
                <option value="manager">Manager</option>
              </select>
              <AdminGhostButton onClick={() => resetPassword(u)}>Set password</AdminGhostButton>
              <AdminGhostButton danger={u.active} onClick={() => change(u.id, { active: !u.active })}>
                {u.active ? "Disable" : "Enable"}
              </AdminGhostButton>
            </li>
          ))}
        </ul>
      </AdminPanel>

      <AdminPanel className="max-w-xl">
        <form onSubmit={add} className="space-y-4">
          <h2 className="font-display text-2xl">Add someone</h2>
          {(
            [
              ["name", "Name", "text"],
              ["email", "Email", "email"],
              ["password", "Password (10 characters or more)", "password"],
            ] as const
          ).map(([key, label, type]) => (
            <Field key={key} label={label}>
              <input
                type={type}
                required
                minLength={key === "password" ? 10 : undefined}
                autoComplete="off"
                className={inputClass}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </Field>
          ))}
          <Field label="Role">
            <select
              className={inputClass}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as Role })}
            >
              <option value="editor">Editor</option>
              <option value="manager">Manager</option>
            </select>
          </Field>
          <button
            type="submit"
            className="bg-charcoal px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] text-sand"
          >
            Create account
          </button>
        </form>
      </AdminPanel>
    </div>
  );
}
