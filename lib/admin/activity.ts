import { cmsBackend } from "@/lib/cms/store";
import { sql } from "@/lib/cms/pg-store";
import { readLocal, updateLocal } from "@/lib/admin/local";
import { explainDbError } from "@/lib/admin/errors";
import type { ActivityEntry } from "@/lib/types";

/** Record who did what. A history problem must never fail the action itself. */
export async function logActivity(who: string, action: string, detail = ""): Promise<void> {
  try {
    const mode = cmsBackend();
    if (mode === "database") {
      await sql()`
        insert into unknown_marketing.activity_log (who, action, detail)
        values (${who}, ${action}, ${detail})
      `;
    } else if (mode === "local") {
      await updateLocal((data) => {
        data.activity.unshift({
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          who,
          action,
          detail,
        });
        data.activity.length = Math.min(data.activity.length, 500);
      });
    }
  } catch (error) {
    console.warn("[admin] could not record activity:", error);
  }
}

export async function listActivity(limit = 200): Promise<ActivityEntry[]> {
  const mode = cmsBackend();
  if (mode === "local") return (await readLocal()).activity.slice(0, limit);
  if (mode === "supabase") return [];
  try {
    const rows = await sql()`
      select * from unknown_marketing.activity_log order by at desc limit ${limit}
    `;
    return rows.map((row) => ({
      id: String(row.id),
      at: new Date(row.at).toISOString(),
      who: String(row.who),
      action: String(row.action),
      detail: String(row.detail),
    }));
  } catch (error) {
    throw explainDbError(error);
  }
}
