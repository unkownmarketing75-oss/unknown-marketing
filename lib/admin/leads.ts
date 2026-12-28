import { cmsBackend } from "@/lib/cms/store";
import { sql } from "@/lib/cms/pg-store";
import { createServerClient } from "@/lib/supabase/client";
import { readLocal, updateLocal } from "@/lib/admin/local";
import { explainDbError, UserError } from "@/lib/admin/errors";
import { LEAD_STATUSES, type Inquiry, type Lead, type LeadStatus } from "@/lib/types";

export type LeadPatch = Partial<Pick<Lead, "status" | "assignee" | "notes" | "followUp">>;

function day(value: unknown): string {
  if (!value) return "";
  if (value instanceof Date) {
    // postgres returns a date column as UTC midnight.
    return value.toISOString().slice(0, 10);
  }
  return String(value).slice(0, 10);
}

function toLead(row: Record<string, unknown>): Lead {
  const text = (key: string) => String(row[key] ?? "");
  const status = text("status") as LeadStatus;
  const created = row.created_at;
  return {
    id: text("id"),
    name: text("name"),
    company: text("company"),
    email: text("email"),
    phone: text("phone"),
    industry: text("industry"),
    website: text("website"),
    location: text("location"),
    needs: (row.needs as string[]) || [],
    description: text("description"),
    budget: text("budget"),
    timeline: text("timeline"),
    created_at: created instanceof Date ? created.toISOString() : String(created ?? ""),
    status: LEAD_STATUSES.includes(status) ? status : "new",
    assignee: text("assignee"),
    notes: text("notes"),
    followUp: day(row.follow_up ?? row.followUp),
  };
}

function supabase() {
  const client = createServerClient();
  if (!client) throw new Error("Supabase is not configured");
  return client;
}

export async function listLeads(): Promise<Lead[]> {
  const mode = cmsBackend();
  if (mode === "database") {
    const rows = await sql()`select * from unknown_marketing.inquiries order by created_at desc`;
    return rows.map(toLead);
  }
  if (mode === "supabase") {
    const { data, error } = await supabase()
      .from("inquiries")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map(toLead);
  }
  const { leads } = await readLocal();
  return leads
    .map((lead) => toLead(lead as unknown as Record<string, unknown>))
    .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
}

/** Adds one inquiry. It never rewrites existing ones, and throws if it cannot be stored. */
export async function createLead(inquiry: Inquiry): Promise<string> {
  const row = {
    name: inquiry.name,
    company: inquiry.company ?? "",
    email: inquiry.email,
    phone: inquiry.phone ?? "",
    industry: inquiry.industry ?? "",
    website: inquiry.website ?? "",
    location: inquiry.location ?? "",
    needs: inquiry.needs ?? [],
    description: inquiry.description ?? "",
    budget: inquiry.budget ?? "",
    timeline: inquiry.timeline ?? "",
  };
  const mode = cmsBackend();
  if (mode === "database") {
    const db = sql();
    const [saved] = await db`insert into unknown_marketing.inquiries ${db(row)} returning id`;
    return String(saved.id);
  }
  if (mode === "supabase") {
    const { data, error } = await supabase().from("inquiries").insert(row).select("id").single();
    if (error) throw new Error(error.message);
    return String(data.id);
  }
  const id = crypto.randomUUID();
  await updateLocal((data) => {
    data.leads.unshift({
      ...row,
      id,
      created_at: new Date().toISOString(),
      status: "new",
      assignee: "",
      notes: "",
      followUp: "",
    });
  });
  return id;
}

export async function updateLead(id: string, patch: LeadPatch): Promise<Lead> {
  const columns: Record<string, string | null> = {};
  if (patch.status !== undefined) columns.status = patch.status;
  if (patch.assignee !== undefined) columns.assignee = patch.assignee;
  if (patch.notes !== undefined) columns.notes = patch.notes;
  if (patch.followUp !== undefined) columns.follow_up = patch.followUp || null;
  if (!Object.keys(columns).length) throw new UserError("Nothing to change");
  const missing = () => new UserError("That inquiry no longer exists", 404);
  const mode = cmsBackend();

  if (mode === "database") {
    const db = sql();
    try {
      const [row] = await db`
        update unknown_marketing.inquiries set ${db(columns)}
        where id::text = ${id} returning *
      `;
      if (!row) throw missing();
      return toLead(row);
    } catch (error) {
      throw explainDbError(error);
    }
  }
  if (mode === "supabase") {
    const { data, error } = await supabase()
      .from("inquiries")
      .update(columns)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return toLead(data);
  }
  return updateLocal((data) => {
    const index = data.leads.findIndex((lead) => lead.id === id);
    if (index < 0) throw missing();
    data.leads[index] = { ...data.leads[index], ...patch };
    return toLead(data.leads[index] as unknown as Record<string, unknown>);
  });
}
