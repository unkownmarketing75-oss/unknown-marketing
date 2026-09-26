import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerClient, hasSupabase } from "@/lib/supabase/client";
import type {
  Article,
  Client,
  Industry,
  Inquiry,
  Job,
  Project,
  ServiceItem,
  SiteStat,
  TeamMember,
  Testimonial,
} from "@/lib/types";
import type { CmsCollection, CmsDatabase, HomeContent, SiteSettings } from "@/lib/cms/types";
import { defaultHome } from "@/lib/cms/defaults";

export function hasSupabaseCms(): boolean {
  return Boolean(
    hasSupabase() && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function sb(): SupabaseClient {
  const client = createServerClient();
  if (!client) throw new Error("Supabase is not configured");
  return client;
}

const defaultSite: SiteSettings = {
  name: "UNKNOWN Marketing Solution",
  tagline: "",
  email: "",
  phone: "",
  location: "",
  keywords: [],
  social: {
    instagram: "",
    linkedin: "",
    facebook: "",
    tiktok: "",
  },
};

function emptyDb(): CmsDatabase {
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

function isUuid(id: string | undefined): boolean {
  return Boolean(
    id &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        id
      )
  );
}

/* ---------- row mappers ---------- */

function mapService(row: Record<string, unknown>): ServiceItem {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    category: (row.category as ServiceItem["category"]) || "marketing",
    shortDescription: String(row.short_description ?? ""),
    description: String(row.description ?? ""),
    offerings: (row.offerings as string[]) || [],
    process: (row.process as string[]) || [],
    faqs: (row.faqs as ServiceItem["faqs"]) || [],
  };
}

function serviceRow(item: ServiceItem, index: number) {
  return {
    slug: item.slug,
    title: item.title,
    category: item.category,
    short_description: item.shortDescription,
    description: item.description,
    offerings: item.offerings ?? [],
    process: item.process ?? [],
    faqs: item.faqs ?? [],
    published: true,
    sort_order: index,
  };
}

function mapProject(row: Record<string, unknown>): Project {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    client: String(row.client ?? ""),
    industry: String(row.industry ?? ""),
    services: (row.services as string[]) || [],
    filters: (row.filters as Project["filters"]) || [],
    coverImage: String(row.cover_image ?? ""),
    challenge: String(row.challenge ?? ""),
    objective: String(row.objective ?? ""),
    strategy: String(row.strategy ?? ""),
    idea: String(row.idea ?? ""),
    execution: String(row.execution ?? ""),
    results: (row.results as Project["results"]) || [],
    gallery: (row.gallery as string[]) || [],
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  };
}

function projectRow(item: Project) {
  return {
    slug: item.slug,
    title: item.title,
    client: item.client,
    industry: item.industry,
    services: item.services ?? [],
    filters: item.filters ?? [],
    cover_image: item.coverImage ?? "",
    challenge: item.challenge ?? "",
    objective: item.objective ?? "",
    strategy: item.strategy ?? "",
    idea: item.idea ?? "",
    execution: item.execution ?? "",
    results: item.results ?? [],
    gallery: item.gallery ?? [],
    featured: Boolean(item.featured),
    published: Boolean(item.published),
    updated_at: new Date().toISOString(),
  };
}

function mapIndustry(row: Record<string, unknown>): Industry {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    capabilities: (row.capabilities as string[]) || [],
    visual: String(row.visual ?? ""),
  };
}

function industryRow(item: Industry) {
  return {
    slug: item.slug,
    title: item.title,
    description: item.description ?? "",
    capabilities: item.capabilities ?? [],
    visual: item.visual ?? "",
    published: true,
  };
}

function mapArticle(row: Record<string, unknown>): Article {
  return {
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    excerpt: String(row.excerpt ?? ""),
    category: (row.category as Article["category"]) || "news",
    coverImage: String(row.cover_image ?? ""),
    author: String(row.author ?? ""),
    date: row.date ? String(row.date) : "",
    content: String(row.content ?? ""),
    featured: Boolean(row.featured),
    published: Boolean(row.published),
  };
}

function articleRow(item: Article) {
  return {
    slug: item.slug,
    title: item.title,
    excerpt: item.excerpt ?? "",
    category: item.category,
    cover_image: item.coverImage ?? "",
    author: item.author ?? "",
    date: item.date || null,
    content: item.content ?? "",
    featured: Boolean(item.featured),
    published: Boolean(item.published),
  };
}

function mapTeam(row: Record<string, unknown>): TeamMember {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    position: String(row.position ?? ""),
    bio: String(row.bio ?? ""),
    photo: String(row.photo ?? ""),
    order: Number(row.sort_order ?? 0),
  };
}

function teamRow(item: TeamMember) {
  const row: Record<string, unknown> = {
    name: item.name,
    position: item.position ?? "",
    bio: item.bio ?? "",
    photo: item.photo ?? "",
    sort_order: item.order ?? 0,
    published: true,
  };
  if (isUuid(item.id)) row.id = item.id;
  return row;
}

function mapClient(row: Record<string, unknown>): Client {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    industry: String(row.industry ?? ""),
    logo: String(row.logo ?? ""),
  };
}

function clientRow(item: Client) {
  const row: Record<string, unknown> = {
    name: item.name,
    industry: item.industry ?? "",
    logo: item.logo ?? "",
    published: true,
  };
  if (isUuid(item.id)) row.id = item.id;
  return row;
}

function mapTestimonial(row: Record<string, unknown>): Testimonial {
  return {
    id: String(row.id),
    quote: String(row.quote ?? ""),
    name: String(row.name ?? ""),
    position: String(row.position ?? ""),
    company: String(row.company ?? ""),
  };
}

function testimonialRow(item: Testimonial) {
  const row: Record<string, unknown> = {
    quote: item.quote,
    name: item.name ?? "",
    position: item.position ?? "",
    company: item.company ?? "",
    published: true,
  };
  if (isUuid(item.id)) row.id = item.id;
  return row;
}

function mapStat(row: Record<string, unknown>): SiteStat {
  return {
    id: String(row.id),
    label: String(row.label ?? ""),
    value: String(row.value ?? ""),
    verified: Boolean(row.verified),
    order: Number(row.sort_order ?? 0),
  };
}

function statRow(item: SiteStat) {
  const row: Record<string, unknown> = {
    label: item.label,
    value: item.value,
    verified: Boolean(item.verified),
    sort_order: item.order ?? 0,
  };
  if (isUuid(item.id)) row.id = item.id;
  return row;
}

function mapJob(row: Record<string, unknown>): Job {
  return {
    id: String(row.id),
    title: String(row.title ?? ""),
    department: String(row.department ?? ""),
    location: String(row.location ?? ""),
    type: String(row.type ?? ""),
    description: String(row.description ?? ""),
    open: Boolean(row.open),
  };
}

function jobRow(item: Job) {
  const row: Record<string, unknown> = {
    title: item.title,
    department: item.department ?? "",
    location: item.location ?? "",
    type: item.type ?? "",
    description: item.description ?? "",
    open: Boolean(item.open),
  };
  if (isUuid(item.id)) row.id = item.id;
  return row;
}

function mapInquiry(row: Record<string, unknown>): Inquiry {
  return {
    id: String(row.id),
    name: String(row.name ?? ""),
    company: String(row.company ?? ""),
    email: String(row.email ?? ""),
    phone: String(row.phone ?? ""),
    industry: String(row.industry ?? ""),
    website: row.website ? String(row.website) : undefined,
    location: row.location ? String(row.location) : undefined,
    needs: (row.needs as string[]) || [],
    description: String(row.description ?? ""),
    budget: String(row.budget ?? ""),
    timeline: String(row.timeline ?? ""),
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

async function replaceTable(
  table: string,
  rows: Record<string, unknown>[]
): Promise<void> {
  const client = sb();
  const { error: delError } = await client
    .from(table)
    .delete()
    .not("id", "is", null);
  if (delError) throw new Error(`${table} clear failed: ${delError.message}`);

  if (rows.length === 0) return;

  const { error: insError } = await client.from(table).insert(rows);
  if (insError) throw new Error(`${table} insert failed: ${insError.message}`);
}

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data, error } = await sb()
    .from("cms_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  if (error) throw new Error(`cms_settings/${key}: ${error.message}`);
  if (!data?.value || typeof data.value !== "object") return fallback;
  return { ...fallback, ...(data.value as object) } as T;
}

async function setSetting(key: string, value: unknown): Promise<void> {
  const { error } = await sb()
    .from("cms_settings")
    .upsert(
      {
        key,
        value,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
  if (error) throw new Error(`cms_settings/${key} write failed: ${error.message}`);
}

export async function readCmsSupabase(): Promise<CmsDatabase> {
  const client = sb();
  const [
    services,
    projects,
    industries,
    articles,
    team,
    clients,
    testimonials,
    stats,
    jobs,
    inquiries,
    home,
    site,
  ] = await Promise.all([
    client.from("services").select("*").order("sort_order", { ascending: true }),
    client.from("projects").select("*").order("updated_at", { ascending: false }),
    client.from("industries").select("*").order("title", { ascending: true }),
    client.from("articles").select("*").order("date", { ascending: false }),
    client.from("team_members").select("*").order("sort_order", { ascending: true }),
    client.from("clients").select("*").order("name", { ascending: true }),
    client.from("testimonials").select("*"),
    client.from("site_stats").select("*").order("sort_order", { ascending: true }),
    client.from("jobs").select("*").order("title", { ascending: true }),
    client.from("inquiries").select("*").order("created_at", { ascending: false }),
    getSetting<HomeContent>("home", defaultHome),
    getSetting<SiteSettings>("site", defaultSite),
  ]);

  const firstError = [
    services,
    projects,
    industries,
    articles,
    team,
    clients,
    testimonials,
    stats,
    jobs,
    inquiries,
  ].find((r) => r.error)?.error;
  if (firstError) throw new Error(firstError.message);

  const { data: meta } = await client
    .from("cms_settings")
    .select("updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return {
    services: (services.data || []).map((r) => mapService(r as Record<string, unknown>)),
    projects: (projects.data || []).map((r) => mapProject(r as Record<string, unknown>)),
    industries: (industries.data || []).map((r) =>
      mapIndustry(r as Record<string, unknown>)
    ),
    articles: (articles.data || []).map((r) => mapArticle(r as Record<string, unknown>)),
    team: (team.data || []).map((r) => mapTeam(r as Record<string, unknown>)),
    clients: (clients.data || []).map((r) => mapClient(r as Record<string, unknown>)),
    testimonials: (testimonials.data || []).map((r) =>
      mapTestimonial(r as Record<string, unknown>)
    ),
    stats: (stats.data || []).map((r) => mapStat(r as Record<string, unknown>)),
    jobs: (jobs.data || []).map((r) => mapJob(r as Record<string, unknown>)),
    inquiries: (inquiries.data || []).map((r) =>
      mapInquiry(r as Record<string, unknown>)
    ),
    home: { ...defaultHome, ...home },
    site: {
      ...defaultSite,
      ...site,
      social: { ...defaultSite.social, ...(site.social || {}) },
      keywords: site.keywords || [],
    },
    updatedAt: meta?.updated_at || new Date().toISOString(),
  };
}

export async function setCollectionSupabase<K extends CmsCollection>(
  key: K,
  value: CmsDatabase[K]
): Promise<CmsDatabase[K]> {
  switch (key) {
    case "home":
      await setSetting("home", value);
      return value;
    case "site":
      await setSetting("site", value);
      return value;
    case "services":
      await replaceTable(
        "services",
        (value as ServiceItem[]).map((item, i) => serviceRow(item, i))
      );
      return value;
    case "projects":
      await replaceTable(
        "projects",
        (value as Project[]).map((item) => projectRow(item))
      );
      return value;
    case "industries":
      await replaceTable(
        "industries",
        (value as Industry[]).map((item) => industryRow(item))
      );
      return value;
    case "articles":
      await replaceTable(
        "articles",
        (value as Article[]).map((item) => articleRow(item))
      );
      return value;
    case "team":
      await replaceTable(
        "team_members",
        (value as TeamMember[]).map((item) => teamRow(item))
      );
      return value;
    case "clients":
      await replaceTable(
        "clients",
        (value as Client[]).map((item) => clientRow(item))
      );
      return value;
    case "testimonials":
      await replaceTable(
        "testimonials",
        (value as Testimonial[]).map((item) => testimonialRow(item))
      );
      return value;
    case "stats":
      await replaceTable(
        "site_stats",
        (value as SiteStat[]).map((item) => statRow(item))
      );
      return value;
    case "jobs":
      await replaceTable(
        "jobs",
        (value as Job[]).map((item) => jobRow(item))
      );
      return value;
    case "inquiries":
      // Inquiries are append-only from the form; admin replace is rare
      await replaceTable(
        "inquiries",
        (value as Inquiry[]).map((item) => {
          const row: Record<string, unknown> = {
            name: item.name,
            company: item.company ?? "",
            email: item.email,
            phone: item.phone ?? "",
            industry: item.industry ?? "",
            website: item.website ?? "",
            location: item.location ?? "",
            needs: item.needs ?? [],
            description: item.description ?? "",
            budget: item.budget ?? "",
            timeline: item.timeline ?? "",
          };
          if (isUuid(item.id)) row.id = item.id;
          if (item.created_at) row.created_at = item.created_at;
          return row;
        })
      );
      return value;
    default:
      throw new Error(`Unknown collection: ${key}`);
  }
}

export async function writeCmsSupabase(db: CmsDatabase): Promise<CmsDatabase> {
  const keys: CmsCollection[] = [
    "home",
    "site",
    "services",
    "projects",
    "industries",
    "articles",
    "team",
    "clients",
    "testimonials",
    "stats",
    "jobs",
    "inquiries",
  ];
  for (const key of keys) {
    await setCollectionSupabase(key, db[key]);
  }
  return readCmsSupabase();
}

export async function resetCmsSupabase(): Promise<CmsDatabase> {
  const empty = emptyDb();
  await writeCmsSupabase(empty);
  return empty;
}
