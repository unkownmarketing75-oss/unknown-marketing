import { promises as fs } from "fs";
import path from "path";
import { cache } from "react";
import { revalidateTag, unstable_cache } from "next/cache";
import type { CmsCollection, CmsDatabase } from "@/lib/cms/types";
import { defaultHome, defaultSite } from "@/lib/cms/defaults";
import {
  hasDatabaseUrl,
  readCmsPg,
  resetCmsPg,
  updateCollectionPg,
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

const CMS_TAG = "cms";

function isProductionBuild(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

async function readFromBackend(): Promise<CmsDatabase> {
  const mode = backend();
  if (mode === "database") return readCmsPg();
  if (mode === "supabase") return readCmsSupabase();
  return readCmsLocal();
}

// Errors are thrown (not cached) so a transient DB failure never pins empty content.
const readCachedCms = unstable_cache(readFromBackend, ["cms-db-v2"], {
  tags: [CMS_TAG],
  revalidate: 3600,
});

/** Cached across requests and deduped within a request. Use for public rendering. */
export const readCms = cache(async (): Promise<CmsDatabase> => {
  try {
    return await readCachedCms();
  } catch (error) {
    if (isProductionBuild()) throw error;
    console.warn("[cms] read failed, using empty defaults:", error);
    return defaultDb();
  }
});

/** Uncached read straight from the backend. Use for the admin editors. */
export async function readCmsFresh(): Promise<CmsDatabase> {
  return readFromBackend();
}

/** Must be called from a Route Handler or Server Action. */
export function invalidateCms(): void {
  try {
    revalidateTag(CMS_TAG, { expire: 0 });
  } catch (error) {
    console.warn("[cms] cache invalidation skipped:", error);
  }
}

export async function writeCms(db: CmsDatabase): Promise<CmsDatabase> {
  const mode = backend();
  const saved =
    mode === "database"
      ? await writeCmsPg(db)
      : mode === "supabase"
        ? await writeCmsSupabase(db)
        : await writeCmsLocal(db);
  invalidateCms();
  return saved;
}

export async function getCollection<K extends CmsCollection>(
  key: K
): Promise<CmsDatabase[K]> {
  const db = await readCms();
  return db[key];
}

// Serialises writes for the file and Supabase backends. Postgres locks in the database.
let queue: Promise<unknown> = Promise.resolve();

/** Apply a change to one collection against the freshest copy of it. */
export async function updateCollection<K extends CmsCollection>(
  key: K,
  change: (current: CmsDatabase[K]) => CmsDatabase[K]
): Promise<CmsDatabase[K]> {
  const mode = backend();
  const run = async (): Promise<CmsDatabase[K]> => {
    if (mode === "database") return updateCollectionPg(key, change);
    if (mode === "supabase") {
      await setCollectionSupabase(key, change((await readCmsSupabase())[key]));
      return (await readCmsSupabase())[key];
    }
    const db = await readCmsLocal();
    db[key] = change(db[key]);
    await writeCmsLocal(db);
    return db[key];
  };
  const result = queue.then(run, run);
  queue = result.catch(() => {});
  const saved = await result;
  invalidateCms();
  return saved;
}

export async function resetCms(): Promise<CmsDatabase> {
  const mode = backend();
  const saved =
    mode === "database"
      ? await resetCmsPg()
      : mode === "supabase"
        ? await resetCmsSupabase()
        : await writeCmsLocal({ ...(await readCmsLocal()), ...defaultDb() });
  invalidateCms();
  return saved;
}

export function cmsBackend(): "database" | "supabase" | "local" {
  return backend();
}

export { DATA_PATH, defaultHome, defaultSite };
