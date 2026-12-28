import { promises as fs } from "fs";
import path from "path";
import type { ActivityEntry, Lead, StaffMember } from "@/lib/types";

// File storage for leads, staff and history when no database is configured (local development).
const DIR = path.join(process.cwd(), "data");
const FILE = path.join(DIR, "admin.json");

export type LocalAdmin = {
  leads: Lead[];
  users: (StaffMember & { passwordHash: string })[];
  activity: ActivityEntry[];
};

async function readJson(file: string) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export async function readLocal(): Promise<LocalAdmin> {
  const saved = await readJson(FILE);
  if (saved) return { leads: [], users: [], activity: [], ...saved };
  // Inquiries used to live in the content file.
  const old = await readJson(path.join(DIR, "cms.json"));
  return { leads: old?.inquiries ?? [], users: [], activity: [] };
}

let queue: Promise<unknown> = Promise.resolve();

export function updateLocal<T>(change: (data: LocalAdmin) => T): Promise<T> {
  const run = async () => {
    const data = await readLocal();
    const result = change(data);
    await fs.mkdir(DIR, { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(data, null, 2), "utf8");
    return result;
  };
  const next = queue.then(run, run);
  queue = next.catch(() => {});
  return next;
}
