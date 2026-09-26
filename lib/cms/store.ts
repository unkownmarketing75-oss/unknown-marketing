import { promises as fs } from "fs";
import path from "path";
import type { CmsCollection, CmsDatabase } from "@/lib/cms/types";
import { defaultHome, defaultSite } from "@/lib/cms/defaults";
import {
  hasDatabaseUrl,
  readCmsPg,
  resetCmsPg,
  setCollectionPg,
  writeCmsPg,
} from "@/lib/cms/pg-store";
import {
  hasSupabaseCms,
  readCmsSupabase,
  resetCmsSupabase,
  setCollectionSupabase,
  writeCmsSupabase,
} from "@/lib/cms/supabase-store";

const DATA_PATH = path.join(process.cwd(), "data", "cms.json");

function defaultDb(): CmsDatabase {
  return {
    services: [],
    projects: [],
    industries: [],
    articles: [],
    team: [],
    clients: [],
    testimonials: [],
    stats: [],
    jobs: [],
    inquiries: [],
    home: { ...defaultHome },
    site: {
      ...defaultSite,
      keywords: [],
      social: { ...defaultSite.social },
    },
    updatedAt: new Date().toISOString(),
  };
}

async function ensureFile(): Promise<void> {
  try {
    await fs.access(DATA_PATH);
  } catch {
    await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
    await fs.writeFile(DATA_PATH, JSON.stringify(defaultDb(), null, 2), "utf8");
  }
}

async function readCmsLocal(): Promise<CmsDatabase> {
  await ensureFile();
  const raw = await fs.readFile(DATA_PATH, "utf8");
  const data = JSON.parse(raw) as CmsDatabase;
  const base = defaultDb();
  return {
    ...base,
    ...data,
    home: { ...base.home, ...(data.home || {}) },
    site: { ...base.site, ...(data.site || {}) },
  };
}

async function writeCmsLocal(db: CmsDatabase): Promise<CmsDatabase> {
  await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
  const next = { ...db, updatedAt: new Date().toISOString() };
  await fs.writeFile(DATA_PATH, JSON.stringify(next, null, 2), "utf8");
  return next;
}

/** Prefer DATABASE_URL → Supabase service role → local JSON */
function backend(): "database" | "supabase" | "local" {
  if (hasDatabaseUrl()) return "database";
  if (hasSupabaseCms()) return "supabase";
  return "local";
}

function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

export async function readCms(): Promise<CmsDatabase> {
  // Never open DB connections during `next build` (Vercel workers exhaust the pool)
  if (isProductionBuild()) return defaultDb();

  const mode = backend();
  try {
    if (mode === "database") return await readCmsPg();
    if (mode === "supabase") return await readCmsSupabase();
    return await readCmsLocal();
  } catch (error) {
    console.warn("[cms] read failed, using empty defaults:", error);
    return defaultDb();
  }
}

export async function writeCms(db: CmsDatabase): Promise<CmsDatabase> {
  const mode = backend();
  if (mode === "database") return writeCmsPg(db);
  if (mode === "supabase") return writeCmsSupabase(db);
  return writeCmsLocal(db);
}

export async function getCollection<K extends CmsCollection>(
  key: K
): Promise<CmsDatabase[K]> {
  const db = await readCms();
  return db[key];
}

export async function setCollection<K extends CmsCollection>(
  key: K,
  value: CmsDatabase[K]
): Promise<CmsDatabase[K]> {
  const mode = backend();
  if (mode === "database") return setCollectionPg(key, value);
  if (mode === "supabase") return setCollectionSupabase(key, value);
  const db = await readCmsLocal();
  db[key] = value;
  await writeCmsLocal(db);
  return value;
}

export async function resetCms(): Promise<CmsDatabase> {
  const mode = backend();
  if (mode === "database") return resetCmsPg();
  if (mode === "supabase") return resetCmsSupabase();
  return writeCmsLocal(defaultDb());
}

export function cmsBackend(): "database" | "supabase" | "local" {
  return backend();
}

export { DATA_PATH, defaultHome, defaultSite };
