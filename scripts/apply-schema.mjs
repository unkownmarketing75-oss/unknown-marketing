import fs from "fs";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL missing");
  process.exit(1);
}

const sql = postgres(url, {
  ssl: "require",
  max: 1,
  prepare: false,
});

try {
  const rows = await sql`select current_database() as db, now() as t`;
  console.log("connected", rows[0]);
  const schema = fs.readFileSync("supabase/schema.sql", "utf8");
  await sql.unsafe(schema);
  console.log("schema applied");
  const tables = await sql`
    select table_name
    from information_schema.tables
    where table_schema = 'public'
    order by table_name
  `;
  console.log(tables.map((t) => t.table_name).join(", "));
} catch (e) {
  console.error("FAIL", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
